/*
 * California R&TC §§ 17072 to 17076, 17081 to 17158 and 17201 to 17280 as they appear on Schedule CA
 * (540), California Adjustments, tax year 2025: columns B and C of Part I (income and adjustments to
 * income) and Part II (itemized deductions). Schedule CA (540NR) runs the same columns (§ 17301.4).
 *
 * What California adopts. For 2025 "Internal Revenue Code" means the Code "as enacted on" January 1,
 * 2025 (§ 17024.5(a)(1)(Q), Stats. 2025, ch. 231, SB 711). The federal act of July 4, 2025 (Pub. L.
 * 119-21) came later, so it does not apply. The earlier federal changes apply, unless a section says
 * that they do not. Column A is the federal amount, so each line below has an entry in column B or C.
 *
 *   Part I
 *     1a       earnings of a tribal member                              out   § 17131.7(a)
 *     1h       employer's payments to a health savings account          in    § 17131.4(a)
 *     2b       interest on U.S. obligations                             out   31 U.S.C. § 3124
 *     2b       interest on bonds of other states                        in    §§ 17133, 17143
 *     2b, 3b   what a health savings account earns                      in    § 17215.4
 *     5b       Tier 2 railroad retirement                               out   § 17087(b)
 *     5b       military retirement and survivor pay, up to $20,000      out   §§ 17132.9, 17132.10 (new)
 *     6b       Social Security, Tier 1 railroad retirement              out   § 17087(a)
 *     B1       refund of state income tax                               out   §§ 17142, 17220(a)
 *     B2a, 19a alimony, agreements of 2019 to 2025                      in    §§ 17091, 17201.3
 *     B7       unemployment compensation                                out   § 17083
 *     8a, 9b   the net operating loss is figured again                        §§ 17276, 17276.24
 *     8b       California lottery winnings                              out   Gov. Code § 8880.68
 *     8c       canceled home debt; an employer's student loan payments  in    §§ 17144.5(a), 17151(e)
 *     8d, 24j  foreign earned income and housing                        in    § 17024.5(b)(7)
 *     8e, 8f   medical and health savings accounts                            §§ 17215.1, 17215.4
 *     8n, 8o   income of a controlled foreign corporation               out   § 17024.5(b)(8)
 *     8p       excess business loss                                           § 17560.5
 *     8z       section 529 accounts: school before college, a Roth IRA  in    § 17140.3(d) and (f)
 *     8z       federal relief payments for a wildfire or East Palestine in    §§ 17158.5, 17131.11
 *     11       educator expenses                                        out   § 17072(b)
 *     13       health savings account deduction                         out   § 17215.4
 *     14       moving expenses                                          in    § 17201.1(b)
 *     21       student loan interest, with military pay                 in    § 17140.5(d)(2)
 *     24i      attorney fees of a whistleblower                         out   § 17072(c)
 *   Part II
 *     4        expenses that a health savings account paid              in    § 17215.4
 *     5a, 5e   state income or sales tax; no limit on property tax            § 17220(a) to (c)
 *     6        foreign income tax out; foreign property tax in                § 17220(a), (c)
 *     8        home loans: $1,000,000, and $100,000 of home equity      in    § 17225(b)
 *     11, 12   cash at 50 percent; conservation gifts at 30 percent           § 17250.1(b), (c)
 *     15       casualty and theft losses outside a federal disaster     in    § 17204
 *     19 to 25 employee and investment expenses above 2 percent         in    § 17076(c)
 *
 * What the act of 2025 changes on a 2025 return, and California does not follow: the state and local
 * tax limit of $40,000 (line 5e), section 529 accounts (line 8z), research expenses and faster write-offs
 * (lines 3, 5 and 6) and small business stock (line 7a). The new deductions for tips,
 * overtime, seniors and car loans come after federal adjusted gross income, so no line here has them.
 *
 * Other modules:
 *   - CA_RTC_17073_5_StandardDeduction: line 29, the limit of § 17077. It is an input here.
 *   - CA_RTC_17041_TaxBrackets: the standard deduction in line 30, which this module calls.
 *   - CA_RTC_17250_Depreciation (FTB 3885A), CA_RTC_17561_PassiveLoss (FTB 3801), CA_RTC_18151_CapitalGains
 *     (Schedule D (540)), CA_RTC_17551_ExcessBusinessLoss (FTB 3461), CA_RTC_17201_InvestmentInterest
 *     (FTB 3526), CA_RTC_18031_InstallmentLikeKind.
 * Not covered here, although the engine figures it: Schedule D-1 (line 4), a child's income on form FTB
 * 3803, a trust distribution on form FTB 5870A and an exemption by treaty (line 8z), the zone losses of
 * forms FTB 3805Z, 3807 and 3809 (line 9b3), the lump sum of Schedule G-1 (line 5b) and dependent care
 * benefits (line 1e). `fromOtherForms` holds these amounts. The California amounts of a Schedule K-1 (line 5)
 * are the owner's own figures: `rentalsAndEntities`, or `trustsAndRemics` for an estate or a trust.
 * Not covered, and the engine has no fact for them: the expenses of a professional gambler above the
 * winnings (line 3, § 17204.2) and the other items that the sections on line 8z leave out of income.
 * A gift carried over from an earlier year (line 13) is a stated amount, and no limit tests it here. The
 * net operating loss of a nonresident follows California income (§ 17041(i)), so lines 9b1 and 9b2 are
 * right for Schedule CA (540) only. The income for these losses leaves out line 5 of form FTB 3805V,
 * Part II, which figures the itemized deductions again; the engine reports a gap there.
 */

include "../shared/TaxCore.dfy"
include "CaSourceIds.dfy"
include "CA_RTC_17041_TaxBrackets.dfy"

module CA_RTC_17072_ScheduleCA_Conformity {
  import opened TaxCore
  import CaSourceIds
  import TaxBrackets = CA_RTC_17041_TaxBrackets

  // ---------------------------------------------------------------------------
  // Numbers, each as its own block prints it (checked by checkNumbers.mjs)
  // ---------------------------------------------------------------------------

  // §§ 17091 and 17201.3. The federal repeal starts after 2018 (Pub. L. 115-97, § 11051(c)).
  const LAST_YEAR_OF_FEDERAL_ALIMONY := StatuteNumber(2018, "agreement was executed after December 31, 2018", CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_2a_alimony_received__b01)
  const LAST_YEAR_OF_ALIMONY_17091b := StatuteNumber(2025, "executed after December 31, 2025", CaSourceIds.CA_RTC_s17091__b)
  const LAST_YEAR_OF_ALIMONY_17201_3b := StatuteNumber(2025, "executed after December 31, 2025", CaSourceIds.CA_RTC_s17201_3__b)

  // §§ 17132.9 and 17132.10: military retirement pay and survivor annuities.
  const MILITARY_FIRST_YEAR_a := StatuteNumber(2025, "on or after January 1, 2025, and before January 1, 2030", CaSourceIds.CA_RTC_s17132_9__a)
  const MILITARY_END_YEAR_a := StatuteNumber(2030, "on or after January 1, 2025, and before January 1, 2030", CaSourceIds.CA_RTC_s17132_9__a)
  const RETIREMENT_PAY_MAXIMUM_a := StatuteNumber(20000, "not to exceed twenty thousand dollars ($20,000)", CaSourceIds.CA_RTC_s17132_9__a)
  const RETIREMENT_AGI_JOINT_b := StatuteNumber(250000, "does not exceed two hundred fifty thousand dollars ($250,000)", CaSourceIds.CA_RTC_s17132_9__b)
  const RETIREMENT_AGI_OTHER_b := StatuteNumber(125000, "does not exceed one hundred twenty-five thousand dollars ($125,000)", CaSourceIds.CA_RTC_s17132_9__b)
  const SURVIVOR_FIRST_YEAR_a := StatuteNumber(2025, "on or after January 1, 2025, and before January 1, 2030", CaSourceIds.CA_RTC_s17132_10__a)
  const SURVIVOR_END_YEAR_a := StatuteNumber(2030, "on or after January 1, 2025, and before January 1, 2030", CaSourceIds.CA_RTC_s17132_10__a)
  const SURVIVOR_ANNUITY_MAXIMUM_a := StatuteNumber(20000, "not to exceed twenty thousand dollars ($20,000)", CaSourceIds.CA_RTC_s17132_10__a)
  const SURVIVOR_AGI_JOINT_b := StatuteNumber(250000, "does not exceed two hundred fifty thousand dollars ($250,000)", CaSourceIds.CA_RTC_s17132_10__b)
  const SURVIVOR_AGI_OTHER_b := StatuteNumber(125000, "does not exceed one hundred twenty-five thousand dollars ($125,000)", CaSourceIds.CA_RTC_s17132_10__b)

  // IRC § 217, without the suspension: the tests and the mileage rate of form FTB 3913.
  const MOVE_DISTANCE := StatuteNumber(50, "must be at least 50 miles farther from your old home", CaSourceIds.CORPUS_ca_3913_inst_2025__distance_test__b01)
  const MOVE_CENTS_A_MILE := StatuteNumber(21, "Mileage at the rate of 21 cents a mile", CaSourceIds.CORPUS_ca_3913_inst_2025__line_2__b01)

  // IRC § 221(b), student loan interest, with the 2025 amounts.
  const STUDENT_LOAN_MAXIMUM := StatuteNumber(2500, "on qualified student loans but not more than $2,500", CaSourceIds.CORPUS_ca_540nr_sched_ca_inst_2025__line_11_through_line_25__b05)
  const STUDENT_LOAN_START := StatuteNumber(85000, "or qualifying surviving spouse/RDP – $85,000", CaSourceIds.CORPUS_ca_540nr_sched_ca_inst_2025__line_11_through_line_25__b05)
  const STUDENT_LOAN_START_JOINT := StatuteNumber(170000, "Married/RDP filing jointly – $170,000", CaSourceIds.CORPUS_ca_540nr_sched_ca_inst_2025__line_11_through_line_25__b05)
  const STUDENT_LOAN_RANGE := StatuteNumber(15000, "by $15,000 ($30,000 if married/RDP filing jointly)", CaSourceIds.CORPUS_ca_540nr_sched_ca_inst_2025__line_11_through_line_25__b05)
  const STUDENT_LOAN_RANGE_JOINT := StatuteNumber(30000, "by $15,000 ($30,000 if married/RDP filing jointly)", CaSourceIds.CORPUS_ca_540nr_sched_ca_inst_2025__line_11_through_line_25__b05)

  // § 17276.24: no net operating loss deduction for 2024 to 2026.
  const SUSPENSION_FIRST_YEAR_a := StatuteNumber(2024, "beginning on or after January 1, 2024, and before January 1, 2027", CaSourceIds.CA_RTC_s17276_24__a)
  const SUSPENSION_END_YEAR_a := StatuteNumber(2027, "beginning on or after January 1, 2024, and before January 1, 2027", CaSourceIds.CA_RTC_s17276_24__a)
  const BUSINESS_INCOME_BELOW_c1 := StatuteNumber(1000000, "Net business income of less than one million dollars ($1,000,000)", CaSourceIds.CA_RTC_s17276_24__c)
  const MODIFIED_AGI_BELOW_c2 := StatuteNumber(1000000, "Modified adjusted gross income of less than one million dollars ($1,000,000)", CaSourceIds.CA_RTC_s17276_24__c)

  // IRC § 213(a), as of January 1, 2025: 7.5 percent. § 17241 has the same rate for the years before 2021.
  const MEDICAL_WHOLE_PERCENT := StatuteNumber(7, "Multiply line 2 by 7.5% (0.075)", CaSourceIds.CORPUS_ca_540_sched_ca_face_2025__face_part_ii__b01)

  // The federal limit as the face of the schedule prints it for column A of line 5e.
  const SALT_ON_THE_FACE := StatuteNumber(40000, "smaller of line 5d or $40,000", CaSourceIds.CORPUS_ca_540_sched_ca_face_2025__face_part_ii__b01)
  const SALT_ON_THE_FACE_SEPARATE := StatuteNumber(20000, "($20,000 if married filing separately)", CaSourceIds.CORPUS_ca_540_sched_ca_face_2025__face_part_ii__b01)

  // IRC § 163(h)(3)(B)(ii) and (C)(ii), without subparagraph (F) (§ 17225(b)).
  const ACQUISITION_DEBT := StatuteNumber(1000000, "from $1,000,000 ($500,000 for married filing separately)", CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_8_home_mortgage_interest__b01)
  const ACQUISITION_DEBT_SEPARATE := StatuteNumber(500000, "from $1,000,000 ($500,000 for married filing separately)", CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_8_home_mortgage_interest__b01)
  const HOME_EQUITY_DEBT := StatuteNumber(100000, "on up to $100,000 ($50,000 for married filing separately)", CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_8_home_mortgage_interest__b01)
  const HOME_EQUITY_DEBT_SEPARATE := StatuteNumber(50000, "on up to $100,000 ($50,000 for married filing separately)", CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_8_home_mortgage_interest__b01)

  // IRC § 170(b)(1), without subparagraph (G) (§ 17250.1(b)). The federal act of 2025 changed (B) for
  // 2026, so the text of (A) to (D) that California adopts is the one these publications state.
  const LIMIT_170b1A := StatuteNumber(50, "limits the amount of your deduction to 50% of your federal AGI", CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_11_gifts_by_cash_or_check__b01)
  const LIMIT_170b1B := StatuteNumber(30, "tions is limited to 30% of your AGI, or if less, 50% of your AGI", CaSourceIds.CORPUS_irs_pub_526_2025__limits_based_on_30_of_agi__b03)
  const LIMIT_170b1C := StatuteNumber(30, "tal gain property to 50% limit organizations is limited to 30% of your AGI", CaSourceIds.CORPUS_irs_pub_526_2025__limits_based_on_30_of_agi__b04)
  const LIMIT_170b1D := StatuteNumber(20, "those contributions is limited to 20% of your AGI", CaSourceIds.CORPUS_irs_pub_526_2025__limit_based_on_20_of_agi__b01)

  // IRC § 67(a), without subsection (g) (§ 17076(c)).
  const MISCELLANEOUS_FLOOR := StatuteNumber(2, "Multiply line 23 by 2% (0.02)", CaSourceIds.CORPUS_ca_540_sched_ca_face_2025__face_part_ii_2__b01)

  // Pub. 526, an example that two theorems at the end use.
  const EXAMPLE_AGI := StatuteNumber(50000, "Your AGI is $50,000", CaSourceIds.CORPUS_irs_pub_526_2025__limits_based_on_30_of_agi__b01)
  const EXAMPLE_PROPERTY := StatuteNumber(15000, "with an FMV of $15,000", CaSourceIds.CORPUS_irs_pub_526_2025__limits_based_on_30_of_agi__b01)
  const EXAMPLE_CASH := StatuteNumber(10000, "You also gave $10,000 cash", CaSourceIds.CORPUS_irs_pub_526_2025__limits_based_on_30_of_agi__b01)

  // ---------------------------------------------------------------------------
  // Conflicts between the texts. The code selects each rule from `.chosen`.
  // ---------------------------------------------------------------------------

  // Column A of line 5e. The two amounts differ above $500,000 of income ($250,000 on a separate
  // return), where the federal limit falls to $10,000. California's deduction is the same.
  datatype TaxColumnA = FederalLine5e | SmallerOfLine5dAndTheFace
  const ACTIVE_TAX_COLUMN_A_RULE: RuleChoice<TaxColumnA> := RuleChoice(
    id             := "CA17220-LINE-5E-COLUMN-A",
    chosen         := FederalLine5e,
    rejected       := SmallerOfLine5dAndTheFace,
    chosenSource   := CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_1_through_line_16__b01,
    rejectedSource := CaSourceIds.CORPUS_ca_540_sched_ca_face_2025__face_part_ii__b01,
    reason         := "Column A holds \"the same amounts you entered on your federal Schedule A\", and the federal limit falls with income (IRC § 164(b)(7)(B)). The face prints only \"the smaller of line 5d or $40,000\". Column C adds back line 5d less column A, so the deduction is lines 5b and 5c in both."
  )

