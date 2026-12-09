# Form 8933-SCHEDULE-C — Law Audit Findings

Back to [findings index](../findings.md) | [tracking](../tracking.md)

- **Form folder:** `8933-schedule-c`
- **Audit date:** 2026-12-03
- **Kept findings:** 3 Class 1 / 3 Class 2 / 2 Class 3 / 0 Class 4 (8 total)
- **Worked examples in the instructions:** 0

## Class 1: the texts agree and the engine does something else or less

**8933-schedule-c-F1** (high confidence). Line 10 'No' (unpermitted injection wells) does not disallow or guard the section 45Q credit.

- Text, `irs-8933-schc-face-2025::sec::face-part-ii::b01`: "10 Are all injection wells appropriately permitted? If you answered "No," you can't claim the credit Yes No"
- Text, `irs-8933-inst-2025::sec::how-to-figure-the-credit::b18`: "• Injected into a well that complies with applicable Underground Injection Control regulations onshore or offshore under submerged lands within the territorial jurisdiction of the United States."
- Text, `cfr-26-2025::sec::s1.45q-3::b-2`: "(2) Injected into a well that (i) Complies with applicable Underground Injection Control or other regulations, is located onshore or offshore under submerged lands within the territorial jurisdiction of States or federal waters, and"
- Engine: copies.ts:51 and 76 check 'No' on line 10 and suppress lines 15 and 16 when wellsPermitted is false, but emit no unsupported guard, still populate lines 12-14 (if classVi is provided), 19, 20, and 21, and Form 8933 (8933/partIII.ts:216-247, 8933/copies.ts:71-90, 162-184) never checks wellsPermitted and still computes and allows the full section 45Q credit.
- Effect: An operator-claimant with a 2024 industrial capture facility (base rate $12/ton, no PWA) injecting 10,000 metric tons into an EOR project with wellsPermitted set to false still claims a $120,000 credit on Form 8933 Part III line 2h/2i (or $600,000 with the 5x PWA multiplier) instead of $0.
- Who meets this: rare (an EOR operator who is also a credit claimant and answers No to line 10, directly reachable via wellsPermitted: false)
- Code: `engine/src/federal/8933-schedule-c/copies.ts:51`
- Note from the check: Verified in engine/src/federal/8933-schedule-c/copies.ts:51, 76, 96, 8933-schedule-c/QUESTIONS.md:12, 8933/partIII.ts:216-247, and 8933/copies.ts:71-90, 162-184: when wellsPermitted is false (line 10 'No'), Schedule C suppresses only lines 15-16, still populates lines 12-14 (if classVi is set) and 19-21 with waiting: false and no unsupported(...) guard, and Form 8933 never checks wellsPermitted and computes the full section 45Q credit despite line 10's explicit disallowance and 26 CFR § 1.45Q-3(b)(2)(i).

**8933-schedule-c-F2** (high confidence). False or omitted Schedule C certifications (lines 13, 15, 21) do not guard or disallow the section 45Q credit.

