# Round 4 / 4b: critic review

Scope: `git diff main...HEAD` on `feat/ui-v4` (12 commits, e66e0d9..5205276), excluding lock file, `docs/contract`, `public`.
Method: read the code, compared it with Dealmate (`/Users/gaidar/myai/Dealmate/application-ui-compact`), and ran
`jest src/domain/proposal.test.ts src/features/comments/feed.test.tsx --maxWorkers=1` (29/29 green). No builds, no servers, no browser.
Pixel claims (1280/1440) come from arithmetic on `layout.ts` and the CSS, not from a measurement.

## Requirements

### Round 4: card, Обзор

| Requirement | Verdict | Where |
|---|---|---|
| One field per row, no 2-column grid | met (each row is a label/value pair, `.field` grid 108px / 1fr) | card.module.css:133 |
| Headings emphasised, sub-captions in another style | **partly**: label 12/500 ink-4 is lighter than the value and almost the same as the caption 12/400 ink-3 (F7) | card.module.css:140, 154 |
| No dot separators or mixed styles in a line | met | Overview.tsx |
| НМЦ prominent under the title | met (22/600) | Overview.tsx:101-105 |
| Vendor prominent | met (14/500) | Overview.tsx:106 |
| Идём/Нет/Позже and «Решение» removed | met (`DecisionControls` deleted, test card.test.tsx:148) | |
| «Допуск: Допущена» removed: criteria list + «Итог» | met | Overview.tsx:150-185 |
| Platform as plain text | met | Overview.tsx:126 |
| Positions count and subject separate | met | Overview.tsx:133-140 |
| Links in Dealmate style | **partly**: «Оригинал на площадке» is a hand-made `<a>`, not `TextLink` (F8) | CardHeaderParts.tsx:20 |

### Round 4: КП

| Requirement | Verdict | Where |
|---|---|---|
| Article is a plain text input, exact match fills name and price | met (case-insensitive retype edge: F9; empty catalogue: F10) | proposalInput.ts, ProposalEditor.tsx:76 |
| VAT = sum/1.22*0.22 every row (759 000,00 → 136 868,85) | met: `round(sumKop*22/122)` = 13 686 885 kop | proposal.ts:20-23 |
| Dealmate cell format, whole-cell edit, no boxed inputs | met (a11y issue F5) | table.tsx:319-392 |
| No horizontal scroll at 1440 and 1280, right half grows from the left | 1440 met (right 800 / left 400); **1280 likely clipped** (F1) | card.module.css:13, 22 |
| Qty ≤ 3 digits, price ≤ 9 999 999,99 | met (regex blocks typing) | proposalInput.ts |
| No cap on sums, 999 × 9 999 999,99 exact, ellipsis + tooltip | met: 998 999 999 001 kop < 2^53; `TruncatedText` in cells and totals | proposal.ts:14-18, table.tsx:436 |
| Dashed full-width «Добавить позицию» under the last row, above Итого | met (in tbody, colSpan all) | table.tsx:408-416 |
| Dealmate buttons: Обновить (with the dot), pdf/docx icons | met visually; the dot logic is wrong (F4) | ProposalToolbar.tsx, header-actions.module.css (identical to Dealmate) |

### Round 4b: status dialog and feed

