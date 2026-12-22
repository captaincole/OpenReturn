/*
 * IRC §§ 38 and 39: the general business credit of an individual (Form 3800, 2025).
 *
 * Section 38 puts each credit in one of three classes. Sections 38 and 39 "shall be applied
 * separately" to the empowerment zone credit (§ 38(c)(2)(A)(i)) and to the specified credits
 * (§ 38(c)(4)(A)(i)). So each class has its own limit, its own carryforwards and its own order of
 * use. A credit of one class never uses the limit of another class.
 *
 * What this module does not cover:
 *   - Corporations, estates and trusts. An estate's $25,000 is reduced (§ 38(c)(6)(D)) and a
 *     corporation has other limits (§ 38(c)(6)(E)). The module is for Form 1040 only.
 *   - The elective payment (§ 6417, Form 3800 Part III columns (h) and (j)). The engine reports a gap.
 *   - A year that is not the calendar year. The dates of § 38(c)(4)(B) are read by the credit's tax year.
 *   - Which taxes are "regular tax liability" (§ 26(b)). No module covers it. The amount is an input.
 *   - Credits that § 38(b) no longer lists (most of Form 3800 Part IV line 2, and lines 1zz, 4y, 4z).
 *     The engine does figure these carryforwards.
 *   - A research credit carryover. It shares the § 41(g) limit. The engine reports a gap.
 *   - A payroll tax credit election on a passive research credit (§§ 41(h) and 469). No text says how Form
 *     8582-CR treats the elected portion. `ValidFacts` refuses such a credit. The engine does figure it.
 *   - What the taxpayer has left of a passive credit: the part that § 469 disallows, and the excess of a
 *     passive research credit over § 41(g). Form 8582-CR carries the first. No line prints the second.
 *   - A joint return with a carryover from another filing status or spouse. The engine reports a gap.
 *   - How much of the unused 2025 credit the 2024 return can use (§ 39(b)). That is another return.
 */

include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"

module IRC_038_GeneralBusinessCredit {
  import opened TaxCore
  import IrsSourceIds

  // ---------------------------------------------------------------------------
  // Numbers, each as its own block prints it (checked by checkNumbers.mjs)
  // ---------------------------------------------------------------------------

  // § 38(c): the limits.
  const RATE_c1B := StatuteNumber(25, "25 percent of so much of the taxpayer’s net regular tax liability", IrsSourceIds.USC_s38__c_1)
  const THRESHOLD_c1B := StatuteNumber(25000, "as exceeds $25,000", IrsSourceIds.USC_s38__c_1)
  const RATE_c2Aii := StatuteNumber(75, "75 percent of the tentative minimum tax shall be substituted", IrsSourceIds.USC_s38__c_2)
  const THRESHOLD_c6A := StatuteNumber(12500, "shall be $12,500 in lieu of $25,000", IrsSourceIds.USC_s38__c_6_A)

  // § 39(a): the years that a credit reaches.
  const YEARS_FORWARD_a1B := StatuteNumber(20, "each of the 20 taxable years following the unused credit year", IrsSourceIds.USC_s39__a_1)
  const YEARS_BACK_a3B := StatuteNumber(5, "“each of the 5 taxable years” for “the taxable year”", IrsSourceIds.USC_s39__a_3)
  const YEARS_BACK_a4B := StatuteNumber(3, "“each of the 3 taxable years” for “the taxable year”", IrsSourceIds.USC_s39__a_4)
  const ALL_YEARS_a2A := StatuteNumber(21, "the earliest of the 21 taxable years", IrsSourceIds.USC_s39__a_2)
  const ALL_YEARS_a3C := StatuteNumber(25, "substituting “25 taxable years” for “21 taxable years”", IrsSourceIds.USC_s39__a_3)
  const ALL_YEARS_a4C := StatuteNumber(23, "substituting “23 taxable years” for “21 taxable years”", IrsSourceIds.USC_s39__a_4)

  // § 38(c)(4)(B): the first year of some specified credits. The dates are in the effective date notes of the
  // Acts that added the clauses. The form prints them in the names of its Part IV lines 2j, 2l and 2m.
  const FIRST_YEAR_51 := StatuteNumber(2007, "Form 5884 (pre-2007)", IrsSourceIds.CORPUS_irs_3800_face_2025__face_part_iv_2__b01)
  const FIRST_YEAR_45B := StatuteNumber(2007, "Form 8846 (pre-2007)", IrsSourceIds.CORPUS_irs_3800_face_2025__face_part_iv_2__b01)
  const FIRST_YEAR_45G := StatuteNumber(2008, "Form 8900 (pre-2008)", IrsSourceIds.CORPUS_irs_3800_face_2025__face_part_iv_2__b01)

  // § 41(h)(4)(B)(i): the largest payroll tax credit election.
  const ELECTION_41h4B := StatuteNumber(250000, "shall not exceed $250,000", IrsSourceIds.USC_s41__h_4_B)
  const ELECTION_INCREASE_41h4B := StatuteNumber(250000, "shall be increased by $250,000", IrsSourceIds.USC_s41__h_4_B)
  const LAST_YEAR_BEFORE_INCREASE := StatuteNumber(2022, "beginning after December 31, 2022", IrsSourceIds.USC_s41__h_4_B)

  // The yearly maximum of two credits, which Form 3800 applies to the total from all sources.
  const RATE_44a := StatuteNumber(50, "50 percent of so much of the eligible access expenditures", IrsSourceIds.USC_s44__a)
  const FLOOR_44a := StatuteNumber(250, "as exceed $250", IrsSourceIds.USC_s44__a)
  const CEILING_44a := StatuteNumber(10250, "do not exceed $10,250", IrsSourceIds.USC_s44__a)
  const LINE_1E_MAXIMUM := StatuteNumber(5000, "don’t enter more than $5,000", IrsSourceIds.CORPUS_irs_3800_inst_2025__line_1e__b01)
  const MAXIMUM_45F_2025 := StatuteNumber(150000, "enter more than $150,000", IrsSourceIds.CORPUS_irs_3800_inst_2025__line_1k__b01)
  const MAXIMUM_45F_AS_AMENDED := StatuteNumber(500000, "shall not exceed $500,000", IrsSourceIds.USC_s45f__b)

  // § 38(d)(1): the place of each credit in the list of § 38(b).
  const PLACE_b1 := StatuteNumber(1, "(1) the investment credit", IrsSourceIds.USC_s38__b_1)
  const PLACE_b2 := StatuteNumber(2, "(2) the work opportunity credit", IrsSourceIds.USC_s38__b_2)
  const PLACE_b3 := StatuteNumber(3, "(3) the alcohol fuels credit", IrsSourceIds.USC_s38__b_3)
  const PLACE_b4 := StatuteNumber(4, "(4) the research credit", IrsSourceIds.USC_s38__b_4)
  const PLACE_b5 := StatuteNumber(5, "(5) the low-income housing credit", IrsSourceIds.USC_s38__b_5)
  const PLACE_b6 := StatuteNumber(6, "(6) the enhanced oil recovery credit", IrsSourceIds.USC_s38__b_6)
  const PLACE_b7 := StatuteNumber(7, "(7) in the case of an eligible small business (as defined in section 44(b)), the disabled access credit", IrsSourceIds.USC_s38__b_7)
  const PLACE_b8 := StatuteNumber(8, "(8) the renewable electricity production credit", IrsSourceIds.USC_s38__b_8)
  const PLACE_b9 := StatuteNumber(9, "(9) the empowerment zone employment credit", IrsSourceIds.USC_s38__b_9)
  const PLACE_b10 := StatuteNumber(10, "(10) the Indian employment credit", IrsSourceIds.USC_s38__b_10)
  const PLACE_b11 := StatuteNumber(11, "(11) the employer social security credit", IrsSourceIds.USC_s38__b_11)
  const PLACE_b12 := StatuteNumber(12, "(12) the orphan drug credit", IrsSourceIds.USC_s38__b_12)
  const PLACE_b13 := StatuteNumber(13, "(13) the new markets tax credit", IrsSourceIds.USC_s38__b_13)
  const PLACE_b14 := StatuteNumber(14, "(14) in the case of an eligible employer (as defined in section 45E(c)), the small employer pension plan startup cost credit", IrsSourceIds.USC_s38__b_14)
  const PLACE_b15 := StatuteNumber(15, "(15) the employer-provided child care credit", IrsSourceIds.USC_s38__b_15)
  const PLACE_b16 := StatuteNumber(16, "(16) the railroad track maintenance credit", IrsSourceIds.USC_s38__b_16)
  const PLACE_b17 := StatuteNumber(17, "(17) the biodiesel fuels credit", IrsSourceIds.USC_s38__b_17)
  const PLACE_b18 := StatuteNumber(18, "(18) the low sulfur diesel fuel production credit", IrsSourceIds.USC_s38__b_18)
  const PLACE_b19 := StatuteNumber(19, "(19) the marginal oil and gas well production credit", IrsSourceIds.USC_s38__b_19)
  const PLACE_b20 := StatuteNumber(20, "(20) the distilled spirits credit", IrsSourceIds.USC_s38__b_20)
  const PLACE_b21 := StatuteNumber(21, "(21) the advanced nuclear power facility production credit", IrsSourceIds.USC_s38__b_21)
  const PLACE_b22 := StatuteNumber(22, "(22) the nonconventional source production credit", IrsSourceIds.USC_s38__b_22)
  const PLACE_b23 := StatuteNumber(23, "(23) the new energy efficient home credit", IrsSourceIds.USC_s38__b_23)
  const PLACE_b24 := StatuteNumber(24, "(24) the portion of the alternative motor vehicle credit", IrsSourceIds.USC_s38__b_24)
  const PLACE_b25 := StatuteNumber(25, "(25) the portion of the alternative fuel vehicle refueling property credit", IrsSourceIds.USC_s38__b_25)
  const PLACE_b26 := StatuteNumber(26, "(26) the mine rescue team training credit", IrsSourceIds.USC_s38__b_26)
  const PLACE_b27 := StatuteNumber(27, "(27) in the case of an eligible agricultural business (as defined in section 45O(e)), the agricultural chemicals security credit", IrsSourceIds.USC_s38__b_27)
  const PLACE_b28 := StatuteNumber(28, "(28) the differential wage payment credit", IrsSourceIds.USC_s38__b_28)
  const PLACE_b29 := StatuteNumber(29, "(29) the carbon dioxide sequestration credit", IrsSourceIds.USC_s38__b_29)
  const PLACE_b30 := StatuteNumber(30, "(30) the portion of the new clean vehicle credit", IrsSourceIds.USC_s38__b_30)
  const PLACE_b31 := StatuteNumber(31, "(31) the small employer health insurance credit", IrsSourceIds.USC_s38__b_31)
  const PLACE_b32 := StatuteNumber(32, "(32) in the case of an eligible employer (as defined in section 45S(c)), the paid family and medical leave credit", IrsSourceIds.USC_s38__b_32)
  const PLACE_b33 := StatuteNumber(33, "(33) in the case of an eligible employer (as defined in section 45T(c)), the retirement auto-enrollment credit", IrsSourceIds.USC_s38__b_33)
  const PLACE_b34 := StatuteNumber(34, "(34) the zero-emission nuclear power production credit", IrsSourceIds.USC_s38__b_34)
  const PLACE_b35 := StatuteNumber(35, "(35) the sustainable aviation fuel credit", IrsSourceIds.USC_s38__b_35)
  const PLACE_b36 := StatuteNumber(36, "(36) the clean hydrogen production credit", IrsSourceIds.USC_s38__b_36)
  const PLACE_b37 := StatuteNumber(37, "(37) the qualified commercial clean vehicle credit", IrsSourceIds.USC_s38__b_37)
  const PLACE_b38 := StatuteNumber(38, "(38) the advanced manufacturing production credit", IrsSourceIds.USC_s38__b_38)
  const PLACE_b39 := StatuteNumber(39, "(39) the clean electricity production credit", IrsSourceIds.USC_s38__b_39)
  const PLACE_b40 := StatuteNumber(40, "(40) the clean fuel production credit", IrsSourceIds.USC_s38__b_40)
  const PLACE_b41 := StatuteNumber(41, "(41) in the case of an eligible small employer (as defined in section 45AA(c)), the military spouse retirement plan eligibility credit", IrsSourceIds.USC_s38__b_41)

  // § 38(d)(2): the place of each part of the investment credit in the list of § 46.
  const PLACE_46_1 := StatuteNumber(1, "(1) the rehabilitation credit", IrsSourceIds.USC_s46__1)
  const PLACE_46_2 := StatuteNumber(2, "(2) the energy credit", IrsSourceIds.USC_s46__2)
  const PLACE_46_3 := StatuteNumber(3, "(3) the qualifying advanced coal project credit", IrsSourceIds.USC_s46__3)
  const PLACE_46_4 := StatuteNumber(4, "(4) the qualifying gasification project credit", IrsSourceIds.USC_s46__4)
  const PLACE_46_5 := StatuteNumber(5, "(5) the qualifying advanced energy project credit", IrsSourceIds.USC_s46__5)
  const PLACE_46_6 := StatuteNumber(6, "(6) the advanced manufacturing investment credit", IrsSourceIds.USC_s46__6)
  const PLACE_46_7 := StatuteNumber(7, "(7) the clean electricity investment credit", IrsSourceIds.USC_s46__7)

  // ---------------------------------------------------------------------------
  // Conflicts between the texts
  // ---------------------------------------------------------------------------

  datatype UnusedCreditReading = CurrentYearCreditOnly | CarryforwardsToo
  // The instructions define unused credit as the carryforwards plus the current credits, less the credit
  // allowed. The Form 6765 line 35 worksheet figures that amount as the limit of a payroll tax credit.
  const ACTIVE_UNUSED_CREDIT_RULE: RuleChoice<UnusedCreditReading> := RuleChoice(
    "38-CARRYOVER-SCOPE",
    CurrentYearCreditOnly,
    CarryforwardsToo,
    IrsSourceIds.USC_s39__a_1,
    IrsSourceIds.CORPUS_irs_3800_inst_2025__carryback_and_carryforward_of__b01,
    "The statute carries only the part 'attributable to the amount of the current year business credit'. An old carryforward is not a credit of this year."
  )

  datatype ColumnGReading = AmountUsedAgainstTax | SumOfLines33To35
  // The caption of column (g) says 'applied against tax'. The instruction for the same column says that its
  // line 7 equals the sum of Part II lines 33, 34 and 35.
  const ACTIVE_COLUMN_G_RULE: RuleChoice<ColumnGReading> := RuleChoice(
    "38-PART-IV-COLUMN-G",
    AmountUsedAgainstTax,
    SumOfLines33To35,
    IrsSourceIds.USC_s39__c,
    IrsSourceIds.CORPUS_irs_3800_inst_2025__part_iv_2__b04,
    "The statute and the caption mean the amount used. Lines 33 to 35 hold specified credits before the limit, and no general carryforward."
  )

