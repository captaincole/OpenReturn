# Form 8933-SCHEDULE-B — Law Audit Findings

Back to [findings index](../findings.md) | [tracking](../tracking.md)

- **Form folder:** `8933-schedule-b`
- **Audit date:** 2026-12-03
- **Kept findings:** 3 Class 1 / 1 Class 2 / 4 Class 3 / 0 Class 4 (8 total)
- **Worked examples in the instructions:** 0

## Class 1: the texts agree and the engine does something else or less

**8933-schedule-b-F1** (high confidence). Line 10 owner-row horizontal totals silently drop fourth and subsequent qualified suppliers on overflow.

- Text, `irs-8933-schb-face-2025::sec::face-part-iii-2::b01`: "(iv) Total qualified carbon oxide (v) All other suppliers of (vi) Total metric tons from all suppliers nonqualified carbon oxide for all carbon oxide suppliers"
- Text, `irs-8933-schb-face-2025::sec::face-part-iii-2::b01`: "(h) Metric tons delivered (i) Metric tons stored (j) Metric tons delivered (k) Metric tons stored (l) Metric tons delivered (m) Metric tons stored (add columns (b), (d), and (f)) (add columns (c), (e), and (g)) (add columns (h) and (j)) (add columns (i) and (k)) A B C D Total"
- Text, `irs-8933-inst-2025::sec::instructions-for-schedules-a::b01`: "If you need to list additional owner(s) or lessee(s) of the geological disposal site, the EOR project, or the utilization facility; or suppliers of qualified carbon oxide, prepare a separate schedule with all the owner or supplier information and attach it to the applicable Schedule B, C, D, or F."
- Engine: In supplierGridCells (engine/src/federal/8933/supplierGrid.ts:112-116, 136-146), when a disposal site has more than 3 qualified suppliers, only the 12 Total-row cells are marked unsupported. Each owner row (rows A through D) still computes and prints horizontal totals in columns (h), (i), (l), and (m) using only the first 3 suppliers (SUPPLIER_COLUMNS.map((_, index) => owner.deliveries[index])), silently omitting supplier 4+. Line 1, line 9, and line 10 rows A-D similarly truncate without returning unsupported, and the overflow condition checks supplierNames.length > 3 rather than owner.deliveries.length > 3 — contradicting supplierGrid.ts:39 and QUESTIONS.md:12, which state that the overflow guard prevents any total from leaving entries out.
- Effect: No direct dollars on Schedule B (tonnage certification only), but with 4 qualified suppliers where supplier 4 delivered 1,000 metric tons and stored 980 metric tons for Owner A, Owner A's row A columns (h) and (l) print 1,000 metric tons too low and columns (i) and (m) print 980 metric tons too low. If Owner A relies on those understated row A stored totals on Form 8933 at $17/ton ($85/ton with 5x PWA), the credit is $16,660 ($83,300 with 5x) too low.
- Who meets this: rare
- Code: `engine/src/federal/8933/supplierGrid.ts:112`
- Note from the check: Verified in engine/src/federal/8933/supplierGrid.ts:38-39, 112-116, 136-146 and engine/src/federal/8933-schedule-b/QUESTIONS.md:12: when supplierNames.length > 3, only the 12 Total-row cells are marked unsupported; owner rows A-D still compute and print horizontal totals in cols (h), (i), (l), and (m) from only the first 3 suppliers (SUPPLIER_COLUMNS.map), silently dropping supplier 4+, and the overflow check inspects supplierNames.length > 3 rather than owner.deliveries.length > 3.

**8933-schedule-b-F2** (high confidence). Unchecked line 7 MRV declaration or line 11 EPA-filings attestation does not flag Schedule B or disallow the Form 8933 credit.

