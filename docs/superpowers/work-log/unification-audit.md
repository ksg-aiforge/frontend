# Unification audit (round 5)

Owner: check fonts, paddings, icons, tables, headings, subheadings, texts, descriptions, tooltips on all pages; everything uniform, Dealmate's styles and components, nothing invented.
Method: computed styles dumped in the Node 18 production build at 1440x900 (every text node grouped by family / size / weight / colour on `/tenders`, `/tenders/[id]` with the three tabs, the add-request modal, the comments drawer), compared with the Dealmate sources and tokens (`libs/shared-components`, `apps/dealmate`), plus a static sweep of every feature CSS module and TSX for literals and inline styles.

## Role scale

One definition per role: `src/ui/text/roles.module.css` (new, built only from Dealmate tokens). Feature CSS uses `composes`.

| Role | Dealmate source | Value | Used by |
|---|---|---|---|
| Page title | `list-header` `.listTitle` | 24 / 1.1 / 600, Onest | list header (ported, unchanged) |
| Overlay title | `modal.module.css` `.title` | 21 / 1.2 / 600 | modals, comments drawer |
| Block title | theme heading h6 | 14.5 / 20 / 600 | card block headings, КП toolbar |
| Key figure | theme heading h4 | 20 / 24 / 600, tabular | НМЦ in the card |
| Value / running text | theme `fontSizes.m`, `.cell` | 13.5 / 1.4 / 400, ink-9 | card values, feed text, status, table cells |
| Value, strong | `.cell[data-variant='number']` | 13.5 / 600 | list number, vendor, «Итог» |
| Field label (read-only) | Dealmate field label 12/500/ink-4, strengthened | 12 / 600, ink-5 | card labels, feed author |
| Field label (input) | `field.module.css` `.label` | 12 / 500, ink-4 (12.5 for lg fields) | filters, КП terms, modal fields (ported) |
| Caption | `label-variant.ts` caption 11 px | 11 / 1.3 / 400, ink-3 | card captions, deadline «N дн.», feed date and «изменено» |
| Table header | `header.module.css` | 11.5-12 / 500, upper, ink-3 | list and КП (ported) |
| Table cell | `cell.module.css` `.cell` | 13.5, ink-9; second line 13.5 ink-4 or the caption | list, КП |
| Chip / tag | `cell.module.css` `.priority` | 12 / 400, pad 1x8, radius 6 | score, vendor, «нет НМЦ», «?» |
| Link | `text-link.module.css` | default size 13.5, ink-9, underline accent-5 1px, offset 4px | «Оригинал на площадке», «Изменить», «Удалить», «Сбросить фильтры» |
| Button text | `button.module.css` | 13.5 / 600 (grey kind 500) | ported Button |
| Tooltip | `tooltip.module.css` | 12 / ink-9 bg, radius 8, pad 6x10, no arrow, no delay, no fade | every tooltip |
| State (loading / empty / error) | table `.emptyState` | 13.5, ink-4, centred, padding 48 | list error, card states, docs empty, comments |
| Icons | tabler | in button 14 / 2 (+, download) or 16 / 1.8; marks and arrows 16 / 1.8; tooltip line 14 / 1.8; nav 18 / 1.5 (shell, ported) | all |
| Mono (JetBrains Mono) | `.ctxValue`, `Badge` | only the card number and badges | unchanged |

## Deviations found and fixed

