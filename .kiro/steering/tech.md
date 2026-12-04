# Tech

- React 19 + TypeScript + Vite 8. Client-side only, no server.
- Vitest 3 with jsdom and Testing Library for component tests.
- fast-check for property-based tests of the release engine.
- Deployment: static build on GitHub Pages. Relative base path (`./`) so
  the same build works on any static host.
- Persistence: localStorage only, key `wisp.messages.v1`.
- Commands: `npm run dev`, `npm test`, `npm run typecheck`,
  `npm run build`.
