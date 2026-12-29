# Swift & Kotlin Native Bridge Addendum

Concise companion standard for the native sensor modules inside
`linear-mobile/apps/drive-companion`. Keep native code **minimal**: push business rules, trip
classification, and storage logic into TypeScript/SQLite whenever performance allows.

## 1. Boundary & Contract

- Define a narrow, versioned TypeScript bridge interface first (events, permissions, start/stop,
  health status); keep Swift and Kotlin implementations strictly conforming to identical payloads
  and error codes (`snake_case` codes, ISO 8601 UTC timestamps).
- Treat every sensor reading as untrusted/noisy input — validate ranges and units (`m/s²`, `rad/s`,
  meters) at the boundary and document coordinate frames explicitly.
- **Privacy invariant (`drive-companion`):** zero network calls, zero tracking SDKs, zero account
  identifiers. Request only the minimum OS sensor/location permissions needed and degrade cleanly
  when denied.

## 2. Swift (iOS)

- Prefer Swift concurrency (`async/await`, actors) or explicit serial `DispatchQueue` for sensor
  callbacks; never mutate shared state from arbitrary callback queues.
- Handle permission denial, backgrounding, and hardware unavailability explicitly without force
  unwraps (`!`) or `try!` in production paths.
- Release delegates, timers, and `CMMotionManager` / location updates cleanly on stop/deinit.

## 3. Kotlin (Android)

- Use coroutines / structured concurrency with explicit `CancellationException` propagation (never
  swallow cancellation inside broad `catch (Exception)`).
- Avoid `!!` non-null assertions; use nullable checks and typed `Result` / sealed error classes.
- Unregister `SensorEventListener` / foreground callbacks symmetrically on stop/lifecycle pause to
  prevent battery drain and memory leaks.
- Keep Android Gradle / permission declarations minimal and documented in the app manifest.

## 4. Verification

- Test unit conversion, smoothing, and state-machine logic with pure TypeScript or native unit
  tests; smoke-test permission-granted, permission-denied, and background/resume paths on device or
  simulator before shipping.
