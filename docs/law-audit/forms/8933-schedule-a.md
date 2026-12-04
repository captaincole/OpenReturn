# Form 8933-SCHEDULE-A — Law Audit Findings

Back to [findings index](../findings.md) | [tracking](../tracking.md)

- **Form folder:** `8933-schedule-a`
- **Audit date:** 2026-12-03
- **Kept findings:** 7 Class 1 / 0 Class 2 / 6 Class 3 / 0 Class 4 (13 total)
- **Worked examples in the instructions:** 0

## Class 1: the texts agree and the engine does something else or less

**8933-schedule-a-F1** (high confidence). Line 6 omits missing-input guard when qualified tons > 0 and prints when qualified tons = 0.

- Text, `irs-8933-scha-face-2025::sec::face-part-ii::b01`: "6 Name and location (county and state) of facility (if supplier supplied any qualified carbon oxide)"
- Text, `cfr-26-2025::sec::s1.45q-1::h-1-iii`: "The taxpayer must provide the name and location of the qualified facilities at which the qualified carbon oxide was captured."
- Text, `cfr-26-2025::sec::s1.45q-1::h-3-v-C`: "(C) The name and location and e-GGRT ID number(s) (if available) of each qualified facility where qualified carbon oxide was captured;"
- Text, `cfr-26-2025::sec::s1.45q-1::h-3-vi`: "the failure of an electing taxpayer or a credit claimant to satisfy the requirements in paragraph (h)(3)(iv) or (v) in a taxable year will result in the inability to claim the credit with respect to any qualified carbon oxide that is disposed of, injected, or utilized"
- Engine: Copies value.supplier.facilityNameAndLocation directly to line 6 without checking value.qualifiedReceived. Because facilityNameAndLocation is optional (carbonOxideCertifications.ts:53) and waiting is hardcoded false (copies.ts:63), omitting it when qualifiedReceived > 0 leaves line 6 silently blank without flagging a missing input (even though Schedule A line 6 is the only line on a credit claimant's return that reports the capture facility's name). Conversely, if qualifiedReceived is 0 and facilityNameAndLocation is populated, line 6 prints it despite the form's '(if supplier supplied any qualified carbon oxide)' condition.
- Effect: A credit claimant disposing of 1,000 metric tons at $17/ton under a section 45Q(f)(3)(B) election who omits supplier.facilityNameAndLocation files Schedule A with line 6 blank (and Schedule E line 4 lacks facility name), risking disallowance of the $17,000 credit under 26 CFR § 1.45Q-1(h)(3)(vi); printing line 6 when qualifiedReceived is 0 has no dollars.
- Who meets this: common
- Code: `engine/src/federal/8933-schedule-a/copies.ts:30`
- Note from the check: Verified in engine/src/facts/kinds/carbonOxideCertifications.ts:53 and engine/src/federal/8933-schedule-a/copies.ts:30,63: supplier.facilityNameAndLocation is optional and copied unconditionally with waiting hardcoded false. Omitting it when qualifiedReceived > 0 leaves line 6 silently blank with no missing-input guard (even though Schedule A line 6 is the sole field reporting capture facility name on a credit claimant's return, as Schedule E line 4 holds location only and claimant Form 8933 omits Part I), risking credit disallowance under 26 CFR § 1.45Q-1(h)(1)(iii), (h)(3)(v)(C), and (h)(3)(vi); conversely, setting it when qualifiedReceived === 0 prints line 6 contrary to the form-face condition.

**8933-schedule-a-F2** (high confidence). Line 8 does not check that supplier EIN equals owner EIN before checking box and suppressing lines 9–10.

- Text, `irs-8933-scha-face-2025::sec::face-part-ii::b01`: "8 Check here if you were one of the suppliers. Don't check unless the EIN of the supplier of the qualified carbon oxide is the same as the EIN of the entity that's an owner of the geological disposal site."
- Text, `irs-8933-scha-face-2025::sec::face-part-ii::b01`: "If the EINs aren't the same, there must be a binding written contract between the entities"
- Engine: Reads value.ownerWasSupplier directly onto line 8 without comparing value.owner.tin (line 2) against value.supplier.ein (line 5), even though a comment on CarbonOxideStorageOwnerFactValue.ownerWasSupplier (carbonOxideCertifications.ts:56) states 'Line 8: the supplier's EIN is the owner's.' When ownerWasSupplier is true but owner.tin differs from supplier.ein, the engine checks line 8 and forces lines 9 and 10 blank (copies.ts:23), suppressing required contract reporting.
- Effect: no dollars on Schedule A itself; suppresses required contract reporting on lines 9–10 when owner and supplier EINs differ, which under 26 CFR § 1.45Q-1(h)(2)(v) can forfeit the credit under that contract.
- Who meets this: rare
- Code: `engine/src/federal/8933-schedule-a/copies.ts:32`
- Note from the check: Verified in engine/src/facts/kinds/carbonOxideCertifications.ts:56-57 and engine/src/federal/8933-schedule-a/copies.ts:23,32: despite the schema comment 'Line 8: the supplier's EIN is the owner's,' copies.ts reads value.ownerWasSupplier directly onto line 8 and uses it to force contract = undefined (suppressing lines 9-10) without comparing required value.owner.tin (line 2) against required value.supplier.ein (line 5).

**8933-schedule-a-F3** (high confidence). Lines 9–10 allow omitting binding contract when line 8 is unchecked, and answering No does not guard or disallow Form 8933 credits.

- Text, `irs-8933-scha-face-2025::sec::face-part-ii::b01`: "If the EINs aren't the same, there must be a binding written contract between the entities"
- Text, `irs-8933-scha-face-2025::sec::face-part-ii::b01`: "9 Unless line 8 is checked, do you attest that a binding written contract between you and the supplier exists that ensures that you will securely store the qualified carbon oxide in the manner required under section 45Q and the underlying regulations? Yes No"
- Text, `usc-26-2025::sec::s45q::f-3-A`: "the person that owns the carbon capture equipment and physically or contractually ensures the capture and disposal, utilization, or use as a tertiary injectant of such qualified carbon oxide."
- Text, `cfr-26-2025::sec::s1.45q-1::h-2-v`: "The existence of each contract and the parties involved must be reported to the IRS annually."
- Engine: When ownerWasSupplier is false, bindingContract is optional (carbonOxideCertifications.ts:59), leaving both line 9 boxes and line 10 silently blank with waiting: false (copies.ts:63) if omitted. When bindingContract.attested is false (line 9 = No), neither Schedule A nor Form 8933 (8933/copies.ts) produces an unsupported gap or disallows any elected credit on Form 8933 line 7 from that supplier.
- Effect: A disposal site owner with a different EIN from the supplier who receives a Schedule E for 1,000 metric tons at $17/ton and answers No on Schedule A line 9 (no binding written contract) still claims $17,000 on Form 8933 line 7 instead of $0 (or an unsupported gap); omitting bindingContract leaves required lines 9–10 blank.
- Who meets this: common
- Code: `engine/src/federal/8933-schedule-a/copies.ts:34`
- Note from the check: Verified in engine/src/facts/kinds/carbonOxideCertifications.ts:59, engine/src/federal/8933-schedule-a/copies.ts:23,34-35,63, and engine/src/federal/8933/copies.ts:99-114: when ownerWasSupplier is false, bindingContract is optional and omitting it leaves both line 9 boxes and line 10 silently blank with waiting: false. When bindingContract.attested is false (line 9 = No), neither Schedule A nor Form 8933 line 7 checks getCarbonOxideStorageOwnerFacts to emit an unsupported gap or disallow elected credits from that supplier, despite IRC § 45Q(f)(3)(A) and 26 CFR § 1.45Q-1(h)(2) requiring a binding written contract when EINs differ.

**8933-schedule-a-F4** (high confidence). Line 10 prints a contract date even when line 9 is No and formats empty date as 'undefined/undefined/'.

- Text, `irs-8933-scha-face-2025::sec::face-part-ii::b01`: "10 Provide the date (MM/DD/YYYY) of the contract referenced on line 9 or the date of the most recent amendment"
- Text, `cfr-26-2025::sec::s1.45q-1::h-2-v-C`: "(C) The date each contract to ensure the disposal, injection, or utilization of qualified carbon oxide was entered into;"
- Engine: copies.ts:35 unconditionally prints usDate(contract?.date) whenever ownerWasSupplier is false and bindingContract is defined, without checking contract.attested === true. Because CarbonOxideStorageOwnerFactValue.bindingContract (carbonOxideCertifications.ts:59) requires date: string even when attested is false, supplying a date prints it for a nonexistent contract, while supplying '' passes '' to usDate (8933/cells.ts:67-71), which returns 'undefined/undefined/'.
- Effect: no dollars; prints a contract date or malformed 'undefined/undefined/' on line 10 even when line 9 attests No binding written contract exists.
- Who meets this: rare
- Code: `engine/src/federal/8933-schedule-a/copies.ts:35`
- Note from the check: Verified in engine/src/facts/kinds/carbonOxideCertifications.ts:59, engine/src/federal/8933-schedule-a/copies.ts:35, and engine/src/federal/8933/cells.ts:67-71: copies.ts:35 calls usDate(contract?.date) whenever ownerWasSupplier is false and bindingContract is defined, without checking contract.attested === true. Because bindingContract.date is a required string even when attested is false, supplying a date prints it on line 10 for a nonexistent contract, while supplying '' produces 'undefined/undefined/' from usDate.

**8933-schedule-a-F5** (high confidence). Negative certified stored volume on lines 12 and 16 does not trigger recapture or require Schedule D.

- Text, `irs-8933-inst-2025::sec::reporting-based-on-csa-ansi-iso-27916-19::b02`: "If the volume of carbon oxide certified and reported is a negative amount, see Regulations section 1.45Q-5 for rules regarding recapture."
- Text, `cfr-26-2025::sec::s1.45q-3::d-p3`: "If the volume of carbon oxide certified and reported is a negative amount, see § 1.45Q-5 for rules regarding recapture."
- Text, `cfr-26-2025::sec::s1.45q-5::b`: "ceases to be disposed of in secure geological storage (as described in § 1.45Q-3(b)), or used as a tertiary injectant, if the leaked amount of qualified carbon oxide in the taxable year exceeds the amount of qualified carbon oxide securely stored in that same taxable year."
- Engine: copies.ts:37, 44 passes value.qualifiedStored directly to tonsText (which explicitly formats negative numbers in 8933/cells.ts:47) with waiting: false (copies.ts:63). Neither 8933-schedule-a/resolveInfo.ts nor 8933-schedule-d/resolveInfo.ts:18 checks for negative qualifiedStored to trigger Schedule D or flag a missing recapture fact.
- Effect: A disposal site owner who claimed $17/ton in 2024 and certifies -500 metric tons on Schedule A line 12 in 2025 without separately recording a carbon_oxide.recapture fact files no Schedule D and reports $0 recapture on Form 8933 line 10 instead of $8,500.
- Who meets this: rare
- Code: `engine/src/federal/8933-schedule-a/copies.ts:37`
- Note from the check: Verified in engine/src/federal/8933-schedule-a/copies.ts:37,44,63, engine/src/federal/8933/cells.ts:42-51, engine/src/federal/8933-schedule-d/resolveInfo.ts:13-22, and engine/src/federal/8933/resolveInfo.ts:94-109: tonsText explicitly formats negative numbers on lines 12 and 16 with waiting: false, and neither Schedule A, Schedule D, nor Form 8933 checks qualifiedStored < 0 to trigger Schedule D or flag a missing carbon_oxide.recapture fact as required by Form 8933 instructions and 26 CFR §§ 1.45Q-3(d), 1.45Q-5(b).

**8933-schedule-a-F6** (high confidence). Line 17 checks election attestation even when received Schedule E is invalid (subcontractor) or allows zero tons.

- Text, `irs-8933-scha-face-2025::sec::face-part-ii::b03`: "17 Check here if you attest that the supplier of qualified carbon oxide elected to allow you to claim some or all of the carbon oxide sequestration credit attributable to their qualified carbon oxide."
- Text, `cfr-26-2025::sec::s1.45q-1::h-3-p2`: "A credit claimant may not allow the section 45Q credit to a subcontractor that performs the disposal, utilization, or injection for the credit claimant."
- Text, `irs-8933-sche-face-2025::sec::face-part-i::b01`: "11 Do you attest that the credit claimant isn't a subcontractor? If you can't answer "Yes," you can't elect to allow the credit claimant to claim any of your credit Yes No"
- Engine: supplierElectedToYou (8933/election.ts:198-200) checks only value.electingTaxpayer.tin === supplierEin && paths.includes(value.path). Unlike electionFigures (8933/election.ts:146) and tonsAllowedToOthers (8933/election.ts:177), it does not require value.claimantNotSubcontractor === true or value.tonsAllowed > 0, so Schedule A line 17 is checked true even when Schedule E line 11 is No (an invalid election rejected by Form 8933 line 7 via SUBCONTRACTOR_GAP) or tonsAllowed is 0.
- Effect: no dollars on Schedule A itself (Form 8933 line 7 guards claimantNotSubcontractor: false via SUBCONTRACTOR_GAP); causes Schedule A line 17 to falsely attest a valid election when the claimant is a disqualified subcontractor or 0 tons were allowed.
- Who meets this: rare
- Code: `engine/src/federal/8933/election.ts:198`
- Note from the check: Verified in engine/src/federal/8933/election.ts:146,177,193-200: unlike electionFigures (which returns SUBCONTRACTOR_GAP) and tonsAllowedToOthers (which filters on claimantNotSubcontractor), supplierElectedToYou checks only value.electingTaxpayer.tin === supplierEin && paths.includes(value.path), causing Schedule A line 17 to check true even when a received Schedule E has claimantNotSubcontractor: false (invalid under 26 CFR § 1.45Q-1(h)(3) and Schedule E line 11) or tonsAllowed === 0.

**8933-schedule-a-F7** (high confidence). Line 17 uses unnormalized exact-string EIN matching and ignores site type (disposal vs. injection).

- Text, `irs-8933-scha-face-2025::sec::face-part-ii::b03`: "17 Check here if you attest that the supplier of qualified carbon oxide elected to allow you to claim some or all of the carbon oxide sequestration credit attributable to their qualified carbon oxide."
- Text, `irs-8933-scha-face-2025::sec::face-header::b01`: "A Check if you are filing this as a: (i) Geological disposal site owner (ii) Enhanced oil recovery project owner"
- Engine: copies.ts:45-48 passes ['disposal', 'injection'] to supplierElectedToYou regardless of whether value.site is 'geological_disposal' or 'enhanced_oil_recovery', and 8933/election.ts:199 compares value.electingTaxpayer.tin === supplierEin as raw strings without normalizing hyphens (even though 8933/copyBindings.ts:43 accepts both 9-digit and hyphenated TINs). Thus a valid election with TIN '123456789' fails to check line 17 against supplier EIN '12-3456789', and a taxpayer owning both a disposal site and an EOR project for the same supplier gets line 17 checked on both copies even when the supplier elected only one path.
- Effect: no dollars on Schedule A itself; either falsely leaves line 17 unchecked on a valid election when TIN hyphenation differs, or falsely checks line 17 on a disposal-site Schedule A for an EOR-only election (or vice versa).
- Who meets this: common
- Code: `engine/src/federal/8933-schedule-a/copies.ts:45`
- Note from the check: Verified in engine/src/federal/8933-schedule-a/copies.ts:45-48, engine/src/federal/8933/election.ts:199, and engine/src/federal/8933/copyBindings.ts:41-44: copies.ts passes both ['disposal', 'injection'] to supplierElectedToYou regardless of whether value.site is 'geological_disposal' or 'enhanced_oil_recovery', and election.ts:199 compares electingTaxpayer.tin === supplierEin as raw strings without hyphen normalization even though copyBindings.ts accepts both 9-digit and hyphenated TINs.

## Class 3: a text is unclear, in error, or not in the library

**8933-schedule-a-F8** (high confidence). Lines 15 and 16 form-face arithmetic contradicts 'qualified carbon oxide' labels and omits Schedule B/C column references.

- Text, `irs-8933-scha-face-2025::sec::face-part-ii::b02`: "15 Add lines 11 and 13. Total amount of qualified carbon oxide injected (amount should agree with the figure reported for you on Schedule B (Form 8933), Part III, line 10; or Schedule C (Form 8933), Part III, line 20)"
- Text, `irs-8933-scha-face-2025::sec::face-part-ii::b03`: "16 Add lines 12 and 14. Total amount of qualified carbon oxide stored (amount should agree with the figure reported for you on Schedule B (Form 8933), Part III, line 10; or Schedule C (Form 8933), Part III, line 20)"
- Text, `usc-26-2025::sec::s45q::c-2`: "Such term does not include carbon oxide that is recaptured, recycled, and re-injected as part of the enhanced oil and natural gas recovery process."
- Text, `cfr-26-2025::sec::s1.45q-2::b`: "Qualified carbon oxide does not include carbon oxide that is recaptured, recycled, and re-injected as part of the enhanced oil or natural gas recovery process."
- Engine: copies.ts:41-44 follows the arithmetic instruction literally (sumOrBlank of lines 11 and 13 on line 15, and lines 12 and 14 on line 16), including nonqualified tons from lines 13–14 in totals the form face mislabels 'Total amount of qualified carbon oxide' (and line 15 says 'injected' while lines 11 and 13 measure tons 'received'). In addition, lines 11, 12, 14, 15, and 16 all cross-reference Schedule B Part III line 10 / Schedule C Part III line 20 without specifying which columns correspond to each line.
- Effect: no dollars; with 10,000 qualified tons and 2,000 nonqualified tons, the arithmetic instruction prints 12,000 tons on lines 15–16 whereas the 'qualified carbon oxide' label describes 10,000 tons.
- Who meets this: common
- Code: `engine/src/federal/8933-schedule-a/copies.ts:41`
- Note from the check: Verified in irs-8933-scha-face-2025::sec::face-part-ii::b02-b03, engine/src/federal/8933-schedule-a/catalog.json:239-327, engine/src/federal/8933-schedule-a/copies.ts:41-44, and engine/src/federal/8933/supplierGrid.ts:1-82: lines 15 and 16 instruct adding qualified (lines 11/12) and nonqualified (lines 13/14) tons yet mislabel the sums 'Total amount of qualified carbon oxide' (and line 15 says 'injected' despite lines 11 and 13 measuring 'received'), and lines 11, 12, 14, 15, and 16 cross-reference Schedule B Part III line 10 / Schedule C Part III line 20 without specifying columns; engine follows the arithmetic instructions literally via sumOrBlank.

**8933-schedule-a-F9** (high confidence). Line 8 form face says 'owner of the geological disposal site' and omits EOR project owners.

- Text, `irs-8933-scha-face-2025::sec::face-part-ii::b01`: "8 Check here if you were one of the suppliers. Don't check unless the EIN of the supplier of the qualified carbon oxide is the same as the EIN of the entity that's an owner of the geological disposal site."
- Text, `usc-26-2025::sec::s45q::f-3-A`: "physically or contractually ensures the capture and disposal, utilization, or use as a tertiary injectant of such qualified carbon oxide."
- Text, `cfr-26-2025::sec::s1.45q-1::h-2`: "a taxpayer is not required to physically carry out the capture and disposal, injection, or utilization of qualified carbon oxide to claim the section 45Q credit if the taxpayer contractually ensures in a binding written contract"
- Engine: copies.ts:32 applies value.ownerWasSupplier identically whether value.site is 'geological_disposal' or 'enhanced_oil_recovery', following the contextual reading (consistent with IRC § 45Q(f)(3)(A) and 26 CFR § 1.45Q-1(h)(2)) rather than the literal form face text that omits EOR project owners.
- Effect: no dollars; a self-supplying EOR project owner with matching EIN checks line 8 and leaves lines 9–10 blank under the engine's reading, whereas a literal reading of line 8 would bar checking line 8.
- Who meets this: rare
- Code: `engine/src/federal/8933-schedule-a/copies.ts:32`
- Note from the check: Verified in irs-8933-scha-face-2025::sec::face-part-ii::b01 and engine/src/federal/8933-schedule-a/copies.ts:32: line 8 form face says 'an owner of the geological disposal site' and omits EOR project owners despite Schedule A line A(ii), Part I, IRC § 45Q(f)(3)(A), and 26 CFR § 1.45Q-1(h)(2) covering both; engine follows the contextual reading and applies ownerWasSupplier to both site types.

**8933-schedule-a-F10** (high confidence). Lines 8–9 require a direct contract 'between you and the supplier' without addressing general-contractor chains under 26 CFR § 1.45Q-1(h)(2).

- Text, `irs-8933-scha-face-2025::sec::face-part-ii::b01`: "If the EINs aren't the same, there must be a binding written contract between the entities"
- Text, `irs-8933-scha-face-2025::sec::face-part-ii::b01`: "9 Unless line 8 is checked, do you attest that a binding written contract between you and the supplier exists that ensures that you will securely store the qualified carbon oxide in the manner required under section 45Q and the underlying regulations? Yes No"
- Text, `cfr-26-2025::sec::s1.45q-1::h-2`: "A taxpayer may enter into a binding written contract with a general contractor that hires subcontractors to physically carry out the capture, disposal, injection, or utilization of the qualified carbon oxide, but the contract must bind the subcontractors to the requirements of this paragraph (h)(2)."
- Engine: copies.ts:34 prints the taxpayer-stated value.bindingContract?.attested boolean directly on line 9 with no separate input or rule for an indirect contract through a general contractor that binds the site owner as a subcontractor.
- Effect: no dollars on Schedule A itself; a site owner bound through a general contractor under 26 CFR § 1.45Q-1(h)(2) faces unclear form wording on whether to attest Yes or No on line 9.
- Who meets this: rare
- Code: `engine/src/federal/8933-schedule-a/copies.ts:34`
- Note from the check: Verified in irs-8933-scha-face-2025::sec::face-part-ii::b01, cfr-26-2025::sec::s1.45q-1::h-2, and engine/src/federal/8933-schedule-a/copies.ts:34: lines 8-9 require a binding written contract 'between you and the supplier' without addressing general-contractor chains expressly permitted by 26 CFR § 1.45Q-1(h)(2) where a general contractor hires and binds subcontractors; engine passes through taxpayer-stated bindingContract?.attested directly.

**8933-schedule-a-F11** (high confidence). Instructions' 'supplier' definition is ambiguous when capture is contracted out and omits EOR projects.

- Text, `irs-8933-inst-2025::sec::how-to-figure-the-credit::b19`: "For qualified carbon oxide, supplier means the person who captured the qualified carbon oxide, which may differ from the company that sold the qualified carbon oxide or physically delivered the qualified carbon oxide to the owner of the geological disposal site or the utilization facility."
- Text, `usc-26-2025::sec::s45q::f-3-A`: "the person that owns the carbon capture equipment and physically or contractually ensures the capture and disposal, utilization, or use as a tertiary injectant of such qualified carbon oxide."
- Text, `cfr-26-2025::sec::s1.45q-1::h-2-v-A`: "(A) The name and taxpayer identification number of the taxpayer to whom the credit is attributable;"
- Engine: copies.ts:28-29, 45 copies the taxpayer-stated value.supplier.name and value.supplier.ein to lines 4–5 and matches value.supplier.ein against electingTaxpayer.tin for line 17, implicitly treating the supplier as the credit-attributable equipment owner rather than a physical-capture contractor.
- Effect: no dollars on Schedule A itself; if capture is contracted out and a filer enters the physical-capture contractor's EIN on line 5 rather than the equipment owner's EIN, line 17 fails to match a received Schedule E.
- Who meets this: rare
- Code: `engine/src/federal/8933-schedule-a/copies.ts:29`
- Note from the check: Verified in irs-8933-inst-2025::sec::how-to-figure-the-credit::b19, usc-26-2025::sec::s45q::f-3-A, cfr-26-2025::sec::s1.45q-1::h-2-v-A, and engine/src/federal/8933-schedule-a/copies.ts:28-29,45: 'supplier' is absent from IRC § 45Q and 26 CFR §§ 1.45Q-1 through 1.45Q-5, and the instructions' definition ('the person who captured the qualified carbon oxide') omits EOR projects and is ambiguous when capture is contracted out between the equipment owner (whose EIN matches Schedule E on line 17) and the physical-capture contractor.

**8933-schedule-a-F12** (high confidence). 26 CFR § 1.45Q-1(h)(2)(v) cites nonexistent '§ 1.45-2(j)' instead of '§ 1.45Q-2(j)'.

- Text, `cfr-26-2025::sec::s1.45q-1::h-2-v`: "The existence of each contract and the parties involved must be reported to the IRS annually. Each party to a contract must complete a signed Form 8933 (as defined in § 1.45-2(j)) and provide information required by the instructions to Form 8933."
- Text, `irs-8933-inst-2025::sec::instructions-for-schedules-a::b01`: "the existence of each contract and the parties involved must be reported on Form 8933 annually. For this reporting, filers should also use the applicable Schedules A, B, C, D, E, and F."
- Engine: 8933-schedule-a/resolveInfo.ts:14 and 8933/resolveInfo.ts:28 follow the intended cross-reference to 26 CFR § 1.45Q-2(j) and the Form 8933 instructions, filing Form 8933 and Schedule A annually for each storage owner supplier fact.
- Effect: no dollars
- Who meets this: common
- Code: `engine/src/federal/8933-schedule-a/resolveInfo.ts:14`
- Note from the check: Verified directly in federal.db (cfr-26-2025::sec::s1.45q-1::h-2-v): the regulation literally prints 'complete a signed Form 8933 (as defined in § 1.45-2(j))', citing nonexistent § 1.45-2(j) instead of § 1.45Q-2(j). Engine follows the intended rule (§ 1.45Q-2(j) and Form 8933 instructions) in 8933-schedule-a/resolveInfo.ts:14 and 8933/resolveInfo.ts:28.

**8933-schedule-a-F13** (high confidence). Line 14 form face has garbled text and misuses 'utilized as a tertiary injectant' contrary to IRC § 45Q(f)(5)(A)(iii).

- Text, `irs-8933-scha-face-2025::sec::face-part-ii::b02`: "14 Metric tons of nonqualified carbon oxide stored or utilized as a tertiary injectant stored by you during the tax year (metric tons should be from Schedule B (Form 8933), Part III, line 10; or Schedule C (Form 8933), Part III, line 20)"
- Text, `usc-26-2025::sec::s45q::f-5-A`: "(iii) the use of such qualified carbon oxide for any other purpose for which a commercial market exists (with the exception of use as a tertiary injectant in a qualified enhanced oil or natural gas recovery project), as determined by the Secretary."
- Engine: copies.ts:39 prints the taxpayer-stated value.nonqualifiedStored directly onto line 14 as nonqualified carbon oxide stored (whether in a disposal site or an EOR project).
- Effect: no dollars
- Who meets this: common
- Code: `engine/src/federal/8933-schedule-a/copies.ts:39`
- Note from the check: Verified in irs-8933-scha-face-2025::sec::face-part-ii::b02 (catalog.json:285), usc-26-2025::sec::s45q::f-5-A, and engine/src/federal/8933-schedule-a/copies.ts:39: line 14 form face prints garbled duplicate wording ('stored or utilized as a tertiary injectant stored by you') and misuses the statutory term 'utilized as a tertiary injectant' contrary to IRC § 45Q(f)(5)(A)(iii), which explicitly excludes tertiary injectant use from 'utilization'.

## Candidates the check rejected

- **8933-schedule-a-F14**: Statute and regulations are silent on instructions' contained-weight rule excluding water and impurities. Rejected: Not a genuine statutory silence or ambiguity: excluding non-carbon-oxide substances (such as water and impurities) from a 'metric ton of carbon oxide' merely restates the plain meaning of IRC § 45Q(a) and (c)(1) ('qualified carbon oxide' means carbon dioxide or other carbon oxide, not water or impurities), and 26 CFR § 1.45Q-3(b) incorporates EPA 40 CFR part 98 subpart RR measurement standards. There are no two competing legal readings, no dollar impact in any reachable case on Schedule A, and copies.ts:36-39 takes taxpayer-stated metric tons directly as written.
