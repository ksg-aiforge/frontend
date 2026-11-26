# Design: tender list and tender card (frontend drafts)

Status: draft for approval. Date: 2026-11-26. Hackathon "ИИкузница", track "Data analyst",
case "Softline software marketplace robot". Pitches: 2026-12-02.

## Intent and why

A Softline manager must find small software purchases on public marketplaces, decide quickly
which are worth a quote, and prepare quotes (КП). The backend agent collects and scores
purchases; this frontend is where the manager works with the result.

We build the interface first, on mock data. What the screens need becomes the data contract
that the backend developer (Sasha) implements. The frontend therefore owns
`docs/data-contract.md`, generated from the TypeScript models.

## Goals

1. **Tender list** with scoring, recommendation, deadline, status, risks; filters and sorting.
2. **Tender card** with four tabs: Overview, Analysis, Files, Comments and decision.
3. Clickable prototype on realistic mock data (about 30 tenders), shown at the pitch.
4. A data contract document derived from the screens: every field, its type, nullability,
   source marketplace field, and whether it is raw (from the marketplace) or computed (by the agent).
5. A complete, honest git history of the work, usable as proof that everything was done inside
   the hackathon.

## Non-goals

Authentication, real API calls, quote (КП) generation and editing, e-mail sending, mobile layout,
dark theme, multi-user roles, admin screens. The Files tab only shows a quote draft stub.

## Anti-goals

- Anything that looks like pre-hackathon work: no bulk-copied code, no rewritten history.
- Silent guessing about money or deadlines: unknown price (НМЦ) or time zone must be visible,
  never rendered as zero or as a wrong date.

## UX and UI sources

- **UX from Tender-Radar-ES**: a table that is the main working surface; priority first, then
  sort by deadline; reasons shown next to the priority; filters on all fields; CSV export;
  a decision per tender (go / no / later + reason) and a funnel counter on top.
- **UI from Dealmate**: compact table (rows 46 px, header 36 px), light priority tags
  (High red, Medium amber, Low green, neutral for "Pending"), "Deadline" column with date and
  "N d." below, links and tabs styles, Mantine components, Onest font, one action-size token.

## Constraints

- Stack as in Dealmate: Next.js 13 (pages router), React 18, Mantine 8, Emotion,
  TanStack Query v4 and Table v8, next-i18next (RU only), pnpm 8.15.9, Storybook optional.
- Single app, no Nx, no BFF.
- Code and comments in English; UI text in Russian.
- Everything Dealmate-derived (tokens, component patterns copied by hand) goes into its own
  commit with the message prefix `ported from Dealmate:`.
- Sources of mock data are real examples seen on marketplaces on 2026-11-26 (see
  `ai_forge/knowledge/research/2026-11-26-platform-ui-first-pass.md` in the AID base) with
  names and numbers kept, scores and decisions invented and marked as mock.

## Approaches considered

- **A. Single Next.js app, typed `api/` layer with a mock implementation.** Chosen.
  Smallest, fastest to start on an 8 GB laptop, swap to the real API in one module.
- B. Nx monorepo like Dealmate. Familiar layout, heavier, no shared libs needed yet.
- C. Fork of the Dealmate repository. Rejected: a first commit full of pre-existing code
  damages the evidence that the work was done in the hackathon, and `main` there auto-deploys.

## Design

### Data model (draft; the contract grows from it)

`Tender`: `id`, `source` (marketplace code), `sourceNumber`, `url`, `title`, `customer`
(`name`, `inn?`, `region?`), `nmc` (`amountRub | null`, `state`: known / absent / unverified),
`publishedAt`, `deadlineAt` (ISO UTC; shown in Moscow time; `mayExtend` flag for auto-extension),
`status` (new / review / quote_ready / submitted / won / lost / declined / archived),
`decision` (`go | no | later` + reason, set by the manager, separate from status),
`score` (0..100), `priority` (high / medium / low / pending), `scoreFactors[]`
(`code`, `label`, `passed`, `note`), `recommendation` (submit / check / skip, from the agent),
`risks[]` (postpayment, short deadline, smb-only unknown, no tech spec, no price, ...),
`vendors[]`, `items[]` (`name`, `qty`, `unit`, `catalogMatch?` with `sku`, `name`, `priceRub`),
`paymentTerms`, `contractFormat` (none / supplier / customer / unknown), `hasTechSpec`,
`smbOnly` (true / false / unknown), `files[]`, `comments[]`, `quoteDraft?`.

