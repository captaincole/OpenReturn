# Schedule H (Form 5471): open questions

Separate Schedule H reports a foreign corporation's current earnings and profits (E&P) for U.S. tax purposes. The engine prints one copy for each Form 5471 of a Category 4 or 5a filer. The filer states the adjustments and the split by category in `foreign_corporation.<slug>.schedule_h`; the engine reads line 1 from Schedule C and figures the totals, the general category, the average rate and line 5d.

## Two texts conflict

1. **5471-schedule-h-1: which average rate.** The form names the section 989(b)(3) average; the regulation defines it as the simple average of the daily rates. The engine averages the H.10 business days of the corporation's own tax year, not the IRS yearly average (`DECISIONS.md`, `averageRate.ts`).
2. **5471-schedule-h-2: the direction of the average.** H.10 prints the euro, pound, Australian and New Zealand dollar as dollars for one unit; the form reports units for one dollar. The engine inverts each day's rate, then averages, for every currency. On EUR 106,900 in 2025 that is 0.8862 and $120,627, against 0.8845 and $120,859 from the published average inverted once.

## Should we do this now

Each item below is a default or a reading with no conflicting text. Every one is done in the code today, with the reason given; item 10 also names a printed chart a person should check.

1. **Line 1 source.** "If the foreign corporation's books are maintained in functional currency in accordance with U.S. GAAP, enter on line 1 the functional currency GAAP income or (loss) from line 22 of Schedule C" (`irs-5471-inst-2025::sec::lines-2a-through-2i::b01`). With no stated foreign book income, the engine reads Schedule C line 22 from the corporation's fact. A stated `netIncomePerForeignBooks` replaces it. Changes dollars only when the filer states it.
2. **Line 1 under DASTM.** "Enter on line 1 the dollar GAAP income or (loss) from line 22 of Schedule C" (`::schedule-h::b02`, `b03`). The engine reads the U.S. dollars column and ignores stated foreign book income. Stated rule.
3. **One column per line.** The column heads are "Net Additions" and "Net Subtractions". The filer states one signed net per line; the engine puts it in one column. A net of 0 leaves both blank. No dollars.
4. **The general category is the rest of line 5c.** "Schedule H is only prepared for the general, passive, and section 901(j) categories of income" (`::line-2i::b01`). So 5c(i) = 5c − 5c(ii) − 5c(iii). The filer states the passive and section 901(j) parts. Own reading of the form's arithmetic. No dollars beyond the split. A category line with 0 is blank: the lines are entered "as applicable" (`::line-5c-2::b01`). Lines 3, 4, 5a and 5c print 0. No dollars.
5. **Line 5e for a dollar or DASTM corporation.** No translation is made: "If the foreign corporation uses DASTM, enter on line 5d the same amount entered on line 5c" (`::line-5d-2::b01`). The engine prints 1.0000 on line 5e. No text says what goes there. No dollars. The blind fill printed 1.0000 for a dollar corporation but left line 5e blank under DASTM ("Enter the exchange rate used in computing line 5d", `::line-5e-2::b01`). The engine keeps one rule for both cases: line 5d is line 5c divided by 1.
6. **Four decimal places.** "rounded to at least four places" (`::other-reporting-requirements::b01`). The engine rounds to four and divides by the printed rate, as the yen example does. The note on more places "if failure to do so would materially distort" does not apply to the 20 supported currencies (the smallest, GBP near 0.76, keeps five significant digits). Under $1 on typical amounts.
7. **A currency the engine does not support.** Lines 5d and 5e are gaps with a reason. Lines 1 to 5c still print. No dollars dropped silently.
8. **More than four section 901(j) countries.** Row (D) is a gap: the rest go on an attached sheet (`irs-5471-inst-2025::sec::specific-instructions::b01`), as Form 5471 does for its tables.
9. **Blocked income.** "The E&P ... must not be reduced by all or any part of such E&P that could not have been distributed" (`::line-5e-2::b01`). The engine takes the stated amounts as they are; the filer must not subtract blocked E&P. No rule to compute.
10. **Category 5b.** The chart checks Schedule H for Categories 4 and 5a only, and "Category 5b filers are not required to file Schedule H for foreign-controlled CFCs" (`::schedule-h::b01`). A 5b filer files none. Stated rule. A Category 5c filer only (a related constructive U.S. shareholder) files none either: `SCHEDULE_H_CATEGORIES` in `corporations.ts` names Categories 4 and 5a only. The chart's columns did not extract from the PDF (`::schedule-a::b01`), so a person should check the printed chart; its footnote 2 speaks only of Schedules E and E-1 for a 5c filer. The blind fill read it the same way.
11. **Item F alternative information** (Rev. Proc. 2019-40) can change how the amounts are found, not which lines print. The engine prints the stated amounts.
12. **Items related to PTEP on line 2i are stated.** "If U.S. GAAP income reported on Schedule C contains items related to PTEP, include the necessary adjustments on line 2i" (`::line-2i::b01`). The published example names only the line 2g adjustment: "a positive adjustment for the $4 of tax on the PTEP distribution" (`::line-2i::b02`). The engine does not remove a PTEP distribution from line 1 on its own; the filer states it on line 2i. Changes dollars: in the example, current E&P is $40 with only the line 2g adjustment, and $0 with a $40 subtraction on line 2i. The blind fill took the example as written ($40).
13. **Deferred tax expense on line 2g is stated.** Line 1 is Schedule C line 22, after current and deferred tax expense (line 21a, 21b). Line 2g lists "deferred income tax expenses" among the differences to reflect (`::line-2g::b01`). The engine takes line 2g as the filer states it and does not add back Schedule C line 21b. Changes dollars by the deferred tax when the filer leaves it out.
14. **Rounding of entries before the totals.** Each entry is rounded to the whole unit, and lines 3, 4 and 5a add the printed lines, as the form's arithmetic does. Stating 10,000.60, 250.50 and −100.49 gives line 5a 10,152, not 10,151 from the unrounded sum. The blind fill agrees. Under one unit.

