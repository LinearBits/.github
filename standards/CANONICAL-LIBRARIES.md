# Canonical Libraries & Locked Stack

One approved library per concern prevents fragmented codebases, duplicated abstractions, and bloat.
**Rule:** Before installing or importing a library for any row below, you **MUST** use the canonical
choice. Introducing any substitute or **any new dependency** (runtime or dev) requires explicit
maintainer approval **before** editing manifests.

## 1. Runtime & Language Pins

| Runtime | Canonical Pin | Where Defined |
| --- | --- | --- |
| Go | `1.26.11` | `go.work`, `backend/go.mod`, Dockerfiles (`golang:1.26.11-bookworm`) |
| Node.js | `24.19.0` | `.nvmrc`, `engines.node`, Dockerfiles (`node:24.19.0-bookworm-slim`) |
| npm | `11.17.0` | `linear-bits/package.json` (`packageManager`) |
| Python | `3.12.16` (`>=3.12,<3.13`) | `.python-version`, `uv`, Dockerfiles (`python:3.12.16-slim`) |
| TypeScript | `5.x` line (converging; see [DRIFT-REGISTRY.md](DRIFT-REGISTRY.md)) | Repo `package.json` (Expo apps track SDK-bundled TS) |

## 2. Go Backend Stack

| Concern | Canonical Choice | Avoid / Do NOT Introduce |
| --- | --- | --- |
| Logging | `log/slog` + `shared/logging` | `zap`, `zerolog`, `logrus`, bare `log`, `fmt.Print*` |
| HTTP routing & guards | `shared/httproute` (`net/http` `ServeMux` + Access/Entitlement/Timeout/MaxBody options) | `gin`, `echo`, `fiber`, new direct `chi/v5` outside ERP legacy |
| HTTP error responses | `shared/httputil` (`Problem`, RFC 7807 `application/problem+json`) | Hand-built `map[string]any{"error":...}`, custom error envelopes |
| Outbound HTTP client | `shared/egress.NewClient` | Bare `&http.Client{}`, `resty`, third-party wrappers |
| Postgres driver | `github.com/jackc/pgx/v5` | `database/sql` + `lib/pq`, `gorm`, `ent`, ad-hoc ORMs |
| Queries & dynamic SQL | `sqlc` v2 (`emit_interface: true`, `pgx/v5`) + `shared/pgkit` (`SafeSQL`, `QuoteIdent`) | `fmt.Sprintf` SQL, string-concatenated queries |
| Migrations | `backend/db/migrations/` + `shared/migrate` + `scripts/migrate-db.sh` | Ad-hoc SQL scripts, `golang-migrate` forks |
| Tracing / metrics / errors | OpenTelemetry (`otel`, `otelslog`), `prometheus/client_golang`, `sentry-go` | Datadog/custom tracing SDKs unless approved |
| Linting & formatting | `golangci-lint` v2 (incl. `depguard`) + `goimports` (target; see [languages/go.md](languages/go.md)) | Unpinned lint forks |
| Testing | Stdlib `testing` + `internal/archtest` | Unneeded heavy assertion frameworks (prefer stdlib helpers or repo convention) |

## 3. TypeScript / JavaScript & Node Stack

| Concern | Canonical Choice | Avoid / Do NOT Introduce |
| --- | --- | --- |
| Runtime validation | `zod` (v4 line) | `yup`, `joi`, `ajv` (unless JSON Schema interop required), `io-ts` |
| HTTP client (Node/Web) | Native `fetch` wrapped by canonical client (`platformFetchResult`, mobile `http.ts`/`client.ts`) | `axios`, `got`, `superagent`, raw scattered `fetch` |
| Zero-dep packages (`linear-mcp`) | Node built-ins only (`0` runtime deps) | Any runtime dependency |
| Linting | **Primary:** `oxlint` via shared factory (`packages/oxlint-config/shared.mjs`); **Secondary:** ESLint 9 only for type-aware/boundary rules `oxlint` lacks (`eslint-config-expo` for Expo) | New ad-hoc ESLint configs where `oxlint` suffices |
| Formatting | **Primary:** `oxfmt` (`.oxfmtrc.jsonc`); Prettier only where `oxfmt` defers (standardize `proseWrap: "always"` or repo-explicit rule) | Adding a third formatter (e.g., Biome alongside oxfmt+Prettier) |
| Dead code & arch gates | `knip`, `packages/arch-tools`, `scripts/check-arch.mjs` | Manual unused-code sweeps replacing gates |
| Testing (packages/CLI/scripts/Node) | Node native `node --test` | Adding Jest/Mocha/AVA |
| Build / bundler | Vite / Rolldown (web apps), `tsc` (packages/types), esbuild only where already established | Webpack, Gulp, Parcel |
| Monorepo task runner | `turbo` (via `@linearbits/maybe-turbo`) + `Makefile` | Nx, Bazel, Lerna |

