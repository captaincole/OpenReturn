/*
 * IRC § 36B: the premium tax credit, and the repayment of excess advance payments (Form 8962).
 * Tax year 2025.
 *
 * The credit is the sum of one amount for each coverage month (§ 36B(b)(1)). The module figures each
 * month. Form 8962 line 11 is a short way for twelve equal months, and the module follows line 10
 * to know when a return uses it.
 *
 * The library holds § 36B as Pub. L. 119-21 amended it. A 2025 return follows the text before three
 * of those amendments. Each one is a function of the taxable year:
 *   - (c)(1)(B), an alien who cannot get Medicaid: repealed for years after 2025 (Act § 71302).
 *   - (f)(2)(B), the limit on the repayment: repealed for years after 2025 (Act § 71305).
 *   - (c)(3)(A)(ii) and (iii), plans that do not qualify: later years only (Act §§ 71303 and 71304).
 *
 * The module also prints the percentages of clause (b)(3)(A)(i), and the 400 percent ceiling and the
 * repayment limits of 2014, as functions of the year. A 2025 return never uses them. The worked
 * examples of the regulations do, and the sweep runs those examples.
 */

include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"

module IRC_036B_PremiumTaxCredit {
  import opened TaxCore
  import IrsSourceIds

  // ---------------------------------------------------------------------------
  // Numbers, each as its own block prints it (checked by checkNumbers.mjs)
  // ---------------------------------------------------------------------------

  // Subsection (b)(2): the month's share of the year.
  const MONTHS_b2 := StatuteNumber(12, "an amount equal to 1/12 of the product of the applicable percentage", IrsSourceIds.USC_s36b__b_2)

  // Clause (b)(3)(A)(i): the income tiers and the percentages at their two ends, as first enacted.
  const TIER_133_i := StatuteNumber(133, "Up to 133% | 2.0% | 2.0%", IrsSourceIds.USC_s36b__b_3_A_i)
  const UP_TO_133_i := StatuteNumber(2, "Up to 133% | 2.0% | 2.0%", IrsSourceIds.USC_s36b__b_3_A_i)
  const TIER_150_i := StatuteNumber(150, "133% up to 150% | 3.0% | 4.0%", IrsSourceIds.USC_s36b__b_3_A_i)
  const FROM_133_i := StatuteNumber(3, "133% up to 150% | 3.0% | 4.0%", IrsSourceIds.USC_s36b__b_3_A_i)
  const AT_150_i := StatuteNumber(4, "133% up to 150% | 3.0% | 4.0%", IrsSourceIds.USC_s36b__b_3_A_i)
  const TIER_200_i := StatuteNumber(200, "150% up to 200% | 4.0% | 6.3%", IrsSourceIds.USC_s36b__b_3_A_i)
  const AT_200_WHOLE_i := StatuteNumber(6, "150% up to 200% | 4.0% | 6.3%", IrsSourceIds.USC_s36b__b_3_A_i)
  const AT_200_TENTHS_i := StatuteNumber(3, "150% up to 200% | 4.0% | 6.3%", IrsSourceIds.USC_s36b__b_3_A_i)
  const TIER_250_i := StatuteNumber(250, "200% up to 250% | 6.3% | 8.05%", IrsSourceIds.USC_s36b__b_3_A_i)
  const AT_250_WHOLE_i := StatuteNumber(8, "200% up to 250% | 6.3% | 8.05%", IrsSourceIds.USC_s36b__b_3_A_i)
  const AT_250_HUNDREDTHS_i := StatuteNumber(5, "200% up to 250% | 6.3% | 8.05%", IrsSourceIds.USC_s36b__b_3_A_i)
  const TIER_300_i := StatuteNumber(300, "250% up to 300% | 8.05% | 9.5%", IrsSourceIds.USC_s36b__b_3_A_i)
  const AT_300_WHOLE_i := StatuteNumber(9, "300% up to 400% | 9.5% | 9.5%", IrsSourceIds.USC_s36b__b_3_A_i)
  const AT_300_TENTHS_i := StatuteNumber(5, "300% up to 400% | 9.5% | 9.5%", IrsSourceIds.USC_s36b__b_3_A_i)

  // Clause (b)(3)(A)(iii): what replaces them for 2021 through 2025.
  const LAST_YEAR_BEFORE_iii := StatuteNumber(2020, "beginning after December 31, 2020, and before January 1, 2026", IrsSourceIds.USC_s36b__b_3_A_iii)
  const FIRST_YEAR_AFTER_iii := StatuteNumber(2026, "beginning after December 31, 2020, and before January 1, 2026", IrsSourceIds.USC_s36b__b_3_A_iii)
  const TIER_150_iii := StatuteNumber(150, "Up to 150.0 percent | 0.0 | 0.0", IrsSourceIds.USC_s36b__b_3_A_iii)
  const TIER_200_iii := StatuteNumber(200, "150.0 percent up to 200.0 percent | 0.0 | 2.0", IrsSourceIds.USC_s36b__b_3_A_iii)
  const AT_200_iii := StatuteNumber(2, "150.0 percent up to 200.0 percent | 0.0 | 2.0", IrsSourceIds.USC_s36b__b_3_A_iii)
  const TIER_250_iii := StatuteNumber(250, "200.0 percent up to 250.0 percent | 2.0 | 4.0", IrsSourceIds.USC_s36b__b_3_A_iii)
  const AT_250_iii := StatuteNumber(4, "200.0 percent up to 250.0 percent | 2.0 | 4.0", IrsSourceIds.USC_s36b__b_3_A_iii)
  const TIER_300_iii := StatuteNumber(300, "250.0 percent up to 300.0 percent | 4.0 | 6.0", IrsSourceIds.USC_s36b__b_3_A_iii)
  const AT_300_iii := StatuteNumber(6, "250.0 percent up to 300.0 percent | 4.0 | 6.0", IrsSourceIds.USC_s36b__b_3_A_iii)
  const TIER_400_iii := StatuteNumber(400, "300.0 percent up to 400.0 percent | 6.0 | 8.5", IrsSourceIds.USC_s36b__b_3_A_iii)
  const AT_400_WHOLE_iii := StatuteNumber(8, "400.0 percent and higher | 8.5 | 8.5", IrsSourceIds.USC_s36b__b_3_A_iii)
  const AT_400_TENTHS_iii := StatuteNumber(5, "400.0 percent and higher | 8.5 | 8.5", IrsSourceIds.USC_s36b__b_3_A_iii)

  // Paragraph (c)(1): the household income of an applicable taxpayer.
  const INCOME_FLOOR_c1A := StatuteNumber(100, "equals or exceeds 100 percent but does not exceed 400 percent", IrsSourceIds.USC_s36b__c_1)
  const INCOME_CEILING_c1A := StatuteNumber(400, "equals or exceeds 100 percent but does not exceed 400 percent", IrsSourceIds.USC_s36b__c_1)
  const LAST_YEAR_BEFORE_c1E := StatuteNumber(2020, "beginning after December 31, 2020, and before January 1, 2026", IrsSourceIds.USC_s36b__c_1)
  const FIRST_YEAR_AFTER_c1E := StatuteNumber(2026, "beginning after December 31, 2020, and before January 1, 2026", IrsSourceIds.USC_s36b__c_1)

  // Subparagraph (c)(4)(C): 9.5 percent, indexed under (F). Pub. 974 prints the 2025 result.
  const AFFORDABLE_PERCENT_2025 := StatuteNumber(902, "Multiply line 1 by 0.0902", IrsSourceIds.CORPUS_irs_pub_974_2025__qualified_small_employer_health__b06)

  // Paragraph (d)(3): the poverty lines that apply to 2025 (the 2024 guidelines).
  const POVERTY_LINE_ONE_48 := StatuteNumber(15060, "1 $15,060", IrsSourceIds.CORPUS_irs_8962_inst_2025__table_1_1_federal_poverty_line_for_the_48__b01)
  const POVERTY_LINE_NEXT_48 := StatuteNumber(5380, "add $5,380 for each additional person", IrsSourceIds.CORPUS_irs_8962_inst_2025__table_1_1_federal_poverty_line_for_the_48__b01)
  const POVERTY_LINE_ONE_ALASKA := StatuteNumber(18810, "1 $18,810", IrsSourceIds.CORPUS_irs_8962_inst_2025__table_1_2_federal_poverty_line_for_alaska__b01)
  const POVERTY_LINE_NEXT_ALASKA := StatuteNumber(6730, "add $6,730 for each additional person", IrsSourceIds.CORPUS_irs_8962_inst_2025__table_1_2_federal_poverty_line_for_alaska__b01)
  const POVERTY_LINE_ONE_HAWAII := StatuteNumber(17310, "1 $17,310", IrsSourceIds.CORPUS_irs_8962_inst_2025__table_1_3_federal_poverty_line_for_hawaii__b01)
  const POVERTY_LINE_NEXT_HAWAII := StatuteNumber(6190, "add $6,190 for each additional person", IrsSourceIds.CORPUS_irs_8962_inst_2025__table_1_3_federal_poverty_line_for_hawaii__b01)

  // Form 8814: the part of a child's income that stays off the parent's return.
  const ELECTION_BASE_8814 := StatuteNumber(2700, "5 Base amount 5 $2,700", IrsSourceIds.CORPUS_irs_8814_face_2025__face_part_i__b01)

  // Form 8962 line 5, Worksheet 2.
  const ABOVE_CEILING_L5 := StatuteNumber(401, "Enter 401 here and on line 5 of Form 8962", IrsSourceIds.CORPUS_irs_8962_inst_2025__worksheet_2_household_income_as_a_percentage__b01)
  const CEILING_L5 := StatuteNumber(400, "more than 400% of the federal poverty line", IrsSourceIds.CORPUS_irs_8962_inst_2025__worksheet_2_household_income_as_a_percentage__b01)

  // The limit on the repayment. The regulation prints the amounts of the repealed (f)(2)(B); Table 5
  // of the instructions prints the 2025 amounts.
  const LAST_YEAR_BEFORE_INDEXING := StatuteNumber(2014, "For taxable years beginning after December 31, 2014, the limitation amounts may be adjusted", IrsSourceIds.CFR_s1_36b_4__a_3_i)
  const LIMIT_TIER_200 := StatuteNumber(200, "Less than 200% | $300 | $600", IrsSourceIds.CFR_s1_36b_4__a_3_ii)
  const LIMIT_TIER_300 := StatuteNumber(300, "At least 200% but less than 300% | 750 | 1,500", IrsSourceIds.CFR_s1_36b_4__a_3_ii)
  const LIMIT_TIER_400 := StatuteNumber(400, "whose household income is less than 400 percent of the Federal poverty line is limited", IrsSourceIds.CFR_s1_36b_4__a_3_i)
  const LIMIT_200_UNMARRIED := StatuteNumber(300, "Less than 200% | $300 | $600", IrsSourceIds.CFR_s1_36b_4__a_3_ii)
  const LIMIT_200_OTHER := StatuteNumber(600, "Less than 200% | $300 | $600", IrsSourceIds.CFR_s1_36b_4__a_3_ii)
  const LIMIT_300_UNMARRIED := StatuteNumber(750, "At least 200% but less than 300% | 750 | 1,500", IrsSourceIds.CFR_s1_36b_4__a_3_ii)
  const LIMIT_300_OTHER := StatuteNumber(1500, "At least 200% but less than 300% | 750 | 1,500", IrsSourceIds.CFR_s1_36b_4__a_3_ii)
  const LIMIT_400_UNMARRIED := StatuteNumber(1250, "At least 300% but less than 400% | 1,250 | 2,500", IrsSourceIds.CFR_s1_36b_4__a_3_ii)
  const LIMIT_400_OTHER := StatuteNumber(2500, "At least 300% but less than 400% | 1,250 | 2,500", IrsSourceIds.CFR_s1_36b_4__a_3_ii)
  const LIMIT_200_UNMARRIED_2025 := StatuteNumber(375, "Less than 200 . . . . . . . . . . . $375 $750", IrsSourceIds.CORPUS_irs_8962_inst_2025__table_5_repayment_limitation__b01)
  const LIMIT_200_OTHER_2025 := StatuteNumber(750, "Less than 200 . . . . . . . . . . . $375 $750", IrsSourceIds.CORPUS_irs_8962_inst_2025__table_5_repayment_limitation__b01)
  const LIMIT_300_UNMARRIED_2025 := StatuteNumber(975, "300 . . . . . . . . . . . . . . . . . $975 $1,950", IrsSourceIds.CORPUS_irs_8962_inst_2025__table_5_repayment_limitation__b01)
  const LIMIT_300_OTHER_2025 := StatuteNumber(1950, "300 . . . . . . . . . . . . . . . . . $975 $1,950", IrsSourceIds.CORPUS_irs_8962_inst_2025__table_5_repayment_limitation__b01)
  const LIMIT_400_UNMARRIED_2025 := StatuteNumber(1625, "400 . . . . . . . . . . . . . . . . . $1,625 $3,250", IrsSourceIds.CORPUS_irs_8962_inst_2025__table_5_repayment_limitation__b01)
  const LIMIT_400_OTHER_2025 := StatuteNumber(3250, "400 . . . . . . . . . . . . . . . . . $1,625 $3,250", IrsSourceIds.CORPUS_irs_8962_inst_2025__table_5_repayment_limitation__b01)

