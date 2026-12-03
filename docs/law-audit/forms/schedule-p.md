# Schedule P (California) — Law Audit Findings

Back to [findings index](../findings.md) | [tracking](../tracking.md)

- **Form folder:** `schedule-p`
- **Audit date:** 2026-12-01
- **Kept findings:** 8 Class 1 / 5 Class 2 / 3 Class 3 / 0 Class 4 (16 total)
- **Worked examples in the instructions:** 1

## Class 1: the texts agree and the engine does something else or less

**schedule-p-F1** (high confidence). Schedule P (540) is not triggered by FTB 3506 (Section A1) and omits FTB 3506 from the more-than-two-credits count.

- Text, `ca-540-sched-p-inst-2025::sec::b-who-must-file::b01`: "Attach it to Form 540 only if any one of the following apply: • You owe AMT. • You have more than two credits. • You have credits that are reported in Part III, Section A1, Section A2, or Section C. See the Credit Table for a list of credits."
- Text, `ca-540-sched-p-inst-2025::sec::credit-table::b01`: "232 | Current Credits: Child and Dependent Care Expenses | Form: FTB 3506 | Offset Tax in Section: A1"
- Text, `ca-rtc-2025::sec::s17039::c-1`: "(c)(1) Notwithstanding any other provision of this part, no tax credit shall reduce the tax imposed under Section 17041 or 17048 plus the tax imposed under Section 17504 (relating to the separate tax on lump-sum distributions) below the tentative minimum tax, as defined by Section 17062, except the"
- Engine: resolveSchedulePInfo (resolveInfo.ts:54–101) triggers Schedule P for FTB 3507 (Section A1 line 4) and Section A2/C credits, but has no fallback trigger for FTB 3506 (Section A1 line 5, Child and Dependent Care Expenses Credit, code 232), and moreThanTwoCreditsFallback (creditCount.ts:36–74) omits FTB 3506 from the credit count. When Schedule P does not file, form-540/credits.ts:109 copies FTB 3506 line 12 directly onto Form 540 line 40 with no TMT limit.
- Effect: A married-filing-separately resident (living apart all year) taking the $5,706 standard deduction with $70,000 federal/CA AGI, 3 dependents ($1,578 exemption credits), $2,528 regular tax (Form 540 line 35 = $950), and a $516 FTB 3506 credit ($6,000 × 20% × 43%) has TMT of $572 (7% × ($70,000 − $61,830)), so Schedule P Part III line 5 limits the credit to $378 ($950 − $572). Because Schedule P does not file, Form 540 line 40 claims the full $516 and line 48 tax is $138 too low (reducing tax below TMT).
- Who meets this: common
- Code: `engine/src/state/ca/schedule-p/resolveInfo.ts:54`
- Note from the check: Verified in resolveInfo.ts:54-101, creditCount.ts:36-74, and 540/credits.ts:109: FTB 3506 (Section A1 line 5) neither triggers Schedule P nor counts toward the more-than-two-credits threshold, letting Form 540 line 40 reduce regular tax below TMT.

**schedule-p-F2** (high confidence). Schedule P (540) does not file for California-only itemizers or standard-deduction filers with California NOL deductions.

- Text, `ca-540-sched-p-inst-2025::sec::a-purpose::b01`: "Use Schedule P (540), Alternative Minimum Tax and Credit Limitations – Residents, to determine if: • You owe AMT. • Your credits must be reduced or eliminated entirely. Your credits may be limited even if you do not owe AMT, so be sure to complete Side 1 through Side 4 of Schedule P (540)."
- Text, `ca-540-sched-p-inst-2025::sec::b-who-must-file::b01`: "Attach it to Form 540 only if any one of the following apply: • You owe AMT."
- Text, `ca-rtc-2025::sec::s17062::a`: "(a) In addition to the other taxes imposed by this part, there is hereby imposed for each taxable year, a tax equal to the excess, if any, of: (1) The tentative minimum tax for the taxable year, over (2) The regular tax for the taxable year."
- Engine: resolveSchedulePInfo (resolveInfo.ts:51–65) triggers Schedule P for itemizers only when decisions.itemize_vs_standard === 'itemized' (the federal decision), missing taxpayers who take the federal standard deduction while itemizing for California via must_file_schedule_a = true and Schedule CA Part II (supported in schedule-ca/bindings.ts:367). It also has no trigger for regular California NOL deductions on Schedule CA Part I, Section B, lines 9b1–9b3 (FTB 3805V/3805Z/3807/3809), bypassing the AMT_NOL_NOT_FIGURED guard on line 21 for standard-deduction filers.
- Effect: A single filer with $200,000 AGI, $14,000 real estate taxes, and $74,000 CA investment advisory fees takes the $15,750 federal standard deduction (decisions.itemize_vs_standard = 'standard') but itemizes $84,000 ($14,000 + $70,000 net misc) for California: regular CA tax on $116,000 is $7,227 while TMT on $200,000 AMTI is $7,508, so Form 540 line 61 omits $281 of AMT. Likewise, a standard-deduction single filer with $1,500,000 wages and a $1,490,000 disaster loss carryover (FTB 3805V, Schedule CA line 9b1) owes at least $3,965 of AMT (90% AMT NOL cap leaves ≥$150,000 AMTI and ≥$4,008 TMT vs. $43 regular tax), but Schedule P does not file and Form 540 prints $0 AMT.
- Who meets this: common
- Code: `engine/src/state/ca/schedule-p/resolveInfo.ts:51`
- Note from the check: Verified in resolveInfo.ts:51-65, schedule-ca/bindings.ts:367, and schedule-ca/nolDeduction.ts: CA-only itemizers (must_file_schedule_a = true with federal standard deduction) and standard-deduction filers with CA NOL deductions (Schedule CA lines 9b1-9b3) do not trigger Schedule P, bypassing AMT and line 21's AMT_NOL_NOT_FIGURED guard.

