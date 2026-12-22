/*
 * IRC §§ 62(a)(2)(D), 219 and 221, tax year 2025: three deductions in computing adjusted gross income.
 * Checks Schedule 1 line 11 (educator expenses), line 20 (the IRA deduction), line 21 (student loan
 * interest), and the part of line 24f that § 219(b)(3) limits (contributions to a § 501(c)(18) plan),
 * because lines 20 and 21 depend on it.
 *
 * The amounts are those of 2025 only. Each section states a base amount and a rule that indexes it, and
 * the IRS prints the result for a year. So no clause takes a year and gives an amount for another one:
 * `Check_IRC_062` reports a violation on a return for any other year. The lemma
 * `PublishedAmountsFollowTheRules` ties each printed amount to its base amount and its rounding rule.
 *
 * Amounts that a person paid or received are in cents, and one rounding to a whole dollar comes last, on
 * the line (§ 6102(c)).
 *
 * Where two official texts differ, `ConflictRecords()` lists both readings. CONFLICT_ADJUDICATIONS.md
 * has the evidence for each.
 */

include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"

module IRC_062_Adjustments {
  import opened TaxCore
  import IrsSourceIds

  // ---------------------------------------------------------------------------
  // Numbers, each as its own block prints it (checked by checkNumbers.mjs)
  // ---------------------------------------------------------------------------

  // § 62(a)(2)(D) and (d)(3).
  const EDUCATOR_AMOUNT_62a2D := StatuteNumber(250, "expenses, not in excess of $250, paid or incurred by an eligible educator", IrsSourceIds.USC_s62__a_2_D)
  const EDUCATOR_INDEXED_AFTER_62d3 := StatuteNumber(2015, "any taxable year beginning after 2015, the $250 amount", IrsSourceIds.USC_s62__d_3)
  const EDUCATOR_ROUNDING_62d3 := StatuteNumber(50, "rounded to the nearest multiple of $50", IrsSourceIds.USC_s62__d_3)
  const EDUCATOR_AMOUNT_2025 := StatuteNumber(300, "you can deduct on line 11 up to $300 of qualified expenses you paid in 2025", IrsSourceIds.CORPUS_irs_1040_inst_2025__adjustments_to__b01)

  // § 219(b): the dollar limit, and the limit on § 501(c)(18) contributions.
  const DEDUCTIBLE_AMOUNT_219b5A := StatuteNumber(5000, "The deductible amount is $5,000", IrsSourceIds.USC_s219__b_5_A)
  const CATCH_UP_219b5B := StatuteNumber(1000, "the applicable amount is $1,000", IrsSourceIds.USC_s219__b_5_B)
  const DEDUCTIBLE_INDEXED_AFTER_219b5C := StatuteNumber(2008, "beginning in a calendar year after 2008, the $5,000 amount", IrsSourceIds.USC_s219__b_5_C)
  const DEDUCTIBLE_ROUNDING_219b5C := StatuteNumber(500, "rounded to the next lower multiple of $500", IrsSourceIds.USC_s219__b_5_C)
  const CATCH_UP_INDEXED_AFTER_219b5C := StatuteNumber(2023, "beginning in a calendar year after 2023, the $1,000 amount", IrsSourceIds.USC_s219__b_5_C)
  const CATCH_UP_ROUNDING_219b := StatuteNumber(100, "rounded to the next lower multiple of $100", IrsSourceIds.USC_s219__b_cont)
  const LIMIT_UNDER_50_2025 := StatuteNumber(7000, "$7,000 if under age 50 at the end of 2025", IrsSourceIds.CORPUS_irs_1040_inst_2025__your_ira_spouse_s_ira__b01)
  const LIMIT_AT_50_2025 := StatuteNumber(8000, "$8,000 if age 50 or older at the end of 2025", IrsSourceIds.CORPUS_irs_1040_inst_2025__your_ira_spouse_s_ira__b01)
  const PLAN_LIMIT_219b3A := StatuteNumber(7000, "(A) $7,000, or", IrsSourceIds.USC_s219__b_3)
  const PLAN_RATE_219b3B := StatuteNumber(25, "25 percent of the compensation (as defined in section 415(c)(3))", IrsSourceIds.USC_s219__b_3)

  // § 219(g): the phase-out.
  const RANGE_219g2A := StatuteNumber(10000, "(ii) $10,000 ($20,000 in the case of a joint return)", IrsSourceIds.USC_s219__g_2)
  const RANGE_JOINT_219g2A := StatuteNumber(20000, "($20,000 in the case of a joint return)", IrsSourceIds.USC_s219__g_2)
  const FLOOR_219g2B := StatuteNumber(200, "No dollar limitation shall be reduced below $200", IrsSourceIds.USC_s219__g_2)
  const STEP_219g2C := StatuteNumber(10, "not a multiple of $10 shall be rounded to the next lowest $10", IrsSourceIds.USC_s219__g_2)
  const START_JOINT_219g3B := StatuteNumber(80000, "a taxpayer filing a joint return, $80,000", IrsSourceIds.USC_s219__g_3)
  const START_OTHER_219g3B := StatuteNumber(50000, "(other than a married individual filing a separate return), $50,000", IrsSourceIds.USC_s219__g_3)
  const START_SPOUSE_ONLY_219g7A := StatuteNumber(150000, "under paragraph (3)(B)(i) shall be $150,000", IrsSourceIds.USC_s219__g_7)
  const RANGE_SPOUSE_ONLY_219g7B := StatuteNumber(10000, "under paragraph (2)(A)(ii) shall be $10,000", IrsSourceIds.USC_s219__g_7)
  const START_INDEXED_AFTER_219g8 := StatuteNumber(2006, "beginning in a calendar year after 2006", IrsSourceIds.USC_s219__g_8)
  const START_ROUNDING_219g8 := StatuteNumber(1000, "rounded to the nearest multiple of $1,000", IrsSourceIds.USC_s219__g_8)
  const START_JOINT_2025 := StatuteNumber(126000, "married filing jointly or qualifying surviving spouse $126,000 or less a full deduction", IrsSourceIds.CORPUS_irs_pub_590a_2025__deduction_phaseout__b04)
  const START_OTHER_2025 := StatuteNumber(79000, "single or head of household $79,000 or less a full deduction", IrsSourceIds.CORPUS_irs_pub_590a_2025__deduction_phaseout__b03)
  const START_SPOUSE_ONLY_2025 := StatuteNumber(236000, "married filing jointly with a spouse who is covered by a plan at work $236,000 or less a full deduction", IrsSourceIds.CORPUS_irs_pub_590a_2025__deduction_phaseout__b04)

  // § 221(b) and (f).
  const MAXIMUM_221b1 := StatuteNumber(2500, "shall not exceed $2,500", IrsSourceIds.USC_s221__b)
  const START_OTHER_221b2B := StatuteNumber(50000, "(II) $50,000 ($100,000 in the case of a joint return)", IrsSourceIds.USC_s221__b)
  const START_JOINT_221b2B := StatuteNumber(100000, "($100,000 in the case of a joint return)", IrsSourceIds.USC_s221__b)
  const RANGE_OTHER_221b2B := StatuteNumber(15000, "(ii) $15,000 ($30,000 in the case of a joint return)", IrsSourceIds.USC_s221__b)
  const RANGE_JOINT_221b2B := StatuteNumber(30000, "($30,000 in the case of a joint return)", IrsSourceIds.USC_s221__b)
  const START_INDEXED_AFTER_221f := StatuteNumber(2002, "a taxable year beginning after 2002", IrsSourceIds.USC_s221__f)
  const START_ROUNDING_221f := StatuteNumber(5000, "rounded to the next lowest multiple of $5,000", IrsSourceIds.USC_s221__f)
  const LOAN_START_OTHER_2025 := StatuteNumber(85000, "Single, head of household, or qualifying surviving spouse—$85,000", IrsSourceIds.CORPUS_irs_1040_inst_2025__line_24e__b02)
  const LOAN_START_JOINT_2025 := StatuteNumber(170000, "Married filing jointly—$170,000", IrsSourceIds.CORPUS_irs_1040_inst_2025__line_24e__b02)

  // Published examples, for the lemmas.
  const EXAMPLE_IRA_INCOME := StatuteNumber(238500, "a large capital gain from the sale of stock is $238,500", IrsSourceIds.CORPUS_irs_pub_590a_2025__examples_worksheet_for_reduced__b03)
  const EXAMPLE_IRA_LIMIT := StatuteNumber(5250, "4. 5,250", IrsSourceIds.CORPUS_irs_pub_590a_2025__keep_for_your_records__b10)
  const EXAMPLE_LOAN_INTEREST := StatuteNumber(800, "you paid $800 of interest", IrsSourceIds.CORPUS_irs_pub_970_2025__effect_of_magi_on_student_loan__b02)
  const EXAMPLE_LOAN_INCOME := StatuteNumber(185000, "Your 2025 MAGI is $185,000", IrsSourceIds.CORPUS_irs_pub_970_2025__effect_of_magi_on_student_loan__b02)
  const EXAMPLE_LOAN_DEDUCTION := StatuteNumber(400, "Your reduced student loan interest deduction is $400", IrsSourceIds.CORPUS_irs_pub_970_2025__effect_of_magi_on_student_loan__b02)
  const EXAMPLE_LOW_PAY := StatuteNumber(3800, "You earned $3,800 and your spouse earned $48,000", IrsSourceIds.CORPUS_irs_pub_590a_2025__filing_status__b01)
  const EXAMPLE_HIGH_PAY := StatuteNumber(48000, "You earned $3,800 and your spouse earned $48,000", IrsSourceIds.CORPUS_irs_pub_590a_2025__filing_status__b01)

  const CENTS_PER_DOLLAR: int := PERCENT

  // Line 7 of the worksheet for § 221 says "rounded to at least three places", in words: thousandths.
  const DECIMAL_BASE: int := |"0123456789"|
  const THREE_PLACES: int := DECIMAL_BASE * DECIMAL_BASE * DECIMAL_BASE

  // ---------------------------------------------------------------------------
  // Places where two official texts differ. The code selects each rule from `.chosen`.
  // ---------------------------------------------------------------------------

