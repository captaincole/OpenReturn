# Form 8865-SCHEDULE-G — Law Audit Findings

Back to [findings index](../findings.md) | [tracking](../tracking.md)

- **Form folder:** `8865-schedule-g`
- **Audit date:** 2026-12-04
- **Kept findings:** 4 Class 1 / 3 Class 2 / 7 Class 3 / 0 Class 4 (14 total)
- **Worked examples in the instructions:** 1

## Class 1: the texts agree and the engine does something else or less

**8865-schedule-g-F1** (high confidence). Multiple Category 1 filers and constructive-owners exceptions suppress required Schedule G filing.

- Text, `irs-8865-inst-2025::sec::exceptions-to-filing::b02`: "Caution: A U.S. person who qualifies for this exception to the Category 1 filing requirement would still have to file a separate Form 8865 if that person is also subject to the filing requirements of Category 3 or 4. This separate Form 8865 would include all the information required for a"
- Text, `irs-8865-inst-2025::sec::exceptions-to-filing::b03`: "transferor who must report certain information for a section 721(c) partnership for the year of contribution and subsequent years, pursuant to Regulations section 1.721(c)-6, in addition to the "Controlled Foreign Partnership Reporting" statement."
- Text, `cfr-26-2025::sec::s1.721(c)-6::b-1`: "This paragraph (b) describes the procedural and reporting requirements that a U.S. transferor (as defined § 1.721(c)-1(b)(18)(i)) must satisfy in applying the gain deferral method."
- Text, `cfr-26-2025::sec::s1.6038b-2::a-1-iii`: "The United States person is a U.S. transferor (as defined in § 1.721(c)-1(b)(18)) that makes a gain deferral contribution and is required to report under § 1.721(c)-6(b)(2)."
- Engine: needsScheduleG requires filesForm8865(partnership), which calls anyCategory(categoriesFiled(partnership)) in engine/src/federal/8865/categories.ts:99-115. When filingException is 'multiple_category_1_filers' (or 'constructive_owners' with ownsDirectInterest false), categoriesFiled sets category1 to false. If the U.S. transferor has no Category 3 or 4 trigger in the current year (such as an annual reporting year with contributionThisYear false and methodAppliedThisYear true), filesForm8865 returns false, so needsScheduleG returns false and Schedule G is silently omitted.
- Effect: No dollars on Form 1040 (Schedule G is informational), but a U.S. transferor in an annual reporting year who relies on the multiple Category 1 filers or constructive-owners exception silently omits a required Form 8865 and Schedule G, exposing the taxpayer to failure-to-comply acceleration of remaining built-in gain under 26 CFR § 1.721(c)-4(b)(2) and section 6038B penalties.
- Who meets this: Rare (U.S. transferors under the section 721(c) gain deferral method who share Category 1 control with another U.S. filer or hold only constructive ownership).
- Code: `engine/src/federal/8865-schedule-g/resolveInfo.ts:43`
- Note from the check: Verified in engine/src/federal/8865-schedule-g/resolveInfo.ts:43-52 and engine/src/federal/8865/categories.ts:31-34, 99-115: needsScheduleG requires filesForm8865(partnership), and categoriesFiled clears category1 under filingException 'multiple_category_1_filers' or 'constructive_owners' (with ownsDirectInterest false). In an annual reporting year with no Category 3 or 4 trigger, filesForm8865 returns false and silently suppresses required Schedule G filing, contrary to irs-8865-inst-2025::sec::exceptions-to-filing::b02-b04, 26 CFR § 1.721(c)-6(b)(1)-(3), and 26 CFR § 1.6038B-2(a)(1)(iii).

**8865-schedule-g-F3** (high confidence). Acceleration event (Part I col 7(a)) does not require deferralEnds or accelerationGain, leaving Part II cols (b) and (d) wrong when omitted.

