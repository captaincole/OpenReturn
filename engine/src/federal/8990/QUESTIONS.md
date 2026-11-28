# Form 8990: doubts and defaults

Block ids are in `irs-8990-inst-2025::sec::` unless another document is named.

## How the circle is broken

Line 22 depends on tentative taxable income, which depends on the interest the limit allows. The instructions settle the order: tentative taxable income is "computed as though all of the business interest expense is otherwise allowable" (`line-6::b01`), before the limit. The engine figures the return once, so it sums line 22 from the facts instead (`ati.ts`): each Schedule C business's profit with all of its interest deducted, plus that interest (less floor plan interest) and its depreciation, amortization and depletion, less its business interest income, less the self-employment tax deduction figured on that profit, plus the K-1s' excess taxable income. Lines 7 to 21 take every other item back out of tentative taxable income, so this sum is line 22. The limit then lowers Schedule C lines 16a and 16b in the facts layer (`reduction.ts`), and every form reads the lowered interest. Form 8990 reads the return only to print lines 6 to 21.

## Doubts

1. **The self-employment tax deduction is a business item.** The instructions do not say. Section 164(f)(2): the deduction "shall be treated as attributable to a trade or business carried on by the taxpayer" (`usc-26-2025::sec::s164::f`). Default: line 22 takes it off, figured on the tentative profit. Changes dollars: about 2.9% of half of 92.35% of the profit above the wage base.
2. **Section 179 in line 11.** Line 11: "the amounts allowable for depreciation, amortization, or depletion" (`line-11::b01`). The regulations list "depreciation under section 167, section 168" (`cfr-26-2025::sec::s1.163(j)-1::b-1-i-D`, for years before 2022). Default: line 11 takes Schedule C line 13 as the engine figures it. The engine does not compute a section 179 deduction on Form 4562 (a gap there), so no dollars change today. A stated line 13 amount could hold one.
3. **Which interest is disallowed first.** A DECISION (`lines.ts`, `docs/rule-decisions.md` row A166): line 31 comes out of line 2 first, then out of this year's interest in proportion to each line (16a, 16b less floor plan, and line 3). With one business no tax changes: Schedule C's total interest is line 30 either way.
4. **Rounding of the shares.** No text. Each share rounds to the dollar and the largest source takes what rounding leaves, so the shares add to line 31. Under $1.
5. **Where the allowed carryforward is deducted.** No text names the line. Default: line 16b of the business the answers name (`carryforwardBusinessKey`); the form waits on it when some of line 2 is allowed. No tax changes.
6. **Line 3 in the order.** Excess business interest expense "treated as paid or accrued" this year (`part-i::b05`) is counted with this year's interest when line 31 is split. No dollars today: a line 3 amount is a gap (doubt 8).
7. **A partner not subject to the limit.** Line 30 takes Schedule A line 44 column (h) (`line-30::b02`, `part-i::b05`). Default: lines 1 to 29 and 31, Schedule B and line 44 columns (f) and (g) stay blank, since those are for "the partners subject to the section 163(j) limitation" (`part-i::b04`, `::b05`, `schedule-b-summary-of-s::b01`). No dollars change.
8. **Where an amount treated as paid is deducted.** No instruction names its line. Schedule E line 28 reports a partnership's interest on "a separate line ... Enter 'business interest'" for debt that bought the interest (`irs-1040se-inst-2025::sec::line-28::b02`). Default: a gap on the K-1's Schedule E row (`passThrough/section163j.ts`). See Proposals.
9. **Line 17.** Line 17 is what lines 18 to 20 leave of line 21, and line 21 is what lines 6 and 16 leave above line 22 (`lines.ts nonbusinessIncomeLines`). It equals the income not allocable to a trade or business when line 7 holds every nonbusiness deduction. Delana's line 17 is her $25,000 of bank interest, which checks it. A part below 0 is a nonbusiness loss and moves to line 7 (`line-7::b01`).
10. **Line 6 below zero.** Line 6 is Form 1040 line 11b less line 14, not line 15, which stops at 0. Tentative taxable income is "determined in the same manner as taxable income under section 63" (`cfr-26-2025::sec::s1.163(j)-1::b-43-i`). Line 22 then stops at 0 (`line-22::b01`). No dollars in the supported cases: a business loss is a gap.
11. **Line 7 "to the extent".** Line 7's additions are "limited to the amount the additional item affected tentative taxable income" (`line-7::b01`). Default: the standard or itemized deduction, the Schedule 1-A deductions, the Schedule 1 adjustments other than half of self-employment tax, and a capital loss, as Form 1040 prints them. That is the amount each affected line 6 while line 6 is above 0.
12. **Who must answer the small business test.** The form files from the facts for a partnership's excess business interest expense, for a taxpayer the answers say is not a small business taxpayer, and for a business whose 2025 receipts alone pass $31 million. A business below that with related entities above it is not asked (KNOWN GAP); Cade records the answers when it knows.