- Text, `irs-8933-inst-2025::sec::reporting-based-on-csa-ansi-iso-27916-19::b02`: "Caution: No credit is allowed for any tax year for which you (including credit claimants) have failed to timely submit complete documentation, including the required"
- Text, `irs-8933-inst-2025::sec::reporting-based-on-csa-ansi-iso-27916-19::b03`: "certifications. The credit will be allowed only for a tax year for which complete documentation and certification have been timely submitted."
- Text, `cfr-26-2025::sec::s1.45q-3::e`: "No section 45Q credit is allowed for any taxable year for which the taxpayer (including credit claimants) has failed to timely submit complete documentation and certification that is required by this regulation or Form 8933."
- Text, `irs-8933-schc-face-2025::sec::face-part-ii::b02`: "13 If you answered "Yes" to line 12, check here to declare that all figures of stored qualified carbon oxide on this schedule are consistent with figures reported to the EPA pursuant to the applicable MRV plan and subpart RR of EPA's Greenhouse Gas Reporting Program"
- Text, `irs-8933-schc-face-2025::sec::face-part-ii::b02`: "15 If you answered "Yes" to line 10 and "No" to line 12, are you relying on subpart RR of the Greenhouse Gas Reporting Program or ISO 27916 to demonstrate secure storage (check which one)? Subpart RR ISO 27916"
- Text, `irs-8933-schc-face-2025::sec::face-part-iii::b02`: "21 Check here to attest that all information provided on line 20 conforms to all applicable EPA filings and certified ISO 27916 documentation"
- Engine: copies.ts:51-60, 88, and 96 always set waiting: false and emit no unsupported guard when classVi.consistentWithMrv is false (line 13 unchecked despite line 12 Yes), when storageBasis is omitted while wellsPermitted is true and classVi is undefined (neither line 15 box checked), or when attestsConformity is false (line 21 unchecked); Form 8933 (8933/partIII.ts:216-247, 8933/copies.ts:71-90, 162-184) still allows the full credit.
- Effect: An operator-claimant injecting 10,000 metric tons at $12/ton who sets consistentWithMrv: false (line 13), omits storageBasis with line 10 Yes and line 12 No (line 15), or sets attestsConformity: false (line 21) still receives a $120,000 credit on Form 8933 (or $600,000 with 5x PWA) instead of $0 or a missing-input/unsupported guard.
- Who meets this: rare (an operator-claimant whose Schedule C omits required attestations or storage standard selection, directly reachable via existing EorOperatorFactValue inputs)
- Code: `engine/src/federal/8933-schedule-c/copies.ts:54`
- Note from the check: Verified in engine/src/federal/8933-schedule-c/copies.ts:49-62, 88, 96, facts/kinds/carbonOxideCertifications.ts:104, 126, 128, and 8933/partIII.ts & 8933/copies.ts: false classVi.consistentWithMrv (line 13 unchecked), omitted storageBasis with wellsPermitted true and classVi undefined (line 15 both boxes false), or false attestsConformity (line 21 unchecked) emit waiting: false with no unsupported(...) guard and leave Form 8933 allowing the full section 45Q credit despite 26 CFR § 1.45Q-3(e) disallowing any credit without complete required certifications.

**8933-schedule-c-F3** (medium confidence). Schedule C and Form 8933 file for any EOR operator fact without checking that qualified carbon oxide was injected.

- Text, `irs-8933-inst-2025::sec::schedule-c-enhanced-oil-recovery-operator::b01`: "Use Schedule C (Form 8933) if you're the operator (or designated operator) of an enhanced oil or gas recovery project (EOR project) at which captured qualified carbon oxide was injected during the year."
- Engine: resolveInfo.ts:7-16 and copies.ts:93-104 trigger Schedule C (and 8933/resolveInfo.ts:29, 44-56 triggers Form 8933) for every carbon_oxide.operator.* fact with site === 'enhanced_oil_recovery', without verifying that any qualified carbon oxide was delivered or stored during the year (even if suppliers is empty, qualified deliveries are all zero/absent, or only nonqualified carbon oxide was injected).
- Effect: no dollars
- Who meets this: rare (an EOR operator fact recorded for a year in which zero qualified carbon oxide was injected)
- Code: `engine/src/federal/8933-schedule-c/resolveInfo.ts:7`
- Note from the check: Verified in engine/src/federal/8933-schedule-c/resolveInfo.ts:7-16, 8933-schedule-c/copies.ts:93-104, 8933/resolveInfo.ts:29, 44-56, and 8933/copies.ts:150-184: every carbon_oxide.operator.* fact with site === 'enhanced_oil_recovery' files both Schedule C and Form 8933 (and sets claimant copy Part II line 3 'ensured_disposal_or_use' to true when no facility fact exists) without checking that any captured qualified carbon oxide was injected (or recaptured under § 1.45Q-3(d)) during the year, even when suppliers is empty, providedQualified is false, or only nonqualified carbon oxide was injected. No dollar impact; matches prior Class 1 erroneous-filing findings (e.g., 8582-B, 8911-schedule-a-F4).

