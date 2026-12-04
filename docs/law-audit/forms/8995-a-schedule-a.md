# Form 8995-A-SCHEDULE-A — Law Audit Findings

Back to [findings index](../findings.md) | [tracking](../tracking.md)

- **Form folder:** `8995-a-schedule-a`
- **Audit date:** 2026-12-02
- **Kept findings:** 1 Class 1 / 2 Class 2 / 2 Class 3 / 1 Class 4 (6 total)
- **Worked examples in the instructions:** 0

## Class 1: the texts agree and the engine does something else or less

**8995-a-schedule-a-F1** (high confidence). Schedule A and Form 8995-A skipped when rental or Schedule 1 income pushes taxable income over threshold.

- Text, `irs-8995a-scha-face-2025::sec::face-header::b01`: "Complete Schedule A only if your trade or business is a specified service trade or business (see instructions) and your taxable income is more than $197,300 but not $247,300 ($394,600 and $494,600 if married filing jointly)."
- Text, `irs-8995a-scha-face-2025::sec::face-header::b01`: "If your taxable income is more than $247,300 ($494,600 if married filing jointly), your specified service trade or business doesn't qualify for the deduction."
- Text, `irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b06`: "Exception 2: If your 2025 taxable income before the QBI deduction is more than $394,600 but not more than $494,600 if married filing jointly, $197,300 and $247,300 for all other returns, an applicable percentage of your SSTB is treated as a qualified trade or business, you must complete Schedule A"
- Engine: resolve8995AScheduleAInfo (engine/src/federal/8995-a-schedule-a/resolveInfo.ts:39) and qbiFormByIncome (engine/src/federal/qbi/whichForm.ts:84-95) gate Schedule A and Form 8995-A on qbiIncomeMayExceedThreshold(inputs), which compares magiUpperBound(inputs, joint) minus certainStandardDeduction(inputs) against the threshold ($197,300 / $394,600). However, magiUpperBound (engine/src/federal/8960/mustFile.ts:75-145) omits supported rental/royalty income (Schedule E line 41 / Schedule 1 line 5) and supported Schedule 1 other income (alimony received on line 2a, canceled debt on line 8c, Alaska Permanent Fund dividends on line 8g, jury duty on line 8h, prizes/awards on line 8i, stock options on line 8k, and other income on line 8z), carrying a stale comment at 8960/mustFile.ts:71 ('Income with no facts (rents, alimony) is not counted'). When omitted income pushes actual taxable income before QBI into or above the phase-in range while magiUpperBound minus standard deduction stays at or below the threshold, the engine skips Form 8995-A and Schedule A and files Form 8995, which never checks SSTB status or taxable income limits (or, if Form 8995-A files via patron farm or explicit decision, leaves Form 8995-A line 2 stalled blank waiting on Schedule A).
- Effect: A single filer (standard deduction $15,750) with $120,000 W-2 wages, $75,000 net rental income (Schedule E), and a $40,000 Schedule C SSTB net profit ($100,000 W-2 wages paid; $2,826 deductible SE tax; $37,174 QBI) has actual taxable income before QBI of $216,424 (61.752% applicable percentage), so Schedule A line 11 is $22,956 and the QBI deduction is $4,591; the engine computes magiUpperBound = $160,000 ($144,250 after standard deduction <= $197,300), skips Schedule A and Form 8995-A, files Form 8995, and allows $7,435 (overstating the deduction by $2,844; with $120,000 net rent and $261,424 taxable income above $247,300, it allows $7,435 instead of $0).
- Who meets this: common
- Code: `engine/src/federal/8995-a-schedule-a/resolveInfo.ts:39`
- Note from the check: Shares root cause with 8995-a-F1 and 8960-F2 (magiUpperBound omits rentals, Form 4835 farm rentals, and Schedule 1 other income), but adds a distinct Schedule A bug in resolve8995AScheduleAInfo (engine/src/federal/8995-a-schedule-a/resolveInfo.ts:39): even when Form 8995-A files (via a patron farm or explicit must_file_8995_a decision), gating Schedule A on qbiIncomeMayExceedThreshold skips Schedule A while Form 8995-A's needsScheduleA (using actual taxable income) expects it, stalling Form 8995-A line 2 permanently blank.

## Class 2: two texts disagree and the engine follows one

**8995-a-schedule-a-F4** (high confidence). Cooperative patron reduction: general instructions say 'reduce your QBI' while statute and regulation reduce the 20% QBI component.