  datatype RecaptureReading = CarryoverIsReduced | WholeColumnF
  // The instructions also say that the carryforward 'must be reduced if there has been a recapture or
  // other downward adjustment', so they do not agree with themselves.
  const ACTIVE_RECAPTURE_RULE: RuleChoice<RecaptureReading> := RuleChoice(
    "38-RECAPTURED-CARRYOVER",
    CarryoverIsReduced,
    WholeColumnF,
    IrsSourceIds.USC_s50__a_5,
    IrsSourceIds.CORPUS_irs_3800_inst_2025__line_4__b01,
    "§ 50(a)(5) adjusts the carryovers for a recapture. Line 4 enters column (f), which is before it."
  )

  datatype PassiveRecaptureReading = AdjustedOnce | SubtractedAgain
  // Form 8582-CR lowers a passive carryover by a recapture before its limit, so column (e) holds what is
  // left after it. Column (i) then subtracts column (h), the same recapture, from column (e).
  const ACTIVE_PASSIVE_RECAPTURE_RULE: RuleChoice<PassiveRecaptureReading> := RuleChoice(
    "38-PASSIVE-RECAPTURE-ONCE",
    AdjustedOnce,
    SubtractedAgain,
    IrsSourceIds.USC_s50__a_5 + "; " + IrsSourceIds.CORPUS_irs_8582cr_inst_2025__prior_year_unallowed_credits__b01,
    IrsSourceIds.CORPUS_irs_3800_inst_2025__part_iv_2__b04,
    "§ 50(a)(5) adjusts a carryover for a recapture, one time. The Form 8582-CR instructions adjust the prior year credit before the passive limit. Column (i) of Part IV would take the same amount off again."
  )

  datatype PayrollReading = NotABusinessCredit | InTheLimitOnly
  // Form 3800 line 37 is the smaller of line 29 or line 36, and line 36 holds the whole research credit.
  // The two readings agree while the class has at least the portion unused.
  const ACTIVE_PAYROLL_RULE: RuleChoice<PayrollReading> := RuleChoice(
    "38-PAYROLL-PORTION",
    NotABusinessCredit,
    InTheLimitOnly,
    IrsSourceIds.USC_s41__h_1,
    IrsSourceIds.CORPUS_irs_3800_face_2025__face_part_ii_2__b02,
    "§ 41(h)(1) does not treat the portion as a research credit, so it cannot offset income tax. Line 36 still holds it."
  )

  datatype MinimumTaxReading = ReducedByForeignTaxCredit | Line8LeftBlank
  // The Form 6251 instructions leave line 8 blank when line 10 is at least line 7. Form 3800 line 14 copies
  // line 9, which is then too high.
  const ACTIVE_MINIMUM_TAX_RULE: RuleChoice<MinimumTaxReading> := RuleChoice(
    "38-LINE-14-AMT-FTC",
    ReducedByForeignTaxCredit,
    Line8LeftBlank,
    IrsSourceIds.USC_s55__b_1_A,
    IrsSourceIds.CORPUS_irs_6251_inst_2025__line_8_alternative_minimum_tax_foreign_tax__b01,
    "§ 55(b)(1)(A) reduces the minimum tax by the credit. With line 8 blank, line 9 does not."
  )

  datatype LastYearReading = OnlyTheTwentyYears | AlwaysToNextYear
  // A credit of 2005 has its last year in 2025, so nothing of it goes to 2026. A credit of 2026 that was
  // carried back to 2025 was already used in 2026 as far as the limit let it, so it goes on to 2027. A credit
  // of 2028 with a 3-year carryback does go from 2025 to 2026: both readings agree on it.
  const ACTIVE_LAST_YEAR_RULE: RuleChoice<LastYearReading> := RuleChoice(
    "39-COLUMN-I-LAST-YEAR",
    OnlyTheTwentyYears,
    AlwaysToNextYear,
    IrsSourceIds.USC_s39__a_1,
    IrsSourceIds.CORPUS_irs_3800_face_2025__face_part_iv__b01,
    "The statute stops after 20 years. Column (i) is a subtraction with no test of the year."
  )

  datatype ExcessReading = OnlyTheCreditInTheLimit | ExcessToo
  // § 39(a)(1) defines the business credit carryforward from the "current year business credit", and § 38(b)(4)
  // counts the research credit "determined under section 41(a)", which § 41(g) limits. The second sentence of
  // § 41(g) carries the excess "under the rules of section 39", and can be read to make it a carryforward
  // "under section 39" too. The Form 6765 worksheet starts from Form 3800 lines 6, 25 and 36, which do not
  // hold the excess.
  const ACTIVE_EXCESS_RULE: RuleChoice<ExcessReading> := RuleChoice(
    "41H-UNUSED-41G-EXCESS",
    OnlyTheCreditInTheLimit,
    ExcessToo,
    IrsSourceIds.USC_s39__a_1,
    IrsSourceIds.USC_s41__g,
    "§ 39(a)(1) counts the credit that § 41(g) has limited. The Form 6765 worksheet does the same."
  )

  datatype FractionReading = PartsOfOneIncome | EachFractionAlone
  // Two businesses with a profit and a loss elsewhere: their incomes add to more than the taxable income.
  // The instructions stop the sum of the fractions at 1. They do not say how to cut the fractions.
  const ACTIVE_FRACTION_RULE: RuleChoice<FractionReading> := RuleChoice(
    "41G-SUM-OF-FRACTIONS",
    PartsOfOneIncome,
    EachFractionAlone,
    IrsSourceIds.USC_s41__g + "; " + IrsSourceIds.CORPUS_irs_3800_inst_2025__lines_1c_and_4i__b02,
    IrsSourceIds.CFR_s1_53_3__c,
    "OPEN: for a tax professional. § 41(g) limits each credit to the tax on 'that portion of a person's taxable income' that belongs to the business. Portions of one income are not more than the whole, and the instructions say that the sum of the fractions can't exceed 1. The regulation figures each fraction by itself and names no such stop. No text says how to cut the fractions. The module cuts them in proportion, as the engine does."
  )

  datatype ChildCareReading = MaximumBefore2026 | MaximumAsAmended
  // The library prints § 45F(b) as Pub. L. 119-21 § 70401 amended it.
  const ACTIVE_CHILD_CARE_RULE: RuleChoice<ChildCareReading> := RuleChoice(
    "45F-MAXIMUM-2025",
    MaximumBefore2026,
    MaximumAsAmended,
    IrsSourceIds.CORPUS_irs_3800_inst_2025__line_1k__b01,
    IrsSourceIds.USC_s45f__b,
    "Pub. L. 119-21 § 70401(g): the $500,000 applies to amounts paid after December 31, 2025."
  )

  function ConflictRecords(): seq<RuleConflictRecord> {
    [
      RuleConflictRecord(
        ACTIVE_UNUSED_CREDIT_RULE.id, "IRC_038_GeneralBusinessCredit", "partial_conflict",
        "Only the current-year credit", "Carryforwards too",
        ACTIVE_UNUSED_CREDIT_RULE.chosenSource, ACTIVE_UNUSED_CREDIT_RULE.rejectedSource,
        "a carryforward to 2025 is not fully used in 2025", ACTIVE_UNUSED_CREDIT_RULE.reason),
      RuleConflictRecord(
        ACTIVE_COLUMN_G_RULE.id, "IRC_038_GeneralBusinessCredit", "partial_conflict",
        "The amount used against tax", "The sum of lines 33, 34 and 35",
        ACTIVE_COLUMN_G_RULE.chosenSource, ACTIVE_COLUMN_G_RULE.rejectedSource,
        "Form 3800 Part IV line 7, column (g)", ACTIVE_COLUMN_G_RULE.reason),
      RuleConflictRecord(
        ACTIVE_RECAPTURE_RULE.id, "IRC_038_GeneralBusinessCredit", "partial_conflict",
        "The carryover less the recaptured part", "The whole of column (f)",
        ACTIVE_RECAPTURE_RULE.chosenSource, ACTIVE_RECAPTURE_RULE.rejectedSource,
        "Part IV column (h) holds an amount", ACTIVE_RECAPTURE_RULE.reason),
      RuleConflictRecord(
        ACTIVE_PASSIVE_RECAPTURE_RULE.id, "IRC_038_GeneralBusinessCredit", "partial_conflict",
        "The recapture comes off once, before the limit of § 469", "Column (i) subtracts it again",
        ACTIVE_PASSIVE_RECAPTURE_RULE.chosenSource, ACTIVE_PASSIVE_RECAPTURE_RULE.rejectedSource,
        "a passive carryover with an amount in Part IV column (h)", ACTIVE_PASSIVE_RECAPTURE_RULE.reason),
      RuleConflictRecord(
        ACTIVE_PAYROLL_RULE.id, "IRC_038_GeneralBusinessCredit", "partial_conflict",
        "The payroll portion is not a business credit", "The payroll portion stays in the limit",
        ACTIVE_PAYROLL_RULE.chosenSource, ACTIVE_PAYROLL_RULE.rejectedSource,
        "the payroll portion is more than the unused credit of the same class", ACTIVE_PAYROLL_RULE.reason),
      RuleConflictRecord(
        ACTIVE_MINIMUM_TAX_RULE.id, "IRC_038_GeneralBusinessCredit", "partial_conflict",
        "After the AMT foreign tax credit", "Form 6251 line 9 as printed",
        ACTIVE_MINIMUM_TAX_RULE.chosenSource, ACTIVE_MINIMUM_TAX_RULE.rejectedSource,
        "Form 6251 line 8 is left blank", ACTIVE_MINIMUM_TAX_RULE.reason),
      RuleConflictRecord(
        ACTIVE_LAST_YEAR_RULE.id, "IRC_038_GeneralBusinessCredit", "partial_conflict",
        "Only to a year within the 20 years", "Always to 2026",
        ACTIVE_LAST_YEAR_RULE.chosenSource, ACTIVE_LAST_YEAR_RULE.rejectedSource,
        "a carryover of 2005, or a carryback from 2026", ACTIVE_LAST_YEAR_RULE.reason),
      RuleConflictRecord(
        ACTIVE_EXCESS_RULE.id, "IRC_038_GeneralBusinessCredit", "choice",
        "Only the credit within the limit of § 41(g)", "The excess over § 41(g) too",
        ACTIVE_EXCESS_RULE.chosenSource, ACTIVE_EXCESS_RULE.rejectedSource,
        "a payroll tax credit election, and a research credit over § 41(g)", ACTIVE_EXCESS_RULE.reason),
      RuleConflictRecord(
        ACTIVE_FRACTION_RULE.id, "IRC_038_GeneralBusinessCredit", "choice",
        "Fractions cut in proportion, so that they add to 1", "Each fraction by itself",
        ACTIVE_FRACTION_RULE.chosenSource, ACTIVE_FRACTION_RULE.rejectedSource,
        "research credits of two businesses whose incomes add to more than the taxable income", ACTIVE_FRACTION_RULE.reason),
      RuleConflictRecord(
        ACTIVE_CHILD_CARE_RULE.id, "IRC_038_GeneralBusinessCredit", "effective_date",
        "$150,000 for 2025", "$500,000, as amended for 2026",
        ACTIVE_CHILD_CARE_RULE.chosenSource, ACTIVE_CHILD_CARE_RULE.rejectedSource,
        "a § 45F credit of more than $150,000", ACTIVE_CHILD_CARE_RULE.reason)
    ]
  }

  // ---------------------------------------------------------------------------
  // Facts
  // ---------------------------------------------------------------------------

  datatype CreditClass = General | EmpowermentZone | Specified

  // The credits of § 38(b). An argument is the fact that § 38(c)(4)(B) puts on the credit.
  datatype CreditKind =
    | Rehabilitation47(spentAfter2007: bool)  // § 38(b)(1), § 46(1)
    | Energy48(yearBeganAfterOctober2008: bool)  // § 38(b)(1), § 46(2)
    | AdvancedCoal48A  // § 38(b)(1), § 46(3)
    | Gasification48B  // § 38(b)(1), § 46(4)
    | AdvancedEnergyProject48C  // § 38(b)(1), § 46(5)
    | AdvancedManufacturingInvestment48D  // § 38(b)(1), § 46(6)
    | CleanElectricityInvestment48E  // § 38(b)(1), § 46(7)
    | WorkOpportunity51  // § 38(b)(2)
    | Biofuel40  // § 38(b)(3)
    | Research41(eligibleSmallBusiness: bool)  // § 38(b)(4)
    | LowIncomeHousing42(placedInServiceAfter2007: bool)  // § 38(b)(5)
    | EnhancedOilRecovery43  // § 38(b)(6)
    | DisabledAccess44  // § 38(b)(7)
    | RenewableElectricity45(inFirstFourYears: bool)  // § 38(b)(8)
    | IndianCoal45(yearBeganAfter2015: bool)  // § 38(b)(8)
    | EmpowermentZone1396  // § 38(b)(9)
    | IndianEmployment45A  // § 38(b)(10)
    | EmployerSocialSecurity45B  // § 38(b)(11)
    | OrphanDrug45C  // § 38(b)(12)
    | NewMarkets45D  // § 38(b)(13)
    | PensionPlanStartup45E  // § 38(b)(14)
    | EmployerChildCare45F  // § 38(b)(15)
    | RailroadTrack45G  // § 38(b)(16)
    | Biodiesel40A  // § 38(b)(17)
    | LowSulfurDiesel45H  // § 38(b)(18)
    | MarginalWells45I  // § 38(b)(19)
    | DistilledSpirits5011  // § 38(b)(20)
    | AdvancedNuclear45J  // § 38(b)(21)
    | NonconventionalSource45K  // § 38(b)(22)
    | EnergyEfficientHome45L  // § 38(b)(23)
    | AlternativeMotorVehicle30B  // § 38(b)(24)
    | RefuelingProperty30C  // § 38(b)(25)
    | MineRescueTraining45N  // § 38(b)(26)
    | AgriculturalChemicals45O  // § 38(b)(27)
    | DifferentialWage45P  // § 38(b)(28)
    | CarbonOxide45Q  // § 38(b)(29)
    | CleanVehicle30D  // § 38(b)(30)
    | SmallEmployerHealth45R  // § 38(b)(31)
    | PaidFamilyLeave45S  // § 38(b)(32)
    | AutoEnrollment45T  // § 38(b)(33)
    | ZeroEmissionNuclear45U  // § 38(b)(34)
    | SustainableAviationFuel40B  // § 38(b)(35)
    | CleanHydrogen45V  // § 38(b)(36)
    | CommercialCleanVehicle45W  // § 38(b)(37)
    | AdvancedManufacturingProduction45X  // § 38(b)(38)
    | CleanElectricityProduction45Y  // § 38(b)(39)
    | CleanFuelProduction45Z  // § 38(b)(40)
    | MilitarySpousePlan45AA  // § 38(b)(41)

