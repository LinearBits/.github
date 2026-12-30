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
| D-01 | `linear-job/browser` vs `linear-browser-extension` | **Resolved** (2026-12-29): `linear-browser-extension` PR `#48` (`15c1aab`) and `linear-job` PR `#87` (`a4c48155`) consolidated `job-companion` and `ai-apply-worker` into `linear-job/browser/`. | [ARCHITECTURE-AND-EXTENSIBILITY.md §5](ARCHITECTURE-AND-EXTENSIBILITY.md#5-cross-repository--license-boundaries) | Done — keep `linear-browser-extension` scoped to `creators` and `leetcode`. |
| D-02 | `linear-bits/packages/anim-runtime` vs `linear-runtime/packages/anim-runtime` | 6 files drifted (`README.md`, `package.json`, `src/index.ts`, `src/loader.ts`, `src/effects/components/EffectControls.tsx`, `tsconfig.json`) despite mirror-only policy. | [ARCHITECTURE-AND-EXTENSIBILITY.md §5](ARCHITECTURE-AND-EXTENSIBILITY.md#5-cross-repository--license-boundaries) | Port intended changes into `linear-bits/packages/anim-runtime`, run `make workspace-sync` in `linear-bits`, and verify `--check` passes. |

## P1 — Logging, Routing & Error-Contract Splits

| ID | Repos / Paths | Observed Drift | Target Standard | Recommended Action |
| --- | --- | --- | --- | --- |
| D-03 | `linear-erp/backend/internal/platform/{logging,observability,http,errors}` & `internal/pkg/apperr` | Duplicates `linear-bits/backend/shared/{logging,httputil,httproute}` (33 logging files, 23 observability files, custom `AppError`/`DomainError`, 2 stdlib `"log"` imports: `internal/platform/logging/logging_core.go:8` and `internal/modules/workflow/nodes/httpbreaker/breaker_test.go:7`). | [LOGGING-ERRORS-AND-OBSERVABILITY.md](LOGGING-ERRORS-AND-OBSERVABILITY.md), [languages/go.md](languages/go.md) | Bridge/converge logging redaction, `X-Request-ID`, and RFC 7807 `Problem` onto `shared/*`; replace the remaining stdlib `"log"` imports. Keep ERP-specific domain plugin kits (`pluginkit`, `extensions`, `entityplugin`, `rulehooks`). |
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
| D-12 | `linear-mcp`, `linear-video` | `linear-mcp` lacks `.nvmrc` (`engines.node` is `>=20.0.0`, CI uses Node `24`); `linear-video` lacks `.nvmrc`/`engines.node` and `AGENTS.md` notes `Node 20 ESM server` (verify on Node `24.19.0` before updating). | [languages/typescript-javascript.md §1](languages/typescript-javascript.md#1-runtime--module-discipline) | Add `.nvmrc` (`24.19.0`) to `linear-mcp` (keep `engines.node` compatible for CLI users) and verify/align `linear-video` on Node `24.19.0`. |

## P3 — Repository Hygiene, Skills & Stale Docs/Worktrees

| ID | Repos / Paths | Observed Drift | Target Standard | Recommended Action |
| --- | --- | --- | --- | --- |
| D-13 | `linear-video` | Not a Git repository; lacks `CONTRIBUTING.md`, `.editorconfig`, `.coderabbit.yaml`, `Makefile`, `zizmor.yml`, CI workflows, and lint/format configs. | [languages/shell-ci-infra.md](languages/shell-ci-infra.md) | Decide git/media ignore policy (separate large renders/recordings), add hygiene configs and `Makefile`. |
| D-14 | `linear-mobile`, `linear-mcp`, `linear-private` | `linear-mobile` lacks `.coderabbit.yaml`, `zizmor.yml`, `avoid-typos.yml`, `validate-pr.yml`, `skills-lock.json`; `linear-mcp` lacks `.editorconfig`, `Makefile`; `linear-private` lacks `zizmor.yml`. | [ENFORCEMENT-ROADMAP.md Phase 1](ENFORCEMENT-ROADMAP.md#phase-1--hygiene--version-alignment-low-risk-1-pr-per-repo) | Backfill missing hygiene files in small per-repo PRs. |
| D-15 | `.agents/skills/*` across repos | Identical gitignored local skill directories are duplicated across 3–6 repos. | [templates/skills/](templates/skills/) | Consolidate reusable org skills in `.github/standards/templates/skills/` (symlinked globally in `~/.gemini/config/skills/`). |
| D-16 | `linearbits/jobs-host-consumer`, `linearbits/jobs-private-consumer` | Two active dirty git worktrees remain alongside main checkouts (`codex/jobs-release-inputs`, `codex/jobs-worker-release`). | [languages/shell-ci-infra.md §5](languages/shell-ci-infra.md#5-secrets--gitworktree-hygiene) | Land or archive their work, then run `git worktree remove` and `git worktree prune`. |

## Target-Stack Lock Notes

- **2026-12-30 (Strict MIT / Apache-2.0 Zero-Waiver Lock & Wave 1 Execution):** Maintainer locked pure `MIT`/`Apache-2.0` target additions in [CANONICAL-LIBRARIES.md §8](CANONICAL-LIBRARIES.md#8-approved-target-additions-strict-commercial-safe-licensing).
  - **Completed in Wave 1:** `linear-bits/web` (`perfect-freehand` + `roughjs` IdeaBoard ink/rough shapes; `@linearbits/draft-editor` & `draft-js` severed from `web`; Chromium smoke harness `browser-smoke.mjs` unified onto `@playwright/test`; Admin `LessonEditor` consolidated onto Tiptap removing all 14 `@editorjs/*` + `editorjs-*` deps) and `linear-encyclopedia` (`@orama/orama@3.1.18` `Apache-2.0` + `esbuild@0.28.2` `MIT` with zero non-MIT/Apache-2.0 transitive deps).
  - **Deferred pending maintainer transitive-license ruling / binary install:** Registry audit verified direct `MIT`/`Apache-2.0` npm packages `echarts` (`zrender` `BSD-3-Clause`), `exceljs` (`saxes` `ISC`, `duplexer2`/`ieee754` `BSD-3-Clause`, `graceful-fs`/`minimatch` `BlueOak-1.0.0`), `wxt` (`linkedom`/`cliui`/`yargs-parser` `ISC`, `css-*`/`domhandler`/`entities` `BSD-2-Clause`, `filesize`/`source-map*` `BSD-3-Clause`), and `accessibility-checker` (`devtools-protocol` `BSD-3-Clause`, `esprima`/`escodegen` `BSD-2-Clause`, `argparse` `PSF-2.0`) pull transitive non-MIT/Apache-2.0 sub-packages; `typst` (`Apache-2.0`) awaits binary provisioning in CI/Dockerfiles.
