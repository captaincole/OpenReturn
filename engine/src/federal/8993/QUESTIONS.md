# Form 8993: open questions

Form 8993 (Rev. December 2025) figures the section 250 deduction for FDII and GILTI. The 2025 form and instructions keep the names FDII, GILTI, DTIR and QBAI, and the rates 37.5% and 50% (`irs-8993-inst-2025::sec::important-reminders::b01`, `::line-28::b01`, `::line-29::b01`). The engine uses only those.

Who files: "All domestic corporations (and U.S. individual shareholders of controlled foreign corporations (CFCs) making a section 962 election (962 electing individual)) must use Form 8993" (`irs-8993-inst-2025::sec::who-must-file::b01`). The engine prepares an individual's return and has no fact for a section 962 election, so the decision `decisions.scope.must_file_8993` files the form, and its filer is a 962 electing individual. Without the decision, a return with Form 1118 (the election) and a Form 8992 GILTI inclusion files it. The amounts are one stated fact, `section_250.deduction` (`facts/kinds/section250Deduction.ts`). Its filing marks the return as one with the election, and Form 1040 line 16 reads line 29, the deduction, and line 24 when no Form 5471 or 8992 holds the inclusions (`federal/section962Tax.ts`, row 1040-2).

## Two texts conflict

Each is decided, with a row in `DECISIONS.md` and a `DECISION` comment above the code.

1. **Parts I and II for an individual (8993-3, `resolveInfo.ts`).** The instructions name the 962 electing individual as a filer with no line carved out (`who-must-file::b01`). The regulation gives the individual only "the portion of the deduction under section 250 ... equal to the percentage applicable to global intangible low-taxed income ... multiplied by the sum of" the GILTI inclusion and its section 78 amount, "but no other deductions or amounts" (`cfr-26-2025::sec::s1.962-1::b-1-i-B`). The engine follows the regulation: Parts I and II are blank, line 21 is 0, and a stated Part I or II is unsupported. Read as a corporation's form, a stated FDII would give a line 28 deduction and lower line 29 through lines 25 to 27.
2. **Line 19 below zero (8993-2, `lines.ts`).** Line 19 is never below 0. The blind fill kept a negative line 19 (-$70,000), a negative ratio and a negative line 21, and floored only lines 28 and 29; with no GILTI the deductions are the same.
3. **Line 20 to 4 places (8993-1, `deduction.ts`).** The blind fill multiplied line 8 by the exact ratio. With line 8 $1,290,000 and a ratio of 0.460571 (printed 0.4606), line 21 is $594,174 in the engine against $594,137, line 28 $201,709 against $201,704, and line 29 $211,055 against $211,062. The text does not settle it; the engine keeps decision 8993-1. On an individual's return line 20 is blank (8993-3), so it changes no dollars there.

## Should we do this now

Each is a reading with no conflicting text. Form 1040 line 16 reads line 29 (and line 24 when neither Form 5471 nor Form 8992 holds an inclusion) via `federal/section962Tax.ts`.

1. **Line 20 when line 6 is zero.** The instruction says "enter zero on line 6 ... Enter zero on lines 21 and 28" (`::line-6::b01`) and is silent on line 20. Done: line 20 is blank (no denominator).
2. **Line 21 with no Part I.** Done: Parts I and II are blank, and line 21 is 0, as the line 6 rule gives for no DEI.
3. **Line 24 for an individual.** The instruction says "Enter the taxable income of the domestic corporation (determined without regard to section 250)" (`::line-24::b01`). For a 962 individual, taxable income is the sum of the section 951(a) inclusions, the GILTI inclusion and their section 78 amounts (`cfr-26-2025::sec::s1.962-1::b-1-i-A`). Not now: line 24 remains a stated answer on Form 8993; Form 1040 line 16 (`federal/section962Tax.ts`, row 1040-2) computes section 962 gross income from Forms 5471, 8992, and 1118 whenever Form 5471 or Form 8992 reports an inclusion, falling back to line 24 only when neither does.
4. **The Line 26 Worksheet ratio (line D).** "Divide line B by line C" (`::line-26-worksheet::b01`), with no rounding. Done: the worksheet is not printed, so the engine keeps every digit and rounds only line E. At most $1 on line 26.
5. **The Line 27 instruction names the wrong reduction.** "Use the Line 27 Worksheet to compute the FDII reduction" (`::line-27::b01`); the worksheet computes the GILTI reduction (`::line-27::b02`). Done: the engine follows the worksheet, which is the face's own arithmetic (line 25 less line 26).
6. **Blank cells of Part II.** Done: a column with no stated amount prints blank; a column (D) total prints when any of its columns holds an amount; line 11 prints a column when line 9c or 10c holds one.
7. **Keep the arithmetic of Parts I and II.** `lines.ts` computes Parts I and II, and its unit tests check them against the regulation's examples, but no return reaches it while the engine prepares only individual returns (8993-3). Not removed now: the task asked for the form's whole arithmetic, and a person may decide to delete it with the fact's Part I and II fields.

## Pattern change

None. Before and after this form, a form with no rules computes nothing, and a form's own folder declares it (`spec.ts`, `DECISIONS.md`, its optional-inputs file).

## Second opinions

- **PolicyEngine-US 2.155.1 (commit c44636b2b7, 2026-11-29):** it does not model section 250, FDII, GILTI or a section 962 election. A search of its IRS variables and parameters for "fdii", "gilti", "section_250", "foreign derived", "8993" and "962" found nothing. No constant or formula to compare.
- **IRS Direct File:** it covers individual returns with no foreign entities and has no Form 8993; no checkout was made.
- **Blind fill (13 cases, from the blank form and instructions only):** every line agrees except decisions 8993-1 and 8993-2 and blank against 0 on lines 3, 7c, 18 and 20 (no dollars). The blind fill read the form as a corporation's; decision 8993-3 came later, from the tax review.

