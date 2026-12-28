# AgentGuard root Makefile. Owned by the integrator (cursor).
# Per-owner targets live in mk/product.mk (claude-a) and mk/lab.mk (claude-b) so nobody
# edits the same file. Run `make help`.

SHELL := /bin/bash
PY ?= $(if $(wildcard .venv/bin/python),.venv/bin/python,python3)
TASK ?=
# Never leak TASK into child processes (a nested `make gate` inside a test would recurse).
unexport TASK

.DEFAULT_GOAL := help
.PHONY: help setup setup-lab setup-app app serve serve-reproduce incident-reproduce site web web-data web-verify bench-release test test-root lint fmt gate reproduce reproduce-slow reproduce-fast reproduce-fast-experiments readme readme-check doctor clean hooks

help:
	@echo "setup        create .venv, install dev + product extras and the git hooks"
	@echo "setup-lab    additionally install the lab extras (claude-b, integrator)"
	@echo "setup-app    additionally install the app extras (integrator)"
	@echo "app          run the Streamlit app (home page + Agent Checkout Arena)"
	@echo "serve        run the scoring API (uvicorn api.app:app; REDIS_URL selects Redis)"
	@echo "site         build the write-up (mkdocs --strict, into build/site) and check its links"
	@echo "web          run the React website locally (frontend/, Vite dev server)"
	@echo "web-data     regenerate the Arena scenarios the website replays (results/web/)"
	@echo "web-verify   install, typecheck, test and build the website exactly as Vercel does"
	@echo "bench-release package and verify AgentPay-Bench v1.0 into dist/"
	@echo "test         run every test (root + product + lab)"
	@echo "lint         ruff check + ruff format --check"
	@echo "fmt          ruff format + ruff check --fix"
	@echo "gate TASK=x  run the task's gate and write results/gates/x.json"
	@echo "reproduce    doctor, then every experiment's reproduce target"
	@echo "doctor       fail if any paid service, secret or non-free dependency is required"

setup:
	python3 -m venv .venv
	.venv/bin/python -m pip install --quiet --upgrade pip
	.venv/bin/python -m pip install --quiet -e ".[dev,product]"
	$(MAKE) hooks

# python.org builds of Python on macOS often lack CA certs; dbt-core fetches a wheel from GitHub at
# install time, so point pip at certifi's bundle (harmless elsewhere).
setup-lab:
	.venv/bin/python -m pip install --quiet certifi
	SSL_CERT_FILE="$$(.venv/bin/python -c 'import certifi; print(certifi.where())')" \
	  .venv/bin/python -m pip install --quiet -e ".[lab]"

setup-app:
	.venv/bin/python -m pip install --quiet -e ".[app]"

app:
	$(PY) -m streamlit run app/Home.py

serve:
	$(PY) -m uvicorn api.app:app --port 8000

serve-reproduce:
	$(PY) -m api.bench --seed 42

incident-reproduce:
	$(PY) -m api.incident --seed 42

site:
	$(PY) -m mkdocs build --strict
	$(PY) scripts/check_links.py --built build/site

web-data:
	$(PY) -m scripts.web_arena --seed 42

web:
	cd frontend && npm ci --no-audit --no-fund && npm run dev

web-verify:
	cd frontend && npm ci --no-audit --no-fund && npm run verify

bench-release:
	$(PY) scripts/package_bench.py build --out dist/agentpay-bench
	$(PY) scripts/package_bench.py verify dist/agentpay-bench

hooks:
	-$(PY) -m pre_commit install --install-hooks >/dev/null 2>&1 || $(PY) -m pre_commit install

test: test-root product-test lab-test

test-root:
	$(PY) -m pytest -q tests/root

lint:
	$(PY) -m ruff check .
	$(PY) -m ruff format --check .

fmt:
	$(PY) -m ruff format .
	$(PY) -m ruff check --fix .

gate:
	@test -n "$(TASK)" || { echo "usage: make gate TASK=<task-id>   (TASK is required)"; exit 2; }
	$(PY) scripts/run_gate.py "$(TASK)"

doctor:
	$(PY) scripts/doctor.py

readme:
	$(PY) scripts/gen_readme.py

readme-check:
	$(PY) scripts/gen_readme.py --check

reproduce: doctor product-reproduce lab-reproduce serve-reproduce incident-reproduce readme
	@echo "reproduce: done"

# CI runs `reproduce` as two parallel jobs (.github/workflows/ci.yml): the slow experiments alone, and everything else.
# Together they run exactly what `reproduce` runs (tests/root/launch4).
REPRODUCE_SLOW := experiments/m05_selection_bias.py
ALL_EXPERIMENTS = $(PRODUCT_REPRODUCE) $(LAB_REPRODUCE)
SLOW_EXPERIMENTS = $(filter $(REPRODUCE_SLOW),$(ALL_EXPERIMENTS))
FAST_EXPERIMENTS = $(filter-out $(REPRODUCE_SLOW),$(ALL_EXPERIMENTS))

reproduce-slow:
	@for c in $(SLOW_EXPERIMENTS); do echo "reproduce[slow]: $$c"; $(PY) $$c || exit 1; done

reproduce-fast-experiments:
	@for c in $(FAST_EXPERIMENTS); do echo "reproduce[fast]: $$c"; $(PY) $$c || exit 1; done

reproduce-fast: reproduce-fast-experiments serve-reproduce incident-reproduce readme

print-%:
	@echo $($*)

clean:
	rm -rf .pytest_cache .ruff_cache .hypothesis .coverage htmlcov

include mk/product.mk
include mk/lab.mk
