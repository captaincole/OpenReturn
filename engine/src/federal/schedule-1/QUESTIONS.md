# Schedule 1: open questions

Doubts where the form and its instructions do not settle a rule. Each says the text, the default the engine applies, and whether it changes dollars. Block ids are in `irs-1040-inst-2025::sec::` unless another document is named.

## Two texts conflict

One: the compensation that limits each spouse's IRA deduction on a joint return (line 20), decided as `schedule-1-1` in `DECISIONS.md`. Every item below is a doubt with one text, or a choice the text leaves to the taxpayer.

## Should we do this now

### Line 1: the refund worksheet

1. **Worksheet line 1 caps the refund at "your 2024 Schedule A, line 5d".** Text: "Enter the income tax refund from Form(s) 1099-G (or similar statement). But don't enter more than the amount of your state and local income taxes shown on your 2024 Schedule A, line 5d" (`line-7::b03`). Line 5d also holds real estate and personal property taxes. Default: the stated line 5d, as written. Dollars: only when the refund is above the income taxes alone, and then the Exception's case 4 usually sends the refund to Pub. 525. Done, as written; the blind fill (below) read it the same way.
2. **A refund with no Form 1099-G.** Text: "Report any taxable refund you received even if you didn't receive Form 1099-G" (`additional-income::b01`). Default: line 1 reads Form 1099-G box 2 only; a refund with no form has no fact. Dollars: yes, for that refund. Not now: it needs a stated refund amount in `stateRefund.ts`, which no scenario asks for yet.
3. **The Exception's nine cases are one stated answer** (`state_refund.pub_525_case`), except case 1, which box 3 shows. A yes is a gap: the engine has no Pub. 525 Worksheet 2. Dollars: none; the line is unsupported then. Not now: Worksheet 2 is a new worksheet with its own answers.
4. **A refund that is not taxable leaves line 1 blank**, not 0 ("None of your refund is taxable"). Dollars: none. Done.

### Line 7

5. **Contributions to a governmental unemployment program.** Text: "If you made contributions to a governmental unemployment compensation program and you aren't itemizing deductions, reduce the amount you report on line 7 by those contributions" (`line-7::b01`). Default: no fact; line 7 is not reduced. Dollars: yes, for such a contributor. Not now: only three states have such a program for employees, and no scenario has one.
6. **A repayment above the 2025 box 1 amounts** is an earlier year's repayment (Pub. 525, Repayments): line 7 is unsupported then. Dollars: none. Not now: Pub. 525's repayment rules are their own computation.

### Lines 8j to 8v