| Requirement | Verdict | Where |
|---|---|---|
| Dialog from both the list select and the card select, no other path | met: `api.setStatus` is called only in `useStatus` (useTender.ts:38), used only by `useStatusChangeDialog`, used only by `StatusSelect` and the list page | grep |
| Optional comment, cancel changes nothing | met (controlled selects; X/Esc close without side effects) | useStatusChangeDialog.tsx |
| Save writes «X → Y» with author and time | met; time is wrong-clocked (F3) | adapter.ts:48-50, 86-92 |
| System changes (КП save → quote_ready) by «Система» | met | adapter.ts:136-138 |
| Feed oldest first in the drawer and the card tab | met (one `CommentThread`); visible dates out of order (F3) | CommentThread.tsx |
| Edit/delete; status entries edit text only | met (UI and API) | FeedEntryItem.tsx, adapter.ts:105-121 |
| Counts | met (`withDerived`, tab uses feed length) | store.ts:17, CardBody.tsx:27 |
| ЦКП sortable, never wraps ₽ | met (`offer` key, `.offer {white-space: nowrap}`) | columns.tsx, list.module.css:186 |
| ≥ 10 px between row delete icon and scrollbar | met on paper (56 px column: 32 + 24) | columns.tsx:68 |
| Modal button order | Dealmate is inconsistent; ours too (F2) | |

### Round 3 leftovers

| Requirement | Verdict |
|---|---|
| Statuses everywhere (`STATUS_LABEL`) | met |
| Archive flag | met (filters.ts:43, ListFilters.tsx:191) |
| Vendor search | met (filters.ts:52) |
| Tooltips fast and only on truncation | **partly**: list cells met (`TruncatedText`, 0 delay); card Обзор breaks the rule (F6) |

## Findings

