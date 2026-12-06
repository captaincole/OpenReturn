# Form 8865-SCHEDULE-H — Law Audit Findings

Back to [findings index](../findings.md) | [tracking](../tracking.md)

- **Form folder:** `8865-schedule-h`
- **Audit date:** 2026-12-04
- **Kept findings:** 2 Class 1 / 1 Class 2 / 7 Class 3 / 0 Class 4 (10 total)
- **Worked examples in the instructions:** 0

## Class 1: the texts agree and the engine does something else or less

**8865-schedule-h-F1** (high confidence). Recognized section 721(c) gain in Part I col (d) and Part V col (d) does not flow to Form 1040 and is unguarded.

- Text, `irs-8865-inst-2025::sec::part-i-3::b01`: "When an acceleration event occurs for a section 721(c) property, the U.S. transferor must recognize gain in an amount equal to remaining built-in gain in the property that would have been allocated to the U.S. transferor if the section 721(c) partnership had sold the section 721(c) property"
- Text, `cfr-26-2025::sec::s1.721(c)-4::c-1`: "The U.S. transferor must recognize gain in an amount equal to the remaining built-in gain that would have been allocated to the U.S. transferor if the section 721(c) partnership had sold the section 721(c) property immediately before the acceleration event for fair market value."
- Text, `cfr-26-2025::sec::s1.721(c)-4::b-4`: "A U.S. transferor may treat an acceleration event as having occurred with respect to section 721(c) property by both recognizing gain in an amount equal to the remaining built-in gain that would have been allocated to the U.S. transferor if the section 721(c) partnership had sold the section 721(c)"
- Text, `cfr-26-2025::sec::s1.721(c)-5::e`: "However, for the remaining portion of the property (if any), the U.S. transferor must recognize an amount of gain equal to the remaining built-in gain that would have been allocated to the U.S."
- Engine: Schedule H computes and prints recognized gain in Part I column (d) and Part V column (d) but sends no amounts to Form 1040, Form 4797, Form 8949, Schedule D, or Schedule G, and emits neither an unsupported guard nor a missing input when Part I column (d) or Part V column (d) is positive. As noted in QUESTIONS.md, even the engine's own bruan scenario omits these gains from Form 1040 because no separate sale fact is recorded.
- Effect: A U.S. transferor with a $200,000 acceleration gain in Part I column (d) or $120,000 section 367 transfer gain in Part V column (d) (with no separate sale fact entered) has $0 carried to Form 1040, understating taxable income by $200,000 (or $120,000) and federal income tax by $40,000-$74,000 (at 20% LTCG to 37% ordinary rates, before any 3.8% NIIT) with no warning or guard.
- Who meets this: Common for any taxpayer who triggers Schedule H Part I or Part V gain recognition (especially non-sale events such as deemed accelerations, partial regulatory allocations, section 734 distributions, or outbound transfers).
- Code: `engine/src/federal/8865-schedule-h/bindings.ts:4`
- Note from the check: Verified in bindings.ts:4, resolveInfo.ts:89-91, lines.ts:37-48,169-170, and QUESTIONS.md:17,55: Schedule H computes recognized section 721(c) gain in Part I col (d) and Part V col (d), but sends no amounts to Form 1040, Form 4797, Form 8949, Schedule D, or Schedule G, and emits neither a missing-input nor an unsupported guard when positive recognized gain has no separately entered sale fact (as in the bruan scenario, which omits $514,326 Part I col (d) and $170,938 Part V col (d) gain from Form 1040). Covers both Part I col (d) and Part V col (d) (including R72 / irs-8865-inst-2025::sec::part-v-2::b03).

**8865-schedule-h-F2** (high confidence). Schedule G Part I col 7(a)-(e) and Part V lines 1-5 'Yes' do not trigger Schedule H or flag a missing fact.

