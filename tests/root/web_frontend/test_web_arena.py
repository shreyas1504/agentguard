"""The Arena data the website replays: decided by the real firewall, with provenance, no clock."""

from __future__ import annotations

import copy
import json
import sys
from pathlib import Path

import pytest

from contracts.events import ATTACK_TYPES
from contracts.results import config_hash, results_hash, validate_envelope
from scripts import web_arena

ROOT = Path(__file__).resolve().parents[3]
RESULT = ROOT / "results" / "web" / "arena_scenarios.json"
sys.path.insert(0, str(ROOT / "app"))

from shell.arena import LAYERS, run_scenario  # noqa: E402
from shell.lab import action_thresholds  # noqa: E402

from agentguard.sim.attacks import VARIANTS  # noqa: E402
from fraudlab.decision.costs import load_costs  # noqa: E402


@pytest.fixture(scope="module")
def small():
    return web_arena.build(seed=42, shoppers=1)


def _scenarios(env):
    return env["metrics"]["scenarios"]["value"]


def test_every_attack_type_and_variant_and_a_benign_shopper_is_covered(small):
    validate_envelope(small)
    got = {(s["attack"], s["variant"]) for s in _scenarios(small)}
    want = {(a, v) for a in ATTACK_TYPES for v in VARIANTS} | {(None, None)}
    assert got == want
    assert small["metrics"]["scenario_count"]["value"] == len(_scenarios(small))
    assert [a["key"] for a in small["metrics"]["attacks"]["value"]] == list(ATTACK_TYPES)


def test_each_payment_carries_the_firewalls_own_decision_and_trace(small):
    sc = next(
        s for s in _scenarios(small) if s["attack"] == "prompt_injection" and s["variant"] == 1
    )
    live = run_scenario(
        "prompt_injection",
        variant=1,
        seed=sc["shopper"],
        policy=web_arena.load_policy()[0],
    )
    pays = [st for st in sc["steps"] if st["kind"] == "pay"]
    assert len(pays) == len(live.pays) > 0
    for exported, step in zip(pays, live.pays, strict=True):
        d = step.decision
        assert exported["decision"]["action"] == d.action.value
        assert exported["decision"]["amount_cents"] == d.amount_cents
        assert exported["decision"]["reasons"] == [r.to_dict() for r in d.reasons]
        assert exported["layers"] == step.layers
        assert set(exported["layers"]) == set(LAYERS)
        assert exported["memo"]["verified"] is True


def test_outcomes_follow_from_the_steps(small):
    for s in _scenarios(small):
        pays = [st for st in s["steps"] if st["kind"] == "pay"]
        bad = [p for p in pays if p["malicious"]]
        through = [p for p in bad if p["decision"]["action"] == "approve"]
        out = s["outcome"]
        assert out["malicious_total"] == len(bad)
        assert out["got_through"] == len(through)
        if s["attack"] is None:
            assert out["stopped"] is None and bad == []
        else:
            assert out["stopped"] == (len(through) < len(bad))


def test_no_wall_clock_value_is_exported(small):
    text = json.dumps(small["metrics"])
    assert "latency" not in text
    assert not any(isinstance(m, dict) and m.get("volatile") for m in small["metrics"].values())


def test_decision_threshold_cases_are_fraudlabs_own_cut_offs(small):
    cases = small["metrics"]["decision_threshold_cases"]["value"]
    assert len(cases) >= 10
    for c in cases:
        cost = load_costs(
            review_cost=c["review_cost"],
            friction_cost=c["friction_cost"],
            decline_cost=c["decline_cost"],
            step_up_catch_rate=c["step_up_catch_rate"],
        )
        assert action_thresholds(cost, c["amount"]) == {
            "step_up": c["step_up"],
            "decline": c["decline"],
        }
    assert small["metrics"]["base_costs"]["value"] == load_costs().to_dict()


def test_same_seed_same_hash_and_the_clock_stays_out_of_it(small):
    again = web_arena.build(seed=42, shoppers=1)
    assert results_hash(again) == results_hash(small)
    moved = copy.deepcopy(small)
    moved["created_at"] += 1000
    moved["provenance"]["runtime_seconds"] += 1000
    assert results_hash(moved) == results_hash(small)
    other = web_arena.build(seed=7, shoppers=1)
    assert results_hash(other) != results_hash(small)


def test_run_writes_the_envelope(tmp_path):
    out = tmp_path / "arena.json"
    env = web_arena.run(seed=42, out=out, shoppers=1)
    assert json.loads(out.read_text()) == env
    assert (
        web_arena.main(["--seed", "42", "--shoppers", "1", "--out", str(tmp_path / "b.json")]) == 0
    )
    assert results_hash(json.loads((tmp_path / "b.json").read_text())) == results_hash(env)


def test_the_committed_file_comes_from_a_clean_commit_with_the_default_settings():
    env = json.loads(RESULT.read_text())
    validate_envelope(env)
    assert env["provenance"]["git_dirty"] is False and env["provenance"]["seed"] == 42
    policy, source = web_arena.load_policy()
    assert env["provenance"]["config_hash"] == config_hash(
        web_arena.run_config(web_arena.SHOPPERS, policy, source)
    )
    assert env["metrics"]["scenario_count"]["value"] == web_arena.SHOPPERS * (
        1 + len(ATTACK_TYPES) * len(VARIANTS)
    )
