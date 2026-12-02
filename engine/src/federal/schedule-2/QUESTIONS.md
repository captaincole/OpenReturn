# Schedule 2 (Form 1040): doubts and defaults

Each item: the source text, the default the engine applies, and whether it changes dollars. The items sit under three headings: two official texts that conflict, a doubt with one text (done now, or why not), and a change to a pattern of the repository.

## Two texts conflict

1. **Line 4, the entry space next to box 3.** Decided: DECISION schedule-2-1 (`DECISIONS.md`, `lineFour.ts`). The Form 1040 instructions' codes "EAS", "ECI" and "EN" print, not the Schedule SE instructions' "Exempt, see attached statement." or "Exempt—Notary". Changes dollars: no.

2. **Schedule 3 line 11 next to W-2 box 12 codes A and M.** Line 13 now holds the uncollected social security tax of codes A and M (`irs-1040-inst-2025::sec::line-13-2::b01`). Pub. 3's excess social security worksheet line 2 adds "any uncollected social security tax on wages, tips, or group-term life insurance included in the total on Schedule 2 (Form 1040), line 6" (`irs-pub-3-2025::sec::credit-for-excess-social-security-tax-withheld-worksheet::b01`): its words name tips and group-term life insurance, and its line reference names line 6, which holds only Form 8919's tax on wages. Not decided here: the rule is Schedule 3's (`federal/schedule-3/excessSocialSecurity.ts`), so with two or more employers and code A or M, Schedule 3 line 11 stays a named gap; its reason no longer says that line 13 is not computed. Example: nesta (code M $120.40, two employers, Halvard withheld the $10,918.20 maximum) would get a $120 credit if line 2 adds code M. Changes dollars: yes, the social security part of codes A and M, only with two or more employers whose withholding reaches $10,918.20.

## Should we do this now

3. **Line 4 box 1 and "no other income".** Source: "If you filed Form 4361, received IRS approval, and had no other income subject to self-employment tax, check box 1 on line 4" (`irs-1040-inst-2025::sec::line-4-3::b01`). Done: box 1 is checked when Form 4361 is approved and Schedule SE does not file. Other net earnings under $434 file no Schedule SE, so the box is checked then too. Changes dollars: no.

4. **Line 4 "ECI" next to a Schedule SE.** Source: "check box 3 and enter "ECI"" only when "you had no other income subject to self-employment tax" (`::line-4-3::b01`). Done: with other self-employment income, Schedule SE files and box 3 stays blank for "ECI". The community income is then the Schedule SE dotted-line entry (`irs-1040sse-inst-2025::sec::community-income::b03`), which the engine's Schedule SE does not print. The engine never puts the other spouse's business on this person's Schedule SE. Changes dollars: no.

5. **Line 4 with Form 4029 or a social security agreement.** Source: "In this case, don't file Schedule SE" (`irs-1040sse-inst-2025::sec::members-of-certain-religious-sects::b01`); "Don't complete Schedule SE" (`::u-s-citizens-or-resident-aliens-living-outside::b02`). Done: either answer makes Schedule SE's resolver file no Schedule SE (`federal/schedule-se/resolveInfo.ts`), so line 4 is blank. The answer covers all of the person's self-employment income. Changes dollars: yes, the whole self-employment tax of such a person.

6. **Line 17g and the interest.** Source: "you must also pay interest and an additional tax equal to 10% of the amount recaptured" (`irs-pub-526-2025::sec::fractional-interest-in-tangible-personal::b03`); the line: "Enter any additional tax on recapture" (`irs-1040-inst-2025::sec::line-17g::b01`). No text names another line for the interest. Done: line 17g is 10% of the recaptured deduction plus the stated interest, as lines 17h and 17i add their interest. The statute: "recapture of the amount of any deduction ... (plus interest)" and "increased by 10 percent of the amount so recaptured" (`usc-26-2025::sec::s170::o-3-A`, `::o-3-B`). The engine takes the 10% of the deduction alone. Changes dollars: yes, 10% of the interest, if the statute's "amount so recaptured" includes the interest.

7. **Line 15, the maximum rate for long-term capital gain.** Source: "the maximum rate on net capital gain under section 1(h) shall be taken into account" (`usc-26-2025::sec::s453a::c-3`); Pub. 537: "your maximum tax rate (ordinary or capital gain, as appropriate)". Done: 20%, the rate of section 1(h)(1)(D). Not now: section 1(h) also has 25% (unrecaptured section 1250 gain) and 28% (collectibles), and the fact does not split the gain by kind; no scenario has such an obligation. Changes dollars: yes, for an obligation whose gain is unrecaptured section 1250 gain: 5 points of the deferred tax liability times the other factors.

8. **Line 15, the applicable percentage.** Source: "The applicable percentage is computed in the initial year the installment sale arises. It does not change as payments are made in subsequent years" (`irs-pub-537-2025::sec::step-1-compute-the-deferred-tax-liability::b01`). Done: the fact states the aggregate face amount of the year of sale; the engine figures the percentage from it and does not round it (Pub. 537 prints 64.2857%). Changes dollars: no, under $1 in the example.

9. **Line 17k from W-2 code K.** Source: "This tax should be shown in box 12 of Form W-2 with code K" (`irs-1040-inst-2025::sec::line-17k::b01`). Done: code K is the tax itself; 20% applies only to Form 1099-NEC box 3. Changes dollars: no.

