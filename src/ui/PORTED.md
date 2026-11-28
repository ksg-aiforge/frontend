# Ported from Dealmate

Source repo: `~/myai/Dealmate/application-ui-compact` (`libs/shared-components`, `libs/utilities`). Files are copied verbatim
unless a deviation is listed below. Tests and stories were not ported.

## Deviations

- **Table (owner-visible, Amendment A item 1).** Markup + CSS ported (`table`, `header`, `row`, `cell` modules, class names,
  `data-density`, grip gutter, sticky totals footer, `deadline-priority-cells`, `InputCell`), logic re-implemented:
  `table.tsx` is a thin generic TanStack `Table<T>` (no `@dealmate/dto`, no catalog model, filters, sorting, context menu,
  keyboard control or column resize); `useRowDnD.tsx` is retyped to a generic `{id, index}` row, flat mode only.
- **Inlined DTO constant.** `table/deadline-priority-cells.tsx` carries its own copy of `SELECTION_PRIORITIES` (Dealmate: `@dealmate/dto`, `libs/dto/src/interfaces/column.interface.ts`) instead of importing it. On merge, import it from `@dealmate/dto` and delete the copy.
- **Theme.** `theme.ts` registers only the themes of ported atoms (no Switch, Radio, Menu, Autocomplete, Accordion, HoverCard,
  TagsInput). Font family is `'Onest Variable'` from `@fontsource-variable/onest`; the `@font-face` rules for Onest and
  JetBrains Mono are removed from `global.css`. No `mantine-contextmenu` or carousel CSS.
- **Global CSS.** `theme-provider.tsx` does not import `./global.css`; Next 13 pages router allows first-party global CSS only
  from `_app.tsx`, which imports it. `theme-provider/index.ts` is a new barrel (the original is empty).
- **App shell (Task 2).** `common-layout`, `sidebar` (collapse, tooltips, flyout), `context-row`, `context-title` and `logo` are verbatim
  except: `useSidebarModel`, cookies, react-query clear, unsaved-changes context, debugger and admin-access hooks are replaced by
  `common-layout/sections.ts` (data-driven `SECTIONS`, `children`, `adminOnly`, `icon`; `buildSidebarModel`) and a mock logout
  (`router.push('/auth')`); `sidebar-icons.ts` is dropped (icons live in `sections.ts`); storage key `aiforge-sidebar-collapsed`;
  the logo links to `/tenders`; `ContextTitle` styles moved to `context-title.module.css`. `Sidebar` keeps the `debugPanel` and `loading` props, unused here. `scroll-body.tsx`, `sections.ts` and `pages/auth.tsx` (logout stub) are new; the pages that use the shell are `dynamic({ssr:false})`.
- **Icons.** `assets/icons/index.tsx` exports every icon (Dealmate exports a subset); `logo` is ported separately with the app shell.
- `multi-select-checkbox.tsx`: `IOption` is declared locally instead of imported from `@dealmate/dto`.
- `dropzone.tsx`: `humanFileSize` comes from `utils/fileSize.ts` (copy of `@dealmate/utilities`).
- `row.module.css`/`header.module.css`/`cell.module.css`/`table.module.css` were moved next to `table.tsx` (flat folder).