- Text, `irs-8865-inst-2025::sec::schedule-h-form-8865-acceleration::b01`: "Complete all Parts of Schedule H that correspond to the box or boxes checked in Schedule G, Part I, column 7, and the related line on Part V checked "Yes.""
- Text, `irs-8865-inst-2025::sec::lines-1-through-6b::b01`: "If the answer is "Yes" to any of the questions on lines 1 through 6b of Part V, also complete and attach Schedule H (Form 8865). See the separate instructions later for Schedule H. In addition, the corresponding checkboxes in Part I, columns 7(a) through 7(e), should be marked, as applicable."
- Text, `irs-8865-schg-face-2025::sec::face-part-v::b01`: "Part V Additional Information (see instructions). If "Yes" to any question 1 through 6b below, complete Schedule H."
- Engine: resolve8865ScheduleHInfo reads only foreign_partnership.<slug>.schedule_h facts and never inspects foreign_partnership.<slug>.schedule_g for property event flags (acceleration, termination, successor, taxDisposition, section367Transfer). If Schedule G checks Part I column 7(a)-(e) and answers 'Yes' on Part V lines 1-5 without a corresponding schedule_h fact (or omits a checked Part), Schedule H silently returns mustFile=false (or leaves that Part blank) with no missing input or unsupported guard.
- Effect: No direct Form 1040 tax dollars from Schedule H itself, but silently omitting a required Schedule H when Schedule G reports an event exposes the U.S. transferor to a section 6038B penalty of 10% of the contributed property's FMV (up to $100,000 unless intentional disregard—e.g., $100,000 on a $1,000,000 property) and potential acceleration under Regulations section 1.721(c)-4(b)(2).
- Who meets this: Common whenever a taxpayer records Schedule G event flags without separately recording a matching foreign_partnership.<slug>.schedule_h fact.
- Code: `engine/src/federal/8865-schedule-h/resolveInfo.ts:93`
- Note from the check: Verified in resolveInfo.ts:93-107 and QUESTIONS.md:14: resolve8865ScheduleHInfo reads only foreign_partnership.<slug>.schedule_h facts and never inspects foreign_partnership.<slug>.schedule_g for Part I col 7(a)-(e) / Part V lines 1-5 event flags. Checking any event on Schedule G without a matching schedule_h fact (or omitting a checked Part) silently sets mustFile=false (or leaves that Part blank) with no missing input or unsupported guard.

## Class 2: two texts disagree and the engine follows one

**8865-schedule-h-F3** (high confidence). Schedule G Part V lines 6a-6b require Schedule H while Schedule H has no part for additional contributions.