## 4. Web React Stack

| Concern | Canonical Choice | Avoid / Do NOT Introduce |
| --- | --- | --- |
| Framework | React 19 + Vite + custom `AppRoute` (`defineRoute`) | Adding Next.js / React Router inside `linear-bits/web` |
| Design system & styling | `@linearbits/design`, Tailwind CSS v4, Radix UI, `class-variance-authority`, `clsx`, `tailwind-merge` | MUI, Chakra, Ant Design, CSS-in-JS runtime libs |
| Icons | `lucide-react` (respect `lucide-icon-imports` rule) | Mixing FontAwesome / Heroicons / Material Icons |
| Forms | `react-hook-form` + `@hookform/resolvers` + `zod` via `useZodForm` | Formik, manual `useState`-per-field form validation |
| Server state / caching | `@tanstack/react-query` | Redux Toolkit/RTK Query, SWR, `useEffect` fetch caches |
| Client UI state | `zustand` (scoped stores) | Redux, MobX, Recoil, global mutable singletons |
| Error monitoring & analytics | Lazy `@sentry/react` (`reportError.ts`), `posthog-js` (`track.ts`) | Direct SDK calls bypassing consent/redaction wrappers |
| Unit & component tests | `vitest` + `@testing-library/react` + `happy-dom` | Jest, Enzyme |

## 5. Mobile (Expo / React Native) Stack

| Concern | Canonical Choice | Avoid / Do NOT Introduce |
| --- | --- | --- |
| Framework & navigation | Expo (verify versioned docs per `package.json`) + React Native + `expo-router` | Bare RN without Expo, React Navigation parallel stacks |
| Icons | `lucide-react-native` (respect app ESLint import rule) | Ad-hoc icon bundles |
| Server state | `@tanstack/react-query` | Parallel fetch caches |
| Local offline DB | `expo-sqlite` (per-app isolated DB) | Realm, WatermelonDB without approval |
| Linting | `eslint-config-expo/flat` | Incompatible desktop ESLint configs |
| Testing | `node --test --experimental-strip-types` (pure logic) + app checks | Unapproved extra test harnesses |

## 6. Python Stack

| Concern | Canonical Choice | Avoid / Do NOT Introduce |
| --- | --- | --- |
| Package & env manager | `uv` (`pyproject.toml` + locked `uv.lock`) | `poetry`, `pipenv`, `conda`, unpinned `pip install` |
| HTTP API framework | `fastapi` + `uvicorn[standard]` | `flask`, `django` (for new microservices) |
| Data validation & settings | `pydantic` v2 + `pydantic-settings` | `marshmallow`, raw `os.environ` scattered reads |
| HTTP client | `httpx` (with explicit timeouts) | `requests` in async services, bare `urllib` |
| Logging | Stdlib `logging` + `linearml_core.logging` JSON formatter | Adding `structlog` or `loguru` to new services |
| Error payloads | `linearml_core.errors` (`{"error": {"code", "message"}}`) | Custom envelopes (`{"ok": false, ...}`) |
| Database | `psycopg[binary]` (SQLAlchemy 2.0 + `pgvector` where ORM/vector needed, e.g. `linearml-erp`) | Unapproved ORMs |
| Lint & format | `ruff` (incl. `C4`, `PTH`, `S*` security rules) | `black`, `flake8`, `isort` separately |
| Type checking | `mypy` (`check_untyped_defs = true`, `warn_unused_ignores = true`) | Skipping type checks on new code |
| Testing | `pytest` (`--import-mode=importlib`) + `pytest-cov` | `unittest` boilerplate for new tests |

## 7. SQL & Infrastructure Tooling

| Concern | Canonical Choice | Avoid / Do NOT Introduce |
| --- | --- | --- |
| Primary database | PostgreSQL | MySQL, MongoDB without maintainer approval |
| Embedded/local DB | SQLite (`better-sqlite3` Node, `expo-sqlite` mobile) | Unnecessary local server DBs |
| CI workflow security | `zizmor` + pinned action SHAs | Unpinned third-party actions |
| Root task runner | `Makefile` (`make help`, `make check`) | Hidden shell incantations undocumented in Makefile |
| Edge workers | Cloudflare Workers (`wrangler.toml`) | Mixing serverless providers without approval |
| Production deploy | `../linear-private/linear-bits/scripts/ship.sh` (`make ship-image` / `make ship-prod`) | Ad-hoc dashboard deploys or alternate scripts |

## 8. Approved Target Additions (Strict Commercial-Safe Licensing)