  // One credit of one tax year. Each comment names the module whose sweep checks the amount, or says that
  // nothing does. An unchecked amount can be wrong here and in the engine alike.
  datatype BusinessCredit = BusinessCredit(
    kind: CreditKind,
    originYear: int,                   // The unused credit year; 2025 is a credit of this year
    sources: int,                      // How many businesses, facilities or entities the amount is from
    amount: Dollars,                   // Stated, or on a Schedule K-1. A credit of the taxpayer's own business is
                                       // the line of its credit form (§§ 40 to 51, 1396, 5011): nothing checks it
    sold: Dollars,                     // Stated: § 6418, transferred to another taxpayer
    purchased: Dollars,                // Stated: § 6418, transferred from another taxpayer
    recapturedOrAdjusted: Dollars,     // Stated, for a carryover: Form 3800 Part IV column (h)
    payrollTaxElected: Dollars,        // Stated: the amount specified in the election of § 41(h)(4)
    payrollTaxPortion: Dollars,        // Form 6765 line 36, checked here against § 41(h)(2)
    businessTaxableIncome: Dollars,    // Stated: § 41(g), taxable income of the business of a research credit
    facilityPlacedAfter2022: bool,     // Stated: §§ 45 and 45Q only, § 6417(b)(2) and (3)
    passive: bool,                     // Stated: § 469(d)(2)
    allowedUnder469: Dollars           // A passive credit only. IRC_469_PassiveCredits checks the total of all
                                       // passive credits (Form 8582-CR line 37). Nothing checks each one.
                                       // Form 8582-CR starts from a carryover after its recapture
  )

  // A line of the return. NotFigured is a line that waits for a form the return does not need.
  datatype Entry = Blank | NotFigured | Amount(dollars: Dollars)

  datatype Facts = Facts(
    filingStatus: FilingStatus,
    spouseHasBusinessCredit: bool,          // § 38(c)(6)(A), second sentence; a separate return only
    regularTaxLiability: Dollars,           // § 26(b). Nothing checks it; IRC_001j_RateSchedule and
                                            // IRC_001h_CapitalGains check parts of Form 1040 line 16
    alternativeMinimumTax: Dollars,         // Form 6251 line 11. IRC_055_AMT checks it
    minimumTaxBeforeForeignCredit: Entry,   // Form 6251 line 7. IRC_055_AMT checks it
    amtForeignTaxCredit: Dollars,           // § 59(a). Nothing checks it; IRC_055_AMT takes it as an input too
    foreignTaxCredit: Dollars,              // Schedule 3 line 1. IRC_901_904_ForeignTaxCredit checks it with
                                            // Form 1116
    otherSubpartAandBCredits: Dollars,      // IRC_021, IRC_024, IRC_025A and IRC_025B check their credits.
                                            // Nothing checks the others on Schedule 3 lines 5a to 7, or the total
    taxableIncome: Dollars,                 // Form 1040 line 15. Nothing checks it
    credits: seq<BusinessCredit>            // In the order of use: see InOrderOfUse
  )

  // ---------------------------------------------------------------------------
  // The completed return
  // ---------------------------------------------------------------------------

  // Some of the credits: the ones that one printed row or total of Form 3800 Parts III to VI holds.
  datatype Selection =
    | KindOnReturn(ofThisYear: bool, kindOnLine: CreditKind, pool: CreditClass)  // a row of Part III or IV
    | KindOfYear(kind: CreditKind, year: int)                     // the rows of Part V or VI for one kind and year
    | TotalOfClass(ofThisYear: bool, classOnLine: CreditClass)     // Part III lines 2, 3, 5; Part IV lines 6, 3, 5
    | TotalOfAll(ofThisYear: bool)                                // Part III line 6; Part IV line 7

  // The columns of such a row. Part III names them (d), (e), (f), (g) and (i), and Part V adds (k).
  // Part IV and Part VI name them (d), (e), (f), (h), (g) and (i).
  datatype Columns<T> = Columns(
    beforePassiveLimit: T,   // III (d), IV (d)
    afterPassiveLimit: T,    // IV (e)
    notPassive: T,           // III (e), IV (f)
    transferred: T,          // III (f)
    combined: T,             // III (g)
    recaptured: T,           // IV (h)
    used: T,                 // III (i), V (i)(1), IV (g)
    left: T                  // V (k), IV (i)
  )

  datatype TableRow = TableRow(selection: Selection, columns: Columns<Entry>)

  datatype ReturnSnapshot = ReturnSnapshot(
    line1: Entry, line2: Entry, line3: Entry, line4: Entry, line5: Entry, line6: Entry,
    line7: Entry, line8: Entry, line9: Entry, line10a: Entry, line10b: Entry, line10c: Entry,
    line11: Entry, line12: Entry, line13: Entry, line14: Entry, line15: Entry, line16: Entry, line17: Entry,
    line18: Entry, line19: Entry, line20: Entry, line21: Entry, line22: Entry, line23: Entry, line24: Entry,
    line25: Entry, line26: Entry,
    line27: Entry, line28: Entry, line29: Entry, line30: Entry, line32: Entry, line33: Entry, line34: Entry,
    line35: Entry, line36: Entry, line37: Entry, line38: Entry,
    schedule3Line6a: Entry,
    tables: seq<TableRow>,
    form6765Line35: Entry                   // Blank when there is no payroll tax credit election
  )

  // ---------------------------------------------------------------------------
  // § 38(c)(4)(B), (c)(2)(B) and (d): the class and the place of a credit
  // ---------------------------------------------------------------------------

  // § 38(c)(4)(B): "the term 'specified credits' means" the twelve credits of clauses (i) to (xii).
  // Some clauses came later than the credit. The Act that added a clause says from which year it counts:
  // §§ 45B and 51 from years beginning after December 31, 2006 (Pub. L. 110-28 § 8214(b)), § 45G after
  // December 31, 2007 (Pub. L. 110-343 § 316(c)(2)), § 48 after October 3, 2008 (Pub. L. 110-343 § 103(f)(2)),
  // Indian coal after December 31, 2015 (Pub. L. 114-113 § 186(e)(3)). A credit of an earlier year is a
  // general credit. Clause (i) needs a year after 2004, and §§ 45R and 45S are newer than their dates, so no
  // credit that still reaches 2025 fails those. The research credit counts after 2015 (Pub. L. 114-113
  // § 121(d)(2)), and this module takes no older research credit.
  function Clause_38c4B_Class(c: BusinessCredit): CreditClass {
    match c.kind
    case EmpowermentZone1396 => EmpowermentZone
    case Biofuel40 => Specified
    case Research41(eligibleSmallBusiness) => if eligibleSmallBusiness then Specified else General
    case LowIncomeHousing42(placedInServiceAfter2007) => if placedInServiceAfter2007 then Specified else General
    case RenewableElectricity45(inFirstFourYears) => if inFirstFourYears then Specified else General
    case IndianCoal45(yearBeganAfter2015) => if yearBeganAfter2015 then Specified else General
    case EmployerSocialSecurity45B => if c.originYear >= FIRST_YEAR_45B.value then Specified else General
    case RailroadTrack45G => if c.originYear >= FIRST_YEAR_45G.value then Specified else General
    case SmallEmployerHealth45R => Specified
    case PaidFamilyLeave45S => Specified
    case Energy48(yearBeganAfterOctober2008) => if yearBeganAfterOctober2008 then Specified else General
    case Rehabilitation47(spentAfter2007) => if spentAfter2007 then Specified else General
    case WorkOpportunity51 => if c.originYear >= FIRST_YEAR_51.value then Specified else General
    case _ => General
  }

  // § 38(d)(1): "on the basis of the order in which they are listed in subsection (b)".
  function Clause_38d1_Place(kind: CreditKind): int {
    match kind
    case Rehabilitation47(_) => PLACE_b1.value
    case Energy48(_) => PLACE_b1.value
    case AdvancedCoal48A => PLACE_b1.value
    case Gasification48B => PLACE_b1.value
    case AdvancedEnergyProject48C => PLACE_b1.value
    case AdvancedManufacturingInvestment48D => PLACE_b1.value
    case CleanElectricityInvestment48E => PLACE_b1.value
    case WorkOpportunity51 => PLACE_b2.value
    case Biofuel40 => PLACE_b3.value
    case Research41(_) => PLACE_b4.value
    case LowIncomeHousing42(_) => PLACE_b5.value
    case EnhancedOilRecovery43 => PLACE_b6.value
    case DisabledAccess44 => PLACE_b7.value
    case RenewableElectricity45(_) => PLACE_b8.value
    case IndianCoal45(_) => PLACE_b8.value
    case EmpowermentZone1396 => PLACE_b9.value
    case IndianEmployment45A => PLACE_b10.value
    case EmployerSocialSecurity45B => PLACE_b11.value
    case OrphanDrug45C => PLACE_b12.value
    case NewMarkets45D => PLACE_b13.value
    case PensionPlanStartup45E => PLACE_b14.value
    case EmployerChildCare45F => PLACE_b15.value
    case RailroadTrack45G => PLACE_b16.value
    case Biodiesel40A => PLACE_b17.value
    case LowSulfurDiesel45H => PLACE_b18.value
    case MarginalWells45I => PLACE_b19.value
    case DistilledSpirits5011 => PLACE_b20.value
    case AdvancedNuclear45J => PLACE_b21.value
    case NonconventionalSource45K => PLACE_b22.value
    case EnergyEfficientHome45L => PLACE_b23.value
    case AlternativeMotorVehicle30B => PLACE_b24.value
    case RefuelingProperty30C => PLACE_b25.value
    case MineRescueTraining45N => PLACE_b26.value
    case AgriculturalChemicals45O => PLACE_b27.value
    case DifferentialWage45P => PLACE_b28.value
    case CarbonOxide45Q => PLACE_b29.value
    case CleanVehicle30D => PLACE_b30.value
    case SmallEmployerHealth45R => PLACE_b31.value
    case PaidFamilyLeave45S => PLACE_b32.value
    case AutoEnrollment45T => PLACE_b33.value
    case ZeroEmissionNuclear45U => PLACE_b34.value
    case SustainableAviationFuel40B => PLACE_b35.value
    case CleanHydrogen45V => PLACE_b36.value
    case CommercialCleanVehicle45W => PLACE_b37.value
    case AdvancedManufacturingProduction45X => PLACE_b38.value
    case CleanElectricityProduction45Y => PLACE_b39.value
    case CleanFuelProduction45Z => PLACE_b40.value
    case MilitarySpousePlan45AA => PLACE_b41.value
  }

  // § 38(d)(2): "on the basis of the order in which such credits are listed in section 46".
  function Clause_38d2_PlaceInSection46(kind: CreditKind): int {
    match kind
    case Rehabilitation47(_) => PLACE_46_1.value
    case Energy48(_) => PLACE_46_2.value
    case AdvancedCoal48A => PLACE_46_3.value
    case Gasification48B => PLACE_46_4.value
    case AdvancedEnergyProject48C => PLACE_46_5.value
    case AdvancedManufacturingInvestment48D => PLACE_46_6.value
    case CleanElectricityInvestment48E => PLACE_46_7.value
    case _ => 0
  }

  // § 39(b) and (c): the credits of an earlier year first. Then § 38(d) within one year.
  predicate Clause_38d_UsedBefore(first: BusinessCredit, second: BusinessCredit) {
    first.originYear < second.originYear
    || (first.originYear == second.originYear
        && (Clause_38d1_Place(first.kind) < Clause_38d1_Place(second.kind)
            || (Clause_38d1_Place(first.kind) == Clause_38d1_Place(second.kind)
                && Clause_38d2_PlaceInSection46(first.kind) <= Clause_38d2_PlaceInSection46(second.kind))))
  }

  predicate InOrderOfUse(credits: seq<BusinessCredit>) {
    forall i :: 0 <= i < |credits| - 1 ==> Clause_38d_UsedBefore(credits[i], credits[i + 1])
  }

  // ---------------------------------------------------------------------------
  // § 39(a): the years that a credit reaches
  // ---------------------------------------------------------------------------

  // § 6417(b), which § 39(a)(4) names. Paragraph (6), § 45W, is for tax-exempt entities only.
  function Clause_6417b_IsApplicableCredit(c: BusinessCredit): bool {
    match c.kind
    case RenewableElectricity45(_) => c.facilityPlacedAfter2022
    case CarbonOxide45Q => c.facilityPlacedAfter2022
    case RefuelingProperty30C => true
    case ZeroEmissionNuclear45U => true
    case CleanHydrogen45V => true
    case AdvancedManufacturingProduction45X => true
    case CleanElectricityProduction45Y => true
    case CleanFuelProduction45Z => true
    case Energy48(_) => true
    case AdvancedEnergyProject48C => true
    case CleanElectricityInvestment48E => true
    case _ => false
  }

  // § 39(a)(1)(A): "the taxable year preceding". Paragraphs (3)(B) and (4)(B) substitute 5 and 3 years.
  function Clause_39a_YearsBack(c: BusinessCredit): int {
    if c.kind.MarginalWells45I? then YEARS_BACK_a3B.value
    else if Clause_6417b_IsApplicableCredit(c) then YEARS_BACK_a4B.value
    else 1
  }

  // § 39(a)(1)(B): "a business credit carryforward to each of the 20 taxable years following".
  predicate Clause_39a1B_CarriedForwardTo(c: BusinessCredit, taxYear: int) {
    c.originYear < taxYear <= c.originYear + YEARS_FORWARD_a1B.value
  }

  // § 39(a)(2)(B): the unused credit goes to "each of the other" years "to the extent that such unused credit
  // may not be taken into account" in an earlier one. The other years are after the credit year, or before it
  // when the credit has a longer carryback: a credit of 2028 with 3 years back goes to 2025, then to 2026.
  predicate Clause_39a2_GoesOnTo(c: BusinessCredit, taxYear: int) {
    c.originYear != taxYear && Clause_38a_BelongsTo(c, taxYear)
  }

  // § 38(a): the carryforwards, the current year credit and the carrybacks of the year.
  predicate Clause_38a_BelongsTo(c: BusinessCredit, taxYear: int) {
    c.originYear == taxYear
    || Clause_39a1B_CarriedForwardTo(c, taxYear)
    || taxYear < c.originYear <= taxYear + Clause_39a_YearsBack(c)
  }

  // ---------------------------------------------------------------------------
  // § 38(c)(1): net income tax, net regular tax and the limit of the general class
  // ---------------------------------------------------------------------------

