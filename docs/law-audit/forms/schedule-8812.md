# Schedule 8812 — Law Audit Findings

Back to [findings index](../findings.md) | [tracking](../tracking.md)

- **Form folder:** `schedule-8812`
- **Audit date:** 2026-11-27
- **Kept findings:** 5 Class 1 / 0 Class 2 / 4 Class 3 / 0 Class 4 (9 total)
- **Worked examples in the instructions:** 3

## Class 1: the texts agree and the engine does something else or less

**schedule-8812-F1** (medium confidence). The child tax credit is given without a check of the taxpayer's own SSN.

- Text, `irs-1040s8-inst-2025::sec::taxpayer-identification-number::b01`: "If you, and your spouse if filing jointly, do not have a valid SSN, you can't claim the CTC or ACTC on either your original or an amended 2025 return."
- Text, `irs-1040s8-inst-2025::sec::what-s-new::b01`: "Beginning in tax year 2025, you must have a valid SSN to claim the CTC or ACTC."
- Text, `usc-26-2025::sec::s24::h-7`: "(i) the taxpayer's social security number (or, in the case of a joint return, the social security number of at least 1 spouse), and"
- Text, `usc-26-2025::sec::s24::h-4`: "(C) Certain qualifying children.—In the case of any qualifying child with respect to whom a credit is not allowed under this section by reason of paragraph (7), such child shall be treated as a dependent to whom subparagraph (A) applies."
- Engine: dependentCredit() reads only the dependent's answers. No fact says that the taxpayer (and the spouse) has an ITIN and no SSN, and nothing is unsupported or asked. The code comment names the gap: "a taxpayer with only an ITIN has no fact yet".
- Effect: A single filer with an ITIN, one child under 17 with an SSN, and tax of $3,000: the engine gives $2,200 on line 14. The texts give no child tax credit; by section 24(h)(4)(C) the child gets $500. The credit is $1,700 too high, and any additional child tax credit is given too.
- Who meets this: Rare: a return where no filer has an SSN valid for employment. The engine has no input for it, so the number in the SSN field is taken as an SSN.
- Code: `engine/src/facts/kinds/dependents.ts:305`

**schedule-8812-F2** (medium confidence). Line 21 leaves out tier 1 railroad retirement tax (Form W-2 box 14).

- Text, `irs-1040s8-inst-2025::sec::additional-medicare-tax-and-rrta-tax-worksheet::b02`: "8. Enter the Tier 1 tax (Form(s) W-2, box 14)"
- Text, `irs-1040s8-inst-2025::sec::additional-medicare-tax-and-rrta-tax-worksheet::b03`: "16. Add lines 6, 7, 11, and 15."
- Text, `usc-26-2025::sec::s24::d-2`: "(i) the amount of the taxes imposed by sections 3101 and 3201(a) on amounts received by the taxpayer during the calendar year in which the taxable year begins,"
- Engine: Adds W-2 boxes 4 and 6 and the Form 8959 amounts (lines 1 to 7 of the worksheet). Lines 8 to 15 (tier 1 tax and tier 1 Medicare tax in box 14, Form 8959 line 17, Forms CT-2) are not read. The W-2 fact holds box 14 entries. Only a comment says "Tier 1 RRTA has no fact"; the line is not unsupported. Credit Limit Worksheet B line 7 uses the same function.
- Effect: A railroad employee with 3 children, $4,000 of pay, $306 of tier 1 tax in box 14 and no earned income credit: line 20 is $225, line 25 is $306 by the worksheet and $0 in the engine, so line 27 is $225 where the texts give $306. $81 too low.
- Who meets this: Rare: a railroad employee (or employee representative) with 3 or more qualifying children whose line 20 is less than line 17 and whose earned income credit is less than the taxes.
- Code: `engine/src/federal/schedule-8812/worksheetB.ts:65`

**schedule-8812-F3** (high confidence). Line 2b is an engine gap on every return with no Form 2555, with a reason that is no longer true.