7. **Line 8m above the $1,000,000 limit.** The text says only what to do at or below it (`line-8m::b01`). Default: the medals stay on line 8m, taxable, and line 24c is blank. Dollars: none; the amount is income either way. Done.
8. **Line 8m and Form 1099-MISC box 3.** The medals and prize money "should be reported to you in box 3 of Form 1099-MISC" (`line-8m::b01`). Default: they are a stated answer, like line 8i's prizes; a 1099-MISC fact's box 3 goes to line 8z. Recording both would count them twice. Not now: the 1099-MISC fact does not say which box 3 amount is a medal.
9. **Line 8q is the taxable part as stated.** Pub. 907 figures it, and Pub. 907 is not in the corpus. Text: "You may have to pay an additional tax if you received a taxable distribution from an ABLE account. See the Instructions for Form 5329" (`line-8q::b01`), and Form 5329 files for "taxable distributions from Coverdell ESAs, QTPs, or ABLE accounts" (`irs-5329-inst-2025::sec::who-must-file::b02`). Done (2026-12-02): a stated line 8q amount files the taxpayer's Form 5329, and its Part II is a gap (`federal/5329/accounts.ts`), as for the `taxableEducationOrAbleDistribution` answer. The narenwin scenario leaves line 8q out for that reason; the unit tests cover it.
10. **Line 8s covers only Form 1040 line 1a.** Text: "enter the total amount of the nontaxable payments reported on Form 1040 or 1040-SR, line 1a or 1d" (`line-8s::b01`). Form 1040 line 1d has no rule yet, so the stated amount is the part in W-2 box 1. Dollars: none today; line 1d is unsupported. Not now: line 1d is Form 1040's line.
11. **A W-2 with box 12 code II asks line 8s.** Text: "Your nontaxable Medicaid waiver payments should be reported to you on Form(s) W-2 in box 12, Code II. If nontaxable payments were reported to you in box 1 of Form(s) W-2, report the amount on Form 1040 or 1040-SR, line 1a" (`line-8s::b01`). Box 12 does not say whether box 1 holds the payments too. Done (2026-12-02): a W-2 with code II makes `other_income.medicaid_waiver_in_w2_box1` a missing input until it is stated (0 when box 1 does not hold them), and lines 8s, 9 and 10 wait.
12. **EIC and Schedule 8812 with line 8s.** EIC Step 5 line 2 subtracts line 8s "unless you choose to include these amounts in earned income" (`step-5::b01`), and Schedule 8812 line 18a takes Step 5's earned income (`irs-1040s8-inst-2025::sec::earned-income-chart-line-18a::b01`). Done (2026-12-02): a line 8s amount makes EIC earned income and Schedule 8812 line 18a a gap, as the combat pay election already is (`federal/schedule-eic/outcome.ts`, `federal/schedule-8812/worksheetB.ts`). The least earned income (line 1z less line 8s) still stops the credit when it reaches the limit. A stated choice is not now: it is an EIC answer, in another form's folder, and the combat pay election needs the same answer.
13. **Lines 8t and 8u leave Form 1040 line 1a.** Text: "Do not report these wages on line 1a" (`line-1a::b01`) and "do not include this amount on Form 1040, line 1a" (`line-1a::b02`). Other forms that read W-2 box 1 directly for earned income (the earned income credit, Form 2441, Form 8880) still count it. Dollars: yes, for those credits, outside this form. Not now: each form's earned income rule is its own.
14. **Line 8t from W-2 box 11.** "This may be shown in box 11 of Form W-2" (`line-8t::b01`). Box 11 can also hold a deferral that vested, which stays wages. Default: the pension is a stated answer, not box 11. Dollars: none. Done.

### Lines 24b and 24c

15. **Line 24b with a net loss.** Renting personal property is a rental activity, so a loss is passive (Form 8582). Default: expenses above line 8l's income make line 24b a gap. Dollars: the loss is not deducted until a person reviews it. Not now: Form 8582 reads no personal property rental.
16. **Line 24c and the forms that read line 25.** The AGI test reads total income. Form 1040 line 6b (Social Security), Form 8815, Form 8582 and Form 8990 read Schedule 1 line 25 to figure an amount in total income. Default: line 24c is a gap when one of them is on the return; above $1,000,000 of total income, an IRA contribution or student loan interest also makes it a gap. Dollars: none; the line is unsupported then. Not now: it needs the engine to solve two figures together.
17. **Line 24c: which adjusted gross income the limit tests.** Text: "If your adjusted gross income is not more than $1,000,000 ($500,000 if married filing separately), these amounts are nontaxable. … figure your adjusted gross income, including the amount of your medals and prize money" (`line-8m::b01`). Default: Form 1040 line 9 less every other adjustment on lines 11 to 24k, with line 24c itself not subtracted. The blind fill read it the same way. Dollars: yes, near the limit. Example: married filing separately, total income $520,000 with $25,000 of medals and a $30,000 SEP deduction: the test amount is $490,000, so line 24c is $25,000. Done.

### Line 24k

18. **A trust's box 11 code A skips the at-risk and passive limits.** It is the trust's own costs, deducted "as an adjustment to income" (`irs-1041k1-inst-2025::sec::box-11-code-a-excess-deductions-on::b01`), not a loss of an activity. Default: a new item type, `section_67e_termination_deduction`, with its own route (`federal/passThrough/`). Code B still has no route. Dollars: none. Done.

