---
name: logging-and-errors
description: Enforces LinearBits' unified structured JSON logging schema, PII/secret redaction list, X-Request-ID/trace propagation, and canonical error envelopes across Go, Python, TS/Node, Web, and Mobile.
---

# Logging, Errors & Observability

Follow `../.github/standards/LOGGING-ERRORS-AND-OBSERVABILITY.md`.

## Mandatory Rules

1. **Structured JSON only** in production with lowercase `level` (`debug|info|warn|error`), static `msg`, `service`, `env`, `request_id`, `trace_id`, and opaque audit IDs (`tenant_id`, `company_id`, `user_id`). Never interpolate dynamic IDs/emails into `msg`.
2. **Use the locked seam:**
   - Go: `log/slog` + `shared/logging` (`NewContextAttrsHandler`, `NewRedactingHandler`, `RequestIDMiddleware`, `ErrorAttr`) + `shared/egress.NewClient` + `shared/httputil.WriteProblem` (RFC 7807 `application/problem+json`).
   - Python: stdlib `logging` + `linearml_core.logging` + `linearml_core.errors` (`{"error":{"code","message"}}`). No new `structlog` or `print()`.
   - Web/Mobile: `reportError` (lazy Sentry), `platformFetchResult` / app HTTP wrapper, `track.ts` consent-gated analytics (`[object]_[verb]`). No debug `console.log` spam.
   - CLI/stdio MCP: write diagnostics to `stderr` only; keep `stdout` protocol-clean.
3. **Log once at the handling boundary.** Never both log and return the same error; never log expected 4xx denials at `error`; never leak internal SQL/stacks/secrets in `5xx` responses.
4. **Never log secrets or PII:** passwords, tokens, JWTs, cookies, auth headers, API keys, DSNs, emails, phone numbers, raw documents, or query-string secrets.
5. **Propagate `X-Request-ID` & W3C `traceparent`** across every inbound and outbound boundary; use `DetachedOperationContext` for detached Go background work.