  // "the credits allowable under subparts A and B of this part" (Form 3800 line 10c).
  function Clause_38c1_SubpartAandBCredits(f: Facts): Dollars {
    f.foreignTaxCredit + f.otherSubpartAandBCredits
  }

  // "the sum of the regular tax liability and the tax imposed by section 55, reduced by" (line 11).
  function Clause_38c1_NetIncomeTax(f: Facts): Dollars {
    Pos(f.regularTaxLiability + f.alternativeMinimumTax - Clause_38c1_SubpartAandBCredits(f))
  }

  // "the regular tax liability reduced by the sum of the credits" (line 12).
  function Clause_38c1_NetRegularTax(f: Facts): Dollars {
    Pos(f.regularTaxLiability - Clause_38c1_SubpartAandBCredits(f))
  }

  // § 38(c)(6)(A): $12,500 on a separate return, unless the spouse has no business credit.
  function Clause_38c6A_Threshold(f: Facts): Dollars {
    if f.filingStatus == MFS && f.spouseHasBusinessCredit then THRESHOLD_c6A.value else THRESHOLD_c1B.value
  }

  // § 38(c)(1)(B) (line 13).
  function Clause_38c1B_QuarterOfExcess(f: Facts): Dollars {
    RoundRatio(RATE_c1B.value * Pos(Clause_38c1_NetRegularTax(f) - Clause_38c6A_Threshold(f)), PERCENT)
  }

  // § 38(c)(1)(A) with § 55(b)(1)(A), last sentence: "reduced by the alternative minimum tax foreign
  // tax credit" (line 14). Form 6251 line 10 is the regular tax less the foreign tax credit.
  function Clause_38c1A_TentativeMinimumTax(f: Facts): Dollars {
    MinimumTaxByReading(f, ACTIVE_MINIMUM_TAX_RULE.chosen)
  }

  function MinimumTaxByReading(f: Facts, reading: MinimumTaxReading): Dollars {
    match f.minimumTaxBeforeForeignCredit
    case Amount(before) =>
      (match reading
       case ReducedByForeignTaxCredit => Pos(before - f.amtForeignTaxCredit)
       case Line8LeftBlank =>
         if f.regularTaxLiability - f.foreignTaxCredit >= before then before
         else Pos(before - f.amtForeignTaxCredit))
    case _ => 0
  }

  // Line 16.
  function Clause_38c1_Limit(f: Facts): Dollars {
    Pos(Clause_38c1_NetIncomeTax(f) - Max(Clause_38c1A_TentativeMinimumTax(f), Clause_38c1B_QuarterOfExcess(f)))
  }

  // ---------------------------------------------------------------------------
  // The credits, before the limit of § 38(c)
  // ---------------------------------------------------------------------------

  function TotalOfYear(credits: seq<BusinessCredit>, kind: CreditKind): Dollars {
    if |credits| == 0 then 0
    else (if credits[0].kind == kind && credits[0].originYear == TAX_YEAR then credits[0].amount else 0)
         + TotalOfYear(credits[1..], kind)
  }

  // "the limited amount allowed is allocated pro rata and anything above the limitation is lost".
  function ShareOfMaximum(f: Facts, c: BusinessCredit, amount: Dollars, maximum: Dollars): Dollars {
    var total := TotalOfYear(f.credits, c.kind);
    if total > maximum && total > 0 then RoundRatio(maximum * amount, total) else amount
  }

  // § 44(a): 50 percent of the expenditures over $250 and up to $10,250. Form 3800 line 1e applies
  // the maximum to the total of the taxpayer's own credit and the credits of partnerships.
  function Clause_44a_Maximum(): Dollars {
    RoundRatio(RATE_44a.value * (CEILING_44a.value - FLOOR_44a.value), PERCENT)
  }

  // § 45F(b) (Form 3800 line 1k).
  function Clause_45Fb_Maximum(): Dollars {
    match ACTIVE_CHILD_CARE_RULE.chosen
    case MaximumBefore2026 => MAXIMUM_45F_2025.value
    case MaximumAsAmended => MAXIMUM_45F_AS_AMENDED.value
  }

  function TotalBusinessIncome(credits: seq<BusinessCredit>): Dollars {
    if |credits| == 0 then 0
    else (if credits[0].kind.Research41? && credits[0].originYear == TAX_YEAR
          then Pos(credits[0].businessTaxableIncome) else 0)
         + TotalBusinessIncome(credits[1..])
  }

  // § 41(g): "the amount of tax attributable to that portion of a person's taxable income which is
  // allocable or apportionable to the person's interest in such trade or business or entity". The tax
  // is net income tax (Form 3800 line 11), and "the sum of the fractions ... can't exceed 1".
  function Clause_41g_Limit(f: Facts, c: BusinessCredit): Dollars {
    ResearchLimitByReading(f, c, ACTIVE_FRACTION_RULE.chosen)
  }

  function ResearchLimitByReading(f: Facts, c: BusinessCredit, reading: FractionReading): Dollars {
    var incomes := match reading
      case PartsOfOneIncome => TotalBusinessIncome(f.credits)
      case EachFractionAlone => Pos(c.businessTaxableIncome);
    var whole := Max(f.taxableIncome, incomes);
    if f.taxableIncome <= 0 || whole <= 0 then 0
    else RoundRatio(Clause_38c1_NetIncomeTax(f) * Pos(c.businessTaxableIncome), whole)
  }

  // A current year credit after the limit of its own section, as Form 3800 Part III enters it.
  function Clause_38b_AfterOwnLimit(f: Facts, c: BusinessCredit, amount: Dollars): Dollars {
    match c.kind
    case Research41(_) => Min(amount, Clause_41g_Limit(f, c))
    case DisabledAccess44 => ShareOfMaximum(f, c, amount, Clause_44a_Maximum())
    case EmployerChildCare45F => ShareOfMaximum(f, c, amount, Clause_45Fb_Maximum())
    case _ => amount
  }

  // § 6418(a): the buyer of a credit "(and not the eligible taxpayer) shall be treated as the taxpayer".
  function Clause_6418a_OwnedCredit(c: BusinessCredit, amount: Dollars): Dollars {
    amount - c.sold + c.purchased
  }

  // § 50(a)(5): the carryovers "shall be adjusted" for a recapture.
  function Clause_50a5_AfterRecapture(c: BusinessCredit, amount: Dollars): Dollars {
    RecaptureByReading(c, amount, ACTIVE_RECAPTURE_RULE.chosen)
  }

  function RecaptureByReading(c: BusinessCredit, amount: Dollars, reading: RecaptureReading): Dollars {
    match reading
    case CarryoverIsReduced => Pos(amount - c.recapturedOrAdjusted)
    case WholeColumnF => Pos(amount)
  }

  // § 41(h)(1): the payroll portion "shall not be treated ... as a credit determined under" § 41(a).
  function Clause_41h1_NotInTheLimit(c: BusinessCredit): Dollars {
    match ACTIVE_PAYROLL_RULE.chosen
    case NotABusinessCredit => c.payrollTaxPortion
    case InTheLimitOnly => 0
  }

  // The amount Form 3800 enters on lines 1, 3 to 5, 22, 24, 30 and 33 to 35.
  function Clause_38a_EnteredAmount(f: Facts, c: BusinessCredit): Dollars {
    if !Clause_38a_BelongsTo(c, TAX_YEAR) then 0
    else if c.passive then c.allowedUnder469
    else if c.originYear == TAX_YEAR then Clause_6418a_OwnedCredit(c, Clause_38b_AfterOwnLimit(f, c, c.amount))
    else Clause_50a5_AfterRecapture(c, c.amount)
  }

  // Lines 2, 23 and 32: a passive credit before the limit of § 469.
  function Clause_38a_BeforePassiveLimit(f: Facts, c: BusinessCredit): Dollars {
    if !Clause_38a_BelongsTo(c, TAX_YEAR) then 0
    else if c.originYear == TAX_YEAR then Clause_6418a_OwnedCredit(c, Clause_38b_AfterOwnLimit(f, c, c.amount))
    else c.amount
  }

  // § 38(a): the amount that the limit of § 38(c) is applied to. Never below 0. What § 469 allows of a passive
  // carryover is already after its recapture.
  function Clause_38a_AvailableAmount(f: Facts, c: BusinessCredit): Dollars {
    if !Clause_38a_BelongsTo(c, TAX_YEAR) then 0
    else if c.passive then Pos(c.allowedUnder469)
    else if c.originYear != TAX_YEAR then Clause_50a5_AfterRecapture(c, c.amount)
    else Pos(Clause_6418a_OwnedCredit(c, Clause_38b_AfterOwnLimit(f, c, c.amount)) - Clause_41h1_NotInTheLimit(c))
  }

  // § 38(c)(2)(A)(i) and (c)(4)(A)(i): each class is on its own. The available credits of one class
  // that come before place `n` in the order of use.
  function Clause_38c_AvailableBefore(f: Facts, pool: CreditClass, n: nat): Dollars
    requires n <= |f.credits|
  {
    if n == 0 then 0
    else Clause_38c_AvailableBefore(f, pool, n - 1)
         + (if Clause_38c4B_Class(f.credits[n - 1]) == pool
            then Clause_38a_AvailableAmount(f, f.credits[n - 1]) else 0)
  }

  function Available(f: Facts, pool: CreditClass): Dollars {
    Clause_38c_AvailableBefore(f, pool, |f.credits|)
  }

  // ---------------------------------------------------------------------------
  // § 38(c): the credit allowed in each class
  // ---------------------------------------------------------------------------

  // Line 17.
  function Clause_38c1_AllowedGeneral(f: Facts): Dollars {
    Min(Available(f, General), Clause_38c1_Limit(f))
  }

  // § 38(c)(2)(A)(ii)(I) (line 18).
  function Clause_38c2_ReducedMinimumTax(f: Facts): Dollars {
    RoundRatio(RATE_c2Aii.value * Clause_38c1A_TentativeMinimumTax(f), PERCENT)
  }

  // Line 20: the limitation of § 38(c)(1) "as modified by subclause (I)".
  function Clause_38c2_ModifiedLimit(f: Facts): Dollars {
    Pos(Clause_38c1_NetIncomeTax(f) - Max(Clause_38c2_ReducedMinimumTax(f), Clause_38c1B_QuarterOfExcess(f)))
  }

  // § 38(c)(2)(A)(ii)(II): "reduced by the credit allowed ... (other than the empowerment zone
  // employment credit and the specified credits)" (line 21).
  function Clause_38c2_Limit(f: Facts): Dollars {
    Pos(Clause_38c2_ModifiedLimit(f) - Clause_38c1_AllowedGeneral(f))
  }

  // Line 26.
  function Clause_38c2_AllowedEmpowermentZone(f: Facts): Dollars {
    Min(Available(f, EmpowermentZone), Clause_38c2_Limit(f))
  }

  // § 38(c)(4)(A)(ii)(I): "the tentative minimum tax shall be treated as being zero" (line 27).
  function Clause_38c4_ModifiedLimit(f: Facts): Dollars {
    Pos(Clause_38c1_NetIncomeTax(f) - Clause_38c1B_QuarterOfExcess(f))
  }

  // Line 28.
  function Clause_38c4_AllowedBeforeSpecified(f: Facts): Dollars {
    Clause_38c1_AllowedGeneral(f) + Clause_38c2_AllowedEmpowermentZone(f)
  }

  // § 38(c)(4)(A)(ii)(II): "reduced by the credit allowed ... (other than the specified credits)" (line 29).
  function Clause_38c4_Limit(f: Facts): Dollars {
    Pos(Clause_38c4_ModifiedLimit(f) - Clause_38c4_AllowedBeforeSpecified(f))
  }

  // Line 37.
  function Clause_38c4_AllowedSpecified(f: Facts): Dollars {
    Min(Available(f, Specified), Clause_38c4_Limit(f))
  }

  // § 38(a) (line 38).
  function Clause_38a_AllowedCredit(f: Facts): Dollars {
    Clause_38c4_AllowedBeforeSpecified(f) + Clause_38c4_AllowedSpecified(f)
  }

  function Allowed(f: Facts, pool: CreditClass): Dollars {
    match pool
    case General => Clause_38c1_AllowedGeneral(f)
    case EmpowermentZone => Clause_38c2_AllowedEmpowermentZone(f)
    case Specified => Clause_38c4_AllowedSpecified(f)
  }

  // ---------------------------------------------------------------------------
  // § 39(b) and (c): what each credit uses, and what it leaves
  // ---------------------------------------------------------------------------

  // § 39(c): a carryforward "shall not exceed the amount by which the limitation ... exceeds the sum of
  // the amounts" of earlier years. § 39(b) says the same of a carryback, after the credits of the year.
  // The order of the years holds across all credits of one pool, as the instructions say
  // (credit-ordering-rule). § 39(a)(3) and (4) apply § 39 on its own to some general credits and do not
  // say how those share the one limit of the class.
  function Clause_39bc_Used(f: Facts, i: nat): Dollars
    requires i < |f.credits|
  {
    var pool := Clause_38c4B_Class(f.credits[i]);
    Min(Clause_38a_AvailableAmount(f, f.credits[i]),
        Pos(Allowed(f, pool) - Clause_38c_AvailableBefore(f, pool, i)))
  }

  // § 41(g), second sentence: a research credit over its limit "may be carried to other taxable years
  // under the rules of section 39".
  function Clause_41g_Excess(f: Facts, c: BusinessCredit): Dollars {
    if c.kind.Research41? && !c.passive && c.originYear == TAX_YEAR
    then Pos(c.amount - Clause_41g_Limit(f, c))
    else 0
  }

  // § 39(a)(1): the part of a credit of this year that the limit of § 38(c) leaves.
  function Clause_39a1_UnusedCurrentCredit(f: Facts, i: nat): Dollars
    requires i < |f.credits|
  {
    Clause_38a_AvailableAmount(f, f.credits[i]) - Clause_39bc_Used(f, i)
  }

  // § 39(a)(2)(B): a carryover goes to the next year "to the extent that such unused credit may not be
  // taken into account" before it (Part IV column (i)).
  function Clause_39a2_CarriedToNextYear(f: Facts, i: nat): Dollars
    requires i < |f.credits|
  {
    CarriedByReading(f, i, ACTIVE_LAST_YEAR_RULE.chosen)
  }

  function CarriedByReading(f: Facts, i: nat, reading: LastYearReading): Dollars
    requires i < |f.credits|
  {
    var left := Clause_50a5_LeftAfterUse(
      f.credits[i], Clause_38a_AvailableAmount(f, f.credits[i]) - Clause_39bc_Used(f, i));
    match reading
    case OnlyTheTwentyYears => if Clause_39a2_GoesOnTo(f.credits[i], TAX_YEAR + 1) then left else 0
    case AlwaysToNextYear => left
  }