- Text, `irs-8933-schb-face-2025::sec::face-part-ii::b01`: "7 Check here to declare that all figures of stored carbon oxide on this schedule are for carbon oxide consistent with figures reported to the EPA pursuant to the applicable MRV plan and subpart RR of the EPA's Greenhouse Gas Reporting Program"
- Text, `irs-8933-schb-face-2025::sec::face-part-iii-2::b01`: "11 Check here to attest that all information provided on line 10 conforms to all applicable EPA filings"
- Text, `irs-8933-inst-2025::sec::reporting-based-on-csa-ansi-iso-27916-19::b02`: "Caution: No credit is allowed for any tax year for which you (including credit claimants) have failed to timely submit complete documentation, including the required"
- Text, `irs-8933-inst-2025::sec::reporting-based-on-csa-ansi-iso-27916-19::b03`: "certifications. The credit will be allowed only for a tax year for which complete documentation and certification have been timely submitted."
- Text, `cfr-26-2025::sec::s1.45q-3::b-1`: "(ii) Is not used as a tertiary injectant in a qualified enhanced oil or natural gas recovery project, in compliance with applicable requirements under 40 CFR part 98 subpart RR; or"
- Text, `cfr-26-2025::sec::s1.45q-3::e`: "No section 45Q credit is allowed for any taxable year for which the taxpayer (including credit claimants) has failed to timely submit complete documentation and certification that is required by this regulation or Form 8933."
- Engine: In scheduleBCells (engine/src/federal/8933-schedule-b/copies.ts:55 and :66), the engine copies value.consistentWithMrv to line 7 and value.attestsConformity to line 11 with no further effect. Leaving either checkbox false does not mark Schedule B's line 10 figures unsupported, does not block Schedule B, and is never checked by Form 8933 (engine/src/federal/8933/partIII.ts:216-246) to disallow or guard the taxpayer's section 45Q disposal credit.
- Effect: A taxpayer who captures and disposes of 10,000 metric tons at a post-2022 facility ($17/ton base, or $85/ton with 5x PWA) and leaves Schedule B line 7 or line 11 unchecked still claims a $170,000 ($850,000 with 5x) credit on Form 8933 instead of $0 (or unsupported), overstating the credit by $170,000 ($850,000).
- Who meets this: rare
- Code: `engine/src/federal/8933-schedule-b/copies.ts:55`
- Note from the check: Verified in engine/src/federal/8933-schedule-b/copies.ts:55, 66 and engine/src/federal/8933/partIII.ts:216-246: consistentWithMrv (line 7) and attestsConformity (line 11) are copied to checkboxes and never read anywhere else in the engine, so leaving either required certification unchecked neither guards Schedule B nor disallows/guards the Form 8933 section 45Q credit required by 26 CFR § 1.45Q-3(b)(1)(ii) and (e).

**8933-schedule-b-F3** (high confidence). Negative stored metric tons on Schedule B line 10 do not trigger Schedule D recapture or report a missing recapture input.

- Text, `irs-8933-inst-2025::sec::reporting-based-on-csa-ansi-iso-27916-19::b02`: "If the volume of carbon oxide certified and reported is a negative amount, see Regulations section 1.45Q-5 for rules regarding recapture."
- Text, `cfr-26-2025::sec::s1.45q-3::d-p3`: "If the volume of carbon oxide certified and reported is a negative amount, see § 1.45Q-5 for rules regarding recapture."
- Text, `cfr-26-2025::sec::s1.45q-5::b`: "ceases to be disposed of in secure geological storage (as described in § 1.45Q-3(b)), or used as a tertiary injectant, if the leaked amount of qualified carbon oxide in the taxable year exceeds the amount of qualified carbon oxide securely stored in that same taxable year."
- Engine: rowFigures (engine/src/federal/8933/supplierGrid.ts:42-57) and tonsText (engine/src/federal/8933/cells.ts:42-51) accept and print negative stored metric tons (used < 0) on Schedule B line 10 with no validation, no unsupported guard, and no missingInputs entry requiring a carbon_oxide.recapture fact. Schedule D (engine/src/federal/8933-schedule-d/resolveInfo.ts:13-22) files only when a separate carbon_oxide.recapture fact with line 5 > 0 is independently supplied.
- Effect: If a disposal site operator who previously claimed a $46.96/ton credit certifies -1,200 metric tons stored on Schedule B line 10 (net 1,200-ton leak in 2025) without entering a separate carbon_oxide.recapture fact, Schedule B prints -1,200, Schedule D does not file, and Form 8933 line 10 / Form 4255 recapture is $0 instead of $56,352 (understating recapture tax by $56,352).
- Who meets this: rare
- Code: `engine/src/federal/8933/supplierGrid.ts:42`
- Note from the check: Verified in engine/src/federal/8933/supplierGrid.ts:42-57, engine/src/federal/8933/cells.ts:42-51, engine/src/federal/8933-schedule-b/copies.ts:74, engine/src/federal/8933-schedule-d/resolveInfo.ts:13-22, and engine/src/federal/8933/recapture.ts:153-154: negative stored metric tons (used < 0) are accepted and formatted on Schedule B line 10 without triggering Schedule D, emitting an unsupported guard, or adding a missing carbon_oxide.recapture input as required by 26 CFR § 1.45Q-3(d) and § 1.45Q-5.

