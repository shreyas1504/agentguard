"""readme-m1: the README's M1 section quotes the M1 results files, never typed numbers."""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "scripts"))

import gen_readme  # noqa: E402

FILES = {
    "results/lab/m1_leaky_vs_honest.json": "simulated",
    "results/lab/m1_leaky_vs_honest_ulb.json": "public_third_party",
}


def section() -> str:
    text = (ROOT / "README.md").read_text()
    return text.split("## Why my first fraud model lied", 1)[1].split("\n## ", 1)[0]


def env(path: str) -> dict:
    return json.loads((ROOT / path).read_text())


def test_the_placeholder_is_gone():
    assert "Numbers will appear here" not in section()


def test_both_datasets_quote_leaky_honest_and_inflation_as_rendered_from_the_files():
    s = section()
    for path, kind in FILES.items():
        e = env(path)
        assert e["data_kind"] == kind
        for key in ("leaky_pr_auc", "honest_pr_auc", "inflation_pr_auc"):
            assert gen_readme.format_metric(e["metrics"][key]) in s, (path, key)
        label = gen_readme._num(e["metrics"]["ablation"]["value"][0]["delta"])
        assert label in s, (path, "label-copy step")


def test_sources_and_preregistration_are_linked_and_the_criteria_outcome_matches():
    s = section()
    for path in FILES:
        assert f"[`{path}`]({path})" in s
        crit = env(path)["metrics"]["preregistered_criteria"]["value"]
        assert all(v for v in crit.values() if isinstance(v, bool))
    assert "(docs/preregistration/m1-leaky-vs-honest.md)" in s
    assert "met every pre-registered criterion" in s


def test_no_untraceable_number():
    assert gen_readme.check(ROOT) == []
