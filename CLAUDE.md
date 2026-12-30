# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A voice feedback SaaS for Indian salons, clinics and restaurants. So far it has the database tables, a marketing site with a demo request form, health checks, a status page, the customer feedback page and its API routes, a job worker, transcription and tooling. Analysis of transcripts, login and billing do not exist yet.

- `apps/web`: Next.js (App Router), TypeScript, Tailwind, shadcn/ui. Uses npm.
- `apps/api`: FastAPI, SQLAlchemy 2, Alembic, Python 3.12. Uses uv.

The apps are independent. There is no root `package.json` or monorepo tool, so run npm and uv commands inside the app's folder.

## Commands

From the root, with make and Docker:

| Command | What it does |
| --- | --- |
| `make dev` | Runs Postgres, storage, the API (:8000), the worker and the web app (:3000) in Docker, syncing source changes |
| `make install` | Installs both apps' dependencies on the host |
| `make test` | Runs all tests (`test-api` or `test-web` for one app) |
| `make lint` | Runs ruff, ESLint and the TypeScript check (`lint-api` or `lint-web` for one app) |
| `make format` | Fixes and formats the Python code |
| `make migrate` | Applies migrations |
| `make migration m="add businesses"` | Generates a migration from model changes |
| `make seed` | Adds a demo salon with 3 branches, 6 staff and a QR code for each, unless it is already there. Then open `/q/demo-baner` |
| `make worker` | Runs background jobs, if `make dev` is not running |

Every target except `dev` runs on the host, not in a container. `migrate`, `migration`, `seed` and `worker` need Postgres running.

Without make, in `apps/api`:

```
uv sync
uv run uvicorn app.main:app --reload
uv run pytest
uv run pytest tests/test_health.py::test_health    # one test
uv run ruff check . && uv run ruff format --check .
uv run alembic upgrade head
uv run python -m app.seed
uv run python -m app.worker
uv run python -m ai.compare_modes    # transcribes evals/audio in both modes; uses Sarvam credits
```

In `apps/web`:

```
npm ci
npm run dev
npm test
npx vitest run src/lib/api.test.ts -t "is down"    # one file, filtered by test name
npm run lint
npm run typecheck
npm run build
```

## How it fits together

**The customer feedback page is `/q/[code]`.** Its components are in `apps/web/src/components/feedback`. It must load under 150 KB of gzipped JavaScript, nearly all of it already used by React and Next.js, so do not import `components/ui` there. The Google review link must be shown to every customer, whatever their rating.

**The web app calls the API only from the server.** The browser never contacts FastAPI, so the API has no CORS setup. API calls go in `apps/web/src/lib/api.ts`, which imports `server-only` and reads `API_URL`. In Docker that is `http://api:8000`, which a browser could not reach. Feedback uploads go through the route handler `apps/web/src/app/api/feedback/route.ts`.

**Next.js runs with `cacheComponents` on.** Pages are prerendered, so a component that fetches live data must sit inside `<Suspense>`. `apps/web/src/app/status/page.tsx` shows the pattern. This Next.js version may differ from what you know: read the guides in `apps/web/node_modules/next/dist/docs/` first. `next dev` rewrites `apps/web/AGENTS.md`, so do not edit that file's generated blocks.

**Marketing site.** `/`, `/privacy` and `/terms` are in `src/app/(marketing)`, with their sections in `src/components/marketing`. They are fully static, so keep live data out of them. The feedback page links to `/privacy` too. Plans, testimonials and the trial link are in `src/config`. The testimonials section is hidden while its list is empty.

**Demo requests.** The form calls a server action (`src/app/actions.ts`), which posts to `POST /demo-requests`. The API holds the validation rules. The web app only maps the fields in a 422 response to messages, in `src/lib/demo-request.ts`, so keep field names the same on both sides.

**`POST /public/feedback` is public and trusts nothing the browser says.** `app/audio.py` measures a recording's length from its audio packets. A recording is stored as `org/branch/date/feedback.ext` (UTC date) before its row is saved. Typed text goes in `transcript`; only recordings get a `transcribe` job.

**`GET /public/qr/{code}` adds one to the code's `scans`**, so call it once per page view, and never to check that a code exists.

**Rate limits** are counted in Postgres (`app/rate_limit.py`), per QR code and per IP address. The web app passes on `X-Forwarded-For`, and Uvicorn believes it only from addresses in `FORWARDED_ALLOW_IPS`. Production must list the web app and any proxies there, or all customers count as one address.

**Background jobs** are rows in `jobs`. Add one with `enqueue` in the same transaction as the change it belongs to. `app/worker.py` runs them with the functions in `HANDLERS`, and leaves types without a handler queued. A failed job is retried 3 times, after 30 seconds, 2 minutes and 8 minutes. One that raises `JobPostponed` runs again after the delay it names, without using up a retry. A job may run twice, so handlers must be safe to repeat, and must finish within `LEASE` in `app/jobs.py`.

**Transcription** is in `apps/api/ai/sarvam.py`. Keep the Sarvam SDK's own retries off: they leave out the model, mode and language. `transcribe` jobs stay queued while `SARVAM_API_KEY` is unset, and are postponed when Sarvam is out of credits (402) or rate limited (429).

**Database access is synchronous.** Routes that use the database are plain `def` functions and get a session from `get_session` in `apps/api/app/db.py`. `get_session` does not commit; routes that write must.

**Owner data is read through `OwnerQueries`** in `apps/api/app/owner_queries.py`. It checks that the user owns the organization and limits every query to it. Do not query the models directly in owner routes. A new public method needs an entry in `tests/test_owner_queries.py`, or a test fails.

**Migrations.** Models are in `app/models.py` and inherit from `Base` in `app/db.py`. Import each new model module in `alembic/env.py`, or autogenerate will not see its tables. `make dev` applies migrations when the API container starts, not when a new migration file syncs in; run `make migrate` for that.

## Settings

Everything has a local default, so no `.env` file is needed to start. Each `.env.example` lists what can be changed:

- Root `.env`: Postgres credentials, host ports and the worker's `SARVAM_API_KEY`, read by Docker Compose.
- `apps/api/.env`: `DATABASE_URL`, the `S3_*` storage settings, `SARVAM_API_KEY` and the rate limits, for running on the host. Alembic uses it too, not `alembic.ini`.
- `apps/web/.env.local`: `API_URL`, for running on the host.

If you change the database credentials or port in the root `.env`, change `apps/api/.env` to match.

## Tests

API tests marked `integration` need a real Postgres and are skipped unless `TEST_DATABASE_URL` is set as an environment variable (not in `.env`). CI always sets it. The S3 storage test likewise needs `TEST_S3_ENDPOINT_URL`, such as the storage container from `make dev`. They migrate that database themselves; use a separate, empty one, not the development database. Other API tests replace `get_session` through `app.dependency_overrides`. `tests/fakes.py` has a fake storage and a fake job runner.

Web tests sit next to the code they cover. Vitest cannot render async Server Components, so keep logic in plain functions and synchronous components.

CI (`.github/workflows/ci.yml`) runs the same lint and tests, plus migrations against Postgres and a web build.