## Class 2: two texts disagree and the engine follows one

**8933-schedule-b-F4** (medium confidence). Form 8933 instructions and 26 CFR § 1.45Q-3(e) disagree on the prior-year transition window and timeliness rule for omitted certifications.

- Text, `irs-8933-inst-2025::sec::reporting-based-on-csa-ansi-iso-27916-19::b03`: "a tax year ending after February 9, 2018, and beginning on or before January 13, 2021, for which certifications weren't submitted, such certifications may be submitted with your amended federal income tax return, amended Form 1065, or AAR, as applicable"
- Text, `cfr-26-2025::sec::s1.45q-3::e-p2`: "a taxable year ending on or after January 1, 2018, and beginning on or before January 13, 2021, for which certifications were not submitted, such certifications may be submitted with a timely filed amended Federal income tax return, an amended Form 1065, or an AAR"
- Engine: The engine follows neither text because it only prepares original tax year 2025 individual returns (engine/src/federal/8933-schedule-b/resolveInfo.ts:7-16) and has no inputs for 2018-2021 amended returns, Forms 1065, or AARs.
- Effect: For a fiscal-year taxpayer with a tax year ending January 31, 2018, that claimed a $100,000 section 45Q credit without attaching certifications, 26 CFR § 1.45Q-3(e) allows preserving the $100,000 credit on a timely filed amended return, whereas the Rev. 12-2025 instructions ('ending after February 9, 2018') exclude that year ($0 credit allowed); the instructions also omit the regulation's 'timely filed' requirement for amended returns.
- Who meets this: only with an input the engine lacks
- Code: `engine/src/federal/8933-schedule-b/resolveInfo.ts:7`
- Note from the check: Verified verbatim in corpus.db (irs-8933-inst-2025::sec::reporting-based-on-csa-ansi-iso-27916-19::b03) and federal.db (cfr-26-2025::sec::s1.45q-3::e-p2): the Rev. 12-2025 instructions limit prior-year omitted-certification transition relief to tax years 'ending after February 9, 2018' and omit 'timely filed' before 'amended federal income tax return', whereas 26 CFR § 1.45Q-3(e) covers taxable years 'ending on or after January 1, 2018' and requires a 'timely filed' amended return. Engine models original TY 2025 individual returns only (resolveInfo.ts:7-16).

## Class 3: a text is unclear, in error, or not in the library

**8933-schedule-b-F5** (high confidence). 26 CFR § 1.45Q-1(h)(2)(v) contains a wrong cross-reference to nonexistent § 1.45-2(j).