**F1. High (likely, verify in a browser). At 1280 the КП half is clipped on the right.**
card.module.css:13 `.left { min-width: 320px }` and :22 `.right { min-width: clamp(--kp-hard, …) }`. After 5205276,
`panelHardMin()` = 22+110+128+68+110+128+128+28 + 16 + 10 = 748. The card at 1280 with the sidebar open is 1040 px wide
(round 4 measured 341 + 699). 320 + 748 = 1068 > 1040, so the flex items overflow by 28 px and `.split { overflow: hidden }`
hides it: the table ends at 1050 (the last ~10 px of the delete column is cut) and the right half's vertical scrollbar is off-screen.
The «no horizontal scroll» check passes only because overflow is hidden. The 4b report's «left 320» is consistent with this.
layout.test.ts was loosened to `LEFT_MIN - 80` (the model gives left = 292), which contradicts the CSS minimum of 320.
Fix: make the CSS match the model: `.left { min-width: 0 }` (the right half's clamp already protects the КП), or
`min-width: min(320px, calc(100% - var(--kp-hard)))`. Add a test that `LEFT_CSS_MIN + panelHardMin() <= 1040`. Then check in a browser:
`right.getBoundingClientRect().right <= split.getBoundingClientRect().right`.

**F2. Medium (the owner's question). Modal button order.** Verified:
- Our `ui/comment-modal/comment-modal.tsx:61-78` is a faithful copy of Dealmate's `comment-modal.tsx`: Отменить first in the DOM
  plus `row-reverse` gives, from the left, **Сохранить | Отменить**. So the 4b report is right about our modal.
- Dealmate is inconsistent. 12 modals use cancel-first (Сохранить on the left): comment, confirmation, preset-change, warehouse-change,
  reload-selection and others. 4 use submit-first (Отменить on the left, green Сохранить on the right): `selection-add-modal.tsx:498-505`,
  specification-template-add, specification-add and product-detail.
- Our app is inconsistent as well. `features/list/AddRequestModal.tsx:107-111` (ported from selection-add-modal) shows Отменить | Сохранить.
  The status modal, the delete confirmation (`ui/confirmation-modal`) and the feed inline edit (`comment-thread.module.css .editButtons`
  row-reverse) show Сохранить | Отменить.

Fix, following the owner's reference (Отменить left, Сохранить right) everywhere: in comment-modal.tsx, confirmation-modal.tsx:43
and the FeedEntryItem edit buttons, use `<Flex gap={16} justify="flex-end">` with Отменить first and then Сохранить, and drop `row-reverse`.
DOM order then matches visual and Tab order. Change `.editButtons` to `justify-content: flex-end` (no row-reverse) and record the
deviation in `src/ui/PORTED.md`.

**F3. Medium. New feed entries use the real clock and the fixtures use the demo clock, so dates go backwards.**
adapter.ts:49 (`statusEntry`), :99 (`addComment`) and :109 (`editedAt`) use `new Date()`. Fixture entries run up to 2026-12-02 08:48
(DEFAULT_NOW is 02.12 09:00), and today is 27.11. A new entry lands at the bottom (insertion order) stamped 27.11, below entries
from 01–02.12. `saveProposal` stamps `savedAt` with `now`, which is also inconsistent. Fix: stamp with the effective clock and keep it
monotonic, for example `const stamp = (now: Date) => new Date(now.getTime() + (Date.now() - BOOT)).toISOString()`. Pass `now` into
`statusEntry`, `addComment` and `updateComment`.

**F4. Medium. The «Обновить» dot is always on for a saved or saveable КП, and «Обновить» wipes the terms.**
useProposalDraft.ts:179 `differsFromSystem = !sameDraft(draft, systemDraft())` compares `validUntil` and `payment` too. The system
proposal always has `validUntil: null` (proposal.ts:59), and `isProposalComplete` requires it. So every saved КП shows the dot, and the
dot stops meaning anything. `reset` (useProposalDraft.ts:170) sets `validUntil` back to null, so after «Обновить» the КП cannot be saved
until the manager re-enters the date. Fix: compute the dot from the rows only (`sameRows`). Have `reset` replace only the rows and keep
the payment and dates, or confirm the intended scope with the owner.

**F5. Medium (a11y). Editable cells announce only the column name.** table.tsx:335 `aria-label={edit.label}` on the `<td>` replaces
its content, so a screen reader reads «Цена», not «Цена, 1 000,00». Fix: `aria-label={`${edit.label}: ${edit.value(row.original) || '—'}`}`,
or drop `aria-label` and rely on the column header plus `aria-describedby` for the «Enter to edit» hint.

**F6. Medium. Tooltips in Обзор are not «only on truncation».** Overview.tsx:98 `title={t.title}` is a native tooltip: slow, and always
there even when the 2-line clamp did not cut anything. Overview.tsx:40: the criterion reason tooltip opens whenever there is a reason,
although the caption is ellipsised only sometimes (`.criterionText .caption` nowrap). Overview.tsx:122: the payment basis is reachable
only by tooltip, with Mantine's default delay. Fix: use `TruncatedText` (`CELL_TOOLTIP_PROPS`) for the criterion caption. For the title,
use a clamp-aware check (`scrollHeight > clientHeight`) instead of `title`. Show the payment basis as a caption line, or as TruncatedText.

**F7. Low–Medium. Field labels are not emphasised.** card.module.css:140 `.label` is 12/500 ink-4. `.caption` (:154) is 12/400 ink-3,
which looks practically the same, and both are lighter than the 13.5 value. The owner asked for emphasised headings and differently
styled sub-captions. Fix (to confirm with the owner): label 12/600 in a darker ink (ink-6 or ink-7), caption stays 12/400 ink-3. Or
keep the label grey but make the caption italic or smaller.

**F8. Low. «Оригинал на площадке» is not a Dealmate link.** CardHeaderParts.tsx:20 uses a raw `<a>` with `.originalLink`: ink underline
in currentColor and hover thickness. Dealmate's `TextLink` has an accent-5 underline with `--dealmate-link-underline-thickness` and hovers
to ink-4. Fix: `<TextLink component="a" href={…} target="_blank" rel="noopener noreferrer">` and delete `.originalLink`.

**F9. Low. Retyping the same article in another case overwrites an edited price.** ProposalEditor.tsx:76 compares `text.trim() === r.sku`
(case-sensitive), but `findCatalogItem` matches case-insensitively. Typing `kl4863rapfs` into a row with `KL4863RAPFS` and a hand-edited
price resets the price to the catalogue price. Fix: `if (text.trim().toLowerCase() === r.sku.toLowerCase()) return;`.

**F10. Low. Article typed before the catalogue loads clears the name.** ProposalEditor.tsx:49 `catalog = []` is the default, so
`rowWithSku` treats every article as unknown and sets `name: ''`. Fix: `disabled: locked || !catalogQuery.isSuccess` on the sku column.

**F11. Low. A status picked while a change is in flight is silently dropped.** StatusSelect.tsx:20 and useStatusChangeDialog.tsx:31 ignore
the choice, but the select stays enabled and open-able. Fix: `disabled={readOnly || tenderId in dialog.pending}` on the card, and the
same in `StatusCell` (pass a `busy` flag from `pendingStatus`).

**F12. Low (a11y). The dialog's «X → Y» is read as «Статус изменится: Новая КП готово».** StatusChange.tsx:12 hides the arrow
(`aria-hidden`) and nothing replaces it. Fix: add `<VisuallyHidden>на</VisuallyHidden>` in its place, or `aria-label` on the chips
wrapper as the feed already does (FeedEntryItem `role="group"`).

**F13. Low. One malformed legacy comment discards the whole stored tender.** store.ts:46 maps `{author, at}` to
`authorName`/`createdAt` without defaults. If an entry lacks them, `TenderDetailSchema.safeParse` fails and `readOverrides`
(store.ts:91-93) drops the record, including the manager's status and saved КП. Fix: default `authorName: author ?? '—'`,
`createdAt: at ?? new Date(0).toISOString()`, or filter out invalid entries before parsing the record.

## Logic checks that passed

- Money: `kopecks = round(rub*100)` on ≤ 2-decimal inputs is exact. The row sum is an integer (≤ 9.99e11), and VAT `sum*22` stays under 2^53.
  Totals add up rounded kopecks per row, and the xlsx/pdf/docx and `offerRub` use the same functions.
- Optimistic status: `busy` is set before the mutation and cleared after `onSuccess` has awaited the refetch (react-query 4 awaits it).
  On failure, `pending` is dropped, a notification is shown and no entry is written. Each page has its own hook instance, and only one page is mounted at a time.
- Legacy upgrade: kind-less entries become `comment`, VAT rows become 22, and statuses `review`/`archived` are mapped. Fixtures are already in the new shape.
- `useProposalDraft`: edits are ignored while generating; save failure goes back to dirty; a change of tender id resets the state.
  A draft edited back to equal the saved one stays dirty (pre-existing, harmless).
- Dealmate fidelity: `header-actions.module.css` is byte-identical. `comment-modal` differs only by the added props.

## Fixes (after the review)

Confirmed in code and fixed (F7 skipped: owner to confirm):
- F1: `.left { min-width: 0 }`, the КП half keeps its clamp; layout test for 1280 (browser check below).
- F2: every modal has «Отменить» left, primary right, `Flex justify="flex-end"`, DOM order = visual (comment, confirmation, add-request, feed edit); PORTED.md.
- F3: new entries use `stamp(now)` (demo clock + elapsed), so they sort after fixtures; also `editedAt` and the decision time.
- F4: the «Обновить» dot compares rows only; «Обновить» keeps the payment, delivery and validity date unless the system proposal supplies them.
- F5: editable cells are labelled «column: value».
- F6: no native `title`; criterion reasons are `TruncatedText` (tooltip only when cut); the title tooltip only when the clamp cut it; the payment basis is a caption line.
- F8: «Оригинал на площадке» is a `TextLink` (typing of `href`/`target`/`rel` added to `TextLinkProps`).
- F9: same article in another case returns early (price kept). F10: an article typed before the catalogue loads keeps the name and is matched on arrival.
- F11: the card and list status selects are disabled while the change is saving. F12: chips read «с X на Y». F13: entries without author/date are repaired by defaults (author «Менеджер», date = demo now).
Tests added for each (feed, adapter, ProposalEditor, useProposalDraft, card, card-page, layout).