- Text, `irs-8865-schg-face-2025::sec::face-part-ii::b01`: "(a) (b) (c) (d) (e) Part I, Remaining built‐in gain at Remaining built‐in gain at Remedial income allocated Gain recognized Gain recognized line beginning of tax year end of tax year"
- Text, `cfr-26-2025::sec::s1.721(c)-4::c-1`: "The U.S. transferor must recognize gain in an amount equal to the remaining built-in gain that would have been allocated to the U.S. transferor if the section 721(c) partnership had sold the section 721(c) property immediately before the acceleration event for fair market value."
- Text, `cfr-26-2025::sec::s1.721(c)-4::c-2`: "The section 721(c) property will no longer be subject to the gain deferral method."
- Text, `cfr-26-2025::sec::s1.721(c)-3::b-2`: "(2) Upon an acceleration event, the U.S. transferor recognizes an amount of gain equal to the remaining built-in gain with respect to the section 721(c) property or an amount of gain required to be recognized under § 1.721(c)-5(d) or (e), as applicable."
- Engine: methodEnds (lines.ts:139-142) ends the gain deferral method automatically for events.termination and events.section367Transfer, but for events.acceleration relies solely on property.deferralEnds === true. Although foreignPartnershipScheduleG.ts:88 comments that deferralEnds is asked after an acceleration event, missingPropertyAnswers (foreignPartnershipScheduleG.ts:182-195) requires neither deferralEnds nor accelerationGain when events.acceleration is true. Conversely, accelerationGain and section367Gain are printed in Part II columns (d)/(e) and subtracted from column (b) even when the corresponding column 7(a)/7(e) event checkboxes are unchecked (lines.ts:127, 170-171; page1.ts:115-116).
- Effect: No dollars on Form 1040 (Schedule G is informational); on Schedule G Part II, for a property with $100,000 remaining built-in gain ($0 cost recovery decrease) that has a full acceleration event (events.acceleration: true) when FMV declined so hypothetical-sale gain in col (d) is $60,000, omitting deferralEnds prints $40,000 in col (b) instead of $0; omitting both deferralEnds and accelerationGain leaves col (d) blank and prints $100,000 in col (b) instead of $0, with no missing-input warning.
- Who meets this: Rare (Schedule G filers with an acceleration event who omit the optional deferralEnds or accelerationGain field).
- Code: `engine/src/federal/8865-schedule-g/lines.ts:139`
- Note from the check: Verified in engine/src/federal/8865-schedule-g/lines.ts:119-142, 170-181 and engine/src/facts/kinds/foreignPartnershipScheduleG.ts:86-92, 170-198: missingPropertyAnswers requires neither deferralEnds (despite the comment at line 88) nor accelerationGain when events.acceleration is true, so omitting them on a full acceleration event (26 CFR § 1.721(c)-4(c)(1)-(2)) leaves Part II col (d) blank and/or prints non-zero remaining built-in gain in Part II col (b) instead of $0. Conversely, lines.ts:170-171 does not gate accelerationGain or section367Gain on events.acceleration / events.section367Transfer (unlike disposedPercent at lines.ts:180-181), so stated gains print in cols (d)/(e) and reduce col (b) even when cols 7(a)/7(e) are unchecked. Subsumes cross-slice duplicate F12 (and covers R28, R30, R68, and R71).

**8865-schedule-g-F10** (high confidence). Part I col 7 / Part V lines 1–5 'Yes' does not trigger Schedule H or flag missing schedule_h fact.

