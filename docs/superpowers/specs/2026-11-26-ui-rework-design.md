# Design: interface rework on the Dealmate base (round 2)

Status: approved by the owner as a written ТЗ ("Доработка интерфейса softline.ksg.rocks", 2026-11-26,
with a hand sketch of the card and the Softline КП template). This document restates it as
requirements and records the calls made while reading Dealmate. Round 1 design:
`2026-11-26-tender-list-and-card-design.md` (data model, scoring, mock layer stay as they are).

## Intent and why

After the hackathon this product is moved into Dealmate. Everything visual and structural must
therefore be Dealmate's own: components, CSS modules, tokens, icons, buttons, layout. We do not
invent a design. Where Dealmate has a component, we copy it into this repository unchanged in
behaviour (adjusting only imports) and commit it separately with the prefix `ported from Dealmate:`.
Source: `/Users/gaidar/myai/Dealmate/application-ui-compact`, shared components in
`libs/shared-components/src/lib`, app in `apps/dealmate`. A working inventory is in
`docs/superpowers/work-log/dealmate-inventory.md`.

## Non-goals

Real backend calls, real КП generation (LLM), real file upload, creating new list rows from the
"Add request" form, admin pages, authentication. All of it is mock.

## Requirements (from the ТЗ)

### List page "Заявки"

- R1. Compact top: the old stack (demo banner, header, counters, tabs, filters) took over a third of
  a 13" screen. Result: one 56 px header row (title with count, "Обновлено ДД.ММ.ГГГГ, ЧЧ:ММ МСК" on the
  header level, buttons on the right), one filter row, then the table. No demo banner, no "демо" labels.
- R2. Remove the counters ("Новые сегодня", "Горит ≤ 24 ч", "КП на финальной проверке") and the tabs
  (Допущены / На проверке / Исключены). Filter goes right under the header.
- R3. Shell as in Dealmate: collapsible left sidebar (logo, "Свернуть", items, "Выйти"), same
  collapse logic. Menu items for now: "Заявки" and "Выйти"; the structure must accept more (admin
  section with children later), so the menu is data-driven like Dealmate's `app-sections`.
- R4. Search and filters as in Dealmate (`TableFilter`, `Select`/`MultiSelectCheckbox` with the "Все"
  variant, `DatePickerInput` range). Reuse, do not rewrite.
- R5. Table columns, in this order: Оценка (a single digit, "3", not "3/5"; replaces Приоритет) ·
  Номер и название (no "демо" labels) · Вендор · Заказчик · Площадка · Срок подачи · НМЦ · Предложение
  (the price we offer; empty until the КП has been saved) · Статус (status dropdown, editable, with a
  comment icon and the comment count next to it). The "Рекомендация" and "Риски" columns are removed.
