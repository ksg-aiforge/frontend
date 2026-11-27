# Round 3 list review (read-only, nothing run)

Scope: `git diff main...HEAD` without lockfile, `docs/contract`, `public`. Verified by reading code; no builds, no jest.

Clean: no leftover `review`/`archived` as a status in `src`, tests or `docs/data-contract.md` (the remaining `review` is `admission.state`, and the retired-URL tests use it on purpose). No «Допуск» filter, `onlyEligible` or `isEligible`. Card page (`StatusSelect`, `[id].tsx`) only uses `statusOptions`/`isTerminalStatus`, so it compiles with the new statuses and shows `processing` read-only. Ported `confirmation-modal` is verbatim except imports; `actions.module.css` and `row.module.css` diffs match what PORTED.md says. Archive boundary is `>=` 30 x 86 400 000 ms from the deadline instant; MSK has no DST, so no timezone off-by-one (tests cover -1 ms and exactly 30 days).

## Findings

1. **HIGH — saved browser data is silently dropped (comments, КП, decisions).**
   `src/api/mock/store.ts:55-62` (`readOverrides`) validates every stored record with `TenderDetailSchema.safeParse`. Round 3 made `archived` required (`src/model/tender.ts`) and removed `review`/`archived` from the status enum. Any record saved before this branch has no `archived` and may carry `status: 'review'` or `'archived'`, so it fails and the whole override is discarded. `upgradeLegacyRecord` only handles records without `proposal`. `adapter.test.ts` was changed from `review` to `declined` in the legacy-upgrade test, so this case is untested.
   Fix: in `upgradeLegacyRecord` always set `archived: false` if missing and map `review -> new`, `archived -> excluded`; add a test with an old record.

2. **MEDIUM — deleting the last row of the last page leaves an empty list with no pagination.**
   `src/pages/tenders/index.tsx:184,244-246`: `pages = max(1, ceil(total/PAGE_SIZE))`, but `page` in state is not clamped. After the delete the query for page N returns no items, `pages` drops to N-1 or 1, and `Pagination` is hidden if `pages == 1`. The user sees the empty state while there are rows. The same happens for `?page=9` and when a refetch shrinks the total.
   Fix: effect that does `setState(page: pages)` when `data && page > pages`.

