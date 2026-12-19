.DEFAULT_GOAL := help
.PHONY: help dev start start-d down down-v logs install build lint test test-search secrets smoke check

PNPM ?= corepack pnpm
COMPOSE ?= docker compose

help: ## Show available commands
	@awk 'BEGIN {FS = ":.*## "}; /^[a-zA-Z0-9_-]+:.*## / {printf "  \033[36m%-14s\033[0m %s\n", $$1, $$2}' $(MAKEFILE_LIST)

dev: ## Run API/MCP (watch, PGlite default) and web (Vite HMR) with zero setup
	PNPM="$(PNPM)" bash scripts/dev.sh

start: ## Start full local stack (web, API, Postgres, MCP)
	$(COMPOSE) up --build

start-d: ## Start full local stack in the background and wait for health
	$(COMPOSE) up --build -d --wait

down: ## Stop local stack
	$(COMPOSE) down

down-v: ## Stop local stack and delete local Postgres volume
	$(COMPOSE) down -v

logs: ## Follow local stack logs
	$(COMPOSE) logs -f

install: ## Install workspace dependencies (checks pnpm version matches package.json)
	@ver="$$($(PNPM) --version)"; \
	case "$$ver" in 12.*) ;; *) echo "Expected pnpm 12.x (got $$ver). Run 'corepack enable' or use PNPM='corepack pnpm'." >&2; exit 1;; esac
	$(PNPM) install --frozen-lockfile

build: ## Build all packages
	$(PNPM) build

lint: ## Type-check all packages
	$(PNPM) lint

test: ## Run unit tests
	$(PNPM) test

test-search: ## Run Playwright search tests
	$(PNPM) test:search

secrets: ## Run gitleaks secret scan
	$(PNPM) secrets

smoke: ## Run full-stack smoke test
	$(PNPM) smoke

check: ## Run lint, tests, build, secrets, and audit checks
	$(PNPM) check
