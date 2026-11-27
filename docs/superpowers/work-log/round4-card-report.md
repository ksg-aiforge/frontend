# Round 4: card page (Обзор and КП)

Branch `feat/ui-v4` (from main). New commits only, nothing pushed.

## Done

**A. Обзор (left half).** Block 1 «Информация о закупке»: the procurement title is the heading; under it the key group
(НМЦ at 22 px / 600 with the nuance on its own caption line: `не подтверждена; с НДС`, `нет НМЦ`; then the vendors at
14 px / 500); then one field per row (label 12 px / 500 ink-4, value 13.5 regular, extra text in a lighter 12 px caption
line of its own, no dot separators): Заказчик (region as a caption), Срок подачи (МСК date-time, the countdown as a caption
in its tone colour), Срок поставки, Условия оплаты, Формат договора, Площадка (plain text, no link), Количество позиций,
Предмет закупки (one item per line, `name, qty unit`). Block 2 «Анализ» with the score digit beside the title: one list of
the five score conditions and the four admission conditions (tabler `IconCheck` / `IconX` / `IconQuestionMark`), the reason
only for a criterion that is not matched, as a lighter line with the full text in a tooltip; the `Итог: 5 из 5, Подавать`
line (admission reason and score explanation are its tooltip); risks stay as a caption line.
Removed from the UI: Идём / Нет / Позже, «Решение: …», «Допуск: …», «Подобрано в каталоге» (dropped: the matched items are
the КП rows). `DecisionControls` deleted; `setDecision`, `decision`, `decisionHistory`, `useDecision` untouched in the
API and model; the contract says the UI no longer uses them.

**B. КП (right half).** Cells are plain text; a click (or Enter / F2 / a key) makes the whole cell the field (white, caret),
Enter or leaving commits, Escape cancels; edited cells get Dealmate's `.editedCell` tint. Артикул is a text cell: an exact
catalogue match (trimmed, case-insensitive) fills the name and the price (price stays editable); an unknown article is kept,
the name shows «—», the row cannot be saved. Кол-во up to 3 digits, Цена up to 9 999 999,99, names/sum/VAT read-only. VAT is
22 % for every row (`sum / 1.22 * 0.22`, per row, 759 000,00 gives 136 868,85); «Без НДС» is gone from the UI, the PDF/DOCX
and the contract; `vatRate` stays in the model (catalogue and system proposal are 22, old saved 0 is upgraded to 22).
Toolbar: `Обновить` = `Button kind="grey"` + `IconRefresh` + the orange dot (`data-stale`) while the draft differs from the system
proposal; `.pdf` / `.docx` = round grey `IconButton`s with `IconFileTypePdf` / `IconFileTypeDocx` and tooltips «Скачать КП в
pdf/docx», disabled until a КП is saved. `header-actions.module.css` ported verbatim. The dashed full-width «Добавить
позицию» bar (ported `Button kind="dashed"`) is the last body row, above «Итого»; the separate pill is gone.

**Dynamic split.** `features/proposal/layout.ts` holds the column widths (grip 22, Артикул 110, Наименование min 128 /
preferred 180, Кол-во 68, Цена 102, Сумма 110, НДС 105, delete 28) from text widths measured in the browser (Onest 13.5:
`KL4863RAPFS` 93 px, `9 999 999,99` 86, `99 999 999,99` 94, VAT max `18 032 786,88` 89) plus 8 px padding and 10 px for a
vertical scrollbar. CSS: right half `min-width: clamp(hard, 100% - 360px, preferred)`, left half takes the rest.
Measured in the built app (Node 18 standalone), no horizontal scroll: 1440 wide: left 449 / right 751 (table 735);
1280 wide: left 341 / right 699 (table 683). At 1440x900 the Обзор of tnd-07 fits with no scroll (792 of 792 px); with the
long-title tender tnd-26 (three failed criteria with reasons and risks) it overflows by about 3 px and scrolls inside
the half; at 1280x720 the Обзор scrolls (it cannot fit 720 px).

**C. Docs.** `docs/data-contract.md` (VAT, input rules, sum limit, article autofill, decision not used by the UI, Итог
instead of Допуск), `src/model/contractMeta.ts`, `pnpm contract` rerun (fixtures regenerated), `src/ui/PORTED.md`.

## Concerns / decisions to confirm

1. The spec numbers contradict each other: 999 x 9 999 999,99 is about 10 billion, but «Сумма» is meant to fit
   99 999 999,99. I cap the row sum at 99 999 999,99: the value being typed last is lowered to what fits (`clampQty`,
   `clampPrice`, documented in the contract). Confirm or choose another rule.
2. The 1280 px case is tight: left 341 px (target about 360) because the table needs 683 px. The name column is 128 px
   there and ellipsised (tooltip shows the full name).
3. Not ported from Dealmate's cell: the clear cross (it takes 20 px of a narrow cell), arrow/Tab cell navigation, paste,
   selection. Number cells select their text on click (Dealmate puts a caret) so typing replaces the number.
4. An unknown article leaves the name empty (not editable per the ТЗ), and such a row blocks «Сохранить».
5. Table header for VAT is «НДС, руб.» (the full «В т.ч. НДС, руб.» does not fit one line); the PDF/DOCX keep the full one.
6. `useDecision` is now unused by the UI (kept, API untouched). `catalog.json` prices unchanged, `vatRate` set to 22.
7. The Documents tab, comments send button and the status select were checked: they already use Dealmate's round
   `IconButton`s / 36 px select; no change made.

## Tests

`pnpm exec tsc --noEmit` clean. Jest: 38 suites / 357 tests without the two slow pages, `card-page` 22/22 alone,
`list-page` 48/48 alone. New tests: VAT, input limits, sum clamp, sku autofill, layout widths, cell editing,
add bar, toolbar, Обзор blocks, `upgradeLegacyRecord` VAT.

## Resources

Built with Node 18 like the Docker image, served from `.next/standalone` on port 3916, killed afterwards
(`pgrep -f standalone/server.js` empty), viewport reset. Each server start left orphaned Next jest-worker children (ppid 1,
path in this worktree's `.next/standalone`); all were killed, none remain.
