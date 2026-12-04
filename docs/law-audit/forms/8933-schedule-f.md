# Form 8933-SCHEDULE-F — Law Audit Findings

Back to [findings index](../findings.md) | [tracking](../tracking.md)

- **Form folder:** `8933-schedule-f`
- **Audit date:** 2026-12-03
- **Kept findings:** 8 Class 1 / 1 Class 2 / 7 Class 3 / 1 Class 4 (17 total)
- **Worked examples in the instructions:** 0

## Class 1: the texts agree and the engine does something else or less

**8933-schedule-f-F2** (high confidence). Part I, lines 5c(1)-(2) filing bar still files Schedule F with line 8 tons and leaves empty Part III unguarded.

- Text, `irs-8933-schf-face-2025::sec::face-part-i::b02`: "(2) Have you attached a statement substantiating that a commercial market exists? Don't complete this schedule unless you answered "Yes" to the questions on lines 5c(1) and 5c(2). See instructions Yes No"
- Text, `cfr-26-2025::sec::s1.45q-4::d`: "A taxpayer must submit a statement attached to its Form 8933 substantiating that a commercial market exists for its particular product, process, or service."
- Engine: When uses.otherCommercial is present and marketAttested or statementAttached is false, copies.ts:149-157 marks only Part III lines 11-13 unsupported while still filing Schedule F (mustFile: true), populating all of Part I (including line 8 metric tons), Part II, and Part III lines 1-10 and 14, and checking Form 8933 Part II line 1 (8933/copies.ts:170). If supplierCertifications is empty, supplierPartIII never runs (copies.ts:181-182), so zero cells on the entire schedule are marked unsupported.
- Effect: no dollars directly on Schedule F, though Schedule F is still filed with populated Part I line 8 metric tons (and zero unsupported diagnostics when supplierCertifications is empty), contrary to the face's instruction not to complete the schedule.
- Who meets this: Rare (commercial-market utilization under IRC § 45Q(f)(5)(A)(iii) lacking either attestation or substantiation statement).
- Code: `engine/src/federal/8933-schedule-f/copies.ts:149`
- Note from the check: Verified in engine/src/federal/8933-schedule-f/copies.ts:50-57,149-157,177-188, resolveInfo.ts:13-22, and 8933/copies.ts:170: when uses.otherCommercial is set and marketAttested or statementAttached is false, only Part III lines 11-13 receive unsupported(NO_MARKET_GAP), while Schedule F still files (mustFile: true) with Part I line 8 metric tons populated, Form 8933 claimantCopy still checks Part II line 1, and an empty supplierCertifications list skips supplierPartIII so zero cells on the entire schedule are marked unsupported.

**8933-schedule-f-F5** (high confidence). Schedule F files unconditionally without checking receipt of IRS LCA approval letter (and empty approvalReceived prints "undefined/undefined/").

- Text, `irs-8933-schf-face-2025::sec::face-part-i-2::b03`: "10 Attach a copy of the LCA approval letter from the IRS. Don't file this schedule if you haven't received the approval letter."
- Text, `cfr-26-2025::sec::s1.45q-4::c-6`: "The taxpayer must receive approval of its LCA prior to claiming the section 45Q credits for such taxable year on any federal income tax return."
- Engine: resolveInfo.ts:13-22 triggers Schedule F whenever any carbon_oxide.utilization.* fact exists, and lcaCells (copies.ts:132-140) passes value.lca.approvalReceived directly to usDate without verifying that an IRS LCA approval letter has been received. If approvalReceived is empty (""), Schedule F still files with Part II line 4 rendered as "undefined/undefined/" (8933/cells.ts:67-71), and Form 8933 claimantCopy (8933/copies.ts:170) still checks Part II line 1 (1_lca_approved_by_irs: true).
- Effect: no dollars directly on Schedule F, though a utilizer who has not yet received IRS LCA approval is not blocked from filing Schedule F and Form 8933 Part II line 1 is checked as approved; under 26 CFR § 1.45Q-4(c)(6), no section 45Q utilization credit is allowable prior to IRS approval.
- Who meets this: Rare (utilizers with pending DOE/IRS LCA review who have not received the approval letter).
- Code: `engine/src/federal/8933-schedule-f/resolveInfo.ts:18`
- Note from the check: Verified in engine/src/federal/8933-schedule-f/resolveInfo.ts:13-22, copies.ts:137, 8933/cells.ts:67-71, and 8933/copies.ts:170: Schedule F files unconditionally whenever any carbon_oxide.utilization.* fact exists despite Part I line 10's bar ('Don't file this schedule if you haven't received the approval letter'), empty lca.approvalReceived ('') renders literal 'undefined/undefined/' on Part II line 4 via usDate, and Form 8933 claimantCopy still checks Part II line 1. Complements 8933-schedule-f-F14 (Form 8933 credit-allowance gate).