- Text, `irs-8865-inst-2025::sec::note-schedule-o-transfer-of-property-to-a-foreign::b02`: "If a box is checked for any reportable section 721(c) property listed, check "Yes" on the corresponding line in Part V of Schedule G and complete Schedule H. See the Part V instructions below."
- Text, `irs-8865-inst-2025::sec::lines-1-through-6b::b01`: "If the answer is "Yes" to any of the questions on lines 1 through 6b of Part V, also complete and attach Schedule H (Form 8865). See the separate instructions later for Schedule H."
- Text, `cfr-26-2025::sec::s1.721(c)-6::b-3-i`: "For each deferral contribution, the U.S. transferor must report the following information on Schedule G and Schedule H (for each Schedule, with respect to Form 8865), as applicable:"
- Engine: page2.ts:56–62 checks 'Yes' on Part V lines 1–5 when any property checks Part I column 7(a)–(e), but resolve8865ScheduleGInfo (8865-schedule-g/resolveInfo.ts:96–123) records no missing input or warning for Schedule H, and resolve8865ScheduleHInfo (8865-schedule-h/resolveInfo.ts:93–105) sets mustFile['form-8865-schedule-h'] solely from foreign_partnership.<slug>.schedule_h facts without checking Schedule G's events.
- Effect: No dollars (Schedule H is informational), but a U.S. transferor reporting an acceleration, termination, successor, partial-interest disposition, or section 367 event on Schedule G without a separately recorded schedule_h fact silently omits required Schedule H (Form 8865) (mustFile['form-8865-schedule-h'] stays false).
- Who meets this: common among Schedule G filers with any column 7(a)–(e) event when a separate schedule_h fact is omitted
- Code: `engine/src/federal/8865-schedule-h/resolveInfo.ts:93`
- Note from the check: Verified in engine/src/federal/8865-schedule-g/page2.ts:48-62, engine/src/federal/8865-schedule-g/resolveInfo.ts:96-123, and engine/src/federal/8865-schedule-h/resolveInfo.ts:93-107: checking Part I column 7(a)-(e) / Part V lines 1-5 'Yes' on Schedule G neither triggers mustFile['form-8865-schedule-h'] nor reports a missing foreign_partnership.<slug>.schedule_h input, silently omitting required Schedule H when no separate schedule_h fact is recorded. Covers R35 (duplicate F2 rejected), R64, and R84.

**8865-schedule-g-F11** (high confidence). Part II column (b) understates reduction for section 734 partial acceleration events when section 731(a) gain applies.

- Text, `irs-8865-inst-2025::sec::part-ii::b01`: "Column (b). Remaining built-in gain at end of tax year. For a reportable section 721(c) property, enter the amount of remaining built-in gain at the end of the tax year, figured under the gain deferral method."
- Text, `cfr-26-2025::sec::s1.721(c)-1::b-13`: "Remaining built-in gain is, with respect to section 721(c) property subject to the gain deferral method, the built-in gain reduced by decreases in the difference between the property's book value and adjusted tax basis,"
- Text, `cfr-26-2025::sec::s1.721(c)-5::d-3`: "the U.S. transferor must recognize an amount of gain (but not in excess of the remaining built-in gain) equal to the positive basis adjustment to the section 721(c) property under section 734, reduced (but not below zero) by the amount of gain recognized by the U.S. transferor (or a member of its consolidated group (as defined in § 1.1502-1(h))) under section 731(a). In these cases, the partnership will not increase its basis under § 1.721(c)-4(c)(2) by the amount of gain recognized by the U.S. transferor."
- Engine: remainingAtEnd (lines.ts:119–128) computes atLeast(0, start - decrease - sum(accelerationGain) - sum(section367Gain)) where decrease is cost-recovery difference only. It has no input or guard for a positive section 734 basis adjustment under § 1.721(c)-5(d)(3), so it subtracts only accelerationGain (column (d)) instead of the full section 734 basis increase that reduced the book-tax difference.
- Effect: For land with $100,000 beginning remaining built-in gain, a $60,000 positive section 734 basis adjustment, and $15,000 section 731(a) gain ($45,000 partial acceleration gain in col (d)), year-end remaining built-in gain under § 1.721(c)-1(b)(13) is $40,000 ($100,000 − $60,000), but the engine prints $55,000 ($100,000 − $45,000) in Part II col (b) — $15,000 too high (no Form 1040 tax change because Schedule G is informational).
- Who meets this: rare (section 721(c) partnerships with a section 734(b) positive basis adjustment where the U.S. transferor also recognizes section 731(a) gain)
- Code: `engine/src/federal/8865-schedule-g/lines.ts:127`
- Note from the check: Verified in engine/src/federal/8865-schedule-g/lines.ts:85-86, 119-128 and engine/src/facts/kinds/foreignPartnershipScheduleG.ts:51-103 against 26 CFR § 1.721(c)-1(b)(13)(i) and § 1.721(c)-5(d)(3): a positive section 734 basis adjustment reduces the book-tax difference by the full adjustment (with no § 1.721(c)-4(c)(2) basis increase for recognized partial-acceleration gain), while accelerationGain (Part II col (d)) is reduced by any section 731(a) gain recognized by the U.S. transferor. Because remainingAtEnd subtracts only costRecovery book-minus-tax decrease and accelerationGain with no input or guard for section 734 adjustments, Part II col (b) is overstated by the section 731(a) gain offset.

