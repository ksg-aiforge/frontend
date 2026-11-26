# Tender list and card — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A clickable prototype of the tender list and tender card on mock data, plus a data-contract document for the backend developer.

**Architecture:** One Next.js pages-router app. Screens talk only to `src/api/` (TanStack Query over a typed interface); the interface has one mock implementation (fixtures + `localStorage`). Pure domain rules (priority, urgency, status transitions, formatting) live in `src/domain/` and are unit-tested.

**Tech Stack:** Next.js 13.4.1, React 18.2.0, Mantine ^8.3.9 (core, hooks, dates, notifications), Emotion 11.11.1, @tanstack/react-query ^4.35.7, @tanstack/react-table ^8.11.7, next-i18next ^14 (RU only), dayjs ^1.11.10, @tabler/icons-react ^2.32.0, pnpm 8.15.9, Jest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-11-26-tender-list-and-card-design.md` (read it, including "Calls made by the author").

## Global Constraints

- Code and comments in English; UI text in Russian.
- Deadlines always rendered in Moscow time with the label "МСК"; stored as ISO UTC.
- НМЦ is `amountRub: number | null` with `state: 'known' | 'absent' | 'unverified'`; never render null or 0-unknown as "0".
- Urgency: ≤ 24 h to deadline = "burning" (red); ≤ 4 days = warning (amber).
- Priority from score: high ≥ 70, medium 40–69, low < 40, `pending` when score is null.
- Mock clock: fixed `2026-12-02T09:00:00+03:00`, overridable by `?now=<ISO>`.
- Table rows 46 px, header 36 px, filter bar in one row at 1440 px.
- Vendors: closed list (Astra/Rusbitech, ContentAI, CryptoPro, Cyberprotect, Dr.Web, Kaspersky, Pro32, UserGate, Yandex, Basalt SPO, Positive Technologies, RedSoft) + "other".
- Hackathon log: one commit per task (more is fine), real timestamps, no history rewriting or squashing. Anything copied from Dealmate goes in its own commit prefixed `ported from Dealmate:`. Push only with the owner's approval.
- Do not run more than one browser or dev server at a time; dev server with `NODE_OPTIONS=--max-old-space-size=1024`; stop everything at the end.
- Execution models: Sonnet for tasks; Haiku for fixture data (Task 3 step 3); Opus for the final review.

## Review Focus

1. Tender with `nmc.state === 'absent'` or `amountRub === 0` from a marketplace: shows the "no НМЦ" tag, never "0 ₽", never passes the "НМЦ ≤ 1 000 000" factor silently (Task 2, Task 5).
2. Deadline already passed relative to the mock clock: urgency `expired`, shown as "−N d.", not counted as burning (Task 2).
3. Title of 500+ characters or 25+ items (real RTS examples): truncates in the table with a tooltip, card wraps (Task 5, Task 6).
4. Corrupt or missing `localStorage`, and server-side rendering without `window`: falls back to fixtures, no crash (Task 3).
5. Invalid `?now=` value: ignored, default clock used (Task 3). Comment text containing HTML renders as text (Task 6).

---

### Task 0: Isolated worktree

- [ ] **Step 1:** from `~/work/ai_forge-frontend` run `git worktree add ../ai_forge-frontend-ui -b feat/tender-ui main`; all later work and commands run inside `../ai_forge-frontend-ui`; never switch the branch of the main checkout.

### Task 1: Scaffold the app

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.js`, `jest.config.ts`, `jest.setup.ts`, `.gitignore`, `README.md`, `next-i18next.config.js`, `public/locales/ru/common.json`, `src/pages/_app.tsx`, `src/pages/index.tsx`, `src/pages/tenders/index.tsx` (placeholder), `src/test/smoke.test.tsx`

**Interfaces:**
- Produces: `pnpm dev | build | test`; `_app.tsx` with `MantineProvider`, `QueryClientProvider`, `appWithTranslation`; route `/` redirects to `/tenders`.

