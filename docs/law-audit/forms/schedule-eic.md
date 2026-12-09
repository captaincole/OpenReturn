# Schedule EIC — Law Audit Findings

Back to [findings index](../findings.md) | [tracking](../tracking.md)

- **Form folder:** `schedule-eic`
- **Audit date:** 2026-12-02
- **Kept findings:** 10 Class 1 / 5 Class 2 / 2 Class 3 / 0 Class 4 (17 total)
- **Worked examples in the instructions:** 1

## Class 1: the texts agree and the engine does something else or less

**schedule-eic-F1** (high confidence). Child born and died in 2025 without an SSN is dropped from childrenWithSsn and line 2 never prints "Died".

- Text, `irs-1040seic-face-2025::sec::face-page-1::b02`: "2 Child's SSN The child must have an SSN as defined in the instructions for Form 1040, line 27a, unless the child was born and died in 2025 or you are claiming the self-only EIC (see instructions)."
- Text, `irs-1040seic-face-2025::sec::face-page-1::b02`: "If your child was born and died in 2025 and did not have an SSN, enter "Died" on this line and attach a copy of the child's birth certificate, death certificate, or hospital medical records showing a live birth."
- Engine: qualifyingChild.ts:118 filters withSsn strictly on child.dependent.ssn !== undefined without exempting a child with both dob and dateOfDeath in 2025. scheduleEicChildren (qualifyingChild.ts:136-137) drops the child whenever another qualifying child has an SSN, bindings.ts:36-39 never prints "Died" on line 2, and credit.ts:146 applies the lower childrenWithSsn AGI limit before reaching SELF_ONLY_EIC_GAP, all with no unsupported guard.
- Effect: A Single filer with $18,000 W-2 wages, one qualifying child with an SSN, and a second child born and died in 2025 without an SSN silently gets 1-child EIC ($4,328) instead of 2-child EIC ($7,152) — $2,824 too low. A Single filer with $30,000 W-2 wages whose only qualifying child was born and died in 2025 without an SSN hits the 0-child AGI limit ($19,104) in Step 1 and gets $0 EIC instead of $3,261.
- Who meets this: rare
- Code: `engine/src/federal/schedule-eic/qualifyingChild.ts:118`
- Note from the check: Distinct from 1040-F19 (Class 2 for CTC under §§ 151(e)/24(h)(7)) and schedule-8812-F4: IRC § 32(c)(3)(D)(ii) explicitly authorizes the Secretary to prescribe other identification methods, so Schedule EIC's 'Died' rule agrees with the statute, while qualifyingChild.ts:118,136, bindings.ts:34-39, and credit.ts:146 silently drop the child from EIC.

**schedule-eic-F3** (high confidence). QUALIFYING_CHILD_RELATIONSHIPS silently rejects "eligible foster child", hyphenated step-relationships, and step-descendants.

- Text, `irs-1040seic-face-2025::sec::face-page-1::b03`: "5 Child's relationship to you (for example, son, daughter, grandchild, niece, nephew, eligible foster child, etc.)"
- Text, `irs-1040seic-face-2025::sec::qualifying-child::b01`: "Son, daughter, stepchild, eligible foster child, brother, sister, stepbrother, stepsister, half brother, half sister, or a descendant of any of them (for example, your grandchild, niece, or nephew)"
- Text, `usc-26-2025::sec::s152::c-2`: "an individual bears a relationship to the taxpayer described in this paragraph if such individual is— (A) a child of the taxpayer or a descendant of such a child, or (B) a brother, sister, stepbrother, or stepsister of the taxpayer or a descendant of any such relative."
- Engine: dependents.ts:203-246 checks a closed Set after replacing hyphens with spaces. "eligible foster child" (printed verbatim on Schedule EIC line 5), "foster son"/"foster daughter", hyphenated or spaced step-relationships ("step-son"/"step-daughter"/"step-child"/"step-brother"/"step-sister", which normalize to "step son" etc. instead of "stepson"), "halfbrother"/"halfsister", and descendants of stepchildren/stepsiblings ("stepgrandchild", "stepniece", "stepnephew", "great-great-grandchild") all return false silently with no guard.
- Effect: A Single filer (age 22) with $15,000 W-2 wages and one qualifying child whose relationship is entered as "eligible foster child" or "step-son" gets $0 EIC instead of $4,328 EIC and does not file Schedule EIC.
- Who meets this: common
- Code: `engine/src/facts/kinds/dependents.ts:203`

**schedule-eic-F4** (high confidence). livedWithTaxpayerOverHalfYear ignores day-of-month for birth, death, and placement dates.

