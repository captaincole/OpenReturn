# Schedule 2 (Form 1040): doubts and defaults

Each item: the source text, the default the engine applies, and whether it changes dollars.

1. **Line 4 box 1 and "no other income".** Source: "If you filed Form 4361, received IRS approval, and had no other income subject to self-employment tax, check box 1 on line 4" (`irs-1040-inst-2025::sec::line-4-3::b01`). Default: box 1 is checked when Form 4361 is approved and Schedule SE does not file. Other net earnings under $434 file no Schedule SE, so the box is checked then too. Changes dollars: no.

2. **Line 4 "ECI" next to a Schedule SE.** Source: "check box 3 and enter "ECI"" only when "you had no other income subject to self-employment tax" (`::line-4-3::b01`). Default: with other self-employment income, Schedule SE files and box 3 stays blank for "ECI". The community income is then the Schedule SE dotted-line entry (`irs-1040sse-inst-2025::sec::community-income::b03`), which the engine's Schedule SE does not print. The engine never puts the other spouse's business on this person's Schedule SE. Changes dollars: no.

3. **Line 4 with Form 4029 or a social security agreement.** Source: "In this case, don't file Schedule SE" (`irs-1040sse-inst-2025::sec::members-of-certain-religious-sects::b01`); "Don't complete Schedule SE" (`::u-s-citizens-or-resident-aliens-living-outside::b02`). Default: either answer makes Schedule SE's resolver file no Schedule SE (`federal/schedule-se/resolveInfo.ts`), so line 4 is blank. The answer covers all of the person's self-employment income. Changes dollars: yes, the whole self-employment tax of such a person.

4. **Line 17g and the interest.** Source: "you must also pay interest and an additional tax equal to 10% of the amount recaptured" (`irs-pub-526-2025::sec::fractional-interest-in-tangible-personal::b03`); the line: "Enter any additional tax on recapture" (`irs-1040-inst-2025::sec::line-17g::b01`). No text names another line for the interest. Default: line 17g is 10% of the recaptured deduction plus the stated interest, as lines 17h and 17i add their interest. The statute: "recapture of the amount of any deduction ... (plus interest)" and "increased by 10 percent of the amount so recaptured" (`usc-26-2025::sec::s170::o-3-A`, `::o-3-B`). The engine takes the 10% of the deduction alone. Changes dollars: yes, 10% of the interest, if the statute's "amount so recaptured" includes the interest.

5. **Line 15, the maximum rate for long-term capital gain.** Source: "the maximum rate on net capital gain under section 1(h) shall be taken into account" (`usc-26-2025::sec::s453a::c-3`); Pub. 537: "your maximum tax rate (ordinary or capital gain, as appropriate)". Default: 20%, the rate of section 1(h)(1)(D). Section 1(h) also has 25% (unrecaptured section 1250 gain) and 28% (collectibles), and the fact does not split the gain by kind. Changes dollars: yes, for an obligation whose gain is unrecaptured section 1250 gain: 5 points of the deferred tax liability times the other factors.

6. **Line 15, the applicable percentage.** Source: "The applicable percentage is computed in the initial year the installment sale arises. It does not change as payments are made in subsequent years" (`irs-pub-537-2025::sec::step-1-compute-the-deferred-tax-liability::b01`). Default: the fact states the aggregate face amount of the year of sale; the engine figures the percentage from it and does not round it (Pub. 537 prints 64.2857%). Changes dollars: no, under $1 in the example.

7. **Line 17k from W-2 code K.** Source: "This tax should be shown in box 12 of Form W-2 with code K" (`irs-1040-inst-2025::sec::line-17k::b01`). Default: code K is the tax itself; 20% applies only to Form 1099-NEC box 3. Changes dollars: no.

8. **Line 17h's interest is asked; line 17i's is part of its fact.** Source: "an interest amount determined under section 409A(a)(1)(B)(ii)" and "under section 457A(c)(2)" (`::line-17h::b01`, `::line-17i::b01`). Default: the taxpayer states each interest amount; 0 is an answer. The interest for code Z is a missing input until stated. Changes dollars: yes, if a stated interest is wrong.

