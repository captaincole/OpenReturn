# Schedule P (540): open questions

Schedule P (540) figures a California resident's alternative minimum tax (AMT) and limits the credits that reduce tax. Every field has a rule. The only published example with numbers is line 4's (Gregory and Jackie), a unit test. The made-up taxpayer `kairen` locks the lines this work added.

## Two texts conflict

1. **Section B1 before Section B2.** Decided: row `schedule-p-1` in `DECISIONS.md`, the DECISION comment in `sectionB1.ts`. The form's lines put the household and renter's credits (Section B1) before the business credits (Section B2). The limitation paragraph says these credits "are required to be applied after any business credits are applied" (`ca-540-sched-p-inst-2025::sec::how-to-compute-the-limitation::b01`). The engine follows the form's lines. Changes dollars: yes, when tax is short ($1,012 in `kairen`). **For docs/law-findings.md:** R&TC 17039.4(j) says the listed credits "shall be applied after any business credits, as limited by subdivision (a)" (`ca-rtc-2025::sec::s17039.4::j`). The statute supports the limitation paragraph, not the form's order.

## Doubts with no conflicting text

2. **Part I adjustments are stated.** Lines 4, 6, 8, 9, 11, 12 and 13a to 13l are amounts the taxpayer figures and states (`ca_amt.adjustment.*`). The engine does not refigure depreciation, basis, passive activities or K-1 items for AMT. An unstated adjustment is no entry. Changes dollars: only when the answer is wrong.
3. **Line 4 only for an itemizer.** Line 1 sends a filer who did not itemize to line 6, so line 4 is blank then, even with an amount stated. Changes dollars: no.
4. **Line 17, the AMTI exclusion.** Stated: aggregate gross receipts and taxable business income (`ca_amt.amti_exclusion`). Not asked: a qualified taxpayer who does not state it has no exclusion. Asking it on every return with a business would change existing scenarios (rolan has a business). The stated adjustments are taken as already leaving out the business's adjustments (`::g-alternative-minimum-taxable-income-amti-exclusion::b04`). Changes dollars: yes, when a qualified taxpayer does not state it.
5. **Line 20 only with a regular NOL deduction.** Line 20 is filled only when line 16 holds a deduction. With none (no NOL, or the 2024 to 2026 suspension), line 20 is blank even with an AMT NOL carryover stated. The resolver asks the carryover when the return holds a California NOL carryover (FTB 3805V, 3805Z, 3807 or 3809). Changes dollars: only for an AMT NOL larger than the regular one, which is rare.
6. **Line 22, earned income of a child.** "Earned income includes wages, tips, and other payments received for personal services performed" (`::exemption-worksheet::b03`). The engine takes federal Form 1040 line 1z. Self-employment earnings are left out. Changes dollars: only for a child with self-employment income.
7. **Line 22, who is a child.** The three conditions use the Form 8615 age groups and answers (`federal/8615/resolveInfo.ts`), as FTB 3800 does. A filer aged 18 to 23 is asked the support and student answers; a filer under 24 is asked whether a parent is alive. Changes dollars: no.
8. **Line 13 versus line 12.** "If you qualify for the Credit for Joint Custody Head of Household and the Credit for Dependent Parent, claim only one. Select the credit that allows the maximum benefit" (`ca-540-inst-2025::sec::credit-for-joint-custody-head-of-household-code-170::b02`). Both use one worksheet, so they are equal; the engine takes line 12. Changes dollars: no.
9. **Line 14, which AGI.** "Did not have AGI over $98,652" (`ca-540-inst-2025::sec::credit-for-senior-head-of-household-code-163::b01`). The engine reads California AGI, Form 540 line 17. Federal AGI (line 13) could differ. Changes dollars: only near the limit.
10. **Line 14, the age and prior-year conditions.** Stated as one answer (`ca_household_credits.qualification`). The engine does not check the date of birth against it. Changes dollars: only when the answer is wrong.
11. **Line 15 for married/RDP filing separately.** The Form 540 renter's record is not in the corpus. The Form 540NR record says "$53,994 or less if single or married/RDP filing separately" (`ca-540nr-booklet-2025::sec::franchise-tax-board::b05`); the engine uses the single limit and the $60 credit. Changes dollars: no, if the Form 540 record says the same.
12. **Line 15 with no record.** The renter's record is not asked on a Form 540 return. With California AGI over the limit, the line is blank (question 2). Within the limit, the line keeps the reason it had, and so does Form 540 line 46. Changes dollars: yes, $60 or $120, for a renter who is not asked.
13. **Section C with no AMT.** Lines 23 and 24 are completed whenever a solar carryover is left after Section B2: column (b) is 0 and column (d) carries the whole amount. Changes dollars: no.
14. **FTB 3540 column (d) with Section C.** Column (d) is "the amount of credit carryover claimed on your current year tax return" (`ca-3540-inst-2025::sec::column-a::b01`). The engine adds the Section C part to the Section B2 part. Form 540 lines 43 to 45 take only the Section B2 part; Section C reduces line 61. Changes dollars: no.
15. **Rows with no credit.** Lines 9 and 19 keep the reason "no credit facts" when the return has no fourth credit, as lines 6 to 8 and 16 to 18 do: other tests read that reason. Lines 12 to 15, 23 and 24 are blank with no credit. Changes dollars: no.
16. **Line 12 for a head of household.** "You may not claim this credit if you used the married/RDP filing jointly, head of household, or qualifying surviving spouse/RDP filing status" (`ca-540-inst-2025::sec::credit-for-joint-custody-head-of-household-code-170::b01`). The engine gives no line 12 credit on a head of household return, even when the custody answers are yes; a stated answer cannot override the filing status. The blind fill read it the same way. Changes dollars: up to $610 when the answers and the filing status disagree.
17. **Line 26 with a solar carryover.** Line 26 is "Subtract line 25 from line 24", and Section C line 22 is "Enter your alternative minimum tax from Side 2, Part II, line 26" (`ca-540-sched-p-face-2025::sec::face-part-ii::b01`, `::face-part-iii::b04`). The exception ("first enter the result on ... Section C, line 23 or 24") sends the result on; it does not change line 26. The engine keeps line 26 as the AMT before the solar credits and sends line 25 to Form 540 line 61. The blind fill wrote the adjusted AMT on line 26 (case 1: $1,934 against $6,481), which would make line 22 differ from line 26. Changes dollars: on line 26 only; Form 540 line 61 is the same either way.