## Second opinions

- **PolicyEngine-US** (searched on GitHub, 2026-11-29): it does not model Form 5471, a controlled foreign corporation or earnings and profits. A code search for "5471", "earnings_and_profits" and "controlled_foreign" finds no tax variable. Nothing to compare.
- **IRS Direct File**: its scope has no Form 5471 or foreign corporation. Nothing to compare.
- **Blind fill** (14 cases, 2026-11-29): every amount agrees once the inputs are the case's. The first run stated a −$40 line 2i adjustment for case 10 that the case did not give (question 12). Line 5e under DASTM differs (question 5). Lines 3 and 4 print 0 where the blind fill left them blank (question 4).

## Links to join

| This form | Other form | Rule |
| --- | --- | --- |
| Line 1 | Form 5471 Schedule C line 22 | Read today: `corporations.ts` uses `incomeStatementTotals` of `federal/5471/lines.ts` |
| Line 2g | Separate Schedule E, Part I, Section 1, line 6, column (m), and Part III, line 3, column (i) | The form says "see"; line 2g is the difference between book tax expense and E&P taxes (`::line-2g::b01`), stated today. A join could check it against Schedule E once Schedule E has rules |
| Line 2i | Form 5471 Schedule G line 9b | The parent's QUESTIONS.md says the same amount goes on line 2i; line 2i holds every other adjustment too, so it stays stated |
| Lines 5c(i), 5c(ii), 5c(iii)(A) to (D) | Separate Schedule J, Part I, line 3, column (a) | "Enter the current-year E&P (or deficit in E&P) amount from the applicable line 5c of Schedule H" (`::line-3-4::b01`). Exported: `form5471ScheduleHCopies(inputs)` in `corporations.ts`, each copy's `lines.generalCategory`, `lines.passiveCategory`, `lines.section901jCategory` |
| Line 5d | Separate Schedule J and Schedule E (dollar E&P) | The dollar amount at the average rate; same export (`line5dDollars`, `rate`) |

## Pattern change

### Proposals for a discussion

1. **One average-rate helper in `currency/rates.ts`.** Before: the simple average of the H.10 business days of a corporation's tax year lives in this folder (`averageRate.ts`), so Schedules E, J and P would each need their own copy. After: a shared `averageRate(code, first, last)` beside `dailyRate` gives every schedule that translates at the section 986 or 989(b) average the same rule, with decisions 5471-schedule-h-1 and -2 moved with it; it changes no value.

## Confidence by field group

| Field group | Confidence |
| --- | --- |
| Header | Stated rule (`::schedule-h::b01`, `b02`) |
| Line 1 | Stated rule (`::lines-2a-through-2i::b01`, `::schedule-h::b03`) |
| Lines 2a to 2i | Stated answers; the column choice is own reading |
| Lines 3, 4, 5a, 5c | The form's arithmetic (`irs-5471-schh-face-2025::sec::face-page-1::b02`) |
| Line 2g sign | Published example (`::line-2i::b02`, the $4 tax) |
| Line 5b | Stated rule (`::line-5b-2::b01`) |
| Lines 5c(i) to 5c(iii) | 5c(ii), 5c(iii) stated answers; 5c(i) own reading of the form's arithmetic |
| Line 5d | Published example (the yen division, `::other-reporting-requirements::b02`); rate by decision 5471-schedule-h-1 |
| Line 5e | Stated rule (four places, divide-by); 1.0000 for no translation is own reading |
