import type { Action, Costs } from "./types";

// Port of fraudlab/decision/costs.py and app/shell/lab.py `action_thresholds`. Tested against
// fraudlab's own cut-offs, which results/web/arena_scenarios.json records.

export const ACTIONS: Action[] = ["approve", "step_up", "decline"];

const clamp = (p: number) => Math.min(1, Math.max(0, p));

export function expectedCosts(p: number, amount: number, c: Costs): Record<Action, number> {
  const q = clamp(p);
  return {
    approve: q * amount,
    step_up: c.review_cost + (1 - q) * c.friction_cost + q * (1 - c.step_up_catch_rate) * amount,
    decline: (1 - q) * c.decline_cost,
  };
}

/** Index of the cheapest action; ties go to the gentler one, like numpy's argmin. */
export function cheapest(p: number, amount: number, c: Costs): 0 | 1 | 2 {
  const ec = expectedCosts(p, amount, c);
  let best: 0 | 1 | 2 = 0;
  ACTIONS.forEach((a, i) => {
    if (ec[a] < ec[ACTIONS[best]]) best = i as 0 | 1 | 2;
  });
  return best;
}

/** Smallest fraud probability at which step-up (or stricter) and decline become the cheapest. */
export function actionThresholds(c: Costs, amount: number): { step_up: number; decline: number } {
  const at0 = expectedCosts(0, amount, c);
  const at1 = expectedCosts(1, amount, c);
  const lines = ACTIONS.map((k) => [at0[k], at1[k] - at0[k]] as const);
  const points = new Set<number>([0, 1]);
  lines.forEach(([ai, bi], i) => {
    for (const [aj, bj] of lines.slice(i + 1)) {
      if (bi !== bj) {
        const cross = (aj - ai) / (bi - bj);
        if (cross > 0 && cross < 1) points.add(cross);
      }
    }
  });
  const edges = [...points].sort((a, b) => a - b);
  const out = { step_up: 1, decline: 1 };
  for (let i = 0; i < edges.length - 1; i++) {
    const lo = edges[i];
    const hi = edges[i + 1];
    const code = cheapest((lo + hi) / 2, amount, c);
    if (code >= 1) out.step_up = Math.min(out.step_up, lo);
    if (code === 2) out.decline = Math.min(out.decline, lo);
  }
  return out;
}

/** Expected cost of each action across fraud probabilities, for the decision chart. */
export function costCurve(c: Costs, amount: number, steps = 50) {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const p = i / steps;
    return { p, ...expectedCosts(p, amount, c) };
  });
}