- [ ] **Step 1: Write the failing test** `src/test/smoke.test.tsx`: renders the `/tenders` page component and expects text "Заявки".
- [ ] **Step 2: Run** `pnpm test` — expect FAIL (no project).
- [ ] **Step 3: Create the project** with the exact dependency versions from the header; `engines`/`packageManager` pnpm 8.15.9; `.gitignore` excludes `node_modules`, `.next`, `.env*`. README states the hackathon logging rule and how to run.
- [ ] **Step 4: Run** `pnpm test && pnpm build` — expect PASS, build succeeds.
- [ ] **Step 5: Commit** `chore: scaffold Next.js app for tender UI drafts`.

### Task 2: Theme and styles ported from Dealmate

**Files:**
- Create: `src/theme/theme.ts`, `src/theme/tokens.css`, `src/theme/PORTED.md`
- Modify: `src/pages/_app.tsx` (apply theme, Onest font)

**Interfaces:**
- Produces: `theme` (Mantine `createTheme`) with tokens `--action-size: 36px`, `--row-height: 46px`, `--header-height: 36px`, priority tag colors (high red, medium amber, low green, pending neutral), tab style (bold, 3 px underline), link style (1 px underline, 4 px offset); font Onest.

- [ ] **Step 1: Read** `git.limits.run/ksg/dealmate/application` (`libs/shared-components`, `apps/dealmate` styles) for token values; do not copy components wholesale, re-type only the token values and rules the spec names.
- [ ] **Step 2: Implement** the files above; `PORTED.md` lists each ported value and its source path.
- [ ] **Step 3: Run** `pnpm test && pnpm build` — PASS.
- [ ] **Step 4: Commit** `ported from Dealmate: design tokens, tab/link styles, Onest font`.

### Task 3: Domain model, rules, and mock API

**Files:**
- Create: `src/model/tender.ts`, `src/domain/{priority,urgency,status,recommendation,format}.ts`, `src/api/{types,mockStore,mockClock,index}.ts`, `src/fixtures/tenders.ts`, tests beside each module (`*.test.ts`)

**Interfaces:**
- Consumes: spec "Data model".
- Produces:
  - `type Tender` (all fields of the spec model plus optional `mock?: boolean` for invented fixtures; `Source`, `TenderStatus`, `Decision`, `Vendor` string unions).
  - `priorityOf(score: number | null): 'high'|'medium'|'low'|'pending'`
  - `urgencyOf(deadlineAt: string, now: Date): { level: 'expired'|'burning'|'warning'|'normal'; hoursLeft: number; daysLeft: number }`
  - `recommendationOf(t: Tender): 'submit'|'check'|'skip'` (`check` if НМЦ not `known`, `smbOnly` unknown, or `hasTechSpec` false)
  - `isEligible(t: Tender): boolean` (НМЦ known ≤ 1 000 000, not smbOnly true, hard criteria passed)
  - `nextStatusOnDecision(s: TenderStatus, d: Decision, hasQuoteDraft: boolean): TenderStatus`; `allowedNextStatuses(s): TenderStatus[]`
  - `formatRub(n: number | null, state): string`; `formatMsk(iso: string): string` (e.g. `30.11.2026, 13:00 МСК`)
  - `getNow(search: string): Date` (valid `?now=` else `2026-12-02T09:00:00+03:00`)
  - `interface TenderApi { listTenders(): Promise<Tender[]>; getTender(id: string): Promise<Tender | null>; setDecision(id, d: Decision, reason: string): Promise<Tender>; setStatus(id, s): Promise<Tender>; addComment(id, text: string, author: string): Promise<Tender>; resetDemo(): Promise<void> }` and `export const api: TenderApi` (mock).

