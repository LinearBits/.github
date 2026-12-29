# Logging, Errors & Observability Standard

Every LinearBits service, worker, web app, mobile app, and CLI emits **one coherent signal model**
so a single `request_id` or `trace_id` connects browser → API → Go module → Python ML service →
Sentry / OpenTelemetry / logs without guesswork.

## 1. Unified Structured Log Schema

Production logs **MUST** be newline-delimited JSON on `stdout` (or `stderr` for CLIs/stdio MCP
bridges so `stdout` stays protocol-clean). Human-readable text format is allowed **only** for local
interactive dev TTYs.

### Canonical field names (`snake_case` everywhere)

| Field | Required | Type | Meaning |
| --- | --- | --- | --- |
| `ts` (Go `slog`: `time` remapped or accepted by collector) | Yes | RFC 3339 UTC string | Event timestamp (`2026-12-29T21:00:00Z`) |
| `level` | Yes | `"debug" \| "info" \| "warn" \| "error"` (lowercase) | Severity level (see §2) |
| `service` | Yes | string | Service name (e.g. `linearbits-api`, `linearml-pad`, `hocuspocus`) |
| `env` | Yes (prod/staging) | string | `production`, `staging`, `development`, `test` |
| `msg` | Yes | string | Short, static, searchable message (no interpolated IDs/emails) |
| `scope` | When applicable | string | Product scope: `platform`, `learn`, `erp`, `jobs` (from `shared/logging`) |
| `request_id` | On request/job logs | string (≤128 chars) | Correlation ID (`X-Request-ID`) |
| `trace_id` / `span_id` | When traced | hex string | W3C OpenTelemetry trace/span correlation |
| `tracestate` | Optional | string (≤256 chars logged) | Truncated W3C `tracestate` |
| `tenant_id`, `company_id`, `user_id` | When authenticated | opaque ID string | Audit scope (opaque IDs only — **never** email/name) |
| `module`, `operation`, `phase` | Recommended | string | Logical component and action (e.g. `billing`, `checkout_create`) |
| `resource_id`, `idempotency_key` | On mutations | opaque ID string | Target entity & dedupe key |
| `impersonator_id`, `impersonator_role`, `impersonation_reason` | On staff impersonation | string | Mandatory audit attribution |
| `error` | On failures | string | Redacted error summary (use `logging.ErrorAttr(err)` in Go) |
| `error_code` | On typed failures | `snake_case` string | Machine-readable code matching error envelope |
| `duration_ms` | On boundary logs | number | Latency in milliseconds |
| `status` | On HTTP/RPC logs | integer | HTTP status code |

> **Field rule:** Put dynamic values in structured fields (`"module", name, "order_id", id`), never
> interpolated into `msg` (`fmt.Sprintf("order %s failed", id)` breaks aggregation and indexing).

### Language implementations (locked)

- **Go:** `log/slog` wrapped with `github.com/LinearBits/linear-bits/shared/logging`
  (`NewContextAttrsHandler`, `NewRedactingHandler`, `RequestIDMiddleware`, `ErrorAttr`). Never
  use `fmt.Print*` or bare stdlib `"log"`.
- **Python:** Stdlib `logging` + JSON formatter from `linearml_core.logging` (`configure_json_logging`,
  `bind_request_id` / `reset_request_id`, `RequestIdFilter`) with redaction applied. Target
  convergence for `linear-erp/ml` (currently `structlog`) is tracked in
  [DRIFT-REGISTRY.md](DRIFT-REGISTRY.md).
- **Node / Workers / Relays:** Lightweight structured JSON logger helper emitting the same keys
  (never bare `console.log` spam; stderr only for stdio protocols like `linear-mcp`).
- **Browser / Mobile:** Do **not** dump debug `console.log` in shipped code (`console.warn` /
  `console.error` only where intentional). Route unexpected failures through `reportError`
  (`web/src/lib/observability/reportError.ts`, lazy-loaded `@sentry/react`) or the mobile crash
  reporter.

