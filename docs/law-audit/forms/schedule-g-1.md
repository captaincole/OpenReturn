# Schedule G-1 (California) — Law Audit Findings

Back to [findings index](../findings.md) | [tracking](../tracking.md)

- **Form folder:** `schedule-g-1`
- **Audit date:** 2026-12-05
- **Kept findings:** 5 Class 1 / 2 Class 2 / 4 Class 3 / 2 Class 4 (13 total)
- **Worked examples in the instructions:** 2

## Class 1: the texts agree and the engine does something else or less

**schedule-g-1-F1** (high confidence). Explicit filing decision bypasses Part I qualification tests (lines 1-5).

- Text, `ca-540-sched-g1-face-2025::sec::face-part-i::b01`: "1 Was this a distribution of a plan participant's entire balance from all of an employer's qualified plans of one kind (pension, profit-sharing, or stock bonus)? If "No," do not use this form"
- Text, `ca-540-sched-g1-face-2025::sec::face-part-i::b01`: "2 Did you roll over any part of the distribution? If "Yes," do not use this form"
- Text, `ca-540-sched-g1-face-2025::sec::face-part-i::b01`: "4 Were you (a) a plan participant who received this distribution, (b) born before January 2, 1936, and (c) a participant in the plan for at least 5 years before the year of distribution? 4 □ □ If you answered "No" to both questions 3 and 4, do not use this form."
- Text, `ca-540-sched-g1-face-2025::sec::face-part-i::b01`: "5 Did you use Schedule G-1 in a prior year for any distribution received after 1986 for the same plan participant, including yourself, for whom the 2025 distribution was made? If "Yes," do not use this form"
- Engine: resolveScheduleG1Info checks qualifiesForScheduleG1(value) only in the fallback mustFile rule (choosesScheduleG1). When decisions.scope.must_file_schedule_g_1 is explicitly true, resolveFacts/resolveOne computes lines 6-28, sends the tax to Form 540 line 34, and subtracts the distribution on Schedule CA line 5b even when Part I answers fail qualification (line 1 No, line 2 Yes, lines 3 and 4 both No, or line 5 Yes).
- Effect: A single California resident (9.3% marginal bracket) with a $50,000 ordinary-income distribution where part was rolled over (line 2 = Yes) or the participant was born after January 1, 1936 (lines 3 and 4 = No), if must_file_schedule_g_1 is explicitly true: Schedule G-1 computes $570 of 10-year averaging tax and Schedule CA line 5b subtracts $50,000 (saving $4,650 regular tax), understating California tax by $4,080.
- Who meets this: rare
- Code: `engine/src/state/ca/schedule-g-1/resolveInfo.ts:152`
- Note from the check: Verified at engine/src/state/ca/schedule-g-1/resolveInfo.ts:114-118, 135-158: qualifiesForScheduleG1(value) (and the election check capitalGainElection || tenYearAveraging) runs only inside choosesScheduleG1 for the fallback mustFile rule. When decisions.scope.must_file_schedule_g_1 is explicitly true, resolveFacts/resolveOne compute lines 6-28, carry tax to Form 540 line 34, and emit scheduleG1CaSubtraction even when Part I answers fail qualification.

**schedule-g-1-F2** (high confidence). Disqualifying Form 1099-R distribution codes beyond IRA and codes 8/P are not rejected.

