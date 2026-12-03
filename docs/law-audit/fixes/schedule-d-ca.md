# Schedule D (540) — law audit fixes

| Finding | Outcome | What changed | Test |
| --- | --- | --- | --- |
| schedule-d-ca-F1 | already fixed | Line 2 already takes each K-1's stated `californiaCapitalGain` (k1California.ts) and lines 4 and 5 add it; the comment is current. The test locks the audit's example: line 11 is $14,000. | tests/unit/state/ca/schedule-d-ca/lawAudit.test.ts |
| schedule-d-ca-F2 | fixed | Line 10 reads Form 1040 line 7a whenever it holds an amount, so a child's Form 8814 capital gain with no federal Schedule D is in line 10 ($22 in the test, $0 before); a gap on line 7a leaves line 10 blank behind it. | tests/unit/state/ca/schedule-d-ca/lawAudit.test.ts |
| schedule-d-ca-F3 | fixed | A QOF deferral or inclusion of the year files the schedule (`qofFallback`); the deferral's whole gain stays on line 1 and line 12b adds it back. An inclusion asks the new answer `californiaTaxedGain` on the investment fact: taxed before, line 12a subtracts it; not taxed, a line 1 row keeps it (`qof.ts`). | tests/unit/state/ca/schedule-d-ca/lawAudit.test.ts |
| schedule-d-ca-F4 | fixed | Form 6781's net gain or loss is a line 1 row (R&TC 18151), with a loss carried back kept in 2025 (Pub. 1001: no carryback in California); Forms 8824, 8621 and 8814 make lines 4 to 12b a named gap (R&TC 18031.5(b), 17024.5(b)(8); FTB 3803 line 6) instead of a silent subtraction (`otherSources.ts`). | tests/unit/state/ca/schedule-d-ca/lawAudit.test.ts |
| schedule-d-ca-F5 | fixed | A foreign-currency sale with no rate is the rate's gap, or waits for its date, even with a stated California basis; a dividend fact that is not converted makes line 3 wait or a gap. Schedule D (540NR) shares the code and gets the same rule. | tests/unit/state/ca/schedule-d-ca/lawAudit.test.ts |
| schedule-d-ca-F7 | fixed | The stale comment in filingInfo.ts now says lines 12a and 12b are a gap only while Schedule D-1 has none (form4797Gap). | none (comment) |
