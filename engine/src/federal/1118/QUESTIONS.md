# Form 1118: open questions

## Who files, and what an individual attaches

- A corporation files Form 1118 when it "elects the benefits of the foreign tax credit under section 901" (`irs-1118-inst-2025::sec::who-must-file::b01`). It files one Form 1118 for each separate category (`::categories-of-income::b01`).
- An individual files it only with a section 962 election: "individuals must complete and attach a Form 1118 to their income tax return if they make the election under section 962 to be taxed at corporate rates on the amount they must include in gross income under sections 951(a) and 951A" (`::who-must-file::b02`). The Form 1116 instructions say the same: "If you make this election, you must claim the credit by filing Form 1118" (`irs-1116-inst-2025::sec::foreign-taxes-eligible-for-a-credit::b02`).
- What the elector attaches, by the texts: the Forms 1118 "as applicable", and "the statement required under Regulations section 1.962-2", which lists the section 951(a) amount, the GILTI inclusion, the section 250 deduction, the credit taken and the U.S. tax on the amounts subject to section 962 (`irs-pub-514-2025::sec::you-must-have-paid-or-accrued-the::b04`, `::b05`). The elector completes Schedule C (`irs-1118-inst-2025::sec::schedule-c::b01`) and Schedule D (`::column-entry-7::b02`). On Form 1040, the tax of the election, "reduced by the amount of any foreign tax credits claimed on Form 1118", goes on line 16 with box 3 and "962", and a statement shows how it was figured (`irs-1040-inst-2025::sec::line-16::b01`). Form 5471 Schedule Q treats the elector as a corporate U.S. shareholder for section 960 (`irs-5471-inst-2025::sec::schedule-q::b01`).
- What the texts leave open: which header number an individual enters in the box "Employer identification number" (the engine prints the stated number); and the elector's line 8a and line 10. Pub. 514 says the denominator is "your total section 951(a) amount and GILTI inclusion less your section 250 deduction" (`irs-pub-514-2025::sec::limit-on-the-credit::b02`), and the 1118 instructions only say "taxable income from the corporation's tax return". The engine takes both lines as stated answers.

## What the engine does

- The form files only by the decision `decisions.scope.must_file_1118`. No fact files it, and an individual's own foreign taxes stay on Form 1116.
- The answers are the filer's own facts (`facts/kinds/corporateForeignTaxCredit.ts`): `corporate_ftc.filer` (header, lines 8a, 8b and 10, Part III line 9), one `corporate_ftc.category.<slug>` for each category, and `corporate_ftc.schedule_h`. No official document holds them.
- One copy for each category; the copy with the largest Part II line 14 is the summary copy, with Part III and Schedule H (`::part-iii-summary-of-separate-credits::b01`). Later copies print pages 1 to 7.
- The form sends nothing to Form 1040 or Schedule 3: the engine does not compute the tax of a section 962 election (no rule names section 962 today).

## Doubts with no conflicting text

