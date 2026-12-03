# Schedule E — Law Audit Findings

Back to [findings index](../findings.md) | [tracking](../tracking.md)

- **Form folder:** `schedule-e`
- **Audit date:** 2026-11-30
- **Kept findings:** 11 Class 1 / 1 Class 2 / 4 Class 3 / 0 Class 4 (16 total)
- **Worked examples in the instructions:** 1

## Class 1: the texts agree and the engine does something else or less

**schedule-e-F1** (high confidence). Stale comment in resolveInfo.ts states the engine has facts for Part I only.

- Text, `irs-1040se-inst-2025::sec::general-instructions::b01`: "Use Schedule E (Form 1040) to report income or loss from rental real estate, royalties, partnerships, S corporations, estates, trusts, and residual interests in REMICs."
- Engine: Comment at resolveInfo.ts:144-145 says 'The engine has facts for Part I only: a rental or royalty property fact files the schedule,' whereas lines 155-157 and 171-175 of the same file also trigger Schedule E for Schedule K-1s (Parts II and III) and Form 4835.
- Effect: no dollars
- Who meets this: common (stale code comment naming a gap that no longer exists)
- Code: `engine/src/federal/schedule-e/resolveInfo.ts:144`

**schedule-e-F2** (high confidence). Schedule E lines 12 and 13 do not apply or guard the section 163(j) business interest limitation (Form 8990) for rental real estate.

- Text, `irs-1040se-inst-2025::sec::what-s-new::b01`: "Business interest expense limitation. The business interest expense in your rental real estate activity may be limited."
- Text, `usc-26-2025::sec::s163::j-1`: "The amount allowed as a deduction under this chapter for any taxable year for business interest shall not exceed the sum of— (A) the business interest income of such taxpayer for such taxable year, (B) 30 percent of the adjusted taxable income"
- Engine: rentalsOnReturn (activitiesOnReturn.ts:574-585) does not call withBusinessInterestLimit, and schedule-e/lines.ts:102-106 deducts mortgageInterest (line 12) and otherInterest (line 13) in full with no check of business_interest.limit or Form 8990. In 8990/resolveInfo.ts:47,57,62 and 8990/figures.ts:259-266,311, only Schedule C businesses enter line 1 and largeBusinessKeys, so a rental-only return never even triggers Form 8990; and even when a Schedule C business triggers Form 8990 and rentalsAndFarmsOutsideLimit: false sets a gap on Form 8990 Part I (8990/figures.ts:145-146), Schedule E still deducts 100% of line 12 and 13 interest unguarded.
- Effect: A non-exempt rental real estate trade or business with $35,000,000 rents, $33,500,000 other expenses, $0 depreciation, and $1,000,000 mortgage interest (ATI $1,500,000; 30% limit $450,000) deducts the full $1,000,000 on Schedule E line 12 instead of $450,000 (or unsupported), overstating deductions and understating taxable income by $550,000.
- Who meets this: rare (large rental real estate trades or businesses exceeding the section 448(c) gross receipts test or tax shelters not electing out under section 163(j)(7)(B))
- Code: `engine/src/federal/schedule-e/lines.ts:102`
- Note from the check: Also covers schedule-e-R93 (lines-12-and-13::b02); schedule-e-F13 is rejected as a duplicate.

**schedule-e-F3** (high confidence). Line 2 QJV checkbox ignores trade-or-business and spousal material-participation requirements and conflicts with reporting each spouse's interest as a separate property.

