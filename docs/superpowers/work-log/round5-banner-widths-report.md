# Round 5: failed-sources notice in the header, wider money and deadline columns

## Notice
- `SourcesFailedNotice` (features/list): warn tag (`cellClasses.priority`, medium: Dealmate warn tokens), `role="alert"`,
  text from `ru.list.sourcesFailed`, one line with ellipsis and the cell tooltip (`TruncatedText`) with the full text,
  small close `IconButton` (grey, xs, `IconX` like the modal cross, label `ru.list.sourcesFailedClose`).
- `ListHeader` got a `notice` slot between the title group and the actions (centred, shrinks first).
  Below 1200 px viewport it drops into a thin row under the header (measured at 1100: header 56 -> 69 px, +13 px).
- Dismissal is plain component state keyed by the sorted set of failed sources: back on reload/new mount, and when the set changes.
  Nothing in localStorage/sessionStorage.
- Tests (list-page): header placement, close hides and a changed set brings it back (same set stays hidden), reappears on a new mount.

## Columns
- Срок подачи 124 -> 130 (text 113 + 16 padding).
- НМЦ 88 -> 110 and ЦКП 110 -> 110 as the base, plus `grow` 0.22 / 0.21 of the spare room; vendors/customer/source grow reduced
  (0.18/0.22/0.10 -> 0.08/0.08/0.03), vendors base 94 -> 86 (header needs 82). Title minWidth 120 -> 100.
- 1440 (container 1200): no cut values in deadline/НМЦ (also '999 999 999,99 ₽' and the '99 999 999,99 ₽ ?' tag row)/ЦКП ('9 989 999 990,01 ₽'); no horizontal scroll; title 162 px.
- 1280 (container 1040): no horizontal scroll (1040/1040); deadline and typical values fit. The title column was already at its floor
  there (the old minimum was 1037 of 1040), so the width cannot come from the title alone. НМЦ >= 99 999 999,99 and ЦКП of billions
  are cut at 1280 (tooltip on НМЦ; ЦКП is nowrap and clipped by design).

## Verification
Node 18 production build, mock mode with a temporary override (failed source, long НМЦ/ЦКП; reverted, not committed), 1440x900, 1280x720, 1100x720.

## Tests
tsc clean; list-page suite 63/63; src/features/list + src/ui suites 12/12 suites, 78 tests passed.

## Fix wave (critic + architect reviews)
- Dismissal lives in `SourcesFailedNotice` (always mounted, renders null while hidden); it resets only for a different non-empty
  failed set (ref), so a refetch after a sort/filter change (empty set in between) keeps it hidden. Page effect removed.
- Failed sources are the union over all loaded pages (memo on `data`), so a later page with `sources: []` does not drop the notice.
- `role="status"`; the announced text is the full sentence (visually hidden), the visible text is the short «Не обновились: names»
  (names first, ellipsis), the full sentence is the tooltip. The close label is outside the status text.
- Wrap is keyed to the header's real width: `ListHeader` measures (ResizeObserver) and sets `data-compact` when less than
  `NOTICE_MIN_WIDTH` (220 px) is left for the notice; no wrap rule while the slot is empty. Checked 1440 (tag 206 px, inline),
  1280 (inline), 1000 (thin row).
- ЦКП uses `TruncatedText` (ellipsis + tooltip) like НМЦ. Widths unchanged. At 1280 long amounts (>= 99 999 999,99 ₽ in НМЦ and
  billions in ЦКП) are cut with an ellipsis and a tooltip; options for the owner: drop the kopecks in the list, take width from
  `status`/`source`, or accept a horizontal scroll below about 1300.
- Focus moves to the table wrapper after the cross is used. The false header comment is corrected.
- Close button: `IconButton kind="glassy"` (no hard-coded hover colour). PORTED.md has the round-5 list-header entry.
- Tests: weak storage/DOM-depth tests replaced; added sort-change, two-page, focus, structural placement; columns test for
  grow sum <= 1 and LIST_MIN_WIDTH <= 1040. tsc clean; list-page 66/66 (one expectation fixed after the full run: sorted names),
  features/list + ui 79/79.
