# Form 8936-SCHEDULE-A — Law Audit Findings

Back to [findings index](../findings.md) | [tracking](../tracking.md)

- **Form folder:** `8936-schedule-a`
- **Audit date:** 2026-12-03
- **Kept findings:** 6 Class 1 / 6 Class 2 / 14 Class 3 / 1 Class 4 (27 total)
- **Worked examples in the instructions:** 2

## Class 1: the texts agree and the engine does something else or less

**8936-schedule-a-F1** (high confidence). Line 6 does not verify that a previously owned clean vehicle's model year is at least 2 years earlier than acquisition year.

- Text, `irs-8936-inst-2025::sec::previously-owned-clean-vehicle::b02`: "Has a model year that is at least 2 years earlier than the calendar year in which you acquire the vehicle; • Had its original use begin with a person other than you;"
- Text, `usc-26-2025::sec::s25e::c-1`: "(A) the model year of which is at least 2 years earlier than the calendar year in which the taxpayer acquires such vehicle, (B) the original use of which commences with a person other than the taxpayer,"
- Engine: CleanVehicleFactValue already requires both modelYear and acquiredDate, but passesLines5To7 only checks placedInServiceDate in 2025 and acquiredDate between 2023-01-01 and 2025-09-30 without verifying modelYear <= acquisitionYear - 2.
- Effect: A 2024 model-year previously owned EV acquired in May 2025 for $20,000 by an eligible single filer (MAGI $60,000): the engine marks line 6 'Yes' and computes $4,000 on line 17, whereas IRC § 25E(c)(1)(A) requires a 2023 or earlier model year and allows $0 ($4,000 overstated credit).
- Who meets this: common
- Code: `engine/src/federal/8936-schedule-a/lines.ts:76`
- Note from the check: Verified in engine/src/facts/kinds/cleanVehicle.ts:25,36, engine/src/federal/8936-schedule-a/lines.ts:76-80, steps.ts:252-258, and QUESTIONS.md:43-48: CleanVehicleFactValue requires both modelYear and acquiredDate, yet passesLines5To7 never verifies modelYear <= acquisitionYear - 2 as required by IRC § 25E(c)(1)(A) and irs-8936-inst-2025::sec::previously-owned-clean-vehicle::b02, allowing up to $4,000 for an ineligible model year.

**8936-schedule-a-F2** (high confidence). New clean vehicle dealer credit transfer is not blocked or guarded when business use is 50% or more.

- Text, `cfr-26-2025::sec::s1.30d-5::d-p2`: "No credit transfer election may be made to transfer an amount of credit that would otherwise be allowed to the electing taxpayer under section 38."
- Text, `cfr-26-2025::sec::s1.30d-1::b-1`: "In the case of a depreciable vehicle the use of which is 50 percent or more business use in the taxable year such vehicle is placed in service, the section 30D credit that would be allowed under section 30D(a) for that taxable year (determined without regard to section 30D(c) and this paragraph (b)) that is attributable to such depreciable vehicle must be treated as a general business credit under section 38(b)(30) for such taxable year (and not allowed under section 30D(a))."
- Engine: magiTest returns { kind: 'none', why: 'credit transferred; eligible' } and leaves line 4b unchecked whenever a new clean vehicle has creditTransferredToDealer > 0 and passes MAGI, without checking or guarding vehicle.businessUsePercent >= 50.
- Effect: A taxpayer placing a $7,500 new clean vehicle in service with businessUsePercent = 60 and creditTransferredToDealer = 7500 has an invalid transfer election under 26 CFR § 1.30D-5(d) (entire $7,500 is a § 38 credit and cannot be transferred), yet the engine silently treats the $7,500 transfer as eligible with no unsupported guard.
- Who meets this: rare
- Code: `engine/src/federal/8936-schedule-a/steps.ts:112`
- Note from the check: Verified in engine/src/federal/8936-schedule-a/steps.ts:111-114, 128-129 and federal.db (26 CFR §§ 1.30D-5(d), 1.30D-1(b)(1)-(2)): magiTest stops with { kind: 'none', why: 'credit transferred; eligible' } and line 4b unchecked for any transferred new clean vehicle passing 30-day resale and MAGI without checking or guarding vehicle.businessUsePercent >= 50, even though 26 CFR § 1.30D-1(b)(1) makes a >=50%-business-use vehicle's entire credit a § 38 general business credit and § 1.30D-5(d) prohibits transferring any § 38 credit.

**8936-schedule-a-F3** (high confidence). Mandatory vehicle basis reduction for claimed or transferred clean vehicle credits is not applied or guarded on Form 4562.