- Text, `irs-1040s8-face-2025::sec::face-part-i::b01`: "b Enter the amounts from lines 45 and 50 of your Form 2555"
- Engine: Without Form 2555 the binding returns unsupported("The foreign earned income and housing exclusions (Form 2555) have no fact kind."). The engine now has Form 2555 (federal/2555) and reads its lines 45 and 50 on this line. A filer with no Form 2555 has nothing to enter: the line is blank, not a gap.
- Effect: No dollars: sum() counts the gap as 0. Every Schedule 8812 with no Form 2555 lists a gap that does not exist (tests/unit/federal/2555/form.test.ts:71 expects it).
- Who meets this: Common: every return that files Schedule 8812 and no Form 2555.
- Code: `engine/src/federal/schedule-8812/bindings.ts:65`

**schedule-8812-F4** (low confidence). A child born and died in 2025 with no SSN gets neither credit.

- Text, `irs-1040s8-inst-2025::sec::taxpayer-identification-number::b02`: "If your qualifying child was born and died in 2025 and you do not have an SSN for the child, attach a copy of the child's birth certificate, death certificate, or hospital records."
- Engine: dependentCredit() gives the child tax credit only with dependent.ssn, and with no SSN and no other TIN the result is "none". The dependent fact takes a date of birth and a date of death in 2025, but no rule uses them for the SSN.
- Effect: A child born and died in 2025, no SSN, parents with tax of $3,000: the engine gives $0 for the child where the instructions let the parent claim the child with the attachment ($2,200).
- Who meets this: Rare.
- Code: `engine/src/facts/kinds/dependents.ts:332`

**schedule-8812-F5** (medium confidence). No rule for an adopted child who is not a U.S. citizen, national or resident alien.

- Text, `irs-1040s8-inst-2025::sec::credits-for-qualifying-children::b03`: "If you are a U.S. citizen or U.S. national and your adopted child lived with you all year as a member of your household in 2025, that child meets condition (3), earlier, to be a qualifying person for the ODC."
- Engine: The citizenship test is the one stated answer usCitizenOrResident. With false the result is "none" for every dependent; the relationship (adopted child), the months in the home and the taxpayer's citizenship are not read for an exception.
- Effect: A U.S. citizen with an adopted child who is a nonresident alien with an ATIN and lived with the citizen all year: the engine gives $0, the instructions give the $500 credit for other dependents.
- Who meets this: Rare. The right result comes only if the answer is recorded as true against the field's name.
- Code: `engine/src/facts/kinds/dependents.ts:335`

## Class 3: a text is unclear, in error, or not in the library

**schedule-8812-F6** (medium confidence). Effective date not checkable: points where the current section 24 text and the 2025 form can differ by an amendment's start date.

- Text, `usc-26-2025::sec::s24::h-2`: "Subsection (a) shall be applied by substituting "$2,200" for "$1,000"."
- Text, `usc-26-2025::sec::s24::h-7`: "(i) the taxpayer's social security number (or, in the case of a joint return, the social security number of at least 1 spouse), and"
- Text, `irs-1040s8-inst-2025::sec::what-s-new::b01`: "Beginning in tax year 2025, you must have a valid SSN to claim the CTC or ACTC."
- Text, `usc-26-2025::sec::s24::h-7`: "(ii) before the due date for such return."
- Text, `irs-1040s8-inst-2025::sec::taxpayer-identification-number::b01`: "Valid SSN. For the CTC and ACTC, a valid SSN is one that is valid for employment and that is issued by the Social Security Administration before the due date of your 2025 return"
- Text, `usc-26-2025::sec::s24::j-1`: "The amount of the credit allowed under this section to any taxpayer for any taxable year shall be reduced (but not below zero) by the aggregate amount of payments made under section 7527A to such taxpayer during such taxable year."
- Text, `usc-26-2025::sec::s24::g`: "no credit shall be allowed under this section for any subsequent taxable year unless the taxpayer provides such information as the Secretary may require to demonstrate eligibility for such credit."
- Text, `irs-1040s8-inst-2025::sec::improper-claims::b01`: "If your CTC, ACTC, or ODC for a year after 2015 was denied or reduced for any reason other than a math or clerical error, you must attach Form 8862 to your tax return to claim the CTC, ACTC, or ODC unless an exception applies."
- Text, `usc-26-2025::sec::s24::i`: "the $1,400 amount in subsection (h)(5) shall be increased by an amount equal to—"
- Engine: Follows the 2025 form: $2,200 for each child, $500 for each other dependent, $400,000 and $200,000 thresholds, $2,500 floor, 15%, and no line for advance payments. It does not check the taxpayer's SSN (F1) or any issue date.
- Effect: No dollars known. The library holds the current code with no notes, so these cannot be checked for 2025: (1) the year the $2,200 starts; (2) the year the taxpayer's SSN rule starts (the instructions say 2025); (3) the instructions add "(including extensions)" to the due date, the statute passage does not; (4) section 24(j) reduces the credit by advance payments and the 2025 form has no line for them (the years 24(j) applies to are in text or notes not held); (5) the instructions limit the Form 8862 rule to a year after 2015, the statute passage has no date; (6) the first year of the inflation adjustment of the $1,400 and of the $2,200.
- Who meets this: Every return with the schedule, if a start date differs from what the form shows.
- Code: `engine/src/federal/schedule-8812/bindings.ts:26`

