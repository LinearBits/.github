---
name: linearbits-standards
description: Canonical LinearBits cross-repo coding, architecture, logging, library, and AI refactoring rules. Load before coding or refactoring in any LinearBits repository.
---

# LinearBits Cross-Repo Standards

Read `../.github/standards/INDEX.md` (or `https://github.com/LinearBits/.github/blob/main/standards/INDEX.md`)
and the repository's local `AGENTS.md` before changing code.

## Quick Rules

1. **Reuse before creating** — check existing helpers, contracts, and `linear-bits` shared packages first.
2. **Extend via plugins/registries/contracts** instead of adding conditionals to core hosts.
3. **Locked libraries only** (`CANONICAL-LIBRARIES.md`) — stop and ask before adding or replacing any dependency.
4. **Unified logging & errors** (`LOGGING-ERRORS-AND-OBSERVABILITY.md`) — zero PII/secrets, `X-Request-ID`, RFC 7807 (Go), `{"error":{"code","message"}}` (Python), typed `Result` (web/mobile).
5. **Touch-scoped Boy Scout** — new and directly modified code conforms; never drive-by rewrite unrelated files.
6. **Verify narrowly** — run the smallest focused check; never inflate shrink-only ratchets or swallow errors.
7. **Respect license & mirror boundaries** — never copy BUSL-1.1 (`linear-job`) into AGPL/MIT repos; never edit generated/mirrored files directly.
8. **Git safety** — stage by explicit path, preserve unrelated dirty files, commit verified milestones locally, never push without approval.

Load the matching language guide from `../.github/standards/languages/`:
`go.md`, `typescript-javascript.md`, `web-react.md`, `mobile-expo.md`, `python.md`,
`sql-database.md`, `shell-ci-infra.md`, `swift-kotlin-bridge.md`.
