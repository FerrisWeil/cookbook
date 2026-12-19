.DEFAULT_GOAL := help
.PHONY: help dev start start-d down down-v logs install build lint test test-search secrets smoke check

PNPM ?= pnpm
COMPOSE ?= docker compose

help: ## Show available commands
	@awk 'BEGIN {FS = ":.*## "}; /^[a-zA-Z0-9_-]+:.*## / {printf "  \033[36m%-14s\033[0m %s\n", $$1, $$2}' $(MAKEFILE_LIST)

dev: ## Run API/MCP (watch, PGlite default) and web (Vite HMR) with zero setup
	bash scripts/dev.sh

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

install: ## Install workspace dependencies
	$(PNPM) install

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
