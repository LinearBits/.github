# Coding Style & Efficiency Standard

Write code that is **obvious to read, cheap to extend, safe under failure, and fast by default**.
Formatters own whitespace and punctuation; this document governs structure, clarity, efficiency,
and change discipline.

## 1. Functional Core, Thin Imperative Shell

- Keep business rules, calculations, parsers, validators, and state transitions in **pure
  functions** (explicit inputs → explicit outputs, zero hidden globals, zero I/O, zero clocks).
- Keep the **imperative shell** thin: read config/env once at startup, fetch data, call the pure
  core, persist results, emit structured logs/events.
- Prefer **immutable values** and returning new objects/slices when crossing module boundaries
  (e.g. `extensions.Write.Values` is copied so hooks cannot silently mutate owner state).
- Pass clocks, randomness, HTTP clients, and repositories explicitly where tests need determinism.

## 2. Control Flow & Error Discipline

- **Early returns / guard clauses first.** Keep the happy path flat at the left margin; avoid deep
  nested `if / else` trees.
- **Zero silent failures.** Every error is either:
  1. Wrapped with context and returned to the caller (`fmt.Errorf("load order %s: %w", id, err)`),
  2. Logged once at the handling boundary with correlation context, or
  3. Mapped explicitly to a canonical user-facing error envelope (see
     [LOGGING-ERRORS-AND-OBSERVABILITY.md](LOGGING-ERRORS-AND-OBSERVABILITY.md)).
- **Log once at the boundary.** Do not both log an error in a helper AND return it to a caller that
  logs it again — that duplicates alerts and hides ownership.
- **Fail fast at startup** for missing required config, duplicate plugin registrations, or invalid
  schemas. Never defer broken wiring to the first customer request.
- **Parse, don't validate twice.** Validate untrusted payloads at the trust boundary (Zod schema,
  Pydantic model, Go typed decoder) and pass strongly typed values inward.

## 3. Efficiency & Resource Safety Defaults

1. **Always bound external work:**
   - Explicit `context.Context` deadlines / `AbortSignal` / request timeouts on every network, DB,
     and subprocess call.
   - Bounded body sizes, pagination limits (`LIMIT` with sane max), and queue/concurrency caps.
2. **Prevent N+1 queries and hot-loop I/O:**
   - Batch lookups (`ANY($1)`, JOINs, preloaded maps) instead of querying per row in a loop.
   - Never run blocking file/SQLite syncs on the main request event loop (use background worker
     threads or async queues, matching `linear-video`'s `syncInBackground`).
3. **Stream or paginate large payloads.** Avoid buffering unbounded result sets or reading multi-MB
   files per item in list endpoints.
4. **Keep startup and landing bundles lean:**
   - Lazy-load heavy optional SDKs (Sentry, editors, charts, ML frameworks like TensorFlow) behind
     dynamic imports or optional extras.
   - Avoid unnecessary dependencies — check standard library and existing workspace packages first.
5. **Measure before micro-optimizing.** Write clear linear/logarithmic algorithms (`O(n)` /
   `O(n log n)` with appropriate maps/sets) first; avoid clever bit-twiddling or hand-rolled caches
   unless a profile or hot-path benchmark proves it matters.

## 4. Modularity & Shrink-Only Size Ratchets

- **Cohesion over fragmentation:** one module/file owns one clear responsibility. Do not create
  `utils.*`, `helpers.*`, `misc.*`, or `common.*` dumping grounds.
- **Size budgets (target ceilings — shrink-only where legacy exceeds them):**
  - Target source file: **≤ 400–600 lines** (enforce `600` max for new files, matching
    `linear-mobile`'s `check-arch.mjs` and host `check-file-size` ratchets).
  - Target function/method: **≤ ~60 lines** of logic (split when a function mixes parsing, I/O,
    and formatting).
  - **Ratchet rule:** existing oversized files/packages live in shrink-only baseline files. You
    **MUST NOT** raise a ratchet limit to pass CI; extract a cohesive module instead.
- **No wildcard barrel re-exports** (`export * from ...`) — keep imports explicit so tree-shaking,
  cycle detection, and grep stay exact (enforced by `linearbits/no-re-export-all`).

## 5. Naming Conventions

| Kind | Go | TypeScript / JS | Python | SQL |
| --- | --- | --- | --- | --- |
| Files / modules | `snake_case.go` (short package names) | `camelCase.ts` or `kebab-case.ts` (match local dir; `PascalCase.tsx` for React components) | `snake_case.py` | `snake_case.sql` |
| Types / classes | `PascalCase` | `PascalCase` | `PascalCase` | — |
| Functions / methods | `PascalCase` (exported) / `camelCase` | `camelCase` | `snake_case` | `snake_case` |
| Constants | `camelCase` / `PascalCase` (no `SCREAMING_SNAKE`) | `SCREAMING_SNAKE_CASE` for true constants | `SCREAMING_SNAKE_CASE` | — |
| JSON / log / event keys | `snake_case` | `snake_case` on wire/logs/events (`camelCase` in JS memory) | `snake_case` | `snake_case` |
| Tables / columns | — | — | — | plural or repo-consistent `snake_case`, schema-qualified |
| Errors / codes | `Err...` sentinels; `snake_case` wire codes | `snake_case` wire codes | `snake_case` wire codes | — |

- Match the naming pattern of the directory you edit; never rename public APIs or wire keys for
  cosmetic reasons.
- Spell out domain terms cleanly (`invoiceLine`, `tenantID`, `request_id`); avoid cryptic
  abbreviations (`tmp`, `val2`, `mgr`, `proc`).

## 6. Comments & Documentation

- **Comment the non-obvious *why*, never the *what*.** Explain invariants, concurrency ordering,
  security boundaries, protocol quirks, or deliberate trade-offs. Do not narrate assignment lines.
- **Document public contracts:**
  - Go: doc comments on exported types, functions, constants, and packages (`gofmt` / Go style).
  - TS/JS: JSDoc on exported SDK/library APIs and non-obvious helper contracts.
  - Python: concise module/public-function docstrings.
- **One canonical doc per concern.** Update the owning README/doc in the same change rather than
  creating dated notes, refactor logs, or duplicate guides. Keep comments accurate — delete stale
  version comments immediately when noticed on touched lines.

## 7. Touch-Scoped Boy Scout Policy (Legacy Code)

When editing existing code that predates these standards:

1. **New code** you add **MUST** follow the full standard.
2. **Directly modified lines/functions** **SHOULD** converge to the standard if the change stays
   minimal, safe, and covered by a focused test.
3. **Untouched code** in the same file or repo **MUST** stay untouched — do not reformat whole
   legacy files, rename unaffected symbols, or swap logging libraries across unrelated modules.
4. When you spot significant drift, note it briefly for [DRIFT-REGISTRY.md](DRIFT-REGISTRY.md) and
   let the maintainer schedule it deliberately.

## 8. Shared Editor Baseline

Every repository **SHOULD** carry `.editorconfig` (template:
[templates/configs/.editorconfig](templates/configs/.editorconfig)): UTF-8, LF endings, 2-space
indent (tabs in `Makefile` and Go via `gofmt`/`goimports`), final newline, trim trailing whitespace
(except Markdown).
