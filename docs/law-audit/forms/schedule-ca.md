# Schedule CA (California) — Law Audit Findings

Back to [findings index](../findings.md) | [tracking](../tracking.md)

- **Form folder:** `schedule-ca`
- **Audit date:** 2026-12-01
- **Kept findings:** 28 Class 1 / 8 Class 2 / 14 Class 3 / 0 Class 4 (50 total)
- **Worked examples in the instructions:** 0

## Class 1: the texts agree and the engine does something else or less

**schedule-ca-F1** (high confidence). FTB 3805V NOL suspension MAGI test omits federal NOL deduction add-back.

- Text, `ca-rtc-2025::sec::s17276.24::c`: "(c) For a taxable year beginning on or after January 1, 2024, and before January 1, 2027, this section shall not apply to a taxpayer that has either of the following: (1) Net business income of less than one million dollars ($1,000,000) for the taxable year. (2) Modified adjusted gross income of less than one million dollars ($1,000,000) for the taxable year."
- Text, `ca-rtc-2025::sec::s17276.24::d`: "(2) "Modified adjusted gross income" means the amount described in paragraph (2) of subdivision (h) of Section 17024.5, determined without regard to the deduction allowed under Section 172 of the Internal Revenue Code, relating to net operating loss deduction."
- Text, `ca-3805v-inst-2025::sec::part-iii-limitations::b02`: "Modified AGI is reflected on the Form 540, line 13 and Form 540NR, line 13 without regard to the federal NOL carryover deduction."
- Engine: suspendedOf() reads form['form-1040.line.11b'] directly as modifiedAgi and returns false if below $1,000,000, without adding back the federal NOL deduction on schedule-1.0.line.8a (schedule-ca.1.line.b8a_federal). A stale comment at lines 129-130 states the engine does not model federal NOL deductions, even though schedule-1 and schedule-ca nolDeduction.ts do.
- Effect: A taxpayer with $1,100,000 net business income, a $200,000 federal NOL deduction (Form 1040 line 11b = $900,000), and a $150,000 California NOL carryover has California MAGI of $1,100,000 so the NOL deduction must be suspended; the engine checks $900,000 < $1,000,000, allows $150,000 on Schedule CA line 9b2 column B, and understates California AGI by $150,000.
- Who meets this: rare (high-income taxpayers with >= $1,000,000 net business income and both federal and California NOL carryovers)
- Code: `engine/src/state/ca/3805v/figures.ts:133`
- Note from the check: Verified in engine/src/state/ca/3805v/figures.ts:129-135 (suspendedOf reads raw form-1040.line.11b with a stale comment claiming federal NOL is unmodeled). Also affects Schedule CA line 9b3 via 3805z/figures.ts:119, 3807/figures.ts:81, and 3809/figures.ts:125.

**schedule-ca-F2** (high confidence). Licensed commercial cannabis business IRC 280E expense subtraction is unmodeled and unguarded on line 3.

- Text, `ca-540-sched-ca-inst-2025::sec::general-information::b20`: "For taxable years beginning on or after January 1, 2020, and before January 1, 2030, California allows individuals and other taxpayers operating under the personal income tax law to claim credits and deductions of business expenses paid or incurred during the taxable year in conducting"
- Text, `ca-rtc-2025::sec::s17209::a`: "(a) For each taxable year beginning on or after January 1, 2020, and before January 1, 2030, Section 280E of the Internal Revenue Code, relating to expenditures in connection with the illegal sale of drugs, shall not apply to the carrying on of any trade or business that is commercial"
- Engine: The engine accepts licensed commercial cannabis business facts (ca_cannabis_activity.<slug> and ca_high_road_cannabis.business), does not apply IRC § 280E disallowance on federal Schedule C (noted in 3820/deductionReduction.ts:9-16 and 4197/cannabisActivities.ts:6-10), and provides neither a Schedule CA line 3 column B subtraction for federally disallowed § 280E expenses nor an unsupported guard on line 3.
- Effect: A licensed commercial cannabis sole proprietor with $100,000 gross receipts, $40,000 COGS, and $50,000 non-COGS operating expenses who excludes the $50,000 from federal Schedule C under IRC § 280E ($60,000 federal profit) gets $0 on Schedule CA line 3 column B instead of a $50,000 subtraction, overstating California AGI by $50,000 (conversely, deducting them on Schedule C violates IRC § 280E federally).
- Who meets this: rare (California-licensed commercial cannabis sole proprietors)
- Code: `engine/src/state/ca/schedule-ca/answerLines.ts:266`
- Note from the check: Verified in answerLines.ts:266-295, 3820/deductionReduction.ts:9-16, and 4197/cannabisActivities.ts:6-10.

**schedule-ca-F3** (high confidence). FTB 3461 auto-trigger and line 8p column C ignore California business loss adjustments.

- Text, `ca-540-sched-ca-inst-2025::sec::general-information::b21`: "Complete form FTB 3461, California Limitation on Business Losses, if you are a noncorporate taxpayer and your net losses from all of your trades or businesses are more than $313,000 ($626,000 for married/RDP taxpayers filing a joint return)."
- Text, `ca-rtc-2025::sec::s17560.5::b-2`: "(2) Section 461(l)(1) of the Internal Revenue Code, relating to limitation, as amended by Section 11012(a) of the Tax Cuts and Jobs Act, 2017 (Public Law 115-97), is modified by substituting "beginning after December 31, 2018" for the phrase "beginning after December 31, 2017, and before"
- Engine: resolve3461Info (3461/resolveInfo.ts:34-37) decides whether FTB 3461 must file using only federal businessLossesWithoutIncome(), ignoring California FTB 3885A depreciation subtractions, federal credit expense restorations, and Schedule F farm losses. When FTB 3461 does not file and federal Schedule 1 line 8p is blank, line8pColumnC returns undefined (blank) with no guard.
- Effect: A single taxpayer with a $250,000 federal Schedule C loss (below $313,000, so federal Form 461 does not file) and a $100,000 California FTB 3885A depreciation subtraction on line 3 column B has a $350,000 California business loss ($37,000 over the $313,000 limit), but FTB 3461 does not trigger and Schedule CA line 8p column C stays blank ($0) instead of $37,000, understating California AGI by $37,000.
- Who meets this: rare (business owners whose California depreciation or credit adjustments push net business losses over $313,000 / $626,000)
- Code: `engine/src/state/ca/schedule-ca/excessBusinessLoss.ts:43`
- Note from the check: Verified in 3461/resolveInfo.ts:34-37 (uses federal businessLossesWithoutIncome only) and excessBusinessLoss.ts:43-44.

**schedule-ca-F4** (high confidence). Stale unsupported guards on Column A lines 1e, 1h, and 2a cause lines 1z, 10, and 27 column A to drop Form 1040 lines 1e and 1h.

- Text, `ca-540-sched-ca-inst-2025::sec::section-a-line-1a-through-line-7a-and-section-b-line-1-through-line-9a::b01`: "Enter in Section A, line 1a through line 7a, and Section B, line 1 through line 9a the same amounts entered on your federal Form 1040, U.S. Individual Income Tax Return, or Form 1040-SR, U.S. Income Tax Return for Seniors, line 1a through line 7a"
- Text, `ca-540-sched-ca-face-2025::sec::face-part-i::b01`: "z Add line 1a through line 1i."
- Text, `ca-540-sched-ca-inst-2025::sec::line-27-total::b01`: "Subtract line 26 from line 10. This amount should match the amount entered on federal Form 1040 or 1040-SR, line 11b."
- Engine: SCHEDULE_CA_UNSUPPORTED marks 0.line.1e_federal, 0.line.1h_federal, and 0.line.2a_federal unsupported ('no scenario modeled yet') even though Form 1040 computes line.1e (Form 2441 taxable dependent care benefits), line.1h_amount (disability pensions, corrective distributions, excess moving reimbursements), and line.2a (tax-exempt interest). Then 0.line.1z_federal (line 317), 2.line.b10_federal (line 334), and 3.line.c27_federal (line 353) call sum(...), silently treating those unsupported lines as $0.
- Effect: A taxpayer with $50,000 W-2 wages and $2,000 taxable dependent care benefits from Form 2441 (form-1040.line.1e = $2,000) has Form 1040 line 1z and line 11b of $52,000, but Schedule CA lines 1z, 10, and 27 column A all print $50,000 ($2,000 too low; Form 540 line 13 reads form-1040.line.11b directly so Form 540 tax is unchanged).
- Who meets this: common (any California filer with Form 2441 taxable dependent care benefits, disability pension/corrective distribution on Form 1040 line 1h, or 1099-INT box 8 tax-exempt interest)
- Code: `engine/src/state/ca/schedule-ca/bindings.ts:593`
- Note from the check: Verified in schedule-ca/bindings.ts:317-357, 593-596 vs. federal/1040/income.ts:61-64, 81-92, 107-108.

**schedule-ca-F5** (high confidence). Line 8g column A has stale unsupported guard despite modeled Alaska Permanent Fund dividends on Schedule 1 line 8g.

- Text, `ca-540-sched-ca-inst-2025::sec::section-a-line-1a-through-line-7a-and-section-b-line-1-through-line-9a::b01`: "and federal Schedule 1 (Form 1040), Additional Income and Adjustments to Income, line 1 through line 9."
- Text, `ca-540-sched-ca-face-2025::sec::face-part-i::b05`: "9 a Total other income. Add line 8a through line 8z"
- Engine: SCHEDULE_CA_UNSUPPORTED marks 1.line.b8g_federal unsupported ('no fact ingestion path exists'), even though other_income.alaska_permanent_fund_dividends is ingested and bound on schedule-1.0.line.8g (federal/schedule-1/bindings.ts:75) and included in schedule-1.0.line.9 (copied by 2.line.b9a_federal).
- Effect: A taxpayer with $1,312 Alaska Permanent Fund dividends prints $1,312 on Schedule 1 lines 8g and 9 and Schedule CA line 9a column A, while Schedule CA line 8g column A is unsupported/blank ($1,312 missing from lines 8a-8z column A; no change to Form 540 tax).
- Who meets this: rare (California filers who received Alaska Permanent Fund dividends)
- Code: `engine/src/state/ca/schedule-ca/bindings.ts:651`
- Note from the check: Verified in schedule-ca/bindings.ts:651-652 vs. federal/schedule-1/bindings.ts:75, 103.

**schedule-ca-F6** (high confidence). Part I totals (lines 9a, 10, 26, 27) and Form 540 lines 14/16 silently treat active unsupported gaps and waiting lines as $0.

- Text, `ca-540-sched-ca-face-2025::sec::face-part-i::b05`: "10 Total. Add Section A, line 1z through line 7a, and Section B, line 1 through line 7, and line 9a in column A and column C. Add Section A, line 1z through line 7a, and Section B, line 1 through line 7, line 9a, and line 9b1 through line 9b3 in column B (as applicable)."
- Text, `ca-540-sched-ca-face-2025::sec::face-part-i::b08`: "27 Total. Subtract line 26 from line 10 in columns A, B, and C. See instructions .27"
- Engine: Because makeFormAccessor converts any unsupported(...) result to undefined, sumOrBlank() in lines 9a (bindings.ts:208, excessBusinessLoss.ts:102-110), 10 (bindings.ts:252, 281), and 26 (bindings.ts:228, movingExpenses.ts:82), line27Total() in line 27 (bindings.ts:294-297), and adjustmentFromLine27() in Form 540 lines 14 and 16 (540/taxableIncome.ts:39-75) silently treat active conditional gaps (e.g., OTHER_EARNED_GAP on line 10 col B, ITEMIZED_REFIGURE_GAP on line 9b2 col B, CA_SECTION_179D_GAP or PASSIVE_GAP on lines 3/5, MIXED_LINE_8Z_GAP on line 8z, CA_DEPRECIATION on line 12) and waiting lines as $0 whenever another term is numeric (or unconditionally in Form 540). Also, line10.ts omits 0.line.b1_subtractions from LINE_10_SUBTRACTIONS_BEFORE_NOL, and childIncome.ts:70 has a stale comment stating 'Only line 8z has a column C rule.'
- Effect: A taxpayer filing FTB 3504 with $20,000 'other' exempt earned income (line 10 col B = unsupported(OTHER_EARNED_GAP)) and $300 educator expenses (line 26 col B = $300) gets line 27 col B = -$300 and Form 540 line 16 = $300, swallowing the gap and overstating California AGI by $20,000; similarly, $10,000 Social Security (line 6b col B) plus a $50,000 FTB 3805V NOL hitting ITEMIZED_REFIGURE_GAP commits line 10 col B = $10,000 and Form 540 line 14 = $10,000, silently dropping $50,000.
- Who meets this: common whenever an active conditional Schedule CA gap coexists with any other adjustment (or reaches Form 540 lines 14/16)
- Code: `engine/src/state/ca/schedule-ca/bindings.ts:281`
- Note from the check: Verified in defineForm.ts:143-146, schedule-ca/bindings.ts:79-84, 208-209, 228, 252-297, line10.ts:11-25, childIncome.ts:70, and 540/taxableIncome.ts:39-75.

