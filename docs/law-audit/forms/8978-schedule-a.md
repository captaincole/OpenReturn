# Form 8978-SCHEDULE-A — Law Audit Findings

Back to [findings index](../findings.md) | [tracking](../tracking.md)

- **Form folder:** `8978-schedule-a`
- **Audit date:** 2026-12-02
- **Kept findings:** 4 Class 1 / 0 Class 2 / 3 Class 3 / 0 Class 4 (7 total)
- **Worked examples in the instructions:** 7

## Class 1: the texts agree and the engine does something else or less

**8978-schedule-a-F1** (high confidence). Unparseable or missing Form 8986 Part II item G date silently included on 2025 Schedule A with no gap.

- Text, `irs-8978-inst-2025::sec::purpose-of-this-form::b07`: "Reporting year is the partner's tax year(s) that includes the date the audited or AAR partnership furnished the Forms 8986 to its partners. The date the audited partnership or BBA partnership that filed an AAR furnished Forms 8986 to its partners is found on Form 8986, Part II, item G."
- Text, `usc-26-2025::sec::s6226::b-1`: "each partner's tax imposed by chapter 1 for the taxable year which includes the date the statement was furnished under subsection (a) shall be adjusted"
- Text, `cfr-26-2025::sec::s301.6226-3::e-3-iv`: "an affected partner that is not a pass-through partner takes into account the adjustments in accordance with this section by determining its reporting year based on the date upon which the audited partnership furnished its statements to its reviewed year partners"
- Engine: resolve8978Info keeps any Form 8986 where reportingYearOf(fact) returns undefined (year === undefined || year === REPORTING_YEAR), with a comment stating 'A statement whose Part II item G date does not read stays on this return, so its gap shows.' However, placeStatement in engine/src/federal/8978/plan.ts never validates dateFurnished or reportingYearOf(fact), so a Form 8986 with a blank or non-ISO Part II item G date silently prints on 2025 Schedule A (and computes tax/interest on Form 8978) with no unsupported gap.
- Effect: A Form 8986 furnished in 2024 with a $10,000 ordinary income adjustment whose dateFurnished is blank or formatted as '06/08/2024' instead of ISO '2024-06-08' is silently included on 2025 Schedule A line 1a and line 2, overstating 2025 Schedule A line 2 and Form 8978 line 1b by $10,000 instead of being excluded or flagged unsupported.
- Who meets this: rare
- Code: `engine/src/federal/8978/resolveInfo.ts:27`
- Note from the check: Verified: resolve8978Info keeps statements where reportingYearOf returns undefined intending to surface a gap, but placeStatement only validates firstAffectedYearOf and never validates dateFurnished/reportingYearOf.

**8978-schedule-a-F2** (high confidence). Schedule K-1 (Form 1065) box 6c dividend equivalents misclassified as taxable income on Schedule A line 1.

- Text, `irs-8978-inst-2025::sec::line-1-income-enter-all-the-adjustments-individually-from::b01`: "Form 8986, Part V, that affect taxable income. Generally, this includes adjustments to ordinary income, rental income, interest income, dividends, royalties, gains and losses, and other income."
- Text, `irs-1065k1-inst-2025::sec::box-6c-dividend-equivalents::b01`: "Dividend equivalents aren't reported on Form 1040 or 1040-SR. This information is provided for persons that aren't U.S. persons, who are generally required to treat dividend equivalents as U.S. source dividends, and domestic partnerships with partners who may need this information. The ordinary dividends amount in box 6a doesn't include the amount of dividend equivalents."
- Text, `usc-26-2025::sec::s871::m-1`: "(1) In general.—For purposes of subsection (a), sections 881 and 4948(a), and chapters 3 and 4, a dividend equivalent shall be treated as a dividend from sources within the United States."
- Engine: PARTNERSHIP_LINES maps Schedule K-1 (Form 1065) line '6c' to INCOME, adding Form 8986 Part V box 6c dividend equivalent adjustments into Schedule A line 1 and line 2 (and Form 8978 line 1b) rather than classifying box 6c as NONE ($0) for a Form 1040 individual partner.
- Effect: A U.S. individual partner receiving a Form 8986 with a $2,000 adjustment to Schedule K-1 (Form 1065) box 6c (dividend equivalents) has Schedule A line 2 and Form 8978 line 1b overstated by $2,000 (and Form 8978 line 5 overstated by $2,000 when statement.taxableIncome is not overridden).
- Who meets this: rare
- Code: `engine/src/federal/8978-schedule-a/rows.ts:56`
- Note from the check: Verified: PARTNERSHIP_LINES['6c'] is mapped to INCOME in rows.ts:56, adding Form 1065 K-1 box 6c dividend equivalents (not reportable on Form 1040) to Schedule A line 1/2 and Form 8978 line 1b.

**8978-schedule-a-F3** (medium confidence). No check or guard when an AAR Form 8986 includes approved modifications.