- Text, `irs-1040se-inst-2025::sec::qualified-joint-venture-qjv::b01`: "If you and your spouse each materially participate (see Material participation in the Instructions for Schedule C) as the only members of a jointly owned and operated rental real estate business and you file a joint return for the tax year, you can elect to be treated as a QJV"
- Text, `irs-1040se-inst-2025::sec::qualified-joint-venture-qjv::b02`: "To make this election for your rental real estate business, check the "QJV" box on line 2 for each property that is part of the QJV. You must divide all items of income, gain, loss, deduction, and credit attributable to the rental real estate business between you and your spouse"
- Text, `usc-26-2025::sec::s761::f`: "the term "qualified joint venture" means any joint venture involving the conduct of a trade or business if— (A) the only members of such joint venture are a husband and wife, (B) both spouses materially participate (within the meaning of section 469(h) without regard to paragraph (5) thereof)"
- Engine: bindings.ts:58-66 checks only filingStatus === 'married_filing_jointly', rentalOwnerOf(property) === 'joint', and property.qualifiedJointVenture === true. It does not check tradeOrBusiness === true or that both spouses separately materially participate (not even checking property.materiallyParticipated === true). Moreover, requiring owner === 'joint' means that when spouses divide items and report each spouse's share as separate properties (owner: 'taxpayer' and owner: 'spouse', both with qualifiedJointVenture: true), both line 2 QJV boxes evaluate to false; conversely, entering a single owner: 'joint' property checks QJV on one column without dividing items across separate spouse columns.
- Effect: no dollars directly on joint Form 1040 totals (combined net income/loss is unchanged), but separate spouse QJV properties fail to check the QJV election boxes (leaving a Form 1065 partnership filing obligation), and ineligible non-trade-or-business or non-materially-participated joint properties improperly check the QJV box.
- Who meets this: rare (married joint filers electing QJV for a jointly operated rental real estate trade or business)
- Code: `engine/src/federal/schedule-e/bindings.ts:58`

**schedule-e-F4** (high confidence). Dwelling unit used as a home is classified as a passive activity and triggers Form 8582.

- Text, `irs-1040se-inst-2025::sec::activities-that-are-not-passive-activities::b03`: "The rental of a dwelling unit that you used as a home is not subject to the passive loss limitation rules."
- Text, `usc-26-2025::sec::s469::j-10`: "If a passive activity involves the use of a dwelling unit to which section 280A(c)(5) applies for any taxable year, any income, deduction, gain, or loss allocable to such use shall not be taken into account for purposes of this section"
- Engine: rentals/passive.ts:46-62 (isPassiveActivity) never tests whether personalUseDays > max(14, 10% * fairRentalDays), so it returns passive = true for a non-real-estate-professional's dwelling unit used as a home. Consequently, 8582/resolveInfo.ts:125-128 marks Form 8582 as required to file (mustFile = true) whenever the home rental has any expenses.
- Effect: no dollars on Schedule E itself (line 21 is separately blanked for personalUseDays > 0), but Form 8582 is erroneously triggered as required to file for a dwelling unit used as a home.
- Who meets this: common (taxpayers renting out a vacation home or residence used personally > 14 days or > 10% of rental days)
- Code: `engine/src/federal/rentals/passive.ts:46`
- Note from the check: On a return with another passive rental, classifying the personal-use home as passive also leaves Form 8582 Parts IV/V waiting because line 21 is undefined.

**schedule-e-F5** (high confidence). Rental properties with personal use days (> 0) silently blank lines 5–21, 23a–26, and 41 with no guard or missing input, dropping rental income to $0 on Form 1040.

- Text, `irs-1040se-inst-2025::sec::line-2::b03`: "If you did use the unit as a home and rented the unit out for 15 or more days in 2025, you may not be able to deduct all your rental expenses. See Pub. 527 for more information."
- Text, `irs-1040se-inst-2025::sec::line-2::b03`: "Regardless of whether you used the unit as a home, expenses related to days of personal use do not qualify as rental expenses. You must allocate your expenses based on the number of days of personal use to total use of the property. For example, you used your property for personal use for 7 days"
- Text, `usc-26-2025::sec::s280a::e`: "the amount deductible under this chapter with respect to expenses attributable to the rental of the unit (or portion thereof) for the taxable year shall not exceed an amount which bears the same relationship to such expenses as the number of days during each year that the unit (or portion thereof)"
- Engine: lines.ts:69-71 (expensesAsStated) returns false whenever personalUseDays !== 0, silently leaving lines 5–21 undefined while line 3 still prints gross rents (lines.ts:78-79) and line 19's description box still prints otherDescription (lines.ts:175-188). resolveInfo.ts:56 calls personalUseUnknown (lines.ts:74-76), which checks only personalUseDays === undefined—not personalUseDays > 0—and no line returns unsupported(...). As a result, missingInputs is empty, totals.ts:37 (columnsReady) returns undefined, lines 23a–26 and 41 stay blank, and schedule-1/bindings.ts:58-61 carries undefined ($0) to Schedule 1 line 5 and Form 1040 (also dropping every other Part I property's income on the return).
- Effect: A taxpayer with a vacation property rented 63 fair rental days and used 7 personal days (not used as a home: 7 ≤ 14), $10,000 rents, and $4,000 repairs should deduct 90% ($3,600) and report $6,400 net rental income; the engine prints $10,000 on line 3, leaves lines 5–21, 23a–26, and 41 blank with no missing input or unsupported error, and carries $0 to Schedule 1 line 5 — understating taxable income by $6,400.
- Who meets this: common (any landlord renting a vacation property or dwelling unit with even 1 personal use day)
- Code: `engine/src/federal/schedule-e/lines.ts:69`