**8933-schedule-f-F8** (high confidence). Part III, line 8 checks self-supply and suppresses lines 9-10 without verifying supplier EIN matches your EIN.

- Text, `irs-8933-schf-face-2025::sec::face-part-iii::b01`: "8 Check here if you were one of the suppliers. Don't check unless the EIN of the supplier of the qualified carbon oxide is the same as your EIN. If the EINs aren't the same, there must be a binding written contract between the entities"
- Text, `cfr-26-2025::sec::s1.45q-1::h-2`: "a taxpayer is not required to physically carry out the capture and disposal, injection, or utilization of qualified carbon oxide to claim the section 45Q credit if the taxpayer contractually ensures in a binding written contract"
- Engine: copies.ts:148,166-168 checks 2.part3.8_you_were_a_supplier and suppresses lines 9 and 10 solely from certification.ownerWasSupplier without comparing certification.supplier.ein (line 5) to value.owner.tin (line 3). When ownerWasSupplier is true but the two EINs differ, line 8 is still checked and lines 9-10 are blanked with no error or unsupported guard.
- Effect: no dollars directly on Schedule F, though checking line 8 with mismatched EINs violates the form's explicit prohibition and suppresses the required binding-written-contract disclosure on lines 9-10.
- Who meets this: Rare (only when a taxpayer sets ownerWasSupplier: true while owner.tin and supplier.ein differ, such as related entities or a disregarded entity with a separate EIN).
- Code: `engine/src/federal/8933-schedule-f/copies.ts:148`
- Note from the check: Verified in engine/src/federal/8933-schedule-f/copies.ts:148,161,163,166-168: Part III line 8 (8_you_were_a_supplier) and suppression of lines 9-10 read certification.ownerWasSupplier without verifying that certification.supplier.ein (line 5) matches value.owner.tin (line 3), violating the face's explicit prohibition against checking line 8 when the EINs differ.

**8933-schedule-f-F9** (high confidence). Part III, line 9 omits missing-input guard when bindingContract is absent and certifies Part III tons even when answered No.

- Text, `irs-8933-schf-face-2025::sec::face-part-iii::b01`: "9 Unless line 8 is checked, do you attest that a binding written contract between you and the supplier exists that ensures that you will utilize its qualified carbon oxide in the manner required under section 45Q(f)(5) and the underlying regulations? Yes No"
- Text, `irs-8933-schf-face-2025::sec::face-part-iii::b01`: "8 Check here if you were one of the suppliers. Don't check unless the EIN of the supplier of the qualified carbon oxide is the same as your EIN. If the EINs aren't the same, there must be a binding written contract between the entities"
- Text, `usc-26-2025::sec::s45q::f-3-A`: "physically or contractually ensures the capture and disposal, utilization, or use as a tertiary injectant of such qualified carbon oxide."
- Text, `cfr-26-2025::sec::s1.45q-1::h-2-i`: "A written contract is binding only if it is enforceable under State law against both the taxpayer and the party that physically carries out the capture, disposal, injection, or utilization of the qualified carbon oxide"
- Engine: In copies.ts:148,167-169, when certification.ownerWasSupplier is false, bindingContract is optional: omitting it leaves both Yes and No on line 9 blank without setting waiting/missingInputs (unlike Part I line 11), and setting bindingContract.attested to false checks No on line 9, still prints bindingContract.date on line 10, and populates Part III lines 11-13 with no unsupported guard despite the statutory and regulatory binding-written-contract requirement.
- Effect: no dollars directly on Schedule F; on Form 8933, claiming credit for third-party utilization without a binding written contract under IRC § 45Q(f)(3)(A) and 26 CFR § 1.45Q-1(h)(2) yields $0 allowable credit instead of $170,000 base credit on 10,000 MT at $17/MT.
- Who meets this: Rare (third-party utilizers who omit bindingContract or lack a qualifying binding written contract).
- Code: `engine/src/federal/8933-schedule-f/copies.ts:167`
- Note from the check: Verified in engine/src/federal/8933-schedule-f/copies.ts:148,167-169 and carbonOxideCertifications.ts:147: when ownerWasSupplier is false, bindingContract is optional so omitting it leaves lines 9-10 blank with waiting: false (no missingInputs), and setting bindingContract.attested to false checks No on line 9, still prints usDate(contract.date) on line 10 (printing 'undefined/undefined/' if date is ''), and certifies Part III lines 11-13 with no unsupported guard despite IRC § 45Q(f)(3)(A) and 26 CFR § 1.45Q-1(h)(2).

**8933-schedule-f-F11** (high confidence). Part III, lines 11–13 do not reconcile with Part I, line 8.