  // HSA: the medical expenses that the account paid.
  datatype HsaMedicalFloor = OneFloorForAllExpenses | FloorOnTheAccountsPayments
  const ACTIVE_HSA_MEDICAL_RULE: RuleChoice<HsaMedicalFloor> := RuleChoice(
    id             := "CA17215_4-HSA-MEDICAL-FLOOR",
    chosen         := OneFloorForAllExpenses,
    rejected       := FloorOnTheAccountsPayments,
    chosenSource   := CaSourceIds.CA_RTC_s17215_4__text + "; IRC § 213(a)",
    rejectedSource := CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_1_through_line_4__b01,
    reason         := "§ 17215.4 takes § 223 away, so a bill that the account paid is a medical expense like the others, and § 213(a) has one floor for the total. The instructions say to enter \"the qualified expenses paid that exceed 7.5% of federal AGI\", which read alone takes a second floor off."
  )

  // HSA: what leaves the account and is federal income.
  datatype HsaIncome = AllOfLine8f | DistributionsOnly
  const ACTIVE_HSA_INCOME_RULE: RuleChoice<HsaIncome> := RuleChoice(
    id             := "CA17215_4-LINE-8F",
    chosen         := AllOfLine8f,
    rejected       := DistributionsOnly,
    chosenSource   := CaSourceIds.CA_RTC_s17215_4__text,
    rejectedSource := CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_8_other_income__b03,
    reason         := "Line 8f also has the income of § 223(b)(8)(B), for a person who does not stay covered in the testing period (Form 8889, Part III). It is the federal deduction of an earlier year, which California never gave. § 17215.4 says that § 223 \"shall not apply\". The instructions name only \"the distribution not used for qualified medical expenses\"."
  )

  datatype HsaDividendLine = DividendsOnLine3 | AllOnLine2
  const ACTIVE_HSA_DIVIDEND_RULE: RuleChoice<HsaDividendLine> := RuleChoice(
    id             := "CA17215_4-HSA-DIVIDENDS",
    chosen         := DividendsOnLine3,
    rejected       := AllOnLine2,
    chosenSource   := CaSourceIds.CORPUS_ftb_pub_1001_2025__health_savings_account_hsa__b01,
    rejectedSource := CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_2_taxable_interest__b03,
    reason         := "Pub. 1001 puts the account's interest on line 2 and its dividends on line 3. The instructions for line 2 name \"interest or earnings in an HSA\". Income is the same."
  )

  // § 170(b)(1)(E) ends for California (§ 17250.1(c)), so a conservation gift follows (A) to (D).
  datatype ConservationLimit = LimitOfTheProperty | ThirtyPercentAlways
  const ACTIVE_CONSERVATION_RULE: RuleChoice<ConservationLimit> := RuleChoice(
    id             := "CA17250_1-CONSERVATION-LIMIT",
    chosen         := LimitOfTheProperty,
    rejected       := ThirtyPercentAlways,
    chosenSource   := CaSourceIds.CA_RTC_s17250_1__c + "; IRC § 170(b)(1)(A) and (C)",
    rejectedSource := CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_12_other_than_by_cash_or_check__b01,
    reason         := "The 30 percent limit of § 170(b)(1)(C) is for \"capital gain property\", and an easement is that when the land was held for more than a year. For other land, or with the election of (C)(iii), the limit is 50 percent. The instructions say \"no more than 30% of federal AGI\" for each one."
  )

  // § 17053.87(c)(2): no deduction for a contribution to the College Access Tax Credit Fund.
  datatype CollegeAccessEntry = WhatTheFederalDeductionHolds | WholeContribution
  const ACTIVE_COLLEGE_ACCESS_RULE: RuleChoice<CollegeAccessEntry> := RuleChoice(
    id             := "CA17053_87-COLLEGE-ACCESS",
    chosen         := WhatTheFederalDeductionHolds,
    rejected       := WholeContribution,
    chosenSource   := CaSourceIds.CA_RTC_s17053_87__c,
    rejectedSource := CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_11_gifts_by_cash_or_check__b01,
    reason         := "The statute allows no deduction for the contribution. The federal deduction is already less by the state credit (26 CFR § 1.170A-1(h)(3)), so column A holds half of it. Column B with \"the amount used to calculate\" the credit, the whole contribution, would also take out other gifts."
  )

  // A home loan above $1,000,000. California adopts § 163(h)(3)(B) and (C).
  datatype DebtAboveTheLimit = HomeEquityDebt | NotHomeEquityDebt
  const ACTIVE_LARGE_LOAN_RULE: RuleChoice<DebtAboveTheLimit> := RuleChoice(
    id             := "CA17225-DEBT-ABOVE-1000000",
    chosen         := HomeEquityDebt,
    rejected       := NotHomeEquityDebt,
    chosenSource   := "IRC § 163(h)(3)(C)(i); Rev. Rul. 2010-25",
    rejectedSource := "Pau v. Commissioner, T.C. Memo. 1997-43",
    reason         := "Home equity debt is \"any indebtedness (other than acquisition indebtedness) secured by a qualified residence\". Rev. Rul. 2010-25: a loan to buy the home \"can constitute home equity indebtedness to the extent it exceeds $1 million\". The Service does not follow Pau. So a loan of $1,200,000 gives the interest on $1,100,000."
  )

  // The income of registered domestic partners, for each limit by percentage of income.
  datatype PartnersAgi = AsOnOneFederalReturn | SumOfTheTwoReturns
  const ACTIVE_PARTNERS_AGI_RULE: RuleChoice<PartnersAgi> := RuleChoice(
    id             := "CA17024_5-PARTNERS-AGI",
    chosen         := AsOnOneFederalReturn,
    rejected       := SumOfTheTwoReturns,
    chosenSource   := CaSourceIds.CA_RTC_s17024_5__h_2,
    rejectedSource := CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__general_information__b22 + "; " + CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__general_information__b23,
    reason         := "§ 17024.5(h)(2)(B): the income \"on a federal tax return computed as if the registered domestic partner ... was treated as a spouse\". The instructions take \"the combined federal adjusted gross income (AGI) of each partner's individual tax return\" and say that it can differ from Form 540, line 13. FTB Pub. 737 uses the \"recalculated joint AGI\" for medical expenses, as the statute does."
  )

  // A tribal member who lives on the reservation, with military pay.
  datatype TribalMilitaryPay = LeftOutOfTheAgi | InTheAgi
  const ACTIVE_TRIBAL_AGI_RULE: RuleChoice<TribalMilitaryPay> := RuleChoice(
    id             := "CA17140_5-TRIBAL-MILITARY-PAY",
    chosen         := LeftOutOfTheAgi,
    rejected       := InTheAgi,
    chosenSource   := CaSourceIds.CORPUS_ftb_pub_1001_2025__item_differences_between_federal__b02 + "; 50 U.S.C. § 4001(f)",
    rejectedSource := CaSourceIds.CA_RTC_s17024_5__h_2,
    reason         := "Pub. 1001: these persons \"must refigure any AGI percentage calculation(s) by first subtracting military compensation from federal AGI\". § 17140.5(d)(2) says so for a servicemember not domiciled in California only. The federal statute taxes this member under the laws for reservations \"and not the State\", and it is above § 17024.5(h)(2)."
  )

  // The suspension of 2024 to 2026 and disaster losses.
  datatype DisasterException = TheDisasterLossOnly | EachLossOfTheTaxpayer
  const ACTIVE_DISASTER_RULE: RuleChoice<DisasterException> := RuleChoice(
    id             := "CA17276_24-DISASTER-LOSS",
    chosen         := TheDisasterLossOnly,
    rejected       := EachLossOfTheTaxpayer,
    chosenSource   := CaSourceIds.CA_RTC_s17207_14__c,
    rejectedSource := CaSourceIds.CORPUS_ca_3805v_inst_2025__part_iii_limitations__b02,
    reason         := "§ 17207.14(c): a law that suspends the deduction \"shall not apply to a net operating loss attributable to the loss\" from the disaster. The instructions say that \"taxpayers ... with disaster loss carryovers are not affected\", which read alone frees the other losses too."
  )

  // One limit of $20,000 on a joint return, or one for each spouse.
  datatype MilitaryLimit = OneForEachReturn | OneForEachSpouse
  const ACTIVE_MILITARY_LIMIT_RULE: RuleChoice<MilitaryLimit> := RuleChoice(
    id             := "CA17132_9-JOINT-RETURN",
    chosen         := OneForEachReturn,
    rejected       := OneForEachSpouse,
    chosenSource   := CaSourceIds.CA_RTC_s17132_9__b + "; " + CaSourceIds.CORPUS_ftb_pub_1032_2025__military_retirement_exclusion__b01,
    rejectedSource := CaSourceIds.CA_RTC_s17132_9__a,
    reason         := "Subdivision (a) limits what \"a qualified taxpayer\" leaves out. Subdivision (b)(1)(A) defines the taxpayer \"in the case of ... spouses filing a joint return\" by one income of $250,000, so the spouses are one taxpayer. Pub. 1032: \"The exclusion is capped at $20,000 for ... spouses filing a joint return\", for each of the two kinds of pay. No ruling was found."
  )

  // An insolvent person whose home loan was reduced.
  datatype CanceledHomeDebt = InsolvencyStillExcludes | WholeDischarge
  const ACTIVE_HOME_DEBT_RULE: RuleChoice<CanceledHomeDebt> := RuleChoice(
    id             := "CA17144_5-INSOLVENT-HOMEOWNER",
    chosen         := InsolvencyStillExcludes,
    rejected       := WholeDischarge,
    chosenSource   := CaSourceIds.CA_RTC_s17144_5__a + "; IRC § 108(a)(1)(B) and (a)(2)(C)",
    rejectedSource := CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_8_other_income__b01,
    reason         := "California ended only the exclusion for home loans, § 108(a)(1)(E), for discharges after 2014. § 108(a)(2)(C) turns off the insolvency exclusion only for \"a discharge to which paragraph (1)(E) applies\", and for California (1)(E) applies to none. The instructions add \"the amount of discharge\" and do not mention insolvency. The Franchise Tax Board's page on mortgage relief does: \"The taxpayer was insolvent when the discharge occurred.\""
  )

  // Money from a section 529 account for a purpose that only federal law accepts.
  datatype EducationAccountIncome = EarningsPart | WholeAmount
  const ACTIVE_529_RULE: RuleChoice<EducationAccountIncome> := RuleChoice(
    id             := "CA17140_3-529-EARNINGS",
    chosen         := EarningsPart,
    rejected       := WholeAmount,
    chosenSource   := CaSourceIds.CA_RTC_s17140_3__d_2_C + "; " + CaSourceIds.CA_RTC_s17140_3__f + "; " + CaSourceIds.CORPUS_ftb_pub_1005_2025__qualified_higher_education_expenses_of_irc_section__b01,
    rejectedSource := CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_8_other_income__b06 + "; " + CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_8_other_income__b08,
    reason         := "The distribution is income \"in the manner as provided under Section 72\", so what the owner paid in comes back free. Pub. 1005: \"the earnings portion of a non-qualified distribution ... is includable in California taxable income\". The instructions for line 8z add \"the amount distributed\"."
  )

  // Student loan interest of a servicemember not domiciled in California, when the federal deduction is 0.
  datatype FederalDeductionOfZero = FigureItAgain | NoDeduction
  const ACTIVE_STUDENT_LOAN_RULE: RuleChoice<FederalDeductionOfZero> := RuleChoice(
    id             := "CA17140_5-STUDENT-LOAN-ZERO",
    chosen         := FigureItAgain,
    rejected       := NoDeduction,
    chosenSource   := CaSourceIds.CA_RTC_s17140_5__d + "; IRC § 221(b)(2)",
    rejectedSource := CaSourceIds.CORPUS_ca_540nr_sched_ca_inst_2025__line_11_through_line_25__b05,
    reason         := "§ 17140.5(d)(2) takes military pay off adjusted gross income for each limit based on it, and the limit of § 221(b)(2) is one. The worksheet says of a federal amount of zero: \"STOP. You are not allowed a deduction for California\". That is right for a person who cannot have the deduction, and wrong when only the military pay brought it to zero."
  )

  // The income for that limit, when the federal return excludes foreign income.
  datatype StudentLoanIncome = ExcludedIncomeComesBack | ExcludedIncomeStaysOut
  const ACTIVE_STUDENT_LOAN_INCOME_RULE: RuleChoice<StudentLoanIncome> := RuleChoice(
    id             := "CA17140_5-STUDENT-LOAN-INCOME",
    chosen         := ExcludedIncomeComesBack,
    rejected       := ExcludedIncomeStaysOut,
    chosenSource   := "IRC § 221(b)(2)(C)(i); " + CaSourceIds.CORPUS_ftb_pub_1001_2025__adjustments_to_income__b05,
    rejectedSource := CaSourceIds.CORPUS_ca_540nr_sched_ca_inst_2025__line_11_through_line_25__b05 + "; " + CaSourceIds.CA_RTC_s17024_5__b_7,
    reason         := "§ 221(b)(2)(C)(i) figures the income \"without regard to\" §§ 911, 931 and 933, and the federal deduction in column A follows it. Pub. 1001: \"California conforms to federal law regarding student loan interest deduction except for\" military taxpayers, whose pay comes off. California's worksheet adds back the student loan deduction only. § 17024.5(b)(7) says that a reference to § 911 is not applicable, which could also mean no addition; but then $1 of military pay would change the deduction by the whole foreign exclusion."
  )

