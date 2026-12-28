import { describe, expect, it } from "vitest";
import { ARENA_PATH } from "./data";
import { ACTIONS, actionThresholds, cheapest, costCurve, expectedCosts } from "./costs";
import type { ArenaScenario, Costs } from "./types";
import { readEnvelope } from "@/test/repo";

type Case = Costs & { amount: number; step_up: number; decline: number };

const EPS = 1e-9;

describe("cost model port", () => {
  const env = readEnvelope(ARENA_PATH);
  const cases = env.metrics.decision_threshold_cases.value as Case[];

  it("has parity cases to check against", () => {
    expect(cases.length).toBeGreaterThan(10);
  });

  it("matches fraudlab's action thresholds on every recorded case", () => {
    for (const c of cases) {
      const got = actionThresholds(c, c.amount);
      expect(Math.abs(got.step_up - c.step_up), JSON.stringify(c)).toBeLessThan(EPS);
      expect(Math.abs(got.decline - c.decline), JSON.stringify(c)).toBeLessThan(EPS);
    }
  });

  it("reproduces the expected costs the arena firewall recorded", () => {
    const base = env.metrics.base_costs.value as Costs;
    let checked = 0;
    for (const s of env.metrics.scenarios.value as ArenaScenario[]) {
      for (const st of s.steps) {
        if (!st.decision) continue;
        const { probability, amount_cents, expected_cost } = st.decision;
        const got = expectedCosts(probability, amount_cents / 100, base);
        for (const a of ACTIONS) expect(Math.abs(got[a] - expected_cost[a])).toBeLessThan(1e-6);
        checked += 1;
      }
    }
    expect(checked).toBeGreaterThan(0);
  });

  it("breaks ties toward the gentler action", () => {
    const c: Costs = { review_cost: 0, friction_cost: 0, decline_cost: 0, step_up_catch_rate: 1 };
    expect(cheapest(0, 100, c)).toBe(0);
  });

  it("is consistent with its own curve and clamps probabilities", () => {
    const c: Costs = { review_cost: 2, friction_cost: 3, decline_cost: 20, step_up_catch_rate: 1 / 2 };
    expect(expectedCosts(2, 100, c)).toEqual(expectedCosts(1, 100, c));
    const curve = costCurve(c, 100, 10);
    expect(curve).toHaveLength(11);
    expect(curve[0].approve).toBe(0);
    expect(curve[10].decline).toBe(0);
  });
});