**schedule-ca-F7** (high confidence). Stale comment and unsupported message on line 26 column A misstate which Section C lines are copied.

- Text, `ca-540-sched-ca-face-2025::sec::face-part-i::b08`: "26 Add line 11 through line 23 and line 25 in columns A, B, and C. See instructions .26"
- Text, `ca-540-sched-ca-inst-2025::sec::line-26::b01`: "Add line 11 through line 23 and line 25."
- Engine: The comment at bindings.ts:125-127 states 'Most of them do not copy their Schedule 1 line yet' and the unsupported message at bindings.ts:134 states '(only lines 11, 13, 15, 18, 21 and 23 are copied)', whereas ADJUSTMENTS_FEDERAL (bindings.ts:99-113) also binds and copies lines 12, 14, 16, 17, 19a, 20, and 25.
- Effect: no dollars
- Who meets this: rare (triggered only when Schedule 1 line 26 disagrees with Section C lines 11-23 and 25)
- Code: `engine/src/state/ca/schedule-ca/bindings.ts:129`
- Note from the check: Verified stale comment and unsupported message in schedule-ca/bindings.ts:125-136 vs. ADJUSTMENTS_FEDERAL at lines 99-113.

**schedule-ca-F8** (high confidence). Native American exempt military pay AGI refiguring omits Part II lines 11 and 12 charitable 50%-of-AGI limit checks.

- Text, `ftb-pub-1001-2025::sec::item-differences-between-federal::b02`: "Native Americans who are domiciled on an Indian reservation and receive military compensation must refigure any AGI percentage calculation(s) by first subtracting military compensation from federal AGI."
- Engine: withTribalExemption wraps Part II lines 24 and 29 with refiguredWithMilitaryPay (returning unsupported when FTB 3504 reports positive exempt military pay), but does not wrap Part II lines 11 or 12, whose 50%-of-AGI charitable limit checks (collegeAccessGift.ts:69-73, naturalHeritage.ts:65-67) use unadjusted form-1040.line.11b.
- Effect: A reservation-domiciled tribal member with $60,000 exempt military pay, $40,000 civilian wages ($100,000 federal AGI, $40,000 refigured AGI, $20,000 50%-of-AGI limit), $25,000 cash gifts, and a $10,000 College Access gift ($5,000 federally deducted; Schedule A line 14 = $30,000) passes the unadjusted $50,000 check instead of tripping the 50%-of-AGI limit ($25,000 > $20,000), understating line 11 column B and overstating California itemized deductions by $5,000.
- Who meets this: rare (reservation-domiciled Native American servicemembers who itemize with College Access or FTB 3503 charitable contributions exceeding 50% of non-military AGI)
- Code: `engine/src/state/ca/schedule-ca/tribalExemption.ts:177`
- Note from the check: Verified in tribalExemption.ts:177-195, collegeAccessGift.ts:68-73, and naturalHeritage.ts:64-67.

**schedule-ca-F13** (high confidence). Employer HSA contribution entered on line 1a column C instead of line 1h column C, with stale gap message on line 1h.

- Text, `ca-540-sched-ca-inst-2025::sec::h-other-earned-income::b02`: "Employer health savings account (HSA) contribution – Enter the amount of any employer HSA contribution from federal Form W-2, Wage and Tax Statement, box 12, code W on line 1h, column C."
- Text, `ca-540-sched-ca-inst-2025::sec::a-total-amount-from-federal-form-s-w-2-box-1::b01`: "If the taxpayer is classified as an employee for California purposes, enter the amount reported as gross income of the business from federal Schedule C (Form 1040), Profit or Loss from Business, line 7, as wages on line 1a, column C."
- Engine: bindings.ts:234-237 adds info.hsaEmployerContributions (W-2 box 12 code W) to 0.line.1a_additions (line 1a, column C) instead of 0.line.1h_additions. Meanwhile, movingExpenses.ts:20-21 and 66-72 omit HSA contributions from 0.line.1h_additions and return unsupported with the stale message "CA additions for 'other earned income' (line 1h) depend on taxpayer-specific scenarios (e.g. employer HSA contributions) that have no ingested fact path yet.", and 0.line.1h_income_type does not identify the HSA addition.
- Effect: no dollars — both line 1a column C and line 1h column C sum into line 1z column C and Form 540 line 16, so California AGI and tax are unchanged, but the addition prints on the wrong line (line 1a instead of line 1h) without a line 1h description and line 1h column C reports a stale unsupported gap naming employer HSA contributions.
- Who meets this: common
- Code: `engine/src/state/ca/schedule-ca/bindings.ts:234`
- Note from the check: Verified in bindings.ts:234-237 (adds hsaEmployerContributions on line 1a col C instead of line 1h col C) and movingExpenses.ts:20-21, 66-72 (stale unsupported message naming employer HSA contributions).

**schedule-ca-F16** (high confidence). Line 7a silently subtracts Schedule K-1 pass-through capital gains and child Form 8814 capital gain distributions when Schedule D (540) files.

- Text, `ca-540-sched-ca-inst-2025::sec::line-7a-capital-gain-or-loss::b01`: "If there are differences, use Schedule D (540), California Capital Gain or Loss Adjustment, to calculate the amount to enter on line 7a."
- Text, `ca-540-sched-ca-inst-2025::sec::line-7a-capital-gain-or-loss::b01`: "• Pass-through gain or loss from partnerships, fiduciaries, S corporations, or LLCs."
- Text, `ca-540-sched-ca-inst-2025::sec::line-7a-capital-gain-or-loss::b02`: "• Capital gain from children under age 19 or full-time students under age 24 included on the parent's or child's federal tax return and reported on the California tax return by the opposite taxpayer. For more information, get form FTB 3803."
- Engine: capitalGain.ts:20-30 copies schedule-d-ca.3.line.12a (col B) and 12b (col C) whenever schedule-d-ca files without a gap. However, schedule-d-ca/bindings.ts:165-170 hardcodes line 2 (3.line.2.loss and 3.line.2.gain) to undefined with a stale comment claiming "The engine has no K-1 fact (the federal Schedule D lines 5 and 12 are unsupported too)", even though federal schedule-d/bindings.ts:432-435 now populates lines 5 and 12 from K-1 facts into form-1040.line.7a. Likewise, schedule-d-ca/resolveInfo.ts:76 populates line 3 solely from 1099-DIV box 2a, omitting Form 8814 line 10 child capital gain distributions (included in federal schedule-d line 13 at schedule-d/bindings.ts:469-471), and childIncome.ts:53-55 guards only line 8z, not line 7a. Because Schedule D (540) line 10 copies form-1040.line.7a while line 11 omits those K-1 and child gains, line 12a (and Schedule CA line 7a col B) subtracts them in full with no guard.
- Effect: A taxpayer filing Schedule D (540) (e.g., for one stock sale with a California basis difference) who also has a $10,000 long-term capital gain on a Schedule K-1 (or $2,000 of child capital gain distributions on Form 8814 and FTB 3803): Schedule D (540) line 10 includes the $10,000 ($2,000) while line 11 omits it, so line 12a and Schedule CA line 7a column B erroneously subtract $10,000 ($2,000), understating California AGI by $10,000 ($2,000).
- Who meets this: common
- Code: `engine/src/state/ca/schedule-ca/capitalGain.ts:29`
- Note from the check: Verified in capitalGain.ts:20-30, schedule-d-ca/bindings.ts:165-170 (stale K-1 comment), schedule-d-ca/resolveInfo.ts:76 (omits Form 8814 line 10), and childIncome.ts:53-55.

**schedule-ca-F17** (high confidence). Line 3 and line 5 omit California depreciation adjustments and guards when federal depreciation is stated on expenses without Form 4562 asset facts.

- Text, `ca-540-sched-ca-inst-2025::sec::line-3-business-income-or-loss::b01`: "Adjustments are figured on form FTB 3885A, Depreciation and Amortization Adjustments, and are most commonly necessary because of the following: • Before January 1, 1987, California did not allow depreciation under the federal accelerated cost recovery system."
- Text, `ca-540-sched-ca-inst-2025::sec::line-5-rental-real-estate-royalties-partnerships-s-corporations-trusts-etc::b01`: "Adjustments to federal income or loss you reported in column A generally are necessary because of the difference between California and federal law relating to depreciation methods, special credits, and accelerated write-offs."
- Engine: Unlike line6Column for Schedule F (answerLines.ts:332-334, which guards expenses.depreciation > 0 with FARM_DEPRECIATION_GAP), line3Column (answerLines.ts:279) and line5Column (answerLines.ts:138) depend solely on caDepreciationActivities (activities.ts:86 -> 3885a/resolveInfo.ts:31 -> 4562/resolveInfo.ts:29, 43), which ignores any business or rental lacking a depreciation asset object and never checks Form 4835 farm rentals. Because federal Schedule C (schedule-c/attachments.ts:20), Schedule E (schedule-e/lines.ts:87), and Form 4835 (facts/kinds/farmRental.ts:22) all accept and deduct stated expenses.depreciation / expenses.depreciationOrDepletion (4562/lines.ts:216), Schedule CA lines 3 and 5 silently output blank ($0 adjustment) with no guard when depreciation is stated there.
- Effect: A Schedule C business or Schedule E rental with $10,000 stated in expenses.depreciation or expenses.depreciationOrDepletion (reflecting $10,000 federal bonus depreciation vs. $2,000 California MACRS) without a depreciation asset object: federal Schedule C or E deducts $10,000, while Schedule CA line 3 or line 5 column C outputs blank instead of $8,000 (or unsupported), understating California AGI by $8,000.
- Who meets this: common
- Code: `engine/src/state/ca/schedule-ca/activities.ts:86`
- Note from the check: Verified in activities.ts:86, 3885a/resolveInfo.ts:31, 4562/resolveInfo.ts:29, 43, schedule-c/attachments.ts:20, and schedule-e/lines.ts:87.

**schedule-ca-F18** (high confidence). Line 3 omits FTB 3801 passive-business guard when a passive Schedule C business has no California depreciation difference.

- Text, `ca-540-sched-ca-inst-2025::sec::line-3-business-income-or-loss::b02`: "Use form FTB 3801, Passive Activity Loss Limitations, to figure the total adjustment for line 3 if you have: • One or more passive activities that produce a loss. • One or more passive activities that produce a loss and any nonpassive activity reported on federal Schedule C (Form 1040)."
- Engine: Although 3801/formScope.ts:158-163 and 173 trigger form-3801 and set PASSIVE_BUSINESS_GAP whenever any Schedule C business has materiallyParticipated === false, line3Column (answerLines.ts:266-295) never checks mustFile['form-3801'] or PASSIVE_BUSINESS_GAP. Instead, activities.ts:94-99 checks passiveForLine only when a business has a nonzero FTB 3885A depreciation difference (differs === true). If a taxpayer has a passive Schedule C business producing a loss with no depreciation difference alongside a nonpassive Schedule C business with FTB 3885A depreciation, line 3 outputs the nonpassive business's FTB 3885A amount (or blank) instead of routing through FTB 3801 or returning unsupported.
- Effect: A taxpayer with a passive Schedule C business producing a $15,000 loss (no depreciation) and a nonpassive Schedule C business with a $5,000 FTB 3885A addition: FTB 3801 reports PASSIVE_BUSINESS_GAP, but Schedule CA line 3 column C prints $5,000 unguarded rather than returning unsupported for the unmodeled FTB 3801 Schedule C worksheet adjustment.
- Who meets this: rare
- Code: `engine/src/state/ca/schedule-ca/activities.ts:94`
- Note from the check: Verified in activities.ts:94-99, answerLines.ts:266-295, and 3801/formScope.ts:158-163, 173.

**schedule-ca-F19** (high confidence). Line 3 double-adjusts FTB 3885A depreciation when a Schedule C business is reclassified as a California employee.