| # | Where | Before | After |
|---|---|---|---|
| 1 | Card Обзор: label vs caption | label 12/500 ink-4, caption 12/400 ink-3 (looked the same) | label 12/600 ink-5, caption 11/400 ink-3 |
| 2 | Card block titles, КП toolbar title, drawer | 15/600 (card, КП), 18 (drawer, Mantine `lg`) | h6 14.5/600; drawer title is the modal title 21/600 |
| 3 | Card key figure, vendor, «Итог» | 22/600, 14/500, 14/600 | h4 20/24, 13.5/600, 13.5/600 |
| 4 | List cells | number 13/600, deadline date 13, title link 12 ink-4, status text 13 ink-5, customer 13.5 | one size 13.5: number 600, date 400, title link 13.5 ink-4, status 13.5 ink-9 |
| 5 | Deadline colours | hard-coded `#d03b3b/#d5832a/#3f9a5f` twice (card caption and list) | one place (`cell.module.css` `.dateDay[data-tone]`), the card uses the same class |
| 6 | Tags: «нет НМЦ», «?», vendor | three copies of the tag shape (`.noNmc`, `.unverified`, `.vendorTag`) | the ported `.priority` tag (`medium` for warn colours) |
| 7 | Score tooltip | `✓ ✗ ?` characters, hard-coded green/red/amber on the dark tooltip, native `title` | tabler Check / X / QuestionMark 14/1.8 (the same icons as the card), `aria-label` |
| 8 | Tooltips | arrow in 3 places, default fade 100-200 ms, `Hint` fade 200, CELL props in others, native `title` on «Выбран: файл» | no arrow, no delay, no fade everywhere (wrapper default + `CELL_TOOLTIP_PROPS`); the file hint is a Tooltip |
| 9 | Feed | text 14, meta 12 (Mantine `sm`/`xs`, not Dealmate), italic «изменено» | text 13.5, date and «изменено» caption 11, author label, no italic |
| 10 | Links | «Оригинал на площадке», «Изменить», «Удалить» 12 px; «Сбросить фильтры» 13.5 | all TextLink at the default 13.5 |
| 11 | States | card: inline-styled 16 px text; comments 14 px grey, «Загрузка» vs «Загрузка…»; list error own box; Mantine red `Alert` for failed sources | one `.state` role, one wording «Загрузка…», warn tag colours for the strip |
| 12 | КП term labels | `labelVariant="caption"` (11/400) while filters and the add modal use the default (12/500) | default label |
| 13 | КП delete row button | `kind="glassy"`, no hint | `kind="danger"` + `Hint`, as the list rows |
| 14 | Card status select | `size="sm"` plus inline height / font / padding overrides | `size="xs"` (36 / 13.5), no overrides |
| 15 | Date picker placeholder | Mantine grey `rgb(173,181,189)` | Dealmate placeholder `rgb(169,171,162)` (`--mantine-color-placeholder`) |
| 16 | Icons | criteria 16/2, chip arrow 16/1.6, send 18/2, export 14/1.5 beside plus 14/2 | 16/1.8, 16/1.8, 16/1.8, 14/2 |
| 17 | Inline styles | `DeadlineCell` ellipsis, card `centered` | classes |
| 18 | Updated stamp in the list header | 13 ink-3 | 13 ink-4 (Dealmate `.ctxMeta`) |

Unused custom CSS: a scan of every feature and AI-Forge-added module found no unused class; the unused classes left are Dealmate's own (table editing, pin, resizer), kept verbatim.

## Left different on purpose

- Read-only field labels (12/600 ink-5) are stronger than input labels (12/500 ink-4): the owner asked for emphasised labels in the card, input labels are the ported atoms and sit above a field box that already gives the hierarchy.
- Modal field labels are 12.5 px (lg fields) against 12 px in filters and the КП terms: Dealmate's field-size scale, ported.
- Add-request modal: the date field is `size="sm"` with a 42 px override so the calendar stays regular; Mantine offers no separate calendar size.
- Comment-count digit in the list (12 px, 12/1) and the chips: the chip role is 12, not the caption.
- Table headers 11.5-12 uppercase and the ctxLabel 12.5: Dealmate values, ported.
- `Pagination` is Mantine's (Dealmate has none); the auth stub page uses an inline layout style (not a Dealmate page).
- Tooltips of ported places (sidebar, `Hint` in inputs) now also have no fade: a deliberate change of the ported wrapper, listed in `PORTED.md`.