  // § 50(a)(5): a passive carryover has its recapture behind it when the limit of § 38(c) applies.
  function Clause_50a5_LeftAfterUse(c: BusinessCredit, left: Dollars): Dollars {
    LeftByReading(c, left, ACTIVE_PASSIVE_RECAPTURE_RULE.chosen)
  }

  function LeftByReading(c: BusinessCredit, left: Dollars, reading: PassiveRecaptureReading): Dollars {
    match reading
    case AdjustedOnce => left
    case SubtractedAgain => if c.passive then left - c.recapturedOrAdjusted else left
  }

  // Form 3800 Part V column (k) and Part IV column (i).
  function LeftOf(f: Facts, i: nat): Dollars
    requires i < |f.credits|
  {
    if f.credits[i].originYear == TAX_YEAR
    then Clause_39a1_UnusedCurrentCredit(f, i) + Clause_41g_Excess(f, f.credits[i])
    else Clause_39a2_CarriedToNextYear(f, i)
  }

  // ---------------------------------------------------------------------------
  // Sums over the credits
  // ---------------------------------------------------------------------------

  datatype Timing = Carryforward | CurrentYear | Carryback

  function TimingOf(c: BusinessCredit): Timing {
    if c.originYear < TAX_YEAR then Carryforward else if c.originYear == TAX_YEAR then CurrentYear else Carryback
  }

  // The entered amounts of one class: nonpassive ones of one timing, or the passive ones.
  function EnteredNonpassive(f: Facts, pool: CreditClass, timing: Timing, n: nat): Dollars
    requires n <= |f.credits|
  {
    if n == 0 then 0
    else var c := f.credits[n - 1];
         EnteredNonpassive(f, pool, timing, n - 1)
         + (if Clause_38c4B_Class(c) == pool && !c.passive && TimingOf(c) == timing
            then Clause_38a_EnteredAmount(f, c) else 0)
  }

  function PassiveAllowed(f: Facts, pool: CreditClass, n: nat): Dollars
    requires n <= |f.credits|
  {
    if n == 0 then 0
    else var c := f.credits[n - 1];
         PassiveAllowed(f, pool, n - 1)
         + (if Clause_38c4B_Class(c) == pool && c.passive then Clause_38a_EnteredAmount(f, c) else 0)
  }

  function PassiveBeforeLimit(f: Facts, pool: CreditClass, n: nat): Dollars
    requires n <= |f.credits|
  {
    if n == 0 then 0
    else var c := f.credits[n - 1];
         PassiveBeforeLimit(f, pool, n - 1)
         + (if Clause_38c4B_Class(c) == pool && c.passive then Clause_38a_BeforePassiveLimit(f, c) else 0)
  }

  predicate IsSelected(selection: Selection, c: BusinessCredit) {
    match selection
    case KindOnReturn(ofThisYear, kind, pool) =>
      c.kind == kind && Clause_38c4B_Class(c) == pool && (c.originYear == TAX_YEAR) == ofThisYear
    case KindOfYear(kind, year) => c.kind == kind && c.originYear == year
    case TotalOfClass(ofThisYear, pool) => Clause_38c4B_Class(c) == pool && (c.originYear == TAX_YEAR) == ofThisYear
    case TotalOfAll(ofThisYear) => (c.originYear == TAX_YEAR) == ofThisYear
  }

  predicate IsOfThisYear(selection: Selection) {
    if selection.KindOfYear? then selection.year == TAX_YEAR else selection.ofThisYear
  }

  // Parts III to VI for one credit.
  function ColumnsOf(f: Facts, i: nat): Columns<Dollars>
    requires i < |f.credits|
  {
    var c := f.credits[i];
    var used := Clause_39bc_Used(f, i);
    var left := LeftOf(f, i);
    if c.originYear == TAX_YEAR then
      var figured := Clause_38b_AfterOwnLimit(f, c, c.amount);
      Columns(if c.passive then figured else 0, 0, if c.passive then 0 else figured,
              c.purchased - c.sold, Clause_38a_EnteredAmount(f, c), 0, used, left)
    else
      Columns(if c.passive then c.amount else 0, c.allowedUnder469, if c.passive then 0 else c.amount,
              0, 0, c.recapturedOrAdjusted, used, left)
  }

  function Plus(x: Columns<Dollars>, y: Columns<Dollars>): Columns<Dollars> {
    Columns(x.beforePassiveLimit + y.beforePassiveLimit, x.afterPassiveLimit + y.afterPassiveLimit,
            x.notPassive + y.notPassive, x.transferred + y.transferred, x.combined + y.combined,
            x.recaptured + y.recaptured, x.used + y.used, x.left + y.left)
  }

  function SumOfColumns(f: Facts, selection: Selection, n: nat): Columns<Dollars>
    requires n <= |f.credits|
  {
    if n == 0 then Columns(0, 0, 0, 0, 0, 0, 0, 0)
    else
      var before := SumOfColumns(f, selection, n - 1);
      if IsSelected(selection, f.credits[n - 1]) then Plus(before, ColumnsOf(f, n - 1)) else before
  }

  function SourcesOf(f: Facts, selection: Selection, n: nat): int
    requires n <= |f.credits|
  {
    if n == 0 then 0
    else SourcesOf(f, selection, n - 1) + (if IsSelected(selection, f.credits[n - 1]) then f.credits[n - 1].sources else 0)
  }

  function UnusedCurrent(f: Facts, n: nat): Dollars
    requires n <= |f.credits|
  {
    if n == 0 then 0
    else UnusedCurrent(f, n - 1)
         + (if f.credits[n - 1].originYear == TAX_YEAR then Clause_39a1_UnusedCurrentCredit(f, n - 1) else 0)
  }

  // Lines 6, 25 and 36.
  function Clause_38a_EnteredInClass(f: Facts, pool: CreditClass): Dollars {
    var n := |f.credits|;
    EnteredNonpassive(f, pool, Carryforward, n) + EnteredNonpassive(f, pool, CurrentYear, n)
    + EnteredNonpassive(f, pool, Carryback, n) + PassiveAllowed(f, pool, n)
  }

  function Carrybacks(f: Facts): Dollars {
    var n := |f.credits|;
    EnteredNonpassive(f, General, Carryback, n) + EnteredNonpassive(f, Specified, Carryback, n)
  }

  // ---------------------------------------------------------------------------
  // § 41(h)(2)(C) and § 39(a)(1): the unused credit of the year (Form 6765 line 35)
  // ---------------------------------------------------------------------------

  // "determined before the application of this subsection to the taxable year".
  function TotalExcess(f: Facts, n: nat): Dollars
    requires n <= |f.credits|
  {
    if n == 0 then 0 else TotalExcess(f, n - 1) + Clause_41g_Excess(f, f.credits[n - 1])
  }

  function WithoutPayrollElection(f: Facts): Facts {
    f.(credits := seq(|f.credits|, i requires 0 <= i < |f.credits| => f.credits[i].(payrollTaxPortion := 0)))
  }

  function Clause_39a1_UnusedCreditOfTheYear(f: Facts): Dollars {
    UnusedCreditByReading(WithoutPayrollElection(f), ACTIVE_UNUSED_CREDIT_RULE.chosen)
  }

  function UnusedCreditByReading(before: Facts, reading: UnusedCreditReading): Dollars {
    match reading
    case CurrentYearCreditOnly =>
      UnusedCurrent(before, |before.credits|)
      + (match ACTIVE_EXCESS_RULE.chosen
         case OnlyTheCreditInTheLimit => 0
         case ExcessToo => TotalExcess(before, |before.credits|))
    case CarryforwardsToo =>
      Pos(Clause_38a_EnteredInClass(before, General) + Clause_38a_EnteredInClass(before, EmpowermentZone)
          + Clause_38a_EnteredInClass(before, Specified) - Clause_38a_AllowedCredit(before) - Carrybacks(before))
  }

  function PayrollPortion(credits: seq<BusinessCredit>): Dollars {
    if |credits| == 0 then 0 else credits[0].payrollTaxPortion + PayrollPortion(credits[1..])
  }

  // § 41(h)(4)(B)(i): "$250,000", and "increased by $250,000" for years after 2022 (Form 6765 line 34).
  function Clause_41h4B_LargestElection(taxYear: int): Dollars {
    if taxYear > LAST_YEAR_BEFORE_INCREASE.value then ELECTION_41h4B.value + ELECTION_INCREASE_41h4B.value
    else ELECTION_41h4B.value
  }

  // § 41(h)(2): "the least of" (A) the amount specified in the election, (B) "the credit determined under
  // subsection (a)", which § 41(g) limits, and (C) the business credit carryforward from the year.
  function Clause_41h2_PayrollPortion(f: Facts, c: BusinessCredit): Dollars {
    Min(Min(c.payrollTaxElected, Clause_41h4B_LargestElection(TAX_YEAR)),
        Min(Clause_38b_AfterOwnLimit(f, c, c.amount), Clause_39a1_UnusedCreditOfTheYear(f)))
  }

  function ExpectedPortion(f: Facts, n: nat): Dollars
    requires n <= |f.credits|
  {
    if n == 0 then 0
    else ExpectedPortion(f, n - 1)
         + (if f.credits[n - 1].payrollTaxElected > 0 then Clause_41h2_PayrollPortion(f, f.credits[n - 1]) else 0)
  }

  function Elections(credits: seq<BusinessCredit>): nat {
    if |credits| == 0 then 0 else (if credits[0].payrollTaxElected > 0 then 1 else 0) + Elections(credits[1..])
  }

  // ---------------------------------------------------------------------------
  // Which lines the return fills in
  // ---------------------------------------------------------------------------

  predicate HasEmpowermentZoneCredit(f: Facts) {
    exists i :: 0 <= i < |f.credits| && f.credits[i].kind.EmpowermentZone1396? && f.credits[i].amount > 0
  }

  predicate HasPassiveCredit(f: Facts, pool: CreditClass) {
    exists i :: 0 <= i < |f.credits| && f.credits[i].passive && f.credits[i].amount > 0
                && Clause_38c4B_Class(f.credits[i]) == pool
  }

  predicate HasTransfer(f: Facts) {
    exists i :: 0 <= i < |f.credits| && (f.credits[i].sold > 0 || f.credits[i].purchased > 0)
  }

  // "If zero, skip lines 12 through 15 and enter -0- on line 16" (line 11).
  function Clause_PartII_SkippedWithNoTax(f: Facts, value: Dollars): Entry {
    if Clause_38c1_NetIncomeTax(f) == 0 then Blank else Amount(value)
  }

  // Form 6251 is needed for the credit only when "line 6 (in Part I) of Form 3800 or line 25 of Form 3800
  // is more than zero". Without Form 6251, lines 14 to 16 wait, and line 17 is 0.
  function Clause_PartII_NeedsMinimumTax(f: Facts, value: Dollars): Entry {
    if f.minimumTaxBeforeForeignCredit.NotFigured? then NotFigured else Amount(value)
  }

  // "If you are not required to report any amounts on line 22 or line 24 below, skip lines 18
  // through 25 and enter -0- on line 26."
  function Clause_PartII_SectionB(f: Facts, value: Dollars): Entry {
    if HasEmpowermentZoneCredit(f) then Amount(value) else Blank
  }

  // Lines 3, 24 and 33: "If no credits are allowed, enter -0-". Blank with no passive credit.
  function Clause_PartII_PassiveLine(f: Facts, pool: CreditClass): Entry {
    if HasPassiveCredit(f, pool) then Amount(PassiveAllowed(f, pool, |f.credits|)) else Blank
  }

  // Part IV line 7, column (g).
  function Clause_PartIV_TotalUsed(f: Facts): Dollars {
    TotalUsedByReading(f, ACTIVE_COLUMN_G_RULE.chosen)
  }

  function TotalUsedByReading(f: Facts, reading: ColumnGReading): Dollars {
    var n := |f.credits|;
    match reading
    case AmountUsedAgainstTax => SumOfColumns(f, TotalOfAll(false), n).used
    case SumOfLines33To35 =>
      PassiveAllowed(f, Specified, n) + EnteredNonpassive(f, Specified, Carryforward, n)
      + EnteredNonpassive(f, Specified, Carryback, n)
  }

  // ---------------------------------------------------------------------------
  // The input facts that the module accepts
  // ---------------------------------------------------------------------------

  predicate ValidCredit(c: BusinessCredit) {
    && c.amount >= 0 && c.purchased >= 0 && c.allowedUnder469 >= 0
    && 0 <= c.sold <= c.amount
    && 0 <= c.recapturedOrAdjusted <= c.amount
    && 0 <= c.payrollTaxPortion <= c.amount
    && c.sources >= 0 && c.payrollTaxElected >= 0
    && (c.payrollTaxPortion > 0 ==> c.payrollTaxElected > 0)
    && (c.payrollTaxElected > 0 ==> c.kind.Research41?)
    && (c.recapturedOrAdjusted > 0 ==> c.originYear != TAX_YEAR)
    && (c.allowedUnder469 > 0 ==> c.passive)
    && c.allowedUnder469 <= c.amount - c.recapturedOrAdjusted - c.sold + c.purchased
    && !(c.passive && c.payrollTaxElected > 0)
    && (c.kind.Research41? ==> c.originYear == TAX_YEAR)
  }

  predicate ValidFacts(f: Facts) {
    && f.regularTaxLiability >= 0
    && f.alternativeMinimumTax >= 0
    && f.amtForeignTaxCredit >= 0
    && f.foreignTaxCredit >= 0
    && f.otherSubpartAandBCredits >= 0
    && (forall i :: 0 <= i < |f.credits| ==> ValidCredit(f.credits[i]))
    && InOrderOfUse(f.credits)
    && Elections(f.credits) <= 1
    && (match f.minimumTaxBeforeForeignCredit
        case Amount(before) => before >= 0
        case NotFigured => Clause_38a_EnteredInClass(f, General) == 0 && Clause_38a_EnteredInClass(f, EmpowermentZone) == 0
        case Blank => false)
  }

  // ---------------------------------------------------------------------------
  // The check
  // ---------------------------------------------------------------------------

  datatype LineCheck = LineCheck(clause: string, reason: string, holds: bool, expected: Dollars, actual: Dollars)

  function DollarsOf(entry: Entry): Dollars {
    if entry.Amount? then entry.dollars else 0
  }

  // The line must be exactly this: an amount, a skipped line, or a line that waits.
  function Exactly(clause: string, reason: string, expected: Entry, actual: Entry): LineCheck {
    LineCheck(clause, reason, expected == actual, DollarsOf(expected), DollarsOf(actual))
  }

  // The amount must be this. With nothing to enter, blank and 0 are the same.
  function Dollar(clause: string, reason: string, expected: Dollars, actual: Entry): LineCheck {
    LineCheck(clause, reason, actual == Amount(expected) || (expected == 0 && actual.Blank?), expected, DollarsOf(actual))
  }

