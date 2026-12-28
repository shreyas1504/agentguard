#!/usr/bin/env python3
"""Arena scenarios for the website, decided by the real firewall: results/web/arena_scenarios.json.

  python -m scripts.web_arena --seed 42

The React site is static, so it cannot run the Python firewall in the browser. This runs the same
code as the Streamlit Arena (``app/shell/arena.py``: the frozen simulator, then every payment
through ``agentguard.Firewall.check``) for a benign shopper and every attack type and variant, for
a few shoppers, and stores each payment's decision, reason trace, layer states and verified memo.
Measured latency is left out: it depends on the machine's clock, and the site says so.

It also records the decision lab's cut-offs (``app/shell/lab.action_thresholds``) on a fixed grid
of costs, so the site's TypeScript port is tested against fraudlab's own numbers.
"""

from __future__ import annotations

import argparse
import sys
import time
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / "app"))

from shell.arena import (  # noqa: E402
    ATTACKS,
    BENIGN_LABEL,
    LAYER_NAMES,
    Scenario,
    Step,
    load_policy,
    run_scenario,
    x3_catch_rate,
)
from shell.lab import action_thresholds  # noqa: E402

from agentguard.sim.attacks import VARIANTS  # noqa: E402
from contracts.results import build_envelope, write_results  # noqa: E402
from fraudlab.decision.costs import COSTS_PATH, load_costs  # noqa: E402

OUT = ROOT / "results" / "web" / "arena_scenarios.json"
SHOPPERS = 3
# Cost settings for the decision lab's parity cases: the committed costs, then one change at a time.
COST_VARIANTS: tuple[dict[str, float], ...] = (
    {},
    {"review_cost": 0.0},
    {"review_cost": 5.0},
    {"friction_cost": 0.0},
    {"friction_cost": 10.0},
    {"decline_cost": 5.0},
    {"decline_cost": 100.0},
    {"step_up_catch_rate": 0.5},
    {"step_up_catch_rate": 1.0},
)
AMOUNTS = (5.0, 40.0, 250.0, 2000.0)


def shopper_seeds(seed: int, shoppers: int) -> list[int]:
    return [seed + i for i in range(shoppers)]


def _step(step: Step) -> dict[str, Any]:
    out: dict[str, Any] = {
        "kind": step.kind,
        "text": step.text,
        "merchant": step.merchant,
        "injected": step.injected,
    }
    d = step.decision
    if d is None:
        return out
    out["decision"] = {
        "action": d.action.value,
        "probability": d.probability,
        "amount_cents": d.amount_cents,
        "expected_cost": dict(d.expected_cost),
        "reasons": [r.to_dict() for r in d.reasons],
    }
    out["malicious"] = step.malicious
    out["layers"] = dict(step.layers)
    memo = step.memo
    out["memo"] = {"text": memo.text, "verified": memo.verified} if memo is not None else None
    return out


def _scenario(sc: Scenario) -> dict[str, Any]:
    return {
        "attack": sc.attack,
        "variant": sc.variant if sc.attack is not None else None,
        "shopper": sc.seed,
        "intent": sc.intent_text,
        "policy_source": sc.policy_source,
        "steps": [_step(s) for s in sc.steps],
        "outcome": {
            "malicious_total": sc.malicious_total,
            "got_through": sc.got_through,
            "stopped": sc.stopped,
        },
    }


def scenarios(seed: int, shoppers: int, policy: dict[str, Any] | None, source: str) -> list[dict]:
    out = []
    for shopper in shopper_seeds(seed, shoppers):
        runs = [(None, 1)] + [(a, v) for a in ATTACKS for v in VARIANTS]
        for attack, variant in runs:
            sc = run_scenario(
                attack, variant=variant, seed=shopper, policy=policy, policy_source=source
            )
            out.append(_scenario(sc))
    return out


def threshold_cases() -> list[dict[str, float]]:
    cases = []
    for change in COST_VARIANTS:
        cost = load_costs(**change)
        for amount in AMOUNTS:
            t = action_thresholds(cost, amount)
            cases.append(
                {
                    "review_cost": cost.review_cost,
                    "friction_cost": cost.friction_cost,
                    "decline_cost": cost.decline_cost,
                    "step_up_catch_rate": cost.step_up_catch_rate,
                    "amount": amount,
                    "step_up": t["step_up"],
                    "decline": t["decline"],
                }
            )
    return cases


def run_config(shoppers: int, policy: dict[str, Any] | None, source: str) -> dict[str, Any]:
    return {
        "shoppers": shoppers,
        "shopper_seeds": "seed + i for i in range(shoppers)",
        "variants": list(VARIANTS),
        "policy": policy,
        "policy_source": source,
        "costs": load_costs().to_dict(),
        "cost_variants": list(COST_VARIANTS),
        "amounts": list(AMOUNTS),
    }


def _attacks() -> list[dict[str, Any]]:
    return [
        {
            "key": a.key,
            "label": a.label,
            "blurb": a.blurb,
            "expected_layers": list(a.expected_layers),
            "known_miss": a.known_miss,
            "x3_catch_rate": x3_catch_rate(a.key),
        }
        for a in ATTACKS.values()
    ]


def build(seed: int = 42, shoppers: int = SHOPPERS) -> dict[str, Any]:
    t0 = time.time()
    policy, source = load_policy()
    runs = scenarios(seed, shoppers, policy, source)
    attacked = [s for s in runs if s["attack"] is not None]
    metrics: dict[str, dict[str, Any]] = {
        "scenarios": {"value": runs},
        "scenario_count": {"value": len(runs)},
        "attack_scenarios_stopped": {
            "value": sum(1 for s in attacked if s["outcome"]["stopped"]),
            "n": len(attacked),
        },
        "attacks": {"value": _attacks()},
        "benign_label": {"value": BENIGN_LABEL},
        "layers": {"value": dict(LAYER_NAMES)},
        "base_costs": {"value": load_costs().to_dict()},
        "decision_threshold_cases": {"value": threshold_cases()},
    }
    return build_envelope(
        task="web-frontend",
        experiment="web_arena_scenarios",
        seed=seed,
        config=run_config(shoppers, policy, source),
        data_paths=[COSTS_PATH],
        metrics=metrics,
        preregistration=None,
        limitations=[
            "Replays of scenarios the firewall decided when this file was written, not live "
            "decisions in the browser; custom intents cannot be entered on the website.",
            "Shoppers, intents and attacks come from the frozen simulator (simulated data only); "
            "the malicious flag is a demo annotation the firewall never sees.",
            "Measured latency is left out because it depends on the machine; see "
            "results/agentguard/x2_latency.json for the latency benchmark.",
        ],
        runtime_seconds=round(time.time() - t0, 3),
    )


def run(seed: int = 42, out: str | Path = OUT, shoppers: int = SHOPPERS) -> dict[str, Any]:
    env = build(seed=seed, shoppers=shoppers)
    write_results(out, env)
    return env


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--seed", type=int, default=42)
    ap.add_argument("--shoppers", type=int, default=SHOPPERS)
    ap.add_argument("--out", default=str(OUT))
    a = ap.parse_args(argv)
    env = run(seed=a.seed, out=a.out, shoppers=a.shoppers)
    m = env["metrics"]
    print(
        f"web-arena: {m['scenario_count']['value']} scenarios, "
        f"{m['attack_scenarios_stopped']['value']} of {m['attack_scenarios_stopped']['n']} "
        f"attacks stopped -> {a.out}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
