# Schedule F — Law Audit Findings

Back to [findings index](../findings.md) | [tracking](../tracking.md)

- **Form folder:** `schedule-f`
- **Audit date:** 2026-12-02
- **Kept findings:** 8 Class 1 / 2 Class 2 / 5 Class 3 / 0 Class 4 (15 total)
- **Worked examples in the instructions:** 0

## Class 1: the texts agree and the engine does something else or less

**schedule-f-F1** (high confidence). Form 1099-G boxes 7 and 9 (agriculture payments and market gain) are never read or guarded by Schedule F.

- Text, `irs-1040sf-inst-2025::sec::part-i::b02`: "1099-G or CCC-1099-G • For disaster payments . . . . . . . . . . . . . . . . Line 6a • For other agricultural program payments . . . . . . Line 4a"
- Text, `irs-1040sf-inst-2025::sec::lines-4a-and-4b::b01`: "Enter on line 4a the total of the government agricultural program payments that you received. This includes the following amounts. • Price loss coverage payments. • Agriculture risk coverage payments. • Market Facilitation Program payments. • Market gain from the repayment of a secured Commodity"
- Engine: GovernmentPaymentsFactValue (engine/src/facts/kinds/governmentPayments.ts:20, 22) defines box7 (Agriculture payments) and box9 (Market gain), but Schedule F never calls getGovernmentPaymentsFacts, never includes box7 or box9 on lines 4a/4b (or 39a/39b), never triggers mustFile from them, and never flags a missing input or unsupported gap; bindings.ts:213-216 reads only farm.agriculturalProgramPayments and farm.marketGain.
- Effect: A farmer with a recorded Form 1099-G fact showing $5,000 in box 7 (agriculture payments) and $1,200 in box 9 (market gain, no CCC election) who does not duplicate those amounts onto a farm.* fact has $6,200 omitted from Schedule F lines 4a, 4b, 9, and 34 (understating net farm profit and Schedule 1 line 6 by $6,200).
- Who meets this: common
- Code: `engine/src/federal/schedule-f/bindings.ts:213`

**schedule-f-F2** (high confidence). Form 1099-MISC box 9 (crop insurance proceeds) is never read or guarded by Schedule F.

- Text, `irs-1040sf-face-2025::sec::face-part-i::b01`: "6 Crop insurance proceeds and federal crop disaster payments (see instructions): a Amount received in 2025 6b Taxable amount c If election to defer to 2026 is attached, check here 6d Amount deferred from 2024"
- Text, `irs-1040sf-inst-2025::sec::lines-4a-and-4b::b03`: "Enter on line 6a the total crop insurance proceeds you received in 2025, even if you elect to include them in income for 2026. Enter on line 6b the taxable amount of the proceeds you received in 2025. Don't include proceeds you elect to include in income for 2026."
- Engine: MiscIncomeFactValue (engine/src/facts/kinds/miscIncome.ts:19) defines box9 (Crop insurance proceeds), but neither Schedule F nor Schedule 1 reads box9, triggers mustFile from it, or flags a missing input or unsupported gap; bindings.ts:220-221 reads only farm.cropInsurance.
- Effect: A farmer with a recorded Form 1099-MISC fact showing $8,000 in box 9 (crop insurance proceeds) who does not duplicate it onto a farm.* fact has $8,000 omitted from Schedule F lines 6a, 6b, 9, and 34 (understating net farm profit and Schedule 1 line 6 by $8,000).
- Who meets this: common
- Code: `engine/src/federal/schedule-f/bindings.ts:220`

**schedule-f-F9** (high confidence). Accrual Form 4136 credit gap on line 43 does not propagate to lines 44, 50, 9, 12, 33, or 34.

