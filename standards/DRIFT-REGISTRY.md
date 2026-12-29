# Cross-Repo Drift & Duplication Registry

Baseline snapshot captured **2026-12-29** during Phase 0 standardization across the 12 in-scope
LinearBits repositories/projects. **No application code was altered** during Phase 0; this file is
the prioritized backlog for bringing existing code into alignment with the canonical standards.

> **Update rule:** When fixing an item, remove it from the active table (or mark it resolved with
> the commit hash). When discovering new structural drift, append it here instead of performing an
> unrequested drive-by rewrite.

## P0 — Duplicated or Diverged Source of Truth

| ID | Repos / Paths | Observed Drift | Target Standard | Recommended Action |
| --- | --- | --- | --- | --- |
| D-01 | `linear-job/browser/{extensions/job-companion,services/ai-apply-worker}` vs `linear-browser-extension/{extensions/job-companion,services/ai-apply-worker}` | Duplicate copies have diverged (`API.md`, `package.json`, `worker.mjs`, `browser.test.mjs`, packaged zip versions `v0.11.1` vs `v0.9.0`–`v0.11.0`). | [ARCHITECTURE-AND-EXTENSIBILITY.md §5](ARCHITECTURE-AND-EXTENSIBILITY.md#5-cross-repository--license-boundaries) | Reconcile unique fixes into `linear-browser-extension` (canonical owner), verify license boundaries, and remove the duplicate copy in `linear-job/browser/`. |
| D-02 | `linear-bits/packages/anim-runtime` vs `linear-runtime/packages/anim-runtime` | 6 files drifted (`README.md`, `package.json`, `src/index.ts`, `src/loader.ts`, `src/effects/components/EffectControls.tsx`, `tsconfig.json`) despite mirror-only policy. | [ARCHITECTURE-AND-EXTENSIBILITY.md §5](ARCHITECTURE-AND-EXTENSIBILITY.md#5-cross-repository--license-boundaries) | Port intended changes into `linear-bits/packages/anim-runtime`, run `make workspace-sync` in `linear-bits`, and verify `--check` passes. |

## P1 — Logging, Routing & Error-Contract Splits

| ID | Repos / Paths | Observed Drift | Target Standard | Recommended Action |
| --- | --- | --- | --- | --- |
| D-03 | `linear-erp/backend/internal/platform/{logging,observability,http,errors}` & `internal/pkg/apperr` | Duplicates `linear-bits/backend/shared/{logging,httputil,httproute}` (33 logging files, 23 observability files, custom `AppError`/`DomainError`, 3 stdlib `"log"` imports). | [LOGGING-ERRORS-AND-OBSERVABILITY.md](LOGGING-ERRORS-AND-OBSERVABILITY.md), [languages/go.md](languages/go.md) | Bridge/converge logging redaction, `X-Request-ID`, and RFC 7807 `Problem` onto `shared/*`; remove the 3 stdlib `"log"` imports. Keep ERP-specific domain plugin kits (`pluginkit`, `extensions`, `entityplugin`, `rulehooks`). |
| D-04 | `linear-erp/backend` (`chi/v5`, 232 imports) | Registers HTTP routes directly on `go-chi/chi/v5` rather than `shared/httproute` declarative access/entitlement/timeout/body-cap options. | [languages/go.md §2](languages/go.md#2-http-routes--outbound-calls) | Introduce `httproute` wrapper adapter incrementally on new/modified routes; add default-deny route access test. |
| D-05 | `linear-erp/ml/services/erp` (`structlog`) vs `linear-bits/ml/packages/core` (`logging.py`) | Python logging split between `structlog` and stdlib `logging` + JSON formatter. | [languages/python.md §3](languages/python.md#3-logging--error-envelopes) | Migrate `linear-erp/ml` onto `linearml_core.logging` + redaction policy; drop `structlog` dependency when unused. |
| D-06 | `linear-bits/ml/services/voice` | Still returns `{"ok": false, "error": ...}` rather than `{"error": {"code", "message"}}`. | [LOGGING-ERRORS-AND-OBSERVABILITY.md §5.2](LOGGING-ERRORS-AND-OBSERVABILITY.md#52-python-http-services-linearml_coreerrorspy) | Coordinate with voice clients, switch to `linearml_core.errors.error_body`, and remove legacy note. |

## P2 — Tooling, Lint, Format & Version Drift

| ID | Repos / Paths | Observed Drift | Target Standard | Recommended Action |
| --- | --- | --- | --- | --- |
| D-07 | All JS/TS repos (`oxlint`, ESLint 9, `eslint-config-expo`, `oxfmt`, Prettier) | Three linters and dual formatters; `linear-bits/.prettierrc.json` sets `proseWrap: "always"` while `web/.prettierrc.json` omits it; `linear-mcp` has `.oxfmtrc.jsonc` only; `linear-private` has `.prettierrc.json` only; `linear-mobile` and `linear-video` have neither. | [languages/typescript-javascript.md §2](languages/typescript-javascript.md#2-lint--format-target) | Roll out shared `oxlint` + `oxfmt` baseline (`templates/configs/`); align `proseWrap: "always"` where Prettier stays. |
| D-08 | `linear-bits/backend/.golangci.yml`, `shared/.golangci.yml`, `linear-job/backend/.golangci.yml` vs `linear-erp/backend/.golangci.yml` | Only `linear-erp` enables `depguard` and `goimports`; the others use `gofmt` without `depguard`. | [templates/configs/.golangci.yml](templates/configs/.golangci.yml) | Standardize all Go repos on v2 + `depguard` + `goimports`. |
| D-09 | `linear-bits/ml/pyproject.toml` vs `linear-erp/ml/services/erp/pyproject.toml` | ERP enables `C4`, `PTH` and ignores `E501`; hub `ml/pyproject.toml` omits `C4`/`PTH` and enforces `E501`. | [templates/configs/pyproject-ruff-mypy.toml](templates/configs/pyproject-ruff-mypy.toml) | Unify Ruff rule set and `E501` policy across all Python workspaces. |
| D-10 | Go `go.mod` versions | `1.26.11` (app modules & Dockerfiles) vs `1.26.0` (`shared`, `realtime`, `study-journal`) vs `1.23` (`linear-private/workspace/licensing/sample/go.mod`). | [CANONICAL-LIBRARIES.md §1](CANONICAL-LIBRARIES.md#1-runtime--language-pins) | Align active modules to `1.26.11` (update sample intentionally if still maintained). |
| D-11 | TypeScript & React versions | TS spans `^5.6.3` (`linear-bits/web`, `linear-video`), `5.9.3` (`linear-courses`), `~6.0.3` (`linear-mobile` apps); React is `^19.3.1` (`web`), `19.2.3` (`mobile`), `^18.3.1` (`linear-video`). | [CANONICAL-LIBRARIES.md §1](CANONICAL-LIBRARIES.md#1-runtime--language-pins) | Align web/package TS versions deliberately; note Expo/Remotion upstream compatibility before bumping. |
| D-12 | `linear-mcp`, `linear-video` | Missing `.nvmrc` and `engines.node` (`24.19.0`); `linear-video/AGENTS.md` still says `Node 20 ESM server`; `linear-bits/web/eslint.config.js:445` still has stale comment `CI pins node 20`. | [languages/typescript-javascript.md §1](languages/typescript-javascript.md#1-runtime--module-discipline) | Add `.nvmrc`/`engines.node` and remove stale Node 20 references. |

## P3 — Repository Hygiene, Skills & Stale Docs/Worktrees

| ID | Repos / Paths | Observed Drift | Target Standard | Recommended Action |
| --- | --- | --- | --- | --- |
| D-13 | `linear-video` | Not a Git repository; lacks `CONTRIBUTING.md`, `.editorconfig`, `.coderabbit.yaml`, `Makefile`, `zizmor.yml`, CI workflows, and lint/format configs. | [languages/shell-ci-infra.md](languages/shell-ci-infra.md) | Decide git/media ignore policy (separate large renders/recordings), add hygiene configs and `Makefile`. |
| D-14 | `linear-mobile`, `linear-mcp`, `linear-private` | `linear-mobile` lacks `.coderabbit.yaml`, `zizmor.yml`, `avoid-typos.yml`, `validate-pr.yml`, `skills-lock.json`; `linear-mcp` lacks `.editorconfig`, `Makefile`; `linear-private` lacks `zizmor.yml`. | [ENFORCEMENT-ROADMAP.md Phase 1](ENFORCEMENT-ROADMAP.md#phase-1--hygiene--version-alignment-low-risk-1-pr-per-repo) | Backfill missing hygiene files in small per-repo PRs. |
| D-15 | `.agents/skills/*` across repos | Identical skill directories duplicated and gitignored across 3–6 repos; `linear-bits/backend/AGENTS.md` describes skills as gitignored while `linear-bits/.gitignore` tracks 3 repo-specific skills (`forms`, `safe-sql-execution`, `telemetry-standards`). | [templates/skills/](templates/skills/) | Consolidate reusable org skills in `.github/standards/templates/skills/` and clarify tracked vs local skills in `backend/AGENTS.md`. |
| D-16 | `linear-bits/docs/ARCHITECTURE.md` | References "57 embedded ERP domain modules", while `linear-erp/backend/internal/modules/` has 58 directories. | [CODING-STYLE-AND-EFFICIENCY.md §6](CODING-STYLE-AND-EFFICIENCY.md#6-comments--documentation) | Verify exact embedded module count and update the canonical sentence. |
| D-17 | `linearbits/jobs-host-consumer`, `linearbits/jobs-private-consumer` | Two active dirty git worktrees remain alongside main checkouts (`codex/jobs-release-inputs`, `codex/jobs-worker-release`). | [languages/shell-ci-infra.md §5](languages/shell-ci-infra.md#5-secrets--gitworktree-hygiene) | Land or archive their work, then run `git worktree remove` and `git worktree prune`. |