- Text, `ca-540-sched-g1-face-2025::sec::face-header::b01`: "Attach to Form 540, Form 540NR, or Form 541. Use this form only for lump-sum distributions from qualified plans."
- Text, `ca-540-sched-g1-inst-2025::sec::b-who-can-use-the-form::b01`: "To determine if the distribution qualifies, see the instructions for federal Form 4972, Tax on Lump‑Sum Distributions."
- Text, `irs-4972-form-2025::sec::distributions-that-don-t-qualify-for::b01`: "• A distribution to a 5% owner that is subject to penalties under section 72(m)(5)(A). • A distribution from an IRA. • A distribution from a tax-sheltered annuity (section 403(b) plan)."
- Text, `irs-4972-form-2025::sec::distributions-that-don-t-qualify-for::b02`: "• A corrective distribution of excess deferrals, excess contributions, excess aggregate contributions, or excess annual additions."
- Text, `irs-1099r-inst-2025::sec::a-b-d-k-l-m-or-y::b02`: "D—Annuity payments from nonqualified annuities and distributions from life insurance contracts that may be subject to tax under section 1411. Use Code D for a distribution from any plan or arrangement not described in section 401(a), 403(a), 403(b), 408, 408A, or 457(b)."
- Text, `irs-1099r-inst-2025::sec::a-b-d-k-l-m-or-y::b02`: "E—Distributions under Employee Plans Compliance Resolution System (EPCRS)."
- Engine: inputsOf (resolveInfo.ts:60) rejects only box7IraSepSimple, Roth IRA codes (J, Q, T), and corrective codes 8 and P. It does not reject other disqualifying box 7 codes already on Form 1099-R — notably Code E (EPCRS corrective distributions of excess annual additions under § 415) and Code D (nonqualified annuities outside § 401(a)/§ 403(a)), or codes F, G, H, N, and R — and has no inputs/guards for § 403(b) plans, § 72(m)(5)(A) 5% owner penalties, U.S. Retirement Plan Bonds, post-2001 rollover-tainted plans, or CSRS/FERS lump-sum credits.
- Effect: A single California resident (9.3% marginal bracket) with a $50,000 nonqualified annuity distribution (box 7 code D) or EPCRS § 415 corrective distribution (box 7 code E) named on a Schedule G-1 fact: engine computes $570 of 10-year averaging tax and subtracts $50,000 on Schedule CA line 5b (saving $4,650 regular tax), understating California tax by $4,080 instead of returning unsupported.
- Who meets this: rare
- Code: `engine/src/state/ca/schedule-g-1/resolveInfo.ts:60`
- Note from the check: Verified at engine/src/state/ca/schedule-g-1/resolveInfo.ts:60 and engine/src/facts/kinds/retirementDistribution.ts:109-126: inputsOf rejects only IRA/SEP/SIMPLE, Roth IRA codes (J, Q, T), and corrective codes 8 and P. Other disqualifying box 7 codes already on Form 1099-R — notably Code D (nonqualified annuities) and Code E (EPCRS § 415 corrective distributions), as well as codes F, L, N, R, and Y — pass unguarded, and non-qualifying plan types (§ 403(b), § 72(m)(5)(A) 5% owners, U.S. Retirement Plan Bonds, tainted rollovers, CSRS/FERS) have no inputs or guards. Cross-ref 4972-F1 (distinct California resolver that already filters codes 8/P while omitting D, E, and other disqualifying codes/plans).

**schedule-g-1-F3** (high confidence). Death benefit exclusion is allowed for a non-beneficiary (line 3 = No) and is not capped at a multiple recipient's proportional share of $5,000.

- Text, `ca-540-sched-g1-face-2025::sec::face-part-iii::b01`: "9 Death benefit exclusion for a beneficiary of a plan participant who died before August 21, 1996. See instructions"
- Text, `ca-540-sched-g1-inst-2025::sec::death-benefit-worksheet::b01`: "*The $5,000 death benefit exclusion for employer-provided death benefits applies only for decedents who died before August 21, 1996. If there are multiple recipients of the distribution, allocate the $5,000 maximum death benefit exclusion among the recipients in the same proportion that they share the distribution."
- Text, `cfr-26-2025::sec::s1.101-2::c`: "the $5,000 exclusion shall be apportioned among them in the same proportion as the amount received by or the present value of the amount payable to each bears to the total death benefits paid or payable by or on behalf of the employer or employers."
- Engine: resolveInfo.ts:81-82 caps deathBenefitExclusion at a flat $5,000 (Math.min(exclusion, DEATH_BENEFIT_EXCLUSION_LIMIT)) without verifying that answers.beneficiaryOfParticipantBornBefore1936 (Part I line 3) is true and without capping a multiple recipient's share at $5,000 * (box 9a / 100).
- Effect: A living participant (line 3 = No, line 4 = Yes) with a $100,000 ordinary-income lump sum recording deathBenefitExclusion = $5,000 gets line 28 tax reduced from $2,170 to $1,970 ($200 too low). A 40% beneficiary (box 9a = 40%) with $40,000 in box 3 (Part II only) stating $5,000 instead of their $2,000 proportional share gets line 7 tax of $1,925 instead of $2,090 ($165 too low).
- Who meets this: rare
- Code: `engine/src/state/ca/schedule-g-1/resolveInfo.ts:81`
- Note from the check: Verified at engine/src/state/ca/schedule-g-1/resolveInfo.ts:65, 81-82 and lines.ts:156-161, 191-195: inputsOf caps deathBenefitExclusion at a flat $5,000 (DEATH_BENEFIT_EXCLUSION_LIMIT) without checking answers.beneficiaryOfParticipantBornBefore1936 (Part I line 3) and without capping a multiple recipient's share at $5,000 * distributionPercent / 100 (box 9a), even though both values are already in scope.

