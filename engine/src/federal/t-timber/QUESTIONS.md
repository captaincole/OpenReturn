# Form T (Timber): open doubts

Form T is Rev. December 2013; its instructions are `irs-t-timber-inst-2025` and its face `irs-t-timber-face-2025`. The instructions have no worked example. Pub. 225 and Pub. 544 hold the two numeric examples; both are unit tests (`tests/unit/federal/t-timber/lines.test.ts`). Pub. 535 is not in the corpus. Each doubt below has no conflicting text; the conflicts are in `DECISIONS.md`.

## Questions

1. **The header's tax year.** The face prints "For tax year ending ____, 20__" (`irs-t-timber-face-2025::sec::face-header::b01`). No text says who fills it. The engine prepares calendar-year returns, so it prints "December 31" and "25" on every Form T. No dollars.

2. **How precise line 8 is.** Line 8: "Divide line 7, column (b), by line 7, column (a)" (`face-part-ii::b01`). The box is text, and no text gives its decimal places. The engine prints four places (enough for a rate per board foot) and multiplies lines 10, 12 and 14 by the unrounded quotient, so an account cut in full leaves 0 on line 16, column (b). A preparer who multiplies the printed rate can differ by a dollar on a large quantity. Changes dollars: at most a dollar or two.

3. **The cap on line 14.** Line 14 is the basis of the timber lost, "plus any excess amount where decrease in FMV ... exceeds the standard depletion amount, but not the block basis" (`face-part-ii::b02`); the loss is "not to exceed the basis in the affected block" (`lines-1-through-6::b01`). The engine takes the block basis as line 7b less lines 10 and 12, so line 16, column (b) is never below 0. Changes dollars only when the decrease in FMV is more than the basis left.

4. **Where a pay-as-cut contract's provisions go.** Part I: "do not complete lines 4 through 8. Instead, list the provisions" (`how-to-report-acquisitions::b01`). Part III: "Instead of completing lines 5a, 5b, and 6, briefly state the provisions" (`part-iii::b02`). No text names a box. The engine prints them on the two lines of line 5b. No dollars.

5. **Line 18b with no election.** Line 18b asks "Are you revoking your section 631(a) election?" (`face-part-ii::b02`). With No on line 18a there is no election to revoke, so the engine checks No. With Yes on line 18a it prints the stated answer, and the effective date on Yes. No dollars.

6. **The acres of Part IV lines 2 and 3.** Line 2 is "Total" of line 1, and line 3 has an acres box too (`face-part-iv::b01`). The engine adds the acres of every row (line 2) and of the reforestation rows (line 3), so an acre prepared and planted counts twice. No dollars.

7. **The per-unit boxes and quantities.** The cost per unit (Parts I and III) and the average rate per acre (Part V) print dollars and cents: the total divided by the units. A quantity prints whole when it is whole, else to two places. No dollars.

8. **What a Part V land account holds.** Part V shows "all changes in land accounts" (`part-v::b01`). The engine takes lines 3 and 4 from the land rows (lines 9a-9c, 7a-7c) of the acquisitions and sales that name the land account; timber, improvements and mineral rights are not land. No dollars on the return.

9. **The $10,000 rule.** "Report separately each acquisition of $10,000 or more. You may combine acquisitions of less than $10,000 ... and omit lines 2 and 3" (`how-to-report-acquisitions::b01`); Part III has the same rule (`part-iii::b01`). An item of $10,000 or more that leaves out lines 2 or 3 is a gap. No dollars.

10. **The occasional sale.** "You are not required to file Form T if you only have an occasional sale of timber (one or two sales every 3 or 4 years)" (`who-must-file::b01`). The engine asks it of a section 631(b) outright sale only; timber cut from an account always files the form. No dollars.

11. **Reforestation without Form T.** When Form T does not file, Part IV's information goes on "a statement" (`who-must-file::b02`; `irs-pub-225-2025::sec::capital-expenses::b07`). The engine writes no statement; the deduction still reaches Schedule 1 line 24d. No dollars.

12. **Cost-sharing payments.** "If you have been reimbursed under any governmental reforestation cost-sharing program, you may not claim these expenses unless the amount reimbursed has been included in your income" (`line-4a::b02`). The stand fact states its expenditures net of any payment left out of income; the engine does not check it. Changes dollars when a payment is left in.

