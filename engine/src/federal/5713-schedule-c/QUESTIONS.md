# Schedule C (Form 5713) — open doubts

Each item names the text, the default the engine applies, and whether it changes dollars. The schedule figures what a boycott agreement costs: a lower foreign tax credit (line 2), and for an individual who owns a controlled foreign corporation or IC-DISC stock, income that is no longer deferred (lines 3 and 4). Line 2 reaches Form 1116 and Schedule 3 line 1.

## Two texts conflict

1. **Line 2a(1): Form 1116 line 32 or line 33.** Decided by the author: row 5713-schedule-c-1 in `DECISIONS.md` and the `DECISION` comment in `bindings.ts`. The schedule (Rev. September 2018) names "line 30, Part IV, of Form 1116" and the reduction "on line 32" (`irs-5713-schc-form-2025::sec::line-2a-1::b01`, `line-2a-3::b01`), the 2018 numbering. The 2025 Form 1116 instructions multiply "the credit otherwise allowable" and enter it on line 34 (`irs-1116-inst-2025::sec::line-12-2::b05`). The engine uses line 33. Changes dollars only when line 20 limits the credit. A third text points the other way: Form 5713 line 6a takes "the foreign tax credit before adjustment (totals of credits for taxes on ... categor[ies])" (`irs-5713-inst-2025::sec::line-6a::b01`), the categories added, line 32. The blind fill read line 2a(1) that way: with passive line 24 $4,000, general line 24 $5,000, line 20 $7,000 and a factor of 0.15, it gives line 2a(3) $1,350 and Form 1116 line 35 $5,650 ($7,000 less $1,350), where the engine gives $1,050 and $5,950. The engine keeps line 33: the statute reduces "the amount of the credit which, but for this section, would be allowed under section 901" (`usc-26-2025::sec::s908::a`), and the blind reading makes line 2a(4) ($7,650) differ from the credit on line 35.
2. **Specific attribution: taxes or credit (the statute, for docs/law-findings.md).** The instructions put the attributable taxes on line 12, a reduction of the taxes available (`irs-5713-schc-form-2025::sec::line-2b::b01`; `irs-1116-inst-2025::sec::line-12-2::b04`). The statute makes them "the amount of the credit disallowed under section 908(a)" (`usc-26-2025::sec::s999::c-2`). The two differ when line 21 limits the credit: a tax off line 12 then may cost no credit. The engine follows the instructions; a person decides whether the statute overrides them.

## Should we do this now

3. **Who files.** Done. "Complete Schedule C (Form 5713) if you completed either Schedule A or Schedule B" (`irs-5713-schc-form-2025::sec::who-must-file::b01`). Default: the tax-effect fact files the schedule when the Form 5713 report shows an agreement (line 12). A report with an agreement and no fact files no Schedule C. The reduced credit is then a named gap, and a filed Form 1116 asks for the fact. With the election (no Form 1116), nothing asks for it: see "Pattern change". No dollars: the credit is a gap until the fact is in.
4. **The election and the factor method.** Done. The election has no line 34. Default: the election's credit is lower by the credit times the factor, the same arithmetic as line 34 (`irs-1116-inst-2025::sec::line-12-2::b05`). The attributable taxes come off the taxes first: "You are still required to reduce the taxes available for credit by any amount you would have entered on line 12" (`irs-1116-inst-2025::sec::publications-see-pub-514-foreign-tax-credit-for::b03`). Changes dollars: $9 on a $42 credit with a factor of 0.2125. The election's $300 test still uses the taxes before the reduction.
5. **Line 2b by category.** Done. "Enter the appropriate part of this amount on Form 1116" (`irs-5713-schc-form-2025::sec::face-page-1::b02`). Default: the fact states the part for the passive and the general category; each part is that copy's line 12. A part larger than its category's foreign taxes is a gap. Changes dollars when the parts are split wrong; the split is the taxpayer's answer.
6. **Line 3a(3) is at least 0.** Done. The face says "Subtract line 3a(2) from line 3a(1)". Default: never below 0, because income already included cannot make boycott income negative. The statute supports it: the base is "the income of such corporation other than income which ... is attributable to earnings and profits ... included in the gross income of a United States person under section 951" (`usc-26-2025::sec::s952::a-3`), a part of the income, not a difference that can fall below 0. The blind fill printed the difference as written: a $5,000 share and $7,000 already included gave line 3a(3) −$2,000 and line 3a(5) −$1,000 (factor 0.5), where the engine prints 0 and 0. No tax dollars: line 3a(5) reaches no form the engine fills.
7. **Line 4a(1) is Form 5713 line 6c.** Done. Both instructions name the same amount for a shareholder that is not a C corporation, "your pro rata share of line 8, Part I, Schedule J, Form 1120-IC-DISC" (`irs-5713-schc-form-2025::sec::line-4a-1::b01`, `irs-5713-inst-2025::sec::line-6c::b01`). Default: the report's `icDiscDeferralShare`, rounded. No dollars.
8. **Line 3a(1) is not Form 5713 line 6b.** Done. Line 6b is "your pro rata share of total earnings from CFCs (as defined in section 952(a)(3)(A))" (`irs-5713-inst-2025::sec::line-6b::b01`); line 3a(1) is "your share of the income of the controlled foreign corporation" (`irs-5713-schc-form-2025::sec::line-3a-1::b01`). Section 952(a)(3)(A) leaves out the income already included, so line 6b reads like line 3a(3), not 3a(1). Default: lines 3a(1) and 3a(2) are stated in the tax-effect fact. No dollars.
9. **Line 5 is blank.** Done. It needs "Yes" on Form 5713 line 7i, a foreign sales corporation; an individual is not one, and Form 5713 answers No. No dollars.
10. **Line 6 uses the factor under either method.** Done ("A person excluding extraterritorial income must reduce qualifying foreign trade income using the international boycott factor computed on Schedule A", `irs-5713-schc-form-2025::sec::other-requirements::b01`). Line 6a reads every Form 8873's line 49, the way Form 5713 line 6e does; a Form 8873 gap is a gap here. No scenario covers it: in 2025 almost every Form 8873 is a gap already (federal/5713/QUESTIONS.md, item 21).
11. **The factor prints as stated.** Done. Schedule A line 3 gives no number of decimal places. Default: the stated fraction, as written (0.2125). The products round to the nearest dollar.
12. **The header.** Done. It prints the names on the return and the taxpayer's SSN, as Form 5713 does. One schedule for a joint return. The schedule has no rows that repeat: one line per benefit, so no copies.
13. **Taxes denied credit may be deductible.** Not now: the deduction is a Schedule A (Form 1040) change, outside this form. "Section 275(a)(4) and section 78 shall not apply to any amount of taxes denied credit under subsection (a)" (`usc-26-2025::sec::s908::b`). The engine does not deduct them on Schedule A. Changes dollars for a taxpayer who itemizes.

