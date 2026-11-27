# Round 4b: status dialog, comment feed, list fixes, КП sums

Branch `feat/ui-v4`. New commits only, nothing pushed.

## Done

**1. One status dialog.** `features/status/useStatusChangeDialog` (+ `StatusChange` chips) is used by the list's status select and the
card header's `StatusSelect`; no other place changes a status by hand (`setStatus` is called only from `useStatus`, which only the hook uses).
The dialog is the ported Dealmate `comment-modal` (`ui/comment-modal`, registered as `commentModal` in `ui/modals.ts`): «Смена статуса»,
«Статус изменится: X → Y» (`Badge` chips, `STATUS_LABEL`), optional multiline «Комментарий», «Отменить» / «Сохранить». Cancel or close changes
nothing (the selects are controlled, they keep the old value). Save is optimistic (pending value, rollback and a notification on failure, no entry
on failure). Saving a КП that sets `quote_ready` and `setDecision` write a `status_change` entry by «Система», no dialog.

**2. Feed model.** `FeedEntry` (`kind` comment | status_change, `authorName`, `createdAt`, `editedAt?`, `text`, `fromStatus?`, `toStatus?`); `comments` keeps its
name in the detail; `commentsCount` counts all entries. API: `setStatus(id, status, {comment?, author?}, now?)`, `addComment`, `updateComment`, `deleteComment`
(status_change cannot be deleted), mock, http stub, persistence (old `{author, at}` comments are upgraded to kind `comment`), fixtures converted.
`CURRENT_USER` = «Менеджер» lives in `domain/author.ts` (and `SYSTEM_AUTHOR`). Contract regenerated, `docs/data-contract.md` updated (kinds, operations, order, count).
One `CommentThread` (list drawer and card tab), oldest first, newest at the bottom.

**3. Edit and delete.** `FeedEntryItem`: `TextLink` «Изменить» / «Удалить» (own entries only; «Система» and other people have none), inline edit with
`TextArea` + «Отменить» / «Сохранить», delete through the ported confirmation modal, a status_change has only «Изменить» (the text can be cleared), muted «изменено».

**4. List.** ЦКП is sortable (empty last, descending first, URL key `offer`); the cell is `nowrap`; ЦКП 110 px, «Номер и название» min 120 px; the actions cell has
24 px right padding (scrollbar 12 px + 2 px + 10 px air; the icon is 26 px from the edge). Measured in the built app (Node 18): no horizontal scroll at 1440x900 and 1280x720.

**5. КП sums (coordinator's follow-up).** The row-sum cap is gone (`clampQty`, `clampPrice`, `SUM_MAX` removed). The sum is computed in whole kopecks
(`kopecks(price) * qty`), VAT = sum*22/122 rounded per row; 999 x 9 999 999,99 = 9 989 999 990,01, VAT 1 801 475 408,03 (tests). xlsx/pdf/docx and `offerRub` use the same functions.
Every truncated value of the КП table (article, name, qty, price, sum, VAT, totals row) is a `TruncatedText` with the instant tooltip. Column widths measured in the built app:
price 110, sum and VAT 128 (fit 999 999 999,99 and its VAT).

## Concerns

1. Wider sum/VAT/price columns shrink the left half of the card at 1280 px to 320 px (was 341); the layout test tolerance was loosened accordingly.
2. The owner's feed screenshot is not from the compact Dealmate repo; there is no ready feed item there. Entries are composed from ported atoms (`Badge`, `TextLink`,
   `TextArea`, `Button`, confirmation modal); «Изменить» uses Dealmate's default `TextLink` (ink, accent underline), «Удалить» only tints it with the `danger` colour.
   The blue «Изменить» of the screenshot is not reproduced.
3. «Status cell + comments icon»: that cell is not at the table edge (the actions column follows), so only the delete cell got the extra room.
4. Entries are kept in insertion order (not sorted by date): fixture comments carry future-dated timestamps relative to the real clock.
5. The status modal buttons follow Dealmate's `row-reverse` (Сохранить is left of Отменить).
6. Editing never checks the author in the API (the mock has no session); the UI hides the links for other authors.

## Tests

`pnpm exec tsc --noEmit` clean. Jest: all suites green: list-page 51/51 and card-page 23/23 (run alone), the rest 376 tests. New: status dialog from the list and the card
(save with/without comment, cancel, rollback), feed edit/delete rules, adapter feed (entries, system entry, update/delete, upgrade, reload), ЦКП sort, big sums.
Next 13 build with Node 18 ok; checked in the browser at 1440x900 and 1280x720.

Ресурсы: сервер и воркеры погашены, viewport сброшен.