  // The last year of two rules that the Act repealed. Its §§ 71302(b) and 71305(c) read "taxable years
  // beginning after December 31, 2025". No block prints that sentence. Each number quotes the text that
  // still states its rule for 2025: the credit below 100 percent of the poverty line, and the limit on the
  // repayment. That 2025 is the last year is in the Act, which the ledger links.
  const LAST_YEAR_BEFORE_71302 := StatuteNumber(2025, "Your household income for 2025 is at least 100% of the federal poverty line for your family size (see Line 4, later). However, having household income below 100% of the federal poverty line will not disqualify you", IrsSourceIds.CORPUS_irs_8962_inst_2025__who_can_take_the_ptc__b02)
  const LAST_YEAR_BEFORE_71305 := StatuteNumber(2025, "The excess APTC you must repay may be limited to the amounts in Table 5. Enter the appropriate amount from Table 5 on line 28. If you were married at the end of 2025", IrsSourceIds.CORPUS_irs_8962_inst_2025__line_28__b01)

  // One dollar is 100 cents. One percent is 100 basis points, and a tenth of it is ten.
  const CENTS_PER_DOLLAR: int := PERCENT
  const WHOLE: BasisPoints := PERCENT * PERCENT
  const TENTH_OF_A_PERCENT: BasisPoints := 1 + 1 + 1 + 1 + 1 + 1 + 1 + 1 + 1 + 1

  // ---------------------------------------------------------------------------
  // Conflicts between official texts
  // ---------------------------------------------------------------------------

  // Two conflicts of the same kind: the library's text of § 36B is newer than the law of a 2025 return.
  datatype AmendmentReading = FromTheActsEffectiveDate | AtOnce

  const ACTIVE_ALIEN_REPEAL_RULE: RuleChoice<AmendmentReading> := RuleChoice(
    "36B-C1B-ALIEN-RULE",
    FromTheActsEffectiveDate,
    AtOnce,
    "Pub. L. 119-21 § 71302(b); 26 CFR § 1.36B-2(b)(5)",
    IrsSourceIds.USC_s36b__c_1,
    "Whether a taxpayer below 100 percent of the poverty line gets the credit when an alien in the family is lawfully present and cannot get Medicaid. The library shows (c)(1)(B) as repealed. The Act repealed it for taxable years beginning after December 31, 2025, so it applies to 2025. The regulation and the 2025 Form 8962 instructions still state it."
  )

  const ACTIVE_LIMIT_REPEAL_RULE: RuleChoice<AmendmentReading> := RuleChoice(
    "36B-F2B-REPAYMENT-LIMIT",
    FromTheActsEffectiveDate,
    AtOnce,
    "Pub. L. 119-21 § 71305(c); 26 CFR § 1.36B-4(a)(3); Rev. Proc. 2024-40 § 2.07",
    IrsSourceIds.USC_s36b__f_2,
    "Whether the repayment of excess advance payments has a limit below 400 percent of the poverty line. The library's (f)(2) has none. The Act struck the limit, subparagraph (B), for taxable years beginning after December 31, 2025. Rev. Proc. 2024-40 prints the 2025 amounts, as Table 5 of the instructions does."
  )

  // Paragraph (b)(3)(A): the income as a percentage of the poverty line.
  datatype PercentReading = WholePercentDecimalsDropped | ExactPercent

  const ACTIVE_PERCENT_RULE: RuleChoice<PercentReading> := RuleChoice(
    "36B-B3A-WHOLE-PERCENT",
    WholePercentDecimalsDropped,
    ExactPercent,
    "26 CFR § 1.36B-4(b)(5) Example 1; 2025 Form 8962 instructions, Worksheet 2",
    IrsSourceIds.USC_s36b__b_3_A_i,
    "The percentage that sets the taxpayer's share grows in a linear manner with the income as a percent of the poverty line. By those words, 183.34 percent stays 183.34. The regulation rounds the resulting percentage to one-hundredth of one percent and does not say how to round the percent of the poverty line. Its examples use whole percents: income of $35,000 for a family of three is 183 percent, with a percentage of 5.52. The poverty line of 2012 for three was $19,090, so the exact percent is 183.34 and gives 5.53. The examples round both ways. Worksheet 2, which drops the decimals, is the only text that states a rule; section 36B does not delegate a table."
  )

  // Paragraph (b)(2): cents.
  datatype BoxReading = WholeDollarBoxes | CentsKept

  const ACTIVE_BOX_RULE: RuleChoice<BoxReading> := RuleChoice(
    "36B-B2-WHOLE-DOLLARS",
    WholeDollarBoxes,
    CentsKept,
    "26 CFR § 301.6102-1(a); 2025 Form 8962 instructions, lines 8a and 8b",
    IrsSourceIds.USC_s36b__b_2,
    "Whether each box of Form 8962 holds whole dollars. 26 CFR 301.6102-1(a): any amount required to be reported on a form shall be entered at the nearest whole dollar amount, to the extent that the form's instructions say. The instructions round lines 8a and 8b and every monthly amount. Contrary text: the statute sums exact monthly amounts, 26 CFR 1.36B-4(a)(4) Example 7 keeps the cents of the monthly premiums, and 26 CFR 301.6102-1(c) says that paragraph (a) does not apply to items which must be taken into account in making the computations. A taxpayer who elects cents under section 6102(b) uses the other reading. The two differ by a few dollars a year: Example 7 gives $5,521 in cents and $5,516 in whole dollars."
  )

  // Paragraph (d)(2): an income below zero.
  datatype IncomeFloorReading = ZeroAtLeast | SumAsItIs

  const ACTIVE_INCOME_FLOOR_RULE: RuleChoice<IncomeFloorReading> := RuleChoice(
    "36B-D2-NEGATIVE-INCOME",
    ZeroAtLeast,
    SumAsItIs,
    IrsSourceIds.CORPUS_irs_8962_inst_2025__line_3__b01,
    IrsSourceIds.USC_s36b__d_2,
    "Household income is a sum, and the statute sets no floor. Line 3 of the form shows 0 when the sum is less than zero. No tax differs: the percentage is 0 up to 150 percent of the poverty line, and both amounts are below 100 percent (Theorem_NegativeIncomeChangesNoCredit)."
  )

  // Paragraph (d)(2)(B)(i): what is added back for section 911.
  datatype HousingDeductionReading = AddNoDeduction | AddHousingDeduction

  const ACTIVE_HOUSING_RULE: RuleChoice<HousingDeductionReading> := RuleChoice(
    "36B-D2-HOUSING-DEDUCTION",
    AddNoDeduction,
    AddHousingDeduction,
    IrsSourceIds.USC_s36b__d_2,
    IrsSourceIds.CORPUS_irs_8962_inst_2025__worksheet_1_1_taxpayer_s_modified_agi_line_2a__b01,
    "Clause (B)(i) adds any amount excluded from gross income under section 911, and 26 CFR 1.36B-1(e)(2)(i) says the same. The foreign housing deduction is not excluded: section 911(c)(4)(A) makes it a deduction. Line 3 of Worksheet 1-1 adds it (Form 2555 line 50). 25A-D2-HOUSING-DEDUCTION is the same question on the same words, and its entry has the full discussion. OPEN: for a tax professional."
  )

  datatype AddedBackReading = AmountExcluded | AmountExcludedLessDeniedDeductions

  const ACTIVE_ADD_BACK_RULE: RuleChoice<AddedBackReading> := RuleChoice(
    "36B-D2-DENIED-DEDUCTIONS",
    AmountExcluded,
    AmountExcludedLessDeniedDeductions,
    IrsSourceIds.USC_s36b__d_2,
    IrsSourceIds.CORPUS_irs_8962_inst_2025__worksheet_1_1_taxpayer_s_modified_agi_line_2a__b01,
    "Clause (B)(i) adds any amount excluded from gross income under section 911, and 26 CFR 1.36B-1(e)(2)(i) says the same. Line 3 of Worksheet 1-1 adds Form 2555 line 45, which is less by the deductions that section 911(d)(6) denies. 24-B1-DENIED-DEDUCTIONS is the same question on the same words, and its entry has the full discussion. OPEN: for a tax professional."
  )

  // Paragraph (d)(2): the income of a child whom the parent reports on Form 8814.
  datatype ElectedChildReading = ChildsWholeIncomeCounts | OnlyWhatIsInAgi

  const ACTIVE_ELECTED_CHILD_RULE: RuleChoice<ElectedChildReading> := RuleChoice(
    "36B-D2-ELECTED-CHILD",
    ChildsWholeIncomeCounts,
    OnlyWhatIsInAgi,
    IrsSourceIds.CFR_s1_36b_1__e,
    IrsSourceIds.USC_s36b__d_2,
    "With the election of section 1(g)(7), the parent's adjusted gross income holds only the child's income above $2,700, and the child is not required to file a return. By the words of (d)(2), the first $2,700 and the child's tax-exempt income then count nowhere. The regulation counts the modified adjusted gross income of a child for whom the election is made, and line 2b of the instructions adds the parts that are not on the parent's return."
  )

  // Subparagraph (c)(1)(B) before the Act: which alien.
  datatype AlienReading = TaxpayerOrFamilyMember | TaxpayerOnly

  const ACTIVE_ALIEN_RULE: RuleChoice<AlienReading> := RuleChoice(
    "36B-C1B-FAMILY-MEMBER",
    TaxpayerOrFamilyMember,
    TaxpayerOnly,
    IrsSourceIds.CFR_s1_36b_2__b_5,
    "IRC § 36B(c)(1)(B)(ii) before Pub. L. 119-21",
    "Below 100 percent of the poverty line, the statute before the Act gives the credit when the taxpayer is an alien lawfully present who cannot get Medicaid because of that status. The regulation gives it when the taxpayer or a member of the taxpayer's family is one. They differ for a citizen with such a spouse on a separate return, or with such a child."
  )

  // Subparagraph (c)(1)(C): a married victim of abuse who files a separate return.
  datatype SeparateReturnReading = AbuseOrAbandonmentExcepted | JointReturnAlways

  const ACTIVE_SEPARATE_RETURN_RULE: RuleChoice<SeparateReturnReading> := RuleChoice(
    "36B-C1C-SEPARATE-RETURN",
    AbuseOrAbandonmentExcepted,
    JointReturnAlways,
    IrsSourceIds.CFR_s1_36b_2__b_2_ii,
    IrsSourceIds.USC_s36b__c_1,
    "The statute allows the credit to a married taxpayer only on a joint return. The regulation treats a victim of domestic abuse or spousal abandonment who lives apart and files a separate return as meeting that rule, for at most three years in a row. Item A of Form 8962 is that exception."
  )

  // Subparagraph (c)(1)(A): income that turns out below 100 percent of the poverty line.
  datatype LowIncomeReading = ExchangeEstimateCounts | ActualIncomeOnly

  const ACTIVE_LOW_INCOME_RULE: RuleChoice<LowIncomeReading> := RuleChoice(
    "36B-C1A-EXCHANGE-ESTIMATE",
    ExchangeEstimateCounts,
    ActualIncomeOnly,
    IrsSourceIds.CFR_s1_36b_2__b_6_i,
    IrsSourceIds.USC_s36b__c_1,
    "The statute requires household income of at least 100 percent of the poverty line for the taxable year. The regulation treats a taxpayer with less as an applicable taxpayer when the Exchange estimated at least 100 percent at enrollment and advance payments were made, unless the taxpayer gave wrong information with intentional or reckless disregard."
  )

  // Subparagraph (c)(2)(A): coverage that starts on the day of a birth, an adoption or a court order.
  datatype EventDateReading = CoveredFromTheFirst | OnlyIfCoveredOnTheFirst

  const ACTIVE_EVENT_DATE_RULE: RuleChoice<EventDateReading> := RuleChoice(
    "36B-C2A-EVENT-DATE",
    CoveredFromTheFirst,
    OnlyIfCoveredOnTheFirst,
    IrsSourceIds.CFR_s1_36b_3__c_2,
    IrsSourceIds.USC_s36b__c_2_A,
    "The statute counts a month only when the person is covered on its first day. The regulation treats an enrollment that takes effect on the date of a birth, an adoption, a placement or a court order as an enrollment from the first day of that month."
  )

  // Subparagraph (c)(2)(A): a month whose premium is paid only in part.
  datatype PartPaymentReading = EnoughToKeepTheCoverage | FullPremiumOnly

  const ACTIVE_PART_PAYMENT_RULE: RuleChoice<PartPaymentReading> := RuleChoice(
    "36B-C2A-PART-PAYMENT",
    EnoughToKeepTheCoverage,
    FullPremiumOnly,
    IrsSourceIds.CFR_s1_36b_3__c_1,
    IrsSourceIds.USC_s36b__c_2_A,
    "The statute counts a month when the premium for the month is paid by the taxpayer or through advance payment. For years from 2025 the regulation also counts a month with a part unpaid, when the amount paid is sufficient to avoid the end of the coverage under one of three cases (1.36B-3(c)(4)). The unpaid part then comes off the premium (1.36B-3(d)(1)(i)(B))."
  )

  // Subparagraph (c)(4)(C): the benefit in the test of an affordable arrangement.
  datatype PermittedBenefitReading = SelfOnlyBenefit | BenefitProvided

  const ACTIVE_PERMITTED_BENEFIT_RULE: RuleChoice<PermittedBenefitReading> := RuleChoice(
    "36B-C4C-SELF-ONLY-BENEFIT",
    SelfOnlyBenefit,
    BenefitProvided,
    IrsSourceIds.CORPUS_irs_pub_974_2025__qualified_small_employer_health__b03,
    IrsSourceIds.USC_s36b__c_4_C,
    "The statute subtracts the employee's permitted benefit in the test of affordable coverage, and (c)(4)(B) reduces the credit by the same amount. Notice 2017-67 (Answer 65) uses the self-only benefit in the test, also when the employee gets the family benefit. The reduction of the credit uses the benefit that the employee gets (Answer 66)."
  )

  // The repealed subparagraph (f)(2)(B): payments for a person who is not lawfully present.
  datatype LimitScopeReading = WholeExcess | PaymentsForThoseLawfullyPresent