  datatype JointExclusion = OffTheCouplesExpenses | OffEachEducatorsExpenses
  const ACTIVE_JOINT_EXCLUSION_RULE: RuleChoice<JointExclusion> := RuleChoice(
    id := "62D2-JOINT-EXCLUSION",
    chosen := OffTheCouplesExpenses,
    rejected := OffEachEducatorsExpenses,
    chosenSource := IrsSourceIds.USC_s62__d_2,
    rejectedSource := IrsSourceIds.USC_s62__d_2,
    reason := "Subsection (d)(2) allows the expenses only to the extent that they exceed the savings bond interest excluded under section 135. On a joint return with two educators it does not say whose expenses the one exclusion of the couple reduces, and the instructions for line 11 do not either. The first reading takes it once, off the expenses of both together. The other takes it off each educator's own expenses, so it counts the same dollars twice. Open for a tax professional."
  )

  datatype SurvivingSpouse = AsOnAJointReturn | AsAnyOtherTaxpayer
  const ACTIVE_SURVIVING_SPOUSE_RULE: RuleChoice<SurvivingSpouse> := RuleChoice(
    id := "219G-SURVIVING-SPOUSE",
    chosen := AsOnAJointReturn,
    rejected := AsAnyOtherTaxpayer,
    chosenSource := "Notice 87-16, Q&A A5; Notice 2024-80; " + IrsSourceIds.CORPUS_irs_pub_590a_2025__deduction_phaseout__b04,
    rejectedSource := IrsSourceIds.USC_s219__g_3,
    reason := "Subsection (g)(3)(B) gives the higher amount to a taxpayer filing a joint return and the lower one to any other taxpayer, and (g)(2)(A)(ii) gives the wider range in the case of a joint return. A surviving spouse files no joint return. The IRS has read it otherwise since the first year of the phase-out: Notice 87-16 lets a survivor who meets section 2(a) use the same applicable dollar limitation as married taxpayers filing jointly, and Notice 2024-80 sets $126,000 for taxpayers filing as a qualifying widow(er). 408AC3-SURVIVING-SPOUSE is the same question for the Roth IRA. Section 221 uses the same words, and there the IRS gives a surviving spouse the lower amount."
  )

  datatype OldAlimony = CountedUnderOldAgreements | NotCompensation
  const ACTIVE_OLD_ALIMONY_RULE: RuleChoice<OldAlimony> := RuleChoice(
    id := "219F1-OLD-ALIMONY",
    chosen := CountedUnderOldAgreements,
    rejected := NotCompensation,
    chosenSource := "Pub. L. 115-97, § 11051(c); " + IrsSourceIds.CFR_s1_408a_3__qa4,
    rejectedSource := IrsSourceIds.USC_s219__f_1,
    reason := "The library's (f)(1) does not name alimony. Pub. L. 115-97, section 11051(b), struck the sentence that counted it, and section 11051(c) applies that only to an agreement made after 2018, or changed after 2018 to say so. For an older agreement the alimony is still income, and it is still compensation. The regulation, Pub. 590-A and the worksheet count it."
  )

  datatype BusinessEarnings = ProfitLessTheDeductions | ScheduleSEEarningsLessTheDeductions
  const ACTIVE_BUSINESS_EARNINGS_RULE: RuleChoice<BusinessEarnings> := RuleChoice(
    id := "219F1-SELF-EMPLOYMENT-EARNINGS",
    chosen := ProfitLessTheDeductions,
    rejected := ScheduleSEEarningsLessTheDeductions,
    chosenSource := IrsSourceIds.USC_s401__c_2_A_vi + "; " + IrsSourceIds.CORPUS_irs_pub_590a_2025__what_is_compensation__b03,
    rejectedSource := IrsSourceIds.CORPUS_irs_1040_inst_2025__ira_deduction_worksheet_continued__b02,
    reason := "Section 401(c)(2)(A) takes the net earnings of section 1402(a), with regard to the deduction of section 164(f). Section 1402(a)(12) has its own deduction of 7.65 percent in lieu of the deduction provided by section 164(f). The two stand in place of each other, so a person has one of them: the profit less the deductible part of the tax. The worksheet says net earnings from self-employment less that deduction. Read with the lines of Schedule SE, which use the term for 92.35 percent of the profit, it takes the deduction twice. Pub. 590-A and Pub. 560 start from the profit. The engine does so for Form 5329 (its decision 5329-4), and not for this line."
  )

  datatype PlanContributions = TakenOffTheIraLimit | IraLimitUnchanged
  const ACTIVE_PLAN_CONTRIBUTIONS_RULE: RuleChoice<PlanContributions> := RuleChoice(
    id := "219B1-PLAN-CONTRIBUTIONS",
    chosen := TakenOffTheIraLimit,
    rejected := IraLimitUnchanged,
    chosenSource := IrsSourceIds.USC_s219__b_1 + "; " + IrsSourceIds.CORPUS_irs_pub_590a_2025__how_much_can_you_deduct__b02,
    rejectedSource := IrsSourceIds.CORPUS_irs_1040_inst_2025__ira_deduction_worksheet_continued__b03,
    reason := "Subsection (b)(1) limits the whole deduction under subsection (a), and by (e)(2) that deduction holds the contributions to a section 501(c)(18) plan too. Subsection (b)(3) gives those contributions a limit of their own, notwithstanding (b)(1). So they use up the limit, and the IRA contributions have what is left. Pub. 590-A says that the limit is reduced by them. The IRA Deduction Worksheet has no line for it."
  )

  datatype JointCompensation = EachSpousesOwnLimit | BothTogetherForEachSpouse
  const ACTIVE_JOINT_COMPENSATION_RULE: RuleChoice<JointCompensation> := RuleChoice(
    id := "219C-WORKSHEET-LINE-10",
    chosen := EachSpousesOwnLimit,
    rejected := BothTogetherForEachSpouse,
    chosenSource := IrsSourceIds.USC_s219__c_2,
    rejectedSource := IrsSourceIds.CORPUS_irs_1040_inst_2025__ira_deduction_worksheet_continued__b02,
    reason := "Subsection (c) lets only the spouse with less compensation count the other's. Line 10 of the worksheet adds the compensation of both and uses it for both, when it is at least their two dollar limits. The two differ when one spouse is 50 or older, and that spouse's own compensation is under $8,000 and not less than the other's."
  )

  datatype ContributedThisYear = ToEveryIra | ToTraditionalIrasOnly
  const ACTIVE_ROTH_COUNTS_RULE: RuleChoice<ContributedThisYear> := RuleChoice(
    id := "219F6-ROTH-CONTRIBUTIONS",
    chosen := ToEveryIra,
    rejected := ToTraditionalIrasOnly,
    chosenSource := IrsSourceIds.USC_s219__f_6_A + "; " + IrsSourceIds.USC_s408a__a,
    rejectedSource := IrsSourceIds.CORPUS_irs_pub_590a_2025__omb_no_1545_0074__b06,
    reason := "Subsection (f)(6)(A) treats an excess contribution of an earlier year as made this year, up to the deduction allowable over the amount contributed to an individual retirement plan. Section 408A(a) treats a Roth IRA as such a plan. Section 4973(b)(2)(C) takes off the Roth IRA contributions too when it lowers the excess, so the same dollars leave the excess and are deducted. Without them, a part would be deducted and would stay in the excess of the next year, and could be deducted again. Form 5329 line 10 agrees. Worksheet 1-5 of Pub. 590-A takes off the traditional IRA contributions only, and section 219(f)(6) does not name the Roth IRA, as section 4973 does. Open for a tax professional."
  )

  datatype RoomUnderWhichLimit = LimitAfterThePhaseOut | LimitBeforeThePhaseOut
  const ACTIVE_ROOM_LIMIT_RULE: RuleChoice<RoomUnderWhichLimit> := RuleChoice(
    id := "219F6-PHASED-OUT-LIMIT",
    chosen := LimitAfterThePhaseOut,
    rejected := LimitBeforeThePhaseOut,
    chosenSource := IrsSourceIds.USC_s219__f_6_A,
    rejectedSource := IrsSourceIds.CORPUS_irs_5329_inst_2025__line_10__b01,
    reason := "The room of subsection (f)(6)(A) is under the maximum amount allowable as a deduction under this section, so after the reduction of subsection (g). Form 5329 line 10 uses the limit before it, as section 4973(b) says for its own purposes, and the instructions carry that room to the IRA Deduction Worksheet. The two give one deduction unless the person has a plan at work, income in the range and a Roth IRA contribution. Open for a tax professional."
  )

  datatype IraIncome = WithoutTheNamedSections | AdjustedGrossIncomePlusTheWorksheetLines
  const ACTIVE_IRA_INCOME_RULE: RuleChoice<IraIncome> := RuleChoice(
    id := "219G3A-WORKSHEET-1-1",
    chosen := WithoutTheNamedSections,
    rejected := AdjustedGrossIncomePlusTheWorksheetLines,
    chosenSource := IrsSourceIds.USC_s219__g_3,
    rejectedSource := IrsSourceIds.CORPUS_irs_pub_590a_2025__nondeductible_contributions__b03,
    reason := "Subsection (g)(3)(A)(ii) figures the income without regard to the deduction allowable under section 219 and without regard to section 135. Worksheet 1-1 adds back line 20 only. The deduction of section 219 for a section 501(c)(18) plan is on line 24f, and the worksheet leaves it in. Without section 135 no savings bond interest reduces the educator expenses, and the worksheet takes them as reduced."
  )

  datatype LoanIncome = WithoutThoseSections | IncreasedByTheAmountsExcluded
  const ACTIVE_LOAN_INCOME_RULE: RuleChoice<LoanIncome> := RuleChoice(
    id := "221-B2C-REGULATION",
    chosen := WithoutThoseSections,
    rejected := IncreasedByTheAmountsExcluded,
    chosenSource := IrsSourceIds.USC_s221__b,
    rejectedSource := IrsSourceIds.CFR_s1_221_1__d_2,
    reason := "Subsection (b)(2)(C)(i) figures adjusted gross income without regard to sections 911, 931 and 933. Then the income is in, the deductions that those sections deny are allowed, and the foreign housing deduction of section 911(c)(4) is gone. So the income rises by the exclusion less the denied deductions, and by the housing deduction, as Worksheet 4-1 of Pub. 970 has it. The regulation increases it by any amount excluded. Those are the words of sections 24, 25A and 36B, where the modules follow them (24-B1-DENIED-DEDUCTIONS, 24-B1-HOUSING-DEDUCTION). This statute has other words, so the result is another one."
  )