- Text, `irs-8933-schf-face-2025::sec::face-part-iii::b02`: "11 Metric tons of qualified carbon oxide received from the supplier during the year and used in the process indicated on line 6 (metric tons should agree with the figure reported on Part I, line 8)"
- Text, `irs-8933-schf-face-2025::sec::face-part-iii::b02`: "12 Metric tons of the supplier's qualified carbon oxide, expressed as carbon dioxide equivalent, utilized in your facility and determined by an LCA (metric tons should agree with the figure reported on Part I, line 8)"
- Text, `irs-8933-schf-face-2025::sec::face-part-iii::b02`: "13 Metric tons of the supplier's nonqualified carbon oxide, expressed as carbon dioxide equivalent, utilized in your facility and determined by an LCA (metric tons should be part of the figure on Part I, line 8)"
- Engine: copies.ts:154-156 prints the taxpayer's stated certification.qualifiedReceived, qualifiedUtilized, and nonqualifiedUtilized verbatim onto Part III lines 11–13 without deriving them from, comparing them to, or guarding mismatches against Part I, line 8 (confirmed in QUESTIONS.md:15).
- Effect: no dollars on Schedule F itself (Part III lines 11–13 can silently contradict Part I line 8 totals; e.g., Part I line 8 showing 8,000 MT qualified utilized while Part III line 12 certifies 10,000 MT creates a 2,000 MT discrepancy worth $34,000 at $17/MT on the supplier's or claimant's Form 8933).
- Who meets this: common for any utilizer entering Part I line 8 and Part III lines 11–13 separately
- Code: `engine/src/federal/8933-schedule-f/copies.ts:154`
- Note from the check: Verified in engine/src/federal/8933-schedule-f/copies.ts:154-156 and QUESTIONS.md:15: Part III lines 11-13 print stated qualifiedReceived, qualifiedUtilized, and nonqualifiedUtilized verbatim without deriving from, reconciling against, or guarding mismatches with Part I line 8 on the same facility fact, despite the form face requiring agreement with Part I line 8.

**8933-schedule-f-F12** (high confidence). Utilized qualified carbon oxide on Part III, line 12 (and Part I, line 8) is not capped at received or captured tons.

- Text, `irs-8933-inst-2025::sec::specific-instructions::b02`: "The amount of qualified carbon oxide utilized by you for purposes of the credit can't exceed the amount of qualified carbon oxide measured at the source of capture."
- Text, `cfr-26-2025::sec::s1.45q-4::b`: "(2) Limitation. The amount determined under paragraph (b)(1) of this section cannot exceed the amount of qualified carbon oxide measured at the source of capture."
- Engine: copies.ts:154-155 prints certification.qualifiedUtilized verbatim on Part III line 12 without capping or guarding when it exceeds certification.qualifiedReceived (line 11) or the amount measured at the source of capture; supplierGrid.ts:66-71 similarly prints utilized tons without capping at delivered tons, and 8933/lines.ts:80-98 does not cap utilized tons at measured capture tons.
- Effect: A utilizer receiving 10,000 MT of qualified carbon oxide measured at capture and reporting 12,000 MT CO2-e utilized per LCA has 12,000 MT certified on line 12 instead of capping at 10,000 MT; at $17/MT (post-2022 utilization base rate), that overstates the section 45Q credit by $34,000 ($170,000 with the 5x PWA multiplier).
- Who meets this: common whenever an LCA yields CO2-e displacement exceeding captured/received metric tons
- Code: `engine/src/federal/8933-schedule-f/copies.ts:155`
- Note from the check: Verified in engine/src/federal/8933-schedule-f/copies.ts:154-155, 8933/supplierGrid.ts:66-71, and carbonOxideCertifications.ts:136-188: neither Part III line 12 nor Part I line 8 caps or guards utilized qualified metric tons against received/delivered tons or source-of-capture volume as required by 26 CFR § 1.45Q-4(b)(2) and Form 8933 instructions. Note that 8933/lines.ts:65-66,88-89 clamps Form 8933 line 3g displacementFactor to [0, 1] (preventing line 3h > line 3f), but neither Schedule F nor Form 8933 caps utilized tons at tons measured at the source of capture. Supersedes duplicate 8933-schedule-f-F3.

**8933-schedule-f-F13** (high confidence). Part III, line 14 checks supplier-election attestation for invalid subcontractor or zero-ton Schedule E and ignores per-facility matching.