- Text, `ca-540-sched-ca-inst-2025::sec::line-3-business-income-or-loss::b04`: "Employees and independent contractors – Some taxpayers may be classified as independent contractors for federal purposes and as employees for California purposes. If the taxpayer is classified as an employee for California purposes, enter the amount of federal business income from line 3, column A, on line 3, column B. Enter the amount of federal business loss from line 3, column A, on line 3, column C."
- Text, `ca-540-sched-ca-inst-2025::sec::a-total-amount-from-federal-form-s-w-2-box-1::b01`: "If the taxpayer is classified as an employee for California purposes, enter the amount reported as gross income of the business from federal Schedule C (Form 1040), Profit or Loss from Business, line 7, as wages on line 1a, column C."
- Engine: answerLines.ts:277-294 adds info.caEmployeeAmounts?.netProfit (col B) or netLoss (col C) together with depreciationColumn(info.businessDepreciationAdjustment, side) without excluding the reclassified business from FTB 3885A. Although activities.ts:32-34 comments that "the taxpayer's stated amounts are taken to leave depreciation out", facts/kinds/caEmployeeClassification.ts:13-16 defines netProfit/netLoss as the reclassified businesses' total net profit/loss (which already reflects federal Schedule C line 13 depreciation). Removing the entire Schedule C net profit/loss already zeroes out Schedule C depreciation for California, so adding FTB 3885A depreciation double-adjusts.
- Effect: A California-reclassified employee with $50,000 gross receipts, $8,000 expenses, and a $2,000 laptop deducted via 100% federal bonus depreciation ($400 CA MACRS; $1,600 FTB 3885A line 8b addition): federal Schedule C net profit is $40,000. Schedule CA adds $50,000 on line 1a col C, subtracts $40,000 on line 3 col B, and erroneously adds $1,600 on line 3 col C — taxing $51,600 on $50,000 of gross income and overstating California AGI by $1,600.
- Who meets this: rare
- Code: `engine/src/state/ca/schedule-ca/answerLines.ts:277`
- Note from the check: Verified in answerLines.ts:277-294, activities.ts:86, and facts/kinds/caEmployeeClassification.ts:13-16.

**schedule-ca-F21** (high confidence). Stale unsupported message on line 3 claims engine does not figure form FTB 3523.

- Text, `ca-540-sched-ca-inst-2025::sec::business-deductions-related-to::b01`: "• Research expense."
- Text, `ftb-pub-1001-2025::sec::enter-on-schedule-ca-540-part-i-or-7::b05`: "Research credit Federal law allows a credit for research expenses and requires that the deduction for research expenses be reduced by the amount of the credit allowed. California law conforms to federal law, but requires the amount of research expenses to be reduced by the amount of the California credit."
- Engine: answerLines.ts:229-230 defines CA_RESEARCH_GAP as "...the California credit is figured on form FTB 3523, which the engine does not figure." However, the engine now figures form FTB 3523 (engine/src/state/ca/3523/figures.ts) and wires caResearchDeductionReduction into activities.ts:137 and answerLines.ts:251-256. The stale message still surfaces whenever a taxpayer claims a federal research credit without a California research credit fact (e.g., research performed outside California).
- Effect: no dollars — line 3 returns unsupported (guarded) when a federal research credit exists without a California research credit fact, but the unsupported message inaccurately claims the engine does not figure form FTB 3523.
- Who meets this: rare
- Code: `engine/src/state/ca/schedule-ca/answerLines.ts:229`
- Note from the check: Verified stale unsupported message CA_RESEARCH_GAP at answerLines.ts:229-230 despite 3523/figures.ts and activities.ts:137.

**schedule-ca-F22** (high confidence). Line 5 silently assumes zero California adjustment for nonpassive or gain-producing Schedule K-1s when FTB 3801 does not file.

- Text, `ca-540-sched-ca-inst-2025::sec::line-5-rental-real-estate-royalties-partnerships-s-corporations-trusts-etc::b01`: "Adjustments to federal income or loss you reported in column A generally are necessary because of the difference between California and federal law relating to depreciation methods, special credits, and accelerated write-offs."
- Text, `ca-540-sched-ca-inst-2025::sec::line-5-rental-real-estate-royalties-partnerships-s-corporations-trusts-etc::b02`: "LLCs that are classified as partnerships for California purposes and limited liability partnerships (LLPs) are subject to the same rules as other partnerships. LLCs report distributive items to members on Schedule K‑1 (568), Member's Share of Income, Deductions, Credits, etc. LLPs report to partners on Schedule K-1 (565), Partner's Share of Income, Deductions, Credits, etc."
- Engine: When FTB 3801 files, 3801/formScope.ts:69-70 and 180 guard any return containing a Schedule K-1 using K1_WORKSHEET_GAP ("the engine does not read California K-1 amounts"). When FTB 3801 does not file (e.g., a nonpassive partnership/LLC/S-corporation/trust Schedule K-1 or a passive K-1 with net income), answerLines.ts:137-142 (line5Column) never checks for Schedule K-1s on the return; it evaluates only rentalDepreciationAdjustment and K-1 special credit reductions (FTB 3547/3814/3820/3831) and silently outputs blank ($0 adjustment), ignoring California Schedule K-1 (565/568/100S/541) column (c) adjustments.
- Effect: A partner or LLC member with a nonpassive Schedule K-1 reporting $80,000 federal ordinary income after $10,000 federal bonus depreciation ($2,000 California MACRS; $8,000 column (c) addition on Schedule K-1 (568)): FTB 3801 does not file, and Schedule CA line 5 column C outputs blank instead of $8,000 (or unsupported), understating California AGI by $8,000.
- Who meets this: common
- Code: `engine/src/state/ca/schedule-ca/answerLines.ts:137`
- Note from the check: Verified in answerLines.ts:137-142 vs. 3801/formScope.ts:69-70, 180 (K1_WORKSHEET_GAP only applies when FTB 3801 files).

**schedule-ca-F23** (high confidence). Real estate professional's Form 4835 farm rental loss wrongly excluded from FTB 3801 trigger, leaving Schedule CA line 5 unadjusted.

- Text, `ca-540-sched-ca-inst-2025::sec::line-5-rental-real-estate-royalties-partnerships-s-corporations-trusts-etc::b01`: "California law does not conform to federal law for material participation in rental real estate activities. Beginning in 1994, and for federal purposes only, rental real estate activities conducted by persons in real property business are not automatically treated as passive activities. Get form FTB 3801 for more information."
- Text, `ca-rtc-2025::sec::s17561::a`: "(a) Section 469(c)(7) of the Internal Revenue Code, relating to special rules for taxpayers in real property business, shall not apply."
- Text, `ca-3801-inst-2025::sec::material-participation-in-real-property-business-irc-section-469-c-7::b01`: "California did not conform to this provision. For California purposes, all rental activities are passive activities."
- Engine: Although 3801/californiaRentals.ts:84-92 correctly treats Schedule E Part I rentals as passive for California even for real estate professionals, 3801/formScope.ts:112-115 excludes Form 4835 farm rentals with farm.nonpassive === true (set by federal 4835/result.ts:60-64 when realEstateProfessional && materiallyParticipated under IRC § 469(c)(7)) from FTB 3801's triggers. When the taxpayer has no other passive loss activity, form-3801 does not file (bypassing FARM_GAP), and Schedule CA line 5 (answerLines.ts:137-142) enters the non-3801 branch and silently returns blank ($0 addition).
- Effect: A real estate professional with $200,000 federal AGI (over the $150,000 active-participation phaseout) who materially participates in a Form 4835 farm rental with a $20,000 loss deducts $20,000 on federal Schedule E line 40; California treats the rental as passive under R&TC § 17561(a) and disallows the $20,000 loss (requiring a $20,000 addition on Schedule CA line 5 col C via FTB 3801), but FTB 3801 fails to trigger and Schedule CA line 5 col C outputs blank, understating California AGI by $20,000.
- Who meets this: rare
- Code: `engine/src/state/ca/3801/formScope.ts:112`
- Note from the check: Verified in 3801/formScope.ts:112-115 and federal/4835/result.ts:60-64 (excludes real estate professional Form 4835 farm rental losses despite R&TC § 17561(a) nonconformity to IRC § 469(c)(7)).

**schedule-ca-F24** (high confidence). Line 8z drops carryover/trust (3504).

- Text, `ca-540-sched-ca-inst-2025::sec::line-8-other-income::b05`: "Identify the type of income reported in the space provided. If there is more than one item to report on line 8z, attach a statement that lists each item and enter the total of all individual items in column B or column C as instructed below."
- Text, `ca-540-sched-ca-inst-2025::sec::line-8-other-income::b13`: "Enter the excess business losses carryover from prior years on line 8z, column B, and write "excess business losses carryover from prior years" on the space provided for line 8z."
- Engine: In excessBusinessLoss.ts:76-85, line8zColumnB checks alone = info.childIncomeLine8z === undefined && !numberOrBlank(form["1.line.b8z_federal"]); when FTB 3504 exempt per capita income populates 1.line.b8z_federal, alone is false, so it discards the FTB 3461 carryover and returns unsupported(LINE_8Z_SUBTRACTIONS_GAP). Then tribalExemption.ts:122-124 catches LINE_8Z_SUBTRACTIONS_GAP and returns only exempt.line8z, silently dropping the carryover subtraction while line 8z description still prints both labels. Identically on column C, trustDistribution.ts:52-53 returns unsupported(LINE_8Z_ADDITIONS_GAP) when 1.line.b8z_federal holds per capita income, and tribalExemption.ts:139-141 replaces it with blank, silently dropping the FTB 5870A addition.
- Effect: A tribal member with $20,000 of exempt per capita income on line 8z column A and a $50,000 prior-year California excess business loss carryover on FTB 3461 gets a line 8z column B subtraction of $20,000 instead of $70,000, overstating California AGI by $50,000 (or, with a $15,000 FTB 5870A trust accumulation distribution, line 8z column C is blank instead of $15,000, understating California AGI by $15,000).
- Who meets this: rare
- Code: `engine/src/state/ca/schedule-ca/tribalExemption.ts:124`
- Note from the check: Verified in excessBusinessLoss.ts:76-85, trustDistribution.ts:52-53, and tribalExemption.ts:122-124, 139-141.

**schedule-ca-F25** (high confidence). Line 8p col B early.

- Text, `ca-540-sched-ca-inst-2025::sec::line-8-other-income::b04`: "Enter the amount of the federal excess business loss adjustment included on line 8p, column A, on line 8p, column B."
- Text, `ca-540-sched-ca-inst-2025::sec::line-8-other-income::b04`: "If you are a noncorporate taxpayer and your net losses from all of your trades or businesses are more than $313,000 ($626,000 for married/RDP taxpayers filing a joint return), get form FTB 3461 to figure the excess business loss adjustment for California purposes."
- Engine: excessBusinessLoss.ts:53-61 (line8pColumnB) blocks only when line8pColumnC returns an Unsupported object; when line8pColumnC returns undefined because FTB 3461 is waiting on inputs (such as prior-year carryover or prior-year adjustments, which resolve3461Info asks of every FTB 3461 filer), line8pColumnB prints the full federal line 8p subtraction while column C remains blank—contradicting its own comment ('column A, which prints only with column C (alone it would drop the add-back)').
- Effect: For a single filer with a $400,000 Schedule C loss and an $87,000 federal Form 461 add-back on Schedule 1 line 8p, while FTB 3461 waits for ca_business_loss_limit.prior_year_carryover, line 8p column B subtracts $87,000 with column C blank, understating California AGI on Form 540 line 17 by $87,000.
- Who meets this: common
- Code: `engine/src/state/ca/schedule-ca/excessBusinessLoss.ts:53`
- Note from the check: Verified in excessBusinessLoss.ts:42-61 and 3461/resolveInfo.ts:70-73 (line8pColumnB commits federal subtraction while line8pColumnC returns undefined waiting on FTB 3461 inputs).

**schedule-ca-F27** (high confidence). Line 9b3 double-deducts with 3805V.

- Text, `ca-540-sched-ca-inst-2025::sec::line-9b3-nol-deduction-from-form-ftb-3805z-ftb-3807-or-ftb-3809::b01`: "Enter in column B the total NOL figured on the following forms: • FTB 3805Z, Enterprise Zone Deduction and Credit Summary, line 3b • FTB 3807, Local Agency Military Base Recovery Area Deduction and Credit Summary, line 3b • FTB 3809, Targeted Tax Area Deduction and Credit Summary, line 3b"
- Text, `ca-540-sched-ca-inst-2025::sec::line-9b2-nol-deduction-from-form-ftb-3805v::b01`: "The allowable NOL carryover under California law is different from the allowable NOL carryover under federal law. If you have a California NOL carryover from prior years, enter the total allowable California NOL carryover deduction for the current year from form FTB 3805V, Part III, line 2,"
- Engine: 3805v/figures.ts:55-61 computes FTB 3805V modified taxable income from LINE_10_SUBTRACTIONS_BEFORE_NOL, which omits line 9b3. While 3809/figures.ts:121 guards FTB 3809 + FTB 3805V and nolDeduction.ts:94 guards FTB 3807 + line 9b2, neither nolDeduction.ts:76-83 nor 3805z/figures.ts guards simultaneous FTB 3805Z + FTB 3805V deductions, and nolDeduction.ts:94 does not check line 9b1 (FTB 3805V disaster loss carryover).
- Effect: A taxpayer with $100,000 of California taxable income (all from a former Enterprise Zone business), a $100,000 FTB 3805Z NOL carryover, and a $100,000 FTB 3805V NOL carryover deducts $100,000 on line 9b3 column B and $100,000 on line 9b2 column B ($200,000 total subtraction), driving California AGI to -$100,000 and improperly consuming $100,000 of FTB 3805V carryover.
- Who meets this: rare
- Code: `engine/src/state/ca/schedule-ca/nolDeduction.ts:76`
- Note from the check: Verified in nolDeduction.ts:76-95, 3805v/figures.ts:55-61, 3805z/figures.ts:111-122, and 3809/figures.ts:121.