## Class 2: two texts disagree and the engine follows one

**8933-schedule-c-F4** (high confidence). Instructions exclude pre-Feb. 9, 2018 and calendar-year 2018 facilities from ISO 27916 whereas 26 CFR § 1.45Q-3(b)(2),(f) allow it.

- Text, `irs-8933-inst-2025::sec::how-to-figure-the-credit::b16`: "If you're claiming a credit for a facility placed in service before February 9, 2018, the following applies. • Secure geological storage requires approval by the U.S."
- Text, `irs-8933-inst-2025::sec::how-to-figure-the-credit::b17`: "Environmental Protection Agency (EPA) of a Monitoring, Reporting, and Verification Plan (MRV Plan) submitted by the operator of the storage facility or tertiary injection project. • The annual amount of carbon oxide claimed for the credit must be consistent with amounts reported to the"
- Text, `irs-8933-inst-2025::sec::how-to-figure-the-credit::b18`: "If you're claiming a credit for a facility that was placed in service in tax years beginning on or after February 9, 2018, qualified carbon oxide is considered disposed of by you in secure geological storage such that the qualified carbon oxide doesn't escape into the atmosphere if the"
- Text, `cfr-26-2025::sec::s1.45q-3::b-2`: "(ii) Is used as a tertiary injectant in a qualified enhanced oil or natural gas recovery project and stored in compliance with applicable requirements under 40 CFR part 98 subpart RR, or the International Organization for Standardization (ISO) standards endorsed by the American National Standards"
- Text, `cfr-26-2025::sec::s1.45q-3::f`: "(f) Applicability date. This section applies to taxable years beginning on or after January 13, 2021."
- Engine: copies.ts:51-60 follows the Schedule C form face and 26 CFR § 1.45Q-3(b)(2),(f), allowing ISO 27916 on line 15 whenever wellsPermitted is true and classVi is absent, regardless of when the supplier's capture facility was placed in service (ignoring both the instructions' pre-Feb. 9, 2018 subpart-RR-only rule and the instructions' drafting gap limiting ISO 27916 to facilities 'placed in service in tax years beginning on or after February 9, 2018', which omits calendar-year facilities placed in service Feb. 9-Dec. 31, 2018 or deemed placed in service Feb. 9, 2018 under § 45Q(f)(6)).
- Effect: For a calendar-year capture facility placed in service on June 1, 2018 (or deemed placed in service Feb. 9, 2018 via § 45Q(f)(6)) injecting 10,000 metric tons into an EOR project in 2025 using ISO 27916 (2025 interpolated EOR rate $32.54/ton under Notice 2018-93), 26 CFR § 1.45Q-3(b)(2) and the engine allow a $325,400 credit, whereas the literal wording of how-to-figure-the-credit::b16-b18 excludes it from ISO 27916 ($0).
- Who meets this: rare (EOR projects relying on ISO 27916 with capture facilities placed in service in 2018 or before Feb. 9, 2018 with post-Feb. 9, 2018 additional equipment or § 45Q(f)(6) elections)
- Code: `engine/src/federal/8933-schedule-c/copies.ts:56`
- Note from the check: Verified directly in corpus.db (irs-8933-inst-2025::sec::how-to-figure-the-credit::b16-b18) and federal.db (cfr-26-2025::sec::s1.45q-3::b-2, ::f; s1.45q-1::b-1, ::f), plus engine/src/federal/8933-schedule-c/copies.ts:51-60 and 8933/rates.ts:88-95: the instructions restrict pre-Feb. 9, 2018 facilities to EPA MRV/subpart RR and limit ISO 27916 to facilities 'placed in service in tax years beginning on or after February 9, 2018' (omitting calendar-year facilities placed in service Feb. 9-Dec. 31, 2018 and § 45Q(f)(6) facilities deemed placed in service Feb. 9, 2018), whereas 26 CFR § 1.45Q-3(b)(2),(f) and the Schedule C face permit ISO 27916 for all EOR projects in tax years beginning on or after Jan. 13, 2021. The engine follows the regulation and form face, and 8933/rates.ts computes $32.54/ton for Feb. 9-Dec. 31, 2018 and § 45Q(f)(6) facilities (while guarding bare pre-Feb. 9, 2018 facilities).

