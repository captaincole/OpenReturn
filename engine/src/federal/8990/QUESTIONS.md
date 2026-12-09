# Form 8990: doubts and defaults

Block ids are in `irs-8990-inst-2025::sec::` unless another document is named.

## How the circle is broken

Line 22 depends on tentative taxable income, which depends on the interest the limit allows. The instructions settle the order: tentative taxable income is "computed as though all of the business interest expense is otherwise allowable" (`line-6::b01`), before the limit. The engine figures the return once, so it sums line 22 from the facts instead (`ati.ts`): each Schedule C business's profit with all of its interest deducted, plus that interest (less floor plan interest) and its depreciation, amortization and depletion, less its business interest income, less the self-employment tax deduction figured on that profit, plus the K-1s' excess taxable income. Lines 7 to 21 take every other item back out of tentative taxable income, so this sum is line 22. The limit then lowers Schedule C lines 16a and 16b in the facts layer (`reduction.ts`), and every form reads the lowered interest. Form 8990 reads the return only to print lines 6 to 21.

## Two texts conflict

- **Which interest is disallowed first.** A DECISION (`lines.ts`, `docs/rule-decisions.md` row A184): line 31 comes out of line 2 first, then out of this year's interest in proportion to each line (16a, 16b less floor plan, and line 3). With one business no tax changes: Schedule C's total interest is line 30 either way.

## Should we do this now

Each item is a default with no conflicting text, or a case left as a gap. "Done" means the engine applies the default today.