**schedule-ca-F28** (medium confidence). Line 6 omits Form 8881.

- Text, `ca-540-sched-ca-inst-2025::sec::line-6-farm-income-or-loss::b01`: "Adjustments to federal income or loss you report in column A generally are necessary because of the difference between California and federal law relating to depreciation methods, special credits, NOLs, and accelerated write‑offs."
- Text, `ca-rtc-2025::sec::s17024.5::b-9`: "(9) Federal tax credits and carryovers of federal tax credits."
- Text, `usc-26-2025::sec::s45e::e-2`: "(2) Disallowance of deduction.—No deduction shall be allowed— (A) for that portion of the qualified startup costs paid or incurred for the taxable year which is equal to so much of the portion of the credit determined under subsection (a) as is properly allocable to such costs, and (B) for that portion of the employer contributions by the employer for the taxable year which is equal to so much of the credit increase determined under subsection (f) as is properly allocable to such contributions."
- Engine: farm.ts:362-374 (withPlanCredits) reduces a farm's federal Schedule F expenses by Form 8881 lines 5 and 6g under IRC § 45E(e)(2). Because California does not incorporate IRC § 45E (R&TC § 17201) and excludes federal tax credits (R&TC § 17024.5(b)(9)), the federal credit disallowance does not apply in California; however, answerLines.ts:330-346 (line6Column) neither restores Form 8881's Schedule F reduction in column B nor guards it as unsupported (FTB instructions are silent on Form 8881).
- Effect: A California farmer claiming a $5,000 federal Form 8881 line 5 pension startup credit has Schedule F expenses reduced by $5,000 federally and receives $0 subtraction on Schedule CA line 6 column B, overstating California AGI by $5,000.
- Who meets this: rare
- Code: `engine/src/state/ca/schedule-ca/answerLines.ts:330`
- Note from the check: Verified in facts/kinds/farm.ts:362-374 and answerLines.ts:330-346 (note: activitiesOnReturn.ts:229-230 similarly sets californiaAddsBack: false for Form 8881 on Schedule C line 3).

**schedule-ca-F29** (high confidence). Line 8z ignores state-exempt treaties.

- Text, `ca-540-sched-ca-inst-2025::sec::line-8-other-income::b15`: "Tax treaty – If you are claiming a tax treaty exemption on federal Schedule 1 (Form 1040), enter that amount on line 8z, column C as a positive number, unless it is specifically exempted for state purposes."
- Engine: treatyExemption.ts:49-82 unconditionally adds back every negative other_income.other_items entry marked treatyExempt: true on line 8z column C, with no input field or guard for the 'unless it is specifically exempted for state purposes' exception (acknowledged in treatyExemption.ts:17-18).
- Effect: A taxpayer claiming a $10,000 federal treaty exemption on Schedule 1 line 8z for income specifically exempted for California state purposes gets a $10,000 addition on Schedule CA line 8z column C, overstating California AGI by $10,000.
- Who meets this: rare
- Code: `engine/src/state/ca/schedule-ca/treatyExemption.ts:70`
- Note from the check: Verified in treatyExemption.ts:17-18, 49-82 (unconditionally adds back every marked treaty exemption without asking or guarding state-exempt treaties).

**schedule-ca-F39** (high confidence). Part II lines 1–16 col A and line 5e silently treat unsupported or waiting Schedule A lines as $0.

- Text, `ca-540-sched-ca-inst-2025::sec::line-1-through-line-16::b01`: "Enter on line 1 through line 16 the same amounts you entered on your federal Schedule A (Form 1040), line 1 through line 16."
- Text, `ca-540-sched-ca-inst-2025::sec::line-5a-state-and-local-taxes::b01`: "Line 5e – The federal deduction for state and local tax is limited to $40,000 ($20,000 for married filing separately) for the aggregate of state and local income taxes and property taxes. California does not conform. If your deduction was limited under federal law, enter an adjustment on line 5e,"
- Engine: Part II lines 1–16 col A copy federal Schedule A via numberOrBlank(), converting any upstream unsupported or waiting Schedule A line into undefined ($0 in total_itemized_17_federal), and waitsWithIncreasedStandard only propagates disasterLossGap. Specifically: (1) when Schedule A line 5e returns unsupported (Form 2555 SALT MAGI or Form 4563), Schedule CA leaves lines 5e col A, 5e col C, and 7 col A blank while lines 5e col B and 7 col B still subtract full state/local income tax from line 5a; (2) when Schedule A lines 8a/8e/10/17 wait on a mortgage over the $750,000 limit or Form 8396 gap, or when Schedule A line 11 (non-60% K-1 charity) or line 16 (impairmentGap) returns unsupported, Schedule CA line 17 col A and line 30 still compute a numeric total omitting those deductions and feed Form 540 line 18.
- Effect: An itemizing Form 2555 filer with $20,000 mortgage interest, $10,000 state income tax (line 5a), and $6,000 real estate tax (line 5b): Schedule A line 5e returns unsupported, so Schedule CA computes line 17 col A = $20,000, col B = $10,000, col C = blank, yielding line 18 = $10,000 instead of $26,000 ($16,000 too low — dropping all $6,000 real estate tax and subtracting $10,000 state income tax from mortgage interest). Similarly, a taxpayer with a post-2017 mortgage over $750,000 ($45,000 interest) and $10,000 real estate tax gets Form 540 line 18 = $10,000 instead of waiting/blocking, dropping $45,000 of mortgage interest.
- Who meets this: Common for taxpayers with a mortgage over $750,000, and reachable for any itemizer filing Form 2555, Form 4563, non-60% K-1 charitable gifts, or Form 2106 impairment gaps.
- Code: `engine/src/state/ca/schedule-ca/bindings.ts:398`
- Note from the check: Verified in schedule-ca/bindings.ts:59-70, 381-580, increasedStandard.ts:14-19, and federal/schedule-a/bindings.ts:158-275 (cross-form unsupported/waiting Schedule A lines silently coerced to $0).

**schedule-ca-F41** (high confidence). Part II, line 9 FTB 3526 does not trigger when California-only investment fees break the Who Must File exception.

- Text, `ca-540-sched-ca-inst-2025::sec::line-9-investment-interest::b01`: "Your California deduction for investment interest expense may be different from your federal deduction. Use form FTB 3526, Investment Interest Expense Deduction, to figure the amount to enter on line 9, column B or column C."
- Text, `ca-3526-inst-2025::sec::b-who-must-file::b01`: "Exception: You do not have to file form FTB 3526 if all of the following apply: • Your only investment income was from interest or dividends. • You have no other deductible expenses connected with the production of interest or dividends. • Your investment interest expense is not more than your investment income. • You have no disallowed investment interest expense from 2024."
- Engine: Schedule CA Part II line 9 cols B and C read FTB 3526 lines 8–10, and FTB 3526 line 5 (3526/bindings.ts:112-118) properly subtracts California investment fees from Schedule CA Part II lines 21 and 25. However, resolve3526Info (3526/resolveInfo.ts:58-62) checks only investmentExpenses === 0 (the federal Form 4952 fact) and ignores misc_deductions.investment_fees (caInvestmentFees) when testing the Who Must File exception. When Form 4952 does not file and investment interest does not exceed gross California interest/dividends, FTB 3526 does not file and Schedule CA line 9 col B stays blank.
- Effect: Single taxpayer with $50,000 AGI (2% floor = $1,000), $2,500 ordinary interest, $2,000 investment interest paid, $0 Form 4952 expenses, $0 carryover, and $2,500 California investment fees (Schedule CA line 21 = $2,500, line 25 = $1,500): California net investment income is $2,500 − $1,500 = $1,000, capping the California deduction at $1,000 vs. $2,000 federally and requiring $1,000 on line 9 col B. Because FTB 3526 does not trigger, line 9 col B is blank ($0), overstating California itemized deductions by $1,000.
- Who meets this: Reachable for any California itemizer with investment interest expense and investment advisory/management fees (misc_deductions.investment_fees) who qualifies for the federal Form 4952 no-file exception.
- Code: `engine/src/state/ca/3526/resolveInfo.ts:58`
- Note from the check: Verified in 3526/resolveInfo.ts:58-62 and 3526/bindings.ts:112-118 (FTB 3526 auto-trigger exception ignores misc_deductions.investment_fees).

**schedule-ca-F44** (high confidence). Part II, line 12 FTB 3503 path bypasses California's 30%-of-AGI limit on qualified conservation easements.

