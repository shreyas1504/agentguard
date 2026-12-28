import { readFileSync } from "node:fs";
import path from "node:path";
import { bundle } from "../../scripts/bundle-results.mjs";
import type { Bundle, Envelope } from "@/lib/types";

export const REPO_ROOT = path.resolve(__dirname, "../../..");

let cached: Bundle | undefined;

/** The same bundle the site ships, built from the repo's results/ directory. */
export function realBundle(): Bundle {
  cached ??= bundle(REPO_ROOT);
  return cached;
}

export function readEnvelope(repoPath: string): Envelope {
  return JSON.parse(readFileSync(path.join(REPO_ROOT, repoPath), "utf8")) as Envelope;
}
