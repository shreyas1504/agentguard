# Deploying the app (free hosts)

## The website on Vercel (main deployment)

The public website is the React app in `frontend/` (Vite, React, TypeScript, Tailwind). It is fully
static: at build time `frontend/scripts/bundle-results.mjs` reads the committed `results/` folder
into `frontend/public/data/results.json` (never committed), and every page renders from that file.
The Agent Checkout Arena replays scenarios the real firewall decided when
`results/web/arena_scenarios.json` was written (`make web-data`), so there is no server, no cold
start, no database and no secret.

1. Sign in at vercel.com with the GitHub account that can read the repository (the free Hobby plan).
2. **Add New** > **Project** > import `shreyas1504/agentguard`.
3. Leave the root directory as the repository root and the framework preset as **Other**: the root
   `vercel.json` sets the install command, the build command (`cd frontend && npm run build`), the
   output directory (`frontend/dist`) and the single-page-app rewrite. Add no environment variables.
4. Deploy. Every push to `main` redeploys; pull requests get preview URLs.

Locally: `make web` serves the site with hot reload, and `make web-verify` installs, typechecks,
tests and builds it exactly as Vercel and CI do. After a rerun changes `results/`, the next build
picks the new numbers up with no code change.

Creating the Vercel project needs the owner's account, so it is a manual step, logged in
`.agents/DECISIONS_NEEDED.md`. Record the URL there once it loads.

## The Streamlit app (kept as a second front end)

The Streamlit app (`app/Home.py` plus `app/pages/`) needs no backend, no database, no API key and no
upload: the Agent Checkout Arena runs the real firewall in-process, and every other page reads the
committed `results/` folder. Either free host below works; both put idle apps to sleep, which is why
the Arena shows a wake-up note.

What the app needs at runtime:

- A current Python 3 (as pinned in `pyproject.toml`) and `pip install -e ".[product,app]"`, which `app/requirements.txt` does.
- The `results/` folder from the repository (committed; nothing is generated at start-up).
- No secrets and no environment variables. `AGENTGUARD_RESULTS_DIR` exists only for tests.

## Streamlit Community Cloud

1. Sign in at share.streamlit.io with the GitHub account that can read the repository.
2. **Create app** > **Deploy a public app from GitHub**: repository `shreyas1504/agentguard`,
   branch `main`, main file path `app/Home.py`.
3. Advanced settings: the newest Python the host offers. Leave secrets empty.
4. Deploy. The host installs `app/requirements.txt` (it sits next to the main file) and starts
   `streamlit run app/Home.py`.

## Hugging Face Space (Docker)

1. Create a Space with the **Docker** SDK (blank template), public, free CPU hardware.
2. Push a copy of this repository to the Space, with `app/Dockerfile` copied to the Space root as
   `Dockerfile`, and add this front matter at the top of the Space's `README.md`:

   ```yaml
   ---
   title: AgentGuard
   sdk: docker
   app_port: 7860
   ---
   ```

3. The Space builds the image (`pip install -e ".[product,app]"`) and serves
   `streamlit run app/Home.py` on port 7860.

Locally, the same image: `docker build -f app/Dockerfile -t agentguard-app .` and
`docker run -p 7860:7860 agentguard-app`, then open localhost:7860.

## Checking a deployment

Open the URL with no upload and no sign-in. The home page, the Arena and the five lab pages
(results overview, leaky vs honest, leaderboard, decision lab, queue simulator) must render with the
honesty banner and no "Could not read" errors. `tests/root/m7_app` runs the same checks against the
committed results with Streamlit's AppTest.

Creating the hosted app needs the owner's account, so it is a manual step, logged as D-12 in
`.agents/DECISIONS_NEEDED.md`. Record the URL there once it loads.

The scoring API (`api/`, `docker-compose.yml`) is separate: it needs a Redis server, so it is not
part of the free app deployment.
