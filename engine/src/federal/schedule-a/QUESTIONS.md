# Schedule A: open doubts

Doubts about the line 8 box and the seller's identification next to line 8b, line 5a's income taxes and the limits on gifts.

## Two texts conflict

None. No doubt below has two official texts that point different ways, so this form has no `DECISIONS.md` row for these fields.

## Should we do this now

1. **Which loan the box names.** Done. The box is one checkbox for all home loans (`irs-1040sa-inst-2025::sec::line-8::b01`). The engine asks two answers: one for the Form 1098 loan, one for the loans on line 8b. Either checks the box. Only the Form 1098 answer changes a line (item 2). Changes dollars: no.

2. **The Form 1098 loan with the box checked is a gap.** Done as a gap. "See Pub. 936 to figure your deduction if you must check the box on line 8" (`line-8::b03`), and line 8a takes only "the deductible mortgage interest and points that were reported to you on Form 1098" (`line-8a::b01`). The engine does not model Pub. 936, so line 8a is unsupported, and lines 8e, 10 and 17 carry the same gap. The comparison hands the item to the CPA, as for a loan over the debt limit. Changes dollars: no; the return is unsupported until a person figures the line. The worksheet is a pattern change (below).

3. **Line 8b is the deductible amount, as stated.** Done. "Report your deductible mortgage interest on line 8b" (`line-8b::b01`). The answer `mortgage.interest_not_form_1098` is that amount, so a line 8b loan with the box checked changes no line: the taxpayer has already taken out the part that is not deductible. Line 8a starts from the lender's box 1 instead, which is the interest paid. Changes dollars: no, but the engine trusts a figure the taxpayer works out with Pub. 936.

4. **Loans taken out on or before October 13, 1987.** Not now: a loan that old with a balance in 2025 is rare, and the result is a gap, not a wrong amount. Their proceeds "are treated as having been used to buy, build, or substantially improve the home" (`line-8::b02`). The engine does not read this exception: a Form 1098 loan with the box answer true is a gap even when it is that old.

5. **Interest on another borrower's Form 1098.** Done as a gap. A paper return names that borrower in an attached statement and prints "See attached" next to line 8b (`line-8b::b02`). The engine writes no attached statements, so the seller line is unsupported when `mortgage.interest_on_other_persons_form_1098` is true. Line 8b's amount still prints. Changes dollars: no. Attached statements are a pattern change (below).

6. **The seller line's format.** Done. The engine prints "name, identifying number, address" on one line; the widget wraps onto its second dotted line (falendre). The instructions give no order. Changes dollars: no.

7. **More than one seller.** Not now: the facts hold one seller, the dotted lines next to line 8b have room for about one, and a second seller-financed home loan is rare. A second seller cannot be stated; the taxpayer would name the second one by hand.

8. **The box answers are optional.** Done. Absent means all proceeds went to the home (`engine/tests/integration/optionalInputs/federal-schedule-a.ts`), so the 18 scenarios with a Form 1098 are unchanged. A taxpayer who used a home equity loan for a car and is never asked keeps the full interest on line 8a. Changes dollars: yes, in that case; Cade must ask when a home equity loan or a cash-out refinance comes up.

9. **Lines 8e, 10 and 17 with a Form 8396 gap.** Done. They were blank while line 8a was unsupported for Form 8396 line 3. They now carry line 8a's gap, so the return shows the gap instead of a blank line. No scenario had this case. Changes dollars: no.

10. **Line 24 of Pub. 526 Worksheet 2 holds cash and property together.** Done: cash takes it first. Line 24 limits the gifts of lines 5 and 7 (cash and property other than capital gain property, to organizations that are not 50% limit organizations) as one amount; the worksheet does not say which part goes on Schedule A line 11 and which on line 12 (`irs-pub-526-2025::sec::worksheet-2-applying-the-deduction-limits::b04`, `::b11`). Changes dollars: no; line 14 is the same.

11. **Personal-use property with no basis is not capital gain property.** Done. A car or clothing given with no basis stated goes on Worksheet 2 line 9, not line 8: such property is worth less than it cost, so a sale would bring no gain (`usc-26-2025::sec::s170::b-1-C-iv`). Any other gift held more than 1 year with no basis (or no date acquired) is a gap above 20% of AGI. Changes dollars: only for a car or household item that rose in value, which is rare.

12. **The answers on the donees are asked of every return with a gift.** Done. The resolver runs before AGI is known, so it cannot ask only when the gifts pass 20% of AGI. One yes or no covers the common case (`charitable.all_to_fifty_percent_organizations`); only a no asks the cash to other organizations and each gift's donee. Changes dollars: no.

13. **A carryover from an earlier year above 20% of AGI is a gap.** Worksheet 2 is not for a return with a carryover (`::b01`, "Caution"), and the carryover's limit categories are not recorded. Under 20% of AGI no limit applies, so line 13 prints as stated. Not now: a carryover needs its categories as stated answers (60% cash, 50%, 30%, 30% capital gain, 20%) and the order of `::b07`.

14. **W-2 box 14 labels for the state funds.** Done for the labels listed in `stateIncomeTax.ts` (SDI, CA SDI, NJ SDI, NJ FLI, NY SDI, NY PFL, RI TDI). The instructions also name Alaska, New Jersey and Pennsylvania unemployment funds and Washington's funds; their box 14 labels vary by employer, so they are not counted. VPDI (a voluntary plan) is not the state fund. Changes dollars: yes, for those other funds; the taxpayer would state them.

15. **California estimated payments as a separate answer.** Done. Line 5a takes estimated payments made during 2025 (`state-and-local-income-taxes::b01`); Form 540 line 72 takes the 2025 estimated tax, which counts a payment made in January 2026 and not one made in January 2025 for 2024. So the answers differ, and Schedule A asks its own (`state_local_tax.estimated_payments`). California's 2024 overpayment credited to 2025 is one answer for both forms (`ca_payments.prior_year_overpayment_applied`).

## Pattern change

- **Pub. 936 Table 1.** Before: a loan over the debt limit makes line 8a wait, and a Form 1098 loan with the box checked makes it a gap. After: one worksheet figures the deductible interest for both from each loan's average balance and its home acquisition part, as stated answers, and its line 15 (interest that is not home mortgage interest) goes to Form 4952 or a business schedule when the proceeds went there (`line-8::b02`).
- **Attached statements.** Before: a line that says "See attached" is a gap (Form 8874, Form 8824, this line). After: a shared statement page lets the engine print the statement and the "See attached" text.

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