- R6. Comments icon (Dealmate's `icon-comment`) with the count. Click opens a right sidebar with the
  comment list (scroll) that slides in; closes on a second click on the icon, on a click outside, or on
  a cross inside the sidebar. Dealmate has no such sidebar: it is built from Dealmate tokens and
  atoms (IconButton, field, shadow, radius).
- R7. "Добавить заявку" button in the header, green primary like Dealmate; opens a Dealmate-style
  modal with fields: URL of the listing page (full width) · Номер и название · Вендор · Заказчик ·
  Срок подачи · file upload with drag-and-drop. "Сохранить" closes the modal; it does not create a row.
- R8. "Экспорт данных" button left of "Добавить заявку", with a minimal download icon before the text.
  Exports exactly what is shown on the page (current filters and sort, visible columns) to `.xlsx`.

### Tender card

- R9. Same styles as Dealmate, structure like Dealmate's request card (see the hand sketch).
  - Header (Dealmate `ContextRow`): "К списку заявок" pill, "Номер …", link "Оригинал на площадке",
    and at the right edge the status dropdown.
  - Below the header the page splits in two halves (as Dealmate's document + positions card):
    left = Обзор / Документы / Комментарии N; right = Коммерческое предложение.
  - A tab/toolbar strip under the header is split in the same two halves; Dealmate has no right strip,
    we do (it carries the КП title, "обновить", and the pdf / docx buttons).
- R10. Обзор: one screen, no scrolling on a laptop. Left half: tender information (sub-title =
  procurement name). Right half: analytics (sub-title "Анализ" with the score 0–5 beside it). The
  separate "Анализ" tab is removed.
- R11. Документы: a real document preview as in Dealmate's `DocumentViewer`. Difference: Dealmate has a
  top and a bottom toolbar, we keep only the bottom one: document select, zoom (−/+), replace file,
  download file.
- R12. Комментарии: the tab shows the count; a fixed input field with a send button at the bottom, a
  scrollable message area above, oldest first, like a messenger.
- R13. Коммерческое предложение (right half), per the template "Шаблон коммерческого предложения
  софтлайн":
  - strip: title, "Обновить" (resets the table to what the system proposed), pdf and docx buttons
    (generate the КП on click; inactive until the КП has been saved);
  - table (Dealmate "Спецификации" table as base: styles, editing, drag-and-drop): Артикул · Наименование ·
    Кол-во · Цена, руб · Сумма, руб · В т.ч. НДС, руб · totals row. Editable: article, quantity,
    price. Not editable: name, sum, VAT. Choosing an article fills the name and the price. Rows can
    be added and reordered (drag-and-drop);
  - below: "Условия оплаты" (dropdown: Предоплата / Постоплата), "Срок поставки" (date picker; prefilled
    from the tender where known), "Срок действия КП до" (date picker);
  - "Сохранить" is inactive until the table and all three fields are filled. On click it is replaced by a
    preloader "Генерируем коммерческое предложение", then by "Коммерческое предложение сохранено",
    after which pdf and docx become active. Any later change brings "Сохранить" back; until the new КП is
    saved the download buttons of the previous one stay active.

## Calls made by the author (the owner may override)

1. **Admission without tabs.** Dropping the tabs must not lose the admitted / review / excluded split.
   It becomes one more filter "Допуск" (Все / Допущены / На проверке / Исключены) in the Dealmate filter
   row; default "Все". Excluded tenders therefore show in the list unless filtered.
2. **"Сбросить демо-данные"** leaves the visible UI (it is demo clutter). Reset stays available via the
   URL query `?reset=1`.
3. **Sorting.** The default order stays the backend's queue order (score, then submit-time tiers…), as before.
4. **Libraries.** Dealmate has no xlsx, date-picker or dnd-kit packages: dates = `@mantine/dates`,
   row drag-and-drop = `react-dnd` + HTML5 backend (as Dealmate), PDF preview = `react-pdf` (as Dealmate).
   xlsx export is not in Dealmate (its BFF generates it); client-side we use `write-excel-file`.
   КП files are generated on the client: `.pdf` with `pdf-lib`, `.docx` with `docx`.
5. **Mock documents.** Tender files shown in the preview are real PDF fixtures generated by a script
   (`scripts/make-mock-docs.ts`) from the tender text, served from `public/mock-docs/`. A tender with a
   `.docx`/`.xlsx` document shows a PDF rendition in the mock.
6. **Catalogue.** The article field offers a small mock Softline catalogue (name, price) so that
   "choosing an article fills the name and price" can be shown.
7. **Score.** Shown as a digit 0–5 (the robot spec's scale; the ТЗ says 1–5, 0 is a valid result).
8. **Backend contract.** The new screens add needs: КП (rows, terms, saved state), comments count,
   catalogue, file download URLs. They go to `docs/data-contract.md` (section 11) for Sasha.

## Approach

Port first, then compose. One task ports the theme and all shared atoms and the table from Dealmate
(copy, fix imports, no redesign), later tasks build the screens only from those ported pieces.
Alternatives rejected: (a) restyle our own components to look like Dealmate — drifts, redone later;
(b) import Dealmate as a package — it is an Nx monorepo with private `@dealmate/*` aliases and
auto-deploys `main`.
