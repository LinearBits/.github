# Architecture & Extensibility Standard

LinearBits optimizes for software you can **extend without modifying the original**. New features,
domains, providers, courses, integrations, and policies **SHOULD** plug into stable contracts and
registries instead of growing conditionals inside core code.

At the same time, **pragmatic simplicity beats speculative abstraction**: apply the plugin
architecture where a **real extension axis** exists (≥2 concrete implementations, third-party or
suite-injected code, optional feature flags, or independently versioned packs). Do **NOT** wrap a
single private helper in three layers of interfaces.

## 1. Universal 5-Part Extension Blueprint

Every pluggable subsystem across Go, TypeScript, and Python **MUST** follow the same five pieces:

```text
1. Contract          → Small, stable interfaces + value types (no concrete imports)
2. Registry/Factory  → Name-validated registration map + dependency order + duplicate panic/throw
3. Capability Traits → Optional narrow interfaces for extra behaviors (Health, Worker, Privacy, Search…)
4. Discovery/Config  → Declarative wiring (init()/manifest/build tag/flag/auto-sync) — zero core switch edits
5. Isolation Gate    → Automated arch test proving extensions cannot import siblings or bypass contracts
```

### Design rules for every part

1. **Contract:**
   - Depend only on standard types and contract value types — never import concrete implementations
     or host internals.
   - Version/tag additive changes; breaking changes require maintainer approval and migration notes.
   - Prefer narrow capability interfaces (1–3 methods) over one bloated `EverythingPlugin` interface.
2. **Registry / Factory:**
   - Validate names with a strict slug pattern (lowercase letters, digits, `-`, `_`).
   - Reject `nil` factories and duplicate registrations **at startup** (fail fast, never silently overwrite).
   - Resolve `Requires` dependencies topologically; fail on missing targets or cycles.
   - Return `(nil, nil)` (Go) or `null` (TS) / `None` (Python) when an optional credential/feature is
     unconfigured so the host cleanly skips mounting.
   - Sort registry iteration deterministically by name so startup, logs, and routes never drift.
3. **Optional Capability Interfaces:**
   - Core requires only the minimal identity/registration contract (`Name`, `Register`).
   - Extra behaviors attach via opt-in traits (type assertion / interface check / optional manifest field):
     lifecycle (`Close`), background loops (`StartWorkers`), health (`CheckHealth`), privacy/data
     export (`PrivacyPlan`), search (`Search`), notifications (`NotificationSpec`).
4. **Discovery / Config:**
   - Mount each extension under an isolated namespace (URL prefix `/api/ext/<name>/`, storage key
     `<module>/<key>`, schema `ext_<module>` or owned schema in `ownership.yaml`).
   - Wrap handler execution in panic/error isolation and feature-flag gating (disabled → `404`, not
     broken `500`s).
   - Core host code (`service.go`, web shell, FastAPI app factory) **MUST NOT** list individual
     plugins by name in `if`/`switch` blocks.
5. **Isolation Gate:**
   - Enforce with an automated test (`internal/archtest`, `check-arch.mjs`, ESLint boundaries,
     `depguard`) that fails CI if:
     - Plugin A imports Plugin B directly (communicate via contracts, DI ports, or domain events).
     - A plugin imports host internals instead of its contract/SDK.
     - A plugin touches tables outside its declared ownership.

## 2. Canonical Mapping in LinearBits Repos

