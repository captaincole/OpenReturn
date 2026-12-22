/*
 * Section 25A: the American opportunity credit and the lifetime learning credit.
 * Form 8863 for tax year 2025, with the lines it feeds: Form 1040 line 29 and Schedule 3 line 3.
 *
 * Which law. The library holds § 25A as Pub. L. 119-21 (July 4, 2025) amended it. The Act changed
 * paragraph (g)(1) only, for years after 2025 (`25A-G1-EFFDATE-SSN`).
 *
 * Which regulations. 26 CFR 1.25A-1 to 1.25A-5 are from 2002, when the credit of (a)(1) was the Hope
 * Scholarship Credit. Congress has since changed its amounts, its number of years, its income limits
 * and made a part of it refundable.
 *   - They still decide which expenses count and when (1.25A-2 and 1.25A-5), who claims for a dependent
 *     (1.25A-1(f)), that one student gets one credit (1.25A-1(b)), and the drug conviction (1.25A-3(d)).
 *   - Out of date: the amounts of 1.25A-3(a) and (b), two years in 1.25A-3(c) and (d)(1)(iii), the income
 *     limits of 1.25A-1(c), "nonrefundable" in 1.25A-1(a), and the $5,000 limit in example 1 of
 *     1.25A-4(a)(4). `sweeps/sweep025a.ts` runs each example that has dollars and says which part of it holds.
 *
 * What the module does not cover:
 *   - What each payment was for. The expenses are stated amounts here and in the engine.
 *   - The amount recaptured after a refund of an earlier year's expenses (26 CFR 1.25A-5(f)(3)). The
 *     engine does not compute it either: the filer states it, and the engine adds it to Form 1040 line
 *     16. Here it is a part of `taxBeforeCredits`.
 */

include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"

module IRC_025A_Education {
  import opened TaxCore
  import IrsSourceIds

  // ---------------------------------------------------------------------------
  // Numbers, each as its own block prints it (checked by checkNumbers.mjs)
  // ---------------------------------------------------------------------------

  // Subsection (b)(1): the American opportunity credit of one student.
  const FULL_TIER_b1A := StatuteNumber(2000, "as does not exceed $2,000, plus", IrsSourceIds.USC_s25a__b_1)
  const PARTIAL_RATE_b1B := StatuteNumber(25, "25 percent of such expenses so paid", IrsSourceIds.USC_s25a__b_1)
  const EXPENSE_LIMIT_b1B := StatuteNumber(4000, "exceeds $2,000 but does not exceed $4,000", IrsSourceIds.USC_s25a__b_1)

  // 26 CFR 1.25A-3(a)(1): the same credit in 2002.
  const FULL_TIER_REG := StatuteNumber(1000, "100 percent of the first $1,000 of qualified tuition", IrsSourceIds.CFR_s1_25a_3__a)
  const PARTIAL_RATE_REG := StatuteNumber(50, "50 percent of the next $1,000 of such expenses", IrsSourceIds.CFR_s1_25a_3__a)
  const NEXT_TIER_REG := StatuteNumber(1000, "50 percent of the next $1,000 of such expenses", IrsSourceIds.CFR_s1_25a_3__a)

  // Subsection (c)(1): the lifetime learning credit of one return.
  const LIFETIME_RATE_c1 := StatuteNumber(20, "20 percent of so much of the qualified tuition", IrsSourceIds.USC_s25a__c)
  const LIFETIME_LIMIT_c1 := StatuteNumber(10000, "as does not exceed $10,000", IrsSourceIds.USC_s25a__c)

  // Subsection (d)(1): the phase-out.
  const THRESHOLD_d1Aii := StatuteNumber(80000, "$80,000 ($160,000 in the case of a joint return)", IrsSourceIds.USC_s25a__d)
  const THRESHOLD_JOINT_d1Aii := StatuteNumber(160000, "($160,000 in the case of a joint return)", IrsSourceIds.USC_s25a__d)
  const RANGE_d1B := StatuteNumber(10000, "$10,000 ($20,000 in the case of a joint return)", IrsSourceIds.USC_s25a__d)
  const RANGE_JOINT_d1B := StatuteNumber(20000, "($20,000 in the case of a joint return)", IrsSourceIds.USC_s25a__d)

  // Subsection (i) says "forty percent" in words. Line 8 prints the number.
  const REFUNDABLE_RATE_i := StatuteNumber(40, "Multiply line 7 by 40% (0.40)", IrsSourceIds.CORPUS_irs_8863_face_2025__face_part_i__b02)

  // Section 1(g)(2)(A), with the ages of section 152(c)(3)(A).
  const AGE_1g2Ai := StatuteNumber(18, "has not attained age 18 before the close of the taxable year", IrsSourceIds.USC_s1__g_2)
  const AGE_152c3Ai := StatuteNumber(19, "has not attained the age of 19", IrsSourceIds.USC_s152__c_3)
  const AGE_152c3Aii := StatuteNumber(24, "is a student who has not attained the age of 24", IrsSourceIds.USC_s152__c_3)

  // Pub. L. 119-21 § 70606(c): "shall apply to taxable years beginning after December 31, 2025". The
  // library does not hold that sentence. Pub. 970 states the first year of the new rule.
  const FIRST_YEAR_OF_ACT := StatuteNumber(2026, "Identification requirement. Beginning in 2026", IrsSourceIds.CORPUS_irs_pub_970_2025__what_s_new_for_tax_year_2026__b01)

  // Lines 6 and 17 say "rounded to at least three places", in words, and print a full share as
  // 1.000: these digits after the point.
  const RATIO_PLACES_AT_LEAST: int := |"000"|
  const DECIMAL_BASE: int := |"0123456789"|
  const CENTS_PER_DOLLAR: int := PERCENT

  // ---------------------------------------------------------------------------
  // Places where two official texts differ. The code selects each rule from `.chosen`.
  // ---------------------------------------------------------------------------

  datatype NumberRule = TaxpayerNumberThrough2025 | SocialSecurityNumberAlways
  const ACTIVE_NUMBER_RULE: RuleChoice<NumberRule> := RuleChoice(
    id := "25A-G1-EFFDATE-SSN",
    chosen := TaxpayerNumberThrough2025,
    rejected := SocialSecurityNumberAlways,
    chosenSource := "Pub. L. 119-21, § 70606(c); 2025 Form 8863 instructions, Table 1",
    rejectedSource := IrsSourceIds.USC_s25a__g_1,
    reason := "The library's (g)(1)(A) asks for a social security number. The Act wrote it for taxable years beginning after December 31, 2025. A 2025 return follows the text before the Act: a taxpayer identification number, so an ITIN is enough."
  )

  datatype LifetimeNumberRule = NumberOnTheReturn | NumberIssuedByTheDueDate
  const ACTIVE_LIFETIME_NUMBER_RULE: RuleChoice<LifetimeNumberRule> := RuleChoice(
    id := "25A-G1-LIFETIME-TIN-DATE",
    chosen := NumberOnTheReturn,
    rejected := NumberIssuedByTheDueDate,
    chosenSource := IrsSourceIds.CFR_s1_25a_1__e,
    rejectedSource := IrsSourceIds.CORPUS_irs_8863_inst_2025__payments_for__b01,
    reason := "For the lifetime learning credit the regulation asks that the return include the student's name and number. The statute for 2025 said the same, and asked for a number issued by the due date of the return only for the American opportunity credit ((g)(1)(B), before Pub. L. 119-21). Table 1 of the instructions asks for it for both credits."
  )

  datatype RatioReading = RoundedDecimal | ExactFraction
  const ACTIVE_RATIO_RULE: RuleChoice<RatioReading> := RuleChoice(
    id := "25A-D1-RATIO-PRECISION",
    chosen := RoundedDecimal,
    rejected := ExactFraction,
    chosenSource := IrsSourceIds.CORPUS_irs_8863_face_2025__face_part_i__b01,
    rejectedSource := IrsSourceIds.USC_s25a__d,
    reason := "Subsection (d)(1) reduces each credit by an exact ratio. Lines 6 and 17 divide the room left under the limit by the range and enter the result as a decimal rounded to at least three places. The filer picks the number of places, three or more. The check takes it from the return and requires the exact rounding to that number. Five places always give the statute's exact ratio, because the range is $10,000 or $20,000, so the form never takes the exact result away. The form's own text is the only support found for fewer places."
  )

  datatype IncomeAddedBack = ExcludedIncomeOnly | HousingDeductionToo
  const ACTIVE_MAGI_RULE: RuleChoice<IncomeAddedBack> := RuleChoice(
    id := "25A-D2-HOUSING-DEDUCTION",
    chosen := ExcludedIncomeOnly,
    rejected := HousingDeductionToo,
    chosenSource := IrsSourceIds.USC_s25a__d,
    rejectedSource := IrsSourceIds.CORPUS_irs_pub_970_2025__magi_for_the_american__b01,
    reason := "Subsection (d)(2) adds back any amount excluded from gross income under section 911. The foreign housing deduction is not such an amount: section 911(c)(4)(A) makes it a deduction in computing adjusted gross income. Worksheets 2-1 and 3-1 of Pub. 970 add it back (Form 2555 line 50). The regulation, 26 CFR 1.25A-1(c)(2), and the instructions for line 3 speak of excluded income only, as the statute does. The contrary view: CCA 201313023 says that the tax forms treat the deduction and the exclusion the same, as the statute intends, but it speaks of the tax rates of section 911(f), not of section 25A. Open for a tax professional."
  )

  datatype AddedBack = AmountExcluded | AmountExcludedLessDeniedDeductions
  const ACTIVE_ADD_BACK_RULE: RuleChoice<AddedBack> := RuleChoice(
    id := "25A-D2-DENIED-DEDUCTIONS",
    chosen := AmountExcluded,
    rejected := AmountExcludedLessDeniedDeductions,
    chosenSource := IrsSourceIds.USC_s25a__d,
    rejectedSource := IrsSourceIds.CORPUS_irs_pub_970_2025__magi_for_the_american__b01,
    reason := "Subsection (d)(2) adds back any amount excluded from gross income under section 911, 931 or 933, and 26 CFR 1.25A-1(c)(2) has the same words. Worksheets 2-1 and 3-1 of Pub. 970 add Form 2555 line 45, which is less by the deductions that section 911(d)(6) denies. 24-B1-DENIED-DEDUCTIONS is the same question on the same words, and its entry has the full discussion. Open for a tax professional."
  )

