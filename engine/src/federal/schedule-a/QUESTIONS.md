# Schedule A: open doubts

Doubts about the line 8 box and the seller's identification next to line 8b. None has two official texts that conflict, so none is a decision.

1. **Which loan the box names.** The box is one checkbox for all home loans (`irs-1040sa-inst-2025::sec::line-8::b01`). The engine asks two answers: one for the Form 1098 loan, one for the loans on line 8b. Either checks the box. Only the Form 1098 answer changes a line (below). Changes dollars: no.

2. **The Form 1098 loan with the box checked is a gap.** "See Pub. 936 to figure your deduction if you must check the box on line 8" (`line-8::b03`), and line 8a takes only "the deductible mortgage interest and points that were reported to you on Form 1098" (`line-8a::b01`). The engine does not model Pub. 936, so line 8a is unsupported, and lines 8e, 10 and 17 carry the same gap. The comparison hands the item to the CPA, as for a loan over the debt limit. Changes dollars: no; the return is unsupported until a person figures the line.

3. **Line 8b is the deductible amount, as stated.** "Report your deductible mortgage interest on line 8b" (`line-8b::b01`). The answer `mortgage.interest_not_form_1098` is that amount, so a line 8b loan with the box checked changes no line: the taxpayer has already taken out the part that is not deductible. Line 8a starts from the lender's box 1 instead, which is the interest paid. Changes dollars: no, but the engine trusts a figure the taxpayer works out with Pub. 936.

4. **Loans from before October 14, 1987.** Their proceeds "are treated as having been used to buy, build, or substantially improve the home" (`line-8::b02`). The engine does not read this exception: a Form 1098 loan with the box answer true is a gap even when it is that old. Such a loan is rare in 2025. Changes dollars: no; a gap, not a wrong amount.

5. **Interest on another borrower's Form 1098.** A paper return names that borrower in an attached statement and prints "See attached" next to line 8b (`line-8b::b02`). The engine writes no attached statements, so the seller line is unsupported when `mortgage.interest_on_other_persons_form_1098` is true. Line 8b's amount still prints. Changes dollars: no.

6. **The seller line's format.** The engine prints "name, identifying number, address" on one line; the widget wraps. The instructions give no order. Changes dollars: no.

7. **The box answers are optional.** Absent means all proceeds went to the home (`engine/tests/integration/optionalInputs/federal-schedule-a.ts`), so the 18 scenarios with a Form 1098 are unchanged. A taxpayer who used a home equity loan for a car and is never asked keeps the full interest on line 8a. Changes dollars: yes, in that case; Cade must ask when a home equity loan or a cash-out refinance comes up.

8. **Lines 8e, 10 and 17 with a Form 8396 gap.** They were blank while line 8a was unsupported for Form 8396 line 3. They now carry line 8a's gap, so the return shows the gap instead of a blank line. No scenario had this case. Changes dollars: no.

## Confidence

| Field group | Confidence |
| --- | --- |
| Line 8 box | Stated rule (`line-8::b01`), the taxpayer's answers |
| Line 8a with the box checked for its loan | Unsupported (Pub. 936) |
| Seller name, identifying number, address | Stated rule (`line-8b::b02`), the taxpayer's answers |
| Seller line with interest on another borrower's Form 1098 | Unsupported (attached statement) |

## Proposals for a discussion

- **Pub. 936 Table 1.** One worksheet figures the deductible interest both for a loan over the debt limit (today line 8a waits) and for a loan whose proceeds went partly elsewhere (today a gap). It needs each loan's average balance and the part that is home acquisition debt, as stated answers. Its line 15, the interest that is not home mortgage interest, could then go to Form 4952 or a business schedule when the proceeds went there (`line-8::b02`).
- **Attached statements.** Several forms need one (Form 8874, Form 8824, this line). A shared way to write a statement page would let the "See attached" cases print.