**schedule-p-F3** (high confidence). Part III does not enforce the $5,000,000 aggregate business credit limitation across multiple credits or passive business credits.

- Text, `ca-540-sched-p-face-2025::sec::face-part-iii::b01`: "*If the taxpayer is subject to the business credit limitation, the total of the business credits in Part III, Sections A and B, column (b) cannot exceed $5,000,000. See instructions."
- Text, `ca-540-sched-p-inst-2025::sec::elective-tax-for-pte-and-credit-for-qualified-taxpayers::b03`: "Business Credit Limitation – For taxable years beginning on or after January 1, 2024, and before January 1, 2027, there is a $5,000,000 limitation on the application of business credits. The total of all business credits including the carryover of any credit for the taxable year may not reduce"
- Text, `ca-rtc-2025::sec::s17039.4::a`: "for each taxable year beginning on or after January 1, 2024, and before January 1, 2030, the total of all business credits otherwise allowable under any provision of Chapter 2 (commencing with Section 17041), including the carryover of any business credit under a former provision of that chapter,"
- Engine: Schedule P Part III (prisonLaborRow.ts:42, sectionA2.ts:207, sectionB2.ts:160) tracks no running aggregate $5,000,000 cap across Sections A and B. While some credit modules guard when Form 540 line 35 exceeds $5,000,000, FTB 3507 (3507/lines.ts:58), FTB 3541 (3541/creditUsed.ts:110), and FTB 3805Z (3805z/creditUsed.ts:56) only cap or guard their own individual credit at $5,000,000, and FTB 3801-CR (3801-cr/creditUsed.ts:105) has no $5,000,000 cap or guard at all for passive Research (code 183) or Orphan Drug (code 185) credits.
- Effect: A resident with $8,000,000 Form 540 line 35 tax, $1,000,000 TMT (Part III line 3 = $7,000,000), a $3,000,000 FTB 3507 credit (Section A1 line 4), and a $3,000,000 FTB 3541 film credit (Section A2 line 6 or Section B2 line 16) — or $3,000,000 FTB 3541 plus $3,000,000 FTB 3805Z — passes every single-form check and claims $6,000,000 in column (b), understating net tax by $1,000,000. Similarly, a $6,000,000 passive Research credit (code 183) on FTB 3801-CR alone reduces tax by $6,000,000 instead of $5,000,000 ($1,000,000 tax understatement).
- Who meets this: rare
- Code: `engine/src/state/ca/schedule-p/sectionB2.ts:160`
- Note from the check: Verified in prisonLaborRow.ts, sectionA2.ts, sectionB2.ts, 3507/lines.ts:58, 3541/creditUsed.ts:110, 3805z/creditUsed.ts:56, and 3801-cr/creditUsed.ts: no aggregate $5,000,000 business credit cap across Part III Sections A and B (also covers FTB 3870 refundable election omission in column (d) when that cap binds).

**schedule-p-F4** (high confidence). Part I, line 7 ignores 2024 AMT investment interest carryover when regular carryover is $0 and fails to remove AMT-disallowed miscellaneous investment expenses from net investment income.

