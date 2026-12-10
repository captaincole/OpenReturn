# FTB 3814 — open questions

The 2025 form (`ca-3814-face-2025`) and its instructions (`ca-3814-inst-2025`)
have no example with numbers, and no FTB publication has one. The rules were
written from the form, its instructions, Schedule P (540)
(`ca-540-sched-p-inst-2025`) and R&TC section 17053.88.5
(`ca-rtc-2025::sec::s17053.88.5`). The made-up taxpayers `graendal`
(Schedule F, three valuation methods, a K-1 credit, a carryover, a credit
limited by the tax) and `haviar` (Schedule C, the credit used in full,
Schedule S line 2 net of the credit) are the scenarios.

## Two texts conflict

Each is decided by the author, with a `DECISION` comment and a row in `docs/rule-decisions.md`.

### 1. The order inside Schedule P (540) Section A2 (row A172)

- Text A: "complete column (a) through column (d) for each credit in each section before going to the next section" (`ca-540-sched-p-inst-2025::sec::section-a2-instructions::b01`): no order inside a section.
- Text B: "Generally, it is to your advantage to apply credits with limited carryovers before credits with no limitation on carryover" (`::section-b2-instructions::b01`).
- Done: code 238 has a 7-year carryover (`ca-3814-inst-2025::sec::a-purpose::b01`), so it takes the line after the film and LAMBRA credits and before FTB 3548 (205) and FTB 3547 (204), which carry over "until exhausted". After the join with FTB 3554 it also comes after code 234, whose carryover is five years: among the credits placed after the film and LAMBRA credits, the shorter carryover goes first (row A172). `3548/creditUsed.ts` and `3547/creditUsed.ts` count it before their own line. The `DECISION` comment is above `freshFruitScheduleLine` in `creditUsed.ts`.
- Dollars: only when the tax over TMT cannot cover every Section A2 credit.

### 2. How much the deduction for the same items falls (row A173)

- Text A: "Any deduction allowed for these same costs must be reduced by the amount of credit figured for the current taxable year (the amount shown on line 5)" (`ca-3814-inst-2025::sec::line-1::b01`). Line 5 includes line 4, last year's carryover.
- Text B: R&TC 17053.88.5(c), "reduced by the amount of the credit provided in subdivision (a)" (`ca-rtc-2025::sec::s17053.88.5::c`).
- Done: line 2 reduces the deduction for the taxpayer's own costs (Schedule CA line 3 or line 6 column C). Line 3 (the pass-through K-1 credits) adds 0 on Schedule CA line 5 column C: the pass-through entity reduces its own California deduction at the entity level (R&TC 17039(f), 17053.88.5(c)) and reports the difference on California Schedule K-1 column (c). Line 4 reduces nothing. The `DECISION` comment is above `freshFruitDeductionReduction` in `deductionReduction.ts`.
- Dollars: yes with a carryover ($1,450 in `graendal`).
- For `docs/law-findings.md`: the instruction (`ca-3814-inst-2025::sec::line-1::b01`) names line 5; the statute (`ca-rtc-2025::sec::s17053.88.5::c`) names the credit of subdivision (a).

## Should we do this now

Doubts with no conflicting text, the named gaps and the review's coverage
points. Each says "Done" or why not now.

### 3. The dates: which taxable years

- Source: "available for each taxable year beginning on or after January 1, 2017, and before January 1, 2027" (`ca-3814-inst-2025::sec::b-description::b01`). The statute in the library, as amended in 2026, says "before January 1, 2032" (`ca-rtc-2025::sec::s17053.88.5::a`).
- Done: 2025 is inside both. `lines.ts` keeps the instructions' years (2017 to 2026). A donation dated outside 2025 is not a 2025 row: it was that year's credit, claimed on that year's original return (`::a-purpose::b01`). No dollars on a 2025 return.
- For `docs/law-findings.md`: the instructions' end year (2026) and the statute's (2031).

### 4. Which deduction the credit reduces

