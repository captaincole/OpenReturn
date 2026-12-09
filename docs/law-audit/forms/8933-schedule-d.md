# Form 8933-SCHEDULE-D — Law Audit Findings

Back to [findings index](../findings.md) | [tracking](../tracking.md)

- **Form folder:** `8933-schedule-d`
- **Audit date:** 2026-12-03
- **Kept findings:** 3 Class 1 / 2 Class 2 / 3 Class 3 / 0 Class 4 (8 total)
- **Worked examples in the instructions:** 0

## Class 1: the texts agree and the engine does something else or less

**8933-schedule-d-F1** (high confidence). recaptureOnLine10 compares supplier EIN and owner TIN without hyphen normalization, silently dropping self-supplied recapture.

- Text, `irs-8933-schd-face-2025::sec::face-part-iii::b03`: "G Amount of carbon oxide sequestration credit the supplier of carbon oxide must recapture this year. Add lines 8A through 8C, column (i). The supplier must add this amount to its Form 8933, Part III, line 10"
- Text, `cfr-26-2025::sec::s1.45q-5::g-1`: "If the leaked amount of qualified carbon oxide does exceed the amount of qualified carbon oxide securely stored in the taxable year reported, then the taxpayer must add the recapture amount to the amount of tax due in the taxable year in which the recapture event occurs."
- Engine: In recaptureOnLine10, line 8G is added to the taxpayer's Form 8933, Part III, line 10 only when supplier.ein === value.owner.tin by exact string equality without stripping hyphens or non-digits (even though copyBindings.ts accepts unhyphenated 9-digit TINs). Any formatting mismatch between the two fields (for example "12-3456789" vs. "123456789") silently omits line 8G from Form 8933 line 10.
- Effect: A vertically integrated owner-supplier recapturing 100,000 MT from 2024 at $30.07/MT has line 8G = $3,007,000; if supplier.ein is "12-3456789" and value.owner.tin is "123456789", Form 8933 line 10 is $0 instead of $3,007,000, understating tax due by $3,007,000.
- Who meets this: rare
- Code: `engine/src/federal/8933/recapture.ts:147`
- Note from the check: Verified in engine/src/federal/8933/recapture.ts:147 and engine/src/federal/8933/copyBindings.ts:41-44: recaptureOnLine10 checks supplier.ein === value.owner.tin by raw string equality with no hyphen/non-digit normalization anywhere in the fact schema or engine, silently dropping line 8G from Form 8933 line 10 whenever formatting differs (e.g., "12-3456789" vs "123456789") or when an individual uses SSN for owner.tin and EIN for supplier.ein even with facilityKey set.

**8933-schedule-d-F2** (high confidence). Part III, line 8 allows negative column (h) tons and negative column (i) recapture dollars when column (f) exceeds column (d), and does not enforce pro rata split of partial-year elections.