**schedule-g-1-F4** (high confidence). Uncapped line 9 allows negative line 10, causing negative tax or NaN division-by-zero on line 21 with an annuity.

- Text, `ca-540-sched-g1-inst-2025::sec::line-8-multiple-recipients-of-a-lump-sum-distribution-follow-the-instructions-for-multiple-recipients-of-a-lump-sum-distribution-below::b02`: "Line 9 – If you received a distribution in 2025 because of the plan participant's death that occurred before August 21, 1996, you may exclude up to $5,000 of the distribution from your gross income."
- Text, `ca-540-sched-g1-face-2025::sec::face-part-iii::b01`: "10 Total taxable amount. Subtract line 9 from line 8"
- Text, `ca-540-sched-g1-face-2025::sec::face-part-iii::b02`: "21 Divide line 11 by line 12 (rounded to at least three places). See instructions 21 ___ . ___ ___ ___ ___"
- Engine: line9 (lines.ts:191-195) does not cap the exclusion at line8; line10 (lines.ts:234), line13 (lines.ts:206), and line27 (lines.ts:244) have no floor at 0; and line21Ratio (lines.ts:118-122) has no zero guard when line12 === 0. When deathBenefitExclusion exceeds line8 and box 8 holds an annuity, line12 === 0 causes division by zero (Infinity/NaN on lines 21-28), and line11 > -line10 yields line21 > 1.000 and negative tax on lines 27-28 that reduces regular tax on Form 540 line 35.
- Effect: Beneficiary with box 2a = $3,000, box 3 = $0, deathBenefitExclusion = $5,000 (Part III): with box 8 = $10,000, line 10 = -$2,000, line 12 = $8,000, line 21 = 1.250, line 20 = $40, line 26 = $50, so lines 27 and 28 compute -$10 instead of $0 and reduce Form 540 line 35 regular tax by $10. With box 8 = $2,000, line 12 = $0 and line21Ratio divides by zero (Infinity/NaN), leaving lines 22-28 and Form 540 lines 34-35 blank.
- Who meets this: rare
- Code: `engine/src/state/ca/schedule-g-1/lines.ts:118`
- Note from the check: Verified at engine/src/state/ca/schedule-g-1/lines.ts:118-122, 191-195, 204-210, 213-220, 234-244 and bindings.ts:57-61: line9 is not capped at line8, line10/line13/line27 have no zero floors, and line21Ratio has no zero guard when line12 === 0. With box 2a = $3,000, exclusion = $5,000, and box 8 = $10,000, line 10 = -$2,000, line 12 = $8,000, line 21 = 1.250, and lines 27-28 compute -$10 (reducing Form 540 line 35 regular tax by $10). With box 8 = $2,000, line 12 = $0, line21Ratio returns Infinity (printing 'NaN.NaN' via ratioText), line 22 and line 24 become undefined, and line 23 becomes NaN (while lines 25-28 collapse to 0 because tenYearScheduleTax(undefined) returns 0).

**schedule-g-1-F5** (high confidence). Downstream Schedule S stalls permanently when Schedule G-1 elects Part II only (line 28 blank).

