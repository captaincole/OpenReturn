# Schedule 1: open questions

Doubts where the form and its instructions do not settle a rule. Each says the text, the default the engine applies, and whether it changes dollars. Block ids are in `irs-1040-inst-2025::sec::` unless another document is named.

## Line 1: the refund worksheet

1. **Worksheet line 1 caps the refund at "your 2024 Schedule A, line 5d".** Text: "Enter the income tax refund from Form(s) 1099-G (or similar statement). But don't enter more than the amount of your state and local income taxes shown on your 2024 Schedule A, line 5d" (`line-7::b03`). Line 5d also holds real estate and personal property taxes. Default: the stated line 5d, as written. Dollars: only when the refund is above the income taxes alone, and then the Exception's case 4 usually sends the refund to Pub. 525.
2. **A refund with no Form 1099-G.** Text: "Report any taxable refund you received even if you didn't receive Form 1099-G" (`additional-income::b01`). Default: line 1 reads Form 1099-G box 2 only; a refund with no form has no fact. Dollars: yes, for that refund.
3. **The Exception's nine cases are one stated answer** (`state_refund.pub_525_case`), except case 1, which box 3 shows. A yes is a gap: the engine has no Pub. 525 Worksheet 2. Dollars: none; the line is unsupported then.
4. **A refund that is not taxable leaves line 1 blank**, not 0 ("None of your refund is taxable"). Dollars: none.

## Line 7

5. **Contributions to a governmental unemployment program.** Text: "If you made contributions to a governmental unemployment compensation program and you aren't itemizing deductions, reduce the amount you report on line 7 by those contributions" (`line-7::b01`). Default: no fact; line 7 is not reduced. Dollars: yes, for such a contributor.
6. **A repayment above the 2025 box 1 amounts** is an earlier year's repayment (Pub. 525, Repayments): line 7 is unsupported then. Dollars: none.

## Lines 8j to 8v

7. **Line 8m above the $1,000,000 limit.** The text says only what to do at or below it (`line-8m::b01`). Default: the medals stay on line 8m, taxable, and line 24c is blank. Dollars: none; the amount is income either way.
8. **Line 8m and Form 1099-MISC box 3.** The medals and prize money "should be reported to you in box 3 of Form 1099-MISC" (`line-8m::b01`). Default: they are a stated answer, like line 8i's prizes; a 1099-MISC fact's box 3 goes to line 8z. Recording both would count them twice.
9. **Line 8q is the taxable part as stated.** Pub. 907 figures it, and Pub. 907 is not in the corpus. Form 5329 Part II reads its own answer (`facts/kinds/taxFavoredAccounts.ts`), not line 8q. Dollars: the 10% additional tax, when the Form 5329 answer is missing.
10. **Line 8s covers only Form 1040 line 1a.** Text: "enter the total amount of the nontaxable payments reported on Form 1040 or 1040-SR, line 1a or 1d" (`line-8s::b01`). Form 1040 line 1d has no rule yet, so the stated amount is the part in W-2 box 1. Dollars: none today; line 1d is unsupported.
11. **Lines 8t and 8u leave Form 1040 line 1a.** Text: "Do not report these wages on line 1a" (`line-1a::b01`) and "do not include this amount on Form 1040, line 1a" (`line-1a::b02`). Other forms that read W-2 box 1 directly for earned income (the earned income credit, Form 2441, Form 8880) still count it. Dollars: yes, for those credits, outside this form.
12. **Line 8t from W-2 box 11.** "This may be shown in box 11 of Form W-2" (`line-8t::b01`). Box 11 can also hold a deferral that vested, which stays wages. Default: the pension is a stated answer, not box 11. Dollars: none.

## Lines 24b and 24c

