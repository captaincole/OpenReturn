# Form 1040: open questions

Block ids are in `irs-1040-inst-2025::sec::` unless named. This file covers the 53 fields finished last (2026-12-02): the header boxes, lines 1b, 1d, 1h type, 1i, 4c, 5c, 6c, 12a, 12c, line 26's former spouse, 27b, 28's box, 35b to 36, the designee, the IP PINs and the paid preparer. It also covers lines 1f, 30 and line 16 box 3, which kept a gap on every return. Each item gives the text, what the engine does, and whether it changes dollars.

## Two texts conflict

1. **Lines 35a and 36 with a penalty (row 1040-1 of `DECISIONS.md`).** "subtract the penalty from the amount you would otherwise enter on line 35a or line 36" (`figuring-the-penalty::b01`). The engine takes it off line 35a first and keeps the stated line 36. Changes how the overpayment is split, not the total.

## Should we do this now

2. **The boxes at the top of page 1.** Done. The 1040 instructions in the corpus say nothing about "Filed pursuant to section 301.9100-2", "Combat zone" or "Other" (`irs-1040-face-2025::sec::face-page-1::b01`). Form 4952 says "Write “Filed pursuant to section 301.9100-2” on the amended return" (`irs-4952-form-2025::sec::line-4g::b04`). Each is a stated answer; no answer, blank. "Other" prints the stated notation, and its amount and detail when stated. No dollars.
3. **The fiscal year spaces.** Done: blank by rule, because the engine figures the 2025 calendar-year return. No dollars.
4. **Line 1d.** Not now: "Also enter the total of your taxable and nontaxable Medicaid waiver payments ... if you choose to include nontaxable payments in earned income" (`line-1d::b01`) needs Schedule 1 line 8s to take the nontaxable ones out, and line 8s has no fact kind. The engine states only the taxable payments. Changes dollars only for a filer who makes that choice (the EIC and the additional child tax credit).
5. **Line 1h type.** Done. "Enter type and amount" gives no fixed words. The engine names the kinds it puts on line 1h ("Disability pension", "Corrective distribution", "Form 3903"), joined by commas. No dollars. It now prints on `corwin` and `tcb-us-010`.
6. **Line 1i and the EIC.** Line 1i is done: it prints W-2 box 12 code Q when the filer elects it, and the election is asked whenever a W-2 has code Q. Not now for the EIC (`schedule-eic/outcome.ts`), which still treats combat pay as a gap: it is another form's folder (pattern change below). Changes the EIC for a soldier with combat pay.
7. **Line 4c box 2 (QCD).** Done. The stated QCDs come off line 4b, at most $108,000 a person and never below 0 (`attach-form-s-1099-r-to::b03`). The engine does not check the age of 70½. With Form 8606 or Form 8915-F it is a gap: "If your IRA includes nondeductible contributions, the distribution is first considered to be paid out of otherwise taxable income" needs Form 8606's numbers.
8. **A 1099-R with box 7 code Y.** Done (review, 2026-12-02). "New code Y for box 7 ... to identify a qualified charitable distribution (QCD)" (`irs-1099r-inst-2025::sec::what-s-new::b01`), with code 7, 4 or K (`::box-7-distribution-code-s::b06`, `::ira-or::b01`). Before, a code Y row left line 4b blank with nothing asked. Now the row keeps its box 2a (`rowTaxable.ts`), the owner's stated QCD comes off line 4b, and the QCD is asked while it is not stated. Example: box 1 and 2a $10,000, code 7Y, stated QCD $6,000: line 4b $4,000. The 1099-R does not say how much of box 1 is the QCD, so the amount stays a stated answer. The `musenge` IRA keeps code 7 alone: the instructions do not say whether a payer codes a distribution that is only partly a QCD with Y, and its values do not change either way.
9. **Line 5c box 2 (PSO).** Done. The stated premiums, at most $3,000 a person, come off line 5b (`insurance-premiums-for-retired::b02`). Not now for a disability pension on line 1h, which takes the exclusion on line 1h ("enter “PSO” and the", `::b03`, cut off in the corpus). Changes up to $3,000 of income for that case.
10. **Line 5c box 3.** Done: blank by rule, because no rule the engine applies writes a word next to line 5b (`line-5c::b02`).
11. **Line 6c.** The box is done. Line 6b is then a gap: Pub. 915's lump-sum worksheets need each earlier year's income (pattern change below).
12. **Line 12a reads the same question from other forms.** Done in part. "If you or your spouse ... can be claimed as a dependent on someone else’s return, check the appropriate box(es) on line 12a" (`tax-and-credits::b01`). The engine reads Form 540's answers (`ca_return.claimable_as_dependent`, `ca_return.spouse_claimable_as_dependent`), Form 8615's answer for the child who files (`child_unearned_income.claimable_as_dependent`) the EIC's answer (`eic.claimable_as_dependent`, the taxpayer's on a return that is not joint, as Form 8862 line 11a reads it), and since 1040-F41 (2026-12-02) Form 8936's and Form 3853's answers and Schedule 1 line 21's (`student_loan.claimed_as_dependent`, the taxpayer's on a return that is not joint). A yes to any is a yes. Not done: Form 1040 asks no question of its own, so a federal-only return where no other form asks gets the chart's standard deduction (pattern change below). Example (review, 2026-12-02): single, age 17, W-2 $2,000 and interest $1,000, Nevada: the engine has line 12e $15,750 and line 16 $0; with line 12a checked it would be $2,450 and $56. Other places that figure the standard deduction on their own (the deductions comparison, Form 8615, the QBI form choice) still use the chart.
13. **Line 12c.** Done. The stated answer checks the box and makes the standard deduction 0 (`line-12c-2::b01`). Since 1040-F38 (2026-12-02) a single filer's EIC answer "nonresident alien for any part of 2025" checks it too, and on a head of household, separate or surviving spouse return that answer asks the dual-status question. Not now for the rest of a dual-status return (its statement, Form 1040-NR).
14. **Line 16 box 3 "ECR" and Form 3800 line 7.** Done (review, 2026-12-02). Line 16 adds a stated education credit recapture (`line-16::b01`). Form 3800 line 7 reads line 16 and says "Don’t include any recapture of an education credit" (`irs-3800-inst-2025::sec::line-7::b01`), so `federal/3800/tax.ts` now takes it out, as it takes out the Form 8621 tax. Example: tax $20,000 and ECR $800 on line 16: Form 3800 line 7 $20,000, not $20,800. Forms 8912 and 8834 read line 16 too; their texts name line 16 and Schedule 2 line 1z with no such exception.
15. **Line 27b.** Done: blank by rule, because the engine's Schedule SE line 2 never holds a line 1z amount (`line-27b::b01`).
16. **Line 28's box.** Done. The stated opt-out checks the box and leaves line 28 blank. Schedule 8812 Part II still prints its own lines.
17. **Lines 35b to 35d.** Done: the one refund account (`refund_deposit.account_1`), when Form 8888 does not file and line 35a is above 0.
18. **The preparer's firm name and EIN.** Done. "Firm’s name": with none stated, the preparer's own name, as on Form 540. The EIN prints as "XX-XXXXXXX" (the box holds ten characters).
19. **Lines 1f, 30 and line 16 box 3.** Done. Before, each kept a gap on every return that had no Form 8839 or no box 3 tax. Now each is blank when its form or tax is absent. No locked value changed.
20. **A recharacterization coded R.** Done (law audit 1040-F32, 2026-12-03). Code R is a 2024 contribution recharacterized in 2025 (`irs-1099r-inst-2025::sec::a-b-d-k-l-m-or-y::b05`). The 2025 Form 8606 instructions speak of a 2025 contribution: "If the recharacterization occurred in 2026, report the amount transferred only in the attached statement, and not on your 2025 or 2026 tax return" (`irs-8606-inst-2025::sec::part-i::b01`). The engine applies the same rule one year earlier, so a code R row goes on no line; a code N row goes on line 4a with 0 on line 4b. No text says otherwise; a person may confirm.

