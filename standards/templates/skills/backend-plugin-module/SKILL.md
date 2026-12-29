---
name: backend-plugin-module
description: Blueprint for adding extensible Go, TypeScript, or Python plugin modules using LinearBits' 5-part Contract -> Registry -> Capability Traits -> Discovery -> Isolation Gate pattern without editing core hosts.
---

# Backend & Platform Plugin Module

Follow `../.github/standards/ARCHITECTURE-AND-EXTENSIBILITY.md`.

## 5-Part Checklist

1. **Contract:** Narrow interfaces + value types only; zero concrete/host imports.
2. **Registry / Factory:** Validate lowercase slug names, panic/throw on `nil` or duplicate registration, resolve `Requires` topologically, iterate sorted by name, return `nil`/`null`/`None` when optional config is absent.
3. **Optional Capability Traits:** Keep the core interface minimal (`Name`, `Register`); attach health, worker loops, close/dispose, privacy export, search, or notifications as narrow opt-in interfaces.
4. **Discovery / Config:** Mount under an isolated prefix/schema (`/api/ext/<name>/`, `ext_<module>`), wrap in panic/error isolation, gate behind a feature flag (disabled → `404`), and never add plugin names to core host `switch`/`if` blocks.
5. **Isolation Gate:** Add/update arch tests (`internal/archtest`, `depguard`, `check-arch.mjs`, ESLint boundaries) proving zero sibling-plugin imports and strict table/contract ownership.

## Existing Host Extension Points (Reuse First)

- Go core: `app.RegisterModule` (`linear-bits/backend/internal/app/module.go`) + `shared/*contract`.
- Go ERP: manifest `Extends` + `extensions.Hook` (`Before` transactional / `After` logged) + outbox events for guaranteed delivery; DI ports in `plugincaps`.
- Web UI: `defineModule` from `@linearbits/sdk` under `web/src/modules/<domain>/<id>/module.ts`.
- Packs/Add-ons: `@linearbits/sdk/plugin`, `@linearbits/sdk/course-*`, `@linearbits/sdk/addon`.
- Python: `Protocol` + `PluginRegistry` + FastAPI `APIRouter` factory.
