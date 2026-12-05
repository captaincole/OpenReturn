# Form 8911-SCHEDULE-A — Law Audit Findings

Back to [findings index](../findings.md) | [tracking](../tracking.md)

- **Form folder:** `8911-schedule-a`
- **Audit date:** 2026-12-03
- **Kept findings:** 5 Class 1 / 1 Class 2 / 3 Class 3 / 0 Class 4 (9 total)
- **Worked examples in the instructions:** 0

## Class 1: the texts agree and the engine does something else or less

**8911-schedule-a-F1** (high confidence). Line 11 ignores section 179 elected on the linked Form 4562 asset and QUESTIONS.md carries a stale comment.

- Text, `irs-8911-inst-2025::sec::line-11::b01`: "Enter any section 179 expense deduction you took for the property from Part I of Form 4562, Depreciation and Amortization."
- Text, `usc-26-2025::sec::s30c::e-3`: "No credit shall be allowable under subsection (a) with respect to any property referred to in section 50(b)(1) or with respect to the portion of the cost of any property taken into account under section 179."
- Engine: In lines.ts:85, line 11 reads only the standalone property.section179Deduction ?? 0 field and never pulls or cross-checks section179Elected (or allowed Part I section 179 after business-income limits) from the Form 4562 asset linked via property.depreciationAsset (4562/creditBasis.ts:109-114), nor does it check section 179 eligibility (e.g., >50% business use). In addition, engine/src/federal/8911-schedule-a/QUESTIONS.md:69 (and 8911/QUESTIONS.md:52) still states that the engine cannot check line 11 against Form 4562 'because no depreciation fact names the charger', even though depreciationAsset was added on 2026-12-03 (QUESTIONS.md:127).
- Effect: A sole proprietor who buys a $10,000 commercial EV charger (100% business use, PWA met), links it via depreciationAsset to a Form 4562 asset with section179Elected = $10,000, and omits section179Deduction on the refueling property fact gets both the $10,000 section 179 deduction on Form 4562 and a $3,000 credit on Schedule A line 16 (30% × $10,000) instead of $0 — overstating the credit by $3,000 ($600 at the 6% rate).
- Who meets this: common
- Code: `engine/src/federal/8911-schedule-a/lines.ts:85`
- Note from the check: Verified in engine/src/federal/8911-schedule-a/lines.ts:85, properties.ts:84, 4562/creditBasis.ts:109-141, and 4562/assets.ts:247-250: line 11 reads only standalone property.section179Deduction ?? 0 and never pulls or cross-checks section179Elected (or allowed Part I section 179) from the Form 4562 asset linked via property.depreciationAsset, nor does creditBasis.ts guard when section179Elected overlaps line 16 (allowing both full section 179 expensing and the section 30C credit on the same cost, violating IRC § 30C(e)(3)). Also verified stale comment at 8911-schedule-a/QUESTIONS.md:69 (and 8911/QUESTIONS.md:52) claiming no depreciation link exists despite depreciationAsset being added on 2026-12-03 (QUESTIONS.md:127). Analogous to 3468-F2 on Form 3468; distinct bug on Schedule A (Form 8911).

**8911-schedule-a-F2** (high confidence). Line 13 awards the 30% PWA bonus credit without producing Form 7220 or guarding the missing form.

- Text, `irs-8911-inst-2025::sec::form-7220-prevailing-wage-and-apprenticeship::b01`: "For each property for which you are claiming the increased credit amount for meeting the PWA requirements, you must file a separate Form 7220."
- Text, `irs-8911-inst-2025::sec::line-13::b01`: "You must file Form 7220, Prevailing Wage and Apprenticeship (PWA) Verification and Corrections, to establish compliance with the prevailing wage requirements. File a separate Form 7220 for each item of qualified alternative fuel vehicle refueling property for which you are claiming increased credit amounts."
- Engine: In lines.ts:87-91 and properties.ts:62-63, when meetsPwaRequirements is true for a project whose construction began on or after January 29, 2023, Schedule A checks line 13 Yes and computes the 30% increased credit on line 14 (capped at $100,000 on line 16) without filing Form 7220 and without emitting an unsupported(...) guard.
- Effect: On a $100,000 business refueling property begun in 2025 with meetsPwaRequirements = true, the engine claims a $30,000 credit (a $24,000 increase over the $6,000 base credit) while omitting the mandatory Form 7220 required to establish PWA compliance, with no unsupported guard.
- Who meets this: rare
- Code: `engine/src/federal/8911-schedule-a/lines.ts:89`
- Note from the check: Verified in engine/src/federal/8911-schedule-a/lines.ts:89-91, properties.ts:62-63, and QUESTIONS.md:74: when meetsPwaRequirements is true for construction begun on or after January 29, 2023, Schedule A checks line 13 Yes and awards the 30% increased credit on lines 14 and 16 without generating Form 7220 or emitting an unsupported(...) guard. Parallel to 3468-F1, 7211-F9, 7213-F2, and 7218-F1; distinct bug on Schedule A (Form 8911).