| Layer | Reference Implementation | How New Work Extends It |
| --- | --- | --- |
| Go core extension modules | `linear-bits/backend/internal/app/module.go` (`Module`, `ModuleSpec`, `RegisterModule`, `ModuleDeps`) | Add a drop-in file calling `app.RegisterModule(...)` in `init()`; implement optional `ClosableModule`, `WorkerModule`, `HealthModule`, `PrivacyModule`, `SearchableModule`, or `NotifyModule`. Do **not** edit `service.go`. |
| Go cross-repo contracts & build tags | `linear-bits/backend/shared/{erpcontract,jobcontract,extcontract,hiringcontract}` + `-tags erp_embedded,jobs_embedded,ext_study_journal` | Share narrow interfaces/DTOs in `shared/*contract`; mount sibling suites only through the contract and build tag. |
| Go ERP domain plugin kits (`linear-erp`) | `linear-erp/backend/internal/platform/{pluginkit,plugincaps,entityplugin,extensions,rulehooks}` | Extend another module's record writes via manifest `Extends` + `extensions.Hook` (`Before`/`After`) or domain outbox events — **never** import another module directly (enforced by `TestArchitecture_ModulesDoNotImportEachOther` and `depguard` forcing `plugincaps.AuthorizationPort`). See note below on convergence. |
| Web platform modules | `linear-bits/packages/sdk` (`defineModule`, `usePlatformHost`, `host.state`) under `web/src/modules/<domain>/<id>/module.ts` | Add a self-contained module importing only `@linearbits/sdk`, `react`, and `lucide-react`. Never import sibling modules, `shell/`, or `surfaces/`. |
| Course, encyclopedia & ERP add-on packs | `@linearbits/sdk/plugin`, `@linearbits/sdk/course-*`, `@linearbits/sdk/addon` (`linear-courses`, `linear-encyclopedia`, `linear-erp/addons/*`) | Add a pack manifest discovered by `scripts/sync-installed-packs.mjs` or `build-erp-packs.mjs`. |
| Sibling web suites | `linear-bits/web/scripts/lib/siblingSuites.mjs` | Register suite mounts in the single `siblingSuites.mjs` record consumed by Vite, Vitest, ESLint, and knip. Provide typed detached stubs when absent. |
| MCP tools & bridge | `backend/shared/mcp/`, `domains/enterprise/mcp/`, `jobcontract/mcp.go`, `linear-mcp` | Register scoped tools beside their owning domain; keep `linear-mcp` runtime-dependency-free and aligned with server manifests. |
| Python ML / service tasks | `linear-bits/ml/packages/core` (`linearml_core`) and `services/*` | Put shared logging, errors, and HTTP helpers in `linearml_core`; register domain services/tasks via registry + FastAPI `APIRouter` factory (template in §3.3). |

> **ERP plugin kit note:** `linear-erp/backend/internal/platform/{extensions,pluginkit,plugincaps,entityplugin,rulehooks}`
> embodies the exact same 5-part blueprint for multi-tenant ERP modules (especially immutable
> `Write.Values` copies in `extensions.Hook`, `Before` transactional refusal vs `After` logged
> side-effect, and outbox events for guaranteed delivery). Keep using those ERP contracts **inside**
> `linear-erp`, while converging cross-cutting logging/errors/HTTP routing/egress onto
> `linear-bits/backend/shared/*` (tracked in [DRIFT-REGISTRY.md](DRIFT-REGISTRY.md)).

### When to use Hooks vs. Events

| Need | Use | Why |
| --- | --- | --- |
| Validate or refuse a write atomically before commit | In-transaction `Before` hook (or domain policy validator) | Returning an error rolls back the transaction cleanly. |
| Best-effort follow-up after commit | `After` hook | Error is logged; committed write stays intact. |
| Guaranteed delivery (emails, ledger, webhooks, search index, analytics) | Domain/outbox event | Outbox retries on failure; hooks do not retry. |

## 3. Worked Templates

### 3.1 Go — Plugin Module (`shared` contract + Registry + Capability Traits)

Matches `linear-bits/backend/internal/app/module.go` directly.

```go
// 1. Contract (in contract package or internal/app) — zero concrete imports.
type Provider interface {
	Name() string
	Register(mux *http.ServeMux)
}

// 2. Optional narrow capability traits.
type HealthProvider interface {
	Provider
	CheckHealth(ctx context.Context) error
}

type Closer interface {
	Provider
	Close() error
}

// 3. Factory + Registry (fail fast on bad/duplicate names, deterministic sort).
type Factory func(deps Deps) (Provider, error)

type Registry struct {
	mu      sync.RWMutex
	entries map[string]Factory
}

func NewRegistry() *Registry { return &Registry{entries: map[string]Factory{}} }

func (r *Registry) Register(name string, f Factory) {
	if !slugPattern.MatchString(name) {
		panic(fmt.Sprintf("registry: invalid name %q", name))
	}
	if f == nil {
		panic(fmt.Sprintf("registry: nil factory for %q", name))
	}
	r.mu.Lock()
	defer r.mu.Unlock()
	if _, dup := r.entries[name]; dup {
		panic(fmt.Sprintf("registry: duplicate %q", name))
	}
	r.entries[name] = f
}

func (r *Registry) Names() []string {
	r.mu.RLock()
	defer r.mu.RUnlock()
	names := make([]string, 0, len(r.entries))
	for k := range r.entries {
		names = append(names, k)
	}
	sort.Strings(names)
	return names
}

// 4. Drop-in registration in the extension's own file (never edits core host).
func init() {
	app.RegisterModule(app.ModuleSpec{
		Name:     "example-ext",
		Category: "Operations",
		FlagDef:  &exampleFlagDef,
		Requires: []string{"billing"},
		Factory:  newExampleModule,
	})
}
```

### 3.2 TypeScript — Registry & Module Contract

