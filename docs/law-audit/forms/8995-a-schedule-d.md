# Form 8995-A-SCHEDULE-D — Law Audit Findings

Back to [findings index](../findings.md) | [tracking](../tracking.md)

- **Form folder:** `8995-a-schedule-d`
- **Audit date:** 2026-12-02
- **Kept findings:** 2 Class 1 / 0 Class 2 / 4 Class 3 / 1 Class 4 (7 total)
- **Worked examples in the instructions:** 0

## Class 1: the texts agree and the engine does something else or less

**8995-a-schedule-d-F1** (high confidence). Stated qualified payments are silently ignored when Schedule F cooperative distributions are zero or absent.

- Text, `usc-26-2025::sec::s199a::b-7`: "In the case of any qualified trade or business of a patron of a specified agricultural or horticultural cooperative, the amount determined under paragraph (2) with respect to such trade or business shall be reduced by the lesser of—"
- Text, `cfr-26-2025::sec::s1.199a-7::f-1`: "A patron of a Specified Cooperative that receives a qualified payment must reduce its section 199A(a) deduction as provided in § 1.199A-1(e)(7)."
- Text, `irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b20`: "If you received qualified payments reported to you on Form 1099-PATR from a specified agricultural or horticultural cooperative, you're required to reduce your QBI by the patron reduction."
- Engine: In engine/src/federal/qbi/farms.ts:20-24, isPatron(farm) checks (farm.cooperativeDistributions ?? 0) > 0, and qualifiedPaymentsOf(farm) returns isPatron(farm) ? farm.cooperativeQualifiedPayments : 0. hasCooperativePatronFarm also checks only isPatron. Neither farm validation (engine/src/facts/kinds/farm.ts:286-305) nor farmIncomeGap (engine/src/federal/schedule-f/lines.ts:38-55) flags a farm that states cooperativeQualifiedPayments > 0 while cooperativeDistributions is zero or omitted. The engine silently treats those stated qualified payments as $0, skips Schedule D, routes below-threshold returns to Form 8995, and applies no patron reduction.
- Effect: A single farmer below the threshold with $50,000 farm QBI, $50,000 in cooperativeQualifiedPayments (reported under productSales instead of cooperativeDistributions), $20,000 QBI allocable to qualified payments, and $10,000 W-2 wages allocable to qualified payments receives a $10,000 QBI deduction on Form 8995 with $0 patron reduction instead of $8,200 on Form 8995-A after a $1,800 patron reduction — overstating the QBI deduction by $1,800.
- Who meets this: rare
- Code: `engine/src/federal/qbi/farms.ts:24`
- Note from the check: Confirmed in engine/src/federal/qbi/farms.ts:20-24, 34-36, 83-87 and engine/src/federal/schedule-f/lines.ts:38-55; omitting or zeroing cooperativeDistributions also silently zeroes cooperativeSection199AgDeduction on line 126-129 of farms.ts.

**8995-a-schedule-d-F2** (high confidence). Schedule D line 4 does not cap stated allocable W-2 wages at Form 8995-A line 4 or zero them when Form 8995-A line 2 is zero.

- Text, `irs-8995a-inst-2025::sec::line-4-2::b01`: "Enter the portion of W-2 wages from Form 8995-A, line 4, that are allocable to the qualified payments."
- Text, `irs-8995a-inst-2025::sec::line-4-3::b01`: "Enter your W-2 wages from the trade, business, or aggregation. Note: If the QBI on line 2, for the trade, business, or aggregation, is zero, then the amount reported on line 4, for that trade or business, must also be zero."
- Engine: In engine/src/federal/8995-a-schedule-d/bindings.ts:59-60, line 4 outputs stated(columnBusiness(form, info, column)?.w2WagesAllocableToQualifiedPayments) directly without capping it at Form 8995-A line 4 (or w2WagesPaid), without reporting an inconsistency when w2WagesAllocableToQualifiedPayments exceeds w2WagesPaid, and without zeroing line 4 when Form 8995-A line 2 is zero or less (even though Form 8995-A line 4 is zeroed in engine/src/federal/8995-a/bindings.ts:188).
- Effect: If a farmer above the threshold reports total farm W-2 wages (w2WagesPaid) of $4,000 (Form 8995-A line 4 = $4,000), qbiAllocableToQualifiedPayments of $50,000 (line 3 = $4,500), and w2WagesAllocableToQualifiedPayments of $10,000, the engine enters $10,000 on Schedule D line 4 (line 5 = $5,000, line 6 = $4,500) instead of capping at Form 8995-A line 4 ($4,000, line 5 = $2,000, line 6 = $2,000), overstating the patron reduction and cutting the QBI deduction by $2,500. (When Form 8995-A line 2 is zero, Form 8995-A line 15 is floored at $0 regardless, so no final dollars change in that subcase.)
- Who meets this: rare
- Code: `engine/src/federal/8995-a-schedule-d/bindings.ts:59`
- Note from the check: The dollar-affecting defect is accepting w2WagesAllocableToQualifiedPayments > w2WagesPaid (Form 8995-A line 4) on the same farm fact without capping Schedule D line 4 or flagging a FARM_GAPS.parts contradiction; the Form 8995-A line 2 = 0 subcase changes no final dollars because line 15 floors at $0.