**schedule-e-F6** (high confidence). A home rented fewer than 15 days blocks columnsReady and silently wipes out all other Part I properties from lines 23a–26 and 41.

- Text, `irs-1040se-inst-2025::sec::line-2::b02`: "If you did use the unit as a home and rented the unit out for fewer than 15 days in 2025, do not report the rental income and do not deduct any rental expenses. If you itemize deductions on Schedule A, you can deduct allowable interest, taxes, and casualty losses."
- Text, `usc-26-2025::sec::s280a::g`: "if a dwelling unit is used during the taxable year by the taxpayer as a residence and such dwelling unit is actually rented for less than 15 days during the taxable year, then— (1) no deduction otherwise allowable under this chapter because of the rental use of such dwelling unit shall be allowed"
- Engine: For a dwelling unit used as a home and rented < 15 days, lines.ts:58-71 leaves line 3 and lines 5–21 undefined. However, totals.ts:37 (columnsReady) checks properties.every((property) => line21(form, property.column) !== undefined), which returns false when any column is an excluded < 15-day home. Consequently, lines 23a–26 and 41 become undefined (blank) with empty missingInputs and no unsupported(...), silently dropping all other Part I properties' net income or loss from Form 1040. Additionally, resolveInfo.ts:169 still counts the excluded home in rentalFiles (triggering Schedule E and printing lines 1a–2 and line 19's description box if expenses.other > 0).
- Effect: A taxpayer with Property A (single-family rental, 365 rental days, 0 personal days, $20,000 rent, $5,000 repairs -> $15,000 net income) and Property B (residence used 355 personal days, rented 10 days for $3,000, excluded under § 280A(g)): Property B's blank line 21 makes columnsReady return undefined, leaving lines 23a–26 and 41 blank and omitting $15,000 of taxable rental income from Form 1040.
- Who meets this: common (landlords with a regular rental property who also rent their home for fewer than 15 days)
- Code: `engine/src/federal/schedule-e/totals.ts:37`

**schedule-e-F7** (high confidence). Form 1099-MISC box 1 (rents) and box 2 (royalties) are ignored by Schedule E with no guard or missing input.

- Text, `irs-1040se-inst-2025::sec::line-3::b01`: "If you received rental income from real estate (including personal property leased with real estate), report the income on line 3. Use a separate column (A, B, or C) for each rental property. Include income received for renting a room or other space."
- Text, `irs-1040se-inst-2025::sec::line-4::b01`: "If you received $10 or more in royalties during 2025, the payer should send you a Form 1099-MISC or similar statement by January 31, 2026, showing the amount you received."
- Text, `usc-26-2025::sec::s61::a`: "(6) Royalties;"
- Engine: facts/kinds/miscIncome.ts:11-12 defines Form 1099-MISC facts (account.<slug>.misc) with box1 (rents) and box2 (royalties). Unlike Schedule C (which flags unlinked 1099-K and 1099-NEC facts in missingInputs at schedule-c/resolveInfo.ts:46-51) and Schedule 1 (which reads box3 at schedule-1/resolveInfo.ts:41-47), schedule-e/resolveInfo.ts:159-230 and schedule-e/lines.ts never read account.*.misc or flag Form 1099-MISC facts having box1 or box2 and no businessId. If a taxpayer records a Form 1099-MISC with box 1 rents or box 2 royalties without separately creating a rental.property.* fact, Schedule E does not file and the income is silently omitted.
- Effect: A taxpayer with a Form 1099-MISC reporting $5,000 in box 2 (royalties) and no separate rental.property fact has Schedule E not filed, empty missingInputs, and $0 reported on line 4, Schedule 1 line 5, and Form 1040 — understating gross income by $5,000.
- Who meets this: common (taxpayers receiving Form 1099-MISC for oil, gas, copyright, or patent royalties of $10 or more, or rents)
- Code: `engine/src/federal/schedule-e/resolveInfo.ts:159`

