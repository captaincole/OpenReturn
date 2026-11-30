# Schedule E (Form 5471): open questions

Separate Schedule E reports the foreign corporation's income taxes: the creditable ones in Part I, the ones a credit is disallowed for in Part III, and their running balance by kind of income on Schedule E-1. The engine prints one Schedule E for each separate category of income of each corporation, and a TOTAL one when there are two or more. The filer states each tax from the corporation's records in `foreign_corporation.<slug>.schedule_e`. The engine translates each tax with its rate tables and adds every total. Nothing goes to Form 1040: an individual claims no credit for the corporation's taxes without a section 962 election.

## Two texts conflict

Both are decided and recorded in `DECISIONS.md`, with a `DECISION` comment above the code (`figures.ts`).

1. **5471-schedule-e-1: an unsuspended tax is on Schedule E-1 line 3a only, not line 4.** Line 4 splits all of Part I line 5; line 3a moves the same tax from column (d) to its income column. Both would count it twice on line 8.
2. **5471-schedule-e-2: the TOTAL schedule lists every row.** "Aggregates all amounts listed for each line and column" cannot add a row 1 of one category to a row 1 of another: each row is one tax in its own currency. The totals and Schedule E-1 add box by box.

## Should we do this now

Doubts with no conflicting text: each says what the engine does, and "Done" or why not now.

1. **Categories 1b and 5b file no Schedule E.** The chart's note 1: an unrelated section 958(a) U.S. shareholder files Schedules E and E-1 "only if the filer claims deemed paid foreign income taxes ... under section 960" (`irs-5471-inst-2025::sec::schedule-a::b01`). An individual claims none without a section 962 election, and the engine assumes no election (federal/5471 QUESTIONS.md, proposal 2). Default: no copy. No dollars. Done.
2. **Categories 1c and 5c alone leave Schedule E-1 blank.** Note 2: a related constructive U.S. shareholder "can leave Schedule E-1 blank". The engine leaves it blank. No dollars. Done.
3. **Column (k) prints exactly four decimal places.** "Rounded to at least four places" (`::other-reporting-requirements::b01`), and column (l) divides column (j) by the printed rate. The note on "more than four places if failure ... would materially distort" is not applied: a four-place rate moves column (l) by less than $1 per $10,000 for every supported currency. Changes dollars by under $1 a row. Done.
4. **The average rate is the IRS yearly average of a calendar year.** Section 986(a) names "the average exchange rate for the tax year to which the tax relates". The engine has the IRS table for 2025 (decision 11 of `docs/rule-decisions.md`). A fiscal year, or another year, has no table: columns (k) and (l) and Part III line 4 are gaps. No dollars today. Not now: a new rate source is a pattern change (proposal 1).
5. **A payment-date rate is the H.10 rate of that day.** The five exceptions use "the exchange rate in effect on the date the foreign corporation paid the tax" (`::section-70352-of-public-law-119-21-139-stat-72-july::b02`). The engine reads the Federal Reserve's H.10 table (decision 9). With no payment date stated, the fact waits. Done.
6. **Column (m) for a third currency is stated.** When the tax is in neither the functional currency nor the U.S. dollar, the instructions give no translation rule for column (m); the filer states it from the books. The same currency copies column (j); a U.S. dollar functional currency copies column (l). Done.
7. **Column (f) defaults to the corporation's annual accounting period.** Part I lists taxes "for the foreign corporation's foreign tax year(s) that ends with or within its U.S. tax year" (`::part-i-taxes-for-which-a-foreign-tax-credit-is::b01`). A tax that relates to an earlier year (the unsuspended tax) states its own column (f). No dollars. Done.
8. **Line 3b column (d) is Part III column (g) in dollars.** "Such taxes are also reported on Schedule E, Part III, column (g)" (`::line-3b::b01`). Column (g) is in functional currency and line 3b in dollars, so the engine translates it at the average rate, as Part III line 4 does. Own reading. Done.
9. **Line 4 column (d) stays blank.** Part I never holds a suspended tax ("Do not report taxes ... suspended under section 909. Such taxes are reported in Part III", `::part-i-taxes-for-which-a-foreign-tax-credit-is::b01`), and decision 1 sends the unsuspended ones to line 3a. No dollars. Done.
10. **Line 15 is line 13 with the opposite sign.** "Enter negative amounts on line 15 ... sufficient to reduce line 16, columns (a), (b), and (c), to zero" (`::line-15-2::b01`). No dollars. Done; the statement it asks for is item 13.
11. **Totals print 0 on a required schedule.** Part I lines 5 and 6 print 0 with no tax: "When a schedule is required but all amounts are zero, the schedule should still be filed with one or more zero amounts" (`::who-must-file::b01`). Section 2 line 5, Part III and Schedule E-1 print only what feeds them. Done.
12. **The amended-year example multiplies.** The CFC1 example for 2017 enters (j) 1.20u, (k) 1.6667, (l) $2 (`::line-6-3::b04`); 1.20 × 1.6667 = 2.00, but the form divides (j) by (k), which gives $0.72. The engine divides, as the form and the yen example do (`::other-reporting-requirements::b02`). Not a test. Done.
13. **Attached statements are not written.** Lines 1b, 7, 12 and 15 ask for a statement. The engine prints the stated amounts and writes no statement, as every form does. Not now: no form writes attached statements.
14. **Line a takes the code as stated.** The Form 1118 codes (`irs-1118-inst-2025::sec::code-category-of-income::b01`) are not checked; "Do not complete a separate Schedule E for taxes assigned to the section 951A category" (`::instructions-for-separate-schedules::b04`) is the filer's to follow. Not now: a check of the code list changes no dollars.
15. **Part I line 5 adds the rounded rows.** "Total (combine lines 1 through 4 of column (l))" (`irs-5471-sche-face-2025::sec::face-part-i::b01`): the engine adds the whole-dollar amounts printed in column (l), not the unrounded ones. Two rows of $431,602.71 and $25,270.76 give $456,874, not $456,873. The blind fill did the same. Changes dollars by under $1 a row. Done.
16. **More rows than the form prints.** Sections 1 and 2 print four rows, Part III two. "Complete all entry spaces in the section and attach the remaining information on additional sheets" (`::specific-instructions::b01`). Each box of the last printed row names the gap, and the totals still add every row (`copy.ts`, `overflowGap`). Not the copies mechanism: one category is one Schedule E, and the extra rows go on a sheet, not a second schedule. Done.
17. **The parent's scenario `aeldra` now waits for a Schedule E fact.** Its corporation is in Categories 4 and 5a, so Schedule E files and `foreign_corporation.corrib-outdoor-supply.schedule_e` is a pending input; no value of aeldra changes. Not now: the ten separate schedules are written at the same time, and aeldra's facts file has one writer, so its answers are added after all ten merge.

