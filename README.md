# AI Forge: tender list and card UI (prototype)

Hackathon prototype of the tender list / tender card UI. Stack: Next.js (pages router), Mantine 8 + CSS modules, React Query, React Table.

## Hackathon logging rule

Every AI-assisted step (prompts, decisions, generated drafts) must be logged for the hackathon. Record work in the logs under `docs/` and `.superpowers/` as you go; do not rewrite history.

## Run

```bash
pnpm install
pnpm dev          # http://localhost:3000 -> redirects to /tenders
pnpm test         # Jest + Testing Library
pnpm tsc --noEmit # type check
pnpm build
```

UI strings live in `src/i18n/ru.ts`. Code and comments are in English, UI text in Russian.