1. **The self-employment tax deduction is a business item.** Done. The instructions do not say. Section 164(f)(2): the deduction "shall be treated as attributable to a trade or business carried on by the taxpayer" (`usc-26-2025::sec::s164::f`). Default: line 22 takes it off, figured on the tentative profit. Changes dollars: about 2.9% of half of 92.35% of the profit above the wage base.
2. **Section 179 in line 11.** Done. Line 11: "the amounts allowable for depreciation, amortization, or depletion" (`line-11::b01`). The regulations list "depreciation under section 167, section 168" (`cfr-26-2025::sec::s1.163(j)-1::b-1-i-D`, for years before 2022). Default: line 11 takes Schedule C line 13 as the engine figures it. The engine does not compute a section 179 deduction on Form 4562 (a gap there), so no dollars change today. A stated line 13 amount could hold one.
3. **Rounding of the shares.** Done. No text. Each share rounds to the dollar and the largest source takes what rounding leaves, so the shares add to line 31. Under $1.
4. **Where the allowed carryforward is deducted.** Done. No text names the line. Default: line 16b of the business the answers name (`carryforwardBusinessKey`); the form waits on it when some of line 2 is allowed. No tax changes.
5. **Line 3 in the order.** Done. Excess business interest expense "treated as paid or accrued" this year (`part-i::b05`) is counted with this year's interest when line 31 is split. No dollars today: a line 3 amount is a gap (item 7).
6. **A partner not subject to the limit.** Done. Line 30 takes Schedule A line 44 column (h) (`line-30::b02`, `part-i::b05`). Default: lines 1 to 29 and 31, Schedule B and line 44 columns (f) and (g) stay blank, since those are for "the partners subject to the section 163(j) limitation" (`part-i::b04`, `::b05`, `schedule-b-summary-of-s::b01`). No dollars change.
7. **Where an amount treated as paid is deducted.** Not now: it needs a new Schedule E row (Proposal 2). No instruction names its line. Schedule E line 28 reports a partnership's interest on "a separate line ... Enter 'business interest'" for debt that bought the interest (`irs-1040se-inst-2025::sec::line-28::b02`). Default: a gap on the K-1's Schedule E row (`passThrough/section163j.ts`). See Proposals.
8. **Line 17.** Done. Line 17 is what lines 18 to 20 leave of line 21, and line 21 is what lines 6 and 16 leave above adjusted taxable income before line 22's floor at zero (`lines.ts nonbusinessIncomeLines`). It equals the income not allocable to a trade or business when line 7 holds every nonbusiness deduction. Delana's line 17 is her $25,000 of bank interest, which checks it. A part below 0 is a nonbusiness loss and moves to line 7 (`line-7::b01`).
9. **Line 6 below zero.** Done. Line 6 is Form 1040 line 11b less line 14, not line 15, which stops at 0. Tentative taxable income is "determined in the same manner as taxable income under section 63" (`cfr-26-2025::sec::s1.163(j)-1::b-43-i`). Line 22 then stops at 0 (`line-22::b01`). No dollars in the supported cases: a business loss is a gap.
10. **Line 7 "to the extent".** Done. Line 7's additions are "limited to the amount the additional item affected tentative taxable income" (`line-7::b01`). Default: the standard or itemized deduction, the Schedule 1-A deductions, the Schedule 1 adjustments other than half of self-employment tax, and a capital loss, as Form 1040 prints them. That is the amount each affected line 6 while line 6 is above 0.
11. **Who must answer the small business test.** Not now for related entities: the engine has no facts about them. The form files from the facts for a partnership's excess business interest expense, for a taxpayer the answers say is not a small business taxpayer, and for a business whose 2025 receipts alone pass $31 million. A business below that with related entities above it is not asked (KNOWN GAP); Cade records the answers when it knows.
12. **Lines 28 to 31 while the limit is open.** Done. "If you must file Form 8990, figure the limit on your business interest expenses on Form 8990 before completing lines 16a and 16b" (`irs-1040sc-inst-2025::sec::lines-16a-and-16b::b02`). While the limit waits on an answer or is a gap, lines 16a, 16b and 28 to 31 of each business it reaches wait or carry the gap, and so does every form that reads the business's profit (Schedule 1 line 3, Schedule SE, Form 8995-A, Form 1040). Schedule C lists the Form 8990 answers it waits on.
13. **A small business taxpayer with last year's carryforward.** Done. "A taxpayer that has disallowed business interest expense from a prior year and meets the small business exemption in the current year is no longer required to limit their business interest expense" (`revenue-procedure-2021-9-revenue-procedure::b27`). The form does not file (`who-must-file::b02`), and all of line 2 goes on line 16b of the business the answers name (item 4); Schedule C waits for that answer. With no Schedule C business on the return, Form 8990 files and line 2 is a named gap (law audit 8990-F8): no instruction names a line for the deduction.
14. **A sale of property the business used.** Not now: the gain needs Form 4797's figures, which read the businesses the limit changes, so the facts layer cannot read them without a circle. "ATI means tentative taxable income ... computed without regard to: • Any item of income, gain, deduction, or loss, which is not properly allocable to a trade or business" (`who-must-file::b17`): the gain on a truck the business sold stays in line 22. A Form 4797 sale or a Form 8824 exchange that names a Schedule C business on the return is a gap on line 22 and on the business's interest; a sale that names no activity yet waits for Form 4797's answer.
15. **The self-employment tax deduction with activities outside the limit.** Done (law audit 8990-F11, 8990-F18). Schedule SE line 3 adds an excepted Schedule C business, a farm outside the limit and its CRP payments to the businesses under the limit; no text splits the one deduction among them. Default: the deduction on all of them, times the businesses' share of the activities with a profit. An activity's loss lowers the deduction and takes no share. Changes dollars only when an excepted activity has a profit: its share of the deduction stays out of line 22.

## Pattern change

- **A form that holds Schedule C's profit.** Before: a form's gap on a Schedule C line stopped only that line (Form 8864 on line 6, Form 4136 on line 6), and lines 28 to 31 still added the stated amount. After: Form 8990 puts a hold on the business value in `businessesOnReturn` (`interestLimitHold`, never stated, like `ScopedDepreciation.personalPropertyInOtherActivities`), and Schedule C's lines 28 to 31 and every form that reads the profit wait or carry the gap, as a line 13 gap already does.

## Second opinions