### Lines that print when they should not (found in the page check, 2026-12-02)

19. **Lines 4, 8d, 8e, 23 and 24j are gaps when their form does not file.** Without Form 4797 or 4684, Form 2555 or Form 8853, each binding keeps the reason it had before that form had rules ("No Form 8853 (Archer MSA / LTC) scenario yet"), so every Schedule 1 lists them as unsupported, though the lines are blank by rule. Dollars: none; the PDF prints them blank. Not now: Schedule CA (`otherGains.ts`, `form8853.ts`) and Schedule 2 (lines 17e and 17f) keep the same reasons, and one change should cover all of them.
20. **Lines 8f and 13 print 0 with no Form 8889.** `sumOverCopies` (`federal/8889/results.ts`) returns 0 when Form 8889 does not file, so the PDF shows 0 on lines 8f and 13 of every Schedule 1. Dollars: none. Not now: blank would change the locked golden PDF of most of the 178 scenarios that file Schedule 1.

### Lines 11 and 24f (law audit, 2026-12-03)

21. **Line 11 on a joint return with two educators and Form 8815.** Text: "You must reduce your qualified expenses by ... Excludable U.S. series EE and I savings bond interest from Form 8815" (`adjustments-to::b02`); "A deduction shall be allowed ... for expenses only to the extent the amount of such expenses exceeds the amount excludable under section 135" (`usc-26-2025::sec::s62::d-2`). Neither says which spouse's expenses the joint exclusion reduces. Default: the couple's expenses together: line 11 is the smaller of $300 per educator and the couple's expenses less Form 8815 line 14 (`adjustments.ts`). Dollars: yes, only with two educators and one over $300. Example: $500 and $300 paid, $200 excluded: $600 (taking the $200 off the second spouse would give $400). Done.
22. **Line 11 with Form 8815 and Form 8990.** Form 1040 line 6b and Form 8582 line 6 figure their income "without regard to" section 135 (`usc-26-2025::sec::s86::b`, `::s469::i-3-E`), so they read the educator expenses before the exclusion (`educatorExpensesBeforeExclusion`). Form 8990 reads line 11 through line 26 and adjusted gross income, which take the reduced amount, and Form 8815 line 9 reads Form 8990's business interest through Schedules C and E: a real loop. Default: line 11 is a gap when Form 8815 and Form 8990 both file (`educatorExpenses.ts`). Dollars: none; the line is unsupported. Not now: the two forms must be solved together.
23. **Line 24f: whose compensation sets the 25% limit.** Text: "25 percent of the compensation (as defined in section 415(c)(3)) includible in the individual's gross income" (`usc-26-2025::sec::s219::b-3`); section 415(c)(3)(A) counts "the compensation of the participant from the employer". Default: box 1 of the person's W-2s that show code H (box 1 holds the code H amount). Dollars: yes, only for a person with code H and another employer. Done.

### Line 20 (joint returns, 2026-12-22)

24. **Self-employment compensation differs by filing status.** Pub. 590-A starts from the business profit (decision 5329-4 in `federal/5329/DECISIONS.md`). A joint return's columns do that. The one-column worksheet still starts from Schedule SE line 6 (92.35% of the profit), so it takes the 7.65% and line 15. Dollars: yes, only when self-employment is almost all of the pay. Example: single, a $7,500 profit and a $7,000 contribution: $6,396 is deducted, and Pub. 590-A allows $6,970. Not now: it changes returns that are not joint, and Form 8606, Form 5074 and Form 8689 read the same line 10.
25. **A contribution to a section 501(c)(18) plan (W-2 box 12 code H) lowers the IRA limit.** Text: "This limit is reduced by any contributions made to a section 501(c)(18) plan on your behalf" (`irs-pub-590a-2025::sec::how-much-can-you-deduct::b02`). Default: a gap on a joint return; the one-column worksheet does not lower the limit. Dollars: yes, for a person with code H and a contribution near the limit. Not now for a return that is not joint, for the same reason as item 24.
26. **Last year's excess alone does not file Schedule 1 on a return that is not joint.** Form 5329 line 10's room makes a part of the excess deductible on line 20, but with no 2025 contribution nothing files Schedule 1. A joint return files it. Dollars: yes. Example: single, a $2,000 excess from 2024, nothing contributed: $2,000 is not deducted. Not now, for the same reason as item 24.
27. **A joint return's gaps on line 20.** Social Security with a plan at work, adoption benefits with a plan at work, and Form 2555 (all three go to Pub. 590-A); code H; a self-employed plan deduction when both spouses or neither have self-employment; and little compensation with alimony, Medicaid waiver payments or a nonqualified pension that no fact gives to one spouse. Dollars: none; the line is unsupported.
28. **When the Roth IRA contributions are asked.** The spouse with more pay leaves less for the other by their Roth IRA contributions (`usc-26-2025::sec::s219::c-1`). They are asked only when the couple's compensation is under $16,000, because above it both spouses have room for a full limit. Dollars: none.