  datatype ConvictionYear = YearOfTheCredit | YearThePeriodEnds
  const ACTIVE_CONVICTION_RULE: RuleChoice<ConvictionYear> := RuleChoice(
    id := "25A-B2D-CONVICTION-YEAR",
    chosen := YearOfTheCredit,
    rejected := YearThePeriodEnds,
    chosenSource := IrsSourceIds.CFR_s1_25a_3__d_1_iv,
    rejectedSource := IrsSourceIds.USC_s25a__b_2_D,
    reason := "Subsection (b)(2)(D) counts a conviction before the end of the taxable year in which the academic period ends. For a period paid for in 2025 that runs in 2026, that is the end of 2026. The regulation counts a conviction as of the end of the year of the credit, and its example decides this case: tuition paid in December for a term that begins in January, and no conviction as of December 31 (26 CFR 1.25A-3(e)(2)). Line 26 says the same."
  )

  datatype NonacademicFees = CountWhenRequired | NeverCount
  const ACTIVE_FEE_RULE: RuleChoice<NonacademicFees> := RuleChoice(
    id := "25A-F1C-NONACADEMIC-FEES",
    chosen := CountWhenRequired,
    rejected := NeverCount,
    chosenSource := IrsSourceIds.CFR_s1_25a_2__d_2,
    rejectedSource := IrsSourceIds.USC_s25a__f_1,
    reason := "Subsection (f)(1)(C) says that the expenses do not include student activity fees, athletic fees or other expenses unrelated to the course of instruction. The regulation counts such a fee when the school requires it for enrollment or attendance, and example 3 of 26 CFR 1.25A-2(d)(6) counts a student activity fee. The instructions follow the regulation. Both texts leave out insurance; the regulation, in paragraph (d)(3), also leaves out room and board, student health fees and transportation, required or not."
  )

  datatype PossessionResident = NoRefundablePart | RefundablePart
  const ACTIVE_POSSESSION_RULE: RuleChoice<PossessionResident> := RuleChoice(
    id := "25A-I-POSSESSION-RESIDENT",
    chosen := NoRefundablePart,
    rejected := RefundablePart,
    chosenSource := "Pub. L. 111-5, § 1004(c)(2), as amended (note under 26 U.S.C. 25A); Pub. 1321",
    rejectedSource := IrsSourceIds.USC_s25a__i,
    reason := "Subsection (i) names one person who gets no refundable part: a child under section 1(g). The Act that made the credit refundable has a second one outside the Code: the refundable part shall not apply to a bona fide resident of any possession of the United States, because the possession pays it. Form 8863 and its instructions do not say this. Pub. 1321 does."
  )

  datatype HalfOfSupport = EarnedAtMostHalf | EarnedLessThanHalf
  const ACTIVE_SUPPORT_RULE: RuleChoice<HalfOfSupport> := RuleChoice(
    id := "25A-I-HALF-OF-SUPPORT",
    chosen := EarnedAtMostHalf,
    rejected := EarnedLessThanHalf,
    chosenSource := IrsSourceIds.USC_s1__g_2,
    rejectedSource := IrsSourceIds.CORPUS_irs_8863_inst_2025__line_7__b02,
    reason := "Section 1(g)(2)(A)(ii)(II) reaches a child whose earned income does not exceed one-half of the support. The line 7 instructions ask whether it was less than one-half. They differ when it is exactly one-half. The instructions for Form 8615 follow the statute."
  )

  datatype AgeRule = OnTheDayBeforeTheBirthday | OnTheBirthday
  const ACTIVE_AGE_RULE: RuleChoice<AgeRule> := RuleChoice(
    id := "25A-I-JANUARY-1-BIRTHDAY",
    chosen := OnTheDayBeforeTheBirthday,
    rejected := OnTheBirthday,
    chosenSource := "26 CFR 1.151-1(c)(2); 2025 Form 8615 instructions, Certain January 1 birthdays",
    rejectedSource := IrsSourceIds.USC_s1__g_2,
    reason := "Section 1(g)(2) asks what age the child has attained before the close of the year, and does not say on which day a person attains an age. The instructions for Form 8615, which apply section 1(g), count a birthday on January 1 as the day before. 26 CFR 1.151-1(c)(2) states that rule, but for the age of 65 only. Against it: section 1(g)(2)(A)(ii)(I) borrows the ages of section 152(c)(3), and Rev. Rul. 2003-72 counts the birthday itself for the same age tests, which were in section 151 then. The ruling does not name section 1, and the instructions are newer. Open for a tax professional."
  )

  datatype StatementReading = OneStatementIsEnough | StatementFromEachSchool
  const ACTIVE_STATEMENT_RULE: RuleChoice<StatementReading> := RuleChoice(
    id := "25A-G8-STATEMENT-EACH-SCHOOL",
    chosen := OneStatementIsEnough,
    rejected := StatementFromEachSchool,
    chosenSource := IrsSourceIds.USC_s25a__g_8,
    rejectedSource := IrsSourceIds.CORPUS_irs_8863_face_2025__face_part_iii__b01,
    reason := "A student paid two schools, and only one sent a Form 1098-T. Subsection (g)(8) asks that the taxpayer receive a statement, and not one for each payment. The paragraph for the employer number, (g)(1)(B), says any institution to which the taxpayer paid; (g)(8) has no such words. The instructions let the filer count expenses that are not reported on Form 1098-T, with proof of payment. The other reading: a statement holds the payments of one school (section 6050S(b)(2)), and line 22(2) asks about each school. So the expenses of a school with no statement and no excuse would not count. OPEN: for a tax professional. No final regulation, ruling or case found decides it."
  )

  datatype CreditAmounts = StatuteAmounts | RegulationAmounts
  const ACTIVE_AMOUNTS_RULE: RuleChoice<CreditAmounts> := RuleChoice(
    id := "25A-B1-REGULATION-OUTDATED",
    chosen := StatuteAmounts,
    rejected := RegulationAmounts,
    chosenSource := IrsSourceIds.USC_s25a__b_1,
    rejectedSource := IrsSourceIds.CFR_s1_25a_3__a,
    reason := "The regulation states the Hope Scholarship Credit of 2002: all of the first $1,000 and half of the next $1,000, for two years. Pub. L. 111-5 (2009) and Pub. L. 115-141 (2018) replaced its amounts and its years. The statute is followed."
  )

  function RecordOf<T>(rule: RuleChoice<T>, kind: string, chosen: string, rejected: string, whenScope: string): RuleConflictRecord {
    RuleConflictRecord(
      rule.id, "IRC_025A_Education", kind, chosen, rejected, rule.chosenSource, rule.rejectedSource, whenScope, rule.reason)
  }

  function ConflictRecords(): seq<RuleConflictRecord> {
    [
      RecordOf(ACTIVE_NUMBER_RULE, "effective_date", "TaxpayerNumberThrough2025", "SocialSecurityNumberAlways",
        "A filer or a student with an ITIN or an ATIN"),
      RecordOf(ACTIVE_LIFETIME_NUMBER_RULE, "partial_conflict", "NumberOnTheReturn", "NumberIssuedByTheDueDate",
        "Lifetime learning credit for a student whose number was issued after the due date of the return"),
      RecordOf(ACTIVE_RATIO_RULE, "form_mechanics", "RoundedDecimal", "ExactFraction",
        "Income inside the phase-out range, with a ratio of more places than the filer used"),
      RecordOf(ACTIVE_MAGI_RULE, "partial_conflict", "ExcludedIncomeOnly", "HousingDeductionToo",
        "A filer with a foreign housing deduction and income near the phase-out"),
      RecordOf(ACTIVE_ADD_BACK_RULE, "partial_conflict", "AmountExcluded", "AmountExcludedLessDeniedDeductions",
        "Excluded income with deductions that belong to it, and income near the phase-out"),
      RecordOf(ACTIVE_CONVICTION_RULE, "partial_conflict", "YearOfTheCredit", "YearThePeriodEnds",
        "A period paid for in 2025 that ends in 2026, and a conviction in 2026"),
      RecordOf(ACTIVE_FEE_RULE, "partial_conflict", "CountWhenRequired", "NeverCount",
        "A school that requires an activity or athletic fee"),
      RecordOf(ACTIVE_POSSESSION_RULE, "partial_conflict", "NoRefundablePart", "RefundablePart",
        "A bona fide resident of Puerto Rico, American Samoa or another possession"),
      RecordOf(ACTIVE_SUPPORT_RULE, "partial_conflict", "EarnedAtMostHalf", "EarnedLessThanHalf",
        "A filer aged 18 to 23 whose earned income is exactly half of the support"),
      RecordOf(ACTIVE_AGE_RULE, "choice", "OnTheDayBeforeTheBirthday", "OnTheBirthday",
        "A filer born on January 1 who turns 18, 19 or 24 the day after the year ends"),
      RecordOf(ACTIVE_STATEMENT_RULE, "choice", "OneStatementIsEnough", "StatementFromEachSchool",
        "A student who paid two schools, one of which sent no Form 1098-T and has no excuse"),
      RecordOf(ACTIVE_AMOUNTS_RULE, "partial_conflict", "StatuteAmounts", "RegulationAmounts",
        "Every American opportunity credit")
    ]
  }

  // ---------------------------------------------------------------------------
  // Facts and the return
  // ---------------------------------------------------------------------------

  // A taxpayer identification number: a social security number valid for work, or another number (an
  // ITIN, an ATIN), and whether it was issued by the due date of the return.
  datatype IdNumber = NoNumber | IdNumber(socialSecurity: bool, issuedByDueDate: bool)

  datatype Institution = Institution(
    statementReceived: bool,       // Form 1098-T, line 22(2)
    statementExcused: bool,        // the school need not furnish one, or was asked for it
    employerNumberOnReturn: bool   // line 22(4)
  )

  // A fee that the school requires for enrollment or attendance, and that is not for a course. A
  // personal expense is insurance, a student health fee, transportation, room or board.
  datatype RequiredFee = RequiredFee(personalExpense: bool, amount: Cents)

  // One academic period that began in 2025, or in the first 3 months of 2026 when paid in 2025.
  datatype AcademicPeriod = AcademicPeriod(
    school: nat,                    // the place of its school in `institutions`
    tuitionAndFees: Cents,          // required for enrollment or attendance; the engine states every fee that counts in it
    nonacademicFees: seq<RequiredFee>,
    courseMaterials: Cents,         // needed for the course, and not paid to the school as a condition of enrollment
    taxFreeAssistance: Cents,       // received in 2025 for this period
    assistanceBeforeFiling: Cents,  // received in 2026, before the return is filed
    refunds: Cents,
    endsNextYear: bool
  )

  datatype StudentIs = Taxpayer | Spouse | ClaimedDependent | SomeoneElse
  datatype DrugFelony = NoConviction | ConvictedByYearEnd | ConvictedNextYear

  datatype Student = Student(
    who: StudentIs,
    number: IdNumber,
    institutions: seq<Institution>,
    creditInFourPriorYears: bool,    // line 23
    halfTimeInDegreeProgram: bool,   // line 24
    completedFirstFourYears: bool,   // line 25
    drugFelony: DrugFelony,          // line 26
    choosesOpportunity: bool,        // the election of (b)(1) and (e)
    periods: seq<AcademicPeriod>
  )