1. **The NOL line.** "Report any NOL carryover on a single line ... enter 'NOL' in column 1(b), and report the total in column 15" (`::code-aggregate-foreign-source-income::b02`), but "only enter an amount on the totals line of column 15" (`::b16`). Default: the totals line only. No dollars change: column 16 adds the same total.
2. **Line 8b names old lines.** "include as a negative adjustment on line 8b these expense amounts from Schedule H, Part II, lines 5 and 6" (`::line-8b::b01`). The face now says Schedule H, Part II, line 4 and Part III, line 3 (`irs-1118-face-2025::sec::face-part-ii-5::b01`). Default: the face's lines. No dollars change.
3. **Line 9 when line 7 is 0 or less.** The face divides line 7 by line 8c and enters 1 when line 7 is greater (`face-part-ii::b02`). With a foreign loss the engine enters 0. The credit is 0 either way.
4. **Line 14 and Part III line 10 below 0.** Reductions above the taxes make line 6 negative, and a boycott reduction can exceed Part III line 8. Default: 0. The credit is never negative.
5. **Schedule H line 5.** Lines 5a to 5c are the foreign amounts in total; lines 6a to 6e split them by category. Default: line 5 is the sum of the line 6 groups, so the filer states each amount once. No dollars change when the inputs agree.
6. **Schedule H line 6 shares.** "the line 2b amount is apportioned ratably based on the relative amounts of gross receipts" (`::lines-6a-6-6b-6-6c-6-6d-6-and-6e-6::b01`). Default: each category's receipts over line 5d column (ii). Each share rounds on its own, so the shares can differ from line 2b by $1.
7. **Schedule H, Part II columns (c) to (e) on line 3** are stated amounts: "Enter on lines 3a through 3e the amount of expenses apportioned" and "Attach a schedule that explains in detail how" (`::lines-3a-through-3f-3::b01`, `::b02`). Only the interest columns (b) are figured from the assets (`::lines-3a-through-3f-2::b01`).
8. **Where Schedule H prints.** "Complete ... Schedule H ... only once" (`::how-to-complete-form-1118::b01`) does not say on which copy. Default: the summary copy, with Part III.
9. **One Schedule B line for each Schedule A line.** "If foreign tax was paid to more than one country on the same income, enter the letter corresponding to that income on multiple lines" (`::schedule-b::b02`). The engine gives each Schedule A line one Schedule B line of the same letter; a second country on one income cannot be stated.
10. **Column 2(b)(2).** "Enter the PTEP group code associated with the column 2(a) line amount" (`::schedule-b::b05`); the amount is column 2(b)(1). Default: the group of the Schedule E lines whose column 14 is on the line. The catalog types these boxes as amounts, so the code is unsupported when there is one (Proposals, item 2).
11. **The "951A" line.** The face of Schedule D says "the line with '951A' in column 2 of Schedule A" (`face-part-ii-2::b01`); the instructions put the code in column 1(b) (`::code-aggregate-foreign-source-income::b04`). Default: column 1(b). No dollars change.
12. **Schedule C column 8(b)** translates at "the appropriate exchange rate specified in section 989(b)" (`::schedule-c::b06`). Default: the IRS yearly average for a CFC year that ends in December 2025 (`currency/rates.ts`, the repository's rate source); a U.S. dollar currency needs none; another year end is unsupported. Only that cell changes.
13. **80% or 90%.** Schedule D column 4 multiplies by 80% for 2025 (`face-part-ii-2::b01`). The law library's section 78 reads "90 percent of" in section 960(d)(1) (`usc-26-2025::sec::s78::text`): the text after the 2025 law, for tax years after 2025. The engine follows the 2025 form. For `docs/law-findings.md`.
14. **Schedule E columns 12, 13, 15 and 16** are stated: the instructions say "Report the amount disallowed" and give no formula (`::part-i-taxes-paid-accrued-and-deemed-paid::b05`, `::b06`). Schedule G lines F and H add their totals (`::schedule-g::b02`, `::b03`).
15. **Dates.** With the paid method only the date paid prints; "If a credit for taxes accrued is claimed, show both" (`::schedule-b::b03`).

## Links to join

These lines take amounts from other forms. Each is a stated answer now; join it when the other form has rules.

| Line | From | Stated as |
| --- | --- | --- |
| Schedule B, Part II, line 5 | Schedule K (Form 1118), line 3, column (xiv), plus Schedule I (Form 1118), Part III, line 3 | `carryover` |
| Schedule B, Part II, line 7 | Schedule J (Form 1118), Part I, line 11, when Schedule J is required | `scheduleJIncome` |
| Schedule G, line B | Schedule I (Form 1118), Part II, line 4 | `reductions.foreignOilAndGas` |
| Schedule G, line C | Schedule C (Form 5713), line 2b | `reductions.boycott` |
| Schedule B, Part III, line 9 | Schedule C (Form 5713), line 2a(3) | `boycottReduction` |
| Schedule D, columns 5 and 6 | Schedule A (Form 8992), columns (e) and (c) | `proRataTestedIncome`, `testedIncome` |
| Schedule D, Part II, column 1 | Form 8992, Part II, line 5 | `scheduleD.inclusions` |
| Schedule D, column 8 | Schedule Q (Form 5471), line 3, column (xii) | `testedForeignIncomeTaxes` |
| Schedule C, column 6 | Schedule Q (Form 5471), column (xvi) | `netIncome` |

## Second opinions

- **PolicyEngine-US 2.155.1** (commit c44636b2b7): not modeled. Its foreign tax credit (`credits/foreign_tax/`) is the Form 1116 credit, with the foreign tax as a bare input capped at the tax before credits. It has no variable or parameter for Form 1118, section 960 deemed paid taxes, the section 78 gross-up or a section 962 election. Nothing to compare.
- **IRS Direct File**: not compared. The repository names it (issue #140) but has no checkout, and its scope does not reach the foreign tax credit forms.
- **Blind fill** (15 cases, 66 values, from the blank form and the instructions only): every value matches the engine. The preparer's doubts are items 1, 2, 3, 4 and 6 above and decisions 1118-1 and 1118-4.

## Proposals for a discussion

1. **A section 962 computation.** Today the form sends nothing to Form 1040. To compute an elector's tax the engine would need: the section 951(a) inclusions and the GILTI inclusion as the individual's facts (Form 5471 Schedule I and Form 8992 carry them), the section 250 deduction (Form 8993), the tax at the section 11 rate on those amounts, the Form 1118 credit against that tax, and a new Form 1040 line 16 part ("962", box 3) with its statement. It would also move those inclusions out of the Form 1116 limitation (`irs-pub-514-2025::sec::limit-on-the-credit::b02`). That is a new layer between Forms 5471, 8992 and 1040, so it waits for a person.
2. **Column 2(b)(2) as text.** The catalog types the three boxes as amounts; the instructions say they hold a code. A catalog rebuild (the `catalog-form-fields` skill) would let the engine print the code it already figures.
3. **Attached pages.** Schedule A prints 3 lines, Schedules C and E 6, Schedule D 5, Schedule H 2 product lines and 5 categories. More is unsupported, because the engine writes no attachment or computer-generated schedule (`::schedule-h::b01`).

## Confidence

| Field group | Confidence |
| --- | --- |
| Header, lines a to c | stated rule |
| Schedule A, columns 1 to 11 and 13(a) to 13(j) | stated rule (stated answers) |
| Schedule A, columns 12, 13(k), 16, 17 and totals | stated rule (the face's arithmetic); totals of column 17 own reading (1118-4) |
| Schedule A, column 3(b) | own reading (1118-3) |
| Schedule A, column 14 | stated rule (from Schedule H) |
| Schedule B, Part I | stated rule; column 3 and 2(b)(1) from Schedules C to E; 2(b)(2) unsupported |
| Schedule B, Part II | published example (line 9 places); stated rule for the rest |
| Schedule B, Part III | stated rule |
| Schedule C | published example with numbers (Examples 1 and 2); column 8(b) stated rule with a rate decision |
| Schedule D | stated rule; ratio places own reading (1118-1) |
| Schedule E | published example with numbers (Examples 1 to 3); last box own reading (1118-2) |
| Schedule G | stated rule; lines F and H from Schedule E |
| Schedule H, Part I | stated rule (the instructions' worked steps); line 5 own reading |
| Schedule H, Parts II and III | stated rule (the face's steps and the interest example) |