  datatype LoanRatio = ExactRatio | ThreePlaces
  const ACTIVE_LOAN_RATIO_RULE: RuleChoice<LoanRatio> := RuleChoice(
    id := "221-B2B-RATIO-PLACES",
    chosen := ExactRatio,
    rejected := ThreePlaces,
    chosenSource := IrsSourceIds.USC_s221__b,
    rejectedSource := IrsSourceIds.CORPUS_irs_1040_inst_2025__line_24e__b02,
    reason := "Subsection (b)(2)(B) takes the same ratio, with no rounding. Line 7 of the worksheet asks for a decimal rounded to at least three places. 25A-D1-RATIO-PRECISION and 408AC3-ROTH-RATIO-PLACES accept a rounded decimal, because Form 8863 prints it and Form 5329 has the number of places in its result. This worksheet stays with the filer, so the return does not show how many places were used. The exact ratio is what more places come to, and the engine uses it."
  )

  function RecordOf<T>(rule: RuleChoice<T>, kind: string, chosen: string, rejected: string, whenScope: string): RuleConflictRecord {
    RuleConflictRecord(
      rule.id, "IRC_062_Adjustments", kind, chosen, rejected, rule.chosenSource, rule.rejectedSource, whenScope, rule.reason)
  }

  function ConflictRecords(): seq<RuleConflictRecord> {
    [
      RecordOf(ACTIVE_JOINT_EXCLUSION_RULE, "choice", "OffTheCouplesExpenses", "OffEachEducatorsExpenses",
        "A joint return with two educators, one of them with more than $300 of expenses, and excluded savings bond interest"),
      RecordOf(ACTIVE_SURVIVING_SPOUSE_RULE, "partial_conflict", "AsOnAJointReturn", "AsAnyOtherTaxpayer",
        "A qualifying surviving spouse with a plan at work and modified income over $79,000"),
      RecordOf(ACTIVE_OLD_ALIMONY_RULE, "effective_date", "CountedUnderOldAgreements", "NotCompensation",
        "Alimony under an agreement made before 2019, and other compensation under the dollar limit"),
      RecordOf(ACTIVE_BUSINESS_EARNINGS_RULE, "partial_conflict", "ProfitLessTheDeductions", "ScheduleSEEarningsLessTheDeductions",
        "A self-employed person with a profit of about $7,500 to $8,200 and no wages"),
      RecordOf(ACTIVE_PLAN_CONTRIBUTIONS_RULE, "partial_conflict", "TakenOffTheIraLimit", "IraLimitUnchanged",
        "Contributions to a section 501(c)(18) plan, and IRA contributions near the limit"),
      RecordOf(ACTIVE_JOINT_COMPENSATION_RULE, "partial_conflict", "EachSpousesOwnLimit", "BothTogetherForEachSpouse",
        "A couple, one of them 50 or older, each with $7,000 to $8,000 of compensation"),
      RecordOf(ACTIVE_ROTH_COUNTS_RULE, "partial_conflict", "ToEveryIra", "ToTraditionalIrasOnly",
        "An excess contribution of an earlier year, and a Roth IRA contribution this year"),
      RecordOf(ACTIVE_ROOM_LIMIT_RULE, "partial_conflict", "LimitAfterThePhaseOut", "LimitBeforeThePhaseOut",
        "The same, for a person with a plan at work and income in the range of the phase-out"),
      RecordOf(ACTIVE_IRA_INCOME_RULE, "partial_conflict", "WithoutTheNamedSections", "AdjustedGrossIncomePlusTheWorksheetLines",
        "A person with a plan at work and income in the range, who contributed to a section 501(c)(18) plan or has educator expenses reduced by excluded savings bond interest"),
      RecordOf(ACTIVE_LOAN_INCOME_RULE, "partial_conflict", "WithoutThoseSections", "IncreasedByTheAmountsExcluded",
        "Income excluded under section 911, 931 or 933 with deductions that belong to it, or a foreign housing deduction"),
      RecordOf(ACTIVE_LOAN_RATIO_RULE, "partial_conflict", "ExactRatio", "ThreePlaces",
        "Income inside the range of section 221: $1 or $2")
    ]
  }

  // ---------------------------------------------------------------------------
  // Facts and the return
  // ---------------------------------------------------------------------------

  // What § 219(f)(1) counts for one person.
  datatype Compensation = Compensation(
    wages: Cents,                        // Forms W-2 box 1
    deferredPay: Cents,                  // Form W-2 box 11 and box 12 code Z: in box 1, and deferred compensation
    wagesExcludedFromIncome: Cents,      // in box 1 and not in gross income: Medicaid waiver payments (Schedule 1 line 8s)
    combatPay: Cents,                    // Form W-2 box 12 code Q, excluded by § 112
    graduateStudyPay: Cents,             // taxable, and on no Form W-2
    alimonyUnderOldAgreement: Dollars,   // Schedule 1 line 2a: in income only when the agreement is older than 2019
    businessProfit: Dollars,             // Schedule SE line 3: can be a loss
    scheduleSEEarnings: Dollars,         // Schedule SE line 6, § 1402(a) with (a)(12)
    selfEmploymentTaxDeduction: Dollars, // Schedule 1 line 15, § 164(f)
    ownPlanDeduction: Dollars            // Schedule 1 line 16, § 404
  )

  datatype Person = Person(
    // § 62(a)(2)(D). Only for an eligible educator, and after the amounts of §§ 529(c)(1) and 530(d)(2) and
    // each reimbursement: the engine takes the same answer.
    educatorExpenses: Cents,
    attained50: bool,                    // before the close of the year
    activeParticipant: bool,             // (g)(5) and (6): Form W-2 box 13, or an own plan with a deduction on line 16
    compensation: Compensation,
    traditionalContributions: Cents,     // (e)(1), made for the year by the date of (f)(3)
    designatedNondeductible: Cents,      // the part of them that § 408(o) designates, by the limit or by choice
    rothContributions: Cents,
    earlierExcess: Cents,                // § 4973(b)(2): Form 5329 line 9
    earlierExcessTakenOut: Cents,        // § 4973(b)(2)(A) and (B): Form 5329 lines 11 and 12 (IRC_072t_4973_RetirementPenalties)
    planContributions: Cents,            // to a § 501(c)(18) plan: Form W-2 box 12 code H
    payFromPlanEmployer: Cents           // § 415(c)(3): box 1 of the same Forms W-2
  )

  // A joint return is the return of both. On any other return only the plan of the other spouse matters.
  datatype Spouse = NotOnTheReturn(activeParticipant: bool) | OnTheReturn(person: Person)

  // Income that a section excludes, and the deductions that it denies because they belong to that income.
  datatype Excluded = Excluded(amount: Dollars, deductionsDenied: Dollars)

  datatype Facts = Facts(
    taxYear: int,
    filingStatus: FilingStatus,
    livedApartAllYear: bool,             // (g)(4), a separate return
    taxpayer: Person,
    spouse: Spouse,
    // The income of § 61 and the other deductions of § 62(a), each with its own section.
    totalIncome: Dollars,                // Form 1040 line 9
    otherAdjustments: Dollars,           // Schedule 1 lines 12 to 19a, 23 and 25, without line 24f
    savingsBondInterestExcluded: Dollars,// § 135, Form 8815 line 14
    adoptionBenefitsExcluded: Dollars,   // § 137, Form 8839 line 30
    foreignEarnedIncome: Excluded,       // § 911(a), Form 2555 lines 43 and 44 (IRC_911_ForeignEarnedIncome)
    foreignHousingDeduction: Dollars,    // § 911(c)(4), Form 2555 line 50, also in otherAdjustments
    samoaIncome: Excluded,               // § 931
    puertoRicoIncome: Excluded,          // § 933
    // § 221
    claimedAsDependent: bool,            // the filer, or the spouse on a joint return, on another person's return
    studentLoanInterest: Cents,          // on qualified education loans, (d)(1)
    interestPaidFromTuitionProgram: Cents // earnings of a § 529 account that (e)(1) takes off: distributions of § 529(c)(9)
  )

  predicate ValidCompensation(c: Compensation) {
    && c.wages >= 0 && c.deferredPay >= 0 && c.wagesExcludedFromIncome >= 0 && c.combatPay >= 0
    && c.graduateStudyPay >= 0 && c.alimonyUnderOldAgreement >= 0
    && c.selfEmploymentTaxDeduction >= 0 && c.ownPlanDeduction >= 0
  }

  predicate ValidPerson(p: Person) {
    && ValidCompensation(p.compensation)
    && p.educatorExpenses >= 0
    && 0 <= p.designatedNondeductible <= p.traditionalContributions
    && p.rothContributions >= 0 && p.earlierExcess >= 0 && p.earlierExcessTakenOut >= 0
    && p.planContributions >= 0 && p.payFromPlanEmployer >= 0
  }

  predicate ValidExcluded(e: Excluded) {
    0 <= e.deductionsDenied <= e.amount
  }

  predicate ValidFacts(f: Facts) {
    && (f.spouse.OnTheReturn? <==> f.filingStatus == MFJ)
    && ValidPerson(f.taxpayer)
    && (f.spouse.OnTheReturn? ==> ValidPerson(f.spouse.person))
    && f.savingsBondInterestExcluded >= 0 && f.adoptionBenefitsExcluded >= 0 && f.foreignHousingDeduction >= 0
    && ValidExcluded(f.foreignEarnedIncome) && ValidExcluded(f.samoaIncome) && ValidExcluded(f.puertoRicoIncome)
    && 0 <= f.interestPaidFromTuitionProgram <= f.studentLoanInterest
  }

  // A line of the return. `NotFigured`: the software says that it cannot figure the line, so there is no
  // amount to check. A blank line is an amount of 0.
  datatype Line = Amount(dollars: Dollars) | NotFigured