## Class 2: two texts disagree and the engine follows one

**8865-schedule-g-F4** (high confidence). Part V line 6a face disagrees with instructions and regulations on listing non-deferred section 721(c) contributions in Parts I–IV.

- Text, `irs-8865-schg-face-2025::sec::face-part-v::b02`: "6 a Was any additional section 721(c) property contributed to the section 721(c) partnership during the tax year? If "Yes," complete Schedule O, include each contributed property in Part I above and information with respect to the property in Parts II–IV above, and complete line 6b"
- Text, `irs-8865-inst-2025::sec::general-instructions-2::b01`: "On Schedule G, information must be provided for section 721(c) property that was (a) contributed to the partnership in a gain deferral contribution that occurred during the current tax year; or (b) contributed to the partnership in a gain deferral contribution that occurred during a prior tax year,"
- Text, `cfr-26-2025::sec::s1.721(c)-6::b-3-iv`: "(iv) On Schedule O (Form 8865), a description of all section 721(c) property contributed by the U.S. transferor to the section 721(c) partnership (including pursuant to a contribution described in § 1.721(c)-2(d)(1)) during the taxable year to which the gain deferral method is not applied; and"
- Engine: Follows the Form 8865 instructions and 26 CFR § 1.721(c)-6(b)(3)(iv) (DECISIONS.md 8865-schedule-g-2; foreignPartnershipScheduleG.ts:114-125): Part I lists only reportable section 721(c) properties under the gain deferral method, excluding additional section 721(c) property contributed without the gain deferral method, while Part V line 6a copies a stated boolean (page2.ts:63-66).
- Effect: No dollars on Form 1040 (Schedule G is informational); on Schedule G itself, if a taxpayer contributes additional section 721(c) property with $200,000 FMV and $50,000 basis ($150,000 built-in gain) without the gain deferral method (line 6a 'Yes', line 6b 'No'), the engine omits it from Parts I–IV ($0 reported on Schedule G), whereas the literal form face would add $200,000 FMV, $50,000 basis, and $150,000 built-in gain to Part I (and potentially shift FMV ordering, line 4a, and Part II totals).
- Who meets this: Rare (U.S. transferors with an existing gain deferral method who contribute additional section 721(c) property without applying the gain deferral method).
- Code: `engine/src/facts/kinds/foreignPartnershipScheduleG.ts:114`
- Note from the check: Verified in irs-8865-schg-face-2025::sec::face-part-v::b02 vs irs-8865-inst-2025::sec::general-instructions-2::b01 and 26 CFR § 1.721(c)-6(b)(3)(iv): Schedule G Part V line 6a face directs including every additionally contributed section 721(c) property in Parts I-IV (even when line 6b is 'No'), whereas the instructions restrict Parts I-IV to 'reportable section 721(c) properties' under the gain deferral method and § 1.721(c)-6(b)(3)(iv) routes non-deferred contributions to Schedule O. Engine follows instructions/regulations (DECISIONS.md 8865-schedule-g-2; foreignPartnershipScheduleG.ts:114-125).

**8865-schedule-g-F13** (high confidence). Instructions require remedial allocation method unconditionally, omitting regulation's ECI alternative.

