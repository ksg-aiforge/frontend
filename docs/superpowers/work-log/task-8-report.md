# Task 8 report: data contract

Status: DONE_WITH_CONCERNS

Commits: c1c2b28 meta+test+schemas; c75b019 generator+fixtures+`pnpm contract`; next: TS2589 fix; docs/data-contract.md (Russian).

RED: contractMeta empty -> 4 of 5 tests failed (key mismatch, missing schema file). GREEN: 5/5 after filling meta and running `pnpm contract`.
Final: `pnpm test -- --maxWorkers=2` 23 suites / 180 tests pass; `pnpm contract` 69 fields, 38 tenders, 4 detail fixtures; `pnpm tsc --noEmit` clean (needed a loose cast of zodToJsonSchema: TS2589 with zod 3.25).

Design notes
- Paths = leaves of the JSON Schema; objects and arrays of objects expanded (`items[].name`), arrays of primitives are leaves.
- Origins raw|computed|ui. Generated blocks in the doc sit between `<!-- gen:... -->` markers; the rest is hand-written.
- Extra schema file docs/contract/tender-list-item.schema.json (list subset). Detail fixtures carry top-level `_synthetic` (documented as non-contract).

Concerns
- Brief lists `scoreFactors`, `priority`, `counters` as computed fields; the model has no scoreFactors/priority (priority is derived from score on the client). `counters` is documented in the ListResult envelope, not in contractMeta.
- Doc states contract requirements stricter than the mock: quote_ready only with a quote draft in setStatus, reason required (400) for go/no, 409 on invalid transitions.
- 13 open questions listed in doc section 11.

## Fix round 1
1. Timestamps: section 6 loosened (offset allowed, UTC `Z` recommended, fixtures show +03:00 because the mock normalises to Moscow time; clients accept any offset). Meta notes updated.
2. НМЦ: section 7 rewritten as a state x amountRub table from normalizeNmc actual behaviour; TEKTORG `startPrice=0` -> absent/null + risk + `nmc_limit` unknown (review). JSON Schema cannot express `known => amount > 0` (zod refine is dropped); documented as backend-enforced.
3. Test `keeps required in step with the schema` (schemaRequired in contractMeta.ts). RED shown by temporarily flipping `score` to required:false; GREEN after restore. No meta drift found.
4. Lot risk text now attributed to the backend.
5. New section 11 "Требования сверх мока" with proposed error body `{code,message}` (proposal); section 4 states `recommendation` rule and SUBMIT_RESERVE_HOURS=3 are prototype rules not in the spec. Open questions renumbered to section 12.
Verification: 181 tests pass, tsc clean, `pnpm contract` leaves generated schema/fixtures unchanged.