  function PartIAndSectionA(f: Facts, r: ReturnSnapshot): seq<LineCheck> {
    var n := |f.credits|;
    [
      Dollar("38(a)/line 1", "current general credits, not passive", EnteredNonpassive(f, General, CurrentYear, n), r.line1),
      Dollar("38(a)/line 2", "passive general credits before § 469", PassiveBeforeLimit(f, General, n), r.line2),
      Exactly("38(a)/line 3", "passive general credits allowed", Clause_PartII_PassiveLine(f, General), r.line3),
      Dollar("38(a)(1)/line 4", "general carryforwards", EnteredNonpassive(f, General, Carryforward, n), r.line4),
      Dollar("38(a)(3)/line 5", "general carrybacks", EnteredNonpassive(f, General, Carryback, n), r.line5),
      Exactly("38(a)/line 6", "general credits", Amount(Clause_38a_EnteredInClass(f, General)), r.line6),
      Exactly("38(c)(1)/line 7", "regular tax liability", Amount(f.regularTaxLiability), r.line7),
      Dollar("38(c)(1)/line 8", "tax imposed by section 55", f.alternativeMinimumTax, r.line8),
      Exactly("38(c)(1)/line 9", "regular tax plus section 55 tax", Amount(f.regularTaxLiability + f.alternativeMinimumTax), r.line9),
      Dollar("38(c)(1)/line 10a", "foreign tax credit", f.foreignTaxCredit, r.line10a),
      Dollar("38(c)(1)/line 10b", "other subpart A and B credits", f.otherSubpartAandBCredits, r.line10b),
      Dollar("38(c)(1)/line 10c", "subpart A and B credits", Clause_38c1_SubpartAandBCredits(f), r.line10c),
      Exactly("38(c)(1)/line 11", "net income tax", Amount(Clause_38c1_NetIncomeTax(f)), r.line11),
      Exactly("38(c)(1)/line 12", "net regular tax liability", Clause_PartII_SkippedWithNoTax(f, Clause_38c1_NetRegularTax(f)), r.line12),
      Exactly("38(c)(1)(B)/line 13", "25 percent of the excess", Clause_PartII_SkippedWithNoTax(f, Clause_38c1B_QuarterOfExcess(f)), r.line13),
      Exactly("38(c)(1)(A)/line 14", "tentative minimum tax",
        if Clause_38c1_NetIncomeTax(f) == 0 then Blank else Clause_PartII_NeedsMinimumTax(f, Clause_38c1A_TentativeMinimumTax(f)), r.line14),
      Exactly("38(c)(1)/line 15", "greater of (A) or (B)",
        if Clause_38c1_NetIncomeTax(f) == 0 then Blank
        else Clause_PartII_NeedsMinimumTax(f, Max(Clause_38c1A_TentativeMinimumTax(f), Clause_38c1B_QuarterOfExcess(f))), r.line15),
      Exactly("38(c)(1)/line 16", "limit of the general credits",
        if Clause_38c1_NetIncomeTax(f) == 0 then Amount(0) else Clause_PartII_NeedsMinimumTax(f, Clause_38c1_Limit(f)), r.line16),
      Exactly("38(c)(1)/line 17", "general credits allowed", Amount(Clause_38c1_AllowedGeneral(f)), r.line17)
    ]
  }

  function SectionB(f: Facts, r: ReturnSnapshot): seq<LineCheck> {
    var n := |f.credits|;
    [
      Exactly("38(c)(2)/line 18", "75 percent of the tentative minimum tax", Clause_PartII_SectionB(f, Clause_38c2_ReducedMinimumTax(f)), r.line18),
      Exactly("38(c)(2)/line 19", "greater of line 13 or 18",
        Clause_PartII_SectionB(f, Max(Clause_38c2_ReducedMinimumTax(f), Clause_38c1B_QuarterOfExcess(f))), r.line19),
      Exactly("38(c)(2)/line 20", "modified limit", Clause_PartII_SectionB(f, Clause_38c2_ModifiedLimit(f)), r.line20),
      Exactly("38(c)(2)/line 21", "limit of the empowerment zone credit", Clause_PartII_SectionB(f, Clause_38c2_Limit(f)), r.line21),
      Dollar("38(c)(2)/line 22", "empowerment zone credit, not passive",
        EnteredNonpassive(f, EmpowermentZone, Carryforward, n) + EnteredNonpassive(f, EmpowermentZone, CurrentYear, n)
        + EnteredNonpassive(f, EmpowermentZone, Carryback, n), r.line22),
      Dollar("38(c)(2)/line 23", "passive empowerment zone credit before § 469", PassiveBeforeLimit(f, EmpowermentZone, n), r.line23),
      Exactly("38(c)(2)/line 24", "passive empowerment zone credit allowed", Clause_PartII_PassiveLine(f, EmpowermentZone), r.line24),
      Exactly("38(c)(2)/line 25", "empowerment zone credit", Clause_PartII_SectionB(f, Clause_38a_EnteredInClass(f, EmpowermentZone)), r.line25),
      Exactly("38(c)(2)/line 26", "empowerment zone credit allowed", Amount(Clause_38c2_AllowedEmpowermentZone(f)), r.line26)
    ]
  }

  function SectionsCAndD(f: Facts, r: ReturnSnapshot): seq<LineCheck> {
    var n := |f.credits|;
    [
      Exactly("38(c)(4)/line 27", "limit with no minimum tax", Amount(Clause_38c4_ModifiedLimit(f)), r.line27),
      Exactly("38(c)(4)/line 28", "credit allowed before the specified credits", Amount(Clause_38c4_AllowedBeforeSpecified(f)), r.line28),
      Exactly("38(c)(4)/line 29", "limit of the specified credits", Amount(Clause_38c4_Limit(f)), r.line29),
      Dollar("38(c)(4)/line 30", "current specified credits, not passive", EnteredNonpassive(f, Specified, CurrentYear, n), r.line30),
      Dollar("38(c)(4)/line 32", "passive specified credits before § 469", PassiveBeforeLimit(f, Specified, n), r.line32),
      Exactly("38(c)(4)/line 33", "passive specified credits allowed", Clause_PartII_PassiveLine(f, Specified), r.line33),
      Dollar("38(c)(4)/line 34", "specified carryforwards", EnteredNonpassive(f, Specified, Carryforward, n), r.line34),
      Dollar("38(c)(4)/line 35", "specified carrybacks", EnteredNonpassive(f, Specified, Carryback, n), r.line35),
      Exactly("38(c)(4)/line 36", "specified credits", Amount(Clause_38a_EnteredInClass(f, Specified)), r.line36),
      Exactly("38(c)(4)/line 37", "specified credits allowed", Amount(Clause_38c4_AllowedSpecified(f)), r.line37),
      Exactly("38(a)/line 38", "credit allowed", Amount(Clause_38a_AllowedCredit(f)), r.line38),
      Dollar("38(a)/schedule 3 line 6a", "credit against the tax", Clause_38a_AllowedCredit(f), r.schedule3Line6a)
    ]
  }

  // One printed row or total. A column that its table does not have is not looked at.
  function TableChecks(f: Facts, row: TableRow): seq<LineCheck> {
    var selection := row.selection;
    var expected := SumOfColumns(f, selection, |f.credits|);
    var used := if selection == TotalOfAll(false) then Clause_PartIV_TotalUsed(f) else expected.used;
    var printed := row.columns;
    if IsOfThisYear(selection) then
      [
        Dollar("38(b)/III(d)", "credit of this year, passive, before the limit of § 469", expected.beforePassiveLimit, printed.beforePassiveLimit),
        Dollar("38(b)/III(e)", "credit of this year, not passive", expected.notPassive, printed.notPassive),
        Dollar("6418(a)/III(f)", "credit bought less credit sold", expected.transferred, printed.transferred),
        Dollar("38(a)(2)/III(g)", "credit of this year after transfers and § 469", expected.combined, printed.combined)
      ]
      + (if selection.KindOfYear? || HasTransfer(f)
         then [Dollar("38(d)/III(i)", "credit of this year used in the order of use", used, printed.used)]
         else [Exactly("38(d)/III(i)", "column (i) is for a return with a transfer or an elective payment", Blank, printed.used)])
      + (if selection.KindOfYear?
         then [Dollar("39(a)(1)/V(k)", "credit of this year left after use", expected.left, printed.left)] else [])
    else
      [
        Dollar("39(a)/IV(d)", "carryover, passive, before the limit of § 469", expected.beforePassiveLimit, printed.beforePassiveLimit),
        Dollar("39(a)/IV(e)", "passive carryover allowed", expected.afterPassiveLimit, printed.afterPassiveLimit),
        Dollar("39(a)/IV(f)", "carryover, not passive", expected.notPassive, printed.notPassive),
        Dollar("39(c)/IV(g)", "carryover used in the order of use", used, printed.used),
        Dollar("50(a)(5)/IV(h)", "carryover recaptured or adjusted", expected.recaptured, printed.recaptured),
        Dollar("39(a)(2)/IV(i)", "carryover to the next year", expected.left, printed.left)
      ]
  }

  function AllTableChecks(f: Facts, rows: seq<TableRow>): seq<LineCheck> {
    if |rows| == 0 then [] else TableChecks(f, rows[0]) + AllTableChecks(f, rows[1..])
  }

  predicate HasRow(rows: seq<TableRow>, selection: Selection) {
    exists i :: 0 <= i < |rows| && rows[i].selection == selection
  }

  // A row with no amount may stay blank: a research credit that § 41(g) limits to 0.
  predicate Prints(sum: Columns<Dollars>) {
    sum.beforePassiveLimit != 0 || sum.notPassive != 0 || sum.transferred != 0
  }

  // Each credit has a row in Part III or IV. "If any of the amounts entered in Part III (aside from totals)
  // are aggregate figures from more than one facility or more than one pass-through entity, provide
  // breakdowns" in Part V, and in Part VI for more than one year.
  predicate Clause_PartV_RowsArePrinted(f: Facts, rows: seq<TableRow>) {
    && (forall i :: 0 <= i < |f.credits| ==>
          var c := f.credits[i];
          var line := KindOnReturn(c.originYear == TAX_YEAR, c.kind, Clause_38c4B_Class(c));
          (Prints(SumOfColumns(f, line, |f.credits|)) ==> HasRow(rows, line)) && (SourcesOf(f, line, |f.credits|) > 1 ==> HasRow(rows, KindOfYear(c.kind, c.originYear))))
    && HasRow(rows, TotalOfAll(true)) && HasRow(rows, TotalOfAll(false))
    && HasRow(rows, TotalOfClass(true, General)) && HasRow(rows, TotalOfClass(false, General))
    && HasRow(rows, TotalOfClass(true, Specified)) && HasRow(rows, TotalOfClass(false, Specified))
    && HasRow(rows, TotalOfClass(false, EmpowermentZone))
  }

  function Others(f: Facts, r: ReturnSnapshot): seq<LineCheck> {
    [
      LineCheck("facts", "the facts are out of range, or the credits are not in the order of use", ValidFacts(f), 1, 0),
      LineCheck("39(a)/rows", "a credit or a total has no row on the return", Clause_PartV_RowsArePrinted(f, r.tables), 1, 0),
      LineCheck("41(h)(2)/form 6765 line 36", "payroll tax credit portion",
        PayrollPortion(f.credits) == ExpectedPortion(f, |f.credits|), ExpectedPortion(f, |f.credits|), PayrollPortion(f.credits)),
      if Elections(f.credits) > 0
      then Exactly("39(a)(1)/form 6765 line 35", "unused credit of the year", Amount(Clause_39a1_UnusedCreditOfTheYear(f)), r.form6765Line35)
      else Dollar("39(a)(1)/form 6765 line 35", "no payroll tax credit election", 0, r.form6765Line35)
    ]
  }

  function LineChecks(f: Facts, r: ReturnSnapshot): seq<LineCheck> {
    Others(f, r) + PartIAndSectionA(f, r) + SectionB(f, r) + SectionsCAndD(f, r) + AllTableChecks(f, r.tables)
  }

  predicate ReturnObeys_IRC_038(f: Facts, r: ReturnSnapshot) {
    forall i :: 0 <= i < |LineChecks(f, r)| ==> LineChecks(f, r)[i].holds
  }

  function Violations(checks: seq<LineCheck>): seq<ClauseViolation>
    ensures |Violations(checks)| == 0 <==> (forall i :: 0 <= i < |checks| ==> checks[i].holds)
  {
    if |checks| == 0 then []
    else
      var first := checks[0];
      (if first.holds then []
       else [ClauseViolation("IRC_038", first.clause, first.reason, first.expected, first.actual)])
      + Violations(checks[1..])
  }