- Text, `irs-8865-inst-2025::sec::part-ii::b02`: "When the gain deferral method applies to a section 721(c) property, the partnership must use the remedial allocation method described in Regulations section 1.704-3(d) for the property. See Regulations section 1.721(c)-3(b)(1)(i)(A)."
- Text, `cfr-26-2025::sec::s1.721(c)-3::b-1`: "(1) Either— (i) Both— (A) The section 721(c) partnership adopts the remedial allocation method described in § 1.704-3(d) with respect to the section 721(c) property; and (B) The section 721(c) partnership applies the consistent allocation method provided in paragraph (c) of this section; or (ii)"
- Engine: Follows the regulation: lines.ts:194 and foreignPartnershipScheduleG.ts:83,193 accept any finite stated remedialIncome (including $0) without requiring remedial allocations on ECI property that satisfies the § 1.721(c)-3(b)(1)(ii) treaty-waiver alternative.
- Effect: For depreciable ECI property with $100,000 built-in gain (FMV $100,000, basis $0, 10-year recovery) contributed to a 50/50 partnership with treaty waivers under § 1.721(c)-3(b)(1)(ii), the regulation permits the traditional method ($0 annual remedial income in Part II col (c) and on Schedule K-1), whereas the instructions' literal rule would require $5,000/year of remedial income to the U.S. transferor.
- Who meets this: rare (section 721(c) ECI property relying on the § 1.721(c)-3(b)(1)(ii) treaty-waiver alternative)
- Code: `engine/src/federal/8865-schedule-g/lines.ts:194`
- Note from the check: Verified in irs-8865-inst-2025::sec::part-ii::b02 vs 26 CFR § 1.721(c)-3(b)(1): instructions state unconditionally that the partnership must use the remedial allocation method when the gain deferral method applies (citing only § 1.721(c)-3(b)(1)(i)(A)) and omit the ECI/treaty-waiver alternative in § 1.721(c)-3(b)(1)(ii) under which remedial allocations are not required. Engine accepts any finite stated remedialIncome including $0 (lines.ts:194, foreignPartnershipScheduleG.ts:83, 193), following the regulation.

**8865-schedule-g-F14** (high confidence). Instructions require consistent allocation method unconditionally, omitting regulation's ECI alternative and exceptions.

- Text, `irs-8865-inst-2025::sec::part-iii::b02`: "and see Regulations section 1.721(c)-3(c) for a rule requiring that the partnership apply the consistent allocation method when the gain deferral method applies."
- Text, `cfr-26-2025::sec::s1.721(c)-3::b-1`: "(1) Either— (i) Both— (A) The section 721(c) partnership adopts the remedial allocation method described in § 1.704-3(d) with respect to the section 721(c) property; and (B) The section 721(c) partnership applies the consistent allocation method provided in paragraph (c) of this section; or (ii)"
- Text, `cfr-26-2025::sec::s1.721(c)-3::c-4`: "(4) Exceptions to the consistent allocation method— (i) Regulatory allocations. A regulatory allocation (as defined in § 1.721(c)-1(b)(10)) of book income, gain, deduction, or loss with respect to section 721(c) property that otherwise would fail to satisfy paragraph (c)(1) of this section is"
- Engine: Follows the regulation: page2.ts:16–34 and foreignPartnershipScheduleG.ts:153–167 read and print Part III percentages independently for income, gain, deduction, and loss without enforcing equal U.S. transferor percentages across items, accommodating both § 1.721(c)-3(b)(1)(ii) ECI property and § 1.721(c)-3(c)(4) exceptions.
- Effect: On ECI property qualifying under § 1.721(c)-3(b)(1)(ii) with $100,000 book income and $40,000 book deductions, allocating 60% of income ($60,000) and 40% of deductions ($16,000) to the U.S. transferor is permitted under the regulation ($44,000 net allocation), whereas a uniform 60% allocation under the instructions' literal rule would allocate $24,000 of deductions ($8,000 difference / $36,000 net).
- Who meets this: rare (section 721(c) ECI property under § 1.721(c)-3(b)(1)(ii) or property with § 1.721(c)-3(c)(4) regulatory allocations or creditable foreign tax expenditures)
- Code: `engine/src/federal/8865-schedule-g/page2.ts:16`
- Note from the check: Verified in irs-8865-inst-2025::sec::part-iii::b02 vs 26 CFR § 1.721(c)-3(b)(1)(ii) and § 1.721(c)-3(c)(4): instructions state unconditionally that the partnership must apply the consistent allocation method when the gain deferral method applies, omitting both the ECI/treaty-waiver alternative in § 1.721(c)-3(b)(1)(ii) and the regulatory-allocation and CFTE exceptions in § 1.721(c)-3(c)(4). Engine accepts independent Part III percentages per item (page2.ts:16-34, foreignPartnershipScheduleG.ts:153-167), following the regulation.

## Class 3: a text is unclear, in error, or not in the library

**8865-schedule-g-F5** (high confidence). Who Must File instructions cite nonexistent Regulations section 1.721(c)-6(b)(3)(xi) for tiered-partnership annual reporting.

