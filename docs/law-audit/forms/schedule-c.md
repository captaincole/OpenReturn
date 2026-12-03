# Schedule C — Law Audit Findings

Back to [findings index](../findings.md) | [tracking](../tracking.md)

- **Form folder:** `schedule-c`
- **Audit date:** 2026-11-30
- **Kept findings:** 14 Class 1 / 4 Class 2 / 5 Class 3 / 0 Class 4 (23 total)
- **Worked examples in the instructions:** 6

## Class 1: the texts agree and the engine does something else or less

**schedule-c-F1** (high confidence). Schedule C resolver ignores Form W-2 statutory employee checkbox.

- Text, `irs-1040sc-inst-2025::sec::small-business-and-self-employed-sb-se-tax-center-do::b02`: "Also, use Schedule C to report (a) wages and expenses you had as a statutory employee;"
- Text, `irs-1040sc-face-2025::sec::face-part-i::b01`: "check the box if this income was reported to you on Form W-2 and the "Statutory employee" box on that form was checked"
- Text, `usc-26-2025::sec::s62::a-1`: "The deductions allowed by this chapter (other than by part VII of this subchapter) which are attributable to a trade or business carried on by the taxpayer, if such trade or business does not consist of the performance of services by the taxpayer as an employee."
- Engine: W2FactValue accepts box13.statutoryEmployee (engine/src/facts/kinds/wages.ts:49, read by Schedule EIC at schedule-eic/eicAnswers.ts:73), yet resolveScheduleCInfo (engine/src/federal/schedule-c/resolveInfo.ts:39-63) never checks W-2 facts for box13.statutoryEmployee === true and still comments at line 35 that 'Statutory employees and qualified joint ventures have no facts yet.' When a taxpayer enters a W-2 with box13.statutoryEmployee: true and no business fact, mustFile['schedule-c'] resolves to false, bindings.ts:400's unsupported guard on 0.line.1_statutory_employee never fires, and sumW2Box (engine/src/resolverInputs.ts:83-89) silently sums box 1 onto Form 1040 line 1a as regular wages with no Schedule C or expense deductions.
- Effect: A statutory employee with $50,000 in W-2 box 1 (box13.statutoryEmployee: true) and $10,000 of business expenses has Schedule C skipped and all $50,000 reported on Form 1040 line 1a with $0 deductible expenses, overstating AGI and taxable income by $10,000 ($2,200 extra federal tax at a 22% marginal rate).
- Who meets this: Uncommon (statutory employees such as full-time life insurance agents or certain traveling salespersons), reachable with an input the engine already accepts (W2FactValue.box13.statutoryEmployee).
- Code: `engine/src/federal/schedule-c/resolveInfo.ts:39`
- Note from the check: Confirmed in resolveInfo.ts:39-63, resolverInputs.ts:83-89, and 1040/resolveInfo.ts:350-352. Also covers R89-R90 (separate Schedule C when combined with self-employment income, merged from duplicate schedule-c-F7).

**schedule-c-F2** (high confidence). Line G 'No' silently blanks line 31 without Form 8582 or unsupported guard.

- Text, `irs-1040sc-inst-2025::sec::line-g::b06`: "In general, a business activity in which you do not materially participate or a rental activity is a passive activity and you have to use Form 8582 to apply a limitation that may reduce the loss, if any, that you may enter on Schedule C, line 31."
- Text, `usc-26-2025::sec::s469::a`: "If for any taxable year the taxpayer is described in paragraph (2), neither— (A) the passive activity loss, nor (B) the passive activity credit, for the taxable year shall be allowed."
- Engine: When a taxpayer answers business.materiallyParticipated = false (checking line G 'No' at bindings.ts:299), netProfit (engine/src/federal/schedule-c/lines.ts:232) returns undefined, line31 (bindings.ts:116-128) emits no unsupported(...) guard, and resolveInfo.ts:74 does not add the business to missingInputs (it only checks === undefined). Meanwhile Form 8582 (engine/src/federal/8582/activities.ts) only reads Schedule E rentals and K-1s and never processes passive Schedule C businesses, even though lines.ts:222 still comments 'Form 8582 (line G "No") is not modeled.' The blank line 31 cascades to leave Schedule 1 lines 3 and 10 (schedule-1/bindings.ts:163) and Form 1040 lines 8 and 9 (1040/income.ts:276) silently blank.
- Effect: A passive sole proprietor (materiallyParticipated: false) with a $10,000 Schedule C loss (or $20,000 profit) gets a silently blank Schedule C line 31, Schedule 1 lines 3 and 10, and Form 1040 lines 8 and 9 with no Form 8582 and no unsupported error, instead of limiting the $10,000 passive loss to $0 (with no passive income) or including the $20,000 profit in income.
- Who meets this: Common for passive sole-proprietor activities (silent owners, non-materially-participating businesses, equipment leasing), directly reachable with business.materiallyParticipated: false.
- Code: `engine/src/federal/schedule-c/lines.ts:232`
- Note from the check: Confirmed in lines.ts:232, bindings.ts:116-128, resolveInfo.ts:74, and 8582/resolveInfo.ts:110-167; unlike Schedule F (schedule-f/lines.ts:106), materiallyParticipated: false silently blanks line 31 and cascades to Schedule 1 lines 3/10 and Form 1040 lines 8/9. Also covers duplicates schedule-c-F5 and schedule-c-F23.

**schedule-c-F3** (high confidence). Line 7 ignores line 6 credit gaps.