- Text, `cfr-26-2025::sec::s1.45q-5::g-4-i`: "if a taxpayer made an election under section 45Q(f)(3)(B) to allow one or more credit claimants to claim a portion of the section 45Q credit), the recapture amount must be allocated on a pro rata basis among the taxpayers that claimed the section 45Q credits."
- Text, `cfr-26-2025::sec::s1.45q-5::e`: "(e) Recapture amount. The recapture amount is equal to the product of the quantity of recaptured qualified carbon oxide (in metric tons) subject to recapture and the appropriate statutory credit rate."
- Text, `irs-8933-schd-face-2025::sec::face-part-iii::b02`: "(MT) sequestration credit ($). (MT). Subtract sequestration credit ($). Multiply column (f) column (f) from Multiply column (h) by column (e). column (d). by column (e)."
- Engine: supplierRecapture prints stated year.electedTons directly in column (f) without prorating partial-year recaptures or capping column (f) at column (d) (year.yourTons), and computes otherTons = year.yourTons - year.electedTons with no floor at zero and otherCredit = roundDollars(otherTons * year.rate). When stated column (f) exceeds column (d) (as invited by the form face's col (f) wording), column (h) and column (i) go negative and reduce line 8G across rows 8A-8C. QUESTIONS.md item 7 also mistakenly states there is no text settling full vs. pro rata allocation, overlooking 26 CFR § 1.45Q-5(g)(4)(i).
- Effect: If a supplier stored 4,000 MT in 2024, elected 500 MT to the owner under section 45Q(f)(3)(B), and 300 MT are recaptured in 2025 at $30/MT, stating the full 500 elected MT yields column (g) / line 8E = $15,000 (vs. pro rata $1,125 on 37.5 MT) and column (h) = -200 MT / column (i) = -$6,000, reducing line 8G by $6,000 instead of charging the supplier $7,875 on 262.5 MT.
- Who meets this: rare
- Code: `engine/src/federal/8933/recapture.ts:110`
- Note from the check: Verified in engine/src/federal/8933/recapture.ts:108-129, engine/src/federal/8933-schedule-d/QUESTIONS.md:17, and federal.db (cfr-26-2025::sec::s1.45q-5::g-4-i, ::g-6-iv-A/B): supplierRecapture prints stated electedTons unprorated and uncapped and sets otherTons = year.yourTons - year.electedTons with no floor at zero, allowing negative column (h) tons and negative column (i) recapture dollars that reduce line 8G across rows 8A-8C; QUESTIONS.md item 7 also mistakenly claims no text settles full vs. pro rata allocation despite 26 CFR § 1.45Q-5(g)(4)(i) mandating pro rata allocation for partial section 45Q(f)(3)(B) elections.

**8933-schedule-d-F3** (medium confidence). Recapture-event trigger checks only Part II, line 5 > 0, omitting recapture-period bounds, prior-credit check, and limited exceptions.

- Text, `cfr-26-2025::sec::s1.45q-5::a`: "A recapture event occurs when qualified carbon oxide for which a section 45Q credit has been previously claimed ceases to be disposed of in secure geological storage (as described in § 1.45Q-3(b)), or used as a tertiary injectant during the recapture period."
- Text, `cfr-26-2025::sec::s1.45q-5::f`: "The recapture period ends on the earlier of three years after the last taxable year in which the taxpayer claimed a section 45Q credit or was eligible to claim a credit that it elected to carry forward or the date monitoring ends"
- Text, `cfr-26-2025::sec::s1.45q-5::i`: "(i) Limited exceptions. A recapture event is not triggered in the event of a loss of containment of qualified carbon oxide resulting from actions not related to the selection, operation, or maintenance of the storage facility, such as volcanic activity or terrorist attack."
- Text, `irs-8933-inst-2025::sec::apprenticeship-requirements::b03`: "If a recapture event occurs during a project's recapture period and you have claimed a credit for that project, you must report the following information on Schedule D (Form 8933), Recapture Certification, filed with your federal income tax return or Form 1065"
- Engine: recaptureEventOccurred checks only recapturePartII(value).line5 > 0, and resolve8933ScheduleDInfo files Schedule D for every fact passing that check (unless overridden by decisions.scope.must_file_8933_schedule_d). The engine has no check or guard for whether monitoring ended early (terminating the recapture period under § 1.45Q-5(f)), whether any prior section 45Q credit was claimed, or whether containment loss resulted from an excepted external event such as volcanic activity or terrorist attack (§ 1.45Q-5(i)).
- Effect: If 10,000 MT stored in 2024 at $30.07/MT leaks in 2025 after EPA monitoring ended or due to volcanic activity under 26 CFR § 1.45Q-5(i), recording the leak fact files Schedule D and adds $300,700 to Form 8933 line 10 instead of $0.
- Who meets this: rare
- Code: `engine/src/federal/8933/recapture.ts:133`
- Note from the check: Verified in engine/src/federal/8933/recapture.ts:133-134, engine/src/federal/8933-schedule-d/resolveInfo.ts:7-22, engine/src/facts/kinds/carbonOxideRecapture.ts, and federal.db (cfr-26-2025::sec::s1.45q-5::a, ::f, ::i): recaptureEventOccurred tests only line5 > 0 with no input or guard for early monitoring termination ending the recapture period (§ 1.45Q-5(f)), prior credit claimed / qualified status (§ 1.45Q-5(a)), or excepted external events like volcanic activity or terrorist attack (§ 1.45Q-5(i)). Note also that overriding decisions.scope.must_file_8933_schedule_d to false suppresses printing Schedule D without preventing 8933/copies.ts:64,165 from adding recaptureOnLine10 to Form 8933 line 10.

## Class 2: two texts disagree and the engine follows one

**8933-schedule-d-F4** (high confidence). Instructions and form face permit non-pro-rata allocation on a sound engineering basis, contradicting 26 CFR § 1.45Q-5(g)(3)-(4).

- Text, `irs-8933-inst-2025::sec::part-ii-2::b01`: "You should allocate the amount of stored carbon oxide on a pro rata basis, using figures from Schedule C (Form 8933), line 20, of each year, unless there is a sound engineering basis to do otherwise."
- Text, `irs-8933-schd-face-2025::sec::face-part-ii-2::b02`: "12 Check here if the allocation of the amounts in column (c) were figured in a manner other than pro rata and attach an explanatory statement"
- Text, `cfr-26-2025::sec::s1.45q-5::g-3`: "In the event of a recapture event in which the leaked amount of qualified carbon oxide had been captured from multiple units of carbon capture equipment that were not under common ownership, the recapture amount must be allocated on a pro rata basis"
- Text, `cfr-26-2025::sec::s1.45q-5::g-4-i`: "the recapture amount must be allocated on a pro rata basis among the taxpayers that claimed the section 45Q credits."
- Engine: Follows the instructions and form face: copies.ts prints user-stated (potentially non-pro-rata) allocations in Part II line 9 columns (d)-(h) and marks the line 12 non-pro-rata checkbox (value.allocationNotProRata), and recapture.ts prints user-stated yourTons in Part III line 8 column (d), rather than computing or enforcing mandatory pro rata allocation across owners/units.
- Effect: If Owners A and B each stored 50,000 MT at $50/MT and 20,000 MT leak from a zone engineering attributes solely to A, 26 CFR § 1.45Q-5(g)(3)-(4) allocates 10,000 MT ($500,000 recapture) to A and 10,000 MT ($500,000) to B, whereas the instructions' sound-engineering exception (followed by the engine) allocates 20,000 MT ($1,000,000) to A and 0 MT ($0) to B.
- Who meets this: rare
- Code: `engine/src/federal/8933-schedule-d/copies.ts:98`
- Note from the check: Verified verbatim in corpus.db (irs-8933-inst-2025::sec::part-ii-2::b01, irs-8933-schd-face-2025::sec::face-part-ii-2::b02) and federal.db (cfr-26-2025::sec::s1.45q-5::g-3, ::g-4-i, ::c): the instructions and line 12 form face allow departing from pro rata allocation on a 'sound engineering basis', whereas 26 CFR § 1.45Q-5(g)(3) and (g)(4)(i) mandate pro rata allocation among multiple capture units and multiple credit claimants with no engineering exception (mentioning 'sound engineering principles' only in § 1.45Q-5(c) for quantifying leaked tons under ISO 27916). Engine follows the instructions/face in copies.ts:98-109,130 and recapture.ts:115 (QUESTIONS.md:12).

**8933-schedule-d-F5** (high confidence). Schedule D line 8G assigns all supplier recapture to the supplier's Form 8933 line 10, conflicting with 26 CFR § 1.6418-5(e)(3) for transferred credits.

- Text, `irs-8933-schd-face-2025::sec::face-part-iii::b03`: "G Amount of carbon oxide sequestration credit the supplier of carbon oxide must recapture this year. Add lines 8A through 8C, column (i). The supplier must add this amount to its Form 8933, Part III, line 10"
- Text, `cfr-26-2025::sec::s1.6418-5::e-3`: "The transferee taxpayer is responsible for any amount of tax increase under section 45Q(f)(4) and § 1.45Q-5 upon the occurrence of a recapture event, provided that if an eligible taxpayer retains any amount of an eligible credit determined with respect to a component of carbon capture equipment"
- Engine: Follows the Schedule D form face: recaptureOnLine10 adds 100% of line 8G (when supplier.ein === value.owner.tin) and 100% of line 8E to the taxpayer's Form 8933, Part III, line 10, with no input or adjustment shifting recapture tax to a section 6418 transferee taxpayer for transferred credit portions.
- Effect: If a supplier-owner captured and stored 10,000 MT in 2024 at $85/MT ($850,000 credit), transferred 100% of that credit under section 6418, and recaptures all 10,000 MT in 2025, the form face and engine add $850,000 to the supplier's Form 8933 line 10, whereas 26 CFR § 1.6418-5(e)(3) allocates $850,000 of recapture tax to the transferee taxpayer and $0 to the supplier.
- Who meets this: rare
- Code: `engine/src/federal/8933/recapture.ts:147`
- Note from the check: Verified verbatim in corpus.db (irs-8933-schd-face-2025::sec::face-part-iii::b03) and federal.db (cfr-26-2025::sec::s1.6418-5::e-3): Schedule D line 8G directs unconditionally that the supplier must add 100% of line 8G to its Form 8933, Part III, line 10 (and Form 8933 instructions omit section 6418 recapture allocation entirely), conflicting with 26 CFR § 1.6418-5(e)(3), which shifts recapture tax liability to the transferee taxpayer for transferred credit portions. Engine follows the form face in recapture.ts:142-150 and 8933/copies.ts:62-68,165-178.

## Class 3: a text is unclear, in error, or not in the library

**8933-schedule-d-F6** (high confidence). Form face Part II, line 9E reverses the subtraction (line 9D col (c) minus line 5), which would yield negative excluded tons.

- Text, `irs-8933-schd-face-2025::sec::face-part-ii-2::b02`: "E Metric tons of carbon oxide not subject to recapture due to look- back being limited to THREE tax years. Subtract Part II, line 5, from line 9D, column (c)"
- Text, `cfr-26-2025::sec::s1.45q-5::g-2`: "the leaked amount of qualified carbon oxide that exceeds the amount of qualified carbon oxide securely stored in the current taxable year will be deemed attributable first to the prior taxable year, then to taxable year before that, and then up to a maximum of the third preceding year."
- Text, `cfr-26-2025::sec::s1.45q-5::g-6-vi-B`: "The remaining 3,200,000 metric tons are not subject to recapture because of the three-year lookback limit in § 1.45Q-1(g)(2). Thus, the total recapture amount is $89,770,000, and is added to A's tax due for 2026."
- Engine: Per author decision A163, recapturePartII computes line9E as Math.max(0, line5) - line9Dc, printing the positive count of metric tons excluded by the three-year lookback rather than following the form face's reversed subtraction (line 9D(c) minus line 5, which is always zero or negative under LIFO). (26 CFR § 1.45Q-5(g)(6)(vi)(B) Example 6 also contains drafting errors, citing § 1.45Q-1(g)(2) instead of § 1.45Q-5(g)(2) and multiplying 2023 tons by $27.16 instead of $27.61.)
- Effect: no dollars
- Who meets this: rare
- Code: `engine/src/federal/8933/recapture.ts:73`
- Note from the check: Verified verbatim in corpus.db (irs-8933-schd-face-2025::sec::face-part-ii-2::b02), federal.db (cfr-26-2025::sec::s1.45q-5::g-2, ::g-6-vi-B), and engine/src/federal/8933/recapture.ts:44-53,73: form face line 9E reverses the subtraction ('Subtract Part II, line 5, from line 9D, column (c)'), which is always <= 0 under LIFO; engine follows author decision A163 (Math.max(0, line5) - line9Dc) to print positive excluded tons. Also verified verbatim drafting errors in 26 CFR § 1.45Q-5(g)(6)(vi)(B) Example 6 (citing § 1.45Q-1(g)(2) instead of § 1.45Q-5(g)(2), stating '2025' instead of '2026', and multiplying 2023 tons by '$27.16' instead of '$27.61').

**8933-schedule-d-F7** (high confidence). Instructions conflict on whether non-owner credit claimants (suppliers) must file Schedule D.

- Text, `irs-8933-inst-2025::sec::schedule-d-recapture-certification::b01`: "Use Schedule D (Form 8933) if you're the operator or owner of the geological disposal site or EOR project to report a recapture event."
- Text, `irs-8933-inst-2025::sec::apprenticeship-requirements::b03`: "If a recapture event occurs during a project's recapture period and you have claimed a credit for that project, you must report the following information on Schedule D (Form 8933), Recapture Certification, filed with your federal income tax return or Form 1065"
- Text, `irs-8933-inst-2025::sec::line-10::b01`: "Enter the credit recaptured. Attach Schedule D (Form 8933) to Form 8933. Report the credit recapture amount in Form 4255, Part I, line 2a, column (h)."
- Text, `cfr-26-2025::sec::s1.45q-5::g-5`: "If a recapture event occurs during a project's recapture period, any taxpayer that claimed a section 45Q credit for that project must report the following information on a Form 8933 filed with that taxpayer's Federal income tax return or Form 1065"
- Engine: Follows the p. 12 Schedule D instructions: resolve8933ScheduleDInfo files Schedule D only for CarbonOxideRecaptureFact events (modeled for the disposal-site or EOR owner/operator). When a capture-facility supplier who does not own the storage site reports recapture on Form 8933 line 10 via facility.recapturesReported (engine/src/federal/8933/copies.ts:63), the engine does not file or attach Schedule D.
- Effect: no dollars
- Who meets this: rare
- Code: `engine/src/federal/8933-schedule-d/resolveInfo.ts:13`
- Note from the check: Verified verbatim in corpus.db (irs-8933-inst-2025::sec::schedule-d-recapture-certification::b01, ::apprenticeship-requirements::b03, ::line-10::b01, ::part-iii-2::b01), federal.db (cfr-26-2025::sec::s1.45q-5::g-5), and engine/src/federal/8933-schedule-d/resolveInfo.ts:13-22 + 8933/copies.ts:62-68: instructions conflict internally between p. 12 (Schedule D is used by the disposal site or EOR operator/owner, who furnishes Part III Section 2 copies to suppliers) and p. 7 / Line 10 instructions (any credit claimant reporting recapture must report on / attach Schedule D). Engine follows p. 12, filing Schedule D only for CarbonOxideRecaptureFact events and not for supplier-side facility.recapturesReported; no dollar difference.

**8933-schedule-d-F8** (high confidence). Form face and instructions cite only Schedule C, line 20 (and EOR owner in Part III, Section 1), omitting Schedule B, line 10 for geological disposal sites.

- Text, `irs-8933-schd-face-2025::sec::face-part-ii-2::b02`: "10 In column (b), list the amount of total carbon oxide stored in each of the THREE tax years prior to the current tax year. This would be from Schedule C (Form 8933), line 20, column (m), for each year."
- Text, `irs-8933-inst-2025::sec::part-ii-2::b01`: "You should allocate the amount of stored carbon oxide on a pro rata basis, using figures from Schedule C (Form 8933), line 20, of each year"
- Text, `irs-8933-schd-face-2025::sec::face-part-iii::b01`: "8 Complete Part III, line 8, using information from Schedule C (Form 8933), line 20, for the previous THREE tax years. See instructions. Supplier Name:"
- Text, `irs-8933-inst-2025::sec::schedule-a-disposal-or-enhanced-oil-recovery::b01`: "The operator of the disposal site prepares Schedule B (Form 8933). The operator of the EOR project prepares Schedule C (Form 8933). Report the amounts from either Schedule B (Form 8933), line 10; or Schedule C (Form 8933), line 20, on the applicable lines of Schedule A (Form 8933)."
- Engine: Accepts user-stated priorYearsStored, allocations, owner details, and per-supplier recapture years identically for both "geological_disposal" and "enhanced_oil_recovery" projects (copies.ts:98-116, 143-167), treating non-EOR geological disposal sites as sourcing the analogous Schedule B, line 10 figures.
- Effect: no dollars
- Who meets this: rare
- Code: `engine/src/federal/8933-schedule-d/copies.ts:112`
- Note from the check: Verified verbatim in corpus.db (irs-8933-schd-face-2025::sec::face-part-ii-2::b02, ::face-part-iii::b01; irs-8933-inst-2025::sec::part-ii-2::b01, ::schedule-a-disposal-or-enhanced-oil-recovery::b01) and engine/src/federal/8933-schedule-d/copies.ts:98-116,143-167: Schedule D face Part II line 10, Part III Section 1 heading, Part III line 8, and Part II line 11 instructions refer only to Schedule C line 20 and 'the owner of the EOR project', omitting Schedule B line 10 and owners of non-EOR geological disposal sites. Engine handles both project types identically; no dollar effect.

## Candidates the check rejected

None.
