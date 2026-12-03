# Schedule 1-A — Law Audit Findings

Back to [findings index](../findings.md) | [tracking](../tracking.md)

- **Form folder:** `schedule-1-a`
- **Audit date:** 2026-11-30
- **Kept findings:** 3 Class 1 / 1 Class 2 / 0 Class 3 / 0 Class 4 (4 total)
- **Worked examples in the instructions:** 18

## Class 1: the texts agree and the engine does something else or less

**schedule-1-a-F1** (high confidence). Lines 2b and 2c emit stale Form 2555 unsupported errors when Form 2555 is not filed.

- Text, `irs-1040-inst-2025::sec::part-i::b01`: "If you don't have income from Puerto Rico that you excluded from your income, or you aren't filing Form 2555 or 4563, then enter the amount from Form 1040, 1040-SR, or 1040-NR, line 11b, on Schedule 1-A, line 3."
- Text, `irs-1040s1a-face-2025::sec::face-part-i::b01`: "b Enter the amount from Form 2555, line 45"
- Text, `irs-1040s1a-face-2025::sec::face-part-i::b01`: "c Enter the amount from Form 2555, line 50"
- Engine: When Form 2555 is not filed (!files2555(info)), bindings.ts:74-77 returns unsupported("No Form 2555 foreign earned income exclusion facts or scenario exist yet.") on line 2b and unsupported("No Form 2555 foreign housing deduction facts or scenario exist yet.") on line 2c instead of returning undefined (blank), even though Form 2555 is implemented (exclusionTotal and housingDeductionTotal in engine/src/federal/2555/results.ts) and both lines evaluate it whenever Form 2555 is filed.
- Effect: no dollars (line 2e ignores non-numeric/unsupported entries so line 2e stays blank and line 3 still equals line 1, but every Schedule 1-A without Form 2555 reports two stale unsupported errors)
- Who meets this: common
- Code: `engine/src/federal/schedule-1-a/bindings.ts:74`
- Note from the check: Confirmed at bindings.ts:17-19,74-77: Form 2555 is implemented in federal/2555/results.ts, so returning unsupported() when Form 2555 is not filed emits two stale errors on every non-2555 Schedule 1-A (distinct form analog of schedule-8812-F3).

**schedule-1-a-F3** (high confidence). Part V ignores 2025 date of death before reaching age 65.

- Text, `irs-1040-inst-2025::sec::part-v::b01`: "If a tax- payer was born before January 2, 1961, but died in 2025 before reaching age 65, then the taxpayer doesn't qualify for the enhanced deduction for seniors."
- Text, `irs-1040-inst-2025::sec::part-v::b02`: "Your spouse was born on February 14, 1960, and died on February 13, 2025. Your spouse is considered age 65 at the time of death and would quali- fy for the enhanced deduction for se- niors. However, if your spouse died on February 12, 2025, your spouse isn't considered age 65 and wouldn't qualify"
- Text, `usc-26-2025::sec::s151::d-5-C-ii`: "(I) the taxpayer, if the taxpayer has attained age 65 before the close of the taxable year, and (II) in the case of a joint return, the taxpayer's spouse, if such spouse has attained age 65 before the close of the taxable year."
- Text, `cfr-26-2025::sec::s1.151-1::c-2`: "In no event shall the additional exemption for old age be allowed with respect to a spouse who dies before attaining the age of 65 even though such spouse would have attained the age of 65 before the close of the taxable year of the taxpayer."
- Engine: seniorClaims() in engine/src/federal/schedule-1-a/bindings.ts:44-45 and resolveSchedule1AInfo() in engine/src/federal/schedule-1-a/resolveInfo.ts:19-22 check only bornBeforeJan2_1961(dob) (via engine/src/birthDate.ts:28 and engine/src/filingInfoResolvers.ts:102,108). They never read identity.date_of_death, identity.spouse.date_of_death, or info.datesOfDeath (which the engine already accepts and populates in engine/src/federal/1310/resolveInfo.ts:23-30,99 and prints on Form 1040 in engine/src/federal/1040/header.ts:69-93), and no unsupported() guard fires.
- Effect: On a joint return with $100,000 MAGI where the taxpayer is under 65 and the spouse was born February 14, 1960 and died February 12, 2025 (before reaching age 65 on February 13, 2025), Schedule 1-A lines 36b, 37, and 38 (and Form 1040 line 13b) compute $6,000 instead of $0, understating taxable income by $6,000 ($1,320 too little tax at a 22% marginal rate).
- Who meets this: rare — taxpayers or joint-return spouses born between January 2, 1960 and January 1, 1961 who died in 2025 before the day preceding their 65th birthday; the engine already takes identity.date_of_death and identity.spouse.date_of_death as inputs.
- Code: `engine/src/federal/schedule-1-a/bindings.ts:44`
- Note from the check: Confirmed at bindings.ts:44-45 and resolveInfo.ts:19-22: identity.date_of_death and identity.spouse.date_of_death are live engine facts (deceasedTaxpayer.ts:22-25, 1310/resolveInfo.ts:23-30) ignored by Schedule 1-A Part V with no guard.

**schedule-1-a-F4** (high confidence). Part V accepts ITINs and unverified SSNs without checking work authorization or issue date.