- Text, `irs-1040sc-face-2025::sec::face-part-i::b01`: "7 Gross income. Add lines 5 and 6"
- Text, `cfr-26-2025::sec::s1.61-3::a`: ""gross income" means the total sales, less the cost of goods sold, plus any income from investments and from incidental or outside operations or sources."
- Engine: In bindings.ts:311-314, line 6 returns unsupported when accrualCreditGap (accrual-method business claiming a 2025 Form 4136 fuel tax credit) or biodieselIncomeGap (business with an unfigured Form 8864 line 9 agri-biodiesel credit) applies. However, line 7 (bindings.ts:315, calling grossIncome at lines.ts:88-91) does not check either gap; it silently computes line5 + roundDollars(business.otherIncome ?? 0) and passes that understated numeric total into lines 29, 30, 31, Schedule 1 line 3, and Schedule SE line 2.
- Effect: An accrual-method sole proprietor with $50,000 gross profit (line 5), $0 stated other income, and a $500 2025 Form 4136 credit (or a biodiesel producer with an unfigured $1,000 Form 8864 line 9 credit): line 6 returns unsupported, yet line 7 silently computes $50,000, understating line 31 net profit, Schedule 1 line 3, and Schedule SE line 2 by $500 (or $1,000).
- Who meets this: rare
- Code: `engine/src/federal/schedule-c/bindings.ts:315`
- Note from the check: Confirmed in bindings.ts:311-315 and lines.ts:88-99: line 6 returns unsupported for accrualCreditGap/biodieselIncomeGap, but line 7 (and lines 29-31, Schedule 1 line 3, Schedule SE line 2) ignores both gaps and computes an understated numeric total.

**schedule-c-F4** (high confidence). Stale line 30 square footage comment.

- Text, `irs-1040sc-face-2025::sec::face-part-ii::b02`: "Attach Form 8829 unless using the simplified method. See instructions. Simplified method filers only: Enter the total square footage of (a) your home: and (b) the part of your home used for business: . Use the Simplified Method Worksheet in the instructions to figure the amount to enter on line"
- Engine: The comment at bindings.ts:107 reads 'the entry spaces are for the simplified method only, the one the fact models', claiming the business fact models only the simplified method even though actual home office expenses (homeOfficeActual / Form 8829) are now modeled in business.ts:152 and lines.ts:163-173. The code itself correctly populates the square footage boxes only for homeOffice.
- Effect: no dollars
- Who meets this: common
- Code: `engine/src/federal/schedule-c/bindings.ts:107`
- Note from the check: Confirmed stale comment at bindings.ts:107 ('the one the fact models') now that homeOfficeActual (Form 8829) is modeled in business.ts:152 and lines.ts:163-173. Also covers duplicates schedule-c-F17 and schedule-c-F22.

**schedule-c-F6** (high confidence). Part IV wrong Form 4562 gate.

- Text, `irs-1040sc-face-2025::sec::face-part-iv::b01`: "Complete this part only if you are claiming car or truck expenses on line 9 and are not required to file Form 4562 for this business."
- Text, `irs-1040sc-inst-2025::sec::line-9::b03`: "1. Complete Schedule C, Part IV, if (a) you are claiming the standard mileage rate, you lease your vehicle, or your vehicle is fully depreciated; and (b) you are not required to file Form 4562 for any other reason."
- Text, `irs-1040sc-inst-2025::sec::line-9::b04`: "Complete Form 4562, Part V, if you are claiming depreciation on your vehicle or you are required to file Form 4562 for any other reason (see Line 13, later)."
- Text, `cfr-26-2025::sec::s1.274-5t::d-2-i`: "The information required on the tax return relates to mileage (total, business, commuting, and other personal mileage), percentage of business use, date placed in service, use of other vehicles, after-work use, whether the taxpayer has evidence to support the business use"
- Engine: partIVVehicle (bindings.ts:217-224) checks line9 > 0 && depreciation === 0 (treating waiting/gap line 13 as 0) instead of !mustFile4562(business.depreciation) (4562/lines.ts:66). Consequently: (1) a business with only prior-year MACRS depreciation (Form 4562 not required) has positive line 13 so Part IV is wrongly left blank, omitting all Reg. § 1.274-5T(d)(2)(i) vehicle disclosures; and (2) a business required to file Form 4562 for 2025 amortization with $0 depreciation (or while line 13 waits/gaps) still populates Part IV. Additionally, the comment at bindings.ts:213-215 is stale, stating 'the engine has no Form 4562' and 'Gap: Form 4562 is also required for amortization that begins in 2025 ..., and no fact gives it', although both are now modeled.
- Effect: no dollars
- Who meets this: common
- Code: `engine/src/federal/schedule-c/bindings.ts:217`
- Note from the check: Confirmed at bindings.ts:211-224: partIVVehicle gates on depreciation === 0 instead of !mustFile4562(business.depreciation), omitting Part IV for prior-year MACRS only, populating Part IV when 2025 amortization requires Form 4562 or line 13 waits/gaps, and keeping stale comments claiming Form 4562 and 2025 amortization are unmodeled. Also covers duplicate schedule-c-F30; distinct from schedule-c-F14.

**schedule-c-F8** (high confidence). Line 9 ignores 5-vehicle SMR limit.

- Text, `irs-1040sc-inst-2025::sec::line-9::b01`: "You must use actual expenses if you used five or more vehicles simultaneously in your business (such as in fleet operations)."
- Engine: BusinessFactValue.vehicles (facts/kinds/business.ts:148) accepts any number of vehicles with standardMileageRate: true. carAndTruckExpenses (lines.ts:39-46) multiplies businessMiles by $0.70 for every vehicle electing standardMileageRate without checking whether five or more vehicles are present, asking whether they were used simultaneously, or returning unsupported (as the comment at lines.ts:36-37 acknowledges).
- Effect: A business using 5 delivery vans simultaneously for 10,000 business miles each (50,000 miles total) with $25,000 actual expenses: if entered with standardMileageRate: true, line 9 deducts $35,000 (50,000 × $0.70) instead of limiting the business to $25,000 actual expenses (or returning unsupported), overstating line 9 expenses and understating net profit by $10,000.
- Who meets this: rare
- Code: `engine/src/federal/schedule-c/lines.ts:39`
- Note from the check: Confirmed at lines.ts:36-46: carAndTruckExpenses multiplies businessMiles by $0.70 for any number of vehicles with standardMileageRate: true without checking or guarding the 5-or-more simultaneous vehicles bar.

**schedule-c-F14** (high confidence). Form 4562 not required for pre-2025 listed property depreciation.