**8911-schedule-a-F3** (high confidence). Line 1 accepts a registration number for a section 6418 transfer election, but the engine silently claims 100% of the credit as non-transferred on Form 3800.

- Text, `irs-8911-scha-face-2025::sec::face-part-i::b01`: "1 If making an elective payment election or transfer election, enter the IRS-issued registration number for the refueling property"
- Text, `irs-8911-inst-2025::sec::specific-instructions-for-schedule-a::b01`: "Applicable entities making an EPE and eligible taxpayers, partnerships, and S corporations making an election to transfer all or part of the credit, must enter the IRS-issued registration number on line 1."
- Text, `irs-8911-inst-2025::sec::credit-transfers::b01`: "under section 6418, eligible taxpayers, partnerships, and S corporations can elect to transfer all or a part of the credit figured in Part I to an unrelated third-party buyer in exchange for cash."
- Text, `usc-26-2025::sec::s6418::a`: "In the case of an eligible taxpayer which elects to transfer all (or any portion specified in the election) of an eligible credit determined with respect to such taxpayer for any taxable year to a taxpayer (referred to in this section as the "transferee taxpayer") which is not related"
- Engine: RefuelingPropertyFactValue accepts registrationNumber (facts/kinds/refuelingProperty.ts:31) and bindings.ts:61 prints it on Schedule A line 1 with no guard. Neither Schedule A, Form 8911, nor Form 3800 models or guards a transfer election when registrationNumber is provided: 3800/currentCredits.ts:64-69 passes 100% of Form 8911 line 1 into ownSource('1s', 'form-8911', partI.line1) as a non-transferred general business credit, and 3800/sources.ts:76-79 blocks stating a transfer on a general_business_credit fact for line 1s.
- Effect: An individual business owner who transfers a $30,000 section 30C credit (on a $100,000 charger with PWA met) for cash under section 6418 and enters the IRS registration number on Schedule A line 1 still receives the full $30,000 against their own tax on Form 3800 Part III line 1s — overstating their allowable credit by up to $30,000 instead of accounting for the transfer or flagging unsupported.
- Who meets this: rare
- Code: `engine/src/federal/8911-schedule-a/bindings.ts:61`
- Note from the check: Verified in facts/kinds/refuelingProperty.ts:31, 8911-schedule-a/bindings.ts:61, 8911/credit.ts:63-66, 3800/currentCredits.ts:64-69, 3800/rows.ts:170,185, and 3800/sources.ts:76-79: Schedule A accepts and prints an IRS registration number on line 1 (entered only for an EPE or section 6418 transfer election) with no guard, Form 3800 passes 100% of Form 8911 line 1 into ownSource('1s', 'form-8911', partI.line1) as a non-transferred general business credit, and 3800/sources.ts blocks recording a seller transfer on line 1s via general_business_credit.

**8911-schedule-a-F4** (high confidence). Orphaned Schedule A (Form 8911) still files when Form 8911 leaves the return with zero credit.

