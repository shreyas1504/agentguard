import { describe, expect, it } from "vitest";
import { formatMetric, humanize, isScalar, money, num, pct, short } from "./format";
import { area, criteriaSummary, figureUrls, leaderboardRows, queueRows } from "./lab";
import type { Envelope } from "./types";

const envelope = (metrics: Envelope["metrics"], artifacts: string[] = []): Envelope => ({
  schema_version: "1",
  task: "t",
  experiment: "e",
  created_at: 0,
  preregistration: null,
  provenance: { git_sha: "abcdef1234", git_dirty: false, config_hash: "c", data_hash: "d", seed: 1 },
  metrics,
  data_kind: "simulated",
  limitations: [],
  artifacts,
});

describe("format", () => {
  it("formats numbers like the Streamlit shell", () => {
    expect(num(1234567)).toBe("1,234,567");
    expect(num(2 / 3)).toBe((2 / 3).toFixed(4));
    expect(num(true)).toBe("True");
    expect(num(undefined)).toBe("n/a");
  });

  it("adds the confidence interval when the file has one", () => {
    const m = { value: 1 / 4, ci_low: 1 / 8, ci_high: 3 / 8 };
    expect(formatMetric(m)).toBe(`${num(1 / 4)} [${num(1 / 8)}, ${num(3 / 8)}]`);
    expect(formatMetric({ value: null })).toBe("n/a");
    expect(formatMetric({ value: { a: 1 } })).toBe('{"a":1}');
  });

  it("formats shares, money, hashes and keys", () => {
    expect(pct(1 / 4, 0)).toBe(`${25}%`);
    expect(pct("x")).toBe("n/a");
    expect(money(12345)).toMatch(/^\$123\.45$/);
    expect(short("abcdef", 3)).toBe("abc");
    expect(humanize("step_up")).toBe("step up");
    expect(isScalar({ value: [1] })).toBe(false);
  });
});

describe("lab tables", () => {
  it("ranks models by PR-AUC and skips the prior floor", () => {
    const env = envelope({
      sim_a_pr_auc: { value: 1 / 5 },
      sim_b_pr_auc: { value: 4 / 5 },
      sim_prior_floor_pr_auc: { value: 1 / 100 },
    });
    expect(leaderboardRows(env, "sim").map((r) => r.model)).toEqual(["b", "a"]);
  });

  it("groups files by their folder under results/", () => {
    expect(area("results/lab/m1.json")).toBe("lab");
    expect(area("results/arena_coldstart.json")).toBe("results");
  });

  it("counts nested pre-registered criteria", () => {
    const env = envelope({
      preregistered_criteria: { value: { a: { pass: true }, b: { c: false, d: true }, note: "text" } },
    });
    expect(criteriaSummary(env)).toEqual([2, 3]);
    expect(criteriaSummary(envelope({}))).toBeNull();
  });

  it("sorts queue gains by utilisation and keeps only shipped figures", () => {
    const env = envelope(
      { gain_expected_loss_vs_fifo_rho_2: { value: 2 }, gain_expected_loss_vs_fifo_rho_1: { value: 1 } },
      ["lab/figures/a.png", "results/lab/figures/b.png", "lab/x.json"],
    );
    expect(queueRows(env).map((r) => r.utilisation)).toEqual([1, 2]);
    expect(figureUrls(env, ["results/lab/figures/a.png"])).toEqual(["/data/results/lab/figures/a.png"]);
  });
});