- Text, `irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b01`: "Also, if you're a patron of an agricultural or horticultural cooperative, you must reduce your cooperative QBI by the lesser of:"
- Text, `irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b02`: "• 9% of the QBI allocable to qualified payments, or • 50% of W-2 wages from the trade or business allocable to the qualified payments."
- Text, `usc-26-2025::sec::s199a::b-7`: "the amount determined under paragraph (2) with respect to such trade or business shall be reduced by the lesser of— (A) 9 percent of so much of the qualified business income with respect to such trade or business as is properly allocable to qualified payments"
- Text, `cfr-26-2025::sec::s1.199a-1::e-7`: "the amount of section 199A deduction determined under paragraph (c) or (d) of this section with respect to such trade or business must be reduced by the lesser of: (i) Nine percent of the QBI with respect to such trade or business as is properly allocable to qualified payments"
- Engine: The engine follows IRC § 199A(b)(7), 26 CFR § 1.199A-1(e)(7), and Form 8995-A line 14/Schedule D: farmQbiBusiness (engine/src/federal/qbi/farms.ts:104) leaves QBI unreduced, and Form 8995-A line 15 (engine/src/federal/8995-a/bindings.ts:238-245) subtracts Schedule D line 6 from Form 8995-A line 13 (the 20% QBI component) rather than reducing QBI before applying the 20% rate. Farms are hardcoded specifiedService: false and non-farm patron status is guarded as unsupported on Form 8995-A.
- Effect: For a cooperative patron with $100,000 cooperative QBI and $50,000 allocable W-2 wages, the engine/statute/regulation give 20% × $100,000 − $9,000 = $11,000 QBI deduction, whereas literally reducing QBI first per the general instructions gives 20% × ($100,000 − $9,000) = $18,200 (a $7,200 deduction difference).
- Who meets this: rare
- Code: `engine/src/federal/qbi/farms.ts:104`
- Note from the check: Verified unrecorded conflict: irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b01-b02 literally directs reducing 'cooperative QBI' by the lesser of 9% of QBI or 50% of W-2 wages, whereas IRC § 199A(b)(7), 26 CFR § 1.199A-1(e)(7), and Form 8995-A line 15 / Schedule D reduce the 20% QBI component; engine follows the statute, regulation, and Form 8995-A line 15.

**8995-a-schedule-a-F10** (high confidence). Statute vs. regulation/instructions on PTP section 751 disposition losses.

- Text, `usc-26-2025::sec::s199a::e-4`: "(B) any gain recognized by such taxpayer upon disposition of its interest in such partnership to the extent such gain is treated as an amount realized from the sale or exchange of property other than a capital asset under section 751(a)."
- Text, `cfr-26-2025::sec::s1.199a-3::c-3-i`: "(B) Any gain or loss attributable to assets of the PTP giving rise to ordinary income under section 751(a) or (b) that is considered attributable to the trades or businesses conducted by the partnership."
- Text, `irs-8995a-inst-2025::sec::determining-your-reit-ptp::b01`: "It may also include gain or loss recognized on the disposition of your PTP interest that isn't treated as a capital gain or loss."
- Engine: Schedule A Part II and qualified PTP income are not modeled; bindings.ts:154-159 and passThrough/routing.ts:231-237 guard any K-1 with non-zero section199A.qualifiedPtpIncome as unsupported, and no fact models section 751(a)/(b) PTP disposition gain or loss separately, so the engine currently follows neither text.
- Effect: If a taxpayer in the phase-in range (50% applicable percentage) has $40,000 of SSTB qualified PTP income and disposes of a PTP interest with a ($10,000) ordinary section 751(a) loss, the statute leaves Schedule A line 16 at $40,000 (line 24 = $20,000, 20% component = $4,000), whereas the regulation and instructions reduce line 16 to $30,000 (line 24 = $15,000, 20% component = $3,000 — a $1,000 QBI deduction difference; $2,000 for a non-SSTB PTP).
- Who meets this: only with an input the engine lacks
- Code: `engine/src/federal/8995-a-schedule-a/bindings.ts:154`
- Note from the check: Verified unrecorded conflict: IRC § 199A(e)(4)(B) covers only section 751(a) disposition gain in qualified PTP income, whereas 26 CFR § 1.199A-3(c)(3)(i)(B) and Form 8995-A instructions cover section 751(a) or (b) ordinary gain or loss. Part II and qualified PTP income are currently guarded as unsupported in Schedule A bindings.ts:154-159 and passThrough/routing.ts:231-237, so the engine currently follows neither text.

## Class 3: a text is unclear, in error, or not in the library

**8995-a-schedule-a-F5** (high confidence). Conflicting face and instruction directive to complete Schedule D before Schedule A.