- Text, `cfr-26-2025::sec::s1.45q-1::h-2-v`: "The existence of each contract and the parties involved must be reported to the IRS annually. Each party to a contract must complete a signed Form 8933 (as defined in § 1.45-2(j)) and provide information required by the instructions to Form 8933."
- Text, `cfr-26-2025::sec::s1.45q-2::j`: "The term Form 8933 means Form 8933, Carbon Oxide Sequestration Credit, any successor form(s), pursuant to instructions to any of the foregoing (see § 601.602 of this chapter), or other guidance."
- Engine: The engine treats Form 8933 and its schedules as defined in 26 CFR § 1.45Q-2(j), filing both Form 8933 (claimant copy with Part II box 3 checked) and Schedule B whenever a geological_disposal operator fact is present (engine/src/federal/8933/resolveInfo.ts:29, 44-56; engine/src/federal/8933-schedule-b/resolveInfo.ts:7-16).
- Effect: no dollars
- Who meets this: rare
- Code: `engine/src/federal/8933/resolveInfo.ts:29`
- Note from the check: Verified verbatim in federal.db: 26 CFR § 1.45Q-1(h)(2)(v) (cfr-26-2025::sec::s1.45q-1::h-2-v) cross-references nonexistent '§ 1.45-2(j)' instead of '§ 1.45Q-2(j)' (cfr-26-2025::sec::s1.45q-2::j), which defines Form 8933.

**8933-schedule-b-F6** (high confidence). Secure geological storage instructions misstate the Feb 9, 2018 threshold and join mutually exclusive disposal and EOR bullets with 'and'.

- Text, `irs-8933-inst-2025::sec::how-to-figure-the-credit::b18`: "If you're claiming a credit for a facility that was placed in service in tax years beginning on or after February 9, 2018, qualified carbon oxide is considered disposed of by you in secure geological storage such that the qualified carbon oxide doesn't escape into the atmosphere"
- Text, `irs-8933-inst-2025::sec::how-to-figure-the-credit::b18`: "Stored, and not used as a tertiary injectant in an EOR or natural gas recovery project, in compliance with applicable requirements under 40 CFR Part 98 subpart RR;"
- Text, `usc-26-2025::sec::s45q::a-3`: "captured by the taxpayer using carbon capture equipment which is originally placed in service at a qualified facility on or after the date of the enactment of the Bipartisan Budget Act of 2018"
- Text, `cfr-26-2025::sec::s1.45q-3::b-1`: "(1) Injected into a well that (i) Complies with applicable Underground Injection Control or other regulations, located onshore or offshore under submerged lands within the territorial jurisdiction of States or federal waters, and (ii) Is not used as a tertiary injectant"
- Text, `cfr-26-2025::sec::s1.45q-3::f`: "(f) Applicability date. This section applies to taxable years beginning on or after January 13, 2021. Taxpayers may choose to apply this section for taxable years beginning on or after January 1, 2018"
- Engine: Schedule B does not evaluate facility placed-in-service dates or UIC well compliance; engine/src/federal/8933-schedule-b/copies.ts:55 only copies value.consistentWithMrv to line 7 and copies.ts:73 separates geological_disposal from enhanced_oil_recovery so Schedule B applies strictly to non-EOR disposal. Note also that EPA's 40 CFR Part 98 subpart RR and UIC regulations are outside Title 26 CFR and not held in the law library.
- Effect: no dollars
- Who meets this: only with an input the engine lacks
- Code: `engine/src/federal/8933-schedule-b/copies.ts:55`
- Note from the check: Verified verbatim in corpus.db (irs-8933-inst-2025::sec::how-to-figure-the-credit::b18) and federal.db (usc-26-2025::sec::s45q::a-3, cfr-26-2025::sec::s1.45q-3::b-1, ::b-2, ::f): instructions misstate the statutory equipment placed-in-service threshold as 'a facility that was placed in service in tax years beginning on or after February 9, 2018' and join the mutually exclusive non-EOR disposal bullet and EOR tertiary-injectant bullet with '; ... ; and' before the UIC bullet instead of 'or'. Also EPA 40 CFR Part 98 subpart RR and UIC rules are outside Title 26 CFR in the law library.