**schedule-e-F11** (high confidence). Line 43 omits Form 4797/8824 rental real estate gains and losses.

- Text, `irs-1040se-face-2025::sec::face-part-v::b01`: "43 Reconciliation for real estate professionals. If you were a real estate professional (see instructions), enter the net income or (loss) you reported anywhere on Form 1040, Form 1040-SR, or Form 1040-NR from all rental real estate activities in which you materially participated"
- Text, `irs-1040se-inst-2025::sec::activities-that-are-not-passive-activities::b03`: "If you were a real estate professional for 2025, complete Schedule E, line 43."
- Engine: professionalReconciliation() in totals.ts sums only Part I net income/loss (line 21 income minus line 22 loss) for materially participated rental real estate and Form 4835 farm rental net income/loss. Although BusinessPropertySaleFactValue and LikeKindExchangeFactValue link sales and exchanges directly to a rental via rentalId and form4797Activities() totals each rental's Form 4797/8824 gain or loss, line 43 neither adds nor guards those gains and losses.
- Effect: no dollars (line 43 is an informational reconciliation line that does not flow into line 41 or Form 1040 tax; for a real estate professional with $10,000 net rental income on Part I and a $50,000 Form 4797 gain from selling that same materially participated rental property, line 43 reports $10,000 instead of $60,000).
- Who meets this: rare
- Code: `engine/src/federal/schedule-e/totals.ts:138`

**schedule-e-F12** (high confidence). Line 6 auto expenses omit Form 4562 Part V.

- Text, `irs-1040se-inst-2025::sec::line-6::b02`: "If you claim any auto expenses (actual or the standard mileage rate), you must complete Part V of Form 4562 and attach Form 4562 to your tax return."
- Text, `cfr-26-2025::sec::s1.274-5t::d-2-i`: "taxpayers that claim a deduction or credit with respect to any vehicle are required to answer certain questions providing information about the use of the vehicle."
- Engine: lines.ts maps property.expenses.autoAndTravel directly to Schedule E line 6 without distinguishing auto expenses from non-auto travel, without guarding Form 4562 Part V (which is unmodeled in 4562/notModeled.ts), and without triggering Form 4562 (4562/resolveInfo.ts checks only value.depreciation).
- Effect: no dollars (line 6 deducts the stated amount unchanged, but a taxpayer claiming rental auto expenses silently files without the required Form 4562 and Part V vehicle disclosures).
- Who meets this: common
- Code: `engine/src/federal/schedule-e/lines.ts:30`

**schedule-e-F16** (high confidence). Allowed prior-year carried at-risk rental loss from partnership K-1 is silently dropped from Part II.