- Text, `irs-8911-face-2025::sec::face-part-ii::b01`: "7 Net regular tax. Subtract line 6c from line 5. If zero or less, enter -0- and stop here; do not file this form unless you are claiming a credit on line 3"
- Text, `irs-8911-face-2025::sec::face-part-ii::b01`: "9 Subtract line 8 from line 7. If zero or less, enter -0- and stop here; do not file this form unless you are claiming a credit on line 3"
- Text, `irs-8911-scha-face-2025::sec::face-part-iii::b01`: "Include this credit amount on line 4 in Part II of Form 8911"
- Engine: In resolveInfo.ts:22-24, resolve8911ScheduleAInfo checks form8911MustFile(inputs).value === true before Form 8911's filesOnlyWithAmountOn (8911/bindings.ts:61) removes Form 8911 when both Form 8911 line 3 and Schedule 3 line 6j are zero/blank. As noted in the KNOWN GAP comment at resolveInfo.ts:14-16, Schedule A stays on the return even after Form 8911 drops off (e.g., when AMT eliminates the personal credit on Form 8911 line 9, or when section 179 reduces line 12 to $0 on a 100% business property).
- Effect: no dollars — an orphaned Schedule A (Form 8911) showing line 21 (e.g., $900 on a $3,000 home EV charger) is filed on the return even though Form 8911 itself is omitted because regular tax after prior credits does not exceed tentative minimum tax.
- Who meets this: common
- Code: `engine/src/federal/8911-schedule-a/resolveInfo.ts:24`
- Note from the check: Verified in 8911-schedule-a/resolveInfo.ts:14-16, 22-24, 8911-schedule-a/bindings.ts:104-113, and 8911/bindings.ts:22, 61: resolve8911ScheduleAInfo relies on form8911MustFile before Form 8911's filesOnlyWithAmountOn removes Form 8911 when both Form 8911 line 3 and Schedule 3 line 6j are zero/blank, leaving an orphaned Schedule A on the return (explicitly noted as KNOWN GAP in resolveInfo.ts:14-16 and QUESTIONS.md:111-115).

**8911-schedule-a-F5** (medium confidence). No cost-of-goods-sold reduction or guard when a seller claims the section 30C(e)(2) credit for third-party-owned property.

- Text, `irs-8911-inst-2025::sec::qualified-alternative-fuel-vehicle::b02`: "If you elect to claim the credit, you must reduce cost of goods sold by the amount you entered on line 1 of Form 8911 for that property."
- Text, `usc-26-2025::sec::s30c::e-1`: "For purposes of this subtitle, the basis of any property for which a credit is allowable under subsection (a) shall be reduced by the amount of such credit so allowed (determined without regard to subsection (d))."
- Engine: RefuelingPropertyFactValue accepts ownerName and ownerTin for line 2b (when the owner differs from the filer), and 4562/creditBasis.ts:85-86 skips Form 4562 depreciable basis reduction whenever fact.value.ownerName !== undefined. Meanwhile, schedule-c/costOfGoodsSold.ts:63-90 never reads Form 8911 / Schedule A credits and neither reduces COGS nor emits an unsupported(...) guard when a Schedule C business with sellsGoods: true claims a section 30C credit on third-party-owned property.
- Effect: A Schedule C dealer selling a $50,000 EV charger to a tax-exempt organization under section 30C(e)(2) (setting ownerName on line 2b, 100% business use, 6% rate -> $3,000 credit on line 16) does not have Schedule C cost of goods sold reduced by $3,000, understating Schedule C net profit by $3,000 (reducing federal income tax by $1,110 at the 37% marginal rate plus self-employment tax).
- Who meets this: rare
- Code: `engine/src/federal/4562/creditBasis.ts:86`
- Note from the check: Verified in facts/kinds/refuelingProperty.ts:35-36, 8911-schedule-a/bindings.ts:64-65, 4562/creditBasis.ts:85-87, and schedule-c/costOfGoodsSold.ts:63-90: when a seller claims the section 30C(e)(2) credit for third-party-owned property (setting ownerName on line 2b), 4562/creditBasis.ts skips depreciable basis reduction (ownerName === undefined filter) while Schedule C has no reference to Form 8911/refueling_property and neither reduces cost of goods sold nor emits an unsupported(...) guard.

## Class 2: two texts disagree and the engine follows one

**8911-schedule-a-F6** (high confidence). Single mixed-use item cap: Schedule A allows $100,000 + $1,000 ($101,000) while IRC § 30C(b) caps any single item at $100,000.

