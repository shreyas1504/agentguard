"""The React site: its results bundle mirrors the app's loader, no result is typed into the code."""

from __future__ import annotations

import json
import shutil
import subprocess
import sys
from pathlib import Path

import pytest

from scripts import gen_readme

ROOT = Path(__file__).resolve().parents[3]
WEB = ROOT / "frontend"
BUNDLER = WEB / "scripts" / "bundle-results.mjs"
sys.path.insert(0, str(ROOT / "app"))

from shell.results import load_results  # noqa: E402

NODE = shutil.which("node")
# CSS sizes (recharts containers, centring); never results.
CSS_ALLOWED = {"100%", "50%"}


def _bundle(root: Path, out: Path) -> dict:
    assert NODE, "node is required to build the website (see docs/deploy.md)"
    r = subprocess.run(
        [NODE, str(BUNDLER), "--root", str(root), "--out", str(out)],
        capture_output=True,
        text=True,
        check=False,
    )
    assert r.returncode == 0, r.stdout + r.stderr
    return json.loads(out.read_text())


MAX_SAFE_INTEGER = 2**53 - 1


def _as_shipped(node):
    """What the browser must see: integers beyond JavaScript's exact range as their exact digits."""
    if isinstance(node, dict):
        return {k: _as_shipped(v) for k, v in node.items()}
    if isinstance(node, list):
        return [_as_shipped(v) for v in node]
    if isinstance(node, int) and not isinstance(node, bool) and abs(node) > MAX_SAFE_INTEGER:
        return str(node)
    return node


def test_the_bundle_holds_exactly_the_envelopes_the_app_loads(tmp_path):
    bundle = _bundle(ROOT, tmp_path / "results.json")
    loaded = load_results(ROOT / "results")
    want = sorted(p.path.relative_to(ROOT).as_posix() for p in loaded.ok)
    assert sorted(f["path"] for f in bundle["files"]) == want
    by_path = {f["path"]: f["envelope"] for f in bundle["files"]}
    for item in loaded.ok:
        assert by_path[item.path.relative_to(ROOT).as_posix()] == _as_shipped(item.envelope)
    assert not any(p.startswith("results/gates/") for p in by_path)


def test_big_integers_keep_every_digit(tmp_path):
    env = json.loads((ROOT / "results" / "lab" / "m2_parity.json").read_text())
    big = 16462501408381340549
    env["metrics"]["big"] = {"value": {"seed": big, "negative": -big, "small": 7, "text": "1e999"}}
    env["metrics"]["edge"] = {"value": [MAX_SAFE_INTEGER, MAX_SAFE_INTEGER + 1, 1.5e300]}
    (tmp_path / "results" / "lab").mkdir(parents=True)
    (tmp_path / "results" / "lab" / "big.json").write_text(json.dumps(env))
    bundle = _bundle(tmp_path, tmp_path / "out.json")
    metrics = bundle["files"][0]["envelope"]["metrics"]
    assert metrics["big"]["value"] == {
        "seed": str(big),
        "negative": str(-big),
        "small": 7,
        "text": "1e999",
    }
    assert metrics["edge"]["value"] == [MAX_SAFE_INTEGER, str(MAX_SAFE_INTEGER + 1), 1.5e300]


def test_the_bundle_reports_broken_files_and_works_with_no_results(tmp_path):
    (tmp_path / "results" / "lab").mkdir(parents=True)
    (tmp_path / "results" / "lab" / "bad.json").write_text("{not json")
    (tmp_path / "results" / "lab" / "partial.json").write_text('{"task": "x"}')
    bundle = _bundle(tmp_path, tmp_path / "out.json")
    assert bundle["files"] == []
    assert sorted(p["path"] for p in bundle["problems"]) == [
        "results/lab/bad.json",
        "results/lab/partial.json",
    ]
    empty = tmp_path / "empty"
    empty.mkdir()
    assert _bundle(empty, tmp_path / "none.json") == {"files": [], "problems": [], "figures": []}


def test_figures_referenced_by_envelopes_are_copied_for_the_site(tmp_path):
    bundle = _bundle(ROOT, tmp_path / "results.json")
    for fig in bundle["figures"]:
        assert (ROOT / fig).is_file() and fig.endswith(".png")


def _source_files() -> list[Path]:
    return sorted(
        p for p in (WEB / "src").rglob("*") if p.suffix in {".ts", ".tsx", ".css"} and p.is_file()
    )


def test_no_result_like_number_is_typed_into_the_frontend_source():
    files = _source_files()
    assert len(files) > 10
    hits = []
    for p in files:
        for n, line in enumerate(p.read_text().splitlines(), 1):
            for m in [*gen_readme.DECIMAL.finditer(line), *gen_readme.PERCENT.finditer(line)]:
                if m.group(0) not in CSS_ALLOWED:
                    hits.append(f"{p.relative_to(ROOT)}:{n}: {m.group(0)}")
    assert hits == []


def test_the_number_check_catches_a_typed_in_result(tmp_path):
    line = 'const catchRate = "0.8583"; const share = "12.5%"; width="100%"'
    toks = [
        m.group(0) for m in [*gen_readme.DECIMAL.finditer(line), *gen_readme.PERCENT.finditer(line)]
    ]
    assert [t for t in toks if t not in CSS_ALLOWED] == ["0.8583", "12.5%"]


def test_vercel_serves_the_spa_from_the_frontend_build():
    cfg = json.loads((ROOT / "vercel.json").read_text())
    assert cfg["outputDirectory"] == "frontend/dist"
    assert "frontend" in cfg["buildCommand"] and "build" in cfg["buildCommand"]
    assert any(r["destination"] == "/index.html" for r in cfg["rewrites"])
    pkg = json.loads((WEB / "package.json").read_text())
    assert {"verify", "build", "test", "typecheck"} <= set(pkg["scripts"])
    assert "bundle-results" in pkg["scripts"]["prebuild"]


def test_the_generated_bundle_is_never_committed():
    ignored = subprocess.run(
        ["git", "check-ignore", "-q", "frontend/public/data/results.json"],
        cwd=ROOT,
        check=False,
    )
    assert ignored.returncode == 0
    tracked = subprocess.run(
        ["git", "ls-files", "frontend/public/data", "frontend/node_modules", "frontend/dist"],
        cwd=ROOT,
        capture_output=True,
        text=True,
        check=True,
    ).stdout
    assert tracked.strip() == ""


@pytest.mark.parametrize("page", ["Home", "Arena", "Lab", "Results"])
def test_every_main_page_exists(page):
    assert (WEB / "src" / "pages" / f"{page}.tsx").is_file()
