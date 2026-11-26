# Task 6 report: tender list page

Status: DONE_WITH_CONCERNS

Commits: components; CSV; table; page (filters, counters, tabs, pagination, buttons).
Tests: `pnpm test -- --maxWorkers=2` 20 suites / 147 tests green; `pnpm tsc --noEmit` clean.
RED evidence: csv, TenderTable and list-page tests were run before implementation (module not found / 7 failed). Component tests (src/components) were written together with the components (no separate RED run).

Built: PriorityTag (score N/5, tooltip with 5 conditions + explanation), DeadlineCell (МСК, N дн. / −N дн. / N ч when burning, urgency colors, mayExtend note), NmcCell, SourceBadge, StatusTag; features/list: TenderTable (TanStack, manual sort, aria-sort), FilterBar, Counters (quick filters toggle), csv.ts (toCsv + downloadCsv with BOM); page with tabs Допущены/На проверке/Исключены, pagination (50), CSV and reset buttons. Labels in src/i18n/ru.ts. Page tests in src/test/list-page.test.tsx; smoke test mocks next/router.

Concerns / deviations:
- csv is csv.ts (no JSX), not csv.tsx.
- "Only eligible" and "priority" filters omitted: tabs cover admission; Filters has no score filter (YAGNI).
- Date range uses native type=date inputs; MultiSelect pills may wrap the filter bar when many values are selected (not checked visually, no browser this task).
- CSV exports the currently loaded page (<=50 rows), not all pages.
- Sort header cycle: first direction (desc for score/nmc, asc otherwise), opposite, then default queue.
- Tooltip act() warnings in test console (benign).

## Fix round 1
- I1: TenderTable `state` prop (loading/error/ready); page derives it from the query. Loader with `ru.list.loading`, error with retry button, empty message only when ready and zero rows. Tests: table and page (loading, error + retry).
- I2: `fetchAllCsv(query)` fetches the current tab+filters+sort with pageSize 10000; the button uses it. Test: page size 5 yields total+1 CSV lines. The earlier "current page only" concern is resolved.
- I3: rows `tabIndex=0`, focus-visible outline, Enter/Space open (only when the row itself is the target); sortable headers contain real buttons; priority and НМЦ "?" tooltip triggers are focusable and open on focus. Keyboard tests added for row, sort header, tooltip, link Enter.
- RED run: 14 failures before the fix; after: 155 tests green, tsc clean.

## Fix round 2 (1440 px layout)
- Width constants in one place: src/features/list/layout.ts (CONTENT_WIDTH 1408, COLUMN_WIDTHS, TITLE_MIN_WIDTH, FILTER_WIDTHS, FILTER_GAP); guard test layout.test.ts (columns + title min <= 1408; filters + gaps <= 1408). Run first without layout.ts (RED), then green.
- Fixed columns sum 1078; the title column takes the rest (>= 330 at 1408, fixed table layout, width 100%). Header cells and Риски/Рекомендация/Заказчик truncate with title tooltips; deadline date line uses the xs font with a title.
- Filter bar controls use the constants (search flex-grows from 220, others fixed 100-128), min total 1036 + 56 gaps. The page container got min-width 0 so the table no longer stretches it (the likely cause of the filter bar overflowing).
- Not measured in a browser (no dev server per instruction); please re-measure scrollWidth at 1440. 184 tests green, tsc clean.
