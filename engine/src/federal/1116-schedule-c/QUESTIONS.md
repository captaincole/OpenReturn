# Schedule C (Form 1116): open points

Schedule C reports changes in 2025 to foreign taxes that an earlier return took into account. It identifies and totals them. Nothing from it enters the 2025 Form 1116 or Form 1040: the effect on the earlier year is an amended return.

The law library was not installed when these rules were written. It was read in review (2026-11-28) for doubts 4 and 9: 26 CFR § 1.905-3(a) and (c) agree with the engine on both.

The items keep their first numbers, so other notes can name them ("doubt 9").

## Two texts conflict

9. **A refund the foreign country taxes.** Pub. 514: "reduce the amount of the refund by the foreign tax paid on the refund" (`irs-pub-514-2025::sec::notice-to-the-irs-of-redetermination::b08`). Schedule C's own text says only "the amount of the foreign income tax refunded" (`part-ii::b01`). Decided: column 7 is stated net of that tax (`docs/rule-decisions.md` row facts-1, `DECISION` comment in `facts/kinds/foreignTaxRedetermination.ts`). The regulation agrees: the refund "is considered to be reduced by" the tax on it (`cfr-26-2025::sec::s1.905-3::c`). The blind fill read column 7 as the gross refund: 900 euros taxed 150 at 0.9248 gave column 10 $973 and column 12 $4,027, against the engine's $811 and $4,189.

## Should we do this now

A. **A cash-basis taxpayer's additional tax for an earlier year.** Done, as the instructions route it. It goes on "Form 1116, Part II, filed for the tax year in which you paid" it (`irs-1116-schc-inst-2025::sec::purpose-of-schedule::b01`), and so does the additional tax a cash-basis taxpayer pays when a contest ends (`part-v::b02`). Both are stated foreign taxes (`foreign_tax.<slug>`), which Form 1116 already reads. Schedule C does not feed them.

B. **A change that is only exchange-rate movement.** Not now: under the smaller of $10,000 or 2% it needs no redetermination, and "you must adjust your U.S. tax in the tax year in which the accrued foreign taxes are paid" (`irs-1116-inst-2025::sec::foreign-tax-redeterminations::b02`, `b03`). No Form 1116 line names where that adjustment goes, and Schedule C does not report it. Changes no Schedule C dollars.

C. **A carryover into 2025 that a redetermination changes.** Not now: Form 1116 line 10 takes the stated carryover, so the taxpayer states the corrected one. Changes no Schedule C dollars.

1. **Column 9, the rate.** Done: the rate is stated. "Enter the exchange rate originally used to convert the local currency ... to U.S. dollars" (`specific-instructions::b02`). Pub. 514 agrees for a refund: "the exchange rate that was used to translate each amount when originally claimed" (`irs-pub-514-2025::sec::notice-to-the-irs-of-redetermination::b04`). The engine's rate tables start in 2025 and cannot know the rate of an earlier return, so the rate is stated, as printed, in units of local currency for one dollar (column 10 divides column 7 by it). For an additional tax paid more than 24 months late, Form 1116's instructions name the rate of the day paid (`foreign-tax-redeterminations::b01`); the stated rate is then that rate. No dollars change: the engine does not choose a rate.
2. **Column 8, the functional currency amount.** Done. Stated when given. Else column 7 for a payor that keeps its books in the local currency, and column 10 for a payor whose functional currency is the dollar ("Unless you are self-employed, your functional currency is the U.S. dollar", `irs-pub-514-2025::sec::foreign-currency-and-exchange::b02`). Own reading. Changes no total.
3. **Part III column 2.** Done. "Enter the redetermined foreign income taxes paid or accrued" (`part-iii::b01`). The engine takes the earlier return's column 3, adds the year's Part I column 10 amounts and takes off its Part II column 10 amounts. Own reading of an amount the instructions do not spell out. Changes Part III column 2 only.
4. **Part II column 4 under the 2-year rule.** Done (fixed in review, 2026-11-28). "Enter in column 4 the date that is 24 months after the close of the tax year to which the foreign income taxes relate" (`part-ii::b01`). The same block calls column 5 "the foreign tax year", and the relation back year is "the U.S. tax year in which the foreign income taxes being redetermined were originally taken into account" (`who-must-file::b03`). The regulation agrees: "24 months after the close of the taxable year of the section 901 taxpayer" (`cfr-26-2025::sec::s1.905-3::a-p3`). The engine counts from column 1, the relation back year. A UK tax year that ended 04/05/2023 on a 2023 return gives 12/31/2025, not 04/05/2025. No dollars. No conflict: the statute and the instructions agree.
5. **Copies for boxes e and f.** Done. One Schedule C per category, and each has one line h or i. The engine prints one copy for each sanctioned or treaty country. Own reading. No dollars.
6. **Copy order.** Done. The instructions give none. The engine prints the copies in the order of boxes a to g. No dollars.
7. **Part V columns 9 and 10.** Done. "Tax Refunded, if Any" and "Additional Tax Paid, if Any": blank when none, and blank for a contest still open. In dollars, as stated. No dollars change.
8. **Part V for an earlier contest.** Done. Reported "for each tax year following the year in which a provisional foreign tax credit election is made ... up to and including the tax year in which the contest is resolved" (`purpose-of-schedule::b03`). The regulation agrees: "For each taxable year following the year in which an election ... is made" (`cfr-26-2025::sec::s1.905-1::d-4-iv`). `purpose-of-schedule::b02` says to "file Form 7204 ... and report those additional foreign income taxes paid in Part V" and names no year, so it does not conflict. The contested tax fact is one fact for Form 7204 and Schedule C (`facts/kinds/foreignTaxRedetermination.ts`). The engine reports a contest whose column 1 year is before 2025, unless it was resolved before 2025. A contest of 2025, or one whose column 1 is not a date, is this return's Form 7204, not Part V. A reported contest with no category, column 3, column 5 or columns 6 and 7 is listed as missing and prints no row. No dollars.
10. **Payor ID for the taxpayer.** Done. "If you paid the tax directly, enter your name" (`specific-instructions::b02`), with an EIN or a reference ID. An individual has no EIN; the scenario uses a reference ID the taxpayer assigns. No dollars.
11. **Increase for a cash-basis taxpayer.** Done, as a gap. An additional tax for an earlier year "isn't a foreign tax redetermination" for a cash-basis taxpayer (`purpose-of-schedule::b01`). When `foreign_tax_credit.claim_accrued` is not true and Part I has a fact, Part I and the year's Part III column 2 are unsupported with a reason that says to record it as a stated foreign tax.
12. **Column 12 of Part II below 0.** Not now: a refund larger than the tax reported would give a negative column 12, and the engine prints it as computed. Not expected to happen.
13. **Column 11 when the same year has an increase and a decrease.** Done. "Enter the U.S. dollar amount of foreign income tax of each payor that was reported by the taxpayer on its original or amended return (not taking into account the foreign tax redetermination)" (`specific-instructions::b02`). The engine takes the stated reported amount in both parts: $10,000 in Part I and in Part II, not the Part I column 12 ($10,649) as Part II's starting point. Own reading; the blind fill agrees. Changes Part II column 12 by the Part I increase when read the other way.
14. **Column 8 for a dollar payor (doubt 2), from the blind fill.** Done. The blind preparer entered the euro amount (2,500) in column 8 for an individual payor, as column 7 holds. The engine enters column 10 ($2,705): column 8 is "denominated in the functional currency of the payor" (`part-i::b01`), and an individual's is the dollar. No total changes.
15. **A half dollar.** Done. Column 10 of 101 units at a rate of 2 is $50.50; the engine and the blind fill give $51 by the project's 1040 rounding rule. The schedule states no rounding rule.
16. **Kaisel's reference IDs.** Not now. Line 6c's rule builds the ID from the year and month of Form 7204 line 1, the country code and a counter (`irs-7204-inst-2025::sec::line-6c::b01`): kaisel's 2024 Japanese contest would be 202412JA0001. The scenario states KT7204JA0001, and Part V prints the stated ID. Changing it changes kaisel's locked column 3 and Part I column 13. No dollars.

