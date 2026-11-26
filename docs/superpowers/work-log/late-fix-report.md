# Late fix: keep list state when returning from the card

RED (tests first): `saves its query string in sessionStorage after a state change` and `back link keeps the saved list state` failed; the empty/corrupt/hostile cases passed trivially against the bare `/tenders` link, as expected.
GREEN: full suite 218/218, `pnpm tsc --noEmit` clean, `pnpm build` OK.

Files: `src/features/list/urlState.ts` (key constant, `saveListQuery`, `savedListHref`), `src/hooks/useListHref.ts` (renders `/tenders`, then updates after mount), `src/pages/tenders/index.tsx` (save on state change), `src/features/card/CardHeader.tsx` and `src/pages/tenders/[id].tsx` (links), tests in `src/test/list-page.test.tsx` and `src/test/card-page.test.tsx`.

Safety: the stored string is parsed with `parseListState` and re-serialized with `serializeListState` (URLSearchParams-encoded), so only known keys with valid values survive; the href is always `/tenders` plus an encoded query. Input capped at 2000 chars. Free-text `q` is kept (encoded) by design.

Concerns: the list saves only after hydration, so opening the card from a deep link without visiting the list gives plain `/tenders`. Saved state is per tab session (sessionStorage).