- Text, `ca-540-sched-p-inst-2025::sec::line-7-investment-interest-expense-adjustment::b01`: "• When entering your 2024 disallowed investment interest expense on line 2, use your 2024 AMT disallowed investment interest expense. • When completing lines 4a through 4c, refigure your gross investment income, any net gain from the disposition of property held for investment, and any investment"
- Text, `usc-26-2025::sec::s56::b-1-B`: "(iii) in lieu of the exception under section 163(d)(3)(B)(i), the term "investment interest" shall not include any qualified housing interest (as defined in subsection (e)), and (iv) the adjustments of this section and sections 57 and 58 shall apply in determining net investment income under section"
- Text, `usc-26-2025::sec::s56::b-1-A`: "(A) In general.—No deduction shall be allowed— (i) for any miscellaneous itemized deduction (as defined in section 67(b)),"
- Engine: amtInvestmentInterestDeduction (bindings.ts:101–110) sets amtLine2 = regularLine2 > 0 ? info.caAmtDisallowedInterestCarryover : 0, silently discarding any stated 2024 AMT disallowed investment interest carryover whenever regular FTB 3526 line 2 is $0 (and resolveInfo.ts:112 never requests the AMT carryover when regular carryover is $0). It also copies regular form-3526.0.line.6_net_investment_income unchanged, failing to remove AMT-disallowed miscellaneous investment fees (Schedule CA Part II lines 21/25) that form-3526/bindings.ts:112–118 subtracted on regular FTB 3526 line 5 even though Schedule P line 5 disallows them for AMT.
- Effect: An itemizer with $6,000 regular FTB 3526 line 1, $0 regular line 2, $4,000 stated 2024 AMT carryover, and $10,000 net investment income should compute AMT line 8 = $10,000 and line 7 = −$4,000, but the engine forces amtLine2 = 0 and line 7 = $0 (overstating AMTI by $4,000 and TMT by $280). Likewise, an itemizer with $200,000 AGI, $14,000 CA investment fees (Schedule CA line 25 = $10,000), $15,000 gross investment income, and $12,000 investment interest paid has regular FTB 3526 line 5 = $10,000, line 6 = $5,000, line 8 = $5,000; AMT line 5 should be $0, line 6 = $15,000, line 8 = $12,000, and Schedule P line 7 = −$7,000, whereas the engine computes line 7 = $0 (overstating AMTI by $7,000 and TMT by $490).
- Who meets this: common
- Code: `engine/src/state/ca/schedule-p/bindings.ts:101`
- Note from the check: Verified in bindings.ts:101-110, resolveInfo.ts:112, and 3526/bindings.ts:112-118: discards any stated caAmtDisallowedInterestCarryover when regular FTB 3526 line 2 is $0 and copies regular FTB 3526 line 6 without removing AMT-disallowed Schedule CA line 21/25 miscellaneous investment fees. Distinct from federal 6251-F8.

**schedule-p-F5** (high confidence). Part I, line 14 silently treats an unsupported line 10 (same-year or partial-lot ISO sale) as $0 instead of propagating the gap.

- Text, `ca-540-sched-p-inst-2025::sec::line-9-adjusted-gain-or-loss::b02`: "For regular tax, no income is recognized when an ISO, as defined in IRC Section 422(b), is granted or exercised. However, this rule does not apply for AMT. Instead, you must generally include on line 10 the excess of: • The fair market value (FMV) of the stock acquired through the exercise of the"
- Text, `ca-540-sched-p-inst-2025::sec::line-9-adjusted-gain-or-loss::b03`: "Increase your AMT basis of any stock acquired through the exercise of an ISO by the amount of the AMT adjustment. If you acquired stock by exercising an ISO and you disposed of that stock in the same year, the tax treatment under regular tax and AMT is the same (no adjustment is required)."
- Text, `usc-26-2025::sec::s56::b-3`: "(3) Treatment of incentive stock options.—Section 421 shall not apply to the transfer of stock acquired pursuant to the exercise of an incentive stock option (as defined in section 422)."
- Engine: When Forms 3921 are on file and isoSharesHeldAtYearEnd is false (covering partial-lot sales where some exercised shares were sold and some held at year-end), 0.line.10_iso_cqso (bindings.ts:213–216) returns unsupported(ISO_SOLD_IN_YEAR_UNSUPPORTED). Because makeFormAccessor (defineForm.ts:143–146) returns undefined for unsupported fields and 0.line.14_total_adjustments_preferences (bindings.ts:234–256) calls sumOrBlank without checking info.isoSharesSoldInYear, line 14 silently treats line 10 as $0 whenever any other Part I line (such as line 1 standard deduction or line 3 property taxes) is numeric, allowing lines 14–26 and Form 540 line 61/64 to print a completed tax ignoring the held shares' ISO spread.
- Effect: A single filer taking the $5,706 standard deduction with $150,000 wages (regular tax $9,858) who exercises 1,000 ISO shares at a $125/share spread, sells 200 shares in 2025, and holds 800 shares at year-end ($100,000 held-share ISO spread) sets isoSharesHeldAtYearEnd = false: line 10 is unsupported, yet line 14 evaluates to $5,706 (treating line 10 as $0), AMTI is $150,000 instead of $250,000, TMT is $4,008 instead of $11,008, and Form 540 line 61 prints $0 instead of $1,150 AMT (or blocking on the gap).
- Who meets this: rare
- Code: `engine/src/state/ca/schedule-p/bindings.ts:234`
- Note from the check: Verified in isoSpread.ts:52-63, defineForm.ts:143-146, and bindings.ts:213-256: line 10 returns unsupported on isoSharesSoldInYear (including partial-lot sales), which makeFormAccessor maps to undefined and line 14's sumOrBlank silently treats as $0 whenever another Part I line is numeric.

**schedule-p-F6** (high confidence). Part III tax-balance lookups skip unsupported credit rows as $0, propagating overstated credit amounts to downstream lines and forms.

