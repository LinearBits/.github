# SQL & Database Standard (PostgreSQL & SQLite)

Applies to `linear-bits/backend/db/`, `linear-erp/backend`, `linear-job/backend/db/migrations/jobs/`,
Python DB access, `linear-video` SQLite catalog, and `drive-companion` `expo-sqlite`.

## 1. Canonical Ownership & Migrations (PostgreSQL)

- **`linear-bits/backend/db/`** is the single canonical home for migrations (`migrations/`), seeds
  (`seeds/`), and queries (`queries/`), except `linear-job` which owns `backend/db/migrations/jobs/`
  (registered through `backend/shared/migrate`).
- **Table ownership:** Every table belongs to one schema/domain declared in
  `linear-bits/backend/db/ownership.yaml`, enforced by `table_ownership_test.go` across all Go
  repos. Cross-domain writes go through the owning domain's interface or event — never direct SQL
  into another domain's tables.
- **Migration safety:**
  - Always apply via `scripts/migrate-db.sh` — **never** run ad-hoc production SQL as a migration
    substitute.
  - Back up the target database before deploying migration changes.
  - Keep migrations **forward-only, idempotent where possible, and expand-and-contract** for
    zero-downtime changes (add nullable column → backfill → add constraint/index concurrently →
    switch reads/writes → drop old column in a later release).
  - Never edit a migration file that has already been applied in production.

## 2. Query Construction & SQL Injection Defense

Aligns with `linear-bits/.agents/skills/safe-sql-execution/SKILL.md`:

- **Static queries:** Use **`sqlc` v2** (`emit_interface: true`, `sql_package: "pgx/v5"`) in Go, or
  parameterized `%s` queries in Python (`psycopg`).
- **Dynamic identifiers (Go):** **NEVER** pass raw strings into `fmt.Sprintf("SELECT ... %s", table)`.
  Wrap with `pgkit.QuoteIdent(...)` or `pgkit.QuoteQualifiedIdent(schema, table)` and compose with
  `pgkit.SafeSQL` / `pgkit.JoinSQL` (`backend/shared/pgkit/safesql.go`).
- **Values:** Always bind user/runtime values as parameters (`$1, $2, ...` / `%s` / `?`) — never
  interpolate raw strings into SQL.
- **Explicit schema qualification:** Qualify tables inside sibling suites (`linear_job.*`, ERP
  suite schemas) so `search_path` drift can never hit the wrong table.

## 3. Schema Design, Multi-Tenancy & RLS

- Choose strict, fitting Postgres types (`uuid`, `timestamptz` — never naive `timestamp` —
  `numeric` for money/financial quantities, never `float`/`double`, `text` with `CHECK` constraints
  or enums intentionally).
- **Primary keys & constraints:** Use explicit `NOT NULL`, `FOREIGN KEY`, `UNIQUE`, and `CHECK`
  constraints so invalid state is unrepresentable in the database, not just in handlers.
- **Tenancy & Row-Level Security (RLS):**
  - Include `tenant_id` / `company_id` (or owning `profile_id`) on tenant-scoped tables and enforce
    RLS policies tested for cross-tenant isolation.
  - Never bypass RLS outside audited helper packages.
- **Indexes:**
  - Index every foreign key and hot `WHERE` / `ORDER BY` / `JOIN` predicate (composite index order:
    equality columns first, range/sort column last; partial indexes for active rows/queues).
  - Use `CREATE INDEX CONCURRENTLY` on large existing production tables.
  - Verify slow queries with `EXPLAIN (ANALYZE, BUFFERS)` before adding speculative indexes.

## 4. Performance & Transaction Discipline

- Keep transactions **short** — never hold a DB transaction open while calling external HTTP APIs,
  AI models, email providers, or file uploads.
- Use explicit pagination (keyset/cursor preferred for large growing tables; capped `LIMIT` always).
- Avoid `SELECT *` in application queries; select explicit columns so schema evolution stays safe.
- Prevent N+1 loops using `ANY($1)`, JOINs, or batched writes.
- Use idempotency keys / `INSERT ... ON CONFLICT` for webhook handlers, outbox consumers, and
  retries.

## 5. SQLite (Local Studio & Offline Mobile)

Applies to `linear-video` (`better-sqlite3`) and `drive-companion` (`expo-sqlite`):

- Enable WAL mode and foreign keys (`PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;`).
- Keep JSON/source-of-truth rebuilds idempotent and **off the main HTTP request thread** (e.g.
  `linear-video`'s `videoSyncWorker.mjs` worker thread).
- Guard against accidental mass-deletes on empty/corrupt source reads (pause sync instead of
  wiping catalog rows).
- Use parameterized statements (`?`) exclusively and versioned schema migrations (`user_version` or
  migration table).