- Text, `irs-8936-inst-2025::sec::new-clean-vehicle-certification-and::b03`: "Basis reduction. You must reduce the basis of each vehicle by the amount entered on line 9 of Schedule A (Form 8936) for that vehicle if: 1. You claim the credit for that vehicle, or 2."
- Text, `usc-26-2025::sec::s30d::f-1`: "(1) Basis reduction.—For purposes of this subtitle, the basis of any property for which a credit is allowable under subsection (a) shall be reduced by the amount of such credit so allowed (determined without regard to subsection (c))."
- Text, `usc-26-2025::sec::s30d::g-6`: "(A) the requirements of paragraphs (1) and (2) of subsection (f) shall apply to the taxpayer who acquired the vehicle in the same manner as if the credit determined under this section with respect to such vehicle were allowed to such taxpayer"
- Text, `usc-26-2025::sec::s25e::e`: "rules similar to the rules of section 30D(f) (without regard to paragraph (10) or (11) thereof) shall apply for purposes of this section."
- Engine: Schedule A computes the new (line 9) and previously owned (line 17) clean vehicle credits (and accepts transfers on line 4a), while Form 4562 (creditBasis.ts) only reduces basis for § 50(c) energy/clean-electricity credits and neither reduces vehicle depreciable basis by clean vehicle credits nor guards Form 4562 when a business-use clean vehicle is depreciated.
- Effect: A Schedule C filer placing a $50,000, 100%-business-use new clean vehicle (GVWR > 6,000 lbs, 5-year MACRS, no bonus/§ 179) in service with a $7,500 credit should depreciate $42,500 (year-1 20% MACRS = $8,500), whereas unreduced basis of $50,000 yields $10,000 depreciation — overstating year-1 depreciation by $1,500 (and up to $7,500 immediately if 100% bonus depreciation applies).
- Who meets this: common
- Code: `engine/src/federal/8936-schedule-a/steps.ts:155`
- Note from the check: Verified in engine/src/federal/4562/creditBasis.ts:81-89, 8936/QUESTIONS.md:38-39, and 8936-schedule-a/QUESTIONS.md:70: Form 4562 creditBasis.ts collects basis-reducing credits only for Form 3468 (§ 50(c) and § 48D) and Form 8911 (§ 30C) (note: F3's prose slightly understates creditBasis.ts by mentioning only § 50(c)), omitting all Form 8936 / Schedule A clean vehicles. Covers all three statutory basis reductions — new clean vehicles (line 9, IRC § 30D(f)(1)/(g)(6)(A)), previously owned clean vehicles (line 17, IRC § 25E(e)/(f)), and commercial clean vehicles (Part V line 26, IRC § 45W(d)(1), folded in from merged-chunk duplicate F21) — with no depreciable-basis reduction or unsupported guard on Form 4562.

**8936-schedule-a-F4** (medium confidence). Empty or blank VIN on line 2 does not disallow the clean vehicle credit.

- Text, `usc-26-2025::sec::s30d::f-9`: "(9) VIN requirement.—No credit shall be allowed under this section with respect to any vehicle unless the taxpayer includes the vehicle identification number of such vehicle on the return of tax for the taxable year."
- Text, `usc-26-2025::sec::s25e::d`: "(d) VIN number requirement.—No credit shall be allowed under subsection (a) with respect to any vehicle unless the taxpayer includes the vehicle identification number of such vehicle on the return of tax for the taxable year."
- Text, `usc-26-2025::sec::s45w::e`: "(e) VIN number requirement.—No credit shall be determined under subsection (a) with respect to any vehicle unless the taxpayer includes the vehicle identification number of such vehicle on the return of tax for the taxable year."
- Engine: bindings.ts:95 copies vehicle.vin directly to line 2 and walkScheduleA/passesLines5To7 never check that vehicle.vin is non-empty, so an empty string still produces a full credit with no disallowance or unsupported guard.
- Effect: An otherwise qualifying new clean vehicle fact with vin = '' yields a $7,500 credit on line 9/12 (or $4,000 for used, up to $40,000 for commercial) instead of $0 ($7,500 overstated credit).
- Who meets this: rare
- Code: `engine/src/federal/8936-schedule-a/bindings.ts:95`
- Note from the check: Verified in engine/src/federal/8936-schedule-a/bindings.ts:95, lines.ts:76-80, steps.ts:261-277, and facts/kinds/cleanVehicle.ts:29,122-126: vehicle.vin is copied verbatim onto line 2 with no runtime check that vin is non-empty or non-whitespace, so an empty VIN still computes full credits despite IRC §§ 30D(f)(9), 25E(d), and 45W(e) disallowing any credit unless the VIN is included on the return.

**8936-schedule-a-F5** (medium confidence). Duplicate VIN across multiple vehicle facts on the same return is not blocked from claiming both § 30D and § 45W.

- Text, `usc-26-2025::sec::s45w::d`: "(3) No double benefit.—No credit shall be allowed under this section with respect to any vehicle for which a credit was allowed under section 30D."
- Text, `irs-8936-inst-2025::sec::new-clean-vehicle-certification-and::b04`: "A vehicle that anyone has claimed for the new clean vehicle credit in Part II of Form 8936 cannot be used to claim the qualified commercial clean vehicle credit in Part V of Form 8936. If your vehicle qualifies for both credits, you may choose which of those credits to claim."
- Engine: scheduleAsOf maps every clean_vehicle fact independently through scheduleA without checking for duplicate VINs across info.cleanVehicles, allowing the same VIN recorded twice (once as kind: 'new' and once as kind: 'commercial') to generate and sum both credits.
- Effect: If the same VIN is recorded once as a new clean vehicle ($7,500 credit) and once as a commercial clean vehicle ($7,500 credit) in 2025, the engine computes $15,000 across Form 8936 instead of limiting the vehicle to one $7,500 credit ($7,500 overstated credit).
- Who meets this: rare
- Code: `engine/src/federal/8936/credit.ts:90`
- Note from the check: Verified in engine/src/federal/8936/credit.ts:87-91 and 8936-schedule-a/steps.ts:252-277: scheduleAsOf evaluates each clean_vehicle fact independently without deduplicating VINs across facts on the same return, so recording the same VIN as both kind: 'new' and kind: 'commercial' computes and sums both credits in violation of IRC § 45W(d)(3) and 26 CFR § 1.30D-4(a)(3).

**8936-schedule-a-F6** (medium confidence). Line 20 does not read or guard against Form 4562 Part I section 179 deductions, and line 21 has no floor at zero.

- Text, `irs-8936-scha-face-2025::sec::face-part-v::b01`: "20 Section 179 expense deduction (see instructions) 21 Subtract line 20 from line 19"
- Text, `cfr-26-2025::sec::s1.179-1::f-1`: "A taxpayer who elects to expense under section 179 must reduce the depreciable basis of the section 179 property by the amount of the section 179 expense deduction."
- Engine: commercialLines reads section179Deduction only from the optional CleanVehicleFactValue field (silently treating undefined as $0 without reading or guarding against § 179 deductions claimed on Form 4562 Part I), and computes line21 = line19 - (line20 ?? 0) with no floor at zero.
- Effect: A Schedule C filer placing a $40,000 all-electric commercial vehicle ($15,000 incremental cost, GVWR < 14,000 lbs) in service and electing $30,000 of § 179 on Form 4562 Part I without repeating section179Deduction on the vehicle fact gets line 21 = $40,000 and line 26 = $7,500 instead of line 21 = $10,000 and line 26 = $3,000 ($4,500 overstated credit).
- Who meets this: common
- Code: `engine/src/federal/8936-schedule-a/lines.ts:118`
- Note from the check: Verified in engine/src/federal/8936-schedule-a/lines.ts:117-126, steps.ts:234-240, and QUESTIONS.md:36-41, 70: line 20 reads only the optional standalone vehicle.section179Deduction field without reading, cross-checking, or guarding Form 4562 Part I section 179 deductions (analogous to 3468-F2 and 8911-schedule-a-F1; distinct bug on Schedule A (Form 8936)), and line 21 computes line19 - (line20 ?? 0) without a zero floor, allowing a negative line 21 to propagate into negative credits on lines 22, 24, and 26.

## Class 2: two texts disagree and the engine follows one

**8936-schedule-a-F7** (high confidence). Lines 10-12 apportion 50%-99% business-use new clean vehicle credits per form/instructions, conflicting with 26 CFR § 1.30D-1(b)(1).

- Text, `irs-8936-scha-face-2025::sec::face-part-ii-2::b01`: "11 Multiply line 9 by line 10. Include this credit amount on line 6 in Part II of Form 8936. If you entered 100% on line 10, stop here. Otherwise, go to Part III below"
- Text, `irs-8936-inst-2025::sec::line-10::b01`: "Enter 100% if the vehicle is used solely for business purposes. If the vehicle is used for both business purposes and personal purposes, determine the percentage of business use by dividing the number of miles the vehicle was driven during the year for business purposes"
- Text, `cfr-26-2025::sec::s1.30d-1::b-1`: "In the case of a depreciable vehicle the use of which is 50 percent or more business use in the taxable year such vehicle is placed in service, the section 30D credit that would be allowed under section 30D(a) for that taxable year (determined without regard to section 30D(c) and this paragraph (b)) that is attributable to such depreciable vehicle must be treated as a general business credit under section 38(b)(30) for such taxable year (and not allowed under section 30D(a))."
- Text, `cfr-26-2025::sec::s1.30d-1::b-2`: "Unless the taxpayer has elected to transfer the credit pursuant to section 30D(g) and § 1.30D-5(d), in the case of a depreciable vehicle the business use of which is less than 50 percent of a taxpayer's total use of the vehicle for the taxable year in which the vehicle is placed in service, the taxpayer's section 30D credit for that taxable year with respect to that vehicle must be apportioned as follows:"
- Engine: Follows the Schedule A form face and line 10 instructions: newVehicleLines computes line 11 = round(line9 * percent / 100) and line 12 = line9 - line11 for any percent < 100, instead of treating 100% of the credit as a general business credit when business use is 50% or more.
- Effect: For a $7,500 new clean vehicle with 60% business use, the engine/form puts $4,500 on line 11 (general business credit) and $3,000 on line 12 (nonrefundable personal credit), whereas 26 CFR § 1.30D-1(b)(1) puts all $7,500 on line 11 and $0 on line 12. For a taxpayer with $0 remaining tax liability on Form 8936 line 12, the $3,000 personal portion is permanently lost under the form/engine rule instead of carrying back/forward under § 39 ($3,000 credit difference).
- Who meets this: common
- Code: `engine/src/federal/8936-schedule-a/lines.ts:94`
- Note from the check: Verified in engine/src/federal/8936-schedule-a/lines.ts:94-99, Schedule A face lines 10-12 / irs-8936-inst-2025::sec::line-10::b01, and federal.db (26 CFR § 1.30D-1(b)(1)-(2)): the engine follows the Schedule A form face and instructions by apportioning any business use under 100% between line 11 (general business credit) and line 12 (nonrefundable personal credit), conflicting with 26 CFR § 1.30D-1(b)(1) which treats 100% of the credit as a § 38(b)(30) general business credit whenever business use is 50% or more.

**8936-schedule-a-F8** (high confidence). 2025 instructions omit the critical-minerals Foreign Entity of Concern (FEOC) bar in IRC § 30D(d)(7)(A) and 26 CFR § 1.30D-6(a).

- Text, `irs-8936-inst-2025::sec::use-parts-i-ii-and-iii-of-schedule-a-form-8936-to::b03`: "and it does not contain battery components manufactured or assembled by a Foreign Entity of Concern (FEOC)."
- Text, `usc-26-2025::sec::s30d::d-7`: "(A) any vehicle placed in service after December 31, 2024, with respect to which any of the applicable critical minerals contained in the battery of such vehicle (as described in subsection (e)(1)(A)) were extracted, processed, or recycled by a foreign entity of concern"
- Text, `cfr-26-2025::sec::s1.30d-6::a`: "or any vehicle placed in service after December 31, 2024, with respect to which any of the applicable critical minerals contained in the clean vehicle battery were extracted, processed, or recycled by a FEOC (FEOC restriction)."
- Engine: Takes no FEOC sourcing inputs; linesFiveToSeven relies on vehicle.kind recorded from the seller report or intake.
- Effect: For a 2025 new clean vehicle with non-FEOC battery components but FEOC-extracted, processed, or recycled critical minerals, the instructions' wording allows $3,750 or $7,500 whereas IRC § 30D(d)(7)(A) and 26 CFR § 1.30D-6(a) allow $0 ($3,750 or $7,500 difference).
- Who meets this: only with an input the engine lacks
- Code: `engine/src/federal/8936-schedule-a/steps.ts:252`
- Note from the check: Verified verbatim in corpus.db (irs-8936-inst-2025::sec::use-parts-i-ii-and-iii-of-schedule-a-form-8936-to::b03) and federal.db (IRC § 30D(d)(7)(A), 26 CFR § 1.30D-6(a)): the 2025 Form 8936 instructions state only the battery-component FEOC bar and omit the critical-minerals FEOC disqualification effective for vehicles placed in service after December 31, 2024. Engine takes no FEOC inputs and relies on vehicle.kind (steps.ts:252).

**8936-schedule-a-F9** (high confidence). Schedule A line 8b skips MAGI tests for all non-individual returns, conflicting with 26 CFR § 1.30D-4(b)(4) for estates and trusts.

- Text, `irs-8936-scha-face-2025::sec::face-part-ii::b01`: "b Are you filing this form with an individual income tax return? Yes. Go to line 8c. No. Skip lines 8c and 8d and go to line 8e."
- Text, `cfr-26-2025::sec::s1.30d-4::b-4`: "In the case of a new clean vehicle placed in service by an estate or a non-grantor trust, the threshold amount of paragraph (b)(2)(iii) of this section applies for purposes of the modified adjusted gross income limitation of section 30D(f)(10) and this paragraph (b)."
- Text, `cfr-26-2025::sec::s1.30d-4::b-6`: "The modified adjusted gross income limitation of this paragraph (b) does not apply in the case of a new clean vehicle placed in service by a corporation or by a taxpayer that is not an individual, estate, trust, or entity as provided in paragraph (b)(4) or (b)(5) of this section."
- Engine: Always sets line 8b to 'Yes' because the engine prepares individual Form 1040 returns only (estates and trusts filing Form 1041 are not supported).
- Effect: An estate or non-grantor trust with $200,000 MAGI in 2024 and 2025 placing a $7,500-eligible vehicle in service would skip lines 8c-8d under Schedule A line 8b and claim $7,500, whereas 26 CFR § 1.30D-4(b)(4)(i) applies the $150,000 threshold and allows $0 ($7,500 difference; no effect on individual returns).
- Who meets this: only with an input the engine lacks
- Code: `engine/src/federal/8936-schedule-a/steps.ts:144`
- Note from the check: Verified in Schedule A face line 8b, corpus.db (irs-8936-inst-2025::sec::lines-1a-and-3a::b03), and federal.db (26 CFR § 1.30D-4(b)(4)): Schedule A line 8b directs all non-individual filers to answer No and skip the MAGI tests on lines 8c-8d, directly conflicting with 26 CFR § 1.30D-4(b)(4) (and Form 8936 Part I's own estate/trust instructions), which apply the $150,000 MAGI limit to estates and non-grantor trusts. Engine prepares Form 1040 only and hardcodes line 8b = true (steps.ts:144).

**8936-schedule-a-F10** (high confidence). Instructions' first-transfer rule for previously owned clean vehicles conflicts with 26 CFR § 1.25E-1(b)(14)(iii).

- Text, `irs-8936-inst-2025::sec::previously-owned-clean-vehicle::b02`: "Was purchased from a dealer and was the first transfer since August 16, 2022, to an individual eligible to claim the credit;"
- Text, `cfr-26-2025::sec::s1.25e-1::b-14`: "(iii) That is a sale to a qualified buyer (other than the person with whom the original use of such vehicle commenced), and that is the first transfer of the motor vehicle since August 16, 2022 (other than a transfer to a dealer)."
- Text, `cfr-26-2025::sec::s1.25e-1::e-3`: "no section 25E credit is allowed in relation to the sale because X is not a qualified buyer. The May 7, 2024, sale to Y is not a qualified sale because it is not the first transfer since enactment of section 25E."
- Engine: Takes no inputs for vehicle transfer history or prior buyers; linesFiveToSeven relies on vehicle.kind recorded from the seller report or intake.
- Effect: If a dealer sold a used EV to an ineligible partnership for $24,000 in 2023 and resold it to an eligible individual for $20,000 in 2025, the instructions' wording would allow $4,000 (lesser of $4,000 or 30% × $20,000), whereas 26 CFR § 1.25E-1(e)(3) allows $0 ($4,000 difference).
- Who meets this: only with an input the engine lacks
- Code: `engine/src/federal/8936-schedule-a/steps.ts:252`
- Note from the check: Verified verbatim in corpus.db (irs-8936-inst-2025::sec::previously-owned-clean-vehicle::b02) and federal.db (26 CFR § 1.25E-1(b)(14)(iii) and Examples 2-5 at § 1.25E-1(e)(2)-(5)): instructions state 'first transfer since August 16, 2022, to an individual eligible to claim the credit', conflicting with the regulation which disqualifies any subsequent transfer after a prior non-dealer sale even if the prior buyer was an ineligible entity, paid over $25,000, or exceeded MAGI. Engine relies on vehicle.kind (steps.ts:252).

**8936-schedule-a-F11** (high confidence). Instructions allow a lessor to claim the previously owned clean vehicle credit, conflicting with IRC § 25E(c)(3)(B), 26 CFR § 1.25E-1(b)(12)(ii), and line 13f.

- Text, `irs-8936-inst-2025::sec::previously-owned-clean-vehicle-2::b02`: "You are an individual. • You are the owner of the vehicle. If the vehicle is leased, only the lessor and not the lessee is entitled to the credit."
- Text, `usc-26-2025::sec::s25e::c-3`: "(A) who is an individual, (B) who purchases such vehicle for use and not for resale,"
- Text, `irs-8936-scha-face-2025::sec::face-part-iv::b03`: "f Did you acquire the vehicle for use and not for resale? Answer "No" if you are leasing the vehicle from another person. Yes. No. Stop here. You can't claim a credit amount for a vehicle you didn't acquire for use or acquired for resale."
- Engine: Follows IRC § 25E(c)(3)(B), 26 CFR § 1.25E-1(b)(12)(ii), and Schedule A line 13f: cleanVehicle.ts:43-44 restricts acquiredForUse to personal/own use (not 'to lease to others') for previously owned vehicles, and steps.ts:179 disallows the credit when acquiredForUse is false.
- Effect: An individual lessor buying a $20,000 used EV to lease to another person would get $4,000 under the instructions' boilerplate, whereas IRC § 25E(c)(3)(B), Schedule A line 13f, and the engine allow $0 ($4,000 difference).
- Who meets this: rare
- Code: `engine/src/federal/8936-schedule-a/steps.ts:179`
- Note from the check: Verified verbatim in corpus.db (irs-8936-inst-2025::sec::previously-owned-clean-vehicle-2::b02), Schedule A face line 13f, federal.db (IRC § 25E(c)(3)(B), 26 CFR § 1.25E-1(b)(12)(ii)), cleanVehicle.ts:43-44, and steps.ts:179-181: instructions assert that 'If the vehicle is leased, only the lessor and not the lessee is entitled to the credit', conflicting with § 25E(c)(3)(B), § 1.25E-1(b)(12)(ii), and line 13f (which omit 'or lease' unlike §§ 30D and 45W). Engine follows statute/regulation/form face.

**8936-schedule-a-F25** (high confidence). Passthrough MAGI omits trusts/estates.

- Text, `irs-8936-inst-2025::sec::lines-1a-and-3a::b04`: "If a new clean vehicle is placed in service by a partnership or an S corporation, and the new clean vehicle credit is claimed by individuals who are direct or indirect partners of that partnership or shareholders of that S corporation, the modified AGI limitation applies to those partners"
- Text, `cfr-26-2025::sec::s1.30d-4::b-5`: "if the section 30D credit is claimed by individuals, non-grantor trusts, or estates who are direct or indirect partners of that partnership or shareholders of that S corporation, the modified gross income limitation of section 30D(f)(10) and this paragraph (b) applies at the partner"
- Engine: The engine prepares individual Form 1040 returns only (not Form 1041 non-grantor trust or estate returns). For individual partners/shareholders with K-1-only new clean vehicle credits (code AY), Schedule A does not file (resolveInfo.ts:29) and Form 3800 guards the K-1 credit with MAGI_GAP (federal/3800/currentCredits.ts:85-90); individuals who also have an own new clean vehicle reaching line 11 are tested on lines 8c-8d.
- Effect: For a non-grantor trust partner with $200,000 MAGI in both 2024 and 2025 allocated a $7,500 § 30D credit, 26 CFR § 1.30D-4(b)(5) allows $0 (exceeding the $150,000 threshold), whereas the Form 8936 instructions omit non-grantor trusts and estates from the passthrough MAGI rule ($7,500 difference); no dollars for individual Form 1040 filers supported by the engine.
- Who meets this: only with an input the engine lacks
- Code: `engine/src/federal/8936-schedule-a/resolveInfo.ts:29`
- Note from the check: Verified verbatim in corpus.db (irs-8936-inst-2025::sec::lines-1a-and-3a::b04) and federal.db (26 CFR § 1.30D-4(b)(5)): Form 8936 instructions apply the pass-through entity MAGI limitation only to 'individuals' who are partners or shareholders, omitting non-grantor trusts and estates covered by 26 CFR § 1.30D-4(b)(5). Distinct from F9 (which covers Schedule A face line 8b skipping MAGI for direct Form 1041 trust/estate filers under § 1.30D-4(b)(4)).

## Class 3: a text is unclear, in error, or not in the library

**8936-schedule-a-F12** (high confidence). Instructions are silent on Schedule A lines 8d, 13c, and 13d joint-return cross-references.

- Text, `irs-8936-scha-face-2025::sec::face-part-ii::b02`: "Is line 4 more than the "Part II/III limits" amount shown on the chart below line 5, Form 8936 for your 2024 filing status? See instructions if your 2025 return is a joint return."
- Text, `irs-8936-scha-face-2025::sec::face-part-iv::b02`: "d Have you claimed a previously owned clean vehicle credit for another vehicle purchased in the 3-year period ending on the date you purchased the vehicle identified in Part I? See instructions if you are filing a joint return. Yes. Stop here."
- Text, `irs-8936-inst-2025::sec::lines-8c-and-8d::b01`: "For additional information, see Part I under Specific Instructions for Form 8936, earlier."
- Engine: For lines 8d and 13c, steps.ts:119-122 guards a 2025 joint return whose 2024 status was not joint as unsupported (JOINT_GAP). For line 13d, steps.ts:165-175 accepts a single boolean claimedUsedCreditInPrior3Years on the vehicle fact with no per-spouse evaluation.
- Effect: Lines 8d/13c are guarded (unsupported); on line 13d, if one spouse claimed a § 25E credit within 3 years and the other spouse purchases a $20,000 used EV on a 2025 joint return, misreading line 13d as return-level rather than per-buyer could cost $4,000.
- Who meets this: common
- Code: `engine/src/federal/8936-schedule-a/steps.ts:119`
- Note from the check: Verified in corpus.db (irs-8936-inst-2025 has no instructions at all for lines 13c or 13d, and lines-8c-and-8d::b01 / lines-1a-and-3a::b01-b03 omit any rule for which 2024 MAGI applies to a 2025 joint return after non-joint 2024 returns), steps.ts:119-122 (guarded with JOINT_GAP for lines 8d/13c), steps.ts:165-175 (single boolean on line 13d), and 8936/QUESTIONS.md items 1 and 8.

**8936-schedule-a-F13** (high confidence). Instructions cite Schedule A lines 9 and 17 for transferred-credit basis reduction even though lines 8c/8d and 13b/13c stop before them.

- Text, `irs-8936-inst-2025::sec::new-clean-vehicle-certification-and::b03`: "Basis reduction. You must reduce the basis of each vehicle by the amount entered on line 9 of Schedule A (Form 8936) for that vehicle if: 1. You claim the credit for that vehicle, or 2."
- Text, `irs-8936-inst-2025::sec::new-clean-vehicle-certification-and::b04`: "You transferred the credit to the dealer at the time of sale for that vehicle."
- Text, `irs-8936-inst-2025::sec::previously-owned-clean-vehicle-2::b04`: "Basis reduction. You must reduce the basis of each vehicle by the amount entered on line 17 of Schedule A (Form 8936) for that vehicle if: 1. You claim the credit for that vehicle, or 2. You transferred the credit to the dealer at the time of sale for that vehicle."
- Text, `irs-8936-scha-face-2025::sec::face-part-ii::b01`: "If you transferred the credit amount to the dealer at the time of sale, stop here and see instructions."
- Engine: Per an explicit author DECISION comment (steps.ts:86-96), the engine follows the Schedule A form face stop at lines 8c/8d and 13b/13c, leaving lines 8e-12 and 13d-17 blank while reporting the transferred credit on line 4a.
- Effect: no dollars on Schedule A (lines 9 and 17 stay blank when transferred; line 4a holds the transferred amount and statutory basis reduction still applies under IRC §§ 30D(g)(6)(A) and 25E(f)).
- Who meets this: common
- Code: `engine/src/federal/8936-schedule-a/steps.ts:112`
- Note from the check: Verified verbatim in corpus.db (new-clean-vehicle-certification-and::b03-b04, previously-owned-clean-vehicle-2::b04), Schedule A face lines 8c/8d/13b/13c, steps.ts:86-96, 112-113, 128-129, and 8936-schedule-a/QUESTIONS.md item 8: instructions direct reducing basis by lines 9 and 17 for transferred credits even though the form face stops transferred credits at lines 8c/8d and 13b/13c, leaving lines 9 and 17 blank. Distinct Class 3 text contradiction alongside Class 1 engine omission F3.

**8936-schedule-a-F14** (high confidence). 26 CFR §§ 1.30D-5(h) and 1.25E-3(h) tie credit-transfer filing to the election year instead of the placed-in-service year.

- Text, `irs-8936-inst-2025::sec::what-s-new::b02`: "If you elect to transfer the credit, you must file Form 8936 and Schedule A (Form 8936) with your return for the tax year in which the vehicle was placed in service."
- Text, `cfr-26-2025::sec::s1.30d-5::h`: "An electing taxpayer that makes a credit transfer election must file a Federal income tax return or information return, as appropriate, for the taxable year in which the credit transfer election is made and indicate such election on the return in accordance with the instructions"
- Text, `cfr-26-2025::sec::s1.25e-3::h`: "An electing taxpayer that makes a credit transfer election must file a Federal income tax return for the taxable year in which the credit transfer election is made and indicate such election on the return in accordance with the instructions to the form on which the return is made."
- Engine: Follows the instructions and IRC § 30D(g)(10) / 26 CFR § 1.30D-5(g)(1): 8936/resolveInfo.ts:117-119 filters clean vehicles by placedInServiceDate in 2025 rather than the year the transfer election was made.
- Effect: no dollars for same-year purchases; for a transfer election made in late 2024 (or September 2025) with delivery in January 2025 (or January 2026), determines which tax year's return carries Schedule A and any $7,500/$4,000 recapture.
- Who meets this: rare
- Code: `engine/src/federal/8936/resolveInfo.ts:117`
- Note from the check: Verified verbatim in federal.db (26 CFR §§ 1.30D-5(h), 1.25E-3(h) vs §§ 1.30D-5(g)(1), 1.25E-3(g)(1) and IRC § 30D(g)(10)) and corpus.db (irs-8936-inst-2025::sec::what-s-new::b02): paragraph (h) ties return filing for a transfer election to the year the election is made rather than the placed-in-service year, creating tension with both the instructions and paragraph (g)(1)'s placed-in-service-year recapture rule. Engine follows placed-in-service year (8936/resolveInfo.ts:117-119).

**8936-schedule-a-F15** (high confidence). Written binding contract plus payment definition of 'acquired' is not in 26 U.S.C. or 26 CFR.

- Text, `irs-8936-inst-2025::sec::what-s-new::b01`: "For purposes of sections 25E, 30D, and 45W, a vehicle is "acquired" as of the date a written binding contract is entered into and a payment has been made. A payment includes a nominal down payment or a vehicle trade-in."
- Engine: Accepts acquiredDate directly on CleanVehicleFactValue (commented per what-s-new::b01) and tests acquiredDate <= '2025-09-30' without verifying contract or payment details.
- Effect: no dollars once acquiredDate is established; for a vehicle contracted with a deposit on September 30, 2025 and delivered in October 2025, determines whether a $7,500, $4,000, or up-to-$40,000 credit is allowed.
- Who meets this: common
- Code: `engine/src/federal/8936-schedule-a/lines.ts:76`
- Note from the check: Verified in federal.db (IRC §§ 30D(h), 25E(g), 45W(g) contain no definition of 'acquired') and corpus.db (irs-8936-inst-2025::sec::what-s-new::b01): the written-binding-contract-plus-payment rule for 'acquired' rests on sub-regulatory IRS guidance absent from 26 U.S.C. and 26 CFR in the library. Engine accepts acquiredDate directly (lines.ts:76-80).

**8936-schedule-a-F16** (high confidence). Instructions misstate the credit transfer election effective date as 'after December 31, 2024' instead of 'after December 31, 2023'.

- Text, `irs-8936-inst-2025::sec::new-clean-vehicle-certification-and::b03`: "Credit transfer election. You elect to transfer the credit of a new clean vehicle after December 31, 2024, to an eligible entity (a registered dealer) in exchange for a financial benefit (that is, reduced final cost) from the eligible entity equal to the amount of the credit"
- Text, `irs-8936-inst-2025::sec::previously-owned-clean-vehicle-2::b03`: "Credit transfer election. You elect to transfer the credit for a previously owned clean vehicle after December 31, 2024, to an eligible entity (a registered dealer)"
- Text, `cfr-26-2025::sec::s1.30d-5::d`: "For a new clean vehicle placed in service after December 31, 2023, an electing taxpayer may elect to apply the rules of section 30D(g) and this section to make a credit transfer election with respect to the vehicle"
- Text, `cfr-26-2025::sec::s1.25e-3::d`: "For a previously-owned clean vehicle placed in service after December 31, 2023, an electing taxpayer may elect to apply the rules of section 25E(f) and this section to make a credit transfer election with respect to the vehicle"
- Engine: Handles calendar-year 2025 individual returns only (placedInServiceDate.startsWith('2025-')) and allows transfers on all 2025 placed-in-service vehicles.
- Effect: no dollars for calendar-year 2025 filers (only affects fiscal-year 2025 filers placing a vehicle in service in late 2024, which the engine does not support).
- Who meets this: only with an input the engine lacks
- Code: `engine/src/federal/8936-schedule-a/bindings.ts:99`
- Note from the check: Verified verbatim in corpus.db (new-clean-vehicle-certification-and::b03, previously-owned-clean-vehicle-2::b03) and federal.db (26 CFR §§ 1.30D-5(d), 1.25E-3(d)): the 2025 instructions misstate the credit-transfer election effective date as 'after December 31, 2024' instead of 'after December 31, 2023' (annual rollover typo). No dollar effect on calendar-year 2025 individual returns supported by the engine (bindings.ts:99).

**8936-schedule-a-F17** (high confidence). Previously owned fuel cell vehicles: instructions miscite all of § 30B(b)(3) and IRC § 25E(c)(1)(D)(ii) omits the seller-report cross-reference.

- Text, `irs-8936-inst-2025::sec::previously-owned-clean-vehicle::b03`: "Has a GVWR of less than 14,000 pounds and satisfies the requirements of section 30B(b)(3); and"
- Text, `usc-26-2025::sec::s25e::c-1`: "(i) meets the requirements of subparagraphs (C), (D), (E), (F), and (H) (except for clause (iv) thereof) of section 30D(d)(1), or (ii) is a motor vehicle which— (I) satisfies the requirements under subparagraphs (A) and (B) of section 30B(b)(3), and (II) has a gross vehicle weight rating of less than 14,000 pounds."
- Text, `irs-8936-inst-2025::sec::previously-owned-clean-vehicle-2::b01`: "The dealer/seller of a previously owned clean vehicle (including a qualified fuel cell vehicle) must provide a report to you and the IRS providing information required to claim the credit"
- Engine: Takes no fuel-cell, § 30B(b)(3), or seller-report inputs; linesFiveToSeven relies on vehicle.kind.
- Effect: no dollars in engine; literally applying all of § 30B(b)(3) (including subparagraph (C), original use with taxpayer) would disqualify every previously owned fuel cell vehicle ($4,000 max credit), while § 25E(c)(1)(D)(ii) omits the § 30D(d)(1)(H) seller-report rule that the instructions still require.
- Who meets this: only with an input the engine lacks
- Code: `engine/src/federal/8936-schedule-a/steps.ts:252`
- Note from the check: Verified verbatim in corpus.db (previously-owned-clean-vehicle::b03, previously-owned-clean-vehicle-2::b01) and federal.db (IRC § 25E(c)(1)(D)(i)-(ii), IRC § 30B(b)(3)): instructions miscite all of § 30B(b)(3) (whose subparagraph (C) requires original use with the taxpayer) rather than subparagraphs (A) and (B) per § 25E(c)(1)(D)(ii)(I), while § 25E(c)(1)(D)(ii) omits the § 30D(d)(1)(H) seller-report requirement that the instructions apply to fuel cell vehicles.

**8936-schedule-a-F18** (high confidence). Drafting and cross-reference errors in 26 CFR § 1.30D-4(g) and 26 CFR § 1.25E-3(g).

- Text, `cfr-26-2025::sec::s1.30d-4::g`: "The taxpayer must also attach a completed Schedule A (Form 8936), Clean Vehicle Credit Amount, or successor form or schedule that includes all information required by the schedule and instructions, such as the vehicle identification number of the previously-owned clean vehicle."
- Text, `cfr-26-2025::sec::s1.25e-3::g-1`: "If an electing taxpayer has modified adjusted gross income that exceeds the limitation in section 25E(b) and § 1.25E-1(b), then the income tax imposed on such taxpayer under chapter 1 of the Code (chapter 1) for the taxable year in which the vehicle was placed in service is increased"
- Engine: Applies the intended substantive rules: attaches Schedule A with each new clean vehicle's VIN (bindings.ts:95) and recaptures transferred § 25E credits when MAGI exceeds the § 25E(b) / § 1.25E-1(c) thresholds (steps.ts:203-205).
- Effect: no dollars (clerical errors in CFR: § 1.30D-4(g) says 'previously-owned clean vehicle' in the new-vehicle regulation; § 1.25E-3(g)(1) cites § 1.25E-1(b) instead of § 1.25E-1(c), and § 1.25E-3(g)(2)(iv) cites § 25E(e) instead of § 25E(f)).
- Who meets this: common
- Code: `engine/src/federal/8936-schedule-a/steps.ts:204`
- Note from the check: Verified verbatim in federal.db: (1) 26 CFR § 1.30D-4(g) refers to 'the previously-owned clean vehicle' inside the § 30D new-vehicle regulation; (2) 26 CFR § 1.25E-3(g)(1) and (g)(2)(iv) cite § 1.25E-1(b) (definitions) instead of § 1.25E-1(c) (MAGI limitation); and (3) 26 CFR § 1.25E-3(g)(2)(iv) cites section 25E(e) instead of section 25E(f). Engine applies the intended rules (bindings.ts:95, steps.ts:204). Consolidates merged-chunk duplicates F32 and F33.

**8936-schedule-a-F24** (high confidence). Line 4 Schedule 2 1b vs. 1c.

- Text, `irs-8936-inst-2025::sec::line-4::b01`: "If directed by line 8a, 8d, 13a, or 13c, you must report this amount on Schedule 2 (Form 1040), line 1b."
- Text, `irs-8936-scha-face-2025::sec::face-part-iv::b01`: "If line 4a is "Yes," check the box on line 4b and report the amount from line 4a on Schedule 2 (Form 1040), line 1c."
- Text, `irs-8936-scha-face-2025::sec::face-part-iv::b02`: "If line 4a is "Yes," check the box on line 4b and report the amount from line 4a on Schedule 2 (Form 1040), line 1c."
- Text, `irs-1040-inst-2025::sec::line-1c-2::b01`: "enter the amount from Part I, line 4a, on Schedule 2, line 1c."
- Engine: In steps.ts:68-76 and federal/schedule-2/bindings.ts:48-55, the engine follows the Schedule A face lines 13a/13c and the Form 1040 instructions for Schedule 2 line 1c: disqualified transferred new clean vehicle credits (lines 8a, 8d) go to Schedule 2 line 1b, and disqualified transferred previously owned clean vehicle credits (lines 13a, 13c) go to Schedule 2 line 1c.
- Effect: For a $4,000 disqualified transferred previously owned clean vehicle credit, the engine enters $4,000 on Schedule 2 line 1c and leaves line 1b blank, whereas following the Form 8936 line 4 instructions would enter $4,000 on Schedule 2 line 1b and leave line 1c blank; total tax on Schedule 2 line 1z is unchanged because line 1z sums lines 1a through 1y.
- Who meets this: common
- Code: `engine/src/federal/8936-schedule-a/steps.ts:70`
- Note from the check: Reclassified from Class 2 to Class 3: verified verbatim in corpus.db (irs-8936-inst-2025::sec::line-4::b01 directs lines 8a, 8d, 13a, and 13c all to Schedule 2 line 1b, whereas Schedule A face lines 13a/13c and Form 1040 Schedule 2 line 1c instructions direct lines 13a and 13c to Schedule 2 line 1c). Engine follows Schedule A face and Form 1040 instructions (steps.ts:70, schedule-2/bindings.ts:48-55; documented in 8936/QUESTIONS.md item 10). Because total tax on Schedule 2 line 1z is identical and line-4::b01 is an obvious line-routing slip, this is a Class 3 instruction cross-reference error.

**8936-schedule-a-F26** (high confidence). Notice 2025-9 absent from library.

- Text, `irs-8936-inst-2025::sec::qualified-commercial-clean-vehicle::b02`: "The IRS will accept the use of $7,500 as the incremental cost for all street vehicles (other than compact car plug-in hybrid electric vehicles (PHEVs)) with a gross vehicle weight rating (GVWR) of less than 14,000 pounds to figure the credit amount for vehicles placed in service"
- Text, `usc-26-2025::sec::s45w::f`: "The Secretary shall issue such regulations or other guidance as the Secretary determines necessary to carry out the purposes of this section, including regulations or other guidance relating to determination of the incremental cost of any qualified commercial clean vehicle."
- Engine: The engine does not hardcode the $7,500 safe harbor or look up the DOE 2025 incremental cost table; steps.ts:226-233 requires incrementalCost on the vehicle fact (returning unsupported if omitted) and lines.ts:125 enters roundDollars(inputs.incrementalCost) on line 23. cleanVehicle.ts:71 notes the $7,500 safe harbor in a comment only.
- Effect: no dollars — line 23 uses the user-supplied incrementalCost, and Notice 2025-9 (2025-06 IRB) and the DOE 2025 Incremental Purchase Cost Methodology and Results are not in the law library to verify the safe harbor or compact-PHEV/heavy-vehicle exceptions.
- Who meets this: common
- Code: `engine/src/federal/8936-schedule-a/steps.ts:226`
- Note from the check: Verified in engine/src/federal/8936-schedule-a/steps.ts:226-233, lines.ts:125, cleanVehicle.ts:71, and federal.db: Notice 2025-9 (the $7,500 incremental-cost safe harbor for street vehicles under 14,000 lbs GVWR other than compact PHEVs) and the DOE 2025 Incremental Purchase Cost Methodology referenced in irs-8936-inst-2025::sec::qualified-commercial-clean-vehicle::b02 are absent from the law library.

**8936-schedule-a-F27** (high confidence). Line 10 months/12 lacks law backing.

- Text, `irs-8936-inst-2025::sec::line-10::b01`: "If, during the tax year, you convert property used solely for personal purposes to business/investment use (or vice versa), figure the percentage of business/investment use only for the number of months you use the property in your business or for the production of income."
- Text, `irs-8936-inst-2025::sec::line-10::b02`: "Multiply that percentage by the number of months you use the property in your business or for the production of income and divide the result by 12. For example, if you converted a vehicle to 50% business use for the last 6 months of the year, you would enter 25% on line 10"
- Engine: In lines.ts:35 and 88-91, the engine implements the instructions' (percent * months) / 12 proration formula whenever businessUseMonths is provided, rounding the resulting percentage to at most 2 decimal places (half up) before multiplying line 9 on line 11.
- Effect: No statute or regulation in the library states this months/12 proration formula (26 CFR § 1.280F-6(e)(2) allocates by annual mileage and 26 CFR § 1.168(i)-4(c) treats same-year conversion to personal use as a disposition with no MACRS depreciation, which on a $7,500 credit could shift the entire $1,875 business portion in the 25% example between general business credit and personal credit), and decimal rounding on line 10 (e.g., 50% × 7 ÷ 12 = 29.17%) is silent in the instructions and can shift line 11/12 by at most $1.
- Who meets this: rare
- Code: `engine/src/federal/8936-schedule-a/lines.ts:88`
- Note from the check: Verified in engine/src/federal/8936-schedule-a/lines.ts:35, 88-91, QUESTIONS.md item 1, corpus.db (line-10::b01-b02), and federal.db (26 CFR §§ 1.280F-6(e)(2), 1.168(i)-4(c)): neither IRC § 30D nor 26 CFR §§ 1.30D-1 to 1.30D-6 states the instructions' mid-year conversion months/12 proration rule (which sits in tension with annual mileage allocation and same-year personal-conversion disposition rules), and the instructions are silent on decimal precision for line 10. Parallel to 8911-schedule-a-F9 (§ 30C line 9); distinct here on § 30D Schedule A (Form 8936) line 10.

**8936-schedule-a-F28** (high confidence). §6417(b)(6) miscitation and entity list.

- Text, `irs-8936-inst-2025::sec::tax-exempt-and-governmental::b01`: "Certain tax-exempt and governmental entities that generally don't benefit from income tax credits can elect to treat the qualified commercial clean vehicle credit as a payment of income tax. Resulting overpayments may result in refunds."
- Text, `usc-26-2025::sec::s6417::b-6`: "(6) In the case of a tax-exempt entity described in clause (i), (ii), or (iv) of section 168(h)(2)(A), the credit for qualified commercial vehicles determined under section 45W by reason of subsection (d)(3) thereof."
- Text, `usc-26-2025::sec::s45w::d`: "(2) Vehicles placed in service by tax-exempt entities.—Subsection (c)(4) shall not apply to any vehicle which is not subject to a lease and which is placed in service by a tax-exempt entity described in clause (i), (ii), or (iv) of section 168(h)(2)(A)."
- Text, `cfr-26-2025::sec::s1.6417-1::d-6`: "(6) In the case of a tax-exempt entity described in section 168(h)(2)(A)(i), (ii), or (iv) of the Code, the credit for qualified commercial vehicles determined under section 45W of the Code by reason of section 45W(d)(2) (section 45W credit)."
- Engine: In bindings.ts:202-210, line 18a is always left blank because the engine prepares individual Form 1040 returns only; the comment at bindings.ts:203-208 repeats the instructions' broader seven-category § 6417 entity list (including Alaska Native Corporations and rural electric cooperatives) rather than the narrower § 168(h)(2)(A)(i), (ii), or (iv) subset in § 6417(b)(6) and 26 CFR § 1.6417-1(d)(6).
- Effect: no dollars — individual Form 1040 filers are ineligible for § 6417 elective payment under both texts.
- Who meets this: only with an input the engine lacks
- Code: `engine/src/federal/8936-schedule-a/bindings.ts:210`
- Note from the check: Verified in corpus.db (irs-8936-inst-2025::sec::tax-exempt-and-governmental::b01), federal.db (IRC §§ 6417(b)(6), 6417(d)(1)(A), 45W(d)(2), 168(h)(2)(A), 26 CFR § 1.6417-1(d)(6)), and bindings.ts:202-210: while the IRC § 6417(b)(6) statutory cross-reference error citing § 45W(d)(3) instead of § 45W(d)(2) duplicates 3800-F28, this finding adds a distinct Form 8936 instructions error listing all seven general § 6417(d)(1)(A) applicable-entity categories (including Alaska Native Corporations and rural electric cooperatives, repeated in the bindings.ts:203-208 comment) instead of the narrower § 168(h)(2)(A)(i), (ii), or (iv) subset required by §§ 6417(b)(6) and 45W(d)(2).

**8936-schedule-a-F29** (high confidence). Nonexistent §45W dealer transfer.

- Text, `irs-8936-inst-2025::sec::qualified-commercial-clean-vehicle-2::b02`: "Basis reduction. You must reduce the basis of each vehicle by the amount entered on line 26 of Schedule A (Form 8936) for that vehicle if: 1. You claim the credit for that vehicle, or 2. You transferred the credit to the dealer at the time of sale for that vehicle."
- Text, `usc-26-2025::sec::s45w::d`: "(1) In general.—Rules similar to the rules under subsection (f) of section 30D (without regard to paragraph (10) or (11) thereof) shall apply for purposes of this section."
- Text, `usc-26-2025::sec::s30d::f-1`: "(1) Basis reduction.—For purposes of this subtitle, the basis of any property for which a credit is allowable under subsection (a) shall be reduced by the amount of such credit so allowed (determined without regard to subsection (c))."
- Engine: In steps.ts:214, any qualified commercial clean vehicle reporting creditTransferredToDealer > 0 immediately stops with unsupported(COMMERCIAL_TRANSFER_GAP) because Schedule A Part V has no dealer credit-transfer step (and IRC § 45W incorporates only § 30D(f), not the § 30D(g) dealer transfer election).
- Effect: no dollars — IRC § 45W provides no dealer credit-transfer election, and the engine guards any reported transfer on a commercial clean vehicle as unsupported.
- Who meets this: rare
- Code: `engine/src/federal/8936-schedule-a/steps.ts:214`
- Note from the check: Verified verbatim in corpus.db (irs-8936-inst-2025::sec::qualified-commercial-clean-vehicle-2::b02), federal.db (IRC § 45W(d)(1)), and steps.ts:214: the Part V basis-reduction instructions copy-paste '2. You transferred the credit to the dealer at the time of sale for that vehicle', even though IRC § 45W has no dealer transfer election (incorporating § 30D(f) only, not § 30D(g)). Engine guards any commercial vehicle reporting a dealer transfer with COMMERCIAL_TRANSFER_GAP.

**8936-schedule-a-F30** (high confidence). Narrow §45W/§30D double-benefit bar.

- Text, `irs-8936-inst-2025::sec::qualified-commercial-clean-vehicle-2::b02`: "Coordination with other credits. A vehicle that anyone has claimed for the new clean vehicle credit in Part II of Form 8936 cannot be used to claim the qualified commercial clean vehicle credit in Part V of Form 8936."
- Text, `usc-26-2025::sec::s45w::d`: "(3) No double benefit.—No credit shall be allowed under this section with respect to any vehicle for which a credit was allowed under section 30D."
- Text, `cfr-26-2025::sec::s1.30d-4::a`: "(3) Interaction between section 30D and section 45W credits. Pursuant to section 45W(d)(3) of the Code, no credit is allowed under section 45W with respect to any vehicle for which a credit was allowed under section 30D."
- Engine: In steps.ts:252-258, each clean_vehicle fact routes exclusively to one part via vehicle.kind so a single fact cannot claim both § 30D and § 45W; the engine takes no input for whether anyone previously claimed a § 30D credit (Part II, Part III, or dealer-transferred) for the vehicle and does not check VIN uniqueness across separate vehicle facts.
- Effect: no dollars for a single vehicle fact — reading the instructions literally instead of IRC § 45W(d)(3) and 26 CFR § 1.30D-4(a)(3) could suggest a vehicle allowed a personal-use Part III or dealer-transferred § 30D credit remains eligible for a § 45W credit (up to $7,500-$40,000).
- Who meets this: rare
- Code: `engine/src/federal/8936-schedule-a/steps.ts:252`
- Note from the check: Verified verbatim in corpus.db (qualified-commercial-clean-vehicle-2::b02, new-clean-vehicle-certification-and::b04) and federal.db (IRC § 45W(d)(3), 26 CFR § 1.30D-4(a)(3)): instructions state that a vehicle claimed 'in Part II of Form 8936' cannot be used for Part V (§ 45W), narrowing the statutory bar that disqualifies any vehicle allowed a § 30D credit (including Part III personal-use and dealer-transferred credits). Distinct Class 3 text error alongside Class 1 engine omission F5.

**8936-schedule-a-F31** (high confidence). Truncated §1.30D-4(b)(6) MAGI exemption.

- Text, `irs-8936-inst-2025::sec::lines-1a-and-3a::b04`: "The modified adjusted gross income limitation does not apply in the case of a new clean vehicle placed in service by a corporation or by a taxpayer that is not an individual, estate, trust, or entity."
- Text, `cfr-26-2025::sec::s1.30d-4::b-6`: "The modified adjusted gross income limitation of this paragraph (b) does not apply in the case of a new clean vehicle placed in service by a corporation or by a taxpayer that is not an individual, estate, trust, or entity as provided in paragraph (b)(4) or (b)(5) of this section."
- Engine: In steps.ts:144, line 8b is always answered 'Yes' and every new clean vehicle proceeds to the MAGI test because the engine prepares individual Form 1040 returns only.
- Effect: no dollars — individual Form 1040 filers are subject to the MAGI limitation under both texts.
- Who meets this: only with an input the engine lacks
- Code: `engine/src/federal/8936-schedule-a/steps.ts:144`
- Note from the check: Verified verbatim in corpus.db (irs-8936-inst-2025::sec::lines-1a-and-3a::b04) and federal.db (26 CFR § 1.30D-4(b)(6)): the instructions copy § 1.30D-4(b)(6) but drop the trailing qualifier 'as provided in paragraph (b)(4) or (b)(5) of this section', garbling the sentence into 'a taxpayer that is not an individual, estate, trust, or entity'.

## Class 4: a possible loophole

**8936-schedule-a-F19** (high confidence). Multiple previously owned clean vehicles on the same return are not cross-checked against the 3-year lookback limit on line 13d.

- Text, `usc-26-2025::sec::s25e::c-3`: "(D) who has not been allowed a credit under this section for any sale during the 3-year period ending on the date of the sale of such vehicle."
- Text, `irs-8936-scha-face-2025::sec::face-part-iv::b02`: "d Have you claimed a previously owned clean vehicle credit for another vehicle purchased in the 3-year period ending on the date you purchased the vehicle identified in Part I? See instructions if you are filing a joint return. Yes. Stop here."
- Engine: scheduleAsOf runs each vehicle independently and sums every Schedule A line 17 onto Form 8936 line 14, trusting each vehicle's stated claimedUsedCreditInPrior3Years boolean without checking whether a single return claims more than one § 25E credit in 2025 (or more than two on a joint return).
- Effect: A single filer (MAGI $60,000) who records two qualifying $20,000 previously owned EVs placed in service in 2025 with claimedUsedCreditInPrior3Years = false on both receives $8,000 ($4,000 + $4,000) on Form 8936 line 14 instead of $4,000 ($4,000 overstated credit).
- Who meets this: rare
- Code: `engine/src/federal/8936/credit.ts:90`
- Note from the check: Verified in engine/src/federal/8936/credit.ts:87-91, 8936/bindings.ts:109-111, and 8936-schedule-a/steps.ts:165-175: each previously owned vehicle fact is evaluated independently using only its stated claimedUsedCreditInPrior3Years boolean with no cross-vehicle check on the same return, allowing a single filer (or >2 vehicles on a joint return) to claim multiple $4,000 § 25E credits in 2025 contrary to IRC § 25E(c)(3)(D) and 26 CFR § 1.25E-1(b)(12)(iv).

## Candidates the check rejected

- **8936-schedule-a-F20**: Transferred credits stop at lines 8c/8d and 13b/13c without checking or flagging contradictory disqualifying answers on lines 8e and 13d-13g. Rejected: Rule works as written across the Schedule A form face, statute, and regulations. Schedule A lines 8c/8d and 13b/13c explicitly direct transferred-credit filers to stop before lines 8e and 13d-13g, and under IRC § 30D(g)(7)(B)/(10) and 26 CFR §§ 1.30D-5(g)(1)-(2) and 1.25E-3(g)(1)-(2) (verified in federal.db), taxpayer-return recapture on Schedule 2 applies only to 30-day resale and MAGI; any other disqualifying defect on a transferred credit is collected 100% from the eligible entity (dealer) as an excessive payment (reasonable cause waives only the additional 20% penalty), not on the buyer's Form 1040.
- **8936-schedule-a-F21**: Missing Form 4562 basis reduction. Rejected: Exact merged-chunk duplicate of 8936-schedule-a-F3: both identify the same omission in engine/src/federal/4562/creditBasis.ts:81-89 (omitting Form 8936 / Schedule A clean vehicles from Form 4562 credit basis reduction) and map to the same claim (8936-schedule-a-C43). Part V line 26 (§ 45W(d)(1)) and the exact creditBasis.ts:81-89 citation are incorporated into F3's note.
- **8936-schedule-a-F22**: Line 20 ignores Form 4562 §179. Rejected: Exact merged-chunk duplicate of 8936-schedule-a-F6: identical codeRef (engine/src/federal/8936-schedule-a/lines.ts:118), identical claimIds (8936-schedule-a-C37, C38), and identical two defects (line 20 unlinked from Form 4562 Part I section 179 deductions and line 21 lacking a zero floor).
- **8936-schedule-a-F23**: Line 10 vs. §1.30D-1(b) 50% rule. Rejected: Exact merged-chunk duplicate of 8936-schedule-a-F7: identical claimIds (8936-schedule-a-C19, C20, C21) and identical Class 2 conflict between Schedule A lines 10-12 / line 10 instructions (apportioning 50%-99% business use) and 26 CFR § 1.30D-1(b)(1)-(2) (treating >=50% business use as 100% general business credit).
- **8936-schedule-a-F32**: §1.30D-4(g) 'previously-owned' typo. Rejected: Exact merged-chunk duplicate of 8936-schedule-a-F18, which already records the 26 CFR § 1.30D-4(g) 'previously-owned clean vehicle' drafting typo inside the § 30D new-vehicle regulation.
- **8936-schedule-a-F33**: §1.25E-3(g)(1) miscites §1.25E-1(b). Rejected: Exact merged-chunk duplicate of 8936-schedule-a-F18, which already records 26 CFR § 1.25E-3(g)(1) misciting § 1.25E-1(b) instead of § 1.25E-1(c) (along with § 1.25E-3(g)(2)(iv) misciting § 25E(e) instead of § 25E(f)).