  const ACTIVE_LIMIT_SCOPE_RULE: RuleChoice<LimitScopeReading> := RuleChoice(
    "36B-F2B-NOT-LAWFULLY-PRESENT",
    WholeExcess,
    PaymentsForThoseLawfullyPresent,
    "IRC § 36B(f)(2)(B)(i) before Pub. L. 119-21; 26 CFR § 1.36B-4(a)(3)(i)",
    IrsSourceIds.CORPUS_irs_8962_inst_2025__line_28__b01,
    "Whether the limit on the repayment covers advance payments for a person who is not lawfully present. The statute before the Act: the increase shall in no event exceed the amount of the table, for a taxpayer below 400 percent of the poverty line. The regulation limits the additional tax in the same way. Neither has an exception. The instructions and Worksheet B of Pub. 974 require full repayment of that part. No published source was found that gives the legal ground for the exception. OPEN: for a tax professional to confirm."
  )

  function Conflict<T>(
    rule: RuleChoice<T>, kind: string, chosenLabel: string, rejectedLabel: string, whenScope: string
  ): RuleConflictRecord {
    RuleConflictRecord(
      rule.id, "IRC_036B_PremiumTaxCredit", kind, chosenLabel, rejectedLabel,
      rule.chosenSource, rule.rejectedSource, whenScope, rule.reason
    )
  }

  function ConflictRecords(): seq<RuleConflictRecord> {
    [
      Conflict(ACTIVE_ALIEN_REPEAL_RULE, "effective_date",
        "The Act's repeal applies to years after 2025", "The repeal applies to 2025",
        "Income below 100 percent of the poverty line, and an alien in the family who cannot get Medicaid"),
      Conflict(ACTIVE_LIMIT_REPEAL_RULE, "effective_date",
        "The Act's repeal applies to years after 2025", "The repeal applies to 2025",
        "Excess advance payments, and income below 400 percent of the poverty line"),
      Conflict(ACTIVE_PERCENT_RULE, "choice",
        "A whole percent, decimals dropped", "The exact percent",
        "Income between 150 and 400 percent of the poverty line that is not a whole percent"),
      Conflict(ACTIVE_BOX_RULE, "form_mechanics",
        "Whole dollars in every box", "Cents until the total",
        "A monthly amount that is not a whole dollar"),
      Conflict(ACTIVE_INCOME_FLOOR_RULE, "form_mechanics",
        "At least 0", "The sum, also below 0", "Household income below 0"),
      Conflict(ACTIVE_HOUSING_RULE, "partial_conflict",
        "Only excluded income is added", "The housing deduction is added too",
        "A person with a foreign housing deduction"),
      Conflict(ACTIVE_ADD_BACK_RULE, "partial_conflict",
        "The whole amount excluded", "The amount excluded, less the denied deductions",
        "Income excluded under section 911 with deductions that belong to it"),
      Conflict(ACTIVE_ELECTED_CHILD_RULE, "partial_conflict",
        "The child's whole income counts", "Only the part in the parent's adjusted gross income",
        "A parent who reports a child's interest and dividends on Form 8814"),
      Conflict(ACTIVE_ALIEN_RULE, "partial_conflict",
        "The taxpayer or a family member", "The taxpayer only",
        "Income below 100 percent of the poverty line, and an alien in the family who is not the taxpayer"),
      Conflict(ACTIVE_SEPARATE_RETURN_RULE, "partial_conflict",
        "Abuse and abandonment are excepted", "A joint return always",
        "A married victim of abuse or abandonment who files a separate return"),
      Conflict(ACTIVE_LOW_INCOME_RULE, "partial_conflict",
        "The Exchange's estimate counts", "The actual income only",
        "Income below 100 percent of the poverty line, and advance payments"),
      Conflict(ACTIVE_EVENT_DATE_RULE, "partial_conflict",
        "Covered from the first of the month", "Covered only when enrolled on the first",
        "Coverage that starts on the day of a birth, an adoption, a placement or a court order"),
      Conflict(ACTIVE_PART_PAYMENT_RULE, "partial_conflict",
        "Enough is paid to keep the coverage", "The whole premium is paid",
        "A month with a part of the premium unpaid at the due date of the return"),
      Conflict(ACTIVE_PERMITTED_BENEFIT_RULE, "partial_conflict",
        "The self-only benefit", "The benefit the employee gets",
        "An employee with a family benefit under a small employer arrangement"),
      Conflict(ACTIVE_LIMIT_SCOPE_RULE, "partial_conflict",
        "The limit covers the whole excess", "The limit covers payments for people lawfully present",
        "Advance payments for a person who is not lawfully present")
    ]
  }

  // ---------------------------------------------------------------------------
  // Typed Input Facts & Completed Return Snapshot
  // ---------------------------------------------------------------------------

  datatype PovertyRegion = Contiguous48 | Alaska | Hawaii

  // When coverage of the month began.
  datatype Enrollment =
    | FromTheFirst        // Enrolled on the first day of the month
    | OnAnEventDate       // Later, on the date of a birth, an adoption, a placement or a court order
    | LaterInTheMonth     // Later, for any other reason
    | NotEnrolled

  // A qualified small employer health reimbursement arrangement, for one month. § 36B(c)(4)(E): the
  // year's benefit is divided by the months it was provided, so each amount is the month's.
  datatype Arrangement =
    | NoArrangement
    | Provided(
        permittedBenefit: Cents,          // Self-only or family, as the employee gets it
        selfOnlyPermittedBenefit: Cents,  // From the employer's written notice
        selfOnlyBenchmarkPremium: Cents   // Second lowest cost silver plan, the employee alone
      )

  datatype Month = Month(
    enrollment: Enrollment,
    // § 36B(c)(2)(B) and (C): all of the family's covered members can get Medicare, Medicaid, affordable
    // employer coverage or the like. When only some of them can, benchmarkPremium leaves them out.
    eligibleForOtherCoverage: bool,
    enrollmentPremiums: seq<Cents>,       // Form 1095-A column A, one for each policy
    premiumRefunded: Cents,               // 26 CFR § 1.36B-3(d)(1)(i)(A)
    premiumUnpaid: Cents,                 // Unpaid at the due date of the return
    paidEnoughToKeepCoverage: bool,       // One of the three cases of 26 CFR § 1.36B-3(c)(4)
    benchmarkPremium: Cents,              // Applicable second lowest cost silver plan (column B)
    advancePayments: seq<Cents>,          // Form 1095-A column C, one for each policy
    coverageNotProvided: bool,            // 26 CFR § 1.36B-4(a)(1)(iii): the issuer gave no coverage
    // § 36B(e)(1)(A): of the premiums above, the part for people who are not lawfully present, and
    // the benchmark premium as it would be with them.
    premiumNotLawfullyPresent: Cents,
    benchmarkPremiumOfAll: Cents,
    arrangement: Arrangement
  )

  // A child whose interest and dividends the parent reports on Form 8814 (§ 1(g)(7)).
  datatype ElectedChild = ElectedChild(
    interestAndDividends: Dollars,        // Form 8814 line 4
    taxExemptInterest: Dollars,           // Form 8814 line 1b
    nontaxableSocialSecurity: Dollars
  )

  datatype Facts = Facts(
    filingStatus: FilingStatus,           // HOH covers § 7703(b), a married person treated as unmarried
    abuseOrAbandonment: bool,             // 26 CFR § 1.36B-2(b)(2)(ii) to (v), certified at item A
    taxpayerClaimable: bool,              // § 36B(c)(1)(D): another taxpayer can claim the taxpayer
    spouseClaimable: bool,                // The same, for the spouse on a joint return
    claimedDependents: int,               // Dependents on the return (IRC_152_DependentEligibility)
    residences: seq<PovertyRegion>,       // Each region where the taxpayer or the spouse lived in the year
    adjustedGrossIncome: Dollars,         // Form 1040 line 11a. No module checks this line.
    foreignIncomeExcluded: Dollars,       // § 911, Form 2555 line 43 (IRC_911_ForeignEarnedIncome)
    foreignDeductionsDenied: Dollars,     // § 911(d)(6), Form 2555 line 44
    foreignHousingDeduction: Dollars,     // § 911(c)(4), Form 2555 line 50
    taxExemptInterest: Dollars,           // Form 1040 line 2a. No module checks this line.
    socialSecurityBenefits: Dollars,      // Form 1040 line 6a. No module checks this line.
    taxableSocialSecurity: Dollars,       // Form 1040 line 6b (IRC_086_SocialSecurity checks it)
    dependentsIncome: Dollars,            // Modified AGI of dependents who must file a return
    electedChildren: seq<ElectedChild>,   // 26 CFR § 1.36B-1(e)(1)(i)
    taxpayerAlienWithoutMedicaid: bool,   // Lawfully present, and no Medicaid because of that status
    memberAlienWithoutMedicaid: bool,     // The same, for another member of the family
    exchangeEstimatedPovertyLine: bool,   // 26 CFR § 1.36B-2(b)(6)(i)(B)
    disregardedTheFacts: bool,            // 26 CFR § 1.36B-2(b)(6)(ii)
    months: seq<Month>                    // January first
  )

  predicate ValidMonth(m: Month) {
    && AllNonNeg(m.enrollmentPremiums)
    && AllNonNeg(m.advancePayments)
    && m.premiumRefunded >= 0
    && m.premiumUnpaid >= 0
    && m.premiumNotLawfullyPresent >= 0
    && 0 <= m.benchmarkPremium <= m.benchmarkPremiumOfAll
    && (m.arrangement.Provided? ==>
          m.arrangement.permittedBenefit >= 0 && m.arrangement.selfOnlyPermittedBenefit >= 0
          && m.arrangement.selfOnlyBenchmarkPremium >= 0)
  }

  // A family of size 0 (Form 8962 line 1 is 0) only repays; the module does not check that return.
  predicate ValidFacts(f: Facts) {
    && f.claimedDependents >= 0
    && f.foreignIncomeExcluded >= 0 && f.foreignDeductionsDenied >= 0 && f.foreignHousingDeduction >= 0
    && Clause_36B_d_1_FamilySize(f) >= 1
    && |f.residences| >= 1
    && |f.months| == MONTHS_b2.value
    && forall i :: 0 <= i < |f.months| ==> ValidMonth(f.months[i])
  }

  // One line of Form 8962 Part II, columns (a) to (f).
  datatype Row = Row(
    enrollmentPremium: int,
    benchmarkPremium: int,
    contribution: int,
    maximumAssistance: int,
    credit: int,
    advancePayment: int
  )

  // The boxes to check on Form 8962: true when checked.
  datatype CheckBoxes = CheckBoxes(
    separateReturnException: bool,        // Item A
    alaska: bool,                         // Line 4a
    hawaii: bool,                         // Line 4b
    other48States: bool,                  // Line 4c
    allocatesYes: bool,                   // Line 9
    allocatesNo: bool,
    annualYes: bool,                      // Line 10
    annualNo: bool
  )

  // Every amount in dollars. A line that the form leaves blank is 0.
  datatype ReturnSnapshot = ReturnSnapshot(
    familySize: int,                      // Line 1
    modifiedAgi: Dollars,                 // Line 2a
    dependentsIncome: Dollars,            // Line 2b
    householdIncome: Dollars,             // Line 3
    povertyLine: Dollars,                 // Line 4
    incomePercent: int,                   // Line 5
    applicableFigure: BasisPoints,        // Line 7
    annualContribution: Dollars,          // Line 8a
    monthlyContribution: Dollars,         // Line 8b
    boxes: CheckBoxes,                    // Item A and lines 4, 9 and 10
    rows: seq<Row>,                       // Line 11, or lines 12 to 23
    totalCredit: Dollars,                 // Line 24
    advancePayments: Dollars,             // Line 25
    netCredit: Dollars,                   // Line 26
    excessAdvance: Dollars,               // Line 27
    repaymentLimit: Dollars,              // Line 28
    repayment: Dollars,                   // Line 29
    creditOnReturn: Dollars,              // Schedule 3 line 9
    taxIncrease: Dollars                  // Schedule 2 line 1a
  )

  // ---------------------------------------------------------------------------
  // Rounding
  // ---------------------------------------------------------------------------

  // An amount of numerator/denominator cents, as a box of the form shows it, still in cents.
  function InBox(reading: BoxReading, numerator: int, denominator: int): Cents
    requires denominator > 0
  {
    match reading
    case WholeDollarBoxes => CENTS_PER_DOLLAR * RoundRatio(numerator, CENTS_PER_DOLLAR * denominator)
    case CentsKept => RoundRatio(numerator, denominator)
  }

  // ---------------------------------------------------------------------------
  // Subsection (d): family, household income and poverty line
  // ---------------------------------------------------------------------------

  // § 36B(d)(1), with § 151(d)(5) and 26 CFR § 1.36B-1(d)(2): "the taxpayer, including both spouses in
  // the case of a joint return, except for individuals who qualify as a dependent of another taxpayer",
  // and each dependent on the return.
  function Clause_36B_d_1_FamilySize(f: Facts): int {
    (if f.taxpayerClaimable then 0 else 1)
    + (if f.filingStatus == MFJ && !f.spouseClaimable then 1 else 0)
    + f.claimedDependents
  }

  // § 36B(d)(2)(B)(i): "any amount excluded from gross income under section 911".
  function Clause_36B_d_2_B_i_ForeignIncome(f: Facts): Dollars {
    f.foreignIncomeExcluded
    - (match ACTIVE_ADD_BACK_RULE.chosen
       case AmountExcluded => 0
       case AmountExcludedLessDeniedDeductions => f.foreignDeductionsDenied)
    + (match ACTIVE_HOUSING_RULE.chosen
       case AddNoDeduction => 0
       case AddHousingDeduction => f.foreignHousingDeduction)
  }

