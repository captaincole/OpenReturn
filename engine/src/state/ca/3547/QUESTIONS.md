# FTB 3547 — open questions

The 2025 form and its instructions (`ca-3547-form-2025`) have no example with
numbers, and no FTB publication has one. The rules were written from the form,
its instructions, Schedule P (540) (`ca-540-sched-p-inst-2025`) and R&TC
section 17053.12 (`ca-rtc-2025::sec::s17053.12`). The made-up taxpayers
`padan` (actual costs, a K-1 credit, a carryover, a credit limited by the tax,
Schedule CA lines 3 and 5) and `jori` (the mileage method, Schedule F, the
credit used in full, Schedule CA line 6, Schedule S line 2 net of the credit)
are the scenarios.

## Two texts conflict

Each is decided by the author, with a `DECISION` comment and a row in `docs/rule-decisions.md`.

### 1. The order inside Schedule P (540) Section A2

- Text A: "complete column (a) through column (d) for each credit in each section before going to the next section" (`ca-540-sched-p-inst-2025::sec::section-a2-instructions::b01`): no order inside a section.
- Text B: "Generally, it is to your advantage to apply credits with limited carryovers before credits with no limitation on carryover" (`::section-b2-instructions::b01`).
- Done: code 204 takes the line after FTB 3541's original and new credits and FTB 3807's LAMBRA credit. This credit's carryover has no limit ("until exhausted", `ca-3547-form-2025::sec::g-carryover::b01`); theirs are limited to 9 and 10 years. The `DECISION` comment is above `agTransportScheduleLine` in `creditUsed.ts` Row A148.
- After the join with FTB 3548: code 204 also comes after FTB 3548's disabled access credit (205). Both carry over with no limit, so text B does not order them; the Credit Table prints 205 before 204 (`ca-540-sched-p-inst-2025::sec::credit-table::b01`), and the engine follows the printed order (row A150).
- After the join with FTB 3814: code 204 also comes after FTB 3814's credit (238), whose carryover is limited to seven years (row A172).
- After the join with FTB 3554: code 204 also comes after FTB 3554's credit (234), whose carryover is limited to five years (row A171).
- Dollars: only when the tax over TMT cannot cover every Section A2 credit; the part of code 204 not used then carries over with no limit.

## Should we do this now

Doubts with no conflicting text, the named gaps and the review's coverage
points. Each says "Done" or why not now.

### 2. Which deduction line 2 and line 3 reduce