- Text, `ca-540-sched-p-inst-2025::sec::a-purpose::b01`: "Use Schedule P (540), Alternative Minimum Tax and Credit Limitations – Residents, to determine if: • You owe AMT. • Your credits must be reduced or eliminated entirely. Your credits may be limited even if you do not owe AMT, so be sure to complete Side 1 through Side 4 of Schedule P (540)."
- Text, `ca-540-sched-p-inst-2025::sec::to-complete-part-iii::b01`: "• If your credits are taken in more than one section, complete each section before going to the next section."
- Engine: Part III balance helpers — openingBalance (partIII.ts:32–34), balanceBeforeA2 (sectionA2.ts:99–105), lastTaxBalance for line 11 (bindings.ts:132–138, 392–410), and balanceBeforeLine20 (partIII.ts:126–132, called by line 21 at partIII.ts:177) — read prior column (c) entries through numberOrBlank, which maps unsupported fields to undefined and falls back to an earlier line's tax balance. Consequently, when an earlier credit row returns an unsupported gap (e.g., FTB 3507 disregarded SMLLC on line 4, or an FTB 3805Z/3541/3801-CR gap on Section B2 lines 16–18), downstream lines silently treat that credit as $0 and pass inflated credit-used figures to Form 540 line 40 (form-540/credits.ts:110) and FTB 3804-CR line 4 (3804-cr/creditUsed.ts:144).
- Effect: A resident with $10,000 Form 540 line 35 tax ($0 TMT, line 11 = $10,000), a $6,000 FTB 3805Z enterprise zone credit from a disregarded entity (lines 16–18 return unsupported), and a $10,000 PTE credit (FTB 3804-CR, line 21) has balanceBeforeLine20 skip lines 16–18 and return $10,000; Schedule P line 21 column (b) and FTB 3804-CR line 4 then print $10,000 claimed and $0 carryover instead of propagating the Section B2 gap, overstating the PTE credit claimed on FTB 3804-CR and understating its carryover by up to $6,000.
- Who meets this: rare
- Code: `engine/src/state/ca/schedule-p/partIII.ts:126`
- Note from the check: Verified in partIII.ts:32-34, 126-132, 177, sectionA2.ts:99-105, bindings.ts:132-138, 392-410, 540/credits.ts:110, and 3804-cr/creditUsed.ts:144: numberOrBlank skips unsupported prior credit rows as $0, propagating overstated credit-used and understated carryover figures to downstream Schedule P lines, Form 540 line 40, and FTB 3804-CR lines 4-5.

**schedule-p-F7** (high confidence). Stale comments in Schedule P modules name modeling gaps that no longer exist.

- Text, `ca-540-sched-p-inst-2025::sec::b-who-must-file::b01`: "Attach it to Form 540 only if any one of the following apply: • You owe AMT. • You have more than two credits. • You have credits that are reported in Part III, Section A1, Section A2, or Section C. See the Credit Table for a list of credits."
- Engine: Multiple comments and unsupported reasons in Schedule P name gaps that have since been implemented: resolveInfo.ts:39–42 states 'Part III credits are not modeled' even though Part III credits are modeled and trigger Schedule P; partIII.ts:2–5 states only lines 4, 5, 10, 20, and 21 have facts, omitting modeled lines 6–8 (sectionA2.ts) and 16–18 (sectionB2.ts); partIII.ts:261 and sectionB2.ts:16–17 state lines 16–18 hold only FTB 3801-CR passive credits and other Section B2 credits have no facts, omitting FTB 3541, 3805Z, 3809, 3531, 3592, 3835, 3503, and 3540; and bindings.ts:465 (PART_I_UNSUPPORTED for line 13l) states 'no entry on lines 7 to 13k is modeled' even though lines 7 and 10 are modeled.
- Effect: no dollars
- Who meets this: common
- Code: `engine/src/state/ca/schedule-p/resolveInfo.ts:42`
- Note from the check: Verified stale comments/unsupported text in resolveInfo.ts:39-42, partIII.ts:2-5, partIII.ts:261, sectionB2.ts:16-17, and bindings.ts:465 naming gaps that are now implemented.

**schedule-p-F13** (high confidence). Part II, line 22 omits the AMT exemption cap for certain children under age 24.