  // § 36B(d)(2)(B): "adjusted gross income increased by" the § 911 exclusion, tax-exempt interest, and
  // social security benefits "not included in gross income under section 86".
  function Clause_36B_d_2_B_ModifiedAgi(f: Facts): Dollars {
    f.adjustedGrossIncome + Clause_36B_d_2_B_i_ForeignIncome(f) + f.taxExemptInterest
    + Pos(f.socialSecurityBenefits - f.taxableSocialSecurity)
  }

  // § 36B(d)(2)(A): the taxpayer's modified adjusted gross income, plus that of each other member of
  // the family who was "required to file a return of tax".
  function Clause_36B_d_2_A_HouseholdIncome(f: Facts): Dollars {
    AtLeastZeroOnForm(
      ACTIVE_INCOME_FLOOR_RULE.chosen,
      Clause_36B_d_2_B_ModifiedAgi(f) + Clause_36B_f8962_2b_DependentsIncome(f)
    )
  }

  // 26 CFR § 1.36B-1(e)(1)(i): "the modified adjusted gross income of a child for whom an election under
  // section 1(g)(7) is made". The part above the base amount is already in the parent's income, so this
  // adds the rest: "the tax-exempt interest from Form 8814, line 1b; the lesser of Form 8814, line 4 or
  // line 5; and any nontaxable social security benefits".
  function Clause_36B_reg_1_e_1_i_ElectedChildren(children: seq<ElectedChild>): Dollars {
    if |children| == 0 then 0
    else
      var child := children[0];
      child.taxExemptInterest + Min(child.interestAndDividends, ELECTION_BASE_8814.value)
      + child.nontaxableSocialSecurity
      + Clause_36B_reg_1_e_1_i_ElectedChildren(children[1..])
  }

  // Form 8962 line 2b: the dependents who must file a return, and the children on Form 8814.
  function Clause_36B_f8962_2b_DependentsIncome(f: Facts): Dollars {
    f.dependentsIncome +
    (match ACTIVE_ELECTED_CHILD_RULE.chosen
     case ChildsWholeIncomeCounts => Clause_36B_reg_1_e_1_i_ElectedChildren(f.electedChildren)
     case OnlyWhatIsInAgi => 0)
  }

  function AtLeastZeroOnForm(reading: IncomeFloorReading, total: Dollars): Dollars {
    match reading
    case ZeroAtLeast => Pos(total)
    case SumAsItIs => total
  }

  function PovertyGuideline(region: PovertyRegion, familySize: int): Dollars
    requires familySize >= 1
    ensures PovertyGuideline(region, familySize) > 0
  {
    match region
    case Contiguous48 => POVERTY_LINE_ONE_48.value + POVERTY_LINE_NEXT_48.value * (familySize - 1)
    case Alaska => POVERTY_LINE_ONE_ALASKA.value + POVERTY_LINE_NEXT_ALASKA.value * (familySize - 1)
    case Hawaii => POVERTY_LINE_ONE_HAWAII.value + POVERTY_LINE_NEXT_HAWAII.value * (familySize - 1)
  }

  // 26 CFR § 1.36B-1(h): after a move, or with spouses in two states, "the higher Federal poverty
  // guideline". Form 8962 line 4, boxes a to c.
  function Clause_36B_reg_1_h_Region(residences: seq<PovertyRegion>, familySize: int): PovertyRegion
    requires |residences| >= 1 && familySize >= 1
    ensures Clause_36B_reg_1_h_Region(residences, familySize) in residences
    ensures forall region :: region in residences ==>
      PovertyGuideline(region, familySize) <= PovertyGuideline(Clause_36B_reg_1_h_Region(residences, familySize), familySize)
    decreases |residences|
  {
    if |residences| == 1 then residences[0]
    else
      var rest := Clause_36B_reg_1_h_Region(residences[1..], familySize);
      assert forall region :: region in residences ==> region == residences[0] || region in residences[1..];
      if PovertyGuideline(residences[0], familySize) >= PovertyGuideline(rest, familySize) then residences[0] else rest
  }

  // § 36B(d)(3)(B): "the most recently published poverty line as of the 1st day of the regular
  // enrollment period".
  function Clause_36B_d_3_PovertyLine(residences: seq<PovertyRegion>, familySize: int): Dollars
    requires |residences| >= 1 && familySize >= 1
    ensures Clause_36B_d_3_PovertyLine(residences, familySize) > 0
  {
    PovertyGuideline(Clause_36B_reg_1_h_Region(residences, familySize), familySize)
  }

  // ---------------------------------------------------------------------------
  // Paragraph (b)(3)(A): the applicable percentage
  // ---------------------------------------------------------------------------

  // Household income as a percent of the poverty line, as a fraction.
  datatype IncomePercent = IncomePercent(numerator: int, denominator: int)

  predicate AtLeast(p: IncomePercent, percent: int) {
    p.numerator >= percent * p.denominator
  }

  // Form 8962 line 5 and Worksheet 2. § 36B(e)(1)(B) changes the family and the income of this
  // percentage when a member is not lawfully present, and the percentage stays the same
  // (Theorem_e_1_B_SamePercentage), so the module takes the whole family.
  function Clause_36B_c_1_IncomePercent(reading: PercentReading, income: Dollars, povertyLine: Dollars): IncomePercent
    requires povertyLine > 0
    ensures Clause_36B_c_1_IncomePercent(reading, income, povertyLine).denominator > 0
  {
    match reading
    case WholePercentDecimalsDropped =>
      if PERCENT * income > CEILING_L5.value * povertyLine then IncomePercent(ABOVE_CEILING_L5.value, 1)
      else IncomePercent(FloorDiv(PERCENT * income, povertyLine), 1)
    case ExactPercent => IncomePercent(PERCENT * income, povertyLine)
  }

  // One row of a table: the income tier, and the percentages at its two ends.
  datatype Tier = Tier(from: int, to: int, initial: BasisPoints, final: BasisPoints)

  // § 36B(b)(3)(A)(i): the table as first enacted, for 2014. Clause (ii) indexes it for later years.
  function Clause_36B_b_3_A_i_Tier(p: IncomePercent): Tier {
    var at150 := AT_150_i.value * PERCENT;
    var at200 := AT_200_WHOLE_i.value * PERCENT + AT_200_TENTHS_i.value * TENTH_OF_A_PERCENT;
    var at250 := AT_250_WHOLE_i.value * PERCENT + AT_250_HUNDREDTHS_i.value;
    var at300 := AT_300_WHOLE_i.value * PERCENT + AT_300_TENTHS_i.value * TENTH_OF_A_PERCENT;
    if !AtLeast(p, TIER_133_i.value) then Tier(0, TIER_133_i.value, UP_TO_133_i.value * PERCENT, UP_TO_133_i.value * PERCENT)
    else if !AtLeast(p, TIER_150_i.value) then Tier(TIER_133_i.value, TIER_150_i.value, FROM_133_i.value * PERCENT, at150)
    else if !AtLeast(p, TIER_200_i.value) then Tier(TIER_150_i.value, TIER_200_i.value, at150, at200)
    else if !AtLeast(p, TIER_250_i.value) then Tier(TIER_200_i.value, TIER_250_i.value, at200, at250)
    else if !AtLeast(p, TIER_300_i.value) then Tier(TIER_250_i.value, TIER_300_i.value, at250, at300)
    else Tier(0, TIER_300_i.value, at300, at300)
  }

  // § 36B(b)(3)(A)(iii)(II): "the following table shall be applied in lieu of the table contained in
  // clause (i)".
  function Clause_36B_b_3_A_iii_Tier(p: IncomePercent): Tier {
    var at200 := AT_200_iii.value * PERCENT;
    var at250 := AT_250_iii.value * PERCENT;
    var at300 := AT_300_iii.value * PERCENT;
    var at400 := AT_400_WHOLE_iii.value * PERCENT + AT_400_TENTHS_iii.value * TENTH_OF_A_PERCENT;
    if !AtLeast(p, TIER_150_iii.value) then Tier(0, TIER_150_iii.value, 0, 0)
    else if !AtLeast(p, TIER_200_iii.value) then Tier(TIER_150_iii.value, TIER_200_iii.value, 0, at200)
    else if !AtLeast(p, TIER_250_iii.value) then Tier(TIER_200_iii.value, TIER_250_iii.value, at200, at250)
    else if !AtLeast(p, TIER_300_iii.value) then Tier(TIER_250_iii.value, TIER_300_iii.value, at250, at300)
    else if !AtLeast(p, TIER_400_iii.value) then Tier(TIER_300_iii.value, TIER_400_iii.value, at300, at400)
    else Tier(0, TIER_400_iii.value, at400, at400)
  }

  // § 36B(b)(3)(A)(iii): "In the case of a taxable year beginning after December 31, 2020, and before
  // January 1, 2026".
  function Clause_36B_b_3_A_iii_Applies(taxYear: int): bool {
    LAST_YEAR_BEFORE_iii.value < taxYear < FIRST_YEAR_AFTER_iii.value
  }

  // § 36B(b)(3)(A): the percentage "shall increase, on a sliding scale in a linear manner, from the
  // initial premium percentage to the final premium percentage". 26 CFR § 1.36B-3(g)(1): "rounded to
  // the nearest one-hundredth of one percent", which is one basis point.
  function Clause_36B_b_3_A_ApplicablePercentage(taxYear: int, p: IncomePercent): BasisPoints
    requires p.denominator > 0
  {
    var tier := if Clause_36B_b_3_A_iii_Applies(taxYear) then Clause_36B_b_3_A_iii_Tier(p) else Clause_36B_b_3_A_i_Tier(p);
    tier.initial + RoundRatio(
      (p.numerator - tier.from * p.denominator) * (tier.final - tier.initial),
      (tier.to - tier.from) * p.denominator
    )
  }

  // § 36B(b)(2)(B)(ii): "the product of the applicable percentage and the taxpayer's household income".
  // Form 8962 line 8a.
  function Clause_36B_b_2_B_AnnualContribution(reading: BoxReading, income: Dollars, percentage: BasisPoints): Cents {
    InBox(reading, CENTS_PER_DOLLAR * income * percentage, WHOLE)
  }

  // § 36B(b)(2)(B)(ii): "1/12 of the product". Form 8962 line 8b divides line 8a.
  function Clause_36B_b_2_B_MonthlyContribution(reading: BoxReading, annual: Cents): Cents {
    InBox(reading, annual, MONTHS_b2.value)
  }

  // ---------------------------------------------------------------------------
  // Paragraph (c)(1): applicable taxpayer
  // ---------------------------------------------------------------------------

  // The Act changes a rule from a date. The library prints the changed rule.
  function ActApplies(reading: AmendmentReading, lastYearBefore: int, taxYear: int): bool {
    match reading
    case FromTheActsEffectiveDate => taxYear > lastYearBefore
    case AtOnce => true
  }

  // § 36B(c)(1)(C): "only if the taxpayer and the taxpayer's spouse file a joint return".
  function Clause_36B_c_1_C_JointReturn(f: Facts): bool {
    f.filingStatus != MFS ||
    (match ACTIVE_SEPARATE_RETURN_RULE.chosen
     case AbuseOrAbandonmentExcepted => f.abuseOrAbandonment
     case JointReturnAlways => false)
  }

  // § 36B(c)(1)(D): "No credit shall be allowed under this section to any individual with respect to
  // whom a deduction under section 151 is allowable to another taxpayer". On a joint return one spouse
  // who is not claimable is enough.
  function Clause_36B_c_1_D_NotADependent(f: Facts): bool {
    !f.taxpayerClaimable || (f.filingStatus == MFJ && !f.spouseClaimable)
  }

  // § 36B(c)(1)(B) before the Act: "the taxpayer is an alien lawfully present in the United States, but is
  // not eligible for the medicaid program". 26 CFR § 1.36B-2(b)(5): the taxpayer "or a member of the
  // taxpayer's family".
  function Clause_36B_c_1_B_AlienWithoutMedicaid(f: Facts, taxYear: int): bool {
    !ActApplies(ACTIVE_ALIEN_REPEAL_RULE.chosen, LAST_YEAR_BEFORE_71302.value, taxYear) &&
    (match ACTIVE_ALIEN_RULE.chosen
     case TaxpayerOrFamilyMember => f.taxpayerAlienWithoutMedicaid || f.memberAlienWithoutMedicaid
     case TaxpayerOnly => f.taxpayerAlienWithoutMedicaid)
  }

  // 26 CFR § 1.36B-2(b)(6): the Exchange estimated at least 100 percent at enrollment, and "Advance
  // credit payments are authorized and paid for one or more months".
  function Clause_36B_reg_2_b_6_ExchangeEstimate(f: Facts): bool {
    match ACTIVE_LOW_INCOME_RULE.chosen
    case ExchangeEstimateCounts =>
      f.exchangeEstimatedPovertyLine && !f.disregardedTheFacts && RawAdvances(f.months) > 0
    case ActualIncomeOnly => false
  }

  // § 36B(c)(1)(E): for the same years, (A) applies "without regard to 'but does not exceed 400
  // percent'".
  function Clause_36B_c_1_E_NoCeiling(taxYear: int): bool {
    LAST_YEAR_BEFORE_c1E.value < taxYear < FIRST_YEAR_AFTER_c1E.value
  }

  // § 36B(c)(1)(A): household income that "equals or exceeds 100 percent but does not exceed 400
  // percent of an amount equal to the poverty line".
  function Clause_36B_c_1_A_IncomeInRange(f: Facts, taxYear: int, p: IncomePercent): bool {
    && (AtLeast(p, INCOME_FLOOR_c1A.value)
        || Clause_36B_c_1_B_AlienWithoutMedicaid(f, taxYear)
        || Clause_36B_reg_2_b_6_ExchangeEstimate(f))
    && (Clause_36B_c_1_E_NoCeiling(taxYear) || p.numerator <= INCOME_CEILING_c1A.value * p.denominator)
  }

