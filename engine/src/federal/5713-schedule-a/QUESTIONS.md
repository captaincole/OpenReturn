# Schedule A (Form 5713) — open doubts

Each item names the text, the default the engine applies, and whether it changes dollars. Schedule A computes the international boycott factor. Schedule C (Form 5713) applies it to the tax benefits, so the factor itself changes no line of Form 1040.

## Two texts conflict

1. **Schedule A with the Schedule B method and a Form 8873 exclusion.** Decided by the author: row 5713-schedule-a-1 in `DECISIONS.md` and the `DECISION` comment in `resolveInfo.ts`. The instruction "You must use the international boycott factor to figure the reduction to foreign trade income qualifying for the extraterritorial income exclusion" (`irs-5713-scha-form-2025::sec::who-must-file::b01`) wins over the face's "Complete only if you are not computing a loss of tax benefits using ... Schedule B" (`face-page-1::b01`). Changes dollars for the exclusion only.

## Defaults with no conflicting text

2. **Line 3 has four decimal places.** The face says only "divide line 1 by line 2d" (`irs-5713-scha-form-2025::sec::face-page-1::b02`). The widget is a text field with no comb and no length. Section 999(c)(1) says "a fraction" (`usc-26-2025::sec::s999::c-1`). Temp. Reg. 7.999-1(c)(2) states no rounding either (it is not in the law library; read on the web). Default: four places, half up, printed "0.2339", as the engine prints the ratios of Form 1116 and Schedule A (Form 8992). Schedule C multiplies by the printed value. Changes dollars by cents: the fifth place moves a $10,000 credit by at most $0.50.
3. **A rebutted operation has no row.** "Do not include amounts attributable to operations for which you rebutted the presumption" (`line-1::b01`), and the columns hold amounts "attributable to boycotting operations" (`face-page-1::b01`). A rebutted operation is not a boycott operation (`boycott-operations::b01`). So it prints no row, and line 1 (the sum of the totals) leaves it out. Its amounts stay in the stated line 2 (`line-2::b01`). No dollars beyond the stated rule.
4. **One row per operation, not per country.** "Show all boycott purchases, boycott sales, and boycott payroll from one operation on one line" (`columns-1-through-4::b01`). Form 5713 groups one person's operations in one country on one row; Schedule A does not. No dollars.
5. **Column (1) is the operation's country on Form 5713.** Column (1) is "the country that requires participation in or cooperation with an international boycott", which "is not necessarily the country in which the operation takes place" (`columns-1-through-4::b01`). Form 5713 lines 8 to 10 name the operation's country by the same rule, so the engine prints that name. No dollars.
6. **Line 2 is stated, once for every schedule.** Line 2 is "all your purchases, sales, and payroll in or related to all countries other than the United States" (`line-2::b01`). The boycott report lists only operations related to boycotting countries, so the engine cannot add line 2 up. Every copy prints the same line 2. No dollars beyond the stated amounts.
7. **A boycott column above its line 2 total is a gap on line 3.** Purchases from boycotting countries are part of purchases from countries other than the United States, and so on. The engine prints lines 1 and 2 and makes line 3 a gap. A factor above 1 never prints. No dollars on a well-recorded return.
8. **Line 2d of 0.** With no purchases, sales or payroll abroad, line 1 is 0 too (item 7), and line 3 is 0. No dollars.
9. **Cents.** Each cell rounds to the nearest dollar. Each total adds its printed rows, line 1 adds the printed totals, and line 3 divides the printed lines. This is the form's arithmetic.
10. **Which boycotts get a schedule.** The schedule is for "each international boycott you participated in or cooperated with" (`specific-instructions::b01`). The report's requests do not say which boycott an agreement belongs to. So the factor fact lists the schedules, and Cade asks which boycotts the taxpayer took part in. The engine checks only that the schedule of the boycott of Israel holds every operation of Form 5713 lines 8 and 9 ("All your operations in a boycotting country are considered to be boycott operations", `boycott-operations::b01`). An operation of line 10 can belong to more than one other boycott, so the engine cannot check that list. No dollars when Cade records it right.
11. **Who files waits for the method.** With an agreement and no stated method, the form's must-file waits on the fact `international_boycott.loss_method`, not on a decision. The engine asks for it as a pending fact.
12. **Partnerships and grantor trusts.** The taxpayer states the prorated share (`international-boycott-factor::b01`; Temp. Reg. 7.999-1(c)(1): the distributive share). The engine does not prorate. The partnership's own Schedule A ("Do not complete line 3", `columns-1-through-4::b01`) is the entity's return, which the engine never fills.
13. **Controlled groups.** An individual is not a member of a controlled group of corporations, so the group rules (`international-boycott-factor::b01`) do not apply. No dollars.
14. **Which year an entity's amounts cover** is Cade's question, as on Form 5713 (its `QUESTIONS.md`, item 22).
15. **More than 15 operations on one schedule.** The face prints rows a to o and says nothing of more space. The engine prints rows a to n and makes row o a gap with its reason. The totals and lines 1 to 3 count every operation. No dollars.
16. **The unchecked header box.** The box that does not apply is written as `false`, an answer, not a blank.

## Links to join

- **Schedule C (Form 5713)** reads the factor from `internationalBoycottFactors(info)` in `federal/5713-schedule-a/factor.ts`: one `{ boycottedCountry, factor }` per Schedule A, in copy order. Each factor is Schedule A line 3, a number to four places, or a gap. The function returns undefined while Schedule A does not file or waits. It feeds Schedule C lines 2a(2), 3a(4), 4a(2), 5a(2) and 6b (`irs-5713-scha-form-2025::sec::line-3::b01`). How Schedule C applies two boycotts' factors is Schedule C's rule.
- **The method fact** `international_boycott.loss_method` (`facts/kinds/internationalBoycottMethod.ts`, `readInternationalBoycottMethod`) is the choice between Schedules A and B. Schedule B and Schedule C line 1 (box 1a or 1b) should read the same fact, not one of their own.
- **Form 1116's boycott gap** (`ForeignTaxInfo.boycottGap`) stays until Schedule C closes it. This branch does not edit Form 1116.
- **The Form 5713 test** `tests/unit/federal/5713/form.test.ts` now expects the method key pending for the laras scenario, whose agreements ask for it.

## Confidence by field group

| Field group | Confidence |
| --- | --- |
| Header (name, identifying number) | Stated rule |
| Header country boxes, one copy per boycott | Stated rule |
| Rows a to o, columns (1) to (4) | Stated rule; own reading (column (1), item 5; rebutted, item 3) |
| Total row, line 1 | Published example with numbers (Temp. Reg. 7.999-1(e)) |
| Lines 2a to 2d | Stated rule, stated amounts |
| Line 3 | Published example with numbers (7.999-1(e)); own reading (four places, item 2) |
| Row o beyond 15 operations | Unsupported: no continuation sheet |

No IRS form, instruction or publication has a filled Schedule A. The only examples with numbers are in Temp. Reg. 26 CFR 7.999-1(e)(1) and (e)(2): sales of $10, $40 and $25 against $500 abroad give $75 / $500; two operations taken out give $25 / $500. The day-count part of those examples is a 1976 transitional rule and does not apply. `tests/unit/federal/5713-schedule-a/lines.test.ts` tests both.
