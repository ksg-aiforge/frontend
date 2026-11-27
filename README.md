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

`NEXT_PUBLIC_API_URL` empty: the whole app runs on the in-browser fixtures. Set it to the backend origin (for example `https://api.example.com`; `/api/v1` is added): reads fall back silently to fixtures on HTTP 501, a network error, a timeout, or an invalid response. A mutation runs locally only after an explicit HTTP 501. An uncertain mutation result is verified by a direct server read and is never resent automatically. Local edits are isolated by data mode. Details: `docs/data-contract.md`, section 2.3; code: `src/api/hybrid/`. In development `window.__aiforgeApi.lastFallbacks` lists the recent read/501 fallbacks.

**Live API in the deployed image.** GitLab maps `FRONTEND_API_URL` to the Docker build arg `NEXT_PUBLIC_API_URL`. Set `FRONTEND_API_URL=https://api.softline.ksg.rocks` and `NEXT_PUBLIC_DATA_MODE=read-v1` for the read release, or `work-v1` for server mutations. A non-empty URL defaults to `read-v1`; an empty URL always builds autonomous fixtures. `pnpm build` writes the effective mode to `/data-mode.json`; production serves this same-origin marker with `Cache-Control: no-store` so an old tab cannot mutate after a mode switch. The API is cross-origin, so the backend must allow CORS for `https://softline.ksg.rocks`; its ingress remains owned by the backend release.

**Clock.** Mock-only: the demo clock is `snapshotAt` of `src/fixtures/tenders.json` (`?now=` overrides). With a live API the app's now is the server's `now` (top-level in list and detail answers) plus elapsed time; without it the snapshot clock stays. See `docs/data-contract.md`, section 2.3.