- Text, `irs-1040sc-inst-2025::sec::line-13::b01`: "When to attach Form 4562. You must complete and attach Form 4562 only if you are claiming:"
- Text, `irs-1040sc-inst-2025::sec::line-13::b01`: "• Depreciation on property placed in service during 2025; • Depreciation on listed property (defined later), regardless of the date it was placed in service; or • A section 179 expense deduction."
- Text, `irs-4562-inst-2025::sec::who-must-file::b01`: "Depreciation on any vehicle or other listed property (regardless of when it was placed in service)."
- Engine: mustFile4562 (engine/src/federal/4562/lines.ts:66-73) returns true only when depreciation has 2025 assets, a section 179 carryover, or 2025 amortized costs. While a 2025 listed property asset triggers Form 4562 and is guarded as unsupported by assetGap (4562/assets.ts:79), a business claiming continuing depreciation on pre-2025 listed property—such as a vehicle in business.vehicles with placedInService before 2025 and standardMileageRate false, plus expenses.depreciation or depreciation.priorYearMacrs—does not trigger Form 4562, reports line 13 unguarded, and also suppresses Schedule C Part IV in partIVVehicle (schedule-c/bindings.ts:223) because depreciation is nonzero.
- Effect: no dollars on Schedule C line 13 if the stated prior-year depreciation already reflects section 280F limits, but required Form 4562 (Part V listed-property reporting) is omitted and Schedule C Part IV is left blank; if the pre-2025 vehicle exceeds section 280F annual limits or dropped to 50% or less business use, no limit or recapture is checked.
- Who meets this: Common: any sole proprietor using actual expenses and claiming continuing depreciation on a vehicle placed in service before 2025.
- Code: `engine/src/federal/4562/lines.ts:66`
- Note from the check: Confirmed at 4562/lines.ts:66-73 and 4562/resolveInfo.ts:68-70: mustFile4562 ignores continuing depreciation on pre-2025 listed property (e.g., pre-2025 vehicle with standardMileageRate: false and priorYearMacrs or expenses.depreciation), omitting Form 4562 Part V, leaving line 13 unguarded for § 280F, and also blanking Schedule C Part IV. Distinct from schedule-c-F6.

**schedule-c-F15** (high confidence). Form 8990 gross receipts trigger does not aggregate multiple businesses.

- Text, `irs-1040sc-inst-2025::sec::lines-16a-and-16b::b02`: "You must file Form 8990 to deduct any interest expenses of this trade or business unless you are a small business taxpayer (defined under Part III) or meet one of the other filing exceptions listed in the Instructions for Form 8990."
- Text, `usc-26-2025::sec::s163::j-3`: "meets the gross receipts test of section 448(c) for any taxable year, paragraph (1) shall not apply to such taxpayer for such taxable year."
- Text, `irs-8990-inst-2025::sec::who-must-file::b07`: "For tax years beginning in 2025, a taxpayer meets the gross receipts test if the taxpayer has average annual gross receipts of $31 million or less for the 3 prior tax years."
- Engine: When business_interest.limit is not recorded and there are no K-1 facts, interestLimitEffects (8990/reduction.ts:80-87) and largeBusinessKeys (8990/figures.ts:259-266) trigger Form 8990 only if an individual business that itself has interest expense has 2025 grossReceipts above $31,000,000. It does not sum gross receipts across multiple businesses on the return (including businesses with $0 interest), and it never asks for the 3-prior-year average or tax-shelter status when no single interest-bearing business exceeds $31,000,000 in 2025.
- Effect: A sole proprietor with Business A ($20,000,000 gross receipts, $100,000 interest, $100,000 ATI) and Business B ($15,000,000 gross receipts, $0 interest, $0 ATI) has $35,000,000 combined gross receipts; without business_interest.limit recorded, Form 8990 is skipped and Schedule C deducts all $100,000 of interest instead of the $30,000 (30% of ATI) limit, overstating the deduction by $70,000.
- Who meets this: Rare: a sole proprietor with multiple businesses whose combined gross receipts exceed $31 million, or a taxpayer whose 3-prior-year average exceeded $31 million while 2025 receipts are $31 million or less (or a tax shelter), when business_interest.limit is absent.
- Code: `engine/src/federal/8990/reduction.ts:84`
- Note from the check: Confirmed at 8990/reduction.ts:80-87, 8990/figures.ts:259-266, and 8990/resolveInfo.ts:61-64: without business_interest.limit or K-1s, Form 8990 triggers only when a single interest-bearing business has 2025 grossReceipts > $31M, failing to aggregate gross receipts across businesses or ask 3-prior-year average / tax-shelter status.

**schedule-c-F16** (high confidence). Line 27a allows stated section 179D deduction without Form 7205.

- Text, `irs-1040sc-inst-2025::sec::line-27a::b01`: "Attach Form 7205 to your tax return."
- Text, `irs-1040sc-inst-2025::sec::line-27a::b01`: "You may be able to deduct part or all of the expenses of modifying an existing commercial building to make it energy efficient. For details, see Form 7205 and its instructions."
- Engine: Schedule C line 27a (bindings.ts:345-346) returns buildingDeductionGap(info) ?? expense(info, "energyEfficientBuildings"). If a business states expenses.energyEfficientBuildings without any energy_efficient_building.* facts, resolve7205Info (7205/resolveInfo.ts:20-31) sets mustFile["form-7205"] to false, buildingDeductionGap returns undefined, and line 27a deducts the stated amount without attaching Form 7205 or reducing depreciable asset basis.
- Effect: No dollars on Schedule C line 27a if the stated amount is accurate, though required Form 7205 is omitted; if a $10,000 stated section 179D deduction relates to a 39-year commercial building placed in service in 2025 on Form 4562, the engine fails to reduce the asset's basis by $10,000 (overstating first-year MACRS depreciation by up to ~$246).
- Who meets this: Rare: a sole proprietor who provides expenses.energyEfficientBuildings directly without recording Form 7205 building facts.
- Code: `engine/src/federal/schedule-c/bindings.ts:346`
- Note from the check: Confirmed at bindings.ts:345-346, 7205/resolveInfo.ts:20-31, and 7205/figures.ts:174-177: a directly stated expenses.energyEfficientBuildings without energy_efficient_building.* facts is deducted on line 27a without attaching required Form 7205 or reducing depreciable asset basis.