## Blind fill (2026-12-02)

A preparer filled 14 cases (lines 1, 7, 24b, 24c) from the instructions only. One dollar difference: a $12,000 refund with 2024 Schedule A line 5d of $9,000. The engine enters $9,000; the blind fill entered $12,000. Worksheet line 1 says "But don't enter more than the amount of your state and local income taxes shown on your 2024 Schedule A, line 5d" (`line-7::b03`), so the engine is right. A unit test covers it ("line 1 is at most line 5d").

## Second opinions

Compared with PolicyEngine-US 2.162.1 (commit 50af7fba69), sparse checkout of `variables/gov/irs`, `parameters/gov/irs` and `variables/household`.

- **Line 1:** `salt_refund_income` is a bare input (the taxable amount), with no refund worksheet. Nothing to compare.
- **Line 7:** `taxable_unemployment_compensation` takes the amount received net of repayments, as the engine does; its exclusion is the 2020 one and does not apply to 2025.
- **Line 11:** educator expense cap $300 for 2025, per educator, no sharing between spouses. Same as the engine.
- **Lines 8j to 8v, 24b, 24c, 24g, 24k, 24z:** not modeled (no Olympic medal, personal property rental or jury duty rule). Early withdrawal penalty and alimony are bare inputs.
- No disagreement on a constant or a formula. IRS Direct File tax logic has no checkout in this repo; not compared.

## Pattern change

1. **The names at the top of Schedule 1.** Done (2026-12-02). Before: the binding returned a gap, because printing a name changes the locked golden PDF of every scenario that files Schedule 1. After: the binding is `namesOnReturn` (`federal/returnNames.ts`), the rule Schedule 2 uses, and the Schedule 1 golden of each of the 205 scenarios that file it was regenerated in one pull request that changes nothing else.

## Proposals for a discussion

1. The names at the top of Schedule 1: done, see "Pattern change" above.
2. **One stated answer for the earned income choices.** The EIC's combat pay election and its Medicaid waiver choice (item 12) are both gaps, because no fact records them. A boolean for each in the EIC answers would let Step 5, Schedule 8812 line 18a and Form 1040 line 1i figure them; the instructions say to figure the credit both ways before choosing (`step-5::b02`).

## Confidence by field group

| Fields | Confidence |
| --- | --- |
| Line 1 (refund worksheet) | stated rule; Pub. 525 Examples 30 and 32 as tests |
| Line 7, its box and amount | stated rule |
| Form 1099-K entry space | published example with numbers (four examples) |
| Lines 8j, 8l, 8q, 8r, 8s, 8t, 8u, 8v, 24g | stated rule (a stated amount); line 8s asked when a W-2 has code II |
| Lines 8m and 24c | stated rule; own reading above the limit and for the circular cases |
| Line 24b | stated rule; own reading for a net loss |
| Line 24k | stated rule |
| Lines 24z and 24z type | stated rule: "Leave line 24z blank" |
| Header name | unsupported (pattern change 1) |
