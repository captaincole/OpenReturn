# Form 8896 — doubts and defaults

The engine fills Form 8896 (Rev. December 2019) for an individual's 2025 return. The credit is 5 cents a gallon of low sulfur diesel fuel a small business refiner produces in the year (section 45H(a)). It has no end date for production. Its limit is 25% of the facility's qualified costs, which are costs of 2003 to 2009 only (45H(c)(4)), less the credits of earlier years. So a 2025 return holds a current credit only while a facility's limit is not used up. The engine figures that current credit (lines 1 to 6), the pass-through credits (line 7) and line 8. A carryforward of an earlier year's credit is a Form 3800 Part IV fact, not this form.

The instructions publish one example with numbers: the line 3 percentage at 165,000 barrels (20%). No filled form was found in the corpus or on the web (2026-11-27). The tests are that example, the stated rules, limit tests, and the synthetic taxpayer `aludra`. Sections 45H and 280C(d) were read in the law library on 2026-11-27.

## Confidence by field group

| Field group                              | Confidence                                                                                            |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Header (name, SSN)                       | Stated rule                                                                                           |
| Line 1 (gallons), line 2                 | Stated rule                                                                                           |
| Line 3 (percentage of qualified costs)   | Published example with numbers                                                                        |
| Lines 4, 5, 6                            | Stated rule; line 5 never below 0 is own reading (item 3)                                             |
| Line 7 (K-1s, cooperative notices)       | Stated rule; the K-1 code is a DECISION (item 1); rounding is a DECISION (item 2a, rows A96 and A142) |
| Line 8                                   | Stated rule (the form's arithmetic)                                                                   |
| Lines 9 and 10 (cooperatives)            | Stated rule: blank on an individual's return                                                          |
| Deduction lowered by line 6 (Schedule C) | Own reading of two texts (item 2, a DECISION)                                                         |
| Form 3800 Part III line 1m               | Stated rule                                                                                           |
| Who files                                | Stated rule                                                                                           |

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

### 2a. Line 7 rounding with more than one source

- Text A: the Form 1040 instructions: "If you have to add two or more amounts to figure the amount to enter on a line, include cents when adding the amounts and round off only the total" (`irs-1040-inst-2025::sec::rounding-off-to-whole::b01`).
- Text B: line 8 goes to "Form 3800, Part III, line 1m" (`irs-8896-form-2025::sec::face-page-1::b01`), whose aggregate "from more than one pass-through entity" is broken down "by the EIN of the pass-through entity ... in Part V" (`irs-3800-inst-2025::sec::part-v-3::b01`), one whole-dollar amount for each source.
- Decided (DECISION comment above `passThroughLowSulfurCreditsOf` in `resolveInfo.ts`; rows A96 and A142): text B. Each source rounds, then line 7 adds, so line 8 equals Form 3800 line 1m, the rule Forms 8846, 8826, 8820 and 6478 follow.
- Dollars: at most $1 for each source with cents. The blind fill (2026-11-27) followed text A: K-1s of $600.50 and $1,200.50 give $1,801 there and $1,802 in the engine.

### 14. The certification date (for docs/law-findings.md)

- Text A, the form: the certification "must be obtained not later than June 29, 2008, or, if later, the date that is 30 months after the first day of the first tax year in which the credit is determined" (`qualified-costs::b01`), citing Rev. Proc. 2007-69.
- Text B, 45H(e)(1): "not later than the date which is 30 months after the first day of the first taxable year in which the low sulfur diesel fuel production credit is determined" (`usc-26-2025::sec::s45h::e-1`). The statute has no June 29, 2008 date.
- Engine: no dollar effect. The refiner states `certifiedByIrs`, and the engine checks no date. The form's text decides; this is a law finding, not a change, so it has no DECISION comment.

## Should we do this now

Each item below is a doubt with no conflicting text. Each is done as its Default says. Items 5, 9 and 11 also say why the rest of the case waits.

### 3. Line 5 when the prior credits are more than line 3

- Source: line 5 "Subtract line 4 from line 3" (`face-page-1::b01`); section 45H(b)(1): the credit "shall not exceed" the limit "reduced by" the prior credits.
- Default: line 5 is never below 0, so line 6 is 0. Changes no dollar: a negative line 6 is not a credit.

### 4. Line 1 in gallons

- Source: "Enter the number of gallons" (`line-1::b01`).
- Default: line 1 prints the stated gallons, not rounded (it is a count, not dollars). Line 2 rounds once.

### 5. One facility only

- Source: line 3 is "the qualified costs ... for the facility that produced the fuel reported on line 1" (`form-8896-rev-12-2019-page-2::b01`); 45H(b) limits the credit "with respect to any facility".
- Default: a second facility fact is a named gap on lines 1 to 8 and Form 3800 line 1m. The form has room for one facility's limit; the instructions do not say how to report two.
- Not now: one copy of the form for each facility (the copies mechanism, `federal/index.ts`) would print line 7 and line 8 on every copy, and the instructions do not say which copy takes the pass-through credits. A refiner with two certified facilities that still have limit left is rare in 2025.

### 6. Refinery runs or retained production

- Source: the small business refiner test reads "average daily domestic refinery run or average retained production" (`small-business-refiner::b01`); line 3 reads "refinery runs" only.
- Default: one fact, the 2002 refinery runs, for both tests. A refiner above 205,000 barrels of runs is not a small business refiner, so it has no credit and does not file (item 7). A refiner whose retained production, not its runs, was under the limit would qualify, but its line 3 percentage is 0 anyway (155,000 + 50,000), so no dollar changes.

### 7. A facility that fails the tests

- Source: runs or retained production that "did not exceed 205,000 barrels"; "a refiner is not a small business refiner for a tax year if more than 1,500 individuals are engaged in the refinery operations" (`small-business-refiner::b01`); the certification "must be obtained" (`qualified-costs::b01`); 45H(e)(1): "No credit shall be allowed unless" it is.
- Default: no credit, the form does not file for the facility, and no deduction is lowered. The facts are booleans the refiner states.

### 8. The election not to take the credit

- Source: "Unless you elect not to take this credit" (`qualified-costs::b02`); section 45H(g).
- Default: `electNotToClaim` on the fact. Because section 45H(g) applies to the entire taxable year, mixing `electNotToClaim` with claimed non-spouse facilities is a gap, and electing out on a non-spouse facility also bars cooperative patron credits under section 45H(f)(2)(B). When all facilities elect out, Form 8896 does not file and the deduction stays whole. A must-file decision of false while the fact claims the credit makes Form 3800 line 1m a gap (`form3800.ts`), as Forms 8846, 8826 and 8820 do: the deduction is lowered from the fact alone, so the return never loses both.

### 9. A cooperative's notice and Form 1099-PATR

- Source: line 7 lists "Form 1099-PATR ... box 12 ..., or other notice of credit allocation" (`line-7::b01`).
- Default: the engine reads no Form 1099-PATR. Under sections 45H(f)(2)(B) and 280C(d), a cooperative's apportioned credit is included in the patron's section 45H(a) credit and reduces the patron's deductions, which a stated Form 3800 line 1m credit (`passThroughEin`) does not model, so both Form 8896 line 7 and Form 3800 line 1m report it as a gap (and as a section 45H(g) gap if a non-spouse facility elected out). A stated line 1m credit with no EIN is a gap on both (`STATED_OWN_GAP`): it can only be the taxpayer's own production, which also lowers a deduction.
- Not now: Form 1099-PATR as an input document is a new document family for every cooperative credit, not a rule of this form.

### 10. California

- Source: Cal. R&TC § 17201(c) adopts IRC Part IX except as otherwise provided (`ca-rtc-2025::sec::s17201::c`), and § 17024.5(b)(9) excludes references to federal tax credits (`::s17024.5::b-9`), so IRC § 280C(d)'s deduction reduction does not apply for California.
- Default: Schedule CA (540) line 3 column B gives back the Schedule C section 280C(d) reduction (`californiaAddsBack: true` in `facts/kinds/activitiesOnReturn.ts`), as for Forms 5884, 8844, 8846, 8826, 8820 and 8941.

### 11. A passive refinery business

- Default: a facility of a Schedule C business the owner did not materially participate in makes Form 3800 line 1m a gap, as Form 8846 does: the engine does not figure Form 8582-CR for a passive Schedule C business.
- Not now: a passive Schedule C business is a gap of Form 8582 and Form 8582-CR for every credit, not of this form.

### 12. The line 3 percentage is not rounded

- Source: "the 25% is reduced (but not below zero) by multiplying it by 1 minus your excess over 155,000 barrels divided by 50,000 barrels" (`form-8896-rev-12-2019-page-2::b01`). No rounding rule for the percentage.
- Default: the exact percentage (24.5% at 156,000 barrels), and only the dollar result of line 3 rounds. A rounded percentage could change line 3 by many dollars on large qualified costs. The blind fill made the same choice.

### 13. The election out and a K-1 credit

- Source: 45H(g): "No credit shall be determined under subsection (a) for the taxable year if the taxpayer elects not to have subsection (a) apply" (`usc-26-2025::sec::s45h::g`).
- Default: `electNotToClaim` removes only the facility's own credit (lines 1 to 6). A K-1 credit is the entity's credit and still reaches Form 3800 line 1m. The blind fill made the same choice.

## Pattern change

None. The facility fact (`facts/kinds/lowSulfurDiesel.ts`), the entry in the list of credits that lower a deduction, the Form 3800 source and the K-1 code AI route follow the shapes that Forms 8846, 8882 and 6478 already use.

## Second opinions

- PolicyEngine-US 2.154.2 (commit c1fea42a38, compared 2026-11-27): no variable or parameter names section 45H, low sulfur diesel or Form 8896. `general_business_credit` is a bare input with no formula, so it checks no constant or line of this form.
- IRS Direct File has no checkout in the repo (issue #140), and it does not model business credit forms.
- Blind fill (2026-11-27, 13 cases from the blank form and its instructions): every line agrees except case 11 line 7 and line 8 ($1, item 2a) and four lines where the engine prints 0 and the blind fill leaves the line blank (line 4 with no prior credits; no dollar).