**schedule-c-F19** (high confidence). Line 30 home-office gross income limit omits Form 4797 gains and losses linked via businessId (with stale comment).

- Text, `irs-1040sc-inst-2025::sec::line-1-2::b01`: "D. Enter the total amount of any losses (as a positive number) shown on Form 8949 (and included on Schedule D) or Form 4797 that are allocable to the business, but not allocable to the business use of the home"
- Text, `irs-1040sc-inst-2025::sec::line-1-2::b01`: "E. Gross income limitation. Subtract line D from line C. Enter the result here and on line 1 of the simplified method worksheet"
- Text, `usc-26-2025::sec::s280a::c-5-A`: "(A) the gross income derived from such use for the taxable year, over"
- Text, `usc-26-2025::sec::s280a::c-5-B`: "(ii) the deductions allocable to the trade or business (or rental activity) in which such use occurs (but which are not allocable to such use) for such taxable year."
- Engine: homeOfficeExpenses (schedule-c/lines.ts:179, 195) and form8829Figures (8829/lines.ts:101, 108) set the home-office gross income limit equal to Schedule C line 29 alone, commenting that no fact ties a Form 8949 or 4797 gain or loss to the business. However, BusinessPropertySaleFactValue (facts/kinds/businessPropertySale.ts:126) now links Form 4797 sales to a Schedule C business via businessId, yet neither simplified nor Form 8829 adds business-home Form 4797 gains or subtracts non-home-use business Form 4797 losses (confirmed in federal/4797/QUESTIONS.md:199-204).
- Effect: A business with a 300 sq ft simplified home office ($1,500), Schedule C line 29 of $1,500, and a $1,000 Form 4797 loss on business equipment linked via businessId should have Worksheet line 1 of $500 and line 30 limited to $500, but the engine allows $1,500 (overstating line 30 and understating line 31 by $1,000). Conversely, with line 29 of $500 and a $1,000 Form 4797 business-home gain linked via businessId, line 30 is $500 instead of $1,500 ($1,000 understated deduction).
- Who meets this: rare: requires a Schedule C home office whose line 30 is constrained by tentative profit and a Form 4797 business-property sale linked to that business via businessId.
- Code: `engine/src/federal/schedule-c/lines.ts:179`
- Note from the check: Confirmed at schedule-c/lines.ts:178-180,195, 8829/lines.ts:100-108, businessPropertySale.ts:126, and 4797/QUESTIONS.md:199-204: both simplified and Form 8829 gross income limits omit Form 4797 gains/losses linked via businessId and keep stale comments saying no fact links Form 4797 to a business.

**schedule-c-F20** (high confidence). Line 30 allows mixing simplified and actual (Form 8829) home-office methods across two businesses of the same owner with no shared-home guard.

- Text, `irs-1040sc-inst-2025::sec::line-30::b03`: "If you conduct more than one business that qualifies for this deduction in your home, your election to use the simplified method applies to all your qualified business uses of your home. You are limited to a maximum of 300 square feet for all of the businesses you conduct in your home"
- Engine: ownerSquareFeet (schedule-c/lines.ts:121-123) checks only other businesses of the same owner that have homeOffice (simplified), and sharedHomeGap (8829/lines.ts:35-38) checks only other businesses of the same owner that have homeOfficeActual (Form 8829). Neither checks when one business of the same owner uses homeOffice and another uses homeOfficeActual, even though no fact indicates whether the two offices are in the same home or separate homes.
- Effect: A renter conducting two Schedule C businesses in the same 1,000 sq ft home ($24,000 annual rent), each using a separate 200 sq ft room, who elects simplified for Business 1 ($1,000) and Form 8829 for Business 2 (20% x $24,000 = $4,800): the engine allows $5,800 total across both Schedules C instead of requiring both businesses in the same home to use the simplified method under a single 300 sq ft cap ($1,500 max total), overstating deductions by $4,300.
- Who meets this: rare: same owner with two Schedule C businesses in the same home where one records homeOffice and the other records homeOfficeActual.
- Code: `engine/src/federal/schedule-c/lines.ts:121`
- Note from the check: Confirmed at schedule-c/lines.ts:117-127 and 8829/lines.ts:29-40: ownerSquareFeet checks only other homeOffice businesses and sharedHomeGap checks only other homeOfficeActual businesses, allowing one owner to mix simplified and Form 8829 across two businesses with no shared-home guard.

**schedule-c-F21** (medium confidence). Line 30 simplified method hardcodes Worksheet line 3b to 1.0 with no guard for nonexclusive home daycare use.

- Text, `irs-1040sc-inst-2025::sec::instructions-for-the-daycare-facility-worksheet::b01`: "If you don't use the area of your home exclusively for daycare, you must reduce the prescribed rate before figuring your deduction using the simplified method."
- Text, `usc-26-2025::sec::s280a::c-4-C`: "If a portion of the taxpayer's dwelling unit used for the purposes described in subparagraph (A) is not used exclusively for those purposes, the amount of the expenses attributable to that portion shall not exceed an amount which bears the same ratio"
- Engine: homeOfficeExpenses (schedule-c/lines.ts:26, 181-182, 194) multiplies allowable square feet directly by SIMPLIFIED_METHOD_RATE ($5), fixing Simplified Method Worksheet line 3b at 1.0. HomeOfficeSimplified (business.ts:65-76) and homeOfficeGap (lines.ts:146-155) have no daycare or nonexclusive-use flag or guard.
- Effect: A home daycare provider using 300 sq ft nonexclusively for 3,400 hours in 2025 (3,400 / 8,760 = 0.3881; line 3c = $1.94/sq ft) should deduct 300 x $1.94 = $582 on line 30, but if recorded with homeOffice the engine allows 300 x $5 = $1,500 ($918 overstated deduction).
- Who meets this: rare: home daycare providers electing the simplified method for nonexclusive space (business.ts:68 comments that businessSquareFeet is exclusive-use area, but no code guard enforces this).
- Code: `engine/src/federal/schedule-c/lines.ts:194`
- Note from the check: Confirmed at schedule-c/lines.ts:26,181-182,194 and business.ts:65-76: simplified method hardcodes Worksheet line 3b to 1.0 ($5/sq ft) with no question or guard for nonexclusive home daycare use under IRC § 280A(c)(4)(C) (unlike Form 8829, which lists lines 4-6 in unsupported).