- Text, `irs-8865-inst-2025::sec::who-must-file::b02`: "A U.S. transferor that is required to provide information for a partnership under Regulations sections 1.721(c)-6(b) (2)(iv) and 1.721(c)-6(b)(3)(xi) must file a separate Form 8865 (along with all necessary schedules and attachments) for each partnership treated as a U.S. transferor"
- Text, `cfr-26-2025::sec::s1.721(c)-6::b-3-v`: "The information required in paragraphs (c)(2) and (3) of this section for related foreign persons that are direct or indirect partners in the section 721(c) partnership and the section 721(c) partnership itself (if any)."
- Engine: 26 CFR § 1.721(c)-6(b)(3) ends at subdivision (v) and has no (b)(3)(xi); the annual reporting cross-reference to paragraph (c)(2) is § 1.721(c)-6(b)(3)(v). The engine supports tiered partnerships by producing one Schedule G copy per qualifying foreign_partnership fact (spec.ts:15-18) and printing a stated usTransferorName when provided (page1.ts:40-42).
- Effect: no dollars
- Who meets this: Rare (tiered section 721(c) partnership structures).
- Code: `engine/src/federal/8865-schedule-g/spec.ts:15`
- Note from the check: Verified official-text wrong cross-reference in irs-8865-inst-2025::sec::who-must-file::b02 against cfr-26-2025::sec::s1.721(c)-6::b-3-*: 26 CFR § 1.721(c)-6(b)(3) ends at subdivision (v) and has no (b)(3)(xi); the annual reporting reference to paragraph (c)(2) is § 1.721(c)-6(b)(3)(v). Engine handles tiered partnerships per spec.ts:15-18 and page1.ts:40-42.

**8865-schedule-g-F6** (high confidence). Part V line 7b on Schedule G face cites nonexistent Regulations section 1.721-6(b)(3)(vi).

- Text, `irs-8865-schg-face-2025::sec::face-part-v::b03`: "neither the section 721(c) partnership nor any such partner has made any claim under an income tax convention to an exemption from U.S. income tax or a reduced rate of U.S. income taxation on income derived from the use of section 721(c) property? See Regulations section 1.721‐6(b)(3)(vi)"
- Text, `cfr-26-2025::sec::s1.721(c)-6::b-3-i-G`: "all income from the section 721(c) property allocated to the partners during the taxable year remained subject to taxation as income effectively connected with the conduct of a trade or business within the United States (under either section 871 or 882)"
- Engine: The Schedule G face citation omits '(c)' (no 26 CFR § 1.721-6 exists) and cites nonexistent subdivision (b)(3)(vi) (§ 1.721(c)-6(b)(3) ends at (v)); the annual ECI and no-treaty-claim declaration is in 26 CFR § 1.721(c)-6(b)(3)(i)(G). The engine prints the stated incomeRemainedEffectivelyConnected boolean on Part V line 7b when line 7a is true and leaves line 7b blank when line 7a is false (page2.ts:75-79).
- Effect: no dollars
- Who meets this: Rare (section 721(c) filers using the ECI/treaty-waiver alternative).
- Code: `engine/src/federal/8865-schedule-g/page2.ts:75`
- Note from the check: Verified official-text wrong cross-reference on Schedule G face (irs-8865-schg-face-2025::sec::face-part-v::b03): prints 'Regulations section 1.721-6(b)(3)(vi)', omitting '(c)' (no 26 CFR § 1.721-6 exists) and citing nonexistent subdivision (b)(3)(vi) (§ 1.721(c)-6(b)(3) ends at (v); the annual ECI/no-treaty declaration is 26 CFR § 1.721(c)-6(b)(3)(i)(G)). Engine prints incomeRemainedEffectivelyConnected on line 7b when line 7a is true (page2.ts:75-79).

**8865-schedule-g-F7** (high confidence). General Instructions err by stating Part V is property-by-property.

