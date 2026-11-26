# Task 3 report

Created src/model/tender.ts, src/domain/{urgency,status,format,counters,filters}.ts, tests beside each, plus src/test/factory.ts (makeTender helper).

RED: tests written first, implementation moved aside: 6 suites FAIL "Cannot find module './...'" (1 passed: smoke).
GREEN: 7 suites, 57 tests pass; `pnpm tsc --noEmit` clean.

Decisions / concerns:
- Brief conflict: "daysLeft for overdue = ceil, negative" vs test "daysLeft -1 for 25 h overdue" (ceil would give -2). Implemented overdue daysLeft = -max(1, floor(overdueDays)) so both -1h and 25h give -1 (test assertion wins). Future daysLeft = floor.
- Added beyond brief (needed by exports): isNewToday/isBurning/isOnReview in counters.ts, mskParts/mskDateKey in format.ts, SOURCES/VENDORS/STATUSES consts, TenderDetailSchema.
- Vendor values are snake_case codes (astra_rusbitech, drweb, basalt_spo, positive_technologies ...) not display names; display labels come later.
- Item/FileRef/Comment/QuoteDraft shapes were unspecified: FileRef {name,url,sizeBytes?}, Comment {id,author,at,text}, QuoteDraft {lines,totalRub,createdAt}. Adjust if later tasks need otherwise.
- nextStatusOnDecision: go on new/review -> review or quote_ready (draft); go elsewhere unchanged; later unchanged; no -> declined. allowedNextStatuses = next forward step(s) + declined + archived (minus itself).
- Default sort: priority rank, then score desc, then deadline asc. Column sort puts null НМЦ last in either direction. sortTenders `now` is unused (kept for signature).
- nmcMin/nmcMax exclude tenders with absent НМЦ. Quick 'review' = status quote_ready (matches quotesOnReview).
- formatRub unverified appends " (не подтверждена)".

## Task 3b (Amendment A)

RED: tests rewritten first (priority, queue, filters, counters, status, model): 6 suites failed, 13 tests failed. GREEN: 9 suites, 73 tests pass; tsc clean.
Done: admission/score 0-5/scoreConditions/payment/quotePrep/etc. in the model; priorityOf (priority.ts); compareQueue + sortTenders + SortKey moved to queue.ts (SortKey 'priority' renamed 'score'); isEligible = admitted; Filters admission + quick finalReview; date-only deadline filters in Moscow time (to inclusive); counters.quotesFinalReview; NmcSchema consistency refinements; normalizeNmc forces absent+null (amount <=0, null, or state absent); datetime({offset:true}); TenderDetail = z.infer; format.ts NBSP escapes, mskParts private; 'no' keeps won/lost/archived.
Notes: SortKey now lives in queue.ts, not filters.ts. Payment risk: postpay with null days ranks with mixed/unknown. Null score sorts after 0. isNewToday/isBurning/isFinalReview exported from counters.ts. Dropped paymentTerms? No, kept.
