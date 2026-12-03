# Schedule 3 — open questions

Each item is a place where the form and its instructions do not settle a rule. It gives the text, the block id, the default the engine applies, and whether the default can change a dollar amount. The items are sorted under three headings: two texts conflict (decided, with a row in `DECISIONS.md`), should we do this now, and pattern change.

## Two texts conflict

### 1. Line 13b: "If the year of repayment is 2024" (decision `schedule-3-1`)

- Text A: "(If the year of repayment is 2024, and you're taking the credit, enter the credit on Schedule 3 (Form 1040), line 13b ...)" (`irs-pub-525-2025::sec::other-income::b45`).
- Text B: the same 2025 publication's Example 40 repays "In 2025" (`::b45`), and the 2025 Form 1040 instructions put the credit on line 13b with no year (`irs-1040-inst-2025::sec::line-13b-2::b01`).
- Decision: a repayment in 2025, the year of the return, goes on the 2025 line 13b (`resolvePartTwo.ts`, the `DECISION` comment above `claimOfRight`).
- Changes dollars: no; read as written, a 2025 repayment would have no line.

## Should we do this now

### 2. Line 13b: which method gives less tax — done (a stated answer)

- Text: "Figure your tax under both methods and compare the results. Use the method (deduction or credit) that results in less tax" (`irs-pub-525-2025::sec::other-income::b44`); section 1341(a) takes "the lesser of" the two (`usc-26-2025::sec::s1341::a-cont`).
- The engine figures each return once, so it cannot compare the two. The taxpayer's answer `claim_of_right.method` ("deduction" or "credit") states the result of the comparison. The engine asks it for every repayment over $3,000, and asks the two earlier-year taxes only with the credit.
- With "deduction" (Method 1), line 13b is blank by the method, but the Schedule A line 16 deduction is not figured: line 13b is a gap (`CLAIM_OF_RIGHT_DEDUCTION_GAP`), and lines 14, 15 and Form 1040 line 31 with it. Before this change, a recorded repayment always took the credit (Pub. 525 Example 40: $5,335 of tax with the credit, $5,156 with the deduction).
- Not done now: the deduction itself (proposal 2 below).

### 3. Line 13b: more than one earlier year — done (the default)

- Text: Pub. 915 refigures "the total of your actual tax amounts" for each earlier year (`irs-pub-915-2025::sec::repayments-more-than-gross::b03`).
- Default: the two stated taxes are the totals of every earlier year that included the repaid amounts.
- Changes dollars: no.

### 4. Line 13a: an S corporation's code H and stock basis — not now

- Text: "Reduce the basis of your stock by this tax" (`irs-1120sk1-inst-2025::sec::box-13-credits::b05`).
- Default: the K-1 asks the owner for the stock basis reduction of its credits (`businessCreditReduction`, the same answer as for a business credit; `passThrough/basis.ts`). The engine does not subtract the code H amount by itself.
- Not now: the subtraction is a change to the shared basis layer of every K-1 (`passThrough/basis.ts`), not to Schedule 3.
- Changes dollars: no on Schedule 3; yes on Form 7203 when the answer leaves the tax out.

### 5. Line 13c is a gap whenever it has an amount — not now

- Text: "Enter any net elective payment election amount from Form 3800, Part III, line 6, column (j)" (`irs-1040-inst-2025::sec::line-13c::b01`).
- Default: line 13c adds column (j) of every Part III row, as Form 3800's line 6 does. Form 3800 makes column (j) a gap for any elective payment (`3800/credits.ts`, `ELECTIVE_PAYMENT_GAP`), so line 13c, line 14, line 15 and Form 1040 line 31 are that gap.
- Not now: column (j) is Form 3800's rule, in its own folder.
- Changes dollars: no (the return is visibly incomplete).

### 6. The line 6 credits without their form — done

- Before: lines 6a, 6b, 6c, 6h, 6i, 6j, 6k, 6l, 12, 13z and 14 were unsupported ("No scenario uses this credit or payment yet") when their source form did not file.
- Default now: blank. Each line has one source form, and without it nothing applies. A gap of the source form stays a gap here.
- Changes dollars: no.

