# Contributing

Keep docs aligned with the current state of the repo. Put area-specific details in that directory's `README.md` or the matching living doc in [docs/](docs/README.md).

## Git

Before starting work on `master` or branching from `master`, always fetch and pull the latest `origin/master` (`git fetch origin && git pull --ff-only origin master`). Never base new work on a stale local `master`.

## Checks

`pnpm` is the only JS package manager. CI runs the same scripts:

```bash
make check        # lint, unit tests, build, gitleaks, pnpm audit
make smoke        # docker compose up --build + health/MCP probes
make test-search  # Playwright search tests
```

## Secrets

This repository is public. Never commit `.env`, tokens, Tailscale keys, real recipes, or personal notes. Use placeholders in `.env.example`.

## Security review

Check changes touching dependencies, auth, tokens, network, Compose, or logging against [docs/security-review.md](docs/security-review.md).

## Local stack

```bash
make start        # or: docker compose up --build
```

Use `deploy/nas/docker-compose.yml` only on the Unraid NAS (no published host ports, Tailscale only).