  datatype Date = Date(year: int, month: int, day: int)
  datatype EarnedIncome = LessThanHalfOfSupport | ExactlyHalfOfSupport | MoreThanHalfOfSupport

  datatype Facts = Facts(
    filingStatus: FilingStatus,
    filerNumbers: seq<IdNumber>,          // the taxpayer, and the spouse on a joint return
    claimedAsDependent: bool,             // on another person's return
    nonresidentAlien: bool,               // the taxpayer or the spouse, for any part of the year, with no election
    barredFromOpportunity: bool,          // the 2-year or 10-year ban covers this year
    opportunityDeniedBefore: bool,        // and not allowed again since with Form 8862
    birthDate: Date,
    fullTimeStudent: bool,                // during 5 months of the year
    earnedIncome: EarnedIncome,           // compared with one-half of the filer's own support
    parentAlive: bool,                    // at the end of the year
    residentOfPossession: bool,           // a bona fide resident
    agi: Dollars,                         // Form 1040 line 11b (section 62); no module checks this line
    // The amounts excluded, before the deductions that belong to them.
    excludedForeignIncome: Dollars,       // section 911, Form 2555 line 43 (IRC_911_ForeignEarnedIncome)
    foreignHousingDeduction: Dollars,     // section 911(c)(4) (IRC_911_ForeignEarnedIncome)
    excludedSamoaIncome: Dollars,         // section 931, as the filer states it
    excludedPuertoRicoIncome: Dollars,    // section 933, as the filer states it
    deductionsDenied: Dollars,            // sections 911(d)(6), 931(b)(1) and 933(1)
    // Form 1040 line 18. IRC_001j, IRC_001h and IRC_055 check the tax on income and the minimum tax. No
    // module checks the rest of it: a recaptured education credit and other taxes on line 16, and
    // Schedule 2 line 1z.
    taxBeforeCredits: Dollars,
    // Schedule 3 lines 1 (IRC_901_904) and 2 (IRC_021), and lines 6d and 6l, which no module checks.
    creditsTakenFirst: Dollars,
    students: seq<Student>
  )

  // `digits` with `places` of them after the point: 0.850 is Decimal(850, 3).
  datatype Decimal = Decimal(digits: int, places: nat)

  // Lines 2 to 6, and lines 13 to 17.
  datatype PhaseOut =
    | NotFigured
    | OverTheLimit(limit: Dollars, magi: Dollars)
    | UnderTheLimit(limit: Dollars, magi: Dollars, room: Dollars, range: Dollars, ratio: Decimal)

  // Part III, lines 27 to 31. A line that the form tells the filer to skip is 0.
  datatype StudentLines = StudentLines(line27: Dollars, line28: Dollars, line29: Dollars, line30: Dollars, line31: Dollars)
  datatype PartI = PartI(line1: Dollars, phaseOut: PhaseOut, boxNoRefund: bool, line7: Dollars, line8: Dollars, line9: Dollars)
  datatype PartII = PartII(line10: Dollars, line11: Dollars, line12: Dollars, phaseOut: PhaseOut, line18: Dollars, line19: Dollars)

  datatype Form8863 =
    | NotFiled
    | Filed(students: seq<StudentLines>, partI: PartI, partII: PartII)

  datatype ReturnSnapshot = ReturnSnapshot(
    form8863: Form8863,
    form1040Line29: Dollars,
    schedule3Line3: Dollars,
    form8862Attached: bool
  )

  predicate ValidPeriod(s: Student, p: AcademicPeriod) {
    && p.school < |s.institutions|
    && p.tuitionAndFees >= 0 && p.courseMaterials >= 0
    && p.taxFreeAssistance >= 0 && p.assistanceBeforeFiling >= 0 && p.refunds >= 0
    && forall i :: 0 <= i < |p.nonacademicFees| ==> p.nonacademicFees[i].amount >= 0
  }

  // One number for each filer, and a school for each student. Without them "every filer has a number" and
  // "every school is named" would be true of nobody.
  predicate ValidFacts(f: Facts) {
    && |f.filerNumbers| == (if f.filingStatus == MFJ then 1 + 1 else 1)
    && f.excludedForeignIncome >= 0 && f.foreignHousingDeduction >= 0
    && f.excludedSamoaIncome >= 0 && f.excludedPuertoRicoIncome >= 0 && f.deductionsDenied >= 0
    && f.taxBeforeCredits >= 0 && f.creditsTakenFirst >= 0
    && forall i :: 0 <= i < |f.students| ==>
        && |f.students[i].institutions| > 0
        && forall j :: 0 <= j < |f.students[i].periods| ==> ValidPeriod(f.students[i], f.students[i].periods[j])
  }

  // ---------------------------------------------------------------------------
  // Who can take a credit
  // ---------------------------------------------------------------------------

  // § 25A(g)(6): "If the taxpayer is a married individual ..., this section shall apply only if the
  // taxpayer and the taxpayer's spouse file a joint return".
  predicate Clause_25A_g_6_JointReturnIfMarried(f: Facts) {
    f.filingStatus != MFS
  }

  // § 25A(g)(3)(A): no credit to a person for whom another taxpayer is allowed the deduction of § 151.
  // 26 CFR 1.25A-1(f)(1): only when the other taxpayer claims the person.
  predicate Clause_25A_g_3_A_NotClaimedByAnother(f: Facts) {
    !f.claimedAsDependent
  }

  // § 25A(g)(7), and 26 CFR 1.25A-1(h) for the spouse.
  predicate Clause_25A_g_7_NotNonresident(f: Facts) {
    !f.nonresidentAlien
  }

  // Pub. L. 119-21 § 70606(c): from which year the return needs a social security number.
  predicate Clause_70606_c_SocialSecurityNumberNeeded(taxYear: int) {
    match ACTIVE_NUMBER_RULE.chosen
    case TaxpayerNumberThrough2025 => taxYear >= FIRST_YEAR_OF_ACT.value
    case SocialSecurityNumberAlways => true
  }

  // § 25A(g)(1)(C), with § 24(h)(7)(B): the number must be issued before the due date.
  predicate SocialSecurityNumberInTime(n: IdNumber) {
    n.IdNumber? && n.socialSecurity && n.issuedByDueDate
  }

  // The number that the American opportunity credit needs. Through 2025, (g)(1)(B)(i) and (ii) of the
  // text before the Act: no credit if the number "was issued after the due date for filing the return".
  predicate Clause_25A_g_1_NumberForOpportunity(n: IdNumber, taxYear: int) {
    if Clause_70606_c_SocialSecurityNumberNeeded(taxYear) then SocialSecurityNumberInTime(n)
    else n.IdNumber? && n.issuedByDueDate
  }

  // The number that the lifetime learning credit needs. Through 2025, (g)(1)(A) of the text before the
  // Act: "unless the taxpayer includes the name and taxpayer identification number of such individual".
  predicate Clause_25A_g_1_NumberForLifetime(n: IdNumber, taxYear: int) {
    if Clause_70606_c_SocialSecurityNumberNeeded(taxYear) then SocialSecurityNumberInTime(n)
    else
      match ACTIVE_LIFETIME_NUMBER_RULE.chosen
      case NumberOnTheReturn => n.IdNumber?
      case NumberIssuedByTheDueDate => n.IdNumber? && n.issuedByDueDate
  }

  predicate Clause_25A_a_FilerCanTakeACredit(f: Facts) {
    && Clause_25A_g_6_JointReturnIfMarried(f)
    && Clause_25A_g_3_A_NotClaimedByAnother(f)
    && Clause_25A_g_7_NotNonresident(f)
  }

  // § 25A(b)(4)(A): "No American Opportunity Tax Credit shall be allowed under this section for any
  // taxable year in the disallowance period." And the filer's own number.
  predicate Clause_25A_b_4_A_FilerCanTakeOpportunity(f: Facts, taxYear: int) {
    && !f.barredFromOpportunity
    && forall n :: n in f.filerNumbers ==> Clause_25A_g_1_NumberForOpportunity(n, taxYear)
  }

  // Through 2025 the lifetime learning credit asks for the student's number only.
  predicate Clause_25A_g_1_A_FilerCanTakeLifetime(f: Facts, taxYear: int) {
    Clause_70606_c_SocialSecurityNumberNeeded(taxYear) ==> forall n :: n in f.filerNumbers ==> SocialSecurityNumberInTime(n)
  }

  // ---------------------------------------------------------------------------
  // Which credit for which student
  // ---------------------------------------------------------------------------

  // § 25A(f)(1)(A): the taxpayer, the spouse, or a dependent whom the taxpayer claims.
  predicate Clause_25A_f_1_A_StudentOfThisReturn(s: Student) {
    !s.who.SomeoneElse?
  }

  // § 25A(g)(8): no credit "unless the taxpayer receives a statement", "except as otherwise provided by
  // the Secretary". The instructions excuse a filer whose school need not furnish it, or was asked.
  predicate StatementOrExcuse(i: Institution) {
    i.statementReceived || i.statementExcused
  }

  predicate Clause_25A_g_8_StatementReceived(s: Student) {
    exists i :: i in s.institutions && StatementOrExcuse(i)
  }

  // Which expenses the statement opens: all of the student's, or those of its own school.
  predicate Clause_25A_g_8_PeriodCounts(s: Student, p: AcademicPeriod) {
    PeriodCountsByReading(s, p, ACTIVE_STATEMENT_RULE.chosen)
  }

  predicate PeriodCountsByReading(s: Student, p: AcademicPeriod, reading: StatementReading) {
    match reading
    case OneStatementIsEnough => Clause_25A_g_8_StatementReceived(s)
    case StatementFromEachSchool => p.school < |s.institutions| && StatementOrExcuse(s.institutions[p.school])
  }

  // § 25A(g)(1)(B): the employer identification number of any institution that was paid.
  predicate Clause_25A_g_1_B_InstitutionsNamed(s: Student) {
    forall i :: i in s.institutions ==> i.employerNumberOnReturn
  }

  // § 25A(b)(2)(A): not for a student with the credit in effect "for any 4 prior taxable years".
  predicate Clause_25A_b_2_A_YearsLeft(s: Student) {
    !s.creditInFourPriorYears
  }

  // § 25A(b)(2)(B) and (b)(3): in a degree program and at least half-time, for one period of the year.
  predicate Clause_25A_b_2_B_EligibleStudent(s: Student) {
    s.halfTimeInDegreeProgram
  }

  // § 25A(b)(2)(C): not after the first 4 years of postsecondary education.
  predicate Clause_25A_b_2_C_InFirstFourYears(s: Student) {
    !s.completedFirstFourYears
  }

  // § 25A(b)(2)(D): the expenses of a period do not count after a felony drug conviction.
  predicate Clause_25A_b_2_D_PeriodCounts(s: Student, p: AcademicPeriod) {
    match ACTIVE_CONVICTION_RULE.chosen
    case YearOfTheCredit => !s.drugFelony.ConvictedByYearEnd?
    case YearThePeriodEnds => s.drugFelony.NoConviction? || (s.drugFelony.ConvictedNextYear? && !p.endsNextYear)
  }