## Pattern change

No pattern changed. Each proposal below would change one.

1. **A fiscal-year average rate.** Before: the average rate is the IRS yearly table of a calendar year, so a tax of a fiscal year is a gap. After: the engine averages the Federal Reserve's daily rates over any tax year, a new rate source that every form would use.
2. **A section 962 election.** Before: an individual's Form 5471 schedules send no foreign tax to any credit, and Categories 1b and 5b file no Schedule E. After: an elected individual's Schedules E and E-1 feed the deemed-paid credit (Form 1118 Schedule D or Form 1116), and Categories 1b and 5b file Schedule E.

## Links to join

| This form | The other form |
| --- | --- |
| Schedule E-1 columns (a) to (c), line 4 (the stated `group` of each Section 1 tax) | Separate Schedule Q: "Use Schedule Q to determine the taxes attributable to each income group" (`::schedule-e-1::b01`) |
| Part I Section 1 line 6 plus Part III line 3 (functional currency) | Separate Schedule H line 2g: "This total and the amount reported on line 3 of Schedule E, Part III, are the appropriate reduction to current-year E&P for income taxes. See Schedule H, line 2g" (`::line-6-3::b01`). Not joined (2026-11-29): line 2g is to "Reflect differences between the income tax expense (benefit) reported for book purposes and the income taxes deducted or added to E&P" (`::line-2g::b01`), a difference no text equates with these totals. Export: `ScheduleEFigures.section1Line6` and `.part3Line3` of each copy (`figures.ts`) |
| Schedule E-1 columns (e)(i) to (e)(x) | Separate Schedule J column (e), the ten PTEP groups (`::schedule-e-1::b03`) |
| Schedule E-1 line 11 | Separate Schedule J, the reclassification of section 959(c)(2) PTEP to 959(c)(1) (`::line-11-2::b01`, Example 4) |
| Part I Section 2 columns (g) and (h) | The lower-tier corporation's own Schedule E-1 and Schedule J: its PTEP and PTEP group taxes |
| Schedule E-1 line 1a | The prior year's Schedule E-1 line 16 (`::line-1a-3::b01`) |
| Part III column (c) | The 901j category's own Schedule E: a sanctioned country's taxes |
| Form 5471 Schedule C line 21a | Schedule E Part I: the two may differ (`::part-i-taxes-for-which-a-foreign-tax-credit-is::b02`); no rule joins them |
| Form 5471 Schedule G lines 12 and 13 | Part III columns (e) and (g): a "Yes" goes with a section 901(m) or section 909 tax. Not checked either way |