  datatype ReturnSnapshot = ReturnSnapshot(
    line11: Line,    // educator expenses
    line20: Line,    // the IRA deduction, both spouses
    line21: Line,    // student loan interest
    line24f: Line    // contributions to § 501(c)(18) plans, both spouses
  )

  // ---------------------------------------------------------------------------
  // The year
  // ---------------------------------------------------------------------------

  // §§ 62(d)(3), 219(b)(5)(C), 219(g)(8) and 221(f): each base amount is indexed in a year "after" the one
  // named. The printed amounts are those of one of these years.
  predicate Clause_62_219_221_YearOfTheseAmounts(taxYear: int) {
    && taxYear == TAX_YEAR
    && taxYear > EDUCATOR_INDEXED_AFTER_62d3.value
    && taxYear > DEDUCTIBLE_INDEXED_AFTER_219b5C.value
    && taxYear > CATCH_UP_INDEXED_AFTER_219b5C.value
    && taxYear > START_INDEXED_AFTER_219g8.value
    && taxYear > START_INDEXED_AFTER_221f.value
  }

  // § 6102(a)(2) and (c): the amount of a line goes to the nearest dollar, and nothing before it does.
  function WholeDollars(amount: Cents): Dollars {
    RoundRatio(amount, CENTS_PER_DOLLAR)
  }

  // ---------------------------------------------------------------------------
  // § 62(a)(2)(D): educator expenses (line 11)
  // ---------------------------------------------------------------------------

  // § 62(a)(2)(D): "expenses, not in excess of" the amount, "paid or incurred by an eligible educator", after
  // (d)(2) takes off what is excluded. The limit is for each educator.
  function Clause_62_a_2_D_OneEducator(expenses: Cents, excluded: Cents): Cents {
    Min(Pos(expenses - excluded), CENTS_PER_DOLLAR * EDUCATOR_AMOUNT_2025.value)
  }

  // § 62(d)(2): "only to the extent the amount of such expenses exceeds the amount excludable under
  // section 135, 529(c)(1), or 530(d)(2)". The expenses come without the last two.
  function Clause_62_d_2_EducatorDeduction(f: Facts, excluded: Dollars): Cents {
    var taken := CENTS_PER_DOLLAR * excluded;
    match f.spouse
    case NotOnTheReturn(_) => Clause_62_a_2_D_OneEducator(f.taxpayer.educatorExpenses, taken)
    case OnTheReturn(spouse) =>
      match ACTIVE_JOINT_EXCLUSION_RULE.chosen
      case OffTheCouplesExpenses =>
        Min(Clause_62_a_2_D_OneEducator(f.taxpayer.educatorExpenses, 0) + Clause_62_a_2_D_OneEducator(spouse.educatorExpenses, 0),
            Pos(f.taxpayer.educatorExpenses + spouse.educatorExpenses - taken))
      case OffEachEducatorsExpenses =>
        Clause_62_a_2_D_OneEducator(f.taxpayer.educatorExpenses, taken) + Clause_62_a_2_D_OneEducator(spouse.educatorExpenses, taken)
  }

  function Line11(f: Facts): Dollars {
    WholeDollars(Clause_62_d_2_EducatorDeduction(f, f.savingsBondInterestExcluded))
  }

  // ---------------------------------------------------------------------------
  // § 219(f): compensation
  // ---------------------------------------------------------------------------

  // § 219(f)(1) with § 401(c)(2)(A)(v) and (vi): the earnings of an own business, less the plan deduction and
  // the deduction for self-employment tax. A loss does not lower the wages (Pub. 590-A).
  function Clause_219_f_1_BusinessEarnings(c: Compensation): Dollars {
    var earnings := match ACTIVE_BUSINESS_EARNINGS_RULE.chosen
      case ProfitLessTheDeductions => c.businessProfit
      case ScheduleSEEarningsLessTheDeductions => c.scheduleSEEarnings;
    Pos(earnings - c.selfEmploymentTaxDeduction - c.ownPlanDeduction)
  }

  // § 219(b)(1)(B): "the compensation includible in the individual's gross income"; (f)(1): not "any amount
  // received as deferred compensation", and pay for graduate study; (f)(7): "without regard to section 112".
  function Clause_219_f_1_Compensation(c: Compensation): Cents {
    Pos(c.wages - c.deferredPay - c.wagesExcludedFromIncome) + c.combatPay + c.graduateStudyPay
    + CENTS_PER_DOLLAR * (match ACTIVE_OLD_ALIMONY_RULE.chosen
                          case CountedUnderOldAgreements => c.alimonyUnderOldAgreement
                          case NotCompensation => 0)
    + CENTS_PER_DOLLAR * Clause_219_f_1_BusinessEarnings(c)
  }

  // ---------------------------------------------------------------------------
  // § 219(b)(3): contributions to a § 501(c)(18) plan (line 24f)
  // ---------------------------------------------------------------------------

  // § 219(b)(3): "the lesser of" $7,000 and "25 percent of the compensation (as defined in section
  // 415(c)(3))", the compensation "from the employer".
  function Clause_219_b_3_PlanDeduction(p: Person): Cents {
    Min(p.planContributions,
        Min(CENTS_PER_DOLLAR * PLAN_LIMIT_219b3A.value,
            RoundRatio(PLAN_RATE_219b3B.value * p.payFromPlanEmployer, PERCENT)))
  }

  function PlanDeductions(f: Facts): Cents {
    Clause_219_b_3_PlanDeduction(f.taxpayer)
    + (if f.spouse.OnTheReturn? then Clause_219_b_3_PlanDeduction(f.spouse.person) else 0)
  }

  // ---------------------------------------------------------------------------
  // § 219(g): the phase-out for a person with a plan at work
  // ---------------------------------------------------------------------------

  // § 219(g)(3)(A): adjusted gross income "after application of sections 86 and 469", and "without regard to
  // sections 85(c), 135, 137, 221, and 911 or the deduction allowable under this section". § 85(c) was for
  // 2020. Without § 911 the excluded income is in, the deductions that § 911(d)(6) denied are allowed, and
  // the housing deduction is gone. §§ 931 and 933 are not on the list.
  function Clause_219_g_3_A_Income(f: Facts): Dollars {
    var others := f.totalIncome - f.otherAdjustments
      + f.savingsBondInterestExcluded + f.adoptionBenefitsExcluded
      + f.foreignEarnedIncome.amount - f.foreignEarnedIncome.deductionsDenied + f.foreignHousingDeduction;
    match ACTIVE_IRA_INCOME_RULE.chosen
    case WithoutTheNamedSections => others - WholeDollars(Clause_62_d_2_EducatorDeduction(f, 0))
    case AdjustedGrossIncomePlusTheWorksheetLines => others - Line11(f) - WholeDollars(PlanDeductions(f))
  }

  datatype PhaseOut = NoPhaseOut | From(start: Dollars, range: Dollars)

  // § 219(g)(4): spouses who file separate returns and "live apart at all times" are not married here.
  predicate Clause_219_g_4_MarriedHere(f: Facts) {
    f.filingStatus == MFJ || (f.filingStatus == MFS && !f.livedApartAllYear)
  }

  // § 219(g)(1): "an individual or the individual's spouse is an active participant". (3)(B) has the start,
  // (2)(A)(ii) the range, and (7) both of them for a person whose spouse alone has a plan. (7)(A) replaces
  // only the amount of a joint return, so on a separate return the start stays at zero.
  function Clause_219_g_PhaseOutFor(f: Facts, active: bool, spouseActive: bool): PhaseOut {
    var likeAJointReturn := f.filingStatus == MFJ
      || (f.filingStatus == QSS && ACTIVE_SURVIVING_SPOUSE_RULE.chosen == AsOnAJointReturn);
    if !active && !(Clause_219_g_4_MarriedHere(f) && spouseActive) then NoPhaseOut
    else if f.filingStatus == MFS && !f.livedApartAllYear then From(0, RANGE_219g2A.value)
    else if !active then From(START_SPOUSE_ONLY_2025.value, RANGE_SPOUSE_ONLY_219g7B.value)
    else if likeAJointReturn then From(START_JOINT_2025.value, RANGE_JOINT_219g2A.value)
    else From(START_OTHER_2025.value, RANGE_219g2A.value)
  }

  // § 219(b)(5): the deductible amount.
  function Clause_219_b_5_DeductibleAmount(attained50: bool): Dollars {
    if attained50 then LIMIT_AT_50_2025.value else LIMIT_UNDER_50_2025.value
  }

  // § 219(g)(2): the limit less "the same ratio to such limitation" as the income over the start bears to the
  // range. (C) rounds the reduction "to the next lowest $10", and (B) keeps $200 "until complete phase-out".
  function Clause_219_g_2_ReducedLimit(limit: Dollars, income: Dollars, phaseOut: PhaseOut): Dollars
    requires phaseOut.From? ==> phaseOut.range > 0
  {
    match phaseOut
    case NoPhaseOut => limit
    case From(start, range) =>
      if income <= start then limit
      else if income - start >= range then 0
      else
        var step := STEP_219g2C.value;
        Max(FLOOR_219g2B.value, limit - FloorDiv(limit * (income - start), range * step) * step)
  }

  // ---------------------------------------------------------------------------
  // § 219(a), (b) and (c): the IRA deduction (line 20)
  // ---------------------------------------------------------------------------

  // § 219(c)(1)(B) and (2): on a joint return, the spouse with less compensation adds the other's, "reduced by"
  // the other's deduction, nondeductible contribution and Roth IRA contribution. All in one unit.
  function Clause_219_c_CompLimit(status: FilingStatus, own: int, others: int, othersDeduction: int, othersNondeductible: int, othersRoth: int): int {
    if status == MFJ && own < others
    then own + Pos(others - othersDeduction - othersNondeductible - othersRoth)
    else own
  }

  // § 219(b)(1): "the lesser of" the deductible amount, as (g) reduces it, and the compensation.
  function Clause_219_b_1_Maximum(limit: int, compensation: int): int {
    Min(limit, compensation)
  }