- Text, `ca-540-sched-p-inst-2025::sec::certain-children-under-age-24::b01`: "Your exemption amount is limited to the amount of your earned income plus $9,750 if condition 1, 2, or 3 below applies to you."
- Text, `ca-540-sched-p-inst-2025::sec::exemption-worksheet::b02`: "Enter the smaller of line 6 or line 9 here and on Schedule P (540), Part II, line 22"
- Text, `usc-26-2025::sec::s59::j`: "(1) In general.—In the case of a child to whom section 1(g) applies, the exemption amount for purposes of section 55 shall not exceed the sum of— (A) such child's earned income (as defined in section 911(d)(2)) for the taxable year, plus (B) $5,000."
- Text, `ca-rtc-2025::sec::s17062.1::text`: "For the purposes of this chapter, Part VI of Subchapter A of Chapter 1 of Subtitle A of the Internal Revenue Code, relating to alternative minimum tax, as it read on January 1, 2015, shall apply, except as otherwise provided."
- Engine: Part II, line 22 (`bindings.ts:343-347`) and `tentativeMinimumTaxWithAnyLine20` (`bindings.ts:82-87`) unconditionally return `exemptionAt(amti, info.filingStatus)` (the adult base exemption of $92,749/$123,667/$61,830 phased out above $347,808/$463,745/$231,868) without checking taxpayer age/DOB, January 1 birthday rules, student/support conditions, or earned income, and without returning `unsupported(...)`. A stale comment at `bindings.ts:339-341` states 'no age or support facts', even though the engine already collects `identity.dob` (`taxpayerDateOfBirth`), `CHILD_UNEARNED_INCOME_KEYS` (`parentAlive`, `earnedIncomeOverHalfOfSupport`, `fullTimeStudent`), and W-2 earned income (used by `federal/8615/resolveInfo.ts` and `state/ca/3800-ca/resolveInfo.ts`).
- Effect: A single 17-year-old child (born June 15, 2008, with a living parent and $0 earned income) who has $0 regular taxable income and exercises ISOs with a $50,000 spread held through year-end: line 22 should be capped at $0 + $9,750 = $9,750, yielding $40,250 on line 23 and $2,818 of TMT and AMT on lines 24 and 26; the engine uses the $92,749 single exemption and computes $0 TMT and $0 AMT, understating California tax by $2,818 (up to $5,810 at AMTI >= $92,749).
- Who meets this: Rare: children under age 24 subject to IRC section 1(g) / R&TC section 17041(g) who file California Schedule P (540) (for example, with ISO exercises or itemized deductions).
- Code: `engine/src/state/ca/schedule-p/bindings.ts:343`
- Note from the check: Verified in bindings.ts:82-87, 339-347, and 3800-ca/resolveInfo.ts: Part II line 22 omits and fails to guard the IRC § 59(j) child-under-age-24 AMT exemption cap (earned income + $9,750), with a stale comment claiming no age or support facts.

## Class 2: two texts disagree and the engine follows one

**schedule-p-F8** (high confidence). Part III section order applies non-business credits before business credits, conflicting with R&TC § 17039.4(j) and Business Credit Limitation instructions.

- Text, `ca-rtc-2025::sec::s17039.4::j`: "(j) Notwithstanding anything to the contrary in this part or Part 10.2 (commencing with Section 18401), the credits listed in subdivision (c) shall be applied after any business credits, as limited by subdivision (a) or (b), are applied."
- Text, `ca-540-sched-p-inst-2025::sec::elective-tax-for-pte-and-credit-for-qualified-taxpayers::b03`: "This limitation does not apply to the Low-Income Housing Credit or the PTE Elective Tax Credit. The credit for prior year AMT is not subject to the credit limitation. Business credits should be applied against "net tax" before other credits."
- Text, `ca-540-sched-p-inst-2025::sec::to-complete-part-iii::b01`: "• If your credits are taken in more than one section, complete each section before going to the next section."
- Text, `ca-540-sched-p-face-2025::sec::face-part-iii::b01`: "5 Code: 232 Child and dependent care expenses credit (FTB 3506)"
- Engine: The engine follows Schedule P's printed section order (3805z/creditUsed.ts:144–156, partIII.ts:42, sectionA2.ts:93, sectionB2.ts:70), applying Section A1 line 5 (Child and Dependent Care Expenses Credit, a non-business credit listed in R&TC § 17039.4(c)(4)) before Section A2 and Section B2 business credits, rather than applying business credits first as stated in R&TC § 17039.4(j) and the Schedule P Business Credit Limitation / How to Compute the Limitation instructions.
- Effect: A taxpayer with $2,000 Form 540 line 35 tax ($0 TMT), a $1,000 non-carryover Child and Dependent Care credit (FTB 3506, Section A1 line 5), and a $2,000 carryover business credit (e.g., FTB 3805Z or FTB 3541) owes $0 current-year tax under either text, but under Schedule P's section order (which the engine follows) uses $1,000 of Child & Dependent Care first and retains $1,000 of business credit carryover to 2026, whereas under R&TC § 17039.4(j) the $2,000 business credit applies first (leaving $0 carryover) and the $1,000 non-carryover Child & Dependent Care credit is lost ($1,000 carryover difference).
- Who meets this: common
- Code: `engine/src/state/ca/3805z/creditUsed.ts:144`
- Note from the check: Verified conflict between Schedule P's printed section order (Section A1 line 5 Child & Dependent Care Credit before Section A2/B2 business credits, followed per DECISION at 3805z/creditUsed.ts:144-156) and R&TC § 17039.4(j)/(c)(4) plus how-to-compute-the-limitation::b01.

**schedule-p-F9** (high confidence). Part I, line 3 instructions omit Schedule CA line 6, column C (foreign real property taxes), conflicting with Schedule CA instructions and IRC § 56(b)(1)(A)(ii).