## 2. Severity Rubric

| Level | When to use | Alerting expectation |
| --- | --- | --- |
| `debug` | Detailed diagnostics disabled in production by default | Never alerts |
| `info` | Lifecycle events (boot, shutdown), completed domain milestones, HTTP request summary | Metrics/search only |
| `warn` | Recoverable anomaly, degraded optional dependency, retries, client abuse/4xx anomaly, health check miss | Dashboard / trend alert |
| `error` | Unexpected failure affecting a request, job, invariant, or data integrity; panics | Page/Sentry issue |

- **Never log expected 4xx validation/auth denials at `error`** — they are `info` or `warn` (if
  suspicious rate).
- **One summary log per inbound HTTP request** (status, method, route pattern — not raw query
  string — `duration_ms`, `request_id`, `scope`, `error_code`).

## 3. Mandatory Redaction & Never-Log List

Logs, error envelopes, breadcrumbs, Sentry events, and analytics payloads **MUST NEVER** contain:

- Secrets & credentials: `password`, `password_hash`, `passphrase`, `token`, `access_token`,
  `refresh_token`, `jwt`, `authorization`, `bearer`, `cookie`, `set-cookie`, `csrf`, `csrf_token`,
  `otp`, `api_key`, `x_api_key`, `client_secret`, `webhook_secret`, `private_key`, `signing_key`,
  `encryption_key`, `database_url`, `dsn`, `credential`, `credentials`, `signature`, and provider
  keys (`openai_key`, `resend_key`, `gemini_key`, `anthropic_key`, `stripe_key`, `hmac_key`,
  `access_key`, `secret_key`, `session_key`, `jwt_key`, `auth_key`).
- PII & sensitive content: `email`, `to` (recipient email), phone numbers, street addresses, raw
  uploaded documents, payment card numbers, government IDs, full resume text, free-text user notes.
- URL query strings containing `token`, `key`, `api_key`, `access_token`, `secret`, `sig`,
  `signature`, `x-amz-signature`, or `x-amz-security-token`.
- Known token prefixes (`Bearer `, `Basic `, `sk_live_`, `sk_test_`, `rk_`, `sk-`, `re_`, `whsec_`,
  `phc_`, `ljx_`, `AIza`, `xox*`, `gh[posru]_`, `github_pat_`, `AKIA`, JWT `eyJ...`).

In Go, `shared/logging.NewRedactingHandler` enforces this list automatically (including nested
groups, camelCase/hyphenated keys, `error`/`fmt.Stringer` values, and DSN passwords). Python and
Node services **MUST** apply the same key & pattern policy.

## 4. Correlation & Trace Propagation

- **Canonical HTTP correlation header:** `X-Request-ID` (`shared/logging.RequestIDHeader`).
  - Sanitize incoming IDs (ASCII `[A-Za-z0-9._-]`, max 128 bytes); generate a 24-hex-char ID if
    missing or invalid.
  - Echo `X-Request-ID` on every response header and in every error envelope.
  - Set `trustUpstream=true` only behind a trusted reverse proxy/gateway.
- **Distributed tracing:** Propagate W3C `traceparent` / `tracestate` via OpenTelemetry (`otel`,
  `otelslog`).
- **Outbound HTTP:** In Go, always use `shared/egress.NewClient` (never bare `&http.Client{}`) so
  `X-Request-ID`, trace IDs, latency/count metrics, and optional `netguard` SSRF blocking attach
  automatically.
- **Background work:** Use `logging.DetachedOperationContext(src, module, operation)` when spawning
  detached async work so correlation and audit metadata survive request cancellation without
  inheriting the cancelled deadline.

## 5. Canonical Error Envelopes

### 5.1 Go HTTP APIs — RFC 7807 Superset (`shared/httputil/problem.go`)

Content-Type: `application/problem+json; charset=utf-8`

