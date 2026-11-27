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

**Live API in the deployed image.** `NEXT_PUBLIC_API_URL` is inlined by `next build`, so the Docker build receives it as a build arg: `.gitlab-ci.yml` passes `--build-arg NEXT_PUBLIC_API_URL=$FRONTEND_API_URL` to kaniko. When the backend is ready, set the GitLab CI/CD variable `FRONTEND_API_URL` to `https://api.softline.ksg.rocks` (the adapter appends `/api/v1`). The API is cross-origin (frontend `https://softline.ksg.rocks`), so the backend must allow CORS for the origin `https://softline.ksg.rocks`. No ingress change is needed in the frontend helm values: the API host and its ingress belong to the backend release. Empty or unset = mock (the current state).

**Clock.** Mock-only: the demo clock is `snapshotAt` of `src/fixtures/tenders.json` (`?now=` overrides). With a live API the app's now is the server's `now` (top-level in list and detail answers) plus elapsed time; without it the snapshot clock stays. See `docs/data-contract.md`, section 2.3.