- Source: "This credit is taken in lieu of any deduction otherwise allowable for the same eligible transportation costs. Any deduction allowed for these same costs must be reduced by the amount of credit figured for the current taxable year (the amount shown on line 4)" (`ca-3547-form-2025::sec::d-definitions::b04`).
- Done: federal law has no such credit, so the federal deduction stays whole and the California deduction is smaller: a Schedule CA (540) column C addition. Line 2 (the taxpayer's own costs) goes on line 3 when the costs were deducted on Schedule C, line 6 when on Schedule F, nowhere when they were not deducted, and blocks Schedule CA Part II lines 11 and 14 column B when deducted on Schedule A (the costs fact says which). Line 3 (the K-1 credits) goes on line 5 only when no California Schedule K-1 column (c) adjustment (`caK1ScheduleEAdjustment`) is stated; when California K-1 column (c) is stated on a non-FTB 3801 return, the entity already reduced its California deduction before reporting column (c), so line 3 is not added again.
- Doubt: when no California K-1 column (c) adjustment is stated (as in `padan`), line 5 assumes the K-1 credit and the K-1 deduction are shared in the same proportion; a partnership with a special allocation could differ.
- Doubt: the reduction never exceeds the deduction it reduces. The engine takes the stated deduction to be at least the credit; it does not compare the credit with the Schedule C or F line. With the mileage method the credit uses $.14 a mile while the deduction is the fuel or the standard mileage amount, so the two are not the same figure; the engine reduces by line 2 and does not cap it.
- Doubt: the amount. FTB Pub. 1001 says "Under California law, deductions are not allowed for the portion of expenses equal to the credit" (`ftb-pub-1001-2025::sec::alternative-depreciation::b15`), which agrees with line 4. Its "what to do" column says to enter "the portion of the deduction claimed on your federal return that was used to claim the California credit" (`ftb-pub-1001-2025::sec::enter-on-schedule-ca-540-part-i-or-7::b01`), which could be read as the whole deducted cost (for example $14,800 of costs instead of a $7,400 credit). The engine follows the form's own instructions (line 4); the publication's first sentence says the same.
- Doubt: the K-1 part. When a California K-1 column (c) adjustment is stated on a Schedule E K-1 holding, it already reflects the entity's California deduction reduction, so line 5 column C adds nothing on top of `caK1ScheduleEAdjustment` for line 3. Without a California K-1 holding (e.g., `padan`), line 5 column C still adds line 3.
- Dollars: yes, the whole column C amount (padan: $8,550 of California AGI).

### 3. The credit figured, or the credit used

- Source: the instructions name "the amount of credit figured for the current taxable year (the amount shown on line 4)" (`::d-definitions::b04`). The statute: "any deduction otherwise allowed under this part for that amount of the cost paid or incurred by the taxpayer which is eligible for the credit that is claimed shall be reduced by the amount of the credit allowed" (`ca-rtc-2025::sec::s17053.12::b`).
- Done: line 4, the credit figured, as the instructions say. "Allowed" could be read as the credit used this year (line 7a), which is smaller when the tax limits the credit.
- Dollars: yes, when line 7a is less than line 4. In `padan` the reduction is $8,550; with the credit used it would be at most $5,372.
- For `docs/law-findings.md`: the instruction (`ca-3547-form-2025::sec::d-definitions::b04`) and R&TC 17053.12(b) (`ca-rtc-2025::sec::s17053.12::b`).

### 4. Line 1: the taxpayer's share and the rounding

- Source: "If two or more taxpayers share in the expenses eligible for the credit, each taxpayer shall be eligible to receive the tax credit in proportion to their respective share of the expenses paid or incurred" and "multiply the total miles ... by $.14" (`::line-1::b01`).
- Done: the costs fact holds the taxpayer's own share, as miles or as dollars. The mileage method rounds miles × $.14 to the nearest dollar; line 2 is half of the whole-dollar line 1, rounded (1,295 × 50% = $648 in `jori`).
- Dollars: at most $1.

### 5. Line 7c and the $5,000,000 limit

- Source: line 7c is the credit "that would have otherwise been available to reduce tax in this tax year but for the $5,000,000 credit limitation" (`::line-7c::b01`).
- Done: with Form 540 line 35 at $5,000,000 or less the credits cannot reduce the net tax by more than $5,000,000, so line 7c is 0. Above it the credit offered, line 7a, line 7c and line 8 are a gap: the limit runs across every business credit of Part III, and the engine does not figure it (FTB 3807 does the same).
- Dollars: none at or below the limit.

### 6. Line 3 rounds once

- Source: "add the amounts and enter the total" (`::line-3-pass-through-donated-agricultural-products-transportation::b01`).
- Done: the stated K-1 credits keep their cents while adding, and only the total is rounded (AGENTS.md, document sums). Dollars: at most $1.

### 7. Line 5 is the stated carryover

- Source: the form, "Credit carryover from a prior year".
- Done: last year's line 8 as the taxpayer states it. The carryover has no time limit (`::g-carryover::b01`; R&TC 17053.12(d)), so the engine does not track its years. A carryover from the $5,000,000 limit is "extended by the number of taxable years the credit was not allowed" (`::credit-limitation::b02`); the engine does not track that either.

### 8. Lines that print 0, and the header

- Line 7b prints 0: "If you are not a corporation, enter -0-" (the form). Line 7c prints 0 (item 5). Line 8 prints 0 when the credit is used in full. Lines 3 and 5 print 0 with no K-1 credit or carryover.
- The name is the names on the return, the box is "SSN or ITIN", the number is the taxpayer's SSN. The Secretary of State file number is for an LLC or a corporation, so it is blank.

### 9. The name on Form 540 line 43 and Schedule P (540)

- The Credit Table's name for code 204 is "Donated Agricultural Products Transportation" (`ca-540-sched-p-inst-2025::sec::credit-table::b01`). It does not fit the printed box, so the engine prints "Donated Ag Transportation"; the code names the credit.

### 10. Schedule S line 2 in a scenario (tax review, 2026-11-28)

- Source: "Residents – Form 540, line 48 (without other state tax credit and PTE elective tax credit)" (`ca-540-sched-s-inst-2025::sec::part-ii-figure-your-other-state-tax-credit::b01`), so line 2 is Form 540 line 35 less this credit.
- Done: `jori` has Utah tax on her fruit stand. Schedule S line 2 is 6,619 − 648 = $5,971, and line 6 is $1,022; without the subtraction they would be $6,619 and $1,133. The golden locks both.

### 11. Schedule P (540) Section A2 lines 7 and 8 in a scenario

- Not now: code 204 takes line 7 or 8 only next to the LAMBRA or the film credits, a rare mix. The unit tests (`shemerin`, `lyrelle` with added costs) check both rows.

### Named gaps

Each is an `unsupported` reason. Not now: each needs a computation the engine does not have yet, named in the item.

- A credit or prior-year carryover through a disregarded single member LLC: the limit is the regular tax with that LLC's income less the regular tax without it (`::d-definitions::b03`, `ca-rtc-2025::sec::s17039::g-2`). Line 7a and line 8 are a gap (whether from current-year `throughDisregardedSmllc` or a prior-year carryover flagged via `ca_ag_transport.carryover_disregarded_smllc`): the engine has no second tax run without one business.
- Form 540NR: the credit limits of Form 540NR and Schedule P (540NR) are not figured for this credit. Line 7a is a gap, and Form 540NR lines 58 to 63 name FTB 3547 (`540nr/californiaForms.ts`). The model forms (FTB 3807, FTB 3809) do the same.
- Form 541, 100, 100S, 565, 568: entity returns are not in the engine (out of scope).
- Form 540 line 35 above $5,000,000 (item 5): the limit runs across every business credit, and no form figures it yet.
- A fifth Section A2 credit: Schedule P (540) has four coded Section A2 rows (lines 6 to 9), which the engine fills. When four preceding Section A2 credits fill lines 6 to 9, code 204 needs a continuation statement, which no form writes yet, so code 204 and the Section A2 rows are a gap.
- A K-1 credit on a return that files FTB 3801: Schedule CA line 5 column C goes through FTB 3801's Schedule E worksheet, which does not take it.
- A charitable deduction for the costs (Schedule A): `deductedOn: "schedule_a"` returns a blocking `unsupported` gap on Schedule CA (540) Part II lines 11 and 14 column B (`collegeAccessGift.ts`), because the engine does not figure Schedule CA Part II line 11 column B for FTB 3547.
- Not a gap: a carryover with no current FTB 3547 is still FTB 3547 line 5. The credit is current, not a repealed credit of FTB 3540 (code 175 there is the former agricultural products credit of 1989 to 1991).

## Pattern change

None. The credit follows the FTB 3807 and FTB 3809 model: before, Form 540 lines 43 to 45 and Schedule S line 2 listed their credits; after, they list code 204 too, read from `3547/creditUsed.ts`.

## Blind fill

A preparer filled 13 cases by hand from the form and the instructions only (2026-11-28). Every dollar amount matched the engine: lines 1 to 8 and Schedule CA (540) lines 3, 5 and 6 column C. The 37 other differences are blank against 0 (lines 3 and 5 with no K-1 credit or carryover, line 7c, lines 1 and 2 with no costs). The preparer's doubts that change dollars are items 1, 2, 3, 4 and 6 above.

## Second opinions

- PolicyEngine-US 2.154.2 (commit c1fea42a38): its California variables and parameters (`variables/gov/states/ca`, `parameters/gov/states/ca`) have no donated agricultural products transportation credit and no FTB 3547 Schedule CA adjustment. Nothing to compare.
- The repository names no other reference implementation for California credit forms. IRS Direct File has no California return.

## Confidence by field group

| Fields                             | Confidence                                                                                             |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Header                             | stated rule                                                                                            |
| Line 1 (mileage or actual)         | stated rule                                                                                            |
| Lines 2 to 6                       | stated rule (the form's arithmetic)                                                                    |
| Line 7a                            | stated rule (Schedule P (540) Section A2 column (b)); the line order is the author's decision (item 1) |
| Line 7b                            | stated rule                                                                                            |
| Line 7c                            | stated rule up to $5,000,000; unsupported above                                                        |
| Line 8                             | stated rule                                                                                            |
| Schedule CA lines 3, 5, 6 column C | own reading of a stated rule (items 2 and 3)                                                           |
