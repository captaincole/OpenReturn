# Form 1040: open questions

Block ids are in `irs-1040-inst-2025::sec::` unless named. This file covers the 53 fields finished last (2026-12-02): the header boxes, lines 1b, 1d, 1h type, 1i, 4c, 5c, 6c, 12a, 12c, line 26's former spouse, 27b, 28's box, 35b to 36, the designee, the IP PINs and the paid preparer. It also covers lines 1f, 30 and line 16 box 3, which kept a gap on every return. Each item gives the text, what the engine does, and whether it changes dollars.

## Two texts conflict

1. **Lines 35a and 36 with a penalty (row 1040-1 of `DECISIONS.md`).** "subtract the penalty from the amount you would otherwise enter on line 35a or line 36" (`figuring-the-penalty::b01`). The engine takes it off line 35a first and keeps the stated line 36. Changes how the overpayment is split, not the total.

## Defaults and readings (no conflicting text)

2. **The boxes at the top of page 1.** The 1040 instructions in the corpus say nothing about "Filed pursuant to section 301.9100-2", "Combat zone" or "Other" (`irs-1040-face-2025::sec::face-page-1::b01`). Form 4952 says "Write “Filed pursuant to section 301.9100-2” on the amended return" (`irs-4952-form-2025::sec::line-4g::b04`). Default: each is a stated answer; no answer, blank. "Other" prints the stated notation, and its amount and detail when stated. No dollars.
3. **The fiscal year spaces.** Blank by rule: the engine figures the 2025 calendar-year return. No dollars.
4. **Line 1d.** "Also enter the total of your taxable and nontaxable Medicaid waiver payments ... if you choose to include nontaxable payments in earned income" (`line-1d::b01`). The engine states only the taxable payments: the nontaxable ones would need Schedule 1 line 8s to take them out, and line 8s has no fact kind. Changes dollars only for a filer who makes that choice (the EIC and the additional child tax credit).
5. **Line 1h type.** "Enter type and amount" gives no fixed words. Default: the kinds the engine puts on line 1h, by name ("Disability pension", "Corrective distribution", "Form 3903"), joined by commas. No dollars. It now prints on `corwin` and `tcb-us-010`.
6. **Line 1i and the EIC.** Line 1i prints W-2 box 12 code Q when the filer elects it, and the election is asked whenever a W-2 has code Q. The EIC (`schedule-eic/outcome.ts`) still treats combat pay as a gap and does not read the election. See the proposal below. Changes the EIC for a soldier with combat pay.
7. **Line 4c box 2 (QCD).** The stated QCDs come off line 4b, at most $108,000 a person and never below 0 (`attach-form-s-1099-r-to::b03`). The engine does not check the age of 70½. With Form 8606 or Form 8915-F it is a gap: "If your IRA includes nondeductible contributions, the distribution is first considered to be paid out of otherwise taxable income" needs Form 8606's numbers.
8. **Line 5c box 2 (PSO).** The stated premiums, at most $3,000 a person, come off line 5b (`insurance-premiums-for-retired::b02`). A disability pension on line 1h takes the exclusion on line 1h ("enter “PSO” and the", `::b03`, cut off in the corpus); the engine does not apply it there. Changes up to $3,000 of income for that case.
9. **Line 5c box 3.** Blank by rule: no rule the engine applies writes a word next to line 5b (`line-5c::b02`).
10. **Line 6c.** The election checks the box; line 6b is then a gap, because Pub. 915's lump-sum worksheets need each earlier year's income.
11. **Line 12a uses Form 540's answers.** `ca_return.claimable_as_dependent` and `ca_return.spouse_claimable_as_dependent` ask the same question ("can be claimed as a dependent on someone else’s return", `tax-and-credits::b01`). No answer: no box, and the chart's standard deduction. Changes the standard deduction of a filer someone can claim, as the worksheet says. Other places that figure the standard deduction on their own (the deductions comparison, Form 8615, the QBI form choice) still use the chart.
12. **Line 12c.** The stated answer checks the box and makes the standard deduction 0 (`line-12c-2::b01`). The rest of a dual-status return (its statement, Form 1040-NR) is not modeled.
13. **Line 27b.** Blank by rule: the engine's Schedule SE line 2 never holds a line 1z amount (`line-27b::b01`).
14. **Line 28's box.** The stated opt-out checks the box and leaves line 28 blank. Schedule 8812 Part II still prints its own lines.
15. **Lines 35b to 35d.** The one refund account (`refund_deposit.account_1`), when Form 8888 does not file and line 35a is above 0.
16. **The preparer's firm name and EIN.** "Firm’s name": with none stated, the preparer's own name, as on Form 540. The EIN prints as "XX-XXXXXXX" (the box holds ten characters).
17. **Lines 1f, 30 and line 16 box 3.** Before, each kept a gap on every return that had no Form 8839 or no box 3 tax. Now each is blank when its form or tax is absent. Line 16 box 3 also takes a stated education credit recapture ("ECR", `line-16::b01`). No locked value changed.

## Proposals for a discussion

- **The EIC and the combat pay election.** Now: the EIC is a gap whenever a W-2 has code Q. After: `schedule-eic/outcome.ts` reads line 1i (the election this branch adds) and adds it in Step 5. It touches the EIC's folder and Schedule 8812's view of the EIC.
- **Line 4c box 3's entry space.** The catalog types `line.4c_box3_amount` (and `line.5c_box3_amount`) as amounts, but the space holds a word ("HFD"). Now: a gap when an HFD is on the return. After: retype both fields as text in the catalog.
- **The lump-sum election.** Pub. 915 Worksheets 2 to 4 need each earlier year's income and benefits. A new set of stated answers would let the engine figure line 6b.

## Second opinions

- **Blind fill (2026-12-02).** A preparer filled 14 cases of lines 1z, 4b, 5b, 12e, 35a and 36 from the instructions only. All 14 match the engine, with no dollar difference. The preparer's doubts (a QCD above the distribution, the $3,000 PSO cap applied to each spouse, the dual-status standard deduction of 0, line 37 when the penalty exceeds line 34) match items 7, 8 and 12 and the engine's line 37.
- **PolicyEngine-US 2.162.1 (commit 50af7fba69).** The Standard Deduction Worksheet for Dependents agrees: $1,350, $450, the larger of the two as `max(earned + 450, 1,350)`, capped at the filing-status amount; extra amounts $2,000 single or head of household, $1,600 married (2025). Its earned income uses the same text (`line-16::b04`) and is not floored at 0, as here. It does not model the QCD, the PSO exclusion, the dual-status box or the split of lines 35a and 36, so it cannot check them.
- **IRS Direct File.** The repository names no checkout of it; not compared.

## Confidence

| Field group | Confidence |
| --- | --- |
| Fiscal year spaces, line 5c box 3, line 27b | Blank by rule |
| 301.9100-2, combat zone, Other, Presidential campaign, resident spouse, foreign address | Stated answers |
| Lines 1b, 1d, 1i | Stated answers; stated rule |
| Line 1h type | Own reading (item 5) |
| Line 4b QCD, line 5b PSO | Stated rule, limits tested |
| Line 4c box 3 (HFD) | Stated rule; the word is unsupported (proposal) |
| Line 6c | Stated answer; line 6b unsupported with it |
| Line 12a worksheet, line 12c | Stated rule; worksheet edges tested |
| Former spouse SSN, line 28 box, line 36, lines 35b–35d | Stated answers; the 35a/36 split is row 1040-1 |
| Designee, IP PINs, preparer | Stated answers |
| Lines 1f, 30, line 16 box 3 | Stated rule |

No line finished here has a published example with numbers in the corpus.
