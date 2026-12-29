# LinearBits Cross-Repo Engineering Standards

This directory is the **single source of truth** for how software is architected, written, logged,
tested, and refactored across all LinearBits repositories. Both human engineers and AI/LLM coding
agents (Antigravity, Claude Code, Codex, Gemini CLI, Cursor) **MUST** follow these standards.

> **Precedence rule:** A repository's local `AGENTS.md` (and its feature-local `README.md` /
> canonical `docs/`) supplies domain-specific rules and may narrow these standards further. It
> overrides an org default **only** where an explicit documented exception exists. If a rule
> conflicts silently, stop and ask the maintainer instead of guessing.

## Normative Keywords

- **MUST / MUST NOT** — mandatory. Blocking for PR review and AI changes; deviations require
  explicit maintainer approval.
- **SHOULD / SHOULD NOT** — strong default. Deviate only with a short written reason in the PR
  description or commit message.
- **MAY** — optional enhancement or repo-specific choice.

## Scope

**In scope (12 LinearBits projects):** `linear-bits`, `linear-erp`, `linear-job`, `linear-mobile`,
`linear-browser-extension`, `linear-courses`, `linear-encyclopedia`, `linear-memory-language`,
`linear-mcp`, `linear-runtime`, `linear-private`, and `linear-video`.

**Out of scope:** external reference clones (such as `supabase/`), personal folders, assessments,
and temporary git worktrees.

## Reading Paths

| If you are… | Read in this order |
| --- | --- |
| An AI/LLM agent starting any task | [LLM-PLAYBOOK.md](LLM-PLAYBOOK.md) → repo `AGENTS.md` → matching `languages/*.md` |
| Refactoring existing code | [LLM-PLAYBOOK.md](LLM-PLAYBOOK.md) → [CODING-STYLE-AND-EFFICIENCY.md](CODING-STYLE-AND-EFFICIENCY.md) → [templates/REFACTOR-CONTRACT.md](templates/REFACTOR-CONTRACT.md) |
| Adding a new feature, module, or integration | [ARCHITECTURE-AND-EXTENSIBILITY.md](ARCHITECTURE-AND-EXTENSIBILITY.md) → [CANONICAL-LIBRARIES.md](CANONICAL-LIBRARIES.md) → matching `languages/*.md` |
| Adding logging, errors, metrics, or analytics | [LOGGING-ERRORS-AND-OBSERVABILITY.md](LOGGING-ERRORS-AND-OBSERVABILITY.md) |
| Checking approved libraries or tools | [CANONICAL-LIBRARIES.md](CANONICAL-LIBRARIES.md) |
| Planning lint/CI convergence or fixing legacy debt | [ENFORCEMENT-ROADMAP.md](ENFORCEMENT-ROADMAP.md) → [DRIFT-REGISTRY.md](DRIFT-REGISTRY.md) |
| Onboarding a repo or AI tool | [AI-TOOL-MATRIX.md](AI-TOOL-MATRIX.md) → [templates/AGENTS.stub.md](templates/AGENTS.stub.md) and [templates/skills/](templates/skills/) |

## Document Map

### Core standards

- [LLM-PLAYBOOK.md](LLM-PLAYBOOK.md) — anti-freelancing contract, pre-refactor gate, stop-and-ask triggers, boy-scout policy.
- [ARCHITECTURE-AND-EXTENSIBILITY.md](ARCHITECTURE-AND-EXTENSIBILITY.md) — Open/Closed extension-first blueprint (`Contract → Registry/Factory → Capability Interfaces → Discovery/Config → Isolation Arch-Test`), worked Go/TS/Python templates, and `linear-bits` vs `linear-erp` plugin mapping.
- [CODING-STYLE-AND-EFFICIENCY.md](CODING-STYLE-AND-EFFICIENCY.md) — functional core / thin shell, error discipline, performance defaults, size ratchets, naming, comments, and docstrings.
- [LOGGING-ERRORS-AND-OBSERVABILITY.md](LOGGING-ERRORS-AND-OBSERVABILITY.md) — unified JSON log schema, severity rubric, redaction list, correlation/trace propagation, error envelopes, and telemetry routing.
- [CANONICAL-LIBRARIES.md](CANONICAL-LIBRARIES.md) — locked stack and approved libraries per concern across every language, plus "ask before adding" rules.
- [ENFORCEMENT-ROADMAP.md](ENFORCEMENT-ROADMAP.md) — phased automation roadmap from docs to linters, formatters, arch tests, and CI gates.
- [DRIFT-REGISTRY.md](DRIFT-REGISTRY.md) — baseline audit of known cross-repo inconsistencies and duplications (prioritized follow-up backlog).
- [AI-TOOL-MATRIX.md](AI-TOOL-MATRIX.md) — which files each LLM (Antigravity, Claude Code, Codex, Gemini CLI, Copilot, Cursor) auto-loads across all 12 repos.

