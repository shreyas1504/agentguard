# pages-live: GitHub Pages write-up is live: close D-C-3, link it, retire the Streamlit deploy as the main host

## Owner
cursor  (launch 5, priority 36)

## Depends on
- web-frontend

## Goal
The write-up at https://shreyas1504.github.io/agentguard/ loads (home and results page checked). Close D-C-3 with that URL, link it from README.md, mark D-12 superseded by D-C-4 (Vercel), and make the video script's Arena shot use `make web` (the React site). D-C-1, D-C-2, D-C-4 and D-9 stay open: they need the owner.

## Files allowed
Task focus:
- README.md
- site/index.md
- docs/launch/video-script.md
- tests/root/launch4/test_launch4_gate.py
- scripts/board_spec.py
- scripts/build_board.py

Everything the owner may touch (enforced by `scripts/check_ownership.py`, branch `agent/cursor/pages-live`):
- Makefile, pyproject.toml, .github/**, .pre-commit-config.yaml, README.md, LICENSE*
- contracts/**, docs/** (ADRs, preregistration, runbooks, glossary), site/**
- app/Home.py and the shared app shell (app/shell/**), api/**, docker-compose.yml
- scripts/**, .agents/** tooling, tests/root/**
- bookkeeping: `.agents/status/<your tasks>.json`, `.agents/handoff/cursor.md`, `.agents/handoff/drafts/cursor/**`, `.agents/requests.md`, `.agents/DECISIONS_NEEDED.md`, `results/gates/<your tasks>.json`

## Acceptance tests
Write these FIRST (failing), then build. Tests live in `tests/root/pages_live`.
1. D-C-3 is closed with the live URL and a date; D-C-1, D-C-2, D-C-4 and D-9 are still open.
2. README.md links https://shreyas1504.github.io/agentguard/ and types no result number (gen_readme --check passes).
3. D-12 says it is superseded by D-C-4 and that no Streamlit host is deployed.
4. The video script's Arena shot says `make web`, not the Streamlit app; every number in it still traces to its results files.

## Pre-registration
Not required.

## ADRs (drafts go to `.agents/handoff/drafts/cursor/`)
- none for this task

## Results files (none)

## Gate (`make gate TASK=pages-live`)
```json
{
  "tests": [
    "tests/root/pages_live"
  ],
  "min_tests": 4,
  "lint": [
    "scripts",
    "contracts",
    "app",
    "api",
    "tests/root"
  ],
  "regression": [
    "tests/root"
  ]
}
```

## Definition of done
- Acceptance tests were written first, are listed in this card, and all pass.
- `make gate TASK=<id>` is green on the final commit (ruff, task tests, regression, >= 80% coverage on the task's modules).
- Runs end to end through its public entry point (`make` target, Dagster asset, API route or app page), not only a notebook.
- Deterministic: two runs with the same seed give identical results hashes.
- Every number written anywhere comes from a results JSON with provenance (see contracts/results.py).
- ADR draft and lab-notebook entry saved under .agents/handoff/drafts/<worker>/ (the integrator finalizes them into docs/).
- PR is open from agent/<worker>/<task>, `scripts/agent_done <id>` succeeded, and a `## <id>` handoff section exists.
