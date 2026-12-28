# web-frontend: React + TypeScript website on Vercel: landing, Agent Checkout Arena, lab pages, results explorer

## Owner
cursor  (launch 5, priority 35)

## Depends on
- launch4-gate

## Goal
A static React + TypeScript site (Vite, Tailwind, Recharts) in frontend/, deployed on Vercel at $0. Lab and results pages read results/**/*.json at build time; the Arena replays scenarios the real firewall decided, written to a results envelope with provenance. The Streamlit app stays. Creating the Vercel project is an owner step logged in DECISIONS_NEEDED.

## Files allowed
Task focus:
- frontend/**
- vercel.json
- scripts/web_arena.py
- results/web/arena_scenarios.json
- scripts/board_spec.py
- scripts/build_board.py
- Makefile
- .github/workflows/**
- docs/deploy.md
- README.md
- .gitignore

Everything the owner may touch (enforced by `scripts/check_ownership.py`, branch `agent/cursor/web-frontend`):
- Makefile, pyproject.toml, .github/**, .pre-commit-config.yaml, README.md, LICENSE*
- contracts/**, docs/** (ADRs, preregistration, runbooks, glossary), site/**
- app/Home.py and the shared app shell (app/shell/**), api/**, docker-compose.yml
- scripts/**, .agents/** tooling, tests/root/**
- bookkeeping: `.agents/status/<your tasks>.json`, `.agents/handoff/cursor.md`, `.agents/handoff/drafts/cursor/**`, `.agents/requests.md`, `.agents/DECISIONS_NEEDED.md`, `results/gates/<your tasks>.json`

## Acceptance tests
Write these FIRST (failing), then build. Tests live in `tests/root/web_frontend`.
1. python -m scripts.web_arena --seed 42 writes a valid results envelope: every attack type and variant plus benign shoppers, each payment with the firewall's decision, reason trace and layer states, no wall-clock values; two runs give the same hash.
2. The frontend's results bundle is generated from results/ at build time and skips gate records and artifacts like app/shell/results.py does.
3. The decision lab's TypeScript cut-offs equal fraudlab's action_thresholds on the cases recorded in the arena envelope.
4. No result-like number is hard-coded in frontend/src (gen_readme's rule).
5. npm run verify (typecheck, vitest, production build) passes; vercel.json serves the SPA from frontend/dist.

## Pre-registration
Not required.

## ADRs (drafts go to `.agents/handoff/drafts/cursor/`)
- none for this task

## Results files
- `results/web/arena_scenarios.json` (contracts results envelope, with provenance; produced by `python -m scripts.web_arena --seed 42`)

## Gate (`make gate TASK=web-frontend`)
```json
{
  "tests": [
    "tests/root/web_frontend"
  ],
  "min_tests": 6,
  "lint": [
    "scripts",
    "contracts",
    "app",
    "api",
    "tests/root"
  ],
  "regression": [
    "tests/root"
  ],
  "coverage": {
    "paths": [
      "scripts/web_arena.py"
    ],
    "min": 80
  },
  "results": [
    "results/web/arena_scenarios.json"
  ],
  "reproduce": "{python} -m scripts.web_arena --seed 42",
  "commands": [
    [
      "make",
      "web-verify"
    ]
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