  // The most that a person can deduct for IRA contributions, when the compensation that counts is known.
  function MaximumForIras(f: Facts, p: Person, spouseActive: bool, compensation: Cents): Cents {
    var limit := Clause_219_g_2_ReducedLimit(
      Clause_219_b_5_DeductibleAmount(p.attained50), Clause_219_g_3_A_Income(f), Clause_219_g_PhaseOutFor(f, p.activeParticipant, spouseActive));
    Pos(Clause_219_b_1_Maximum(CENTS_PER_DOLLAR * limit, compensation)
        - (match ACTIVE_PLAN_CONTRIBUTIONS_RULE.chosen
           case TakenOffTheIraLimit => Clause_219_b_3_PlanDeduction(p)
           case IraLimitUnchanged => 0))
  }

  // § 219(f)(6): an excess contribution of an earlier year that is still in the IRA is treated as made this
  // year, up to the room under the limit. (B): "without regard to this paragraph".
  function Clause_219_f_6_EarlierExcess(p: Person, maximum: Cents, compensation: Cents): Cents {
    var limit := match ACTIVE_ROOM_LIMIT_RULE.chosen
      case LimitAfterThePhaseOut => maximum
      case LimitBeforeThePhaseOut => Clause_219_b_1_Maximum(CENTS_PER_DOLLAR * Clause_219_b_5_DeductibleAmount(p.attained50), compensation);
    var contributed := p.traditionalContributions
      + (match ACTIVE_ROTH_COUNTS_RULE.chosen
         case ToEveryIra => p.rothContributions
         case ToTraditionalIrasOnly => 0);
    Min(Pos(limit - contributed), Pos(p.earlierExcess - p.earlierExcessTakenOut))
  }

  // § 219(a): the "qualified retirement contributions", up to the maximum. § 408(o)(2)(B)(ii) and (C): not the
  // part that the person designates as nondeductible.
  function Clause_219_a_Deduction(f: Facts, p: Person, spouseActive: bool, compensation: Cents): Cents {
    var maximum := MaximumForIras(f, p, spouseActive, compensation);
    Min(maximum, p.traditionalContributions - p.designatedNondeductible + Clause_219_f_6_EarlierExcess(p, maximum, compensation))
  }

  // § 219(c) for the person `p`, whose spouse is on the same return.
  function Clause_219_c_JointCompensation(f: Facts, p: Person, spouse: Person): Cents {
    var own := Clause_219_f_1_Compensation(p.compensation);
    var others := Clause_219_f_1_Compensation(spouse.compensation);
    var theirLimits := CENTS_PER_DOLLAR * (Clause_219_b_5_DeductibleAmount(p.attained50) + Clause_219_b_5_DeductibleAmount(spouse.attained50));
    if ACTIVE_JOINT_COMPENSATION_RULE.chosen == BothTogetherForEachSpouse && own + others >= theirLimits then own + others
    else Clause_219_c_CompLimit(
      f.filingStatus, own, others,
      Clause_219_a_Deduction(f, spouse, p.activeParticipant, others), spouse.designatedNondeductible, spouse.rothContributions)
  }

  // § 219(f)(2): "computed separately for each individual". Line 20 has the total.
  function Clause_219_f_2_BothDeductions(f: Facts): Cents {
    match f.spouse
    case NotOnTheReturn(spouseActive) =>
      Clause_219_a_Deduction(f, f.taxpayer, spouseActive, Clause_219_f_1_Compensation(f.taxpayer.compensation))
    case OnTheReturn(spouse) =>
      Clause_219_a_Deduction(f, f.taxpayer, spouse.activeParticipant, Clause_219_c_JointCompensation(f, f.taxpayer, spouse))
      + Clause_219_a_Deduction(f, spouse, f.taxpayer.activeParticipant, Clause_219_c_JointCompensation(f, spouse, f.taxpayer))
  }

  function Line20(f: Facts): Dollars { WholeDollars(Clause_219_f_2_BothDeductions(f)) }

  function Line24f(f: Facts): Dollars { WholeDollars(PlanDeductions(f)) }

  // ---------------------------------------------------------------------------
  // § 221: student loan interest (line 21)
  // ---------------------------------------------------------------------------

  // § 221(c): none for a person whom "another taxpayer" has as a dependent; (e)(2): a married person "only if
  // the taxpayer and the taxpayer's spouse file a joint return". A head of household is not married (§ 7703).
  predicate Clause_221_c_e_2_CanDeduct(f: Facts) {
    f.filingStatus != MFS && !f.claimedAsDependent
  }

  // § 221(e)(1): the earnings of a tuition program come off "prior to the application of subsection (b)", and
  // (b)(1): "shall not exceed $2,500".
  function Clause_221_b_1_InterestUpToTheMaximum(f: Facts): Cents {
    if !Clause_221_c_e_2_CanDeduct(f) then 0
    else Min(f.studentLoanInterest - f.interestPaidFromTuitionProgram, CENTS_PER_DOLLAR * MAXIMUM_221b1.value)
  }

  // How much a section that excludes income changes adjusted gross income, when it is taken away.
  function WithoutTheSection(e: Excluded): Dollars {
    match ACTIVE_LOAN_INCOME_RULE.chosen
    case WithoutThoseSections => e.amount - e.deductionsDenied
    case IncreasedByTheAmountsExcluded => e.amount
  }

  // § 221(b)(2)(C): adjusted gross income "without regard to this section and sections 85(c) 911, 931, and
  // 933", and "after application of sections 86, 135, 137, 219, and 469".
  function Clause_221_b_2_C_Income(f: Facts): Dollars {
    f.totalIncome - Line11(f) - f.otherAdjustments - Line20(f) - Line24f(f)
    + WithoutTheSection(f.foreignEarnedIncome) + WithoutTheSection(f.samoaIncome) + WithoutTheSection(f.puertoRicoIncome)
    + (match ACTIVE_LOAN_INCOME_RULE.chosen
       case WithoutThoseSections => f.foreignHousingDeduction
       case IncreasedByTheAmountsExcluded => 0)
  }

  // § 221(b)(2)(B) with (f): the start and the range. A surviving spouse files no joint return.
  function Clause_221_b_2_B_Start(joint: bool): Dollars {
    if joint then LOAN_START_JOINT_2025.value else LOAN_START_OTHER_2025.value
  }
  function Clause_221_b_2_B_Range(joint: bool): Dollars {
    if joint then RANGE_JOINT_221b2B.value else RANGE_OTHER_221b2B.value
  }

  // § 221(b)(2)(A) and (B): "reduced (but not below zero)" by "the same ratio" as the income over the start
  // bears to the range. In whole dollars, rounded once.
  function Clause_221_b_2_AfterReduction(interest: Cents, income: Dollars, joint: bool, reading: LoanRatio): Dollars
  {
    var range := Clause_221_b_2_B_Range(joint);
    var over := Min(range, Pos(income - Clause_221_b_2_B_Start(joint)));
    match reading
    case ExactRatio => RoundRatio(interest * (range - over), range * CENTS_PER_DOLLAR)
    case ThreePlaces => RoundRatio(interest * (THREE_PLACES - RoundRatio(over * THREE_PLACES, range)), THREE_PLACES * CENTS_PER_DOLLAR)
  }

  // § 221(a).
  function Clause_221_a_Deduction(f: Facts): Dollars {
    Clause_221_b_2_AfterReduction(
      Clause_221_b_1_InterestUpToTheMaximum(f), Clause_221_b_2_C_Income(f), f.filingStatus == MFJ, ACTIVE_LOAN_RATIO_RULE.chosen)
  }

  // ---------------------------------------------------------------------------
  // The check
  // ---------------------------------------------------------------------------

  function Differs(clause: string, reason: string, expected: Dollars, line: Line): seq<ClauseViolation> {
    if line.NotFigured? || line.dollars == expected then []
    else [ClauseViolation("IRC_062", clause, reason, expected, line.dollars)]
  }

  // On facts that are not valid the amounts mean nothing: the check says so, and does not pass.
  function Check_IRC_062(f: Facts, r: ReturnSnapshot): seq<ClauseViolation> {
    if !Clause_62_219_221_YearOfTheseAmounts(f.taxYear) then
      [ClauseViolation("IRC_062", "year", "This module has the amounts of one year only", TAX_YEAR, f.taxYear)]
    else if !ValidFacts(f) then
      [ClauseViolation("IRC_062", "facts", "The facts are not valid", 1, 0)]
    else
      Differs("Schedule 1 line 11", "62(a)(2)(D) and (d)(2): educator expenses", Line11(f), r.line11)
      + Differs("Schedule 1 line 20", "219(a): the IRA deduction", Line20(f), r.line20)
      + Differs("Schedule 1 line 21", "221(a): student loan interest", Clause_221_a_Deduction(f), r.line21)
      + Differs("Schedule 1 line 24f", "219(b)(3): section 501(c)(18) plans", Line24f(f), r.line24f)
  }

