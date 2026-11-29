# Schedule A (Form 5713) — open doubts

Each item names the text, the default the engine applies, and whether it changes dollars. Schedule A computes the international boycott factor. Schedule C (Form 5713) applies it to the tax benefits, so the factor itself changes no line of Form 1040.

## Two texts conflict

1. **Schedule A with the Schedule B method and a Form 8873 exclusion.** Decided by the author: row 5713-schedule-a-1 in `DECISIONS.md` and the `DECISION` comment in `resolveInfo.ts`. The instruction "You must use the international boycott factor to figure the reduction to foreign trade income qualifying for the extraterritorial income exclusion" (`irs-5713-scha-form-2025::sec::who-must-file::b01`) wins over the face's "Complete only if you are not computing a loss of tax benefits using ... Schedule B" (`face-page-1::b01`). Changes dollars for the exclusion only.

## Should we do this now

No text conflicts in these items. Each one is done: the engine applies the default it names. Items 12, 15 and 17 say why a part of them waits.

2. **Line 3 has four decimal places.** The face says only "divide line 1 by line 2d" (`irs-5713-scha-form-2025::sec::face-page-1::b02`). The widget is a text field with no comb and no length. Section 999(c)(1) says "a fraction" (`usc-26-2025::sec::s999::c-1`). Temp. Reg. 7.999-1(c)(2) states no rounding either (it is not in the law library; read on the web). Default: four places, half up, printed "0.2339", as the engine prints the ratios of Form 1116 and Schedule A (Form 8992). Schedule C multiplies by the printed value. Changes dollars by cents: the fifth place moves a $10,000 credit by at most $0.50.
3. **A rebutted operation has no row.** "Do not include amounts attributable to operations for which you rebutted the presumption" (`line-1::b01`), and the columns hold amounts "attributable to boycotting operations" (`face-page-1::b01`). A rebutted operation is not a boycott operation (`boycott-operations::b01`). So it prints no row, and line 1 (the sum of the totals) leaves it out. Its amounts stay in the stated line 2 (`line-2::b01`). No dollars beyond the stated rule.
4. **One row per operation, not per country.** "Show all boycott purchases, boycott sales, and boycott payroll from one operation on one line" (`columns-1-through-4::b01`). Form 5713 groups one person's operations in one country on one row; Schedule A does not. No dollars.
5. **Column (1) is the operation's country on Form 5713.** Column (1) is "the country that requires participation in or cooperation with an international boycott", which "is not necessarily the country in which the operation takes place" (`columns-1-through-4::b01`). Form 5713 lines 8 to 10 name the operation's country by the same rule, so the engine prints that name. No dollars.
6. **Line 2 is stated, once for every schedule.** Line 2 is "all your purchases, sales, and payroll in or related to all countries other than the United States" (`line-2::b01`). The boycott report lists only operations related to boycotting countries, so the engine cannot add line 2 up. Every copy prints the same line 2. No dollars beyond the stated amounts.
7. **A boycott column above its line 2 total is a gap on line 3.** Purchases from boycotting countries are part of purchases from countries other than the United States, and so on. The engine prints lines 1 and 2 and makes line 3 a gap. A factor above 1 never prints. No dollars on a well-recorded return. The blind fill (2026-11-29, its case 11: boycott payroll $5,000 against $4,000 abroad) divided the lines as stated and printed 0.2778. The engine keeps the gap: line 2 holds "all your purchases, sales, and payroll in or related to all countries other than the United States" (`line-2::b01`), so a stated line 2c under the boycott payroll contradicts the text, and the engine does not print a factor from amounts it knows are wrong.
8. **Line 2d of 0.** With no purchases, sales or payroll abroad, line 1 is 0 too (item 7), and line 3 is 0. No dollars. The blind fill left line 3 blank here, because "divide line 1 by line 2d" (`face-page-1::b02`) has no result. Blank against 0 only: Schedule C multiplies by the factor, and a blank would make it wait on a line that has nothing to reduce.
9. **Cents.** Each cell rounds to the nearest dollar. Each total adds its printed rows, line 1 adds the printed totals, and line 3 divides the printed lines. This is the form's arithmetic.
10. **Which boycotts get a schedule.** The schedule is for "each international boycott you participated in or cooperated with" (`specific-instructions::b01`). The report's requests do not say which boycott an agreement belongs to. So the factor fact lists the schedules, and Cade asks which boycotts the taxpayer took part in. The engine checks only that the schedule of the boycott of Israel holds every operation of Form 5713 lines 8 and 9 ("All your operations in a boycotting country are considered to be boycott operations", `boycott-operations::b01`). An operation of line 10 can belong to more than one other boycott, so the engine cannot check that list. No dollars when Cade records it right.
11. **Who files waits for the method.** With an agreement and no stated method, the form's must-file waits on the fact `international_boycott.loss_method`, not on a decision. The engine asks for it as a pending fact.
12. **Partnerships and grantor trusts.** The taxpayer states the prorated share (`international-boycott-factor::b01`; Temp. Reg. 7.999-1(c)(1): the distributive share). The engine does not prorate. Not now: the share comes from the partnership's records, and the engine never computes the entity's return. The partnership's own Schedule A ("Do not complete line 3", `columns-1-through-4::b01`) is the entity's return, which the engine never fills.
13. **Controlled groups.** An individual is not a member of a controlled group of corporations, so the group rules (`international-boycott-factor::b01`) do not apply. No dollars.
14. **Which year an entity's amounts cover** is Cade's question, as on Form 5713 (its `QUESTIONS.md`, item 22).
15. **More than 15 operations on one schedule.** The face prints rows a to o and says nothing of more space. The engine prints rows a to n and makes row o a gap with its reason. The totals and lines 1 to 3 count every operation. No dollars. Not now: a second copy cannot hold the extra rows, because each copy prints its own totals and factor; a continuation sheet is a proposal below.
16. **The unchecked header box.** The box that does not apply is written as `false`, an answer, not a blank.
17. **An operation in a country that is not a boycotting country.** Schedule A prints every operation the boycott report lists on its schedule; it does not check the country. A boycotting country is a country on the Treasury list "(dated May 4, 2018) ... Iraq, Kuwait, Lebanon, Libya, Qatar, Saudi Arabia, Syria, United Arab Emirates, and Yemen", or "any other country ... of which you know (or have reason to know) requires any person to cooperate with or participate in an international boycott" (`irs-5713-inst-2025::sec::form-8873-extraterritorial-income::b01`). An operation elsewhere is a boycott operation only when "connected to your participation in or cooperation with the boycott" (`boycott-operations::b01`). The blind fill (its case 14) left out an Oman operation with no stated knowledge; the engine gives the same result when the report does not list it. Changes dollars: in that case the Oman operation moves line 1 by $22,200 and line 3 from 0.3302 to 0.3705. Whether an operation belongs on Form 5713 lines 8 to 10 is Form 5713's question; see "Links to join". Not now: the check belongs in Form 5713's folder, which this branch does not edit.