  function ConflictRecords(): seq<RuleConflictRecord> {
    var name := "CA_RTC_17072_ScheduleCA_Conformity";
    [
      RuleConflictRecord(
        ACTIVE_TAX_COLUMN_A_RULE.id, name, "form_mechanics", "FederalLine5e", "SmallerOfLine5dAndTheFace",
        ACTIVE_TAX_COLUMN_A_RULE.chosenSource, ACTIVE_TAX_COLUMN_A_RULE.rejectedSource,
        "Modified AGI above $500,000 ($250,000 on a separate return); no change of the deduction",
        ACTIVE_TAX_COLUMN_A_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_HSA_MEDICAL_RULE.id, name, "partial_conflict", "OneFloorForAllExpenses", "FloorOnTheAccountsPayments",
        ACTIVE_HSA_MEDICAL_RULE.chosenSource, ACTIVE_HSA_MEDICAL_RULE.rejectedSource,
        "An itemizer whose health savings account paid medical expenses",
        ACTIVE_HSA_MEDICAL_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_HSA_INCOME_RULE.id, name, "partial_conflict", "AllOfLine8f", "DistributionsOnly",
        ACTIVE_HSA_INCOME_RULE.chosenSource, ACTIVE_HSA_INCOME_RULE.rejectedSource,
        "Income in Part III of Form 8889 (line 20)",
        ACTIVE_HSA_INCOME_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_HSA_DIVIDEND_RULE.id, name, "form_mechanics", "DividendsOnLine3", "AllOnLine2",
        ACTIVE_HSA_DIVIDEND_RULE.chosenSource, ACTIVE_HSA_DIVIDEND_RULE.rejectedSource,
        "Dividends inside a health savings account; no change of income",
        ACTIVE_HSA_DIVIDEND_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_CONSERVATION_RULE.id, name, "partial_conflict", "LimitOfTheProperty", "ThirtyPercentAlways",
        ACTIVE_CONSERVATION_RULE.chosenSource, ACTIVE_CONSERVATION_RULE.rejectedSource,
        "A conservation gift of land held for one year or less, or with the election of § 170(b)(1)(C)(iii)",
        ACTIVE_CONSERVATION_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_COLLEGE_ACCESS_RULE.id, name, "partial_conflict", "WhatTheFederalDeductionHolds", "WholeContribution",
        ACTIVE_COLLEGE_ACCESS_RULE.chosenSource, ACTIVE_COLLEGE_ACCESS_RULE.rejectedSource,
        "A contribution to the College Access Tax Credit Fund on federal Schedule A",
        ACTIVE_COLLEGE_ACCESS_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_LARGE_LOAN_RULE.id, name, "partial_conflict", "HomeEquityDebt", "NotHomeEquityDebt",
        ACTIVE_LARGE_LOAN_RULE.chosenSource, ACTIVE_LARGE_LOAN_RULE.rejectedSource,
        "A loan to buy the home above $1,000,000 ($500,000 on a separate return)",
        ACTIVE_LARGE_LOAN_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_PARTNERS_AGI_RULE.id, name, "partial_conflict", "AsOnOneFederalReturn", "SumOfTheTwoReturns",
        ACTIVE_PARTNERS_AGI_RULE.chosenSource, ACTIVE_PARTNERS_AGI_RULE.rejectedSource,
        "Registered domestic partners with an adjustment on Schedule RDP",
        ACTIVE_PARTNERS_AGI_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_TRIBAL_AGI_RULE.id, name, "partial_conflict", "LeftOutOfTheAgi", "InTheAgi",
        ACTIVE_TRIBAL_AGI_RULE.chosenSource, ACTIVE_TRIBAL_AGI_RULE.rejectedSource,
        "A tribal member domiciled on a reservation, with military pay, who itemizes, has student loan interest or has a passive rental loss",
        ACTIVE_TRIBAL_AGI_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_DISASTER_RULE.id, name, "partial_conflict", "TheDisasterLossOnly", "EachLossOfTheTaxpayer",
        ACTIVE_DISASTER_RULE.chosenSource, ACTIVE_DISASTER_RULE.rejectedSource,
        "Business income and modified AGI of $1,000,000 or more, with a disaster loss and another loss",
        ACTIVE_DISASTER_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_MILITARY_LIMIT_RULE.id, name, "choice", "OneForEachReturn", "OneForEachSpouse",
        ACTIVE_MILITARY_LIMIT_RULE.chosenSource, ACTIVE_MILITARY_LIMIT_RULE.rejectedSource,
        "A joint return where both spouses have military retirement pay, or both a survivor annuity",
        ACTIVE_MILITARY_LIMIT_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_HOME_DEBT_RULE.id, name, "partial_conflict", "InsolvencyStillExcludes", "WholeDischarge",
        ACTIVE_HOME_DEBT_RULE.chosenSource, ACTIVE_HOME_DEBT_RULE.rejectedSource,
        "A home loan canceled while the person was insolvent",
        ACTIVE_HOME_DEBT_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_529_RULE.id, name, "partial_conflict", "EarningsPart", "WholeAmount",
        ACTIVE_529_RULE.chosenSource, ACTIVE_529_RULE.rejectedSource,
        "A section 529 distribution for school before college, a credential, or a Roth IRA",
        ACTIVE_529_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_STUDENT_LOAN_RULE.id, name, "partial_conflict", "FigureItAgain", "NoDeduction",
        ACTIVE_STUDENT_LOAN_RULE.chosenSource, ACTIVE_STUDENT_LOAN_RULE.rejectedSource,
        "A servicemember not domiciled in California whose federal student loan deduction is phased out to 0",
        ACTIVE_STUDENT_LOAN_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_STUDENT_LOAN_INCOME_RULE.id, name, "partial_conflict", "ExcludedIncomeComesBack", "ExcludedIncomeStaysOut",
        ACTIVE_STUDENT_LOAN_INCOME_RULE.chosenSource, ACTIVE_STUDENT_LOAN_INCOME_RULE.rejectedSource,
        "Student loan interest, military pay that is out of the limit, and foreign income that the federal return excludes",
        ACTIVE_STUDENT_LOAN_INCOME_RULE.reason
      )
    ]
  }

  // ---------------------------------------------------------------------------
  // The lines of the schedule, and what a return states
  // ---------------------------------------------------------------------------

  // Column B, subtractions, and column C, additions. Each is a positive amount, except on line C27.
  datatype Columns = Columns(subtraction: Dollars, addition: Dollars)
  const NONE: Columns := Columns(0, 0)

  // A: Part I, Section A. B: Section B. C: Section C. P: Part II.
  datatype Line =
    | A1a | A1b | A1c | A1d | A1e | A1f | A1g | A1h | A1i | A1z
    | A2b | A3b | A4b | A5b | A6b | A7a
    | B1 | B2a | B3 | B4 | B5 | B6 | B7
    | B8a | B8b | B8c | B8d | B8e | B8f | B8k | B8n | B8o | B8p | B8v | B8z | B9a
    | B9b1 | B9b2 | B9b3 | B10
    | C11 | C12 | C13 | C14 | C15 | C17 | C19a | C20 | C21
    | C24b | C24d | C24f | C24g | C24i | C24j | C24z | C25 | C26 | C27
    | P4 | P5a | P5e | P6 | P7 | P8a | P8b | P8c | P8e | P9 | P10
    | P11 | P12 | P13 | P14 | P15 | P16 | P17

  const WAGE_LINES: seq<Line> := [A1a, A1b, A1c, A1d, A1e, A1f, A1g, A1h, A1i]
  const INCOME_LINES: seq<Line> := [A2b, A3b, A4b, A5b, A6b, A7a, B1, B2a, B3, B4, B5, B6, B7]
  const OTHER_INCOME_LINES: seq<Line> := [B8a, B8b, B8c, B8d, B8e, B8f, B8k, B8n, B8o, B8p, B8v, B8z]
  const ADJUSTMENT_LINES: seq<Line> := [C11, C12, C13, C14, C15, C17, C19a, C20, C21]
  const OTHER_ADJUSTMENT_LINES: seq<Line> := [C24b, C24d, C24f, C24g, C24i, C24j, C24z]
  const ALL_LINES: seq<Line> :=
    WAGE_LINES + [A1z] + INCOME_LINES + OTHER_INCOME_LINES + [B9a, B9b1, B9b2, B9b3, B10]
    + ADJUSTMENT_LINES + OTHER_ADJUSTMENT_LINES + [C25, C26, C27]
    + [P4, P5a, P5e, P6, P7, P8a, P8b, P8c, P8e, P9, P10, P11, P12, P13, P14, P15, P16, P17]

  // Federal amounts, column A. The federal modules check them. Each is positive, also the ones that
  // the federal return subtracts (lines 8a and 8d).
  datatype FederalReturn = FederalReturn(
    agi: Dollars,                        // Form 1040 line 11b; of two partners, Schedule RDP line 27, column D
    adjustments: Dollars,                // Schedule 1 line 26
    socialSecurity: Dollars,             // Form 1040 line 6b
    capitalGainOrLoss: Dollars,          // Form 1040 line 7a
    taxRefunds: Dollars,                 // Schedule 1 line 1
    unemployment: Dollars,               // Schedule 1 line 7
    netOperatingLoss: Dollars,           // Schedule 1 line 8a
    foreignExclusion: Dollars,           // Schedule 1 line 8d
    possessionsExclusion: Dollars,       // Income that IRC §§ 931 and 933 exclude: Form 4563 line 15, and Puerto Rico
    hsaIncome: Dollars,                  // Schedule 1 line 8f
    hsaDistributions: Dollars,           // The part of line 8f from Form 8889 line 16
    subpartFIncome: Dollars,             // Schedule 1 line 8n
    globalIntangibleIncome: Dollars,     // Schedule 1 line 8o
    excessBusinessLoss: Dollars,         // Schedule 1 line 8p
    educatorExpenses: Dollars,           // Schedule 1 line 11
    hsaDeduction: Dollars,               // Schedule 1 line 13
    whistleblowerFees: Dollars,          // Schedule 1 line 24i
    foreignHousing: Dollars,             // Schedule 1 line 24j
    studentLoanInterest: Dollars,        // Schedule 1 line 21
    businessIncome: Dollars              // Schedule 1 lines 3, 4 and 6, and Schedule E lines 26, 32 and 40
  )

  // Federal Schedule A, column A of Part II.
  datatype ScheduleA = ScheduleA(
    medicalExpenses: Dollars,            // Line 1
    medicalDeduction: Dollars,           // Line 4
    incomeOrSalesTax: Dollars,           // Line 5a
    realEstateTax: Dollars,              // Line 5b
    personalPropertyTax: Dollars,        // Line 5c
    taxesWithinTheLimit: Dollars,        // Line 5e
    otherTaxes: Dollars,                 // Line 6
    mortgageInterest: Dollars,           // Line 8e
    investmentInterest: Dollars,         // Line 9
    cashGifts: Dollars,                  // Line 11
    otherGifts: Dollars,                 // Line 12
    giftCarryover: Dollars,              // Line 13
    casualtyLoss: Dollars,               // Line 15
    otherDeductions: Dollars             // Line 16
  )
  datatype PartII = NotCompleted | Completed(federal: ScheduleA)

  datatype TwoPeople = TwoPeople(taxpayer: Dollars, spouse: Dollars)

  // The year of the agreement, and of a change that expressly takes the repeal of §§ 71 and 215.
  datatype Change = NotChanged | ChangedToTheNewLaw(year: int)
  datatype Alimony = NoAlimony | Alimony(amount: Cents, agreement: int, change: Change)

  // One move for a new workplace, not of a member of the Armed Forces.
  datatype Move = Move(
    milesToNewWorkplace: int,            // From the old home
    milesToOldWorkplace: int,            // From the old home; 0 with no old workplace
    meetsTimeTest: bool,                 // IRC § 217(c)(2), and close in time and place to the new work
    householdGoods: Cents,
    travel: Cents,                       // Fares, lodging, gas and oil, parking and tolls
    miles: int,
    paidByEmployer: Cents                // Not in the wages of Form W-2, box 1
  )

  // A person who is a contractor under federal law and an employee under California law.
  datatype Contractor =
    | SameUnderBothLaws
    | EmployeeInCalifornia(grossIncome: Cents, selfEmploymentTaxDeduction: Cents, healthInsurance: Cents)

  // The parts of lines 3, 5 and 6. Other forms figure the amounts.
  datatype BusinessDifferences = BusinessDifferences(
    contractor: Columns,                 // The profit (B) or loss (C) of a person who is an employee here
    federalCredits: Dollars,             // What federal credits took off the deductions (IRC § 280C)
    cannabisExpenses: Dollars,           // What IRC § 280E took off, of a licensed business
    californiaCredits: Dollars,          // California credits for costs that the federal return deducts
    otherForms: Columns                  // FTB 3885A, FTB 3801, Schedule D-1, Part IV, and Schedules K-1
  )

  // Form 4797 in California amounts (Schedule D-1): line 7, and line 8.
  datatype Section1231 = Section1231(gain: Dollars, lossesOfEarlierYears: Dollars)

  // Money from a section 529 account that federal law leaves out of income and California does not: for
  // school before college, for a credential (IRC § 529(f)), or moved to a Roth IRA.
  datatype EducationAccount = EducationAccount(distributed: Cents, earnings: Cents)

  datatype CanceledHomeLoan = CanceledHomeLoan(
    excludedByFederalLaw: Dollars,       // Form 982, the part of line 2 from line 1e
    insolvency: Dollars                  // Debts above assets just before, less what other debts used
  )

  datatype LossCarryover = LossCarryover(
    year: int,
    amount: Dollars,                     // Carried over from 2024
    disaster: bool,                      // Line 9b1, not line 9b2
    freeOfSuspension: bool               // A disaster that a section such as § 17207.14(c) names
  )

  // Gifts of the year after IRC § 170(e). The federal module for § 170 figures the amount of each.
  datatype Gifts = Gifts(
    cash: Cents,                         // Cash to organizations of § 170(b)(1)(A)
    property: Cents,                     // Other property to them
    capitalGain: Cents,                  // Capital gain property to them, at its value
    conservation: Cents,                 // Qualified conservation contributions
    cashToOthers: Cents,                 // Cash to other organizations, or for the use of any
    propertyToOthers: Cents,
    capitalGainToOthers: Cents
  )
  datatype CollegeAccess = CollegeAccess(contribution: Cents, inFederalDeduction: Cents)

  // Average balances of the loans secured by the home, and the interest on them with the points.
  datatype HomeLoans = HomeLoans(
    interest: Dollars,
    toBuyOrImprove: Dollars,
    otherDebt: Dollars,
    valueOfHome: Dollars
  )

  datatype Facts = Facts(
    filingStatus: FilingStatus,          // For California (§ 18521)
    federal: FederalReturn,
    partII: PartII,
    sumOfPartnersAgi: Dollars,           // Registered domestic partners: the two federal returns added; else the AGI
    militaryPayOutsideCalifornia: Dollars, // Of a servicemember not domiciled in California
    tribalMilitaryPay: Dollars,          // Exempt under § 17140.5(c)(4)
    tribalEarnings: Dollars,             // Exempt wages under § 17131.7
    contractor: Contractor,
    employerHsaPayments: Cents,          // Form W-2, box 12, code W, less an excess that is federal income already
    hsaInterest: Cents,
    hsaDividends: Cents,
    moves: seq<Move>,
    usInterest: Cents,                   // Form 1099-INT, box 3
    savingsBondExclusion: Dollars,       // Schedule B line 3
    tier2RailroadBenefits: Cents,
    militaryRetirement: TwoPeople,
    survivorAnnuity: TwoPeople,
    alimonyReceived: Alimony,
    alimonyPaid: Alimony,
    canceledHomeLoan: CanceledHomeLoan,
    employerStudentLoanPayments: Cents,
    msaRolledIntoHsa: Cents,
    federalReliefPayments: Cents,        // For a wildfire or East Palestine, with no California exclusion
    educationAccount: EducationAccount,
    studentLoanInterestPaid: Cents,      // 0 for a person who is someone's dependent (IRC § 221(c))
    section1231: Section1231,
    business: BusinessDifferences,       // Line 3
    rentalsAndEntities: BusinessDifferences, // Line 5: Schedule E lines 26, 32 and 40
    trustsAndRemics: Columns,            // Line 5: Schedule E lines 37 and 39, an estate, a trust or a REMIC
    farm: BusinessDifferences,           // Line 6
    stated: map<Line, Columns>,          // What the taxpayer states for a line (`MayBeStated`)
    fromOtherForms: map<Line, Columns>,  // What another form figures for a line (`FromAnotherForm`)
    partnerAmounts: map<Line, Columns>,  // The other registered domestic partner's part of a Part I line, as stated
    lossCarryovers: seq<LossCarryover>,  // Form FTB 3805V, Part III, earliest year first
    hsaPaidMedicalExpenses: Dollars,     // Form 8889 line 15
    hsaPaidButNotDeductible: Dollars,    // The part of it for medicine without a prescription, or bills of an earlier year
    homeLoans: HomeLoans,
    investmentInterest: Dollars,         // Form FTB 3526 line 8 (CA_RTC_17201_InvestmentInterest)
    gifts: Gifts,
    giftsWithHeritageCredit: Gifts,      // The part of `gifts` with the credit of § 17053.30
    collegeAccess: CollegeAccess,        // The part of `gifts` with the credit of § 17053.87
    conservationIsCapitalGain: bool,     // Held for more than a year, and no election of § 170(b)(1)(C)(iii)
    employeeExpenses: Cents,             // Line 19: Form 2106 with California amounts
    taxPreparationFees: Cents,
    investmentFees: Cents,               // Line 21, with FTB 3526 line 5
    otherExpenses: Cents,                // Line 21
    otherItemizedAdjustment: Cents,      // Line 27, signed
    itemizedAfterTheLimit: Dollars,      // Line 29 (CA_RTC_17073_5_StandardDeduction)
    dependentOfAnother: bool,            // The next three decide the standard deduction in line 30
    earnedIncome: Dollars,
    spouseItemizes: bool
  )

  // Lines where the engine takes the California difference as the taxpayer states it, because no
  // document holds it: caScheduleCaAdjustments.ts lists the same lines.
  predicate MayBeStated(line: Line) {
    line in [A1b, A1c, A1d, A1e, A1f, A1g, A1h, A1i, A2b, A3b, A4b, A5b, B8b, B8e, B8k, B8v,
             C20, C24b, C24d, C24f, C24g, C24z, P6, P8b, P8c, P13, P15, P16]
  }

  // Lines that take an amount from a form with its own rules (see the header).
  predicate FromAnotherForm(line: Line) {
    line in [A1e, A5b, A7a, B4, B8p, B8z, B9b3, C12]
  }

