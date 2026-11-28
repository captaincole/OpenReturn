# Form 8896 — doubts and defaults

The engine fills Form 8896 (Rev. December 2019) for an individual's 2025 return. The credit is 5 cents a gallon of low sulfur diesel fuel a small business refiner produces in the year (section 45H(a)). It has no end date for production. Its limit is 25% of the facility's qualified costs, which are costs of 2003 to 2009 only (45H(c)(4)), less the credits of earlier years. So a 2025 return holds a current credit only while a facility's limit is not used up. The engine figures that current credit (lines 1 to 6), the pass-through credits (line 7) and line 8. A carryforward of an earlier year's credit is a Form 3800 Part IV fact, not this form.

The instructions publish one example with numbers: the line 3 percentage at 165,000 barrels (20%). No filled form was found in the corpus or on the web (2026-11-27). The tests are that example, the stated rules, limit tests, and the synthetic taxpayer `aludra`. Sections 45H and 280C(d) were read in the law library on 2026-11-27.

## Confidence by field group

| Field group | Confidence |
| --- | --- |
| Header (name, SSN) | Stated rule |
| Line 1 (gallons), line 2 | Stated rule |
| Line 3 (percentage of qualified costs) | Published example with numbers |
| Lines 4, 5, 6 | Stated rule; line 5 never below 0 is own reading (item 3) |
| Line 7 (K-1s, cooperative notices) | Stated rule; the K-1 code is a DECISION (item 1); rounding is row A96 |
| Line 8 | Stated rule (the form's arithmetic) |
| Lines 9 and 10 (cooperatives) | Stated rule: blank on an individual's return |
| Deduction lowered by line 6 (Schedule C) | Own reading of two texts (item 2, a DECISION) |
| Form 3800 Part III line 1m | Stated rule |
| Who files | Stated rule |

## Two texts conflict

### 1. Which K-1 code is the credit?

- Text A: Form 8896 line 7 lists "Schedule K-1 (Form 1065) ... box 15 (code P)" and "Schedule K-1 (Form 1120-S) ... box 13 (code P)" (`irs-8896-form-2025::sec::line-7::b01`).
- Text B: the 2025 K-1 instructions: "Code AI. Low sulfur diesel fuel production credit. Report this amount on Form 8896; or Form 3800, Part III, line 1m" (`irs-1065k1-inst-2025::sec::box-15-credits::b10`). Code P is now the unused coal investment credit, for Form 3468 (`box-15-credits::b07`).
- Decided (DECISION comment above `K1_LOW_SULFUR_DETAIL` in `resolveInfo.ts`): code AI. The K-1's own instructions name its codes; the 2019 form names an older K-1's code.
- Dollars: yes. Code P would put a coal credit on this form.

### 2. Which deduction does the credit lower?

- Text A: "Unless you elect not to take this credit, your deductions will be reduced by the amount of your credit. For details, see section 280C(d)" (`irs-8896-form-2025::sec::qualified-costs::b02`).
- Text B: section 280C(d): "The deductions otherwise allowed under this chapter for the taxable year shall be reduced by the amount of the credit determined for the taxable year under section 45H(a)" (`usc-26-2025::sec::s280c::d`).
- Neither names a deduction. Decided (DECISION comment above `lowSulfurDieselReductions` in `figures.ts`): line 6 comes off the one Schedule C line or Part V entry of the refinery business that the fact names (`deductionReducedOn`). A credit larger than that line is a named gap.
- Dollars: none on the total. Which line changes, not the net profit.

## Doubts with no conflicting text

### 3. Line 5 when the prior credits are more than line 3

- Source: line 5 "Subtract line 4 from line 3" (`face-page-1::b01`); section 45H(b)(1): the credit "shall not exceed" the limit "reduced by" the prior credits.
- Default: line 5 is never below 0, so line 6 is 0. Changes no dollar: a negative line 6 is not a credit.

### 4. Line 1 in gallons

- Source: "Enter the number of gallons" (`line-1::b01`).
- Default: line 1 prints the stated gallons, not rounded (it is a count, not dollars). Line 2 rounds once.

### 5. One facility only

- Source: line 3 is "the qualified costs ... for the facility that produced the fuel reported on line 1" (`form-8896-rev-12-2019-page-2::b01`); 45H(b) limits the credit "with respect to any facility".
- Default: a second facility fact is a named gap on lines 1 to 8 and Form 3800 line 1m. The form has room for one facility's limit; the instructions do not say how to report two.

### 6. Refinery runs or retained production

- Source: the small business refiner test reads "average daily domestic refinery run or average retained production" (`small-business-refiner::b01`); line 3 reads "refinery runs" only.
- Default: one fact, the 2002 refinery runs, for both tests. A refiner above 205,000 barrels of runs is not a small business refiner, so it has no credit and does not file (item 7). A refiner whose retained production, not its runs, was under the limit would qualify, but its line 3 percentage is 0 anyway (155,000 + 50,000), so no dollar changes.

### 7. A facility that fails the tests

- Source: runs or retained production that "did not exceed 205,000 barrels"; "a refiner is not a small business refiner for a tax year if more than 1,500 individuals are engaged in the refinery operations" (`small-business-refiner::b01`); the certification "must be obtained" (`qualified-costs::b01`); 45H(e)(1): "No credit shall be allowed unless" it is.
- Default: no credit, the form does not file for the facility, and no deduction is lowered. The facts are booleans the refiner states.

### 8. The election not to take the credit

- Source: "Unless you elect not to take this credit" (`qualified-costs::b02`); section 45H(g).
- Default: `electNotToClaim` on the fact. The form does not file for the facility and the deduction stays whole. A must-file decision of false while the fact claims the credit makes Form 3800 line 1m a gap (`form3800.ts`), as Forms 8846, 8826 and 8820 do: the deduction is lowered from the fact alone, so the return never loses both.

### 9. A cooperative's notice and Form 1099-PATR

- Source: line 7 lists "Form 1099-PATR ... box 12 ..., or other notice of credit allocation" (`line-7::b01`).
- Default: the engine reads no Form 1099-PATR. A cooperative's allocation is a stated Form 3800 line 1m credit with the cooperative's EIN; it counts on line 7 and on Form 3800. A stated line 1m credit with no EIN is a gap on both (`STATED_OWN_GAP`): it can only be the taxpayer's own production, which also lowers a deduction.

### 10. California

- Source: section 17270 of California's code sets aside section 280C(a) and part of 280C(c) (`ca-rtc-2025::sec::s17270::b`), and no California text names 280C(d).
- Default: Schedule CA gives nothing back (`californiaAddsBack: false`), as for Forms 8881 and 8882. The scenario is federal only.

### 11. A passive refinery business

- Default: a facility of a Schedule C business the owner did not materially participate in makes Form 3800 line 1m a gap, as Form 8846 does: the engine does not figure Form 8582-CR for a passive Schedule C business.

## Second opinions

- PolicyEngine-US does not model Form 8896 (`general_business_credit` is a bare input). IRS Direct File has no checkout in the repo (issue #140).