- Text, `ca-540-sched-g1-face-2025::sec::face-part-ii::b01`: "If you elect to use Part III, go to line 8. Otherwise, enter the amount from line 7 on Form 540, line 34; Form 540NR, line 41; or Form 541, line 21b"
- Text, `ca-540-sched-s-inst-2025::sec::part-ii-figure-your-other-state-tax-credit::b01`: "Line 4 – Enter your California adjusted gross income from: • Residents – Form 540, line 17, and any lump-sum distribution from Schedule G-1, Tax on Lump-Sum Distributions."
- Engine: When Part II (5.5% capital gain) is elected without Part III (10-year averaging), scheduleG1Lines leaves lines 8-28 blank and Form 540 carries line 7 to line 34 (540/tax.ts:155-156). Downstream schedule-s/returnAmounts.ts:169 checks only whether schedule-g-1 line 28 is defined, without falling back to line 7, so Schedule S line 4 and the entire Other State Tax Credit stay undefined (blank) forever.
- Effect: A California resident with $100,000 Form 540 line 17 AGI, a $50,000 Part-II-only lump-sum capital gain on Schedule G-1 (line 6 = $50,000, line 7 = $2,750, line 28 = blank), and $20,000 of income taxed by another state ($1,000 tax paid to other state): Schedule S stays blank, losing up to $1,000 of Other State Tax Credit.
- Who meets this: rare
- Code: `engine/src/state/ca/schedule-s/returnAmounts.ts:169`
- Note from the check: Verified at engine/src/state/ca/schedule-s/returnAmounts.ts:168-176 vs. engine/src/state/ca/schedule-g-1/lines.ts:265 and engine/src/state/ca/540/tax.ts:153-157: when Schedule G-1 elects Part II only (tenYearAveraging = false), lines 8-28 stay undefined and Form 540 carries line 7 to line 34, but schedule-s/returnAmounts.ts:169 checks only schedule-g-1.0.line.28_tax_on_lump_sum_distribution without falling back to line 7, leaving Schedule S line 4 and the Other State Tax Credit permanently blank.

## Class 2: two texts disagree and the engine follows one

**schedule-g-1-F6** (high confidence). Multiple non-trust recipients' death benefit exclusion on line 9: California instructions vs federal Form 4972 instructions.

- Text, `ca-540-sched-g1-inst-2025::sec::death-benefit-worksheet::b01`: "*The $5,000 death benefit exclusion for employer-provided death benefits applies only for decedents who died before August 21, 1996. If there are multiple recipients of the distribution, allocate the $5,000 maximum death benefit exclusion among the recipients in the same proportion that they share the distribution."
- Text, `ca-540-sched-g1-inst-2025::sec::line-8-multiple-recipients-of-a-lump-sum-distribution-follow-the-instructions-for-multiple-recipients-of-a-lump-sum-distribution-below::b02`: "Line 9 – If you received a distribution in 2025 because of the plan participant's death that occurred before August 21, 1996, you may exclude up to $5,000 of the distribution from your gross income. However, if part of the death benefit exclusion was allowed in Part II, you must reduce the allowable exclusion by the amount on line E of the Death Benefit Worksheet in the instructions for line 6."
- Text, `irs-4972-form-2025::sec::line-9::b01`: "Multiple recipients. If there are multiple recipients of the distribution not all of whom are trusts, and you didn't complete Part II, enter the full allowable death benefit exclusion on line 9. Don't allocate the exclusion among the recipients; the computation under Multiple recipients of a lump-sum distribution, earlier, effectively allocates the exclusion."
- Engine: Follows the California text (lines.ts:191-195): enters the recipient's stated allocated share on line 9 without dividing by box 9a, even though line 8 divides ordinary income by box 9a and line 28 multiplies line 27 by box 9a, which double-allocates the exclusion in Part III.
- Effect: Two 50% beneficiaries splitting a $100,000 ordinary-income lump sum (box 2a = $50,000, box 9a = 50%) with $5,000 total exclusion ($2,500 share each, Part III only): engine enters $2,500 on line 9 (line 17 = $97,500, line 18 = $9,750, line 19 = $207, line 28 = $1,035); federal Form 4972's unallocated rule enters $5,000 on line 9 (line 17 = $95,000, line 18 = $9,500, line 19 = $197, line 28 = $985), a $50 higher tax per beneficiary under the engine.
- Who meets this: rare
- Code: `engine/src/state/ca/schedule-g-1/lines.ts:191`
- Note from the check: Verified at engine/src/state/ca/schedule-g-1/lines.ts:180-195, 226-228 and QUESTIONS.md item 2: California Schedule G-1 Death Benefit Worksheet footnote instructs multiple recipients to allocate the $5,000 exclusion proportionally and omits federal Form 4972 line 9's non-allocation rule ('Don't allocate the exclusion among the recipients; the computation ... effectively allocates the exclusion'). Engine follows the California text, entering the recipient's allocated share on line 9 while line 8 divides by box 9a and line 28 multiplies by box 9a, double-allocating the exclusion in Part III.