- Text, `irs-1040se-inst-2025::sec::losses-not-allowed-in-prior-years-due-to-the-basis::b01`: "• Enter your total prior-year unallowed losses that are now deductible on a separate line in column (i) of line 28. Do not combine these losses with, or net them against, any current-year amounts from the partnership or S corporation. • Enter "PYA" in column (a) of the same line."
- Text, `irs-1040se-inst-2025::sec::line-27::b01`: "If you answered "Yes" on line 27, follow the instructions below. If you do not follow these instructions, the IRS may send you a notice of additional tax due because the amounts reported by the partnership or S corporation on Schedule K-1 do not match the amounts you reported on your tax return."
- Text, `usc-26-2025::sec::s465::a`: "(2) Deduction in succeeding year.—Any loss from an activity to which this section applies not allowed under this section for the taxable year shall be treated as a deduction allocable to such activity in the first succeeding taxable year."
- Engine: In passThrough/atRisk.ts:56-57,199, prior-year carried at-risk losses (holding.carriedLosses.atRisk) are injected into Form 6198 Part I with fromPriorYear: true and atRiskCarryover: true. When Form 6198 and Form 8582 allow a partnership's carried at-risk netRentalRealEstateLoss or otherNetRentalLoss, onPriorYearRow (schedule-e/partII.ts:120-124) returns false because rental items are passive (isPassiveItem is true), so no 'PYA' row is generated and rowKindOf (partII.ts:148-149) maps the item to 'rental_real_estate' or 'other_rental'. However, currentKinds (partII.ts:161-170) scans only [...entity.items, ...entity.priorYearItems] (where entity.priorYearItems holds only carriedLosses.basis, not carriedLosses.atRisk; passThrough/items.ts:325). Whenever the K-1 has no current-year or carried-basis item of that rental kind, partIIRows creates neither a rental row nor a PYA row, so columnAmount never selects the allowed loss and silently drops it from line 28, line 29b, line 31, line 32, and line 41, even though line27 (partII.ts:373-383) still checks 'Yes'.
- Effect: A partner with $10,000 current-year nonpassive box 1 ordinary income, a $4,000 prior-year carried at-risk rental real estate loss (carriedLosses.atRisk.netRentalRealEstateLoss), no current-year box 2 rental item, and $5,000 passive income from another activity has the $4,000 loss allowed by Form 6198 and Form 8582 and line 27 checked Yes, but line 28 drops the $4,000 loss completely: lines 32 and 41 are $4,000 too high (at a 24% marginal rate, tax is $960 too high).
- Who meets this: rare
- Code: `engine/src/federal/schedule-e/partII.ts:161`

**schedule-e-F17** (medium confidence). No deduplication or guard when U.S. partner records both a foreign partnership Schedule K-1 and Form 1099-INT, 1099-DIV, or 1099-B.

- Text, `irs-1040se-inst-2025::sec::foreign-partnerships::b01`: "If you received both Schedule K-1 and Form 1099 for the same type and source of partnership income, report on Schedule E only the income shown on Schedule K-1 in accordance with its instructions."
- Text, `usc-26-2025::sec::s702::a`: "(a) General rule.—In determining his income tax, each partner shall take into account separately his distributive share of the partnership's—"
- Engine: The engine accepts both a foreign partnership Schedule K-1 (k1.partnership.<id> with foreignPartnership: true in facts/kinds/scheduleK1.ts:114, routing boxes 5, 6a, 6b, 8, and 9a via passThrough/routing.ts:127-136) and Form 1099-INT, 1099-DIV, and 1099-B facts, and concatenates both unconditionally on Schedule B (schedule-b/resolveInfo.ts:77-96), Form 1040 (1040/income.ts:115-120), and Schedule D with no deduplication flag or guard when foreignPartnership: true is present alongside Form 1099 facts.
- Effect: A U.S. partner in a foreign partnership who receives and records both Schedule K-1 box 5 interest of $2,000 and an allocated Form 1099-INT of $2,000 from the payor to the foreign partnership for the same interest has $4,000 reported on Schedule B line 1 / Form 1040 line 2b instead of $2,000, overstating taxable income by $2,000 (tax $480 too high at a 24% marginal rate).
- Who meets this: rare
- Code: `engine/src/federal/schedule-b/resolveInfo.ts:92`
- Note from the check: Applies when a U.S. partner records both a foreign partnership K-1 (foreignPartnership: true) and a Form 1099-INT/DIV/B for the same partnership income; the engine has no deduplication link or guard.

## Class 2: two texts disagree and the engine follows one

**schedule-e-F10** (high confidence). Line 25 limits passive royalty losses on Form 8582.