**schedule-c-F24** (high confidence). Notary public Schedule C net profit is unguardedly included in Schedule SE self-employment tax.

- Text, `irs-1040sc-inst-2025::sec::line-31::b03`: "Notary public. Do not enter your net profit from line 31 on Schedule SE (Form 1040), line 2, unless you are required to file Schedule SE (Form 1040) because you have other self-employment income."
- Text, `cfr-26-2025::sec::s1.1402(c)-2::b`: "(However, the service of a notary public could not be made the subject of a section 218 agreement under the Social Security Act because notaries are not "employees" within the meaning of that section. Accordingly, such service does not constitute a trade or business.)"
- Text, `usc-26-2025::sec::s1402::c-1`: "(1) the performance of the functions of a public office, other than the functions of a public office of a State or a political subdivision thereof with respect to fees received in any period in which the functions are performed in a position compensated solely on a fee basis"
- Engine: schedule-se/resolveInfo.ts:39-44 includes netProfit of every taxpayer-owned Schedule C business on Schedule SE line 2 and in Schedule SE mustFile (and schedule-c/bindings.ts:39 assumes every business fact is self-employment income). Neither BusinessFactValue nor Schedule C nor Schedule SE has a notary-public flag or guard (unlike statutory employees, which are guarded on 0.line.1_statutory_employee). Schedule SE instructions (irs-1040sse-inst-2025::sec::income-and-losses-not-included-in-net::b01) confirm that even when Schedule SE is filed for other SE income, notary net profit is subtracted as 'Exempt—Notary' on line 3, so all texts agree notary net profit owes $0 SE tax.
- Effect: A notary public with $10,000 Schedule C net profit and no other SE income owes $0 SE tax (no Schedule SE required); the engine files Schedule SE and assesses $1,413 SE tax ($10,000 x 92.35% = $9,235 x 15.3%) and claims a $707 half-SE-tax deduction on Schedule 1 line 15.
- Who meets this: rare: sole proprietors reporting notary public fees on Schedule C (accepted by standard BusinessFactValue inputs with no guard).
- Code: `engine/src/federal/schedule-se/resolveInfo.ts:39`
- Note from the check: Confirmed at schedule-se/resolveInfo.ts:39-44 and schedule-c/bindings.ts:39: every taxpayer Schedule C business is unguardedly included in Schedule SE net earnings with no notary-public exclusion or guard under IRC § 1402(c)(1) and 26 CFR § 1.1402(c)-2(b).

**schedule-c-F29** (medium confidence). Line 9 allows vehicle expenses when Part IV line 47a (hasEvidence) is No.

- Text, `irs-1040sc-inst-2025::sec::line-47::b01`: "Specific recordkeeping rules apply to car or truck expenses. For more information about what records you must keep, see Pub. 463."
- Text, `usc-26-2025::sec::s274::d`: "No deduction or credit shall be allowed— (1) under section 162 or 212 for any traveling expense (including meals and lodging while away from home), (2) for any expense for gifts, or (3) with respect to any listed property (as defined in section 280F(d)(4)), unless the taxpayer substantiates"
- Text, `usc-26-2025::sec::s280f::d-4`: "Except as provided in subparagraph (B), the term "listed property" means— (i) any passenger automobile, (ii) any other property used as a means of transportation"
- Engine: BusinessVehicle accepts hasEvidence (printed on Part IV line 47a at bindings.ts:372-375), but carAndTruckExpenses (lines.ts:39-46) includes every vehicle's standard mileage amount, parking/tolls, and stated actual carAndTruck expenses in line 9 even when hasEvidence is false, with no disallowance or unsupported guard (and without distinguishing section 274(i) qualified nonpersonal use vehicles).
- Effect: A sole proprietor with 10,000 business miles using the standard mileage rate ($0.70/mile) who answers No to line 47a (hasEvidence: false) still receives a $7,000 deduction on Schedule C line 9 (lowering Schedule C line 31 net profit by $7,000) instead of $0 or an unsupported guard under IRC section 274(d)(3).
- Who meets this: Uncommon: any supported Schedule C taxpayer who enters a vehicle with hasEvidence set to false.
- Code: `engine/src/federal/schedule-c/lines.ts:39`
- Note from the check: Confirmed at schedule-c/lines.ts:39-46 and bindings.ts:372-375: carAndTruckExpenses allows full line 9 deductions even when BusinessVehicle.hasEvidence is explicitly false, with no IRC § 274(d)(3) disallowance or unsupported guard (nor a § 274(i) qualified nonpersonal use vehicle exception field).

## Class 2: two texts disagree and the engine follows one

**schedule-c-F9** (high confidence). Form 4136 credit year conflict.

