# Web React Standard (React 19, Vite, Tailwind v4)

Applies to `linear-bits/web`, `linear-erp/web`, `linear-job/web`, `linear-memory-language/web`,
and web studio UIs (including `linear-video/creatives`). Inherits all rules from
[typescript-javascript.md](typescript-javascript.md).

## 1. Module & Surface Boundaries

- Build self-contained platform modules under `web/src/modules/<domain>/<id>/module.ts` using
  `@linearbits/sdk` (`defineModule`, `usePlatformHost`, `host.state`), `react`, and `lucide-react`.
- **Hard isolation rules (enforced by ESLint boundaries + `check-boundaries.mjs`):**
  - Modules **MUST NOT** import sibling modules, `shell/`, or `surfaces/`.
  - Sibling suites (`linear-erp`, `linear-job`, `linear-memory-language`) mount solely via
    `web/scripts/lib/siblingSuites.mjs` with typed detached stubs when absent.
  - Keep routes declarative (`*.route.ts` / `defineRoute` compiled into route manifest).
- Keep files ≤ 600 lines (shrink-only baseline for legacy files); decompose large views into
  cohesive feature components and pure helper modules.

## 2. Design System, Styling & Icons

- Reuse `@linearbits/design`, Radix UI primitives, Tailwind CSS v4 tokens, `class-variance-authority`,
  `clsx`, and `tailwind-merge`. Never invent parallel button/dialog/empty-state/error primitives,
  create a `components/ui` folder, or introduce MUI/Chakra/Ant/runtime CSS-in-JS.
- Reuse shared helpers in `src/lib/utils/` (`plural`/`countLabel`, `isRecord`, `clamp`,
  `escapeHtml`/`escapeHtmlAttribute`, `escapeRegExp`, `shuffle`) instead of local copies
  (`sharedHelpers.lint.test.ts`).
- Route browser storage strictly through `safeLocal` / `safeSession`
  (`@/lib/persistence/safeStorage`; raw sites frozen by `rawStorage.lint.test.ts`).
- Import icons from `lucide-react` following the `linearbits/lucide-icon-imports` rule.
- Support keyboard navigation, semantic HTML, visible focus states, explicit `tabIndex`
  (`require-explicit-tabindex`), ARIA labels on icon-only buttons, and sufficient color contrast.
- Respect RTL (`dir="rtl"`) where supported (use logical CSS properties: `ms-`, `me-`, `ps-`,
  `pe-`, `text-start`, `text-end` instead of hard-coded left/right).

## 3. Forms (`react-hook-form` + `zod`)

Aligns with `linear-bits/.agents/skills/forms/SKILL.md`:

- Author new forms with `useZodForm(schema, { defaultValues })` from `@/lib/forms/useZodForm`.
- Always provide defined `defaultValues` so inputs remain controlled from first render.
- Reset modal/drawer forms when closed (`form.reset(defaults)`).
- Disable submit buttons while `form.formState.isSubmitting` is true.
- Read `form.watch` / `form.formState` instead of mirroring form state in `useState`.
- Display validation errors inline from the schema and server RFC 7807 `fields` map.

## 4. API Calls, Server State & Client State

- Route HTTP calls through `platformFetchResult` (`web/src/platform/api/platformClient.ts`) with
  `@linearbits/shared/api` Zod v4 response schemas. Do **not** add raw `fetch(...)` calls
  (`check-raw-fetch.mjs`).
- Manage server/async cache state with **`@tanstack/react-query`** (queries, mutations,
  invalidation, abort signals). Prefix every account-scoped query key via `useAccountQuery` /
  account-identity helpers (`src/platform/api/query/`). Never write manual `useEffect`
  fetch-into-`useState` caches or module-level mutable server caches (`check-server-state.mjs`).
- Use **`zustand`** only for genuine client-only UI state (layout, selection, drafts) — never
  duplicate server responses in Zustand.
- Keep components declarative and derive values during render instead of syncing state inside
  `useEffect`.
- Keep heavy optional libraries (Sentry, editors, 3D rooms, charts) lazy-loaded via dynamic
  `import()` so landing bundles stay small.

## 5. Errors, Logging & Telemetry

- No debug `console.log` in production code. Use `ErrorBoundary` from
  `@linearbits/design/ui/ErrorBoundary` with `reportCrash` (`src/lib/telemetry/crashReporter.ts`)
  and `reportError` (`web/src/lib/observability/reportError.ts`, lazy `@sentry/react`) for
  unexpected failures, plus `learnErrors.ts` / `StatePanels` / `ErrorDisplay` for UI copy.
- Never add `@ts-nocheck`; keep `eslint-disable` comments and empty `catch {}` blocks strictly
  shrinking (`check-type-escapes.mjs` / `typeEscapesRatchet.json`).
- Product analytics route strictly through `web/src/lib/analytics/track.ts` following
  `telemetry-standards`:
  - Naming: `[object]_[verb]` in `snake_case` using approved verbs (`opened`, `clicked`,
    `submitted`, `created`, `removed`, `updated`, `evaluated`, `added`, `enabled`, `disabled`,
    `copied`, `exposed`, `failed`, `closed`, `completed`, `applied`).
  - Result verbs fire **only after** the request resolves; `clicked`/`submitted` fire in the
    gesture handler.
  - Drop immediately when consent is denied. Zero PII, free text, tokens, or raw URLs.
  - Register every new event in both `AnalyticsEvent` and `APPROVED_PRODUCT_EVENTS`.
- Never copy to clipboard after an `await` inside a click handler
  (`linearbits/no-await-before-copy-to-clipboard`).

## 6. Testing & Verification

- Use **`vitest` + `@testing-library/react` + `happy-dom`**. Test user-visible behavior and
  accessibility roles (`getByRole`, `getByLabelText`) rather than internal state or snapshots.
- Clean up mocks/timers/state between tests; avoid arbitrary `setTimeout` sleeps in tests.
- Focused iteration: `npx vitest run path/to/file.test.tsx && npx eslint path/to/file.tsx`.
  Check bundle/types with `typecheck` and `check-arch` / `knip` before handoff.