- Text, `irs-1040-inst-2025::sec::definitions-and-special-rules::b06`: "If the person meets all other requirements to be your qualify- ing child but was born or died in 2025, the person is considered to have lived with you for more than half of 2025 if your home was this person's home for more than half the time the person was alive in 2025."
- Text, `irs-1040-inst-2025::sec::definitions-and-special-rules::b06`: "if your main home was this per- son's main home for more than half the time since the person was adopted or placed with you in 2025."
- Engine: dependents.ts:248-291 discards the day of the month and counts inclusive whole calendar months (monthsFrom = 12 - month + 1; monthsAfterDeath = 12 - month), then requires monthsLivedWithYou > monthsInScope / 2. For a child born or placed on November 25, 2025 (37 days in 2025), a child who died on February 1, 2025 (32 days alive), or a child born March 31 and died April 2, 2025 (3 days alive), monthsInScope is 2, so monthsLivedWithYou = 1 evaluates 1 > 1 = false and disqualifies the child even though they lived with the taxpayer 100% of the time alive or since placement.
- Effect: A Single filer (age 22) with $15,000 W-2 wages and a child born November 25, 2025 (or placed November 25, 2025, or who died February 1, 2025) who lived with the taxpayer the entire time and records monthsLivedWithYou=1 gets $0 EIC instead of $4,328 EIC and does not file Schedule EIC.
- Who meets this: rare
- Code: `engine/src/facts/kinds/dependents.ts:261`

**schedule-eic-F5** (high confidence). passesAgeTest prematurely returns false instead of waiting when an older under-19 child or under-24 student omits permanentlyDisabled.

- Text, `irs-1040seic-face-2025::sec::face-page-1::b03`: "b Was the child permanently and totally Yes. No. Yes. No. Yes. No. disabled during any part of 2025? Go to line 5. The child is not Go to line 5. The child is not Go to line 5. The child is not a qualifying a qualifying a qualifying child. child. child."
- Text, `usc-26-2025::sec::s152::c-3`: "(B) Special rule for disabled.—In the case of an individual who is permanently and totally disabled (as defined in section 22(e)(3)) at any time during such calendar year, the requirements of subparagraph (A) shall be treated as met with respect to such individual."
- Engine: qualifyingChild.ts:69 and 71 immediately return younger (which is false when the child is the same age or older than the filer) for age < 19 or (age < 24 && fullTimeStudent) without falling through to line 72 to check whether child.permanentlyDisabled is undefined. When permanentlyDisabled is omitted, eicQualifyingChildren disqualifies the dependent instead of keeping it open so openDependentQuestions asks about disability.
- Effect: A 17-year-old Single filer with $15,000 W-2 wages and a permanently and totally disabled 18-year-old sibling whose permanentlyDisabled fact was initially omitted is never asked about disability and receives $0 EIC instead of $4,328 EIC.
- Who meets this: rare
- Code: `engine/src/federal/schedule-eic/qualifyingChild.ts:69`

**schedule-eic-F12** (high confidence). resolveScheduleEICInfo still files Schedule EIC when the taxpayer is disqualified by Form 2555 or MFS living with spouse.

- Text, `irs-1040-inst-2025::sec::what-is-the-eic::b01`: "If you have at least one child who meets the conditions to be your qualifying child for purposes of claiming the EIC, com- plete and attach Schedule EIC, even if that child doesn't have a valid SSN."
- Text, `irs-1040-inst-2025::sec::yes-continue-no-stop-9::b01`: "3. Are you filing Form 2555 (relating to foreign earned income)? Yes.STOP You can't take the credit."
- Text, `irs-1040-inst-2025::sec::no-continue-4::b01`: "5. Are you legally separated according to your state law under a written separation agreement or a decree of separate maintenance and you lived apart from your spouse at the end of 2025?"
- Engine: resolveScheduleEICInfo (resolveInfo.ts:45-58) checks ruledOut only for nonresidentAlien && !joint, qualifyingChildOfAnother, and barredByIrs. It does not check filesForm2555 === true (which stops EIC in credit.ts:142) or MFS failing the separated-spouse test (livedApartLastSixMonths === false && legallySeparatedApartAtYearEnd === false, which stops EIC in credit.ts:183), so mustFile['schedule-eic'] resolves to true even though the taxpayer is disqualified from taking the EIC.
- Effect: no dollars (Form 1040 line 27a remains blank/$0 via credit.ts:142, 183, but Schedule EIC is unnecessarily filed and attached).
- Who meets this: rare
- Code: `engine/src/federal/schedule-eic/resolveInfo.ts:45`
- Note from the check: Also emits unnecessary EIC missingInputs at resolveInfo.ts:61 for Form 2555 filers who are immediately disqualified in credit.ts:142.

**schedule-eic-F14** (medium confidence). Nonresident alien test allows MFJ filers unconditionally without verifying a section 6013(g) or (h) election.