- Text, `irs-1040sc-inst-2025::sec::line-6::b01`: "• Credit for federal tax paid on fuels claimed on your 2024 Form 1040 or 1040-SR."
- Text, `irs-pub-225-2025::sec::including-the-credit-or::b01`: "Example. Morgan Brown, a farmer who uses the cash method, filed a 2025 Form 1040 on March 2, 2026. On the Schedule F, Morgan deducted the total cost of gasoline (including $110 of excise taxes) used on the farm for farm- ing purposes. Then, on Form 4136, Morgan claimed the $110 as a credit, then reports the $110 as other income on line 8 of the 2025 Schedule F."
- Text, `irs-pub-225-2025::sec::including-the-credit-or::b02`: "If you use an accrual method, include the amount of credit or refund in gross income for the tax year in which you used the fuels."
- Engine: In federal/4136/receivers.ts:18-46, for a cash-method business the engine follows Schedule C line 6 (and Pub. 225's prose rule rather than its contradictory cash-method example): it does not add the 2025 Form 4136 credit to 2025 line 6 (only the 2024 credit stated in otherIncome is included). For an accrual-method business, the engine follows Pub. 225 rather than Schedule C's blanket 2024 text, treating the 2025 credit as 2025 income and flagging line 6 unsupported via accrualCreditGap (4136/receivers.ts:62).
- Effect: For a cash-method business claiming a $110 2025 Form 4136 credit, the engine adds $0 to 2025 line 6 whereas Pub. 225's cash-method example would include $110 in 2025 income ($110 higher 2025 net profit). For an accrual-method business claiming a $155 2025 Form 4136 credit, following Pub. 225 treats $155 as 2025 income whereas Schedule C's literal '2024 Form 1040' text would defer $155 to 2026 ($155 lower 2025 net profit).
- Who meets this: rare
- Code: `engine/src/federal/4136/receivers.ts:18`
- Note from the check: Confirmed documented author DECISIONs at 4136/receivers.ts:18-46: Schedule C line 6 instructions (2024 credit) vs. Pub. 225 cash-method example (2025 credit) and accrual-method rule (year fuel was used).

**schedule-c-F10** (high confidence). Form 8864 line 11 vs. line 9.

- Text, `irs-1040sc-inst-2025::sec::line-6::b01`: "• Any amount of credit for biodiesel, renewable diesel, and sustainable aviation fuel claimed on line 11 of Form 8864."
- Text, `irs-8864-face-2025::sec::face-page-1::b01`: "9 Add lines 7 and 8. Include this amount in income for your tax year. See instructions"
- Text, `irs-8864-inst-2025::sec::line-9::b01`: "Include this amount in income, under "other income" on the applicable line of your income tax return, even if you can't use all of the credit because of the tax liability limit."
- Engine: Following Form 8864's face and line 9 instructions (federal/8864/receivers.ts:7-21, activitiesOnReturn.ts:100-108), the engine adds only the producing business's share of Form 8864 line 9 (own production) to Schedule C line 6, excluding pass-through credits on Form 8864 line 10 (which line 11 adds to line 9 and which the pass-through entity already included in its own income).
- Effect: A sole proprietor with $1,000 of own-production agri-biodiesel credit on Form 8864 line 9 and $500 of pass-through credit on line 10 (line 11 = $1,500): the engine adds $1,000 to Schedule C line 6, whereas following Schedule C's literal line 11 instruction would add $1,500 ($500 higher Schedule C line 6 and net profit).
- Who meets this: rare
- Code: `engine/src/federal/8864/receivers.ts:7`
- Note from the check: Confirmed documented author DECISION at 8864/receivers.ts:7-21 and activitiesOnReturn.ts:100-108: Schedule C line 6 instructions cite Form 8864 line 11 while Form 8864 face/instructions require line 9 only; engine follows Form 8864 line 9.

**schedule-c-F11** (high confidence). Form 6478 line 3 vs. line 1(c).

- Text, `irs-1040sc-inst-2025::sec::line-6::b01`: "• Any amount of credit for biofuel claimed on line 3 of Form 6478."
- Text, `irs-6478-inst-2025::sec::line-2::b01`: "The credit shown in column (c) on line 1 must be included in income under "other income" on the applicable line of your income tax return, even if you can't use all of the credit because of the tax liability limit."
- Text, `irs-6478-inst-2025::sec::line-3::b01`: "Enter the total biofuel producer credits from: • Schedule K-1 (Form 1065), Partner's Share of Income, Deductions, Credits, etc., box 15 (code l); • Schedule K-1 (Form 1120-S), Shareholder's Share of Income, Deductions, Credits, etc., box 13 (code l); • Schedule K-1 (Form 1041), Beneficiary's Share of Income, Deductions, Credits, etc., box 13 (code H); and • Form 1099-PATR, Taxable Distributions Received From Cooperatives, box 12, or other notice of credit allocation."
- Engine: Following Form 6478's line 2 and line 3 instructions (federal/6478/lines.ts:34-35, activitiesOnReturn.ts:93-111), the engine adds nothing from Form 6478 line 3 (pass-through credits already included in the entity's income) to Schedule C line 6, and own-production lines 1-2 cannot be used for a 2025 individual return because IRC § 40(b)(6)(J)(i) expired after 2024.
- Effect: A sole proprietor reporting a $500 fiscal-year pass-through biofuel producer credit on Form 6478 line 3: the engine adds $0 to Schedule C line 6, whereas following Schedule C's literal line 3 instruction would add $500 to Schedule C line 6 and net profit (double-counting income already included by the pass-through entity).
- Who meets this: rare
- Code: `engine/src/federal/6478/lines.ts:34`
- Note from the check: Confirmed at 6478/lines.ts:34-35 and 6478/QUESTIONS.md item 6: Schedule C line 6 instructions cite Form 6478 line 3 (pass-through credits) while Form 6478 instructions require only line 1(c) in income; engine follows Form 6478 and adds $0 from line 3.

**schedule-c-F31** (high confidence). Schedule C instructions disallow entire Form 8826 expenditure vs credit-only reduction in Form 8826 and section 44(d)(7).