## Class 3: a text is unclear, in error, or not in the library

**8995-a-schedule-d-F4** (high confidence). Form 8995-A general instructions say to reduce QBI rather than the 20% QBI component by the patron reduction.

- Text, `irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b01`: "Also, if you're a patron of an agricultural or horticultural cooperative, you must reduce your cooperative QBI by the lesser of:"
- Text, `irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b20`: "you're required to reduce your QBI by the patron reduction."
- Text, `irs-8995a-schd-face-2025::sec::face-page-1::b01`: "Enter this amount on Form 8995-A, line 14, for the corresponding trade, business, or aggregation"
- Text, `usc-26-2025::sec::s199a::b-7`: "In the case of any qualified trade or business of a patron of a specified agricultural or horticultural cooperative, the amount determined under paragraph (2) with respect to such trade or business shall be reduced by the lesser of—"
- Text, `cfr-26-2025::sec::s1.199a-1::e-7`: "the amount of section 199A deduction determined under paragraph (c) or (d) of this section with respect to such trade or business must be reduced by the lesser of:"
- Engine: Follows IRC § 199A(b)(7), 26 CFR § 1.199A-1(e)(7), the Schedule D form face, and the Form 8995-A line 14 instructions: carries Schedule D line 6 to Form 8995-A line 14 (engine/src/federal/8995-a/schedules.ts:52-63) and subtracts it from the 20% QBI component on line 13 to compute line 15 (engine/src/federal/8995-a/bindings.ts:244), rather than reducing QBI on line 2.
- Effect: On $100,000 of cooperative QBI (with at least $18,000 of allocable W-2 wages), the patron reduction is $9,000. Reducing the 20% QBI component ($20,000) leaves $11,000 (engine, statute, regulation, form face), whereas following determining-your-qbi-deduction::b01 and b20 literally to reduce QBI itself to $91,000 would leave an $18,200 deduction — a $7,200 difference.
- Who meets this: common
- Code: `engine/src/federal/8995-a/schedules.ts:52`
- Note from the check: Reclassified from Class 2 to Class 3: erroneous shorthand in the Form 8995-A overview instructions (determining-your-qbi-deduction::b01, ::b20) saying to reduce QBI rather than the 20% QBI component, contradicted by the same instructions' line 14-15 rules, both form faces, IRC § 199A(b)(7), and 26 CFR § 1.199A-1(e)(7); engine follows the form, statute, and regulation.

**8995-a-schedule-d-F7** (high confidence). Statute and regulation are silent on a zero floor when the patron reduction exceeds Form 8995-A line 13.

- Text, `irs-8995a-inst-2025::sec::line-15::b01`: "Subtract the patron reduction on line 14 from the amount on line 13. If zero or less, enter zero."
- Text, `usc-26-2025::sec::s199a::b-7`: "the amount determined under paragraph (2) with respect to such trade or business shall be reduced by the lesser of—"
- Text, `cfr-26-2025::sec::s1.199a-1::e-7`: "the amount of section 199A deduction determined under paragraph (c) or (d) of this section with respect to such trade or business must be reduced by the lesser of:"
- Engine: In engine/src/federal/8995-a/bindings.ts:244, Form 8995-A line 15 computes atLeast(0, line13Value - (reduction === "none" ? 0 : reduction)), following the Form 8995-A line 15 instructions' zero floor so an excess patron reduction does not go negative and offset another trade or business on line 16.
- Effect: A taxpayer with Farm A having $10,000 QBI allocable to qualified payments (patron reduction $900) and an $8,000 non-cooperative loss inside Farm A (net QBI $2,000; Form 8995-A line 13 = $400) plus Business B with line 15 = $5,000 gets a $5,000 combined QBI component under the engine and line 15 instructions, versus $4,500 ($500 less) under a literal uncapped reduction of § 199A(b)(7) netting -$500 against Business B.
- Who meets this: rare
- Code: `engine/src/federal/8995-a/bindings.ts:244`

