# Task 7 report: tender card

Status: DONE_WITH_CONCERNS

Commits: header/panel/modal (+ru strings, makeDetail factory), tabs (overview/analysis/files), page + comments + page tests.

TDD: tests written first; first run RED (modules `./AnalysisTab`, `@/pages/tenders/[id]` not found, 2 suites failed, 0 tests). Then GREEN after implementation (two test-side fixes: note text matched by regex, history length accounts for the fixture entry).
Final: `pnpm test -- --maxWorkers=2` 22 suites / 174 tests pass; `pnpm tsc --noEmit` clean. No build, server or browser.

Covered: unknown id, loading, error+retry, header/back link, Идём with required reason (blank = disabled) -> quote_ready (tnd-10 with a saved draft), tnd-12 without draft stays review, Нет -> declined, Позже without dialog, status select limited to allowedNextStatuses, `<b>x</b>` as text, 25 rows in items-scroll, all listings as links (javascript: URL not a link), analysis marks for 4 admission + 5 score conditions, payment/contract/quotePrep/delivery/validity, quote-draft stub.

Concerns:
- "разобрано" mark: the model has no per-file parsed flag; shown for every file (comment in FilesTab). Needs a backend field for the data contract.
- Позже records a decision with an empty reason and no dialog (brief requires a reason only for Идём/Нет).
- Status select is a native select with a disabled placeholder "Сменить статус…", current status is shown in the header tag.
- Fixtures contain no review tender with quoteDraft; the test saves one via the mock store (saveDetail).
- Tests print benign act()/expected-error console noise.

## Fix round 1
- I1: `FileRefSchema.parsed?: boolean` added (comment: set by the backend when the document text was extracted). "разобрано" shows only when `parsed === true`. Fixtures: `parsed: true` on one file each in tnd-09, tnd-10, tnd-11 (mock records; real records untouched), other files stay unmarked. Tests: shown for a parsed file, absent for an unparsed one.
- I2: glyphs are `aria-hidden`; each verdict has VisuallyHidden text from `ru.card.analysis.verdict` (да / нет / неизвестно). Test reads that text per row.
- I3: decided and commented at `DecisionSchema`: `reason` is REQUIRED for go/no (UI enforces) and OPTIONAL (empty string allowed) for later. "Позже" test now asserts stored decision `{value:'later', reason:''}` and the history grew by one.
- M6: "КБ" moved to `ru.card.files.sizeKb`, tested.
RED first (2 tests failed), then GREEN: 22 suites / 175 tests, tsc clean.