- Text, `irs-1040sc-inst-2025::sec::part-v::b03`: "However, you can't take both a credit (on Form 8826) and a deduction for the same expenditures."
- Text, `irs-8826-form-2025::sec::line-6::b01`: "Denial of double benefit. To the extent of the credit shown on line 6, the eligible access expenditures may not be claimed as a deduction in figuring taxable income, capitalized, or used in figuring any other credit."
- Text, `irs-pub-551-2025::sec::deducting-vs-capitalizing-costs::b02`: "If you claim the disabled access credit, you must reduce the amount you deduct or capitalize by the amount of the credit."
- Text, `usc-26-2025::sec::s44::d-7`: "In the case of the amount of the credit determined under this section— (A) no deduction or credit shall be allowed for such amount under any other provision of this chapter"
- Engine: disabledAccessReductions (engine/src/federal/8826/figures.ts:181-209) and activitiesOnReturn.ts:215-221, 347-364 follow Form 8826 line 6, Pub. 551, and IRC section 44(d)(7)(A), reducing the named Schedule C expense line or Part V entry only by the business's share of Form 8826 line 6 credit (floored at zero), rather than disallowing the entire expenditure.
- Effect: For an eligible small business with $10,250 of qualifying barrier-removal expenditures in Part V (producing a $5,000 Form 8826 line 6 credit), the engine allows a $5,250 Schedule C Part V deduction ($10,250 minus $5,000), whereas a literal reading of Schedule C instructions would disallow the entire deduction ($0), increasing Schedule C line 31 net profit by $5,250.
- Who meets this: Rare: eligible small businesses claiming both the Form 8826 disabled access credit and a Schedule C deduction for the same expenditures.
- Code: `engine/src/federal/8826/figures.ts:181`
- Note from the check: Confirmed documented author DECISION at 8826/figures.ts:169-209 and activitiesOnReturn.ts:215-221,347-364: Schedule C Part V instructions disallow both credit and deduction for the same expenditures while Form 8826 line 6, Pub. 551, and IRC § 44(d)(7) reduce the deduction only by the credit; engine follows Form 8826 / § 44(d)(7).

## Class 3: a text is unclear, in error, or not in the library

**schedule-c-F12** (high confidence). Form 8873 statutory authority missing.

- Text, `irs-1040sc-inst-2025::sec::part-i::b01`: "In certain circumstances, however, gross income does not include extraterritorial income that is qualifying foreign trade income. Use Form 8873 to figure the extraterritorial income exclusion. Report it on Schedule C as explained in the Instructions for Form 8873."
- Engine: Following the Schedule C and Form 8873 line 52 instructions (federal/8873/placement.ts:26-29, activitiesOnReturn.ts:489), the engine places the business's Form 8873 line 52 exclusion in Schedule C Part V labeled 'Extraterritorial income exclusion from Form 8873' (reducing net profit via lines 48 and 27b). Former IRC § 114 and §§ 941-943 were repealed, and the uncodified transition relief notes are not in the 2025 USC/CFR corpus.
- Effect: no dollars
- Who meets this: rare
- Code: `engine/src/federal/8873/placement.ts:26`
- Note from the check: Confirmed at 8873/placement.ts:26-29 and activitiesOnReturn.ts:489: former IRC §§ 114 and 941-943 were repealed and uncodified transition relief notes are not in the 2025 USC/CFR corpus.

**schedule-c-F13** (high confidence). 1099-NEC $600 vs. $2,000 note missing.

- Text, `irs-1040sc-inst-2025::sec::line-10::b01`: "You must file Form 1099-NEC to report certain commissions and fees of $600 or more during the year."
- Text, `irs-1040sc-inst-2025::sec::line-11::b01`: "You must file Form 1099-NEC to report contract labor payments of $600 or more during the year."
- Text, `usc-26-2025::sec::s6041a::a`: "(2) the aggregate of such remuneration paid to such person during such calendar year equals or exceeds the dollar amount in effect for such calendar year under section 6041(a),"
- Text, `usc-26-2025::sec::s6041::a`: "of $2,000 or more in any calendar year,"
- Text, `cfr-26-2025::sec::s1.6041-1::a-1-i`: "(A) Salaries, wages, commissions, fees, and other forms of compensation for services rendered aggregating $600 or more."
- Engine: The engine does not compute outgoing Form 1099-NEC filing obligations or enforce either threshold; bindings.ts:301-302 copies the taxpayer's boolean paymentsRequire1099 to line I and bindings.ts:402-403 guards line J as unsupported. The conflict between the $600 threshold in the 2025 instructions/Reg. § 1.6041-1(a)(1)(i)(A) and $2,000 in the codified 2025 USC § 6041(a) text arises because the statutory effective-date note (P.L. 119-21 effective after 2025) is not in the corpus.
- Effect: no dollars
- Who meets this: common
- Code: `engine/src/federal/schedule-c/bindings.ts:301`
- Note from the check: Effective-date statutory library limit: 2025 USC § 6041(a) text prints $2,000 without the P.L. 119-21 effective-date note (effective after 2025), while 2025 Schedule C instructions and Reg. § 1.6041-1 state $600.

**schedule-c-F18** (medium confidence). Section 163(j) carryforward vs. current-year ordering unstated for individuals.

- Text, `cfr-26-2025::sec::s1.163(j)-5::b-2`: "For a taxpayer that is a C corporation, current-year business interest expense is deducted in the current taxable year before any disallowed business interest expense carryforwards from a prior taxable year are deducted in that year."
- Text, `irs-8990-inst-2025::sec::line-30::b02`: "If the amount on line 29 is less than the amount on line 5 and business interest expense is reported on more than one location on the return (such as ordinary business interest expense and farming interest expense), then the disallowed business interest expense must be allocated to each source in proportion to the total amount of business interest expense from each source."
- Engine: disallowedBySource (engine/src/federal/8990/lines.ts:182-193, applied to Schedule C lines 16a and 16b in 8990/reduction.ts:109-124) applies the C-corporation ordering rule to individuals: Form 8990 line 31 disallowed interest reduces the prior-year carryforward (line 2) first, and only the remainder is allocated proportionally across current-year Schedule C interest lines. 26 CFR § 1.163(j)-5(b)(2) states that ordering only for C corporations and no regulation in the library specifies an ordering rule for individuals.
- Effect: On a joint return subject to section 163(j) where Taxpayer's Business A has $100,000 current interest and Spouse's Business B has a $100,000 prior-year carryforward (with $100,000 disallowed on Form 8990 line 31), the engine deducts $100,000 on Business A and $0 on Business B, whereas proportional allocation deducts $50,000 on each—shifting $50,000 of Schedule C net profit between spouses (potentially changing Schedule SE social security tax by up to $6,200 if one spouse is above the wage base and the other is below, or changing QBI if one business is an SSTB).
- Who meets this: Rare: an individual subject to section 163(j) with both current-year Schedule C interest and a prior-year disallowed business interest carryforward across multiple businesses.
- Code: `engine/src/federal/8990/lines.ts:182`
- Note from the check: Confirmed documented author DECISION at 8990/lines.ts:161-193 and 8990/reduction.ts:109-124: 26 CFR § 1.163(j)-5(b)(2) states current-before-carryforward ordering only for C corporations and no regulation specifies individual ordering; engine applies C-corp ordering to individuals.