- Text, `irs-8995a-scha-face-2025::sec::face-header::b01`: "Otherwise, complete Schedule D (Form 8995-A) before beginning Schedule A."
- Text, `irs-8995a-inst-2025::sec::schedule-a-form-8995-a-specified-service::b01`: "Otherwise, complete Schedule D (Form 8995-A) before beginning Schedule A."
- Text, `irs-8995a-inst-2025::sec::schedule-d-form-8995-a-special-rules-for::b01`: "You must complete Schedule D (Form 8995-A) if you're a patron in a specified agricultural or horticultural cooperative and are claiming a QBI deduction in relation to your trade or business conducted with the cooperative."
- Text, `irs-8995a-inst-2025::sec::line-4-2::b01`: "Enter the portion of W-2 wages from Form 8995-A, line 4, that are allocable to the qualified payments."
- Text, `cfr-26-2025::sec::s1.199a-1::d-2-i`: "(i) SSTB exclusion. If the individual's taxable income is within the phase-in range, then only the applicable percentage of QBI, W-2 wages, and UBIA of qualified property for each SSTB is taken into account for all purposes of determining the individual's section 199A deduction"
- Engine: The Schedule A face and instructions state 'Otherwise, complete Schedule D (Form 8995-A) before beginning Schedule A' right after the below-threshold non-patron sentence, which literally tells above-threshold non-patrons to file Schedule D and conflicts with Schedule D's own scope (cooperative patrons only), Schedule D line 4 (pulling W-2 wages from Form 8995-A line 4, after Schedule A), and 26 CFR § 1.199A-1(d)(2)(i)/(e)(7) (applying SSTB reduction before patron reduction). The engine evaluates Schedule A and Schedule D independently without filing Schedule D for non-patrons, applies Schedule A before Form 8995-A Part II and Schedule D at Form 8995-A line 14 (engine/src/federal/8995-a/bindings.ts:238-245), treats farms as non-SSTB (qbi/farms.ts:115), and guards non-farm patron status with unsupported(PATRON) on Form 8995-A.
- Effect: no dollars
- Who meets this: rare
- Code: `engine/src/federal/8995-a/bindings.ts:238`
- Note from the check: Related to 8995-a-F24 (which noted the '$394.600' typo and below-threshold implication of the same instruction sentence), but adds the Schedule A form-face occurrence (irs-8995a-scha-face-2025::sec::face-header::b01) and the distinct ordering contradiction of directing taxpayers to complete Schedule D before Schedule A even though Schedule D line 4 reads Form 8995-A line 4 (after Schedule A) and 26 CFR § 1.199A-1(d)(2)(i)/(e)(7) applies the SSTB applicable percentage before the patron reduction.

**8995-a-schedule-a-F11** (medium confidence). Instructions omit 'all' condition for Puerto Rico QBI.

- Text, `irs-8995a-inst-2025::sec::coordination-with-other-code::b01`: "Puerto Rico. For purposes of determining QBI, the United States includes Puerto Rico for taxpayers who have taxable income from sources within Puerto Rico that are subject to tax under section 1."
- Text, `usc-26-2025::sec::s199a::f-1-C`: "(i) In general.—In the case of any taxpayer with qualified business income from sources within the commonwealth of Puerto Rico, if all such income is taxable under section 1 for such taxable year, then for purposes of determining the qualified business income of such taxpayer"
- Text, `cfr-26-2025::sec::s1.199a-1::e-4`: "If all of an individual's QBI from sources within the Commonwealth of Puerto Rico is taxable under section 1 of the Code for a taxable year, then for purposes of determining the QBI of such individual for such taxable year, the term "United States" includes the Commonwealth of Puerto Rico."
- Engine: Engine does not model Puerto Rico-source QBI or section 933 exclusions (schedule-1-a line 2a is in unsupported, and qbi/resolveInfo.ts has no Puerto Rico sourcing inputs).
- Effect: For a taxpayer at a 50% SSTB applicable percentage with $100,000 of Puerto Rico-source QBI of which $20,000 is excluded under section 933 and $80,000 is taxable under section 1, the statute and regulations disqualify all Puerto Rico QBI ($0 on Schedule A line 2), whereas reading the instructions without 'all' could include $80,000 ($40,000 on line 11, up to an $8,000 QBI deduction difference).
- Who meets this: only with an input the engine lacks
- Code: `engine/src/federal/qbi/resolveInfo.ts:296`
- Note from the check: Verified unrecorded instruction omission: irs-8995a-inst-2025::sec::coordination-with-other-code::b01 omits the statutory/regulatory 'all' condition in IRC § 199A(f)(1)(C)(i) and 26 CFR § 1.199A-1(e)(4) requiring all Puerto Rico-source QBI to be taxable under section 1; the engine does not model Puerto Rico-source QBI.

## Class 4: a possible loophole

**8995-a-schedule-a-F7** (medium confidence). Stated W-2 wages on Schedule A line 3 are never checked against Schedule C wage or total expenses.

