# Form 8995-A-SCHEDULE-B — Law Audit Findings

Back to [findings index](../findings.md) | [tracking](../tracking.md)

- **Form folder:** `8995-a-schedule-b`
- **Audit date:** 2026-12-02
- **Kept findings:** 5 Class 1 / 2 Class 2 / 1 Class 3 / 0 Class 4 (8 total)
- **Worked examples in the instructions:** 0

## Class 1: the texts agree and the engine does something else or less

**8995-a-schedule-b-F1** (high confidence). Schedule B does not file when an aggregating taxpayer files Form 8995 at or below the threshold.

- Text, `irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b14`: "Schedule B (Form 8995-A) must be completed each year to show your trade or business aggregation(s) and must include any aggregation of an RPE in which you hold a direct or indirect interest. Failure to disclose such aggregated trades or businesses may cause them to be disaggregated."
- Text, `irs-8995-inst-2025::sec::specific-instructions::b01`: "Note: If you aggregated trades or businesses, you must attach Schedule B (Form 8995-A) or similar schedule."
- Text, `cfr-26-2025::sec::s1.199a-4::c-2`: "(i) Required annual disclosure. For each taxable year, individuals must attach a statement to their returns identifying each trade or business aggregated under paragraph (b)(1) of this section."
- Text, `cfr-26-2025::sec::s1.199a-4::c-2`: "(ii) Failure to disclose. If an individual fails to attach the statement required in paragraph (c)(2)(i) of this section, the Commissioner may disaggregate the individual's trades or businesses."
- Engine: resolve8995AScheduleBInfo sets mustFile["form-8995-a-schedule-b"] to keys.length > 0 && form8995A === true, so whenever Form 8995 applies (taxable income at or below $197,300 / $394,600 MFJ and no cooperative patron farm), Schedule B is not filed even if qbi_aggregation facts are stated.
- Effect: No dollars in 2025 (W-2/UBIA limits do not apply at or below the threshold), but omitting the mandatory annual disclosure statement on a Form 8995 return exposes an existing aggregation to IRS disaggregation and a 3-year re-aggregation bar under 26 CFR § 1.199A-4(c)(2)(ii).
- Who meets this: rare
- Code: `engine/src/federal/8995-a-schedule-b/resolveInfo.ts:29`

**8995-a-schedule-b-F2** (high confidence). Line 1 prints hardcoded 50% common-ownership and Reg. § 1.199A-4 text even when aggregation eligibility fails.

- Text, `irs-8995a-schb-face-2025::sec::face-page-1::b01`: "1 Provide a description of the aggregated trade or business and an explanation of the factors met that allow the aggregation in accordance with Regulations section 1.199A-4."
- Text, `irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b13`: "1. You or a group of persons directly or indirectly own 50% or more of each trade or business for a majority of the tax year, including the last day of the tax year"
- Text, `irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b13`: "and all trades or businesses use the same tax year end."
- Text, `irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b13`: "2. None of the trades or businesses are an SSTB."
- Text, `irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b13`: "3. The trades or businesses meet at least two of the following factors. a. They provide products, property, or services that are the same or that are customarily offered together. b. They share facilities or share significant centralized business elements"
- Engine: line1 (bindings.ts:114-117) calls line1Text(aggregation) without calling rowValue or aggregationProblem, and line1Text (lines.ts:40-47) unconditionally appends "The same person or group owns 50% or more of each business for a majority of the year, including the last day, and all use the same tax year." When commonOwnership is false, fewer than 2 distinct factors are stated, or a member is an SSTB, Lines 3–4 return unsupported(...) while Line 1 still prints this false ownership/tax-year representation and partial or empty factors text.
- Effect: no dollars (Lines 3 and 4 return unsupported(...), but Line 1 prints a false factual statement of 50%+ common ownership, same tax year end, and Reg. § 1.199A-4 qualification on the return).
- Who meets this: rare
- Code: `engine/src/federal/8995-a-schedule-b/bindings.ts:114`