  predicate NotNegative(columns: Columns) {
    columns.subtraction >= 0 && columns.addition >= 0
  }

  predicate ValidFacts(f: Facts) {
    (forall line :: line in f.stated ==> MayBeStated(line) && NotNegative(f.stated[line]))
    && (forall line :: line in f.fromOtherForms ==> FromAnotherForm(line) && NotNegative(f.fromOtherForms[line]))
    && (forall line :: line in f.partnerAmounts ==>
          line in WAGE_LINES + INCOME_LINES + OTHER_INCOME_LINES + ADJUSTMENT_LINES + OTHER_ADJUSTMENT_LINES
          && NotNegative(f.partnerAmounts[line]))
    && (forall i :: 0 <= i < |f.lossCarryovers| ==> f.lossCarryovers[i].amount >= 0)
    && (forall i :: 0 < i < |f.lossCarryovers| ==> f.lossCarryovers[i - 1].year <= f.lossCarryovers[i].year)
    && NotNegative(f.trustsAndRemics)
    && f.militaryPayOutsideCalifornia >= 0 && f.tribalMilitaryPay >= 0 && f.studentLoanInterestPaid >= 0
  }

  datatype ReturnSnapshot = ReturnSnapshot(
    columns: map<Line, Columns>,
    line10A: Dollars,
    line26A: Dollars,
    line27A: Dollars,
    partIILine5eA: Dollars,
    partIILine17A: Dollars,
    line18: Dollars,
    line22: Dollars,
    line24: Dollars,
    line25: Dollars,
    line26: Dollars,
    line28: Dollars,
    line30: Dollars
  )

  // ---------------------------------------------------------------------------
  // Columns, and whole dollars
  // ---------------------------------------------------------------------------

  function At(columns: map<Line, Columns>, line: Line): Columns {
    if line in columns then columns[line] else NONE
  }

  function Plus(left: Columns, right: Columns): Columns {
    Columns(left.subtraction + right.subtraction, left.addition + right.addition)
  }

  function Out(amount: Dollars): Columns {
    Columns(amount, 0)
  }

  function In(amount: Dollars): Columns {
    Columns(0, amount)
  }

  // § 18623(a)(2): whole dollars, and 50 cents or more is a dollar.
  function WholeDollars(amount: Cents): Dollars {
    RoundRatio(amount, PERCENT)
  }

  // "Figure the difference": column B when the federal amount is larger, else column C.
  function Difference(federal: Dollars, california: Dollars): Columns {
    Columns(Pos(federal - california), Pos(california - federal))
  }

  // ---------------------------------------------------------------------------
  // Adjusted gross income, for each limit by percentage of it
  // ---------------------------------------------------------------------------

  // § 17024.5(h)(2)(A): "the amount required to be shown as adjusted gross income on the federal tax
  // return for the same taxable year", not California's own amount.
  function Clause_17024_5_h_2_LimitationAgi(f: Facts): Dollars {
    var agi := match ACTIVE_PARTNERS_AGI_RULE.chosen
      case AsOnOneFederalReturn => f.federal.agi
      case SumOfTheTwoReturns => f.sumOfPartnersAgi;
    agi - Clause_17140_5_d_2_MilitaryPay(f)
  }

  // § 17140.5(d)(2): "reduced by the amount of the compensation for military service ... of a
  // servicemember not domiciled in this state". FTB Pub. 1001 does the same for a tribal member.
  function Clause_17140_5_d_2_MilitaryPay(f: Facts): Dollars {
    f.militaryPayOutsideCalifornia
    + (match ACTIVE_TRIBAL_AGI_RULE.chosen
       case LeftOutOfTheAgi => f.tribalMilitaryPay
       case InTheAgi => 0)
  }

  // ---------------------------------------------------------------------------
  // Part I, Section A: lines 1a to 7a
  // ---------------------------------------------------------------------------

  // § 17131.7(a): "gross income shall not include earned income of an eligible taxpayer". The military
  // pay of a servicemember not domiciled here is not income either (§ 17140.5(d)(1)(A)).
  function Clause_17131_7_a_ExemptEarnings(f: Facts): Dollars {
    f.tribalEarnings + f.militaryPayOutsideCalifornia
  }

  // "enter the amount reported as gross income of the business ... as wages on line 1a, column C".
  function Clause_SchCA_L1a_ContractorWages(f: Facts): Dollars {
    match f.contractor
    case SameUnderBothLaws => 0
    case EmployeeInCalifornia(grossIncome, _, _) => WholeDollars(grossIncome)
  }

  // § 17131.4(a): § 106(d), "contributions to health savings accounts, shall not apply".
  function Clause_17131_4_a_EmployerHsaPayments(f: Facts): Dollars {
    WholeDollars(f.employerHsaPayments)
  }

  // IRC § 217(c)(1): 50 miles farther from the old home, and the time test.
  predicate Clause_17201_1_b_MoveQualifies(move: Move) {
    move.meetsTimeTest && move.milesToNewWorkplace - move.milesToOldWorkplace >= MOVE_DISTANCE.value
  }

  function Clause_17201_1_b_MovingExpenses(move: Move): Dollars {
    WholeDollars(move.householdGoods) + WholeDollars(move.travel + move.miles * MOVE_CENTS_A_MILE.value)
  }

  // § 17201.1(b): the suspension of the deduction "shall not apply". Form FTB 3913 line 5: the
  // expenses less what the employer paid; what the employer paid above the expenses is income.
  function Clause_17201_1_b_Moves(moves: seq<Move>): (result: Columns)
    ensures NotNegative(result)
    decreases |moves|
  {
    if |moves| == 0 then NONE
    else
      var rest := Clause_17201_1_b_Moves(moves[1..]);
      if !Clause_17201_1_b_MoveQualifies(moves[0]) then rest
      else Plus(rest, Difference(WholeDollars(moves[0].paidByEmployer), Clause_17201_1_b_MovingExpenses(moves[0])))
  }

  // 31 U.S.C. § 3124(a), as the instructions for line 2 list it: interest on obligations of the United
  // States is out. Interest that Form 8815 excludes is not in column A.
  function Clause_17133_UsInterest(f: Facts): Dollars {
    Pos(WholeDollars(f.usInterest) - f.savingsBondExclusion)
  }

  // § 17215.4: § 223 "shall not apply", so the account's income is income "in the year earned".
  function Clause_17215_4_HsaEarnings(f: Facts, line: Line): Dollars {
    match ACTIVE_HSA_DIVIDEND_RULE.chosen
    case DividendsOnLine3 =>
      if line == A2b then WholeDollars(f.hsaInterest) else if line == A3b then WholeDollars(f.hsaDividends) else 0
    case AllOnLine2 =>
      if line == A2b then WholeDollars(f.hsaInterest) + WholeDollars(f.hsaDividends) else 0
  }

  // §§ 17132.9 and 17132.10: "not to exceed twenty thousand dollars", when the federal adjusted gross
  // income "does not exceed" $125,000, or $250,000 for a surviving spouse or a joint return.
  function MilitaryExclusion(f: Facts, pay: TwoPeople, joint: Dollars, other: Dollars, maximum: Dollars): Dollars {
    var agiLimit := if f.filingStatus == MFJ || f.filingStatus == QSS then joint else other;
    if f.federal.agi > agiLimit then 0
    else match ACTIVE_MILITARY_LIMIT_RULE.chosen
         case OneForEachReturn => Min(maximum, pay.taxpayer + pay.spouse)
         case OneForEachSpouse => Min(maximum, pay.taxpayer) + Min(maximum, pay.spouse)
  }

  function Clause_17132_9_RetirementPay(f: Facts, taxYear: int): Dollars {
    if MILITARY_FIRST_YEAR_a.value <= taxYear < MILITARY_END_YEAR_a.value
    then MilitaryExclusion(f, f.militaryRetirement, RETIREMENT_AGI_JOINT_b.value, RETIREMENT_AGI_OTHER_b.value, RETIREMENT_PAY_MAXIMUM_a.value)
    else 0
  }

  function Clause_17132_10_SurvivorAnnuity(f: Facts, taxYear: int): Dollars {
    if SURVIVOR_FIRST_YEAR_a.value <= taxYear < SURVIVOR_END_YEAR_a.value
    then MilitaryExclusion(f, f.survivorAnnuity, SURVIVOR_AGI_JOINT_b.value, SURVIVOR_AGI_OTHER_b.value, SURVIVOR_ANNUITY_MAXIMUM_a.value)
    else 0
  }

  // § 17087(b): § 72(r), Tier 2 railroad retirement benefits, "shall not apply".
  function Clause_17087_b_Tier2(f: Facts): Dollars {
    WholeDollars(f.tier2RailroadBenefits)
  }

  // § 17087(a): § 86, Social Security and Tier 1 railroad retirement benefits, "shall not apply".
  function Clause_17087_a_SocialSecurity(f: Facts): Dollars {
    f.federal.socialSecurity
  }

  // ---------------------------------------------------------------------------
  // Part I, Section B: lines 1 to 8z
  // ---------------------------------------------------------------------------

  // § 17142 with IRC § 111(a): a refund is income only when the tax was deducted, and § 17220(a) never
  // allowed a deduction for state income tax.
  function Clause_17142_TaxRefund(f: Facts): Dollars {
    f.federal.taxRefunds
  }

  // The law of the last year holds for an agreement of that year or before, unless a later change
  // "expressly provides that the amendments made by this subdivision apply".
  predicate FollowsTheOldLaw(agreement: int, change: Change, lastYear: int) {
    agreement <= lastYear && (change.NotChanged? || change.year <= lastYear)
  }

  // Column C: alimony that § 71 (or § 215) "as it read on January 1, 2015" counts and that the federal
  // return does not.
  function AlimonyAddition(alimony: Alimony, lastYear: int): Dollars {
    match alimony
    case NoAlimony => 0
    case Alimony(amount, agreement, change) =>
      if FollowsTheOldLaw(agreement, change, lastYear)
         && !FollowsTheOldLaw(agreement, change, LAST_YEAR_OF_FEDERAL_ALIMONY.value)
      then WholeDollars(amount) else 0
  }

  function Clause_17091_AlimonyReceived(f: Facts): Dollars {
    AlimonyAddition(f.alimonyReceived, LAST_YEAR_OF_ALIMONY_17091b.value)
  }

  // Lines 3, 5 and 6. § 17270(b): "Section 280C(a) ... shall not apply"; § 17024.5(b)(9): a reference
  // to "federal tax credits" is not applicable. So the costs that a federal credit reduced come back.
  function Clause_17270_b_FederalCredits(parts: BusinessDifferences): Dollars {
    parts.federalCredits
  }

  // § 17209(a): § 280E "shall not apply to ... commercial cannabis activity by a licensee".
  function Clause_17209_a_Cannabis(parts: BusinessDifferences): Dollars {
    parts.cannabisExpenses
  }

  // For example § 17053.64(h): "any deduction ... for any qualified expenditure ... shall be reduced by
  // the amount of the credit allowed by this section".
  function Clause_17053_64_h_CaliforniaCredits(parts: BusinessDifferences): Dollars {
    parts.californiaCredits
  }

  function Clause_SchCA_BusinessLine(parts: BusinessDifferences): Columns {
    Plus(Plus(parts.contractor, parts.otherForms),
         Columns(Clause_17270_b_FederalCredits(parts) + Clause_17209_a_Cannabis(parts),
                 Clause_17053_64_h_CaliforniaCredits(parts)))
  }

  // § 17083: "Section 85 ..., relating to unemployment compensation, shall not apply."
  function Clause_17083_Unemployment(f: Facts): Dollars {
    f.federal.unemployment
  }

  // § 17276: the deduction of § 172 "shall be modified", so the federal amount goes back in, and lines
  // 9b1 and 9b2 take California's.
  function Clause_17276_FederalLoss(f: Facts): Dollars {
    f.federal.netOperatingLoss
  }

  // § 17144.5(a)(2): § 108(a)(1)(E) reads "before January 1, 2015". An insolvent person still has
  // § 108(a)(1)(B), up to "the amount by which the taxpayer is insolvent" (§ 108(a)(3)).
  function Clause_17144_5_a_CanceledHomeLoan(f: Facts): Dollars {
    match ACTIVE_HOME_DEBT_RULE.chosen
    case InsolvencyStillExcludes => Pos(f.canceledHomeLoan.excludedByFederalLaw - f.canceledHomeLoan.insolvency)
    case WholeDischarge => f.canceledHomeLoan.excludedByFederalLaw
  }

  // § 17151(e): "Section 127 ... shall not apply", and § 17151(b)(1) does not name payments of a loan.
  function Clause_17151_e_StudentLoanPayments(f: Facts): Dollars {
    WholeDollars(f.employerStudentLoanPayments)
  }

  // § 17024.5(b)(7): a reference to "Section 911 ..., relating to citizens or residents of the United
  // States living abroad" is not applicable. Lines 8d and 24j.
  function Clause_17024_5_b_7_ForeignExclusion(f: Facts): Dollars {
    f.federal.foreignExclusion
  }

  function Clause_17024_5_b_7_ForeignHousing(f: Facts): Dollars {
    f.federal.foreignHousing
  }

  // § 17215.1: § 220(f)(5), "relating to rollover contributions, shall not apply".
  function Clause_17215_1_MsaRollover(f: Facts): Dollars {
    WholeDollars(f.msaRolledIntoHsa)
  }

  function Clause_17215_4_HsaIncome(f: Facts): Dollars {
    match ACTIVE_HSA_INCOME_RULE.chosen
    case AllOfLine8f => f.federal.hsaIncome
    case DistributionsOnly => f.federal.hsaDistributions
  }

  // § 17024.5(b)(8): a reference to "a foreign corporation" is not applicable, so §§ 951 and 951A give
  // no income. Lines 8n and 8o.
  function Clause_17024_5_b_8_ForeignCorporation(f: Facts, line: Line): Dollars {
    if line == B8n then f.federal.subpartFIncome else f.federal.globalIntangibleIncome
  }

  // §§ 17158.5 and 17131.11: sections 3 and 4 of the Federal Disaster Tax Relief Act of 2023, "relating to
  // exclusion from gross income", "shall not apply".
  function Clause_17158_5_ReliefPayments(f: Facts): Dollars {
    WholeDollars(f.federalReliefPayments)
  }

  // § 17140.3(d)(2)(C) and (f)(2): the distribution is income "in the manner as provided under Section 72".
  function Clause_17140_3_EducationAccount(f: Facts): Dollars {
    match ACTIVE_529_RULE.chosen
    case EarningsPart => WholeDollars(f.educationAccount.earnings)
    case WholeAmount => WholeDollars(f.educationAccount.distributed)
  }

  // Line 8p: the federal adjustment is out. Form FTB 3461 figures California's (§ 17560.5).
  function Clause_SchCA_L8p_FederalExcessLoss(f: Facts): Dollars {
    f.federal.excessBusinessLoss
  }

  // ---------------------------------------------------------------------------
  // Part I, Section C: adjustments to income
  // ---------------------------------------------------------------------------

  // § 17072(b): § 62(a)(2)(D), "expenses of elementary and secondary school teachers, shall not apply".
  function Clause_17072_b_Educators(f: Facts): Dollars {
    f.federal.educatorExpenses
  }

  // § 17072(c): § 62(a)(21), "attorneys fees relating to awards to whistleblowers, shall not apply".
  function Clause_17072_c_Whistleblowers(f: Facts): Dollars {
    f.federal.whistleblowerFees
  }

  function Clause_17215_4_HsaDeduction(f: Facts): Dollars {
    f.federal.hsaDeduction
  }

  // "This deduction is not allowed to an employee": lines 15 and 17.
  function Clause_SchCA_ContractorDeductions(f: Facts, line: Line): Dollars {
    match f.contractor
    case SameUnderBothLaws => 0
    case EmployeeInCalifornia(_, selfEmploymentTax, healthInsurance) =>
      WholeDollars(if line == C15 then selfEmploymentTax else healthInsurance)
  }

  function Clause_17201_3_AlimonyPaid(f: Facts): Dollars {
    AlimonyAddition(f.alimonyPaid, LAST_YEAR_OF_ALIMONY_17201_3b.value)
  }