**schedule-c-F27** (high confidence). Simplified Method Worksheet line 1 multi-home note says 'during the period you owned the home', leaving renters unspecified.

- Text, `irs-1040sc-inst-2025::sec::line-1-2::b02`: "Note: If you had more than one home in which you conducted this business during the year, include only the income earned and the deductions attributable to that income during the period you owned the home for which you elected to use the simplified method."
- Engine: HomeOfficeSimplified (business.ts:65-76) has no multi-home or occupancy-period field. When allGrossIncomeFromHome is true, homeOfficeExpenses (schedule-c/lines.ts:184-196) uses full-year Schedule C line 29 as Worksheet line 1; when false it returns unsupported (partOfIncomeFromHome); and a business providing both homeOffice and homeOfficeActual is rejected as malformed (business.ts:286). Rev. Proc. 2013-13 is not in the statute/CFR library.
- Effect: For a renter who moved mid-year (Jan-June Home 1 simplified 300 sq ft -> 150 avg sq ft = $750; July-Dec Home 2) with $300 net profit in Jan-June and $2,000 net profit in July-Dec, limiting Worksheet line 1 to the period Home 1 was occupied yields a $300 deduction instead of $750 ($450 difference).
- Who meets this: only with an input the engine lacks: no multi-home occupancy-period input exists and allGrossIncomeFromHome: false is guarded as unsupported.
- Code: `engine/src/federal/schedule-c/lines.ts:184`
- Note from the check: Confirmed text ambiguity and library limit: Schedule C Simplified Method Worksheet line 1 multi-home note says 'during the period you owned the home' (leaving renters unspecified) and Rev. Proc. 2013-13 is absent from the library (note: partial-home income is guarded in code when allGrossIncomeFromHome is false).

**schedule-c-F28** (high confidence). Daycare Facility Worksheet line 1 example erroneously directs entry on nonexistent 'line 4'.

- Text, `irs-1040sc-inst-2025::sec::line-1-3::b01`: "Example. Your home is used Monday through Friday for 12 hours per day for 250 days during the year. It's also used on 50 Saturdays for 8 hours a day. Enter 3,400 hours on line 4 (3,000 hours for weekdays plus 400 hours for Saturdays)."
- Text, `irs-1040sc-inst-2025::sec::line-2-3::b01`: "1. Multiply days used for daycare during the year by hours used per day"
- Engine: The engine does not model the Daycare Facility Worksheet at all; schedule-c/lines.ts:26, 194 hardcodes Simplified Method Worksheet line 3b to 1.0 (see schedule-c-S4F3). The Daycare Facility Worksheet has only lines 1 through 3, so 'line 4' in the example is an IRS instruction error (wrong cross-reference, likely copied from Form 8829 line 4) and should say 'line 1'.
- Effect: no dollars
- Who meets this: only with an input the engine lacks: Daycare Facility Worksheet hours inputs are not modeled.
- Code: `engine/src/federal/schedule-c/lines.ts:194`
- Note from the check: Confirmed IRS instruction error: the Daycare Facility Worksheet line 1 example directs entering 3,400 hours on 'line 4' even though the worksheet has only lines 1-3.

## Candidates the check rejected

- **schedule-c-F5**: Line 31 unguarded when line G No. Rejected: Exact duplicate of schedule-c-F2 (same unguarded blank line 31 at lines.ts:232 when business.materiallyParticipated is false).
- **schedule-c-F7**: Statutory employee W-2 ignored. Rejected: Exact duplicate of schedule-c-F1 (same omission of W2FactValue.box13.statutoryEmployee in resolveInfo.ts:39-63 and Form 1040 line 1a).
- **schedule-c-F17**: Stale comment on line 30 claims only simplified method is modeled. Rejected: Exact duplicate of schedule-c-F4 (same stale comment at bindings.ts:107 claiming only the simplified home-office method is modeled).
- **schedule-c-F22**: Stale comment on squareFeet states the business fact models only the simplified home-office method. Rejected: Exact duplicate of schedule-c-F4 (same stale comment at bindings.ts:107 claiming only the simplified home-office method is modeled).
- **schedule-c-F23**: Line 31 is silently blank (unguarded) when line G is No (materiallyParticipated: false), and Form 8582 ignores Schedule C. Rejected: Exact duplicate of schedule-c-F2 (same unguarded blank line 31 at lines.ts:232 when business.materiallyParticipated is false and Form 8582 ignores Schedule C).
- **schedule-c-F25**: 26 CFR 1.1402(b)-1(d) conflicts with IRC 1402(b) and Schedule C instructions on nonresident alien SE tax under a totalization agreement. Rejected: Unreachable path / outside engine scope today: the engine prepares Form 1040 only and models neither Form 1040-NR nor nonresident-alien totalization coverage, so IRC § 1402(b) and 26 CFR § 1.1402(b)-1(d) produce the exact same result on every reachable return.
- **schedule-c-F26**: 26 CFR 1.1402(a)-8(a) conflicts with IRC 1402(a)(5)(A) on attributing community trade-or-business income for SE tax. Rejected: Exact duplicate of prior audited finding schedule-se-F5 (same conflict between outdated 26 CFR § 1.1402(a)-8(a) and IRC § 1402(a)(5)(A) for community trade-or-business SE tax attribution at schedule-se/resolveInfo.ts:35-44).
- **schedule-c-F30**: Stale Part IV comment and partIVVehicle ignore 2025 amortization Form 4562 requirement. Rejected: Exact duplicate of schedule-c-F6 (same stale comment at bindings.ts:211-215 and wrong Form 4562 gate in partIVVehicle at bindings.ts:217-224).