  // § 36B(a) and (c)(1). A person who is not lawfully present can be an applicable taxpayer for the
  // coverage of others (26 CFR § 1.36B-2(b)(4)); (e)(1)(A) takes out that person's own premiums.
  function Clause_36B_c_1_ApplicableTaxpayer(f: Facts, taxYear: int, p: IncomePercent): bool {
    && Clause_36B_c_1_C_JointReturn(f)
    && Clause_36B_c_1_D_NotADependent(f)
    && Clause_36B_c_1_A_IncomeInRange(f, taxYear, p)
  }

  // ---------------------------------------------------------------------------
  // Paragraphs (b)(2), (c)(2), (c)(4) and (e)(1): one month
  // ---------------------------------------------------------------------------

  // § 36B(c)(2)(A)(i): covered "as of the first day of such month".
  function Clause_36B_c_2_A_i_CoveredOnTheFirst(m: Month): bool {
    !m.coverageNotProvided &&
    match m.enrollment
    case FromTheFirst => true
    case OnAnEventDate => ACTIVE_EVENT_DATE_RULE.chosen == CoveredFromTheFirst
    case LaterInTheMonth => false
    case NotEnrolled => false
  }

  // § 36B(c)(2)(A)(ii): the premium "is paid by the taxpayer (or through advance payment of the
  // credit)". 26 CFR § 1.36B-3(c)(1)(ii): or enough is paid to avoid the end of the coverage.
  function Clause_36B_c_2_A_ii_PremiumPaid(m: Month): bool {
    m.premiumUnpaid == 0 ||
    (match ACTIVE_PART_PAYMENT_RULE.chosen
     case EnoughToKeepTheCoverage => m.paidEnoughToKeepCoverage
     case FullPremiumOnly => false)
  }

  // § 36B(c)(2)(A) and (B): a month does not count for a person who "is eligible for minimum essential
  // coverage other than" coverage in the individual market. An affordable small employer arrangement
  // also ends the coverage month, (c)(4)(A): see ArrangementReduction.
  function Clause_36B_c_2_CoverageMonth(m: Month): bool {
    Clause_36B_c_2_A_i_CoveredOnTheFirst(m) && Clause_36B_c_2_A_ii_PremiumPaid(m) && !m.eligibleForOtherCoverage
  }

  // § 36B(b)(2)(A): "the monthly premiums for such month for 1 or more qualified health plans". 26 CFR
  // § 1.36B-3(d)(1)(i): reduced by amounts refunded in the year or unpaid at the due date.
  function Clause_36B_b_2_A_PremiumOfAll(m: Month): Cents {
    Pos(SumSeq(m.enrollmentPremiums) - m.premiumRefunded - m.premiumUnpaid)
  }

  // § 36B(e)(1)(A): the premiums "shall be reduced by the portion (if any) of such premiums which is
  // attributable to such individuals", who are not lawfully present.
  function Clause_36B_e_1_A_EnrollmentPremium(m: Month): Cents {
    Pos(Clause_36B_b_2_A_PremiumOfAll(m) - m.premiumNotLawfullyPresent)
  }

  // § 36B(b)(2)(B): "the excess (if any) of" the benchmark premium over the contribution.
  function Clause_36B_b_2_B_MaximumAssistance(benchmark: Cents, contribution: Cents): Cents {
    Pos(benchmark - contribution)
  }

  // § 36B(b)(2): "the lesser of" (A) and (B).
  function Clause_36B_b_2_PremiumAssistance(premium: Cents, maximum: Cents): Cents {
    Min(premium, maximum)
  }

  // § 36B(c)(4)(C): affordable when the self-only benchmark premium less the month's benefit "does not
  // exceed" 1/12 of the percentage of household income. Income x 902 / 10,000 / 12, in cents.
  function Clause_36B_c_4_C_Affordable(q: Arrangement, income: Dollars): bool
    requires q.Provided?
  {
    var benefit :=
      match ACTIVE_PERMITTED_BENEFIT_RULE.chosen
      case SelfOnlyBenefit => q.selfOnlyPermittedBenefit
      case BenefitProvided => q.permittedBenefit;
    (q.selfOnlyBenchmarkPremium - benefit) * MONTHS_b2.value * WHOLE
      <= CENTS_PER_DOLLAR * income * AFFORDABLE_PERCENT_2025.value
  }

  // § 36B(c)(4)(A) and (B): what the arrangement takes from a month's credit. An affordable one takes
  // all of it: the month is no coverage month. Any other one takes the month's benefit, "but not below
  // zero". The credit and the result are in parts of a cent (1/parts).
  function Clause_36B_c_4_B_Reduction(m: Month, credit: int, parts: int, income: Dollars): int {
    match m.arrangement
    case NoArrangement => 0
    case Provided(benefit, _, _) =>
      if Clause_36B_c_4_C_Affordable(m.arrangement, income) then credit else Min(credit, parts * benefit)
  }

  // 26 CFR § 1.36B-4(a)(1)(iii): "a taxpayer does not have an advance credit payment for a month if the
  // issuer of the qualified health plan ... does not provide coverage for that month".
  function Clause_36B_reg_4_a_1_iii_Advance(m: Month): Cents {
    if m.coverageNotProvided then 0 else SumSeq(m.advancePayments)
  }

  // Lines 12 to 23: one month. The boxes of a month that is no coverage month are blank or 0, except
  // the advance payment. Column (c) is blank only when (a) and (b) are: a month with no enrollment.
  function Clause_36B_b_2_MonthRow(box: BoxReading, m: Month, applicable: bool, contribution: Cents, income: Dollars): Row {
    var advance := InBox(box, Clause_36B_reg_4_a_1_iii_Advance(m), 1);
    if !applicable || m.enrollment == NotEnrolled then Row(0, 0, 0, 0, 0, advance)
    else if !Clause_36B_c_2_CoverageMonth(m) then Row(0, 0, contribution, 0, 0, advance)
    else
      var premium := InBox(box, Clause_36B_e_1_A_EnrollmentPremium(m), 1);
      var benchmark := InBox(box, m.benchmarkPremium, 1);
      var maximum := Clause_36B_b_2_B_MaximumAssistance(benchmark, contribution);
      var credit := Clause_36B_b_2_PremiumAssistance(premium, maximum);
      Row(
        premium, benchmark, contribution, maximum,
        InBox(box, credit - Clause_36B_c_4_B_Reduction(m, credit, 1, income), 1),
        advance
      )
  }

  // ---------------------------------------------------------------------------
  // Paragraph (b)(1): the year
  // ---------------------------------------------------------------------------

  function RawPremiums(months: seq<Month>): Cents {
    if |months| == 0 then 0 else Clause_36B_e_1_A_EnrollmentPremium(months[0]) + RawPremiums(months[1..])
  }

  function RawBenchmarks(months: seq<Month>): Cents {
    if |months| == 0 then 0 else months[0].benchmarkPremium + RawBenchmarks(months[1..])
  }

  function RawAdvances(months: seq<Month>): Cents {
    if |months| == 0 then 0 else Clause_36B_reg_4_a_1_iii_Advance(months[0]) + RawAdvances(months[1..])
  }

  function Reductions(months: seq<Month>, credit: Cents, income: Dollars): int {
    if |months| == 0 then 0
    else Clause_36B_c_4_B_Reduction(months[0], credit, MONTHS_b2.value, income) + Reductions(months[1..], credit, income)
  }

  // Form 8962 line 10: line 11 is for a year of twelve months in the plan with "the same" premium and
  // "the same" benchmark premium "for every month".
  function Clause_36B_f8962_10_SameEveryMonth(months: seq<Month>): bool {
    |months| == MONTHS_b2.value &&
    forall i :: 0 <= i < |months| ==>
      && months[i].enrollment == FromTheFirst
      && Clause_36B_c_2_CoverageMonth(months[i])
      && Clause_36B_e_1_A_EnrollmentPremium(months[i]) == Clause_36B_e_1_A_EnrollmentPremium(months[0])
      && months[i].benchmarkPremium == months[0].benchmarkPremium
  }

  // Line 11: the year in one line. An arrangement takes its part of each month's twelfth (Pub. 974,
  // Worksheet Q Parts II and III).
  function Clause_36B_f8962_11_AnnualRow(box: BoxReading, months: seq<Month>, applicable: bool, contribution: Cents, income: Dollars): Row {
    var advance := InBox(box, RawAdvances(months), 1);
    if !applicable then Row(0, 0, 0, 0, 0, advance)
    else
      var premium := InBox(box, RawPremiums(months), 1);
      var benchmark := InBox(box, RawBenchmarks(months), 1);
      var maximum := Clause_36B_b_2_B_MaximumAssistance(benchmark, contribution);
      var credit := Clause_36B_b_2_PremiumAssistance(premium, maximum);
      Row(
        premium, benchmark, contribution, maximum,
        InBox(box, MONTHS_b2.value * credit - Reductions(months, credit, income), MONTHS_b2.value),
        advance
      )
  }

  function MonthRows(box: BoxReading, months: seq<Month>, applicable: bool, contribution: Cents, income: Dollars): seq<Row>
    ensures |MonthRows(box, months, applicable, contribution, income)| == |months|
    ensures forall i :: 0 <= i < |months| ==>
      MonthRows(box, months, applicable, contribution, income)[i] == Clause_36B_b_2_MonthRow(box, months[i], applicable, contribution, income)
  {
    if |months| == 0 then []
    else [Clause_36B_b_2_MonthRow(box, months[0], applicable, contribution, income)] + MonthRows(box, months[1..], applicable, contribution, income)
  }

  // § 36B(b)(1): "the sum of the premium assistance amounts determined under paragraph (2) with respect
  // to all coverage months".
  function Clause_36B_b_1_TotalCredit(rows: seq<Row>): Cents {
    if |rows| == 0 then 0 else rows[0].credit + Clause_36B_b_1_TotalCredit(rows[1..])
  }

  // 26 CFR § 1.36B-4(a)(1)(ii)(A): "all advance credit payments for coverage of any member of the
  // taxpayer's family".
  function Clause_36B_f_1_AdvancePayments(rows: seq<Row>): Cents {
    if |rows| == 0 then 0 else rows[0].advancePayment + Clause_36B_f_1_AdvancePayments(rows[1..])
  }

  // ---------------------------------------------------------------------------
  // Subsection (f): the credit and the advance payments
  // ---------------------------------------------------------------------------

  // § 36B(f)(1): the credit "shall be reduced (but not below zero) by the amount of any advance payment".
  function Clause_36B_f_1_NetCredit(credit: Dollars, advances: Dollars): Dollars {
    Pos(credit - advances)
  }

  // § 36B(f)(2): advance payments that "exceed the credit allowed by this section".
  function Clause_36B_f_2_Excess(credit: Dollars, advances: Dollars): Dollars {
    Pos(advances - credit)
  }

  datatype Limitation = NoLimitation | LimitedTo(amount: Dollars)

  function ByStatus(status: FilingStatus, unmarried: Dollars, other: Dollars): Dollars {
    if status == Single then unmarried else other
  }

  // The table of (f)(2)(B) before the Act: 26 CFR § 1.36B-4(a)(3)(ii), and Table 5 for 2025. One amount
  // is for a tax "determined under section 1(c)", an unmarried person who is no head of household. The
  // module does not hold the amounts of 2015 to 2024.
  function Clause_36B_f_2_B_Table(taxYear: int, status: FilingStatus, p: IncomePercent): Dollars {
    if taxYear <= LAST_YEAR_BEFORE_INDEXING.value then
      if !AtLeast(p, LIMIT_TIER_200.value) then ByStatus(status, LIMIT_200_UNMARRIED.value, LIMIT_200_OTHER.value)
      else if !AtLeast(p, LIMIT_TIER_300.value) then ByStatus(status, LIMIT_300_UNMARRIED.value, LIMIT_300_OTHER.value)
      else ByStatus(status, LIMIT_400_UNMARRIED.value, LIMIT_400_OTHER.value)
    else
      if !AtLeast(p, LIMIT_TIER_200.value) then ByStatus(status, LIMIT_200_UNMARRIED_2025.value, LIMIT_200_OTHER_2025.value)
      else if !AtLeast(p, LIMIT_TIER_300.value) then ByStatus(status, LIMIT_300_UNMARRIED_2025.value, LIMIT_300_OTHER_2025.value)
      else ByStatus(status, LIMIT_400_UNMARRIED_2025.value, LIMIT_400_OTHER_2025.value)
  }

  predicate HasNotLawfullyPresent(months: seq<Month>) {
    exists i :: 0 <= i < |months| && months[i].premiumNotLawfullyPresent > 0
  }

  predicate HasLawfullyPresent(months: seq<Month>) {
    exists i :: 0 <= i < |months| && Clause_36B_e_1_A_EnrollmentPremium(months[i]) > 0
  }

  // Pub. 974 Worksheet B: the excess of the months in which a person who is not lawfully present was
  // enrolled, less what the excess would be if the credit covered everyone (lines 3, 9 and 10).
  function Clause_36B_e_1_PaidForNotLawfullyPresent(
    box: BoxReading, months: seq<Month>, applicable: bool, contribution: Cents, income: Dollars
  ): Cents {
    if |months| == 0 then 0
    else
      var m := months[0];
      var rest := Clause_36B_e_1_PaidForNotLawfullyPresent(box, months[1..], applicable, contribution, income);
      if m.premiumNotLawfullyPresent == 0 then rest
      else
        var row := Clause_36B_b_2_MonthRow(box, m, applicable, contribution, income);
        var ofAll := Clause_36B_b_2_PremiumAssistance(
          InBox(box, Clause_36B_b_2_A_PremiumOfAll(m), 1),
          Clause_36B_b_2_B_MaximumAssistance(InBox(box, m.benchmarkPremiumOfAll, 1), contribution)
        );
        Pos(Pos(row.advancePayment - row.credit) - Pos(row.advancePayment - ofAll)) + rest
  }