  // IRC § 221(b)(2)(C): the income "determined without regard to this section and sections ... 911, 931, and
  // 933". So the student loan deduction and the income that those sections exclude come back.
  function Clause_221_b_2_C_ModifiedAgi(f: Facts): Dollars {
    Clause_17024_5_h_2_LimitationAgi(f) + f.federal.studentLoanInterest
    + (match ACTIVE_STUDENT_LOAN_INCOME_RULE.chosen
       case ExcludedIncomeComesBack => f.federal.foreignExclusion + f.federal.foreignHousing + f.federal.possessionsExclusion
       case ExcludedIncomeStaysOut => 0)
  }

  // IRC § 221(b): at most $2,500, less the part that income above $85,000 ($170,000 on a joint return)
  // bears to $15,000 ($30,000). § 17140.5(d)(2) takes the military pay off that income. § 221(e)(2): a
  // married person has the deduction on a joint return only.
  function Clause_17140_5_d_2_StudentLoanDeduction(f: Facts): Dollars {
    var joint := f.filingStatus == MFJ;
    var range := if joint then STUDENT_LOAN_RANGE_JOINT.value else STUDENT_LOAN_RANGE.value;
    var above := Pos(Clause_221_b_2_C_ModifiedAgi(f) - (if joint then STUDENT_LOAN_START_JOINT.value else STUDENT_LOAN_START.value));
    var interest := Min(f.studentLoanInterestPaid, STUDENT_LOAN_MAXIMUM.value * PERCENT);
    if f.filingStatus == MFS then 0 else RoundRatio(interest * Pos(range - above), range * PERCENT)
  }

  // Line 21, column C: only a return with military pay that is out of the limit differs from the federal one.
  function Clause_17140_5_d_2_StudentLoanAddition(f: Facts): Dollars {
    var stops := f.federal.studentLoanInterest == 0 && ACTIVE_STUDENT_LOAN_RULE.chosen == NoDeduction;
    if Clause_17140_5_d_2_MilitaryPay(f) == 0 || stops then 0
    else Pos(Clause_17140_5_d_2_StudentLoanDeduction(f) - f.federal.studentLoanInterest)
  }

  // ---------------------------------------------------------------------------
  // Part II: itemized deductions
  // ---------------------------------------------------------------------------

  // IRC § 213(a): expenses "to the extent that such expenses exceed 7.5 percent of adjusted gross
  // income". 7.5 percent is 15 of 200: the rate twice, over twice 100.
  function Clause_17241_MedicalFloor(f: Facts): Dollars {
    var twiceTheRate := MEDICAL_WHOLE_PERCENT.value + MEDICAL_WHOLE_PERCENT.value + 1;
    Pos(RoundRatio(Clause_17024_5_h_2_LimitationAgi(f) * twiceTheRate, PERCENT + PERCENT))
  }

  // IRC § 213(a): expenses "paid during the taxable year"; (b): medicine "only if such medicine or drug
  // is a prescribed drug or is insulin". A health savings account can pay for more (§ 223(d)(2)).
  function Clause_17215_4_HsaBills(f: Facts): Dollars {
    Pos(f.hsaPaidMedicalExpenses - f.hsaPaidButNotDeductible)
  }

  // Line 4. The federal deduction leaves out what a health savings account paid, and the health
  // insurance of a contractor.
  function Clause_17215_4_MedicalDeduction(f: Facts, a: ScheduleA): Dollars {
    var expenses := a.medicalExpenses + Clause_SchCA_ContractorDeductions(f, C17);
    var floor := Clause_17241_MedicalFloor(f);
    match ACTIVE_HSA_MEDICAL_RULE.chosen
    case OneFloorForAllExpenses => Pos(expenses + Clause_17215_4_HsaBills(f) - floor)
    case FloorOnTheAccountsPayments => Pos(expenses - floor) + Pos(Clause_17215_4_HsaBills(f) - floor)
  }

  // Column A of line 5e.
  function Clause_SchCA_L5e_ColumnA(f: Facts, a: ScheduleA): Dollars {
    match ACTIVE_TAX_COLUMN_A_RULE.chosen
    case FederalLine5e => a.taxesWithinTheLimit
    case SmallerOfLine5dAndTheFace =>
      Min(StateAndLocalTaxes(a), if f.filingStatus == MFS then SALT_ON_THE_FACE_SEPARATE.value else SALT_ON_THE_FACE.value)
  }

  // Line 5d.
  function StateAndLocalTaxes(a: ScheduleA): Dollars {
    a.incomeOrSalesTax + a.realEstateTax + a.personalPropertyTax
  }

  // § 17220(a) and (b): no deduction for income taxes or general sales taxes. Lines 5a and 5e, column B.
  function Clause_17220_a_IncomeTaxes(a: ScheduleA): Dollars {
    a.incomeOrSalesTax
  }

  // § 17220(c): § 164(b)(6), "the limitation on individual deductions ..., shall not apply".
  function Clause_17220_c_AboveTheFederalLimit(f: Facts, a: ScheduleA): Dollars {
    StateAndLocalTaxes(a) - Clause_SchCA_L5e_ColumnA(f, a)
  }

  // A stated amount "included in" column A is at most column A.
  function StatedInColumnA(f: Facts, line: Line, columnA: Dollars): Columns {
    var stated := At(f.stated, line);
    Columns(Min(stated.subtraction, columnA), stated.addition)
  }

  // Line 6. Column B: foreign income tax (§ 17220(a)), tax on generation-skipping transfers
  // (§ 17024.5(b)(12)), and the taxes of § 17220(d). Column C: foreign property tax (§ 17220(c)).
  function Clause_17220_d_OtherTaxes(f: Facts, a: ScheduleA): Columns {
    StatedInColumnA(f, P6, a.otherTaxes)
  }

  // IRC § 163(h)(3)(B)(ii), with § 17225(b): "The aggregate amount treated as acquisition indebtedness
  // ... shall not exceed $1,000,000 ($500,000 in the case of a married individual filing a separate return)".
  function Clause_17225_b_AcquisitionDebt(f: Facts): Dollars {
    Min(f.homeLoans.toBuyOrImprove, if f.filingStatus == MFS then ACQUISITION_DEBT_SEPARATE.value else ACQUISITION_DEBT.value)
  }

  // IRC § 163(h)(3)(C): other debt on the home, up to its value less the acquisition debt, and up to
  // $100,000 ($50,000 on a separate return).
  function Clause_17225_b_HomeEquityDebt(f: Facts): Dollars {
    var acquisition := Clause_17225_b_AcquisitionDebt(f);
    var otherDebt := f.homeLoans.otherDebt
      + (match ACTIVE_LARGE_LOAN_RULE.chosen
         case HomeEquityDebt => f.homeLoans.toBuyOrImprove - acquisition
         case NotHomeEquityDebt => 0);
    Min(Min(otherDebt, Pos(f.homeLoans.valueOfHome - acquisition)),
        if f.filingStatus == MFS then HOME_EQUITY_DEBT_SEPARATE.value else HOME_EQUITY_DEBT.value)
  }

  // 26 CFR § 1.163-10T(d): the interest on all the debts times the debt within the limits over the
  // sum of the average balances (Pub. 936, Table 1).
  function Clause_17225_b_MortgageInterest(f: Facts): Dollars {
    var debt := f.homeLoans.toBuyOrImprove + f.homeLoans.otherDebt;
    var within := Clause_17225_b_AcquisitionDebt(f) + Clause_17225_b_HomeEquityDebt(f);
    if debt <= within || debt <= 0 then f.homeLoans.interest
    else RoundRatio(f.homeLoans.interest * within, debt)
  }

  // Line 8a. The federal amount is also less by the credit of Form 8396, which California has not
  // (§ 17024.5(b)(9)), so the difference holds it too.
  function Clause_SchCA_L8a_MortgageInterest(f: Facts, a: ScheduleA): Columns {
    Difference(a.mortgageInterest, Clause_17225_b_MortgageInterest(f))
  }

  function Clause_SchCA_L9_InvestmentInterest(f: Facts, a: ScheduleA): Columns {
    Difference(a.investmentInterest, f.investmentInterest)
  }

  // --- Gifts to charity: IRC § 170(b)(1) as § 17250.1 changes it ---

  // "contribution base means adjusted gross income" (§ 170(b)(1)(H)), which is the federal amount.
  function PercentOfBase(f: Facts, percent: int): Cents {
    Pos(Clause_17024_5_h_2_LimitationAgi(f)) * percent
  }

  // What California can deduct: the gifts less the ones whose credit is "in lieu of any other credit or
  // deduction" (§ 17053.30(e)), and less the contribution of § 17053.87(c)(2).
  function Clause_17053_30_e_GiftsWithoutCredits(f: Facts): Gifts {
    var credited := f.giftsWithHeritageCredit;
    var college := match ACTIVE_COLLEGE_ACCESS_RULE.chosen
      case WhatTheFederalDeductionHolds => f.collegeAccess.inFederalDeduction
      case WholeContribution => 0;
    Gifts(
      cash := Pos(f.gifts.cash - credited.cash - college),
      property := Pos(f.gifts.property - credited.property),
      capitalGain := Pos(f.gifts.capitalGain - credited.capitalGain),
      conservation := Pos(f.gifts.conservation - credited.conservation),
      cashToOthers := Pos(f.gifts.cashToOthers - credited.cashToOthers),
      propertyToOthers := Pos(f.gifts.propertyToOthers - credited.propertyToOthers),
      capitalGainToOthers := Pos(f.gifts.capitalGainToOthers - credited.capitalGainToOthers)
    )
  }

  // § 17250.1(c): § 170(b)(1)(E) has ended for California, so a conservation contribution has the limit
  // of capital gain property, or of other property.
  function Clause_17250_1_c_Conservation(f: Facts, gifts: Gifts): Gifts {
    var thirtyPercent := match ACTIVE_CONSERVATION_RULE.chosen
      case LimitOfTheProperty => f.conservationIsCapitalGain
      case ThirtyPercentAlways => true;
    if thirtyPercent
    then gifts.(capitalGain := gifts.capitalGain + gifts.conservation, conservation := 0)
    else gifts.(property := gifts.property + gifts.conservation, conservation := 0)
  }

  datatype AllowedGifts = AllowedGifts(cash: Cents, property: Cents, capitalGain: Cents, others: Cents, capitalGainToOthers: Cents)

  // (A): to churches, schools, public charities and the others listed, 50 percent in all. § 17250.1(b)
  // takes (G) away, so cash has no limit of its own.
  // (C)(i): capital gain property among them, 30 percent, "taken into account after all other".
  // (B): to other organizations, the lesser of 30 percent and what (A) leaves of the 50 percent, "determined
  // without regard to subparagraph (C)".
  // (D)(i): capital gain property to other organizations, the lesser of 20 percent and what (C) leaves of
  // 30 percent. It is also within (B) and the 50 percent.
  function Clause_17250_1_b_GiftLimits(f: Facts, gifts: Gifts): AllowedGifts {
    var half := PercentOfBase(f, LIMIT_170b1A.value);
    var cash := Min(gifts.cash, half);
    var property := Min(gifts.property, half - cash);
    var capitalGain := Min(Min(gifts.capitalGain, PercentOfBase(f, LIMIT_170b1C.value)), half - cash - property);
    var leftForOthers := Pos(half - gifts.cash - gifts.property - gifts.capitalGain);
    var otherLimit := PercentOfBase(f, LIMIT_170b1B.value);
    var others := Min(gifts.cashToOthers + gifts.propertyToOthers, Min(otherLimit, leftForOthers));
    var capitalGainToOthers := Min(
      Min(gifts.capitalGainToOthers, PercentOfBase(f, LIMIT_170b1D.value)),
      Min(Min(Pos(PercentOfBase(f, LIMIT_170b1C.value) - gifts.capitalGain), otherLimit - others),
          Pos(leftForOthers - others)));
    AllowedGifts(cash, property, capitalGain, others, capitalGainToOthers)
  }

  function CaliforniaGifts(f: Facts): AllowedGifts {
    Clause_17250_1_b_GiftLimits(f, Clause_17250_1_c_Conservation(f, Clause_17053_30_e_GiftsWithoutCredits(f)))
  }

  // Line 11 has the gifts in cash. § 170(b)(1)(B) does not say which gifts to other organizations come
  // first; cash does here, as on federal Schedule A.
  function Clause_SchCA_L11_Cash(f: Facts, a: ScheduleA): Columns {
    var allowed := CaliforniaGifts(f);
    var cash := allowed.cash + Min(allowed.others, Clause_17053_30_e_GiftsWithoutCredits(f).cashToOthers);
    match ACTIVE_COLLEGE_ACCESS_RULE.chosen
    case WhatTheFederalDeductionHolds => Difference(a.cashGifts, WholeDollars(cash))
    case WholeContribution =>
      Plus(Difference(a.cashGifts, WholeDollars(cash)), Out(WholeDollars(f.collegeAccess.contribution)))
  }

  function Clause_SchCA_L12_Property(f: Facts, a: ScheduleA): Columns {
    var allowed := CaliforniaGifts(f);
    var cashToOthers := Min(allowed.others, Clause_17053_30_e_GiftsWithoutCredits(f).cashToOthers);
    Difference(a.otherGifts, WholeDollars(
      allowed.property + allowed.capitalGain + allowed.others - cashToOthers + allowed.capitalGainToOthers))
  }

  // Line 13: a carryover that differs from the federal one, or a conservation gift older than 5 years.
  function Clause_SchCA_L13_Carryover(f: Facts, a: ScheduleA): Columns {
    StatedInColumnA(f, P13, a.giftCarryover)
  }

  // § 17204: § 165(h)(5) "shall not apply", so a loss outside a federal disaster counts. The taxpayer
  // states the difference of a Form 4684 with California amounts.
  function Clause_17204_b_Casualty(f: Facts, a: ScheduleA): Columns {
    StatedInColumnA(f, P15, a.casualtyLoss)
  }

  // Line 16: California lottery losses, and federal estate tax (§ 17024.5(b)(13)).
  function Clause_SchCA_L16_Other(f: Facts, a: ScheduleA): Columns {
    StatedInColumnA(f, P16, a.otherDeductions)
  }

  // Lines 7, 8e, 10, 14 and 17: "Add ... in columns A, B, and C".
  function Clause_SchCA_L17(f: Facts, a: ScheduleA): Columns {
    Plus(Plus(PartIIColumns(f, a, P4), PartIIColumns(f, a, P7)),
         Plus(PartIIColumns(f, a, P10), Plus(PartIIColumns(f, a, P14), Plus(PartIIColumns(f, a, P15), PartIIColumns(f, a, P16)))))
  }

  function PartIIColumns(f: Facts, a: ScheduleA, line: Line): Columns {
    var line5e := Columns(Clause_17220_a_IncomeTaxes(a), Clause_17220_c_AboveTheFederalLimit(f, a));
    var line6 := Clause_17220_d_OtherTaxes(f, a);
    var line8e := Plus(Clause_SchCA_L8a_MortgageInterest(f, a), Plus(At(f.stated, P8b), At(f.stated, P8c)));
    var line9 := Clause_SchCA_L9_InvestmentInterest(f, a);
    match line
    case P4 => Difference(a.medicalDeduction, Clause_17215_4_MedicalDeduction(f, a))
    case P5a => Out(Clause_17220_a_IncomeTaxes(a))
    case P5e => line5e
    case P6 => line6
    case P7 => Plus(line5e, line6)
    case P8a => Clause_SchCA_L8a_MortgageInterest(f, a)
    case P8b => At(f.stated, P8b)
    case P8c => At(f.stated, P8c)
    case P8e => line8e
    case P9 => line9
    case P10 => Plus(line8e, line9)
    case P11 => Clause_SchCA_L11_Cash(f, a)
    case P12 => Clause_SchCA_L12_Property(f, a)
    case P13 => Clause_SchCA_L13_Carryover(f, a)
    case P14 => Plus(Clause_SchCA_L11_Cash(f, a), Plus(Clause_SchCA_L12_Property(f, a), Clause_SchCA_L13_Carryover(f, a)))
    case P15 => Clause_17204_b_Casualty(f, a)
    case P16 => Clause_SchCA_L16_Other(f, a)
    case _ => NONE
  }

