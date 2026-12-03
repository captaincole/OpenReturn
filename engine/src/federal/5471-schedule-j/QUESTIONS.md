# Schedule J (Form 5471): open questions

Schedule J reports a controlled foreign corporation's accumulated earnings and profits (E&P), by kind, in its functional currency. Every stated amount is the filer's answer from the corporation's books, in the fact `foreign_corporation.<slug>.schedule_j`. The engine adds the figured lines and the TOTAL copy. No amount reaches Form 1040. The law library was not read: no question here turns on the statute.

## Two texts conflict

1. **5471-schedule-j-1: column (f) on every line.** The instructions use column (f) for "the opening and closing balances" (`irs-5471-inst-2025::sec::part-i-accumulated-e-p-of-controlled-foreign::b07`). The form has a column (f) box on every line, and line 9 column (f) must equal Schedule R's column (d) total (`::line-9-3::b01`). The engine prints every line. No dollars on the return. Recorded in `DECISIONS.md`.

## Should we do this now

Items 1 to 15 are doubts with no conflicting text. Each is done: the engine applies the reading it names, and a unit test holds it. Items 16 to 19 are not done, each with its reason.

1. **Part II line 3 prints as a negative number.** The form says "Subtractions (amounts recaptured in current year)" and "Balance at end of year (combine lines 1 through 3)" (`irs-5471-schj-face-2025::sec::face-part-ii::b01`). The instructions have no Part II text. "Combine" adds signed amounts, as in Part I, so line 3 is stated zero or less; a positive line 3 is a gap. No dollars on the return.
2. **The TOTAL copy leaves Part II blank.** The TOTAL Schedule J "aggregates all amounts listed for each line and column in Part I of all other Schedules J" (`irs-5471-inst-2025::sec::schedule-j::b03`). Part II is not named, so each category's copy prints its own Part II and the TOTAL copy prints none. No dollars.
3. **Column (d) of lines 2a, 5b and 13 is figured.** Each instruction says column (d) holds the other columns' amount with the other sign (`::line-2a-3::b01`, `::line-5b-3::b01`, `::line-13-2::b01`). The engine figures it and does not read a stated column (d) on these lines. No dollars.
4. **Line 5a in any column.** Line 5a says "Negative amounts are hovering deficits reported in column (d) of line 5a" (`::line-5a-2::b01`). Line 5b moves "the deficit reported on line 5a of column (a), (b), or (c)" to column (d) (`::line-5b-3::b01`). The engine prints line 5a as stated, in any column, and figures only line 5b column (d). No dollars.
5. **A stated amount with the wrong sign is a gap.** Where an instruction fixes a sign ("Report actual distributions as negative numbers", `::line-9-3::b01`; lines 1a (d), 2a, 2b (d), 4, 5b, 8, 10, 11 and 13), a stated amount of the other sign is `unsupported`, and so is every total that adds it. The engine does not flip the sign. No dollars on the return.
6. **Line 1a column (d) is zero or less; line 1b column (d) is not checked.** "Such amounts are reported as negative numbers" (`::lines-1a-through-1c::b01`) is about the balance brought forward. An adjustment on line 1b can go either way. No dollars.
7. **Line 14 column (f) prints 0 when nothing is stated.** It is the closing balance, and "When a schedule is required but all amounts are zero, the schedule should still be filed with one or more zero amounts" (`::who-must-file::b01`). Every other empty cell stays blank. No dollars.
8. **The separate category codes.** Line a takes a code of the Form 1118 instructions (`irs-1118-inst-2025::sec::code-category-of-income::b01`), except foreign branch and section 951A category income (`::schedule-j::b02`). The engine allows PAS, GEN, 901j, RBT PAS and RBT GEN. It reads RBT FB and RBT 951A as foreign branch and section 951A category income, so they have no Schedule J; any other code is a gap on line a. Own reading. No dollars.
9. **Line b only with code 901j.** Form 1118 asks a country code for an RBT code too, but Schedule J line b says "If code 901j is entered on line a" (`::schedule-j::b02`). The engine prints line b for 901j only, and a 901j category without its country code waits for it. No dollars.
10. **The copies' order.** The instructions give none. The engine prints the categories in the order stated, then the TOTAL copy. No dollars.
11. **Only a required Schedule J prints.** The chart requires Schedule J of Categories 1a, 4 and 5a (`::schedule-a::b01`). A Schedule J fact for a corporation whose Form 5471 copy is Category 3 only, or a dormant corporation's summary filing, prints nothing. No dollars.
12. **The check box is one answer per corporation.** It prints on every copy of that corporation, the TOTAL copy too. No dollars.
13. **Two categories with the same code are not checked.** The filer states each category once. No dollars.
14. **Each stated cell rounds to whole units before the lines add.** The Form 5471 instructions give no rounding rule. The engine rounds each stated cell to the nearest unit (50 hundredths up), and lines 1c, 7, 14 and column (f) add the printed cells (AGENTS.md, "Lines that the form defines as arithmetic on other lines use those lines' rounded values"). Blind case 15: line 3 of 1,234.50 prints 1,235 and line 6 of -0.40 prints 0, so line 14 is 1,235; adding the cents first gives 1,234. One unit on line 14.
15. **Line 2b outside column (d) is a stated answer.** Line 2b's instruction names only column (d): "This line of column (d) accounts for foreign income taxes that are suspended in the current tax year. Report such amounts as negative numbers" (`::line-2b-3::b01`). It does not say where the disallowed deduction for those taxes goes. The engine reads a stated line 2b amount in columns (a), (b), (c) or (e) with no sign check, and figures nothing there. Blind case 4: a stated 2,500 in column (a) raises line 7 column (a) from 44,000 to 46,500.

