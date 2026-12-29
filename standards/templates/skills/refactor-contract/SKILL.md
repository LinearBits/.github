---
name: refactor-contract
description: Enforces LinearBits' mandatory pre-refactor Change Contract, Open/Closed scoping, and stop-and-ask gates before modifying multiple files, core code, contracts, or dependencies.
---

# Pre-Refactor Contract Gate

Before editing code on any task touching >1 file, refactoring existing code, editing shared/core
packages, changing public contracts/schemas/events, or touching dependencies:

1. Check `git status --short` and read the owning `AGENTS.md` + canonical doc.
2. Output the filled **Change Contract** from `../.github/standards/templates/REFACTOR-CONTRACT.md`:
   - Goal (1 sentence)
   - Extension axis vs. core edit (prefer extending without touching core)
   - Exact files to touch (explicit list)
   - Invariants preserved (APIs, error envelopes, DB/RLS, route access/entitlements, licenses)
   - Logging / errors impact
   - New dependencies (must be `0`, else STOP and ask)
   - Focused verification command(s)
   - Out of scope (adjacent legacy code left untouched)
3. **STOP and ask** before proceeding if the task would:
   - add/upgrade/replace any dependency or runtime version;
   - edit core wiring when an extension point exists, or break a public contract;
   - introduce a new abstraction layer not in `ARCHITECTURE-AND-EXTENSIBILITY.md`;
   - alter log keys, error envelopes, analytics names, auth/RBAC/entitlements, or DB migrations/RLS;
   - refactor files outside requested scope, push to remotes, or touch production.
4. Keep edits strictly scoped; log larger legacy debt as a note for `DRIFT-REGISTRY.md`.
