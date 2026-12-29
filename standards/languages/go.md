# Go Engineering Standard (`go 1.26.11`)

Applies to `linear-bits/backend`, `linear-erp/backend`, `linear-job/backend`, and any new Go
service or module. See [CANONICAL-LIBRARIES.md](../CANONICAL-LIBRARIES.md) and
[LOGGING-ERRORS-AND-OBSERVABILITY.md](../LOGGING-ERRORS-AND-OBSERVABILITY.md).

## 1. Module Layout & Architecture

- Pin `go 1.26.11` across `go.work`, app modules, and Dockerfiles (`golang:1.26.11-bookworm`).
- Organize domains cleanly: handlers/transport → application/service → pure domain → storage/sqlc
  adapters. Keep domain packages free of `net/http`, `pgx`, and `os.Getenv`.
- Share cross-repo Go packages through `linear-bits/backend/shared/*`:
  - `shared/logging` — context correlation, PII/secret redaction, `X-Request-ID` middleware.
  - `shared/httproute` — declarative route registration with access, entitlement, timeout, and body caps.
  - `shared/httputil` — RFC 7807 `Problem` error responses.
  - `shared/egress` — instrumented outbound `*http.Client` with optional SSRF guard.
  - `shared/pgkit` — `SafeSQL` and identifier quoting for dynamic SQL.
  - `shared/*contract` — narrow cross-repo interfaces (`erpcontract`, `jobcontract`, `extcontract`, `hiringcontract`).
- Add new features as extension modules via `app.RegisterModule` (`internal/app/module.go`) instead
  of editing `service.go` (see [ARCHITECTURE-AND-EXTENSIBILITY.md](../ARCHITECTURE-AND-EXTENSIBILITY.md)).
- Keep sibling-suite compilation isolated behind build tags (`erp_embedded`, `jobs_embedded`,
  `ext_study_journal`; OSS profile builds with `-tags "no_erp ext_study_journal no_jobs"`).
- Prefer constructor dependency injection over `Set*` mutators, avoid `db == nil` fallbacks and
  package-level mutable state, avoid `map[string]any` responses, and load `config.Load*()` once at
  boot in `internal/app` (never inside `internal/domains`).
- Domains owning user data **MUST** register a `privacy.Plan` in `privacy_plan.go`.
- Use `shared/safe/` helpers for panic-safe goroutines and keep TS wire types synced via
  `cmd/gen-api-types --check`.

## 2. HTTP Routes & Outbound Calls

- Register every `/api` route through `httproute.Router` (`shared/httproute`) with explicit
  declarations right at the registration site:
  - **Access level (default-deny):** `httproute.Access(Public | Delegated | Guest | User | Staff)`.
    Every `/api/admin/` route **MUST** declare `Staff`. Keep fine-grained module-grant and
    resource-owner checks inside the handler.
  - **Entitlements:** `httproute.Entitlement(...)`, `httproute.Free()`, `httproute.PaidOperation(...)`,
    `httproute.Allowance(...)`, or `httproute.Waiver(...)`.
  - **Limits:** `httproute.Timeout(...)` and `httproute.MaxBody(...)` — never put new URL literals
    in legacy policy tables.
- Do **not** register new routes on raw `chi/v5` (legacy ERP convergence tracked in
  [DRIFT-REGISTRY.md](../DRIFT-REGISTRY.md)).
- Build every outbound `*http.Client` with `egress.NewClient(egress.Options{Name: ..., Timeout: ..., Guard: ...})`.
  Never construct a bare `&http.Client{}`. Always pass a low-cardinality `Name` (e.g. `"resend"`).

## 3. Logging & Errors

- Use `log/slog` with context methods (`slog.InfoContext`, `slog.WarnContext`, `slog.ErrorContext`)
  and `logging.ErrorAttr(err)` backed by `logging.NewContextAttrsHandler` +
  `logging.NewRedactingHandler`.
- Never use `fmt.Print*` or bare stdlib `"log"` in service code.
- Wrap errors with `%w` and concise lowercase action context (`fmt.Errorf("load invoice %s: %w", id, err)`);
  inspect with `errors.Is` / `errors.As` (enforced by `errorlint`).
- Never ignore errors with `_ = err` unless explicitly impossible/documented (e.g. cleanup comment).
- Answer HTTP errors exclusively with `httputil.WriteProblem`, `httputil.WriteErrForRequest`, or
  `httputil.WriteValidationErr` — never hand-build error JSON maps.
- Never leak SQL text, stack traces, file paths, or secrets in `5xx` `Detail` fields.
- Validate/decode inputs strictly and reject unknown/oversized payloads early.

## 4. Concurrency, Lifecycle & Safety

- Every blocking operation accepts `ctx context.Context` as its **first parameter** — never store
  `context.Context` inside a struct.
- Every goroutine has a clear owner, exit condition, panic recovery, and graceful shutdown drain
  (use `WorkerSource` / `WorkerModule` inside `linear-bits/backend` rather than fire-and-forget
  `go func()`).
- Use `logging.DetachedOperationContext(src, module, op)` when detached background work must keep
  correlation/audit fields without inheriting the cancelled request deadline.
- Guard shared mutable state with `sync.Mutex` / `sync.RWMutex` or explicit channel ownership; run
  `go test -race` on concurrent packages.
- Read environment variables **only** inside config packages (enforced by `env_reads_test.go`).
- Always close HTTP response bodies (`bodyclose`) and SQL rows (`sqlclosecheck`, check `rows.Err()`
  via `rowserrcheck`).

## 5. Database Access

- Follow [sql-database.md](sql-database.md): `pgx/v5` + `sqlc` v2 (`emit_interface: true`) for
  static queries; `shared/pgkit.SafeSQL` + `QuoteIdent` / `QuoteQualifiedIdent` for dynamic
  identifiers; `$1, $2, ...` placeholders for all values.

## 6. Style, Linting & Formatting

- Target config: [templates/configs/.golangci.yml](../templates/configs/.golangci.yml) (`golangci-lint` v2):
  `bodyclose`, `depguard`, `errcheck`, `errorlint`, `gosec`, `govet`, `ineffassign`, `misspell`,
  `nilerr`, `noctx`, `rowserrcheck`, `sqlclosecheck`, `staticcheck`, `unconvert`, `unused`.
- Target formatter: `goimports` with `local-prefixes` set to the module path (standardizing away
  from `gofmt`-only; see [DRIFT-REGISTRY.md](../DRIFT-REGISTRY.md)).
- Keep files and packages focused; never grow `package_size_ratchet_test.go` baselines (caps: **60**
  production files and **100** `Handler` methods per package under `internal/`).
- Add concise doc comments on all exported symbols; keep internal comments focused on *why*.

## 7. Testing & Architecture Gates

- Use table-driven tests (`t.Run`), `t.Parallel()` where state is isolated, and `t.Cleanup` /
  `t.TempDir`. Tag DB/external tests with `integration` build tags (`integration_tag_test.go`).
- Maintain `internal/archtest` invariants on every Go repo: imports/layering, `env_reads`,
  `table_ownership`, `bare_http_client_ratchet`, `hand_built_error_ratchet`,
  `package_size_ratchet`, `route_access`, and `route_entitlement`.
- Focused iteration check: `go test ./path/to/pkg/... && go vet ./path/to/pkg/...` (and
  `golangci-lint run ./path/to/pkg/...` before handoff).