  // § 25A(b): the student for whom the filer takes the American opportunity credit.
  predicate Clause_25A_b_TakesOpportunity(f: Facts, s: Student, taxYear: int) {
    && Clause_25A_a_FilerCanTakeACredit(f)
    && Clause_25A_b_4_A_FilerCanTakeOpportunity(f, taxYear)
    && Clause_25A_f_1_A_StudentOfThisReturn(s)
    && Clause_25A_g_1_NumberForOpportunity(s.number, taxYear)
    && Clause_25A_g_8_StatementReceived(s)
    && Clause_25A_g_1_B_InstitutionsNamed(s)
    && Clause_25A_b_2_A_YearsLeft(s)
    && Clause_25A_b_2_B_EligibleStudent(s)
    && Clause_25A_b_2_C_InFirstFourYears(s)
    && (exists p :: p in s.periods && Clause_25A_b_2_D_PeriodCounts(s, p))
    && s.choosesOpportunity
  }

  // § 25A(c)(2)(A): the expenses of a student "for whom a American Opportunity Tax Credit ... is
  // allowed for the taxable year shall not be taken into account" for the lifetime learning credit.
  predicate Clause_25A_c_2_A_TakesLifetime(f: Facts, s: Student, taxYear: int) {
    && !Clause_25A_b_TakesOpportunity(f, s, taxYear)
    && Clause_25A_a_FilerCanTakeACredit(f)
    && Clause_25A_g_1_A_FilerCanTakeLifetime(f, taxYear)
    && Clause_25A_f_1_A_StudentOfThisReturn(s)
    && Clause_25A_g_1_NumberForLifetime(s.number, taxYear)
    && Clause_25A_g_8_StatementReceived(s)
  }

  // ---------------------------------------------------------------------------
  // The expenses of one student
  // ---------------------------------------------------------------------------

  datatype Credit = Opportunity | Lifetime

  // § 25A(f)(1)(C) and 26 CFR 1.25A-2(d)(2)(iii). A personal expense never counts, "regardless of
  // whether the fee must be paid" (26 CFR 1.25A-2(d)(3)).
  function Clause_25A_f_1_C_NonacademicFees(fees: seq<RequiredFee>): Cents {
    if |fees| == 0 then 0
    else
      var counts := ACTIVE_FEE_RULE.chosen.CountWhenRequired? && !fees[0].personalExpense;
      (if counts then fees[0].amount else 0) + Clause_25A_f_1_C_NonacademicFees(fees[1..])
  }

  // § 25A(f)(1)(A) and (D): course materials count for the American opportunity credit only.
  function Clause_25A_f_1_D_ExpensesPaid(p: AcademicPeriod, credit: Credit): Cents {
    p.tuitionAndFees + Clause_25A_f_1_C_NonacademicFees(p.nonacademicFees) + (if credit.Opportunity? then p.courseMaterials else 0)
  }

  // § 25A(g)(2): the expenses "with respect to an individual for an academic period shall be reduced
  // ... by the sum of any amounts paid for the benefit of such individual which are allocable to such
  // period". 26 CFR 1.25A-5(f)(1), (2) and (5) subtract refunds, and assistance that comes before the
  // return is filed. The worksheet stops at 0 for each period.
  function Clause_25A_g_2_AdjustedExpenses(p: AcademicPeriod, credit: Credit): Cents {
    Pos(Clause_25A_f_1_D_ExpensesPaid(p, credit) - p.taxFreeAssistance - p.assistanceBeforeFiling - p.refunds)
  }

  // A period of a school with no Form 1098-T can be out of both credits. A conviction takes the period out of
  // the American opportunity credit only.
  function ExpensesOfPeriods(s: Student, periods: seq<AcademicPeriod>, credit: Credit): Cents
    ensures ExpensesOfPeriods(s, periods, credit) >= 0
  {
    if |periods| == 0 then 0
    else
      var counts := Clause_25A_g_8_PeriodCounts(s, periods[0])
        && (credit.Lifetime? || Clause_25A_b_2_D_PeriodCounts(s, periods[0]));
      (if counts then Clause_25A_g_2_AdjustedExpenses(periods[0], credit) else 0) + ExpensesOfPeriods(s, periods[1..], credit)
  }

  // Part III takes whole dollars: add the cents first, then round the total.
  function ExpensesOfStudent(s: Student, credit: Credit): Dollars
    ensures ExpensesOfStudent(s, credit) >= 0
  {
    RoundRatio(ExpensesOfPeriods(s, s.periods, credit), CENTS_PER_DOLLAR)
  }

  // ---------------------------------------------------------------------------
  // The credits before the phase-out
  // ---------------------------------------------------------------------------

  // The expenses that count in full, the rate on the next ones, and where they end.
  datatype Tiers = Tiers(full: Dollars, rate: int, limit: Dollars)

  function Clause_25A_b_1_Tiers(rule: CreditAmounts): Tiers {
    match rule
    case StatuteAmounts => Tiers(FULL_TIER_b1A.value, PARTIAL_RATE_b1B.value, EXPENSE_LIMIT_b1B.value)
    case RegulationAmounts => Tiers(FULL_TIER_REG.value, PARTIAL_RATE_REG.value, FULL_TIER_REG.value + NEXT_TIER_REG.value)
  }

  // § 25A(b)(1): "100 percent of so much ... as does not exceed $2,000, plus 25 percent of such
  // expenses so paid as exceeds $2,000 but does not exceed $4,000". Lines 27 to 30.
  function Clause_25A_b_1_OpportunityLines(expenses: Dollars, tiers: Tiers): StudentLines {
    var line27 := Min(expenses, tiers.limit);
    var line28 := Pos(line27 - tiers.full);
    var line29 := RoundRatio(tiers.rate * line28, PERCENT);
    StudentLines(line27, line28, line29, Min(line27, tiers.full) + line29, 0)
  }

  // Part III of one student.
  function PartIIIOf(f: Facts, s: Student): StudentLines {
    if Clause_25A_b_TakesOpportunity(f, s, TAX_YEAR) then
      Clause_25A_b_1_OpportunityLines(ExpensesOfStudent(s, Opportunity), Clause_25A_b_1_Tiers(ACTIVE_AMOUNTS_RULE.chosen))
    else if Clause_25A_c_2_A_TakesLifetime(f, s, TAX_YEAR) then
      StudentLines(0, 0, 0, 0, ExpensesOfStudent(s, Lifetime))
    else StudentLines(0, 0, 0, 0, 0)
  }

  // Line 1: the American opportunity credit of every student. § 25A(b)(1) is a credit for each student.
  function Clause_25A_b_1_AllStudents(f: Facts, students: seq<Student>): Dollars {
    if |students| == 0 then 0
    else PartIIIOf(f, students[0]).line30 + Clause_25A_b_1_AllStudents(f, students[1..])
  }

  // Line 10: the lifetime learning expenses of every student, on one return.
  function Clause_25A_c_1_ExpensesOfReturn(f: Facts, students: seq<Student>): Dollars {
    if |students| == 0 then 0
    else PartIIIOf(f, students[0]).line31 + Clause_25A_c_1_ExpensesOfReturn(f, students[1..])
  }

  // Line 11: "as does not exceed $10,000".
  function Clause_25A_c_1_LimitedExpenses(expenses: Dollars): Dollars {
    Min(expenses, LIFETIME_LIMIT_c1.value)
  }

  // Line 12.
  function Clause_25A_c_1_LifetimeCredit(expenses: Dollars): Dollars {
    RoundRatio(LIFETIME_RATE_c1.value * Clause_25A_c_1_LimitedExpenses(expenses), PERCENT)
  }

  // ---------------------------------------------------------------------------
  // The phase-out
  // ---------------------------------------------------------------------------

  // § 25A(d)(2). Lines 3 and 14.
  function Clause_25A_d_2_ModifiedAgi(f: Facts): Dollars {
    f.agi + f.excludedForeignIncome + f.excludedSamoaIncome + f.excludedPuertoRicoIncome
    - (match ACTIVE_ADD_BACK_RULE.chosen
       case AmountExcluded => 0
       case AmountExcludedLessDeniedDeductions => f.deductionsDenied)
    + Clause_25A_d_2_HousingDeduction(f)
  }

  function Clause_25A_d_2_HousingDeduction(f: Facts): Dollars {
    match ACTIVE_MAGI_RULE.chosen
    case ExcludedIncomeOnly => 0
    case HousingDeductionToo => f.foreignHousingDeduction
  }

  // § 25A(d)(1)(A)(ii): only a joint return has the higher amount, not a surviving spouse.
  function Clause_25A_d_1_A_Threshold(status: FilingStatus): Dollars {
    if status == MFJ then THRESHOLD_JOINT_d1Aii.value else THRESHOLD_d1Aii.value
  }

  // § 25A(d)(1)(B). Lines 5 and 16.
  function Clause_25A_d_1_B_Range(status: FilingStatus): Dollars
    ensures Clause_25A_d_1_B_Range(status) > 0
  {
    if status == MFJ then RANGE_JOINT_d1B.value else RANGE_d1B.value
  }

  // Lines 2 and 13: the income at which the reduction takes the whole credit.
  function NoCreditFrom(status: FilingStatus): Dollars {
    Clause_25A_d_1_A_Threshold(status) + Clause_25A_d_1_B_Range(status)
  }

  function DecimalScale(places: nat): int
    ensures DecimalScale(places) > 0
  {
    if places == 0 then 1 else DECIMAL_BASE * DecimalScale(places - 1)
  }

  // `part` of `whole`.
  datatype Share = Share(part: int, whole: int)

  // § 25A(d)(1): each credit is "reduced (but not below zero) by the amount which bears the same ratio
  // to each such credit" as the income over the threshold bears to the range. The form keeps the rest:
  // the room left under lines 2 and 13, divided by the range.
  function Clause_25A_d_1_ShareKept(status: FilingStatus, magi: Dollars, places: nat): Share
    ensures Clause_25A_d_1_ShareKept(status, magi, places).whole > 0
  {
    ShareByRule(ACTIVE_RATIO_RULE.chosen, NoCreditFrom(status) - magi, Clause_25A_d_1_B_Range(status), places)
  }

  function ShareByRule(rule: RatioReading, room: Dollars, range: Dollars, places: nat): Share
    requires range > 0
    ensures ShareByRule(rule, room, range, places).whole > 0
  {
    if room <= 0 then Share(0, 1)
    else if room >= range then Share(1, 1)
    else
      match rule
      case RoundedDecimal => Share(RoundRatio(room * DecimalScale(places), range), DecimalScale(places))
      case ExactFraction => Share(room, range)
  }