## Pattern change: proposals for a discussion

- **A federal question for line 12a.** Before: line 12a reads the answer only where another form asks it (item 12), so a federal-only return with none of those forms is never asked. After: Form 1040 asks one shared answer for each person (an identity fact that Form 540, Form 8615 and the EIC also read), which makes every scenario state it, or asks it only when the dependents' worksheet would give less than the chart.
- **The EIC and the combat pay election.** Before: the EIC is a gap whenever a W-2 has code Q. After: `schedule-eic/outcome.ts` reads line 1i (the election this branch adds) and adds it in Step 5, which touches the EIC's folder and Schedule 8812's view of the EIC.
- **Line 4c box 3's entry space.** Before: the catalog types `line.4c_box3_amount` (and `line.5c_box3_amount`) as amounts, but the space holds a word ("HFD"), so it is a gap when an HFD is on the return. After: both fields are text in the catalog.
- **The lump-sum election.** Before: line 6b is a gap with the election, because Pub. 915 Worksheets 2 to 4 need each earlier year's income and benefits. After: a new set of stated answers for those years lets the engine figure line 6b.

## Second opinions

- **Blind fill (2026-12-02).** A preparer filled 14 cases of lines 1z, 4b, 5b, 12e, 35a and 36 from the instructions only. All 14 match the engine, with no dollar difference. The preparer's doubts (a QCD above the distribution, the $3,000 PSO cap applied to each spouse, the dual-status standard deduction of 0, line 37 when the penalty exceeds line 34) match items 7, 9 and 13 and the engine's line 37.
- **PolicyEngine-US 2.162.1 (commit 50af7fba69).** The Standard Deduction Worksheet for Dependents agrees: $1,350, $450, the larger of the two as `max(earned + 450, 1,350)`, capped at the filing-status amount; extra amounts $2,000 single or head of household, $1,600 married (2025). Its earned income uses the same text (`line-16::b04`) and is not floored at 0, as here. It does not model the QCD, the PSO exclusion, the dual-status box or the split of lines 35a and 36, so it cannot check them.
- **IRS Direct File.** The repository names no checkout of it; not compared.

## Confidence

| Field group | Confidence |
| --- | --- |
| Fiscal year spaces, line 5c box 3, line 27b | Blank by rule |
| 301.9100-2, combat zone, Other, Presidential campaign, resident spouse, foreign address | Stated answers |
| Lines 1b, 1d, 1i | Stated answers; stated rule |
| Line 1h type | Own reading (item 5) |
| Line 4b QCD (code 7 or code Y), line 5b PSO | Stated rule, limits tested |
| Line 4c box 3 (HFD) | Stated rule; the word is unsupported (proposal) |
| Line 6c | Stated answer; line 6b unsupported with it |
| Line 12a worksheet, line 12c | Stated rule; worksheet edges tested; line 12a not asked on its own (item 12) |
| Former spouse SSN, line 28 box, line 36, lines 35b–35d | Stated answers; the 35a/36 split is row 1040-1 |
| Designee, IP PINs, preparer | Stated answers |
| Lines 1f, 30, line 16 box 3 | Stated rule |

No line finished here has a published example with numbers in the corpus.
