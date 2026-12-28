import { formatMetric } from "./format";
import type { Envelope, Metric, ResultFile } from "./types";

// Port of app/shell/lab.py: tables are built from metric names, so a rerun with more models,
// datasets or utilisation levels shows up without a code change.

export const LEADERBOARD_COLUMNS = ["pr_auc", "recall_at_1pct_fpr", "cost_per_10k"] as const;
export const POLICIES = [
  "approve_all",
  "best_single_threshold",
  "two_way_expected_cost",
  "three_way",
] as const;
export const GAIN_PREFIX = "gain_expected_loss_vs_fifo_rho_";

export function byExperiment(files: ResultFile[], experiment: string): ResultFile[] {
  return files.filter((f) => f.envelope.experiment.startsWith(experiment));
}

export function fileName(path: string): string {
  return path.split("/").pop() ?? path;
}

/** The folder under results/ ("lab", "agentguard", ...), or "results" for a top-level file. */
export function area(path: string): string {
  const parts = path.split("/");
  return parts.length > 2 ? parts[1] : "results";
}

function passes(node: unknown): boolean[] {
  if (typeof node === "boolean") return [node];
  if (node && typeof node === "object" && !Array.isArray(node)) {
    const obj = node as Record<string, unknown>;
    if (typeof obj.pass === "boolean") return [obj.pass];
    return Object.values(obj).flatMap(passes);
  }
  return [];
}

/** [criteria passed, criteria checked] from `preregistered_criteria` (or X3's thresholds). */
export function criteriaSummary(env: Envelope): [number, number] | null {
  const crit = env.metrics.preregistered_criteria ?? env.metrics.preregistered_thresholds_met;
  if (!crit) return null;
  const flags = passes(crit.value);
  if (flags.length === 0) return null;
  return [flags.filter(Boolean).length, flags.length];
}

export function datasets(env: Envelope, suffix: string, exclude: string[] = []): string[] {
  const found = new Set<string>();
  for (const name of Object.keys(env.metrics)) {
    if (name.endsWith(suffix) && !exclude.some((x) => name.includes(x))) {
      found.add(name.split("_")[0]);
    }
  }
  return [...found].sort();
}

export type LeaderRow = { model: string } & Record<(typeof LEADERBOARD_COLUMNS)[number], Metric | undefined>;

export function leaderboardRows(env: Envelope, dataset: string): LeaderRow[] {
  const m = env.metrics;
  const re = new RegExp(`^${dataset.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}_(.+)_pr_auc$`);
  const models = Object.keys(m)
    .map((name) => re.exec(name)?.[1])
    .filter((x): x is string => !!x && x !== "prior_floor");
  models.sort(
    (a, b) =>
      (m[`${dataset}_${b}_pr_auc`].value as number) - (m[`${dataset}_${a}_pr_auc`].value as number),
  );
  return models.map((model) => ({
    model,
    pr_auc: m[`${dataset}_${model}_pr_auc`],
    recall_at_1pct_fpr: m[`${dataset}_${model}_recall_at_1pct_fpr`],
    cost_per_10k: m[`${dataset}_${model}_cost_per_10k`],
  }));
}

export function decisionRows(env: Envelope, dataset: string) {
  return POLICIES.flatMap((policy) => {
    const name =
      policy === "two_way_expected_cost"
        ? `${dataset}_two_way_expected_cost_cost_per_10k`
        : `${dataset}_${policy}_cost_per_10k`;
    const metric = env.metrics[name];
    return metric ? [{ policy, metric }] : [];
  });
}

export function queueRows(env: Envelope) {
  return Object.entries(env.metrics)
    .filter(([name]) => name.startsWith(GAIN_PREFIX))
    .map(([name, metric]) => ({ utilisation: Number(name.slice(GAIN_PREFIX.length)), metric }))
    .sort((a, b) => a.utilisation - b.utilisation);
}

export type StaffingPoint = { analysts: number } & Record<string, number>;

export function staffingRows(env: Envelope): StaffingPoint[] {
  const staffing = env.metrics.staffing?.value as { curve?: StaffingPoint[] } | undefined;
  return staffing?.curve ?? [];
}

export function figureUrls(env: Envelope, figures: string[]): string[] {
  return (env.artifacts ?? [])
    .map((a) => (a.startsWith("results/") ? a : `results/${a}`))
    .filter((a) => a.endsWith(".png") && figures.includes(a))
    .map((a) => `/data/${a}`);
}

export function metricRows(env: Envelope, names: string[]) {
  return names
    .filter((name) => name in env.metrics)
    .map((name) => ({ name, metric: env.metrics[name], text: formatMetric(env.metrics[name]) }));
}

export function find(files: ResultFile[], path: string): ResultFile | undefined {
  return files.find((f) => f.path === path);
}