## Pattern change

None. The two new fact kinds (`international_boycott.loss_method` and `international_boycott.factor_amounts`) follow the existing pattern: stated answers, attached to the boycott report's operation ids, read by the forms that need them.

## Proposals for a discussion

- **A continuation sheet for Schedule A rows.** Today a schedule with more than 15 operations prints rows a to n, and row o is a named gap (item 15). The proposal: a shared continuation statement that a form with a fixed table can attach, listing rows o and after with the same columns. It would serve the other tables that overflow (Form 5713 lines 8 to 10 and 13b), so it is a shared layer, not a change in this folder.

## Links to join

- **Schedule C (Form 5713)** reads the factor from `internationalBoycottFactors(info)` in `federal/5713-schedule-a/factor.ts`: one `{ boycottedCountry, factor }` per Schedule A, in copy order. Each factor is Schedule A line 3, a number to four places, or a gap. The function returns undefined while Schedule A does not file or waits. It feeds Schedule C lines 2a(2), 3a(4), 4a(2), 5a(2) and 6b (`irs-5713-scha-form-2025::sec::line-3::b01`). How Schedule C applies two boycotts' factors is Schedule C's rule.
- **The method fact** `international_boycott.loss_method` (`facts/kinds/internationalBoycottMethod.ts`, `readInternationalBoycottMethod`) is the choice between Schedules A and B. Schedule B and Schedule C line 1 (box 1a or 1b) should read the same fact, not one of their own.
- **Form 1116's boycott gap** (`ForeignTaxInfo.boycottGap`) stays until Schedule C closes it. This branch does not edit Form 1116.
- **Form 5713's operation table and the Treasury list.** The report's `listed_israel` table (Form 5713 line 8) takes the country as stated, and no code checks it against the list in `irs-5713-inst-2025::sec::form-8873-extraterritorial-income::b01`. A check there (a listed table with a country not on the list is a gap) would also keep a wrong row off Schedule A (item 17). This branch does not edit Form 5713.
- **The Form 5713 test** `tests/unit/federal/5713/form.test.ts` now expects the method key pending for the laras scenario, whose agreements ask for it.

## Second opinions

- **Blind fill (2026-11-29).** 14 cases filled by hand from the blank form and instructions. Eleven matched the engine line by line on the first run. Case 5 differs only as blank against 0 (item 8). Case 11 differs on line 3 because its stated amounts contradict line 2 (item 7); the engine keeps its gap. Case 14 differed only because the comparison script listed an Oman operation on the boycott report; with the operation left off, as the instructions require (item 17), it matches.
- **PolicyEngine-US 2.155.1** (commit c44636b2b7). It does not model the international boycott rules: no variable or parameter names section 999, Form 5713 or a boycott. Nothing to compare.
- **IRS Direct File.** Not compared: the repo has no checkout of its tax logic, and it is built for simple returns, which do not file Form 5713.

## Confidence by field group

| Field group                                | Confidence                                                                     |
| ------------------------------------------ | ------------------------------------------------------------------------------ |
| Header (name, identifying number)          | Stated rule                                                                    |
| Header country boxes, one copy per boycott | Stated rule                                                                    |
| Rows a to o, columns (1) to (4)            | Stated rule; own reading (column (1), item 5; rebutted, item 3)                |
| Total row, line 1                          | Published example with numbers (Temp. Reg. 7.999-1(e))                         |
| Lines 2a to 2d                             | Stated rule, stated amounts                                                    |
| Line 3                                     | Published example with numbers (7.999-1(e)); own reading (four places, item 2) |
| Row o beyond 15 operations                 | Unsupported: no continuation sheet                                             |

No IRS form, instruction or publication has a filled Schedule A. The only examples with numbers are in Temp. Reg. 26 CFR 7.999-1(e)(1) and (e)(2): sales of $10, $40 and $25 against $500 abroad give $75 / $500; two operations taken out give $25 / $500. The day-count part of those examples is a 1976 transitional rule and does not apply. `tests/unit/federal/5713-schedule-a/lines.test.ts` tests both.