## The statute in the law library (for docs/law-findings.md)

The library's section 250 is the text as amended for tax years beginning after 2025: "33.34 percent of the foreign-derived deduction eligible income" and "40 percent of ... the net CFC tested income amount" (`usc-26-2025::sec::s250::a-1`), with no DTIR. The 2025 instructions date the change: "For tax years beginning on or after January 1, 2018, and before January 1, 2026, section 250 generally allows a deduction equal to the sum of 37.5% of the corporation's FDII plus 50% of its GILTI (thereafter, these deductions are reduced to 33.34% and 40%, respectively)" (`irs-8993-inst-2025::sec::important-reminders::b01`). This is a date difference, not a conflict: the engine follows the 2025 instructions. The regulation still prints 37.5% and 50% and its own later rates, 21.875% and 37.5% (`cfr-26-2025::sec::s1.250(a)-1::b-3`), which the amended statute replaced. The 2026 form will need new rules.

## Links to join

- **Line 22, the GILTI inclusion:** "Enter the amount of GILTI reported on Form 8992, Part II, line 5" (`::line-22::b01`). Done: `resolve8993Info` reads Form 8992 Part II line 5 via `form8992Gilti` when Form 8992 files (propagating waiting and gap states), falling back to stated `giltiInclusion` when Form 8992 does not file.
- **Line 29, the section 78 amount:** "from Form 1118, Schedule A, column 3(b)" (`::line-29::b01`). Done: `resolve8993Info` sums `0.sched_a.total_col_3b` across Form 1118 `"951A"` and `"RBT 951A"` copies when Form 1118 files (propagating waiting and gap states), falling back to stated `section78GrossUpOnGilti` when Form 1118 does not file.
- **Line 24, the 962 taxable income:** Forms 5471, 8992, and 1118 now have rules, and `federal/section962Tax.ts` (row 1040-2) computes section 962 gross income from them whenever Form 5471 or Form 8992 reports an inclusion. Line 24 on Form 8993 itself still reads stated `taxableIncome`.
- **Lines 7b, 9b, 10b, 13 and 17, the partnership shares:** "reported to the partners on Schedule K-3 (Form 1065)" (`::information-from-partnership::b01`). Stated answers; the engine has no Schedule K-3 fact. On an individual's return these lines are blank (8993-3).

## Proposals for a discussion

**A section 962 computation.** Done (2026-12-03, `federal/section962Tax.ts`), without a fact of its own for the election: Form 1118 or Form 8993 marks it. Before, Form 1040 line 16 and Schedule 1 lines 8n and 8o were named gaps. The Form 1040 instructions say: "report the tax with respect to the section 962 election on Form 1040 or 1040-SR, line 16, and attach a statement showing how you figured the tax" (`irs-1040-inst-2025::sec::line-8o::b01`); the tax is "reduced by the amount of any foreign tax credits claimed on Form 1118 ... Check box 3 and enter the amount and '962'" (`irs-1040-inst-2025::sec::line-16::b01`). The section 250 deduction is not on line 12e (`irs-1040-inst-2025::sec::itemized-deductions::b01`). A computation would need:

- A fact for the election, per CFC and year, and the rule that its inclusions leave Schedule 1 lines 8n and 8o.
- The inclusions: section 951(a)(1) amounts (Form 5471 Schedule I) and the GILTI inclusion (Form 8992 Part II line 5), with their section 78 amounts.
- The 962 taxable income (`cfr-26-2025::sec::s1.962-1::b-1-i`): the inclusions and section 78 amounts, less the section 965(c) deduction and the GILTI part of the section 250 deduction (Form 8993 line 29), and no other deduction.
- The corporate rate of section 11 on that income, less the deemed-paid foreign tax credit of section 960 (Form 1118), limited as `cfr-26-2025::sec::s1.962-1::b-2-iv` sets.
- A new part of Form 1040 line 16: the 962 tax, box 3 with "962", and the attached statement.
- Later years: a distribution of earnings taxed under the election is income again to the extent it is more than the tax paid (`usc-26-2025::sec::s962::d`).

Before: Form 8993 files and its lines compute; Form 1040 line 16 is a named gap. After (done): the inclusions leave Schedule 1 and line 16 adds the 962 tax.

## Confidence by field group

| Fields                                      | Confidence                                                                                                                      |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Header (name, SSN)                          | stated rule                                                                                                                     |
| Parts I and II on an individual's return    | blank, or unsupported when stated: the regulation's rule for a 962 electing individual (DECISIONS.md, 8993-3)                   |
| Part I, lines 1 to 8 (the arithmetic)       | published example with numbers (26 CFR 1.250(b)-1(d)(3)(ii)(A), Example 1)                                                      |
| Part II, lines 9a to 19, columns (A) to (D) | published example with numbers (Examples 1 and 2 of 1.250(b)-1(d)(3)); the floor at 0 on line 19 is the regulation's definition |
| Line 20, the ratio                          | own reading of the decimal places (DECISIONS.md, 8993-1); the cap of 1 is a stated rule                                         |
| Lines 21 to 23                              | published example with numbers (Example 1; 1.250(a)-1(f))                                                                       |
| Lines 24 to 27, the limitation              | published example with numbers (26 CFR 1.250(a)-1(f))                                                                           |
| Lines 28 and 29, the deductions             | published example with numbers (1.250(a)-1(f)); the section 78 amount on line 29 is a stated rule                               |
| Unsupported                                 | Parts I and II when the fact states them (8993-3)                                                                               |
