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
- Its filing marks the return as one with a section 962 election (`federal/section962.ts`). Schedule 1 lines 8n and 8o are then blank, and Form 1040 line 16 adds the election's tax (`federal/section962Tax.ts`): the section 78 amounts of Schedule A column 3(b) are part of the income taxed at 21%, and Part III line 10, never more than that tax, is the credit (rows 1040-2 and 1040-3 of `federal/1040/DECISIONS.md`). The form sends nothing to Schedule 3. Lines 8a and 10 stay stated answers; for an elector they are the section 962 taxable income and its tax (`irs-pub-514-2025::sec::limit-on-the-credit::b02`).
- Lines that the instructions take from Schedules I, J and K read those schedules when they file for the category (`links.ts`, "Links to join" below); the stated answer is read only when the schedule does not file. A schedule that waits makes the form wait for the same answers; a schedule's gap is the gap of the line and of the lines that use it, and of Part III.

Each item keeps its number (1 to 20), so other notes can name it.

## Two texts conflict

Decided by the author, each with a `DECISION` comment and a row in `DECISIONS.md`:

- **1118-1**: the places of the five ratio columns of Schedules C, D and E (three, from the examples). `lines.ts`.
- **1118-2**: the one box on the last line of Schedule E, Part I holds the total of column 11. `deemedPaid.ts`.
- **1118-3**: the section 78 gross-up of Schedule A column 3(b) is Schedule C column 10, not column 7. `copy.ts`.
- **1118-4**: the totals line of Schedule A column 17 adds the lines' column 17, so a RIC or HTKO line reaches Part II line 7. `scheduleA.ts`.

Two texts that differ in words but not in dollars keep a default here, with no row (`docs/rule-decisions.md`: a reading that changes no dollars is a doubt):

- **(1) The NOL line.** "Report any NOL carryover on a single line ... enter 'NOL' in column 1(b), and report the total in column 15" (`::code-aggregate-foreign-source-income::b02`), but "only enter an amount on the totals line of column 15" (`::b16`). Default: the totals line only. No dollars change: column 16 adds the same total.
- **(2) Line 8b names old lines.** "include as a negative adjustment on line 8b these expense amounts from Schedule H, Part II, lines 5 and 6" (`::line-8b::b01`). The face now says Schedule H, Part II, line 4 and Part III, line 3 (`irs-1118-face-2025::sec::face-part-ii-5::b01`). Default: the face's lines. No dollars change.
- **(11) The "951A" line.** The face of Schedule D says "the line with '951A' in column 2 of Schedule A" (`face-part-ii-2::b01`); the instructions put the code in column 1(b) (`::code-aggregate-foreign-source-income::b04`). Default: column 1(b). No dollars change.
- **(17) Schedule H, Part I, line 7.** The face: "add lines 6a(7), 6b(7), 6c(7), 6d(7), and 6e(7)). This should equal the amount entered on line 5d of this column" (`irs-1118-face-2025::sec::face-part-i-7::b02`). Line 5d apportions only line 3 ("Multiply the result by the line 3 R&E deductions", `::line-5d-3::b01`), and each line 6x(7) also adds its share of line 2b, so the two differ by line 2b when a product line is performed mostly abroad. The engine follows the arithmetic: in `moridin`, product line 2 prints 121,875 on line 7 against 46,875 on line 5d (the 75,000 of line 2b). Line 7 goes to no other line: column 14 of Schedule A takes each line 6x(7) itself.

The statute against the form, for `docs/law-findings.md`:

- **(13) 80% or 90%.** Schedule D column 4 multiplies by 80% for 2025 (`face-part-ii-2::b01`). The law library's section 78 reads "90 percent of" in section 960(d)(1) (`usc-26-2025::sec::s78::text`): the text after the 2025 law, for tax years after 2025. The engine follows the 2025 form.

## Should we do this now