**8995-a-schedule-d-F8** (high confidence). Schedule D line 2 instructions omit the statutory QPAI-attributable condition in defining qualified payments.

- Text, `irs-8995a-inst-2025::sec::line-2-2::b01`: "Qualified payments include patronage dividends and per-unit retains allocations."
- Text, `usc-26-2025::sec::s199a::g-2-E`: "(E) Qualified payment.—For purposes of this section, the term "qualified payment" means, with respect to any eligible taxpayer, any amount which— (i) is described in paragraph (1) or (3) of section 1385(a), (ii) is received by such taxpayer from a specified agricultural or horticultural cooperative,"
- Text, `cfr-26-2025::sec::s1.199a-8::d-2-ii`: "(ii) Qualified payment means any amount of a patronage dividend or per-unit retain allocation, as described in section 1385(a)(1) or (3) received by a patron from a Specified Cooperative that is attributable to the portion of the Specified Cooperative's QPAI, for which the cooperative is allowed"
- Text, `cfr-26-2025::sec::s1.199a-7::f-3`: "A Specified Cooperative must report the amount of the qualified payments made to the eligible taxpayer, as defined in section 199A(g)(2)(D), on an attachment to or on the Form 1099-PATR (or any successor form) issued by the Cooperative to the patron"
- Engine: In engine/src/federal/qbi/farms.ts:20-24, 83-87 and engine/src/federal/8995-a-schedule-d/bindings.ts:55-56, the engine tracks Form 1099-PATR box 7 (cooperativeQualifiedPayments) separately from total cooperative distributions (cooperativeDistributions) to trigger Schedule D, and accepts stated qbiAllocableToQualifiedPayments on line 2 (relying on the cooperative's box 7 reporting under 26 CFR § 1.199A-7(f)(3)).
- Effect: Treating all $160,000 of patronage dividends and per-unit retain allocations as qualified payments under line-2-2::b01 literally when only $150,000 is attributable to the cooperative's QPAI (as in 26 CFR § 1.199A-7(g)(3) Example 3) adds $10,000 to allocable QBI and increases the 9% patron reduction by $900 (assuming sufficient allocable W-2 wages).
- Who meets this: rare
- Code: `engine/src/federal/8995-a-schedule-d/bindings.ts:55`

**8995-a-schedule-d-F9** (high confidence). Form 8995-A instructions give contradictory ordering rules for completing Schedule D relative to Part I, Part II, and Schedule A.

- Text, `irs-8995a-inst-2025::sec::specific-instructions::b01`: "You may need to complete Schedule A, B, C, and/or D, as applicable, prior to starting Part I of the form."
- Text, `irs-8995a-inst-2025::sec::schedule-a-form-8995-a-specified-service::b01`: "Otherwise, complete Schedule D (Form 8995-A) before beginning Schedule A."
- Text, `irs-8995a-inst-2025::sec::part-i-trade-business-and-aggregation::b01`: "Before you begin completing Part I, determine if you need to complete Schedule A, B, or C by answering the following questions."
- Text, `irs-8995a-inst-2025::sec::line-4-2::b01`: "Enter the portion of W-2 wages from Form 8995-A, line 4, that are allocable to the qualified payments."
- Text, `cfr-26-2025::sec::s1.199a-1::d-2-i`: "If the individual's taxable income is within the phase-in range, then only the applicable percentage of QBI, W-2 wages, and UBIA of qualified property for each SSTB is taken into account for all purposes of determining the individual's section 199A deduction"
- Text, `cfr-26-2025::sec::s1.199a-1::e-7`: "the amount of section 199A deduction determined under paragraph (c) or (d) of this section with respect to such trade or business must be reduced by the lesser of:"
- Engine: In engine/src/federal/8995-a-schedule-d/lines.ts:49 and engine/src/federal/8995-a/schedules.ts:52, the engine derives Schedule D's columns from Form 8995-A Part I (partIBusinesses), reads stated lines 2 and 4 directly without reading Form 8995-A line 4, and applies Schedule D line 6 at Form 8995-A line 14 (after Part I, Schedule A, and Part II lines 2–13), matching 26 CFR § 1.199A-1(d)(2)(i) and (e)(7).
- Effect: no dollars
- Who meets this: common
- Code: `engine/src/federal/8995-a-schedule-d/lines.ts:49`
- Note from the check: Overlaps partially with 8995-a-F24 on the misplaced Schedule A sentence, but adds the distinct circular Schedule D ordering conflict across specific-instructions::b01, part-i-trade-business-and-aggregation::b01 (omitting Schedule D), and Schedule D line-4-2::b01 (requiring Form 8995-A Part II line 4).

## Class 4: a possible loophole

**8995-a-schedule-d-F12** (high confidence). Unchecked stated Schedule D lines 2 and 4 allocations allow a patron to understate allocable QBI or W-2 wages to $0 and eliminate the patron reduction.

- Text, `cfr-26-2025::sec::s1.199a-7::f-2-i`: "the patron must allocate the income or gain and related deductions, losses and W-2 wages using a reasonable method based on all the facts and circumstances for purposes of calculating the reduction in § 1.199A-1(e)(7)."
- Text, `cfr-26-2025::sec::s1.199a-7::f-2-ii`: "A patron with taxable income under the threshold amount set forth in section 199A(e)(2) is eligible to use the safe harbor set forth in this paragraph (f)(2)(ii) to apportion its deductions, losses and W-2 wages"
- Text, `irs-8995a-inst-2025::sec::line-2-2::b01`: "Input the QBI for the trade or business as properly allocable to qualified payments received from the cooperative."
- Text, `irs-8995a-inst-2025::sec::line-4-2::b01`: "Enter the portion of W-2 wages from Form 8995-A, line 4, that are allocable to the qualified payments."
- Engine: In engine/src/federal/8995-a-schedule-d/bindings.ts:55-60, lines 2 and 4 accept stated qbiAllocableToQualifiedPayments and w2WagesAllocableToQualifiedPayments without enforcing any allocation method, without checking whether 100% of farm gross income is qualified payments, and without cross-checking line 2 against farm QBI (Form 8995-A line 2) or line 4 against w2WagesPaid or Schedule F expenses.laborHired.
- Effect: A farmer whose entire $100,000 gross receipts are qualified payments (productSales = $0, cooperativeDistributions = $100,000, cooperativeQualifiedPayments = $100,000), with $50,000 farm QBI and $40,000 W-2 wages, should have a $4,500 patron reduction (9% of $50,000); stating qbiAllocableToQualifiedPayments = $0 or w2WagesAllocableToQualifiedPayments = $0 passes unchecked, drops the patron reduction to $0, and inflates the QBI deduction by $4,500.
- Who meets this: common
- Code: `engine/src/federal/8995-a-schedule-d/bindings.ts:55`

## Candidates the check rejected

- **8995-a-schedule-d-F3**: All taxable cooperative distributions on Schedule F line 3b are automatically included in farm QBI without verifying Form 1099-PATR qualified-item or SSTB reporting. Rejected: Exact duplicate of 8995-a-F11 (same farmQbiBusiness bug in engine/src/federal/qbi/farms.ts:104-118 including all Schedule F line 3b taxable cooperative distributions in Form 8995-A line 2 QBI and hardcoding specifiedService: false without verifying Form 1099-PATR qualified-item or SSTB reporting).
- **8995-a-schedule-d-F5**: Instructions restrict SSTB patronage dividends to taxable income strictly below the threshold, omitting at-threshold and phase-in inclusion. Rejected: Exact duplicate of 8995-a-F12 (same disagreement between irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b20 and IRC § 199A(d)(3) / 26 CFR § 1.199A-7(c)(2)(iii) on Form 1099-PATR SSTB patronage payments at the threshold and in the phase-in range).
- **8995-a-schedule-d-F6**: Schedule D instructions cite section 199A(g)(3) instead of section 199A(g)(4) for the definition of a specified cooperative. Rejected: Exact duplicate of 8995-a-F25 (same wrong statutory cross-reference 'section 199A(g)(3)' instead of 'section 199A(g)(4)' in irs-8995a-inst-2025::sec::schedule-d-form-8995-a-special-rules-for::b01).
- **8995-a-schedule-d-F10**: Codified 2025 USC text prints a $75,000 ($150,000 MFJ) phase-in range without its post-2025 effective-date statutory note, differing from the 2025 instructions and CFR $50,000 ($100,000 MFJ) range. Rejected: Exact duplicate of 8995-F4 (same post-2025 effective-date statutory library limit for the $75,000/$150,000 phase-in range in codified usc-26-2025::sec::s199a vs. $50,000/$100,000 in 2025 instructions, 26 CFR § 1.199A-1(b)(4), and QBI_LIMITS in engine/src/federal/qbi/lines.ts:17).
- **8995-a-schedule-d-F11**: Schedule A instructions misprint the 2025 married filing jointly QBI threshold as "$394.600" instead of "$394,600". Rejected: Exact duplicate of 8995-a-F24 (same '$394.600' typo in irs-8995a-inst-2025::sec::schedule-a-form-8995-a-specified-service::b01).