- [ ] **Step 1: Write failing tests** with these exact assertions: `priorityOf(70)==='high'`, `priorityOf(69)==='medium'`, `priorityOf(40)==='medium'`, `priorityOf(39)==='low'`, `priorityOf(null)==='pending'`; `urgencyOf` returns `burning` at 23 h, `warning` at 3 days, `normal` at 5 days, `expired` at −1 h; `recommendationOf` is `check` for `nmc.state==='absent'`; `isEligible` false for НМЦ 1 000 001 and for `smbOnly===true`; `nextStatusOnDecision('review','go',false)==='review'`, `('review','go',true)==='quote_ready'`, `('review','no',false)==='declined'`; `formatRub(null,'absent')==='нет НМЦ'`, `formatRub(0,'absent')==='нет НМЦ'`; `formatMsk('2026-11-30T10:00:00Z')==='30.11.2026, 13:00 МСК'`; `getNow('?now=garbage')` equals the default; mock store: after `setDecision` and a fresh module load the decision persists; with corrupt `localStorage` JSON it falls back to fixtures; with `window` undefined it returns fixtures.
- [ ] **Step 2: Run** `pnpm test` — FAIL.
- [ ] **Step 3: Implement** the modules; mock store keeps state in `localStorage` key `aiforge.demo.v1`, defensive `try/catch`, SSR-safe.
- [ ] **Step 4: Fixtures** (Haiku): about 30 `Tender` entries across `tektorg`, `click`, `bidzaar`, `rts`, `mosreg`, `sber`, `roseltorg`, `fabrikant`; real examples kept as is (TEKTORG 963863 UserGate, TEKTORG 956493 CryptoPro, Click 3724 Dr.Web, Bidzaar 401-604 Kaspersky, RTS 10914444 CryptoPro, Sber 56351262 CryptoPro without НМЦ); the rest plausible and marked `mock: true`; deadlines relative to the mock clock so that at least 3 are burning, 3 expired, 4 without НМЦ, 2 with a 500+ character title, 1 with 25 items; every score/decision invented; one fixture-sanity test asserts these counts.
- [ ] **Step 5: Run** `pnpm test` — PASS.
- [ ] **Step 6: Commit** `feat: tender model, domain rules, mock API and fixtures`.

### Task 4: Query layer

**Files:**
- Create: `src/hooks/useTenders.ts`, `src/hooks/useTender.ts`, `src/hooks/useNow.ts`, tests

**Interfaces:**
- Consumes: `api`, `getNow`.
- Produces: `useTenders(): UseQueryResult<Tender[]>`; `useTender(id): UseQueryResult<Tender|null>`; `useDecision()`, `useStatus()`, `useAddComment()` mutations that invalidate `['tenders']`; `useNow(): Date`.

- [ ] **Step 1: Write failing tests** rendering a hook inside `QueryClientProvider`: `useTenders` resolves to fixtures; after `useDecision` mutate the list reflects the new decision.
- [ ] **Step 2: Run** — FAIL. **Step 3: Implement.** **Step 4: Run** — PASS.
- [ ] **Step 5: Commit** `feat: query hooks over the tender API`.

### Task 5: Tender list page

**Files:**
- Create: `src/features/list/{TenderTable,FilterBar,Counters,filters,csv}.ts(x)`, `src/features/list/*.test.ts(x)`, `src/components/{PriorityTag,DeadlineCell,NmcCell,SourceBadge,StatusTag}.tsx`
- Modify: `src/pages/tenders/index.tsx`

**Interfaces:**
- Consumes: Task 3 rules, Task 4 hooks.
- Produces: `applyFilters(ts: Tender[], f: Filters, now: Date): Tender[]`; `sortTenders(ts, now)` (priority, then deadline ascending); `counters(ts, now): { newToday: number; burning: number; quotesOnReview: number }` over the full set; `toCsv(ts): string`; click-through counters set the matching filter.