- Text, `usc-26-2025::sec::s30c::b`: "The credit allowed under subsection (a) with respect to any single item of qualified alternative fuel vehicle refueling property placed in service by the taxpayer during the taxable year shall not exceed— (1) $100,000 in the case of any such item of property of a character subject to an allowance for depreciation, and (2) $1,000 in any other case."
- Text, `irs-8911-scha-face-2025::sec::face-part-ii::b01`: "15 Maximum business/investment use part of credit 15 $100,000"
- Text, `irs-8911-scha-face-2025::sec::face-part-ii::b01`: "16 Enter the smaller of line 14 or line 15. Include this credit amount on line 1 in Part I of Form 8911. If you entered 100% on line 9 above, stop here. Otherwise, continue to line 17"
- Text, `irs-8911-scha-face-2025::sec::face-part-iii::b01`: "20 Maximum personal use part of credit 20 $1,000"
- Text, `irs-8911-scha-face-2025::sec::face-part-iii::b01`: "21 Enter the smaller of line 19 or line 20. Include this credit amount on line 4 in Part II of Form 8911"
- Engine: In lines.ts:91, 100, and 104-110, the engine follows the Schedule A form face, capping Part II independently at $100,000 on line 16 and Part III independently at $1,000 on line 21 with no combined $100,000 ceiling per single item.
- Effect: On a single $400,000 mixed-use refueling item installed at the taxpayer's main home (90% business use with PWA met, 10% personal use), Schedule A and the engine allow $100,000 on line 16 plus $1,000 on line 21 ($101,000 total), whereas IRC § 30C(b)(1)'s per-single-item ceiling caps the total credit at $100,000 ($1,000 less).
- Who meets this: rare
- Code: `engine/src/federal/8911-schedule-a/lines.ts:104`
- Note from the check: Verified in engine/src/federal/8911-schedule-a/lines.ts:91, 100, 104-111 and federal.db (usc-26-2025::sec::s30c::b): the engine follows the Schedule A form face by capping Part II independently at $100,000 (line 16) and Part III independently at $1,000 (line 21), allowing up to $101,000 on a single mixed-use item, whereas IRC § 30C(b) caps the credit allowed under subsection (a) with respect to any single item at $100,000 (or $1,000 in any other case).

## Class 3: a text is unclear, in error, or not in the library

**8911-schedule-a-F7** (high confidence). Stale statutory cross-reference to nonexistent subsection (a)(2) in IRC § 30C(f)(1)(A) for 2- or 3-wheeled EV chargers.

- Text, `usc-26-2025::sec::s30c::f`: "includes any property described in subsection (c) for the recharging of a motor vehicle described in paragraph (2), but only if such property— (A) meets the requirements of subsection (a)(2), and (B) is of a character subject to depreciation."
- Text, `usc-26-2025::sec::s30c::a`: "(a) Credit allowed.—There shall be allowed as a credit against the tax imposed by this chapter for the taxable year an amount equal to 30 percent (6 percent in the case of property of a character subject to depreciation) of the cost of any qualified alternative fuel vehicle refueling property"
- Text, `irs-8911-inst-2025::sec::qualified-alternative-fuel-vehicle::b04`: "Qualified alternative fuel vehicle refueling property includes any property described in Section 30C(c) for the recharging of a motor vehicle but only if the property is of a character subject to depreciation (business/investment use property)."
- Engine: RefuelingPropertyFactValue (facts/kinds/refuelingProperty.ts:25-101) has no vehicle-type field, so the engine does not evaluate § 30C(f) and relies on intake to follow the instructions by restricting 2- or 3-wheeled EV chargers to depreciable business/investment use.
- Effect: no dollars from the stale cross-reference itself (the IRS instructions omit nonexistent § 30C(a)(2) and apply only § 30C(f)(1)(B)); because the engine takes no vehicle-type input, recording a personal-use 2- or 3-wheeled EV charger would erroneously allow up to $1,000 on line 21.
- Who meets this: only with an input the engine lacks
- Code: `engine/src/facts/kinds/refuelingProperty.ts:25`
- Note from the check: Verified verbatim in federal.db (usc-26-2025::sec::s30c::f and ::a) and facts/kinds/refuelingProperty.ts:25-101: IRC § 30C(f)(1)(A) cites nonexistent 'subsection (a)(2)' for 2- or 3-wheeled EV chargers; instructions omit subparagraph (A) and apply only § 30C(f)(1)(B) depreciable character; the engine takes no vehicle-type input.

**8911-schedule-a-F9** (medium confidence). Mid-year conversion proration rule on line 9 has no statutory or regulatory source, and instructions are silent on mixed-use conversions and decimal precision.