3. **MEDIUM — the archive rule hides exactly the tenders a status or deadline filter asks for.**
   `src/domain/filters.ts` (`if (t.archived && !f.includeArchived) return false`) is applied after and independent of `status`/`deadline*`. Every tender is archived 30 days after its deadline, so `won`, `lost`, `declined` and `submitted` tenders disappear from the default list within a month, even with `status=won`. Selecting «Выиграна» shows nothing until the user finds the last checkbox. Documented as intended in the contract, but the interaction is a trap.
   Fix (owner's call): a visible hint when a filter is active and archived rows were hidden, or exempt the archive rule when `status` includes `won/lost/declined`. At least add the hint.

4. **MEDIUM — the delete button is not distinguishable for keyboard and screen-reader users, and focus is lost.**
   `src/ui/table/row-actions.tsx:30-33`, `columns.tsx` (`ActionsConnected`): every row's button has the same `aria-label` «Удалить заявку», with no tender number. The button is reachable by keyboard (`opacity`, not `visibility`; `row:focus-within`), which is good. After confirm the row is removed and focus drops to `body`. On touch there is no hover, so the button is at opacity 0.
   Fix: `aria-label` = `Удалить заявку ${number}`; return focus to the table (or the next row's button) after the modal closes; make the button visible at `@media (hover: none)`.

5. **MEDIUM-LOW — the manual transition `new -> quote_ready` is allowed without a saved КП.**
   `src/domain/status.ts:13-14` and `adapter.ts` `setStatus` (no proposal check), offered by `StatusCell` and `features/card/StatusSelect.tsx`. Contract lines 96 and 98 say `quote_ready` without `proposal.saved` is invalid (called "beyond the mock", open question 11). The mock UI therefore shows «КП готово» with an empty ЦКП. Same `go` decision path does check it, so the two ways disagree.
   Fix: in `setStatus` throw if `s === 'quote_ready' && proposal.saved === null`, and drop it from the dropdown options in that case.

6. **LOW — tooltips that are not truncation-based.**
   `src/features/list/DeadlineCell.tsx:24` always shows a tooltip (no `disabled`), against «tooltips only for truncated text». It carries the full MSK time and `mayExtend`, so it may be wanted, but it is an exception to the stated rule (the report lists it). Vendor «+N» and the ЦКП header tip are legitimate extras. A single truncated vendor has no `tabIndex`, so its tooltip is mouse-only (`columns.tsx` `VendorsCell`).
   Fix: show the deadline tooltip only when `mayExtend` or the date is truncated, or confirm with the owner; add `tabIndex={0}` when truncated.

7. **LOW — vendor search: stale highlighted option and hidden selected items.**
   `src/ui/multi-select-checkbox/multi-select-checkbox.tsx:91-120`. Case is handled (`toLowerCase` both sides), and the empty result shows `Combobox.Empty`. But the search does not call `combobox.selectFirstOption()`/reset on change, so after an arrow key press and a further keystroke, Enter toggles whatever sits at the old index. Selected vendors filtered out by the search are neither shown nor marked, so the user cannot uncheck them without clearing the search (the trigger shows only the first plus «+N»). The `minWidth: 240` for the searchable dropdown is also not in PORTED.md.
   Fix: `onChange` -> `combobox.selectFirstOption()`; keep selected options on top regardless of the needle (or mark «выбрано: N»); add the minWidth to PORTED.md.

8. **LOW — derived status is frozen into saved records.**
   `store.ts` `pickSaved` stores `status` for any write (a comment, a КП). A robot-excluded tender that only got a comment keeps `excluded` forever, and a `new` one keeps `new` after its deadline passes, while untouched tenders become `excluded` at a later clock (`enrich.ts` `statusOf`). Also `processing` tenders get `admission.state = 'review'`, so `risksOf` adds «Допуск требует проверки менеджера» next to «Анализ ещё выполняется» (`enrich.ts:311,327-330`). Mock-only, but confusing in demos.
   Fix: save `status` only when the user changed it (compare with the derived one), and skip that risk for `processing`.

9. **LOW — status graph edges.**
   `status.ts:13-19, 45-51`: `quote_ready` and `submitted` cannot go back; `won`/`lost` are terminal after a mis-click with no undo; `processing` never leaves in the mock (`tnd-33` is stuck, so nothing demonstrates the system move); decision `go` on `excluded`/`declined` silently changes nothing although `excluded -> new` is allowed. No dead end blocks a normal flow, but `declined -> new` is the only way back and `go` does not use it.
   Fix: decide with the owner; at least make `go` on `excluded`/`declined` return to `new`, or disable the button on those statuses.

10. **LOW — delete data interplay.**
    `src/api/mock/store.ts:98-140`: `deleted` is read once per page load and never re-read, so a delete in another tab is not seen until reload, and that tab's later `saveDetail` can re-create an override for a deleted id (`compose` hides it, but the dead override stays in `STORAGE_KEY`). Deleting also removes the tender's comments and КП with no way back except `?reset=1`, which also wipes all other edits (acceptable for a demo, but the modal text does not say comments go too: «Заявка N будет удалена из списка»).
    Fix: re-read `DELETED_KEY` on a `storage` event; mention comments in the modal text, or keep the override.

## Checked and fine
- URL keys: `archive=1`, `status`, `vendor`, `sort`, `page` round-trip; `tab`, `admission`, `quick` are dropped and not re-emitted (`urlState.ts` `KEYS`); invalid `status=review,archived` is ignored; `savedListHref` re-serialises.
- Sorting: nulls go last in both directions, ties fall back to the queue rule, `Intl.Collator('ru')` for strings, ЦКП has no `sortKey`, `status` sorts in `STATUSES` order.
- Table width: fixed columns 68+94+99+108+124+88+80+170+40 plus a 162 px title minimum is 1033 px, fits the stated 1040 px; the 1280 measurement is not re-verified here.
- Dealmate fidelity: PORTED.md is accurate for the confirmation modal, row actions, row CSS; `MultiSelectCheckbox` diff is only the search additions plus a local `IOption`.
