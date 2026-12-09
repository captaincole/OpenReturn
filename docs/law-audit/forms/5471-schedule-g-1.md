# Form 5471-SCHEDULE-G-1 — Law Audit Findings

Back to [findings index](../findings.md) | [tracking](../tracking.md)

- **Form folder:** `5471-schedule-g-1`
- **Audit date:** 2026-12-03
- **Kept findings:** 1 Class 1 / 1 Class 2 / 1 Class 3 / 0 Class 4 (3 total)
- **Worked examples in the instructions:** 3

## Class 1: the texts agree and the engine does something else or less

**5471-schedule-g-1-F2** (medium confidence). Line 5b unconditionally uses the year-end RAB share when the RAB share changed during the tax year.

- Text, `irs-5471-inst-2025::sec::schedule-g-1::b02`: "If the foreign corporation applied more than one RAB share during the tax year in determining its share of intangible development costs (IDCs), enter the RAB share that was applied to IDCs incurred at the end of the year."
- Text, `irs-5471-inst-2025::sec::schedule-g-1::b03`: "Enter the foreign corporation's RAB share of the total present value of all platform contributions made by the U.S. taxpayer during the tax year with respect to the foreign corporation on line 5b."
- Text, `cfr-26-2025::sec::s1.482-7::e-1-i`: "RAB shares determined for a particular purpose shall not be further updated for that purpose based on information not available at the time that determination needed to be made."
- Text, `cfr-26-2025::sec::s1.482-7::e-1-i-p2`: "Similarly, RAB shares determined for the purpose of using a particular method such as the acquisition price method (as set forth in paragraph (g)(5)(ii) of this section) to evaluate the arm's length amount charged in a PCT shall not be recomputed based on information not available at the date of that PCT."
- Text, `cfr-26-2025::sec::s1.482-7::k-2-ii-J-6`: "(6) The estimated arm's length values of any platform contributions as of the dates of the relevant PCTs, in accordance with paragraph (g)(2)(ii) of this section;"
- Engine: In line5b(), the engine reads share = rabShareAtYearEnd(periods) (the last period's RAB share, reported on line 4) and multiplies the single arrangement-level platformContributionsPresentValue by that year-end share, with no PCT-date/per-period RAB share input and no unsupported() guard when periods contains multiple differing RAB shares.
- Effect: If a U.S. taxpayer makes a $1,000,000 platform contribution early in the tax year when the foreign corporation's RAB share is 30% (PCT obligation $300,000 as of the PCT date under § 1.482-7(e)(1)(i) and (g)(1)), and the RAB share is later updated to 50% by year-end, the engine prints $500,000 on line 5b instead of $300,000 ($200,000 overstatement on line 5b; no Form 1040 tax dollars because Schedule G-1 is informational).
- Who meets this: rare
- Code: `engine/src/federal/5471-schedule-g-1/bindings.ts:114`
- Note from the check: Verified in bindings.ts:105-118, lines.ts:40-42, 75-77, facts/kinds/foreignCorporationCostSharing.ts:49-75, and QUESTIONS.md item 1: even when arrangement.periods contains multiple periods with differing RAB shares during the tax year, line5b() unconditionally multiplies the single arrangement-level platformContributionsPresentValue by rabShareAtYearEnd(periods) with no PCT-date or per-period RAB share input and no unsupported() guard, conflicting with 26 CFR § 1.482-7(e)(1)(i), (g)(1), and (k)(2)(ii)(J)(6), which prohibit recomputing a PCT's RAB share using information not available as of the date of that PCT.

## Class 2: two texts disagree and the engine follows one

**5471-schedule-g-1-F1** (high confidence). Line 5b: form face asks for full platform contribution present value while instructions ask for the foreign corporation's RAB share.

- Text, `irs-5471-schg1-face-2025::sec::face-page-1::b01`: "b If the answer to question 5a is "Yes," enter the present value of the platform contributions in U.S. dollars"
- Text, `irs-5471-inst-2025::sec::schedule-g-1::b03`: "Questions 5b and 5c. Enter the foreign corporation's RAB share of the total present value of all platform contributions made by the U.S. taxpayer during the tax year with respect to the foreign corporation on line 5b."
- Text, `irs-5471-inst-2025::sec::schedule-g-1::b03`: "The total present value of all platform contributions made by the U.S. taxpayer during the tax year should be entered even if only a portion (or none) of the value of those platform contributions was included in the U.S. taxpayer's taxable income as platform contribution transaction (PCT) payments"
- Text, `cfr-26-2025::sec::s1.482-7::g-1`: "Each method will yield a value for the compensation obligation of each PCT Payor consistent with the product of the combined pre-tax value to all controlled participants of the platform contribution that is the subject of the PCT and the PCT Payor's RAB share."
- Engine: Follows the first sentence of the Schedule G-1 instructions (and Treas. Reg. § 1.482-7(g)(1)) per recorded decision 5471-schedule-g-1-1: platformContributionShare() multiplies the stated total present value by the foreign corporation's RAB share divided by 100 and rounds to the nearest whole dollar, rather than entering the unallocated total present value.
- Effect: For $2,750,000 of U.S.-taxpayer platform contributions at a 40% foreign-corporation RAB share, line 5b prints $1,100,000 under the instructions/engine instead of $2,750,000 under a literal reading of the form face ($1,650,000 difference on line 5b; no Form 1040 tax dollars because Schedule G-1 is informational).
- Who meets this: rare
- Code: `engine/src/federal/5471-schedule-g-1/lines.ts:75`
- Note from the check: Verified in lines.ts:64-77, bindings.ts:114-117, DECISIONS.md (5471-schedule-g-1-1), and QUESTIONS.md against irs-5471-schg1-face-2025::sec::face-page-1::b01, irs-5471-inst-2025::sec::schedule-g-1::b03, and cfr-26-2025::sec::s1.482-7::g-1: the form face asks for the present value of the platform contributions in U.S. dollars (and the instructions' second sentence repeats 'The total present value of all platform contributions'), whereas the instructions' first sentence directs entering 'the foreign corporation's RAB share of the total present value of all platform contributions' (aligning with Treas. Reg. § 1.482-7(g)(1)). Engine follows the instructions' first sentence via platformContributionShare().

## Class 3: a text is unclear, in error, or not in the library

**5471-schedule-g-1-F3** (high confidence). Library text of the Form 5471 Categories of Filers chart omits the checkmarks for Separate Schedule G-1.

- Text, `irs-5471-inst-2025::sec::schedule-a::b01`: "Schedule G Separate Schedule G-1 Separate Schedule H"
- Text, `irs-5471-inst-2025::sec::who-must-file::b01`: "For example, if you are the sole owner of a CFC (that is, you are described in Categories 4 and 5a), complete all six pages of Form 5471 and separate Schedules E, G-1,"
- Text, `irs-5471-inst-2025::sec::schedule-g::b01`: "Note: Category 1b and 5b filers are not required to file Schedule G for foreign-controlled section 965 SFCs and foreign-controlled CFCs, respectively."
- Engine: In arrangements.ts:46, needsScheduleG1() gates Schedule G-1 on copy.required.scheduleG, which in engine/src/federal/5471/lines.ts:32 requires Schedule G-1 for Categories 1c, 3, 4, 5a, and 5c and excludes Categories 1a, 1b, 2, and 5b. Because the corpus text of the Categories of Filers chart (schedule-a::b01) dropped all X checkmarks during extraction, only Categories 4 and 5a (in who-must-file::b01) and the exclusion of 1b/5b from Schedule G (in schedule-g::b01) can be confirmed from the library; Categories 1a, 1c, 2, 3, and 5c cannot be verified from the library text.
- Effect: no dollars (Schedule G-1 is informational; if the engine's category list differed from the official PDF chart, an affected filer in Category 1a, 1c, 2, 3, or 5c would either omit a required Schedule G-1 or attach an unrequired one).
- Who meets this: rare
- Code: `engine/src/federal/5471-schedule-g-1/arrangements.ts:46`
- Note from the check: Verified in arrangements.ts:45-49, engine/src/federal/5471/lines.ts:27-34, and corpus.db (irs-5471-inst-2025::sec::schedule-a::b01, who-must-file::b01, schedule-g::b01): needsScheduleG1() gates Schedule G-1 on copy.required.scheduleG (['1c', '3', '4', '5a', '5c']), excluding Categories 1a, 1b, 2, and 5b, while the corpus text of the page 8 Filing Requirements for Categories of Filers chart dropped all checkmark glyphs during PDF extraction. Only Categories 4 and 5a (who-must-file::b01) and the exclusion of Categories 1b and 5b (schedule-g::b01) are verifiable from the library text; Categories 1a, 1c, 2, 3, and 5c cannot be verified from the corpus.

## Candidates the check rejected

None.
