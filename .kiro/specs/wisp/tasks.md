# Wisp: tasks

- [ ] T1 Scaffold the Vite + React + TypeScript app with Vitest, jsdom,
  Testing Library, and fast-check. Base path is relative so the build works
  on GitHub Pages. Requirements: R8
- [ ] T2 Implement the release engine in `src/lib/legacy.ts` exactly as
  specified in design.md: intervals, validation, create, check-in, release,
  countdown, formatting, next release. Requirements: R1, R2, R3, R4
- [ ] T3 Cover the engine with unit tests and fast-check property tests in
  `src/lib/legacy.test.ts` for all five properties in design.md.
  Requirements: R1, R2, R3, R4
- [ ] T4 Implement `src/lib/storage.ts` with load/save, malformed data
  handling, and unavailable storage handling, plus tests.
  Requirements: R6
- [ ] T5 Build the create form (`CreateForm.tsx`) with inline validation
  errors from the engine and a character count on the message field.
  Requirements: R1, R8
- [ ] T6 Build the check-in panel and the kept lights list with live
  countdowns, plus the nearest release time at the top.
  Requirements: R2, R4, R5
- [ ] T7 Build the released lights list with the Copy button and the
  clipboard fallback. Requirements: R5, R8
- [ ] T8 Wire `App.tsx`: one second timer, release evaluation, persistence
  on change, demo controls (simulate a missed check-in, reset with confirm).
  Requirements: R3, R6, R7
- [ ] T9 Style the app (index.css): dark midnight theme, candle gold action,
  ghost blue wisp glow with flicker, serif title, visible focus, no
  horizontal scroll at 360px. Requirements: R8
- [ ] T10 Write component tests in `src/App.test.tsx`: empty state, create a
  light, check in, release after the demo interval with fake timers, copy a
  released message. Requirements: R1, R2, R3, R5
- [ ] T11 Run the full gate: `npm test`, `npm run typecheck`,
  `npm run build`. Fix everything until all three pass. Then verify the
  built app serves and the demo flow works end to end.
- [ ] T12 Write the README: what Wisp is, how to run it, how Kiro was used,
  the demo link, and the license.