- Text, `irs-1040se-face-2025::sec::face-part-i::b02`: "25 Losses. Add royalty losses from line 21 and rental real estate losses from line 22. Enter total losses here"
- Text, `irs-8582-inst-2025::sec::how-to-report-allowed-losses::b03`: "Line 24 of Schedule E will show total profit and line 25 will show total losses allowed (both passive and nonpassive)."
- Text, `usc-26-2025::sec::s469::a`: "(1) In general.—If for any taxable year the taxpayer is described in paragraph (2), neither— (A) the passive activity loss, nor (B) the passive activity credit, for the taxable year shall be allowed."
- Engine: In totals.ts, deductibleLoss() leaves line 22 blank for royalties, while losses() calls columnLoss() for every Part I property; for a passive royalty (propertyType 'royalties' with royaltyActivity 'passive'), columnLoss() calls allowedPassiveLoss() and takes the Form 8582 Part V allowed loss instead of the raw line 21 royalty loss, following Form 8582 instructions and IRC § 469(a).
- Effect: For a taxpayer with a Schedule E passive royalty (royaltyActivity: 'passive') showing a $5,000 loss on line 21 and no passive income, following Form 8582 and IRC § 469(a) (as the engine does) sets line 25 to $0 and line 26 to $0, whereas following the literal Schedule E face text ('Add royalty losses from line 21') would set line 25 to $5,000 and line 26 to -$5,000 ($5,000 lower AGI).
- Who meets this: rare
- Code: `engine/src/federal/schedule-e/totals.ts:95`

## Class 3: a text is unclear, in error, or not in the library

**schedule-e-F9** (high confidence). Form 8873 extraterritorial income exclusion on Schedule E line 19 rests on uncodified statutory transition relief absent from the 2025 U.S.C. library.

- Text, `irs-1040se-inst-2025::sec::income-or-loss-from-rental-real::b02`: "Gross income, however, does not include extraterritorial income that is qualifying foreign trade income under certain circumstances. Use Form 8873 to figure the extraterritorial income exclusion."
- Engine: activitiesOnReturn.ts:584 and 8873/placement.ts:32-39 follow the Form 8873 line 52 instructions by adding the Form 8873 exclusion to Schedule E line 19 ('Other' expenses) with description 'Form 8873'. Former 26 U.S.C. § 114 was repealed and the uncodified binding-contract transition relief (AJCA 2004 § 101(d)/(f)) is not held in the 2025 U.S.C. library.
- Effect: no dollars (engine follows Form 8873 and Schedule E instructions; statutory transition relief text is uncodified and outside the library)
- Who meets this: rare (only taxpayers with pre-repeal binding contracts eligible for Form 8873)
- Code: `engine/src/federal/8873/placement.ts:32`

**schedule-e-F14** (high confidence). Line 19 instructions ambiguously state section 179D retrofit timing.

- Text, `irs-1040se-inst-2025::sec::line-19::b01`: "You may be able to deduct, on line 19, part or all of the cost of energy efficient commercial building property and energy efficient building retrofit property placed in service during the tax year. For details, see section 179D, Form 7205 and its separate instructions, and Rev. Proc. 2024-23,"
- Text, `usc-26-2025::sec::s179d::f-1`: "there shall be allowed as a deduction for the taxable year which includes the date of the qualifying final certification with respect to the qualified retrofit plan of such building,"
- Text, `usc-26-2025::sec::s179d::f-2`: "(C) as of any date that is more than 1 year after the date on which the property installed pursuant to such plan is placed in service, certify the energy use intensity of such building as of such date."
- Engine: In 7205/figures.ts:98-112, rowEligibilityGap() follows IRC § 179D(a) and (f)(1)–(2) (and Form 7205 general-information::b02): commercial building property (retrofitPlan: false) must be placed in service in 2025, whereas retrofit property (retrofitPlan: true) must have its qualifying final certification date in 2025 strictly more than 1 year after placedInService; the Form 7205 deduction flows to Schedule E line 19 via activitiesOnReturn.ts:580.
- Effect: Reading Schedule E line 19 literally to require retrofit property to be placed in service in 2025 would disallow a $50,000 section 179D retrofit deduction placed in service in 2023 and certified in 2025 ($0 vs $50,000); the engine follows IRC § 179D(f)(1) and allows the $50,000 deduction on line 19.
- Who meets this: rare
- Code: `engine/src/federal/7205/figures.ts:98`