- Text, `irs-8865-inst-2025::sec::general-instructions-2::b01`: "In Parts I through V, information must be provided on a property-by-property basis."
- Text, `irs-8865-inst-2025::sec::part-v::b01`: "Part V provides questions relating to whether certain events have occurred in the current tax year for one or more reportable section 721(c) properties and information relating to treaty benefits."
- Engine: General Instructions state Parts I through V are property-by-property, whereas Part V asks aggregate Yes/No questions across all reportable properties (only Parts I–IV have property-by-property rows). The engine prints property-by-property rows in Parts I–IV (page1.ts:56-118, page2.ts:16-45) and aggregate Yes/No answers across all properties in Part V (lines.ts:291-292, page2.ts:56-80).
- Effect: no dollars
- Who meets this: Common among Schedule G filers reading the instructions.
- Code: `engine/src/federal/8865-schedule-g/page2.ts:56`
- Note from the check: Verified official-text error in irs-8865-inst-2025::sec::general-instructions-2::b01: states 'In Parts I through V, information must be provided on a property-by-property basis,' whereas Part V consists solely of aggregate Yes/No questions across all reportable properties (only Parts I-IV are property-by-property; confirmed in irs-8865-inst-2025::sec::part-v::b01 and face-part-v::b01). Engine populates Parts I-IV per property and Part V in aggregate (page1.ts:56-118, page2.ts:16-80).

**8865-schedule-g-F9** (high confidence). 2025 Instructions omit guidance for Schedule G header 'Name of U.S. transferor (see instructions)' and successor checkboxes.

- Text, `irs-8865-schg-face-2025::sec::face-header::b01`: "Name of U.S. transferor (see instructions)"
- Text, `irs-8865-schg-face-2025::sec::face-header::b01`: "Successor partnership Name of U.S. transferor (see instructions) Filing year: (see instructions) Successor U.S. transferor"
- Engine: The 2025 Instructions for Form 8865 contain no text explaining 'Name of U.S. transferor (see instructions)', 'Successor partnership', or 'Successor U.S. transferor'. The engine prints a stated usTransferorName when provided (e.g., an upper-tier partnership treated as U.S. transferor) and otherwise defaults to filerName (page1.ts:40-42), and checks each successor box from its required boolean flag (page1.ts:36-38, 43-45).
- Effect: no dollars
- Who meets this: Common (every Schedule G filer completes the header).
- Code: `engine/src/federal/8865-schedule-g/page1.ts:36`
- Note from the check: Verified in irs-8865-schg-face-2025::sec::face-header::b01 and full-text search of irs-8865-inst-2025: the 2025 Form 8865 instructions omit all guidance for the dangling 'Name of U.S. transferor (see instructions)' header field and for the 'Successor partnership' and 'Successor U.S. transferor' header checkboxes. Engine defaults usTransferorName to filerName and prints both successor boxes from required booleans (page1.ts:36-45).

**8865-schedule-g-F15** (high confidence). Instructions erroneously refer to Part II Total row as 'line 4a'.

- Text, `irs-8865-inst-2025::sec::part-ii::b01`: "On line 4a, provide the total amounts in each column for all reportable section 721(c) property, including property listed on an attached statement."
- Text, `irs-8865-schg-face-2025::sec::face-part-ii::b01`: "Total* * Total must include any amounts included on an attached statement. See instructions."
- Engine: Populates the Part II 'Total' row (0.part2.total_col_a through 0.part2.total_col_e in page1.ts:121–127, computed by partIITotals in lines.ts:261–269) with the sum across all reportable section 721(c) properties including overflow lines 5+, reading the instructions' 'line 4a' as the Part II 'Total' row.
- Effect: no dollars
- Who meets this: common (every Schedule G filer)
- Code: `engine/src/federal/8865-schedule-g/page1.ts:121`
- Note from the check: Verified official-text error in irs-8865-inst-2025::sec::part-ii::b01 against irs-8865-schg-face-2025::sec::face-part-ii::b01: instructions direct entering totals 'On line 4a', whereas Part II has no line 4a and instead has a 'Total*' row (line 4a is in Part I). Engine populates the Part II 'Total' row across all reportable properties including overflow lines 5+ (page1.ts:121-127, lines.ts:261-269).

**8865-schedule-g-F16** (high confidence). Instructions for Part II column (e) twice misname it 'column 5'.