### Language & platform guides

- [languages/go.md](languages/go.md) — Go `1.26.11` backend services, modules, `httproute`, `slog`, RFC 7807, `egress`, `pgx/v5` + `sqlc` + `SafeSQL`, `golangci-lint` v2.
- [languages/typescript-javascript.md](languages/typescript-javascript.md) — Node `24.19.0`, TypeScript, plain ESM, Cloudflare Workers, MV3 extensions, MCP bridge.
- [languages/web-react.md](languages/web-react.md) — React 19 web apps, Vite, Tailwind v4, `@linearbits/design`, forms, server/client state, accessibility, Vitest.
- [languages/mobile-expo.md](languages/mobile-expo.md) — Expo/React Native app-of-apps isolation, versioned Expo docs check, Expo Router, local SQLite, license separation.
- [languages/python.md](languages/python.md) — Python `3.12.16`, `uv`, FastAPI, Pydantic v2, stdlib JSON logging, error envelopes, Ruff, mypy, pytest.
- [languages/sql-database.md](languages/sql-database.md) — PostgreSQL canonical migrations, ownership, RLS/tenancy, `sqlc`, `SafeSQL`, and SQLite guidance.
- [languages/shell-ci-infra.md](languages/shell-ci-infra.md) — Shell, `Makefile`, GitHub Actions, `zizmor`, Docker, Cloudflare Workers, Railway IaC, and git hygiene.
- [languages/swift-kotlin-bridge.md](languages/swift-kotlin-bridge.md) — Concise addendum for native iOS/Android sensor bridges (`drive-companion`).

### Templates & reusable AI pack

- [templates/AGENTS.stub.md](templates/AGENTS.stub.md), [templates/CLAUDE.stub.md](templates/CLAUDE.stub.md), [templates/GEMINI.stub.md](templates/GEMINI.stub.md), [templates/copilot-instructions.stub.md](templates/copilot-instructions.stub.md), [templates/cursor-rule.stub.mdc](templates/cursor-rule.stub.mdc)
- [templates/REFACTOR-CONTRACT.md](templates/REFACTOR-CONTRACT.md)
- [templates/configs/](templates/configs/) — starter `.editorconfig`, `.golangci.yml`, `oxlint.config.mjs`, `.oxfmtrc.jsonc`, `pyproject-ruff-mypy.toml`, and `check-arch.mjs`.
- [templates/skills/](templates/skills/) — drop-in AI skill modules (`linearbits-standards`, `refactor-contract`, `backend-plugin-module`, `logging-and-errors`).
- [scripts/check-standards.mjs](scripts/check-standards.mjs) and [scripts/sync-llm-wiring.mjs](scripts/sync-llm-wiring.mjs) — link/template validator and idempotent LLM pointer sync tool.

## Updating These Standards

1. One fact lives in one canonical file. Link instead of duplicating rules across repos.
2. Standards describe the **target** contract. If existing code still differs, record the gap in
   [DRIFT-REGISTRY.md](DRIFT-REGISTRY.md) rather than watering down the standard.
3. Changes that flip a canonical library, error envelope, log key, or plugin contract require
   maintainer approval and a short migration note in [DRIFT-REGISTRY.md](DRIFT-REGISTRY.md).
