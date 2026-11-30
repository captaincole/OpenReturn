# Schedule I-1 (Form 5471): open questions

Schedule I-1 reports a controlled foreign corporation's amounts for the section 951A inclusion (GILTI): its tested income or loss, its tested foreign income taxes, its qualified business asset investment (QBAI) and its tested interest. The form is Rev. December 2021; the rules are the Instructions for Form 5471 (Rev. December 2025). One copy prints for each Form 5471 copy whose filer is in Category 4, 5a, 5b or 5c. The answers are one part fact per corporation, `foreign_corporation.<slug>.schedule_i_1`, in the corporation's functional currency. The engine figures lines 3, 4, 6, 7, 8, 9c, 9d and 10c, and converts lines 6 to 10c at one rate. Nothing goes to Form 1040: Schedule A (Form 8992) reads the results. The law library was read for the regulations that the instructions name.

## Two texts conflict

Both are in `DECISIONS.md`, with a `DECISION` comment in `conversion.ts`.

1. **5471-schedule-i-1-1: the average rate.** The instructions want a rate "rounded to at least four places" (`irs-5471-inst-2025::sec::other-reporting-requirements::b01`); the engine's yearly average is the IRS table, which prints three places. The engine prints the table's rate with a trailing zero ("1.3070") and divides by it. Dollars: $138 on Kestrel's line 6 against the simple average of the H.10 business days.
2. **5471-schedule-i-1-2: a corporation year that is not the 2025 calendar year.** No engine table gives an average for it. The rate and dollar columns are unsupported until a person decides (the first pattern change below). Dollars: the whole dollar column of such a corporation.

## Should we do this now

Each item is a doubt with no conflicting text. "Done" means the engine applies the reading now.

1. **Line 6 of exactly 0 is a tested loss CFC.** The instructions name only "a tested loss" and "tested income" (`::line-7-2::b01`). The regulation: "a controlled foreign corporation without tested income ... a tested loss CFC" (`cfr-26-2025::sec::s1.951a-2::b`). So lines 7 and 8 are 0 and line 9c is 10% of the QBAI. The test uses the printed (rounded) line 6. Dollars: line 9c of such a corporation. Done.
2. **Line 7 uses the year's average rate.** "This amount must be converted ... using the average exchange rate for the year of the CFC. See section 986" (`::line-7-2::b01`). Section 986(a)(1)(B) to (D) take other rates for taxes paid more than 2 years late, taxes paid before the year, inflationary currencies, and an election (`usc-26-2025::sec::s986::a-1-B`, `::a-1-C`, `::a-1-D`). The engine assumes none applies. Not now: the exceptions need new answers (the third pattern change below), and they are rare for an individual's CFC.
3. **A stated line with no amount is blank; a figured line prints its number.** Lines 2a to 2e, 9a, 9b, 10a and 10b are blank when absent. Lines 3, 4, 6 to 9d and 10c always print, 0 included. No dollars. Done.
4. **Line 9c prints 0 for a tested income CFC.** The tested loss QBAI amount exists only for a tested loss CFC (`cfr-26-2025::sec::s1.951a-4::b-1-iv`). The form gives no rule for the box. No dollars. Done.
5. **The quarter closes are not checked against the tax year.** A full year has four full quarters; a short year states each short quarter's days (`cfr-26-2025::sec::s1.951a-3::f-2`). The engine adds what is stated. Not now: a check needs the corporation's quarter dates, which no fact holds, and a wrong count is an input error.
6. **The stated bases already apply ADS and the dual use ratio** (`::line-8-2::b02`; `cfr-26-2025::sec::s1.951a-3::d-1`). The engine only averages them. Not now: figuring ADS depreciation of a foreign company's assets is the corporation's own books, which stay out.
7. **Lines 9b and 10b are stated.** The regulations define both by formula (`cfr-26-2025::sec::s1.951a-4::b-1-iii-A`), with look-through rules for subsidiary stock and partnerships. Not now: the formula needs new answers (the second pattern change below).
8. **A U.S. dollar corporation prints the rate 1.0000.** The instructions do not say to leave the column blank. No dollars. Done.
9. **The separate category code is required.** "PAS" whenever line 6 includes passive category income, "even if the Schedule I-1 also includes general category income"; else "GEN" (`::schedule-i-1::b02`). The answer is a required field of the fact. Done.
10. **Rounding.** Each stated amount rounds to whole units, and the figured lines use the printed lines. Each dollar line divides its printed functional line by the rate. Small dollars. Done.
11. **The explicit decision with no requiring category.** A "yes" files a Schedule I-1 for every Form 5471 copy. An explicit "no" to Form 5471 files none. No dollars. Done.
12. **The aeldra scenario now files Schedule I-1.** Its filer is in Categories 4 and 5a, so the chart requires it. It waits for its part fact; no value of aeldra changes. Not now: its answers belong to that scenario's owner, and the chart makes the wait correct.
13. **Category 5c files Schedule I-1.** The corpus text of the chart lost its check marks (`irs-5471-inst-2025::sec::schedule-a::b01`), and footnote 2 ("Related constructive U.S. shareholder only need to complete Schedule E") reads as if 5c files Schedule E only. The printed page 8 checks the row "Separate Schedule I-1" for Categories 4, 5a, 5b and 5c; footnote 2 is on the Schedule E row only. The engine prints a copy for a 5c filer. Done.
14. **A short year's QBAI divides by four, not by the number of quarters.** The instructions say only "the average of the CFC's aggregate adjusted bases, as of the close of each quarter of its tax year" (`::line-8-2::b01`, `b02`). The regulation they restate has a special rule for a short year: the full quarters' bases "divided by four", plus each short quarter's bases times its days over 365 (`cfr-26-2025::sec::s1.951a-3::f-3`, example `::f-4-ii-B`). The instructions do not address a short year, so the engine follows the regulation. Dollars: a corporation formed April 1 with closes of 80,000, 90,000 and 100,000 has QBAI 67,500, not 90,000. Done.
15. **Line 9c of a tested loss CFC is 10% of its would-be QBAI, partnership property included.** "Enter the CFC's tested loss QBAI amount, as defined in Regulations section 1.951A-4(b)(1)(iv)" (`::line-9c::b01`); the regulation: "10 percent of the amount that would be the qualified business asset investment of the tested loss CFC ... if the tested loss CFC were a tested income CFC" (`cfr-26-2025::sec::s1.951a-4::b-1-iv`). Dollars: quarter closes of 100,000 and a partnership share of 20,000 give line 9c 12,000, so line 9d falls from 15,000 to 3,000. Done.
16. **The reference ID number is blank when the corporation has an EIN.** "A reference ID number ... is required in item 1b(2) only in cases where no EIN was entered in item 1b(1)" (`irs-5471-inst-2025::sec::item-h-person-s-on-whose-behalf-this::b03`). The header copies the parent's fact, so Kestrel prints its EIN and no reference ID. Done.