  // ---------------------------------------------------------------------------
  // Which subdivisions the module covers
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<ClauseCitation> {
    [
      ClauseCitation("Clause_62_219_221_YearOfTheseAmounts", [IrsSourceIds.USC_s62__d_3, IrsSourceIds.USC_s219__b_5_C, IrsSourceIds.USC_s219__b_cont, IrsSourceIds.USC_s219__g_8, IrsSourceIds.USC_s221__f]),
      ClauseCitation("Clause_62_a_2_D_OneEducator", [IrsSourceIds.USC_s62__a_2_D, IrsSourceIds.USC_s62__d_3, IrsSourceIds.CORPUS_irs_1040_inst_2025__adjustments_to__b01]),
      ClauseCitation("Clause_62_d_2_EducatorDeduction", [IrsSourceIds.USC_s62__d_2, IrsSourceIds.CORPUS_irs_1040_inst_2025__adjustments_to__b02]),
      ClauseCitation("Clause_219_f_1_BusinessEarnings", [IrsSourceIds.USC_s219__f_1, IrsSourceIds.USC_s401__c_2_A_v, IrsSourceIds.USC_s401__c_2_A_vi, IrsSourceIds.CORPUS_irs_pub_590a_2025__what_is_compensation__b03, IrsSourceIds.CORPUS_irs_pub_560_2025__definitions_you_need_to__b09]),
      ClauseCitation("Clause_219_f_1_Compensation", [IrsSourceIds.USC_s219__f_1, IrsSourceIds.USC_s219__f_5, IrsSourceIds.USC_s219__f_7, IrsSourceIds.CFR_s1_408a_3__qa4, IrsSourceIds.CORPUS_irs_pub_590a_2025__what_is_compensation__b01, IrsSourceIds.CORPUS_irs_pub_590a_2025__what_isn_t_compensation__b01, IrsSourceIds.CORPUS_irs_1040_inst_2025__use_the_ira_deduction_worksheet_to__b02]),
      ClauseCitation("Clause_219_b_3_PlanDeduction", [IrsSourceIds.USC_s219__b_3, IrsSourceIds.USC_s219__e, IrsSourceIds.CORPUS_irs_pub_525_2025__elective_deferrals__b05, IrsSourceIds.CORPUS_irs_pub_525_2025__elective_deferrals__b09, IrsSourceIds.CORPUS_irs_1040_inst_2025__line_24f__b01]),
      ClauseCitation("Clause_219_g_3_A_Income", [IrsSourceIds.USC_s219__g_3, IrsSourceIds.USC_s911__c_4_A, IrsSourceIds.USC_s911__d_6, IrsSourceIds.CORPUS_irs_pub_590a_2025__nondeductible_contributions__b03, IrsSourceIds.CORPUS_irs_pub_590a_2025__nondeductible_contributions__b04, IrsSourceIds.CORPUS_irs_1040_inst_2025__your_ira_spouse_s_ira__b02]),
      ClauseCitation("Clause_219_g_4_MarriedHere", [IrsSourceIds.USC_s219__g_4]),
      ClauseCitation("Clause_219_g_PhaseOutFor", [IrsSourceIds.USC_s219__g_1, IrsSourceIds.USC_s219__g_2, IrsSourceIds.USC_s219__g_3, IrsSourceIds.USC_s219__g_7, IrsSourceIds.USC_s219__g_8, IrsSourceIds.CORPUS_irs_pub_590a_2025__deduction_phaseout__b04, IrsSourceIds.CORPUS_irs_pub_590a_2025__deduction_phaseout__b05]),
      ClauseCitation("Clause_219_b_5_DeductibleAmount", [IrsSourceIds.USC_s219__b_5, IrsSourceIds.USC_s219__b_5_A, IrsSourceIds.USC_s219__b_5_B, IrsSourceIds.USC_s219__b_5_C, IrsSourceIds.CORPUS_irs_1040_inst_2025__your_ira_spouse_s_ira__b01]),
      ClauseCitation("Clause_219_g_2_ReducedLimit", [IrsSourceIds.USC_s219__g_1, IrsSourceIds.USC_s219__g_2, IrsSourceIds.CORPUS_irs_1040_inst_2025__your_ira_spouse_s_ira__b03, IrsSourceIds.CORPUS_irs_1040_inst_2025__ira_deduction_worksheet_continued__b01]),
      ClauseCitation("Clause_219_c_CompLimit", [IrsSourceIds.USC_s219__c_1, IrsSourceIds.USC_s219__c_2, IrsSourceIds.CORPUS_irs_pub_590a_2025__kay_bailey_hutchison_spousal_ira__b01, IrsSourceIds.CORPUS_irs_pub_590a_2025__keep_for_your_records__b03]),
      ClauseCitation("Clause_219_b_1_Maximum", [IrsSourceIds.USC_s219__b_1]),
      ClauseCitation("Clause_219_f_6_EarlierExcess", [IrsSourceIds.USC_s219__f_6_A, IrsSourceIds.USC_s219__f_6_B, IrsSourceIds.USC_s408a__a, IrsSourceIds.CORPUS_irs_pub_590a_2025__deducting_an_excess_contribution_in_a_later__b01, IrsSourceIds.CORPUS_irs_pub_590a_2025__omb_no_1545_0074__b06, IrsSourceIds.CORPUS_irs_5329_inst_2025__line_10__b01]),
      ClauseCitation("Clause_219_a_Deduction", [IrsSourceIds.USC_s219__a, IrsSourceIds.USC_s219__e, IrsSourceIds.USC_s219__f_8, IrsSourceIds.USC_s408__o_2_B, IrsSourceIds.USC_s408__o_2_C, IrsSourceIds.USC_s408a__c_1, IrsSourceIds.CORPUS_irs_1040_inst_2025__ira_deduction_worksheet_continued__b03]),
      ClauseCitation("Clause_219_c_JointCompensation", [IrsSourceIds.USC_s219__c_1, IrsSourceIds.USC_s219__c_2, IrsSourceIds.CORPUS_irs_pub_590a_2025__kay_bailey_hutchison_spousal_ira__b02]),
      ClauseCitation("Clause_219_f_2_BothDeductions", [IrsSourceIds.USC_s62__a_7, IrsSourceIds.USC_s219__f_2]),
      ClauseCitation("Clause_221_c_e_2_CanDeduct", [IrsSourceIds.USC_s221__c, IrsSourceIds.USC_s221__e, IrsSourceIds.CORPUS_irs_1040_inst_2025__line_21__b01]),
      ClauseCitation("Clause_221_b_1_InterestUpToTheMaximum", [IrsSourceIds.USC_s221__b, IrsSourceIds.USC_s221__e, IrsSourceIds.CORPUS_irs_1040_inst_2025__line_24e__b01]),
      ClauseCitation("Clause_221_b_2_C_Income", [IrsSourceIds.USC_s221__b, IrsSourceIds.CFR_s1_221_1__d_2, IrsSourceIds.CORPUS_irs_pub_970_2025__student_loan_interest_deduction_worksheet__b01, IrsSourceIds.CORPUS_irs_pub_970_2025__student_loan_interest_deduction_worksheet__b02]),
      ClauseCitation("Clause_221_b_2_B_Start", [IrsSourceIds.USC_s221__b, IrsSourceIds.USC_s221__f, IrsSourceIds.CORPUS_irs_1040_inst_2025__line_24e__b02]),
      ClauseCitation("Clause_221_b_2_B_Range", [IrsSourceIds.USC_s221__b]),
      ClauseCitation("Clause_221_b_2_AfterReduction", [IrsSourceIds.USC_s221__b, IrsSourceIds.CORPUS_irs_1040_inst_2025__line_24e__b02]),
      ClauseCitation("Clause_221_a_Deduction", [IrsSourceIds.USC_s62__a_17, IrsSourceIds.USC_s221__a])
    ]
  }

  function Coverage(): ModuleCoverage {
    ModuleCoverage(
      moduleName := "IRC_062_Adjustments",
      coveredSections := [IrsSourceIds.SEC_USC_s62, IrsSourceIds.SEC_USC_s219, IrsSourceIds.SEC_USC_s221],
      clauseCitations := ClauseCitations(),
      outOfScope := OutOfScopeSubdivisions()
    )
  }

