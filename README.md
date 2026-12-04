# Wisp: Leave a Light Behind

Wisp is a digital legacy app with a haunted heart. Write a message for
someone you love, check in to show you are still here, and if you go quiet
past the time you chose, your light reaches them.

- **Live demo:** https://andipangeranm142.github.io/wisp/
- **Kiroween 2026, category:** Costume Contest
- **License:** MIT

## How it works

1. Write a message and pick who it is for, and how long the light waits:
   30 seconds (demo), 1 day, 3 days, 7 days, or 30 days.
2. Press "I am still here" whenever you check in. Every kept light's clock
   resets.
3. If you go quiet past the chosen time, the light is released and shown as
   delivered from beyond. Released messages can be copied.

Everything stays in your browser. There is no account, no server, and no
data leaves the device. Lights are stored in localStorage only.

## Run it

```sh
npm install
npm run dev
```

## Tests

```sh
npm test
npm run typecheck
npm run build
```

The suite covers the release engine with unit tests and property-based
tests (fast-check), storage edge cases, and the main user flows.

## How Kiro was used

Wisp was built spec-first with Kiro Web. The spec (requirements, design,
and tasks), steering documents, and hooks in `/.kiro` drove the build. Kiro
Web implemented the pure release engine with its property-based tests in
pull request #1, which is open for review. The engine in `main` is a
fallback implementation of the same spec, written locally so the demo
stayed shippable while the PR is reviewed. A custom read-only reviewer
agent checked the implementation against the spec. The app itself is a
client-side React + TypeScript + Vite app with no server. Kiro user ID:
d-9067c98495.14188488-b001-7080-2050-c40b080045d9. Model used:
qwen3-coder-next.

## A note

Wisp is a personal keepsake, not a medical or legal instrument. The demo
tools (simulate a missed check-in, reset demo) are labelled as demo tools.
