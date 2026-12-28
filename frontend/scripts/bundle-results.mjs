#!/usr/bin/env node
// Bundle results/**/*.json for the website at build time (never committed).
//
//   node scripts/bundle-results.mjs [--root <repo>] [--out <file>]
//
// Same selection as app/shell/results.py: skip results/gates, manifests, and artifacts (anything in
// a folder named after a sibling results file). A file that is not a results envelope is reported
// under "problems", never shown as a result. PNG figures named in an envelope's "artifacts" are
// copied next to the bundle, at their repository path, so the site serves them from /data/<path>.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));

function args(argv) {
  const out = {
    root: path.resolve(here, "..", ".."),
    out: path.resolve(here, "..", "public", "data", "results.json"),
  };
  for (let i = 0; i < argv.length; i += 2) {
    const key = argv[i].replace(/^--/, "");
    if (!(key in out)) throw new Error(`unknown option ${argv[i]}`);
    out[key] = path.resolve(argv[i + 1]);
  }
  return out;
}

function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  const found = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) found.push(...walk(full));
    else if (entry.isFile() && entry.name.endsWith(".json")) found.push(full);
  }
  return found;
}

function isArtifact(base, rel) {
  const name = path.basename(rel);
  if (name === "manifest.json" || name.endsWith("_manifest.json")) return true;
  let parent = path.dirname(rel);
  while (parent && parent !== ".") {
    if (fs.existsSync(path.join(base, `${parent}.json`))) return true;
    parent = path.dirname(parent);
  }
  return false;
}

const PROVENANCE = ["git_sha", "git_dirty", "config_hash", "data_hash", "seed"];

function envelopeProblem(env) {
  if (env === null || typeof env !== "object" || Array.isArray(env)) return "not a JSON object";
  for (const key of ["schema_version", "task", "experiment", "data_kind"]) {
    if (typeof env[key] !== "string") return `missing or invalid "${key}"`;
  }
  if (typeof env.created_at !== "number") return 'missing or invalid "created_at"';
  if (!env.provenance || typeof env.provenance !== "object") return 'missing "provenance"';
  for (const key of PROVENANCE) {
    if (!(key in env.provenance)) return `provenance has no "${key}"`;
  }
  if (!env.metrics || typeof env.metrics !== "object" || Array.isArray(env.metrics)) {
    return 'missing "metrics"';
  }
  for (const [name, metric] of Object.entries(env.metrics)) {
    if (!metric || typeof metric !== "object" || !("value" in metric)) {
      return `metric "${name}" has no value`;
    }
  }
  if (!Array.isArray(env.limitations)) return 'missing "limitations"';
  return null;
}

// JSON.parse rounds integers beyond 2^53 (64-bit seeds in results/agentguard), so they are quoted
// before parsing and reach the browser with every digit.
export function quoteBigIntegers(text) {
  const out = [];
  let start = 0;
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (ch === '"') {
      i += 1;
      while (i < text.length && text[i] !== '"') i += text[i] === "\\" ? 2 : 1;
      i += 1;
    } else if (ch === "-" || (ch >= "0" && ch <= "9")) {
      let j = i + 1;
      while (j < text.length && "0123456789.eE+-".includes(text[j])) j += 1;
      const token = text.slice(i, j);
      if (/^-?\d+$/.test(token) && !Number.isSafeInteger(Number(token))) {
        out.push(text.slice(start, i), `"${token}"`);
        start = j;
      }
      i = j;
    } else {
      i += 1;
    }
  }
  out.push(text.slice(start));
  return out.join("");
}

function figurePaths(root, env) {
  const out = [];
  for (const artifact of env.artifacts ?? []) {
    const rel = artifact.startsWith("results/") ? artifact : `results/${artifact}`;
    if (rel.endsWith(".png") && fs.existsSync(path.join(root, rel))) out.push(rel);
  }
  return out;
}

export function bundle(root) {
  const base = path.join(root, "results");
  const files = [];
  const problems = [];
  const figures = new Set();
  for (const full of walk(base).sort()) {
    const rel = path.relative(base, full).split(path.sep).join("/");
    if (rel.split("/")[0] === "gates" || isArtifact(base, rel)) continue;
    const repoPath = `results/${rel}`;
    let env;
    try {
      env = JSON.parse(quoteBigIntegers(fs.readFileSync(full, "utf8")));
    } catch (err) {
      problems.push({ path: repoPath, reason: `invalid JSON: ${String(err.message).split("\n")[0]}` });
      continue;
    }
    const problem = envelopeProblem(env);
    if (problem) {
      problems.push({ path: repoPath, reason: problem });
      continue;
    }
    files.push({ path: repoPath, envelope: env });
    for (const fig of figurePaths(root, env)) figures.add(fig);
  }
  return { files, problems, figures: [...figures].sort() };
}

function main() {
  const opts = args(process.argv.slice(2));
  const result = bundle(opts.root);
  const outDir = path.dirname(opts.out);
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(opts.out, JSON.stringify(result));
  for (const fig of result.figures) {
    const dest = path.join(outDir, fig);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(path.join(opts.root, fig), dest);
  }
  console.log(
    `bundle-results: ${result.files.length} results files, ${result.problems.length} problems, ` +
      `${result.figures.length} figures -> ${path.relative(process.cwd(), opts.out)}`,
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
