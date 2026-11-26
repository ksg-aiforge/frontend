# AI Forge: tender list and card UI (prototype)

Hackathon prototype of the tender list / tender card UI. Stack: Next.js (pages router), Mantine 8 + CSS modules, React Query, React Table.

## Hackathon logging rule

All hackathon work is done in this repository, and its history is complete and honest: no rewriting, no squashing, every fix after review is its own commit. The spec and the plan live in `docs/superpowers/`. Everything taken from Dealmate is isolated in commits prefixed `ported from Dealmate:` and listed in `src/theme/PORTED.md`.

## Run

```bash
pnpm install
pnpm dev          # http://localhost:3000 -> redirects to /tenders
pnpm test         # Jest + Testing Library
pnpm tsc --noEmit # type check
pnpm build
```

UI strings live in `src/i18n/ru.ts`. Code and comments are in English, UI text in Russian.