- Text, `irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b21`: "Also, only the W-2 wages properly allocable to QBI are includible. W-2 wages are properly allocable to QBI if the associated wage expense is taken into account in computing QBI."
- Text, `cfr-26-2025::sec::s1.199a-2::b-4`: "W-2 wages are properly allocable to QBI if the associated wage expense is taken into account in computing QBI under § 1.199A-3."
- Engine: Schedule A line 3 (engine/src/federal/8995-a-schedule-a/bindings.ts:64-67) directly enters business.w2WagesPaid rounded to whole dollars without checking that any associated wage expense (Schedule C line 26 expenses.wages or total Schedule C expenses) was taken into account in computing QBI on line 2. A sole proprietor with $0 Schedule C expenses can state an arbitrary w2WagesPaid amount that passes through Schedule A line 12 to Form 8995-A line 4 to bypass the 50% W-2 wage limitation.
- Effect: A single SSTB sole proprietor with $222,300 taxable income (50% applicable percentage), $100,000 QBI ($0 Schedule C expenses, $0 actual W-2 wages), and a stated w2WagesPaid of $40,000 gets Schedule A line 12 = $20,000 (Form 8995-A line 5 = $10,000), claiming a $10,000 QBI deduction instead of the $5,000 phased-in deduction allowed with $0 W-2 wages ($5,000 overstatement).
- Who meets this: common
- Code: `engine/src/federal/8995-a-schedule-a/bindings.ts:64`
- Note from the check: Verified: engine/src/federal/8995-a-schedule-a/bindings.ts:64-67 enters stated w2WagesPaid directly (and facts/kinds/business.ts:277 validates only non-negativity) without cross-checking Schedule C expenses, allowing an arbitrary stated w2WagesPaid on a $0-expense sole proprietorship to pass through Schedule A line 12 to Form 8995-A line 4 and inflate the 50% W-2 wage limit.

## Candidates the check rejected

- **8995-a-schedule-a-F2**: Line 2 silently blanks for multiple Schedule C/F businesses or spouse-owned Schedule C SSTBs instead of prorating SE tax or guarding. Rejected: Exact duplicate of 8995-F1 (same selfEmploymentDeduction bug in shared engine/src/federal/qbi/lines.ts:87 leaving QBI silently blank with no unsupported guard or missingInputs entry for multiple Schedule C/F businesses or a spouse-owned business; also rejected on Form 8995-A as 8995-a-F8).
- **8995-a-schedule-a-F3**: Phase-in range width: 2025 form, instructions, and regulation ($50,000/$100,000) disagree with stored 2025 statute ($75,000/$150,000). Rejected: Effective-date statutory library limit (Class 3, not Class 2) and exact duplicate of 8995-F4 (same $50,000/$100,000 vs. $75,000/$150,000 phase-in range in codified usc-26-2025::sec::s199a; also rejected on Form 8995-A as 8995-a-F6, 8995-a-F21, and 8995-a-F31).
- **8995-a-schedule-a-F6**: De minimis rule 2 instructions omit 'in a specified service field'. Rejected: Exact duplicate of 8995-a-F7 (same omission of 'in a specified service field' from De minimis rule 2 in irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b12 vs. 26 CFR § 1.199A-5(c)(1)(ii)).
- **8995-a-schedule-a-F8**: Line 5 treats unsupported Form 1040 line 13b as $0. Rejected: Exact duplicate of 8995-a-F5 (same taxableIncomeBeforeQbi bug in shared engine/src/federal/qbi/lines.ts:59-69 treating unsupported Form 1040 line 13b employee cash tips as $0 when Schedule 1-A does not file; 8995-a-F5 already documents its impact on SSTB phase-in).
- **8995-a-schedule-a-F9**: QBI ignores post-2017 NOL carryovers for section 461(l) losses. Rejected: Exact duplicate of 8995-a-F18 (same unguarded omission of deducted post-2017 section 461(l) NOL carryovers from QBI computation; carried prior-year SSTB losses flow to Schedule C (Form 8995-A) line 2 rather than being re-reduced on Schedule A line 2).
- **8995-a-schedule-a-F12**: QBI Loss Tracking Worksheet mislabels column K(i) and line 2(g). Rejected: Exact duplicate of 8995-a-F35 (same two QBI Loss Tracking Worksheet errors in irs-8995a-inst-2025::sec::prior-year-suspended-losses-allowed-in-2020-and::b03: 'column K(i), row 3 =' and 'lines 1(a) through 2(g)').
- **8995-a-schedule-a-F13**: Stored § 199A(e)(1) cites § 68 without effective-date note. Rejected: No dollar impact and duplicate effective-date library limit: section 68 does not apply in 2025 (and IRC § 199A(e)(1) excludes section 68 regardless), so both readings give the exact same formula and dollar result in 2025; the missing statutory effective-date note for post-2025 section 68 / P.L. 119-21 amendments is already recorded in 172-F28, schedule-a-F8, and 8995-F4.