- Text, `irs-1040-inst-2025::sec::part-v::b01`: "• You have a valid social security number (SSN). If you are married filing jointly, the spouse who is claiming the enhanced deduction for seniors must have a valid SSN."
- Text, `irs-1040-inst-2025::sec::part-v::b02`: "A valid SSN for purposes of the enhanced deduction for seniors is one that is valid for employment and that is issued by the SSA before the due date of your 2025 return (including extensions)."
- Text, `usc-26-2025::sec::s151::d-5-C-iv`: "(I) In general.—Clause (i) shall not apply with respect to a qualified individual unless the taxpayer includes such qualified individual's social security number on the return of tax for the taxable year."
- Text, `usc-26-2025::sec::s24::h-7`: "the term "social security number" means a social security number issued to an individual by the Social Security Administration, but only if the social security number is issued— (i) to a citizen of the United States"
- Text, `usc-26-2025::sec::s24::h-7`: "of section 205(c)(2)(B)(i) of the Social Security Act, and (ii) before the due date for such return."
- Engine: seniorClaims() in engine/src/federal/schedule-1-a/bindings.ts:46 checks only whether info.taxpayerSSN or info.spouseSSN is truthy (with a comment at lines 35-36 acknowledging no fact checks whether an SSN is valid for employment, so any present SSN counts as valid, and no unsupported() guard). Because engine/src/values.ts:1 explicitly stores ITINs under the same 9-digit SSN brand, any 9-digit ITIN (9XX-XX-XXXX), SSN marked 'Not Valid for Employment', or SSN issued after the 2025 return due date silently passes and receives the Part V deduction.
- Effect: A single 65+ taxpayer with $50,000 MAGI filing with an ITIN (or a non-work-authorized or late-issued SSN) receives $6,000 on Schedule 1-A lines 36a, 37, and 38 (and Form 1040 line 13b) instead of $0, understating taxable income by $6,000 ($720 too little tax at 12%); on a joint return where both 65+ spouses hold ITINs or non-qualifying SSNs and MAGI is $100,000, taxable income is understated by $12,000.
- Who meets this: common for ITIN-holding resident aliens age 65+ (including mixed-status joint filers where one 65+ spouse has an ITIN) and rare for non-work-authorized or post-due-date SSNs; the engine already accepts ITINs in identity.ssn and identity.spouse.ssn with no guard.
- Code: `engine/src/federal/schedule-1-a/bindings.ts:46`
- Note from the check: Confirmed at bindings.ts:35-36,46 and values.ts:1: ITINs share the 9-digit SSN brand and seniorClaims() checks only truthiness with no ITIN, work-authorization, or due-date check and no guard (distinct form/statute from schedule-8812-F1).

## Class 2: two texts disagree and the engine follows one

**schedule-1-a-F2** (high confidence). Line 2c adds back Form 2555 line 50 foreign housing deduction despite statutory MAGI covering only section 911 exclusions.

- Text, `irs-1040s1a-face-2025::sec::face-part-i::b01`: "c Enter the amount from Form 2555, line 50"
- Text, `usc-26-2025::sec::s151::d-5-C-iii`: "(II) Modified adjusted gross income.—For purposes of this clause, the term "modified adjusted gross income" means the adjusted gross income of the taxpayer for the taxable year increased by any amount excluded from gross income under section 911, 931, or 933."
- Text, `usc-26-2025::sec::s224::b`: "increased by any amount excluded from gross income under section 911, 931, or 933."
- Text, `usc-26-2025::sec::s911::c-4-A`: "To the extent the housing cost amount of any individual for any taxable year is not attributable to employer provided amounts, such amount shall be treated as a deduction allowable in computing adjusted gross income to the extent of the limitation of subparagraph (B)."
- Text, `cfr-26-2025::sec::s1.911-1::a`: "If a portion of the housing cost amount for the taxable year is attributable to non-employer provided amounts, such amount may be deductible by the qualified individual subject to a limitation."
- Engine: Follows the Schedule 1-A form face: when Form 2555 is filed, bindings.ts:76-77 calls housingDeductionTotal(info) to enter Form 2555 line 50 (the non-employer-provided foreign housing deduction under § 911(c)(4)(A)) on line 2c, increasing line 2e and line 3 MAGI.
- Effect: A single senior (born before Jan 2, 1961) with $80,000 AGI and a $10,000 Form 2555 line 50 foreign housing deduction has $90,000 MAGI and a $5,100 Part V deduction under the form face and engine ($6,000 minus 6% of $15,000), versus $80,000 MAGI and a $5,700 deduction under the literal text of IRC §§ 151(d)(5)(C)(iii)(II) and 911(c)(4)(A) ($6,000 minus 6% of $5,000)—a $600 difference in deduction.
- Who meets this: rare
- Code: `engine/src/federal/schedule-1-a/bindings.ts:76`
- Note from the check: Confirmed at bindings.ts:76-77 and 2555/results.ts:113-123 against full IRC §§ 151(d)(5)(C)(iii)(II) and 911(c)(4)(A)-(E): the form face adds Form 2555 line 50 (a § 911(c)(4)(A) AGI deduction, not a § 911 exclusion), and the engine follows the form face.

## Candidates the check rejected

None.
