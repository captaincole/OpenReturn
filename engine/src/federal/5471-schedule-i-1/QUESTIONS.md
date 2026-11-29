# Schedule I-1 (Form 5471): open questions

Schedule I-1 reports a controlled foreign corporation's amounts for the section 951A inclusion (GILTI): its tested income or loss, its tested foreign income taxes, its qualified business asset investment (QBAI) and its tested interest. The form is Rev. December 2021; the rules are the Instructions for Form 5471 (Rev. December 2025). One copy prints for each Form 5471 copy whose filer is in Category 4, 5a, 5b or 5c. The answers are one part fact per corporation, `foreign_corporation.<slug>.schedule_i_1`, in the corporation's functional currency. The engine figures lines 3, 4, 6, 7, 8, 9c, 9d and 10c, and converts lines 6 to 10c at one rate. Nothing goes to Form 1040: Schedule A (Form 8992) reads the results. The law library was read for the regulations that the instructions name.

## Two texts conflict

Both are in `DECISIONS.md`, with a `DECISION` comment in `conversion.ts`.

1. **5471-schedule-i-1-1: the average rate.** The instructions want a rate "rounded to at least four places" (`irs-5471-inst-2025::sec::other-reporting-requirements::b01`); the engine's yearly average is the IRS table, which prints three places. The engine prints the table's rate with a trailing zero ("1.3070") and divides by it. Dollars: $138 on Kestrel's line 6 against the simple average of the H.10 business days.
2. **5471-schedule-i-1-2: a corporation year that is not the 2025 calendar year.** No engine table gives an average for it. The rate and dollar columns are unsupported until a person decides (proposal 1). Dollars: the whole dollar column of such a corporation.

## Doubts with no conflicting text

1. **Line 6 of exactly 0 is a tested loss CFC.** The instructions name only "a tested loss" and "tested income" (`::line-7-2::b01`). The regulation: "a controlled foreign corporation without tested income ... a tested loss CFC" (`cfr-26-2025::sec::s1.951a-2::b`). So lines 7 and 8 are 0 and line 9c is 10% of the QBAI. The test uses the printed (rounded) line 6. Dollars: line 9c of such a corporation.
2. **Line 7 uses the year's average rate.** "This amount must be converted ... using the average exchange rate for the year of the CFC. See section 986" (`::line-7-2::b01`). Section 986(a)(1)(B) to (D) take other rates for taxes paid more than 2 years late, taxes paid before the year, inflationary currencies, and an election (`usc-26-2025::sec::s986::a-1-B`, `::a-1-C`, `::a-1-D`). The fact has no answer for these cases, and the engine assumes none applies. Dollars: only in those cases (proposal 3).
3. **A stated line with no amount is blank; a figured line prints its number.** Lines 2a to 2e, 9a, 9b, 10a and 10b are blank when absent. Lines 3, 4, 6 to 9d and 10c always print, 0 included. No dollars.
4. **Line 9c prints 0 for a tested income CFC.** The tested loss QBAI amount exists only for a tested loss CFC (`cfr-26-2025::sec::s1.951a-4::b-1-iv`). The form gives no rule for the box. No dollars.
5. **The quarter closes are not checked against the tax year.** A full year has four full quarters; a short year states each short quarter's days (`cfr-26-2025::sec::s1.951a-3::f-2`). The engine adds what is stated. Dollars: only when the count is wrong.
6. **The stated bases already apply ADS and the dual use ratio** (`::line-8-2::b02`; `cfr-26-2025::sec::s1.951a-3::d-1`). The engine only averages them. No dollars.
7. **Lines 9b and 10b are stated.** The regulations define both by formula (`cfr-26-2025::sec::s1.951a-4::b-1-iii-A`), with look-through rules for subsidiary stock and partnerships. The adviser figures them. No dollars (proposal 2).
8. **A U.S. dollar corporation prints the rate 1.0000.** The instructions do not say to leave the column blank. No dollars.
9. **The separate category code is required.** "PAS" whenever line 6 includes passive category income, "even if the Schedule I-1 also includes general category income"; else "GEN" (`::schedule-i-1::b02`). With no answer the code is blank. No dollars.
10. **Rounding.** Each stated amount rounds to whole units, and the figured lines use the printed lines. Each dollar line divides its printed functional line by the rate. Small dollars.
11. **The explicit decision with no requiring category.** A "yes" files a Schedule I-1 for every Form 5471 copy. An explicit "no" to Form 5471 files none. No dollars.
12. **The aeldra scenario now files Schedule I-1.** Its filer is in Categories 4 and 5a, so the chart requires it. It waits for its part fact; no value of aeldra changes.