9. **Line 17o and the rest of a dual-status return.** Source: "Enter any tax on non-effectively connected income for any part of the year you were a nonresident alien" (`::line-17o::b01`). Default: the line is the Form 1040-NR Schedule NEC tax of the stated items (each rate's column rounded, then added). Form 1040 does not model a dual-status return: line 12b is on its unsupported list, and the standard deduction is still taken. Changes dollars: yes, on Form 1040, not on this line.

10. **Line 17a item 4 has no code.** Source: "Credit for employer-provided childcare facilities (see Form 8882)" (`::line-17a::b01`), with no "Identify as". Default: the entry lists "8882", the form number the line asks for ("List type, form number, and amount"). Changes dollars: no.

11. **Lines with no sending form.** Lines 17a, 17e, 17f, 17n, 17p, 17q, 17z and 20 were gaps with no sending form, so that no scenario's result changed while those forms had no rules. Now each sending form has rules, and a line with nothing to report is blank. Changes dollars: no.

12. **Line 17z and Form 8978.** The Negative Form 8978 Adjustment Worksheet adds the chapter 1 taxes of Part II (`::line-19-2::b01`, `::b02`). Default: a stated other tax on line 17z is not added to the worksheet's line 1; only Form 8621's "1294DT" is. Changes dollars: yes, only with a negative Form 8978 adjustment next to a stated chapter 1 tax on line 17z.
13. **Line 17m, the rate.** Source: "Enter any excise tax on insider stock compensation from an expatriated corporation. See section 4985" (`irs-1040-inst-2025::sec::line-17m::b01`); no rate is printed. The statute: "the rate of tax specified in section 1(h)(1)(D)" (`usc-26-2025::sec::s4985::a`), which is "20 percent" (`usc-26-2025::sec::s1::h-1-D`). Default: 20%. The blind fill used 15%, the rate of section 1(h)(1)(C), from memory. Changes dollars: yes, 5 points of the value (on $87,500, $17,500 against $13,125).

14. **Line 15, the underpayment rate.** Source: "the underpayment rate in effect under section 6621(a)(2) for the month with or within which the taxable year ends" (`usc-26-2025::sec::s453a::c-2`). No Schedule 2 or Pub. 537 text prints the rate. Default: 7% for December 2025, from the committed table (`data/underpaymentRates.ts`, the same rate as `irs-2210-inst-2025::sec::tax-year-2025::b04`). Changes dollars: yes, if the table is wrong.

15. **Line 15 and the net investment income tax.** Source: "the maximum rate of tax in effect under section 1 or 11" (`usc-26-2025::sec::s453a::c-3`). Default: 37% and 20%, without the 3.8% of section 1411, which is not section 1. Changes dollars: yes, 3.8 points of the deferred tax liability, if the 3.8% counts.

16. **Line 15, rounding with several obligations.** Default: the interest of each obligation keeps its cents and the line's total is rounded once (1040 rule for sums). On two notes of $2,333.33 and $2,158.33, the line is $4,492; rounding each note first gives $4,491. Changes dollars: $1 at most per obligation.

17. **Line 17h, code Z next to Form 1099-MISC box 15.** Default: the two amounts are added; the engine assumes no payer reports the same income on both. Changes dollars: yes, 20% of any amount reported twice.

## Second opinions

- **PolicyEngine-US 2.162.1 (commit 50af7fba69).** It models no line of Part II from 13 to 17z: `unreported_payroll_tax` (Forms 4137 and 8919) and `recapture_of_investment_credit` are bare inputs with no formula, and section 453A, 409A, 457A, 4985, 4999 and 4970 taxes are absent. It adds them, the net investment income tax and the additional tax on retirement plans to the tax before refundable credits, as Form 1040 line 17 and line 23 do here. No constant or formula to compare; no difference.
- **Other projects.** The repository names no other reference implementation (no Direct File checkout); none compared.

## Confidence by field group

| Field group | Confidence |
| --- | --- |
| Header name | stated rule |
| Line 4 boxes 1–3 and the entry space | stated rule (DECISION schedule-2-1) |
| Line 13 | stated rule |
| Line 14 | stated answer (the interest) |
| Line 15 | published example with numbers (Pub. 537, corporate rate) |
| Lines 17g, 17j | stated rule (Pub. 526, Pub. 560), own reading for the interest of 17g |
| Lines 17h, 17i, 17k, 17m | stated rule |
| Line 17o | stated rule; the dual-status return is not modeled |
| Lines 17a ("8882", NMCR gap), 17z (stated taxes) | own reading |
| Lines 17e, 17f, 17n, 17p, 17q, 20 with no sending form | stated rule (blank) |

## Proposals for a discussion

- **Notary fees next to a Schedule SE.** Line 4 and line 21 are a gap when a notary's net profit sits next to a Schedule SE that files: Schedule SE line 3 must subtract it ("Subtract that amount from the total of lines 1a, 1b, and 2", `irs-1040sse-inst-2025::sec::income-and-losses-not-included-in-net::b01`). Proposal: Schedule SE leaves the notary profit out of line 3 with its dotted-line text, from the stated `self_employment.notary_net_profit`, as it leaves out the businesses Form 4361 exempts.
- **Line 14, the section 453(l)(3) interest.** The taxpayer states the interest. Proposal: figure it from the tax attributable to each payment, the date of sale and the applicable federal rate, compounded semiannually (`usc-26-2025::sec::s453::l-3-B`). The tax attributable needs a with-and-without computation of the year's tax, which the engine does not do.
- **Line 15 from Form 6252.** The obligation is stated on its own fact. Proposal: read the unrecognized gain from the Form 6252 fact of the same sale (the contract balance times the gross profit percentage), once a fact holds the obligations of the year of sale that the $5 million test counts (`federal/6252/QUESTIONS.md`, item 13).
- **A dual-status return.** Line 17o is figured, but Form 1040 does not model a dual-status return (no standard deduction, the "Dual-Status Return" statement). Proposal: a residency fact for the year and the Form 1040 rules that follow from it.
