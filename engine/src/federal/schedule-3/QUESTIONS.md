# Schedule 3 — open questions

Each item is a place where the form and its instructions do not settle a rule. It gives the text, the block id, the default the engine applies, and whether the default can change a dollar amount.

## 1. Line 13b: which method gives less tax

- Text: "Figure your tax under both methods and compare the results. Use the method (deduction or credit) that results in less tax" (`irs-pub-525-2025::sec::other-income::b44`).
- The gap: Method 1 needs the 2025 tax figured a second time, with a Schedule A line 16 deduction. The engine figures each return once.
- Default: the engine takes the two earlier-year taxes as stated answers and figures the credit (Method 2, step 3). Cade records them only when the taxpayer's comparison favors the credit. With the deduction, nothing is recorded here.
- Changes dollars: yes, when the stated answers follow the wrong method (Pub. 525 Example 40: $5,156 with the deduction, $5,335 with the credit).

## 2. Line 13b: "If the year of repayment is 2024"

- Text: "(If the year of repayment is 2024, and you're taking the credit, enter the credit on Schedule 3 (Form 1040), line 13b ...)" (`irs-pub-525-2025::sec::other-income::b45`). The 2025 publication describes a 2025 repayment everywhere else (Example 40).
- Default: the engine reads it as 2025, the year of the return.
- Changes dollars: no.

## 3. Line 13b: more than one earlier year

- Text: Pub. 915 refigures "the total of your actual tax amounts" for each earlier year (`irs-pub-915-2025::sec::repayments-more-than-gross::b03`).
- Default: the two stated taxes are the totals of every earlier year that included the repaid amounts.
- Changes dollars: no.

## 4. Line 13a: an S corporation's code H and stock basis

- Text: "Reduce the basis of your stock by this tax" (`irs-1120sk1-inst-2025::sec::box-13-credits::b05`).
- Default: the K-1 asks the owner for the stock basis reduction of its credits (`businessCreditReduction`, the same answer as for a business credit; `passThrough/basis.ts`). The engine does not subtract the code H amount by itself.
- Changes dollars: no on Schedule 3; yes on Form 7203 when the answer leaves the tax out.

## 5. Line 13c is a gap whenever it has an amount

- Text: "Enter any net elective payment election amount from Form 3800, Part III, line 6, column (j)" (`irs-1040-inst-2025::sec::line-13c::b01`).
- Default: line 13c adds column (j) of every Part III row, as Form 3800's line 6 does. Form 3800 makes column (j) a gap for any elective payment (`3800/credits.ts`, `ELECTIVE_PAYMENT_GAP`), so line 13c, line 14, line 15 and Form 1040 line 31 are that gap.
- Changes dollars: no (the return is visibly incomplete).

## 6. The line 6 credits without their form

- Before: lines 6a, 6b, 6c, 6h, 6i, 6j, 6k, 6l, 12, 13z and 14 were unsupported ("No scenario uses this credit or payment yet") when their source form did not file.
- Default now: blank. Each line has one source form, and without it nothing applies. A gap of the source form stays a gap here.
- Changes dollars: no.

## Confidence

| Field group | Confidence |
| --- | --- |
| Line 6e (reserved), line 6z (left blank) | stated rule |
| Lines 6a to 6m from their forms, 7, 8 | stated rule (unchanged; blank without the form) |
| Line 13a from K-1 code H | stated rule |
| Line 13b | published example with numbers (Pub. 525 Example 40) |
| Line 13c | stated rule; always a Form 3800 gap today |
| Line 13d | own reading, with the statute (no 2025 inclusion year: `usc-26-2025::sec::s965::a`); a 2025 triggering event is unsupported |
| Line 13z (Form 8689; section 960(c) gap) | stated rule |
| Lines 14, 15 | stated rule (the form's arithmetic) |

## Proposals for a discussion

1. **Form 2439 on line 13a.** Before: the engine holds no Form 2439, so only a K-1 code H reaches line 13a. After: a Form 2439 fact kind and document generator; box 2 on line 13a, box 1a on Schedule D line 11, and boxes 1b to 1d on the Schedule D worksheets (`schedule-d/QUESTIONS.md`, pattern change 2). It is a new input document, so a person decides.
2. **Method 1 of a claim-of-right repayment.** Before: Schedule A line 16 takes no repayment deduction, and the engine cannot compare the two methods. After: a Schedule A line 16 answer for the repayment over $3,000, and a second evaluation of the return to pick the method with less tax. The second evaluation changes how a return is evaluated.
3. **Line 13d after a 2025 triggering event.** Before: line 13d is a gap (`resolvePartTwo.ts`, `DEFERRED_965_GAP`), with Form 965-A's own gap. After: Form 965-A figures the triggered liability, and line 13d takes the amount left after the first installment (`965-a/QUESTIONS.md`, item 14). It changes Form 1040 line 16.
4. **Form 1062 on line 13z.** Before: the engine has no Form 1062 and no fact for the election to defer the tax on a sale of qualified farmland, so line 13z never takes "1062NL" (`irs-1040-inst-2025::sec::virgin-islands-enter-form-8689-and::b01`). After: a Form 1062 with its rules; line 13z takes 75% of its line 14. It is a new form.
5. **Section 960(c) on line 13z.** Before: with Form 5471, Form 1116 line 22 is a gap, and so is line 13z. After: Form 1116 line 22 figured from the excess limitation account. It needs the Form 5471 data the engine does not read.