- Text, `ca-540-sched-p-inst-2025::sec::line-3-personal-property-taxes-and-real-property-taxes::b01`: "Enter on this line any of the following from Schedule CA (540), Part II, lines 5b and 5c, column A and line 6 (column A minus column B). • State and local personal property taxes • State, local, or foreign real property taxes"
- Text, `ca-540-sched-ca-inst-2025::sec::line-6-other-taxes::b01`: "Federal law suspended the deduction for foreign property taxes. California law does not conform. Enter the amount on line 6, column C."
- Text, `usc-26-2025::sec::s56::b-1-A`: "(A) In general.—No deduction shall be allowed— (i) for any miscellaneous itemized deduction (as defined in section 67(b)), or (ii) for any taxes described in paragraph (1), (2), or (3) of section 164(a) or clause (ii) of section 164(b)(5)(A)."
- Text, `usc-26-2025::sec::s164::a`: "(1) State and local, and foreign, real property taxes. (2) State and local personal property taxes."
- Engine: Part I, line 3 (bindings.ts:175–186) follows Schedule P's literal formula (Schedule CA Part II lines 5b, 5c, and 6 column A minus line 6 column B) and does not read schedule-ca.4.page2.taxes_6_additions (column C, which Schedule CA itself currently marks unsupported).
- Effect: An itemizing California resident paying $10,000 in foreign real property taxes deducts $0 federally (column A) and reports $10,000 on Schedule CA Part II line 6, column C: Schedule P's 'column A minus column B' formula (which the engine follows) adds back $0 on line 3, whereas Schedule CA line 6 + IRC § 56(b)(1)(A)(ii) and § 164(a)(1) require adding back $10,000 (increasing AMTI by $10,000 and TMT by $700 at 7%).
- Who meets this: only with an input the engine lacks
- Code: `engine/src/state/ca/schedule-p/bindings.ts:175`
- Note from the check: Verified in bindings.ts:175-186: engine follows Schedule P line 3's literal 'column A minus column B' formula, which omits Schedule CA Part II line 6 column C foreign real property taxes and conflicts with Schedule CA line 6 instructions and IRC § 56(b)(1)(A)(ii) / § 164(a)(1).

**schedule-p-F10** (high confidence). Part I, line 8 instructions require 10-year AMT depreciation for post-1998 replanted grapevines, conflicting with IRC § 56(a)(1)(A)(i).

- Text, `ca-540-sched-p-inst-2025::sec::property-placed-in-service-after-1998::b01`: "Grapevines replanted as a result of phylloxera infestation or Pierce's Disease that are depreciated over 5 years for regular tax must be depreciated over 10 years for AMT."
- Text, `ca-rtc-2025::sec::s17250::a-3-B`: "(B) Section 168(g)(3) of the Internal Revenue Code, relating to special rules for determining class life, is modified to provide that any grapevine, replaced in a vineyard in California in any taxable year beginning on or after January 1, 1992, as a direct result of a phylloxera infestation"
- Text, `usc-26-2025::sec::s56::a-1-A`: "In the case of property placed in service after December 31, 1998, the preceding sentence shall not apply but clause (ii) shall continue to apply."
- Engine: Part I, line 8 (0.line.8_post_1986_depreciation) is unsupported in PART_I_UNSUPPORTED (bindings.ts:434), so the engine currently follows neither text.
- Effect: On $100,000 of post-1998 replanted grapevines depreciated straight-line over 5 years ($20,000/yr regular tax), the Schedule P instructions require 10-year AMT depreciation ($10,000/yr, a +$10,000 AMT adjustment and +$700 TMT at 7%), whereas IRC § 56(a)(1)(A)(i) (incorporated by R&TC § 17062(b)(1) and § 17062.1 with no grapevine override) makes IRC § 168(g) ADS recovery periods inapplicable to post-1998 property, yielding a 5-year AMT recovery period ($0 adjustment).
- Who meets this: only with an input the engine lacks
- Code: `engine/src/state/ca/schedule-p/bindings.ts:434`
- Note from the check: Verified instructions-vs-statute conflict on post-1998 replanted grapevines (Schedule P line 8 instructions require 10-year AMT depreciation vs IRC § 56(a)(1)(A)(i) eliminating ADS recovery periods post-1998). Line 8 is currently guarded as unsupported in bindings.ts:434.

**schedule-p-F16** (high confidence). Program 4.0 film credit (code 248) placed in Section B2 per Credit Table, conflicting with R&TC § 17039(a)(10) ordering after OSTC and PTE credits.