13. **Line 24b with a net loss.** Renting personal property is a rental activity, so a loss is passive (Form 8582). Default: expenses above line 8l's income make line 24b a gap. Dollars: the loss is not deducted until a person reviews it.
14. **Line 24c and the forms that read line 25.** The AGI test reads total income. Form 1040 line 6b (Social Security), Form 8815, Form 8582 and Form 8990 read Schedule 1 line 25 to figure an amount in total income. Default: line 24c is a gap when one of them is on the return; above $1,000,000 of total income, an IRA contribution or student loan interest also makes it a gap. Dollars: none; the line is unsupported then.

## Line 24k

15. **A trust's box 11 code A skips the at-risk and passive limits.** It is the trust's own costs, deducted "as an adjustment to income" (`irs-1041k1-inst-2025::sec::box-11-code-a-excess-deductions-on::b01`), not a loss of an activity. Default: a new item type, `section_67e_termination_deduction`, with its own route (`federal/passThrough/`). Code B still has no route. Dollars: none.

## Blind fill (2026-12-02)

A preparer filled 14 cases (lines 1, 7, 24b, 24c) from the instructions only. One dollar difference: a $12,000 refund with 2024 Schedule A line 5d of $9,000. The engine enters $9,000; the blind fill entered $12,000. Worksheet line 1 says "But don't enter more than the amount of your state and local income taxes shown on your 2024 Schedule A, line 5d" (`line-7::b03`), so the engine is right. A unit test covers it ("line 1 is at most line 5d").

16. **Line 24c: which adjusted gross income the limit tests.** Text: "If your adjusted gross income is not more than $1,000,000 ($500,000 if married filing separately), these amounts are nontaxable. … figure your adjusted gross income, including the amount of your medals and prize money" (`line-8m::b01`). Default: Form 1040 line 9 less every other adjustment on lines 11 to 24k, with line 24c itself not subtracted. The blind fill read it the same way. Dollars: yes, near the limit. Example: married filing separately, total income $520,000 with $25,000 of medals and a $30,000 SEP deduction: the test amount is $490,000, so line 24c is $25,000.

## Second opinions

Compared with PolicyEngine-US 2.162.1 (commit 50af7fba69), sparse checkout of `variables/gov/irs`, `parameters/gov/irs` and `variables/household`.

- **Line 1:** `salt_refund_income` is a bare input (the taxable amount), with no refund worksheet. Nothing to compare.
- **Line 7:** `taxable_unemployment_compensation` takes the amount received net of repayments, as the engine does; its exclusion is the 2020 one and does not apply to 2025.
- **Line 11:** educator expense cap $300 for 2025, per educator, no sharing between spouses. Same as the engine.
- **Lines 8j to 8v, 24b, 24c, 24g, 24k, 24z:** not modeled (no Olympic medal, personal property rental or jury duty rule). Early withdrawal penalty and alimony are bare inputs.
- No disagreement on a constant or a formula. IRS Direct File tax logic has no checkout in this repo; not compared.

## Proposals for a discussion

1. **The names at the top of Schedule 1.** The rule exists (`federal/returnNames.ts`, `namesOnReturn`). Binding it prints a name on every Schedule 1: 198 locked golden PDFs change, answer-key scenarios (tcb-*) among them. The task forbids changing those goldens, so the binding returns a gap that names this reason. Proposal: bind `namesOnReturn` and regenerate every Schedule 1 golden in one pull request that changes nothing else.

## Confidence by field group

| Fields | Confidence |
| --- | --- |
| Line 1 (refund worksheet) | stated rule; Pub. 525 Examples 30 and 32 as tests |
| Line 7, its box and amount | stated rule |
| Form 1099-K entry space | published example with numbers (four examples) |
| Lines 8j, 8l, 8q, 8r, 8s, 8t, 8u, 8v, 24g | stated rule (a stated amount) |
| Lines 8m and 24c | stated rule; own reading above the limit and for the circular cases |
| Line 24b | stated rule; own reading for a net loss |
| Line 24k | stated rule |
| Lines 24z and 24z type | stated rule: "Leave line 24z blank" |
| Header name | unsupported (proposal 1) |