> **License policy (2026-12-29):** New dependencies **MUST** use **MIT** or **Apache-2.0** so
> LinearBits can sell commercial products without copyleft or source-available restrictions. Any
> other SPDX license (including `MPL-2.0`, `BSD-3-Clause`, `OpenLDAP`, `GPL`, `AGPL`, `LGPL`,
> `BSL`, `SSPL`, or `RSAL`) requires explicit maintainer waiver **before** installation.

### Approved MIT / Apache-2.0 targets

| Concern | Target Library | SPDX License | Scope | Avoid / Do NOT Introduce |
| --- | --- | --- | --- | --- |
| Rich-text / block editor | **Tiptap / ProseMirror** (styled as block-editor UX) | `MIT` | `linear-bits` (`draft-editor`, `block-editor`, Admin `lesson-editor`) | `draft-js` (archived), `@editorjs/*`, BlockNote (`MPL-2.0` core / `GPL-3.0` XL) |
| IdeaBoard freehand / hit-test / sketch | **`perfect-freehand` + `rbush` + `roughjs`** (keeping custom IdeaBoard model) | `MIT` | `linear-bits` (`interview/board`, `recording-tools`) | `tldraw` (commercial watermark license) |
| PDF generation (Unicode / Arabic RTL / PDF/A-3) | **Typst** | `Apache-2.0` | `linear-job`, `linear-erp` | Hand-rolled ASCII/PDF byte writers, wkhtmltopdf |
| Browser extension framework | **WXT** | `MIT` | `linear-job/browser`, `linear-browser-extension` | Custom regex bundlers, Plasmo forks |
| Embedded OLAP / reporting | **DuckDB** | `MIT` | `linear-erp` (and optional analytics) | Heavy JVM/cluster OLAP until needed |
| Node Postgres job queue | **`timgit/pg-boss`** | `MIT` | `linear-video` | JSON-file `ps`-polling queues |
| E2E / browser testing | **`@playwright/test`** | `Apache-2.0` | `linear-bits/web`, extensions | Hand-rolled CDP pipe/WS test clients |
| In-browser JS sandbox | **`quickjs-emscripten`** | `MIT` | `linear-bits/web` (`jsWorkerRunner.ts`) | `AsyncFunction` denylist (`'unsafe-eval'`) |

### Requested items held pending non-MIT/Apache-2.0 license waiver

| Candidate | Verified SPDX License | Why Held | Pure MIT / Apache-2.0 Alternative |
| --- | --- | --- | --- |
| **River (`riverqueue/river`)** | `MPL-2.0` (file-level weak copyleft; `riverui` also `MPL-2.0`) | Not `MIT` / `Apache-2.0` | **`dbos-inc/dbos-transact-golang` `v1.11.0`** (`MIT`, `pgx/v5 v5.13.0`, zero `lib/pq`/`zap`; note `gue/v6` pulls `lib/pq`+`zap`, `watermill-sql/v4` pulls `lib/pq`+`go-sql-driver/mysql`) |
| **Valkey (`valkey-io/valkey`)** | `BSD-3-Clause` (permissive, non-copyleft) | Not literally `MIT` / `Apache-2.0` (commercial resale is allowed) | No direct `MIT`/`Apache-2.0` RESP drop-in with Valkey's maturity; waiver recommended |
| **Meilisearch Community** | `MIT AND OpenLDAP` (LMDB crate `heed` uses permissive OpenLDAP; **EE is `BUSL-1.1`**) | Not purely `MIT`/`Apache-2.0`; exclude Enterprise Edition strictly | PG native `tsvector`/`pg_trgm` or **Orama** (`Apache-2.0`) / **MiniSearch** (`MIT`) |
| **`@axe-core/playwright`** | `MPL-2.0` | Not `MIT` / `Apache-2.0` | Keep manual/custom WCAG assertions until waived |
| **`xuri/excelize/v2`** | `BSD-3-Clause` (permissive, non-copyleft) | Not literally `MIT` / `Apache-2.0` | `exceljs` (`MIT`) on Node/web; waiver recommended for Go |
| **`pgvector`** | `PostgreSQL` license (MIT/BSD-equivalent, already bundled in PG18) | Already enabled in `base/001_extensions_and_ledger.sql` | — |

## 9. New-Dependency Approval Checklist

Before asking the maintainer to add a dependency:

1. Confirm stdlib and existing workspace packages cannot solve it cleanly in ≤50 lines.
2. Verify SPDX license is `MIT` or `Apache-2.0` (or obtain explicit waiver) and check against the
   repo's `LICENSE-MAP.md`.
3. Check bundle / binary / cold-start impact (especially `linear-mcp` = zero deps, web entry chunk,
   and `ml` runtime images without heavy ML extras).
4. Verify maintenance health, security advisories, and exact version pinning.
5. Present the trade-off in the [Change Contract](LLM-PLAYBOOK.md#2-mandatory-pre-refactor-contract)
   and wait for approval.