- Text, `irs-1040sf-face-2025::sec::face-part-i::b01`: "9 Gross income. Add amounts in the right column (lines 1c, 2, 3b, 4b, 5a, 5c, 6b, 6d, 7, and 8). If you use the accrual method, enter the amount from Part III, line 50. See instructions"
- Engine: In engine/src/federal/schedule-f/bindings.ts:268-270, only 1.line.43_other_income_accrual checks accrualCreditGap(info, factKeyOf(info)) and returns unsupported when an accrual-method farm claims a Form 4136 fuel tax credit. Lines 44, 50, 9, 12, 33, and 34 call income.ts and lines.ts directly without checking accrualCreditGap, so they silently compute numeric gross income and net farm profit using stated farm.otherIncome without adding the Form 4136 credit and carry that understated figure to Schedule 1 line 6 and Schedule SE line 1a.
- Effect: For an accrual-method farm claiming a $155 Form 4136 fuel tax credit (Pub. 225's accrual example), line 43 is unsupported while lines 44, 50, 9, and 34 silently understate farm income by $155 (and if line 12 conservation expenses are capped at 25% of gross income, line 12 is up to $39 too low).
- Who meets this: rare
- Code: `engine/src/federal/schedule-f/bindings.ts:268`
- Note from the check: Schedule F parallel to schedule-c-F3; consolidates in-form duplicate schedule-f-F19 (covers lines 44, 50, 9, 12, 33, 34, and downstream Schedule 1 / Schedule SE / Form 461 / QBI).

**schedule-f-F11** (high confidence). Line 12 computes the 25% conservation limit per single farm instead of aggregating all farming gross income.

- Text, `irs-1040sf-inst-2025::sec::line-12::b02`: "Your deduction can't exceed 25% of your gross income from farming (excluding certain gains from selling assets such as farm machinery and land). If your conservation expenses are more than the limit, the excess can be carried forward and deducted in later tax years."
- Text, `usc-26-2025::sec::s175::b`: "The amount deductible under subsection (a) for any taxable year shall not exceed 25 percent of the gross income derived from farming during the taxable year."
- Text, `cfr-26-2025::sec::s1.175-5::a-2`: "It includes such income from land used in farming other than that upon which expenditures are made for soil or water conservation or for the prevention of erosion of land."
- Engine: conservationDeduction(farm) (engine/src/federal/schedule-f/expenses.ts:46-53) computes grossFromFarming from a single farm's grossIncome(farm) plus that farm's conservation.livestockGains only. When a taxpayer has multiple Schedule F farms on the same return (or Form 4835 crop-share farm rental income, which 26 CFR § 1.175-3 includes in gross income from farming), the engine applies the 25% cap independently to each farm instead of aggregating the taxpayer's total gross income from farming.
- Effect: A taxpayer with two Schedule F farms — Farm 1 with $0 gross income and $10,000 conservation expenses, and Farm 2 with $100,000 gross income — is allowed $10,000 under IRC § 175(b) (25% of $100,000 = $25,000), but the engine caps Farm 1 at $0, understating line 12 and overstating net farm profit by $10,000. Conversely, if Farm 1 has -$20,000 gross income and Farm 2 has $100,000 gross income and $25,000 conservation expenses, the engine allows $25,000 instead of $20,000 (overstating line 12 by $5,000).
- Who meets this: rare
- Code: `engine/src/federal/schedule-f/expenses.ts:46`

**schedule-f-F12** (high confidence). Form 4562 guard misses 2025 line 32 amortization when depreciation is $0, prior-year listed property, and section 179 carryovers.

- Text, `irs-1040sf-inst-2025::sec::line-14::b02`: "See the Instructions for Form 4562 for information on when you must complete and attach Form 4562."
- Text, `irs-4562-inst-2025::sec::who-must-file::b01`: "Except as otherwise noted, complete and file Form 4562 if you are claiming any of the following. • Depreciation for property placed in service during the 2025 tax year. • A section 179 expense deduction (which may include a carryover from a previous year). • Depreciation on any vehicle or other listed property (regardless of when it was placed in service). • A deduction for any vehicle reported on a form other than Schedule C (Form 1040), Profit or Loss From Business. • Any depreciation on a corporate income tax return (other than Form 1120-S). • Amortization of costs that begins during the 2025 tax year."
- Engine: depreciationGap (engine/src/federal/schedule-f/lines.ts:58-61) and depreciationWaits (expenses.ts:78-79) fire only when (farm.expenses?.depreciation ?? 0) > 0 && farm.newDepreciableProperty === true (or undefined). Consequently: (1) if a farm begins amortization in 2025 (e.g., startup costs or reforestation reported on line 32) and sets newDepreciableProperty: true while expenses.depreciation is 0 or omitted, depreciationGap returns undefined and never guards the missing Form 4562; (2) depreciation on a farm vehicle or other listed property placed in service before 2025 prints unguarded when newDepreciableProperty is false; and (3) newDepreciableProperty's definition asks only whether the farm 'elected section 179', omitting prior-year section 179 carryovers.
- Effect: no dollars — Schedule F line 14 or line 32 prints the stated amount, but the required Form 4562 attachment is neither generated nor guarded as unsupported.
- Who meets this: common
- Code: `engine/src/federal/schedule-f/lines.ts:58`

**schedule-f-F13** (high confidence). Lines 21a and 21b deduct farm interest unguarded for section 163(j) and Form 8990 fails to trigger or propagate to Schedule F.

- Text, `irs-1040sf-inst-2025::sec::lines-21a-and-21b::b01`: "see the Instructions for Form 8990 to identify whether you are required to limit your business interest expense or whether you can elect not to limit your business interest expense. If you are required to limit your business interest expense, include only the amount you are allowed to deduct"
- Text, `usc-26-2025::sec::s163::j-1`: "The amount allowed as a deduction under this chapter for any taxable year for business interest shall not exceed the sum of— (A) the business interest income of such taxpayer for such taxable year, (B) 30 percent of the adjusted taxable income"
- Engine: Schedule F lines 21a and 21b (engine/src/federal/schedule-f/expenses.ts:91-92, bindings.ts:174-179) copy stated mortgageInterest and otherInterest directly without checking section 163(j) or Form 8990. Meanwhile, Form 8990's farm guard (engine/src/federal/8990/figures.ts:141-146) fails in two ways: (1) on a farm-only return (no Schedule C business), figures.ts:311 and 259-266 compute line1 and largeBusinessKeys from Schedule C businesses only, so resolveInfo.ts:47-66 never sets mustFile['form-8990'] to true even when business_interest_limit explicitly states averageAnnualGrossReceipts > $31,000,000 (or taxShelter: true) and rentalsAndFarmsOutsideLimit: false; and (2) even when Schedule C causes Form 8990 to file and flag Part I as unsupported, Schedule F lines 21a, 21b, 33, and 34 never read that gap and silently deduct 100% of farm interest. (schedule-f/QUESTIONS.md:56 also still says 'Form 8990 has no rules.')
- Effect: A non-exempt taxpayer (e.g., tax shelter or average annual gross receipts > $31M with rentalsAndFarmsOutsideLimit: false) whose farm has $1,000,000 gross income, $100,000 other expenses, and $500,000 farm mortgage interest (ATI = $900,000; 30% limit = $270,000) is allowed only $270,000 under IRC § 163(j), but the engine deducts the full $500,000 on line 21a unguarded, understating line 34 net farm profit by $230,000.
- Who meets this: rare
- Code: `engine/src/federal/schedule-f/expenses.ts:91`
- Note from the check: Overlaps 8990-F1 on farm-only Form 8990 triggering, but adds distinct Schedule F bugs: lines 21a, 21b, 33, and 34 never guard or propagate Form 8990's farm answersGap even when Form 8990 files alongside Schedule C (parallel to schedule-e-F2 and 4835-F2), and schedule-f/QUESTIONS.md:56 keeps a stale 'Form 8990 has no rules' comment.

**schedule-f-F14** (high confidence). Stale gap comment in QUESTIONS.md claims the engine fills none of Forms 8941, 5884, 8844, 8932, or 8994.

- Text, `irs-1040sf-inst-2025::sec::line-15::b01`: "You must reduce your line 15 deduction by the amount of any credit for small employer health insurance premiums determined on Form 8941."
- Text, `irs-1040sf-inst-2025::sec::line-22::b01`: "Reduce your deduction by the amounts claimed on the following. • Form 5884, Work Opportunity Credit. • Form 8844, Empowerment Zone Employment Credit. • Form 8932, Credit for Employer Differential Wage Payments. • Form 8994, Employer Credit for Paid Family and Medical Leave."
- Engine: engine/src/federal/schedule-f/QUESTIONS.md:44-50 still states 'The engine fills none of those credit forms. Default: the stated credits reduce the lines, never below 0. Dollars: no on Schedule F; the credit itself does not reach Form 3800.' That gap no longer exists: Forms 8941, 5884, 8844, 8932, and 8994 are all implemented, reach Form 3800, and automatically reduce Schedule F lines 15 and 22 via withHealthCredit and withLaborCredits in engine/src/facts/kinds/farm.ts:324-397.
- Effect: no dollars — stale documentation comment only; the engine code correctly figures and applies all five credits.
- Who meets this: common
- Code: `engine/src/federal/schedule-f/QUESTIONS.md:44`

**schedule-f-F20** (high confidence). Line 34 silently blanks profit when box 36b has a larger disposition loss without Form 6198 amounts.

- Text, `irs-1040sf-inst-2025::sec::line-34::b01`: "If line 9 is more than line 33, and you don't have prior-year unallowed passive activity losses, subtract line 33 from line 9. The result is your net profit."
- Text, `irs-1040sf-inst-2025::sec::line-36::b01`: "You don't need to complete line 36 if line 9 is more than line 33."
- Engine: netFarmProfit (lines.ts:107) calls atRiskResult whenever farm.allInvestmentAtRisk === false even if line 9 minus line 33 is >= 0. When farm.atRisk.dispositions has a loss exceeding the farm profit (making Form 6198 line 5 negative) and Part II/III amounts at risk are omitted, figureForm6198 returns waiting and Schedule F line 34 (and Schedule 1 line 6) render blank. Because farmNeedsForm6198 (atRisk.ts:26-28) requires beforeAtRisk < 0, neither farmAtRiskWaits (resolveInfo.ts:43) nor resolve6198Info (6198/resolveInfo.ts:57) flags a missing input or files Form 6198.
- Effect: For a materially participating farmer with $10,000 net farm profit (line 9 minus line 33), allInvestmentAtRisk=false, and a -$15,000 Form 4797 disposition loss in farm.atRisk.dispositions without Part II/III amounts at risk, Schedule F line 34 and Schedule 1 line 6 are silently blank with no missing-input warning, understating Form 1040 AGI by $10,000.
- Who meets this: rare (profitable farm with allInvestmentAtRisk=false and a larger disposition loss on farm.atRisk.dispositions without Part II/III amounts, reachable with existing FarmFactValue inputs)
- Code: `engine/src/federal/schedule-f/lines.ts:107`
- Note from the check: Related to 6198-F1's farmNeedsForm6198 omission, but adds a distinct Schedule F lines.ts:107 dollar bug: calling atRiskResult unconditionally for a profitable farm with allInvestmentAtRisk=false silently blanks line 34 and Schedule 1 line 6 with no missing-input warning when Part II/III amounts are omitted.

## Class 2: two texts disagree and the engine follows one

**schedule-f-F15** (high confidence). Pre-2004 section 194 regulations conflict with IRC § 194 and Schedule F instructions on reforestation expensing and amortization cap.

- Text, `irs-1040sf-inst-2025::sec::line-30::b03`: "However, for each qualified timber property, you can elect to expense up to $10,000 ($5,000 if married filing separately) of qualifying reforestation costs paid or incurred in 2025. You can elect to amortize the remaining costs over 84 months."
- Text, `usc-26-2025::sec::s194::b-1`: "with respect to each qualified timber property for any taxable year shall not exceed— (i) except as provided in clause (ii) or (iii), $10,000, (ii) in the case of a separate return by a married individual (as defined in section 7703), $5,000"
- Text, `cfr-26-2025::sec::s1.194-1::a`: "Section 194 allows a taxpayer to elect to amortize over an 84-month period, up to $10,000 of reforestation expenditures (as defined in § 1.194-3(c)) incurred by the taxpayer in a taxable year"
- Text, `cfr-26-2025::sec::s1.194-2::b-2`: "The limit of $10,000 on amortizable reforestation expenditures applies to expenditures paid or incurred during a taxable year on all of the taxpayer's timber properties."
- Engine: The engine has no section 194 reforestation calculation; taxpayers enter any allowable reforestation expense or amortization as stated rows in farm.otherExpenses (engine/src/federal/schedule-f/expenses.ts:109).
- Effect: On $20,000 of 2025 reforestation costs on one qualified timber property, IRC § 194(a)–(b) and the instructions allow $10,000 immediate expensing plus $714 year-1 amortization ($10,714 total), whereas stale pre-2004 26 CFR §§ 1.194-1(a) and 1.194-2(b)(2) allow no immediate expensing and cap amortizable basis at $10,000 across all properties ($714 year-1 deduction, a $10,000 difference).
- Who meets this: only with an input the engine lacks
- Code: `engine/src/federal/schedule-f/expenses.ts:109`

**schedule-f-F16** (high confidence). Schedule F instructions and pre-2004 regulation conflict with IRC § 194 on estate reforestation expensing and trust amortization.

- Text, `irs-1040sf-inst-2025::sec::line-30::b03`: "The amortization election doesn't apply to trusts, and the expense election doesn't apply to estates and trusts."
- Text, `usc-26-2025::sec::s194::b-1`: "shall not exceed— (i) except as provided in clause (ii) or (iii), $10,000, (ii) in the case of a separate return by a married individual (as defined in section 7703), $5,000, and (iii) in the case of a trust, zero."
- Text, `usc-26-2025::sec::s194::c-4`: "The aggregate amount of reforestation expenditures incurred by any trust or estate shall be apportioned between the income beneficiaries and the fiduciary under regulations prescribed by the Secretary."
- Text, `cfr-26-2025::sec::s1.194-1::a`: "The election is not available to trusts."
- Engine: The engine prepares individual Form 1040 returns only (not Form 1041 estates or trusts) and has no section 194 reforestation calculation.
- Effect: On $10,000 of 2025 reforestation costs on one property: (1) an estate may deduct $10,000 immediately under IRC § 194(b)(1)(B)(i) (since clause (iii) sets the limit to zero only for a trust) vs. $0 immediate expensing under the Schedule F instructions; (2) a trust may amortize $10,000 over 84 months ($714 in year 1 under the half-year convention) under IRC § 194(a) and (c)(4) vs. $0 under the instructions and pre-2004 26 CFR § 1.194-1(a).
- Who meets this: only with an input the engine lacks
- Code: `engine/src/federal/schedule-f/expenses.ts:109`

## Class 3: a text is unclear, in error, or not in the library

**schedule-f-F4** (high confidence). Schedule F line 8 instructions cite wrong Form 6478 and Form 8864 line numbers for credit income inclusion.

- Text, `irs-1040sf-inst-2025::sec::line-8::b01`: "• Any amount included in income from line 3 of Form 6478, Biofuel Producer Credit. • Any amount included in income from line 10 of Form 8864, Biodiesel, Renewable Diesel, or Sustainable Aviation Fuels Credit."
- Text, `irs-6478-face-2025::sec::face-page-1::b01`: "2 Enter the amount from column (c) on line 1. Include this amount in your income for the tax year, and enter your IRS registration number (see instructions) 3 Biofuel producer credit from partnerships, S corporations, cooperatives, estates, and trusts (see instructions)"
- Text, `irs-8864-face-2025::sec::face-page-1::b01`: "9 Add lines 7 and 8. Include this amount in income for your tax year. See instructions 10 Biodiesel, renewable diesel, or sustainable aviation fuel credit from partnerships, S corporations, cooperatives, estates, and trusts (see instructions)"
- Engine: Schedule F line 8 (bindings.ts:225) takes stated farm.otherIncome without auto-adding Form 6478 or Form 8864. On Form 8864 itself (8864/receivers.ts:7-20, 8864/figures.ts:72-73), the engine includes Form 8864 line 9 (not line 10) and returns an unsupported gap if an agri-biodiesel production fact names a farm rather than a Schedule C business.
- Effect: If a farmer followed Schedule F line 8's wrong cross-references literally and included a $500 pass-through credit from Form 8864 line 10 (or Form 6478 line 3) in farm.otherIncome, line 8 and net farm profit would be overstated by $500 (double-counting income already included by the pass-through entity).
- Who meets this: rare
- Code: `engine/src/federal/schedule-f/bindings.ts:225`
- Note from the check: Distinct wrong line reference in Schedule F instructions (irs-1040sf-inst-2025::sec::line-8::b01) citing Form 8864 line 10 (pass-through only, differing from Schedule C's line 11 error in schedule-c-F10) alongside Form 6478 line 3 (parallel to schedule-c-F11).

**schedule-f-F6** (high confidence). Publication 225 Example 1 misprints line 1a as $5,000 and line 1c as $1,200, breaking Schedule F line 1c arithmetic.

- Text, `irs-1040sf-face-2025::sec::face-part-i::b01`: "1a Sales of purchased livestock and other resale items (see instructions) b Cost or other basis of purchased livestock or other items reported on line 1a c Subtract line 1b from line 1a"
- Text, `irs-pub-225-2025::sec::market-gain::b03`: "His gain from the sale is $1,200 ($5,200 – $4,000). He reports the $5,000 sale on line 1a and the $4,000 basis on line 1b. After subtracting his basis from the sale, Mike will have a $1,200 gain for 2025 on Schedule F, line 1c."
- Engine: Follows the form face (engine/src/federal/schedule-f/income.ts:32-37): computes line 1c as rounded line 1a minus rounded line 1b using the farmer's stated sale amount on line 1a.
- Effect: With $5,000 on line 1a and $4,000 on line 1b, the engine computes $1,000 on line 1c rather than Publication 225's misprinted $1,200 ($200 difference if Pub. 225's erroneous $5,000/$1,200 figures were copied).
- Who meets this: rare
- Code: `engine/src/federal/schedule-f/income.ts:32`

**schedule-f-F7** (high confidence). Instructions are silent on whether a forfeited CCC loan below commodity basis under a section 77 election produces a negative line 5c entry.

- Text, `irs-1040sf-inst-2025::sec::lines-4a-and-4b::b02`: "If you did elect to report the loan proceeds as income, you generally won't have an entry on line 5c. But if the amount"
- Text, `irs-1040sf-inst-2025::sec::lines-4a-and-4b::b03`: "forfeited is different from your basis in the commodity, you may have an entry on line 5c."
- Text, `cfr-26-2025::sec::s1.77-2::a`: "(2) No deductible loss to the taxpayer shall be recognized on account of any deficiency realized by the Commodity Credit Corporation on such loan if the taxpayer was relieved from liability for such deficiency."
- Engine: Under the section 77 election (engine/src/federal/schedule-f/income.ts:72-78), line 5c (and accrual line 40c) reports forfeited minus basis only when basis is stated and strictly less than forfeited; when basis is omitted or greater than or equal to forfeited, line 5c/40c is left blank (no negative loss is entered).
- Effect: If an electing farmer forfeited a $5,000 CCC loan on a commodity with $6,000 basis, the engine leaves line 5c blank ($0) rather than entering -$1,000 (matching 26 CFR § 1.77-2(a)(2) for a nonrecourse deficiency, or $1,000 higher gross income if a loss were otherwise allowable on a basis excess).
- Who meets this: rare
- Code: `engine/src/federal/schedule-f/income.ts:72`

**schedule-f-F17** (high confidence). Schedule F instructions omit 'average annual' in the $31 million small business taxpayer gross receipts test.

- Text, `irs-1040sf-inst-2025::sec::part-ii::b02`: "Small business taxpayer. A small business taxpayer is one that has gross receipts of $31 million or less for the 3 prior tax years and is not a tax shelter, as defined in section 448(d)(3). See also the inflation adjustment in Rev. Proc. 2024-40 (updated annually)"
- Text, `usc-26-2025::sec::s448::c-1`: "(1) In general.—A corporation or partnership meets the gross receipts test of this subsection for any taxable year if the average annual gross receipts of such entity for the 3-taxable-year period ending with the taxable year which precedes such taxable year does not exceed $25,000,000."
- Text, `cfr-26-2025::sec::s1.448-2::c-2-i`: "if the average annual gross receipts of such corporation for the 3 taxable years (or, if shorter, the taxable years during which such corporation was in existence, annualized as required) ending with such prior taxable year does not exceed the gross receipts test amount"
- Engine: Schedule F has no code testing the $31 million small business taxpayer threshold (it relies on the taxpayer stating section263ACapitalized when section 263A applies); elsewhere in the engine, Form 8990 tests averageAnnualGrossReceipts against $31,000,000 in engine/src/federal/8990/lines.ts.
- Effect: A farmer with $15,000,000 annual gross receipts in each of the 3 prior tax years ($45,000,000 combined, $15,000,000 average) qualifies as a small business taxpayer under IRC § 448(c)(1) and is exempt from section 263A, whereas a literal reading of the Schedule F instructions ($45,000,000 > $31,000,000 combined) would disallow the exemption and force section 263A capitalization. No dollar change in the engine unless the taxpayer misstates section263ACapitalized.
- Who meets this: only with an input the engine lacks
- Code: `engine/src/federal/schedule-f/expenses.ts:109`

**schedule-f-F18** (high confidence). Line 10 instructions misprint 'Multiply the business standard mileage rate by 70 cents a mile'.

- Text, `irs-1040sf-inst-2025::sec::line-10::b01`: "If you take the standard mileage rate: • Multiply the business standard mileage rate by 70 cents a mile; andCAUTION ! • Add to this amount your parking fees and tolls, and enter the total on line 10. Don't deduct depreciation, rent or lease payments, or your actual operating expenses."
- Engine: The engine ignores the drafting error and multiplies vehicle.businessMiles by STANDARD_MILEAGE_RATE (0.7) in carAndTruckExpenses (engine/src/federal/schedule-f/expenses.ts:35), then adds parkingAndTolls.
- Effect: no dollars — the engine multiplies business miles by $0.70 as intended rather than literally multiplying the rate by 70 cents.
- Who meets this: common
- Code: `engine/src/federal/schedule-f/expenses.ts:35`

## Candidates the check rejected

- **schedule-f-F3**: Cash-method Form 4136 fuel tax credit timing disagrees between Schedule F line 8 instructions and Publication 225 example. Rejected: Duplicate of schedule-c-F9, which already records the same engine/src/federal/4136/receivers.ts:18-46 cash-method credit-year conflict and quotes the exact same Pub. 225 Morgan Brown $110 Schedule F example.
- **schedule-f-F5**: Codified 26 U.S.C. § 6041(a) states $2,000 Form 1099 threshold without uncodified P.L. 119-21 effective date, disagreeing with 2025 instructions' $600 threshold. Rejected: Exact duplicate of schedule-c-F13 (same uncodified P.L. 119-21 effective-date library limit on 26 U.S.C. § 6041(a) $2,000 vs. $600 threshold; no dollar effect, engine takes user boolean).
- **schedule-f-F8**: Schedule F and its instructions are silent on where to report Form 3115 section 481(a) adjustments. Rejected: Exact duplicate of 3115-F11, which already records the silent Schedule F instructions on Form 3115 section 481(a) placement, the same Pub. 946 quote, and engine/src/federal/3115/placement.ts:71.
- **schedule-f-F10**: Line 10 computes car and truck expenses without generating or guarding required Form 4562 Part V. Rejected: Exact duplicate of 4562-F1 ('Vehicle expenses deducted on Schedule F do not trigger Form 4562 or a guard'), which already covers Schedule F line 10 carAndTruckExpenses omitting required Form 4562 Part V without a guard.
- **schedule-f-F19**: Line 43 Form 4136 accrual credit gap not propagated to lines 44, 50, 9, 34. Rejected: Exact in-form duplicate of schedule-f-F9 (same bindings.ts:268 accrual Form 4136 credit gap not propagated to lines 44, 50, 9, 34, and downstream forms; schedule-f-F9 is more complete and also covers lines 12 and 33).
- **schedule-f-F21**: Schedule F includes Form 8949 capital losses in excess business loss; Form 461 and § 461(l)(3)(B)(i) exclude them. Rejected: Exact duplicate of 461-F6 (same engine/src/federal/461/lines.ts:73-81 code and same IRC § 461(l)(3)(B)(i) vs. IRS instruction conflict on Form 8949 business capital losses; Schedule F repeats the verbatim Pub. 225 sentence already recorded in 461-F6).
- **schedule-f-F22**: Schedule F line 43 cites line 8 (2024 fuel credit); Pub. 225 taxes accrual 2025 credit in 2025. Rejected: Duplicate of schedule-c-F9, which already records the same engine/src/federal/4136/receivers.ts:18-46 accrual-method year-of-use decision and Pub. 225 ::b02 $155 conflict; Pub. 225 printing 'line 8' instead of 'line 43' is a non-dollar line-label slip.