- Text, `irs-1040-inst-2025::sec::no-continue-3::b01`: "4. Were you or your spouse a nonresident alien for any part of 2025?"
- Text, `irs-1040-inst-2025::sec::definitions-and-special-rules-2::b07`: "Nonresident aliens. If you checked the box in the Filing Status section to treat a nonresident alien or dual-status alien spouse as a U.S. resident for the entire year, go to Step 2. Otherwise, stop; you can't take the EIC. Check the box on line 27c."
- Text, `usc-26-2025::sec::s32::c-1-D`: "shall not include any individual who is a nonresident alien individual for any portion of the taxable year unless such individual is treated for such taxable year as a resident of the United States for purposes of this chapter by reason of an election under subsection (g) or (h) of section 6013."
- Engine: step1 (credit.ts:151) checks `if (answers.nonresidentAlien && !joint) return none(true);` and resolveInfo.ts:46 applies the same `!joint` bypass, allowing any MFJ return with eic.nonresident_alien = true to claim EIC without checking a section 6013(g) or (h) election or returning unsupported — even though Form 1040 (bindings.ts:272) marks header.nonresident_alien_spouse_checkbox as unsupported because no MFJ+NRA-spouse election fact is modeled.
- Effect: An MFJ return with eic.nonresident_alien = true, 1 qualifying child, and $25,000 earned income without a valid § 6013(g)/(h) election (and with Form 1040's NRA-spouse election checkbox unchecked/unsupported) receives $4,328 EIC instead of $0 with Form 1040 line 27c checked (or unsupported).
- Who meets this: rare
- Code: `engine/src/federal/schedule-eic/credit.ts:151`
- Note from the check: Distinct from 1040-F55 (Class 2 conflict for non-joint HOH filers with an NRA spouse): covers MFJ filers with eic.nonresident_alien = true, who are allowed EIC unconditionally at credit.ts:151 and resolveInfo.ts:46 without verifying a § 6013(g)/(h) election while Form 1040 leaves header.nonresident_alien_spouse_checkbox unsupported.

**schedule-eic-F15** (high confidence). Base EIC investment income silently treats unsupported or waiting Form 1040 lines 2a, 2b, 3b, or 7a as $0.

- Text, `irs-1040-inst-2025::sec::investment-income::b01`: "1. Add the amounts from Form 1040 or 1040-SR:"
- Text, `irs-1040-inst-2025::sec::line-2a-2::b01`: "Line 2b + Line 3b + Line 7a* + Investment Income ="
- Text, `usc-26-2025::sec::s32::i-2`: "(A) interest or dividends to the extent includible in gross income for the taxable year, (B) interest received or accrued during the taxable year which is exempt from tax imposed by this chapter,"
- Text, `usc-26-2025::sec::s32::i-2`: "(D) the capital gain net income (as defined in section 1222) of the taxpayer for such taxable year,"
- Engine: eicOutcome (outcome.ts:113-118) computes investmentIncome with `sum(form['form-1040.line.2a'], form['form-1040.line.2b'], form['form-1040.line.3b'], atLeast(0, form['form-1040.line.7a']))`. Because makeFormAccessor (defineForm.ts:145-146) returns undefined for any unsupported or blocked field and sum()/atLeast() treat undefined as 0, an unsupported or waiting upstream value on Form 1040 line 2a, 2b, 3b (e.g., Form 5471 Schedule I dividends via form5471DividendGap or Form 8621 PFIC dividends), or 7a (e.g., unsupported/waiting Schedule D) is silently counted as $0. Because Form 1040 line 9 (income.ts:273-287) also ignores undefined lines 2b, 3b, and 7a, AGI still computes and EIC is awarded silently.
- Effect: A single filer with 1 qualifying child, $20,000 W-2 wages, and $15,000 of Form 5471 Schedule I dividends (making form-1040.line.3b return unsupported, with no Schedule 1 or Schedule E) gets investmentIncome = $0 and $4,328 EIC instead of unsupported (or $0 EIC, since $15,000 exceeds the $11,950 limit).
- Who meets this: rare
- Code: `engine/src/federal/schedule-eic/outcome.ts:113`

**schedule-eic-F27** (high confidence). Non-W-2 line 1z earned income (lines 1c, 1e-1h) fails eicMayApply, suppressing Schedule EIC, Form 8862, and EIC prompts.

- Text, `irs-1040-inst-2025::sec::step-5::b01`: "1. Enter the amount from Form 1040 or 1040-SR, line 1z"
- Text, `irs-1040-inst-2025::sec::bworksheet-2025-eic-line-27a::b05`: "If you have a qualifying child, complete and attach Schedule EIC."
- Engine: eicMayApply (possible.ts:310-319) returns false whenever W-2 box 1 wages (line1a) are <= 0 with no combat pay and no Schedule C/F business, ignoring other supported Form 1040 line 1z earned income (line 1c unreported tips, line 1e taxable dependent care benefits, line 1f taxable adoption benefits, line 1g Form 8919 wages, and line 1h pre-retirement disability pensions). This causes resolveScheduleEICInfo (resolveInfo.ts:34, 54) to set mustFile['schedule-eic'] = false, resolve8862Info (8862/resolveInfo.ts:44-45) to omit Form 8862, and eicQuestions (eicAnswers.ts:125, 132) to ask no EIC questions, leaving Form 1040 line 27a (and lines 32-37) blocked in WAITING.
- Effect: A single filer with 1 qualifying child whose only earned income is $10,000 of Form 8919 misclassified-worker wages (line 1g) or pre-retirement disability pension (line 1h) qualifies for $3,409 EIC with Schedule EIC attached, but the engine never prompts for EIC eligibility answers (leaving line 27a blank, $3,409 lost) and sets mustFile['schedule-eic'] = false.
- Who meets this: rare
- Code: `engine/src/federal/schedule-eic/possible.ts:319`
- Note from the check: Also omits Form 2106 excess reimbursements added to Form 1040 line 1a (1040/income.ts:32-39) because incomeLines (possible.ts:175) sums only W-2 box 1.

**schedule-eic-F28** (high confidence). Statutory employee W-2 without a Schedule C business bypasses Worksheet B and STATUTORY_EMPLOYEE_GAP.

- Text, `irs-1040-inst-2025::sec::step-5::b02`: "2. Were you self-employed at any time in 2025, or are you filing Schedule SE because you were a member of the clergy or you had church employee income, or are you filing Schedule C as a statutory employee? Yes. Skip question 3 and Step 6; go to Worksheet B."
- Text, `irs-1040-inst-2025::sec::bworksheet-2025-eic-line-27a::b02`: "Enter the amount from Schedule C, line 1, that you are filing as a statutory employee."
- Text, `irs-1040-inst-2025::sec::were-you-a-statutory::b01`: "Statutory employees report the amount shown in box 1 of Form W-2 on a Schedule C along with any related busi- ness expenses."
- Engine: eicAnswers.ts:73 sets statutoryEmployee = true when any W-2 has box13.statutoryEmployee = true, but outcome.ts:108 sets worksheetB = answers.selfEmployed || info.mustFile?.['schedule-se']?.value !== false without checking answers.statutoryEmployee, and earnedIncomeGap (outcome.ts:93) fires STATUTORY_EMPLOYEE_GAP only when worksheetB is true. Because Schedule C does not model statutory-employee businesses (schedule-c/bindings.ts:39), a filer with only a statutory-employee W-2 silently bypasses STATUTORY_EMPLOYEE_GAP and runs Worksheet A.
- Effect: A single statutory employee with 1 qualifying child, $28,000 W-2 box 1 gross receipts, and $5,000 deductible Schedule C expenses should have $28,000 earned income (Worksheet B line 3) and $23,000 AGI ($4,328 EIC), but without a Schedule C business fact the engine silently computes Worksheet A using $28,000 AGI ($3,581 EIC, $747 too low) instead of returning unsupported; at or above the EIC income limit, Worksheet A also omits the line 27c box required by Worksheet B line 5.
- Who meets this: rare
- Code: `engine/src/federal/schedule-eic/outcome.ts:108`
- Note from the check: Distinct bug in Schedule EIC's own guard (outcome.ts:93, 108): eicAnswers.ts:73 detects W-2 box 13 statutoryEmployee, but outcome.ts:108 omits answers.statutoryEmployee from worksheetB, bypassing STATUTORY_EMPLOYEE_GAP and silently running Worksheet A (cross-reference 1040-F23 and schedule-c-F1).

**schedule-eic-F31** (medium confidence). EIC SSN checks accept any SSN string without verifying work authorization or timely issuance.

- Text, `irs-1040-inst-2025::sec::definitions-and-special-rules-2::b11`: "For the EIC, a valid SSN is a number issued by the Social Security Administration unless "Not Valid for Employment" is printed on the social security card and the number was issued solely to allow the recipient of the SSN to apply for or receive a federally funded benefit."
- Text, `irs-1040-inst-2025::sec::definitions-and-special-rules-2::b12`: "if "Valid for Work Only With DHS Authorization" is printed on your social security card, your SSN is valid for EIC purposes only as long as the DHS authorization is still valid."
- Text, `irs-1040-inst-2025::sec::definitions-and-special-rules-2::b12`: "If you didn't have an SSN issued on or before the due date of your 2025 return (including extensions), you can't claim the EIC on your original or an amended 2025 return."
- Text, `irs-1040-inst-2025::sec::definitions-and-special-rules-2::b12`: "If a child didn't have an SSN issued on or before the due date of your re- turn (including extensions), you can't count that child as a qual- ifying child in figuring the amount of the EIC on your original or an amended 2025 return."
- Engine: step1 (credit.ts:148) checks only whether taxpayerSsn (and spouseSsn on MFJ) is defined, and eicQualifyingChildren (qualifyingChild.ts:118) checks only child.dependent.ssn !== undefined. Neither checks whether the SSN is valid for employment (excluding non-work benefit SSNs or expired DHS work authorizations) or was issued on or before the 2025 return due date including extensions, and values.ts:1 shares the SSN string type with ITINs without rejecting an ITIN in identity.ssn or identity.spouse.ssn.
- Effect: A single filer with 1 qualifying child and $20,000 wages whose child's SSN was issued after the 2025 return due date (including extensions) or bears 'Not Valid for Employment' (benefit-only) cannot count that child ($0 EIC at $20,000), but the engine treats the child's SSN string as valid and computes $4,328 EIC ($4,328 too high).
- Who meets this: rare
- Code: `engine/src/federal/schedule-eic/credit.ts:148`
- Note from the check: Cross-reference 1040-F50 (which already covers taxpayer/spouse SSN at credit.ts:148); kept here for the distinct qualifying-child SSN check at qualifyingChild.ts:118 (no due-date issuance check, no IRC § 32(m) work-authorization/DHS-expiry check, and no rejection of 9XX ITIN strings if entered in dependent.ssn).

## Class 2: two texts disagree and the engine follows one

**schedule-eic-F6** (high confidence). Separated MFS spouse EIC exception: IRC § 32(d)(2)(B) and 2025 instructions vs. outdated 26 CFR § 1.32-2(b)(2).

- Text, `usc-26-2025::sec::s32::d`: "(B) Special rule for separated spouse.—An individual shall not be treated as married if such individual— (i) is married (as determined under section 7703(a)) and does not file a joint return for the taxable year, (ii) resides with a qualifying child"
- Text, `cfr-26-2025::sec::s1.32-2::b`: "The requirements of the preceding sentence do not apply to an eligible individual who is not considered as married under section 7703(b) and the regulations thereunder (relating to certain married individuals living apart)."
- Engine: Follows IRC § 32(d)(2)(B) and the 2025 Form 1040 instructions (credit.ts:179-193): an MFS filer with a qualifying child may claim EIC if they lived apart from their spouse for the last 6 months OR were legally separated under a written agreement/decree and lived apart at year-end, with no requirement to pay over half of household upkeep costs. Outdated pre-2021 26 CFR § 1.32-2(b)(2) restricts the exception to IRC § 7703(b).
- Effect: A separated MFS spouse with 1 qualifying child and $15,000 earned income who lived apart for the last 6 months without paying over half of household upkeep (or who was legally separated and apart only at year-end) receives $4,328 EIC under IRC § 32(d)(2)(B) and the engine, vs. $0 under 26 CFR § 1.32-2(b)(2).
- Who meets this: rare
- Code: `engine/src/federal/schedule-eic/credit.ts:179`

**schedule-eic-F7** (high confidence). Pre-adoption placement definition: IRC § 152(f)(1)(B) and 2025 instructions vs. outdated 26 CFR § 1.152-2(c)(2).

- Text, `irs-1040-inst-2025::sec::definitions-and-special-rules::b01`: "Adopted child. An adopted child is always treated as your own child. An adopted child includes a child lawfully placed with you for legal adoption."
- Text, `usc-26-2025::sec::s152::f-1`: "(B) Adopted child.—In determining whether any of the relationships specified in subparagraph (A)(i) or paragraph (4) exists, a legally adopted individual of the taxpayer, or an individual who is lawfully placed with the taxpayer for legal adoption by the taxpayer, shall be treated as a child of such"
- Text, `cfr-26-2025::sec::s1.152-2::c-2`: "a child who is a member of an individual's household also shall be treated as a child of such individual by blood if the child was placed with the individual by an authorized placement agency for legal adoption pursuant to a formal application filed by the individual with the agency."
- Engine: Follows IRC § 152(f)(1)(B) and the 2025 Form 1040 instructions (dependents.ts:30-34,207-209,286-290), treating any legally adopted child or child lawfully placed for legal adoption as the taxpayer's own child without requiring placement through an authorized placement agency via formal application or an attached return statement, whereas pre-2004 26 CFR § 1.152-2(c)(2) imposes those restrictions.
- Effect: A Single filer (age 22) with $15,000 earned income and a child lawfully placed through a private/independent adoption (without an authorized placement agency) who lived with the filer over half the year receives $4,328 EIC under IRC § 152(f)(1)(B) and the engine, vs. $0 under 26 CFR § 1.152-2(c)(2).
- Who meets this: rare
- Code: `engine/src/facts/kinds/dependents.ts:207`

**schedule-eic-F8** (high confidence). Foster child definition: IRC § 152(f)(1)(C) and 2025 instructions vs. outdated 26 CFR § 1.152-2(c)(4).

- Text, `irs-1040-inst-2025::sec::definitions-and-special-rules::b07`: "Foster child. A foster child is any child placed with you by an authorized placement agency or by judgment, decree, or other order of any court of competent jurisdiction."
- Text, `usc-26-2025::sec::s152::f-1`: "(C) Eligible foster child.—For purposes of subparagraph (A)(ii), the term "eligible foster child" means an individual who is placed with the taxpayer by an authorized placement agency or by judgment, decree, or other order of any court of competent jurisdiction."
- Text, `cfr-26-2025::sec::s1.152-2::c-4`: "For purposes of this subparagraph, a foster child is a child who is in the care of a person or persons (other than the parents or adopted parents of the child) who care for the child as their own child. Status as a foster child is not dependent upon or affected by the circumstances under which the"
- Engine: The engine's schema/comment (dependents.ts:30-34,213) aligns with IRC § 152(f)(1)(C) and the 2025 Form 1040 instructions by scoping foster children to eligible foster children placed by an authorized agency or court order (delegating verification to intake without a separate code field), whereas pre-2004 26 CFR § 1.152-2(c)(4) defines a foster child informally without requiring agency or court placement.
- Effect: A Single filer (age 22) with $15,000 earned income caring informally for an unrelated child not placed by an authorized placement agency or court receives $0 child-based EIC under IRC § 152(f)(1)(C) and the 2025 instructions, vs. $4,328 EIC under outdated 26 CFR § 1.152-2(c)(4).
- Who meets this: rare
- Code: `engine/src/facts/kinds/dependents.ts:213`

**schedule-eic-F10** (high confidence). Mid-year adoption/foster placement residency exception: Form 1040 instructions vs. Pub. 596 conjunctive text and literal IRC § 152(c)(1)(B).

- Text, `irs-1040-inst-2025::sec::definitions-and-special-rules::b06`: "you adopted the person in 2025, the person was lawfully placed with you for legal adoption by you in 2025, or if the person was an eligible foster child placed with you during 2025, the person is considered to have lived with you for more than half of 2025"
- Text, `irs-pub-596-2025::sec::residency-test::b03`: "If you adopted a child in 2025, and that child was lawfully placed with you for legal adoption by you in 2025, or the child was an eligible foster child placed with you during 2025, the child is considered to have lived with you for more than half of 2025 if your main home was"
- Text, `usc-26-2025::sec::s152::c-1`: "(B) who has the same principal place of abode as the taxpayer for more than one-half of such taxable year,"
- Engine: Follows the 2025 Form 1040 instructions' disjunctive rule (dependents.ts:30-34,286-290): any child adopted, lawfully placed for legal adoption, or placed as an eligible foster child in 2025 (placedWithYou) meets residency if living with the taxpayer more than half the time since placement. Literal IRC § 152(c)(1)(B) has no mid-year placement exception, and Pub. 596 uses conjunctive wording ('adopted ... and ... lawfully placed').
- Effect: A Single filer (age 22) with $15,000 earned income and a child lawfully placed for legal adoption on October 1, 2025 (adoption not finalized in 2025) who lives with the filer all 3 remaining months (92 days) receives $4,328 EIC under the Form 1040 instructions and the engine, vs. $0 under literal IRC § 152(c)(1)(B) or literal Pub. 596.
- Who meets this: rare
- Code: `engine/src/facts/kinds/dependents.ts:286`
- Note from the check: Distinct from 1040-F56 (birth/death): covers mid-year adoption/foster placement where Form 1040 instructions' disjunctive rule disagrees with Pub. 596's conjunctive wording ('adopted ... and ... lawfully placed') and literal IRC § 152(c)(1)(B).

**schedule-eic-F19** (high confidence). Form 1040 line 1d instructions allow electing nontaxable Medicaid waiver payments (W-2 box 12 code II) into EIC earned income, conflicting with IRC § 32(c)(2)(A)(i); engine silently excludes W-2 code II.

- Text, `irs-1040-inst-2025::sec::line-1d::b01`: "Also enter the total of your taxable and nontaxable Medicaid waiver payments that were not reported on Form(s) W-2, or not reported in box 1 of Form(s) W-2, if you choose to include nontaxable payments in earned income for purposes of claiming a credit or other tax benefit."
- Text, `usc-26-2025::sec::s32::c-2-A`: "(i) wages, salaries, tips, and other employee compensation, but only if such amounts are includible in gross income for the taxable year, plus"
- Text, `usc-26-2025::sec::s131::a`: "(a) General rule.—Gross income shall not include amounts received by a foster care provider during the taxable year as qualified foster care payments."
- Engine: Form 1040 marks line.1d unsupported (bindings.ts:278), but line.1z ignores unsupported line.1d and schedule-eic (outcome.ts:53, possible.ts:319) never checks W-2 box 12 code 'II' (unlike box 12 code 'Q', and unlike California FTB 3514 which guards code 'II'). Thus the engine silently excludes W-2 box 12 code II nontaxable Medicaid waiver payments from EIC earned income, matching literal IRC § 32(c)(2)(A)(i) + § 131(a) rather than the Form 1040 line 1d instruction election.
- Effect: A single filer with 1 qualifying child and $12,000 of nontaxable Medicaid waiver payments in W-2 box 12 code II ($0 box 1 wages) gets $0 EIC in the engine (matching literal § 32(c)(2)(A)(i)), whereas electing inclusion under the Form 1040 line 1d instructions yields $4,089 EIC.
- Who meets this: common
- Code: `engine/src/federal/schedule-eic/outcome.ts:53`
- Note from the check: Also covers Form 1040 Step 5 line 2 / Schedule 1 line 8s Medicaid waiver payment election instructions vs. literal IRC § 32(c)(2)(A)(i) + § 131(a).

## Class 3: a text is unclear, in error, or not in the library

**schedule-eic-F22** (medium confidence). Statute is silent/unclear on attributing a child's Form 8814 line 1b tax-exempt interest to the parent for EIC investment income; engine follows Pub. 596 Worksheet 1 line 2.

- Text, `irs-pub-596-2025::sec::interest-and-dividends::b01`: "2. Enter any amount from Form 1040 or 1040-SR, line 2a, plus any amount on Form 8814, line 1b"
- Text, `usc-26-2025::sec::s1::g-7-B`: "(i) the gross income of each child to whom such election applies (to the extent the gross income of such child exceeds twice the amount described in paragraph (4)(A)(ii)(I)) shall be included in such parent's gross income for the taxable year,"
- Text, `usc-26-2025::sec::s1::g-7-B`: "(iii) any interest which is an item of tax preference under section 57(a)(5) of the child shall be treated as an item of tax preference of such parent (and not of such child)."
- Engine: worksheet1 (worksheet1.ts:211) adds the full amount of Form 8814 line 1b (child.line1b from 8814/totals.ts:29) to EIC investment income, following Pub. 596 Worksheet 1 line 2. IRC § 1(g)(7)(B) attributes only excess gross income and § 57(a)(5) AMT private-activity-bond preference interest to the parent, and § 32(i)(2)(B) contains no explicit attribution rule for a child's tax-exempt interest.
- Effect: A single parent with 1 qualifying child, $20,000 W-2 wages, $10,000 of their own interest, and a Form 8814 election for a child with $2,500 of tax-exempt interest on line 1b has $12,500 EIC investment income under Pub. 596 and the engine ($0 EIC) versus $10,000 if line 1b is not attributed under § 1(g)(7)(B) ($4,328 EIC).
- Who meets this: rare
- Code: `engine/src/federal/schedule-eic/worksheet1.ts:211`

**schedule-eic-F35** (high confidence). Statutory interplay of IRC §§ 32(i)(2)(D), 1222(9), and 1231(a)(1) is unclear on whether net section 1231 gains count as EIC disqualified income.

- Text, `irs-pub-596-2025::sec::capital-gain-net-income::b01`: "6. Enter any gain from Form 4797, line 7. If the amount on that line is a loss, enter -0-. (But, if you completed lines 8 and 9 of Form 4797, enter the amount from line 9 instead.)"
- Text, `usc-26-2025::sec::s32::i-2`: "(D) the capital gain net income (as defined in section 1222) of the taxpayer for such taxable year, and"
- Text, `usc-26-2025::sec::s1222::9`: "(9) Capital gain net income.—The term "capital gain net income" means the excess of the gains from sales or exchanges of capital assets over the losses from such sales or exchanges."
- Text, `usc-26-2025::sec::s1231::a-1`: "such gains and losses shall be treated as long-term capital gains or long-term capital losses, as the case may be."
- Engine: worksheet1 (worksheet1.ts:203-205) flags Form 4797 filers as unsupported(FORM_4797_GAP) because Pub. 596 Worksheet 1 line 6 subtracts Form 4797 line 7/9 gain from Form 1040 line 7a (though credit.ts:170 currently stops on base investment income > $11,950 before reaching that guard, see schedule-eic-S3F2). Additionally, the standalone sentence 'Otherwise, stop; you can’t take the EIC.' in irs-1040-inst-2025::sec::definitions-and-special-rules-2::b04 is ambiguous outside the Step 2 limit context.
- Effect: For a single filer with 1 qualifying child, $20,000 W-2 wages, $15,000 Form 4797 line 7 net section 1231 gain (AGI $35,000), and $0 other investment income, excluding section 1231 gain per Pub. 596 Worksheet 1 yields $2,462 EIC, whereas treating net section 1231 gain as capital gain net income under §§ 1231(a)(1) and 32(i)(2)(D) disqualifies the filer ($0 EIC, $2,462 difference).
- Who meets this: rare
- Code: `engine/src/federal/schedule-eic/worksheet1.ts:203`
- Note from the check: Distinct from 1040-F51 (which covers the Class 1 engine bug bypassing FORM_4797_GAP): records the statutory ambiguity across IRC §§ 32(i)(2)(D), 1222(9), and 1231(a)(1) on whether net section 1231 gain counts as disqualified capital gain net income.

## Candidates the check rejected

- **schedule-eic-F2**: eicMayApply ignores non-W-2 line 1z earned income and resolveScheduleEICInfo omits Form 2555 and MFS checks. Rejected: Internal duplicate combining two distinct bugs recorded separately in schedule-eic-F27 (eicMayApply at possible.ts:319 ignoring non-W-2 line 1z earned income) and schedule-eic-F12 (resolveScheduleEICInfo at resolveInfo.ts:45 omitting Form 2555 and MFS checks).
- **schedule-eic-F9**: Birth/death mid-year residency exception: 2025 form, instructions, and Pub. 596 vs. literal IRC § 152(c)(1)(B) and 26 CFR § 1.152-1(b). Rejected: Exact duplicate of already-recorded finding 1040-F56 (EIC birth/death mid-year residency proration in dependents.ts:280 vs. literal IRC § 152(c)(1)(B) and 26 CFR § 1.152-1(b)).
- **schedule-eic-F11**: eicMayApply ignores non-W-2 Form 1040 line 1z earned income (including line 1h disability pensions), suppressing Schedule EIC and EIC questions. Rejected: Exact internal duplicate of schedule-eic-F27 (same eicMayApply bug at possible.ts:319 omitting non-W-2 Form 1040 line 1z earned income such as lines 1c and 1e–1h).
- **schedule-eic-F13**: Step 1 Q2 accepts ITINs and invalid or late SSNs as valid EIC SSNs and never checks Form 1040 line 27c. Rejected: Exact duplicate of already-recorded finding 1040-F50 (same Step 1 Q2 bug at schedule-eic/credit.ts:148 accepting ITINs and invalid/late taxpayer or spouse SSNs and returning WAITING instead of none(true) / Form 1040 line 27c).
- **schedule-eic-F16**: investmentIncomeOverLimit swallows FORM_4797_GAP, silently denying EIC to Form 4797 filers with line 7a gains over $11,950. Rejected: Exact duplicate of already-recorded finding 1040-F51 (same bug at schedule-eic/credit.ts:159-172 and 318 where investmentIncomeOverLimit swallows FORM_4797_GAP, plus stale comment at credit.ts:165).
- **schedule-eic-F17**: Pub. 596 Worksheet 1 omits Schedule E line 40 (Form 4835 passive net farm rental income or loss). Rejected: Exact duplicate of already-recorded finding 1040-F52 (same omission of Schedule E line 40 / Form 4835 passive net farm rental income or loss in schedule-eic/worksheet1.ts:137-181).
- **schedule-eic-F18**: Childless EIC age 25-64 test ignores taxpayer or spouse death during 2025. Rejected: Exact duplicate of already-recorded finding 1040-F54 (same childless EIC age 25–64 bug at schedule-eic/credit.ts:200 ignoring 2025 taxpayer and spouse dates of death).
- **schedule-eic-F20**: Separated-spouse EIC test follows Form 1040 instructions ('legally separated according to state law') rather than broader IRC § 32(d)(2)(B)(iii)(II) and § 121(d)(3)(C). Rejected: Exact duplicate of already-recorded finding 1040-F57 (same Class 2 conflict at schedule-eic/credit.ts:179 between Form 1040 instructions requiring state-law legal separation and broader IRC § 32(d)(2)(B)(iii)(II) / § 121(d)(3)(C)).
- **schedule-eic-F21**: Form 1040 Step 4 Q2 and Pub. 596 Rule 11 disagree on checking Form 1040 line 27c when failing the childless age 25-64 test. Rejected: Two readings produce the same dollar result ($0 EIC) in every reachable case; differs only on printing the informational Form 1040 line 27c checkbox with no dollar impact.
- **schedule-eic-F23**: Birth, death, adoption, and foster-placement residency exceptions have no current statutory or regulatory basis; engine follows Form 1040 instructions. Rejected: Exact duplicate of already-recorded finding 1040-F56 (birth/death proration vs. IRC § 152(c)(1)(B)) and kept finding schedule-eic-F10 (mid-year adoption/foster placement vs. Pub. 596 and IRC § 152(c)(1)(B)).
- **schedule-eic-F24**: Form 1040 EIC Step 3 Q6 'No.' text error instructs all non-joint filers with a qualifying child to check the separated-spouses box; engine follows Definitions and Special Rules. Rejected: Exact duplicate of already-recorded finding 1040-F59 (same Form 1040 Step 3 Q6 'No.' text error and engine behavior at 1040/header.ts:154).
- **schedule-eic-F25**: Childless EIC age test ignores taxpayer and spouse 2025 dates of death. Rejected: Exact duplicate of already-recorded finding 1040-F54 (same childless EIC age test bug at schedule-eic/credit.ts:200 ignoring 2025 dates of death; also duplicates schedule-eic-F18).
- **schedule-eic-F26**: Form 4797 section 1231 gain over $11,950 silently zeroes EIC instead of triggering Worksheet 1 guard. Rejected: Exact duplicate of already-recorded finding 1040-F51 (same bug at schedule-eic/credit.ts:170 and 318 where investmentIncomeOverLimit swallows FORM_4797_GAP; also duplicates schedule-eic-F16).
- **schedule-eic-F29**: Worksheet B omits spouse's Schedule C, Schedule F, and Schedule SE amounts on a joint return. Rejected: Exact duplicate of already-recorded finding 1040-F61 (same EIC Worksheet B bug at schedule-eic/outcome.ts:66-88 omitting spouse Schedule C/F/SE amounts on joint returns and unable to combine Parts 1 and 2).
- **schedule-eic-F30**: Nonresident or dual-status alien on a joint return is allowed EIC unconditionally without verifying § 6013(g)/(h) election. Rejected: Exact internal duplicate of schedule-eic-F14 (same MFJ nonresident/dual-status alien bypass at schedule-eic/credit.ts:151 and resolveInfo.ts:46).
- **schedule-eic-F32**: Medicaid waiver payments election: Form 1040 instructions permit electing to include excluded payments while IRC § 32(c)(2)(A)(i) requires gross-income inclusion. Rejected: Exact internal duplicate of schedule-eic-F19 (same Class 2 conflict at schedule-eic/outcome.ts:53 between Form 1040 instructions permitting Medicaid waiver payment inclusion and IRC § 32(c)(2)(A)(i) + § 131(a)).
- **schedule-eic-F33**: IRC § 32(c)(1)(A)(ii)(I) is unclear on whether both joint-return spouses must have a U.S. main home for childless EIC. Rejected: Exact duplicate of already-recorded finding 8862-F10 (same IRC § 32(c)(1)(A)(ii)(I) ambiguity on whether both joint-return spouses must meet the childless EIC U.S. main-home test).
- **schedule-eic-F34**: Form 1040 instructions for church employees cross-reference line 1a instead of line 1z. Rejected: Exact duplicate of already-recorded finding 1040-F60 (same Form 1040 church employee instruction error cross-referencing line 1a instead of line 1z).
