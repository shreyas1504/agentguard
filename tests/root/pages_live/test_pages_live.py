"""pages-live: the GitHub Pages write-up is live, D-C-3 is closed with its URL, and the docs point at it.

The live check (home and results page return 200) was done by hand when the task ran and is recorded in
D-C-3; these tests check what the repository says, so they run offline in CI.
"""

from __future__ import annotations

import re
import sys
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[3]
URL = "https://shreyas1504.github.io/agentguard/"
DATE = re.compile(r"\d{4}-\d{2}-\d{2}")


def decisions() -> str:
    return (ROOT / ".agents" / "DECISIONS_NEEDED.md").read_text()


def entry(key: str) -> str:
    for block in re.split(r"^(?=## )", decisions(), flags=re.M):
        if block.startswith(f"## {key} "):
            return block
    raise AssertionError(f"no decision entry {key}")


def status(key: str) -> str:
    return entry(key).splitlines()[0].split("status:", 1)[1]


def test_d_c_3_is_closed_with_the_live_url_and_a_date():
    s = status("D-C-3")
    assert s.strip().startswith("closed")
    assert URL in s
    assert DATE.search(s)


def test_the_owner_steps_still_waiting_stay_open():
    for key in ("D-C-1", "D-C-2", "D-C-4", "D-9"):
        assert status(key).strip().startswith("open"), key


def test_the_closed_url_is_the_site_url_mkdocs_builds_for():
    cfg = yaml.safe_load((ROOT / "mkdocs.yml").read_text())
    assert cfg["site_url"] == URL


def test_readme_links_the_live_write_up_and_types_no_result_number():
    readme = (ROOT / "README.md").read_text()
    assert f"]({URL})" in readme
    sys.path.insert(0, str(ROOT / "scripts"))
    import gen_readme

    assert gen_readme.check(ROOT) == []


def test_d12_is_superseded_by_the_vercel_site_and_nothing_was_deployed():
    block = entry("D-12")
    head = block.splitlines()[0]
    assert "superseded by D-C-4" in head
    assert "no Streamlit host" in block
    # m7-app's own check on this entry still holds
    assert "deploy" in block.lower() and "url" in block.lower()


def test_the_video_arena_shot_uses_the_react_site():
    text = (ROOT / "docs" / "launch" / "video-script.md").read_text()
    demo = text.split("## 0:20", 1)[1].split("\n## ", 1)[0]
    assert "`make web`" in demo
    assert "streamlit" not in demo.lower()