## Links to join

| Schedule I-1 (this form) | Joins |
| --- | --- |
| Lines 6, 7, 8, 9c, 9d and 10c in U.S. dollars (`testedItems.ts`, `cfcTestedItemsInDollars`) | Schedule A (Form 8992) columns (c) or (d), (g), (h), (j) and (i) (`irs-8992-inst-2025::sec::schedule-a::b03` to `b05`). Schedule A merges with its own fact `cfc_tested_item.<slug>`; the join replaces that fact with this export. A corporation with no Form 5471 copy is in the export when its answers are stated (`::schedule-a::b02`). |
| Line 9c in U.S. dollars | Schedule A column (h). The form prints line 9c in functional currency only; the export converts it at the line 6 rate. |
| Line 7 | Separate Schedule Q, line 3 column (xii), the tested income group's taxes (`irs-1118-inst-2025::sec::part-i-foreign-corporation-s-tested-income::b02`). |
| Lines 1 to 6 | Separate Schedule Q, line 3, the tested income group (`irs-5471-inst-2025::sec::line-3-5::b01`). |
| Line 2b | Form 5471 Schedule I, Worksheet A (the subpart F income). |

## Proposals for a discussion

1. **An average rate over a corporation's own tax year.** Regulations section 1.989(b)-1 defines it as the simple average of the daily rates, without nonbusiness days (`cfr-26-2025::sec::s1.989(b)-1::text`). The engine's H.10 table could give it: for 2025 the SGD average is 1.3065 against the IRS 1.307. It is a new source of a year's average, so a person decides (rule decision 11 chose the IRS table).
2. **Qualified interest expense by formula.** New answers: the average bases of qualified assets and of all assets, with the look-through of subsidiary stock and partnership interests (`cfr-26-2025::sec::s1.951a-4::b-1-iii-B-3`, `::b-1-iii-B-4`).
3. **The section 986(a) exceptions for line 7.** An answer that names the taxes outside the average rate, and the day each was paid.

## Law findings

None. The regulations that the instructions name agree with them. No row for `docs/law-findings.md`.

## Confidence by field group

| Field group | Confidence |
| --- | --- |
| Header: filer, corporation, EIN, reference ID | Stated rule (`::schedule-i-1::b02`, `::instructions-for-separate-schedules::b02`) |
| Separate category code | Stated rule (`::schedule-i-1::b02`) |
| Lines 1, 2a to 2e, 5, 9a, 9b, 10a, 10b | Stated answers (defined by the regulations the instructions name) |
| Lines 3, 4, 6 | Published example with numbers (`::line-4-4::b01`) |
| Lines 7, 8 | Stated rule; the line 6 = 0 case is own reading of the regulation |
| Line 8 QBAI average, short year | Published example with numbers (`cfr-26-2025::sec::s1.951a-3::f-4-ii-B`, `C`) |
| Lines 9c, 9d, 10c | Published examples with numbers (`cfr-26-2025::sec::s1.951a-4::c-1`, `c-3`, `c-5`) |
| Conversion rate, calendar-year corporation | Decision 5471-schedule-i-1-1; the divide-by example (`::other-reporting-requirements::b02`, `b03`) |
| U.S. dollars columns | Stated rule, divide-by example with numbers |
| Rate and dollars, other tax years | Unsupported (decision 5471-schedule-i-1-2) |