- Text, `irs-8865-inst-2025::sec::part-ii::b02`: "Column (e). Gain recognized due to section 367 transfer. For a reportable section 721(c) property, enter the amount of gain recognized by the U.S. transferor pursuant to Regulations section 1.721(c)-5(e)"
- Text, `irs-8865-inst-2025::sec::part-ii::b02`: "Gain recognized under section 367 should not be included in column 5. Instead, column 5 should list only the amount of gain recognized pursuant to Regulations section 1.721(c)-5(e)"
- Engine: Reads 'column 5' as Part II column (e) and prints the stated section367Gain (rounded to whole dollars) in 0.part2.<n>_col_e (page1.ts:116, lines.ts:171,196).
- Effect: no dollars
- Who meets this: rare (section 721(c) property transferred to a foreign corporation in a section 367 transaction)
- Code: `engine/src/federal/8865-schedule-g/page1.ts:116`
- Note from the check: Verified official-text error in irs-8865-inst-2025::sec::part-ii::b02: instructions for Part II column (e) twice misname it 'column 5' (Part II columns are lettered (a)-(e); column 5 is Part I's ECI checkbox). Engine maps section367Gain to Part II column (e) (page1.ts:116, lines.ts:171, 196).

**8865-schedule-g-F17** (high confidence). Schedule G face and instructions erroneously cite 'lines 1 through 6b' for Schedule H when Schedule H only covers lines 1–5.

- Text, `irs-8865-inst-2025::sec::lines-1-through-6b::b01`: "If the answer is "Yes" to any of the questions on lines 1 through 6b of Part V, also complete and attach Schedule H (Form 8865). See the separate instructions later for Schedule H."
- Text, `irs-8865-schg-face-2025::sec::face-part-v::b01`: "Part V Additional Information (see instructions). If "Yes" to any question 1 through 6b below, complete Schedule H."
- Text, `irs-8865-inst-2025::sec::schedule-h-form-8865-acceleration::b01`: "General instructions. Complete all Parts of Schedule H that correspond to the box or boxes checked in Schedule G, Part I, column 7, and the related line on Part V checked "Yes.""
- Engine: Populates Part V lines 6a and 6b from stated booleans (page2.ts:63–72) and does not require Schedule H solely because line 6a or 6b is 'Yes' (Schedule H has only Parts I–V corresponding to Schedule G Part V lines 1–5 / Part I columns 7(a)–(e), with no part for additional contributions).
- Effect: no dollars
- Who meets this: common among Schedule G filers who contribute additional section 721(c) property during the year without any Part V lines 1–5 event
- Code: `engine/src/federal/8865-schedule-g/page2.ts:63`
- Note from the check: Verified official-text error in irs-8865-schg-face-2025::sec::face-part-v::b01 and irs-8865-inst-2025::sec::lines-1-through-6b::b01 against irs-8865-schh-face-2025 and irs-8865-inst-2025::sec::schedule-h-form-8865-acceleration::b01: Schedule G face and instructions state that answering 'Yes' to any of Part V lines 1 through 6b requires completing Schedule H, whereas Schedule H only has Parts I-V corresponding to Part V lines 1-5 / Part I columns 7(a)-(e) and no part for lines 6a-6b (additional property contributions). Covers both R35 (duplicate F8 rejected) and R84.

## Candidates the check rejected

- **8865-schedule-g-F2**: Schedule G Part V lines 1 through 6b answered 'Yes' do not trigger Schedule H. Rejected: Exact cross-slice duplicate of 8865-schedule-g-F10 (Class 1). Kept F10, which more accurately scopes the missing Schedule H trigger to Part I col 7 / Part V lines 1-5 (since Schedule H has no part for lines 6a-6b, tracked separately in F17) and cites both the instructions and 26 CFR § 1.721(c)-6(b)(3)(i).
- **8865-schedule-g-F8**: Schedule G Part V states lines 1 through 6b trigger Schedule H, though Schedule H covers only lines 1 through 5. Rejected: Exact cross-slice duplicate of 8865-schedule-g-F17 (Class 3). Kept F17, which cites both the Schedule G face (face-part-v::b01) and the Schedule G instructions (lines-1-through-6b::b01) alongside the Schedule H instructions.
- **8865-schedule-g-F12**: Part II column (b) does not require deferralEnds when acceleration event (col 7(a)) is checked. Rejected: Cross-slice duplicate / subset of 8865-schedule-g-F3 (Class 1), which already captures the failure to require deferralEnds when events.acceleration is true alongside the failure to require accelerationGain and ungated printing/subtraction of accelerationGain and section367Gain.