### Links to join

Not now: Schedules A and B (Form 5713) get their rules in other branches at the same time, and Form 5713 is not edited on this branch.

- **Schedule A (Form 5713) line 3 → `boycottFactor`.** Lines 2a(2), 3a(4), 4a(2) and 6b read the stated factor. When Schedule A has rules, its line 3 replaces the answer.
- **Schedule B (Form 5713) line o → `attributableForeignTaxes`, `attributableSubpartFIncome`, `attributableIcDiscIncome`.** Lines 2b, 3b and 4b read the stated totals (columns (4), (5), (6)). When Schedule B has rules, its line o replaces them; column (4) also needs its split by Form 1116 category (item 5).
- **Line 6c → Form 8873 line 50.** Form 8873 line 50 is a stated amount today (`boycottAndBribesReduction`), boycott and bribes together. A join adds line 6c to it.
- **Form 5713 line 6a with the attributable method (a wrong value today).** Line 6a is "the foreign tax credit before adjustment" (`irs-5713-inst-2025::sec::line-6a::b01`), and `federal/5713/bindings.ts` `line6a` reads Form 1116 line 32 from `form1116Set(form, info)`. With the attributable method that set has the line 12 reduction in it. In marillin line 6a prints $1,600; the right amount is $4,200 (line 32 with no line 12 reduction, the smaller of $4,200 and $7,395). No tax dollars: Form 5713 sends no amount to another form. The fix is one change in `federal/5713/bindings.ts`: `form1116Set(form, withoutBoycottReduction(info))`, with `withoutBoycottReduction` from `federal/1116/credit.ts`. It changes marillin's expected line 6a and its Form 5713 golden PDF.
- **Lines 3a(5) and 3b → Form 5471 Worksheet A line 22; lines 4a(3) and 4b → the IC-DISC's Schedule J.** The engine fills neither (federal/5713/QUESTIONS.md, item 4), so this boycott income reaches no line of Form 1040.

## Pattern change

### Proposals for a discussion

- **Ask for the tax-effect fact with the election.** Before: a report with an agreement and the election (no Form 1116) makes Schedule 3 line 1 a named gap, and no filed form asks for the fact. After: Schedule C files on every report with an agreement and a tax benefit, and asks for the fact; this changes laras's pending answers and the Form 5713 test that expects none.

## Second opinions

- Blind fill (15 cases, `.scratch/blind`): three differences, no blank-against-0 ones. Case 2 (two Forms 1116, line 20 limits the credit): line 2a(1) $7,000 (engine) against $9,000 (blind), so line 2a(3) and Form 1116 line 34 $1,050 against $1,350, and Form 1116 line 35 and Schedule 3 line 1 $5,950 against $5,650; item 1, the engine keeps decision 5713-schedule-c-1. Case 4: line 3a(3) and line 3a(5) 0 against −$2,000 and −$1,000; item 6, the engine keeps the floor. Case 11: line 1b checked against blank; the case told the preparer to fill line 2b only, and line 1 says "check one" (`irs-5713-schc-form-2025::sec::face-page-1::b01`), so the engine is right. Every other line of the 15 cases agreed, including the election (case 14, $200) and the attributable taxes on line 12 (cases 8 and 9).
- PolicyEngine-US 2.155.1 (commit c44636b2b7): it does not model the boycott provisions (no variable or parameter names a boycott, section 908 or section 999). `foreign_tax_credit` is the smaller of a bare input, `foreign_tax_credit_potential`, and the tax before credits. No constant and no formula to compare.
- IRS Direct File (issue #140): no checkout in this worktree. Not compared.

## Confidence by field group

| Field group                    | Confidence                                                                       |
| ------------------------------ | -------------------------------------------------------------------------------- |
| Header                         | Stated rule (as Form 5713)                                                       |
| Line 1a, 1b                    | Stated rule (the stated method)                                                  |
| Lines 2a(1) to 2a(4)           | Stated rule; decision 5713-schedule-c-1 (line 33); own reading with the election |
| Line 2b                        | Stated rule; own reading (the split by category)                                 |
| Lines 3a(1) to 3a(5), 3b       | Stated rule, stated amounts; own reading (3a(3) at least 0)                      |
| Lines 4a(1) to 4a(3), 4b       | Stated rule, stated amounts                                                      |
| Line 5                         | Stated rule: blank for an individual                                             |
| Lines 6a to 6c                 | Stated rule; no scenario                                                         |
| Form 1116 lines 12, 14, 34, 35 | Stated rule                                                                      |

No published example with numbers exists for this schedule (the corpus and its instructions have none).