- Text, `ca-540-sched-ca-inst-2025::sec::line-12-other-than-by-cash-or-check::b01`: "Under federal law, the amount of qualified conservation contribution deductions allowed is no more than 50% of federal AGI. California law limits the amount of qualified conservation contribution deductions to no more than 30% of federal AGI."
- Text, `ca-rtc-2025::sec::s17250.1::c`: "(c) Section 170(b)(1)(E)(vi) of the Internal Revenue Code as it read on January 1, 2015, relating to termination, shall apply."
- Text, `usc-26-2025::sec::s170::b-1-C-i`: "the total amount of contributions of such property which may be taken into account under subsection (a) for any taxable year shall not exceed 30 percent of the taxpayer's contribution base for such year."
- Engine: The engine accepts qualified conservation easements via noncashGifts.ts (propertyType: 'conservation'). When FTB 3503 has no linked gifts, line 12 col B returns unsupported(LINE_12_SUBTRACTIONS_GAP). However, when FTB 3503 has a linked noncash gift, naturalHeritageLine12Subtraction (naturalHeritage.ts:67-68) checks only whether Schedule A line 14 exceeds 50% of federal AGI (CALIFORNIA_CONTRIBUTION_LIMIT_RATE = 0.5) and returns Math.min(federalLine12, sum(...amounts)) without checking whether qualified conservation contributions exceed California's 30%-of-AGI limit.
- Effect: A taxpayer with $100,000 federal AGI, a linked FTB 3503 gift with a $5,000 federal Form 8283 deduction, and a separate $40,000 qualified conservation easement (propertyType: 'conservation'): total gifts ($45,000) are within 50% of federal AGI, so naturalHeritage.ts enters only $5,000 on line 12 col B and allows all $40,000 of the conservation easement instead of capping it at 30% ($30,000), overstating California itemized deductions by $10,000.
- Who meets this: Rare (requires an FTB 3503 Natural Heritage Preservation Credit gift together with a qualified conservation easement gift exceeding 30% of federal AGI).
- Code: `engine/src/state/ca/schedule-ca/naturalHeritage.ts:67`
- Note from the check: Verified in naturalHeritage.ts:67-68, facts/kinds/noncashGifts.ts:35, and schedule-a/resolveInfo.ts:220-222 (FTB 3503 path tests only 50% limit and bypasses California's 30% conservation easement limit).

**schedule-ca-F47** (high confidence). Part II line 30 ignores MFS spouse itemizing and allows the California standard deduction.

- Text, `ca-540-sched-ca-inst-2025::sec::line-29-california-itemized-deductions::b03`: "If married or an RDP and filing a separate tax return, you and your spouse/RDP must either both itemize your deductions (even if the itemized deductions of one spouse/RDP are less than the standard deduction) or both take the standard deduction."
- Text, `ca-540-sched-ca-inst-2025::sec::line-30-amount-from-line-29-or-standard-deduction::b01`: "If your filing status is married/RDP filing separately and your spouse itemizes, enter the amount from line 29 (even if the standard deduction is larger)."
- Text, `ca-rtc-2025::sec::s17073.5::c`: "Section 63(c)(6)of the Internal Revenue Code, relating to certain individuals not eligible for the standard deduction, shall apply, except as otherwise provided."
- Text, `usc-26-2025::sec::s63::c-6`: "(A) a married individual filing a separate return where either spouse itemizes deductions,"
- Engine: 5.page2.total_itemized_30_standard_or_itemized unconditionally looks up the California standard deduction ($5,706 for married_filing_separately) and returns atLeast(stdDed, typeof line29 === "number" ? line29 : 0), ignoring filing_status.spouse_itemizes (even though Form 1040 resolves and enforces spouseItemizesSeparately) with no guard. Form 540 line 18 then copies line 30 directly.
- Effect: An MFS taxpayer whose spouse itemizes (filing_status.spouse_itemizes = true) with $2,000 of California itemized deductions on Schedule CA Part II line 29: line 30 enters $5,706 instead of $2,000, overstating Form 540 line 18 deductions by $3,706 and understating California taxable income by $3,706.
- Who meets this: common
- Code: `engine/src/state/ca/schedule-ca/bindings.ts:574`
- Note from the check: Verified in schedule-ca/bindings.ts:574-580 (ignores filing_status.spouse_itemizes and allows California standard deduction for MFS spouse whose spouse itemizes).

**schedule-ca-F48** (high confidence). Itemized Deductions Worksheet leaves line 29 blank whenever Schedule A line 16 is filled, causing line 30 to silently fall back to the standard deduction.

- Text, `ca-540-sched-ca-inst-2025::sec::itemized-deductions-worksheet::b01`: "1. Amount from Schedule CA (540), Part II, line 28. 2. Add the amounts on federal Schedule A (Form 1040), line 4, line 9, and line 15 plus any gambling losses included on line 16, if applicable."
- Engine: When federal AGI exceeds the filing-status threshold, itemizedDeductionsWorksheet (itemizedWorksheet.ts:39) checks `if (input.scheduleALine16 !== undefined) return undefined;` instead of adding gambling losses (which Schedule A already computes separately from info.gamblingLosses and Schedule 1 line 8b) or returning unsupported. Because line 29 returns undefined (blank, not unsupported), line 30 (bindings.ts:579) treats line 29 as 0 and returns the California standard deduction ($5,706 or $11,412), which Form 540 line 18 copies directly.
- Effect: A single itemizer with $300,000 federal AGI (over the $252,203 threshold), $40,000 of mortgage interest and real estate taxes, and $5,000 of gambling losses on federal Schedule A line 16 (matching $5,000 winnings): Schedule CA line 28 is $45,000, worksheet line 2 is $5,000, line 4 is $32,000, line 8 is $2,868, and line 29 should be $42,132. The engine blanks line 29 with no unsupported flag and silently enters the $5,706 standard deduction on line 30 and Form 540 line 18, understating California deductions by $36,426.
- Who meets this: common
- Code: `engine/src/state/ca/schedule-ca/itemizedWorksheet.ts:39`
- Note from the check: Verified in itemizedWorksheet.ts:39, schedule-ca/bindings.ts:574-580, and 540/taxableIncome.ts:81-83 (filled Schedule A line 16 returns undefined on line 29, causing line 30 and Form 540 line 18 to silently fall back to standard deduction).

**schedule-ca-F49** (high confidence). Part II line 30 uses the full standard deduction for claimable dependents without applying or guarding the dependent worksheet.

- Text, `ca-540-sched-ca-inst-2025::sec::line-29-california-itemized-deductions::b03`: "Also, if someone else can claim you as a dependent, claim the greater of the standard deduction or your itemized deductions. See the instructions for "California Standard Deduction Worksheet for Dependents" within 540 Booklet to figure your standard deduction."
- Text, `ca-540-inst-2025::sec::california-standard-deduction-worksheet-for-dependents::b01`: "Use this worksheet only if your parent, or someone else, can claim you (or your spouse/RDP) as a dependent on their return. Use whole dollars only. 1. Enter your earned income from line 2 of the "Standard Deduction Worksheet for Dependents" in the instructions for federal Form 1040 or 1040-SR. 2. Minimum standard deduction: $1,350.00. 3. Enter the larger of line 1 or line 2 here. 4. Enter the amount shown for your filing status: Single or married/RDP filing separately, enter $5,706. Married/RDP filing jointly, head of household, or qualifying surviving spouse/RDP, enter $11,412. 5. Standard deduction. Enter the smaller of line 3 or line 4 here and on Form 540, line 18."
- Text, `ca-rtc-2025::sec::s17073.5::c`: "Section 63(c)(5) of the Internal Revenue Code, relating to limitations on the standard deduction of certain dependents,"
- Engine: 5.page2.total_itemized_30_standard_or_itemized unconditionally looks up the full non-dependent standard deduction ($5,706 Single/MFS, $11,412 MFJ/HOH/QSS) via lookupStandardDeduction and compares it to line 29, with no dependent standard deduction worksheet and no guard even though ca_return.claimable_as_dependent exists in engine/src/facts/kinds/caDependentOfAnother.ts (Form 540 header.claimed_as_dependent is marked unsupported, but Schedule CA line 30 and Form 540 line 18 are not guarded).
- Effect: A single taxpayer who can be claimed as a dependent on another return, with $0 earned income, $10,000 of investment income, and $3,000 of California itemized deductions on line 29: the dependent standard deduction is $1,350, so line 30 should be $3,000 (itemized). The engine instead compares $3,000 against $5,706 and enters $5,706 on line 30 (and Form 540 line 18), overstating deductions by $2,706 (or by $4,356 when itemized deductions are $0).
- Who meets this: common
- Code: `engine/src/state/ca/schedule-ca/bindings.ts:574`
- Note from the check: Verified in schedule-ca/bindings.ts:574-580, facts/kinds/caDependentOfAnother.ts:9-12, and 540/bindings.ts:304-305 (California counterpart to 1040-F41, with distinct R&TC § 17073.5(c) dependent standard deduction worksheet and existing ca_return.claimable_as_dependent fact).

**schedule-ca-F50** (high confidence). Part II line 21 accepts only investment fees and omits other section 212 income-production expenses without a guard.

- Text, `ca-540-sched-ca-inst-2025::sec::line-21-other-expenses::b01`: "Enter the total amount you paid to produce or collect taxable income and manage or protect property held for earning income. List the type of each expense next to line 21 and enter the total of these expenses on line 21."
- Text, `usc-26-2025::sec::s212::1`: "(1) for the production or collection of income;"
- Text, `cfr-26-2025::sec::s1.67-1t::a-1-ii`: "(ii) Expenses for the production or collection of income for which a deduction is otherwise allowable under section 212 (1) and (2), such as investment advisory fees, subscriptions to investment advisory publications, certain attorneys' fees, and the cost of safe deposit boxes,"
- Engine: 5.page2.job_expenses_21_amount reads only info.caInvestmentFees (misc_deductions.investment_fees) when Schedule A line 17 is defined, and 5.page2.job_expenses_21_type hardcodes 'Investment fees'. Unlike lines 19 and 20 (which are in SCHEDULE_CA_UNSUPPORTED), line 21 is bound with no guard for other IRC § 212(1)-(2) expenses such as legal/accounting fees or safe deposit boxes. (Employee-property casualty/theft losses on Form 4684 lines 32/38b and Form 4797 line 18a are guarded upstream as unsupported on those forms.)
- Effect: A California itemizer with $100,000 federal AGI (2% floor = $2,000), $2,500 of investment fees, and $1,000 of deductible legal fees to collect taxable income: line 21 enters $2,500 instead of $3,500, making line 25 $500 instead of $1,500 and understating California itemized deductions by $1,000.
- Who meets this: only with an input the engine lacks
- Code: `engine/src/state/ca/schedule-ca/bindings.ts:518`
- Note from the check: Verified in schedule-ca/bindings.ts:518-526 (line 21 binds only caInvestmentFees and hardcodes 'Investment fees' without guarding other IRC § 212(1)-(2) expenses).

## Class 2: two texts disagree and the engine follows one

**schedule-ca-F9** (high confidence). RDP AGI base for limitations: Schedule CA instructions specify combined individual IRS AGI while R&TC § 17024.5(h)(2)(B) specifies recomputed joint federal AGI.

- Text, `ca-540-sched-ca-inst-2025::sec::general-information::b22`: "Registered Domestic Partners (RDPs) – RDPs will compute their limitations based on the combined federal adjusted gross income (AGI) of each partner's individual tax return filed with the Internal Revenue Service (IRS)."
- Text, `ca-540-sched-ca-inst-2025::sec::general-information::b23`: "The combined federal AGI used to compute limitations is different from the recalculated federal AGI used on Form 540, line 13. In situations where RDPs have no RDP adjustments, these amounts may be the same."
- Text, `ca-rtc-2025::sec::s17024.5::h-2`: "(B) In the case of registered domestic partners and former registered domestic partners, adjusted gross income, for the purposes of computing limitations based upon adjusted gross income, shall mean the adjusted gross income on a federal tax return computed as if the registered domestic"
- Engine: For Schedule CA Part I Column A (line 21 student loan interest deduction via Schedule RDP Column D, schedule-rdp/worksheet.ts:91-99), the engine follows R&TC § 17024.5(h)(2)(B) by computing AGI-based limitations from recomputed joint federal AGI rather than the sum of each partner's individual IRS federal AGI; Schedule CA Part II is guarded as unsupported on RDP filings (rdpColumnA.ts:58-59).
- Effect: Joint RDPs where Partner A has $110,000 wages and a -$20,000 capital loss (-$3,000 allowed individually -> $107,000 IRS AGI), Partner B has $60,000 wages and a +$20,000 capital gain ($80,000 IRS AGI), and $2,500 student loan interest: under R&TC § 17024.5(h)(2)(B) (the engine), recomputed joint AGI is $170,000 allowing the full $2,500 deduction on line 21 col A; under Schedule CA instructions, combined individual IRS AGI is $187,000 (0.567 phaseout), allowing $1,082 — a $1,418 difference in AGI.
- Who meets this: rare (joint California RDPs whose recomputed joint federal AGI differs from combined individual IRS AGI across an AGI-limitation threshold)
- Code: `engine/src/state/ca/schedule-ca/rdpColumnA.ts:42`
- Note from the check: Verified in schedule-rdp/worksheet.ts:91-99 and schedule-rdp/lines.ts:251-274 (engine follows R&TC § 17024.5(h)(2)(B) recomputed joint AGI rather than Schedule CA instructions' combined individual IRS AGI).

**schedule-ca-F31** (high confidence). FTB 3461 14b vs form.

- Text, `ca-3461-inst-2025::sec::line-14b::b01`: "If you have excess business loss carryover from prior years on line 14b and do not have any current year business loss that is reportable on line 14a, enter the line 14b amount (up to the business income amount) on Schedule CA (540), California"
- Text, `ca-3461-inst-2025::sec::line-16::b01`: "Add line 14c and line 15. If the result on this line is a negative number, this is your excess business loss to be carried forward to 2026."
- Text, `ca-rtc-2025::sec::s17560.5::b-4`: "(4) Section 461(l)(3)(A) of the Internal Revenue Code, as amended by Section 11012(a) of the Tax Cuts and Jobs Act, 2017 (Public Law 115-97), is modified by inserting "(i) the sum of (I) Any prior year carryover excess business losses, plus""
- Engine: 3461/lines.ts:171-174 (carryoverUsed, used by excessBusinessLoss.ts:69) follows FTB 3461's line 14a-16 arithmetic and R&TC § 17560.5(b)(4), deducting Math.min(carryover, atLeast(0, line14a + threshold)) on Schedule CA line 8z column B so that carryover used plus line 16 carried forward equals line 14b.
- Effect: For a single filer ($313,000 threshold) with $100,000 of 2025 business income and a $500,000 prior-year California EBL carryover, the engine subtracts $413,000 on line 8z column B (leaving $87,000 carried forward on line 16); following line-14b::b01 literally subtracts only $100,000 ($313,000 higher California AGI while line 16 still carries only $87,000 forward).
- Who meets this: rare
- Code: `engine/src/state/ca/3461/lines.ts:171`
- Note from the check: Verified in 3461/lines.ts:161-174 (explicit author decision following FTB 3461 form arithmetic and R&TC § 17560.5(b)(4) over literal line-14b::b01 wording).

**schedule-ca-F32** (high confidence). 3805V disaster suspension scope conflict.

- Text, `ca-3805v-inst-2025::sec::part-iii-limitations::b02`: "However, taxpayers with net business income or modified AGI of less than $1,000,000 or with disaster loss carryovers are not affected by the NOL suspension rules."
- Text, `ca-rtc-2025::sec::s17207.14::c`: "Unless specifically provided otherwise, any law, other than Section 17276, that suspends, defers, reduces, or otherwise diminishes the deduction of a net operating loss shall not apply to a net operating loss attributable to the loss described in subdivision (a)."
- Text, `ca-3805v-inst-2025::sec::declared-disasters::b14`: "Any law that suspends, defers, reduces, or otherwise diminishes the deduction of an NOL shall not apply to an NOL attributable to these specified disaster losses."
- Engine: 3805v/figures.ts:163-190 (feeding Schedule CA lines 9b1 and 9b2 via nolDeduction.ts:49, 130-131) follows R&TC § 17207.14(c) and declared-disasters::b14, allowing disaster loss carryover rows on line 9b1 while suspending regular NOL carryover rows on line 9b2 when net business income and modified AGI are at least $1,000,000.
- Effect: For a taxpayer with at least $1,000,000 of net business income and modified AGI, a $20,000 disaster loss carryover, and a $100,000 regular NOL carryover, the engine allows $20,000 on line 9b1 and $0 on line 9b2; reading part-iii-limitations::b02 literally would also allow the $100,000 regular NOL on line 9b2 ($100,000 lower California AGI).
- Who meets this: rare
- Code: `engine/src/state/ca/3805v/figures.ts:163`
- Note from the check: Verified in 3805v/figures.ts:162-190 (explicit author decision following R&TC § 17207.14(c) and declared-disasters::b14 over literal part-iii-limitations::b02 wording).

**schedule-ca-F33** (high confidence). Line 8c disposition/date text mismatch.

- Text, `ca-540-sched-ca-inst-2025::sec::line-8-other-income::b01`: "Mortgage forgiveness debt relief – California law does not conform to federal law regarding the exclusion of income from discharge of indebtedness from the disposition of your principal residence occurring after December 31, 2017. Enter the amount of discharge on line 8c, column C."
- Text, `ca-rtc-2025::sec::s17144.5::a`: "(2) Section 108(a)(1)(E) of the Internal Revenue Code is modified by substituting "before January 1, 2015," in lieu of clauses (i) and (ii)."
- Engine: canceledDebt.ts:35-39 follows R&TC § 17144.5(a)(2) by adding back the entire federal Form 982 line 1e qualified principal residence indebtedness exclusion on line 8c column C whether or not the discharge resulted from a disposition of the home (including loan modifications where the taxpayer keeps the home).
- Effect: On a 2025 mortgage principal reduction (no disposition) excluding $30,000 on federal Form 982 line 1e, the engine adds back $30,000 on line 8c column C; reading the instruction's 'from the disposition' wording literally would add back $0 ($30,000 lower California AGI). The 'after December 31, 2017' vs. 'before January 1, 2015' cutoff difference changes no dollars for 2025.
- Who meets this: rare
- Code: `engine/src/state/ca/schedule-ca/canceledDebt.ts:35`
- Note from the check: Reclassified from Class 3 to Class 2: Schedule CA line 8c instructions ('from the disposition of your principal residence') disagree with R&TC § 17144.5(a)(2) + IRC § 108(a)(1)(E) (all qualified principal residence discharges including non-disposition loan modifications), and canceledDebt.ts:35-39 follows the statute; the 2017 vs. 2015 cutoff date misstatement has no 2025 dollar impact.

**schedule-ca-F38** (high confidence). Part I, line 21 Student Loan Interest Deduction Worksheet lines 1 and 3 disagree with Cal. R&TC § 17140.5(d).

- Text, `ca-540-sched-ca-inst-2025::sec::line-11-through-line-25::b04`: "Enter the total amount from Schedule CA (540), line 21, column A. If the amount on line 1 is zero, STOP."
- Text, `ca-540-sched-ca-inst-2025::sec::line-11-through-line-25::b05`: "Add federal Schedule 1 (Form 1040), line 21 (student loan interest deduction) to federal Form 1040 or 1040-SR, line 11b (AGI). Enter the result here."
- Text, `ca-rtc-2025::sec::s17140.5::d`: "references to "adjusted gross income" for purposes of computing limitations based upon adjusted gross income, shall mean the amount required to be shown as adjusted gross income on the federal tax return for the same taxable year reduced by the amount of the compensation for military service"
- Engine: Follows the Schedule CA worksheet's literal line 3 formula (sectionC.ts:41-47: 'Its line 3 (federal AGI plus Schedule 1 line 21) is the federal worksheet's modified AGI, so line 8 equals the federal deduction and column C is blank') and always returns undefined (blank) for 2.line.c21_additions on non-RDP returns, without modeling the military spouse exception.
- Effect: For a MFJ couple with $210,000 federal AGI (including $80,000 non-CA-domiciled military pay) and $2,500 student loan interest, federal line 21 is $0, so the worksheet line 1 stop rule and engine allow $0 instead of $2,500 under Cal. R&TC § 17140.5(d) (AGI reduced to $130,000). For a MFJ couple with $185,000 federal AGI (including $40,000 non-CA military pay) and $2,500 interest, federal line 21 is $1,250, and literal worksheet line 3 ($186,250) and the engine yield $0 in col C instead of $1,250 under R&TC § 17140.5(d) (MAGI reduced to $146,250).
- Who meets this: Only with an input the engine lacks on Form 540 (spouse of a non-California domiciled military taxpayer residing in a community property state; RDPs are guarded by schedule-ca-C03).
- Code: `engine/src/state/ca/schedule-ca/sectionC.ts:47`
- Note from the check: Verified in sectionC.ts:41-47 (engine follows literal Schedule CA Student Loan Interest Deduction Worksheet lines 1 and 3, disagreeing with R&TC § 17140.5(d) military-pay AGI reduction).

**schedule-ca-F42** (high confidence). Part II, line 11 College Access Tax Credit instruction ('amount used to calculate credit') disagrees with Pub. 526 and Cal. R&TC § 17053.87(c)(2).

- Text, `ca-540-sched-ca-inst-2025::sec::line-11-gifts-by-cash-or-check::b01`: "College Access Tax Credit – If you deducted a charitable contribution amount for the College Access Tax Credit Fund on your federal Schedule A (Form 1040) and are claiming the College Access Tax Credit on your Form 540, enter the amount used to calculate the College Access Tax Credit on line 11,"
- Text, `irs-pub-526-2025::sec::deductible-as::b04`: "If you make a payment or transfer property to or for the use of a qualified organization and receive or expect to receive a state or local tax credit in return, then the amount treated as a charitable contribution deduction is reduced by the amount of the state or local tax credit you receive or expect to receive in consideration for your payment or transfer, but an exception may apply."
- Text, `ca-rtc-2025::sec::s17053.87::c`: "(2) A deduction shall not be allowed under this part for amounts taken into account under this section in calculating the credit allowed by this section."
- Engine: Per an explicit author decision (collegeAccessGift.ts:36-75), follows federal Pub. 526 and Cal. R&TC § 17053.87(c)(2): enters only the stated portion of the College Access contribution actually deducted in federal Schedule A line 11 (capped at Schedule A line 11), rather than the full gross contribution used to compute the 50% credit.
- Effect: For a $20,000 College Access contribution ($10,000 50% credit, $10,000 deducted federally per Pub. 526) plus $15,000 of unrelated cash gifts ($25,000 on line 11 col A): the engine enters $10,000 in col B (leaving $15,000 California deduction), whereas following the literal Schedule CA instruction ('amount used to calculate the credit') would enter $20,000 in col B, reducing California itemized deductions to $5,000 ($10,000 lower).
- Who meets this: Rare (applies to itemizers claiming the California College Access Tax Credit on FTB 3592).
- Code: `engine/src/state/ca/schedule-ca/collegeAccessGift.ts:58`
- Note from the check: Verified in collegeAccessGift.ts:36-75 (explicit author decision following Pub. 526 and R&TC § 17053.87(c)(2) over literal Schedule CA line 11 instruction wording).

**schedule-ca-F46** (high confidence). Part II, line 16 instruction denying temporary-duty (>1 year) prosecution travel expenses disagrees with Cal. R&TC §§ 17024.5(a)(1)(Q) and 17201(a).

- Text, `ca-540-sched-ca-inst-2025::sec::line-16-other-itemized-deductions::b01`: "California does not conform to the federal provision that expanded temporary duties to include prosecution duties, in addition to investigative duties. Therefore, travel expenses paid or incurred in connection with temporary duty status (exceeding one year), involving the prosecution (or support of"
- Text, `ca-rtc-2025::sec::s17024.5::a-1-cont-p2`: "(Q) For taxable years beginning on or after January 1, 2025 | January 1, 2025"
- Text, `ca-rtc-2025::sec::s17201::a`: "(a) Part VI of Subchapter B of Chapter 1 of Subtitle A of the Internal Revenue Code, relating to itemized deductions for individuals and corporations, shall apply, except as otherwise provided."
- Text, `usc-26-2025::sec::s162::a-cont`: "The preceding sentence shall not apply to any Federal employee during any period for which such employee is certified by the Attorney General (or the designee thereof) as traveling on behalf of the United States in temporary duty status to investigate or prosecute,"
- Engine: Leaves 5.page2.other_deductions_16_subtractions, 5.page2.other_deductions_16_additions, and 5.page2.job_expenses_19 in SCHEDULE_CA_UNSUPPORTED (bindings.ts:741-746), so it currently guards California Form 2106 recomputation while copying federal Schedule A line 16 into col A.
- Effect: For $2,000 of certified federal employee prosecution temporary-duty (>1 year) travel expenses, the 2025 Schedule CA instructions allow $0 whereas Cal. R&TC §§ 17024.5(a)(1)(Q) and 17201(a) incorporating IRC § 162(a) as enacted January 1, 2025 (with no California statutory carve-out) allow $2,000 (a $2,000 difference in California itemized deductions).
- Who meets this: Rare (certified federal employees on temporary duty >1 year for federal criminal prosecution; California Form 2106 recomputation is currently guarded as unsupported).
- Code: `engine/src/state/ca/schedule-ca/bindings.ts:741`
- Note from the check: Verified conflict between 2025 Schedule CA line 16 instructions denying temporary-duty (>1 year) prosecution travel and R&TC §§ 17024.5(a)(1)(Q) & 17201(a) incorporating IRC § 162(a) as of Jan. 1, 2025 (line 16 col B is currently guarded as unsupported).

**schedule-ca-F51** (high confidence). Line 27 instructions allow utility energy-loan interest for any public utility, disagreeing with Cal. R&TC § 17208.1's publicly owned utility restriction.

- Text, `ca-540-sched-ca-inst-2025::sec::line-27-other-adjustments::b02`: "Taxpayers are allowed a tax deduction for interest paid or incurred on a public utility company financed loan that is used to purchase and install energy efficient equipment or products, including zone-heating products for a qualified residence located in California. Federal law has no equivalent"
- Text, `ca-rtc-2025::sec::s17208.1::a`: "(a) There shall be allowed as a deduction the amount of interest paid or incurred by a taxpayer during the taxable year on any loan or financed indebtedness obtained from a publicly owned utility company for the purpose of acquiring and installing any energy efficient product or equipment to a"
- Text, `ca-rtc-2025::sec::s17208.1::b-4`: "(4) "Publicly owned utility company" has the same meaning as set forth in subdivision (d) of Section 9604 of the Public Utilities Code."
- Engine: Guarded as unsupported in SCHEDULE_CA_UNSUPPORTED (5.page2.other_adjustments_27_type and 5.page2.other_adjustments_27_amount); the engine currently follows neither text.
- Effect: A California itemizer paying $500 of interest on an energy-efficiency loan from an investor-owned public utility (not a publicly owned utility under Cal. Pub. Util. Code § 9604(d)): the instructions allow $500 on line 27, whereas Cal. R&TC § 17208.1(a) and (b)(4) allow $0 ($500 difference). Currently no dollars change in the engine because line 27 is guarded as unsupported.
- Who meets this: rare
- Code: `engine/src/state/ca/schedule-ca/bindings.ts:750`
- Note from the check: Verified conflict between Schedule CA line 27 instructions ('public utility company') and R&TC § 17208.1(a), (b)(4) ('publicly owned utility company' under Pub. Util. Code § 9604(d)); line 27 is currently guarded as unsupported.

## Class 3: a text is unclear, in error, or not in the library

**schedule-ca-F10** (high confidence). Schedule CA 2025 instructions retain stale general nonconformity banner for pre-2025 federal acts contradicting R&TC § 17024.5(a)(1)(Q).

- Text, `ca-540-sched-ca-inst-2025::sec::general-information::b02`: "Federal Acts – In general, the R&TC does not conform to the changes under the following federal acts. For specific adjustments due to the following acts, see Schedule CA (540) specific line instructions:"
- Text, `ca-rtc-2025::sec::s17024.5::a-1-cont-p2`: "(Q) For taxable years beginning on or after January 1, 2025 | January 1, 2025"
- Text, `ca-rtc-2025::sec::s17024.5::a-2`: "(2)(A) Unless otherwise specifically provided, for federal laws enacted on or after January 1, 1987, and on or before the specified date for the taxable year, uncodified provisions that relate to provisions of the Internal Revenue Code that are incorporated for purposes of this part shall"
- Engine: The engine does not apply blanket nonconformity to pre-2025 acts; it implements conformity and statutory carve-outs line by line per the specific line instructions and guards unmodeled lines as unsupported.
- Effect: no dollars
- Who meets this: common (general instructions text)
- Code: `engine/src/state/ca/schedule-ca/bindings.ts:142`
- Note from the check: Verified textual error in 2025 Schedule CA instructions general-information::b02 retaining pre-SB 711 blanket nonconformity banner for pre-2025 federal acts despite R&TC § 17024.5(a)(1)(Q).

**schedule-ca-F11** (high confidence). Sick pay exclusion contains wrong statutory cross-reference (IRC § 105(h) vs § 105(i)) and instruction overstatement (FICA/Railroad Retirement vs RUIA).

- Text, `ca-540-sched-ca-inst-2025::sec::line-1a-through-line-1i-and-line-1z::b03`: "Sick pay received under the Federal Insurance Contributions Act and Railroad Retirement Act – California excludes this item from income. Enter on line 1a or line 1h as applicable, column B the amount of sick pay benefits received under the Federal Insurance Contributions Act and Railroad"
- Text, `ca-rtc-2025::sec::s17087::c`: "(c) Section 105(h) of the Internal Revenue Code, relating to sick pay under the Railroad Unemployment Insurance Act, shall not apply."
- Text, `usc-26-2025::sec::s105::i`: "(i) Sick pay under Railroad Unemployment Insurance Act.—Notwithstanding any other provision of law, gross income includes benefits paid under section 2(a) of the Railroad Unemployment Insurance Act for days of sickness"
- Text, `usc-26-2025::sec::s105::h-1`: "(h) Amount paid to highly compensated individuals under a discriminatory self-insured medical expense reimbursement plan"
- Engine: Both 0.line.1a_subtractions (when FTB 3504 does not file) and 0.line.1h_subtractions are guarded as unsupported; no sick pay exclusion is computed.
- Effect: no dollars
- Who meets this: rare (taxpayers with Railroad Unemployment Insurance Act or FICA sick pay; both lines are guarded as unsupported)
- Code: `engine/src/state/ca/schedule-ca/tribalExemption.ts:94`
- Note from the check: Verified wrong statutory cross-reference in R&TC § 17087(c) (IRC § 105(h) vs. § 105(i)) and instruction overstatement (FICA/Railroad Retirement vs. RUIA).

**schedule-ca-F12** (high confidence). Schedule G-1 lump-sum distribution subtraction on line 5b column B is inferred with no explicit Schedule CA or Schedule G-1 text.

- Text, `ca-540-sched-g1-inst-2025::sec::a-purpose::b01`: "The separate tax is added to the regular tax figured on your other income."
- Engine: When California Schedule G-1 files and federal Form 4972 does not file, line5bSubtractions subtracts the positive Schedule G-1 lump-sum distribution amount on Schedule CA line 5b column B so California does not tax the distribution both in regular taxable income and separately via Form 540 line 34, even though neither Schedule CA nor Schedule G-1 instructions explicitly specify a Schedule CA line 5b column B adjustment.
- Effect: A taxpayer born before January 2, 1936 with a $50,000 qualified lump-sum distribution on federal Form 1040 line 5b (no federal Form 4972) who elects California Schedule G-1 gets a $50,000 subtraction on Schedule CA line 5b column B, reducing California AGI by $50,000 alongside the separate Schedule G-1 tax on Form 540 line 34.
- Who meets this: rare (taxpayers born before January 2, 1936 electing California Schedule G-1 without federal Form 4972)
- Code: `engine/src/state/ca/schedule-ca/lumpSum.ts:22`
- Note from the check: Verified in lumpSum.ts:7-8, 22-28 (engine infers line 5b col B subtraction for Schedule G-1 without explicit Schedule CA or Schedule G-1 text).

**schedule-ca-F14** (medium confidence). Sinai Peninsula combat zone nonconformity in instructions is ambiguous after 2025 conformity update.

- Text, `ca-540-sched-ca-inst-2025::sec::i-nontaxable-combat-pay-election::b01`: "Combat zone extended to Egypt's Sinai Peninsula – Federal law extended combat zone tax benefits to the Sinai Peninsula of Egypt. California law does not conform. Enter the amount of combat pay excluded from federal income on line 1i, column C."
- Text, `ca-rtc-2025::sec::s17024.5::a-1-cont-p2`: "(Q) For taxable years beginning on or after January 1, 2025 | January 1, 2025"
- Text, `ca-rtc-2025::sec::s17024.5::a-2`: "(2)(A) Unless otherwise specifically provided, for federal laws enacted on or after January 1, 1987, and on or before the specified date for the taxable year, uncodified provisions that relate to provisions of the Internal Revenue Code that are incorporated for purposes of this part shall"
- Text, `ca-rtc-2025::sec::s17142.5::b`: "(b) "Qualified hazardous duty area" means Bosnia and Herzegovina, Croatia, or Macedonia, if, as of March 20, 1996, any member of the Armed Forces of the United States is entitled to special pay under Section 310 of Title 37 of the United States Code"
- Engine: 0.line.1i_additions is listed in SCHEDULE_CA_UNSUPPORTED (bindings.ts:625-626), so the engine does not compute a combat pay addition and guards the field as unsupported.
- Effect: For a service member with $30,000 of federally excluded Sinai Peninsula combat pay: reading R&TC § 17142.5's closed list as 'otherwise specifically provided' (as the instructions do) adds $30,000 to California AGI on line 1i column C; reading R&TC §§ 17024.5(a)(1)(Q), 17024.5(a)(2)(A), and 17131 as incorporating TCJA § 11026 (enacted before Jan. 1, 2025) makes the addition $0 ($30,000 lower California AGI).
- Who meets this: rare (and only with a combat-zone input the engine lacks)
- Code: `engine/src/state/ca/schedule-ca/bindings.ts:625`
- Note from the check: Verified ambiguity between 2025 instructions, R&TC § 17142.5, and R&TC § 17024.5(a)(1)(Q)/(a)(2)(A) (uncodified TCJA § 11026 also outside library).

**schedule-ca-F15** (high confidence). Line 2 column C instructions misclassify HSA earnings and child Form 8814 interest under federal Form 1040 line 2a.

- Text, `ca-540-sched-ca-inst-2025::sec::line-2-taxable-interest::b03`: "Enter in column C the interest you identified as tax-exempt interest on your federal Form 1040 or 1040-SR, line 2a, and which you received from:"
- Text, `ca-540-sched-ca-inst-2025::sec::line-2-taxable-interest::b03`: "• Interest or other earnings earned from an HSA are not treated as tax deferred. Interest or earnings in an HSA are taxable in the year earned."
- Text, `ca-540-sched-ca-inst-2025::sec::line-2-taxable-interest::b03`: "• Interest income from children under age 19 or full-time students under age 24 included on the parent's federal tax return and reported on the California tax return by the child."
- Engine: 0.line.2b_additions is listed in SCHEDULE_CA_UNSUPPORTED (bindings.ts:629-630), so the engine does not compute line 2 column C and guards the field as unsupported.
- Effect: Neither HSA interest/earnings nor a child's taxable interest reported on the parent's federal Form 8814 appears on federal Form 1040 line 2a; following the lead-in literally would omit $500 of HSA interest or $1,000 of child interest from line 2 column C, understating California AGI by $500 or $1,000 despite R&TC §§ 17215.4 and 17041(g).
- Who meets this: common (HSA earnings; currently guarded by SCHEDULE_CA_UNSUPPORTED)
- Code: `engine/src/state/ca/schedule-ca/bindings.ts:629`
- Note from the check: Verified drafting error in line 2 col C instructions grouping HSA earnings and child Form 8814 interest under federal Form 1040 line 2a.

**schedule-ca-F34** (high confidence). Line 8p omits CARES 2304(b)(2)(B).

- Text, `ca-540-sched-ca-inst-2025::sec::line-8-other-income::b04`: "For California purposes, any disallowed loss will be treated as a carryover excess business loss instead of an NOL carryover for the subsequent taxable year. Also, California law does not conform to amendments under the CARES Act, the ARPA, and the Inflation Reduction Act of 2022."
- Text, `ca-rtc-2025::sec::s17560.5::c`: "(c)(1) The amendments to Section 461(l) of the Internal Revenue Code made by Section 2304(a) and (b) of Public Law 116-136, relating to the modification of limitation on losses for taxpayers other than corporations, shall not apply, except as otherwise provided."
- Text, `ca-rtc-2025::sec::s17560.5::c`: "(2) Section 2304(b)(2)(B) of Public Law 116-136 shall apply."
- Engine: 3461/lines.ts:38-47 (feeding line 8p column C via excessBusinessLoss.ts:45) follows R&TC § 17560.5(c)(2) and FTB 3461 by keeping line 1 reserved so W-2 employee wages are excluded from the California excess business loss computation.
- Effect: For a single filer ($313,000 threshold) with $100,000 of W-2 wages and a $400,000 Schedule C loss, the engine excludes W-2 wages and adds back $87,000 on line 8p column C; reading Schedule CA's blanket CARES nonconformity literally to include W-2 wages would yield $0 EBL ($87,000 lower California AGI).
- Who meets this: rare
- Code: `engine/src/state/ca/3461/lines.ts:38`
- Note from the check: Verified inaccurate blanket CARES Act nonconformity statement in Schedule CA line 8p instructions omitting R&TC § 17560.5(c)(2) conformity to CARES § 2304(b)(2)(B) (engine follows statute and FTB 3461 at 3461/lines.ts:38-47).

**schedule-ca-F35** (high confidence). Line 8z 529 omits §72.

- Text, `ca-540-sched-ca-inst-2025::sec::line-8-other-income::b06`: "elementary or secondary public, private, or religious school. California law does not conform. If the amount distributed for these purposes was excluded from income for federal purposes, enter that amount on line 8z, column C."
- Text, `ca-540-sched-ca-inst-2025::sec::line-8-other-income::b08`: "Rollover distribution from an IRC Section 529 plan to a Roth IRA is includible in California taxable income. For California purposes, enter the rollover distribution amount from an IRC Section 529 plan to a Roth IRA that was excluded from income for federal purposes on line 8z, column C."
- Text, `ca-rtc-2025::sec::s17140.3::d-2-C`: "the amount of that distribution shall, notwithstanding anything in Section 529 of the Internal Revenue Code to the contrary, be includable in the gross income of the distributee in the manner as provided under Section 72 of the Internal Revenue Code."
- Text, `ca-rtc-2025::sec::s17140.3::f`: "the amount of that distribution shall, notwithstanding Section 529 or Section 408A of the Internal Revenue Code to the contrary, be includable in the gross income of the distributee in the manner as provided under Section 72 of the Internal Revenue Code."
- Engine: The engine does not model IRC § 529 distributions and guards line 8z column C as unsupported(LINE_8Z_ADDITIONS_GAP) in childIncome.ts:25-26, 90.
- Effect: On a $10,000 nonconforming K-12 IRC § 529 distribution with $6,000 basis and $4,000 earnings (or a $7,000 529-to-Roth rollover with $5,000 basis and $2,000 earnings), reading the instructions as the full distribution overstates California AGI by $6,000 (or $5,000) compared to IRC § 72 earnings-only inclusion; the engine currently guards line 8z column C as unsupported.
- Who meets this: only with an input the engine lacks
- Code: `engine/src/state/ca/schedule-ca/childIncome.ts:25`
- Note from the check: Verified Schedule CA line 8z instructions omit IRC § 72 basis recovery required by R&TC § 17140.3(d)(2)(C) and (f) (guarded in childIncome.ts:25-26, 90).

**schedule-ca-F36** (high confidence). Line 8z crime hotline text.

- Text, `ca-540-sched-ca-inst-2025::sec::line-8-other-income::b16`: "You may not make this adjustment if you are an employee of the hotline or someone who sponsors rewards for the hotline."
- Text, `ca-rtc-2025::sec::s17147.7::c`: "(c) This section shall not apply to an employee of an agency or organization establishing or operating a crime hotline or to an employee of an organization that has contributed to the reward described in subdivision (a)."
- Engine: The engine does not model crime hotline rewards and guards line 8z column B as unsupported(LINE_8Z_SUBTRACTIONS_GAP) in childIncome.ts:23-24, 89.
- Effect: For an employee of an organization that contributed to a $5,000 crime hotline reward, R&TC § 17147.7(c) denies the $5,000 exclusion whereas the instructions bar individual sponsors and omit employees of contributing organizations; the engine currently guards line 8z column B as unsupported.
- Who meets this: only with an input the engine lacks
- Code: `engine/src/state/ca/schedule-ca/childIncome.ts:23`
- Note from the check: Verified mismatch in Schedule CA line 8z crime hotline exclusion text vs. R&TC § 17147.7(c) (guarded in childIncome.ts:23-24, 89).

**schedule-ca-F37** (high confidence). Non-R&TC CA statutes outside library.

- Text, `ca-540-sched-ca-inst-2025::sec::line-7-unemployment-compensation::b01`: "Paid Family Leave Insurance (PFL) benefits, also known as Family Temporary Disability Insurance – Payments received from the PFL Program are reported on federal Form 1099-G, Certain Government Payments. California excludes payments received from the PFL program from taxable income."
- Text, `ca-540-sched-ca-inst-2025::sec::line-8-other-income::b01`: "California lottery winnings – California excludes California lottery winnings from taxable income. Enter in column B the amount of California lottery winnings included in the federal amount on line 8b, column A."
- Text, `ca-540-sched-ca-inst-2025::sec::line-8-other-income::b19`: "Grants paid to low-income individuals – California law excludes grants paid to low-income individuals to construct or retrofit buildings to make them more energy efficient. Federal law has no similar exclusion. Enter on line 8z, column B the amount of this type of income."
- Engine: For line 7 (PFL reported on Form 1099-G box 1), bindings.ts:185 subtracts the full column A amount in column B. For line 8b (California lottery winnings, bindings.ts:647) and line 8z (low-income energy efficiency building grants, childIncome.ts:23-24, 89), the engine guards the column B subtractions as unsupported.
- Effect: no dollars
- Who meets this: common
- Code: `engine/src/state/ca/schedule-ca/bindings.ts:185`
- Note from the check: Library limit: California non-R&TC statutes (Unemp. Ins. Code for PFL, Gov. Code § 8880.68 for CA lottery, and low-income energy grant statute) are outside ca-rtc-2025.

**schedule-ca-F40** (high confidence). Part II, line 4 HSA-paid medical expenses instruction is ambiguous on shared vs. separate 7.5% AGI floor.

- Text, `ca-540-sched-ca-inst-2025::sec::line-1-through-line-4::b01`: "HSA distributions – If you received a tax-free HSA distribution for qualified medical expenses, enter the qualified expenses paid that exceed 7.5% of federal AGI on line 4, column C."
- Text, `ca-rtc-2025::sec::s17215.4::text`: "Section 223 of the Internal Revenue Code, relating to health savings accounts, shall not apply."
- Text, `usc-26-2025::sec::s213::a`: "to the extent that such expenses exceed 7.5 percent of adjusted gross income."
- Engine: Leaves 4.page2.medical_line4_additions in SCHEDULE_CA_UNSUPPORTED ('Form 8889 line 15 exists but is not wired to this line yet').
- Effect: For a taxpayer with $100,000 federal AGI (7.5% floor = $7,500), $8,000 non-HSA medical expenses, and $5,000 HSA-paid qualified medical expenses, combining all medical expenses under one 7.5% floor (per Cal. R&TC § 17215.4 + IRC § 213(a)) adds $5,000 on line 4 col C, whereas applying a separate 7.5% floor to HSA-paid expenses alone adds $0 (a $5,000 difference).
- Who meets this: Common among California itemizers with HSA distributions (currently guarded as unsupported on line 4 col C).
- Code: `engine/src/state/ca/schedule-ca/bindings.ts:717`
- Note from the check: Verified ambiguous Schedule CA Part II line 4 instruction wording on shared vs. separate 7.5% AGI floor for HSA-paid medical expenses (guarded at bindings.ts:717).

**schedule-ca-F45** (high confidence). Part II, line 13 pre-2002 appreciated stock carryover instruction misstates 'private operating foundation' and describes an expired carryover.

- Text, `ca-540-sched-ca-inst-2025::sec::line-13-carryover-from-prior-year::b01`: "Carryover deduction of appreciated stock contributed to a private foundation prior to January 1, 2002 – If deducting a charitable contribution carryover of appreciated stock donated to a private operating foundation prior to January 1, 2002, and the fair market value allowed for federal purposes is"
- Text, `usc-26-2025::sec::s170::e-1-B-ii`: "(ii) to or for the use of a private foundation (as defined in section 509(a)), other than a private foundation described in subsection (b)(1)(F),"
- Text, `usc-26-2025::sec::s170::b-1-F-i`: "(i) a private operating foundation (as defined in section 4942(j)(3)),"
- Text, `usc-26-2025::sec::s170::d-1-A`: "such excess shall be treated as a charitable contribution described in subsection (b)(1)(A) paid in each of the 5 succeeding taxable years in order of time,"
- Engine: Leaves 5.page2.charity_13_subtractions in SCHEDULE_CA_UNSUPPORTED (bindings.ts:731-732).
- Effect: no dollars (two errors in the official instructions: IRC §§ 170(e)(1)(B)(ii) and 170(e)(5) apply to non-operating private foundations, not private operating foundations under § 170(b)(1)(F)(i), and charitable carryovers expire after 5 succeeding years so no pre-January 1, 2002 gift can carry over to 2025).
- Who meets this: No 2025 taxpayer can have an unexpired pre-2002 charitable carryover; line 13 col B is also guarded as unsupported.
- Code: `engine/src/state/ca/schedule-ca/bindings.ts:731`
- Note from the check: Verified two errors in 2025 Schedule CA line 13 instructions: misstates 'private operating foundation' (IRC § 170(e)(1)(B)(ii) excludes operating foundations) and describes a pre-2002 carryover expired under IRC § 170(d)(1)(A).

**schedule-ca-F52** (high confidence). Line 21 instructions contradict themselves on an exact $3,000 claim-of-right repayment.

- Text, `ca-540-sched-ca-inst-2025::sec::line-21-other-expenses::b01`: "• Deduction for repayment of amounts under a claim of right if $3,000 or less."
- Text, `ca-540-sched-ca-inst-2025::sec::line-21-other-expenses::b02`: "If the amount you repaid is less than $3,000, the deduction is subject to the 2% AGI limit for California purposes. If you are deducting the repayment for California, enter the allowable deduction on line 21. If the amount repaid was not taxed by California, no deduction is allowed."
- Text, `ca-rtc-2025::sec::s17076::b`: "(b) A deduction allowable under this part that exceeds three thousand dollars ($3,000) and is described in Section 17049, relating to computation of tax where the taxpayer restores a substantial amount held under claim of right, may not be treated as a miscellaneous itemized deduction"
- Engine: The engine has no input or fact key for claim-of-right repayments at all: line 21 (bindings.ts:518-524) reads only caInvestmentFees with no guard, while line 16 col C (for claim-of-right repayments exceeding $3,000) is guarded in SCHEDULE_CA_UNSUPPORTED (bindings.ts:743-744).
- Effect: For an exact $3,000 claim-of-right repayment by a California itemizer with $100,000 federal AGI (2% floor = $2,000) and no other miscellaneous deductions: block b01 ('$3,000 or less') and Cal. R&TC § 17076(b) subject the repayment to the 2% floor on line 21 (net deduction $1,000), whereas block b02 ('less than $3,000') implies exemption from the 2% floor on line 16 col C ($3,000 deduction, a $2,000 difference).
- Who meets this: only with an input the engine lacks
- Code: `engine/src/state/ca/schedule-ca/bindings.ts:518`
- Note from the check: Verified self-contradiction in Schedule CA line 21 instructions ('if $3,000 or less' vs. 'less than $3,000') for exact $3,000 claim-of-right repayments (R&TC § 17076(b) sets threshold at exceeding $3,000).

**schedule-ca-F53** (medium confidence). Itemized Deductions Worksheet line 2 pulls federal Schedule A amounts instead of California-adjusted Part II amounts, and library lacks Jan. 1, 2025 IRC § 68.

- Text, `ca-540-sched-ca-inst-2025::sec::itemized-deductions-worksheet::b01`: "1. Amount from Schedule CA (540), Part II, line 28. 2. Add the amounts on federal Schedule A (Form 1040), line 4, line 9, and line 15 plus any gambling losses included on line 16, if applicable."
- Text, `ca-rtc-2025::sec::s17077::text`: "Section 68 of the Internal Revenue Code, relating to overall limitation on itemized deductions, shall apply, except as otherwise provided."
- Text, `ca-rtc-2025::sec::s17024.5::a-1-cont-p2`: "(Q) For taxable years beginning on or after January 1, 2025 | January 1, 2025"
- Engine: Follows the literal worksheet instructions by summing federal Schedule A lines 4, 9, and 15 directly (itemizedWorksheet.ts:41, bindings.ts:567-569), rather than California-adjusted Part II lines (such as Part II line 9 after FTB 3526 column B/C adjustments). Note also that usc-26-2025 holds the post-July 4, 2025 (P.L. 119-21) replacement of IRC § 68 rather than the Jan. 1, 2025 IRC § 68 incorporated by Cal. R&TC § 17077 and § 17024.5(a)(1)(Q).
- Effect: A single filer with $1,000,000 federal AGI (6% excess = $44,868), $10,000 real estate taxes, $0 federal Schedule A line 9, and $20,000 California investment interest allowed on FTB 3526 (Part II line 9 col C = +$20,000, line 28 = $30,000): following the literal worksheet instructions (engine), line 2 is $0, line 4 is $24,000, and line 29 is $6,000; using California-adjusted line 9 ($20,000), line 2 is $20,000, line 4 is $8,000, and line 29 is $22,000 (a $16,000 difference).
- Who meets this: rare
- Code: `engine/src/state/ca/schedule-ca/itemizedWorksheet.ts:41`
- Note from the check: Verified in itemizedWorksheet.ts:41 and bindings.ts:567-569 (worksheet line 2 pulls federal Schedule A lines 4/9/15 rather than CA-adjusted Part II lines; library also holds post-July 4, 2025 IRC § 68 rather than Jan. 1, 2025 text incorporated by R&TC § 17077).

**schedule-ca-F54** (high confidence). Itemized Deductions Worksheet line 3 says 'If the result is zero, STOP' rather than 'zero or less', omitting negative results.

- Text, `ca-540-sched-ca-inst-2025::sec::itemized-deductions-worksheet::b01`: "3. Subtract line 2 from line 1. If the result is zero, STOP. Enter the amount from line 1 on Schedule CA (540), Part II, line 29. 4. Multiply line 3 by 80% (.80)."
- Text, `ca-rtc-2025::sec::s17077::text`: "Section 68 of the Internal Revenue Code, relating to overall limitation on itemized deductions, shall apply, except as otherwise provided."
- Engine: Safely stops whenever line 3 is zero or negative (`if (line3 <= 0) return line1;` at itemizedWorksheet.ts:43), preventing a negative line 3 from producing a negative reduction and inflating line 29 above line 28.
- Effect: A single filer with $300,000 federal AGI, $15,000 federal Schedule A line 9 investment interest, and $10,000 California-allowed investment interest on FTB 3526 (Part II line 9 col B = $5,000, line 28 = $10,000): worksheet line 1 is $10,000, line 2 is $15,000, and line 3 is -$5,000. Reading line 3 literally (stopping only at zero) gives line 4 = -$4,000, line 9 = -$4,000, and line 10 = $14,000 ($4,000 improper increase); the engine stops at line3 <= 0 and enters $10,000.
- Who meets this: rare
- Code: `engine/src/state/ca/schedule-ca/itemizedWorksheet.ts:43`
- Note from the check: Verified in itemizedWorksheet.ts:43 (official worksheet line 3 omits 'or less' when line 2 exceeds line 1; engine safely checks line3 <= 0).

## Candidates the check rejected

- **schedule-ca-F20**: Line 3 column B omits California commercial cannabis business expense subtraction and applies no IRC 280E guard. Rejected: Exact duplicate of schedule-ca-F2 across merged chunks (same IRC § 280E commercial cannabis expense subtraction omission on line 3 col B at answerLines.ts:266).
- **schedule-ca-F26**: 3805V MAGI omits federal NOL. Rejected: Duplicate of schedule-ca-F1 across merged chunks (same 3805v/figures.ts:132-135 suspendedOf federal NOL omission; line 9b3 propagation via 3805z/3807/3809 noted on F1).
- **schedule-ca-F30**: Stale childIncome.ts col C comment. Rejected: Already recorded inside schedule-ca-F6 (stale comment at childIncome.ts:70 stating 'Only line 8z has a column C rule.').
- **schedule-ca-F43**: Part II, lines 11 and 12 50%-of-AGI guards ignore FTB 3504 Native American exempt military pay. Rejected: Exact duplicate of schedule-ca-F8 across merged chunks (same omission of FTB 3504 exempt military pay from Part II lines 11 and 12 50%-of-AGI checks).