- Text, `irs-8933-schf-face-2025::sec::face-part-iii::b02`: "14 Check here if you attest that the supplier of qualified carbon oxide elected to allow you to claim some or all of the carbon oxide sequestration credit attributable to their qualified carbon oxide. Attach Schedule E (Form 8933)"
- Text, `irs-8933-inst-2025::sec::section-45q-f-3-b-election::b02`: "A new section 45Q(f)(3)(B) election must be made annually. You make a section 45Q(f)(3)(B) election by filing a Schedule E (Form 8933), no later than the time prescribed by law (including extensions) for filing your federal income tax return or Form 1065"
- Text, `usc-26-2025::sec::s45q::f-3-B`: "the credit under this section— (i) shall be allowable to the person that disposes of the qualified carbon oxide, utilizes the qualified carbon oxide, or uses the qualified carbon oxide as a tertiary injectant, and (ii) shall not be allowable to the person described in subparagraph (A)."
- Engine: 8933/election.ts:193-200 (supplierElectedToYou) sets Part III line 14 to true whenever any received Schedule E has electingTaxpayer.tin === supplierEin and path === 'utilization'. Unlike electionFigures (election.ts:146) and tonsAllowedToOthers (election.ts:177), it does not require claimantNotSubcontractor === true or tonsAllowed > 0, and it matches solely by supplier EIN without distinguishing separate capture facilities of the same supplier.
- Effect: no dollars on Schedule F itself (erroneously checks the line 14 election attestation when a received Schedule E is invalid under line 11 subcontractor rules, allows 0 metric tons, or covers a different capture facility of the same supplier).
- Who meets this: rare (only with an invalid/zero-ton received Schedule E or a multi-facility supplier electing for only one facility)
- Code: `engine/src/federal/8933/election.ts:193`
- Note from the check: Verified in engine/src/federal/8933/election.ts:193-200 vs. 146,177: supplierElectedToYou checks Schedule F Part III line 14 whenever any received Schedule E matches electingTaxpayer.tin === supplierEin and path === 'utilization', without checking claimantNotSubcontractor === true, tonsAllowed > 0, or capture-facility identity.

**8933-schedule-f-F14** (high confidence). No verification of prior IRS LCA approval or complete Schedule F certifications before allowing utilization credit and checking Form 8933 Part II line 1.

- Text, `irs-8933-inst-2025::sec::operator-s-continued-certification::b06`: "Caution: You must receive approval of your LCA prior to claiming the section 45Q utilization credit on any federal income tax return."
- Text, `cfr-26-2025::sec::s1.45q-4::c-6`: "The taxpayer must receive approval of its LCA prior to claiming the section 45Q credits for such taxable year on any federal income tax return."
- Text, `irs-8933-inst-2025::sec::reporting-based-on-csa-ansi-iso-27916-19::b03`: "The credit will be allowed only for a tax year for which complete documentation and certification have been timely submitted. Certifications for each tax year must be submitted by the due date of your federal income tax return or Form 1065 on which the credit is claimed, including extensions."
- Text, `cfr-26-2025::sec::s1.45q-3::e`: "No section 45Q credit is allowed for any taxable year for which the taxpayer (including credit claimants) has failed to timely submit complete documentation and certification that is required by this regulation or Form 8933."
- Engine: 8933/copies.ts:170 unconditionally sets Form 8933 Part II line 1 ('1_lca_approved_by_irs') to true whenever any carbon_oxide.utilization.* fact exists, without checking lca.approvalReceived (8933-schedule-f/copies.ts:137 prints it verbatim without validation). Schedule F also imposes no disallowance or guard when attestsLca is false (copies.ts:115), verifiedMinimumCapture is false (copies.ts:105-120), or bindingContract is false/missing (copies.ts:148,167), and Form 8933 (8933/copies.ts:99-114, 8933/partIII.ts:224) computes the full utilization credit even if Schedule F is missing or incomplete.
- Effect: A utilizer claiming a section 45Q credit on 10,000 MT at $17/MT ($170,000) without IRS LCA approval or with incomplete Schedule F certifications (e.g., attestsLca: false or no Schedule F filed) receives $170,000 on Form 8933 instead of $0 (or unsupported).
- Who meets this: common for any utilization credit claimant whose LCA approval is missing/pending or whose Schedule F certifications are incomplete
- Code: `engine/src/federal/8933/copies.ts:170`
- Note from the check: Verified in engine/src/federal/8933/copies.ts:99-114,170, 8933/partI.ts:184, 8933/partIII.ts:224, and 8933-schedule-f/copies.ts:105-120,137,148-157: Form 8933 computes full utilization credits (Part III line 3 on facility copies and line 7 on claimant copies) and checks Part II line 1 (1_lca_approved_by_irs) without requiring a Schedule F to exist or verifying prior IRS LCA approval or complete Schedule F certifications (attestsLca, verifiedMinimumCapture, bindingContract, 5c(1)/5c(2)), contrary to 26 CFR §§ 1.45Q-4(c)(6) and 1.45Q-3(e). Subsumes 8933-schedule-f-F4; complements 8933-schedule-f-F5.

## Class 2: two texts disagree and the engine follows one

**8933-schedule-f-F15** (high confidence). Form 8933 instructions omit utilization-site details and corresponding metric tons required by 26 CFR § 1.45Q-1(h)(3)(iv)–(v) for a section 45Q(f)(3)(B) election.

