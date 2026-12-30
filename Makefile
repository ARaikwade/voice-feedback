.PHONY: dev install test test-api test-web lint lint-api lint-web format migrate migration seed

# Postgres, API and web app in Docker, with source changes synced in
dev:
	docker compose up --build --watch

install:
	cd apps/api && uv sync
	cd apps/web && npm ci

test: test-api test-web

test-api:
	cd apps/api && uv run pytest

test-web:
	cd apps/web && npm test

lint: lint-api lint-web

lint-api:
	cd apps/api && uv run ruff check .
	cd apps/api && uv run ruff format --check .

lint-web:
	cd apps/web && npm run lint
	cd apps/web && npm run typecheck

format:
	cd apps/api && uv run ruff check --fix .
	cd apps/api && uv run ruff format .

migrate:
	cd apps/api && uv run alembic upgrade head

# Usage: make migration m="add businesses"
migration:
	cd apps/api && uv run alembic revision --autogenerate -m "$(m)"

# Adds a demo salon, unless it is already there
seed:
	cd apps/api && uv run python -m app.seed
