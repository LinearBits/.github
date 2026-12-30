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

## 8. Approved Target Additions (MIT / Apache-2.0 + Approved Transitive Waivers)

> **License policy (updated 2026-12-30):** Primary selections across all non-mobile repositories
> **MUST** use **`MIT`** or **`Apache-2.0`** (with `pgvector` bundled under the `PostgreSQL`
> license). Following maintainer review, **transitive dependency waivers** are approved solely
> for the named libraries below (`echarts`, `exceljs`, `wxt`, `accessibility-checker`, and `uplot` /
> `@duckdb/duckdb-wasm`), provided notices are recorded in `LICENSE-MAP.md` and `ATTRIBUTIONS.md`.
> Any `MPL-2.0`, `OpenLDAP`, `GPL`, `AGPL`, `LGPL`, `BSL`, `SSPL`, or `RSAL` primary library
> remains excluded.

### Approved targets

| Concern | Target Library | SPDX License | Scope | Avoid / Do NOT Introduce |
| --- | --- | --- | --- | --- |
| Rich-text / block editor | **Tiptap / ProseMirror** (`MIT`; **Wave 1B/1D done** in `linear-bits/web`: `LessonEditor` migrated from `@editorjs/*`, `@linearbits/draft-editor` / `draft-js` severed) | `MIT` | `linear-bits` (`LessonEditor`, `TiptapBlockEditor`, retire `block-editor` / `draft-editor` UI in `web`) | `draft-js` (archived), `@editorjs/*`, BlockNote (`MPL-2.0` / `GPL-3.0`) |
| IdeaBoard freehand / hit-test / sketch | **`perfect-freehand` + `rbush` + `roughjs`** (`MIT`; **Wave 1A done**: `perfect-freehand` + `roughjs` wired in `IdeaBoard`) | `MIT` | `linear-bits` (`interview/board`, `recording-tools`) | `tldraw` (commercial watermark license) |
| PDF generation (Unicode / Arabic RTL / PDF/A-3) | **Typst** (`0.15.1` CLI binary locally and in `Dockerfile`) | `Apache-2.0` | `linear-job`, `linear-erp` | Hand-rolled ASCII/PDF byte writers, wkhtmltopdf |
| Spreadsheets (`.xlsx` read/write) | **ExcelJS** (`4.4.0`; direct `MIT`, approved transitive waiver for `ISC`/`BSD-3-Clause`/`BlueOak-1.0.0`) | `MIT` (approved waiver) | `linear-erp/web`, `linear-bits/web` | Hand-rolled `jszip` XML hacks, `xuri/excelize/v2` (`BSD-3-Clause`) |
| Browser extension framework | **WXT** (`0.21.5`; direct `MIT`, approved transitive waiver for `ISC`/`BSD-2/3-Clause` — **Wave 1F done** in `linear-browser-extension`, `linear-job`) | `MIT` (approved waiver) | `linear-job/browser`, `linear-browser-extension` | Custom regex bundlers, Plasmo forks |
| Embedded OLAP / analytics | **DuckDB** (Python `linearml-erp`) + **DuckDB-Wasm** (`1.32.0`) + **Polars** | `MIT` | `linear-erp`, `linear-bits/web`, `linear-courses` | Heavy JVM/cluster OLAP; keep `duckdb-go` CGO out of Go binaries |
| Web & ERP charting | **Apache ECharts** (`6.1.0`; lazy chunk, `zrender` `BSD-3-Clause` approved waiver) + **`uPlot`** (`1.6.32`) | `Apache-2.0` / `MIT` | `linear-bits/web`, `linear-erp/web` | Hand-rolled SVG chart proliferation |
| Static & catalog search | **Orama** (`@orama/orama` `3.1.18`, 0 deps — **done** in `linear-encyclopedia`, `linear-courses`, `linear-memory-language`) | `Apache-2.0` | `linear-encyclopedia`, `linear-courses`, `linear-memory-language` | Naive `.includes()` search, Meilisearch (`OpenLDAP`), Typesense (`GPL-3.0`) |
| Backend vector & full-text search | **PG18 `pgvector` HNSW + `tsvector` RRF** | `PostgreSQL` (PG18 bundled) | `linear-bits`, `linear-erp`, `linear-job` | Go-RAM `double precision[]` scans, ParadeDB (`AGPL-3.0`), VectorChord (`AGPL-3.0`/`ELv2`) |
| Multi-replica RESP cache, Pub/Sub & sessions | **Microsoft Garnet** (Railway only; single-node fallback in `shop-install`) | `MIT` | `linear-bits`, `linear-erp`, `linear-private` | Valkey (`BSD-3-Clause`), Dragonfly (`BSL-1.1`) |
| Go durable workflows & queues | **`dbos-inc/dbos-transact-golang`** | `MIT` | `linear-bits`, `linear-erp`, `linear-job` | `River` (`MPL-2.0`), `RabbitMQ` (`MPL-2.0`), `Restate` (`BSL-1.1`), `gue`/`watermill-sql` |
| Node Postgres job queue | **`timgit/pg-boss`** | `MIT` | `linear-video`, `linear-job/browser` (`ai-apply-worker`) | JSON-file `ps`-polling queues |
| E2E / browser & a11y testing | **`@playwright/test`** (`Apache-2.0`; **Wave 1C done**: `browser-smoke.mjs` unified onto Playwright Chromium CDP) + **IBM `accessibility-checker`** (`4.0.36`; direct `Apache-2.0`, approved transitive waiver for `BSD-2/3-Clause`/`ISC`/`PSF-2.0`) | `Apache-2.0` (approved waiver) | `linear-bits/web`, `linear-job/browser`, `linear-browser-extension` | Hand-rolled CDP pipe/WS test clients, `@axe-core/playwright` (`MPL-2.0`) |
| In-browser JS sandbox | **`quickjs-emscripten`** | `MIT` | `linear-bits/web` (`jsWorkerRunner.ts`) | `AsyncFunction` denylist (`'unsafe-eval'`) |
| Server sandbox & pure-Go WASM rules | **`nsjail`** (Linux runner) + **`wazero`** (replacing CGO `zen-go`) | `Apache-2.0` | `linear-services/piston`, `linear-erp` | `Judge0` (`GPL-3.0`), un-cancellable CGO `zen-go` |
| Continuous PG backups & file snapshots | **WAL-G** + **Kopia** | `Apache-2.0` | `linear-private`, `shop-install` | Unscheduled `pg_dump` tarballs, `Restic` (`BSD-2-Clause`) |
| Observability & error tracking | **OpenTelemetry** + **VictoriaMetrics** + **VictoriaLogs** + **GlitchTip** | `Apache-2.0` / `MIT` | `linear-bits`, `linear-erp`, `linear-job`, `linear-private` | Grafana Loki (`AGPL-3.0-only`) |
| Local shop HTTPS proxy | **Caddy** (`tls internal`) | `Apache-2.0` | `shop-install` | Plain HTTP `localhost`-only till restriction |
| Document OCR, ML, TTS/STT, Video & WebRTC | **Docling** (`MIT`), **Instructor** (`MIT`), **ONNX Runtime** (`MIT`), **FastEmbed** (`Apache-2.0`), **LightGBM** (`MIT`), **Kokoro-82M** (`Apache-2.0`) / **Piper** (`MIT`), **`faster-whisper`** (`MIT`), **FFmpeg.wasm** (`MIT`), **Crawlee** (`Apache-2.0`), **LiveKit** (`Apache-2.0`) | `MIT` / `Apache-2.0` | `linear-bits/ml`, `linear-erp/ml`, `linear-video`, `linear-browser-extension`, `linear-job/browser`, `linear-bits` | Retired PyTorch/TensorFlow serving bloat |

### Excluded non-MIT/Apache-2.0 alternatives (zero-waiver policy)

| Rejected Candidate | Verified SPDX License | Locked MIT / Apache-2.0 Choice |
| --- | --- | --- |
| **River (`riverqueue/river`)** | `MPL-2.0` | **`dbos-inc/dbos-transact-golang`** (`MIT`) |
| **Valkey (`valkey-io/valkey`)** | `BSD-3-Clause` | **Microsoft Garnet** (`MIT`) |
| **Meilisearch Community** / **ParadeDB** | `MIT AND OpenLDAP` / `AGPL-3.0` | **PG18 `pgvector` + `tsvector`** + **Orama** (`Apache-2.0`) |
| **`@axe-core/playwright`** | `MPL-2.0` | **IBM `accessibility-checker`** (`Apache-2.0`) |
| **`xuri/excelize/v2`** | `BSD-3-Clause` | **ExcelJS** (`MIT`) |
| **PgBouncer** / **Restic** | `ISC` / `BSD-2-Clause` | Consolidated Go `pgx` pools / **WAL-G** + **Kopia** (`Apache-2.0`) |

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
