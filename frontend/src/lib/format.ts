import type { Metric } from "./types";

/** Same rules as app/shell/results.py `_num`: ints with separators, floats to four places. */
export function num(x: unknown): string {
  if (x === null || x === undefined) return "n/a";
  if (typeof x === "boolean") return x ? "True" : "False";
  if (typeof x === "number") {
    if (!Number.isFinite(x)) return String(x);
    return Number.isInteger(x) ? x.toLocaleString("en-US") : x.toFixed(4);
  }
  return String(x);
}

/** Value with its confidence interval when the file has one (app/shell/results.py `format_metric`). */
export function formatMetric(metric: Metric | undefined): string {
  if (!metric || metric.value === null || metric.value === undefined) return "n/a";
  const v = metric.value;
  let text = typeof v === "object" ? JSON.stringify(v) : num(v);
  if (typeof metric.ci_low === "number" && typeof metric.ci_high === "number") {
    text += ` [${num(metric.ci_low)}, ${num(metric.ci_high)}]`;
  }
  return text;
}

export function isScalar(metric: Metric): boolean {
  const v = metric.value;
  return v === null || ["number", "string", "boolean"].includes(typeof v);
}

/** A share as a percentage with one decimal place (computed, never typed in). */
export function pct(x: unknown, digits = 1): string {
  return typeof x === "number" && Number.isFinite(x) ? `${(x * 100).toFixed(digits)}%` : "n/a";
}

export function money(cents: number): string {
  return (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
}

export function usd(x: unknown, digits = 0): string {
  return typeof x === "number" && Number.isFinite(x)
    ? x.toLocaleString("en-US", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: digits,
        minimumFractionDigits: digits,
      })
    : "n/a";
}

export function short(hash: string | undefined, n: number): string {
  return hash ? hash.slice(0, n) : "n/a";
}

export function humanize(key: string): string {
  return key.replace(/_/g, " ");
}

export function value<T = number>(metric: Metric | undefined): T | undefined {
  return metric?.value as T | undefined;
}