10. **Line 17h's interest is asked; line 17i's is part of its fact.** Source: "an interest amount determined under section 409A(a)(1)(B)(ii)" and "under section 457A(c)(2)" (`::line-17h::b01`, `::line-17i::b01`). Done: the taxpayer states each interest amount; 0 is an answer. The interest for code Z is a missing input until stated. Changes dollars: yes, if a stated interest is wrong.

11. **Line 17o and the rest of a dual-status return.** Source: "Enter any tax on non-effectively connected income for any part of the year you were a nonresident alien" (`::line-17o::b01`). Done: the line is the Form 1040-NR Schedule NEC tax of the stated items (each rate's column rounded, then added). Not now: Form 1040 does not model a dual-status return (line 12b is on its unsupported list, and the standard deduction is still taken); see "Pattern change". Changes dollars: yes, on Form 1040, not on this line.

12. **Line 17a item 4 has no code.** Source: "Credit for employer-provided childcare facilities (see Form 8882)" (`::line-17a::b01`), with no "Identify as". Done: the entry lists "8882", the form number the line asks for ("List type, form number, and amount"). nesta locks it ($2,400). Changes dollars: no.

13. **Lines with no sending form.** Lines 17a, 17e, 17f, 17n, 17p, 17q, 17z and 20 were gaps with no sending form, so that no scenario's result changed while those forms had no rules. Done: each sending form has rules now, and a line with nothing to report is blank. Changes dollars: no.

14. **Line 17z and Form 8978.** The Negative Form 8978 Adjustment Worksheet adds the chapter 1 taxes of Part II (`::line-19-2::b01`, `::b02`). Done: a stated other tax on line 17z is not added to the worksheet's line 1; only Form 8621's "1294DT" is. Not now: the stated fact does not say whether a tax is a chapter 1 tax, and no scenario has a negative Form 8978 adjustment. Changes dollars: yes, only with a negative Form 8978 adjustment next to a stated chapter 1 tax on line 17z.

15. **Line 17m, the rate.** Source: "Enter any excise tax on insider stock compensation from an expatriated corporation. See section 4985" (`irs-1040-inst-2025::sec::line-17m::b01`); no rate is printed. The statute: "the rate of tax specified in section 1(h)(1)(D)" (`usc-26-2025::sec::s4985::a`), which is "20 percent" (`usc-26-2025::sec::s1::h-1-D`). Done: 20%. The blind fill used 15%, the rate of section 1(h)(1)(C), from memory. Changes dollars: yes, 5 points of the value (on $87,500, $17,500 against $13,125).

16. **Line 15, the underpayment rate.** Source: "the underpayment rate in effect under section 6621(a)(2) for the month with or within which the taxable year ends" (`usc-26-2025::sec::s453a::c-2`). No Schedule 2 or Pub. 537 text prints the rate. Done: 7% for December 2025, from the committed table (`data/underpaymentRates.ts`, the same rate as `irs-2210-inst-2025::sec::tax-year-2025::b04`). Changes dollars: yes, if the table is wrong.

17. **Line 15 and the net investment income tax.** Source: "the maximum rate of tax in effect under section 1 or 11" (`usc-26-2025::sec::s453a::c-3`). Done: 37% and 20%, without the 3.8% of section 1411, which is not section 1. Changes dollars: yes, 3.8 points of the deferred tax liability, if the 3.8% counts.

18. **Line 15, rounding with several obligations.** Done: the interest of each obligation keeps its cents and the line's total is rounded once (1040 rule for sums). On two notes of $2,333.33 and $2,158.33, the line is $4,492; rounding each note first gives $4,491. Changes dollars: $1 at most per obligation.

19. **Line 17h, code Z next to Form 1099-MISC box 15.** Done: the two amounts are added; the engine assumes no payer reports the same income on both. Changes dollars: yes, 20% of any amount reported twice.

20. **Line 17z, a stated tax's income.** Done: a stated other tax (nesta's "Section 1260(b) interest", the entry the Schedule D instructions name, `irs-1040sd-inst-2025::sec::items-for-special::b04`) is an amount on line 17z only; the engine does not check that the income it is figured on is on the return. Changes dollars: no.

## Pattern change (proposals for a discussion)

21. **Notary fees next to a Schedule SE.** Before: line 4 and line 21 are a gap when a notary's net profit sits next to a Schedule SE that files, because Schedule SE line 3 must subtract it ("Subtract that amount from the total of lines 1a, 1b, and 2", `irs-1040sse-inst-2025::sec::income-and-losses-not-included-in-net::b01`). After: Schedule SE leaves the notary profit out of line 3 with its dotted-line text, from the stated `self_employment.notary_net_profit`, as it leaves out the businesses Form 4361 exempts.

22. **Line 14, the section 453(l)(3) interest.** Before: the taxpayer states the interest. After: the engine figures it from the tax attributable to each payment, the date of sale and the applicable federal rate, compounded semiannually (`usc-26-2025::sec::s453::l-3-B`), which needs a with-and-without computation of the year's tax that the engine does not do.

23. **Line 15 from Form 6252.** Before: the obligation is stated on its own fact. After: the engine reads the unrecognized gain from the Form 6252 fact of the same sale (the contract balance times the gross profit percentage), once a fact holds the obligations of the year of sale that the $5 million test counts (`federal/6252/QUESTIONS.md`, item 13).

24. **A dual-status return.** Before: line 17o is figured, but Form 1040 does not model a dual-status return (no standard deduction, the "Dual-Status Return" statement). After: a residency fact for the year, and the Form 1040 rules that follow from it.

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