## Proposals for a discussion

1. **A fiscal-year average rate.** Section 989(b)(3) defines the weighted average rate of the tax year. Regulations section 1.989(b)-1 allows a simple average of daily rates. The engine could average the H.10 daily rates over a fiscal year. That is a new rate source for every form (a pattern change, decision 9), so today a fiscal year is a gap.
2. **A section 962 election.** With it, Schedules E and E-1 are what the individual's deemed-paid credit reads (Form 1118 Schedule D, Form 1116). It is the same proposal as federal/5471 QUESTIONS.md, proposal 2; Categories 1b and 5b would then file Schedule E too ("Should we do this now", item 1).

## Second opinions

- **PolicyEngine-US** (version 2.155.1, commit c44636b2b7). Its `gov/irs` variables and parameters model only the individual's own foreign tax credit (`credits/foreign_tax/`); nothing models Form 5471, a foreign corporation's taxes, section 909 or section 960. Not compared.
- **IRS Direct File.** Its scope has no Form 5471. Not compared.
- **A blind fill** of 15 cases from the blank form and the instructions. It differs in dollars on one case only: an unsuspended tax. The blind fill put it on Schedule E-1 line 4 and line 3a, so line 8 column (a) was $15,000 for a $7,500 tax; it named the double count as its own doubt. The engine keeps decision 5471-schedule-e-1 (line 3a only, $7,500). The second text, Part I line 5 ("This total should also be reported on Schedule E-1, line 4", `::line-5::b01`), is now in the decision row. One other difference is blank against 0: Section 2 line 5 with no PTEP distribution (item 11 above).
- **The law.** Section 909(a) (`usc-26-2025::sec::s909::a`): a suspended tax is taken into account in the year the related income is. It agrees with counting an unsuspended tax once (decision 1). No disagreement found.

## Confidence by field group

| Field group | Confidence |
| --- | --- |
| Header, lines a to c, Part II | Stated rule (`::instructions-for-separate-schedules::b02`, `::b04`) |
| Section 1 columns (a) to (j) | Stated answers |
| Section 1 columns (k) and (l) | Published example with numbers (the yen example, CFC1); the rate source is decision 9 and 11 of `docs/rule-decisions.md` |
| Section 1 column (m) | Stated rule for one currency or the dollar (CFC1 example); stated answer otherwise (item 6 above) |
| Section 1 lines 5 and 6 | Stated rule (`::line-5::b01`, `::line-6-3::b01`) |
| Section 2 columns (a) to (h) | Stated answers |
| Section 2 column (i) and line 5 | Published example with numbers (Example 2) and the form's formula |
| Part III columns (a) to (h) | Stated answers |
| Part III column (i), lines 3 and 4 | Stated rule (`::part-iii-taxes-for-which-foreign-tax-credit-is::b03`, `::line-3-2::b01`, `::line-4-2::b01`) |
| Schedule E-1 lines 1a, 1b, 2, 3b (a)-(c), (e), 5, 7, 9 to 12 | Stated answers |
| Schedule E-1 lines 1c, 4, 6, 8, 13, 16 | Published examples with numbers (Examples 1 to 4) and the form's arithmetic |
| Schedule E-1 line 3a | Decision 5471-schedule-e-1 |
| Schedule E-1 line 3b column (d) | Own reading (item 8 above) |
| Schedule E-1 line 15 | Stated rule (`::line-15-2::b01`) |
| The TOTAL schedule | Decision 5471-schedule-e-2 |
| Unsupported | None by rule. Gaps only for a fiscal year, a currency outside the 20, a 0 in Section 2 column (g) next to a distribution, and rows beyond the printed ones |
