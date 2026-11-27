# F-7, F-8 and build-time API URL: report

Branch `feat/ui-v6`. Agreed with the backend developer in AID (`2026-11-27-backend-tz-for-frontend.md`: section 11 item 5, §4.0, appendix В).

## F-7 clock
- `src/fixtures/tenders.json` is now `{ snapshotAt: "2026-12-02T06:00:00Z", items: [...] }` (same instant as the old DEFAULT_NOW).
- New loader `src/fixtures/load.ts` (`parseFixtureFile`, `FIXTURES`); it rejects the old bare array, a missing or bad `snapshotAt`, non-array `items`. Used by `store.ts`, `scripts/gen-contract.ts`, `scripts/make-mock-docs.ts`, `tenders.test.ts`.
- `DEFAULT_NOW` = `snapshotAt`. `?now=` still overrides after mount.
- `src/api/clock.ts`: server clock (`observeServerNow`, `observeServerNowOf`, `serverNow`, `subscribeServerClock`, `resetServerClock`): offset = server `now` - browser clock, app now = browser time + offset.
- Hybrid adapter reads the top-level `now` of list, detail and mutation answers that came from the server (not from mock fallbacks).
- `useNow`: snapshot on server and first render; after mount `?now=` > server clock (re-evaluated once a minute and when the offset appears) > snapshot. Mock-only mode never gets an offset, so it keeps the snapshot clock.
- Query keys of `useTenders`/`useTender` use the clock only in mock mode (live: constant), so the minute tick does not refetch.
- Decision: live mode without `now` in answers keeps the snapshot clock (unchanged behaviour), not the browser clock.
- `updatedAt` unchanged (data-update time).

## F-8 admission pass-through
- `RawTender.admission?` (model Admission + optional `evaluationState`). Present: shown as is (without `evaluationState`), no recomputation, no "processing" override; status/score derive from it and the five score facts: score only for `admitted`, not when `evaluationState = pending` or raw status is `processing`; `pending` + raw status `new` gives status `processing`. Absent: old computation.
- Documented in `docs/data-contract.md` (section 2.3 "Часы", section 10 "Этап 0: формат файла фикстур"); `pnpm contract` run (only the generated example's timestamps changed).

## Build-time API URL
- `Dockerfile` build stage: `ARG NEXT_PUBLIC_API_URL=""` + `ENV`.
- `.gitlab-ci.yml`: kaniko gets `--build-arg NEXT_PUBLIC_API_URL=$FRONTEND_API_URL`. No variable set, GitLab untouched; empty = mock.
- README: how to go live: `FRONTEND_API_URL=https://api.softline.ksg.rocks` (cross-origin; backend needs CORS for `https://softline.ksg.rocks`; no frontend ingress change, the API ingress is in the backend release).

## Verification
Jest (`--silent`, `--maxWorkers=2`): list-page 51/51 (about 230 s, the suite is slow and very noisy without `--silent`), card-page 24/24, all other 40 suites 416/416. tsc clean (needs `next build` first for the png typings, as before); Node 18 `next build` OK; standalone server on 3920: `/tenders` 200, then killed (lsof/pgrep empty).

## Concerns
- Offset error is about one network latency (server `now` is taken at receipt).
- `evaluationState` values other than `pending` are treated as completed; the exact enum is not fixed in the ТЗ.
- Docker/kaniko build with the build arg was not run locally.