- Text, `irs-8933-inst-2025::sec::section-45q-f-3-b-election::b04`: "3. The name, address, and taxpayer identification number of each credit claimant, and the location and EPA e-GGRT ID number(s) (if available) of each secure geological storage facility where the qualified carbon oxide is disposed of or injected;"
- Text, `irs-8933-inst-2025::sec::section-45q-f-3-b-election::b05`: "• The location and EPA e-GGRT ID number(s) (if available) of each secure geological storage facility where the qualified carbon oxide is disposed of or injected;"
- Text, `cfr-26-2025::sec::s1.45q-1::h-3-iv-B`: "(B) The full amount of credit attributable to the taxpayer prior to the election and the corresponding metric tons of qualified carbon oxide;"
- Text, `cfr-26-2025::sec::s1.45q-1::h-3-iv-C`: "and the name and location and e-GGRT ID number(s) (if available) of: (i) Each secure geological storage site where the qualified carbon oxide is disposed of or injected, or (ii) Each site where the qualified carbon oxide is utilized;"
- Text, `cfr-26-2025::sec::s1.45q-1::h-3-v-D`: "(D) The name and location and e-GGRT ID number(s) (if available) of: (i) Each secure geological storage site where the qualified carbon oxide is disposed of or injected, or (ii) Each site where the qualified carbon oxide is utilized."
- Text, `cfr-26-2025::sec::s1.45q-1::h-3-vi`: "the failure of an electing taxpayer or a credit claimant to satisfy the requirements in paragraph (h)(3)(iv) or (v) in a taxable year will result in the inability to claim the credit with respect to any qualified carbon oxide that is disposed of, injected, or utilized"
- Engine: The engine follows the Form 8933 instructions and Schedule E face rather than 26 CFR § 1.45Q-1(h)(3)(iv)-(v): 8933-schedule-e/copies.ts:78 suppresses site fields whenever path === 'utilization' (const site = value.path === 'utilization' ? undefined : value.disposalSite), Schedule E does not capture utilization-site name/location/e-GGRT ID or the electing taxpayer's full pre-election credit and corresponding metric tons, and Schedule F has no utilization-site e-GGRT ID field while checking Part III line 14 via supplierElectedToYou (8933/election.ts:193).
- Effect: Following the instructions (as the engine does), a utilizer claiming an elected credit on 10,000 MT at $17/MT receives $170,000; under 26 CFR § 1.45Q-1(h)(3)(vi), failing to report the utilization site's name, location, and e-GGRT ID (if available) or the electing taxpayer's corresponding pre-election metric tons disallows the credit ($0 instead of $170,000).
- Who meets this: common for every utilization credit claimant under a section 45Q(f)(3)(B) election
- Code: `engine/src/federal/8933-schedule-e/copies.ts:78`
- Note from the check: Verified in engine/src/federal/8933-schedule-e/copies.ts:78, Form 8933 instructions (section-45q-f-3-b-election::b04, b05), and 26 CFR § 1.45Q-1(h)(3)(iv)-(vi): genuine conflict where Form 8933 instructions and Schedule E omit utilization-site name, location, and e-GGRT ID (and the electing taxpayer's corresponding pre-election metric tons) required by regulation on pain of credit disallowance, and the engine follows the instructions by suppressing site fields when path === 'utilization'.

## Class 3: a text is unclear, in error, or not in the library

**8933-schedule-f-F6** (high confidence). Part I, line 11 retains pre-IRA 25,000-MT form-face cutoff that does not align with post-IRA IRC § 45Q(d)(2) thresholds.

- Text, `irs-8933-schf-face-2025::sec::face-part-i-2::b03`: "11 If the total for column (h) is less than 25,000 metric tons, have you verified with the supplier that its facility meets the minimum capture requirements? Yes No"
- Text, `usc-26-2025::sec::s45q::d`: "(A) in the case of a direct air capture facility, captures not less than 1,000 metric tons of qualified carbon oxide during the taxable year, (B) in the case of an electricity generating facility— (i) captures not less than 18,750 metric tons"
- Text, `cfr-26-2025::sec::s1.45q-2::g-1`: "at least 25,000 metric tons of qualified carbon oxide during the taxable year which is utilized in a manner consistent with section 45Q(f)(5) and § 1.45Q-4"
- Engine: copies.ts:48,105-129 follows the 2025 form face literally with MINIMUM_CAPTURE_TONS = 25_000, requiring verifiedMinimumCapture below 25,000 MT and forcing line 11 blank at 25,000 MT or more. Because the form face retains the pre-IRA 25,000-MT threshold from outdated 26 CFR § 1.45Q-2(g)(1)(i) without clarifying post-IRA IRC § 45Q(d)(2) thresholds (1,000 MT DAC; 18,750 MT + 75% design capacity electricity generating; 12,500 MT other) or pre-IRA 100,000/500,000 MT thresholds, line 11 is unclear on which standard applies and asks no verification above 25,000 MT even when a facility may fail the 75% design-capacity or pre-IRA threshold.
- Effect: no dollars directly on Schedule F (line 11 is an informational verification question).
- Who meets this: Common among Schedule F filers (applies to every utilization facility based on column (h) tons).
- Code: `engine/src/federal/8933-schedule-f/copies.ts:48`
- Note from the check: Verified in engine/src/federal/8933-schedule-f/copies.ts:48,105-129 and texts: Schedule F face Part I line 11 retains the pre-IRA 25,000-MT cutoff from outdated 26 CFR § 1.45Q-2(g)(1)(i) without clarifying post-IRA IRC § 45Q(d)(2) thresholds (1,000 MT DAC; 18,750 MT + 75% design capacity electricity generating; 12,500 MT other) or pre-IRA 100,000/500,000 MT thresholds.

**8933-schedule-f-F7** (high confidence). Part II, line 6 offers June 2020 NPRM even though TD 9944 is mandatory for 2025; engine prints any string verbatim.

- Text, `irs-8933-schf-face-2025::sec::face-part-ii::b01`: "6 State if you're applying the Treasury Decision 9944 (TD) or the June 2020 Notice of Proposed Rulemaking (NPRM)"
- Text, `cfr-26-2025::sec::s1.45q-4::e`: "This section applies to taxable years beginning on or after January 13, 2021. Taxpayers may choose to apply this section for taxable years beginning on or after January 1, 2018"
- Engine: copies.ts:138 copies value.lca.rulesApplied (an unrestricted string in carbonOxideCertifications.ts:182) verbatim to 2.part2.6_td_or_nprm_applied. Under 26 CFR § 1.45Q-4(e), TD 9944 is mandatory for all tax years beginning on or after January 13, 2021 (including tax year 2025), so the continuous-use form face is unclear in still presenting the June 2020 NPRM as an option, and the engine does not restrict line 6 to TD 9944 or guard an NPRM answer.
- Effect: no dollars directly on Schedule F, though a 2025 filer entering June 2020 NPRM would state superseded proposed rules unavailable under 26 CFR § 1.45Q-4(e).
- Who meets this: Common among Schedule F filers (Part II, line 6 appears on every Schedule F).
- Code: `engine/src/federal/8933-schedule-f/copies.ts:138`
- Note from the check: Verified in engine/src/federal/8933-schedule-f/copies.ts:138, carbonOxideCertifications.ts:182, and 26 CFR § 1.45Q-4(e): continuous-use Schedule F face Part II line 6 still presents the June 2020 NPRM as an option even though TD 9944 is mandatory for all tax years beginning on or after January 13, 2021 (including 2025), and the engine copies any rulesApplied string verbatim without guarding NPRM.

**8933-schedule-f-F16** (high confidence). Schedule F face Part III, line 11 contains an erroneous cross-reference ('process indicated on line 6').

- Text, `irs-8933-schf-face-2025::sec::face-part-iii::b02`: "11 Metric tons of qualified carbon oxide received from the supplier during the year and used in the process indicated on line 6 (metric tons should agree with the figure reported on Part I, line 8)"
- Engine: Part III, line 6 is 'Name and location of carbon oxide capture facility' (and Part I, line 6 is the supplier table), whereas the utilization process is described on Part I, line 5. copies.ts:154 prints certification.qualifiedReceived directly onto Part III line 11 without relying on the broken cross-reference.
- Effect: no dollars
- Who meets this: common (printed on every Schedule F)
- Code: `engine/src/federal/8933-schedule-f/copies.ts:154`
- Note from the check: Verified in irs-8933-schf-face-2025::sec::face-part-iii::b02 and engine/src/federal/8933-schedule-f/types.ts:287,299: Part III line 11 erroneously cross-references 'the process indicated on line 6' (Part III line 6 is capture facility name/location and Part I line 6 is the supplier table; the utilization process is Part I line 5).

**8933-schedule-f-F17** (high confidence). 26 CFR § 1.45Q-1(h)(2)(v) contains a wrong cross-reference ('§ 1.45-2(j)') and differs from Schedule F instructions on signed Form 8933 vs. Schedule F copy delivery.

- Text, `cfr-26-2025::sec::s1.45q-1::h-2-v`: "The existence of each contract and the parties involved must be reported to the IRS annually. Each party to a contract must complete a signed Form 8933 (as defined in § 1.45-2(j)) and provide information required by the instructions to Form 8933."
- Text, `cfr-26-2025::sec::s1.45q-1::h-2-v`: "The party that contracts with the taxpayer claiming the credit must also provide that taxpayer with a signed Form 8933 in accordance with the instructions to Form 8933."
- Text, `irs-8933-inst-2025::sec::schedule-f-utilization-certification::b01`: "Provide a copy of your Schedule F (Form 8933) to each supplier that supplied qualified captured carbon oxide to inform the suppliers of the amount of their qualified carbon oxide that was utilized."
- Engine: 26 CFR § 1.45Q-1(h)(2)(v) erroneously cites '§ 1.45-2(j)' instead of '§ 1.45Q-2(j)', and refers to providing a 'signed Form 8933' to the contracting credit claimant while the Schedule F instructions call for providing 'a copy of your Schedule F (Form 8933)' to each supplier. The engine triggers Form 8933 (8933/resolveInfo.ts:30) and Schedule F (8933-schedule-f/resolveInfo.ts:13) for every utilization facility fact; delivering signed copies to third parties is outside engine scope.
- Effect: no dollars
- Who meets this: rare (textual cross-reference error in regulation)
- Code: `engine/src/federal/8933-schedule-f/resolveInfo.ts:13`
- Note from the check: Verified in cfr-26-2025::sec::s1.45q-1::h-2-v and irs-8933-inst-2025::sec::schedule-f-utilization-certification::b01: regulation erroneously cites nonexistent '§ 1.45-2(j)' instead of '§ 1.45Q-2(j)' and refers to providing a 'signed Form 8933' to the contracting claimant whereas Schedule F instructions direct giving a copy of Schedule F to each supplier.

**8933-schedule-f-F18** (high confidence). 26 CFR § 1.45Q-4(b)(1) contains an erroneous cross-reference ('§ 1.45Q-1(b) (ii)').

- Text, `cfr-26-2025::sec::s1.45q-4::b`: "For purposes of § 1.45Q-1(b) (ii) and (c)(2)(ii), the amount of qualified carbon oxide utilized by the taxpayer is equal to the metric tons of qualified carbon oxide which the taxpayer demonstrates, based upon an analysis of lifecycle greenhouse gas emissions (LCA), were—"
- Engine: 26 CFR § 1.45Q-4(b)(1) erroneously cites '§ 1.45Q-1(b) (ii)' instead of '§ 1.45Q-1(b)(1)(ii)' (there is no § 1.45Q-1(b)(ii)). The engine does not perform an LCA calculation and instead copies the taxpayer's stated LCA-determined utilized metric tons onto Part I line 8 (supplierGrid.ts:69) and Part III line 12 (copies.ts:155).
- Effect: no dollars
- Who meets this: rare (textual cross-reference error in regulation)
- Code: `engine/src/federal/8933-schedule-f/copies.ts:155`
- Note from the check: Verified in cfr-26-2025::sec::s1.45q-4::b: 26 CFR § 1.45Q-4(b)(1) erroneously cites '§ 1.45Q-1(b) (ii)' instead of '§ 1.45Q-1(b)(1)(ii)'.

**8933-schedule-f-F19** (high confidence). 3-year LCA approval period (Notice 2024-60) is absent from the law library and unchecked by the engine.

- Text, `irs-8933-inst-2025::sec::operator-s-continued-certification::b06`: "You may treat an approved LCA as approved for the tax year for which the LCA report was submitted and the following 2 tax years (3-year approval period). You must submit a new LCA approval request to the IRS and the DOE after 3 years. See Notice 2024-60."
- Engine: Neither IRC § 45Q(f)(5) nor 26 CFR § 1.45Q-4 specifies an approval duration, and Notice 2024-60 is not in the statute/CFR library. The engine's lcaCells (copies.ts:132-140) prints lca.submitted and lca.approvalReceived verbatim on Part II lines 2 and 4 without checking whether the 3-year approval period has expired (nor does the fact schema record the tax year for which the LCA was originally submitted), and 8933/copies.ts:170 still marks Form 8933 Part II line 1 true.
- Effect: A utilizer relying on an LCA approved for tax year 2021 (expired after 2023) on 10,000 MT at $17/MT still passes Schedule F and claims $170,000 on Form 8933 instead of $0 until reapproved.
- Who meets this: common for multi-year utilization facilities past their initial 3-year LCA approval window
- Code: `engine/src/federal/8933-schedule-f/copies.ts:132`
- Note from the check: Verified in engine/src/federal/8933-schedule-f/copies.ts:132-140, carbonOxideCertifications.ts:177-183, and irs-8933-inst-2025::sec::operator-s-continued-certification::b06: the 3-year LCA approval period and reapproval requirement rests on sub-regulatory Notice 2024-60 (absent from the statute/CFR library), and the engine prints lca.submitted and lca.approvalReceived verbatim without recording the original submission tax year or checking 3-year expiration.

**8933-schedule-f-F20** (high confidence). Schedule F instructions lead-in omits subchapter K opt-out joint ventures before cross-referencing Schedule B heading.

- Text, `irs-8933-inst-2025::sec::schedule-f-utilization-certification::b01`: "If one or more of the owners is a partnership or an S corporation, see Owner is a partnership, an S corporation, or a joint venture that has elected out of subchapter K of the Code, earlier."
- Text, `irs-8933-inst-2025::sec::schedule-b-disposal-operator-certification::b01`: "If one or more of the owners is part of a joint venture that has elected out of subchapter K of the Code, provide information about all such owners."
- Engine: The Schedule F lead-in mentions only partnerships and S corporations before referring to the Schedule B heading that also covers subchapter K opt-out joint ventures under IRC § 761(a). facilityCells (copies.ts:60-69) prints pre-resolved entries from value.owners with no entity-type or § 761(a) opt-out input, so it does not enforce either reading.
- Effect: no dollars
- Who meets this: rare (only when a utilization facility owner is part of a section 761(a) joint venture)
- Code: `engine/src/federal/8933-schedule-f/copies.ts:60`
- Note from the check: Verified in irs-8933-inst-2025::sec::schedule-f-utilization-certification::b01 and schedule-b-disposal-operator-certification::b01: the Schedule F lead-in conditional clause mentions only partnerships and S corporations before cross-referencing the Schedule B heading that also covers IRC § 761(a) subchapter K opt-out joint ventures (which require listing all co-owners rather than the entity).

## Class 4: a possible loophole

**8933-schedule-f-F1** (medium confidence). Part I, line 5 permits zero utilization categories checked with no guard.

- Text, `irs-8933-schf-face-2025::sec::face-part-i::b01`: "5 Provide information about utilization of qualified carbon oxide at this facility below. Check all that apply. Describe in more detail how the qualified carbon oxide is utilized."
- Text, `usc-26-2025::sec::s45q::f-5-A`: "(i) the fixation of such qualified carbon oxide through photosynthesis or chemosynthesis, such as through the growing of algae or bacteria"
- Engine: copies.ts:76-81 sets lines 5a, 5b, and 5c to true when their optional fields in value.uses (carbonOxideCertifications.ts:163-167) are defined and false otherwise, allowing uses: {} (none of 5a, 5b, or 5c checked) without marking the schedule waiting or Part I line 8 / Part III lines 11-13 unsupported.
- Effect: no dollars directly on Schedule F, though a facility with no qualifying IRC § 45Q(f)(5)(A) utilization method checked still emits a completed Schedule F certification.
- Who meets this: Rare (only if a fact omits all three optional keys of value.uses).
- Code: `engine/src/federal/8933-schedule-f/copies.ts:76`
- Note from the check: Verified in engine/src/federal/8933-schedule-f/copies.ts:70-84 and engine/src/facts/kinds/carbonOxideCertifications.ts:163-167: all three properties of value.uses (fixation, chemicalConversion, otherCommercial) are optional, so uses: {} sets lines 5a, 5b, and 5c all to false and emits a completed Schedule F certification with zero qualifying IRC § 45Q(f)(5)(A) utilization categories and no waiting or unsupported guard.

## Candidates the check rejected

- **8933-schedule-f-F3**: Part I, line 8 does not enforce or guard the cap limiting utilized tons to source-of-capture volume. Rejected: Duplicate of 8933-schedule-f-F12 across merged chunks: both cite 26 CFR § 1.45Q-4(b)(2) for failing to cap utilized metric tons at source-of-capture / delivered volume; F12 covers both Part III line 12 (copies.ts:154-155) and Part I line 8 (supplierGrid.ts:66-71) and cites both the regulation and the Form 8933 instructions.
- **8933-schedule-f-F4**: Unchecked Part I, line 9 (attestsLca: false) still certifies Schedule F metric tons and checks Form 8933 Part II line 1. Rejected: Subsumed by 8933-schedule-f-F14 across merged chunks: F14 (Class 1) explicitly captures both attestsLca: false (copies.ts:115) passing Schedule F unguarded and 8933/copies.ts:170 still checking Form 8933 Part II line 1, together with Form 8933 allowing the full utilization credit without complete Schedule F certifications under 26 CFR §§ 1.45Q-3(e) and 1.45Q-4(c)(6).
- **8933-schedule-f-F10**: Part III, line 10 prints a contract date even when line 9 is No and omits missing-input guard when bindingContract is absent. Rejected: Duplicate of 8933-schedule-f-F9 across merged chunks: both target copies.ts:148,167-168 for omitting a missingInputs guard when bindingContract is absent and printing bindingContract.date on line 10 when attested is false (and empty-string usDate('') -> 'undefined/undefined/' is the same cells.ts:67-71 defect captured in 8933-schedule-f-F5 and noted on F9).