- Text, `irs-8978-inst-2025::sec::specific-instructions-for-schedule-a::b02`: "However, if Form 8986 is a result of an AAR partnership (and not an audited partnership), no modifications should be shown on Part V, column (g), of that Form 8986 and no modifications should be reported on Schedule A."
- Text, `cfr-26-2025::sec::s301.6227-2::c-p2`: "modifications applied under paragraph (a)(2) of this section to such imputed underpayment are disregarded and all adjustments requested in the AAR that are associated with such imputed underpayment must be taken into account by each reviewed year partner"
- Engine: Form8986Adjustment accepts an optional approvedModifications field alongside netAdjustment, but neither placeStatement (engine/src/federal/8978/plan.ts:100) nor statementRow (engine/src/federal/8978-schedule-a/rows.ts:197) checks row.approvedModifications when submitter is 'aar_partnership' or 'pass_through_of_aar'. A non-zero modification on an AAR Form 8986 is neither disregarded nor flagged unsupported.
- Effect: If an AAR Form 8986 fact records $4,000 in approvedModifications reducing a $20,000 ordinary income adjustment to $16,000 in netAdjustment, Schedule A line 1 and line 2 (and Form 8978 line 1b) report $16,000 instead of $20,000 ($4,000 too low) with no guard.
- Who meets this: rare
- Code: `engine/src/federal/8978-schedule-a/rows.ts:206`
- Note from the check: Verified: Form8986Adjustment accepts approvedModifications, which is never read anywhere in the engine; non-zero modifications on an AAR Form 8986 are neither disregarded per 26 CFR § 301.6227-2(c) nor guarded.

**8978-schedule-a-F4** (medium confidence). Schedule A has no support or guard for a Form 8082 inconsistent-treatment exception on AAR Form 8986 items.

- Text, `irs-8978-inst-2025::sec::inconsistent-positions::b03`: "partners that properly and timely file a subsequent Form 8082, Notice of Inconsistent Treatment or Administrative Adjustment Request (AAR), for items that are adjusted as part of an AAR filing are not required to treat the items on Schedule A (Form 8978) consistent with the partnership's treatment."
- Text, `usc-26-2025::sec::s6222::c`: "(B) the partner files with the Secretary a statement identifying the inconsistency, subsections (a) and (b) shall not apply to such item."
- Text, `cfr-26-2025::sec::s301.6222-1::c-1`: "do not apply to partnership-related items identified as inconsistent (or that may be inconsistent) in a statement that the partner provides to the IRS according to the forms, instructions, and other guidance prescribed by the IRS."
- Engine: Although the engine supports Form 8082 (inconsistent_treatment.* facts) and stops affected Schedule K-1s in engine/src/federal/passThrough/routing.ts, neither resolve8978Info, resolve8978ScheduleAInfo, nor rows.ts checks inconsistent_treatment facts or provides an override/guard for AAR Form 8986 items. Schedule A unconditionally includes the partnership's printed netAdjustment for every AAR Form 8986 row.
- Effect: If a partner receives an AAR Form 8986 with +$10,000 ordinary business income and files Form 8082 reporting $6,000 instead, Schedule A line 1 and line 2 (and Form 8978 line 1b) still include the full +$10,000 ($4,000 too high) with no unsupported gap on Schedule A or Form 8978.
- Who meets this: rare
- Code: `engine/src/federal/8978-schedule-a/rows.ts:197`
- Note from the check: Verified: unlike passThrough/items.ts (k1sReportedDifferently), neither Form 8978 nor Schedule A reads inconsistent_treatment facts or guards/overrides AAR Form 8986 items contested via Form 8082.

## Class 3: a text is unclear, in error, or not in the library

**8978-schedule-a-F6** (high confidence). Instructions cite stale Form 8986 Part V column letters and leave interaction with 26 CFR § 301.6226-2(f)(2) unclear.

- Text, `irs-8978-inst-2025::sec::specific-instructions-for-schedule-a::b02`: "When entering adjustments from a Form 8986, enter amounts from Form 8986, Part V, column (h), which reflect the adjustments net of any approved modifications (column (g) of Form 8986)."
- Text, `cfr-26-2025::sec::s301.6225-2::b`: "A modification under this section has no effect on the amount of any partnership adjustment determined under subchapter C of chapter 63 of the Internal Revenue Code (subchapter C of chapter 63)."
- Text, `cfr-26-2025::sec::s301.6226-2::f-2`: "Any modifications approved by the IRS with respect to the reviewed year partner (or with respect to any indirect partner that holds its interest in the partnership through its interest in the reviewed year partner) under § 301.6225-2 are disregarded"
- Engine: Reads row.netAdjustment (documented in engine/src/facts/kinds/partnershipAdjustment.ts as Rev. December 2024 Form 8986 Part V column (g), 'Reviewed year adjustments net of approved modifications') rather than row.asCorrected (column (h), 'As corrected'). Form 8986 itself is not in the reference corpus; the Form 8978 instructions retain stale column letters from an earlier Form 8986 revision, and it is unclear whether 'net of any approved modifications' applies only to section 6225(c)(2) amended-return/pull-in modifications (harmonizing with 26 CFR § 301.6226-3(b)(2)(ii)) or conflicts with 26 CFR §§ 301.6225-2(b) and 301.6226-2(f)(2) for other modifications.
- Effect: Using literal Rev. Dec. 2024 Form 8986 column (h) ('As corrected') on a partner with $42,000 previously reported and a $10,000 adjustment would enter $52,000 instead of $10,000 ($42,000 overstated on Schedule A line 2 and Form 8978 line 1b); conversely, netting a $3,000 non-amended-return modification against a $10,000 adjustment would understate Schedule A line 1a by $3,000 compared to disregarding modifications under 26 CFR § 301.6226-2(f)(2).
- Who meets this: common
- Code: `engine/src/federal/8978-schedule-a/rows.ts:206`
- Note from the check: Verified: Form 8978 instructions cite stale Form 8986 Part V column letters, Form 8986 is absent from the reference corpus, and 'net of any approved modifications' is unclear against 26 CFR §§ 301.6225-2(b) and 301.6226-2(f)(2).