**8933-schedule-b-F7** (high confidence). Contract reporting instructions use claimant-centered 'you' language when requiring reports from non-claiming disposal operators.

- Text, `irs-8933-inst-2025::sec::contractually-ensuring-disposal-injection-or::b02`: "• Your name and identifying number; • The name and taxpayer identification number of each party with whom you have entered into a contract to ensure the disposal, injection, or utilization of qualified carbon oxide; • The date on which each contract was executed;"
- Text, `irs-8933-inst-2025::sec::contractually-ensuring-disposal-injection-or::b02`: "• The number of metric tons of qualified carbon oxide each contracting party disposes of, injects, or utilizes on behalf of you each tax year for reporting to the IRS;"
- Text, `cfr-26-2025::sec::s1.45q-1::h-2-v-A`: "(A) The name and taxpayer identification number of the taxpayer to whom the credit is attributable;"
- Text, `cfr-26-2025::sec::s1.45q-1::h-2-v-D`: "(D) The number of metric tons of qualified carbon oxide each contracting party disposes of, injects, or utilizes on behalf of the contracting taxpayer each taxable year for reporting to the IRS; and"
- Engine: Schedule B (engine/src/federal/8933-schedule-b/copies.ts:47-68) prints the filing taxpayer's name/TIN in the header, owners on line 1, operator on line 3, suppliers on line 9, and metric tons by owner and supplier on line 10; it does not collect contract execution dates or generate a separate contract-report statement.
- Effect: no dollars
- Who meets this: only with an input the engine lacks
- Code: `engine/src/federal/8933-schedule-b/copies.ts:47`
- Note from the check: Verified verbatim in corpus.db (irs-8933-inst-2025::sec::contractually-ensuring-disposal-injection-or::b01-b02) and federal.db (cfr-26-2025::sec::s1.45q-1::h-2-v-A, ::h-2-v-D): instructions mandate contract reporting 'by each party to the contract, regardless of the party claiming the credit' yet replace the regulation's 'the taxpayer to whom the credit is attributable' and 'on behalf of the contracting taxpayer' with 'Your name and identifying number' and 'on behalf of you', creating ambiguity for non-claiming disposal operators.

**8933-schedule-b-F8** (high confidence). Statute and Title 26 regulations are silent on the instructions' contained-weight rule and lesser-of measurement presumption.

- Text, `irs-8933-inst-2025::sec::how-to-figure-the-credit::b03`: "For the purpose of calculating the credit, a metric ton of carbon oxide includes only the contained weight of the carbon oxide. The weight of any other substances, such as water or impurities, isn't included in the calculation."
- Text, `irs-8933-inst-2025::sec::specific-instructions::b01`: "The amount of qualified carbon oxide is presumed to be the lesser of the amount measured at capture and the amount verified at disposal or injection unless it can be established to the satisfaction of the IRS that the greater amount is the correct amount."
- Engine: engine/src/federal/8933/supplierGrid.ts:42-57 takes stated delivered and stored metric tons directly with no gross-weight/impurity input and no rule capping stored tons at delivered tons. Neither IRC § 45Q nor 26 CFR §§ 1.45Q-1 through 1.45Q-5 in the library states either rule.
- Effect: no dollars
- Who meets this: only with an input the engine lacks
- Code: `engine/src/federal/8933/supplierGrid.ts:42`
- Note from the check: Verified in corpus.db (irs-8933-inst-2025::sec::how-to-figure-the-credit::b03, specific-instructions::b01) and federal.db (full IRC § 45Q and 26 CFR §§ 1.45Q-1 through 1.45Q-5): neither statute nor Title 26 regulations state the contained-weight rule (excluding water/impurities) or the lesser-of measurement presumption with IRS-satisfaction rebuttal; both originate in sub-regulatory guidance absent from the law library. Engine takes stated tonnages directly (supplierGrid.ts:42-57; 8933/QUESTIONS.md:26).

## Candidates the check rejected

None.
