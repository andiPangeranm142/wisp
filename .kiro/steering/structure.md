# Structure

```
wisp/
  .kiro/
    agents/reviewer.json
    hooks/
    specs/wisp/            requirements.md, design.md, tasks.md
    steering/              product.md, structure.md, tech.md
  public/
  src/
    lib/
      legacy.ts            pure release engine (no React, no I/O)
      legacy.test.ts
      storage.ts           localStorage load/save
      storage.test.ts
    components/
      CreateForm.tsx
      MessageCard.tsx
    App.tsx
    App.test.tsx
    index.css
    main.tsx
  index.html
  vite.config.ts
  vitest.config.ts
```

## Conventions

- English only in all product content, code comments, docs, and commit
  messages. Conversation with the owner stays in Indonesian.
- No em-dash character anywhere in the repo. Use a comma or a period.
- `src/lib/` stays pure: no React imports, no DOM access, no Date.now().
  Time always arrives as an explicit `now` parameter.
- Components stay thin: no business logic outside the engine and storage.
- Every new function in `src/lib/` gets unit tests. Time and formatting
  logic gets property-based tests with fast-check.
- Keep the bundle small and the dependency list short. No network calls at
  runtime.
