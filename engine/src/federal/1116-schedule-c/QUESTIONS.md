# Schedule C (Form 1116): open points

Schedule C reports changes in 2025 to foreign taxes that an earlier return took into account. It identifies and totals them. Nothing from it enters the 2025 Form 1116 or Form 1040: the effect on the earlier year is an amended return.

The law library was not installed when these rules were written, so no statute text was read.

## Nothing reaches this year's return

- The instructions send two current-year cases to Form 1116, not Schedule C. A cash-basis taxpayer's additional tax for an earlier year goes on "Form 1116, Part II, filed for the tax year in which you paid" it (`irs-1116-schc-inst-2025::sec::purpose-of-schedule::b01`), and so does the additional tax a cash-basis taxpayer pays when a contest ends (`part-v::b02`). Both are stated foreign taxes (`foreign_tax.<slug>`), which Form 1116 already reads. Schedule C does not feed them.
- A change that is only exchange-rate movement and under the smaller of $10,000 or 2% needs no redetermination: "you must adjust your U.S. tax in the tax year in which the accrued foreign taxes are paid" (`irs-1116-inst-2025::sec::foreign-tax-redeterminations::b02`, `b03`). No Form 1116 line names where that adjustment goes, and Schedule C does not report it. The engine does not make it. Changes no Schedule C dollars.
- A redetermination can change a carryover into 2025. Form 1116 line 10 takes the stated carryover, so the taxpayer states the corrected one. Changes no Schedule C dollars.

## Doubts, each with its default

1. **Column 9, the rate.** "Enter the exchange rate originally used to convert the local currency ... to U.S. dollars" (`specific-instructions::b02`). Pub. 514 agrees for a refund: "the exchange rate that was used to translate each amount when originally claimed" (`irs-pub-514-2025::sec::notice-to-the-irs-of-redetermination::b04`). The engine's rate tables start in 2025 and cannot know the rate of an earlier return, so the rate is stated, as printed, in units of local currency for one dollar (column 10 divides column 7 by it). For an additional tax paid more than 24 months late, Form 1116's instructions name the rate of the day paid (`foreign-tax-redeterminations::b01`); the stated rate is then that rate. No dollars change: the engine does not choose a rate.
2. **Column 8, the functional currency amount.** Stated when given. Else column 7 for a payor that keeps its books in the local currency, and column 10 for a payor whose functional currency is the dollar ("Unless you are self-employed, your functional currency is the U.S. dollar", `irs-pub-514-2025::sec::foreign-currency-and-exchange::b02`). Own reading. Changes no total.
3. **Part III column 2.** "Enter the redetermined foreign income taxes paid or accrued" (`part-iii::b01`). The engine takes the earlier return's column 3, adds the year's Part I column 10 amounts and takes off its Part II column 10 amounts. Own reading of an amount the instructions do not spell out. Changes Part III column 2 only.
4. **Part II column 4 under the 2-year rule.** "Enter in column 4 the date that is 24 months after the close of the tax year to which the foreign income taxes relate" (`part-ii::b01`). The engine counts from column 5, "Foreign Tax Year to Which Tax Relates". A foreign tax year that ends on a day other than the U.S. year end gives another date. No dollars.
5. **Copies for boxes e and f.** One Schedule C per category, and each has one line h or i. The engine prints one copy for each sanctioned or treaty country. Own reading. No dollars.
6. **Copy order.** The instructions give none. The engine prints the copies in the order of boxes a to g. No dollars.
7. **Part V columns 9 and 10.** "Tax Refunded, if Any" and "Additional Tax Paid, if Any": blank when none, and blank for a contest still open. In dollars, as stated. No dollars change.
8. **Part V for an earlier contest.** Reported "for each tax year following the year in which a provisional foreign tax credit election is made ... up to and including the tax year in which the contest is resolved" (`purpose-of-schedule::b03`). The engine reports each contested-tax fact unless it was resolved before 2025; Cade records the fact only from the year after the Form 7204 election. No dollars.
9. **A refund the foreign country taxes.** Pub. 514: "reduce the amount of the refund by the foreign tax paid on the refund" (`notice-to-the-irs-of-redetermination::b08`). Column 7 is stated net of that tax. No engine choice.
10. **Payor ID for the taxpayer.** "If you paid the tax directly, enter your name" (`specific-instructions::b02`), with an EIN or a reference ID. An individual has no EIN; the scenario uses a reference ID the taxpayer assigns. No dollars.
11. **Increase for a cash-basis taxpayer.** An additional tax for an earlier year "isn't a foreign tax redetermination" for a cash-basis taxpayer (`purpose-of-schedule::b01`). When `foreign_tax_credit.claim_accrued` is not true and Part I has a fact, Part I and the year's Part III column 2 are unsupported with a reason that says to record it as a stated foreign tax.
12. **Column 12 of Part II below 0.** A refund larger than the tax reported would give a negative column 12. The engine prints it as computed. Not expected to happen.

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
| Part II column 4 under the 2-year rule | own reading |
| Part III columns 1, 3, 4; Part IV columns 1, 3 | stated rule (stated facts) |
| Part III column 2 | own reading; the who-must-file example as a unit test |
| Part III column 5; Part IV columns 2, 4 | unsupported |
| Part V | stated rule (stated facts) |

## Proposals for a discussion

- **Amended-return amounts as stated answers.** Part III column 5 and Part IV columns 2 and 4 could take the amounts from an amended return prepared elsewhere, as stated answers on the earlier-return fact. That would let the schedule print in full, but the engine would print a credit and a tax it did not figure.
- **A statement for overflow rows.** A part with more rows than it prints needs an attached statement in the format of Schedule C. A general way to print statements would serve this form and others (Form 8824 made the same choice, `docs/rule-decisions.md` row 13).