  function PartIILine17A(f: Facts, a: ScheduleA): Dollars {
    a.medicalDeduction + Clause_SchCA_L5e_ColumnA(f, a) + a.otherTaxes + a.mortgageInterest + a.investmentInterest
    + a.cashGifts + a.otherGifts + a.giftCarryover + a.casualtyLoss + a.otherDeductions
  }

  // "Combine line 17 column A less column B plus column C."
  function Clause_SchCA_L18(f: Facts, a: ScheduleA): Dollars {
    PartIILine17A(f, a) - Clause_SchCA_L17(f, a).subtraction + Clause_SchCA_L17(f, a).addition
  }

  // Lines 19 to 21: § 17076(c) keeps § 67 without its suspension, so these expenses count again.
  function Clause_17076_c_Miscellaneous(f: Facts): Dollars {
    WholeDollars(f.employeeExpenses) + WholeDollars(f.taxPreparationFees) + WholeDollars(f.investmentFees + f.otherExpenses)
  }

  // § 17076(a) with IRC § 67(a): "only to the extent that the aggregate of such deductions exceeds 2
  // percent of adjusted gross income".
  function Clause_17076_a_Floor(f: Facts): Dollars {
    Pos(RoundRatio(Clause_17024_5_h_2_LimitationAgi(f) * MISCELLANEOUS_FLOOR.value, PERCENT))
  }

  function Clause_17076_a_AboveTheFloor(f: Facts): Dollars {
    Pos(Clause_17076_c_Miscellaneous(f) - Clause_17076_a_Floor(f))
  }

  function Clause_SchCA_L26(f: Facts, a: ScheduleA): Dollars {
    Clause_SchCA_L18(f, a) + Clause_17076_a_AboveTheFloor(f)
  }

  function Clause_SchCA_L28(f: Facts, a: ScheduleA): Dollars {
    Clause_SchCA_L26(f, a) + WholeDollars(f.otherItemizedAdjustment)
  }

  // Line 30. IRC § 63(c)(6)(A): no standard deduction on a separate return when the other spouse
  // itemizes, "enter the amount from line 29 (even if the standard deduction is larger)".
  function Clause_SchCA_L30(f: Facts): Dollars {
    Max(f.itemizedAfterTheLimit,
        TaxBrackets.Clause_17073_5_StandardDeduction(f.filingStatus, f.dependentOfAnother, f.earnedIncome, f.spouseItemizes))
  }

  // ---------------------------------------------------------------------------
  // Columns B and C of Part I, before the net operating losses
  // ---------------------------------------------------------------------------

  // What the taxpayer and a partner state for the line, and what another form figures for it.
  function Given(f: Facts, line: Line): Columns {
    Plus(Plus(At(f.stated, line), At(f.partnerAmounts, line)), At(f.fromOtherForms, line))
  }

  // What the statute takes out or puts in on the line.
  function ByStatute(f: Facts, line: Line): Columns {
    match line
    case A1a => Columns(Clause_17131_7_a_ExemptEarnings(f), Clause_SchCA_L1a_ContractorWages(f))
    case A1h => In(Clause_17131_4_a_EmployerHsaPayments(f) + Clause_17201_1_b_Moves(f.moves).subtraction)
    case A2b => Columns(Clause_17133_UsInterest(f), Clause_17215_4_HsaEarnings(f, A2b))
    case A3b => In(Clause_17215_4_HsaEarnings(f, A3b))
    case A5b => Out(Clause_17087_b_Tier2(f) + Clause_17132_9_RetirementPay(f, TAX_YEAR) + Clause_17132_10_SurvivorAnnuity(f, TAX_YEAR))
    case A6b => Out(Clause_17087_a_SocialSecurity(f))
    case B1 => Out(Clause_17142_TaxRefund(f))
    case B2a => In(Clause_17091_AlimonyReceived(f))
    case B3 => Clause_SchCA_BusinessLine(f.business)
    case B5 => Plus(Clause_SchCA_BusinessLine(f.rentalsAndEntities), f.trustsAndRemics)
    case B6 => Clause_SchCA_BusinessLine(f.farm)
    case B7 => Out(Clause_17083_Unemployment(f))
    case B8a => In(Clause_17276_FederalLoss(f))
    case B8c => In(Clause_17144_5_a_CanceledHomeLoan(f) + Clause_17151_e_StudentLoanPayments(f))
    case B8d => In(Clause_17024_5_b_7_ForeignExclusion(f))
    case B8e => In(Clause_17215_1_MsaRollover(f))
    case B8f => Out(Clause_17215_4_HsaIncome(f))
    case B8n => Out(Clause_17024_5_b_8_ForeignCorporation(f, B8n))
    case B8o => Out(Clause_17024_5_b_8_ForeignCorporation(f, B8o))
    case B8p => Out(Clause_SchCA_L8p_FederalExcessLoss(f))
    case B8z => In(Clause_17158_5_ReliefPayments(f) + Clause_17140_3_EducationAccount(f))
    case C11 => Out(Clause_17072_b_Educators(f))
    case C13 => Out(Clause_17215_4_HsaDeduction(f))
    case C14 => In(Clause_17201_1_b_Moves(f.moves).addition)
    case C15 => Out(Clause_SchCA_ContractorDeductions(f, C15))
    case C17 => Out(Clause_SchCA_ContractorDeductions(f, C17))
    case C19a => In(Clause_17201_3_AlimonyPaid(f))
    case C21 => In(Clause_17140_5_d_2_StudentLoanAddition(f))
    case C24i => Out(Clause_17072_c_Whistleblowers(f))
    case C24j => Out(Clause_17024_5_b_7_ForeignHousing(f))
    case _ => NONE
  }

  function PartIColumns(f: Facts, line: Line): Columns {
    Plus(Given(f, line), ByStatute(f, line))
  }

  function Sum(f: Facts, lines: seq<Line>): Columns {
    if |lines| == 0 then NONE else Plus(PartIColumns(f, lines[0]), Sum(f, lines[1..]))
  }

  // Line 10 before lines 9b1 to 9b3.
  function IncomeBeforeLosses(f: Facts): Columns {
    Plus(Sum(f, WAGE_LINES), Plus(Sum(f, INCOME_LINES), Sum(f, OTHER_INCOME_LINES)))
  }

  // Line 25, then line 26: "Add line 11 through line 23 and line 25 in column B and column C."
  function Clause_SchCA_L26_Adjustments(f: Facts): Columns {
    Plus(Sum(f, ADJUSTMENT_LINES), Sum(f, OTHER_ADJUSTMENT_LINES))
  }

  // ---------------------------------------------------------------------------
  // Lines 9b1 and 9b2: §§ 17276 and 17276.24, form FTB 3805V, Part III
  // ---------------------------------------------------------------------------

  // § 17276.24(d)(1): "Income from a trade or business", "from rental activity" and "attributable to a
  // farming business", in California amounts. FTB 3805V adds "the federal Form 4797 ..., line 9, using
  // California amounts": the gain on business property held for more than a year. A loss is in line 4.
  // Of Schedule E it names lines 26, 32 and 40: a passthrough entity is "a partnership or an 'S' corporation"
  // ((d)(3)), so what an estate, a trust or a REMIC adds to line 5 is no business income. The whole amount that a
  // registered domestic partner states for line 5 counts here, because no fact divides it. So do royalties, which
  // are on line 26 also when no business earns them.
  function Clause_17276_24_d_1_BusinessIncome(f: Facts): Dollars {
    var line5 := Plus(Given(f, B5), Clause_SchCA_BusinessLine(f.rentalsAndEntities));
    var adjustments := Plus(Plus(PartIColumns(f, B3), PartIColumns(f, B4)), Plus(line5, PartIColumns(f, B6)));
    f.federal.businessIncome - adjustments.subtraction + adjustments.addition
    + Pos(f.section1231.gain - f.section1231.lossesOfEarlierYears)
  }

  // § 17276.24(d)(2): the federal amount of § 17024.5(h)(2), "determined without regard to the deduction
  // allowed under Section 172".
  function Clause_17276_24_d_2_ModifiedAgi(f: Facts): Dollars {
    Clause_17024_5_h_2_LimitationAgi(f) + f.federal.netOperatingLoss
  }

  // § 17276.24(c): the section "shall not apply to a taxpayer that has either of the following".
  predicate Clause_17276_24_c_Exempt(f: Facts) {
    Clause_17276_24_d_1_BusinessIncome(f) < BUSINESS_INCOME_BELOW_c1.value
    || Clause_17276_24_d_2_ModifiedAgi(f) < MODIFIED_AGI_BELOW_c2.value
  }

  // § 17276.24(a): "a net operating loss deduction shall not be allowed for any taxable year beginning on
  // or after January 1, 2024, and before January 1, 2027".
  predicate Clause_17276_24_a_Suspended(f: Facts, taxYear: int) {
    SUSPENSION_FIRST_YEAR_a.value <= taxYear < SUSPENSION_END_YEAR_a.value && !Clause_17276_24_c_Exempt(f)
  }

  // § 17207.14(c): the suspension does not reach a loss from a disaster that the Governor proclaimed.
  predicate Clause_17207_14_c_StillDeducted(loss: LossCarryover, suspended: bool, all: seq<LossCarryover>) {
    !suspended
    || (match ACTIVE_DISASTER_RULE.chosen
        case TheDisasterLossOnly => loss.freeOfSuspension
        case EachLossOfTheTaxpayer => exists i :: 0 <= i < |all| && all[i].freeOfSuspension)
  }

  // FTB 3805V, Part II: taxable income before these deductions, with the deduction for capital losses
  // added back (IRC § 172(d)(2)). "If line 6 is zero or less, enter -0-". § 17276(a)(3) keeps out the
  // federal limit of 80 percent.
  function Clause_17276_a_3_Income(f: Facts): Dollars {
    var income := Plus(IncomeBeforeLosses(f), Out(At(f.fromOtherForms, B9b3).subtraction));
    var adjustments := Clause_SchCA_L26_Adjustments(f);
    var californiaAgi := f.federal.agi - (income.subtraction - adjustments.subtraction) + (income.addition - adjustments.addition);
    var capital := PartIColumns(f, A7a);
    var capitalLoss := Pos(capital.subtraction - f.federal.capitalGainOrLoss - capital.addition);
    Pos(californiaAgi - Clause_SchCA_L30(f) + capitalLoss)
  }

  datatype LossesUsed = LossesUsed(disaster: Dollars, other: Dollars)

  // "use your NOLs and disaster losses in the order the losses were incurred", each up to the income left.
  function Clause_3805V_LossesInOrder(losses: seq<LossCarryover>, income: Dollars, suspended: bool, all: seq<LossCarryover>): LossesUsed
    decreases |losses|
  {
    if |losses| == 0 then LossesUsed(0, 0)
    else
      var used := if Clause_17207_14_c_StillDeducted(losses[0], suspended, all) then Min(losses[0].amount, income) else 0;
      var rest := Clause_3805V_LossesInOrder(losses[1..], income - used, suspended, all);
      if losses[0].disaster then LossesUsed(rest.disaster + used, rest.other)
      else LossesUsed(rest.disaster, rest.other + used)
  }

  function CaliforniaLosses(f: Facts): LossesUsed {
    Clause_3805V_LossesInOrder(f.lossCarryovers, Clause_17276_a_3_Income(f), Clause_17276_24_a_Suspended(f, TAX_YEAR), f.lossCarryovers)
  }

  // "Add Section A, line 1z through line 7a, and Section B, line 1 through line 7, line 9a and line 9b1
  // through line 9b3 in column B."
  function Clause_SchCA_L10(f: Facts): Columns {
    var losses := CaliforniaLosses(f);
    Plus(IncomeBeforeLosses(f), Out(losses.disaster + losses.other + At(f.fromOtherForms, B9b3).subtraction))
  }

  // "Subtract line 26 from line 10 in column B and column C." It can be negative.
  function Clause_17072_a_L27(f: Facts): Columns {
    var income := Clause_SchCA_L10(f);
    var adjustments := Clause_SchCA_L26_Adjustments(f);
    Columns(income.subtraction - adjustments.subtraction, income.addition - adjustments.addition)
  }

  function ExpectedColumns(f: Facts, line: Line): Columns {
    match line
    case A1z => Sum(f, WAGE_LINES)
    case B9a => Sum(f, OTHER_INCOME_LINES)
    case B9b1 => Out(CaliforniaLosses(f).disaster)
    case B9b2 => Out(CaliforniaLosses(f).other)
    case B10 => Clause_SchCA_L10(f)
    case C25 => Sum(f, OTHER_ADJUSTMENT_LINES)
    case C26 => Clause_SchCA_L26_Adjustments(f)
    case C27 => Clause_17072_a_L27(f)
    case P4 | P5a | P5e | P6 | P7 | P8a | P8b | P8c | P8e | P9 | P10 | P11 | P12 | P13 | P14 | P15 | P16 =>
      (match f.partII case NotCompleted => NONE case Completed(a) => PartIIColumns(f, a, line))
    case P17 => (match f.partII case NotCompleted => NONE case Completed(a) => Clause_SchCA_L17(f, a))
    case _ => PartIColumns(f, line)
  }

  // ---------------------------------------------------------------------------
  // The check
  // ---------------------------------------------------------------------------

  // The section that decides the line, for a violation.
  function Rule(line: Line): string {
    match line
    case A1a => "17131.7(a)/L1a" case A1h => "17131.4(a)/L1h" case A2b => "17133/L2b" case A3b => "17215.4/L3b"
    case A5b => "17087(b)/L5b" case A6b => "17087(a)/L6b" case B1 => "17142/B-L1" case B2a => "17091/B-L2a"
    case B3 => "17270(b)/B-L3" case B5 => "17270(b)/B-L5" case B6 => "17270(b)/B-L6" case B7 => "17083/B-L7"
    case B8a => "17276/B-L8a" case B8c => "17144.5(a)/B-L8c" case B8d => "17024.5(b)(7)/B-L8d"
    case B8e => "17215.1/B-L8e" case B8f => "17215.4/B-L8f" case B8n => "17024.5(b)(8)/B-L8n"
    case B8o => "17024.5(b)(8)/B-L8o" case B8p => "SchCA/B-L8p" case B8z => "17158.5, 17140.3/B-L8z"
    case B9b1 => "17207.14(c)/B-L9b1" case B9b2 => "17276.24/B-L9b2"
    case C11 => "17072(b)/C-L11" case C13 => "17215.4/C-L13" case C14 => "17201.1(b)/C-L14"
    case C19a => "17201.3/C-L19a" case C24i => "17072(c)/C-L24i" case C24j => "17024.5(b)(7)/C-L24j"
    case C27 => "17072(a)/C-L27"
    case P4 => "17215.4/II-L4" case P5a => "17220(a)/II-L5a" case P5e => "17220(c)/II-L5e" case P6 => "17220(d)/II-L6"
    case P8a => "17225(b)/II-L8a" case P11 => "17250.1(b)/II-L11" case P12 => "17250.1(c)/II-L12"
    case P15 => "17204(b)/II-L15"
    case A1z => "SchCA/L1z" case B9a => "SchCA/B-L9a" case B10 => "SchCA/B-L10" case C25 => "SchCA/C-L25"
    case C26 => "SchCA/C-L26" case P7 => "SchCA/II-L7" case P8e => "SchCA/II-L8e" case P10 => "SchCA/II-L10"
    case P14 => "SchCA/II-L14" case P17 => "SchCA/II-L17"
    case C15 | C17 => "SchCA/C-L15 or L17"
    case C21 => "17140.5(d)(2)/C-L21"
    case A7a | B4 | B9b3 | C12 | P9 => "SchCA/from another form"
    case _ => "SchCA/stated line"
  }

  function CheckLine(clause: string, reason: string, expected: int, actual: int): seq<ClauseViolation> {
    if expected == actual then []
    else [ClauseViolation("Schedule CA", clause, reason, expected, actual)]
  }