**schedule-8812-F7** (high confidence). Amount not checkable: the $1,700 for each child (and the $5,100 test) comes from a revenue procedure the library does not hold.

- Text, `irs-1040s8-face-2025::sec::face-part-i::b03`: "b Number of qualifying children under age 17 with the required social security number: x $1,700. Enter the result."
- Text, `usc-26-2025::sec::s24::h-5`: "shall not exceed $1,400"
- Text, `usc-26-2025::sec::s24::i`: "the $1,400 amount in subsection (h)(5) shall be increased by an amount equal to—"
- Engine: Uses $1,700 for each child (ADDITIONAL_CREDIT_PER_CHILD) and $5,100 for the Part II-B test, as the form face prints them.
- Effect: No dollars: the engine and the form agree. Only the step from the statute's $1,400 to $1,700 cannot be checked.
- Who meets this: Every return with Part II-A.
- Code: `engine/src/federal/schedule-8812/worksheetB.ts:31`

**schedule-8812-F8** (low confidence). A child born on January 1, 2009: no Schedule 8812 text says whether the child is under 17 at the end of 2025.

- Text, `irs-1040s8-inst-2025::sec::credits-for-qualifying-children::b01`: "the child must be your dependent, under age 17 at the end of 2025"
- Text, `usc-26-2025::sec::s24::c`: "who has not attained age 17."
- Text, `irs-1040-inst-2025::sec::tax-table-or-tax-computation-work::b02`: "A child born on January 1, 2008, is considered to be age 18 at the end of 2025"
- Engine: Age is 2025 minus the birth year; the month and day are not read. A child born on January 1, 2009 is 16 and gets the child tax credit.
- Effect: If the rule the Form 1040 instructions state for another line (a January 1 birthday counts as the age reached the day before) applies here, the child is 17 at the end of 2025: the engine gives $2,200 where the texts give $500, $1,700 too high.
- Who meets this: Rare: a child born on January 1, 2009.
- Code: `engine/src/facts/kinds/dependents.ts:249`

**schedule-8812-F9** (low confidence). Credit Limit Worksheet A has no floor at zero, and the engine lets lines 13 and 14 go below zero.

- Text, `irs-1040s8-inst-2025::sec::line-21::b03`: "5. Subtract line 4 from line 3. Enter here and on Schedule 8812, line 13."
- Text, `irs-1040s8-face-2025::sec::face-part-i::b02`: "14 Enter the smaller of line 12 or line 13. This is your child tax credit and credit for other dependents"
- Text, `irs-1040s8-inst-2025::sec::limits-on-the-ctc-and-odc::b01`: "If the amount is zero, you cannot take either credit because there is no tax to reduce."
- Engine: Line 13 is Form 1040 line 18 less the Schedule 3 credits less Worksheet B line 15, with no floor. Line 14 is Math.min(line 12, line 13), so a negative line 13 is a negative credit on Form 1040 line 19 (federal/1040/taxAndCredits.ts:137), and line 16a (line 12 less line 14) is more than line 12.
- Effect: If Schedule 3 credits of $1,200 meet tax of $1,000: line 13 is -$200, Form 1040 line 19 is -$200 (tax $200 too high), and line 16a is $200 more than line 12.
- Who meets this: Only if the Schedule 3 credits the worksheet subtracts can exceed Form 1040 line 18 in the engine. Each credit form has its own tax limit, so this may never run.
- Code: `engine/src/federal/schedule-8812/bindings.ts:198`

## Candidates the check rejected

None.