## Second opinions

- **Blind fill** (14 cases, from the blank form and instructions only): no difference from the engine, line by line, on every case (lines 1 to 5, 22 to 31, Schedule A columns (e), (h) and (i), the carryforward allowed, and Schedule C lines 16a and 16b after the limit). The blind doubts that could change dollars match the engine's defaults: which interest is disallowed first (doubt 3), the split between lines 16a and 16b (doubt 3), the rounding of the shares (doubt 4), the self-employment tax deduction in line 22 (doubt 1), and a partner not subject to the limit (doubt 7). Average gross receipts of exactly $31,000,000 meet the test: "$31 million or less" (`who-must-file::b07`); the engine compares with `<=`.
- **PolicyEngine-US 2.154.4** (commit 8769cc75bc, 2026-11-28): a search of `variables/gov/irs` and `parameters/gov/irs` finds no section 163(j), business interest, floor plan or gross receipts variable or parameter (`e58990` is the PUF's investment interest election, not Form 8990). It does not model the limit, so the 30% rate, the $31 million test and the line order were not compared.
- **IRS Direct File** (IRS-Public/direct-file, commit e365f9f): its fact dictionary (`backend/src/main/resources/tax`) has no Schedule C, Form 8990 or business interest fact. Nothing to compare.

## Supported, and the gaps

| Field group | Confidence |
| --- | --- |
| Header name and number | stated rule |
| Lines A to D, Parts II and III (lines 32 to 42, the line 35 and 40 parts) | stated rule: an individual leaves them blank |
| Lines 1 to 5, 23 to 25, 27, 28 | stated rule |
| Lines 26, 29 to 31 | published example with numbers (26 CFR 1.163(j)-6(o)(4), 1.163(j)-3(c)(4)) |
| Line 22 from the facts | own reading (the circle above), checked by delana's Section II adding to it |
| Lines 8, 11, 14, 15, 18, 20 | stated rule |
| Lines 6, 7, 9, 10, 12, 16, 17, 19, 21 | own reading; printed only when the return is tentative taxable income, else unsupported |
| Line 13 | unsupported with a capital loss carryover; blank otherwise |
| Schedule A columns (c) to (i), line 44 | published example with numbers (Example 4 above) |
| Schedule B, line 46 | stated rule |
| Schedule C lines 16a and 16b after the limit | stated rule (`irs-1040sc-inst-2025::sec::lines-16a-and-16b::b02`), split by own reading (doubts 3 to 5) |

Unsupported, with the reason in the field:

- **Lines 6, 7, 9, 10, 12, 16, 17, 19, 21 when the limit changes the return** (interest disallowed, or a carryforward or a partnership amount allowed): tentative taxable income needs a second pass of the return.
- **Line 22 and lines 26 to 31, and Schedule C lines 16a and 16b**, when line 22 cannot be summed: a rental or farm under the limit, a pass-through not subject to the limit, a passive or not-at-risk business, a business loss, a spouse's business, a home office by actual expenses, Forms 4137 or 8919, a self-employed plan or health deduction, a K-1 section 163(j) amount printed STMT.
- **A K-1 with an amount treated as paid** (Schedule A column (h) above 0): its Schedule E row.
- **Line 13** with a capital loss carryover.
- **Schedule A line 44** with more than six partnerships, **Schedule B line 46** with more than five S corporations: no continuation statement.

## Proposals for a discussion

1. **A second pass for tentative taxable income.** `evaluateScenario` would run the forms once more with a decision that turns the limit off (the deductions comparison's `whatIf.ts` pattern), and hand Form 8990 that pass's Form 1040 lines 11b, 12e, 13a, 13b, 14 and Schedule 1 lines. Lines 6 to 21 would then print in every case, and line 22 could come from the form's own arithmetic. It changes how the return is evaluated, so it waits for a person.
2. **A Schedule E row for business interest.** An amount treated as paid (Schedule A column (h)) and the allowed part of a partner's line 3 would print on a separate Schedule E Part II row ("business interest", column (i) or (g)), the layout `schedule-e/partII.ts` already uses for a "PYA" row. It changes another form's rows.
3. **Rentals and farms under the limit.** One answer on each rental and farm fact (a trade or business under the limit, or not), and receivers on Schedule E lines 12 and 13 and Schedule F lines 21a and 21b like Schedule C's. It changes two other fact kinds.