- Source: "Any deduction allowed for these same costs" (`::line-1::b01`); statute: the deduction "for that amount of the cost paid or incurred by the qualified taxpayer that is eligible for the credit" (`ca-rtc-2025::sec::s17053.88.5::c`).
- Done: a fact says where the federal return deducted the cost of the donated items: Schedule F (farm costs of growing, Schedule CA line 6 column C), Schedule C (a processor's costs, line 3 column C), Schedule A (a charitable deduction for the food), or nowhere.
- Done (3814-F4): when `ca_fresh_fruit.deduction.deductedCost` is provided, the reduction is capped at `Math.min(line 2, roundDollars(atLeast(0, deductedCost)))`; when omitted, line 2 is used.
- Schedule A is a named gap on Schedule CA Part II line 12 column B: that column is a gap on every return without FTB 3503 already, and no text says how California treats the federal enhanced deduction for food inventory (`irs-pub-526-2025::sec::food-inventory::b01`).
- Done (3814-F9): Part II line 3 (pass-through K-1 credits) adds 0 on Schedule CA line 5 column C because the pass-through entity reduces its own California deduction at the entity level (R&TC 17039(f), 17053.88.5(c)), reflected on California Schedule K-1 column (c).

### 5. The qualified value of a row

- Source: "calculated by using the weighted average wholesale price based on the qualified taxpayer's total like grade wholesale sales of the donated item sold within the calendar month ... If no wholesale sales ... the nearest regional wholesale market price ... published by the United States Department of Agriculture" (`::c-qualifications::b01`).
- Done: three methods. Own sales: the month's dollars over its units, times the quantity. USDA: the month's price per unit times the quantity. Certificate: the value the certificate prints, which the taxpayer gave the food bank (`::c-qualifications::b02`). The fact says which.
- Doubt: the engine trusts the method the taxpayer names. It does not check that the taxpayer had no sales that month before the USDA price is used.
- Rounding: each row prints in whole dollars; line 2 adds the rows with their cents and rounds once (AGENTS.md, a total of computed rows). At most $1 a row on the printed rows.

### 6. Column (c) and column (d)

- Column (c) prints the quantity and the unit as stated ("8000 lbs"). Column (d) is "the county in which the products originated" (`::specific-line-instructions::b01`), as stated. No dollars.

### 7. More than 21 donations

- Source: "if additional space is necessary, use additional forms FTB 3814 to report all qualified products being donated" (`::specific-line-instructions::b01`).
- Done (second pass): the form repeats with the copies mechanism (`copies.ts`, as Form 4255 and Schedule D-1). Copy n prints donations 21n to 21n + 20 by date; each copy's Part I line 2 adds its own rows; Part II prints on the first copy only, and its line 1 adds every row.
- Doubt: line 2 says "Enter total here and on Part II, line 1". With two copies, the first copy's line 2 holds its own 21 rows, and Part II line 1 adds both copies. Each line 2 rounds once, and Part II line 1 rounds all rows once, so the copies' line 2 amounts can add to $1 more or less than line 1. No text says which total a later copy's line 2 shows.

### 8. Line 6c and the $5,000,000 limit

- Done as FTB 3547: with Form 540 line 35 at $5,000,000 or less, line 6c is 0. Above it the credit offered, lines 6a, 6c and 7 are a gap.

### 9. Lines that print 0, and the header

- Line 6b prints 0: "If you are not a corporation, enter 0" (the form). Line 6c prints 0 (item 8). Lines 3 and 4 print 0 with no K-1 credit or carryover. Line 7 prints 0 when the credit is used in full.
- The name is the names on the return, the box is "SSN or ITIN", the number is the taxpayer's SSN. The Secretary of State file number is for an LLC or a corporation, so it is blank.

### 12. A credit figured but not used this year (from the blind fill)

- Source: the deduction "must be reduced by the amount of credit figured for the current taxable year" (`::line-1::b01`). The text says "figured", not "claimed" or "used".
- Done: the reduction is line 2 even when line 6a is 0 and the whole credit carries over. A $8,000 donation with no tax available reduces the Schedule F deduction by $1,200 this year.
- Doubt: no text says whether the carryover year reduces the deduction instead. The blind fill reached the same answer.

### 13. K-1 credits with cents (from the blind fill)

- Source: "add the amounts and enter the total" (`::line-3::b01`).
- Done: line 3 adds the K-1 credits with their cents and rounds the total once (AGENTS.md, a document sum). Two K-1 credits of $100.30 give $201, not $200; one of $49.50 gives $50.
- Doubt: no text says whether each K-1 amount rounds first. At most $1 for each K-1.

### 10. Stated answers the engine does not check

- The certificate: "No credit will be allowed unless the taxpayer received a certificate from the food bank" (`::d-limitations::b01`). The engine records each donation from its certificate; it does not ask whether one exists.
- Who qualifies: a grower, or a person who grows, raises, harvests, packs or processes the item and is not a retailer (`::c-qualifications::b01`). The taxpayer states the donations; the engine does not check the trade.
- The items qualify (fruits, vegetables, nuts and the listed foods, `::b-description::b01`); stated.
- A shared donation, or spouses filing separately ("the credit may be taken by either spouse/RDP or divided equally", `::d-limitations::b02`): the facts hold the share on this return.
- A timely filed original return (`::a-purpose::b01`): assumed.
- The carryover: last year's line 7 as stated. The engine does not track the seven years (`::f-carryover::b01`) or the years added by the $5,000,000 limit (`::credit-limitation::b02`); an optional guard fact (`ca_fresh_fruit.carryover_pre_2019`) marks carryovers that include credits from before January 1, 2019. Such a carryover asks `ca_fresh_fruit.carryover_includes_2017` (2026-12-10). No: the credit is from 2018, whose seven years run through 2025 (R&TC 17053.88.5(f)), so line 4 takes it in full and line 7 keeps the form's arithmetic (decision 3814-1). Yes: line 4 and the credit lines after it stay a gap, because 2017 credit ended in 2024 unless the $5,000,000 limitation of 2020, 2021 or 2024 denied it, and no fact holds the 2017 part.

### 11. The name on Form 540 line 43 and Schedule P (540)

- The Credit Table's name for code 238 is "New Donated Fresh Fruits or Vegetables" (`ca-540-sched-p-inst-2025::sec::credit-table::b01`). It does not fit the printed box, so the engine prints "New Donated Fruits/Veg"; the code names the credit.

### Named gaps

Each is an `unsupported` reason.

- A credit through a disregarded single member LLC: the limit is the regular tax with that LLC's income less the regular tax without it (`::d-limitations::b03`). Lines 6a and 7 are a gap.
- Form 540NR: the credit limits of Form 540NR and Schedule P (540NR) are not figured for this credit. Line 6a is a gap, and Form 540NR lines 58 to 60 name FTB 3814 (`540nr/californiaForms.ts`, `540nr/credits.ts`), as for FTB 3547.
- Form 541, 100, 100S, 565, 568: entity returns are not in the engine (out of scope).
- Form 540 line 35 above $5,000,000 (item 8).
- A fifth Section A2 credit: Schedule P (540) has four coded Section A2 rows (lines 6 to 9), which the engine fills. When four preceding Section A2 credits fill lines 6 to 9, code 238 needs a continuation statement, which the engine does not write.
- A pre-2019 prior-year carryover (`ca_fresh_fruit.carryover_pre_2019`): 2017 credits expired after 2024 and 2018 credits expire after 2025 unless extended by prior $5,000,000 limitation years (R&TC 17053.88.5(f), 17039.4(i)); the engine does not track carryover origination years or extensions, blocking line 4 and downstream credit lines while keeping Part I, Part II lines 1 to 3, and Schedule CA lines 3 and 6 computable.
- A charitable deduction for the food (item 4).
- Not a gap: the repealed Donated Fresh Fruits or Vegetables credit (code 224, FTB 3540) is a different credit.

## Second opinions

- Blind fill (2026-11-28): a preparer filled 13 cases from the blank form and the 2025 instructions only. All 13 cases match the engine on every line of Part I line 2, Part II lines 1 to 7 and Schedule CA lines 3, 5 and 6 column C. No blank-against-0 difference. The blind doubts that change dollars are items 2, 4, 12 and 13.
- PolicyEngine-US 2.154.3 (commit fa8c98f4): it does not model this credit. Its California nonrefundable credits are the exemption credit, the dependent care credit and the renter's credit only. Nothing to compare.
- IRS Direct File: federal only, no California credits. Not compared.

## Pattern change

- None. Before: the credit forms of the Schedule P (540) chain each had a form of their own and a line in Section A2. After: FTB 3814 joins the chain the same way, and its extra copies use the copies mechanism that Form 4255 and Schedule D-1 already use.

## Proposals for a discussion

- None open. The earlier proposal (a form that repeats) is done with the copies mechanism (item 7).

## Confidence by field group

| Fields                                              | Confidence                                                                                             |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Header                                              | stated rule                                                                                            |
| Part I columns (a) to (d)                           | stated rule (stated answers)                                                                           |
| Part I column (e)                                   | stated rule (the three valuation methods)                                                              |
| Part I line 2, Part II lines 1 to 5                 | stated rule (the form's arithmetic)                                                                    |
| Line 6a                                             | stated rule (Schedule P (540) Section A2 column (b)); the line order is the author's decision (item 1) |
| Line 6b                                             | stated rule                                                                                            |
| Line 6c                                             | stated rule up to $5,000,000; unsupported above                                                        |
| Line 7                                              | stated rule                                                                                            |
| Schedule CA lines 3, 6 column C                     | own reading of a stated rule (items 2 and 4)                                                           |
| Schedule CA line 12 column B (charitable deduction) | unsupported                                                                                            |
