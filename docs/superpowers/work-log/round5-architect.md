# Round 5: architect review of 8ef5a42 (failed-sources notice in the header, wider deadline/НМЦ/ЦКП)

Base origin/main 59a0a49. Read-only review of fit. Checked against the repo files and the Dealmate originals
(`apps/dealmate/components/layout/{list-header.tsx,layout.module.css}`).

## What fits

- The notice is built from ported atoms only: the warn tag `cellClasses.priority[data-priority=medium]` (Dealmate warn tokens),
  `IconButton kind="grey" size="xs"` + tabler `IconX` / stroke 1.8, as the modal and drawer crosses are, plus `TruncatedText`
  (the ported Tooltip). The doubled-class override (`.notice.notice`, `.noticeClose.noticeClose`) is the same technique as
  `.vendorTag.vendorTag`, `.close.close` and `.closeButton.closeButton`.
- Strings live in `ru.ts` (`sourcesFailed`, `sourcesFailedClose`). The component sits in `features/list`. `ui/list-header`
  gets an opaque `notice: ReactNode` slot and imports nothing from features or i18n, so the ui → features boundary holds.
- The old `.alert` strip and its page markup were removed. Nothing dead is left from it.
- Column widths stay in the single spec (`LIST_COLUMNS`). `grow` uses the existing round-3 `meta.grow`/`growWidth`
  mechanism. The table layout code did not change.

## Findings

| # | Sev | Where | Evidence | Fix | Owner? |
|---|---|---|---|---|---|
| 1 | Medium | `src/ui/PORTED.md` (List header, Task 3) | The text still says `list-header` is "verbatim except the CSS moved". This commit changed the ported component in place: a new `notice` prop and branch in `list-header.tsx`, `flex: none` on `.titleGroup`, the `.notice` block, and a `@media` rule that turns the fixed-height header (`height: var(--dealmate-topbar-height)`) into a wrapping, auto-height one. The Dealmate original has none of this. Only `.notice` carries an "AI-Forge" marker. `flex: none` and the media block have none. | Add a "List header notice (round 5)" deviation to PORTED.md. Mark `flex: none` and the media block "AI-Forge (round 5)". Mark the TSX prop too, as text-link and multi-select do. | No |
| 2 | Medium | `list-header.module.css:47` `@media (max-width: 1199px)` | This is the only viewport-width breakpoint in `src`. The other `@media` rules are `prefers-reduced-motion` and `hover: none`. The header sits in the content column, and that column's width depends on the sidebar (expanded or collapsed). So the wrap triggers on viewport width, not on the room the header actually has. With the sidebar collapsed at 1150 px it wraps although it fits. With the sidebar expanded at about 1210 px it may squeeze the notice into an ellipsis-only stub. The table already sizes by container (ResizeObserver). | Use a container query on `.listHeader` (`container-type: inline-size` + `@container`), or keep it inline and let the text ellipsis do the work. At the least, name the 1200 threshold once and derive it from the sidebar width. | Yes: wrap row vs always-inline is a visual choice |
| 3 | Low | `list-header.module.css` `@media` | The wrap and `height: auto` rules apply whether or not a notice is present. Today the header has one consumer (tenders) and its height stays 56 by `min-height`. Still, a ported shell component now changes layout mode globally below 1200 for a feature it may not be showing. | Scope the rules to `.listHeader:has(.notice)`, or put them on a `data-with-notice` attribute set by the component. | No |
| 4 | Low | `list.module.css:98-106` `.noticeClose.noticeClose` | The rule overrides every property of `kind="grey"` (background, border, colour, hover) and adds a hard-coded `rgba(0, 0, 0, 0.08)` hover. It is the only such literal in feature CSS. The ported `IconButton` already has `kind="glassy"` (transparent, no border). | Use `kind="glassy"`, override only `color: inherit` and the size resets, and take the hover from a token (`--mantine-color-surface-2` or warn-bg darkened in `tokens.ts`). Then the PORTED note "grey, like the modal cross" in the work log would also be accurate (it is not grey any more). | No |
| 5 | Low | `src/pages/tenders/index.tsx:257-262` | Dismissal state lives in a 356-line page: `failedKey`, `dismissedKey`, a `useEffect` reset, and `noticeText` computed on every render. The `useEffect(() => setDismissedKey(null), [failedKey])` is redundant, because `dismissedKey !== failedKey` already shows the notice for a new set. It only adds a render and changes A→B→A semantics silently (A shows again). | Move the key, the state and the text into `SourcesFailedNotice`, which would take `sources` (or the failed list) and render null when hidden. The page then passes `notice={<SourcesFailedNotice sources={…} />}`. Drop the effect unless "A again after B" is a wanted rule; if so, keep it and test it. | Only the A→B→A rule |
| 6 | Low | `columns.tsx` `LIST_COLUMNS` grow shares | The shares are absolute fractions of the spare room (0.08+0.08+0.03+0.22+0.21 = 0.62). The title gets the implicit remainder through table layout. Nothing states or checks that the sum stays below 1. Adding a column means hand-rebalancing every share and re-measuring at 1280/1440. The tuning rationale (113 px text, 82 px header, "fits from 1440") lives in a doc comment and the work log, not in data. | Add a unit assertion that the shares sum to ≤ 1 and that `LIST_MIN_WIDTH` ≤ 1040 (the 1280 container), so a new column fails a test, not a screenshot. Optionally express grows as weights normalised by `growWidth`. The current encoding (spec → `meta` → `growWidth`) is otherwise the right place. | No |
| 7 | Low | `columns.tsx` title `minWidth 120 → 100` | `LIST_MIN_WIDTH` stays 1037 (title −20, vendors −8, deadline +6, НМЦ +22), the same floor. The title (the primary column) is now the one that loses at 1280, while НМЦ/ЦКП still cut at 1280 as the report says. This is a product trade-off (title vs money) made inside a width tweak. | State the priority explicitly in the column doc comment, or ask the owner which column may be cut at 1280. | Yes |
| 8 | Info | `cell.module.css` `.priority` reused outside the table | The notice and `VendorsCell` both borrow a table-cell class named "priority" as a generic tag and then reshape it with doubled-class overrides. This is the second consumer, so a tag atom is now justified. | If a third use appears, extract `ui/tag` (Dealmate's priority tag, tones high/medium/low, an optional end slot). Not needed for this commit. | No |

## Verdict

The notice fits the project's composition pattern and boundaries. The main gaps are the undocumented in-place change of a
ported component (1) and a viewport breakpoint where the rest of the layout is container-driven (2). Items 2 and 7 need the
owner's decision; the rest are mechanical.