13. **Notes at face value.** Part I line 4 is "Amount paid: ... b In interest-bearing notes c In non-interest-bearing notes" (`face-part-i::b01`), and Part III line 4 is "Amount received" with the same two rows (`face-part-iii::b01`). No text says whether a note without interest is entered at its face amount or at a discounted value. The engine prints the stated amount of each note, and lines 8 and 6 add them; the blind fill read the notes the same way. Changes dollars when a preparer discounts a note without interest.

## Where the results go

The instructions send each result to another form; the engine binds one.

- **Schedule 1 line 24d (bound).** The section 194(b) deduction of a property held for investment (`irs-1040-inst-2025::sec::line-24d::b01`). One fact, the stand, feeds Part IV and line 24d. A stated line 24d amount next to it is a gap, and so is an investment property that amortizes: the first year's amortization goes through Form 4562 Part VI (`irs-pub-225-2025::sec::reforestation-costs::b02`), which the engine figures only for a business or rental.
- **Not bound, no gap:** the depletion deduction (Schedule C line 12, Schedule F), the section 631(a) gain and a Part III sale (Form 4797 Part I, or Form 8949 for timber held as an investment), and a business property's reforestation deduction. Each receiving line already reads its own stated answer: the business's depletion expense, a business property sale, a capital asset sale, a business expense. Form T sends them nothing, so nothing is counted twice; the taxpayer states the amount on both. The fager scenario states its section 631(b) sale on Form 4797 this way.

## Proposals for a discussion

- **Link a timber account to its business.** A `business` slug on the account fact would let Schedule C line 12 or Schedule F take the depletion deduction from Form T. The deduction is not line 10: timber cut but not sold goes into closing inventory (`irs-pub-225-2025::sec::timber-depletion::b03`), and with a section 631(a) election the basis is part of the Form 4797 gain. The link needs the quantity sold and the inventory rule, a change to how Schedule C reads expenses.
- **Feed Form 4797 from Part III and section 631(a).** A Part III sale or a 631(a) cutting would add a Form 4797 Part I row: price (or the FMV on the first day of the year), the Part II basis, the date acquired. That is a second source of Form 4797 rows next to the business property sale fact, a change to the structure of Form 4797.

## Second opinions

- **Blind fill (2026-11-29).** A preparer filled 14 cases (Parts I to V) from the blank form and the instructions only. All 74 values match the engine: no dollar difference and no blank-against-0 difference. The preparer's doubts are questions 3 and 13 here and decisions t-timber-1 and t-timber-3; each was read the same way as the engine.
- **PolicyEngine-US 2.154.4 (commit 8769cc75bc).** It does not model timber: no depletion, no section 631, no section 194 reforestation deduction, and its list of above-the-line deductions has no line 24d. Nothing to compare.
- **Other projects.** The repository names no other reference implementation that models Form T or section 194.
- **The constants against the statute.** The $10,000 and $5,000 limits of lines 4a match section 194(b)(1)(B) (`usc-26-2025::sec::s194::b-1`).

## Confidence

| Field group | Confidence |
| --- | --- |
| Header | own reading (question 1) |
| Part I lines 1-8 | stated rule |
| Part I line 9 (allocation, per unit, 9h) | stated rule; per unit own reading (question 7) |
| Part II lines 2-7 | stated rule |
| Part II lines 8, 10 | published example with numbers (Pub. 225, Pub. 544) |
| Part II lines 11, 12, 15, 16 | stated rule |
| Part II lines 13, 14 | stated rule; cap own reading (question 3) |
| Part II lines 17, 18a, 18b | stated rule; 18b own reading (question 5) |
| Part III lines 1-8 | stated rule; pay-as-cut decision t-timber-1 |
| Part IV lines 1-3 | stated rule; acres own reading (question 6) |
| Part IV lines 4a, 4b | stated rule ($10,000, $5,000); decision t-timber-3 |
| Part V lines 1-6, Additional Information | stated rule; land rows own reading (question 8) |
| Schedule 1 line 24d | stated rule |