**8933-schedule-c-F5** (high confidence). Instructions and line 5b face make e-GGRT ID optional and subpart-RR-only whereas 26 CFR § 1.45Q-1(h)(2)(v)(E) requires it for all 40 CFR part 98 contract reports.

- Text, `irs-8933-schc-face-2025::sec::face-part-ii::b01`: "5b EPA e-GGRT ID number(s), if available"
- Text, `irs-8933-inst-2025::sec::contractually-ensuring-disposal-injection-or::b02`: "identifying information (the name of the operator, field, unit, and reservoir), location by county and state, and EPA e-GGRT ID number(s) (if available) for submission of the facility's 40 CFR Part 98 (subpart RR) annual reports."
- Text, `cfr-26-2025::sec::s1.45q-1::h-2-v-E`: "the name of the operator, the field, unit, and reservoir, location by county and state, and identification number assigned to the facility by the EPA's electronic Greenhouse Gas Reporting Tool (e-GGRT ID number) for submission of the facility's 40 CFR part 98 annual reports."
- Engine: carbonOxideCertifications.ts:100 defines eggrtIds as optional (eggrtIds?: string) and copies.ts:71 leaves line 5b blank with no error or guard whenever omitted, following the Schedule C form face ('if available') and instructions ('(if available) ... (subpart RR)') rather than 26 CFR § 1.45Q-1(h)(2)(v)(E), which omits '(if available)' and covers all 40 CFR part 98 annual reports (including subpart UU reports for ISO 27916 EOR facilities).
- Effect: For a contractual EOR project using ISO 27916 (filing 40 CFR part 98 subpart UU reports) with 10,000 metric tons at $12/ton that omits its e-GGRT ID relying on the instructions' '(if available)' and '(subpart RR)' qualifiers, the instructions and engine allow the $120,000 credit, whereas under 26 CFR § 1.45Q-1(h)(2)(v) omitting required contract-report information disallows the credit for that contract's volumes ($0).
- Who meets this: rare (contractual EOR projects relying on ISO 27916 that file EPA 40 CFR part 98 subpart UU reports and leave line 5b blank)
- Code: `engine/src/federal/8933-schedule-c/copies.ts:71`
- Note from the check: Verified directly in corpus.db (irs-8933-schc-face-2025::sec::face-part-ii::b01; irs-8933-inst-2025::sec::contractually-ensuring-disposal-injection-or::b02) and federal.db (cfr-26-2025::sec::s1.45q-1::h-2-v, ::h-2-v-E), plus facts/kinds/carbonOxideCertifications.ts:100 and 8933-schedule-c/copies.ts:71: the Schedule C face ('if available') and instructions ('(if available) ... 40 CFR Part 98 (subpart RR)') make the e-GGRT ID optional and subpart-RR-only, whereas 26 CFR § 1.45Q-1(h)(2)(v)(E) requires it unconditionally for all 40 CFR part 98 annual reports (including subpart UU reports for ISO 27916 EOR facilities), with credit disallowance for that contract's volumes under § 1.45Q-1(h)(2)(v). The engine follows the form face and instructions (eggrtIds?: string, blank with no guard).

**8933-schedule-c-F6** (high confidence). Instructions drop the natural-gas-project limitation on petroleum engineer and operator continued certifications in 26 CFR § 1.45Q-2(h)(2),(4).

