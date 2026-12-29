# LLM Coding & Refactoring Playbook

Read this document **before** writing, editing, or refactoring code in any LinearBits repository.
Its job is to prevent AI agents from inventing parallel patterns, swapping approved libraries,
rewriting working architecture unasked, or drifting across repositories.

## 1. Non-Negotiable Rules (Every Task)

1. **Read before editing.** Inspect the repo's `AGENTS.md`, `docs/README.md` (if present), the
   canonical doc for the subsystem, and `git status --short`. Preserve unrelated dirty edits; never
   revert, overwrite, or delete files you did not own.
2. **Reuse before creating.** Search for an existing helper, contract, registry, shared package, or
   hook in the repo or in `../linear-bits` (`shared/*`, `packages/*`) before writing a new one.
3. **Extend — do not hack the core.** When a feature belongs on an existing extension axis (module,
   plugin, pack, add-on, capability interface, route table, hook), implement it through that
   extension point instead of adding conditionals to central switch statements or host wiring. See
   [ARCHITECTURE-AND-EXTENSIBILITY.md](ARCHITECTURE-AND-EXTENSIBILITY.md).
4. **Stay inside the canonical stack.** Use only the libraries, loggers, error helpers, routers,
   validators, formatters, and test runners listed in [CANONICAL-LIBRARIES.md](CANONICAL-LIBRARIES.md).
   Adding **any** dependency (even a dev dependency) requires explicit maintainer approval.
5. **Follow the unified logging & error contract.** Never leave `fmt.Println`, bare stdlib `log`,
   ad-hoc `console.log` debugging, `print()`, hand-built HTTP error JSON, or silent `catch {}` /
   `_ = err` in production code. See [LOGGING-ERRORS-AND-OBSERVABILITY.md](LOGGING-ERRORS-AND-OBSERVABILITY.md).
6. **Touch-scoped Boy Scout rule.**
   - **New code** and **lines you directly modify** **MUST** conform to these standards.
   - **Unrelated legacy code** in the same repository (or untouched regions of the same file)
     **MUST NOT** be rewritten in a drive-by refactor. Note larger drift briefly in your reply or
     propose a follow-up entry for [DRIFT-REGISTRY.md](DRIFT-REGISTRY.md).
7. **Verify with the smallest focused check.** During iteration run the narrowest test, lint, or
   typecheck that proves the change. Never skip tests, weaken assertions, add blind `// eslint-disable`
   / `//nolint` / `# noqa` suppressions, or inflate shrink-only ratchet baselines to get green.
8. **Respect repo & license boundaries.**
   - Never copy code across license-incompatible repos (for example, `linear-job` is BUSL-1.1 and
     `linear-mobile` is AGPL-3.0-or-later).
   - Never edit mirrored files directly in `linear-runtime/packages/anim-runtime` or generated files
     (regenerate at the source).
   - Never print, log, or commit secrets, cookies, DSNs, tokens, or sealed Railway values.

## 2. Mandatory Pre-Refactor Contract

Before editing code for **any non-trivial change** — defined as touching **>1 file**, refactoring
existing logic, modifying a **core/shared package**, changing a **public API / schema / event**, or
altering a **dependency** — output and follow this short contract (template:
[templates/REFACTOR-CONTRACT.md](templates/REFACTOR-CONTRACT.md)):

```markdown
### Change Contract
- **Goal (1 sentence):** <exact behavior change or refactor>
- **Extension axis vs. core edit:** <existing plugin/registry/interface used | why a core edit is unavoidable>
- **Exact files to touch:** <explicit list; no wildcards>
- **Invariants preserved:** <public APIs, error shapes, DB schemas, route access/entitlements, RLS, license boundaries>
- **New dependencies:** `0` (if >0, STOP and ask first)
- **Focused verification:** <exact command(s) to prove correctness>
- **Out of scope (will NOT touch):** <adjacent legacy code left alone>
```

For single-file, purely local bug fixes that match existing contracts, you may proceed directly
without printing the full block — all rules in §1 still apply.

## 3. Hard Stop-and-Ask Triggers

Stop immediately and ask the maintainer **before** making edits when a change would:

1. Add, upgrade, or replace a dependency or runtime version.
2. Modify a shared core file, host wiring (`service.go`, `router`, shell chrome), or public contract
   (`@linearbits/sdk`, `shared/*contract`, OpenAPI/MCP schemas, `packages/shared/src/api/`) when an
   extension point could work instead — or break an existing public contract.
3. Introduce a new abstraction layer, base class, plugin system, or cross-repo package not already
   defined in [ARCHITECTURE-AND-EXTENSIBILITY.md](ARCHITECTURE-AND-EXTENSIBILITY.md).
4. Change logging field names, error envelopes, analytics event names, or auth/RBAC/entitlement rules.
5. Add or alter a database migration, schema, RLS policy, or table ownership (`ownership.yaml`).
6. Refactor an entire module/file outside the requested task scope ("while I'm here…").
7. Deploy, push to a remote, run paid API generation, or touch production infrastructure/data.
8. Touch an area with an active dirty diff that conflicts with your task.

## 4. Forbidden AI Anti-Patterns ("Don't Redo Things")

| Anti-pattern | Do this instead |
| --- | --- |
| "I'll reorganize the folder structure for cleanliness." | Keep the existing repo layout; extend in place. |
| "I'll add axios / logrus / zap / pydantic-settings alternative / lodash / yup." | Use the locked library in [CANONICAL-LIBRARIES.md](CANONICAL-LIBRARIES.md). |
| "I'll copy that helper from the sibling repo." | Import from the canonical shared package or contract; if cross-repo import is impossible, stop and ask. |
| "I'll create a `utils.ts` / `helpers.go` / `common.py` dumping ground." | Place cohesive code beside its owning domain/capability with a specific name. |
| "I'll add a giant `switch` over feature/type names in core." | Register implementations through a factory/registry or capability interface. |
| "I'll swallow this error so the build/UI doesn't fail." | Return/propagate wrapped errors, write a structured log with context, or map to the canonical user-facing error envelope. |
| "I'll bump the ratchet baseline / add `any` / skip the arch test." | Fix the boundary or split the cohesive unit; keep ratchets shrink-only. |
| "I'll run a giant unrelated test suite / reformat the whole repo." | Format and test only changed files/packages. |
| "I'll invent a custom logging format for this new service." | Reuse `shared/logging` (Go), `linearml_core.logging` (Python), or the shared JSON schema (TS/Node). |

## 5. Git & Verification Handoff Discipline

- Check `git status --short` and `git diff --stat` before committing.
- Stage files by **explicit path** (never `git add -A` or `git add .`).
- Commit verified progress locally after each completed milestone; never push or publish without
  explicit maintainer approval.
- Report exact commands run and their real results (and name the commit hash if committed). Never
  claim a suite or check passed without running it on the final edited state.
- Update the owning canonical doc in the same change when behavior, flags, routes, env vars, or
  public exports change.
