# Final fix wave report

Status: DONE_WITH_CONCERNS. Final: 207 tests pass, tsc clean, `pnpm build` ok, `pnpm contract` leaves git clean.

Per item (commit subjects in `git log 900e52e..HEAD`):
1. CSV injection: `cell()` exported, prefixes `'` for string cells starting with = + - @ tab CR; numbers untouched. RED then GREEN.
2. List link scheme: `isHttpUrl` moved to `src/domain/url.ts`; list title is plain text for non-http(s). RED then GREEN (javascript: test).
3. Expired tender: `admissionOf(raw, nmc, now)` -> excluded "Срок подачи истёк" unless status submitted/won/lost; tnd-02 `closed: true`. RED then GREEN. Consequence: the real records whose deadlines (26-30.11) precede the mock clock 02.12 (e.g. Bidzaar 401-604) are now excluded, not review; the fixtures test was updated to say so. Distribution (>=18/6/4) still holds. Real facts untouched.
4. НМЦ: NmcSchema rejects unverified with <=0/null; `formatRub` and NmcCell guard amount <= 0 (never "0 ₽"); CSV covered. Doc: normalizeNmc described as mock-only, backend must send a consistent pair. JSON Schema if/then NOT added (optional; doc statement about the limitation left).
5. Demo marker: `DemoNotice` (list + card) and `DemoBadge` (row + card header when mock). Tests written with code; RED verified afterwards by reverting source (2 failures).
6. README rule replaced; PORTED.md note on tabs.module.css (588504c).
7. Contract: (c) counters over the same admission tab (adapter + test, doc 2.2); (e) `updatedAt` + `sources[]` in ListResult, mock, page line "Обновлено ..." and red alert when a source is not ok, doc + regenerated list-response.json; (a) timestamp wording in contractMeta and doc, (b) question 2, (d) queue scope admitted/review and open question 6 reworded, (f) 3.1 note. Also added the expired rule to open question 11. (c), (e), docs (a,b,d,f) are three commits.
8. URL state: `src/features/list/urlState.ts` (parse/serialize/mergeQuery, 6 tests incl. round trip and garbage) + page uses shallow router.replace, hydrates once router.isReady; foreign params (`?now`) preserved. Query waits for hydration (`useTenders(q, enabled)`); test router mocks now carry isReady/query/replace.
9. Housekeeping: removed dayjs, @tabler/icons-react, @mantine/notifications (+ mounted Notifications), and also @mantine/dates (only its CSS was imported; dayjs was its peer). `isMockApi` hides the reset button; stale scoreFactors comment fixed; header comments in queue/counters/filters.

Concerns / deviations:
- tnd-02 and real Bidzaar/other real records now excluded at the default clock (ruling consequence).
- Removed @mantine/dates in addition to the listed packages.
- Item 5 tests were not strictly red-first (verified red after the fact).
- Not done: JSON Schema if/then for known => amountRub > 0.
- Resources: nothing left running; build run once.