**8978-schedule-a-F7** (high confidence). Instructions Example 3 states wrong reporting year (attaching 2023-received Forms 8986 to 2024 Form 1040).

- Text, `irs-8978-inst-2025::sec::example-3-completing-forms-8978-and-schedules-a-for::b01`: "On May 15, 2023, Frank received a Form 8986 related to an AAR that was filed by a partnership in which he is a partner. This Form 8986 reflects an increase of $5,000 to Frank's share of other deductions. On June 12, 2023, he received a Form 8986 related to an audit, showing an additional $10,000 in income."
- Text, `irs-8978-inst-2025::sec::example-3-completing-forms-8978-and-schedules-a-for::b02`: "Frank attaches the forms to his 2024 Form 1040 and includes payment of the additional $1,200 in tax, following the Instructions for Form 1040 with regard to amounts from Form 8978."
- Text, `usc-26-2025::sec::s6226::b-1`: "each partner's tax imposed by chapter 1 for the taxable year which includes the date the statement was furnished under subsection (a) shall be adjusted by the aggregate of the correction amounts"
- Text, `cfr-26-2025::sec::s301.6226-3::a`: "for the taxable year that includes the date a statement was furnished in accordance with § 301.6226-2 (the reporting year) is increased by the additional reporting year tax, or if the additional reporting year tax is less than zero, decreased by such amount."
- Engine: Follows IRC §§ 6226(b)(1) and 6227(b)(2), 26 CFR §§ 301.6226-3(a) and 301.6227-3(a), and purpose-of-this-form::b07: reportingYearOf uses the calendar year of Form 8986 Part II item G (dateFurnished), so Forms 8986 furnished in 2023 belong to the 2023 return and are excluded from 2024/2025.
- Effect: Following Example 3's year-rollover error would shift a $10,000 audit income adjustment and $5,000 AAR deduction adjustment ($1,200 net additional reporting year tax) from the 2023 return to the 2024 return.
- Who meets this: common
- Code: `engine/src/federal/8978/plan.ts:78`
- Note from the check: Verified: Example 3 attaches Forms 8986 received in 2023 to a 2024 Form 1040, contradicting IRC §§ 6226(b)(1)/6227(b)(2) and 26 CFR §§ 301.6226-3(a)/301.6227-3(a); engine follows the statute and regulations.

**8978-schedule-a-F8** (high confidence). Instructions overflow note misidentifies Schedule A (Form 8978) as 'Schedule A (Form 8986)'.

- Text, `irs-8978-inst-2025::sec::completing-form-8978-and-schedule-a::b03`: "Note. If all of the adjustments from Forms 8986 cannot fit on one Schedule A (Form 8986), multiple Schedules A can be attached. If more than one Schedule A is needed, enter the totals from all Schedule A lines 2, 4, and 6 on the corresponding Form 8978 lines 1b, 3b, and 9b, respectively."
- Engine: Implements overflow on Schedule A (Form 8978) (engine/src/federal/8978-schedule-a/pages.ts:70), emitting additional Schedule A (Form 8978) pages whenever any part exceeds 7 printed lines and carrying the combined totals across all pages to Form 8978 lines 1b, 3b, and 9b.
- Effect: no dollars
- Who meets this: rare
- Code: `engine/src/federal/8978-schedule-a/pages.ts:70`
- Note from the check: Verified: overflow note in completing-form-8978-and-schedule-a::b03 misprints 'Schedule A (Form 8986)' for 'Schedule A (Form 8978)'; engine overflows onto Schedule A (Form 8978).

## Candidates the check rejected

- **8978-schedule-a-F5**: Instructions disagree on AAR Tracking Number column versus issuing-entity EIN; engine follows column hierarchy. Rejected: Printing-only text column (Tracking number) with zero dollar impact; both readings produce the same dollar result in every reachable case, both passages are inside the same Form 8978 instructions (with completing-form-8978-and-schedule-a::b04 naming no field), and both yield the issuing entity's EIN whenever an AAR Form 8986 lacks a tracking or audit control number.