  // 26 CFR § 1.36B-4(a)(3)(i): "a taxpayer whose household income is less than 400 percent of the
  // Federal poverty line is limited to the amounts provided in the table". Form 8962 line 28.
  function Clause_36B_f_2_B_Limitation(
    box: BoxReading, f: Facts, taxYear: int, p: IncomePercent, applicable: bool, contribution: Cents, income: Dollars
  ): Limitation {
    if ActApplies(ACTIVE_LIMIT_REPEAL_RULE.chosen, LAST_YEAR_BEFORE_71305.value, taxYear) || AtLeast(p, LIMIT_TIER_400.value) then NoLimitation
    else
      var table := Clause_36B_f_2_B_Table(taxYear, f.filingStatus, p);
      match ACTIVE_LIMIT_SCOPE_RULE.chosen
      case WholeExcess => LimitedTo(table)
      case PaymentsForThoseLawfullyPresent =>
        if HasNotLawfullyPresent(f.months) && !HasLawfullyPresent(f.months) then NoLimitation
        else
          var forOthers := Clause_36B_e_1_PaidForNotLawfullyPresent(box, f.months, applicable, contribution, income);
          LimitedTo(table + RoundRatio(forOthers, CENTS_PER_DOLLAR))
  }

  // § 36B(f)(2): "the tax imposed by this chapter for the taxable year shall be increased by the amount
  // of such excess", up to the limit of the repealed (B).
  function Clause_36B_f_2_TaxIncrease(excess: Dollars, limit: Limitation): Dollars {
    match limit
    case NoLimitation => excess
    case LimitedTo(amount) => Min(excess, amount)
  }

  // ---------------------------------------------------------------------------
  // The return
  // ---------------------------------------------------------------------------

  // What the statute gives, in the units of the clauses: boxes in cents, totals in dollars.
  datatype Figures = Figures(
    applicable: bool,
    percentage: BasisPoints,
    annualContribution: Cents,
    monthlyContribution: Cents,
    usesAnnualLine: bool,
    rows: seq<Row>,
    credit: Dollars,
    advances: Dollars,
    limit: Limitation
  )

  // Subsections (a) to (f) for one year. Lines 7 to 8b are blank for a person who is no applicable
  // taxpayer. The year, the percent and the rounding are arguments, so that the sweep can run the
  // regulations' examples of 2014 with the percent that each example prints.
  function FigureCredit(f: Facts, taxYear: int, income: Dollars, percent: IncomePercent, box: BoxReading): Figures
    requires percent.denominator > 0
  {
    var applicable := Clause_36B_c_1_ApplicableTaxpayer(f, taxYear, percent);
    var percentage := if applicable then Clause_36B_b_3_A_ApplicablePercentage(taxYear, percent) else 0;
    var annual := Clause_36B_b_2_B_AnnualContribution(box, income, percentage);
    var monthly := Clause_36B_b_2_B_MonthlyContribution(box, annual);
    var usesAnnualLine := Clause_36B_f8962_10_SameEveryMonth(f.months);
    var rows :=
      if usesAnnualLine then [Clause_36B_f8962_11_AnnualRow(box, f.months, applicable, annual, income)]
      else MonthRows(box, f.months, applicable, monthly, income);
    Figures(
      applicable, percentage, annual, monthly, usesAnnualLine, rows,
      RoundRatio(Clause_36B_b_1_TotalCredit(rows), CENTS_PER_DOLLAR),
      RoundRatio(Clause_36B_f_1_AdvancePayments(rows), CENTS_PER_DOLLAR),
      Clause_36B_f_2_B_Limitation(box, f, taxYear, percent, applicable, monthly, income)
    )
  }

  function PercentOfPovertyLine(f: Facts): IncomePercent
    requires ValidFacts(f)
    ensures PercentOfPovertyLine(f).denominator > 0
  {
    Clause_36B_c_1_IncomePercent(
      ACTIVE_PERCENT_RULE.chosen, Clause_36B_d_2_A_HouseholdIncome(f),
      Clause_36B_d_3_PovertyLine(f.residences, Clause_36B_d_1_FamilySize(f))
    )
  }

  function Expected_IRC_036B(f: Facts): Figures
    requires ValidFacts(f)
  {
    FigureCredit(f, TAX_YEAR, Clause_36B_d_2_A_HouseholdIncome(f), PercentOfPovertyLine(f), ACTIVE_BOX_RULE.chosen)
  }

  // The form shows line 28 only when there is an excess and a limit. (With a person who is not lawfully
  // present, Pub. 974 leaves line 28 blank when it does not bind. The tax is the same.)
  function Line28(excess: Dollars, limit: Limitation): Dollars {
    if excess > 0 && limit.LimitedTo? then limit.amount else 0
  }

  // ---------------------------------------------------------------------------
  // Declarative Compliance Specification & Runtime Checker
  // ---------------------------------------------------------------------------

  // A box in cents against the dollars that the return shows.
  predicate SameAmount(cents: Cents, dollars: Dollars) {
    cents == CENTS_PER_DOLLAR * dollars
  }

  predicate SameRow(expected: Row, actual: Row) {
    && SameAmount(expected.enrollmentPremium, actual.enrollmentPremium)
    && SameAmount(expected.benchmarkPremium, actual.benchmarkPremium)
    && SameAmount(expected.contribution, actual.contribution)
    && SameAmount(expected.maximumAssistance, actual.maximumAssistance)
    && SameAmount(expected.credit, actual.credit)
    && SameAmount(expected.advancePayment, actual.advancePayment)
  }

  predicate SameRows(expected: seq<Row>, actual: seq<Row>) {
    |expected| == |actual| && forall i :: 0 <= i < |expected| ==> SameRow(expected[i], actual[i])
  }

  predicate ReturnObeys_IRC_036B(f: Facts, r: ReturnSnapshot)
    requires ValidFacts(f)
  {
    var e := Expected_IRC_036B(f);
    var percent := PercentOfPovertyLine(f);
    var net := Clause_36B_f_1_NetCredit(e.credit, e.advances);
    var excess := Clause_36B_f_2_Excess(e.credit, e.advances);
    var increase := Clause_36B_f_2_TaxIncrease(excess, e.limit);
    && r.familySize == Clause_36B_d_1_FamilySize(f)
    && r.modifiedAgi == Clause_36B_d_2_B_ModifiedAgi(f)
    && r.dependentsIncome == Clause_36B_f8962_2b_DependentsIncome(f)
    && r.householdIncome == Clause_36B_d_2_A_HouseholdIncome(f)
    && r.povertyLine == Clause_36B_d_3_PovertyLine(f.residences, Clause_36B_d_1_FamilySize(f))
    && r.incomePercent * percent.denominator == percent.numerator
    && r.applicableFigure == e.percentage
    && SameAmount(e.annualContribution, r.annualContribution)
    && SameAmount(e.monthlyContribution, r.monthlyContribution)
    && r.boxes == ExpectedBoxes(f, e.usesAnnualLine)
    && SameRows(e.rows, r.rows)
    && r.totalCredit == e.credit
    && r.advancePayments == e.advances
    && r.netCredit == net
    && r.excessAdvance == excess
    && r.repaymentLimit == Line28(excess, e.limit)
    && r.repayment == increase
    && r.creditOnReturn == net
    && r.taxIncrease == increase
  }

  // Item A certifies the exception of 26 CFR § 1.36B-2(b)(2)(ii). Line 9 is No on every return that the
  // module covers: a Yes needs Part IV or Part V.
  function ExpectedBoxes(f: Facts, usesAnnualLine: bool): CheckBoxes
    requires ValidFacts(f)
  {
    var region := Clause_36B_reg_1_h_Region(f.residences, Clause_36B_d_1_FamilySize(f));
    CheckBoxes(
      f.filingStatus == MFS && f.abuseOrAbandonment,
      region == Alaska, region == Hawaii, region == Contiguous48,
      false, true,
      usesAnnualLine, !usesAnnualLine
    )
  }

  function CheckFlag(clause: string, reason: string, expected: bool, actual: bool): seq<ClauseViolation> {
    CheckField(clause, reason, if expected then 1 else 0, if actual then 1 else 0)
  }

  function CheckAllBoxes(e: CheckBoxes, a: CheckBoxes): seq<ClauseViolation>
    ensures |CheckAllBoxes(e, a)| == 0 ==> e == a
  {
    CheckFlag("36B(c)(1)(C)/Item A", "Exception for a separate return", e.separateReturnException, a.separateReturnException)
    + CheckFlag("36B(d)(3)/L4a", "Alaska", e.alaska, a.alaska)
    + CheckFlag("36B(d)(3)/L4b", "Hawaii", e.hawaii, a.hawaii)
    + CheckFlag("36B(d)(3)/L4c", "Other 48 states and DC", e.other48States, a.other48States)
    + CheckFlag("36B(h)/L9 Yes", "Allocation or year of marriage", e.allocatesYes, a.allocatesYes)
    + CheckFlag("36B(h)/L9 No", "No allocation, no year of marriage", e.allocatesNo, a.allocatesNo)
    + CheckFlag("36B(b)(1)/L10 Yes", "One line for the year", e.annualYes, a.annualYes)
    + CheckFlag("36B(b)(1)/L10 No", "One line for each month", e.annualNo, a.annualNo)
  }

  function CheckField(clause: string, reason: string, expected: int, actual: int): seq<ClauseViolation> {
    if expected == actual then [] else [ClauseViolation("IRC_036B", clause, reason, expected, actual)]
  }

  // The violation shows the statute's amount to the nearest dollar.
  function CheckBox(clause: string, reason: string, cents: Cents, dollars: Dollars): seq<ClauseViolation> {
    if SameAmount(cents, dollars) then []
    else [ClauseViolation("IRC_036B", clause, reason, RoundRatio(cents, CENTS_PER_DOLLAR), dollars)]
  }

  function CheckRow(expected: Row, actual: Row): seq<ClauseViolation>
    ensures |CheckRow(expected, actual)| == 0 <==> SameRow(expected, actual)
  {
    CheckBox("36B(b)(2)(A)/col a", "Enrollment premium", expected.enrollmentPremium, actual.enrollmentPremium)
    + CheckBox("36B(b)(2)(B)(i)/col b", "Benchmark premium", expected.benchmarkPremium, actual.benchmarkPremium)
    + CheckBox("36B(b)(2)(B)(ii)/col c", "Contribution", expected.contribution, actual.contribution)
    + CheckBox("36B(b)(2)(B)/col d", "Benchmark premium over the contribution", expected.maximumAssistance, actual.maximumAssistance)
    + CheckBox("36B(b)(2)/col e", "Premium assistance amount", expected.credit, actual.credit)
    + CheckBox("36B(f)(1)/col f", "Advance payment", expected.advancePayment, actual.advancePayment)
  }

  function CheckRows(expected: seq<Row>, actual: seq<Row>): seq<ClauseViolation>
    requires |expected| == |actual|
    ensures |CheckRows(expected, actual)| == 0 <==> SameRows(expected, actual)
  {
    if |expected| == 0 then []
    else
      var first := CheckRow(expected[0], actual[0]);
      var rest := CheckRows(expected[1..], actual[1..]);
      assert SameRows(expected, actual) <==> SameRow(expected[0], actual[0]) && SameRows(expected[1..], actual[1..]) by {
        if SameRow(expected[0], actual[0]) && SameRows(expected[1..], actual[1..]) {
          forall i | 0 <= i < |expected| ensures SameRow(expected[i], actual[i]) {
            if i > 0 { assert expected[i] == expected[1..][i - 1] && actual[i] == actual[1..][i - 1]; }
          }
        }
        if SameRows(expected, actual) {
          forall i | 0 <= i < |expected[1..]| ensures SameRow(expected[1..][i], actual[1..][i]) {
            assert SameRow(expected[i + 1], actual[i + 1]);
          }
        }
      }
      first + rest
  }

