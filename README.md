# AI Forge: tender list and card UI (prototype)

Hackathon prototype of the tender list / tender card UI. Stack: Next.js (pages router), Mantine 8 + CSS modules, React Query, React Table.

## Hackathon logging rule

All hackathon work is done in this repository, and its history is complete and honest: no rewriting, no squashing, every fix after review is its own commit. The spec and the plan live in `docs/superpowers/`. Everything taken from Dealmate is isolated in commits prefixed `ported from Dealmate:` and listed in `src/ui/PORTED.md`.

## Run

```bash
pnpm install
pnpm dev          # http://localhost:3000 -> redirects to /tenders
pnpm test         # Jest + Testing Library
pnpm tsc --noEmit # type check
pnpm build
```

UI strings live in `src/i18n/ru.ts`. Code and comments are in English, UI text in Russian.

## Backend switch (hybrid API)

`NEXT_PUBLIC_API_URL` empty: the whole app runs on the in-browser mock. Set it to the backend origin (for example `https://api.example.com`; `/api/v1` is added): every `TenderApi` method calls the real REST endpoint first and, per method, falls back to the mock on HTTP 501, a network error or a 3 s timeout. Edits that fell back are kept locally (localStorage) as an overlay on top of the server's tenders. Details: `docs/data-contract.md`, section 2.3; code: `src/api/hybrid/`. In development `window.__aiforgeApi.lastFallbacks` lists the recent fallbacks.
