# Round 5 critic: commit 8ef5a42 (failed-sources notice in the header, wider deadline/money columns)

Scope: `git show 8ef5a42` against origin/main 59a0a49. Read-only review. The 3 notice tests in `src/test/list-page.test.tsx` were run and pass (`-t "notice|failed sources"`, 3 passed).

## Findings

### 1. Important: a dismissed notice comes back after every filter or sort change (and every minute in mock mode)
`src/pages/tenders/index.tsx:257-261` together with `src/hooks/useTenders.ts:31-44`.
Evidence: the infinite query key contains `filters` and `sort`, and there is no `placeholderData`/`keepPreviousData`. On every filter or sort change `data` becomes `undefined` (the table even shows `loading={!data}`), so `latestPage` is undefined and `failedKey` becomes `''`. The effect `useEffect(() => setDismissedKey(null), [failedKey])` then clears the dismissal. When the new data arrives with the same failed set, the notice is shown again. In mock mode the key also carries `now.getTime()`, so the same thing happens on every minute tick. The owner asked for the notice to come back on a reload or a new session, not on every filter click.
Fix: reset only when the set changes to a different non-empty set, for example `const lastKey = useRef(''); useEffect(() => { if (failedKey && failedKey !== lastKey.current) { lastKey.current = failedKey; setDismissedKey(null); } }, [failedKey]);`. An alternative is to drop the effect and rely on the `dismissedKey !== failedKey` comparison alone; that accepts that the sequence A, B, A stays hidden. Add a test: dismiss, change a filter, and check the notice stays hidden.

### 2. Important: the notice follows the last infinite-scroll page, so it can disappear or flip while the user scrolls
`src/pages/tenders/index.tsx:107,257`.
Evidence: `failedSources` comes from `latestPage = pages[pages.length - 1]`. With the live API every page carries its own `sources` array (`api/hybrid/adapter.ts:23`). If page 2 or later reports a different set, or an empty or all-ok array (for example because the server only checks sources on the first request, or a source recovered in between), the notice disappears while the user scrolls. If the set changes, it reappears even after it was dismissed, and it announces itself again (see 3). The live backend's behaviour per page is not checked anywhere: no test uses more than one page with different `sources`. «Обновлено» has the same dependency, but that one is harmless.
Fix: use the union of failed sources across `pages`, or `pages[0]` (the state when the list was loaded), and memoize it (`useMemo` on `pages`). Add a two-page test where page 2 has `sources: []` and check the notice stays.

### 3. Important: `role="alert"` is assertive and is announced again on every remount
`src/features/list/SourcesFailedNotice.tsx:14`.
Evidence: the element mounts again whenever the notice is hidden and shown, which is every filter or sort change (finding 1) and every change of the set (finding 2). Each mount of a `role="alert"` interrupts the screen reader. The content is a non-urgent "the list may be incomplete" message, and the alert region also contains the close button, so its label can be read as part of the alert.
Fix: use `role="status"` (polite), or keep a persistent live region with only the text inside it and the button outside. Tests can then query `getByRole('status')` or `getByText`.

### 4. Important: from 1200 to about 1440 px the notice gets too little room; the breakpoint uses the viewport, not the header width
`src/ui/list-header/list-header.module.css:38-60`, `src/ui/list-header/list-header.module.css:15` (`.titleGroup { flex: none }`).
Evidence: the switch to a separate row is `@media (max-width: 1199px)`, which measures the viewport, but the header width depends on the sidebar (240 px expanded, 68 px collapsed). At a 1200 px viewport with the sidebar expanded, the header is about 960 px. The space taken by the other items, roughly:

| Item | Width |
|---|---|
| Side padding | 44 |
| Gaps | 24 |
| Title group (`flex: none`): «Заявки N», «Обновлено ДД.ММ.ГГГГ, ЧЧ:ММ», «Сбросить фильтры» | about 470 |
| Two buttons | about 290 |

That leaves roughly 130 px for the notice. After its padding, gap and the 24 px cross, about 85 px remain for text, so it reads «Не удалось обн…». No source name is visible, and the full text is only in a hover tooltip. With 3 or 4 failed sources the names are cut at 1440 as well, because the names come after the long prefix. This is not the "compact, readable" strip the owner asked for.
Fix: set `container-type: inline-size` on `.listHeader` and use `@container (max-width: ~1000px)` in place of the viewport media query, and/or give `.notice` a real `min-width` (around 240 px) and let the header wrap when that does not fit. Consider a shorter header wording with the names first (for example «Не обновились: ТЭК-Торг, РТС», with the full sentence in the tooltip). Re-measure at 1200, 1280 and 1440 with the sidebar expanded and collapsed, and with «Сбросить фильтры» visible.