- **(3) Line 9 when line 7 is 0 or less.** Done. The face divides line 7 by line 8c and enters 1 when line 7 is greater (`face-part-ii::b02`). With a foreign loss the engine enters 0. The credit is 0 either way.
- **(4) Line 14 and Part III line 10 below 0.** Done. Reductions above the taxes make line 6 negative, and a boycott reduction can exceed Part III line 8. Default: 0. The credit is never negative.
- **(5) Schedule H line 5.** Done. Lines 5a to 5c are the foreign amounts in total; lines 6a to 6e split them by category. Default: line 5 is the sum of the line 6 groups, so the filer states each amount once. No dollars change when the inputs agree.
- **(6) Schedule H line 6 shares.** Done. "the line 2b amount is apportioned ratably based on the relative amounts of gross receipts" (`::lines-6a-6-6b-6-6c-6-6d-6-and-6e-6::b01`). Default: each category's receipts over line 5d column (ii). Each share rounds on its own, so the shares can differ from line 2b by $1.
- **(7) Schedule H, Part II columns (c) to (e) on line 3** are stated amounts. Not figured now: "Enter on lines 3a through 3e the amount of expenses apportioned" and "Attach a schedule that explains in detail how" (`::lines-3a-through-3f-3::b01`, `::b02`) give no formula. Only the interest columns (b) are figured from the assets (`::lines-3a-through-3f-2::b01`).
- **(8) Where Schedule H prints.** Done. "Complete ... Schedule H ... only once" (`::how-to-complete-form-1118::b01`) does not say on which copy. Default: the summary copy, with Part III.
- **(9) One Schedule B line for each Schedule A line.** Not now: a second country on one income ("enter the letter corresponding to that income on multiple lines", `::schedule-b::b02`) needs a Schedule B line with no Schedule A line of its own, a new shape of the fact kind that no case asks for yet. The engine gives each Schedule A line one Schedule B line of the same letter.
- **(10) Column 2(b)(2).** Not now. "Enter the PTEP group code associated with the column 2(a) line amount" (`::schedule-b::b05`); the amount is column 2(b)(1). The engine figures the group of the Schedule E lines whose column 14 is on the line, but the catalog types these boxes as amounts, so the code is unsupported when there is one: a catalog rebuild belongs to the `catalog-form-fields` skill and changes the form's catalog-fill golden (Pattern change, Column 2(b)(2)).
- **(12) Schedule C column 8(b)** translates at "the appropriate exchange rate specified in section 989(b)" (`::schedule-c::b06`). Done for a CFC year that ends in December 2025: the IRS yearly average (`currency/rates.ts`, the repository's rate source); a U.S. dollar currency needs none. Not now for another year end: the repository has no average for a fiscal year, so that cell is unsupported.
- **(14) Schedule E columns 12, 13, 15 and 16** are stated. Not figured now: the instructions say "Report the amount disallowed" and give no formula (`::part-i-taxes-paid-accrued-and-deemed-paid::b05`, `::b06`). Schedule G lines F and H add their totals (`::schedule-g::b02`, `::b03`).
- **(15) Dates.** Done. With the paid method only the date paid prints; "If a credit for taxes accrued is claimed, show both" (`::schedule-b::b03`).
- **(16) Two Schedule A lines with one identifying number.** Done for Schedule C; not now for Schedule E. Schedule A asks for "a separate line for each type of gain" (`::code-aggregate-foreign-source-income::b08`), so a CFC can have an inclusion line and a currency gain line. Each Schedule C amount goes on "the line in Schedule B, Part I, that corresponds with the identifying number" (`irs-1118-face-2025::sec::face-part-iii::b02`): one line. The engine puts Schedule C on the one line of that number with an inclusion in column 3(a), since the gross-up is taken "with respect to inclusions under section 951(a)(1)" (`::code-aggregate-foreign-source-income::b06`). A Schedule E distribution has no inclusion to point to a line, so a number with two lines and a Schedule E line is unsupported, as are two lines with inclusions, and two "951A" lines with a Schedule D tax ("report the inclusion under section 951A on a single line", `::b03`).
- **(18) Schedule G line B when Schedule I's line 4 is 0.** Done. "Enter here and on Schedule G, line B" (`irs-1118-schi-form-2025::sec::face-part-ii::b01`). A line 4 of 0 reduces nothing, so line B stays blank, as it is for a category with no Schedule I. No dollars change. In `timolan` the foreign branch category's Schedule G stays blank.
- **(19) Line 5's carrybacks.** Done, with a default. The face adds "any carrybacks to the current tax year" (`irs-1118-face-2025::sec::face-part-ii::b01`), and Schedule K line 3 is "combined with carrybacks" only "if filing an amended return" (`irs-1118-schk-inst-2025::sec::line-3::b01`). A carryback into 2025 comes from a later year, so it arises only on an amended 2025 return, which the engine does not prepare. Default: line 5 is Schedule K's part plus Schedule I's part. No dollars change on an original return.
- **(20) Line 5 while Schedule K asks for its history.** Done. A category with excess foreign taxes this year and no Schedule K answers files Schedule K, which asks for them (its QUESTIONS.md, item 1). Line 5 waits for that answer: lines 5 and 6 stay blank, and the form lists the Schedule K fact. Line 14 is line 13 either way: the taxes on lines 1a to 4 already exceed it, and a carryover only adds to them. A carryover stated on this form with no Schedule K answers (`carryover`) makes the whole form wait, since the credit can depend on it.

## Pattern change

- **A section 962 computation** (Proposals, item 1). Done (2026-12-03, `federal/section962Tax.ts`): Form 1040 line 16 adds the tax at the corporate rate on the inclusions, less the Form 1118 credit, with "962".
- **Column 2(b)(2) as text** (Proposals, item 2). Before: the catalog types the three boxes and their total as amounts, so the PTEP group code is unsupported. After: a catalog rebuild types them as text, and the engine prints the code it already figures.
- **Attached pages** (Proposals, item 3). Before: a table with more lines than the form prints makes the copy unsupported. After: the engine writes the attached or computer-generated schedule the instructions allow (`::schedule-h::b01`), and the copy computes.

## Links to join

These lines take amounts from other forms. A joined line reads the other form when it files for the category (`links.ts`); its stated answer stays the source only when it does not.

| Line | From | Stated as | State |
| --- | --- | --- | --- |
| Schedule B, Part II, line 5 | Schedule K (Form 1118), line 3, column (xiv), plus Schedule I (Form 1118), Part III, line 3 | `carryover` | Joined (2026-11-29). Each part comes from its schedule; `carryover` is the Schedule K part only when Schedule K does not file for the category (a section 951A category, or its decision of false). A `carryover` with no Schedule K answers files Schedule K, which asks for the history (Schedule K's QUESTIONS.md, item 1). |
| Schedule B, Part II, line 7 | Schedule J (Form 1118), Part I, line 11, when Schedule J is required | `scheduleJIncome` | Joined (2026-11-29). Schedule J is required when it files; then every category takes its column. |
| Schedule G, line B | Schedule I (Form 1118), Part II, line 4 | `reductions.foreignOilAndGas` | Joined (2026-11-29), for a category with a Schedule I; a line 4 of 0 leaves line B blank (item 18). |
| Schedule G, line C | Schedule C (Form 5713), line 2b | `reductions.boycott` | Not joined: see below. |
| Schedule B, Part III, line 9 | Schedule C (Form 5713), line 2a(3) | `boycottReduction` | Not joined: see below. |
| Schedule D, columns 5 and 6 | Schedule A (Form 8992), columns (e) and (c) | `proRataTestedIncome`, `testedIncome` | Not joined: see below. |
| Schedule D, Part II, column 1 | Form 8992, Part II, line 5 | `scheduleD.inclusions` | Not joined: see below. |
| Schedule D, column 8 | Schedule Q (Form 5471), line 3, column (xii) | `testedForeignIncomeTaxes` | Not joined: see below. |
| Schedule C, column 6 | Schedule Q (Form 5471), column (xvi) | `netIncome` | Not joined: see below. |

Why the rest stay stated:

- **Schedule C (Form 5713).** The engine's Schedule C is an individual's: line 2a(1) is Form 1116 line 33 (its decision 5713-schedule-c-1), and line 2b's split by category is a split among Form 1116's categories (`federal/5713-schedule-c/family.ts`). For Form 1118, line 2a(1) is "the amount from line 7, Part III, Schedule B, of Form 1118" (`irs-5713-schc-form-2025::sec::line-2a-1::b01`), and line 2b goes "on line C, Schedule G" (`::line-2b::b01`). So the texts do apply to an elector's Form 1118, but joining needs Schedule C to read Form 1118 Part III line 7, a read the schedule does not have, and a rule for an individual with both Form 1116 and Form 1118: line 2a(1) is the credit "from Form 1116 or 1118 ... and/or" the other, and line 2b's "appropriate part" splits one total among both forms' categories. No text gives that split, and no scenario has both forms. The two texts also name different lines for line 2a(3): "enter the reduction on line 8, Part III, Schedule B" (`::line-2a-3::b01`, the 2018 numbering) and "enter the amount from line 2a(3) of Schedule C (Form 5713) on line 9" (`irs-1118-inst-2025::sec::line-9-2::b01`); the engine uses line 9, the 2025 face's boycott line. No dollars change while the amount is stated.
- **Schedule A (Form 8992) and Form 8992 line 5.** The texts give an equality: column 5 is "the amount reported in Schedule A (Form 8992), column (e), for the CFC", column 6 "Schedule A (Form 8992), column (c)" (`irs-1118-inst-2025::sec::part-i-foreign-corporation-s-tested-income::b02`), and Part II column 1 "the GILTI ... from Form 8992, Part II, line 5" (`::part-ii-foreign-income-tax-deemed-paid::b02`). The rows could be matched by the identifying number, which both facts hold. But Schedule D is completed "for each applicable separate category" (`::how-to-complete-form-1118::b01`), and Form 8992 has no category: its column (e) is the CFC's whole pro rata tested income, and line 5 the whole GILTI. The section 951A category leaves out passive category income, so a CFC with passive tested income has Schedule D lines on two copies, and the equality holds only when all of it is in one category. The engine's Form 8992 also names its shareholder (the taxpayer or the spouse), and the Form 1118 filer fact holds only a name and a number. A join needs a rule for both, and no scenario has both forms (the Form 1118 scenarios fill a corporation's form as a fixture; the engine's Form 8992 is the individual's own). With the election, Form 1040 line 16 reads Form 8992 line 5 itself (`federal/section962Tax.ts`).
- **Schedule Q (Form 5471).** Column 8 is "the CFC's tested foreign income taxes from Schedule Q (Form 5471), line 3, column (xii)" (`::part-i-foreign-corporation-s-tested-income::b02`). Schedule Q is completed for each category, and its one export, `form5471ScheduleQGroupTotals` (`federal/5471-schedule-q/copies.ts`), adds all of a corporation's Schedules Q, so it is not the one category's line 3 column (xii). Schedule C column 6 is not an equality: "In general, the amount entered on a given line will be equal to the total of all amounts in column (xvi) of Schedule Q" (`::schedule-c::b05`).

## Second opinions

- **PolicyEngine-US 2.155.1** (commit c44636b2b7): not modeled. Its foreign tax credit (`credits/foreign_tax/`) is the Form 1116 credit, with the foreign tax as a bare input capped at the tax before credits. It has no variable or parameter for Form 1118, section 960 deemed paid taxes, the section 78 gross-up or a section 962 election. Nothing to compare.
- **IRS Direct File**: not compared. The repository names it (issue #140) but has no checkout, and its scope does not reach the foreign tax credit forms.
- **Blind fill** (15 cases, 66 values, from the blank form and the instructions only): every value matches the engine. The preparer's doubts are items 1, 2, 3, 4 and 6 above and decisions 1118-1 and 1118-4.

## Proposals for a discussion

1. **A section 962 computation.** Done (2026-12-03, `federal/section962Tax.ts`). Before, the form's filing made Form 1040 line 16 and Schedule 1 lines 8n and 8o named gaps. The text below is the plan it followed. To compute an elector's tax the engine would need: the section 951(a) inclusions and the GILTI inclusion as the individual's facts (Form 5471 Schedule I and Form 8992 carry them), the section 250 deduction (Form 8993), the tax at the section 11 rate on those amounts, the Form 1118 credit against that tax, and a new Form 1040 line 16 part ("962", box 3) with its statement. It would also move those inclusions out of the Form 1116 limitation (`irs-pub-514-2025::sec::limit-on-the-credit::b02`). That is a new layer between Forms 5471, 8992 and 1040, so it waits for a person.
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
