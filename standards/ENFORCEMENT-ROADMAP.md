# Enforcement Roadmap (Docs → Executable Guardrails)

Markdown standards stop drift only when paired with automated checks that make violating them
harder than following them. This effort completes **Phase 0 (Standards & LLM Wiring)**; Phases 1–4
define the concrete, low-risk rollout order for executable enforcement.

Starter configs live in [templates/configs/](templates/configs/).

## Phase 0 — Standards & Agent Wiring (Complete)

- Canonical standards in `LinearBits/.github/standards/` (`INDEX.md`, `LLM-PLAYBOOK.md`,
  `AI-TOOL-MATRIX.md`, architecture, style, logging/errors, canonical libraries, 8
  language/platform guides, drift registry).
- Templates for `AGENTS.md` / `CLAUDE.md` / `GEMINI.md` / `.github/copilot-instructions.md` /
  `.cursor/rules/linearbits-standards.mdc`, refactor contract, starter configs, and reusable AI
  skill pack (`templates/skills/`).
- Automated checker and sync tool: `scripts/check-standards.mjs` and
  `scripts/sync-llm-wiring.mjs`.
- Thin universal LLM entrypoints wired across all 12 active LinearBits repositories (plus global
  machine-level pointers/skills where applicable).

## Phase 1 — Hygiene & Version Alignment (Low Risk, 1 PR per repo)

- Add missing `.editorconfig`, `.nvmrc` (`24.19.0`), `engines.node`, `Makefile`, `zizmor.yml`, and
  CI `validate-pr.yml` / `avoid-typos.yml` to lagging repos (`linear-mobile`, `linear-mcp`,
  `linear-video` — initialize git for `linear-video` only after maintainer decides data/media
  ignore rules).
- Align Go module directives (`go 1.26.11` across `shared`, `realtime`, `study-journal`) and fix
  stale version comments (`CI pins node 20`, `Node 20 ESM server`).
- Standardize Prettier `proseWrap: "always"` anywhere Prettier remains; migrate plain repos to
  `.oxfmtrc.jsonc` from [templates/configs/.oxfmtrc.jsonc](templates/configs/.oxfmtrc.jsonc).
- Replace duplicated gitignored copies of `.agents/skills/*` with a single sync source from
  `.github/standards/templates/skills/` (or pinned upstream `skills-lock.json`).

## Phase 2 — Unified Linters & Formatters (Medium Risk, Ratcheted)

- **Go:** Adopt [templates/configs/.golangci.yml](templates/configs/.golangci.yml) (v2 + `depguard`
  + `goimports`) across `linear-bits`, `linear-erp`, and `linear-job`. Add `depguard` rules blocking
  direct stdlib `"log"`, bare `"net/http"` client construction outside `shared/egress`, and
  unauthorized cross-layer imports.
- **JS/TS:** Extend `linear-bits/packages/oxlint-config/shared.mjs` (template:
  [templates/configs/oxlint.config.mjs](templates/configs/oxlint.config.mjs)) to all TS/JS repos.
  Keep ESLint 9 strictly for type-aware and import-boundary rules `oxlint` does not yet support;
  keep `eslint-config-expo` for `linear-mobile`.
- **Python:** Converge `linear-bits/ml/pyproject.toml` and `linear-erp/ml/services/erp/pyproject.toml`
  onto [templates/configs/pyproject-ruff-mypy.toml](templates/configs/pyproject-ruff-mypy.toml)
  (enabling `C4`, `PTH`, `S*`, and consistent `E501` policy).

## Phase 3 — Architecture Tests & Shrink-Only Ratchets

Run `make arch` in each product checkout. Each repository owns its applicable layer rules and
size limits. Web suites and standalone tools use the import scanner from `@linearbits/arch-tools`
through the package or its synchronized standalone copy.

- **Go (`internal/archtest`):** Mirror the core ratchet set in every Go service repo:
  - `imports_test.go` / `layering_test.go` (domain cannot import transport/SQL/env).
  - `table_ownership_test.go` (`ownership.yaml` enforced).
  - `bare_http_client_ratchet_test.go` (must use `shared/egress.NewClient`).
  - `hand_built_error_ratchet_test.go` (must use `shared/httputil.Problem`).
  - `env_reads_test.go` (read env only in config loader).
  - `package_size_ratchet_test.go` (shrink-only).
  - `route_access_test.go` & `route_entitlement_test.go` (default-deny routes).
- **JS/TS (`check-arch.mjs` / `packages/arch-tools`):** Wire zero-cycle checks, module isolation
  (`modules/*` never import sibling modules or `shell/surfaces`), `check-raw-fetch`,
  `check-server-state`, and shrink-only 600-line file-size ratchets into every repo's `make check`.
  Starter: [templates/configs/check-arch.mjs](templates/configs/check-arch.mjs).
- **Python:** Add import-linter / AST test verifying services import `linearml_core.{logging,errors}`
  rather than `structlog`, `print()`, or custom error envelopes.

## Phase 4 — Cross-Repo Convergence & Reusable CI

- Reusable GitHub Actions workflows in `LinearBits/.github/.github/workflows/` (optional future
  step): `check-go.yml`, `check-node.yml`, `check-python.yml`, `check-docs.yml`, `zizmor.yml`.
- Automated CI check rejecting PRs that increase any ratchet baseline without a dedicated label.
- Automated `standards-check` verifying every repo's `AGENTS.md` links to `standards/INDEX.md` and
  contains no stale duplicated org rules.
- Work through P0/P1 structural duplications recorded in [DRIFT-REGISTRY.md](DRIFT-REGISTRY.md)
  (browser extension fork, `anim-runtime` mirror drift, `linear-erp` converging onto `shared/*`,
  Python `structlog` → `linearml_core.logging`).

## How to Introduce a New Automated Check Safely

1. Run the rule in report mode and save current violations in a **shrink-only baseline file**
   (e.g., `oxlint-rule-baselines.json` or `testdata/*.txt`).
2. Fail CI immediately on **any new violation** or baseline increase.
3. Never block unrelated PRs with a flag-day rewrite; shrink the baseline gradually as files are
   touched.