- Text, `irs-8933-inst-2025::sec::petroleum-engineer-s-certification::b01`: "must be attached to Form 8933 and filed no later than the last date prescribed by law (including extensions) for filing the operator's or designated owner's federal income tax return or Form 1065 for the first tax year in which qualified carbon oxide is injected into the reservoir."
- Text, `irs-8933-inst-2025::sec::petroleum-engineer-s-certification::b01`: "If a credit is claimed on an amended federal income tax return, an amended Form 1065, or an AAR, as applicable, the petroleum engineer's certification will be treated as filed timely if it's attached to a Form 8933 that's submitted with such amended federal income tax return"
- Text, `irs-8933-inst-2025::sec::operator-s-continued-certification::b01`: "The operator's continued certification of a project must be attached to a Form 8933 and filed no later than the last date prescribed by law (including extensions) for filing the operator's or designated owner's federal income tax return or Form 1065"
- Text, `cfr-26-2025::sec::s1.45q-2::h-2`: "For purposes of a natural gas project—"
- Text, `cfr-26-2025::sec::s1.45q-2::h-2-ii`: "must be attached to a Form 8933 and filed not later than the last date prescribed by law (including extensions) for filing the operator's or designated owner's Federal income tax return or Form 1065 for the first taxable year in which qualified carbon oxide is injected into the reservoir;"
- Text, `cfr-26-2025::sec::s1.45q-2::h-4`: "if a section 45Q credit is claimed on an amended Federal income tax return, an amended Form 1065, or an AAR, as applicable, the petroleum engineer's certification for a natural gas project will be treated as filed timely if it is attached to a Form 8933"
- Text, `cfr-26-2025::sec::s1.45q-2::h-5`: "not a qualified enhanced oil recovery project under section 43(c)(2) due to circumstances such as the first injection of a tertiary injectant occurring before 1991, or because a petroleum engineer's certification was not timely filed, cannot be treated as qualified carbon oxide"
- Text, `cfr-26-2025::sec::s1.43-3::a-2`: "not later than the last date prescribed by law (including extensions) for filing the operator's or designated owner's federal income tax return for the first taxable year for which the enhanced oil recovery credit (the "credit") is allowable."
- Text, `cfr-26-2025::sec::s1.43-3::c`: "If the application of a tertiary recovery method is terminated, the operator or designated owner must submit a notice of project termination to the Internal Revenue Service."
- Engine: copies.ts:73-75 records section43 (line 7) and naturalGasRecovery (line 9) identically for crude oil EOR and enhanced natural gas recovery projects without differentiating filing venue, initial certification deadline, or termination cutoff; this aligns with the unified treatment on the Schedule C face and instructions rather than 26 CFR §§ 1.45Q-2(h)(2),(4),(5) and 1.43-3(a)(2),(b)(2),(c) for crude oil EOR projects (and the engine has no input for prior non-CO2 tertiary injection start dates or amended returns).
- Effect: For a crude oil EOR project that began tertiary injection in 2022 (first § 43 credit-allowable year) without filing a § 1.43-3 certification and first injects 10,000 metric tons of qualified carbon oxide in 2025 at $12/ton, attaching the certification to the 2025 Form 8933/Schedule C appears timely under the instructions ($120,000 credit) but is untimely and disqualifies the oil reservoir under 26 CFR §§ 1.43-3(a)(2) and 1.45Q-2(h)(5) ($0).
- Who meets this: rare (crude oil EOR projects that began tertiary injection in an earlier year without timely § 1.43-3 certification, or claim on an amended return/AAR; engine lacks prior tertiary-injection-date input)
- Code: `engine/src/federal/8933-schedule-c/copies.ts:73`
- Note from the check: Verified directly in corpus.db (irs-8933-inst-2025 page 9 sections 22-24: qualified-eor-or-natural-gas-recovery-project::b01, petroleum-engineer-s-certification::b01, operator-s-continued-certification::b01) and federal.db (cfr-26-2025::sec::s1.45q-2::h-2, ::h-2-ii, ::h-2-iii, ::h-4, ::h-5; s1.43-3::a-2, ::b-2, ::c), plus 8933-schedule-c/copies.ts:73-75: the instructions break out Petroleum Engineer's Certification and Operator's Continued Certification as top-level sibling sections outside the 'For purposes of a natural gas project' qualifier and omit 'for a natural gas project' from the amended-return/AAR timeliness Caution, extending Form 8933 attachment, first-CO2-injection-year deadline, amended-return/AAR relief, and well-plugging cutoff to crude oil EOR projects in conflict with 26 CFR §§ 1.45Q-2(h)(2),(4),(5) and 1.43-3(a)(2),(b)(2),(c). The engine follows the unified Schedule C face and instructions on lines 7-9.

