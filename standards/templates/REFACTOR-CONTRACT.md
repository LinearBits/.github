### Change Contract

- **Goal (1 sentence):** <exact behavior change or refactor>
- **Extension axis vs. core edit:** <existing plugin/registry/interface/hook used | explain why a core edit is unavoidable>
- **Exact files to touch:**
  - `<path/to/file>`
- **Invariants preserved:** <public APIs, RFC 7807 / Python error envelopes, DB schemas, RLS, route access/entitlements, license boundaries>
- **Logging / errors impact:** <unchanged | exact structured fields/error code matching LOGGING-ERRORS-AND-OBSERVABILITY.md>
- **New dependencies:** `0` _(if >0, STOP and ask the maintainer before editing manifests)_
- **Focused verification:** `<exact command(s) proving the change>`
- **Out of scope (will NOT touch):** <adjacent legacy code left untouched>