**8995-a-schedule-b-F3** (high confidence). Duplicate businessKeys pass the two-business minimum and double-count QBI, W-2 wages, and UBIA on Lines 3 and 4.

- Text, `irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b13`: "each trade or business is a separate trade or business for purposes of applying the W-2 wage limitation or UBIA of qualified property limitation, discussed later. However, you may choose to aggregate multiple trades or businesses into a single trade or business for purposes of applying"
- Text, `cfr-26-2025::sec::s1.199a-2::b-5`: "(5) Non-duplication rule. Amounts that are treated as W-2 wages for a taxable year under any method cannot be treated as W-2 wages of any other taxable year. Also, an amount cannot be treated as W-2 wages by more than one trade or business (or aggregated trade or business)."
- Engine: aggregationProblem (lines.ts:79-83) checks keys.length < 2 without deduplicating aggregation.businessKeys (unlike new Set(aggregation.factors).size < 2 at line 87), and aggregationMembers (lines.ts:100-107) emits one Line 3 row per entry in businessKeys. Repeating the same business key twice passes the 2-business check and sums that business's QBI, W-2 wages, and UBIA twice into Line 4.
- Effect: If one business with $100,000 QBI, $50,000 W-2 wages, and $200,000 UBIA is listed twice in businessKeys, Line 3 prints it in rows A and B and Line 4 reports $200,000 QBI, $100,000 W-2 wages, and $400,000 UBIA—doubling all three Line 4 totals.
- Who meets this: rare
- Code: `engine/src/federal/8995-a-schedule-b/lines.ts:83`

**8995-a-schedule-b-F5** (high confidence). Line 3(c) ignores Schedule 1 line 16 self-employed retirement plan deductions for partnership K-1 businesses.

- Text, `irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b15`: "This includes, but isn't limited to, unreimbursed partnership expenses, business interest expense, deductible part of self-employment tax, self-employment health insurance deduction, and contributions to qualified retirement plans."
- Text, `cfr-26-2025::sec::s1.199a-3::b-1-vi`: "deductions such as the deductible portion of the tax on self-employment income under section 164(f), the self-employed health insurance deduction under section 162(l), and the deduction for contributions to qualified retirement plans under section 404 are considered attributable to a"
- Engine: qbiBusinesses (qbi/resolveInfo.ts:309-337) counts activities = onReturn.length + farms.length (Schedule C and F only) when subtracting ADJUSTMENT_KEYS.selfEmployedPlanDeduction (Schedule 1 line 16) or setting PLAN_DEDUCTION_GAP, and qbiPassThroughs (lines 240-262) ignores planDeduction entirely. Partnership K-1s aggregated with no Schedule C/F business neither subtract Schedule 1 line 16 nor report an unsupported gap.
- Effect: A partner aggregating two partnership K-1s ($200,000 and $150,000 QBI) who deducts $30,000 of SEP-IRA contributions on Schedule 1 line 16 gets Schedule B Line 4(c) of $350,000 instead of $320,000—overstating aggregated QBI by $30,000 ($6,000 excess QBI deduction at 20%).
- Who meets this: common
- Code: `engine/src/federal/qbi/resolveInfo.ts:309`
- Note from the check: Shared engine/src/federal/qbi/resolveInfo.ts:309-337 bug not previously recorded on Form 8995 or Form 8995-A: affects partnership K-1s both alone (0 Schedule C/F businesses) and alongside a single Schedule C/F business (where activities === 1 attributes 100% of Schedule 1 line 16 to the Schedule C/F business with no PLAN_DEDUCTION_GAP).

**8995-a-schedule-b-F6** (high confidence). Schedule C (Form 8995-A) has no aggregation guard and nets individual aggregated businesses before Schedule B totals.