  function ShareOf(amount: int, share: Share): int
    requires share.whole > 0
  {
    RoundRatio(amount * share.part, share.whole)
  }

  // Lines 7 and 18.
  function Clause_25A_d_1_AfterPhaseOut(credit: Dollars, f: Facts, places: nat): Dollars {
    ShareOf(credit, Clause_25A_d_1_ShareKept(f.filingStatus, Clause_25A_d_2_ModifiedAgi(f), places))
  }

  // Lines 6 and 17 as the form prints them.
  function Clause_8863_RatioLine(f: Facts, places: nat): Decimal {
    Decimal(ShareOf(DecimalScale(places), Clause_25A_d_1_ShareKept(f.filingStatus, Clause_25A_d_2_ModifiedAgi(f), places)), places)
  }

  // ---------------------------------------------------------------------------
  // The refundable part
  // ---------------------------------------------------------------------------

  // The age that the filer has attained before the close of the year.
  function Clause_1_g_2_AgeAttained(born: Date, taxYear: int): int {
    match ACTIVE_AGE_RULE.chosen
    case OnTheDayBeforeTheBirthday =>
      if born.month == 1 && born.day == 1 then taxYear + 1 - born.year else taxYear - born.year
    case OnTheBirthday => taxYear - born.year
  }

  // § 1(g)(2)(A)(ii)(I): 18, or a full-time student under 24 (§ 152(c)(3)(A) and (f)(2)).
  predicate Clause_1_g_2_A_ii_I_AgeOfStudent(f: Facts, age: int) {
    age < AGE_152c3Ai.value || (f.fullTimeStudent && age < AGE_152c3Aii.value)
  }

  // § 1(g)(2)(A)(ii)(II): "whose earned income ... does not exceed one-half of the amount of the
  // individual's support".
  predicate Clause_1_g_2_A_ii_II_EarnedIncome(f: Facts) {
    match ACTIVE_SUPPORT_RULE.chosen
    case EarnedAtMostHalf => !f.earnedIncome.MoreThanHalfOfSupport?
    case EarnedLessThanHalf => f.earnedIncome.LessThanHalfOfSupport?
  }

  // § 25A(i): "a child to whom subsection (g) of section 1 applies for such taxable year". The module
  // IRC_001g_KiddieTax has the same test from amounts; Form 8863 asks its own yes and no questions.
  predicate Clause_1_g_2_ChildUnderSection1g(f: Facts, taxYear: int) {
    var age := Clause_1_g_2_AgeAttained(f.birthDate, taxYear);
    && (age < AGE_1g2Ai.value || (Clause_1_g_2_A_ii_I_AgeOfStudent(f, age) && Clause_1_g_2_A_ii_II_EarnedIncome(f)))
    && f.parentAlive
    && f.filingStatus != MFJ
  }

  // Pub. L. 111-5 § 1004(c)(2): the refundable part "shall not apply to a bona fide resident of any
  // possession of the United States".
  predicate Clause_1004_c_2_ResidentOfPossession(f: Facts) {
    match ACTIVE_POSSESSION_RULE.chosen
    case NoRefundablePart => f.residentOfPossession
    case RefundablePart => false
  }

  // § 25A(i): forty percent of the American opportunity credit after the phase-out. Line 8.
  function Clause_25A_i_RefundablePart(f: Facts, credit: Dollars): Dollars {
    if Clause_1_g_2_ChildUnderSection1g(f, TAX_YEAR) || Clause_1004_c_2_ResidentOfPossession(f) then 0
    else RoundRatio(REFUNDABLE_RATE_i.value * credit, PERCENT)
  }

  // ---------------------------------------------------------------------------
  // The lines, from the places that the filer used on lines 6 and 17
  // ---------------------------------------------------------------------------

  function Line7(f: Facts, places: nat): Dollars {
    Clause_25A_d_1_AfterPhaseOut(Clause_25A_b_1_AllStudents(f, f.students), f, places)
  }

  // § 25A(a)(1) and (i): what is not refundable stays a credit under subsection (a).
  function Clause_25A_i_NonrefundablePart(f: Facts, places: nat): Dollars {
    Line7(f, places) - Clause_25A_i_RefundablePart(f, Line7(f, places))
  }

  function Line18(f: Facts, places: nat): Dollars {
    Clause_25A_d_1_AfterPhaseOut(Clause_25A_c_1_LifetimeCredit(Clause_25A_c_1_ExpensesOfReturn(f, f.students)), f, places)
  }

  // § 26(a): the credits of this subpart "shall not exceed" the regular tax, less the foreign tax
  // credit, plus the minimum tax. Credit Limit Worksheet lines 4 to 6: the credits before this one
  // use the limit first.
  function Clause_26_a_TaxLeft(f: Facts): Dollars {
    Pos(f.taxBeforeCredits - f.creditsTakenFirst)
  }

  // Line 19. § 25A(a): the sum of the two credits.
  function Clause_25A_a_NonrefundableCredit(f: Facts, placesI: nat, placesII: nat): Dollars {
    Min(Line18(f, placesII) + Clause_25A_i_NonrefundablePart(f, placesI), Clause_26_a_TaxLeft(f))
  }

  // The return takes some of the American opportunity credit: line 8, or line 9 when tax is left for it.
  predicate ClaimsOpportunity(r: ReturnSnapshot) {
    r.form8863.Filed? && (r.form8863.partI.line8 > 0 || (r.form8863.partI.line9 > 0 && r.form8863.partII.line19 > 0))
  }

  // § 25A(b)(4)(B): after a denial, no American opportunity credit "unless the taxpayer provides such
  // information as the Secretary may require". Form 8862 is that information. The instructions ask for
  // it with the return "for which you claim the credit", so not when the income leaves no credit.
  predicate Clause_25A_b_4_B_Form8862(f: Facts, r: ReturnSnapshot) {
    f.opportunityDeniedBefore && ClaimsOpportunity(r) ==> r.form8862Attached
  }

  // ---------------------------------------------------------------------------
  // The check
  // ---------------------------------------------------------------------------

  function CheckField(clause: string, reason: string, expected: Dollars, actual: Dollars): seq<ClauseViolation>
    ensures |CheckField(clause, reason, expected, actual)| == 0 <==> expected == actual
  {
    if expected == actual then [] else [ClauseViolation("IRC_025A", clause, reason, expected, actual)]
  }

  // 1 when the box is checked, or the part is there.
  function Shown(present: bool): int {
    if present then 1 else 0
  }

  // A part with no ratio line has no places to pick.
  function PlacesUsed(p: PhaseOut): nat {
    if p.UnderTheLimit? then p.ratio.places else RATIO_PLACES_AT_LEAST
  }

  // The form skips lines 11 to 17 when line 10 is zero, and has no such rule for Part I. A part with
  // no amount can print these lines or leave them blank: no dollar follows from them.
  predicate PhaseOutObeys(amount: Dollars, f: Facts, p: PhaseOut) {
    var magi := Clause_25A_d_2_ModifiedAgi(f);
    var limit := NoCreditFrom(f.filingStatus);
    match p
    case NotFigured => amount == 0
    case OverTheLimit(l, m) => l == limit && m == magi && magi >= limit
    case UnderTheLimit(l, m, room, range, ratio) =>
      && l == limit && m == magi && magi < limit
      && room == limit - magi && range == Clause_25A_d_1_B_Range(f.filingStatus)
      && ratio.places >= RATIO_PLACES_AT_LEAST && ratio.digits == Clause_8863_RatioLine(f, ratio.places).digits
  }

  function CheckPhaseOut(amount: Dollars, f: Facts, p: PhaseOut, part: string): seq<ClauseViolation>
    ensures |CheckPhaseOut(amount, f, p, part)| == 0 <==> PhaseOutObeys(amount, f, p)
  {
    var magi := Clause_25A_d_2_ModifiedAgi(f);
    var limit := NoCreditFrom(f.filingStatus);
    if p.NotFigured? then
      CheckField(part + " phase-out", "A credit with no phase-out lines", 0, amount)
    else
      CheckField(part + " limit", "25A(d)(1): income at which no credit is left", limit, p.limit)
      + CheckField(part + " income", "25A(d)(2): modified adjusted gross income", magi, p.magi)
      + CheckField(part + " stop", "Stop when the income is at the limit or over it", Shown(magi >= limit), Shown(p.OverTheLimit?))
      + (if p.OverTheLimit? then [] else
          CheckField(part + " room", "Limit less income", limit - magi, p.room)
          + CheckField(part + " range", "25A(d)(1)(B)", Clause_25A_d_1_B_Range(f.filingStatus), p.range)
          + (if p.ratio.places >= RATIO_PLACES_AT_LEAST then [] else
              [ClauseViolation("IRC_025A", part + " places", "A decimal rounded to at least three places", RATIO_PLACES_AT_LEAST, p.ratio.places)])
          + CheckField(part + " ratio", "25A(d)(1): ratio, rounded to the places used", Clause_8863_RatioLine(f, p.ratio.places).digits, p.ratio.digits))
  }

  function CheckStudent(need: StudentLines, have: StudentLines): seq<ClauseViolation>
    ensures |CheckStudent(need, have)| == 0 <==> need == have
  {
    CheckField("8863 line 27", "25A(g)(2): expenses, at most $4,000", need.line27, have.line27)
    + CheckField("8863 line 28", "25A(b)(1)(B): expenses over $2,000", need.line28, have.line28)
    + CheckField("8863 line 29", "25A(b)(1)(B): 25 percent", need.line29, have.line29)
    + CheckField("8863 line 30", "25A(b)(1): credit of the student", need.line30, have.line30)
    + CheckField("8863 line 31", "25A(c)(2)(A): lifetime learning expenses", need.line31, have.line31)
  }

  predicate StudentsObey(f: Facts, students: seq<Student>, have: seq<StudentLines>) {
    |students| == |have| && forall i :: 0 <= i < |students| ==> have[i] == PartIIIOf(f, students[i])
  }

  function CheckStudents(f: Facts, students: seq<Student>, have: seq<StudentLines>): seq<ClauseViolation>
    ensures |CheckStudents(f, students, have)| == 0 <==> StudentsObey(f, students, have)
  {
    if |students| == 0 || |have| == 0 then
      CheckField("8863 Part III", "One Part III for each student", |students|, |have|)
    else
      var first := CheckStudent(PartIIIOf(f, students[0]), have[0]);
      var rest := CheckStudents(f, students[1..], have[1..]);
      assert StudentsObey(f, students, have) <==> have[0] == PartIIIOf(f, students[0]) && StudentsObey(f, students[1..], have[1..]) by {
        if have[0] == PartIIIOf(f, students[0]) && StudentsObey(f, students[1..], have[1..]) {
          forall i | 0 <= i < |students| ensures have[i] == PartIIIOf(f, students[i]) {
            if i > 0 { assert have[1..][i - 1] == PartIIIOf(f, students[1..][i - 1]); }
          }
        }
        if StudentsObey(f, students, have) {
          forall i | 0 <= i < |students[1..]| ensures have[1..][i] == PartIIIOf(f, students[1..][i]) {
            assert have[i + 1] == PartIIIOf(f, students[i + 1]);
          }
        }
      }
      first + rest
  }