  function CheckColumns(f: Facts, r: ReturnSnapshot, lines: seq<Line>): seq<ClauseViolation>
    ensures |CheckColumns(f, r, lines)| == 0 <==>
            forall i :: 0 <= i < |lines| ==> At(r.columns, lines[i]) == ExpectedColumns(f, lines[i])
  {
    if |lines| == 0 then []
    else
      var expected := ExpectedColumns(f, lines[0]);
      var actual := At(r.columns, lines[0]);
      CheckLine(Rule(lines[0]), "column B", expected.subtraction, actual.subtraction)
      + CheckLine(Rule(lines[0]), "column C", expected.addition, actual.addition)
      + CheckColumns(f, r, lines[1..])
  }

  // Part II, the lines with one amount. Blank lines are 0 when Part II is not completed.
  function CheckPartII(f: Facts, r: ReturnSnapshot): seq<ClauseViolation> {
    match f.partII
    case NotCompleted =>
      CheckLine("SchCA/II-L28", "No Part II without federal Schedule A", 0, r.line28)
    case Completed(a) =>
      CheckLine("17220(c)/II-L5e", "column A", Clause_SchCA_L5e_ColumnA(f, a), r.partIILine5eA)
      + CheckLine("SchCA/II-L17", "column A", PartIILine17A(f, a), r.partIILine17A)
      + CheckLine("SchCA/II-L18", "Line 17: A less B plus C", Clause_SchCA_L18(f, a), r.line18)
      + CheckLine("17076(c)/II-L22", "Employee, tax and investment expenses", Clause_17076_c_Miscellaneous(f), r.line22)
      + CheckLine("17076(a)/II-L24", "2 percent of federal adjusted gross income", Clause_17076_a_Floor(f), r.line24)
      + CheckLine("17076(a)/II-L25", "The expenses above 2 percent", Clause_17076_a_AboveTheFloor(f), r.line25)
      + CheckLine("SchCA/II-L26", "Line 18 plus line 25", Clause_SchCA_L26(f, a), r.line26)
      + CheckLine("SchCA/II-L28", "Line 26 plus line 27", Clause_SchCA_L28(f, a), r.line28)
  }

  function Check_CA_RTC_17072(f: Facts, r: ReturnSnapshot): seq<ClauseViolation> {
    if !ValidFacts(f) then
      [ClauseViolation("Schedule CA", "facts", "A line that takes no stated amount, an amount below 0, or losses out of order", 0, 1)]
    else
      CheckLine("SchCA/B-L10", "column A", f.federal.agi + f.federal.adjustments, r.line10A)
      + CheckLine("SchCA/C-L26", "column A", f.federal.adjustments, r.line26A)
      + CheckLine("17072(a)/C-L27", "column A is federal adjusted gross income", f.federal.agi, r.line27A)
      + CheckColumns(f, r, ALL_LINES)
      + CheckPartII(f, r)
      + CheckLine("17073.5/II-L30", "The larger of line 29 and the standard deduction", Clause_SchCA_L30(f), r.line30)
  }

  // ---------------------------------------------------------------------------
  // Citations and coverage
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<TaxCore.ClauseCitation> {
    [
      ClauseCitation("Clause_17024_5_h_2_LimitationAgi", [
        CaSourceIds.CA_RTC_s17024_5__a_1, CaSourceIds.CA_RTC_s17024_5__a_1_cont_p2, CaSourceIds.CA_RTC_s17024_5__h,
        CaSourceIds.CA_RTC_s17024_5__h_1, CaSourceIds.CA_RTC_s17024_5__h_2]),
      ClauseCitation("Clause_17140_5_d_2_MilitaryPay", [CaSourceIds.CA_RTC_s17140_5__c, CaSourceIds.CA_RTC_s17140_5__d]),
      ClauseCitation("Clause_17131_7_a_ExemptEarnings", [
        CaSourceIds.CA_RTC_s17131_7__a, CaSourceIds.CA_RTC_s17131_7__b,
        CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_1a_through_line_1i_and_line_1z__b02]),
      ClauseCitation("Clause_SchCA_L1a_ContractorWages", [
        CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__a_total_amount_from_federal_form_s_w_2_box_1__b01]),
      ClauseCitation("Clause_17131_4_a_EmployerHsaPayments", [
        CaSourceIds.CA_RTC_s17131_4__a, CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__h_other_earned_income__b02]),
      ClauseCitation("Clause_17201_1_b_MoveQualifies", [CaSourceIds.CORPUS_ca_3913_inst_2025__distance_test__b01]),
      ClauseCitation("Clause_17201_1_b_MovingExpenses", [CaSourceIds.CORPUS_ca_3913_inst_2025__line_2__b01]),
      ClauseCitation("Clause_17201_1_b_Moves", [
        CaSourceIds.CA_RTC_s17201_1__b, CaSourceIds.CORPUS_ca_3913_inst_2025__line_5__b01,
        CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_11_through_line_25__b02]),
      ClauseCitation("Clause_17133_UsInterest", [
        CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_2_taxable_interest__b01, CaSourceIds.CA_RTC_s17133__text]),
      ClauseCitation("Clause_17215_4_HsaEarnings", [
        CaSourceIds.CA_RTC_s17215_4__text, CaSourceIds.CORPUS_ftb_pub_1001_2025__health_savings_account_hsa__b01]),
      ClauseCitation("Clause_17132_9_RetirementPay", [
        CaSourceIds.CA_RTC_s17132_9__a, CaSourceIds.CA_RTC_s17132_9__b, CaSourceIds.CA_RTC_s17132_9__c,
        CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_5a_and_line_5b_pensions_and_annuities__b02]),
      ClauseCitation("Clause_17132_10_SurvivorAnnuity", [
        CaSourceIds.CA_RTC_s17132_10__a, CaSourceIds.CA_RTC_s17132_10__b, CaSourceIds.CA_RTC_s17132_10__c]),
      ClauseCitation("Clause_17087_b_Tier2", [
        CaSourceIds.CA_RTC_s17087__b, CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_5a_and_line_5b_pensions_and_annuities__b01]),
      ClauseCitation("Clause_17087_a_SocialSecurity", [
        CaSourceIds.CA_RTC_s17087__a, CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_6_social_security_benefits__b01]),
      ClauseCitation("Clause_17142_TaxRefund", [
        CaSourceIds.CA_RTC_s17142__text, CaSourceIds.CA_RTC_s17220__a,
        CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_1_taxable_refunds_credits_or_offsets_of_state_and_local_income_taxes__b01]),
      ClauseCitation("Clause_17091_AlimonyReceived", [
        CaSourceIds.CA_RTC_s17091__a, CaSourceIds.CA_RTC_s17091__b,
        CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_2a_alimony_received__b01]),
      ClauseCitation("Clause_17270_b_FederalCredits", [CaSourceIds.CA_RTC_s17270__b, CaSourceIds.CA_RTC_s17024_5__b_9]),
      ClauseCitation("Clause_17209_a_Cannabis", [
        CaSourceIds.CA_RTC_s17209__a, CaSourceIds.CA_RTC_s17209__b, CaSourceIds.CA_RTC_s17209__c]),
      ClauseCitation("Clause_17053_64_h_CaliforniaCredits", [
        CaSourceIds.CA_RTC_s17053_64__h, CaSourceIds.CA_RTC_s17053_80__f, CaSourceIds.CA_RTC_s17053_12__b,
        CaSourceIds.CA_RTC_s17053_88_5__c]),
      ClauseCitation("Clause_SchCA_BusinessLine", [
        CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_3_business_income_or_loss__b01,
        CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_3_business_income_or_loss__b04]),
      ClauseCitation("Clause_17083_Unemployment", [
        CaSourceIds.CA_RTC_s17083__text, CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_7_unemployment_compensation__b01]),
      ClauseCitation("Clause_17276_FederalLoss", [
        CaSourceIds.CA_RTC_s17276__text, CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_8_other_income__b01]),
      ClauseCitation("Clause_17144_5_a_CanceledHomeLoan", [
        CaSourceIds.CA_RTC_s17144_5__a, CaSourceIds.CORPUS_irs_982_inst_2025__line_1b__b01]),
      ClauseCitation("Clause_17151_e_StudentLoanPayments", [
        CaSourceIds.CA_RTC_s17151__e, CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_8_other_income__b02]),
      ClauseCitation("Clause_17024_5_b_7_ForeignExclusion", [CaSourceIds.CA_RTC_s17024_5__b_7]),
      ClauseCitation("Clause_17024_5_b_7_ForeignHousing", [
        CaSourceIds.CA_RTC_s17024_5__b_7, CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_11_through_line_25__b07]),
      ClauseCitation("Clause_17215_1_MsaRollover", [CaSourceIds.CA_RTC_s17215_1__text, CaSourceIds.CA_RTC_s17215__a]),
      ClauseCitation("Clause_17215_4_HsaIncome", [
        CaSourceIds.CA_RTC_s17215_4__text, CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_8_other_income__b03,
        CaSourceIds.CORPUS_ftb_pub_1001_2025__health_savings_account_hsa__b03]),
      ClauseCitation("Clause_17024_5_b_8_ForeignCorporation", [CaSourceIds.CA_RTC_s17024_5__b_8]),
      ClauseCitation("Clause_17158_5_ReliefPayments", [
        CaSourceIds.CA_RTC_s17158_5__text, CaSourceIds.CA_RTC_s17131_11__text,
        CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_8_other_income__b07]),
      ClauseCitation("Clause_17140_3_EducationAccount", [
        CaSourceIds.CA_RTC_s17140_3__d_2_A, CaSourceIds.CA_RTC_s17140_3__d_2_B, CaSourceIds.CA_RTC_s17140_3__d_2_C,
        CaSourceIds.CA_RTC_s17140_3__f]),
      ClauseCitation("Clause_221_b_2_C_ModifiedAgi", [
        CaSourceIds.CA_RTC_s17140_5__d, CaSourceIds.CORPUS_ftb_pub_1001_2025__adjustments_to_income__b05]),
      ClauseCitation("Clause_17140_5_d_2_StudentLoanDeduction", [
        CaSourceIds.CA_RTC_s17140_5__d, CaSourceIds.CORPUS_ca_540nr_sched_ca_inst_2025__line_11_through_line_25__b05]),
      ClauseCitation("Clause_17140_5_d_2_StudentLoanAddition", [
        CaSourceIds.CORPUS_ca_540nr_sched_ca_inst_2025__line_11_through_line_25__b06]),
      ClauseCitation("Clause_17215_4_HsaBills", [
        CaSourceIds.CA_RTC_s17215_4__text, CaSourceIds.CORPUS_irs_8889_inst_2025__line_15__b01]),
      ClauseCitation("Clause_SchCA_L8p_FederalExcessLoss", [
        CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_8_other_income__b04]),
      ClauseCitation("Clause_17072_b_Educators", [
        CaSourceIds.CA_RTC_s17072__b, CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_11_through_line_25__b01]),
      ClauseCitation("Clause_17072_c_Whistleblowers", [CaSourceIds.CA_RTC_s17072__c]),
      ClauseCitation("Clause_17215_4_HsaDeduction", [CaSourceIds.CA_RTC_s17215_4__text]),
      ClauseCitation("Clause_SchCA_ContractorDeductions", [
        CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_11_through_line_25__b02,
        CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_11_through_line_25__b03]),
      ClauseCitation("Clause_17201_3_AlimonyPaid", [CaSourceIds.CA_RTC_s17201_3__a, CaSourceIds.CA_RTC_s17201_3__b]),
      ClauseCitation("Clause_17241_MedicalFloor", [
        CaSourceIds.CA_RTC_s17241__text, CaSourceIds.CORPUS_ca_540_sched_ca_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_17215_4_MedicalDeduction", [
        CaSourceIds.CA_RTC_s17215_4__text, CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_1_through_line_4__b01]),
      ClauseCitation("Clause_SchCA_L5e_ColumnA", [
        CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_1_through_line_16__b01]),
      ClauseCitation("Clause_17220_a_IncomeTaxes", [
        CaSourceIds.CA_RTC_s17220__a, CaSourceIds.CA_RTC_s17220__b,
        CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_5a_state_and_local_taxes__b01]),
      ClauseCitation("Clause_17220_c_AboveTheFederalLimit", [CaSourceIds.CA_RTC_s17220__c]),
      ClauseCitation("Clause_17220_d_OtherTaxes", [
        CaSourceIds.CA_RTC_s17220__a, CaSourceIds.CA_RTC_s17220__c, CaSourceIds.CA_RTC_s17220__d,
        CaSourceIds.CA_RTC_s17024_5__b_6, CaSourceIds.CA_RTC_s17024_5__b_12,
        CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_6_other_taxes__b01]),
      ClauseCitation("Clause_17225_b_AcquisitionDebt", [
        CaSourceIds.CA_RTC_s17225__b, CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_8_home_mortgage_interest__b01]),
      ClauseCitation("Clause_17225_b_HomeEquityDebt", [CaSourceIds.CA_RTC_s17225__b]),
      ClauseCitation("Clause_17225_b_MortgageInterest", [
        CaSourceIds.CORPUS_irs_pub_936_2025__part_ii_deductible_home_mortgage_interest__b01]),
      ClauseCitation("Clause_SchCA_L8a_MortgageInterest", [
        CaSourceIds.CA_RTC_s17024_5__b_9, CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_8_home_mortgage_interest__b01]),
      ClauseCitation("Clause_SchCA_L9_InvestmentInterest", [
        CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_9_investment_interest__b01]),
      ClauseCitation("Clause_17053_30_e_GiftsWithoutCredits", [
        CaSourceIds.CA_RTC_s17053_30__e, CaSourceIds.CA_RTC_s17053_87__c]),
      ClauseCitation("Clause_17250_1_c_Conservation", [
        CaSourceIds.CA_RTC_s17250_1__c, CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_12_other_than_by_cash_or_check__b01]),
      ClauseCitation("Clause_17250_1_b_GiftLimits", [
        CaSourceIds.CA_RTC_s17250_1__b, CaSourceIds.CA_RTC_s17201__a,
        CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_11_gifts_by_cash_or_check__b01,
        CaSourceIds.CORPUS_irs_pub_526_2025__limits_based_on_30_of_agi__b03,
        CaSourceIds.CORPUS_irs_pub_526_2025__limits_based_on_30_of_agi__b04,
        CaSourceIds.CORPUS_irs_pub_526_2025__limit_based_on_20_of_agi__b01]),
      ClauseCitation("Clause_SchCA_L11_Cash", [CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_11_gifts_by_cash_or_check__b01]),
      ClauseCitation("Clause_SchCA_L12_Property", [
        CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_12_other_than_by_cash_or_check__b01]),
      ClauseCitation("Clause_SchCA_L13_Carryover", [CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_13_carryover_from_prior_year__b01]),
      ClauseCitation("Clause_17204_b_Casualty", [
        CaSourceIds.CA_RTC_s17204__a, CaSourceIds.CA_RTC_s17204__b, CaSourceIds.CA_RTC_s17204__c, CaSourceIds.CA_RTC_s17204__d,
        CaSourceIds.CA_RTC_s17204__e, CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_15_casualty_or_theft_loss_es__b01]),
      ClauseCitation("Clause_SchCA_L16_Other", [
        CaSourceIds.CA_RTC_s17024_5__b_13, CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_16_other_itemized_deductions__b02]),
      ClauseCitation("Clause_SchCA_L17", [CaSourceIds.CORPUS_ca_540_sched_ca_face_2025__face_part_ii_2__b01]),
      ClauseCitation("Clause_SchCA_L18", [CaSourceIds.CORPUS_ca_540_sched_ca_face_2025__face_part_ii_2__b01]),
      ClauseCitation("Clause_17076_c_Miscellaneous", [
        CaSourceIds.CA_RTC_s17076__c, CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_19_unreimbursed_employee_expenses__b01,
        CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_20_tax_preparation_fees__b01,
        CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_21_other_expenses__b01]),
      ClauseCitation("Clause_17076_a_Floor", [
        CaSourceIds.CA_RTC_s17076__a, CaSourceIds.CORPUS_ca_540_sched_ca_face_2025__face_part_ii_2__b01]),
      ClauseCitation("Clause_17076_a_AboveTheFloor", [CaSourceIds.CA_RTC_s17076__a]),
      ClauseCitation("Clause_SchCA_L26", [CaSourceIds.CORPUS_ca_540_sched_ca_face_2025__face_part_ii_2__b02]),
      ClauseCitation("Clause_SchCA_L28", [
        CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_27_other_adjustments__b01,
        CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_27_other_adjustments__b02]),
      ClauseCitation("Clause_SchCA_L30", [
        CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_30_amount_from_line_29_or_standard_deduction__b01]),
      ClauseCitation("Clause_SchCA_L26_Adjustments", [CaSourceIds.CORPUS_ca_540_sched_ca_face_2025__face_part_i__b08]),
      ClauseCitation("Clause_17276_24_d_1_BusinessIncome", [
        CaSourceIds.CA_RTC_s17276_24__d, CaSourceIds.CORPUS_ca_3805v_inst_2025__part_iii_limitations__b02]),
      ClauseCitation("Clause_17276_24_d_2_ModifiedAgi", [CaSourceIds.CA_RTC_s17276_24__d]),
      ClauseCitation("Clause_17276_24_c_Exempt", [CaSourceIds.CA_RTC_s17276_24__c]),
      ClauseCitation("Clause_17276_24_a_Suspended", [CaSourceIds.CA_RTC_s17276_24__a]),
      ClauseCitation("Clause_17207_14_c_StillDeducted", [CaSourceIds.CA_RTC_s17207_14__c]),
      ClauseCitation("Clause_17276_a_3_Income", [
        CaSourceIds.CA_RTC_s17276__a, CaSourceIds.CORPUS_ca_3805v_inst_2025__part_ii_modified_taxable_income_mti__b01]),
      ClauseCitation("Clause_3805V_LossesInOrder", [CaSourceIds.CORPUS_ca_3805v_inst_2025__part_iii_limitations__b01]),
      ClauseCitation("Clause_SchCA_L10", [CaSourceIds.CORPUS_ca_540_sched_ca_face_2025__face_part_i__b05]),
      ClauseCitation("Clause_17072_a_L27", [
        CaSourceIds.CA_RTC_s17072__a, CaSourceIds.CORPUS_ca_540_sched_ca_inst_2025__line_11_through_line_25__b08])
    ]
  }