### Screens

**List `/tenders`**: header with title and counter; top funnel counters (new today, burning
within 24 h, quotes on review); filter bar in one row at 1440 px (search, source, status,
priority, deadline range, price range, vendor, "only eligible"); table with columns
Priority, Source, Number and title (link to the original), Customer, НМЦ (or "no НМЦ" flagged),
Deadline (date MSK + "N d."), Status, Vendor, Risks, Recommendation. Default sort: priority,
then deadline. Row click opens the card. CSV export.
Urgency rule (single): up to 24 h is "burning" (red); up to 4 days is a warning (amber).

**Card `/tenders/[id]`**: header with number, title, source badge, link to the original,
status; right sticky panel with deadline countdown, НМЦ, decision buttons (go / no / later) and
the recommendation. Tabs: **Overview** (raw marketplace fields, payment and delivery,
customer), **Analysis** (score with factors and reasons, risks, items matched to the
catalog, recommendation), **Files** (documents list with "parsed" mark, quote draft stub),
**Comments and decision** (decision history, comments).

### Mock layer

`src/api/` exports one interface (`listTenders`, `getTender`, `setDecision`, `addComment`)
implemented over a mock store (in-memory, JSON fixtures). TanStack Query wraps it, so the real
implementation replaces the fixture adapter without touching screens.

### Data contract document

`docs/data-contract.md`, produced at the end of each screen: field, type, required, raw or
computed, where it comes from on each marketplace, open questions for the backend.

## Process and logging (hackathon requirement)

- Every step is its own commit with real timestamps: spec, plan, scaffold, ported tokens,
  each screen, fixtures, contract document. No history rewriting, no squash of the work.
- Spec and plan live in this repository under `docs/superpowers/`.
- Work in a separate git worktree; main checkout is not switched.
- Pushing to the public repository only with the owner's approval.

## Left to the builder

Exact column widths, component breakdown, fixture content within the stated sources,
Storybook (include only if cheap), test depth (unit tests for formatting and urgency rules,
a smoke render for both pages), file layout inside `src/`.

## Open questions (for the owner)

1. Whether the manager may change the **status** by hand or only the decision (draft: both,
   status transitions limited to a sensible order).
2. Whether the hackathon repository will be public from the first commit or made public at the
   end (affects what we put in docs).

## Calls made by the author (after the builder check; owner may override)

1. **Status vs decision.** Decision (go / no / later) is the manager's input. Setting "go" moves
   status new/review to `quote_ready` only if a quote draft exists, otherwise to `review`;
   "no" sets `declined`. Status can also be changed by hand in forward order; `archived` from any state.
2. **Priority.** Derived from score: high 70+, medium 40–69, low below 40; "pending" until scoring
   has run. Recommendation (submit / check / skip) comes from the agent: `check` whenever any
   key field is unknown (no НМЦ, smb-only unknown, no tech spec). "Only eligible" means all
   hard criteria passed (НМЦ up to 1 000 000 ₽, simplified submission, not SMB-only).
3. **Funnel counters.** Computed over the full set (not the filtered one): new = published today,
   burning = deadline within 24 h and not submitted, quotes on review = status `quote_ready`.
   Each counter is a click-through filter.
4. **Mock clock.** A fixed mock "now" of 2026-12-02 09:00 MSK (pitch day), overridable by a query
   parameter `?now=`. Fixtures set deadlines relative to it.
5. **Persistence.** Decisions and comments are kept in `localStorage` for the demo, with a
   "reset demo data" action.
6. **Missing data.** НМЦ absent: text "no НМЦ" with an amber tag; unverified: value with a "?"
   tag and tooltip. Deadlines always in Moscow time with a "MSK" label.
7. **Vendors.** Closed list from the case deck (Astra/Rusbitech, ContentAI, CryptoPro,
   Cyberprotect, Dr.Web, Kaspersky, Pro32, UserGate, Yandex, Basalt SPO, Positive Technologies,
   RedSoft) plus "other"; multi-valued, shown as up to two tags and "+N".