- Text, `ca-540-sched-p-inst-2025::sec::credit-table::b03`: "248 | Current Credits: Program 4.0 California Motion Picture and Television Production | Form: FTB 3541 | Offset Tax in Section: B2"
- Text, `ca-rtc-2025::sec::s17039::a-6`: "(6) Credits for taxes paid to other states allowed by Chapter 12 (commencing with Section 18001)."
- Text, `ca-rtc-2025::sec::s17039::a-7`: "(7) For taxable years beginning on or after January 1, 2022, the credit allowed by Section 17052.10 (relating to the elective tax under the Small Business Relief Act)."
- Text, `ca-rtc-2025::sec::s17039::a-10`: "(10) For taxable years beginning on or after January 1, 2025, the credit allowed by Section 17053.98.1."
- Engine: Follows the Schedule P Credit Table (`3541/lines.ts:86`, `sectionB2.ts:101,143`), placing Program 4.0 (code 248, R&TC section 17053.98.1) in Part III, Section B2 (lines 16–18), before Section B3 line 20 (Other State Tax Credit) and Section B4 line 21 (PTE Elective Tax Credit), rather than at statutory priority (10) after both under CA R&TC section 17039(a)(10).
- Effect: With $10,000 Form 540 line 35 tax, $10,000 non-carryover Other State Tax Credit (Schedule S), and $10,000 Program 4.0 credit (code 248, without refundable election), placing code 248 in Section B2 consumes all $10,000 of tax with code 248 and permanently forfeits the $10,000 Other State Tax Credit ($0 carryover), whereas R&TC section 17039(a)(6)/(a)(10) uses the $10,000 Other State Tax Credit first and preserves the $10,000 code 248 credit as a 9-year carryover ($10,000 carryover difference).
- Who meets this: Rare: Program 4.0 California film credit claimants who also claim the Other State Tax Credit or PTE Elective Tax Credit and have less tax than the combined credits.
- Code: `engine/src/state/ca/schedule-p/sectionB2.ts:101`
- Note from the check: Verified in 3541/lines.ts:86 and sectionB2.ts:101, 143: engine follows Schedule P Credit Table placing Program 4.0 film credit (code 248, R&TC § 17053.98.1) in Section B2 before OSTC and PTE, conflicting with R&TC § 17039(a)(10) ordering after (a)(6) OSTC and (a)(7) PTE for TY >= 2025.

**schedule-p-F18** (high confidence). Schedule P column (d) instructions omit FTB 3541 Part IV Program 4.0 refundable election subtraction required by FTB 3541 line 13.

- Text, `ca-540-sched-p-inst-2025::sec::column-a-through-column-d-instructions::b01`: "• (d) Enter the amount of credit carryover available to use in future years by subtracting the amount in column (b) and any business credit amount elected to be refundable, in future years, on form FTB 3870, if applicable, from the amount in column (a)."
- Text, `ca-3541-inst-2025::sec::part-ii-carryover-computation::b03`: "Line 13 – Credit carryover available for future years. Do not include any amount you will be electing as a refundable credit on form FTB 3870 or amounts included in Part IV."
- Engine: Follows FTB 3541 line 13 (`sectionB2.ts:204-211`), subtracting both column (b) and the Program 4.0 refundable election amount from FTB 3541 Part IV line 22 (`program40ElectedRefundable`) from column (a) when computing Schedule P column (d) for code 248.
- Effect: For a taxpayer with $100,000 Program 4.0 film credit, $20,000 regular tax used in column (b), and $80,000 elected refundable on FTB 3541 Part IV: the engine enters $0 in Schedule P column (d) (matching FTB 3541 line 13), whereas literally following Schedule P column (d) instructions without subtracting Part IV would report $80,000 of carryover in column (d) ($80,000 carryover overstatement).
- Who meets this: Rare: Program 4.0 California film credit recipients making an FTB 3541 Part IV refundable credit election.
- Code: `engine/src/state/ca/schedule-p/sectionB2.ts:204`
- Note from the check: Verified in sectionB2.ts:189-211: official Schedule P column (d) instructions omit subtracting FTB 3541 Part IV Program 4.0 refundable credit elections, conflicting with FTB 3541 line 13 instructions (explicitly noted as a DECISION in sectionB2.ts where the engine follows FTB 3541 line 13).

## Class 3: a text is unclear, in error, or not in the library

**schedule-p-F12** (high confidence). Part I, line 8 instructions cite IRC § 704(c) instead of IRC § 704(d) for partnership basis limitations and include unrelated line 13j in the redirect list.

- Text, `ca-540-sched-p-inst-2025::sec::property-placed-in-service-after-1998::b02`: "• Amounts received from a partnership or S corporation, if the basis limitations under IRC Section 704(c) or IRC Section 1366(d) apply. • A passive activity. • A tax shelter farm activity. Instead, include these types of depreciation when you figure adjustments for line 5, line 11, line 13f,"
- Text, `usc-26-2025::sec::s704::c-1-A`: "(A) income, gain, loss, and deduction with respect to property contributed to the partnership by a partner shall be shared among the partners so as to take account of the variation between the basis of the property to the partnership and its fair market value at the time of contribution,"
- Text, `usc-26-2025::sec::s704::d`: "(1) In general.—A partner's distributive share of partnership loss (including capital loss) shall be allowed only to the extent of the adjusted basis of such partner's interest in the partnership at the end of the partnership year in which such loss occurred."
- Engine: Part I, line 8 (0.line.8_post_1986_depreciation) is unsupported in PART_I_UNSUPPORTED (bindings.ts:434).
- Effect: no dollars
- Who meets this: only with an input the engine lacks
- Code: `engine/src/state/ca/schedule-p/bindings.ts:434`
- Note from the check: Verified citation errors in official Schedule P line 8 instructions (IRC § 704(c) instead of § 704(d) for partnership basis limitations, plus unrelated line 13j in the redirect list). Line 8 is guarded as unsupported.

**schedule-p-F19** (medium confidence). Ambiguous instruction "Do not complete this worksheet" for married-joint or orphaned children under age 24.