- **Blind fill** (14 cases, from the blank form and instructions only): no difference from the engine, line by line, on every case (lines 1 to 5, 22 to 31, Schedule A columns (e), (h) and (i), the carryforward allowed, and Schedule C lines 16a and 16b after the limit). The blind doubts that could change dollars match the engine's defaults: which interest is disallowed first and the split between lines 16a and 16b ("Two texts conflict"), the rounding of the shares (item 3), the self-employment tax deduction in line 22 (item 1), and a partner not subject to the limit (item 6). Average gross receipts of exactly $31,000,000 meet the test: "$31 million or less" (`who-must-file::b07`); the engine compares with `<=`.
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
| Schedule C lines 16a and 16b after the limit | stated rule (`irs-1040sc-inst-2025::sec::lines-16a-and-16b::b02`), split by the DECISION and own reading (items 3 to 5); lines 28 to 31 wait or carry the gap while the limit is open (item 12) |

Unsupported, with the reason in the field:

- **Lines 6, 7, 9, 10, 12, 16, 17, 19, 21 when the limit changes the return** (interest disallowed, or a carryforward or a partnership amount allowed): tentative taxable income needs a second pass of the return.
- **Line 22 and lines 26 to 31, and Schedule C lines 16a, 16b and 28 to 31**, when line 22 cannot be summed: a rental or farm under the limit, a pass-through not subject to the limit, a passive or not-at-risk business, a business loss, a spouse's business, a home office by actual expenses, Forms 4137 or 8919, a self-employed plan or health deduction, a K-1 section 163(j) amount printed STMT, a Form 4797 sale or Form 8824 exchange of property a Schedule C business used.
- **Law audit gaps (2026-12-08)**: line 22 with a partner's section 743(b) items, a partnership interest disposed of this year, or a trust's business income (`ownerItems.ts`); Schedule A column (c) above the partner's basis (`basisLimit.ts`); a section 163(j) box printed STMT (`statement.ts`); Section II with a K-1 loss only partly in tentative taxable income; line 2 of a small business taxpayer with no Schedule C business; line A for an applicable CFC's own Form 8990 (`cfc.ts`). See `docs/law-audit/fixes/8990.md`.
- **A K-1 with an amount treated as paid** (Schedule A column (h) above 0): its Schedule E row.
- **Line 13** with a capital loss carryover.
- **Schedule A line 44** with more than six partnerships, **Schedule B line 46** with more than five S corporations: no continuation statement. Past the last row the engine prints the rows that fit and makes the totals (lines 44 and 46) unsupported; the copies mechanism (`federal/index.ts`) repeats a whole form, and a second Form 8990 is not what the instructions ask for, so the rows stay a named gap.

## Proposals for a discussion

1. **A second pass for tentative taxable income.** `evaluateScenario` would run the forms once more with a decision that turns the limit off (the deductions comparison's `whatIf.ts` pattern), and hand Form 8990 that pass's Form 1040 lines 11b, 12e, 13a, 13b, 14 and Schedule 1 lines. Lines 6 to 21 would then print in every case, and line 22 could come from the form's own arithmetic. It changes how the return is evaluated, so it waits for a person.
2. **A Schedule E row for business interest.** An amount treated as paid (Schedule A column (h)) and the allowed part of a partner's line 3 would print on a separate Schedule E Part II row ("business interest", column (i) or (g)), the layout `schedule-e/partII.ts` already uses for a "PYA" row. It changes another form's rows.
3. **Rentals and farms under the limit.** One answer on each rental and farm fact (a trade or business under the limit, or not), and receivers on Schedule E lines 12 and 13 and Schedule F lines 21a and 21b like Schedule C's. It changes two other fact kinds.
4. **A business's property sale in line 22.** Form 4797's gain or loss of each Schedule C business (`4797/activities.ts`, `ActivityAmounts.total`) would reach line 22. Form 4797 reads `businessesOnReturn`, which the limit changes, so it needs Form 4797 figured from the businesses before the limit. It changes how another form reads the businesses.