```json
{
  "type": "https://linearbits.com/errors/validation_error",
  "title": "Unprocessable Entity",
  "status": 422,
  "detail": "Email is required",
  "error": "Email is required",
  "code": "validation_error",
  "request_id": "a1b2c3d4e5f6a1b2c3d4e5f6",
  "trace_id": "4bf92f3577b34da6a3ce929d0e0e4736",
  "fields": { "email": "required" }
}
```

- Always write errors via `httputil.WriteProblem`, `httputil.WriteErrForRequest`, or
  `httputil.WriteValidationErr` (never hand-build `map[string]any{"error": ...}`).
- Keep `error` mirroring `detail` for legacy readers.
- Use canonical `snake_case` `code` values (`DefaultCodeForStatus` defaults: `bad_request`,
  `unauthorized`, `payment_required`, `forbidden`, `not_found`, `method_not_allowed`, `conflict`,
  `gone`, `precondition_failed`, `payload_too_large`, `unsupported_media_type`, `validation_error`,
  `rate_limited`, `bad_gateway`, `service_unavailable`, `request_timeout`, `internal_error`).
- **Never leak internal details** (SQL errors, stack traces, file paths, secrets, upstream bodies)
  in `detail` for `5xx` responses; log the wrapped cause server-side with `request_id` and return a
  safe message.

### 5.2 Python HTTP Services (`linearml_core/errors.py`)

```json
{
  "error": {
    "code": "validation_error",
    "message": "Input text exceeds maximum length"
  }
}
```

- Always use `error_body(code, message, **extra)` or `error_detail(code, message, **extra)`.
- Echo `request_id` in the `X-Request-ID` response header (and optionally inside `error` when
  helpful). Legacy `voice` envelope (`{"ok": false, "error"}`) is grandfathered until migrated —
  do **not** copy it to new services.

### 5.3 Frontend & Mobile (`Result` pattern)

- Web calls go through `platformFetchResult` (`web/src/platform/api/platformClient.ts`) validated
  with `@linearbits/shared/api` Zod v4 schemas — raw `fetch` is ratcheted by
  `check-raw-fetch.mjs`.
- Mobile ERP calls go through `src/erp/api/http.ts`; Jobs calls go through `src/jobs/api/client.ts`.
- Preserve `code`, `fields`, and `request_id` on typed failures so UI can display field errors,
  friendly copy (`learnErrors.ts`), and a supportable request ID — never render raw stack traces.

## 6. Signal Routing (What Goes Where)

| Signal | Canonical Tool / Seam | Rule |
| --- | --- | --- |
| Operational logs | `slog` + `shared/logging` (Go), `linearml_core.logging` (Python), structured JSON (Node) | No PII/secrets; always carry `request_id` |
| Traces & spans | OpenTelemetry (`otel` + `otelslog`, OTLP HTTP) | Low-cardinality span names (route pattern, not raw URL) |
| Metrics | Prometheus (`prometheus/client_golang` / `shared/metrics`) | **Low-cardinality labels only** (never `user_id`, `tenant_id`, raw URL, or error text as label) |
| Exceptions / crashes | Sentry (`sentry-go`, lazy `@sentry/react` via `reportError.ts`, `crashReporter.ts`) | Never load synchronously in web entry chunk; inert without DSN; scrub noise & PII |
| Product analytics | `web/src/lib/analytics/track.ts` → PostHog / GTM | Follow `telemetry-standards`: `[object]_[verb]` `snake_case`, consent-gated (drop if denied), zero PII/free-text/raw URLs, registered in `AnalyticsEvent` + `APPROVED_PRODUCT_EVENTS` |

## 7. Security & Audit Logging

- Record security-relevant actions (login/logout, role/grant change, impersonation with reason,
  API-key creation/revocation, destructive admin actions, export requests) as structured audit
  events carrying actor ID, target ID, `tenant_id`/`company_id`, `request_id`, and outcome.
- Never log "before/after" snapshots containing secrets or unredacted PII.