## Should we do this now

- **The credit forms that place their own credit still stop at lines 8 and 18.** FTB 3801-CR (`SECTION_B2_LINES`), FTB 3540 (`SECTION_LINES`), FTB 3503, 3531, 3547, 3548, 3554, 3592, 3808, 3814, 3820, 3821, 3831 and 3835 each name line 8 or line 18 as the last line. Schedule P (540) now fills lines 9 and 19, but a fourth credit's own form still reports a gap, and so does Form 540. Not now: each change is in another form's folder and its tests.
- **Schedule P (540NR) line 34c** still says "Part I line 4 is not figured" (`schedule-p-540nr/partII.ts`). Schedule P (540) line 4 has a rule now. Not now: the task leaves Schedule P (540NR) unchanged.

## Proposals for a discussion

- **Ask the renter's record on Form 540.** Form 540 line 46 and Schedule P (540) line 15 keep a reason for a renter within the income limit, because the record is asked on Form 540 2EZ only. The resolver cannot see California AGI to know when to ask. A change would ask the record on every Form 540 return with a rent answer, and is Form 540's to decide.
- **California part of each Part I adjustment on Form 540NR.** Schedule P (540NR) lines 27, 29b to 29r and 31 take the California part of a Part I line. Each needs a stated California amount, as line 29d has (`caAmtCaliforniaAmounts.ts`). They keep the reason in `californiaPart.ts`.

## Second opinions

- **Blind fill (14 cases, 2026-12-01 reconcile).** Three lines differ in dollars; the engine follows the text in each. Line 16 is added on line 19: the form says "Enter as a positive amount", and line 19 is "Combine line 14 through line 18" (`ca-540-sched-p-face-2025::sec::face-part-i::b02`, `::b03`); the blind fill subtracted it (cases 1 and 9). Line 14 is capped: "Enter the result or $1,860, whichever is less" (`ca-540-inst-2025::sec::credit-for-senior-head-of-household-code-163::b01`); the blind fill entered $1,900 (case 13). Line 26 with a solar carryover: doubt 17.
- **PolicyEngine-US 2.162.1 (commit 50af7fba69).** It models Part I lines 14, 15 (with the negative amount when Form 540 line 19 is zero) and 18, line 21's added amount for married/RDP filing separately, the line 22 exemption with its phase-out and the child limit, and lines 24 to 26 (`variables/gov/states/ca/tax/income/alternative_minimum_tax/`). The 2025 constants match the engine: exemptions $92,749, $123,667 and $61,830; phase-out starts $347,808, $463,745 and $231,868; the MFS line 21 limit $479,188; rate 25%; child minimum $9,750; tentative rate 7%. Its renter's credit ($60 and $53,994 for single and married/RDP filing separately, $120 and $107,988 otherwise) matches doubt 11. It does not model lines 16, 17 and 20 (NOL and AMTI exclusion), most Part I adjustments, or Part III (the credit limitation, the household credits, Section C), so it cannot check them. No disagreement.
- **IRS Direct File.** Federal only; it has no California AMT. Not compared.

## Confidence

| Field group | Confidence |
| --- | --- |
| Line 4 | Published example with numbers (Gregory, Jackie) |
| Lines 6, 8, 9, 11, 12, 13a to 13l | Stated rule, with stated amounts |
| Line 17 | Stated rule, with stated amounts (doubt 4) |
| Line 20 | Stated rule; own reading on when it applies (doubt 5) |
| Line 22, child limit | Stated rule; own reading on earned income (doubt 6) |
| Part III line 9, line 19 | Stated rule (column rules) |
| Part III lines 12 to 14 | Stated rule (Form 540 worksheets); own reading on AGI (doubt 9) |
| Part III line 15 | Stated rule (renter's record); own reading for MFS (doubt 11) |
| Part III lines 23, 24 and Form 540 line 61 | Stated rule (the form) |
| Order of Section B1 before B2 | Decision `schedule-p-1` |