  // The first two are parts of a subdivision that the module covers in its other parts.
  function OutOfScopeSubdivisions(): seq<OutOfScopeBlock> {
    [
      OutOfScopeBlock(IrsSourceIds.USC_s221__e, "Only two parts. (1), other deductions and section 127: no deduction for interest that another provision deducts or that an employer paid tax-free. The engine asks no question about either, so neither the module nor the engine covers them. (3): marital status under section 7703 is in the filing status."),
      OutOfScopeBlock(IrsSourceIds.USC_s219__e, "Only the words paid in cash and by or on behalf of an individual. The engine asks for the contributions that count."),
      OutOfScopeBlock(IrsSourceIds.USC_s62__a, "The definition of adjusted gross income, the sum of all these deductions. The module checks three of them, not Schedule 1 line 26 or Form 1040 line 11a."),
      OutOfScopeBlock(IrsSourceIds.USC_s62__a_1, "Trade or business deductions. The engine takes them on Schedules C and F and on lines 15 to 17. They are inputs here."),
      OutOfScopeBlock(IrsSourceIds.USC_s62__a_2_A, "Reimbursed expenses of an employee. They are not in Form W-2 box 1, so they never reach the return."),
      OutOfScopeBlock(IrsSourceIds.USC_s62__a_2_B, "Expenses of performing artists, Form 2106 and line 12. The engine computes them. They are an input here."),
      OutOfScopeBlock(IrsSourceIds.USC_s62__a_2_C, "Expenses of fee-basis officials, Form 2106 and line 12. The engine computes them. They are an input here."),
      OutOfScopeBlock(IrsSourceIds.USC_s62__a_2_E, "Travel of reservists, Form 2106 and line 12. The engine computes it. It is an input here."),
      OutOfScopeBlock(IrsSourceIds.USC_s62__a_3, "Losses from the sale of property, Schedule D. They are in total income, an input here."),
      OutOfScopeBlock(IrsSourceIds.USC_s62__a_4, "Deductions for rents and royalties, Schedule E. They are in total income, an input here."),
      OutOfScopeBlock(IrsSourceIds.USC_s62__a_5, "Depreciation and depletion of a life tenant or an income beneficiary, Schedule E. They are in total income, an input here."),
      OutOfScopeBlock(IrsSourceIds.USC_s62__a_6, "Plans of self-employed persons, line 16. The engine takes the amount as an answer. It is an input here."),
      OutOfScopeBlock(IrsSourceIds.USC_s62__a_8, "Repealed. It has no rule for 2025."),
      OutOfScopeBlock(IrsSourceIds.USC_s62__a_9, "The penalty on early withdrawal of savings, line 18. The engine adds Forms 1099-INT box 2. It is an input here."),
      OutOfScopeBlock(IrsSourceIds.USC_s62__a_10, "Alimony paid, line 19a. The library shows it as repealed; it still applies to agreements made before 2019. The engine computes the line. It is an input here."),
      OutOfScopeBlock(IrsSourceIds.USC_s62__a_11, "Reforestation expenses, line 24d. The engine takes the amount as an answer. It is an input here."),
      OutOfScopeBlock(IrsSourceIds.USC_s62__a_12, "Repayment of supplemental unemployment benefits, line 24e. The engine takes the amount as an answer. It is an input here."),
      OutOfScopeBlock(IrsSourceIds.USC_s62__a_13, "Jury duty pay given to the employer, line 24a. The engine takes the amount as an answer. It is an input here."),
      OutOfScopeBlock(IrsSourceIds.USC_s62__a_14, "Repealed. It has no rule for 2025."),
      OutOfScopeBlock(IrsSourceIds.USC_s62__a_15, "Moving expenses of the Armed Forces, Form 3903 and line 14. The engine computes them. They are an input here."),
      OutOfScopeBlock(IrsSourceIds.USC_s62__a_16, "Archer MSAs, Form 8853 and line 23. The engine computes the line. It is an input here."),
      OutOfScopeBlock(IrsSourceIds.USC_s62__a_18, "Repealed. It has no rule for 2025."),
      OutOfScopeBlock(IrsSourceIds.USC_s62__a_19, "Health savings accounts, Form 8889 and line 13. The engine computes the line. It is an input here."),
      OutOfScopeBlock(IrsSourceIds.USC_s62__a_20, "Attorney fees in discrimination suits, line 24h. The engine takes the amount as an answer. It is an input here."),
      OutOfScopeBlock(IrsSourceIds.USC_s62__a_21, "Attorney fees of whistleblowers, line 24i. The engine takes the amount as an answer. It is an input here."),
      OutOfScopeBlock(IrsSourceIds.USC_s62__a_cont, "The same item is deducted once, and the section 199A deduction is not one of these. It limits the whole list, which this module does not add up."),
      OutOfScopeBlock(IrsSourceIds.USC_s62__b_1, "Defines a performing artist, for (a)(2)(B) only."),
      OutOfScopeBlock(IrsSourceIds.USC_s62__b_2, "Leaves out small employers of a performing artist, for (a)(2)(B) only."),
      OutOfScopeBlock(IrsSourceIds.USC_s62__b_3, "Joint return and marital status of a performing artist, for (a)(2)(B) only."),
      OutOfScopeBlock(IrsSourceIds.USC_s62__c, "Which reimbursement arrangements count, for (a)(2)(A) only."),
      OutOfScopeBlock(IrsSourceIds.USC_s62__d_1, "Defines an eligible educator: a kindergarten to grade 12 teacher, instructor, counselor, principal or aide, for 900 hours. The engine records the expenses only for a person who meets it."),
      OutOfScopeBlock(IrsSourceIds.USC_s62__e, "Part of the list of unlawful discrimination, for the attorney fees of (a)(20) only."),
      OutOfScopeBlock(IrsSourceIds.USC_s62__e_1, "Part of the list of unlawful discrimination, for the attorney fees of (a)(20) only."),
      OutOfScopeBlock(IrsSourceIds.USC_s62__e_2, "Part of the list of unlawful discrimination, for the attorney fees of (a)(20) only."),
      OutOfScopeBlock(IrsSourceIds.USC_s62__e_3, "Part of the list of unlawful discrimination, for the attorney fees of (a)(20) only."),
      OutOfScopeBlock(IrsSourceIds.USC_s62__e_4, "Part of the list of unlawful discrimination, for the attorney fees of (a)(20) only."),
      OutOfScopeBlock(IrsSourceIds.USC_s62__e_5, "Part of the list of unlawful discrimination, for the attorney fees of (a)(20) only."),
      OutOfScopeBlock(IrsSourceIds.USC_s62__e_6, "Part of the list of unlawful discrimination, for the attorney fees of (a)(20) only."),
      OutOfScopeBlock(IrsSourceIds.USC_s62__e_7, "Part of the list of unlawful discrimination, for the attorney fees of (a)(20) only."),
      OutOfScopeBlock(IrsSourceIds.USC_s62__e_8, "Part of the list of unlawful discrimination, for the attorney fees of (a)(20) only."),
      OutOfScopeBlock(IrsSourceIds.USC_s62__e_9, "Part of the list of unlawful discrimination, for the attorney fees of (a)(20) only."),
      OutOfScopeBlock(IrsSourceIds.USC_s62__e_10, "Part of the list of unlawful discrimination, for the attorney fees of (a)(20) only."),
      OutOfScopeBlock(IrsSourceIds.USC_s62__e_11, "Part of the list of unlawful discrimination, for the attorney fees of (a)(20) only."),
      OutOfScopeBlock(IrsSourceIds.USC_s62__e_12, "Part of the list of unlawful discrimination, for the attorney fees of (a)(20) only."),
      OutOfScopeBlock(IrsSourceIds.USC_s62__e_13, "Part of the list of unlawful discrimination, for the attorney fees of (a)(20) only."),
      OutOfScopeBlock(IrsSourceIds.USC_s62__e_14, "Part of the list of unlawful discrimination, for the attorney fees of (a)(20) only."),
      OutOfScopeBlock(IrsSourceIds.USC_s62__e_15, "Part of the list of unlawful discrimination, for the attorney fees of (a)(20) only."),
      OutOfScopeBlock(IrsSourceIds.USC_s62__e_16, "Part of the list of unlawful discrimination, for the attorney fees of (a)(20) only."),
      OutOfScopeBlock(IrsSourceIds.USC_s62__e_17, "Part of the list of unlawful discrimination, for the attorney fees of (a)(20) only."),
      OutOfScopeBlock(IrsSourceIds.USC_s62__e_18, "Part of the list of unlawful discrimination, for the attorney fees of (a)(20) only."),
      OutOfScopeBlock(IrsSourceIds.USC_s219__b_2, "Employer contributions to a simplified employee pension. Section 219 does not apply to them. The deduction of a self-employed person is on line 16, an input here."),
      OutOfScopeBlock(IrsSourceIds.USC_s219__b_4, "Contributions to a SIMPLE account. Section 219 does not apply to them. The deduction of a self-employed person is on line 16, an input here."),
      OutOfScopeBlock(IrsSourceIds.USC_s219__d, "No deduction for a rollover, for the insurance part of an endowment contract, or for an inherited IRA. The engine keeps rollovers in another answer, and asks no question about the other two."),
      OutOfScopeBlock(IrsSourceIds.USC_s219__f_3, "A contribution by the due date of the return counts for the year. The engine asks for the contributions for 2025."),
      OutOfScopeBlock(IrsSourceIds.USC_s219__f_4, "Repealed. It has no rule for 2025."),
      OutOfScopeBlock(IrsSourceIds.USC_s219__f_6_C, "Lowers the deduction of (6)(A) when an excess was deducted in a year that is closed. The engine asks no question about it, and Worksheet 1-6 of Pub. 590-A figures it. Neither the module nor the engine covers it."),
      OutOfScopeBlock(IrsSourceIds.USC_s219__g_5, "Defines an active participant. The engine takes the answer from Form W-2 box 13, which the employer checks for each of these plans, and from a deduction on line 16."),
      OutOfScopeBlock(IrsSourceIds.USC_s219__g_6, "Leaves out some reservists and volunteer firefighters. Form W-2 box 13 holds the result; the engine asks no question."),
      OutOfScopeBlock(IrsSourceIds.USC_s221__d, "The heading of the definitions."),
      OutOfScopeBlock(IrsSourceIds.USC_s221__d_1, "Defines a qualified education loan. The engine records Form 1098-E only for such a loan."),
      OutOfScopeBlock(IrsSourceIds.USC_s221__d_2, "Defines the expenses that the loan paid. The engine records Form 1098-E only for a loan that meets it."),
      OutOfScopeBlock(IrsSourceIds.USC_s221__d_3, "Defines an eligible student. The engine records Form 1098-E only for a loan that meets it."),
      OutOfScopeBlock(IrsSourceIds.USC_s221__d_4, "Defines a dependent for whom the loan paid. The engine records Form 1098-E only for a loan that meets it.")
    ]
  }

  // ---------------------------------------------------------------------------
  // What follows from the rules
  // ---------------------------------------------------------------------------

  // Each printed amount is the base amount with an increase that its rounding rule can give.
  lemma PublishedAmountsFollowTheRules()
    ensures EDUCATOR_AMOUNT_2025.value >= EDUCATOR_AMOUNT_62a2D.value
         && (EDUCATOR_AMOUNT_2025.value - EDUCATOR_AMOUNT_62a2D.value) % EDUCATOR_ROUNDING_62d3.value == 0
    ensures LIMIT_UNDER_50_2025.value >= DEDUCTIBLE_AMOUNT_219b5A.value
         && LIMIT_UNDER_50_2025.value % DEDUCTIBLE_ROUNDING_219b5C.value == 0
    ensures LIMIT_AT_50_2025.value - LIMIT_UNDER_50_2025.value == CATCH_UP_219b5B.value
         && CATCH_UP_219b5B.value % CATCH_UP_ROUNDING_219b.value == 0
    ensures START_JOINT_2025.value >= START_JOINT_219g3B.value
         && (START_JOINT_2025.value - START_JOINT_219g3B.value) % START_ROUNDING_219g8.value == 0
    ensures START_OTHER_2025.value >= START_OTHER_219g3B.value
         && (START_OTHER_2025.value - START_OTHER_219g3B.value) % START_ROUNDING_219g8.value == 0
    ensures START_SPOUSE_ONLY_2025.value >= START_SPOUSE_ONLY_219g7A.value
         && (START_SPOUSE_ONLY_2025.value - START_SPOUSE_ONLY_219g7A.value) % START_ROUNDING_219g8.value == 0
    ensures LOAN_START_OTHER_2025.value >= START_OTHER_221b2B.value
         && LOAN_START_OTHER_2025.value % START_ROUNDING_221f.value == 0
    ensures LOAN_START_JOINT_2025.value >= START_JOINT_221b2B.value
         && LOAN_START_JOINT_2025.value % START_ROUNDING_221f.value == 0
  {}

  lemma ThisYearIsCovered()
    ensures forall year :: Clause_62_219_221_YearOfTheseAmounts(year) <==> year == TAX_YEAR
  {}

  // Pub. 590-A, Worksheet 1-2, Example 2: a spouse without a plan, $238,500 of income: $5,250. (Example 1
  // prints $6,825 for $126,500. Its own line 4 rounds that up to $6,830, and so does the statute.)
  lemma PublishedIraExample()
    ensures Clause_219_g_2_ReducedLimit(LIMIT_UNDER_50_2025.value, EXAMPLE_IRA_INCOME.value,
              From(START_SPOUSE_ONLY_2025.value, RANGE_SPOUSE_ONLY_219g7B.value)) == EXAMPLE_IRA_LIMIT.value
  {}