- Text, `irs-8865-schg-face-2025::sec::face-part-v::b01`: "Part V Additional Information (see instructions). If "Yes" to any question 1 through 6b below, complete Schedule H."
- Text, `irs-8865-inst-2025::sec::lines-1-through-6b::b01`: "If the answer is "Yes" to any of the questions on lines 1 through 6b of Part V, also complete and attach Schedule H (Form 8865)."
- Text, `irs-8865-inst-2025::sec::schedule-h-form-8865-acceleration::b01`: "Complete all Parts of Schedule H that correspond to the box or boxes checked in Schedule G, Part I, column 7, and the related line on Part V checked "Yes.""
- Engine: The engine follows Schedule H's structure and instructions rather than Schedule G Part V's literal '1 through 6b' directive: answering 'Yes' to Schedule G Part V line 6a or 6b (additional section 721(c) property contributed) without any Parts I-V event does not file Schedule H.
- Effect: No dollars; Schedule H has only Parts I-V (corresponding to Schedule G Part I col 7(a)-(e) and Part V lines 1-5) and no part for additional contributions, so following Schedule G's literal text would attach a Schedule H with all Parts I-V blank.
- Who meets this: Common for taxpayers making additional section 721(c) property contributions in a year with no acceleration or exception events (such as the engine's bryne scenario).
- Code: `engine/src/federal/8865-schedule-h/resolveInfo.ts:93`
- Note from the check: Verified in resolveInfo.ts:93-105, foreignPartnershipGainDeferralEvents.ts:241-250, and QUESTIONS.md:15 against irs-8865-schg-face-2025::sec::face-part-v::b01, irs-8865-inst-2025::sec::lines-1-through-6b::b01, and irs-8865-inst-2025::sec::schedule-h-form-8865-acceleration::b01: Schedule G face and instructions direct completing Schedule H if Part V lines 1 through 6b are 'Yes', whereas Schedule H instructions and structure cover only Parts I-V (Schedule G col 7(a)-(e) / Part V lines 1-5) and have no part for lines 6a-6b additional contributions. Engine follows Schedule H and does not file Schedule H on lines 6a-6b alone.

## Class 3: a text is unclear, in error, or not in the library

**8865-schedule-h-F4** (high confidence). Part I col (e) basis adjustment is unclear for a section 734 partial acceleration event.

- Text, `irs-8865-inst-2025::sec::part-i-3::b03`: "Column (e). Enter the amount that the section 721(c) partnership will increase its basis in the section 721(c) property as a result of the acceleration event. See Regulations sections 1.721(c)-4(c)(2) and 1.721(c)-5(d) in the case of a partial acceleration event."
- Text, `cfr-26-2025::sec::s1.721(c)-5::d-3`: "In these cases, the partnership will not increase its basis under § 1.721(c)-4(c)(2) by the amount of gain recognized by the U.S. transferor."
- Text, `cfr-26-2025::sec::s1.721(c)-6::b-3-i-C`: "the partnership's adjustment to its tax basis in the section 721(c) property,"
- Engine: For a partial_section_734 event, basisAdjustment enters the positive section 734 basis adjustment (floored at zero and rounded to whole dollars) rather than $0 (and rather than col (d) gain recognized), per decision 8865-schedule-h-1, reading Regulations section 1.721(c)-5(d)(3) as prohibiting a second basis increase under section 1.721(c)-4(c)(2) rather than making the distribution's section 734 adjustment zero.
- Effect: No tax dollars on Form 1040 (informational column); for a $95,500 positive section 734 basis adjustment (as in bruan), Part I col (e) prints $95,500 instead of $0 under the alternative reading that col (e) reports only a Regulations section 1.721(c)-4(c)(2) basis increase.
- Who meets this: Rare; affects U.S. transferors with a foreign partnership distribution triggering a positive section 734 basis adjustment to section 721(c) property.
- Code: `engine/src/federal/8865-schedule-h/lines.ts:67`
- Note from the check: Verified in lines.ts:50-72 and DECISIONS.md (8865-schedule-h-1) against irs-8865-inst-2025::sec::part-i-3::b03 and 26 CFR §§ 1.721(c)-5(d)(3), 1.721(c)-6(b)(3)(i)(C): texts are unclear on whether Part I col (e) for a section 734 partial acceleration event enters the positive section 734 basis adjustment itself (engine's choice: roundDollars(atLeast(0, event.section734Adjustment)), $95,500 in bruan) or $0 (since § 1.721(c)-5(d)(3) bars a § 1.721(c)-4(c)(2) basis increase).

**8865-schedule-h-F5** (high confidence). Part IV cols (c) and (d) instructions are unclear on percentage base, changing col (e) retained built-in gain.

- Text, `irs-8865-inst-2025::sec::part-iv-2::b02`: "Column (c). Enter the percentage of partnership interest that was disposed of in the event to which all gain or loss, if any, is recognized."
- Text, `irs-8865-inst-2025::sec::part-iv-2::b02`: "Column (d). Enter the percentage of the partnership interest (directly or indirectly through one or more partnerships) that the U.S. transferor retained immediately after the event."
- Text, `cfr-26-2025::sec::s1.721(c)-5::f`: "The principles of § 1.704-3(a)(7) will apply to determine the remaining built-in gain in section 721(c) property that is attributable to the portion of the interest in a section 721(c) partnership that is retained."
- Text, `cfr-26-2025::sec::s1.704-3::a-7`: "If the contributing partner transfers a portion of the partnership interest, the share of built-in gain or loss proportionate to the interest transferred must be allocated to the transferee partner."
- Engine: retainedShare treats both column (c) (disposedPercent) and column (d) (retainedPercent) as percentages of the entire section 721(c) partnership (decision 8865-schedule-h-3) and multiplies each property's pre-disposition remaining built-in gain by retainedPercent / (disposedPercent + retainedPercent). (Notably, Schedule G's interestDisposedPercent uses the opposite convention—a percentage of the transferor's own interest—without cross-checking Schedule H.)
- Effect: No direct current-year Form 1040 tax dollars (informational column), but changes Part IV col (e) retained built-in gain: for 6% in col (c) and 54% in col (d) on $1,470,000 remaining built-in gain, the engine reports 54/60 = 90% ($1,323,000), whereas reading col (c) as 6% of the transferor's own interest yields 94% ($1,381,800), a $58,800 difference.
- Who meets this: Rare; affects U.S. transferors making a fully taxable sale of part of a section 721(c) partnership interest.
- Code: `engine/src/federal/8865-schedule-h/lines.ts:137`
- Note from the check: Verified in lines.ts:127-140, DECISIONS.md (8865-schedule-h-3), foreignPartnershipGainDeferralEvents.ts:210-211, and 8865-schedule-g/lines.ts:152-156: Part IV cols (c)-(d) instructions (part-iv-2::b02) do not specify whether col (c) is a percentage of the entire partnership or of the transferor's own interest. Engine treats both cols (c) and (d) as percentages of the entire partnership (retainedPercent / (disposedPercent + retainedPercent), validating each in [0, 100] without checking (c) + (d) <= 100), changing col (e) retained built-in gain ($1,323,000 vs $1,381,800 in bruan), while Schedule G's interestDisposedPercent uses the opposite convention (percentage of the transferor's own interest).

**8865-schedule-h-F6** (high confidence). Part III instructions erroneously direct multiple successor events to 'Part IV'.

- Text, `irs-8865-inst-2025::sec::part-iii-2::b01`: "If more than one successor event occurs in the tax year, provide the required information for each event separately in Part IV in chronological date order."
- Text, `irs-8865-schh-face-2025::sec::face-part-iii::b01`: "Part III Successor Event (see instructions) (a) (d) Schedule G, (b) (c) Name, address, and U.S. taxpayer identification number (U.S. TIN) (if any) Part I, Description of event Date of event of successor partnership, lower-tier partnership, upper-tier partnership,"
- Engine: scheduleHCopyOf ignores the erroneous 'in Part IV' reference (decision 8865-schedule-h-2) and places all successor events in Part III in chronological date order, overflowing rows past the third to Part VI.
- Effect: No dollars; Part III has no dollar columns, and Part IV lacks columns for the Schedule G line number and successor entity identification.
- Who meets this: Rare; affects U.S. transferors with more than one successor event in a tax year.
- Code: `engine/src/federal/8865-schedule-h/copy.ts:281`
- Note from the check: Verified in copy.ts:281-303 and DECISIONS.md (8865-schedule-h-2) against irs-8865-inst-2025::sec::part-iii-2::b01: Part III instructions erroneously direct reporting multiple successor events 'in Part IV' in chronological date order; engine keeps them in Part III (overflowing past row 3 to Part VI). Parallel copy-paste error in Part V is tracked separately in 8865-schedule-h-F11.

**8865-schedule-h-F7** (high confidence). Instructions cite nonexistent Regulations section 1.721(c)-6(b)(3)(xi) for tiered-partnership reporting.

- Text, `irs-8865-inst-2025::sec::who-must-file::b02`: "A U.S. transferor that is required to provide information for a partnership under Regulations sections 1.721(c)-6(b) (2)(iv) and 1.721(c)-6(b)(3)(xi) must file a separate Form 8865 (along with all necessary schedules and attachments) for each partnership treated as a U.S. transferor"
- Text, `cfr-26-2025::sec::s1.721(c)-6::b-3-v`: "The information required in paragraphs (c)(2) and (3) of this section for related foreign persons that are direct or indirect partners in the section 721(c) partnership and the section 721(c) partnership itself (if any)."
- Engine: The engine ignores the broken citation (26 CFR section 1.721(c)-6(b)(3) ends at subparagraph (v)) and implements tiered-partnership reporting per Regulations section 1.721(c)-6(c)(2) by producing a separate Schedule H copy per partnership slug and printing treatedAsTransferor in the header 'Name of U.S. transferor' box.
- Effect: No dollars.
- Who meets this: Rare; affects U.S. transferors reporting for tiered section 721(c) partnerships.
- Code: `engine/src/federal/8865-schedule-h/bindings.ts:76`
- Note from the check: Verified in bindings.ts:76-78, spec.ts:15-18, and 26 CFR § 1.721(c)-6(b)(3) in federal.db: irs-8865-inst-2025::sec::who-must-file::b02 cites nonexistent Regulations section 1.721(c)-6(b)(3)(xi) (subparagraphs of § 1.721(c)-6(b)(3) end at (v), which holds the tiered-partnership reporting rule). Engine follows § 1.721(c)-6(c)(2) with separate per-partnership copies and treatedAsTransferor.

**8865-schedule-h-F8** (high confidence). Parts I-III col (b) instructions cite wrong Regulations section 1.721(c)-6(b)(3) paragraphs.

- Text, `irs-8865-inst-2025::sec::part-i-3::b02`: "Column (b). Provide a description of the acceleration event, including the citation in the case of a partial or deemed acceleration event. See Regulations section 1.721(c)-6(b)(3)(iv). Use Part VI if additional space is needed to describe the transaction."
- Text, `irs-8865-inst-2025::sec::part-ii-2::b01`: "Column (b). Provide a description of the termination event, including the citation to the relevant paragraph in Regulations section 1.721(c)-5(b). See Regulations section 1.721(c)-6(b)(3)(v). Use Part VI if additional space is needed to describe the transaction."
- Text, `irs-8865-inst-2025::sec::part-iii-2::b02`: "Provide a description of the successor event, including the citation to the relevant paragraph in Regulations section 1.721(c)-5(c). See Regulations section 1.721(c)-6(b)(3)(v). Use Part VI if additional space is needed to describe the transaction."
- Text, `cfr-26-2025::sec::s1.721(c)-6::b-3-i-D`: "a description of the event (including a citation to the relevant paragraph of § 1.721(c)-5(d) in the case of a partial acceleration event, and whether the acceleration event is described in § 1.721(c)-4(b)(4));"
- Text, `cfr-26-2025::sec::s1.721(c)-6::b-3-i-E`: "A description of a termination event or any successor event that occurred during the taxable year with a citation to the relevant paragraph of § 1.721(c)-5(b) or (c), the date of the event,"
- Engine: The instructions retain pre-2020 temporary-regulation numbering (citing 1.721(c)-6(b)(3)(iv) and (v), which in the 2025 CFR govern Schedule O non-deferred property and tiered-partnership info, instead of 1.721(c)-6(b)(3)(i)(D) and (E)). The engine follows the substantive rules of (b)(3)(i)(D) and (E), appending the appropriate 1.721(c)-4(b)(4), 1.721(c)-5(d), 1.721(c)-5(b), or 1.721(c)-5(c) citation in column (b).
- Effect: No dollars.
- Who meets this: Common for any filer completing Schedule H Parts I, II, or III.
- Code: `engine/src/federal/8865-schedule-h/lines.ts:90`
- Note from the check: Verified in lines.ts:90-109 and 26 CFR § 1.721(c)-6(b)(3) in federal.db: instructions retain pre-2020 temporary-regulation numbering, citing § 1.721(c)-6(b)(3)(iv) in Part I col (b) and § 1.721(c)-6(b)(3)(v) in Parts II and III col (b) (which in 2025 CFR govern Schedule O non-deferred property and tiered-partnership info) instead of § 1.721(c)-6(b)(3)(i)(D) and (E). Engine follows the substantive citation rules of (b)(3)(i)(D) and (E).

**8865-schedule-h-F9** (high confidence). Regulation 1.721(c)-5(c)(4), instructions, and engine still reference repealed section 708(b)(1)(B) technical terminations.

- Text, `cfr-26-2025::sec::s1.721(c)-5::c-4`: "A successor event occurs if there is a termination under section 708(b)(1)(B) of a section 721(c) partnership, and the gain deferral method is continued by treating the new partnership as the section 721(c) partnership for purposes of the section 721(c) regulations."
- Text, `usc-26-2025::sec::s708::b`: "(1) General rule.—For purposes of subsection (a), a partnership shall be considered as terminated only if no part of any business, financial operation, or venture of the partnership continues to be carried on by any of its partners in a partnership."
- Text, `irs-8865-inst-2025::sec::part-iii-2::b02`: "A successor section 721(c) partnership may be a new, upper-tier, or lower-tier partnership."
- Engine: SUCCESSOR_PARAGRAPHS in foreignPartnershipGainDeferralEvents.ts:174 still accepts '(c)(4)' as a valid 2025 successor event paragraph and successorDescription prints '(Regs. sec. 1.721(c)-5(c)(4))' in Part III col (b), even though partnership technical terminations under IRC section 708(b)(1)(B) were repealed from 26 U.S.C. section 708(b) for tax years beginning after 2017.
- Effect: No dollars unless a 2025 filer mistakenly reports a 50%+ interest transfer as a repealed '(c)(4)' technical-termination successor event instead of an acceleration event or taxable disposition.
- Who meets this: Rare; dead-letter statutory cross-reference that cannot validly occur in 2025.
- Code: `engine/src/federal/8865-schedule-h/lines.ts:108`
- Note from the check: Verified in foreignPartnershipGainDeferralEvents.ts:174, lines.ts:108-109, and federal.db (cfr-26-2025::sec::s1.721(c)-5::c-4 and usc-26-2025::sec::s708::b): unamended 26 CFR § 1.721(c)-5(c)(4) still treats a repealed IRC § 708(b)(1)(B) technical termination as a successor event, instructions still reference a 'new' successor partnership, and SUCCESSOR_PARAGRAPHS still accepts '(c)(4)' and prints '(Regs. sec. 1.721(c)-5(c)(4))'.

**8865-schedule-h-F11** (high confidence). Part V column (b) instructions erroneously direct multiple section 367 transfers to Part IV.

- Text, `irs-8865-inst-2025::sec::part-v-2::b03`: "If more than one section 367 transfer occurs in the tax year, provide the required information for each transfer separately in Part IV in chronological date order. If additional space is needed, provide the information in Part VI."
- Text, `irs-8865-inst-2025::sec::schedule-h-form-8865-acceleration::b01`: "Complete all Parts of Schedule H that correspond to the box or boxes checked in Schedule G, Part I, column 7, and the related line on Part V checked "Yes.""
- Engine: Ignores the erroneous 'in Part IV' cross-reference and reports all section 367 transfers in Part V in ascending chronological date order, overflowing rows past the third to Part VI (DECISION 8865-schedule-h-2).
- Effect: No tax dollars (information schedule); following the literal 'in Part IV' text would misplace section 367 transfers into Part IV, which has no Gain recognized column (e.g., $120,000 on a $300,000 built-in gain property with 40% outside section 367) and no foreign transferee column.
- Who meets this: Rare: individual U.S. transferors with more than one section 367 transfer of section 721(c) property in a tax year.
- Code: `engine/src/federal/8865-schedule-h/copy.ts:305`
- Note from the check: Verified in copy.ts:281-305 and DECISIONS.md (8865-schedule-h-2) against irs-8865-inst-2025::sec::part-v-2::b03: Part V col (b) instructions erroneously direct reporting multiple section 367 transfers 'in Part IV' in chronological date order; engine keeps them in Part V (overflowing past row 3 to Part VI). Distinct instruction drafting error in part-v-2::b03 (R71), parallel to 8865-schedule-h-F6 in Part III (part-iii-2::b01, R56).

## Candidates the check rejected

- **8865-schedule-h-F10**: Part IV columns (c) and (d) instructions do not specify the percentage base. Rejected: Exact cross-slice duplicate of 8865-schedule-h-F5 (same Part IV cols (c)-(e) percentage-base ambiguity, same four text citations, same lines.ts:137 codeRef, and same bruan $58,800 illustration; the unchecked (c) + (d) <= 100 detail is noted on 8865-schedule-h-F5).
- **8865-schedule-h-F12**: Part V column (d) recognized section 721(c) gain does not flow to Form 1040 or trigger a missing-sale guard. Rejected: Exact cross-slice duplicate of 8865-schedule-h-F1, which already covers Part V col (d) recognized section 721(c) gain not flowing to Form 1040 / Form 4797 / Form 8949 with no missing-sale or unsupported guard (citing cfr-26-2025::sec::s1.721(c)-5::e, bindings.ts:4, and bruan).