## Links to join

Joined (2026-11-29): Schedule A (Form 8992) reads line 6 in U.S. dollars, and the name and reference ID of the Form 5471 fact, for each CFC whose shareholder states its Schedule A shares in `cfc_tested_item.<slug>` under the same slug (`federal/8992-schedule-a/sources.ts`). Lines 8, 9c, 9d and 10c bound the stated shares of columns (g) to (j). A corporation with Schedule I-1 answers and no `cfc_tested_item` fact gets a Schedule A row when its filer is in Category 5a or 5b, and Form 8992 and Schedule A file and wait for the shares (done 2026-11-29: `federal/8992-schedule-a/QUESTIONS.md`, "Links to join"). Category 5c alone, Category 4 alone, or no category makes no row. `testedItems.ts` carries the filer categories for that test.

| Schedule I-1 (this form) | Joins |
| --- | --- |
| Line 7 | Separate Schedule Q, line 3 column (xii), the tested income group's taxes (`irs-1118-inst-2025::sec::part-i-foreign-corporation-s-tested-income::b02`). |
| Lines 1 to 6 | Separate Schedule Q, line 3, the tested income group (`irs-5471-inst-2025::sec::line-3-5::b01`). |
| Line 2b | Form 5471 Schedule I, Worksheet A (the subpart F income). |

## Pattern change

### Proposals for a discussion

1. **An average rate over a corporation's own tax year.** Before: a year's average comes only from the IRS yearly table, so a corporation whose year is not the calendar year has no rate and its dollar columns are unsupported. After: the simple average of the daily H.10 rates over the corporation's own year, as Regulations section 1.989(b)-1 defines it (`cfr-26-2025::sec::s1.989(b)-1::text`); for 2025 the SGD average is 1.3065 against the IRS 1.307 (rule decision 11 chose the IRS table, so a person decides).
2. **Qualified interest expense by formula.** Before: lines 9b and 10b are stated answers from the adviser. After: new answers (the average bases of qualified assets and of all assets, with the look-through of subsidiary stock and partnership interests) and the engine figures the lines (`cfr-26-2025::sec::s1.951a-4::b-1-iii-B-3`, `::b-1-iii-B-4`).
3. **The section 986(a) exceptions for line 7.** Before: every tested foreign income tax converts at the year's average. After: an answer names the taxes outside the average rate and the day each was paid, and those convert at the rate of that day.

## Law findings

None. The regulations that the instructions name agree with them. No row for `docs/law-findings.md`. The short year rule (doubt 14) fills a case the instructions do not address; it does not contradict them.

## Second opinions

- **Blind fill (15 cases, 2026-11-29).** Every difference was checked against the text; the engine stands on each. Line 9c and 9d (cases 2, 3, 11): the regulation defines 9c (doubt 15). Line 6 of exactly 0 (case 3): a tested loss CFC by `cfr-26-2025::sec::s1.951a-2::b`, and "A tested loss CFC has no qualified business asset investment" (`::s1.951a-3::b`), so line 8 is 0 (doubt 1). Short year (case 6): doubt 14. Category 5c (case 11): doubt 13. A year that ends November 30 (case 8): the blind fill used the calendar 2025 rate, which is not the average "for the year of the CFC" (`::line-6-5::b01`); the engine keeps decision 5471-schedule-i-1-2. Cents (case 13): both rounded each line first.
- **PolicyEngine-US 2.155.1 (commit c44636b2b7).** It does not model section 951A, Form 5471 or Form 8992: no variable or parameter for tested income, QBAI or tested interest. Nothing to compare.
- **IRS Direct File.** It does not cover Form 5471. Nothing to compare.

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
