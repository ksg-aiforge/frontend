# Tender list and card — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A clickable prototype of the tender list and tender card on mock data, plus a data contract (schema, fixtures, document) for the backend developer.

**Architecture:** One Next.js pages-router app. Screens talk only to `src/api/` (TanStack Query over a typed `TenderApi`); it has a mock implementation (JSON fixtures + `localStorage`) and a switch for a future HTTP one. Types and the JSON Schema come from one zod schema. **The backend computes** score, factors, priority, recommendation and risks; the frontend only displays them. The mock adapter fakes that computation in `src/api/mock/enrich.ts` and nowhere else. Frontend-only rules (urgency, formatting, status transitions, counters over the mock list) live in `src/domain/`.

**Tech Stack:** Next.js 13.4.1 (pages router), React 18.2.0, Mantine ^8.3.9 (core, hooks, dates, notifications) with `postcss-preset-mantine` ^1.9.0 and CSS modules (as in Dealmate; no Emotion, no Storybook), @tanstack/react-query ^4.35.7, @tanstack/react-table ^8.11.7, zod + zod-to-json-schema, dayjs ^1.11.10, @tabler/icons-react ^2.32.0, pnpm 8.15.9, Jest (`next/jest`, jsdom) + Testing Library, `tsx` for scripts. UI strings in `src/i18n/ru.ts` (one language, no i18n library — our call, simpler than Dealmate's next-i18next).

**Spec:** `docs/superpowers/specs/2026-11-26-tender-list-and-card-design.md` (read it, including "Calls made by the author"). This plan overrides the spec where they differ: the spec's single `source` becomes `listings[]`, and the list/card objects are split (see Task 3).

## Global Constraints

- Code and comments in English; UI text in Russian.
- Deadlines rendered in Moscow time with "МСК"; stored as ISO UTC; if `deadlineTzVerified` is false the label reads "МСК (пояс не подтверждён)".
- НМЦ is `{ amountRub: number | null; state: 'known'|'absent'|'unverified'; vat: 'incl'|'excl'|'unknown' }`. A marketplace `0` is normalised to `state:'absent'` by the adapter; never render null/0-unknown as "0".
- Urgency: ≤ 24 h to deadline = `burning` (red), ≤ 4 days = `warning` (amber), past = `expired` (shown "−N дн.", N = ceil of days overdue).
- **Amendment A (robot spec, AID `knowledge/docs/procurement-robot-spec.md`, binding for scoring):** admission has four conditions (software subject, НМЦ ≤ 1 000 000 ₽ inclusive, simplified КП submission, open to non-SMB) with result `admitted | excluded | review`; the score is 0–5 = the number of `yes` among five conditions (prepayment, by invoice, no attached tech spec, time to submit, time to deliver), each `yes | no | unknown` with a reason; the manager queue is sorted by score descending (rules in Task 3b). The old 0–100 score, `scoreFactors` and the 70/40 thresholds are void. UI-only priority tag: score 4–5 high, 3 medium, 0–2 low, `pending` when score is null.
- Mock clock: `2026-12-02T09:00:00+03:00`; `?now=<ISO>` applied only after mount (server and first client render use the default, avoids hydration mismatch).
- "New today" = `publishedAt` on the same calendar date in Moscow time as the mock clock.
- Table rows 46 px, header 36 px, filter bar in one row at 1440 px.
- Vendors: closed list (Astra/Rusbitech, ContentAI, CryptoPro, Cyberprotect, Dr.Web, Kaspersky, Pro32, UserGate, Yandex, Basalt SPO, Positive Technologies, RedSoft) + "other".
- Hackathon log: commit per step group exactly as the tasks say, real timestamps, no history rewriting or squashing. Every fix after review is its own commit with an honest message. Dealmate-derived values only in commits prefixed `ported from Dealmate:`. Push only with the owner's approval.
- Resources: dev server and `pnpm build` only in Task 9, with `NODE_OPTIONS=--max-old-space-size=1024`; per-task checks are `pnpm tsc --noEmit` and `pnpm test -- --maxWorkers=2`; run `bash ~/.claude/memcheck.sh` before Task 9; one browser, closed right after.
- Models: Sonnet implements tasks; Haiku generates fixtures (Task 4 step 3); Opus does the final review.

## Review Focus

1. Marketplace НМЦ `0` or absent: becomes `absent`, shows "нет НМЦ", fails or is flagged on the НМЦ criterion, never "0 ₽" (Tasks 3, 5; Task 3 test).
2. Deadline in the past, exactly 24 h and exactly 4 days: correct level at the boundaries (Task 3 tests).
3. 500+ character title and 25+ items (real RTS examples): table truncates with tooltip, card shows all items in a scroll container (Tasks 6, 7).
4. Corrupt, missing or unavailable `localStorage`, and rendering without `window` (Task 4).
5. Invalid `?now=`; comment text with HTML shown as text; unknown card id; empty filter result (Tasks 4, 6, 7).

---

### Task 0: Isolated worktree

- [ ] **Step 1:** in `~/work/ai_forge-frontend` run `git worktree add ../ai_forge-frontend-ui -b feat/tender-ui main`. All later work and commands run in `../ai_forge-frontend-ui`; never switch the branch of the main checkout.

### Task 1: Scaffold the app

**Files:** Create `package.json`, `tsconfig.json`, `next.config.js`, `postcss.config.js`, `jest.config.js`, `jest.setup.ts`, `.gitignore`, `README.md`, `src/i18n/ru.ts`, `src/pages/_app.tsx`, `src/pages/index.tsx`, `src/pages/tenders/index.tsx` (empty page), `src/test/smoke.test.tsx`.

**Interfaces:** Produces `pnpm dev|build|test|tsc`; `/` redirects to `/tenders`; `ru` strings object (`ru.list.title === 'Заявки'`); `_app.tsx` with `MantineProvider` and `QueryClientProvider`; `jest.setup.ts` mocks `window.matchMedia` and `ResizeObserver` and clears `localStorage` in `beforeEach`.

- [ ] **Step 1:** install dependencies with the versions in the header; set `packageManager` pnpm 8.15.9; `.gitignore` excludes `node_modules`, `.next`, `.env*`; README states the hackathon logging rule and how to run.
- [ ] **Step 2: Write the failing test** `smoke.test.tsx`: renders the `/tenders` page inside the providers and expects the text `ru.list.title` ("Заявки"). Run `pnpm test` — FAIL (page renders nothing).
- [ ] **Step 3:** implement the minimal page and providers. Run `pnpm test && pnpm tsc --noEmit` — PASS.
- [ ] **Step 4: Commit** `chore: scaffold Next.js app for tender UI drafts`.

### Task 2: Theme tokens ported from Dealmate

**Files:** Create `src/theme/theme.ts`, `src/theme/tokens.css`, `src/theme/PORTED.md`.

**Interfaces:** Produces `theme` (Mantine `createTheme`): `--action-size: 36px`, `--row-height: 46px`, `--header-height: 36px`, priority tag colors (high red, medium amber, low green, pending neutral), tab style (bold, 3 px underline), link style (1 px underline, 4 px offset), font Onest.

- [ ] **Step 1:** shallow-clone `https://git.limits.run/ksg/dealmate/application` into the session scratchpad (outside the worktree), read token values from `libs/shared-components` and `apps/dealmate` styles; re-type only the values listed above; delete the clone afterwards.
- [ ] **Step 2:** write the files; `PORTED.md` lists each ported value with its source path in Dealmate.
- [ ] **Step 3: Commit** `ported from Dealmate: design tokens, tab and link styles, Onest font` (only these three files).
- [ ] **Step 4:** apply `theme` and `tokens.css` in `_app.tsx`; run `pnpm test && pnpm tsc --noEmit`; **Commit** `feat: apply theme in the app shell`.

### Task 3: Model (zod) and pure rules

**Files:** Create `src/model/tender.ts`, `src/domain/{urgency,status,format,counters,filters}.ts` with a `*.test.ts` beside each.

**Interfaces:**
- `TenderSchema`/`type Tender` (zod): `id`, `listings: {source: Source; number: string; url: string}[]` (first is primary), `title`, `customer {name, inn?, region?}`, `nmc` (see constraints), `publishedAt`, `deadlineAt`, `deadlineTzVerified: boolean`, `mayExtend: boolean`, `status`, `decision: {value:'go'|'no'|'later'; reason: string; at: string; by: string} | null`, `score: number | null`, `scoreFactors: {code:'nmc_limit'|'simplified_submission'|'not_smb_only'|'vendor_match'|'tech_spec'|'payment_terms'; label; passed: boolean|null; note?}[]`, `priority`, `recommendation: 'submit'|'check'|'skip'`, `risks: string[]`, `vendors: Vendor[]`, `paymentTerms: string|null`, `contractFormat`, `hasTechSpec: boolean|null`, `smbOnly: boolean|null`, `simplifiedSubmission: boolean|null`, `mock?: boolean`. `Source` = `'tektorg'|'click'|'bidzaar'|'rts'|'mosreg'|'sber'|'roseltorg'|'fabrikant'` (`rts` also covers RTS notices seen via B2B-Center; one tender, several `listings`).
- `TenderSummary = Pick<Tender, ...list fields>`; `TenderDetail = Tender & { items: Item[]; files: FileRef[]; comments: Comment[]; decisionHistory: Decision[]; quoteDraft?: QuoteDraft }` where `Item {name; qty; unit; catalogMatch?: {sku; name; priceRub}}`.
- `urgencyOf(deadlineAt: string, now: Date): { level: 'expired'|'burning'|'warning'|'normal'; hoursLeft: number; daysLeft: number }`
- `normalizeNmc(raw: {amountRub: number|null; state?: ...; vat?: ...}): Tender['nmc']` (0 → `absent`)
- `nextStatusOnDecision(s: TenderStatus, d: 'go'|'no'|'later', hasQuoteDraft: boolean): TenderStatus`; `allowedNextStatuses(s): TenderStatus[]` (forward order new → review → quote_ready → submitted → won|lost; `declined`, `archived` from any)
- `formatRub(n: number|null, state): string`; `formatMsk(iso: string, verified: boolean): string`
- `type Filters = { text?: string; source?: Source[]; status?: TenderStatus[]; priority?: Priority[]; deadlineFrom?: string; deadlineTo?: string; nmcMin?: number; nmcMax?: number; vendor?: Vendor[]; onlyEligible?: boolean; quick?: 'newToday'|'burning'|'review' }`; `type SortKey`; `applyFilters(ts: TenderSummary[], f: Filters, now: Date): TenderSummary[]`; `sortTenders(ts, sort: {key: SortKey; dir: 'asc'|'desc'} | null, now): TenderSummary[]` (default: priority, then deadline ascending)
- `counters(ts, now): { newToday: number; burning: number; quotesOnReview: number }` over the full set (burning excludes `submitted|won|lost|declined|archived` and expired)
- `isEligible(t): boolean` — true iff factors `nmc_limit`, `simplified_submission`, `not_smb_only` all have `passed === true`.

- [ ] **Step 1: Write failing tests** with exact assertions: `urgencyOf` → `burning` at 24 h exactly and 23 h, `warning` at 4 days exactly, `normal` at 4 days + 1 h, `expired` at −1 h (and `daysLeft` −1 for 25 h overdue); `normalizeNmc({amountRub:0,state:'known'}).state==='absent'`; `nextStatusOnDecision('review','go',false)==='review'`, `('review','go',true)==='quote_ready'`, `('review','no',false)==='declined'`; `allowedNextStatuses('new')` excludes `won`; `formatRub(null,'absent')==='нет НМЦ'`; `formatMsk('2026-11-30T10:00:00Z', true)==='30.11.2026, 13:00 МСК'` and with `false` ends `МСК (пояс не подтверждён)`; `applyFilters` one assertion per filter field plus `quick` and empty result `[]`; `sortTenders` default order and a column sort; `counters` over a hand-made list (new today by Moscow date, burning excludes submitted and expired); `isEligible` false when any factor is false or null, and false for a tender with `nmc.state==='absent'` built through `normalizeNmc`; `TenderSchema.parse` rejects `score: 101`.
- [ ] **Step 2:** run `pnpm test` — FAIL. **Step 3:** implement. **Step 4:** run `pnpm test && pnpm tsc --noEmit` — PASS.
- [ ] **Step 5: Commit** `feat: tender model and pure domain rules`.

### Task 3b: Align the model with the robot spec (Amendment A) and close Task 3 review findings

**Files:** Modify `src/model/tender.ts`, `src/domain/{filters,counters,status,format}.ts`, `src/test/factory.ts` and their tests; Create `src/domain/{queue,priority}.ts` + tests.

**Interfaces:** Produces:
- In `Tender`, replace `score` (0–100), `scoreFactors`, `priority` with: `admission: { state: 'admitted'|'excluded'|'review'; reason: string; conditions: { code: 'software_subject'|'nmc_limit'|'simplified_submission'|'smb_open'; verdict: 'yes'|'no'|'unknown'; note?: string }[] }`; `score: 0|1|2|3|4|5|null` (null unless admitted); `scoreConditions: { code: 'prepayment'|'by_invoice'|'no_attached_spec'|'time_to_submit'|'time_to_deliver'; verdict: 'yes'|'no'|'unknown'; note?: string }[]`; `scoreExplanation: string`; `payment: { kind: 'prepay'|'postpay'|'mixed'|'unknown'; days: number|null; basis?: string }`; `contractFormat: 'by_invoice'|'supplier_template'|'customer_template'|'unknown'`; `lotNumber: string|null`; `offerValidityDays: number|null`; `requiredDeliveryDays: number|null`; `quotePrep: 'not_started'|'needs_data'|'draft'|'final_review'`; keep `recommendation`, `risks`, `vendors`, `paymentTerms`, `hasTechSpec`, `smbOnly`, `simplifiedSubmission`, `mock?`.
- `priorityOf(score: number|null): 'high'|'medium'|'low'|'pending'` in `src/domain/priority.ts` (≥4 high, 3 medium, ≤2 low, null pending).
- `isEligible(t): boolean` = `t.admission.state === 'admitted'`.
- `compareQueue(a: Tender, b: Tender, now: Date): number`; `sortTenders` default order, exactly: score descending; within a score: (1) deadline within 24 h and `time_to_submit` yes, (2) other tenders with `time_to_submit` yes, (3) tight or unknown; then payment risk order prepay, postpay ≤ 7 days, postpay > 7 days, mixed/unknown; then all vendors key (non-`other`) first; then larger НМЦ first; then earlier deadline; final stable tie-break by first listing source, number, lot number. Sorting never filters; the list view filters by `admission`.
- `Filters` gains `admission?: ('admitted'|'excluded'|'review')[]`, loses `priority`; `quick` becomes `'newToday'|'burning'|'finalReview'`; `counters` returns `{ newToday; burning; quotesFinalReview }` (`quotePrep === 'final_review'`); `deadlineFrom`/`deadlineTo` accept either a full ISO instant or a date-only `YYYY-MM-DD`, read as a Moscow-time calendar date, with `deadlineTo` inclusive to the end of that day.
- Review fixes from Task 3: `NmcSchema` rejects inconsistent pairs (`known` needs `amountRub > 0`; `absent` needs `amountRub === null`; a marketplace 0 must go through `normalizeNmc`, which also forces `absent` + null for an inconsistent input); `publishedAt`/`deadlineAt` use `z.string().datetime({ offset: true })`; `TenderDetail` is `z.infer<typeof TenderDetailSchema>`; non-breaking-space characters in `format.ts` use `\u00a0`/`\u202f` escapes; `nextStatusOnDecision('won'|'lost'|'archived', 'no', ...)` keeps the status; `mskParts` is not exported.

- [ ] **Step 1: Write failing tests:** `priorityOf(5)==='high'`, `(4)==='high'`, `(3)==='medium'`, `(2)==='low'`, `(null)==='pending'`; `isEligible` true only for `admitted`; `compareQueue`: score 5 before 4; at equal score a tender due in 12 h with `time_to_submit` yes sorts before one due in 3 days with yes, which sorts before one with `unknown`; prepay before postpay 5 days before postpay 14 days before mixed; all-key-vendor before mixed vendors; bigger НМЦ first; earlier deadline first; fully equal tenders ordered by source, number, lot; `applyFilters` by `admission`, and with `deadlineTo: '2026-12-03'` a deadline at 2026-12-03T20:00:00Z (23:00 МСК) is included while 2026-12-03T21:30:00Z (00:30 МСК on the 4th) is excluded; `counters(...).quotesFinalReview` counts `final_review`; `TenderSchema` rejects `score: 6`, accepts `score: null`, rejects `{amountRub: 0, state: 'known'}` and `{amountRub: 500, state: 'absent'}`, rejects an invalid `deadlineAt`; `nextStatusOnDecision('won','no',false)==='won'`.
- [ ] **Step 2:** run — FAIL. **Step 3:** implement; update `factory.ts` and the existing tests that referenced removed fields. **Step 4:** `pnpm test -- --maxWorkers=2 && pnpm tsc --noEmit` — PASS.
- [ ] **Step 5: Commit** `refactor: align tender model with the robot spec scoring`.

### Task 4: Mock API, fixtures, switch for a real API

**Files:** Create `src/api/{types,index,clock}.ts`, `src/api/mock/{store,enrich,adapter}.ts`, `src/api/http/index.ts` (stub that throws "not implemented"), `src/fixtures/tenders.json`, tests.

**Interfaces:**
- `type ListQuery = { filters: Filters; sort: ...|null; page: number; pageSize: number }`
- `interface TenderApi { listTenders(q: ListQuery): Promise<{ items: TenderSummary[]; total: number; counters: Counters }>; getTender(id: string): Promise<TenderDetail | null>; setDecision(id: string, value: 'go'|'no'|'later', reason: string): Promise<TenderDetail>; setStatus(id: string, s: TenderStatus): Promise<TenderDetail>; addComment(id: string, text: string, author: string): Promise<TenderDetail>; resetDemo(): Promise<void> }`
- `export const api: TenderApi` — mock unless `NEXT_PUBLIC_API_URL` is set, then the http stub.
- `getNow(search: string): Date`; `DEFAULT_NOW = new Date('2026-12-02T09:00:00+03:00')`.
- **Amendment A:** `enrichMock(raw): Tender` computes `admission` (four conditions → admitted/excluded/review with reason), `scoreConditions` (five conditions), `score`, `scoreExplanation` (format "4/5. Постоплата 14 дней. Подача завтра в 13:00 МСК, …"), `recommendation`, `risks` for fixtures (mock only): admitted with score ≥ 4 → `submit`; admitted with score < 4, or `review` → `check`; `excluded` → `skip`. The older sentence that follows is superseded: `skip` when any hard factor is false or the deadline is expired, `check` when any is null or `nmc.state!=='known'`, else `submit`.

- [ ] **Step 1: Write failing tests:** `getNow('?now=garbage')` equals `DEFAULT_NOW`, `getNow('?now=2026-12-03T00:00:00Z')` is that date; after `setDecision` a fresh module load (`jest.isolateModules`) returns the stored decision with its reason and a history entry; corrupt `localStorage` JSON falls back to fixtures; with `window` undefined (`/** @jest-environment node */` file) `listTenders` returns fixtures; `resetDemo` restores fixtures; `listTenders` with a `burning` quick filter returns only burning ones; fixture sanity: every record passes `TenderSchema`, and the set has ≥ 3 burning, ≥ 3 expired, ≥ 4 with `nmc.state==='absent'`, ≥ 2 titles over 500 chars, one with 25 items, ≥ 1 `deadlineTzVerified:false`, ≥ 1 `mayExtend`, and every source of the eight appears at least once; `api` equals the http stub when `NEXT_PUBLIC_API_URL` is set.
- [ ] **Step 2:** run — FAIL. **Step 3 (Haiku):** write `tenders.json`, about 30 raw entries; real ones kept (TEKTORG 963863 UserGate, TEKTORG 956493 CryptoPro, Click 3724 Dr.Web, Bidzaar 401-604 Kaspersky, RTS 10914444 CryptoPro, Sber 56351262 CryptoPro without НМЦ), the rest plausible with `mock: true`; deadlines relative to `DEFAULT_NOW`; fixtures cover all three admission states (≥ 18 admitted with scores spread 1–5, ≥ 6 `review`, ≥ 4 `excluded` with reasons such as НМЦ over limit, SMB-only, competition/auction, closed), all `quotePrep` values, all payment kinds, one tender with a `lotNumber`. **Step 4:** implement store (key `aiforge.demo.v1`, `try/catch`, SSR-safe), adapter, enrich, http stub.
- [ ] **Step 5:** run `pnpm test && pnpm tsc --noEmit` — PASS. **Step 6: Commit** in two commits: `feat: mock API with persistence and clock` and `feat: mock fixtures from real marketplace examples`.

### Task 5: Query hooks

**Files:** Create `src/hooks/{useTenders,useTender,useNow}.ts`, tests.

**Interfaces:** `useTenders(q: ListQuery)`, `useTender(id)`, `useDecision()`, `useStatus()`, `useAddComment()`, `useResetDemo()` (mutations invalidate `['tenders']`, `['tender', id]`), `useNow(): Date` (default on server and first render, `?now=` after mount).

- [ ] **Step 1: Write failing tests** (in `QueryClientProvider`): `useTenders` resolves to fixtures; after `useDecision` the card query shows the new decision; `useNow` returns `DEFAULT_NOW` on first render and the `?now=` date after an effect tick.
- [ ] **Step 2:** FAIL. **Step 3:** implement. **Step 4:** PASS. **Step 5: Commit** `feat: query hooks over the tender API`.

### Task 6: Tender list page

**Amendment A applies:** the main view tabs are "Допущены" (default, sorted by `sortTenders`), "На проверке" (`admission` review) and "Исключены"; the priority tag shows the score as "4/5" colored by `priorityOf`; its tooltip lists the five `scoreConditions` with yes/no/unknown marks and the `scoreExplanation`; the Recommendation column is displayed, not computed; counters are newToday, burning, quotesFinalReview; CSV includes score, admission state and reason. Read `scoreFactors`/`priority` in the text below as `scoreConditions`/`priorityOf(score)`.

**Files:** Create `src/features/list/{TenderTable,FilterBar,Counters,csv}.tsx`, `src/components/{PriorityTag,DeadlineCell,NmcCell,SourceBadge,StatusTag}.tsx`, tests; modify `src/pages/tenders/index.tsx`.

**Interfaces:** Consumes Tasks 3–5. Produces `toCsv(ts: TenderSummary[]): string`; list URL state is held in component state (no router sync).

- [ ] **Step 1: Write failing tests:** `toCsv` escapes quotes and commas and writes "нет НМЦ" for absent; the row of a tender with absent НМЦ shows the tag and no "0 ₽"; an expired deadline shows "−N дн."; clicking the "горит" counter applies the `burning` quick filter and only those rows remain; a filter with no matches shows `ru.list.empty`; a 500+ character title cell has a `title` attribute and truncation class; the priority tag has a tooltip listing the top failed or passed factors (reasons next to priority); clicking a column header toggles sort; the vendor cell shows at most two tags and "+N"; unverified НМЦ shows "?" with tooltip; `mayExtend` shows the note "может сдвинуться".
- [ ] **Step 2:** FAIL. **Step 3:** implement with TanStack Table, columns per spec, row click → `/tenders/[id]`, CSV button, "Сбросить демо-данные" button.
- [ ] **Step 4:** `pnpm test && pnpm tsc --noEmit` — PASS. **Step 5: Commit** `feat: tender list with filters, counters, sorting and CSV`.

### Task 7: Tender card page

**Amendment A applies:** the Analysis tab shows the admission verdict with its four conditions and reason, then the five score conditions (yes / no / unknown with note), the `scoreExplanation`, payment (`kind`, `days`, `basis`), contract format, `quotePrep` state, required delivery and КП validity; wherever this task says `scoreFactors` read `scoreConditions` and admission conditions.

**Files:** Create `src/pages/tenders/[id].tsx`, `src/features/card/{CardHeader,SidePanel,OverviewTab,AnalysisTab,FilesTab,CommentsTab,DecisionModal}.tsx`, tests.

**Interfaces:** Consumes Tasks 3–6. Produces route `/tenders/[id]`; unknown id renders `ru.card.notFound` ("Заявка не найдена") with a link back.

- [ ] **Step 1: Write failing tests:** unknown id → "Заявка не найдена"; fixture: a `review` tender with `quoteDraft` — "Идём" opens `DecisionModal` requiring a reason (empty reason keeps submit disabled), then status becomes `quote_ready` and the history tab shows the entry; a `review` tender without draft stays `review` after "Идём"; status select offers only `allowedNextStatuses`; a comment `<b>x</b>` renders as literal text; Analysis tab lists every factor with passed / failed / unknown mark; the 25-item tender renders all 25 rows inside the element `data-testid="items-scroll"`; Files tab shows the quote-draft stub when `quoteDraft` is absent; Overview shows every listing as a link.
- [ ] **Step 2:** FAIL. **Step 3:** implement per spec "Card". **Step 4:** PASS. **Step 5: Commit** `feat: tender card with overview, analysis, files and comments`.

### Task 8: Data contract

**Amendment A applies:** the contract must reference `procurement-robot-spec.md` sections 3–5 as the source of the admission conditions, the 5-point scale and the report fields, and state that the backend owns admission, score, queue order, recommendation and risks; the queue-order rule from Task 3b is documented there.

**Files:** Create `src/model/contractMeta.ts`, `scripts/gen-contract.ts`, `docs/data-contract.md`, `docs/contract/tender.schema.json`, `docs/contract/fixtures/*.json`, `src/model/contractMeta.test.ts`.

**Interfaces:** `contractMeta: Record<string, { required: boolean; origin: 'raw'|'computed'; sources: string; note?: string }>` keyed by dotted path (`nmc.amountRub`, `items[].name`); `pnpm contract` writes the schema (zod-to-json-schema), exports fixtures (list and detail shapes), regenerates the document.

- [ ] **Step 1: Write failing test:** the set of dotted paths derived from the generated JSON Schema equals the key set of `contractMeta` (optional fields included).
- [ ] **Step 2:** FAIL. **Step 3:** implement; `sources` names the marketplace field where known (Bidzaar "Прием предложений до", Click "Срок приема предложений", TEKTORG "Дата окончания приема заявок"); computed fields (`score`, `scoreFactors`, `priority`, `recommendation`, `risks`, `counters`) are marked backend-owned; document sections: endpoints implied by `TenderApi`, list vs card payloads, server-side filters/sort/pagination (РТС has 47 049 notices), time zones, НМЦ semantics, deduplication across listings, and open questions for the backend.
- [ ] **Step 4:** `pnpm test && pnpm contract` — PASS, files regenerated. **Step 5: Commit** `docs: data contract, JSON schema and fixtures derived from the screens`.

### Task 9: Verification, review, log

- [ ] **Step 1:** `bash ~/.claude/memcheck.sh`; run `NODE_OPTIONS=--max-old-space-size=1024 pnpm build` and `pnpm test -- --runInBand` — all pass.
- [ ] **Step 2:** one visual check: `pnpm dev` with the memory limit, one headless browser at 1440 px, screenshots of `/tenders` and three cards (burning; absent НМЦ; long title and 25 items); fix visible defects, **each fix its own commit**; stop server and browser; memcheck again.
- [ ] **Step 3:** dispatch a critic and an architect (separate Opus contexts) over `main..feat/tender-ui`; confirm each finding against the code; every accepted fix is its own commit.
- [ ] **Step 4:** from the main checkout run `git merge --ff-only feat/tender-ui` (moves `main`, no squash, no branch switch); add the README run notes as a commit before it.
- [ ] **Step 5:** write the work entry in AID (`customers/ksg/ai_forge/project-management/log/2026-11.md`, `status.md` regenerated); report to the owner; push only after approval.