- [ ] **Step 1: Write failing tests**: `applyFilters` by source, status, priority, deadline range, price range, vendor, text search, `onlyEligible`; empty result returns `[]`; `sortTenders` puts high before medium, then earlier deadline first; `counters` counts burning only for non-submitted, non-expired; `toCsv` escapes quotes and commas and writes "нет НМЦ" for absent; component test: the row of a tender with absent НМЦ shows the "нет НМЦ" tag and no "0 ₽"; expired deadline shows "−N дн."
- [ ] **Step 2: Run** — FAIL. **Step 3: Implement** with TanStack Table (columns per spec: Priority, Source, Number and title with link to `url`, Customer, НМЦ, Deadline, Status, Vendor (≤ 2 tags + "+N"), Risks, Recommendation), row click navigates to `/tenders/[id]`, long titles truncated with `title` tooltip, empty state message "Ничего не найдено", CSV download button.
- [ ] **Step 4: Run** `pnpm test && pnpm build` — PASS.
- [ ] **Step 5: Commit** `feat: tender list with filters, counters and CSV`.

### Task 6: Tender card page

**Files:**
- Create: `src/pages/tenders/[id].tsx`, `src/features/card/{CardHeader,SidePanel,OverviewTab,AnalysisTab,FilesTab,CommentsTab}.tsx`, tests

**Interfaces:**
- Consumes: Tasks 3–5 components and hooks.
- Produces: route `/tenders/[id]`; unknown id renders "Заявка не найдена" with a link back.

- [ ] **Step 1: Write failing tests**: unknown id shows "Заявка не найдена"; clicking "Идём" calls `setDecision` and the status tag updates; a comment containing `<b>x</b>` renders as literal text; Analysis tab lists each `scoreFactors` entry with passed/failed mark; a tender with 25 items renders all in the Overview/Analysis items list without layout-breaking overflow (assert the list is scrollable container); Files tab shows the quote-draft stub when `quoteDraft` is absent.
- [ ] **Step 2: Run** — FAIL. **Step 3: Implement** per spec "Card": header, sticky right panel (countdown, НМЦ, decision buttons, recommendation), four tabs.
- [ ] **Step 4: Run** `pnpm test && pnpm build` — PASS.
- [ ] **Step 5: Commit** `feat: tender card with overview, analysis, files and comments`.

### Task 7: Data contract document

**Files:**
- Create: `src/model/contractMeta.ts`, `scripts/gen-contract.ts`, `docs/data-contract.md`, `src/model/contractMeta.test.ts`

**Interfaces:**
- Produces: `contractMeta: Record<keyof Tender, { type: string; required: boolean; origin: 'raw'|'computed'; sources: string; note?: string }>`; `pnpm contract` regenerates `docs/data-contract.md`.

- [ ] **Step 1: Write failing test**: every key of a fixture `Tender` exists in `contractMeta` and vice versa.
- [ ] **Step 2: Run** — FAIL. **Step 3: Implement** meta (per field: marketplace source field where known, e.g. Bidzaar "Прием предложений до", Click "Срок приема предложений", TEKTORG "Дата окончания приема заявок"), the generator, and a closing "Open questions for the backend" section (НМЦ=0 semantics, time zones, auto-extension, deduplication of RTS vs B2B-Center).
- [ ] **Step 4: Run** `pnpm test && pnpm contract` — PASS; document regenerated.
- [ ] **Step 5: Commit** `docs: data contract derived from the screens`.

### Task 8: Verification, demo check, worklog

**Files:**
- Modify: `README.md`; Create outside the repo: AID worklog entry (see step 4)

- [ ] **Step 1: Run** `pnpm test -- --runInBand && pnpm build` — all pass.
- [ ] **Step 2: Visual check** once: start `pnpm dev` with the memory limit, one headless browser at 1440 px, screenshots of `/tenders` and one card (burning, absent НМЦ, long title); fix visible defects; stop server and browser, run `bash ~/.claude/memcheck.sh`.
- [ ] **Step 3: Review**: dispatch a critic and an architect (separate contexts, Opus) over the branch diff; confirm each finding against the code before changing.
- [ ] **Step 4: Log** the work in the AID project (`customers/ksg/ai_forge/project-management/log/2026-11.md`, status regenerated).
- [ ] **Step 5: Commit** `docs: README run notes and demo checklist`; fast-forward `main` to the branch (no squash); report to the owner; push only after approval.