16. **The statements for lines 1b, 6 and 12.** Each line says "attach statement" (`irs-5471-schj-face-2025::sec::face-part-i::b01`). The engine prints the stated amount and no statement. Not now: the statement explains the books, and the fact holds only the amount.
17. **The links to other schedules.** Joined (2026-11-29, `sources.ts`): line 3 is separate Schedule H line 5c of its category, in column (a), when Schedule H files for the corporation; line 9 column (f) of the TOTAL copy (or the only copy) must equal minus separate Schedule R's column (d) total, and a stated line 9 that adds to another amount is a gap. A Category 1a filer files neither Schedule H nor Schedule R, so its stated line 3 and its own line 9 stay the source. An RBT category has no Schedule H line, so its line 3 and its base category's are gaps. Column (e) stays listed below.
18. **The aginor filer's own GILTI.** His corporation has section 951A PTEP on line 8 column (e)(viii), but his return has no Form 8992 and no Schedule 1 line 8o. Not now: Form 8992 has no rules, and Form 5471 already lists the gap (`federal/5471/QUESTIONS.md`, item 18). The scenario README says that his own inclusion is zero.
19. **Two corporations.** Each Form 5471 copy that requires Schedule J prints its own copies, in the order of the Forms 5471, each with its own header and check box. Done: a unit test holds it.

The blind fill (2026-11-29, 15 cases) matched the engine on every amount. Its only other difference was case 12, line 7 column (f): the blind fill printed 0 and the engine leaves it blank (doubt 7: line 14 column (f) is the one zero amount).

## Links to join

Each line below is a stated answer today. Line 3 and line 9 column (f) are joined (item 17). The texts below give no equality, or the other amount is not on this return, so they stay listed.

| Schedule J line | Comes from or must agree with |
| --- | --- |
| Line 8, column (e)(viii) | Section 951A inclusions; need not equal separate Schedule I-1 tested income (`::line-8-3::b01`) |
| Column (e), all lines | Separate Schedule P, Part I: "If a U.S. shareholder wholly owns the CFC, Schedule P should include the same information reported in column (e) of Schedule J, Part I" (`::schedule-p::b01`) |
| Line 1a, every column | Last year's Schedule J line 14 (`::line-1a-4::b01`) |
| Part II line 1 | Last year's Part II line 4 |
| Part II lines 2 and 3 | Form 5471 Schedule I and Worksheet A: the recapture is "income that is recaptured as subpart F income in the current-year" (`::line-2-4::b01`, separate Schedule Q line 2) |

## Second opinions

- **PolicyEngine-US 2.155.1 (commit c44636b2b7)** does not model Schedule J. Its `variables/gov/irs` and `parameters/gov/irs` have no controlled foreign corporation, earnings and profits, subpart F, section 951A or previously taxed earnings concept. Nothing to compare.
- **IRS Direct File** does not cover Form 5471, and the repo has no checkout of its tax logic. Nothing to compare.

## Pattern change

None. Schedule J uses the parent's part fact (`foreign_corporation.<slug>.schedule_j`) and the copies mechanism as they are.

## Proposals for a discussion

None.

## Confidence by field group

| Field group | Confidence |
| --- | --- |
| Header: filer, corporation, reference ID | Stated rule (`::schedule-j::b01`), from Form 5471's fact |
| Line a and line b | Stated rule; the list of codes is own reading (doubt 8) |
| Check box | Stated rule (`::part-i-accumulated-e-p-of-controlled-foreign::b01`) |
| Part I stated lines 1a, 1b, 2a, 2b, 3, 4, 5a, 5b, 6, 8 to 13 | Stated answers; sign rules stated (doubt 5) |
| Lines 1c, 7, 14 | Published example with numbers (line 6 example, `::line-6-6::b02`; Schedule P example, `::schedule-p::b03`) and the form's arithmetic |
| Column (d) of lines 2a, 5b, 13 | Stated rule (doubt 3) |
| Column (f) | Published example with numbers (Schedule P example) and decision 5471-schedule-j-1 |
| TOTAL copy | Stated rule (`::schedule-j::b03`); Part II blank is own reading (doubt 2) |
| Part II | The form's arithmetic; the sign of line 3 is own reading (doubt 1) |