- Text, `irs-8995a-schb-face-2025::sec::face-page-1::b02`: "4 Totals. Total columns (c), (d), and (e). Enter the total amounts on Schedule C (Form 8995-A) or on Form 8995-A, Part II, for the corresponding aggregation, as appropriate. See instructions"
- Text, `cfr-26-2025::sec::s1.199a-1::d-2-ii`: "the individual must combine the QBI, W-2 wages, and UBIA of qualified property of each trade or business within an aggregated trade or business prior to applying the netting and carryover rules described in paragraph (d)(2)(iii) of this section"
- Engine: While Form 8995-A guards aggregated businesses with unsupported(AGGREGATION_GAP) (8995-a/bindings.ts:158, 251), Schedule C (Form 8995-A) (8995-a-schedule-c/resolveInfo.ts:28-64 and bindings.ts:74-126) never checks isAggregated or qbiAggregations. It triggers Schedule C whenever any individual aggregated member has a loss (even if the aggregation's net Line 4(c) QBI is positive), nets individual members separately, and feeds the wrong netted column (c) amount into any unaggregated business's Form 8995-A line 2 (8995-a/bindings.ts:163-165).
- Effect: If Aggregation 1 combines K-1 A (+$200,000 QBI) and K-1 B (-$50,000 QBI) for +$150,000 net QBI alongside unaggregated Business C (+$100,000 QBI), no loss netting applies and Business C keeps $100,000 QBI; the engine instead files Schedule C, allocates $16,667 of K-1 B's loss against Business C, and reduces Business C's Form 8995-A line 2 QBI to $83,333 ($16,667 too low; $3,333 less QBI deduction at 20%).
- Who meets this: common
- Code: `engine/src/federal/8995-a-schedule-c/bindings.ts:79`

## Class 2: two texts disagree and the engine follows one

**8995-a-schedule-b-F8** (high confidence). Instructions say patron reduction reduces QBI rather than the 20% QBI deduction; engine follows statute and regulation.

- Text, `irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b01`: "Also, if you're a patron of an agricultural or horticultural cooperative, you must reduce your cooperative QBI by the lesser of:"
- Text, `irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b20`: "If you received qualified payments reported to you on Form 1099-PATR from a specified agricultural or horticultural cooperative, you're required to reduce your QBI by the patron reduction."
- Text, `usc-26-2025::sec::s199a::b-7`: "the amount determined under paragraph (2) with respect to such trade or business shall be reduced by the lesser of— (A) 9 percent of so much of the qualified business income with respect to such trade or business as is properly allocable to qualified payments received from such"
- Text, `cfr-26-2025::sec::s1.199a-1::e-7`: "the amount of section 199A deduction determined under paragraph (c) or (d) of this section with respect to such trade or business must be reduced by the lesser of: (i) Nine percent of the QBI with respect to such trade or business as is properly allocable to qualified payments received"
- Engine: farmQbiBusiness (qbi/farms.ts:100-131) leaves a patron farm's QBI unreduced for Schedule B line 3(c) and Form 8995-A line 2, instead subtracting Schedule D's patron reduction from the 20% deductible amount on Form 8995-A line 14 (8995-a/bindings.ts:231-245), following IRC § 199A(b)(7) and Treas. Reg. § 1.199A-1(e)(7).
- Effect: On $100,000 of QBI allocable to qualified payments (with sufficient W-2 wages), following statute and regulation (as the engine does) keeps Line 3(c) at $100,000 and yields a $20,000 − $9,000 = $11,000 QBI deduction, whereas literally reducing QBI per instructions b01/b20 would report $91,000 on Line 3(c) and yield 20% × $91,000 = $18,200 ($7,200 higher deduction).
- Who meets this: rare
- Code: `engine/src/federal/qbi/farms.ts:104`
- Note from the check: Form 8995-A Part II line 14 and Schedule D also agree with IRC § 199A(b)(7) and Treas. Reg. §§ 1.199A-1(e)(7), 1.199A-7(f)(1) in reducing the 20% QBI deduction rather than QBI, contradicting the overview prose in irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b01 and ::b20.

**8995-a-schedule-b-F14** (high confidence). Schedule B line 4 instructions omit unaggregated business losses.

- Text, `irs-8995a-inst-2025::sec::line-4::b01`: "If none of your aggregations have a qualified business loss in the current year and you don't have a qualified business loss carryforward from prior years, enter the total amounts on the appropriate lines of Form 8995-A, Part II."
- Text, `irs-8995a-inst-2025::sec::schedule-c-form-8995-a-loss-netting-and::b01`: "If any of your trades, businesses, or aggregations have a qualified business loss for the current year or you have a qualified business net loss carryforward from prior years, you must complete Schedule C (Form 8995-A) before starting Form 8995-A, Part I."
- Text, `cfr-26-2025::sec::s1.199a-1::d-2-iii-A`: "If an individual's QBI from at least one trade or business (including an aggregated trade or business) is less than zero, the individual must offset the QBI attributable to each trade or business (or aggregated trade or business) that produced net positive QBI"
- Text, `cfr-26-2025::sec::s1.199a-4::d-4-ii`: "The loss from PRS2 will be netted against the aggregate profits of PRS1, PRS3, and PRS4 pursuant to § 1.199A-1(d)(2)(iii)."
- Engine: resolve8995AScheduleCInfo (engine/src/federal/8995-a-schedule-c/resolveInfo.ts:28-64) follows the Schedule C instructions and Treas. Reg. §§ 1.199A-1(d)(2)(iii)(A) and 1.199A-4(d)(4) Example 4 by requiring Schedule C whenever any trade or business (including an unaggregated business) has a current-year loss, rather than following Schedule B line 4's narrower wording (Form 8995-A line 2 guards aggregated businesses with AGGREGATION_GAP).
- Effect: If Aggregation 1 has $100,000 QBI and a separate unaggregated business has a -$40,000 loss (no prior-year carryforward), following Schedule B line 4 literally enters $100,000 directly on Form 8995-A Part II (20% = $20,000), whereas Schedule C instructions and Treas. Reg. §§ 1.199A-1(d)(2)(iii)(A) and 1.199A-4(d)(4) Example 4 net on Schedule C first so Part II line 2 receives $60,000 (20% = $12,000, an $8,000 QBI deduction difference).
- Who meets this: common
- Code: `engine/src/federal/8995-a-schedule-c/resolveInfo.ts:28`
- Note from the check: Engine triggers Schedule C on unaggregated business losses per Schedule C instructions and Treas. Reg. §§ 1.199A-1(d)(2)(iii)(A) and 1.199A-4(d)(4) Example 4 rather than Schedule B line 4's narrower wording; see 8995-a-schedule-b-F6 for Schedule C's separate failure to aggregate or guard Schedule B members.

## Class 3: a text is unclear, in error, or not in the library

**8995-a-schedule-b-F13** (high confidence). QBI Flow Chart Step 11 omits capital guaranteed-payment exception.

- Text, `irs-8995a-inst-2025::sec::prior-year-suspended-losses-allowed-in-2019::b01`: "11. Is the item an amount received for reasonable compensation from an S corporation, an amount received as a guaranteed payment, a payment received for services other than in a capacity as a partner under section 707(a)"
- Text, `usc-26-2025::sec::s199a::c-4`: "Qualified business income shall not include— (A) reasonable compensation paid to the taxpayer by any qualified trade or business of the taxpayer for services rendered with respect to the trade or business, (B) any guaranteed payment described in section 707(c) paid to a partner for services rendered"
- Text, `cfr-26-2025::sec::s1.199a-3::b-1-ii`: "Income attributable to a guaranteed payment for the use of capital is not considered to be attributable to a trade or business, and thus is not taken into account for purposes of computing QBI except to the extent properly allocable to a trade or business of the recipient."
- Engine: Partnership K-1 guaranteed payments (boxes 4a, 4b, and 4c, including guaranteed_payment_capital) route exclusively to schedule_e_part_ii (engine/src/federal/passThrough/routing.ts:122-126); qbi/resolveInfo.ts:240-262 reads K-1 QBI solely from section199A.qualifiedBusinessIncome and never adds box 4b or asks whether a capital guaranteed payment is allocable to a trade or business of the recipient.
- Effect: A partner receiving a $50,000 box 4b guaranteed payment for the use of capital properly allocable to a trade or business of the recipient: reading Flow Chart Step 11 literally (or omitting it from the K-1 section 199A statement) excludes $50,000 from QBI (up to $10,000 lower QBI deduction at 20%), whereas Treas. Reg. § 1.199A-3(b)(1)(ii) includes it.
- Who meets this: rare
- Code: `engine/src/federal/passThrough/routing.ts:124`

## Candidates the check rejected

- **8995-a-schedule-b-F4**: Line 3(c) silently stays blank for 2+ Schedule C/F businesses or spouse businesses when Schedule SE is filed. Rejected: Exact duplicate of 8995-F1 (same selfEmploymentDeduction bug in shared engine/src/federal/qbi/lines.ts:87-99 returning undefined with no unsupported guard or missingInputs entry for 2+ Schedule C/F businesses or a spouse's business when Schedule SE files, and same inaccurate comment at lines.ts:85; also rejected on Form 8995-A as 8995-a-F8).
- **8995-a-schedule-b-F7**: Schedule F taxable cooperative patronage dividends included in Line 3(c) QBI without verifying cooperative qualified-item or SSTB reporting. Rejected: Exact duplicate of 8995-a-F11 (and its parenthetical SSTB threshold/phase-in conflict duplicates 8995-a-F12): same farmQbiBusiness helper in shared engine/src/federal/qbi/farms.ts:104-118 including 100% of taxable Schedule F cooperative distributions in QBI without verifying Form 1099-PATR qualified-item or SSTB reporting.
- **8995-a-schedule-b-F9**: Instructions exclude IRC § 224 amounts from W-2 wages with no statutory or regulatory authority. Rejected: Exact duplicate of 8995-a-F13 (same irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b21 exclusion of IRC § 224 tip deductions from W-2 wages conflicting with IRC § 199A(b)(4); engine reads taxpayer-stated w2WagesPaid / K-1 w2Wages directly).
- **8995-a-schedule-b-F10**: Instructions omit 'in a specified service field' from SSTB de minimis rule 2 (gross receipts over $25 million). Rejected: Exact duplicate of 8995-a-F7 (same omission of 'in a specified service field' from SSTB de minimis rule 2 in irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b12 vs. 26 CFR § 1.199A-5(c)(1)(ii); engine relies on stated specifiedService boolean).
- **8995-a-schedule-b-F11**: Deductible SE tax leaves line 3(c)/4(c) blank for multi-business or spouse Schedule C/F. Rejected: Exact duplicate of 8995-F1 and 8995-a-schedule-b-F4 (same selfEmploymentDeduction bug in shared engine/src/federal/qbi/lines.ts:87-99 leaving QBI blank for 2+ Schedule C/F businesses or a spouse's business when Schedule SE files).
- **8995-a-schedule-b-F12**: Schedule C ignores Schedule B aggregations unguarded, distorting unaggregated QBI. Rejected: Exact duplicate of 8995-a-schedule-b-F6 (same unguarded Schedule C (Form 8995-A) failure to read qbiAggregations or emit AGGREGATION_GAP, netting individual aggregated member businesses instead of Schedule B line 4 totals).
- **8995-a-schedule-b-F15**: Part I Question 3 asks whether a business had "QBI" instead of a loss. Rejected: Exact duplicate of 8995-a-F32 (same drafting error in irs-8995a-inst-2025::sec::part-i-trade-business-and-aggregation::b01 Question 3 asking whether any trade, business, or aggregation 'have QBI' instead of a qualified business loss).