  function Check_IRC_038(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_IRC_038(f, r)| == 0 <==> ReturnObeys_IRC_038(f, r)
  {
    Violations(LineChecks(f, r))
  }

  // ---------------------------------------------------------------------------
  // What the rules guarantee
  // ---------------------------------------------------------------------------

  lemma Lemma_AvailableNonNeg(f: Facts, pool: CreditClass, n: nat, m: nat)
    requires n <= m <= |f.credits|
    ensures 0 <= Clause_38c_AvailableBefore(f, pool, n) <= Clause_38c_AvailableBefore(f, pool, m)
    decreases m
  {
    if m > 0 {
      Lemma_AvailableNonNeg(f, pool, if n < m then n else m - 1, m - 1);
    }
  }

  function UsedInClass(f: Facts, pool: CreditClass, n: nat): Dollars
    requires n <= |f.credits|
  {
    if n == 0 then 0
    else UsedInClass(f, pool, n - 1)
         + (if Clause_38c4B_Class(f.credits[n - 1]) == pool then Clause_39bc_Used(f, n - 1) else 0)
  }

  lemma Lemma_UsedSoFar(f: Facts, pool: CreditClass, n: nat)
    requires n <= |f.credits|
    ensures UsedInClass(f, pool, n) == Min(Clause_38c_AvailableBefore(f, pool, n), Allowed(f, pool))
  {
    Lemma_AvailableNonNeg(f, pool, 0, n);
    Lemma_AvailableNonNeg(f, pool, 0, |f.credits|);
    if n > 0 {
      Lemma_UsedSoFar(f, pool, n - 1);
      Lemma_AvailableNonNeg(f, pool, 0, n - 1);
    }
  }

  // Conservation: the credits of a class use exactly the credit allowed in that class. No credit
  // uses the limit of another class (§ 38(c)(2)(A)(i) and (c)(4)(A)(i)).
  lemma Theorem_EachClassUsesItsOwnLimit(f: Facts, pool: CreditClass)
    ensures UsedInClass(f, pool, |f.credits|) == Allowed(f, pool)
  {
    Lemma_AvailableNonNeg(f, pool, 0, |f.credits|);
    Lemma_UsedSoFar(f, pool, |f.credits|);
  }

  // When the general limit is 0, every general carryforward stays, whatever the specified credits use.
  lemma Theorem_NoGeneralLimitNoGeneralUse(f: Facts, i: nat)
    requires i < |f.credits|
    requires Clause_38c4B_Class(f.credits[i]) == General
    requires Clause_38c1_Limit(f) == 0
    ensures Clause_39bc_Used(f, i) == 0
  {
    Lemma_AvailableNonNeg(f, General, 0, i);
    Lemma_AvailableNonNeg(f, General, 0, |f.credits|);
  }

  // The credit allowed is at most net income tax less 25 percent of the excess, so § 38(c)(1)(B)
  // binds all three classes together, and each class is allowed at least 0.
  lemma Theorem_CreditWithinTheTax(f: Facts)
    ensures 0 <= Clause_38c1_AllowedGeneral(f)
    ensures 0 <= Clause_38c2_AllowedEmpowermentZone(f)
    ensures 0 <= Clause_38c4_AllowedSpecified(f)
    ensures Clause_38a_AllowedCredit(f) <= Clause_38c4_ModifiedLimit(f) <= Clause_38c1_NetIncomeTax(f)
  {
    var n := |f.credits|;
    Lemma_AvailableNonNeg(f, General, 0, n);
    Lemma_AvailableNonNeg(f, EmpowermentZone, 0, n);
    Lemma_AvailableNonNeg(f, Specified, 0, n);
    RoundRatioNonNeg(RATE_c1B.value * Pos(Clause_38c1_NetRegularTax(f) - Clause_38c6A_Threshold(f)), PERCENT);
    var tmt := Clause_38c1A_TentativeMinimumTax(f);
    RoundRatioNonNeg(RATE_c2Aii.value * Pos(tmt), PERCENT);
    if tmt >= 0 {
      assert Clause_38c2_ReducedMinimumTax(f) <= tmt;
    }
  }

  // § 38(c)(2): with a tentative minimum tax equal to the net income tax and no excess over $25,000,
  // the empowerment zone credit can offset a quarter of the minimum tax. The general credits offset none.
  lemma Theorem_EmpowermentZoneOffsetsAQuarter(f: Facts)
    requires Clause_38c1A_TentativeMinimumTax(f) == Clause_38c1_NetIncomeTax(f)
    requires Clause_38c1B_QuarterOfExcess(f) == 0
    ensures Clause_38c1_AllowedGeneral(f) == 0
    ensures Clause_38c2_Limit(f) == Clause_38c1_NetIncomeTax(f) - Clause_38c2_ReducedMinimumTax(f)
  {
    Lemma_AvailableNonNeg(f, General, 0, |f.credits|);
    RoundRatioNonNeg(RATE_c2Aii.value * Clause_38c1_NetIncomeTax(f), PERCENT);
  }

  // § 39(a)(2)(A), (3)(C)(i) and (4)(C)(i) state the total of the years back and the years forward.
  lemma Theorem_TotalOfTheYears(c: BusinessCredit)
    ensures c.kind.MarginalWells45I?
      ==> Clause_39a_YearsBack(c) + YEARS_FORWARD_a1B.value == ALL_YEARS_a3C.value
    ensures !c.kind.MarginalWells45I? && Clause_6417b_IsApplicableCredit(c)
      ==> Clause_39a_YearsBack(c) + YEARS_FORWARD_a1B.value == ALL_YEARS_a4C.value
    ensures !c.kind.MarginalWells45I? && !Clause_6417b_IsApplicableCredit(c)
      ==> Clause_39a_YearsBack(c) + YEARS_FORWARD_a1B.value == ALL_YEARS_a2A.value
  {}

  // § 44(a) gives the $5,000 that the instructions print for line 1e.
  lemma Theorem_DisabledAccessMaximum()
    ensures Clause_44a_Maximum() == LINE_1E_MAXIMUM.value
  {}

  // 38-PAYROLL-PORTION: the two readings allow the same credit while the class has the portion unused.
  lemma Theorem_PayrollReadingsAgree(available: Dollars, portion: Dollars, limit: Dollars)
    requires 0 <= portion <= available - Min(available, limit)
    ensures Min(available - portion, limit) == Min(available, limit)
  {}

  // They differ when the class uses all its credits: the form then allows the portion twice, once here
  // and once against payroll tax.
  lemma Theorem_PayrollReadingsDiverge(available: Dollars, portion: Dollars, limit: Dollars)
    requires 0 <= available <= limit && 0 < portion <= available
    ensures Min(available - portion, limit) == Min(available, limit) - portion
  {}

  // ---------------------------------------------------------------------------
  // Where the two readings of each conflict differ
  // ---------------------------------------------------------------------------

  function Credit(kind: CreditKind, year: int, amount: Dollars): BusinessCredit {
    BusinessCredit(kind, year, 1, amount, 0, 0, 0, 0, 0, 0, false, false, 0)
  }

  // Regular tax and tentative minimum tax are equal, so the general limit is 0.
  function NoGeneralLimit(tax: Dollars, credits: seq<BusinessCredit>): Facts {
    Facts(Single, false, tax, 0, Amount(tax), 0, 0, 0, tax, credits)
  }

  // Each class on its own: a specified credit of this year is used, and an older general carryforward
  // is not. One order of use across the classes would use the carryforward instead.
  lemma Theorem_OlderGeneralCarryforwardStays(tax: Dollars, carryforward: Dollars, current: Dollars)
    requires 0 <= current <= tax && tax <= THRESHOLD_c1B.value && 0 <= carryforward
    ensures
      var f := NoGeneralLimit(tax, [Credit(OrphanDrug45C, TAX_YEAR - 1, carryforward), Credit(WorkOpportunity51, TAX_YEAR, current)]);
      && Clause_38a_AllowedCredit(f) == current
      && Clause_39bc_Used(f, 0) == 0 && Clause_39a2_CarriedToNextYear(f, 0) == carryforward
      && Clause_39bc_Used(f, 1) == current && Clause_39a1_UnusedCurrentCredit(f, 1) == 0
      // 38-CARRYOVER-SCOPE: nothing of this year is unused. The instructions count the carryforward.
      && UnusedCreditByReading(f, CurrentYearCreditOnly) == 0
      && UnusedCreditByReading(f, CarryforwardsToo) == carryforward
  {
    var f := NoGeneralLimit(tax, [Credit(OrphanDrug45C, TAX_YEAR - 1, carryforward), Credit(WorkOpportunity51, TAX_YEAR, current)]);
    assert |f.credits| == 1 + 1;
    assert Clause_38c1B_QuarterOfExcess(f) == 0;
    assert Clause_38c1_Limit(f) == 0;
    assert Clause_38c_AvailableBefore(f, General, 0) == 0;
    assert Clause_38c_AvailableBefore(f, General, 1) == carryforward;
    assert Clause_38c_AvailableBefore(f, General, 1 + 1) == carryforward;
    assert Clause_38c_AvailableBefore(f, EmpowermentZone, 1) == 0;
    assert Clause_38c_AvailableBefore(f, EmpowermentZone, 1 + 1) == 0;
    assert Clause_38c_AvailableBefore(f, Specified, 1) == 0;
    assert Clause_38c_AvailableBefore(f, Specified, 1 + 1) == current;
    assert UnusedCurrent(f, 1) == 0;
    assert forall pool: CreditClass, timing: Timing :: EnteredNonpassive(f, pool, timing, 0) == 0;
    assert forall pool: CreditClass, timing: Timing ::
        EnteredNonpassive(f, pool, timing, 1)
        == (if pool == General && timing == Carryforward then carryforward else 0);
    assert forall pool: CreditClass :: PassiveAllowed(f, pool, 0) == 0 && PassiveAllowed(f, pool, 1) == 0;
    assert forall pool: CreditClass :: PassiveAllowed(f, pool, |f.credits|) == 0;
    assert forall pool: CreditClass, timing: Timing ::
        EnteredNonpassive(f, pool, timing, |f.credits|)
        == (if pool == General && timing == Carryforward then carryforward
            else if pool == Specified && timing == CurrentYear then current else 0);
    assert Clause_38a_EnteredInClass(f, General) == carryforward;
    assert Clause_38a_EnteredInClass(f, EmpowermentZone) == 0;
    assert Clause_38a_EnteredInClass(f, Specified) == current;
    assert Carrybacks(f) == 0;
  }

  // 38-PART-IV-COLUMN-G: the sum of lines 33 to 35 leaves out a general carryforward that is used.
  lemma Lemma_ColumnGReadingsDiverge(tax: Dollars, carryforward: Dollars)
    requires 0 < carryforward <= tax <= THRESHOLD_c1B.value
    ensures
      var f := NoGeneralLimit(tax, [Credit(OrphanDrug45C, TAX_YEAR - 1, carryforward)]).(minimumTaxBeforeForeignCredit := Amount(0));
      TotalUsedByReading(f, AmountUsedAgainstTax) == carryforward && TotalUsedByReading(f, SumOfLines33To35) == 0
  {
    var f := NoGeneralLimit(tax, [Credit(OrphanDrug45C, TAX_YEAR - 1, carryforward)]).(minimumTaxBeforeForeignCredit := Amount(0));
    assert |f.credits| == 1;
    assert Clause_38c_AvailableBefore(f, General, 0) == 0;
    assert Clause_38c_AvailableBefore(f, General, 1) == carryforward;
    assert Clause_38c1_Limit(f) == tax;
    assert Clause_39bc_Used(f, 0) == carryforward;
    assert SumOfColumns(f, TotalOfAll(false), 0).used == 0;
    assert forall pool: CreditClass :: PassiveAllowed(f, pool, 0) == 0;
    assert forall pool: CreditClass, timing: Timing :: EnteredNonpassive(f, pool, timing, 0) == 0;
    assert forall pool: CreditClass :: PassiveAllowed(f, pool, |f.credits|) == 0;
    assert forall pool: CreditClass, timing: Timing :: pool != General ==> EnteredNonpassive(f, pool, timing, |f.credits|) == 0;
    assert SumOfColumns(f, TotalOfAll(false), 1).used == carryforward;
    assert SumOfColumns(f, TotalOfAll(false), |f.credits|).used == carryforward;
  }

  // 39-COLUMN-I-LAST-YEAR: a credit in its twentieth year is not carried further.
  lemma Lemma_LastYearReadingsDiverge(tax: Dollars, carryforward: Dollars)
    requires 0 <= tax && 0 < carryforward
    ensures
      var f := NoGeneralLimit(tax, [Credit(OrphanDrug45C, TAX_YEAR - YEARS_FORWARD_a1B.value, carryforward)]);
      CarriedByReading(f, 0, OnlyTheTwentyYears) == 0 && CarriedByReading(f, 0, AlwaysToNextYear) == carryforward
  {
    var f := NoGeneralLimit(tax, [Credit(OrphanDrug45C, TAX_YEAR - YEARS_FORWARD_a1B.value, carryforward)]);
    RoundRatioNonNeg(RATE_c1B.value * Pos(Clause_38c1_NetRegularTax(f) - Clause_38c6A_Threshold(f)), PERCENT);
    assert Clause_38c1_Limit(f) == 0;
    Theorem_NoGeneralLimitNoGeneralUse(f, 0);
  }

  // § 39(a)(4)(B) and (a)(2)(B): a § 48 credit of 2028 that 2025 cannot use goes on to 2026. Both readings of
  // 39-COLUMN-I-LAST-YEAR agree on it.
  lemma Theorem_ThreeYearCarrybackGoesOn(f: Facts, i: nat)
    requires i < |f.credits|
    requires f.credits[i].kind == Energy48(true)
    requires f.credits[i].originYear == TAX_YEAR + YEARS_BACK_a4B.value
    ensures CarriedByReading(f, i, OnlyTheTwentyYears) == CarriedByReading(f, i, AlwaysToNextYear)
  {}

  // § 41(h)(2)(B) with § 41(g): a business with no taxable income has no payroll tax credit.
  lemma Theorem_NoIncomeNoPayrollCredit(f: Facts, c: BusinessCredit)
    requires c.kind.Research41? && c.businessTaxableIncome <= 0 && c.payrollTaxElected >= 0
    requires Clause_39a1_UnusedCreditOfTheYear(f) >= 0 && c.amount >= 0
    ensures Clause_41h2_PayrollPortion(f, c) == 0
  {}

  // 38-LINE-14-AMT-FTC: the readings agree unless line 8 is left blank and there is a credit.
  lemma Lemma_MinimumTaxReadings(f: Facts)
    requires f.minimumTaxBeforeForeignCredit.Amount?
    requires f.minimumTaxBeforeForeignCredit.dollars >= 0 && f.amtForeignTaxCredit >= 0
    ensures MinimumTaxByReading(f, ReducedByForeignTaxCredit) <= MinimumTaxByReading(f, Line8LeftBlank)
    ensures f.amtForeignTaxCredit == 0
            || f.regularTaxLiability - f.foreignTaxCredit < f.minimumTaxBeforeForeignCredit.dollars
      ==> MinimumTaxByReading(f, ReducedByForeignTaxCredit) == MinimumTaxByReading(f, Line8LeftBlank)
  {}

  // § 50(a)(5): a recapture comes off one time. The limit starts from the same amount as lines 3 to 5, and that
  // is never more than the carryover less the recapture.
  lemma Theorem_RecaptureComesOffOnce(f: Facts, c: BusinessCredit)
    requires ValidCredit(c) && Clause_38a_BelongsTo(c, TAX_YEAR) && c.originYear != TAX_YEAR && c.sold == c.purchased
    ensures Clause_38a_AvailableAmount(f, c) == Clause_38a_EnteredAmount(f, c)
    ensures Clause_38a_AvailableAmount(f, c) <= c.amount - c.recapturedOrAdjusted
  {}

  // 41G-SUM-OF-FRACTIONS: the readings agree while the incomes of the businesses add to no more than the
  // taxable income.
  lemma Lemma_FractionReadings(f: Facts, c: BusinessCredit)
    requires TotalBusinessIncome(f.credits) <= f.taxableIncome && Pos(c.businessTaxableIncome) <= f.taxableIncome
    ensures ResearchLimitByReading(f, c, PartsOfOneIncome) == ResearchLimitByReading(f, c, EachFractionAlone)
  {}

  // 38-RECAPTURED-CARRYOVER: the readings differ by the recaptured amount.
  lemma Lemma_RecaptureReadingsDiverge(c: BusinessCredit, amount: Dollars)
    requires 0 <= c.recapturedOrAdjusted <= amount
    ensures RecaptureByReading(c, amount, WholeColumnF) - RecaptureByReading(c, amount, CarryoverIsReduced) == c.recapturedOrAdjusted
  {}


  // ---------------------------------------------------------------------------
  // Citations and scope
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<ClauseCitation> {
    [
      ClauseCitation("Clause_38c4B_Class", [
        IrsSourceIds.USC_s38__c_2, IrsSourceIds.USC_s38__c_4_B, IrsSourceIds.USC_s38__c_4_B_i,
        IrsSourceIds.USC_s38__c_4_B_ii, IrsSourceIds.USC_s38__c_4_B_iii, IrsSourceIds.USC_s38__c_4_B_iv,
        IrsSourceIds.USC_s38__c_4_B_v, IrsSourceIds.USC_s38__c_4_B_vi, IrsSourceIds.USC_s38__c_4_B_vii,
        IrsSourceIds.USC_s38__c_4_B_viii, IrsSourceIds.USC_s38__c_4_B_ix, IrsSourceIds.USC_s38__c_4_B_x,
        IrsSourceIds.USC_s38__c_4_B_xi, IrsSourceIds.USC_s38__c_4_B_xii,
        IrsSourceIds.CORPUS_irs_3800_face_2025__face_part_iv_2__b01
      ]),
      ClauseCitation("Clause_38d1_Place", [IrsSourceIds.USC_s38__d, IrsSourceIds.USC_s38__b, IrsSourceIds.USC_s38__b_1, IrsSourceIds.USC_s38__b_2, IrsSourceIds.USC_s38__b_3, IrsSourceIds.USC_s38__b_4, IrsSourceIds.USC_s38__b_5, IrsSourceIds.USC_s38__b_6, IrsSourceIds.USC_s38__b_7, IrsSourceIds.USC_s38__b_8, IrsSourceIds.USC_s38__b_9, IrsSourceIds.USC_s38__b_10, IrsSourceIds.USC_s38__b_11, IrsSourceIds.USC_s38__b_12, IrsSourceIds.USC_s38__b_13, IrsSourceIds.USC_s38__b_14, IrsSourceIds.USC_s38__b_15, IrsSourceIds.USC_s38__b_16, IrsSourceIds.USC_s38__b_17, IrsSourceIds.USC_s38__b_18, IrsSourceIds.USC_s38__b_19, IrsSourceIds.USC_s38__b_20, IrsSourceIds.USC_s38__b_21, IrsSourceIds.USC_s38__b_22, IrsSourceIds.USC_s38__b_23, IrsSourceIds.USC_s38__b_24, IrsSourceIds.USC_s38__b_25, IrsSourceIds.USC_s38__b_26, IrsSourceIds.USC_s38__b_27, IrsSourceIds.USC_s38__b_28, IrsSourceIds.USC_s38__b_29, IrsSourceIds.USC_s38__b_30, IrsSourceIds.USC_s38__b_31, IrsSourceIds.USC_s38__b_32, IrsSourceIds.USC_s38__b_33, IrsSourceIds.USC_s38__b_34, IrsSourceIds.USC_s38__b_35, IrsSourceIds.USC_s38__b_36, IrsSourceIds.USC_s38__b_37, IrsSourceIds.USC_s38__b_38, IrsSourceIds.USC_s38__b_39, IrsSourceIds.USC_s38__b_40, IrsSourceIds.USC_s38__b_41]),
      ClauseCitation("Clause_38d2_PlaceInSection46", [
        IrsSourceIds.USC_s38__d, IrsSourceIds.USC_s46__1, IrsSourceIds.USC_s46__2, IrsSourceIds.USC_s46__3,
        IrsSourceIds.USC_s46__4, IrsSourceIds.USC_s46__5, IrsSourceIds.USC_s46__6, IrsSourceIds.USC_s46__7
      ]),
      ClauseCitation("Clause_38d_UsedBefore", [
        IrsSourceIds.USC_s38__d, IrsSourceIds.USC_s39__b, IrsSourceIds.USC_s39__c,
        IrsSourceIds.CORPUS_irs_3800_inst_2025__credit_ordering_rule__b01
      ]),
      ClauseCitation("Clause_6417b_IsApplicableCredit", [
        IrsSourceIds.USC_s39__a_4, IrsSourceIds.USC_s6417__b, IrsSourceIds.USC_s6417__b_1, IrsSourceIds.USC_s6417__b_2,
        IrsSourceIds.USC_s6417__b_3, IrsSourceIds.USC_s6417__b_4, IrsSourceIds.USC_s6417__b_5, IrsSourceIds.USC_s6417__b_6,
        IrsSourceIds.USC_s6417__b_7, IrsSourceIds.USC_s6417__b_8, IrsSourceIds.USC_s6417__b_9, IrsSourceIds.USC_s6417__b_10,
        IrsSourceIds.USC_s6417__b_11, IrsSourceIds.USC_s6417__b_12
      ]),
      ClauseCitation("Clause_39a_YearsBack", [IrsSourceIds.USC_s39__a_1, IrsSourceIds.USC_s39__a_3, IrsSourceIds.USC_s39__a_4]),
      ClauseCitation("Clause_39a1B_CarriedForwardTo", [IrsSourceIds.USC_s39__a_1]),
      ClauseCitation("Clause_38a_BelongsTo", [IrsSourceIds.USC_s38__a, IrsSourceIds.USC_s39__a_1]),
      ClauseCitation("Clause_38c1_SubpartAandBCredits", [IrsSourceIds.USC_s38__c_1, IrsSourceIds.CORPUS_irs_3800_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_38c1_NetIncomeTax", [IrsSourceIds.USC_s38__c_1, IrsSourceIds.CORPUS_irs_3800_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_38c1_NetRegularTax", [IrsSourceIds.USC_s38__c_1, IrsSourceIds.CORPUS_irs_3800_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_38c6A_Threshold", [IrsSourceIds.USC_s38__c_6_A]),
      ClauseCitation("Clause_38c1B_QuarterOfExcess", [IrsSourceIds.USC_s38__c_1, IrsSourceIds.CORPUS_irs_3800_face_2025__face_part_ii__b02]),
      ClauseCitation("Clause_38c1A_TentativeMinimumTax", [
        IrsSourceIds.USC_s38__c_1, IrsSourceIds.USC_s55__b_1_A,
        IrsSourceIds.CORPUS_irs_6251_inst_2025__line_8_alternative_minimum_tax_foreign_tax__b01
      ]),
      ClauseCitation("Clause_38c1_Limit", [IrsSourceIds.USC_s38__c_1, IrsSourceIds.CORPUS_irs_3800_face_2025__face_part_ii__b02]),
      ClauseCitation("Clause_44a_Maximum", [IrsSourceIds.USC_s44__a, IrsSourceIds.CORPUS_irs_3800_inst_2025__line_1e__b01]),
      ClauseCitation("Clause_45Fb_Maximum", [IrsSourceIds.USC_s45f__b, IrsSourceIds.CORPUS_irs_3800_inst_2025__line_1k__b01]),
      ClauseCitation("Clause_41g_Limit", [
        IrsSourceIds.USC_s41__g, IrsSourceIds.CORPUS_irs_3800_inst_2025__lines_1c_and_4i__b01,
        IrsSourceIds.CORPUS_irs_3800_inst_2025__lines_1c_and_4i__b02,
        IrsSourceIds.CFR_s1_41_7__c, IrsSourceIds.CFR_s1_53_3__c
      ]),
      ClauseCitation("Clause_41g_Excess", [IrsSourceIds.USC_s41__g]),
      ClauseCitation("Clause_38b_AfterOwnLimit", [IrsSourceIds.USC_s38__b, IrsSourceIds.USC_s41__g, IrsSourceIds.USC_s44__a]),
      ClauseCitation("Clause_6418a_OwnedCredit", [IrsSourceIds.USC_s6418__a]),
      ClauseCitation("Clause_50a5_AfterRecapture", [IrsSourceIds.USC_s50__a_5, IrsSourceIds.CORPUS_irs_3800_inst_2025__carryback_and_carryforward_of__b01]),
      ClauseCitation("Clause_50a5_LeftAfterUse", [
        IrsSourceIds.USC_s50__a_5, IrsSourceIds.CORPUS_irs_8582cr_inst_2025__prior_year_unallowed_credits__b01,
        IrsSourceIds.CORPUS_irs_3800_inst_2025__part_iv_2__b04
      ]),
      ClauseCitation("Clause_41h1_NotInTheLimit", [IrsSourceIds.USC_s41__h_1, IrsSourceIds.CORPUS_irs_3800_inst_2025__carryback_and_carryforward_of__b04]),
      ClauseCitation("Clause_38a_EnteredAmount", [IrsSourceIds.USC_s38__a, IrsSourceIds.CORPUS_irs_3800_face_2025__face_part_i__b01]),
      ClauseCitation("Clause_38a_BeforePassiveLimit", [IrsSourceIds.CORPUS_irs_3800_face_2025__face_part_i__b01]),
      ClauseCitation("Clause_38a_AvailableAmount", [IrsSourceIds.USC_s38__a]),
      ClauseCitation("Clause_38a_EnteredInClass", [IrsSourceIds.USC_s38__a, IrsSourceIds.CORPUS_irs_3800_face_2025__face_part_i__b01]),
      ClauseCitation("Clause_38c_AvailableBefore", [IrsSourceIds.USC_s38__c_2, IrsSourceIds.USC_s38__c_4_A]),
      ClauseCitation("Clause_38c1_AllowedGeneral", [IrsSourceIds.USC_s38__c_1]),
      ClauseCitation("Clause_38c2_ReducedMinimumTax", [IrsSourceIds.USC_s38__c_2]),
      ClauseCitation("Clause_38c2_ModifiedLimit", [IrsSourceIds.USC_s38__c_2]),
      ClauseCitation("Clause_38c2_Limit", [IrsSourceIds.USC_s38__c_2]),
      ClauseCitation("Clause_38c2_AllowedEmpowermentZone", [IrsSourceIds.USC_s38__c_2]),
      ClauseCitation("Clause_38c4_ModifiedLimit", [IrsSourceIds.USC_s38__c_4_A]),
      ClauseCitation("Clause_38c4_AllowedBeforeSpecified", [IrsSourceIds.USC_s38__c_4_A]),
      ClauseCitation("Clause_38c4_Limit", [IrsSourceIds.USC_s38__c_4_A]),
      ClauseCitation("Clause_38c4_AllowedSpecified", [IrsSourceIds.USC_s38__c_4_A]),
      ClauseCitation("Clause_38a_AllowedCredit", [IrsSourceIds.USC_s38__a, IrsSourceIds.CORPUS_irs_3800_face_2025__face_part_ii_2__b03]),
      ClauseCitation("Clause_39bc_Used", [
        IrsSourceIds.USC_s39__b, IrsSourceIds.USC_s39__c, IrsSourceIds.USC_s38__c_2, IrsSourceIds.USC_s38__c_4_A,
        IrsSourceIds.CORPUS_irs_3800_inst_2025__credit_ordering_rule__b01
      ]),
      ClauseCitation("Clause_39a1_UnusedCurrentCredit", [IrsSourceIds.USC_s39__a_1, IrsSourceIds.CORPUS_irs_3800_inst_2025__part_v_3__b04]),
      ClauseCitation("Clause_39a2_CarriedToNextYear", [IrsSourceIds.USC_s39__a_1, IrsSourceIds.USC_s39__a_2, IrsSourceIds.CORPUS_irs_3800_face_2025__face_part_iv__b01]),
      ClauseCitation("Clause_39a1_UnusedCreditOfTheYear", [IrsSourceIds.USC_s39__a_1, IrsSourceIds.USC_s41__g, IrsSourceIds.CORPUS_irs_6765_inst_2025__line_44__b01]),
      ClauseCitation("Clause_41h2_PayrollPortion", [
        IrsSourceIds.USC_s41__h_2, IrsSourceIds.USC_s41__g, IrsSourceIds.CORPUS_irs_6765_face_2025__face_page_2__b03
      ]),
      ClauseCitation("Clause_41h4B_LargestElection", [IrsSourceIds.USC_s41__h_4_B]),
      ClauseCitation("Clause_39a2_GoesOnTo", [IrsSourceIds.USC_s39__a_2, IrsSourceIds.USC_s39__a_3, IrsSourceIds.USC_s39__a_4]),
      ClauseCitation("Clause_PartII_SkippedWithNoTax", [IrsSourceIds.CORPUS_irs_3800_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_PartII_NeedsMinimumTax", [IrsSourceIds.CORPUS_irs_6251_inst_2025__who_must_file__b01]),
      ClauseCitation("Clause_PartII_SectionB", [IrsSourceIds.CORPUS_irs_3800_face_2025__face_part_ii_2__b01]),
      ClauseCitation("Clause_PartII_PassiveLine", [
        IrsSourceIds.CORPUS_irs_3800_inst_2025__line_3__b01, IrsSourceIds.CORPUS_irs_3800_inst_2025__line_24__b02,
        IrsSourceIds.CORPUS_irs_3800_inst_2025__line_33__b01
      ]),
      ClauseCitation("Clause_PartIV_TotalUsed", [IrsSourceIds.USC_s39__c, IrsSourceIds.CORPUS_irs_3800_face_2025__face_part_iv_3__b01]),
      ClauseCitation("Clause_PartV_RowsArePrinted", [
        IrsSourceIds.CORPUS_irs_3800_inst_2025__part_v_3__b01, IrsSourceIds.CORPUS_irs_3800_inst_2025__part_iii_4__b01
      ])
    ]
  }

  function Coverage(): ModuleCoverage {
    ModuleCoverage(
      moduleName := "IRC_038_GeneralBusinessCredit",
      coveredSections := [IrsSourceIds.SEC_USC_s38, IrsSourceIds.SEC_USC_s39],
      clauseCitations := ClauseCitations(),
      outOfScope := [
        OutOfScopeBlock(IrsSourceIds.USC_s38__c_3, "Repealed by Pub. L. 115-141. The block holds no rule."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__c_5, "The $50,000,000 gross receipts test. Its result is an input: the answer on the Schedule K-1 research credit, or Form 6765 for the taxpayer's own research. This module does not check the test. The engine figures it for Form 6765."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__c_6_B, "Controlled groups under § 1563(a) are groups of corporations. The module is for individuals."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__c_6_C, "The persons of former § 46(e)(1) are mutual savings institutions, regulated investment companies and real estate investment trusts, not individuals."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__c_6_D, "Estates and trusts file Form 1041. The module is for Form 1040 and does not reduce the $25,000."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__c_6_E, "Corporations file Form 1120. The module is for Form 1040."),
        OutOfScopeBlock(IrsSourceIds.USC_s39__d, "No carryback to a year before the credit was first allowable. Every credit in this module was allowable in 2025, but a part that Congress added for 2026 was not. Neither this module nor the engine tests a carryback from 2026 for such a part.")
      ]
    )
  }
}
