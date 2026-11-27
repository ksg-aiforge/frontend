# Round 3: list page — report

Branch `feat/ui-v3` (from `main`). Nothing pushed, no amend, no rebase.

## What changed, by requirement

0. **Logo and favicon.** Dealmate has no SVG logo. `public/favicon.ico`, `favicon-32x32.png`, `apple-touch-icon.png` are copied
   verbatim from `apps/dealmate/public`; `src/pages/_document.tsx` carries the `<link>` tags. The sidebar logo was the 38/76 px
   `logo.png`/`logo@2x.png` (blurry at 2x-3x). It is now the green mark of `android-chrome-192x192.png` (same mark, transparent
   background, 192 px) over an ink-9 circle; size and offset were measured on `logo@2x.png`. See `src/ui/PORTED.md`.
1. **Statuses.** `processing`, `new`, `excluded`, `quote_ready`, `submitted`, `won`, `lost`, `declined` (`review` and `archived`
   removed). Labels live in one place, `STATUS_LABEL` in `src/i18n/ru.ts` (list, filter and card header read it; the card layout
   is untouched). Manual transitions in `src/domain/status.ts` (documented there and in the contract):
   `new → quote_ready | excluded | declined`; `quote_ready → submitted | excluded | declined`; `submitted → won | lost | declined`;
   `excluded → new`, `declined → new` (reversible); `won`, `lost` terminal; `processing` system-set only (read-only in list and
   card, never offered). The «Допуск» filter and its default are gone (`Filters.admission` and `onlyEligible` removed; `admission`
   stays in the model for the Анализ block). Fixtures: `review → new`, `archived → excluded`, robot-excluded tenders nobody worked
   on show as `excluded`, `tnd-33` is `processing` (no admission result, no score). **Archive** is the derived flag
   `archived` (`src/domain/archive.ts`: 30 days or more after `deadlineAt`, demo clock), hidden by default, shown by the
   last-right «Архив» checkbox (`archive=1` in the URL, `includeArchived` in the filters). Contract regenerated (`pnpm contract`).
2. **Vendor filter.** The ported `MultiSelectCheckbox` had no search; it got `searchable`, `searchPlaceholder`,
   `nothingFoundMessage` (off by default, sticky search field in the dropdown, clears on close, selection kept by value).
   «Все» placeholder kept.
3. **Columns.** «Балл» (digits and header centred), «ЦКП» with the tooltip «Цена из КП», «Срок подачи». The sort arrow's room is
   reserved in every sortable header. Sortable: Балл, Номер и название, Вендор, Заказчик, Площадка (alphabetical, Russian
   collation: Cyrillic before Latin, by the first vendor / short platform name), Срок подачи, НМЦ, Статус; not ЦКП.
4. **Widths and delete.** The table fits with no horizontal scroll at 1280 (sidebar expanded, 1040 px of content) and 1440;
   «Номер и название» is the flexible column, Вендор/Заказчик/Площадка share the spare room of wider windows (`meta.grow`).
   Trailing actions column: Dealmate's round danger delete button appears on row hover/focus; the click does not open the row;
   Dealmate's confirmation modal (`Удалить заявку?`, «Отменить» / «Удалить»). `TenderApi.deleteTender` (mock, http stub, contract
   operation + open question 14); deleted ids persist in `localStorage` under `aiforge.demo.deleted.v1` (a second key next to
   the overrides, not a field inside them; cleared by `?reset=1`).
5. **Comments.** List icon 15 px, ink-3, count 12 px; the drawer cross is the modal's: grey round 32 px `IconButton`, `IconX` 14 / 1.8.
6. **Tooltips.** `TruncatedText` / `useTruncated` (`src/ui/truncated-text`): the ported `Tooltip`, `openDelay 0`, `closeDelay 0`,
   no fade, only when `scrollWidth > clientWidth` (measured on mouse enter and focus). Used for the number, title, customer,
   platform, status text, НМЦ; the deadline cell has a fast tooltip too. The ported `Tooltip` wrapper and Mantine add no delay of
   their own: the slow tooltips were the native `title` attribute, now removed from the cells. Vendors: one tag
   «Kaspersky +3», the tooltip lists all vendors one per line (a single vendor shows a tooltip only when truncated).

## Checks

- `tsc --noEmit`: clean. `pnpm contract`: second run leaves no diff.
- jest: 37 suites / 342 tests (everything except the slow page file) pass; `src/test/list-page.test.tsx` (47 tests, run alone,
  about 3.5 minutes): 46 passed in the full run, the one failure (a test rewritten for the new URL rules, it asserted a
  `router.replace` the mocked router never repeats) was fixed and passes alone; the file was not re-run whole after that fix.
  New tests: status transitions, archive rule, alphabetical sorts, delete + persistence + reset (adapter and page), vendor
  search (component and page), archive checkbox, truncated-text (tooltip only when truncated, no delay), vendors cell, columns.
- `next build` with Node 18 (the Docker way): compiled. Standalone server on 3915, checked in the in-app browser:
  - 1280x720 and 1440x900: no horizontal scroll (scrollWidth = clientWidth), no header wraps or is clipped; at 1440 the
    spare room goes to «Номер и название», Вендор, Заказчик, Площадка.
  - hover on a row shows the delete button, the modal asks, confirm removes the row (37 -> 36), a reload keeps it, `?reset=1`
    brings it back (37). Tooltips on truncated title / deadline appear at once. Comments drawer cross looks like the modal's.
    Vendor search narrows the options. Favicon `<link>`s are in the page head; the logo is sharp.
  - Server stopped, `pgrep -f standalone/server.js` empty. Viewport emulation reset.

## Concerns

- At 1280 px the flexible title column is only about 167 px wide (the fixed columns are tuned to their headers and the
  status select); titles are truncated there and show a tooltip. Below 1280 the sidebar collapses and gives the room back.
- «Исключена» is also what the mock shows for tenders the robot excluded; the contract says it is a human decision, so
  the backend must decide whether robot exclusions get the same status (documented in the contract).
- Archived tenders (30 days after the deadline) are hidden by default; with the demo clock only `tnd-02` is archived.
- Deleted ids live in a second localStorage key (`aiforge.demo.deleted.v1`), not inside the overrides record.
- Sorting by vendor/platform uses Russian collation, so Cyrillic names come before Latin ones.
- The old `logo.png`/`logo@2x.png` files stay in the repository, unused.

## Fix round (from `round3-review.md`)

Confirmed in code and fixed: #1 old saved records are upgraded, not dropped (`review -> new`, `archived -> excluded`,
`archived: false` added; comments, КП and decision kept; test with a round-2 record). #2 the page is clamped when the list
shrinks (last row of the last page deleted, `?page=9`). #4 the delete button's label carries the number, focus moves to the
button of the row that took its place (or the table), the buttons are always visible on touch (`hover: none`), keyboard focus
already showed them. #5 `quote_ready` is allowed and offered (list and card) only with a saved КП; `saveProposal` now moves a
`new` tender to `quote_ready` (it did not before). The delete modal says comments and КП go too. The 240 px dropdown width and
the touch rule are in `PORTED.md`. #3 is left as intended and documented in the contract (status filters do not reveal
archived lots). Vendor search re-selects the first option on each keystroke. Not done: the other LOW items (6, 8, 9, 10) and
the hidden-selected-items part of 7.