### 7. Line 11: total wages over $176,100 — done (law audit schedule-3-F3)

- Text: the credit is for a person who "had more than one employer for 2025 and total wages of more than $176,100" (`irs-1040-inst-2025::sec::line-11-2::b01`); 26 U.S.C. 6413(c)(1) gives it only when the wages "exceed the contribution and benefit base".
- Default: the wages are W-2 boxes 3 and 7 of each person. At $176,100 or less, line 11 is blank: the tax withheld in error is the employers' to repay. A W-2 with tax in box 4 and no box 3 makes line 11 a gap when the worksheet shows an excess.
- Changes dollars: yes, only for wages at or below the base with too much withheld; no scenario.

### 8. Line 1 by the election: which taxes are creditable — done (law audit schedule-3-F1, F4, F5, F6)

- The election follows the Form 1116 instructions' conditions (`federal/1116/QUESTIONS.md` item 16). The rules of creditability and line 12 still apply to it (`publications-see-pub-514-foreign-tax-credit-for::b03`); `federal/1116/creditable.ts` has them, and item 16 there lists the answers.
- Changes dollars: yes, only for a tax that is not creditable; no scenario.

## Pattern change

The proposals below. Each is a change to how a return is evaluated, a new input document or a new form.

## Confidence

| Field group | Confidence |
| --- | --- |
| Line 6e (reserved), line 6z (left blank) | stated rule |
| Lines 6a to 6m from their forms, 7, 8 | stated rule (unchanged; blank without the form) |
| Line 13a from K-1 code H | stated rule |
| Line 13b | published example with numbers (Pub. 525 Example 40); the method is a stated answer |
| Line 13c | stated rule; always a Form 3800 gap today |
| Line 13d | own reading, with the statute (no 2025 inclusion year: `usc-26-2025::sec::s965::a`); a 2025 triggering event is unsupported |
| Line 13z (Form 8689; 1062NL from the stated Form 1062 line 14; section 960(c) gap) | stated rule |
| Lines 14, 15 | stated rule (the form's arithmetic) |

## Proposals for a discussion

1. **Form 2439 on line 13a.** Before: the engine holds no Form 2439, so only a K-1 code H reaches line 13a. After: a Form 2439 fact kind and document generator; box 2 on line 13a, box 1a on Schedule D line 11, and boxes 1b to 1d on the Schedule D worksheets (`schedule-d/QUESTIONS.md`, pattern change 2). It is a new input document, so a person decides.
2. **Method 1 of a claim-of-right repayment.** Before: with the stated method "deduction", line 13b is a gap, because Schedule A line 16 takes no repayment deduction; the engine cannot compare the two methods either, so the method is the taxpayer's answer. After: Schedule A line 16 takes the repayment over $3,000 when the method is the deduction, and later a second evaluation of the return picks the method with less tax. The second evaluation changes how a return is evaluated.
3. **Line 13d after a 2025 triggering event.** Before: line 13d is a gap (`resolvePartTwo.ts`, `DEFERRED_965_GAP`), with Form 965-A's own gap. After: Form 965-A figures the triggered liability, and line 13d takes the amount left after the first installment (`965-a/QUESTIONS.md`, item 14). It changes Form 1040 line 16.
4. **Form 1062 on line 13z.** Before: line 13z never took "1062NL" (`irs-1040-inst-2025::sec::virgin-islands-enter-form-8689-and::b01`). Now (law audit schedule-3-F2): line 13z takes 75% of the stated Form 1062 line 14, `farmer_estimated_tax.section_1062_net_tax_liability`, the one fact Forms 2210 and 2210-F read too (`resolvePartTwo.ts`, `partTwo.ts`). Still open: Form 1062 itself, which figures line 14 from the sale; the engine takes line 14 as stated. It is a new form.
5. **Section 960(c) on line 13z.** Before: with Form 5471, Form 1116 line 22 is a gap, and so is line 13z. After: Form 1116 line 22 figured from the excess limitation account. It needs the Form 5471 data the engine does not read.