## Pattern change

- **Statements for overflow rows.** Before: a part with more relation back years, payors or contested taxes than it prints is unsupported. After: the engine would print an attached statement in the format of Schedule C, as the instructions ask (see Proposals).
- **Amended-return amounts.** Before: Part III column 5 and Part IV columns 2 and 4 are unsupported. After: they would take stated amounts from an amended return prepared elsewhere (see Proposals).

## Gaps (unsupported)

| Fields | Why |
| --- | --- |
| Part III column 5 (rows A, B) | The earlier year's credit figured again: an amended return. |
| Part IV columns 2 and 4 (rows A, B) | The earlier year's U.S. tax figured again, and its difference: an amended return. |
| A whole part with more than 2 relation back years, more than 3 payors in a year, or more than 5 contested taxes | The instructions ask for an attached statement (`specific-instructions::b01`); the engine writes no statements. |
| Part I when the taxpayer credits taxes when paid | See doubt 11. |

Part IV also has rows for "other affected years" (a carryover changed by the redetermination). The engine cannot know them: it prints the relation back years only.

## Confidence

| Field group | Confidence |
| --- | --- |
| Header, boxes a–g, lines h and i | stated rule |
| Parts I and II, columns 1–7, 9, 11, 13 | stated rule (stated facts) |
| Parts I and II, columns 10 and 12, subtotals | stated rule (the form's arithmetic); the who-must-file example and the Pub. 514 refund example as unit tests |
| Parts I and II, column 8 | own reading |
| Part II column 4 under the 2-year rule | stated rule (the definitions and § 1.905-3(a)) |
| Part III columns 1, 3, 4; Part IV columns 1, 3 | stated rule (stated facts) |
| Part III column 2 | own reading; the who-must-file example as a unit test |
| Part III column 5; Part IV columns 2, 4 | unsupported |
| Part V | stated rule (stated facts) |

## Blind fill (2026-11-28)

Thirteen cases, filled by hand from the blank form and instructions. Five lines differ, all dollar amounts; the engine stands on each.

- Case 1, Part I column 8: engine $2,705, blind 2,500 euros. See doubt 14.
- Case 3, Part I columns 10 and 12: engine $3,203 and $9,403, blind $3,204 and $9,404. The blind fill divided wrong: 485,000 ÷ 151.4 = 3,203.43.
- Case 6, Part II columns 10 and 12: engine $811 and $4,189, blind $973 and $4,027. See doubt 9.

## Second opinions

- **PolicyEngine-US 2.154.4** (commit 8769cc75bc): not modeled. It has a foreign tax credit (`credits/foreign_tax/`) with the foreign tax as a bare input, and no variable or parameter for a redetermination, the 2-year rule or Schedule C. Nothing to compare.
- **IRS Direct File**: not compared. The repository names it (issue #140) but has no checkout, and its scope does not reach the foreign tax credit forms.

## Proposals for a discussion

- **Amended-return amounts as stated answers.** Part III column 5 and Part IV columns 2 and 4 could take the amounts from an amended return prepared elsewhere, as stated answers on the earlier-return fact. That would let the schedule print in full, but the engine would print a credit and a tax it did not figure.
- **A statement for overflow rows.** A part with more rows than it prints needs an attached statement in the format of Schedule C. A general way to print statements would serve this form and others (Form 8824 made the same choice, `docs/rule-decisions.md` row 13).
