# Task 5 report
- Files: src/hooks/{useNow,useTenders,useTender}.ts, src/hooks/hooks.test.tsx (mutations + useResetDemo live in useTender.ts).
- RED: first run failed with "Cannot find module './useNow'" (module not found). GREEN: 16 suites / 119 tests pass; tsc clean.
- Query keys: ['tenders', q, now.getTime()], ['tender', id, now.getTime()]; mutations pass useNow() and invalidate ['tenders'] + ['tender', id]; useResetDemo invalidates all tender queries.
- Mutation variables: useDecision {id,value,reason}; useStatus {id,status}; useAddComment {id,text,author}.
- useTenders uses keepPreviousData (react-query v4).

## Fix round 1
- Replaced the key-only "refetches" test and the tautological "stays DEFAULT_NOW" test with a describe "effective clock reaches the API" (jest.spyOn on `api`): listTenders gets `now` (DEFAULT_NOW first, override after mount); getTender gets `(id, now)` and a second mount with a different `?now=` and staleTime Infinity must call getTender again (proves key includes now); setDecision/addComment/setStatus get trailing `now`.
- Mutation RED evidence (production temporarily broken, then restored via git checkout): listTenders without now -> test 1 fails; getTender without now -> test 2 fails; mutations without trailing now -> test 3 fails; useTender key without now -> test 2 fails. Production code unchanged.
- Fixed a flaky choice of next status in the test (read fresh status via api.getTender instead of lagging cache). 8 runs stable. Full suite 120 pass, tsc clean.
