# `db`

Postgres SQL migrations, init scripts, and seed data.

- `migrations/NNNN_name.sql` — applied in sorted filename order by `apps/api` on startup and recorded in `schema_migrations`.
- `seed.sql` — idempotent seed applied after migrations on startup.
- `init/` — Postgres first-boot initialization scripts (when used).