- Text, `irs-8911-inst-2025::sec::line-9::b01`: "If during the tax year you convert refueling property used solely for personal purposes to business/investment use (or vice versa), figure the percentage of business/investment use only for the number of months you use the property in your business or for the production of income. Multiply that percentage by the number of months you use the property in your business or for the production of income and divide the result by 12."
- Engine: In lines.ts:70-73, businessUsePercentage computes (percent * months) / 12 whenever businessUseMonths is provided (including conversion between personal use and mixed use) and rounds line 9 to 2 decimal places (PERCENT_PLACES = 2) before multiplying by line 8 on line 10.
- Effect: Neither IRC § 30C nor 26 CFR states this months/12 proration rule (which divides by 12 even for property placed in service mid-year), and the instructions are silent on line 9 decimal precision; on a $600,000 property used 40% for business for 5 months, rounding 16.6667% to 16.67% raises line 10 from $100,000 to $100,020 ($6 difference at the 30% credit rate).
- Who meets this: rare
- Code: `engine/src/federal/8911-schedule-a/lines.ts:70`
- Note from the check: Verified in lines.ts:28, 70-77, QUESTIONS.md items 3 & 14, and full usc-26-2025::sec::s30c / cfr-26-2025::sec::s1.30c-3 in federal.db: neither IRC § 30C nor 26 CFR states the instructions' mid-year conversion months/12 proration rule (which divides by 12 even for mid-year placements), and the instructions are silent on personal-to-mixed conversions and line 9 decimal precision (rounded to 2 decimal places in lines.ts:72 before line 10, changing dollars on larger costs).

**8911-schedule-a-F10** (high confidence). Law library lacks repealed IRC § 179A and IRS Notice 2022-61 incorporated by IRC § 30C.

- Text, `usc-26-2025::sec::s30c::c-1`: "The term "qualified alternative fuel vehicle refueling property" has the same meaning as the term "qualified clean-fuel vehicle refueling property" would have under section 179A"
- Text, `usc-26-2025::sec::s30c::e-5`: "Rules similar to the rules of section 179A(e)(4) shall apply."
- Text, `usc-26-2025::sec::s30c::e-6`: "For purposes of this section, any reference to section 179A shall be treated as a reference to such section as in effect immediately before its repeal."
- Text, `cfr-26-2025::sec::s1.45-8::b-3`: "Taxpayers may apply the rules set forth in Notice 2022-61, 2022-52 I.R.B. 560, or these regulations for determining when construction began for purposes of the applicable percentage of labor hours"
- Engine: The engine takes no inputs for the building/structural-component exclusion, original-use requirement, section 30C(e)(5) recapture, or beginning-of-construction tests (Physical Work Test, Five Percent Safe Harbor, Continuity Requirement); it treats recorded refueling_property facts as qualified and reads constructionBeganDate directly as a taxpayer-stated date (facts/kinds/refuelingProperty.ts:53, properties.ts:62).
- Effect: no dollars in the engine's current rules — underlying statutory definitions/recapture rules from repealed IRC § 179A and beginning-of-construction rules from Notice 2022-61 cannot be verified from the law library.
- Who meets this: only with an input the engine lacks
- Code: `engine/src/facts/kinds/refuelingProperty.ts:53`
- Note from the check: Verified directly in federal.db: repealed IRC § 179A (incorporated by IRC § 30C(c)(1), (e)(5), and (e)(6) for qualified property definition, building/structural-component exclusion, original-use requirement, and recapture) is absent from usc-26-2025 — a distinct statutory library limit unique to § 30C / Schedule A (Form 8911). The Notice 2022-61 beginning-of-construction library limit parallels 3468-F14 and 7210-F9.

## Candidates the check rejected

- **8911-schedule-a-F8**: Inverted apprenticeship labor-hours formula in 26 CFR § 1.45-8(b)(1). Rejected: Exact duplicate of already-recorded findings 7210-F6 and 7211-F6, which already document the identical inverted apprenticeship labor-hours division formula in 26 CFR § 1.45-8(b)(1) ('dividing the total hours worked by all laborers and mechanics by the hours of the qualified apprentices'). Unlike 7210-F6 and 7211-F6, this candidate identifies no distinct error in IRC § 30C, 26 CFR § 1.30C-3, or the Form 8911 instructions, and has no dollar effect in the engine because properties.ts:62-63 accepts meetsPwaRequirements as a stated boolean.
