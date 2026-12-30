# readme-m1: README: fill 'Why my first fraud model lied' from the M1 results

## Owner
cursor  (launch 5, priority 37)

## Depends on
- pages-live

## Goal
Replace the README placeholder ('Numbers will appear here once experiment M1 has run') with the M1 result on the simulated stand-in and on ULB: leaky, honest and inflation PR-AUC with CIs, the main ablation steps, and the pre-registered criteria outcome, every number read from results/lab/m1_leaky_vs_honest.json and results/lab/m1_leaky_vs_honest_ulb.json.

## Files allowed
Task focus:
- README.md
- scripts/board_spec.py
- scripts/build_board.py

Everything the owner may touch (enforced by `scripts/check_ownership.py`, branch `agent/cursor/readme-m1`):
- Makefile, pyproject.toml, .github/**, .pre-commit-config.yaml, README.md, LICENSE*
- contracts/**, docs/** (ADRs, preregistration, runbooks, glossary), site/**
- app/Home.py and the shared app shell (app/shell/**), api/**, docker-compose.yml
- scripts/**, .agents/** tooling, tests/root/**
- bookkeeping: `.agents/status/<your tasks>.json`, `.agents/handoff/cursor.md`, `.agents/handoff/drafts/cursor/**`, `.agents/requests.md`, `.agents/DECISIONS_NEEDED.md`, `results/gates/<your tasks>.json`

## Acceptance tests
Write these FIRST (failing), then build. Tests live in `tests/root/readme_m1`.
1. The placeholder line is gone.
2. Leaky, honest and inflation PR-AUC with CIs for both datasets appear exactly as format_metric renders them from the two results files, with their data kinds.
3. Both results files and the M1 pre-registration are linked; the criteria outcome stated matches the files.
4. gen_readme --check passes (no untraceable number).

## Pre-registration
Not required.

## ADRs (drafts go to `.agents/handoff/drafts/cursor/`)
- none for this task

## Results files (none)

## Gate (`make gate TASK=readme-m1`)
```json
{
  "tests": [
    "tests/root/readme_m1"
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