## Class 3: a text is unclear, in error, or not in the library

**8933-schedule-c-F7** (high confidence). Line 7 is ambiguous between the date the petroleum engineer signed the certification and the date it was filed under 26 CFR § 1.43-3(b)(3)(ii).

- Text, `irs-8933-schc-face-2025::sec::face-part-ii::b01`: "7 If the project was previously certified under section 43, name of the certified project and date (MM/DD/YYYY) of the petroleum engineer's certification"
- Text, `cfr-26-2025::sec::s1.43-3::b-3`: "(ii) A statement identifying the project including its geographic location and the date on which the petroleum engineer's certification was filed;"
- Engine: copies.ts:73-74 prints `${section43.projectName}, ${usDate(section43.certificationDate)}` verbatim from the user-supplied section43.certificationDate field without specifying whether the date is the engineer's signature date or the IRS filing date.
- Effect: no dollars
- Who meets this: rare (EOR projects previously certified under section 43)
- Code: `engine/src/federal/8933-schedule-c/copies.ts:73`
- Note from the check: Verified directly in corpus.db (irs-8933-schc-face-2025::sec::face-part-ii::b01, with no Schedule C line-by-line instructions), federal.db (cfr-26-2025::sec::s1.43-3::b-3), facts/kinds/carbonOxideCertifications.ts:120, and 8933-schedule-c/copies.ts:73-74: Schedule C line 7 asks for 'date (MM/DD/YYYY) of the petroleum engineer's certification' without clarifying whether that is the engineer's execution/signature date or 'the date on which the petroleum engineer's certification was filed' under 26 CFR § 1.43-3(b)(3)(ii); the engine prints section43.certificationDate verbatim.

**8933-schedule-c-F8** (high confidence). 26 CFR § 1.45Q-1(h)(2)(v) cites nonexistent § 1.45-2(j) instead of § 1.45Q-2(j) for the definition of Form 8933.

- Text, `cfr-26-2025::sec::s1.45q-1::h-2-v`: "The existence of each contract and the parties involved must be reported to the IRS annually. Each party to a contract must complete a signed Form 8933 (as defined in § 1.45-2(j)) and provide information required by the instructions to Form 8933."
- Text, `cfr-26-2025::sec::s1.45q-2::j`: "The term Form 8933 means Form 8933, Carbon Oxide Sequestration Credit, any successor form(s), pursuant to instructions to any of the foregoing (see § 601.602 of this chapter), or other guidance."
- Engine: copies.ts:93-99 and 8933/resolveInfo.ts:29 follow 26 CFR § 1.45Q-2(j) and the Form 8933 instructions, filing Form 8933 and Schedule C (Form 8933) for EOR operators.
- Effect: no dollars
- Who meets this: rare (any party reporting a section 45Q contract on Form 8933 and its schedules)
- Code: `engine/src/federal/8933-schedule-c/copies.ts:93`
- Note from the check: Verified directly in federal.db: cfr-26-2025::sec::s1.45q-1::h-2-v literally cites 'Form 8933 (as defined in § 1.45-2(j))', while § 1.45-2 does not exist in cfr-26-2025 and the definition of Form 8933 is at § 1.45Q-2(j) (cfr-26-2025::sec::s1.45q-2::j). Engine follows § 1.45Q-2(j) and Form 8933 instructions.

## Candidates the check rejected

None.