  function Check_IRC_036B(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_IRC_036B(f, r)| == 0 ==> ValidFacts(f) && ReturnObeys_IRC_036B(f, r)
  {
    if !ValidFacts(f) then
      [ClauseViolation("IRC_036B", "facts", "The facts are out of range, or a month is missing", 1, 0)]
    else CheckLines(f, r)
  }

  function CheckLines(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    requires ValidFacts(f)
    ensures |CheckLines(f, r)| == 0 ==> ReturnObeys_IRC_036B(f, r)
  {
    var e := Expected_IRC_036B(f);
    var percent := PercentOfPovertyLine(f);
    var net := Clause_36B_f_1_NetCredit(e.credit, e.advances);
    var excess := Clause_36B_f_2_Excess(e.credit, e.advances);
    var increase := Clause_36B_f_2_TaxIncrease(excess, e.limit);
    CheckField("36B(d)(1)/L1", "Family size", Clause_36B_d_1_FamilySize(f), r.familySize)
    + CheckField("36B(d)(2)(B)/L2a", "Modified adjusted gross income", Clause_36B_d_2_B_ModifiedAgi(f), r.modifiedAgi)
    + CheckField("36B(d)(2)(A)(ii)/L2b", "Income of dependents and of children on Form 8814", Clause_36B_f8962_2b_DependentsIncome(f), r.dependentsIncome)
    + CheckField("36B(d)(2)(A)/L3", "Household income", Clause_36B_d_2_A_HouseholdIncome(f), r.householdIncome)
    + CheckField("36B(d)(3)/L4", "Poverty line", Clause_36B_d_3_PovertyLine(f.residences, Clause_36B_d_1_FamilySize(f)), r.povertyLine)
    + CheckField("36B(c)(1)(A)/L5", "Income as a percent of the poverty line", percent.numerator, r.incomePercent * percent.denominator)
    + CheckField("36B(b)(3)(A)/L7", "Applicable percentage, in basis points", e.percentage, r.applicableFigure)
    + CheckBox("36B(b)(2)(B)(ii)/L8a", "Annual contribution", e.annualContribution, r.annualContribution)
    + CheckBox("36B(b)(2)(B)(ii)/L8b", "Monthly contribution", e.monthlyContribution, r.monthlyContribution)
    + CheckAllBoxes(ExpectedBoxes(f, e.usesAnnualLine), r.boxes)
    + (if |e.rows| == |r.rows| then CheckRows(e.rows, r.rows)
       else CheckField("36B(b)(1)/rows", "Number of lines of Part II", |e.rows|, |r.rows|))
    + CheckField("36B(b)(1)/L24", "Total credit", e.credit, r.totalCredit)
    + CheckField("36B(f)(1)/L25", "Total advance payments", e.advances, r.advancePayments)
    + CheckField("36B(f)(1)/L26", "Net credit", net, r.netCredit)
    + CheckField("36B(f)(2)/L27", "Excess advance payments", excess, r.excessAdvance)
    + CheckField("36B(f)(2)(B)/L28", "Repayment limit", Line28(excess, e.limit), r.repaymentLimit)
    + CheckField("36B(f)(2)/L29", "Repayment", increase, r.repayment)
    + CheckField("36B(f)(1)/Schedule 3", "Net credit on Schedule 3 line 9", net, r.creditOnReturn)
    + CheckField("36B(f)(2)/Schedule 2", "Increase of the tax on Schedule 2 line 1a", increase, r.taxIncrease)
  }

  // ---------------------------------------------------------------------------
  // Statutory Subdivision Coverage & Compiled Citations
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<ClauseCitation> {
    [
      ClauseCitation("Clause_36B_d_1_FamilySize", [IrsSourceIds.USC_s36b__d, IrsSourceIds.USC_s36b__d_1, IrsSourceIds.CFR_s1_36b_1__d]),
      ClauseCitation("Clause_36B_d_2_B_i_ForeignIncome", [IrsSourceIds.USC_s36b__d_2, IrsSourceIds.CFR_s1_36b_1__e, IrsSourceIds.CORPUS_irs_8962_inst_2025__worksheet_1_1_taxpayer_s_modified_agi_line_2a__b01]),
      ClauseCitation("Clause_36B_d_2_B_ModifiedAgi", [IrsSourceIds.USC_s36b__d_2, IrsSourceIds.CFR_s1_36b_1__e, IrsSourceIds.CORPUS_irs_8962_inst_2025__worksheet_1_1_taxpayer_s_modified_agi_line_2a__b01]),
      ClauseCitation("Clause_36B_reg_1_e_1_i_ElectedChildren", [IrsSourceIds.CFR_s1_36b_1__e, IrsSourceIds.CORPUS_irs_8962_inst_2025__line_2b__b01]),
      ClauseCitation("Clause_36B_f8962_2b_DependentsIncome", [IrsSourceIds.USC_s36b__d_2, IrsSourceIds.CORPUS_irs_8962_inst_2025__line_2b__b01]),
      ClauseCitation("Clause_36B_reg_1_h_Region", [IrsSourceIds.CFR_s1_36b_1__h]),
      ClauseCitation("Clause_36B_reg_4_a_1_iii_Advance", [IrsSourceIds.CFR_s1_36b_4__a_1_iii]),
      ClauseCitation("Clause_36B_d_2_A_HouseholdIncome", [IrsSourceIds.USC_s36b__d_2, IrsSourceIds.CORPUS_irs_8962_inst_2025__line_3__b01]),
      ClauseCitation("Clause_36B_d_3_PovertyLine", [IrsSourceIds.USC_s36b__d_3, IrsSourceIds.CFR_s1_36b_1__h, IrsSourceIds.CORPUS_irs_8962_inst_2025__line_4__b01]),
      ClauseCitation("Clause_36B_c_1_IncomePercent", [IrsSourceIds.USC_s36b__c_1, IrsSourceIds.USC_s36b__e_1_B, IrsSourceIds.CFR_s1_36b_3__l_1, IrsSourceIds.CFR_s1_36b_3__l_2, IrsSourceIds.CORPUS_irs_8962_inst_2025__worksheet_2_household_income_as_a_percentage__b01]),
      ClauseCitation("Clause_36B_b_3_A_i_Tier", [IrsSourceIds.USC_s36b__b_3_A_i, IrsSourceIds.CFR_s1_36b_3__g_2]),
      ClauseCitation("Clause_36B_b_3_A_iii_Tier", [IrsSourceIds.USC_s36b__b_3_A_iii, IrsSourceIds.CORPUS_irs_8962_inst_2025__table_2_applicable_figuretip__b01]),
      ClauseCitation("Clause_36B_b_3_A_iii_Applies", [IrsSourceIds.USC_s36b__b_3_A_iii]),
      ClauseCitation("Clause_36B_b_3_A_ApplicablePercentage", [IrsSourceIds.USC_s36b__b_3, IrsSourceIds.USC_s36b__b_3_A_i, IrsSourceIds.CFR_s1_36b_3__g_1]),
      ClauseCitation("Clause_36B_b_2_B_AnnualContribution", [IrsSourceIds.USC_s36b__b_2, IrsSourceIds.CORPUS_irs_8962_inst_2025__line_8a__b01]),
      ClauseCitation("Clause_36B_b_2_B_MonthlyContribution", [IrsSourceIds.USC_s36b__b_2, IrsSourceIds.CORPUS_irs_8962_inst_2025__line_8b__b01]),
      ClauseCitation("Clause_36B_c_1_C_JointReturn", [IrsSourceIds.USC_s36b__c_1, IrsSourceIds.CFR_s1_36b_2__b_2_i, IrsSourceIds.CFR_s1_36b_2__b_2_ii, IrsSourceIds.CFR_s1_36b_2__b_2_v]),
      ClauseCitation("Clause_36B_c_1_D_NotADependent", [IrsSourceIds.USC_s36b__c_1, IrsSourceIds.CFR_s1_36b_2__b_3]),
      ClauseCitation("Clause_36B_c_1_B_AlienWithoutMedicaid", [IrsSourceIds.USC_s36b__c_1, IrsSourceIds.CFR_s1_36b_2__b_5]),
      ClauseCitation("Clause_36B_reg_2_b_6_ExchangeEstimate", [IrsSourceIds.CFR_s1_36b_2__b_6_i, IrsSourceIds.CFR_s1_36b_2__b_6_ii]),
      ClauseCitation("Clause_36B_c_1_E_NoCeiling", [IrsSourceIds.USC_s36b__c_1]),
      ClauseCitation("Clause_36B_c_1_A_IncomeInRange", [IrsSourceIds.USC_s36b__c_1, IrsSourceIds.CFR_s1_36b_2__b_1]),
      ClauseCitation("Clause_36B_c_1_ApplicableTaxpayer", [IrsSourceIds.USC_s36b__a, IrsSourceIds.USC_s36b__c, IrsSourceIds.USC_s36b__c_1, IrsSourceIds.CFR_s1_36b_2__b_4]),
      ClauseCitation("Clause_36B_c_2_A_i_CoveredOnTheFirst", [IrsSourceIds.USC_s36b__c_2_A, IrsSourceIds.CFR_s1_36b_3__c_1, IrsSourceIds.CFR_s1_36b_3__c_2]),
      ClauseCitation("Clause_36B_c_2_A_ii_PremiumPaid", [IrsSourceIds.USC_s36b__c_2_A, IrsSourceIds.CFR_s1_36b_3__c_1, IrsSourceIds.CFR_s1_36b_3__c_4]),
      ClauseCitation("Clause_36B_c_2_CoverageMonth", [IrsSourceIds.USC_s36b__c_2, IrsSourceIds.USC_s36b__c_2_A, IrsSourceIds.USC_s36b__c_2_B]),
      ClauseCitation("Clause_36B_b_2_A_PremiumOfAll", [IrsSourceIds.USC_s36b__b_2, IrsSourceIds.CFR_s1_36b_3__d_1]),
      ClauseCitation("Clause_36B_e_1_A_EnrollmentPremium", [IrsSourceIds.USC_s36b__e_1, IrsSourceIds.USC_s36b__e_1_A, IrsSourceIds.USC_s36b__e_2]),
      ClauseCitation("Clause_36B_b_2_B_MaximumAssistance", [IrsSourceIds.USC_s36b__b_2, IrsSourceIds.CORPUS_irs_8962_face_2025__face_part_ii__b02]),
      ClauseCitation("Clause_36B_b_2_PremiumAssistance", [IrsSourceIds.USC_s36b__b_2, IrsSourceIds.CFR_s1_36b_3__d_1]),
      ClauseCitation("Clause_36B_c_4_C_Affordable", [IrsSourceIds.USC_s36b__c_4_C, IrsSourceIds.USC_s36b__c_4_E, IrsSourceIds.USC_s36b__c_4_F, IrsSourceIds.CORPUS_irs_pub_974_2025__qualified_small_employer_health__b06]),
      ClauseCitation("Clause_36B_c_4_B_Reduction", [IrsSourceIds.USC_s36b__c_4_A, IrsSourceIds.USC_s36b__c_4_B, IrsSourceIds.USC_s36b__c_4_E]),
      ClauseCitation("Clause_36B_b_2_MonthRow", [IrsSourceIds.USC_s36b__b_2, IrsSourceIds.CORPUS_irs_8962_face_2025__face_part_ii__b02, IrsSourceIds.CORPUS_irs_pub_974_2025__part_iii_monthly_calculation__b01]),
      ClauseCitation("Clause_36B_f8962_10_SameEveryMonth", [IrsSourceIds.CORPUS_irs_8962_inst_2025__line_10__b01]),
      ClauseCitation("Clause_36B_f8962_11_AnnualRow", [IrsSourceIds.USC_s36b__b_1, IrsSourceIds.CORPUS_irs_8962_face_2025__face_part_ii__b01, IrsSourceIds.CORPUS_irs_pub_974_2025__part_ii_annual_calculation__b01]),
      ClauseCitation("Clause_36B_b_1_TotalCredit", [IrsSourceIds.USC_s36b__b, IrsSourceIds.USC_s36b__b_1, IrsSourceIds.CFR_s1_36b_3__a]),
      ClauseCitation("Clause_36B_f_1_AdvancePayments", [IrsSourceIds.USC_s36b__f_1, IrsSourceIds.CFR_s1_36b_4__a_1_ii_A]),
      ClauseCitation("Clause_36B_f_1_NetCredit", [IrsSourceIds.USC_s36b__f_1, IrsSourceIds.CFR_s1_36b_4__a_1_i]),
      ClauseCitation("Clause_36B_f_2_Excess", [IrsSourceIds.USC_s36b__f_2, IrsSourceIds.CFR_s1_36b_4__a_1_i]),
      ClauseCitation("Clause_36B_f_2_B_Table", [IrsSourceIds.CFR_s1_36b_4__a_3_ii, IrsSourceIds.CORPUS_irs_8962_inst_2025__table_5_repayment_limitation__b01]),
      ClauseCitation("Clause_36B_e_1_PaidForNotLawfullyPresent", [IrsSourceIds.USC_s36b__e_1_A, IrsSourceIds.CORPUS_irs_pub_974_2025__months_column_a_column_b_3__b06, IrsSourceIds.CORPUS_irs_pub_974_2025__months_column_a_column_b_3__b07]),
      ClauseCitation("Clause_36B_f_2_B_Limitation", [IrsSourceIds.CFR_s1_36b_4__a_3_i, IrsSourceIds.CORPUS_irs_8962_inst_2025__line_28__b01, IrsSourceIds.CORPUS_irs_pub_974_2025__lines_25_27_and_29__b01]),
      ClauseCitation("Clause_36B_f_2_TaxIncrease", [IrsSourceIds.USC_s36b__f_2, IrsSourceIds.CORPUS_irs_8962_face_2025__face_part_iii__b01])
    ]
  }

  function Coverage(): ModuleCoverage {
    ModuleCoverage(
      moduleName := "IRC_036B_PremiumTaxCredit",
      coveredSections := [IrsSourceIds.SEC_USC_s36b],
      clauseCitations := ClauseCitations(),
      outOfScope := [
        OutOfScopeBlock(IrsSourceIds.USC_s36b__b_3_A_ii_I, "Indexes the table of clause (i) for years after 2014. Clause (iii)(I) turns it off for 2021 through 2025."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__b_3_A_ii_II, "A second adjustment for years after 2018. Clause (iii)(I) turns it off for 2021 through 2025."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__b_3_A_ii_III, "Says when subclause (II) applies. Clause (iii)(I) turns it off for 2021 through 2025."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__b_3_B, "Names the benchmark plan. The premium of that plan is a fact: Form 1095-A column B, or the amount the taxpayer looked up. The engine takes the same fact."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__b_3_B_i, "Part of the search for the benchmark plan among the plans of one Exchange. Its premium is a fact here and in the engine."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__b_3_B_ii, "Self-only or family benchmark plan. The premium of the right one is a fact here and in the engine."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__b_3_B_cont, "The benchmark plan when one spouse is not lawfully present. The premium of the right plan is a fact here (benchmarkPremium)."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__b_3_C, "Adjusts the benchmark premium for the ages of the members. The adjusted premium is the fact on Form 1095-A column B."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__b_3_D, "Leaves out premiums for benefits that are not essential. Form 1095-A reports the premiums without them (26 CFR 1.36B-5(c)(1)(viii)(A))."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__b_3_E, "Adds the part of a dental plan's premium for children. Form 1095-A column A includes it (26 CFR 1.36B-5(c)(1)(viii)(B))."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__c_2_C, "Employer coverage. Not covered: whether a person can get affordable employer coverage in a month is a fact here (eligibleForOtherCoverage). The engine takes only its effect, a benchmark premium of 0 that the taxpayer states, and does not ask by default."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__c_2_C_i, "The test of affordable employer coverage, 9.02 percent of household income for 2025. Not covered: its answer is a fact here, and the engine takes only its effect, when the taxpayer states a benchmark premium of 0."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__c_2_C_cont, "The same test for a member of the employee's family. Not covered: its answer is a fact here, and the engine takes only its effect, when the taxpayer states a benchmark premium of 0."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__c_2_C_ii, "The test of minimum value, 60 percent of the costs. Not covered: its answer is a fact here, and the engine takes only its effect, when the taxpayer states a benchmark premium of 0."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__c_2_C_iii, "Enrollment in the employer plan ends the month's credit. Not covered: it is part of the fact eligibleForOtherCoverage, and the engine takes only its effect."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__c_2_C_iv, "Indexes the percentage of the test of employer coverage, which is a fact here."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__c_3_A_i, "Which plans qualify. A Marketplace reports only those on Form 1095-A."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__c_3_A_ii, "Plans of an Exchange with no check before enrollment. Pub. L. 119-21 section 71303(c) starts it with taxable years beginning after December 31, 2027."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__c_3_A_iii, "Plans of a special enrollment period based on income. Pub. L. 119-21 section 71304(b) starts it with plan years beginning after December 31, 2025."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__c_3_B, "Defines a grandfathered plan for the test of employer coverage, which is a fact here."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__c_4_D, "Points to section 9831(d)(2) for the definition of the arrangement. The employer reports one with code FF in box 12 of Form W-2."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__e_3, "Tells the Secretary to write rules on family size and income. It sets no amount."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__f_3, "What an Exchange reports to the taxpayer and the IRS. It sets no amount on a return."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__g_1, "Unemployment compensation received during 2021. It applies to that taxable year only."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__g_2, "Defines unemployment compensation for the rule of 2021."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__g_3, "The evidence for the rule of 2021."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__g_4, "How the rule of 2021 works with other paragraphs."),
        OutOfScopeBlock(IrsSourceIds.USC_s36b__h, "Lets the Secretary write regulations. Not covered: a policy shared by two tax families (Form 8962 Part IV), the calculation for the year of marriage (Part V), and the limit with the self-employed health insurance deduction (26 CFR 1.36B-4(a)(1)(ii), (a)(3)(iii) and (b)). The engine reports a gap on each.")
      ]
    )
  }

  // ---------------------------------------------------------------------------
  // Theorems
  // ---------------------------------------------------------------------------

  // § 36B(f): the taxpayer never gets a credit and owes a repayment, and the two sides of the form
  // account for the whole difference.
  lemma Theorem_CreditOrRepayment(credit: Dollars, advances: Dollars)
    ensures Clause_36B_f_1_NetCredit(credit, advances) == 0 || Clause_36B_f_2_Excess(credit, advances) == 0
    ensures Clause_36B_f_1_NetCredit(credit, advances) - Clause_36B_f_2_Excess(credit, advances) == credit - advances
  {}

  // § 36B(b)(2) and (c)(4)(B): a month's credit is between 0 and the month's premium.
  lemma Theorem_MonthlyCreditWithinPremium(box: BoxReading, m: Month, applicable: bool, contribution: Cents, income: Dollars)
    requires ValidMonth(m)
    ensures 0 <= Clause_36B_b_2_MonthRow(box, m, applicable, contribution, income).credit
    ensures Clause_36B_b_2_MonthRow(box, m, applicable, contribution, income).credit
         <= Clause_36B_b_2_MonthRow(box, m, applicable, contribution, income).enrollmentPremium
  {}

  // § 36B(c)(2)(A): only a coverage month gives a credit.
  lemma Theorem_NoCreditOutsideCoverageMonths(box: BoxReading, m: Month, applicable: bool, contribution: Cents, income: Dollars)
    requires m.enrollment == LaterInTheMonth || m.enrollment == NotEnrolled || m.eligibleForOtherCoverage
    ensures Clause_36B_b_2_MonthRow(box, m, applicable, contribution, income).credit == 0
  {}

  // § 36B(e)(1)(B): the method leaves the person out of the family and scales the income by the two
  // poverty lines. The income as a percent of the poverty line is then the same as before.
  lemma Theorem_e_1_B_SamePercentage(income: Dollars, lineOfAll: Dollars, lineWithoutThem: Dollars)
    requires lineOfAll > 0 && lineWithoutThem > 0
    // income x (lineWithoutThem / lineOfAll) / lineWithoutThem, against income / lineOfAll
    ensures (income * lineWithoutThem) * lineOfAll == income * (lineOfAll * lineWithoutThem)
    ensures forall percent :: percent >= 0 ==>
      ((PERCENT * (income * lineWithoutThem) >= percent * (lineOfAll * lineWithoutThem))
       <==> (PERCENT * income >= percent * lineOfAll))
  {
    forall percent | percent >= 0
      ensures (PERCENT * (income * lineWithoutThem) >= percent * (lineOfAll * lineWithoutThem))
         <==> (PERCENT * income >= percent * lineOfAll)
    {
      var difference := PERCENT * income - percent * lineOfAll;
      assert PERCENT * (income * lineWithoutThem) - percent * (lineOfAll * lineWithoutThem) == difference * lineWithoutThem;
      if difference >= 0 { assert difference * lineWithoutThem >= 0; }
      else { assert difference * lineWithoutThem < 0; }
    }
  }

  // 36B-D2-NEGATIVE-INCOME: below 100 percent of the poverty line the 2025 percentage is 0, so an income
  // of -$5,000 and one of 0 give the same contribution.
  lemma Theorem_NegativeIncomeChangesNoCredit(reading: PercentReading, income: Dollars, povertyLine: Dollars)
    requires povertyLine > 0 && income < povertyLine
    ensures Clause_36B_b_3_A_ApplicablePercentage(TAX_YEAR, Clause_36B_c_1_IncomePercent(reading, income, povertyLine)) == 0
  {
    var scaled := PERCENT * income;
    assert scaled < PERCENT * povertyLine;
    if FloorDiv(scaled, povertyLine) >= PERCENT {
      assert FloorDiv(scaled, povertyLine) * povertyLine <= scaled;
      assert PERCENT * povertyLine <= FloorDiv(scaled, povertyLine) * povertyLine;
    }
    assert !AtLeast(Clause_36B_c_1_IncomePercent(reading, income, povertyLine), TIER_150_iii.value);
  }

  // § 36B(b)(3)(A)(iii): never less than 0 and never more than 8.5 percent.
  lemma Theorem_PercentageRange(p: IncomePercent)
    requires p.denominator == 1
    ensures 0 <= Clause_36B_b_3_A_ApplicablePercentage(TAX_YEAR, p)
         <= AT_400_WHOLE_iii.value * PERCENT + AT_400_TENTHS_iii.value * TENTH_OF_A_PERCENT
  {}

  // 36B-B2-WHOLE-DOLLARS: twelve times line 8b is within $6 of line 8a.
  lemma Theorem_TwelveMonthsNearTheYear(annual: Dollars)
    ensures var monthly := Clause_36B_b_2_B_MonthlyContribution(WholeDollarBoxes, CENTS_PER_DOLLAR * annual) / CENTS_PER_DOLLAR;
      -MONTHS_b2.value <= (1 + 1) * (MONTHS_b2.value * monthly - annual) <= MONTHS_b2.value
  {}

  // The 2025 limits are the enacted amounts, increased.
  lemma Theorem_PublishedLimitsAreIncreases(status: FilingStatus, p: IncomePercent)
    ensures Clause_36B_f_2_B_Table(TAX_YEAR, status, p) >= Clause_36B_f_2_B_Table(LAST_YEAR_BEFORE_INDEXING.value, status, p)
  {}

  // --- Rows of Table 2 of the 2025 instructions, at both sides of each tier ---

  const FIGURE_151 := StatuteNumber(4, "151 0.0004", IrsSourceIds.CORPUS_irs_8962_inst_2025__enter_on__b01)
  const PERCENT_151 := StatuteNumber(151, "151 0.0004", IrsSourceIds.CORPUS_irs_8962_inst_2025__enter_on__b01)
  const FIGURE_239 := StatuteNumber(356, "239 0.0356", IrsSourceIds.CORPUS_irs_8962_inst_2025__enter_on__b02)
  const PERCENT_239 := StatuteNumber(239, "239 0.0356", IrsSourceIds.CORPUS_irs_8962_inst_2025__enter_on__b02)
  const FIGURE_301 := StatuteNumber(603, "301 0.0603", IrsSourceIds.CORPUS_irs_8962_inst_2025__enter_on__b03)
  const PERCENT_301 := StatuteNumber(301, "301 0.0603", IrsSourceIds.CORPUS_irs_8962_inst_2025__enter_on__b03)
  const FIGURE_399 := StatuteNumber(848, "399 0.0848", IrsSourceIds.CORPUS_irs_8962_inst_2025__enter_on__b03)
  const PERCENT_399 := StatuteNumber(399, "399 0.0848", IrsSourceIds.CORPUS_irs_8962_inst_2025__enter_on__b03)
  const FIGURE_400 := StatuteNumber(850, "400 or more 0.0850", IrsSourceIds.CORPUS_irs_8962_inst_2025__enter_on__b03)

  lemma Example_Table2()
    ensures Clause_36B_b_3_A_ApplicablePercentage(TAX_YEAR, IncomePercent(TIER_150_iii.value, 1)) == 0
    ensures Clause_36B_b_3_A_ApplicablePercentage(TAX_YEAR, IncomePercent(PERCENT_151.value, 1)) == FIGURE_151.value
    ensures Clause_36B_b_3_A_ApplicablePercentage(TAX_YEAR, IncomePercent(PERCENT_239.value, 1)) == FIGURE_239.value
    ensures Clause_36B_b_3_A_ApplicablePercentage(TAX_YEAR, IncomePercent(PERCENT_301.value, 1)) == FIGURE_301.value
    ensures Clause_36B_b_3_A_ApplicablePercentage(TAX_YEAR, IncomePercent(PERCENT_399.value, 1)) == FIGURE_399.value
    ensures Clause_36B_b_3_A_ApplicablePercentage(TAX_YEAR, IncomePercent(ABOVE_CEILING_L5.value, 1)) == FIGURE_400.value
  {}

  // --- 26 CFR § 1.36B-4(b)(5) Example 1: why the percent is a whole number (36B-B3A-WHOLE-PERCENT) ---

  const REG_B5_INCOME := StatuteNumber(35000, "household income will be $35,000 (183 percent", IrsSourceIds.CFR_s1_36b_4__b_5_ex1)
  const REG_B5_PERCENT := StatuteNumber(183, "household income will be $35,000 (183 percent", IrsSourceIds.CFR_s1_36b_4__b_5_ex1)
  const REG_B5_FIGURE := StatuteNumber(552, "($35,000 × .0552)", IrsSourceIds.CFR_s1_36b_4__b_5_ex1)

  // The example does not print its poverty line. The 2012 guideline for a family of three was $19,090,
  // so the exact income is 183.34 percent, and the exact percentage would be 5.53.
  lemma Example_WholePercent()
    ensures Clause_36B_b_3_A_ApplicablePercentage(LAST_YEAR_BEFORE_INDEXING.value, IncomePercent(REG_B5_PERCENT.value, 1)) == REG_B5_FIGURE.value
  {}

  // --- 26 CFR § 1.36B-3(d)(2) Examples 1 and 2 ---

  const REG_D2_PREMIUM := StatuteNumber(400, "monthly premium of $400", IrsSourceIds.CFR_s1_36b_3__d_2_ex1)
  const REG_D2_BENCHMARK := StatuteNumber(500, "benchmark plan premium is $500", IrsSourceIds.CFR_s1_36b_3__d_2_ex1)
  const REG_D2_CONTRIBUTION := StatuteNumber(80, "monthly contribution amount is $80", IrsSourceIds.CFR_s1_36b_3__d_2_ex1)
  const REG_D2_CREDIT := StatuteNumber(400, "premium assistance amount for a coverage month is $400", IrsSourceIds.CFR_s1_36b_3__d_2_ex1)
  const REG_D2_MAXIMUM := StatuteNumber(420, "Q's monthly enrollment premium, and $420", IrsSourceIds.CFR_s1_36b_3__d_2_ex1)

  function PlainMonth(premium: Cents, benchmark: Cents): Month {
    Month(FromTheFirst, false, [premium], 0, 0, false, benchmark, [], false, 0, benchmark, NoArrangement)
  }

  lemma Example_LesserOfTwoAmounts(box: BoxReading, income: Dollars)
    ensures var row := Clause_36B_b_2_MonthRow(box,
        PlainMonth(CENTS_PER_DOLLAR * REG_D2_PREMIUM.value, CENTS_PER_DOLLAR * REG_D2_BENCHMARK.value),
        true, CENTS_PER_DOLLAR * REG_D2_CONTRIBUTION.value, income);
      && SameAmount(row.maximumAssistance, REG_D2_MAXIMUM.value)
      && SameAmount(row.credit, REG_D2_CREDIT.value)
  {
    var premium := CENTS_PER_DOLLAR * REG_D2_PREMIUM.value;
    assert SumSeq([premium]) == premium + SumSeq([]);
  }
}