**schedule-g-1-F7** (high confidence). Death benefit exclusion for beneficiaries of self-employed individuals: Schedule G-1 instructions vs 26 CFR § 1.101-2(f)(1).

- Text, `ca-540-sched-g1-inst-2025::sec::line-8-multiple-recipients-of-a-lump-sum-distribution-follow-the-instructions-for-multiple-recipients-of-a-lump-sum-distribution-below::b02`: "This exclusion applies to the beneficiaries or estates of common-law employees, self-employed individuals, and shareholder-employees who owned more than 2% of an S corporation."
- Text, `cfr-26-2025::sec::s1.101-2::f-1`: "However, a payment pursuant to the provisions of any such plan by reason of the death of an individual who participated in such a plan as a self-employed individual immediately before his retirement or death to the beneficiary or estate of such individual does not qualify for the exclusion"
- Engine: Follows the Schedule G-1 instructions (resolveInfo.ts:81-82): allows a stated deathBenefitExclusion up to $5,000 without disallowing beneficiaries of self-employed individuals (26 CFR § 1.101-2(f)(1) is an unamended pre-1984 regulation and IRC § 101(b) was repealed in 1996).
- Effect: Beneficiary of a self-employed decedent (died before August 21, 1996) receiving a $100,000 ordinary-income lump sum (Part III): Schedule G-1 instructions and the engine allow $5,000 exclusion (line 28 tax = $1,970), whereas 26 CFR § 1.101-2(f)(1) allows $0 (line 28 tax = $2,170), a $200 difference ($20 difference on a $20,000 distribution: $80 vs $100).
- Who meets this: rare
- Code: `engine/src/state/ca/schedule-g-1/resolveInfo.ts:81`
- Note from the check: Verified at engine/src/state/ca/schedule-g-1/resolveInfo.ts:81-82: California Schedule G-1 line 9 instructions (ca-540-sched-g1-inst-2025::sec::line-8-...::b02) allow the pre-1996 $5,000 death benefit exclusion for beneficiaries of self-employed individuals whereas unamended 26 CFR § 1.101-2(f)(1) denies it; engine follows the instructions. Cross-ref 4972-F5 (kept as FTB's own separate California publication and independent state/ca/schedule-g-1/resolveInfo.ts code path with distinct California tax impact).

## Class 3: a text is unclear, in error, or not in the library

**schedule-g-1-F8** (high confidence). Stale IRC § 402(d) cross-references in R&TC § 17504(b)(1),(3) and silent instructions on mandatory federal Form 4972 conformity.

- Text, `ca-rtc-2025::sec::s17504::b-1`: "(b)(1) There is hereby imposed a tax on lump-sum distributions computed in accordance with the provisions of Section 402(d) of the Internal Revenue Code using the rates and brackets prescribed in subdivision (a) of Section 17041 (without regard to Section 17045)"
- Text, `ca-rtc-2025::sec::s17504::b-3`: "(3) For purposes of this section, a taxpayer shall elect the same special lump-sum distribution averaging method for purposes of this part as that elected for federal purposes under Section 402(d)(4)(B) of the Internal Revenue Code."
- Text, `usc-26-2025::sec::s402::d`: "(d) Taxability of beneficiary of certain foreign situs trusts.—For purposes of subsections (a), (b), and (c), a stock bonus, pension, or profit-sharing trust which would qualify for exemption from tax under section 501(a) except for the fact that it is a trust created or organized outside"
- Text, `ca-540-sched-g1-inst-2025::sec::10-year-averaging-method-capital-gain-election::b01`: "If the participant was born before January 2, 1936, use Part III to choose the 10-year averaging method to figure your tax on the lump-sum distribution. You may choose this option whether or not you make the 5.5% capital gain election described in General Information F. Capital Gain Election."
- Engine: Reads an independent California fact (retirement.ca_lump_sum.*) without requiring federal Form 4972 to make the same election (resolveInfo.ts:135-158), and returns unsupported on Schedule CA line 5b when federal Form 4972 also files (schedule-ca/lumpSum.ts:27), so only a California-only Schedule G-1 election runs end-to-end.
- Effect: If R&TC § 17504(b)(3) bars electing Schedule G-1 without electing federal Form 4972, a California resident (9.3% marginal bracket) with a $50,000 ordinary-income lump sum electing Schedule G-1 alone pays $570 on Schedule G-1 instead of $4,650 regular California tax ($4,080 difference).
- Who meets this: rare
- Code: `engine/src/state/ca/schedule-g-1/resolveInfo.ts:135`
- Note from the check: Verified at engine/src/state/ca/schedule-g-1/resolveInfo.ts:135-158, engine/src/state/ca/schedule-ca/lumpSum.ts:27, ca-rtc-2025::sec::s17504::b-1, b-3, and usc-26-2025::sec::s402::d: Cal. R&TC § 17504(b)(1),(3) retain stale cross-references to IRC § 402(d) / § 402(d)(4)(B) (now foreign situs trusts), and Schedule G-1 instructions are silent on R&TC § 17504(b)(3)'s requirement to make the same averaging election as federal Form 4972; the engine runs California-only Schedule G-1 independently while guarding simultaneous Form 4972 + Schedule G-1 as unsupported on Schedule CA line 5b.

**schedule-g-1-F10** (high confidence). Part II Line 6 instruction omits the NUA Worksheet when electing 5.5% capital gain and NUA inclusion without a death benefit exclusion.

- Text, `ca-540-sched-g1-inst-2025::sec::part-ii::b01`: "If you make the 5.5% capital gain election but do not take a death benefit exclusion, enter on line 6 the entire capital gain amount from federal Form 1099-R, box 3."
- Text, `ca-540-sched-g1-inst-2025::sec::death-benefit-worksheet::b01`: "A. Enter the capital gain amount from federal Form 1099-R, box 3. If you elected to include NUA in taxable income, enter the amount from line G of the NUA Worksheet in federal Form 4972 instructions."
- Text, `ca-540-sched-g1-inst-2025::sec::line-8-multiple-recipients-of-a-lump-sum-distribution-follow-the-instructions-for-multiple-recipients-of-a-lump-sum-distribution-below::b01`: "If you included NUA capital gain in the 5.5% capital gain election, then add the amount from line F of the NUA Worksheet in federal Form 4972 instructions to the ordinary income amount computed in this paragraph."
- Engine: Follows General Information F, Death Benefit Worksheet line A, Line 8, and federal Form 4972 NUA Worksheet line G (lines.ts:146-147, 167-172): enters NUA Worksheet line G (box 3 + line E) on line 6 even without a death benefit exclusion, so NUA capital gain (line E) is taxed at 5.5% instead of being omitted from both line 6 and line 8.
- Effect: For box 2a = $100,000, box 3 = $40,000, box 6 (NUA) = $20,000 (ratio 0.400, NUA line E = $8,000) without a death benefit exclusion: engine enters $48,000 on line 6 (line 7 tax = $2,640), whereas literal Part II Line 6 text enters $40,000 (line 7 tax = $2,200), a $440 difference.
- Who meets this: rare
- Code: `engine/src/state/ca/schedule-g-1/lines.ts:146`
- Note from the check: Verified at engine/src/state/ca/schedule-g-1/lines.ts:145-148, 167-172 and QUESTIONS.md item 9: ca-540-sched-g1-inst-2025::sec::part-ii::b01 directs entering only box 3 on line 6 when making the 5.5% election without a death benefit exclusion, omitting the NUA Worksheet line G direction present in Death Benefit Worksheet line A, General Information F, Line 8, and Form 4972 NUA Worksheet line G; engine enters NUA Worksheet line G (box 3 + line E) so NUA capital gain is not omitted from both line 6 and line 8.

**schedule-g-1-F11** (high confidence). Conflicting Keogh California basis cutoff: pre-1987 in statute and Schedule G-1 instructions vs pre-1996 in FTB Pub. 1005.

- Text, `ca-540-sched-g1-inst-2025::sec::a-purpose::b01`: "If you received a lump-sum distribution from a Keogh plan, your California basis includes the contributions that were not deductible for California purposes because they exceeded the California deduction limit for years prior to 1987."
- Text, `ca-rtc-2025::sec::s17504::a`: "(2) The basis of any person in an employees' trust shall include the amount of any contributions made prior to January 1, 1987, which were not allowed as a deduction under former Sections 17503 and 17513 (including predecessor Section 17524 repealed by Chapter 488 of the Statutes of 1983)"
- Text, `ftb-pub-1005-2025::sec::self-employed-retirement::b02`: "California Basis. Your California basis is the amount of Keogh contributions in excess of California deduction limits in effect prior to 1996."
- Engine: Does not compute California Keogh basis itself; accepts a pre-computed californiaTaxableAmount input (with comment at caLumpSumDistribution.ts:50 citing pre-1987 contributions) and applies FTB Pub. 1005 Worksheet I proration on lines 6 and 8 (lines.ts:149-152, 181-185), while guarding NUA/death-benefit combinations and the Schedule CA basis adjustment as unsupported.
- Effect: For a self-employed taxpayer with $10,000 of 1987-1995 nondeductible Keogh contributions on a $100,000 ordinary-income lump sum (Part III): including those contributions per FTB Pub. 1005 reduces line 8 to $90,000 (line 28 tax = $1,770) versus excluding them per R&TC § 17504(a)(2) and Schedule G-1 instructions (line 8 = $100,000, line 28 tax = $2,170), a $400 difference.
- Who meets this: rare
- Code: `engine/src/state/ca/schedule-g-1/lines.ts:149`
- Note from the check: Verified at engine/src/state/ca/schedule-g-1/lines.ts:149-152, 181-185, engine/src/facts/kinds/caLumpSumDistribution.ts:48-54, ca-rtc-2025::sec::s17504::a / s17506, and ftb-pub-1005-2025::sec::self-employed-retirement::b02: R&TC §§ 17504(a)(2) and 17506 and Schedule G-1 instructions specify a pre-1987 Keogh California basis cutoff, whereas FTB Pub. 1005 specifies a pre-1996 cutoff; engine accepts a pre-computed californiaTaxableAmount and guards Schedule CA basis differences and NUA/death-benefit combinations as unsupported.

**schedule-g-1-F12** (high confidence). Uncodified Pub. L. 99-514 § 1122(h) transitional rules and frozen 1986 R&TC § 17041 rate schedule are absent from the law library.

- Text, `ca-rtc-2025::sec::s17504::b-2`: "(C) The provisions of Section 1122(h)(5) of Public Law 99-514 shall be modified to refer to Section 17041 rather than Section 1 of the Internal Revenue Code of 1954."
- Text, `ca-rtc-2025::sec::s17041::a`: "If the taxable income is: | The tax is: Not over $3,650 | 1% of the taxable income Over $3,650 but not over $8,650 | $36.50 plus 2% of the excess over $3,650"
- Text, `ca-540-sched-g1-inst-2025::sec::tax-rate-schedule-for-part-iii-10-year-averaging::b01`: "$0 | But Not Over: $3,490 | Enter on Part III, line 19 or line 25: $0.00 + 1.00% of the amount over $0 3,490 | But Not Over: 6,110 | Enter on Part III, line 19 or line 25: 34.90 + 2.00% of the amount over 3,490"
- Text, `ca-540-sched-g1-inst-2025::sec::tax-rate-schedule-for-part-iii-10-year-averaging::b02`: "27,090 | But Not Over: AND OVER | Enter on Part III, line 19 or line 25: 1,450.90 + 11.00% of the amount over 27,090"
- Engine: Implements the 11-bracket 1986 California Tax Rate Schedule (1%-11%, TEN_YEAR_RATE_SCHEDULE in lines.ts:37-49), minimum distribution allowance constants ($70,000 / $10,000 / $20,000 / 50% / 20%), 10-year averaging 10%/10x factors, and Part I transitional eligibility rules verbatim from the 2025 Schedule G-1 form face and instructions; the underlying uncodified Pub. L. 99-514 § 1122(h) text and 1986 R&TC § 17041 rate schedule are absent from the law library (codified R&TC § 17041(a) holds 1%-9.3% brackets).
- Effect: no dollars
- Who meets this: common
- Code: `engine/src/state/ca/schedule-g-1/lines.ts:37`
- Note from the check: Verified at engine/src/state/ca/schedule-g-1/lines.ts:14-49, 204-220: engine implements the frozen 11-bracket 1986 California Tax Rate Schedule (1%-11%) and minimum distribution allowance constants verbatim from ca-540-sched-g1-inst-2025, while uncodified Pub. L. 99-514 § 1122(h) and the frozen 1986 Cal. R&TC § 17041 rate schedule are absent from the law library (codified R&TC § 17041(a) holds 1%-9.3% brackets). Cross-ref 1040-F47 and 4972-F9 (distinct California frozen 1986 R&TC § 17041 11-bracket rate schedule).

## Class 4: a possible loophole

**schedule-g-1-F13** (high confidence). Stated death benefit exclusion is accepted with no decedent date-of-death check despite the 1996 statutory repeal.

- Text, `ca-540-sched-g1-inst-2025::sec::general-information::b01`: "Under California and federal law, the $5,000 employer-provided death benefit exclusion was repealed. Payments received in 2025 on behalf of decedents dying on or after August 21, 1996, do not qualify for the exclusion."
- Text, `usc-26-2025::sec::s101::b`: "[(b) Repealed. Pub. L. 104–188, title I, § 1402(a), Aug. 20, 1996, 110 Stat. 1789].—"
- Engine: CaLumpSumDistributionFactValue (caLumpSumDistribution.ts:47) accepts deathBenefitExclusion as a bare number with no decedent date-of-death field, and resolveInfo.ts:81-82 applies up to $5,000 without verifying that the participant died before August 21, 1996.
- Effect: A beneficiary of a participant who died in 2025 (ineligible after the August 20, 1996 repeal) who enters $5,000 on a $100,000 ordinary-income lump sum reduces Schedule G-1 line 28 tax from $2,170 to $1,970 ($200 unwarranted tax reduction).
- Who meets this: rare
- Code: `engine/src/state/ca/schedule-g-1/resolveInfo.ts:81`
- Note from the check: Verified at engine/src/facts/kinds/caLumpSumDistribution.ts:47 and engine/src/state/ca/schedule-g-1/resolveInfo.ts:81-82: deathBenefitExclusion is accepted as a bare number up to $5,000 with no decedent date-of-death input or check enforcing the August 21, 1996 statutory repeal (Pub. L. 104-188 § 1402(a) / repealed IRC § 101(b)).

**schedule-g-1-F14** (medium confidence). Part I line 4 participant birth-date eligibility (born before January 2, 1936) is not cross-checked against recorded date of birth.

- Text, `ca-540-sched-g1-face-2025::sec::face-part-i::b01`: "4 Were you (a) a plan participant who received this distribution, (b) born before January 2, 1936, and (c) a participant in the plan for at least 5 years before the year of distribution? 4 □ □ If you answered "No" to both questions 3 and 4, do not use this form."
- Text, `ca-540-sched-g1-inst-2025::sec::b-who-can-use-the-form::b01`: "If you received a qualified lump-sum distribution and were born before January 2, 1936, you can use Schedule G-1. If you received a qualifying distribution as a beneficiary after a participant's death, the deceased must have been born before January 2, 1936, for you to use this form"
- Engine: qualifiesForScheduleG1 (caLumpSumDistribution.ts:113) and resolveScheduleG1Info rely solely on the stated boolean participantBornBefore1936FiveYears without cross-checking identity.dob (or identity.spouse.dob) already recorded on the return.
- Effect: A single California resident born in 1970 (9.3% marginal bracket) with a $50,000 ordinary-income lump sum who states participantBornBefore1936FiveYears = true pays $570 on Schedule G-1 instead of $4,650 regular California tax ($4,080 unwarranted tax reduction).
- Who meets this: rare
- Code: `engine/src/facts/kinds/caLumpSumDistribution.ts:113`
- Note from the check: Verified at engine/src/facts/kinds/caLumpSumDistribution.ts:109-116 and engine/src/state/ca/schedule-g-1/resolveInfo.ts:135-159: qualifiesForScheduleG1 and resolveScheduleG1Info rely solely on the stated boolean participantBornBefore1936FiveYears without cross-checking identity.dob (or identity.spouse.dob) already recorded on the return against January 2, 1936.

## Candidates the check rejected

- **schedule-g-1-F9**: Schedule CA line 5b instructions are silent on subtracting a Schedule G-1 lump-sum distribution when federal Form 4972 is not filed. Rejected: Exact duplicate of already-kept schedule-ca-F12 (Class 3, schedule-ca-match/verdicts.json): both flag the exact same inferred Schedule CA line 5b column B subtraction (amountTaxedOnScheduleG1 at schedule-g-1/lines.ts:283-287 consumed by schedule-ca/lumpSum.ts:22-29) where Schedule CA and Schedule G-1 instructions are silent when federal Form 4972 does not file.