```ts
// 1. Contract (shared/sdk package; no concrete or host imports)
export interface PluginContext {
  readonly signal?: AbortSignal;
  readonly logger: StructuredLogger;
}

export interface PluginModule {
  readonly id: string; // lowercase slug: ^[a-z][a-z0-9]*(?:[-_][a-z0-9]+)*$
  readonly requires?: readonly string[];
  setup(ctx: PluginContext): Promise<void> | void;
  // Optional capabilities
  checkHealth?(): Promise<void>;
  dispose?(): Promise<void> | void;
}

// 2. Registry (fail fast on invalid/duplicate IDs; deterministic iteration)
const SLUG_RE = /^[a-z][a-z0-9]*(?:[-_][a-z0-9]+)*$/;

export class PluginRegistry<T extends { readonly id: string }> {
  readonly #entries = new Map<string, () => T>();

  register(id: string, factory: () => T): void {
    if (!SLUG_RE.test(id)) throw new Error(`plugin: invalid id "${id}"`);
    if (this.#entries.has(id)) throw new Error(`plugin: duplicate id "${id}"`);
    this.#entries.set(id, factory);
  }

  resolveAll(): T[] {
    return [...this.#entries.keys()].sort().map((id) => this.#entries.get(id)!());
  }
}

// For LinearBits web UI modules, always use defineModule from @linearbits/sdk instead
// of inventing a second registry.
```

### 3.3 Python — Registry & FastAPI Router Plugin

```python
from __future__ import annotations

import re
from collections.abc import Callable
from dataclasses import dataclass
from typing import Protocol, runtime_checkable

from fastapi import APIRouter

_SLUG_RE = re.compile(r"^[a-z][a-z0-9]*(?:[-_][a-z0-9]+)*$")


# 1. Contract (Protocol — structural typing, no forced inheritance)
class ServicePlugin(Protocol):
    name: str

    def build_router(self) -> APIRouter: ...


# 2. Optional narrow capability trait
@runtime_checkable
class HealthCapable(Protocol):
    async def check_health(self) -> None: ...


# 3. Registry
@dataclass(slots=True)
class PluginRegistry:
    _factories: dict[str, Callable[[], ServicePlugin]]

    def register(self, name: str, factory: Callable[[], ServicePlugin]) -> None:
        if not _SLUG_RE.match(name):
            raise ValueError(f"invalid plugin name: {name!r}")
        if name in self._factories:
            raise ValueError(f"duplicate plugin name: {name!r}")
        self._factories[name] = factory

    def build_all(self) -> list[ServicePlugin]:
        return [self._factories[k]() for k in sorted(self._factories)]
```

Mount each plugin router under `/api/v1/<plugin.name>` (or its declared prefix) inside the app
factory, with shared middleware (request-ID, JSON logging, error-envelope handlers) attached once at
the host layer.

## 4. Layering Direction (Inside Every Service & App)

Dependencies point **inward** only:

```text
Transport / UI (HTTP handlers, CLI, React views, Expo screens)
        ↓
Application / Use-cases (orchestration, transactions, authz gates, event emission)
        ↓
Domain (pure business rules, invariants, state transitions — zero I/O)
        ↑
Adapters / Infrastructure (Postgres/sqlc, HTTP egress clients, queues, file storage)
```

- **Domain** **MUST NOT** import HTTP, SQL drivers, environment readers, or UI frameworks.
- **Transport** **MUST** validate input, declare access/entitlement/timeout/body caps, call one
  use-case, and translate typed errors into the canonical envelope.
- **No circular dependencies** between packages, modules, or slices — enforced in CI.

## 5. Cross-Repository & License Boundaries

1. **One canonical home per source file.** Never copy shared source across repos:
   - `linear-bits/packages/recording-tools` → consumed by `linear-browser-extension/extensions/creators`.
   - `linear-bits/packages/anim-runtime` → mirrored to `linear-runtime` via `make workspace-sync` (never edit mirror).
   - `linear-bits/backend/db/` → canonical migrations/seeds/queries for `linear-bits` + `linear-erp` (`linear-job` owns `db/migrations/jobs/`).
   - `linear-bits/backend/shared/*` → shared Go logging, errors, routing, egress, SafeSQL, contracts.
   - `linear-bits/.github/workspace-revisions.json` → pins sibling commits; update after cross-repo changes.
2. **License walls are hard security boundaries.** Check `LICENSE-MAP.md` before moving or sharing
   code. Never copy BUSL-1.1 code (`linear-job`) into AGPL-3.0-or-later (`linear-mobile`) or MIT
   packages (`linear-mcp`, `linear-runtime`).
3. **Generated files are read-only outputs.** Never hand-edit generated files (sqlc output, SDK API
   declarations, exported catalogs, route manifests); regenerate from the source and verify freshness.
