# TypeScript & JavaScript Standard (Node `24.19.0`, ESM, Workers, Extensions, MCP)

Covers shared TS/JS rules, Node services (`hocuspocus`, `linear-video/web`), CLI/bridge packages
(`linear-mcp`, `linear-encyclopedia`, `linear-courses`, `linear-runtime`), Cloudflare Workers, and
Chrome MV3 browser extensions (`linear-browser-extension`). For React UI specifics see
[web-react.md](web-react.md) and [mobile-expo.md](mobile-expo.md).

## 1. Runtime & Module Discipline

- Pin Node to `24.19.0` via `.nvmrc` and `engines.node`. Use native ESM (`"type": "module"`) for
  new packages and scripts.
- Use TypeScript `strict: true` (plus `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`
  on new packages/libraries). Never use `any` to silence type errors — use `unknown` + narrowing or
  a `zod` schema.
- **Zero-dep rule for `linear-mcp`:** keep runtime dependencies strictly at `0`. Check Node
  built-ins (`node:fs`, `node:crypto`, `node:test`, native `fetch`) before proposing any package.
- **No wildcard barrel re-exports** (`export * from ...`); keep exports explicit.
- Keep `packages/sdk` and public package exports additive; run API surface checks
  (`check:linearbits-sdk-api` where applicable) before handoff.
- Workspace packages keep `"sideEffects"` accurate (`false` or `["**/*.css"]`), use named exports
  (default exports only where a framework requires them), keep shared dependency versions aligned
  (`check:workspace-deps`), and run `gen:exports` after changing public modules in
  `@linearbits/design`.

## 2. Lint & Format Target

- **Primary linter:** `oxlint` using the shared factory
  `linear-bits/packages/oxlint-config/shared.mjs` (starter:
  [templates/configs/oxlint.config.mjs](../templates/configs/oxlint.config.mjs)). Rules include:
  `linearbits/no-re-export-all`, `linearbits/no-await-before-copy-to-clipboard`,
  `linearbits/require-explicit-tabindex`, `linearbits/lucide-icon-imports`, `no-debugger`, `no-var`,
  `eqeqeq`, `react/jsx-no-useless-fragment`.
- **Secondary linter:** ESLint 9 **only** for type-aware or import-boundary rules `oxlint` does
  not yet implement (e.g., `no-floating-promises`, `no-misused-promises`, `eslint-plugin-boundaries`,
  cycle checks).
- **Primary formatter:** `oxfmt` ([templates/configs/.oxfmtrc.jsonc](../templates/configs/.oxfmtrc.jsonc)):
  `printWidth: 100`, `singleQuote: true`, `semi: true`, `trailingComma: "all"`, `tabWidth: 2`,
  `arrowParens: "always"`, `endOfLine: "lf"`.
- **Prettier** only where `oxfmt` explicitly defers (currently `web/src/**`), keeping formatting
  options identical (`proseWrap: "always"` standardized across remaining Prettier configs).
- Keep shrink-only baselines (`.github/oxlint-rule-baselines.json`, `check-arch.mjs` file-size
  limits) monotonically shrinking.

## 3. Validation, Errors & Async Safety

- Parse untrusted input (HTTP bodies, env vars, IPC messages, storage, CLI args, webhook payloads)
  with **Zod v4** at the boundary. For zero-dep packages (`linear-mcp`), write compact explicit
  type-guard validators returning typed errors.
- Always handle promises (`void fn()` only when intentionally fire-and-forget with its own error
  capture). Pass `AbortSignal` / `AbortSignal.timeout(ms)` on outbound `fetch` calls.
- Never swallow exceptions with empty `catch {}`. Either rethrow with context (`new Error('...', { cause: err })`),
  return a typed `Result` object (`{ ok: true, data } | { ok: false, error }`), or log once at the
  handling boundary.
- Prefer `async/await` with early returns; avoid nested callback chains and redundant `async`
  wrappers.

## 4. Logging & Stdio Safety

- Server/worker/relay code emits structured JSON matching
  [LOGGING-ERRORS-AND-OBSERVABILITY.md](../LOGGING-ERRORS-AND-OBSERVABILITY.md) with `request_id`,
  redaction, and lowercase levels.
- **CLI / stdio MCP bridges (`linear-mcp`):** reserve `stdout` strictly for protocol messages;
  write diagnostics to `stderr` only.
- Never log secrets, OAuth tokens, cookies, API keys, or raw user payloads.

## 5. Browser Extensions (MV3) & Cloudflare Workers

- Keep MV3 extension bundles self-contained with minimal host permissions. Content scripts treat
  all page DOM content and external text as **untrusted data**.
- Never copy `@linearbits/recording-tools` or `job-companion` code across repositories — consume
  each from its single canonical owner (`linear-bits/packages/recording-tools` and
  `linear-job/browser/extensions/job-companion`).
- For Cloudflare Workers (`wrangler.toml`), keep bindings typed, avoid global mutable request
  state, propagate `X-Request-ID`, and return bounded responses with explicit `Cache-Control` /
  `Cross-Origin-Resource-Policy` headers where serving assets.

## 6. Testing & Verification

- Use Node's built-in `node --test` for packages, CLIs, scripts, workers, extensions, and Node
  servers (use Vitest only in React web apps — see [web-react.md](web-react.md)).
- Tests that require sibling checkouts **MUST fail clearly**, never silently skip.
- Run `check-arch.mjs` (extension isolation, zero circular imports, doc links, shrink-only
  file-size ratchet) and `knip` where configured.
- Focused iteration: `node --test test/<file>.test.mjs && npm run typecheck`.