### 5. Important: the requirement is still unmet at 1280; НМЦ and ЦКП are still cut, and ЦКП is cut without an ellipsis or tooltip
`src/features/list/columns.tsx:61-67`, `src/features/list/list.module.css:183` (`.offer { white-space: nowrap }`), `src/features/list/columns.tsx:186`.
Evidence: `LIST_MIN_WIDTH` is 68+100+86+99+108+130+110+110+170+56 = 1037, the same as before. At the 1280 target (container 1040) `extra` is 3, so НМЦ and ЦКП are 110 px (94 px of text). By the author's own report, values of 10 million rubles and up («12 345 678,90 ₽»), which are typical for tenders, are still cut at 1280. The ЦКП cell is a bare nowrap span with no `TruncatedText`, so a price is clipped in the middle of the digits with no hint. A partly shown money value is misleading. The owner's "values are not truncated" is only met from about 1440. This trade-off is a decision for the owner, but the commit message and the code comment state it as done.
Fix: wrap the offer value in `TruncatedText` (ellipsis plus tooltip), as НМЦ already is. Tell the owner explicitly that at 1280 money still truncates above 10 million rubles, with the options:
- drop the kopecks in the list (formatting decision);
- reduce the `source` or `status` base width (`status` 170 is the largest fixed column);
- accept a horizontal scroll below about 1300.

### 6. Minor: the «Номер и название» header is clipped harder at 1280, and the code comment is now false
`src/features/list/columns.tsx:61` (minWidth 120 to 100) and the comment at `columns.tsx:52-58` saying «Every sortable header (label + arrow) fits its column width».
Evidence: the header is 11.5 px uppercase with 0.04em letter spacing and nowrap with an ellipsis (`ui/table/table.tsx:268-283`). «НОМЕР И НАЗВАНИЕ» plus the 12 px arrow needs about 140 px. At 100 px (84 px of content after the 8+8 padding) it reads «НОМЕР И…». At 120 it was already cut, but less.
Fix: correct the comment, and either accept the cut or free 10 to 20 px from `status` or `source` for the title floor.

### 7. Minor: focus is lost when the notice is closed
`src/features/list/SourcesFailedNotice.tsx:19`, `src/pages/tenders/index.tsx:281`.
Evidence: the button unmounts on click, so keyboard focus falls to `<body>`.
Fix: move focus after dismissing, for example to the «Экспорт данных» button or to `tableWrapRef` (it already has `tabIndex={-1}`).

### 8. Minor: the full text is not reachable by keyboard or touch, and the hover colour is hardcoded
`src/features/list/SourcesFailedNotice.tsx:15`, `src/features/list/list.module.css:105`.
Evidence: `TruncatedText` measures only on mouse enter or focus, and the span is not focusable, so a truncated notice cannot be expanded without a mouse. `rgba(0, 0, 0, 0.08)` is not a theme token, unlike the rest of the component, which uses Dealmate warn tokens.
Fix: add `tabIndex={0}` on the text when it is truncated, or show the names in a tooltip on the whole tag. Use a token, or `color-mix(in srgb, currentColor 12%, transparent)`, for the hover.

### 9. Minor: weak tests
`src/test/list-page.test.tsx:173-211`.
Evidence:
- `localStorage.getItem('sourcesFailed')` checks an arbitrary key that nothing would ever write, so it proves nothing. Checking `localStorage.length === 0 && sessionStorage.length === 0` before and after would be meaningful.
- The placement check `heading.parentElement?.parentElement` is tied to the DOM depth. It is better to query the header (a `data-testid` on `ListHeader`, or `closest`) and to check the order (notice after the title group and before the export button) with `compareDocumentPosition`.
- There is no test for finding 1 (a filter change after dismissing) or finding 2 (a multi-page list with different `sources`).
- There is no test that an all-ok refetch hides the notice and that a later failure of the same source shows it again. With the current effect this works; after the fix suggested in finding 1 it needs a test of its own.

Fix: replace the vacuous storage assertion, add the two missing scenarios, and make the placement assertion structural.

## Not defects (checked)
- **Hook order:** there is no early return before the new `useState` and `useEffect` at `index.tsx:260-261`, so the order is stable.
- **Width sums:** the `grow` shares add up to 0.62 (title keeps 0.38 plus its floor). `LIST_MIN_WIDTH` is unchanged at 1037, so the no-scroll guarantee at 1280 with the sidebar expanded holds as before.
- **Removed `.alert` class:** nothing else uses it.
- **Other recent work:** infinite scroll (`fetchMore`), the xlsx export (`LIST_COLUMNS` text and widths), comments (`commentsOpenId`) and the manual-check mark are untouched by the diff. The export uses its own column widths, not the table's.
- **Close button:** the 24 px target meets WCAG 2.5.8, and it has an `aria-label`.