  // Pub. 590-A, Filing Status, the example: both are 53. With $3,800 of the one and $48,000 of the other, and
  // $8,000 deducted by the other, each can have $8,000 on a joint return, and $3,800 on a separate one.
  lemma PublishedSpouseExample()
    ensures Clause_219_b_1_Maximum(LIMIT_AT_50_2025.value,
              Clause_219_c_CompLimit(MFJ, EXAMPLE_LOW_PAY.value, EXAMPLE_HIGH_PAY.value, LIMIT_AT_50_2025.value, 0, 0)) == LIMIT_AT_50_2025.value
    ensures Clause_219_b_1_Maximum(LIMIT_AT_50_2025.value,
              Clause_219_c_CompLimit(MFS, EXAMPLE_LOW_PAY.value, EXAMPLE_HIGH_PAY.value, LIMIT_AT_50_2025.value, 0, 0)) == EXAMPLE_LOW_PAY.value
  {}

  // Pub. 970, chapter 4, Example 1: $800 of interest and $185,000 on a joint return: $400, by both readings.
  lemma PublishedLoanExample()
    ensures forall reading ::
      Clause_221_b_2_AfterReduction(CENTS_PER_DOLLAR * EXAMPLE_LOAN_INTEREST.value, EXAMPLE_LOAN_INCOME.value, true, reading) == EXAMPLE_LOAN_DEDUCTION.value
  {
    assert Clause_221_b_2_AfterReduction(CENTS_PER_DOLLAR * EXAMPLE_LOAN_INTEREST.value, EXAMPLE_LOAN_INCOME.value, true, ExactRatio) == EXAMPLE_LOAN_DEDUCTION.value;
    assert Clause_221_b_2_AfterReduction(CENTS_PER_DOLLAR * EXAMPLE_LOAN_INTEREST.value, EXAMPLE_LOAN_INCOME.value, true, ThreePlaces) == EXAMPLE_LOAN_DEDUCTION.value;
  }

  // § 219(g)(2)(C) rounds the reduction down, and line 7 of the worksheet rounds the limit up. For a limit that
  // is a multiple of $10, as both limits are, that is one amount. (408AC3-TEN-DOLLAR-ROUNDING: a Roth IRA's
  // maximum can be an odd amount of compensation, so there the two differ.)
  lemma RoundingTheReductionDownRoundsTheLimitUp(limit: Dollars, over: Dollars, range: Dollars)
    requires limit >= 0 && limit % STEP_219g2C.value == 0
    requires 0 < over < range
    ensures limit * (range - over) >= 0
    ensures limit - FloorDiv(limit * over, range * STEP_219g2C.value) * STEP_219g2C.value
         == CeilDiv(limit * (range - over), range * STEP_219g2C.value) * STEP_219g2C.value
  {
    var step := STEP_219g2C.value;
    var d := range * step;
    var k := limit / step;
    var numR := limit * over;
    var numA := limit * (range - over);
    calc {
      numR + numA;
      == limit * range;
      == (k * step) * range;
      == k * d;
    }
    var qR := numR / d;
    var rR := numR % d;
    var x := numA + d - 1;
    var qA := x / d;
    var rA := x % d;
    assert qR * d + rR == numR && 0 <= rR < d;
    assert qA * d + rA == x && 0 <= rA < d;
    var diff := qA - (k - qR);
    calc {
      diff * d;
      == qA * d - k * d + qR * d;
      == d - 1 - rR - rA;
    }
    if diff >= 1 { assert (diff - 1) * d >= 0; }
    if diff <= -1 { assert (-1 - diff) * d >= 0; }
    assert diff == 0;
  }

  // § 219(g)(1) and (2)(B): the income never lifts the limit, and leaves $200 of it until the range is over.
  lemma ReducedLimitStaysInItsRange(attained50: bool, income: Dollars, start: Dollars, range: Dollars)
    requires range > 0
    ensures var limit := Clause_219_b_5_DeductibleAmount(attained50);
      var reduced := Clause_219_g_2_ReducedLimit(limit, income, From(start, range));
      && 0 <= reduced <= limit
      && (income - start >= range ==> reduced == 0)
      && (income - start < range ==> reduced >= FLOOR_219g2B.value)
  {
    var limit := Clause_219_b_5_DeductibleAmount(attained50);
    if start < income < start + range {
      assert limit * (income - start) >= 0;
      assert FloorDiv(limit * (income - start), range * STEP_219g2C.value) >= 0;
    }
  }

  lemma DeductionWithinTheMaximum(f: Facts, p: Person, spouseActive: bool, compensation: Cents)
    requires ValidPerson(p) && compensation >= 0
    ensures 0 <= Clause_219_a_Deduction(f, p, spouseActive, compensation) <= compensation
    ensures Clause_219_a_Deduction(f, p, spouseActive, compensation) <= CENTS_PER_DOLLAR * Clause_219_b_5_DeductibleAmount(p.attained50)
  {
    var phaseOut := Clause_219_g_PhaseOutFor(f, p.activeParticipant, spouseActive);
    if phaseOut.From? {
      ReducedLimitStaysInItsRange(p.attained50, Clause_219_g_3_A_Income(f), phaseOut.start, phaseOut.range);
    }
    RoundRatioNonNeg(PLAN_RATE_219b3B.value * p.payFromPlanEmployer, PERCENT);
  }

  // § 219(b)(1)(B) and (c)(1)(B): together, a couple never deducts more than the compensation of both.
  lemma DeductionsNeverPassTheCouplesCompensation(f: Facts)
    requires ValidFacts(f) && f.spouse.OnTheReturn?
    requires ACTIVE_JOINT_COMPENSATION_RULE.chosen == EachSpousesOwnLimit
    ensures 0 <= Clause_219_f_2_BothDeductions(f)
         <= Clause_219_f_1_Compensation(f.taxpayer.compensation) + Clause_219_f_1_Compensation(f.spouse.person.compensation)
  {
    var (one, two) := (f.taxpayer, f.spouse.person);
    DeductionWithinTheMaximum(f, one, two.activeParticipant, Clause_219_f_1_Compensation(one.compensation));
    DeductionWithinTheMaximum(f, two, one.activeParticipant, Clause_219_f_1_Compensation(two.compensation));
    DeductionWithinTheMaximum(f, one, two.activeParticipant, Clause_219_c_JointCompensation(f, one, two));
    DeductionWithinTheMaximum(f, two, one.activeParticipant, Clause_219_c_JointCompensation(f, two, one));
  }

  // § 219(b)(1) and (3): the two kinds of contributions together stay under the dollar limit, except that the
  // plan contributions alone have the limit of (b)(3).
  lemma PlanContributionsUseUpTheLimit(f: Facts, p: Person, spouseActive: bool, compensation: Cents)
    requires ValidPerson(p) && compensation >= 0
    requires ACTIVE_PLAN_CONTRIBUTIONS_RULE.chosen == TakenOffTheIraLimit
    ensures Clause_219_a_Deduction(f, p, spouseActive, compensation) + Clause_219_b_3_PlanDeduction(p)
         <= Max(CENTS_PER_DOLLAR * Clause_219_b_5_DeductibleAmount(p.attained50), Clause_219_b_3_PlanDeduction(p))
  {
    var phaseOut := Clause_219_g_PhaseOutFor(f, p.activeParticipant, spouseActive);
    if phaseOut.From? {
      ReducedLimitStaysInItsRange(p.attained50, Clause_219_g_3_A_Income(f), phaseOut.start, phaseOut.range);
    }
  }

  // Where 219C-WORKSHEET-LINE-10 matters: line 10 takes the compensation of both only when it is at least their
  // two limits, and then a spouse under 50, or a couple of one age group, loses nothing by the statute.
  lemma WorksheetLine10DiffersOnlyForTheSpouseOver50(own: Cents, others: Cents, own50: bool, others50: bool)
    requires own >= others >= 0
    requires own + others >= CENTS_PER_DOLLAR * (Clause_219_b_5_DeductibleAmount(own50) + Clause_219_b_5_DeductibleAmount(others50))
    requires !own50 || others50
    ensures own >= CENTS_PER_DOLLAR * Clause_219_b_5_DeductibleAmount(own50)
  {}

  lemma NotNegative(a: int, b: int)
    requires a >= 0 && b >= 0
    ensures a * b >= 0
  {}

  // § 221(b): from the maximum down to nothing, and nothing when the income reaches the end of the range.
  lemma LoanInterestStaysInItsRange(interest: Cents, income: Dollars, joint: bool)
    requires 0 <= interest <= CENTS_PER_DOLLAR * MAXIMUM_221b1.value
    ensures 0 <= Clause_221_b_2_AfterReduction(interest, income, joint, ExactRatio) <= MAXIMUM_221b1.value
    ensures income >= Clause_221_b_2_B_Start(joint) + Clause_221_b_2_B_Range(joint)
      ==> Clause_221_b_2_AfterReduction(interest, income, joint, ExactRatio) == 0
  {
    var range := Clause_221_b_2_B_Range(joint);
    var over := Min(range, Pos(income - Clause_221_b_2_B_Start(joint)));
    NotNegative(interest, range - over);
    RoundRatioNonNeg(interest * (range - over), range * CENTS_PER_DOLLAR);
    var most := CENTS_PER_DOLLAR * MAXIMUM_221b1.value;
    assert interest * (range - over) <= most * range by {
      NotNegative(interest, over);
      NotNegative(most - interest, range);
    }
    RoundRatioMonotone(interest * (range - over), most * range, range * CENTS_PER_DOLLAR);
  }

  // § 62(d)(2): the couple never deducts more than the expenses over the excluded interest.
  lemma EducatorDeductionStaysUnderTheExpenses(f: Facts, excluded: Dollars)
    requires f.spouse.OnTheReturn? && excluded >= 0
    requires f.taxpayer.educatorExpenses >= 0 && f.spouse.person.educatorExpenses >= 0
    requires ACTIVE_JOINT_EXCLUSION_RULE.chosen == OffTheCouplesExpenses
    ensures Clause_62_d_2_EducatorDeduction(f, excluded)
         <= Pos(f.taxpayer.educatorExpenses + f.spouse.person.educatorExpenses - CENTS_PER_DOLLAR * excluded)
  {}
}