  // The box next to line 7, on a form that has a credit there.
  predicate BoxObeys(f: Facts, p: PartI) {
    Line7(f, PlacesUsed(p.phaseOut)) > 0 ==> p.boxNoRefund == Clause_1_g_2_ChildUnderSection1g(f, TAX_YEAR)
  }

  predicate PartIObeys(f: Facts, p: PartI) {
    var places := PlacesUsed(p.phaseOut);
    && p.line1 == Clause_25A_b_1_AllStudents(f, f.students)
    && PhaseOutObeys(p.line1, f, p.phaseOut)
    && p.line7 == Line7(f, places)
    && BoxObeys(f, p)
    && p.line8 == Clause_25A_i_RefundablePart(f, Line7(f, places))
    && p.line9 == Clause_25A_i_NonrefundablePart(f, places)
  }

  function CheckPartI(f: Facts, p: PartI): seq<ClauseViolation>
    ensures |CheckPartI(f, p)| == 0 <==> PartIObeys(f, p)
  {
    var places := PlacesUsed(p.phaseOut);
    CheckField("8863 line 1", "25A(b)(1): credits of all students", Clause_25A_b_1_AllStudents(f, f.students), p.line1)
    + CheckPhaseOut(p.line1, f, p.phaseOut, "8863 Part I")
    + CheckField("8863 line 7", "25A(d)(1): credit after the phase-out", Line7(f, places), p.line7)
    + (if BoxObeys(f, p) then [] else
        [ClauseViolation("IRC_025A", "8863 line 7 box", "25A(i): a child under section 1(g)", Shown(!p.boxNoRefund), Shown(p.boxNoRefund))])
    + CheckField("8863 line 8", "25A(i): refundable part", Clause_25A_i_RefundablePart(f, Line7(f, places)), p.line8)
    + CheckField("8863 line 9", "25A(i): the rest", Clause_25A_i_NonrefundablePart(f, places), p.line9)
  }

  // Line 10 zero: "skip lines 11 through 17, enter -0- on line 18".
  predicate PartIIObeys(f: Facts, p: PartII, placesI: nat) {
    && p.line10 == Clause_25A_c_1_ExpensesOfReturn(f, f.students)
    && p.line11 == Clause_25A_c_1_LimitedExpenses(p.line10)
    && p.line12 == Clause_25A_c_1_LifetimeCredit(p.line10)
    && PhaseOutObeys(p.line10, f, p.phaseOut)
    && p.line18 == Line18(f, PlacesUsed(p.phaseOut))
    && p.line19 == Clause_25A_a_NonrefundableCredit(f, placesI, PlacesUsed(p.phaseOut))
  }

  function CheckPartII(f: Facts, p: PartII, placesI: nat): seq<ClauseViolation>
    ensures |CheckPartII(f, p, placesI)| == 0 <==> PartIIObeys(f, p, placesI)
  {
    CheckField("8863 line 10", "25A(c)(1): lifetime learning expenses of the return", Clause_25A_c_1_ExpensesOfReturn(f, f.students), p.line10)
    + CheckField("8863 line 11", "25A(c)(1): at most $10,000", Clause_25A_c_1_LimitedExpenses(p.line10), p.line11)
    + CheckField("8863 line 12", "25A(c)(1): 20 percent", Clause_25A_c_1_LifetimeCredit(p.line10), p.line12)
    + CheckPhaseOut(p.line10, f, p.phaseOut, "8863 Part II")
    + CheckField("8863 line 18", "25A(d)(1): credit after the phase-out", Line18(f, PlacesUsed(p.phaseOut)), p.line18)
    + CheckField("8863 line 19", "25A(a) and 26(a): nonrefundable credits", Clause_25A_a_NonrefundableCredit(f, placesI, PlacesUsed(p.phaseOut)), p.line19)
  }

  // A return with no Form 8863 has no credit on Form 1040 or Schedule 3, and the facts allow none.
  predicate FormObeys(f: Facts, r: ReturnSnapshot) {
    match r.form8863
    case NotFiled =>
      && r.form1040Line29 == Clause_25A_i_RefundablePart(f, Line7(f, RATIO_PLACES_AT_LEAST)) == 0
      && r.schedule3Line3 == Clause_25A_a_NonrefundableCredit(f, RATIO_PLACES_AT_LEAST, RATIO_PLACES_AT_LEAST) == 0
    case Filed(students, partI, partII) =>
      && StudentsObey(f, f.students, students)
      && PartIObeys(f, partI)
      && PartIIObeys(f, partII, PlacesUsed(partI.phaseOut))
      && r.form1040Line29 == partI.line8
      && r.schedule3Line3 == partII.line19
  }

  predicate ReturnObeys_IRC_025A(f: Facts, r: ReturnSnapshot) {
    ValidFacts(f) && FormObeys(f, r) && Clause_25A_b_4_B_Form8862(f, r)
  }