**schedule-e-F15** (high confidence). Instructions misstate 'Part III, column (e)' for S corp basis checkbox.

- Text, `irs-1040se-inst-2025::sec::special-rules-that-limit-losses::b03`: "If you are claiming a deduction for your share of an aggregate loss (or you receive a distribution, dispose of stock, or receive a loan repayment from an S corporation), check the box on the appropriate line in Part III, column (e), and attach Form 7203 to your return."
- Text, `irs-1040se-inst-2025::sec::line-28::b03`: "Owners of S corporation stock and debt. If you report a loss, receive a distribution, dispose of stock, or receive a loan repayment from an S corporation, you must check the box in column (e) on line 28 and attach the required basis computation."
- Engine: In schedule-e/partII.ts:289-291,320, basisComputationColumn checks Part II, line 28, column (e) (1.line.28_row_{a..d}_col_e_basis_computation_required) via needsForm7203(routed.entity), following line-28::b03 and the form face rather than the erroneous 'Part III, column (e)' cross-reference (Part III is Estates and Trusts).
- Effect: no dollars (checkbox placement only; Part II, line 28, column (e) matches the form face and line-28::b03).
- Who meets this: common
- Code: `engine/src/federal/schedule-e/partII.ts:289`

**schedule-e-F18** (high confidence). Section 469 beneficiary passive-activity rules are unissued; engine classifies all Form 1041 K-1 boxes 6–8 income as passive.

- Text, `irs-1040se-inst-2025::sec::part-iii::b01`: "If you are a beneficiary of an estate or trust, use Part III to report your part of the income (even if not received) or loss. You should receive a Schedule K-1 (Form 1041) from the fiduciary."
- Text, `irs-1041k1-inst-2025::sec::box-5-other-portfolio-and-nonbusiness-income::b01`: "Any losses reported in boxes 6 through 8 may be subject to the passive loss limitations of section 469, which generally limits deducting passive losses only from passive activity income. The rules for applying these limitations to beneficiaries haven't yet been issued."
- Engine: Because Treasury has not issued section 469 rules for estate and trust beneficiaries, schedule-e/partIII.ts:45-49,123 always places positive Form 1041 K-1 boxes 6, 7, and 8 (ordinary business, net rental real estate, and other rental income) in Part III column (d) (passive income) rather than column (f) (nonpassive income), never asks about material participation, and treats boxes 6–8 as passive investment income for Form 8960 (passThrough/items.ts:395-403; 8960/lines.ts:56-90 excludes only Part II nonpassive business income on line 4b). Losses in boxes 6–8 and positive boxes 6–8 when Form 8582 files are guarded as unsupported (passThrough/passive.ts:38-50, schedule-e/partIII.ts:91-93).
- Effect: No income-tax difference on Schedule E line 37 or Form 1040 taxable income (line 35 adds columns (d) and (f)), but for a high-income beneficiary above the Form 8960 MAGI threshold with $50,000 of Form 1041 K-1 box 6 ordinary business income that would be nonpassive if material participation applied, Form 8960 includes the $50,000 in net investment income and adds $1,900 of 3.8% NIIT.
- Who meets this: rare
- Code: `engine/src/federal/schedule-e/partIII.ts:45`

## Candidates the check rejected

- **schedule-e-F8**: An explicit decision setting must_file_8582 to false lets Schedule E line 22 allow an unlimited active rental loss without checking the $25,000/$12,500 loss cap, $100,000/$50,000 MAGI cap, or MFS living-apart test. Rejected: Exact duplicate of already-recorded finding 8582-F3 (C4), which covers the same loophole at schedule-e/totals.ts:46-64 where setting decisions.scope.must_file_8582 to false allows the entire active rental real estate loss on Schedule E line 22 without checking the $25,000/$12,500 loss cap, $100,000/$50,000 MAGI limit, or MFS living-apart conditions.
- **schedule-e-F13**: Lines 12 and 13 omit Form 8990 section 163(j) limit. Rejected: Exact duplicate of schedule-e-F2 (from merged chunks R08 and R93), covering the same omission of the Form 8990 section 163(j) business interest limitation on Schedule E lines 12 and 13.
