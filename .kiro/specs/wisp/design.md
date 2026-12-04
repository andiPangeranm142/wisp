# Wisp: design

## Overview

Wisp is a client-side React 19 + TypeScript + Vite single-page app. There is
no server and no network call at runtime. State lives in React and is
persisted to localStorage. A one second timer re-evaluates release. The
release engine is pure functions in `src/lib/legacy.ts`, fully covered by
unit and property-based tests. The UI is thin components over that engine.

## Data model

```ts
export type IntervalKey = "demo-30s" | "1d" | "3d" | "7d" | "30d";

export interface IntervalOption {
  key: IntervalKey;
  label: string;
  ms: number;
}

export const INTERVALS: readonly IntervalOption[] = [
  { key: "demo-30s", label: "30 seconds (demo)", ms: 30_000 },
  { key: "1d", label: "1 day", ms: 86_400_000 },
  { key: "3d", label: "3 days", ms: 259_200_000 },
  { key: "7d", label: "7 days", ms: 604_800_000 },
  { key: "30d", label: "30 days", ms: 2_592_000_000 },
];

export type MessageStatus = "kept" | "released";

export interface WispMessage {
  id: string;
  recipient: string;
  text: string;
  intervalKey: IntervalKey;
  createdAt: number;
  lastCheckInAt: number;
  status: MessageStatus;
  releasedAt: number | null;
}

export interface NewMessageInput {
  recipient: string;
  text: string;
  intervalKey: IntervalKey;
}
```

## Engine API (src/lib/legacy.ts)

Every function is pure: same inputs, same outputs, no I/O, no Date.now()
inside. Callers pass `now` explicitly so tests can control time.

```ts
export function intervalMs(key: IntervalKey): number;
export function validateNewMessage(input: NewMessageInput): string[];
export function createMessage(input: NewMessageInput, now: number): WispMessage;
export function checkInAll(messages: WispMessage[], now: number): WispMessage[];
export function releaseDue(messages: WispMessage[], now: number): WispMessage[];
export function timeUntilRelease(message: WispMessage, now: number): number;
export function formatCountdown(ms: number): string;
export function nextReleaseAt(messages: WispMessage[]): number | null;
```

Rules:

- `validateNewMessage` returns the exact error strings from R1, in this
  order: recipient empty, message empty, recipient over 80 chars, message
  over 500 chars, interval not offered. It returns an empty array when the
  input is valid. Whitespace-only counts as empty.
- `createMessage` builds a message with `crypto.randomUUID()` as id, status
  `"kept"`, `releasedAt` null, and both timestamps equal to `now`. It assumes
  the input already passed validation.
- `checkInAll` returns a new array. Kept lights get `lastCheckInAt` set to
  `now`. Released lights are returned unchanged (same object identity is
  fine, a copy is fine too).
- `releaseDue` returns a new array. A kept light whose `now` is at or past
  `lastCheckInAt + intervalMs(intervalKey)` becomes released with
  `releasedAt` set to `now`. Released lights are untouched.
- `timeUntilRelease` returns `lastCheckInAt + interval - now`. It may be
  negative. For a released light it returns 0.
- `formatCountdown` follows R4 exactly: days and hours ("6d 23h"), hours and
  minutes ("23h 59m"), minutes and seconds ("59m 12s"), seconds ("29s"),
  and "0s" for zero or negative input.
- `nextReleaseAt` returns the earliest `lastCheckInAt + interval` among kept
  lights, or null when there are none.

## Properties (property-based tests, fast-check)

- Release only moves kept lights forward: `releaseDue` never changes a
  released light, never moves a released light back to kept, and only sets
  `releasedAt` to `now` on the lights it releases.
- Check-in only touches kept lights: `checkInAll` sets `lastCheckInAt` to
  `now` for every kept light and leaves every released light byte-identical.
- Countdown math: for a kept light, `timeUntilRelease(m, now)` equals
  `lastCheckInAt + intervalMs(intervalKey) - now`.
- Formatting never lies: `formatCountdown` returns "0s" for any input at or
  below zero, and for positive input it returns a non-empty string that
  mentions the largest whole unit present.
- Creation is clean: `createMessage` always returns status `"kept"`,
  `releasedAt` null, and `createdAt` equal to `lastCheckInAt` equal to `now`.

## Storage (src/lib/storage.ts)

- Key: `"wisp.messages.v1"`.
- `loadMessages(): WispMessage[]` parses the stored JSON. Anything missing,
  malformed, or not an array yields an empty array. Entries that are not
  objects with string id, recipient, and text are dropped.
- `saveMessages(messages: WispMessage[]): void` writes JSON. Failures (for
  example storage full or unavailable) are swallowed so the app keeps
  working in memory.

## Components

- `App.tsx`: owns `messages` and `now` (ticked every second). Derives the
  visible list with `releaseDue(messages, now)` and persists it when it
  changes. Handles create, check-in, simulate, and reset.
- `CreateForm.tsx`: recipient input, message textarea with character count,
  interval select, submit button. Shows validation errors from
  `validateNewMessage` inline.
- `MessageCard.tsx`: one light. Kept: recipient, text, countdown from
  `formatCountdown(timeUntilRelease(message, now))`, interval label.
  Released: recipient, text, released date, Copy button with fallback.
- `index.css`: dark midnight theme. Background near black blue, panels a
  touch lighter, text warm off-white, candle gold for the main action, pale
  ghost blue for the wisp glow. A small glowing orb with a slow flicker
  animation marks the wisp. Serif display type for the title. Focus outlines
  are gold and always visible. Layout is a single centered column, max 640px,
  comfortable at 360px.

## Testing strategy

- `src/lib/legacy.test.ts`: unit tests for every engine function plus
  fast-check property tests for the five properties above.
- `src/lib/storage.test.ts`: load/save round trip, malformed data, missing
  storage.
- `src/App.test.tsx`: render with an empty list, create a light through the
  form, check in, release after the demo interval using fake timers, copy a
  released message.
- `npm test` runs Vitest once. `npm run typecheck` runs `tsc --noEmit`.
  `npm run build` runs `tsc -b && vite build`. All three must pass.