  function CheckForm(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |CheckForm(f, r)| == 0 <==> FormObeys(f, r)
  {
    match r.form8863
    case NotFiled =>
      CheckField("8863 not filed, line 8", "25A(i): a refundable credit and no Form 8863", Clause_25A_i_RefundablePart(f, Line7(f, RATIO_PLACES_AT_LEAST)), 0)
      + CheckField("8863 not filed, line 19", "25A(a): a credit and no Form 8863", Clause_25A_a_NonrefundableCredit(f, RATIO_PLACES_AT_LEAST, RATIO_PLACES_AT_LEAST), 0)
      + CheckField("1040 line 29", "No Form 8863", 0, r.form1040Line29)
      + CheckField("Schedule 3 line 3", "No Form 8863", 0, r.schedule3Line3)
    case Filed(students, partI, partII) =>
      CheckStudents(f, f.students, students)
      + CheckPartI(f, partI)
      + CheckPartII(f, partII, PlacesUsed(partI.phaseOut))
      + CheckField("1040 line 29", "25A(i): Form 8863 line 8", partI.line8, r.form1040Line29)
      + CheckField("Schedule 3 line 3", "25A(a): Form 8863 line 19", partII.line19, r.schedule3Line3)
  }

  function Check_IRC_025A(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_IRC_025A(f, r)| == 0 <==> ReturnObeys_IRC_025A(f, r)
  {
    (if ValidFacts(f) then [] else
        [ClauseViolation("IRC_025A", "facts", "The facts are out of range, or a filer's number or a student's school is missing", 1, 0)])
    + CheckForm(f, r)
    + (if Clause_25A_b_4_B_Form8862(f, r) then [] else
        [ClauseViolation("IRC_025A", "25A(b)(4)(B)", "The credit was denied before: Form 8862 is needed", 1, 0)])
  }

  // ---------------------------------------------------------------------------
  // Sources of each clause, and what is out of scope
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<ClauseCitation> {
    [
      ClauseCitation("Clause_25A_g_6_JointReturnIfMarried", [IrsSourceIds.USC_s25a__g_6, IrsSourceIds.CFR_s1_25a_1__g]),
      ClauseCitation("Clause_25A_g_3_A_NotClaimedByAnother", [IrsSourceIds.USC_s25a__g_3, IrsSourceIds.CFR_s1_25a_1__f_1]),
      ClauseCitation("Clause_25A_g_7_NotNonresident", [IrsSourceIds.USC_s25a__g_7, IrsSourceIds.CFR_s1_25a_1__h]),
      ClauseCitation("Clause_70606_c_SocialSecurityNumberNeeded", [IrsSourceIds.USC_s25a__g_1, IrsSourceIds.CORPUS_irs_pub_970_2025__what_s_new_for_tax_year_2026__b01]),
      ClauseCitation("Clause_25A_g_1_NumberForOpportunity", [
        IrsSourceIds.USC_s25a__g_1, IrsSourceIds.USC_s24__h_7, IrsSourceIds.CFR_s1_25a_1__e,
        IrsSourceIds.CORPUS_irs_8863_inst_2025__american_opportunity_credit__b05
      ]),
      ClauseCitation("Clause_25A_g_1_NumberForLifetime", [IrsSourceIds.USC_s25a__g_1, IrsSourceIds.CFR_s1_25a_1__e]),
      ClauseCitation("Clause_25A_a_FilerCanTakeACredit", [IrsSourceIds.USC_s25a__a, IrsSourceIds.CORPUS_irs_8863_inst_2025__who_can_claim_an_education_credit__b03]),
      ClauseCitation("Clause_25A_b_4_A_FilerCanTakeOpportunity", [IrsSourceIds.USC_s25a__b_4_A, IrsSourceIds.CORPUS_irs_8863_inst_2025__american_opportunity_credit__b01]),
      ClauseCitation("Clause_25A_b_4_B_Form8862", [IrsSourceIds.USC_s25a__b_4_B, IrsSourceIds.CORPUS_irs_8863_inst_2025__future_developments__b05]),
      ClauseCitation("Clause_25A_g_1_A_FilerCanTakeLifetime", [IrsSourceIds.USC_s25a__g_1]),
      ClauseCitation("Clause_25A_f_1_A_StudentOfThisReturn", [IrsSourceIds.USC_s25a__f_1, IrsSourceIds.CFR_s1_25a_2__a]),
      ClauseCitation("Clause_25A_g_8_StatementReceived", [
        IrsSourceIds.USC_s25a__g_8,
        IrsSourceIds.CORPUS_irs_8863_inst_2025__future_developments__b02,
        IrsSourceIds.CORPUS_irs_8863_inst_2025__future_developments__b03
      ]),
      ClauseCitation("Clause_25A_g_8_PeriodCounts", [
        IrsSourceIds.USC_s25a__g_8,
        IrsSourceIds.CORPUS_irs_8863_inst_2025__future_developments__b04,
        IrsSourceIds.CORPUS_irs_8863_face_2025__face_part_iii__b01
      ]),
      ClauseCitation("Clause_25A_g_1_B_InstitutionsNamed", [
        IrsSourceIds.USC_s25a__g_1,
        IrsSourceIds.CORPUS_irs_8863_inst_2025__american_opportunity_credit__b06,
        IrsSourceIds.CORPUS_irs_8863_face_2025__face_part_iii__b02
      ]),
      ClauseCitation("Clause_25A_b_2_A_YearsLeft", [IrsSourceIds.USC_s25a__b_2_A]),
      ClauseCitation("Clause_25A_b_2_B_EligibleStudent", [IrsSourceIds.USC_s25a__b_2_B, IrsSourceIds.USC_s25a__b_3, IrsSourceIds.CFR_s1_25a_3__d_1_i]),
      ClauseCitation("Clause_25A_b_2_C_InFirstFourYears", [IrsSourceIds.USC_s25a__b_2_C]),
      ClauseCitation("Clause_25A_b_2_D_PeriodCounts", [
        IrsSourceIds.USC_s25a__b_2_D, IrsSourceIds.CFR_s1_25a_3__d_1_iv, IrsSourceIds.CFR_s1_25a_3__e_2,
        IrsSourceIds.CORPUS_irs_8863_inst_2025__line_26__b01
      ]),
      ClauseCitation("Clause_25A_b_TakesOpportunity", [IrsSourceIds.USC_s25a__b_1, IrsSourceIds.USC_s25a__e]),
      ClauseCitation("Clause_25A_c_2_A_TakesLifetime", [IrsSourceIds.USC_s25a__c, IrsSourceIds.CFR_s1_25a_1__b_1]),
      ClauseCitation("Clause_25A_f_1_C_NonacademicFees", [IrsSourceIds.USC_s25a__f_1, IrsSourceIds.CFR_s1_25a_2__d_2, IrsSourceIds.CFR_s1_25a_2__d_3, IrsSourceIds.CFR_s1_25a_2__d_6_ex3]),
      ClauseCitation("Clause_25A_f_1_D_ExpensesPaid", [IrsSourceIds.USC_s25a__f_1, IrsSourceIds.CORPUS_irs_8863_inst_2025__qualified_education_expenses__b01]),
      ClauseCitation("Clause_25A_g_2_AdjustedExpenses", [
        IrsSourceIds.USC_s25a__g_2, IrsSourceIds.CFR_s1_25a_5__c_1, IrsSourceIds.CFR_s1_25a_5__f_1,
        IrsSourceIds.CFR_s1_25a_5__f_2, IrsSourceIds.CFR_s1_25a_5__f_5,
        IrsSourceIds.CORPUS_irs_8863_inst_2025__adjusted_qualified_education_expenses__b01
      ]),
      ClauseCitation("Clause_25A_b_1_Tiers", [IrsSourceIds.USC_s25a__b_1, IrsSourceIds.CFR_s1_25a_3__a]),
      ClauseCitation("Clause_25A_b_1_OpportunityLines", [IrsSourceIds.USC_s25a__b_1, IrsSourceIds.CORPUS_irs_8863_face_2025__face_part_iii__b03]),
      ClauseCitation("Clause_25A_b_1_AllStudents", [IrsSourceIds.USC_s25a__b_1, IrsSourceIds.CORPUS_irs_8863_face_2025__face_part_i__b01]),
      ClauseCitation("Clause_25A_c_1_ExpensesOfReturn", [IrsSourceIds.USC_s25a__c, IrsSourceIds.CORPUS_irs_8863_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_25A_c_1_LimitedExpenses", [IrsSourceIds.USC_s25a__c, IrsSourceIds.CFR_s1_25a_4__a_2]),
      ClauseCitation("Clause_25A_c_1_LifetimeCredit", [IrsSourceIds.USC_s25a__c]),
      ClauseCitation("Clause_25A_d_2_ModifiedAgi", [IrsSourceIds.USC_s25a__d, IrsSourceIds.CORPUS_irs_8863_inst_2025__line_3__b01]),
      ClauseCitation("Clause_25A_d_2_HousingDeduction", [
        IrsSourceIds.USC_s25a__d, IrsSourceIds.USC_s911__c_4_A, IrsSourceIds.CFR_s1_25a_1__c,
        IrsSourceIds.CORPUS_irs_pub_970_2025__magi_for_the_american__b01, IrsSourceIds.CORPUS_irs_pub_970_2025__magi_for_the_lifetime__b01
      ]),
      ClauseCitation("Clause_25A_d_1_A_Threshold", [IrsSourceIds.USC_s25a__d]),
      ClauseCitation("Clause_25A_d_1_B_Range", [IrsSourceIds.USC_s25a__d]),
      ClauseCitation("Clause_25A_d_1_ShareKept", [IrsSourceIds.USC_s25a__d, IrsSourceIds.CORPUS_irs_8863_face_2025__face_part_i__b01]),
      ClauseCitation("Clause_25A_d_1_AfterPhaseOut", [IrsSourceIds.USC_s25a__d, IrsSourceIds.CORPUS_irs_8863_face_2025__face_part_ii__b02]),
      ClauseCitation("Clause_8863_RatioLine", [IrsSourceIds.CORPUS_irs_8863_face_2025__face_part_i__b01, IrsSourceIds.CORPUS_irs_8863_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_1_g_2_AgeAttained", [IrsSourceIds.USC_s1__g_2, IrsSourceIds.CFR_s1_151_1__c_2]),
      ClauseCitation("Clause_1_g_2_A_ii_I_AgeOfStudent", [IrsSourceIds.USC_s1__g_2, IrsSourceIds.USC_s152__c_3, IrsSourceIds.USC_s152__f_2]),
      ClauseCitation("Clause_1_g_2_A_ii_II_EarnedIncome", [IrsSourceIds.USC_s1__g_2, IrsSourceIds.CORPUS_irs_8615_inst_2025__who_must_file__b01]),
      ClauseCitation("Clause_1_g_2_ChildUnderSection1g", [IrsSourceIds.USC_s25a__i, IrsSourceIds.USC_s1__g_2, IrsSourceIds.CORPUS_irs_8863_inst_2025__line_7__b03]),
      ClauseCitation("Clause_1004_c_2_ResidentOfPossession", [IrsSourceIds.USC_s25a__i]),
      ClauseCitation("Clause_25A_i_RefundablePart", [IrsSourceIds.USC_s25a__i, IrsSourceIds.CORPUS_irs_8863_face_2025__face_part_i__b02]),
      ClauseCitation("Clause_25A_i_NonrefundablePart", [IrsSourceIds.USC_s25a__i]),
      ClauseCitation("Clause_26_a_TaxLeft", [IrsSourceIds.USC_s26__a, IrsSourceIds.CORPUS_irs_8863_inst_2025__credit_limit_worksheet__b01]),
      ClauseCitation("Clause_25A_a_NonrefundableCredit", [IrsSourceIds.USC_s25a__a, IrsSourceIds.USC_s26__a])
    ]
  }

  function Coverage(): ModuleCoverage {
    ModuleCoverage(
      moduleName := "IRC_025A_Education",
      coveredSections := [IrsSourceIds.SEC_USC_s25a],
      clauseCitations := ClauseCitations(),
      outOfScope := [
        OutOfScopeBlock(IrsSourceIds.USC_s25a__f, "The heading of the definitions. Paragraph (1) is covered, paragraph (2) is below."),
        OutOfScopeBlock(IrsSourceIds.USC_s25a__f_2, "Whether a school is an eligible institution is an input: the engine takes only expenses paid to one."),
        OutOfScopeBlock(IrsSourceIds.USC_s25a__g_4, "Which periods count is an input: the engine's academic periods are those that begin in 2025, or in January to March 2026 when paid in 2025."),
        OutOfScopeBlock(IrsSourceIds.USC_s25a__g_5, "Not covered here and not checked by the engine: the stated expenses leave out what another provision deducts (Schedule C, for example)."),
        OutOfScopeBlock(IrsSourceIds.USC_s25a__h, "Repealed by Pub. L. 116-260, § 104(a)(2), for years after 2020."),
        OutOfScopeBlock(IrsSourceIds.USC_s25a__j, "Authority for regulations. The recapture they require (26 CFR 1.25A-5(f)(3)) is a tax of the year of the refund. Neither this module nor the engine computes the amount: the filer states it, and the engine adds it to Form 1040 line 16.")
      ]
    )
  }

  // ---------------------------------------------------------------------------
  // What the texts' own examples say
  // ---------------------------------------------------------------------------

  // Pub. 970, chapter 2: a joint return, income of $165,000, expenses of $5,000, a credit of $1,875.
  const PUB_MAGI := StatuteNumber(165000, "a joint return and your MAGI is $165,000", IrsSourceIds.CORPUS_irs_pub_970_2025__magi_for_the_american__b01)
  const PUB_EXPENSES := StatuteNumber(5000, "you paid $5,000 of qualified education", IrsSourceIds.CORPUS_irs_pub_970_2025__magi_for_the_american__b01)
  const PUB_TENTATIVE := StatuteNumber(2500, "tentative credit ($2,500) by a fraction", IrsSourceIds.CORPUS_irs_pub_970_2025__magi_for_the_american__b02)
  const PUB_CREDIT := StatuteNumber(1875, "nity credit ($1,875)", IrsSourceIds.CORPUS_irs_pub_970_2025__magi_for_the_american__b02)

  // Pub. 970, chapter 3: a joint return, income of $161,000, expenses of $6,600, a credit of $1,254.
  const PUB_LIFETIME_MAGI := StatuteNumber(161000, "a joint return with a MAGI of $161,000", IrsSourceIds.CORPUS_irs_pub_970_2025__magi_for_the_lifetime__b01)
  const PUB_LIFETIME_EXPENSES := StatuteNumber(6600, "you paid $6,600 of qualified education", IrsSourceIds.CORPUS_irs_pub_970_2025__magi_for_the_lifetime__b01)
  const PUB_LIFETIME_TENTATIVE := StatuteNumber(1320, "tentative credit ($1,320) by a fraction", IrsSourceIds.CORPUS_irs_pub_970_2025__magi_for_the_lifetime__b02)
  const PUB_LIFETIME_CREDIT := StatuteNumber(1254, "credit ($1,254)", IrsSourceIds.CORPUS_irs_pub_970_2025__magi_for_the_lifetime__b02)

  function Kept(magi: Dollars, credit: Dollars): Dollars {
    ShareOf(credit, Clause_25A_d_1_ShareKept(MFJ, magi, RATIO_PLACES_AT_LEAST))
  }

  lemma ThreePlaces()
    ensures DecimalScale(RATIO_PLACES_AT_LEAST) == DECIMAL_BASE * DECIMAL_BASE * DECIMAL_BASE
  {
    assert DecimalScale(1) == DECIMAL_BASE;
    assert DecimalScale(1 + 1) == DECIMAL_BASE * DECIMAL_BASE;
  }

  lemma Example_Pub970_PhaseOut()
    ensures Clause_25A_b_1_OpportunityLines(PUB_EXPENSES.value, Clause_25A_b_1_Tiers(StatuteAmounts)).line30 == PUB_TENTATIVE.value
    ensures Kept(PUB_MAGI.value, PUB_TENTATIVE.value) == PUB_CREDIT.value
    ensures Clause_25A_c_1_LifetimeCredit(PUB_LIFETIME_EXPENSES.value) == PUB_LIFETIME_TENTATIVE.value
    ensures Kept(PUB_LIFETIME_MAGI.value, PUB_LIFETIME_TENTATIVE.value) == PUB_LIFETIME_CREDIT.value
  {
    ThreePlaces();
  }

  // 26 CFR 1.25A-3(b)(2): $1,600 for B gives $1,300, and $5,000 for C gives $1,500. The amounts are
  // out of date, and the way to compute the credit is the same.
  const REG_EXPENSES_B := StatuteNumber(1600, "Taxpayer A pays $1,600 in qualified tuition", IrsSourceIds.CFR_s1_25a_3__b)
  const REG_CREDIT_B := StatuteNumber(1300, "a Hope Scholarship Credit of $1,300", IrsSourceIds.CFR_s1_25a_3__b)
  const REG_EXPENSES_C := StatuteNumber(5000, "Taxpayer A pays $5,000 in qualified tuition", IrsSourceIds.CFR_s1_25a_3__b)
  const REG_CREDIT_C := StatuteNumber(1500, "the maximum $1,500 Hope Scholarship Credit", IrsSourceIds.CFR_s1_25a_3__b)

  lemma Example_Regulation_HopeCredit()
    ensures Clause_25A_b_1_OpportunityLines(REG_EXPENSES_B.value, Clause_25A_b_1_Tiers(RegulationAmounts)).line30 == REG_CREDIT_B.value
    ensures Clause_25A_b_1_OpportunityLines(REG_EXPENSES_C.value, Clause_25A_b_1_Tiers(RegulationAmounts)).line30 == REG_CREDIT_C.value
  {}

  // ---------------------------------------------------------------------------
  // What the rules mean together
  // ---------------------------------------------------------------------------

  const PRINTED_STUDENT_MAXIMUM := StatuteNumber(2500, "Up to $2,500 credit per eligible student", IrsSourceIds.CORPUS_irs_8863_inst_2025__comparison_of_education_credits_for_2025__b01)
  const PRINTED_RETURN_MAXIMUM := StatuteNumber(2000, "Up to $2,000 credit per return", IrsSourceIds.CORPUS_irs_8863_inst_2025__comparison_of_education_credits_for_2025__b01)
  const PRINTED_LIMIT_JOINT := StatuteNumber(180000, "Enter $180,000 if married filing jointly", IrsSourceIds.CORPUS_irs_8863_face_2025__face_part_i__b01)
  const PRINTED_LIMIT := StatuteNumber(90000, "or $90,000 if single, head of household", IrsSourceIds.CORPUS_irs_8863_face_2025__face_part_i__b01)

  // The limits that the form prints are the statute's threshold plus its range.
  lemma PrintedLimitsFollowTheStatute(status: FilingStatus)
    ensures NoCreditFrom(status) == if status == MFJ then PRINTED_LIMIT_JOINT.value else PRINTED_LIMIT.value
  {}

  // At most $2,500 for a student and $2,000 for a return.
  lemma PrintedMaximumsHold(f: Facts, s: Student, expenses: Dollars)
    requires expenses >= 0
    ensures 0 <= PartIIIOf(f, s).line30 <= PRINTED_STUDENT_MAXIMUM.value
    ensures 0 <= Clause_25A_c_1_LifetimeCredit(expenses) <= PRINTED_RETURN_MAXIMUM.value
  {}

  // § 25A(c)(2)(A): no student brings expenses to both credits.
  lemma OneCreditForAStudent(f: Facts, s: Student)
    ensures PartIIIOf(f, s).line27 == 0 || PartIIIOf(f, s).line31 == 0
  {}

  // The instructions say that the American opportunity credit "will always be greater than the lifetime
  // learning credit" for the same expenses. It is never less.
  lemma OpportunityIsNeverLess(expenses: Dollars)
    requires expenses >= 0
    ensures Clause_25A_b_1_OpportunityLines(expenses, Clause_25A_b_1_Tiers(StatuteAmounts)).line30 >= Clause_25A_c_1_LifetimeCredit(expenses)
  {}

  // 25A-G8-STATEMENT-EACH-SCHOOL: the readings differ only for a period of a school that sent no statement
  // and has no excuse, when another school of the student did or has.
  lemma StatementReadingsDiffer(s: Student, p: AcademicPeriod)
    requires p.school < |s.institutions|
    ensures PeriodCountsByReading(s, p, StatementFromEachSchool) ==> PeriodCountsByReading(s, p, OneStatementIsEnough)
    ensures PeriodCountsByReading(s, p, OneStatementIsEnough) && !PeriodCountsByReading(s, p, StatementFromEachSchool)
      <==> !StatementOrExcuse(s.institutions[p.school]) && Clause_25A_g_8_StatementReceived(s)
  {
    assert s.institutions[p.school] in s.institutions;
  }

  // Pub. L. 119-21 § 70606(c): an ITIN issued in time is enough through 2025, and not after it.
  lemma ItinIsEnoughThrough2025(taxYear: int)
    ensures Clause_25A_g_1_NumberForOpportunity(IdNumber(false, true), taxYear) <==> taxYear < FIRST_YEAR_OF_ACT.value
    ensures Clause_25A_g_1_NumberForLifetime(IdNumber(false, true), taxYear) <==> taxYear < FIRST_YEAR_OF_ACT.value
  {}

  // At the limit or over it, no part of either credit is left: lines 7 and 18 are 0, and then lines 8,
  // 9 and 19 are 0.
  lemma NoCreditAtTheLimit(f: Facts, places: nat)
    requires Clause_25A_d_2_ModifiedAgi(f) >= NoCreditFrom(f.filingStatus)
    ensures Line7(f, places) == 0
    ensures Line18(f, places) == 0
  {
    NothingKeptAtTheLimit(Clause_25A_b_1_AllStudents(f, f.students), f, places);
    NothingKeptAtTheLimit(Clause_25A_c_1_LifetimeCredit(Clause_25A_c_1_ExpensesOfReturn(f, f.students)), f, places);
  }

  lemma NothingFollowsFromNothing(f: Facts, places: nat)
    requires Line7(f, places) == 0
    requires Line18(f, places) == 0
    ensures Clause_25A_i_RefundablePart(f, 0) == 0
    ensures Clause_25A_i_NonrefundablePart(f, places) == 0
    ensures Clause_25A_a_NonrefundableCredit(f, places, places) == 0
  {
    assert Clause_25A_i_RefundablePart(f, 0) == 0;
    assert Clause_25A_i_NonrefundablePart(f, places) == 0;
  }

  lemma NothingKeptAtTheLimit(credit: Dollars, f: Facts, places: nat)
    requires Clause_25A_d_2_ModifiedAgi(f) >= NoCreditFrom(f.filingStatus)
    ensures Clause_25A_d_1_AfterPhaseOut(credit, f, places) == 0
  {
    assert Clause_25A_d_1_ShareKept(f.filingStatus, Clause_25A_d_2_ModifiedAgi(f), places) == Share(0, 1);
    assert credit * 0 == 0;
  }

  lemma QuotientIs(top: int, bottom: int, quotient: int)
    requires bottom > 0
    requires quotient * bottom <= top < quotient * bottom + bottom
    ensures top / bottom == quotient
  {
    var found := top / bottom;
    assert found * bottom + top % bottom == top;
    if found > quotient {
      assert (found - quotient - 1) * bottom >= 0;
    } else if found < quotient {
      assert (quotient - found - 1) * bottom >= 0;
    }
  }

  lemma ShareIsWithin(amount: int, share: Share)
    requires amount >= 0 && 0 <= share.part <= share.whole && share.whole > 0
    ensures 0 <= ShareOf(amount, share) <= amount
  {
    var product := amount * share.part;
    assert product >= 0;
    assert amount * (share.whole - share.part) >= 0;
    assert product <= amount * share.whole;
    RoundRatioNonNeg(product, share.whole);
    RoundRatioMonotone(product, amount * share.whole, share.whole);
    var whole := amount * share.whole;
    assert amount * (share.whole + share.whole) == whole + whole;
    QuotientIs(whole + whole + share.whole, share.whole + share.whole, amount);
  }

  // The phase-out never adds to a credit and never takes more than all of it, for any number of places.
  lemma PhaseOutTakesAPart(credit: Dollars, f: Facts, places: nat)
    requires credit >= 0
    ensures 0 <= Clause_25A_d_1_AfterPhaseOut(credit, f, places) <= credit
  {
    var room := NoCreditFrom(f.filingStatus) - Clause_25A_d_2_ModifiedAgi(f);
    var range := Clause_25A_d_1_B_Range(f.filingStatus);
    if 0 < room < range {
      ShareIsWithin(DecimalScale(places), Share(room, range));
      assert room * DecimalScale(places) == DecimalScale(places) * room;
    }
    ShareIsWithin(credit, Clause_25A_d_1_ShareKept(f.filingStatus, Clause_25A_d_2_ModifiedAgi(f), places));
  }

  // With two places more than the form asks for, line 6 or 17 is the statute's exact ratio: the range
  // is $10,000 or $20,000, and both divide 100,000.
  lemma FivePlacesAreExact(status: FilingStatus, room: Dollars)
    ensures var scale := DecimalScale(RATIO_PLACES_AT_LEAST + 1 + 1);
      RoundRatio(room * scale, Clause_25A_d_1_B_Range(status)) * Clause_25A_d_1_B_Range(status) == room * scale
  {
    ThreePlaces();
    var scale := DecimalScale(RATIO_PLACES_AT_LEAST + 1 + 1);
    var range := Clause_25A_d_1_B_Range(status);
    var next := DecimalScale(RATIO_PLACES_AT_LEAST + 1);
    assert next == DECIMAL_BASE * DecimalScale(RATIO_PLACES_AT_LEAST);
    assert scale == DECIMAL_BASE * next;
    var times := scale / range;
    assert scale == times * range;
    var ratio := room * times;
    assert room * scale == ratio * range;
    QuotientIs(ratio * range + ratio * range + range, range + range, ratio);
  }

  // The refundable and the nonrefundable part together are never more than the credits of lines 1 and 12.
  lemma NoCreditIsCountedTwice(f: Facts, placesI: nat, placesII: nat)
    ensures Clause_25A_i_RefundablePart(f, Line7(f, placesI)) + Clause_25A_a_NonrefundableCredit(f, placesI, placesII)
         <= Clause_25A_b_1_AllStudents(f, f.students) + Clause_25A_c_1_LifetimeCredit(Clause_25A_c_1_ExpensesOfReturn(f, f.students))
  {
    CreditsAreNotNegative(f, f.students);
    PhaseOutTakesAPart(Clause_25A_b_1_AllStudents(f, f.students), f, placesI);
    PhaseOutTakesAPart(Clause_25A_c_1_LifetimeCredit(Clause_25A_c_1_ExpensesOfReturn(f, f.students)), f, placesII);
  }

  lemma CreditsAreNotNegative(f: Facts, students: seq<Student>)
    ensures Clause_25A_b_1_AllStudents(f, students) >= 0
    ensures Clause_25A_c_1_ExpensesOfReturn(f, students) >= 0
  {}
}