  function Coverage(): TaxCore.ModuleCoverage {
    var otherReferences := "A term of the Code that no line of Schedule CA (540) turns on for an individual.";
    var elections := "An election or a consent. The engine takes what the taxpayer elected as a stated answer.";
    ModuleCoverage(
      moduleName      := "CA_RTC_17072_ScheduleCA_Conformity",
      coveredSections := [
        CaSourceIds.SEC_CA_RTC_s17024_5, CaSourceIds.SEC_CA_RTC_s17072, CaSourceIds.SEC_CA_RTC_s17076,
        CaSourceIds.SEC_CA_RTC_s17083, CaSourceIds.SEC_CA_RTC_s17087, CaSourceIds.SEC_CA_RTC_s17091,
        CaSourceIds.SEC_CA_RTC_s17131_4, CaSourceIds.SEC_CA_RTC_s17131_7, CaSourceIds.SEC_CA_RTC_s17132_9,
        CaSourceIds.SEC_CA_RTC_s17132_10, CaSourceIds.SEC_CA_RTC_s17133, CaSourceIds.SEC_CA_RTC_s17140_5,
        CaSourceIds.SEC_CA_RTC_s17142, CaSourceIds.SEC_CA_RTC_s17143, CaSourceIds.SEC_CA_RTC_s17144_5,
        CaSourceIds.SEC_CA_RTC_s17201_1, CaSourceIds.SEC_CA_RTC_s17201_3, CaSourceIds.SEC_CA_RTC_s17204,
        CaSourceIds.SEC_CA_RTC_s17131_11, CaSourceIds.SEC_CA_RTC_s17140_3, CaSourceIds.SEC_CA_RTC_s17158_5,
        CaSourceIds.SEC_CA_RTC_s17204_2,
        CaSourceIds.SEC_CA_RTC_s17207_14, CaSourceIds.SEC_CA_RTC_s17209, CaSourceIds.SEC_CA_RTC_s17215,
        CaSourceIds.SEC_CA_RTC_s17215_1, CaSourceIds.SEC_CA_RTC_s17215_4, CaSourceIds.SEC_CA_RTC_s17220,
        CaSourceIds.SEC_CA_RTC_s17225, CaSourceIds.SEC_CA_RTC_s17241, CaSourceIds.SEC_CA_RTC_s17250_1,
        CaSourceIds.SEC_CA_RTC_s17270, CaSourceIds.SEC_CA_RTC_s17275_5, CaSourceIds.SEC_CA_RTC_s17276_24
      ],
      clauseCitations := ClauseCitations(),
      outOfScope      := [
        // § 17024.5
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17024_5__a_1_cont, "The Code dates for the years before 1996. The next block has the date for 2025."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17024_5__a_2, "Provisions of federal acts that are not in the Code apply to the same years. California rejects two of them that change line 8z, in sections 17131.11 and 17158.5."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17024_5__a_3, "Technical corrections of a federal act of 1990."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17024_5__b, "The sentence that opens the list of references. The entries that change a line are cited one by one."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17024_5__b_1, otherReferences),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17024_5__b_2, otherReferences),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17024_5__b_3, otherReferences),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17024_5__b_4, otherReferences),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17024_5__b_5, otherReferences),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17024_5__b_10, "Nonresident aliens. The module does not cover the foreign income that they add on line 8z; the engine takes no fact for it."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17024_5__b_11, "The deduction for personal exemptions. Neither return has one in 2025."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17024_5__c, "Debt instruments of the years before 1987."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17024_5__d, "Federal regulations apply here. The clauses cite the ones they use."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17024_5__e, elections),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17024_5__e_1, elections),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17024_5__e_2, elections),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17024_5__e_3_A, elections),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17024_5__e_3_B_i, elections),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17024_5__e_3_B_ii, elections),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17024_5__e_3_B_iii, elections),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17024_5__f, elections),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17024_5__g, "The period for an assessment. It sets no amount."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17024_5__h_3, "How to read a reference to a chapter of the Code. It sets no amount."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17024_5__h_4, "How to read the titles of the Code. It sets no amount."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17024_5__h_5, "A provision that starts later starts on the same date here. The clauses check the year where a section names one."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17024_5__h_6, "A provision that ends ends on the same date here. § 17250.1(c) says so again for conservation gifts."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17024_5__h_7, "Differences of words between the two laws. It sets no amount."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17024_5__h_8, "Organizations exempt under § 23701. Whether an organization is exempt is a stated answer."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17024_5__i, "A reference to the Code includes California's changes. The clauses apply them."),
        // §§ 17076 to 17215
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17076__b, "A repayment above $3,000 is not under the 2 percent floor. The taxpayer states it in line 16, column C."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17087__c, "Sick pay of a railroad worker (§ 105(i)). It goes in column B of line 1a or 1h; the engine takes it for line 1h, stated, and not for line 1a."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17131_4__b, "A small employer's health reimbursement arrangement. Neither the module nor the engine has a fact for it."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17140_5__a, "Time limits of a servicemember. It sets no amount on this schedule."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17140_5__b, "Interest on a servicemember's underpayment. It sets no amount on this schedule."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17140_5__e, "Definitions of a servicemember and of a reservation. Who is one is a stated answer."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17140_5__f, "The years to which an act of 2004 applies."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17143__text, "Interest on bonds of other states is income. The taxpayer states it for line 2b, column C, because Form 1099-INT does not name the state."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17144_5__b, "The size of a home loan for the exclusion, which ended before 2015."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17144_5__c, "Penalties for discharges of 2007 and 2009."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17144_5__d, "Federal amendments of 2012. Subdivision (a) replaces their date."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17144_5__e, "Penalties for discharges of 2013."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17201_1__a, "Research expenses, which California still deducts in full. Line 3 is not covered here for them, and the engine takes no fact for the difference."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17201_1__c, "An employer's costs for meals and transportation (line 3). Neither the module nor the engine has a fact for the difference."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17201_1__d, "Depreciation of cars. CA_RTC_17250_Depreciation covers form FTB 3885A."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17207_14__a, "The election to deduct a disaster loss in the year before. Whether a loss is one of these is a stated answer."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17207_14__b, "The due date of that election. It sets no amount."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17207_14__d, "Reports to the Legislature about the deduction."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17207_14__e, "The section is repealed on December 1, 2029."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17215__b, "The additional tax of 12.5 percent on an Archer MSA, on form FTB 3805P (CA_RTC_17085_EarlyDistPenalty)."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17215__c, "The years to which that rate applies."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17140_3__text, "Section 529 accounts follow federal law except as the subdivisions say."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17140_3__a, "Changes of words in § 529(a). It sets no amount."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17140_3__b, "A report that the program files."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17140_3__c, "Federal changes of 2015 that California follows, so there is no difference."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17140_3__d_1, "A federal change on ABLE accounts that California follows, so there is no difference."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17140_3__d_2_D, "The status of the program. It sets no amount of an individual."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17140_3__e, "Apprenticeships and student loans paid from the account. California follows them, so there is no difference."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17204_2__text, "Expenses of a professional gambler above the winnings (line 3, column B). Neither the module nor the engine has a fact for them."),
        // §§ 17225 to 17276.24
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17225__a, "Mortgage insurance premiums. The federal deduction ended after 2021 and starts again in 2026, so neither return has one."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17225__c, "The federal limit on business interest (line 3, 5 or 6). Neither the module nor the engine figures the difference."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17250_1__a, "Agricultural research organizations have the 30 percent limit here. Their gifts belong in cashToOthers; the engine asks no question about them."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17270__a, "Travel expenses of a member of the Legislature. The taxpayer states the difference in line 27."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17270__c, "Research expenses and the federal research credit. The sweep reads the reduction of Form 6765 as a federal credit."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17270__d, "A reduced research credit, on form FTB 3523."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17275_5__a, "Proof of a gift that met the federal rule is enough. It sets no amount."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17275_5__b, "An excise tax on charities. It is not a tax of an individual."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17275_5__c, "The appraisal rules are the federal ones, so a gift with no appraisal is out of both."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17275_5__d, "The federal filing fee for an easement on a building in a historic district. A gift without the fee can count here and not there; no fact holds it."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17275_5__e, "Federal conditions on a gift to a donor advised fund. A gift that fails them can count here and not there; no fact holds it."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17275_5__f, "The federal rule on conservation gifts of partnerships applies here too, so a gift that it denies is out of both."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17276_24__b, "More years to carry a suspended loss. It changes a later year."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17276_24__e, "The suspension would end for 2025 if the Director of Finance found by May 14, 2025 that the money is not needed and the Budget Act said so. The 2025 form FTB 3805V applies the suspension.")
      ]
    )
  }

  // ---------------------------------------------------------------------------
  // What the rules mean
  // ---------------------------------------------------------------------------

  // § 17220: whatever the federal limit was, California deducts the property taxes in full and no
  // income tax.
  lemma Theorem_PropertyTaxHasNoLimit(f: Facts, a: ScheduleA)
    ensures var line5e := PartIIColumns(f, a, P5e);
            Clause_SchCA_L5e_ColumnA(f, a) - line5e.subtraction + line5e.addition == a.realEstateTax + a.personalPropertyTax
  {}

  // § 17276.24(c), "either of the following": a loss is deducted when one of the two amounts is less
  // than $1,000,000, however large the other is.
  lemma Theorem_OneAmountBelowTheLimitIsEnough(f: Facts)
    requires Clause_17276_24_d_1_BusinessIncome(f) < BUSINESS_INCOME_BELOW_c1.value
             || Clause_17276_24_d_2_ModifiedAgi(f) < MODIFIED_AGI_BELOW_c2.value
    ensures !Clause_17276_24_a_Suspended(f, TAX_YEAR)
  {}

  // The deduction is never more than the income, and in a suspended year only a disaster loss counts.
  lemma Theorem_LossesWithinIncome(losses: seq<LossCarryover>, income: Dollars, suspended: bool, all: seq<LossCarryover>)
    requires income >= 0
    requires forall i :: 0 <= i < |losses| ==> losses[i].amount >= 0
    ensures var used := Clause_3805V_LossesInOrder(losses, income, suspended, all);
            0 <= used.disaster && 0 <= used.other && used.disaster + used.other <= income
    decreases |losses|
  {
    if |losses| > 0 {
      var used := if Clause_17207_14_c_StillDeducted(losses[0], suspended, all) then Min(losses[0].amount, income) else 0;
      Theorem_LossesWithinIncome(losses[1..], income - used, suspended, all);
    }
  }

  lemma Theorem_SuspendedYearHasOnlyDisasterLosses(losses: seq<LossCarryover>, income: Dollars, all: seq<LossCarryover>)
    requires forall i :: 0 <= i < |losses| && losses[i].freeOfSuspension ==> losses[i].disaster
    ensures Clause_3805V_LossesInOrder(losses, income, true, all).other == 0
    decreases |losses|
  {
    if |losses| > 0 {
      var used := if Clause_17207_14_c_StillDeducted(losses[0], true, all) then Min(losses[0].amount, income) else 0;
      Theorem_SuspendedYearHasOnlyDisasterLosses(losses[1..], income - used, all);
    }
  }

  predicate RealGifts(g: Gifts) {
    g.cash >= 0 && g.property >= 0 && g.capitalGain >= 0 && g.conservation >= 0 && g.cashToOthers >= 0
    && g.propertyToOthers >= 0 && g.capitalGainToOthers >= 0
  }

  // § 170(b)(1): all gifts together are at most 50 percent of federal adjusted gross income; capital
  // gain property is at most 30 percent, and gifts to other organizations are at most 30 percent.
  lemma Theorem_GiftLimits(f: Facts, g: Gifts)
    requires RealGifts(g)
    ensures var allowed := Clause_17250_1_b_GiftLimits(f, g);
            && allowed.cash + allowed.property + allowed.capitalGain + allowed.others + allowed.capitalGainToOthers
               <= PercentOfBase(f, LIMIT_170b1A.value)
            && allowed.capitalGain + allowed.capitalGainToOthers <= PercentOfBase(f, LIMIT_170b1C.value)
            && allowed.others + allowed.capitalGainToOthers <= PercentOfBase(f, LIMIT_170b1B.value)
  {}

  // Pub. 526: income of $50,000, stock of $15,000 to a public charity and $10,000 in cash to another
  // organization. "Neither amount is reduced by the other", so all $25,000 is deductible.
  lemma Theorem_Pub526Example(f: Facts, g: Gifts)
    requires Clause_17024_5_h_2_LimitationAgi(f) == EXAMPLE_AGI.value
    requires g == Gifts(0, 0, EXAMPLE_PROPERTY.value * PERCENT, 0, EXAMPLE_CASH.value * PERCENT, 0, 0)
    ensures Clause_17250_1_b_GiftLimits(f, g)
            == AllowedGifts(0, 0, EXAMPLE_PROPERTY.value * PERCENT, EXAMPLE_CASH.value * PERCENT, 0)
  {}

  // Rev. Rul. 2010-25: a loan to buy the home counts up to $1,100,000, when the home is worth it.
  lemma Theorem_LargeHomeLoan(f: Facts)
    requires f.filingStatus != MFS && f.homeLoans.otherDebt == 0
    requires f.homeLoans.toBuyOrImprove >= ACQUISITION_DEBT.value + HOME_EQUITY_DEBT.value
    requires f.homeLoans.valueOfHome >= f.homeLoans.toBuyOrImprove
    ensures Clause_17225_b_AcquisitionDebt(f) + Clause_17225_b_HomeEquityDebt(f) == ACQUISITION_DEBT.value + HOME_EQUITY_DEBT.value
  {}

  // Line 30: a separate filer whose spouse itemizes takes line 29, however small it is.
  lemma Theorem_SpouseItemizes(f: Facts)
    requires f.filingStatus == MFS && f.spouseItemizes && f.itemizedAfterTheLimit >= 0
    ensures Clause_SchCA_L30(f) == f.itemizedAfterTheLimit
  {}
}