- Text, `ca-540-sched-p-inst-2025::sec::certain-children-under-age-24::b01`: "Do not complete this worksheet if the child filed a joint tax return for 2025 or if both parents were deceased at the end of 2025."
- Text, `usc-26-2025::sec::s1::g-2`: "(B) either parent of such child is alive at the close of the taxable year, and (C) such child does not file a joint return for the taxable year."
- Engine: Always computes Exemption Worksheet lines 1–6 (`exemptionAt` at `bindings.ts:47-53, 343-347`) and never applies lines 7–10, which matches the statutory reading under IRC sections 1(g)(2)(B)–(C) and 59(j) (incorporated via R&TC section 17062.1) for a child who files jointly or whose parents are both deceased, rather than literally skipping lines 1–6 when AMTI exceeds the regular phase-out threshold.
- Effect: For a single 17-year-old whose parents are both deceased and who has $400,000 AMTI, the engine phases out the exemption by $13,048 to $79,701 (statutorily required); a literal reading skipping the entire Exemption Worksheet would leave the exemption at $92,749, lowering TMT by $913.
- Who meets this: Rare: children under age 24 filing jointly or with both parents deceased whose AMTI exceeds $347,808 (single) or $463,745 (MFJ).
- Code: `engine/src/state/ca/schedule-p/bindings.ts:343`
- Note from the check: Verified ambiguous wording in official Schedule P instructions ('Do not complete this worksheet' before the combined lines 1-10 Exemption Worksheet for jointly-filing or orphaned children under 24, instead of skipping only lines 7-10); engine follows the statutory reading under IRC §§ 1(g)(2)(B)-(C) and 59(j).

**schedule-p-F20** (high confidence). Line 13d instructions cite R&TC Section 17260(c) instead of R&TC Section 17260(b) for oil and gas well IDC disallowance.

- Text, `ca-540-sched-p-inst-2025::sec::line-13d-intangible-drilling-costs-idcs::b02`: "California law does not allow the IRC Section 263(c) deduction for intangible drilling and development costs (IDCs) in the case of oil and gas wells paid or incurred on or after January 1, 2024. Since R&TC Section 17260(c) is specific to oil and gas wells, geothermal well IDCs are still afforded"
- Text, `ca-rtc-2025::sec::s17260::b`: "(b) Section 263(c) of the Internal Revenue Code, relating to intangible drilling and development costs in the case of oil and gas wells and geothermal wells, shall not apply to intangible drilling and development costs, in the case of oil and gas wells, paid or incurred on or after January 1, 2024."
- Engine: Line 13d (`0.line.13d_intangible_drilling_costs`) is marked unsupported in `PART_I_UNSUPPORTED` (`bindings.ts:448-449`) with no drilling cost facts.
- Effect: no dollars
- Who meets this: Rare: taxpayers with oil, gas, or geothermal well IDCs; statutory subdivision citation mismatch only, and line 13d is guarded as unsupported.
- Code: `engine/src/state/ca/schedule-p/bindings.ts:448`
- Note from the check: Verified subdivision citation mismatch: Schedule P line 13d instructions cite R&TC § 17260(c) where ca-rtc-2025 (amended by Stats. 2026, Ch. 236 (SB 1435) effective for TY >= 2025) places oil and gas well IDC disallowance in § 17260(b). Zero dollar impact; line 13d is guarded as unsupported.

## Candidates the check rejected

- **schedule-p-F11**: Part I, line 6 form face and instructions omit specifying that property tax refunds must be entered as a negative amount. Rejected: The official 2025 Schedule P (540) form face PDF (sources/2025/forms/state/ca/schedule-p/blank.pdf, Side 1) explicitly prints parentheses '( .00)' around the line 6 entry box (identical to lines 17 and 18), unambiguously indicating subtraction; the apparent omission was an artifact of PDF text extraction separating the parentheses from the line label, and line 6 is currently guarded as unsupported in bindings.ts:432.
- **schedule-p-F14**: Part III omits aggregate $5,000,000 business credit cap and FTB 3870 column (d) subtraction across unguarded credit sources. Rejected: Duplicate of schedule-p-F3 across merged matcher chunks: both flag the same missing aggregate $5,000,000 business credit cap across Part III and the same four unguarded credit feeders (FTB 3507, 3541, 3805Z, and 3801-CR); FTB 3870 column (d) subtraction applies only to credits disallowed by that $5,000,000 cap.
- **schedule-p-F15**: Stale comments in partIII.ts and bindings.ts claim modeled Part III lines and Part I lines 7/10 are unmodeled. Rejected: Exact duplicate (strict subset) of schedule-p-F7 across merged matcher chunks: all three stale comments cited (partIII.ts:2-5, partIII.ts:261, bindings.ts:465) are already covered in schedule-p-F7.
- **schedule-p-F17**: Child and Dependent Care Credit (line 5) applied before Section A2/B2 business credits per Schedule P layout, conflicting with R&TC § 17039.4(j). Rejected: Exact duplicate of schedule-p-F8 across merged matcher chunks: both flag the same conflict between Schedule P's Section A1 line 5 ordering for Child and Dependent Care Credit and R&TC § 17039.4(j)/(c)(4).