- **Fonts.** JetBrains Mono (`fontFamilyMonospace`) comes from `@fontsource/jetbrains-mono` (400, 500), imported in `theme-provider.tsx`, so SKU, badge and number text keep Dealmate's look.
- **Download icon.** Dealmate has no download glyph in its icon set (it uses tabler `IconFileDownload` inline). `assets/icons/icon-download.tsx` is new, same props as the other custom icons (tabler "download" paths).
- **Table fixes after review.** `DndProvider` is always mounted (the row hook always runs); a click on the grip does not open the row; Enter/Space on a focused row calls `onRowClick`.
- **Comments drawer (new, Task 4).** Dealmate has no right sliding drawer; `comments-drawer` is built from ported atoms (`IconButton`, `TextArea`, `icon-close`, `icon-comment`, `icon-comment-filled`), tokens, `--dealmate-shadow-modal`, a 56px header and the sidebar's 160ms transition. It imports nothing from `features`, `api` or `i18n`: the content comes as `children` and the strings as props (`title`, `closeLabel`, `label`); the tenders page wires `CommentThread` into it.
- **Document viewer (Task 6).** `document-viewer` and `pdf-document` are verbatim except: the top toolbar is removed (pin, banner `topBannerSlot`, rotate button and rotate memory; those props stay in the interface but are not rendered), the zoom group (− NN% +) moved into the footer after the file select, and `@dealmate/utilities` imports are replaced by `utils/search.ts` (`normalizeSearchText`, `stripParenthesesContent`, `MatchOccurrence`) and `utils/useZoomMemory.ts`. The download buttons are plain `<a href download>` (not `next/link` with `target="_blank"`), so the file is saved instead of opening in a tab. The worker is `public/pdf.worker.min.js` (pdfjs-dist 3.11.174).
- **List header and filters (Task 3).** `list-header` (ListHeader, CountTitle, plural and the header CSS blocks) is verbatim except the CSS moved into `list-header.module.css`. `reset-filters-button` takes `visible` + `onReset` instead of a filter object (our filters are not arrays). The `TableFilter` pattern (search icon button expanding into an input, one row of filters, empty multi-select reads «Все») is re-implemented in `src/features/list/ListFilters.tsx` with `list-filters.module.css` copied from `table-filter.module.css`; it works on our URL-backed `Filters`, not on Dealmate's `useFilter`. The add-request modal (`src/features/list/AddRequestModal.tsx`) keeps the shell, 2-column grid, footer and validation-error placement of `selection-add-modal`, with our fields. `Table` gained optional `sort`/`onSort` and `meta.sortable` (header click, arrow, `aria-sort`); Dealmate sorts through its own header component.
- **Logo and favicon (round 3).** `assets/icons/logo.tsx` composes the mark from `apps/dealmate/public/android-chrome-192x192.png` (`assets/images/logo-mark.png`, the same green mark on a transparent background) over an ink-9 circle, instead of the 38/76 px `logo.png`/`logo@2x.png`, which blurred on 2x-3x screens. Dealmate has no SVG of the logo; 192 px is the largest asset that fits (the 512 px one is only for the web manifest). Size and offset of the mark are measured on `logo@2x.png`. `public/favicon.ico`, `favicon-32x32.png`, `apple-touch-icon.png` are verbatim from `apps/dealmate/public`; `src/pages/_document.tsx` carries the `<link>` tags of Dealmate's `_document.tsx` (no manifest, no font preload).
- **Confirmation modal (round 3).** `confirmation-modal` is verbatim except the imports (`../button`, `../text` instead of the library barrel). It is registered as `confirmationModal` in `ModalsProvider` in `_app.tsx`, as in Dealmate's `_app.tsx`, and opened with `modals.openContextModal` (list: delete a tender).
- **Row actions (round 3).** `table/row-actions.tsx` + `row-actions.module.css`: the content of Dealmate's `table/components/actions/actions.tsx` (the `.actions` flex, `Hint` + round 32 px `IconButton kind="danger"` with `IconDelete 16`, class `table-action`, which the ported `row.module.css` hides until row hover or focus) reduced to the delete button; no popover, no edit/star/archive (the confirmation is the ported `confirmationModal`), no inline `visibility: hidden` (the button stays reachable by keyboard). Dealmate's `Actions` is itself a `<td>`; ours is the content of a cell of the generic `Table` (`meta.actions`). The click never reaches the row.
- **Table additions (round 3).** `meta.align: 'center'` (header and cells centred, equal insets), `meta.headerTooltip`, `meta.actions` (no edge insets), and the sort arrow's room is reserved in the header flow (it hung out of the label and was clipped); `meta.grow` (a column takes a share of the room the container has beyond `minWidth`, measured with a `ResizeObserver`; `growWidth`); the header label is `nowrap`. CSS in `header.module.css` / `cell.module.css` marked "AI-Forge (round 3)".
- **Comments drawer cross (round 3).** The cross of `comments-drawer` is now the one of Dealmate's modal (`ui/modal`): `IconButton kind="grey" size="sm"` with `IconX` 14 / stroke 1.8 on a surface-2 round button (the `.close.close` override, as the modal's `.closeButton.closeButton`), not the 20 px `icon-close` in a bordered ring. The list's comments icon is 15 px, ink-3.
- **MultiSelectCheckbox search (round 3).** Dealmate's component has no search (its searchable pickers use Mantine `Select`). Added minimally, off by default: props `searchable`, `searchPlaceholder`, `nothingFoundMessage`; a sticky `Combobox.Search` on top of the dropdown narrows the options by label (case-insensitive), the search clears on close, the selection stays by value. CSS `.search` in the module, marked as an AI-Forge addition. With `searchable` the dropdown also gets `minWidth: 240` (the filter fields are narrower than a readable list); a keystroke in the search re-selects the first option.
- **List header notice (round 5, AI-Forge).** `list-header` is no longer verbatim: (1) a `notice?: ReactNode` prop and a `.notice` slot between the title group and the actions (an empty slot is just the spacer); (2) `.titleGroup { flex: none }`; (3) `NOTICE_MIN_WIDTH` and a `ResizeObserver` in `list-header.tsx` that sets `data-compact` when the header has less than that room for the notice, and the `.listHeader[data-compact]` rules (wrapping, `height: auto`, the notice in a thin row under the header), active only while a notice is shown. All of it is marked "AI-Forge (round 5)" in the sources; Dealmate has none of it. The notice itself is `features/list/SourcesFailedNotice` (warn tag `cellClasses.priority`, `IconButton kind="glassy"` + `IconX`).
- **Row actions on touch (round 3).** `row.module.css` got `@media (hover: none)` making the `table-action` buttons always visible.
- **TruncatedText (new, not in Dealmate).** `truncated-text/`: one-line ellipsis text whose tooltip (the ported `Tooltip`, `openDelay 0`, `closeDelay 0`, no transition) shows only when the text is cut off (measured on mouse enter and focus). The ported `Tooltip` wrapper adds no delay of its own; the slow tooltips of round 2 were the native `title` attribute.
- **Cell editing, add bar, header actions (round 4).** `table.tsx` gained `meta.edit` (`TableCellEdit`): the editing of Dealmate's `table/components/cell/cell.tsx` for plain text and number cells: the cell stays text until clicked (or Enter / F2 / a key is pressed on it), then the whole `<td>` is the field (`.standardCell` hover, `.editingCell` white with the popover shadow, ported `InputCell`, `match` regex that rejects keystrokes, Enter commits, Escape cancels, the edited cell tint `.editedCell`). Not ported: the clear cross (`.cellEditCross`, it took 20 px of a narrow cell; the field takes the whole width), arrow/Tab navigation across cells, paste handling, selection. Number fields select their text when the cell is clicked. `InputCell` now merges `className` and `style` instead of letting them replace its own. `table.tsx` also gained `addRow`: the dashed full-width bar is the ported `Button kind="dashed"` of Dealmate's «Добавить колонку» (screenshot of the template editor) placed as the last body row, above the sticky totals. The header label of the ported `Text` is forced to `nowrap` (it set `white-space: normal` inline and broke «Кол-во» at the hyphen).
- **Header actions (round 4).** `header-actions/header-actions.module.css` is verbatim from `apps/dealmate/components/selection/headers/header-actions.module.css` (36 px `actionHeight`, round `actionRound`, the orange «stale» dot of «Обновить»); the КП toolbar uses it as the result header of the selection does: `Button kind="grey" size="sm"` with tabler `IconRefresh` 16 / stroke 1.8 and `data-stale`, round grey `IconButton`s with `IconFileTypePdf` / `IconFileTypeDocx` (the glyph family of the viewer footer's `IconFileDownload` / `IconFileTypePdf`) inside `Hint`.
- **Comment modal (round 4b).** `comment-modal/comment-modal.tsx` is Dealmate's `libs/shared-components/src/lib/comment-modal/comment-modal.tsx` (TextArea «Комментарий» + «Отменить» / «Сохранить» through the modal shell, `@mantine/form`, saving state) with three deviations: the strings are props (`label`, `placeholder`, `saveLabel`, `cancelLabel`, defaults are Dealmate's), `lead` puts a line above the field (the status dialog shows «Статус изменится: X → Y» there), and `isSelected` (Dealmate's «Выбрать» label) is dropped. `ui/modals.ts` registers it as `commentModal` next to `confirmationModal` (as Dealmate's `_app.tsx` does); tests mount the same registry. The status dialog (`features/status`) uses it with `Badge` chips and the tabler `IconArrowRight` of Dealmate's selection result.
- **Feed entries (round 4b).** Dealmate has no comment feed list, so the entry (`features/comments/FeedEntryItem`) is composed from ported atoms only: `Badge` chips, `TextLink` for «Изменить» / «Удалить» (the delete link only tinted with the `danger` colour), `TextArea` and `Button` for the inline edit, the ported confirmation modal for the delete. The owner's reference screenshot is not from the compact Dealmate repo; the layout (date-time, author, chips, text, links at the right) follows it.
- **Table (round 4b).** The row-actions cell has 24 px of right padding (it was 8): a vertical scrollbar (12 px at 2 px from the edge, drawn over the cells) no longer covers the delete button; 10 px of air.
- **Modal footers (round 4b).** In every modal «Отменить» is on the left and the primary button on the right, right-aligned (`Flex justify="flex-end"`, DOM order = visual = Tab order). Dealmate is inconsistent: its `selection-add-modal` shows this picture (submit first with `row-reverse`), its `comment-modal` and `confirmation-modal` show the opposite. Ours: `comment-modal`, `confirmation-modal`, `AddRequestModal`, the inline edit of a feed entry.
- **TextLink (round 4b).** `TextLinkProps` gained `href`, `target`, `rel` (typing only; the props were already passed through to the element) so the card header's «Оригинал на площадке» is a `TextLink component="a"`.
- **Unification (round 5).** `text/roles.module.css` (new, not in Dealmate) defines the type roles once from Dealmate tokens (block title h6, key figure h4, label, value, caption 11/400/ink-3, state); feature CSS takes them with `composes`. Deviations of ported files, each marked "AI-Forge (unification)": `table/cell.module.css` (`.dateDay` composes the caption role instead of 12 px placeholder grey; `.deadlineDate`, `.clientName`, `.dateTime` 13.5 px instead of 13; `.deadlineDate` carries the ellipsis), `tooltip/tooltip.tsx` (default `openDelay 0`, `closeDelay 0`, no fade) and `hint/hint.tsx` (its 200 ms fade removed), `theme-provider/cssVariableResolver.ts` (`--mantine-color-placeholder` is Dealmate's placeholder grey, so date pickers match text fields). See `docs/superpowers/work-log/unification-audit.md`.

## Files

| Here | Dealmate source (under `libs/shared-components/src/lib` unless a path says otherwise) |
|---|---|
| `src/ui/is-filter-value-filled.ts` | `libs/shared-components/src/lib/is-filter-value-filled.ts` |
| `src/ui/label-variant.ts` | `libs/shared-components/src/lib/label-variant.ts` |
| `src/ui/assets/icons/icon-arrow-2-down.tsx` | `libs/shared-components/src/assets/icons/icon-arrow-2-down.tsx` |
| `src/ui/assets/icons/icon-arrow-2-left.tsx` | `libs/shared-components/src/assets/icons/icon-arrow-2-left.tsx` |
| `src/ui/assets/icons/icon-arrow-2-up.tsx` | `libs/shared-components/src/assets/icons/icon-arrow-2-up.tsx` |
| `src/ui/assets/icons/icon-arrow-down.tsx` | `libs/shared-components/src/assets/icons/icon-arrow-down.tsx` |
| `src/ui/assets/icons/icon-arrow-left.tsx` | `libs/shared-components/src/assets/icons/icon-arrow-left.tsx` |
| `src/ui/assets/icons/icon-arrow-up.tsx` | `libs/shared-components/src/assets/icons/icon-arrow-up.tsx` |
| `src/ui/assets/icons/icon-calendar.tsx` | `libs/shared-components/src/assets/icons/icon-calendar.tsx` |
| `src/ui/assets/icons/icon-chat.tsx` | `libs/shared-components/src/assets/icons/icon-chat.tsx` |
| `src/ui/assets/icons/icon-circle.tsx` | `libs/shared-components/src/assets/icons/icon-circle.tsx` |
| `src/ui/assets/icons/icon-close.tsx` | `libs/shared-components/src/assets/icons/icon-close.tsx` |
| `src/ui/assets/icons/icon-comment-filled.tsx` | `libs/shared-components/src/assets/icons/icon-comment-filled.tsx` |
| `src/ui/assets/icons/icon-comment.tsx` | `libs/shared-components/src/assets/icons/icon-comment.tsx` |
| `src/ui/assets/icons/icon-copy.tsx` | `libs/shared-components/src/assets/icons/icon-copy.tsx` |
| `src/ui/assets/icons/icon-delete.tsx` | `libs/shared-components/src/assets/icons/icon-delete.tsx` |
| `src/ui/assets/icons/icon-down-circle.tsx` | `libs/shared-components/src/assets/icons/icon-down-circle.tsx` |
| `src/ui/assets/icons/icon-edit.tsx` | `libs/shared-components/src/assets/icons/icon-edit.tsx` |
| `src/ui/assets/icons/icon-exclamation.tsx` | `libs/shared-components/src/assets/icons/icon-exclamation.tsx` |
| `src/ui/assets/icons/icon-fire.tsx` | `libs/shared-components/src/assets/icons/icon-fire.tsx` |
| `src/ui/assets/icons/icon-info.tsx` | `libs/shared-components/src/assets/icons/icon-info.tsx` |
| `src/ui/assets/icons/icon-menu.tsx` | `libs/shared-components/src/assets/icons/icon-menu.tsx` |
| `src/ui/assets/icons/icon-plus.tsx` | `libs/shared-components/src/assets/icons/icon-plus.tsx` |
| `src/ui/assets/icons/icon-question.tsx` | `libs/shared-components/src/assets/icons/icon-question.tsx` |
| `src/ui/assets/icons/icon-retweet.tsx` | `libs/shared-components/src/assets/icons/icon-retweet.tsx` |
| `src/ui/assets/icons/icon-search.tsx` | `libs/shared-components/src/assets/icons/icon-search.tsx` |
| `src/ui/assets/icons/icon-sort-less-to-more.tsx` | `libs/shared-components/src/assets/icons/icon-sort-less-to-more.tsx` |
| `src/ui/assets/icons/icon-sort-more-to-less.tsx` | `libs/shared-components/src/assets/icons/icon-sort-more-to-less.tsx` |
| `src/ui/assets/icons/icon-task.tsx` | `libs/shared-components/src/assets/icons/icon-task.tsx` |
| `src/ui/assets/icons/icon-up-circle.tsx` | `libs/shared-components/src/assets/icons/icon-up-circle.tsx` |
| `src/ui/assets/icons/icon-update.tsx` | `libs/shared-components/src/assets/icons/icon-update.tsx` |
| `src/ui/assets/icons/icon-upload.tsx` | `libs/shared-components/src/assets/icons/icon-upload.tsx` |
| `public/favicon.ico`, `public/favicon-32x32.png`, `public/apple-touch-icon.png` | `apps/dealmate/public/` (same names) |
| `src/ui/header-actions/header-actions.module.css` | `apps/dealmate/components/selection/headers/header-actions.module.css` |
| `src/ui/assets/images/logo-mark.png` | `apps/dealmate/public/android-chrome-192x192.png` |
| `src/ui/confirmation-modal/confirmation-modal.tsx`, `index.ts` | `libs/shared-components/src/lib/confirmation-modal/` |
| `src/ui/table/row-actions.tsx`, `row-actions.module.css` | `libs/shared-components/src/lib/table/components/actions/actions.tsx`, `actions.module.css` (reduced) |
| `src/ui/assets/icons/index.tsx` | `libs/shared-components/src/assets/icons/index.tsx` |
| `src/ui/badge/badge-color.ts` | `libs/shared-components/src/lib/badge/badge-color.ts` |
| `src/ui/badge/badge.module.css` | `libs/shared-components/src/lib/badge/badge.module.css` |
| `src/ui/badge/badge.tsx` | `libs/shared-components/src/lib/badge/badge.tsx` |
| `src/ui/badge/index.ts` | `libs/shared-components/src/lib/badge/index.ts` |
| `src/ui/button/button-kind.ts` | `libs/shared-components/src/lib/button/button-kind.ts` |
| `src/ui/button/button.module.css` | `libs/shared-components/src/lib/button/button.module.css` |
| `src/ui/button/button.tsx` | `libs/shared-components/src/lib/button/button.tsx` |
| `src/ui/button/index.ts` | `libs/shared-components/src/lib/button/index.ts` |
| `src/ui/checkbox/checkbox.module.css` | `libs/shared-components/src/lib/checkbox/checkbox.module.css` |
| `src/ui/checkbox/checkbox.tsx` | `libs/shared-components/src/lib/checkbox/checkbox.tsx` |
| `src/ui/checkbox/index.ts` | `libs/shared-components/src/lib/checkbox/index.ts` |
| `src/ui/date-picker-input/date-picker-input.module.css` | `libs/shared-components/src/lib/date-picker-input/date-picker-input.module.css` |
| `src/ui/date-picker-input/date-picker-input.tsx` | `libs/shared-components/src/lib/date-picker-input/date-picker-input.tsx` |
| `src/ui/date-picker-input/index.ts` | `libs/shared-components/src/lib/date-picker-input/index.ts` |
| `src/ui/dropzone/dropzone.module.css` | `libs/shared-components/src/lib/dropzone/dropzone.module.css` |
| `src/ui/dropzone/dropzone.tsx` | `libs/shared-components/src/lib/dropzone/dropzone.tsx` |
| `src/ui/dropzone/index.ts` | `libs/shared-components/src/lib/dropzone/index.ts` |
| `src/ui/hint/hint.tsx` | `libs/shared-components/src/lib/hint/hint.tsx` |
| `src/ui/hint/index.ts` | `libs/shared-components/src/lib/hint/index.ts` |
| `src/ui/icon-button/icon-button-kind.ts` | `libs/shared-components/src/lib/icon-button/icon-button-kind.ts` |
| `src/ui/icon-button/icon-button.module.css` | `libs/shared-components/src/lib/icon-button/icon-button.module.css` |
| `src/ui/icon-button/icon-button.tsx` | `libs/shared-components/src/lib/icon-button/icon-button.tsx` |
| `src/ui/icon-button/index.ts` | `libs/shared-components/src/lib/icon-button/index.ts` |
| `src/ui/input/field-size.ts` | `libs/shared-components/src/lib/input/field-size.ts` |
| `src/ui/input/field.module.css` | `libs/shared-components/src/lib/input/field.module.css` |
| `src/ui/input/index.ts` | `libs/shared-components/src/lib/input/index.ts` |
| `src/ui/input/input.module.css` | `libs/shared-components/src/lib/input/input.module.css` |
| `src/ui/input/input.tsx` | `libs/shared-components/src/lib/input/input.tsx` |
| `src/ui/loader/index.ts` | `libs/shared-components/src/lib/loader/index.ts` |
| `src/ui/loader/loader.module.css` | `libs/shared-components/src/lib/loader/loader.module.css` |
| `src/ui/loader/loader.tsx` | `libs/shared-components/src/lib/loader/loader.tsx` |
| `src/ui/modal/index.ts` | `libs/shared-components/src/lib/modal/index.ts` |
| `src/ui/modal/modal.module.css` | `libs/shared-components/src/lib/modal/modal.module.css` |
| `src/ui/modal/modal.tsx` | `libs/shared-components/src/lib/modal/modal.tsx` |
| `src/ui/multi-select-checkbox/index.ts` | `libs/shared-components/src/lib/multi-select-checkbox/index.ts` |
| `src/ui/multi-select-checkbox/multi-select-checkbox.module.css` | `libs/shared-components/src/lib/multi-select-checkbox/multi-select-checkbox.module.css` |
| `src/ui/multi-select-checkbox/multi-select-checkbox.tsx` | `libs/shared-components/src/lib/multi-select-checkbox/multi-select-checkbox.tsx` |
| `src/ui/notification/index.ts` | `libs/shared-components/src/lib/notification/index.ts` |
| `src/ui/notification/notification.module.css` | `libs/shared-components/src/lib/notification/notification.module.css` |
| `src/ui/notification/notification.tsx` | `libs/shared-components/src/lib/notification/notification.tsx` |
| `src/ui/notification/useNotifications.tsx` | `libs/shared-components/src/lib/notification/useNotifications.tsx` |
| `src/ui/number-input/index.ts` | `libs/shared-components/src/lib/number-input/index.ts` |
| `src/ui/number-input/number-input.module.css` | `libs/shared-components/src/lib/number-input/number-input.module.css` |
| `src/ui/number-input/number-input.tsx` | `libs/shared-components/src/lib/number-input/number-input.tsx` |
| `src/ui/popover/index.ts` | `libs/shared-components/src/lib/popover/index.ts` |
| `src/ui/popover/popover.module.css` | `libs/shared-components/src/lib/popover/popover.module.css` |
| `src/ui/popover/popover.tsx` | `libs/shared-components/src/lib/popover/popover.tsx` |
| `src/ui/segmented-control/segmented-control.module.css` | `libs/shared-components/src/lib/segmented-control/segmented-control.module.css` |
| `src/ui/segmented-control/segmented-control.tsx` | `libs/shared-components/src/lib/segmented-control/segmented-control.tsx` |
| `src/ui/select/index.ts` | `libs/shared-components/src/lib/select/index.ts` |
| `src/ui/select/select.module.css` | `libs/shared-components/src/lib/select/select.module.css` |
| `src/ui/select/select.tsx` | `libs/shared-components/src/lib/select/select.tsx` |
| `src/ui/skeleton/index.ts` | `libs/shared-components/src/lib/skeleton/index.ts` |
| `src/ui/skeleton/skeleton.module.css` | `libs/shared-components/src/lib/skeleton/skeleton.module.css` |
| `src/ui/skeleton/skeleton.tsx` | `libs/shared-components/src/lib/skeleton/skeleton.tsx` |
| `src/ui/smart-link/index.ts` | `libs/shared-components/src/lib/smart-link/index.ts` |
| `src/ui/smart-link/smart-link.tsx` | `libs/shared-components/src/lib/smart-link/smart-link.tsx` |
| `src/ui/table/InputCell.tsx` | `libs/shared-components/src/lib/table/components/cell/edit-cells/InputCell.tsx` |
| `src/ui/table/cell.module.css` | `libs/shared-components/src/lib/table/components/cell/cell.module.css` |
| `src/ui/table/deadline-priority-cells.tsx` | `libs/shared-components/src/lib/table/components/cell/deadline-priority-cells.tsx` |
| `src/ui/table/header.module.css` | `libs/shared-components/src/lib/table/components/header/header.module.css` |
| `src/ui/table/index.ts` | `(new barrel)` |
| `src/ui/table/row.module.css` | `libs/shared-components/src/lib/table/components/row/row.module.css` |
| `src/ui/table/table.module.css` | `libs/shared-components/src/lib/table/table.module.css` |
| `src/ui/table/table.tsx` | `libs/shared-components/src/lib/table/table.tsx (re-implemented)` |
| `src/ui/table/useRowDnD.tsx` | `libs/shared-components/src/lib/table/components/row/useRowDnD.tsx` |
| `src/ui/tabs/index.ts` | `libs/shared-components/src/lib/tabs/index.ts` |
| `src/ui/tabs/tabs.module.css` | `libs/shared-components/src/lib/tabs/tabs.module.css` |
| `src/ui/tabs/tabs.tsx` | `libs/shared-components/src/lib/tabs/tabs.tsx` |
| `src/ui/text/index.ts` | `libs/shared-components/src/lib/text/index.ts` |
| `src/ui/text/text.module.css` | `libs/shared-components/src/lib/text/text.module.css` |
| `src/ui/text/text.tsx` | `libs/shared-components/src/lib/text/text.tsx` |
| `src/ui/text-area/index.ts` | `libs/shared-components/src/lib/text-area/index.ts` |
| `src/ui/text-area/text-area.module.css` | `libs/shared-components/src/lib/text-area/text-area.module.css` |
| `src/ui/text-area/text-area.tsx` | `libs/shared-components/src/lib/text-area/text-area.tsx` |
| `src/ui/text-link/index.ts` | `libs/shared-components/src/lib/text-link/index.ts` |
| `src/ui/text-link/text-link.module.css` | `libs/shared-components/src/lib/text-link/text-link.module.css` |
| `src/ui/text-link/text-link.tsx` | `libs/shared-components/src/lib/text-link/text-link.tsx` |
| `src/ui/theme-provider/cssVariableResolver.ts` | `libs/shared-components/src/lib/theme-provider/cssVariableResolver.ts` |
| `src/ui/theme-provider/global.css` | `libs/shared-components/src/lib/theme-provider/global.css` |
| `src/ui/theme-provider/index.ts` | `libs/shared-components/src/lib/theme-provider/index.ts` |
| `src/ui/theme-provider/theme-provider.tsx` | `libs/shared-components/src/lib/theme-provider/theme-provider.tsx` |
| `src/ui/theme-provider/theme.ts` | `libs/shared-components/src/lib/theme-provider/theme.ts` |
| `src/ui/theme-provider/tokens.ts` | `libs/shared-components/src/lib/theme-provider/tokens.ts` |
| `src/ui/title/index.ts` | `libs/shared-components/src/lib/title/index.ts` |
| `src/ui/title/title.tsx` | `libs/shared-components/src/lib/title/title.tsx` |
| `src/ui/tooltip/index.ts` | `libs/shared-components/src/lib/tooltip/index.ts` |
| `src/ui/tooltip/tooltip.module.css` | `libs/shared-components/src/lib/tooltip/tooltip.module.css` |
| `src/ui/tooltip/tooltip.tsx` | `libs/shared-components/src/lib/tooltip/tooltip.tsx` |
| `src/ui/common-layout/common-layout.tsx` | `libs/shared-components/src/lib/common-layout/common-layout.tsx` |
| `src/ui/common-layout/common-layout.module.css` | `libs/shared-components/src/lib/common-layout/common-layout.module.css` |
| `src/ui/common-layout/index.ts` | `libs/shared-components/src/lib/common-layout/index.ts` (+ exports) |
| `src/ui/common-layout/sidebar/sidebar.tsx` | `libs/shared-components/src/lib/common-layout/sidebar/sidebar.tsx` |
| `src/ui/common-layout/sidebar/sidebar.module.css` | `libs/shared-components/src/lib/common-layout/sidebar/sidebar.module.css` |
| `src/ui/common-layout/sidebar/sidebar-child-link.tsx` | `libs/shared-components/src/lib/common-layout/sidebar/sidebar-child-link.tsx` |
| `src/ui/common-layout/sidebar/sidebar-flyout.tsx` | `libs/shared-components/src/lib/common-layout/sidebar/sidebar-flyout.tsx` |
| `src/ui/common-layout/context-row/context-row.tsx` | `libs/shared-components/src/lib/common-layout/context-row/context-row.tsx` |
| `src/ui/common-layout/context-row/context-row.module.css` | `libs/shared-components/src/lib/common-layout/context-row/context-row.module.css` |
| `src/ui/common-layout/context-title.tsx` | `apps/dealmate/components/layout/context-title.tsx` |
| `src/ui/common-layout/context-title.module.css` | `apps/dealmate/components/layout/layout.module.css` (context-title block) |
| `src/ui/common-layout/sections.ts` | `(new; replaces libs/utilities app-sections.ts, sidebar-model.ts)` |
| `src/ui/common-layout/scroll-body.tsx` | `(new)` |
| `src/ui/assets/icons/logo.tsx` | `libs/shared-components/src/assets/icons/logo.tsx` |
| `src/ui/assets/images/logo.png`, `logo@2x.png` | `libs/shared-components/src/assets/images/` |
| `src/ui/utils/fileSize.ts` | `libs/utilities/src/common/fileSize.ts` |
| `src/ui/assets/icons/icon-download.tsx` | (new, not in Dealmate; see Deviations) |
| `src/ui/document-viewer/document-viewer.tsx`, `.module.css`, `index.ts` | `libs/shared-components/src/lib/document-viewer/*` (see Deviations) |
| `src/ui/pdf-document/pdf-document.tsx`, `.module.css`, `index.ts` | `libs/shared-components/src/lib/pdf-document/*` |
| `src/ui/utils/useZoomMemory.ts` | `libs/utilities/src/hooks/useZoomMemory.ts` |
| `src/ui/utils/search.ts` | `libs/utilities/src/common/rule-match-search.ts` (three helpers) |
| `src/ui/list-header/list-header.tsx`, `count-title.tsx`, `plural.ts` | `apps/dealmate/components/layout/{list-header,count-title,plural}.ts(x)` |
| `src/ui/list-header/list-header.module.css` | `apps/dealmate/components/layout/layout.module.css` (listHeader, titleGroup, titleCount, listTitle, spacer) |
| `src/ui/reset-filters-button/reset-filters-button.tsx` | `libs/shared-components/src/lib/reset-filters-button/reset-filters-button.tsx` (props changed) |
| `src/features/list/ListFilters.tsx`, `list-filters.module.css` | `apps/dealmate/components/table-filter/table-filter.{tsx,module.css}` (pattern; adapted) |
| `src/features/list/AddRequestModal.tsx` | `libs/shared-components/src/lib/selection-add-modal/selection-add-modal.{tsx,module.css}` (shell and grid; adapted) |
