# Mobile Engineering Standard (Expo & React Native)

Applies to `linear-mobile` (`apps/linear-learn`, `apps/linear-erp`, `apps/drive-companion`).
Inherits shared TypeScript rules from [typescript-javascript.md](typescript-javascript.md).

## 1. Mandatory Version-Verified Expo Rule

Expo ships breaking changes every SDK release. **Never trust model training data** for Expo, EAS,
or React Native APIs:

1. Read the major version of `expo` in the target app's `package.json`.
2. Check the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`.
3. For guides outside SDK reference, follow `https://docs.expo.dev/llms.txt`.

## 2. Strict App-of-Apps Isolation

Every app under `apps/` registered in `apps/suite.json` owns its own identity, lockfile, local
storage/DB, permissions, dependencies, and build config:

- **Linear Learn** (`com.linearbits.learn`): zero ERP dependencies, zero camera/Face ID permissions.
- **Linear ERP** (`com.linearbits.erp`): zero Learn/Jobs dependencies or `linear-bits` coupling;
  English & Arabic RTL required; optional camera barcode/receipt & biometric App Lock.
- **Drive Companion** (`com.linearbits.drivecompanion`): strictly offline (own local SQLite DB,
  zero login, zero tracking, zero network calls).

Cross-app imports are forbidden and enforced by each app's `scripts/check-arch.mjs` (layer DAG,
domain isolation, zero cycles, **600-line max per file**).

## 3. Shared Sources & License Walls

- **Never copy** shared Learn rules from `linear-bits` — import via `@pad/learn/*`, `@pad/shared/*`,
  `@linearbits/shared/*`, and `@/content/*`.
- **Generated files are read-only:** regenerate catalogs/quizzes in `linear-bits` or
  `linear-encyclopedia` and verify with `make check-generated`.
- **License boundary:** `linear-job` is **BUSL-1.1** and `linear-mobile` is **AGPL-3.0-or-later**.
  **Never copy code from `linear-job` into `linear-mobile`** — talk only over the HTTP API.

## 4. Navigation, Data, Networking & Offline

- Use **`expo-router`** for navigation and **`@tanstack/react-query`** for server state.
- Route all API traffic through each app's single client:
  - ERP: `apps/linear-erp/src/erp/api/http.ts` (never raw `fetch`).
  - Jobs: `apps/linear-learn/src/jobs/api/client.ts` (never raw `fetch`).
- Store auth tokens exclusively in OS secure storage (Keychain / Keystore), never plain
  `AsyncStorage` or logs.
- Use **`expo-sqlite`** for local offline storage; design idempotent migrations per app DB and
  never block the JS UI thread with large synchronous queries.
- Support RTL layouts cleanly using logical margins/padding (`marginStart`, `paddingEnd`, etc.)
  and test both LTR and RTL on `linear-erp`.

## 5. Icons, Lint & Testing

- Icons: `lucide-react-native` respecting the app's ESLint import rule.
- Lint: `eslint-config-expo/flat` (keep aligned with each app's Expo SDK).
- Native modules (Swift/Kotlin in `drive-companion`): follow
  [swift-kotlin-bridge.md](swift-kotlin-bridge.md).
- Focused verification: `node --test --experimental-strip-types <test-file>`, `check-arch.mjs`,
  `npm run typecheck`, and `make check-generated` when generated assets change.
