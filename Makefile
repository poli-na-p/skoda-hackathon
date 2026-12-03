.PHONY: setup ingest demo run stop dev test e2e typecheck seed shell reset logs

COMPOSE = docker compose
DEV = $(COMPOSE) run --rm -T dev

# Build images, install dependencies, create the database and seed test data.
setup:
	@test -f .env || (echo "Missing .env. Run: cp .env.example .env" && exit 1)
	$(COMPOSE) build app dev
	$(COMPOSE) up -d db
	$(DEV) sh -c "npm ci --no-audit --no-fund && npx prisma generate && npx prisma migrate deploy && npm run db:seed"

# Read data/raw, extract text, generate missions into data/processed and load them.
ingest:
	$(COMPOSE) up -d db
	$(DEV) npm run ingest

# Give the demo pilot example progress (first DEMO_STAGES topics, default 2).
demo:
	$(DEV) npm run demo

# Start the production app (http://localhost:3000) and the background worker.
run:
	$(COMPOSE) up --build app worker

stop:
	$(COMPOSE) down

# Dev server with hot reload on http://localhost:3001.
dev:
	$(COMPOSE) up -d db
	$(COMPOSE) run --rm --service-ports dev npm run dev

test:
	$(DEV) npm test

typecheck:
	$(DEV) npm run typecheck

e2e:
	$(COMPOSE) up -d db
	$(COMPOSE) run --rm -T e2e

seed:
	$(DEV) npm run db:seed

shell:
	$(COMPOSE) run --rm dev bash

logs:
	$(COMPOSE) logs -f app worker

# Deletes the database volume. Asks first.
reset:
	@read -p "Delete the local database? [y/N] " a && [ "$$a" = y ] && $(COMPOSE) down -v || echo "Cancelled"
