/*
 * IRC §§ 72(t), 72(q), 72(v), 4973 and 4974: the additional taxes on early distributions, on excess
 * contributions and on required distributions not taken. Form 5329 Parts I and III to IX, and
 * Schedule 2 line 8. Tax year 2025.
 *
 * Form 5329 is one form for each person, so `Facts` holds one person. Part II (§§ 529(c)(6),
 * 530(d)(4), 529A(c)(3)) is not in this module: the engine reads no Form 1099-Q or 1099-QA.
 */

include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"
include "IRC_062_Adjustments.dfy"

module IRC_072t_4973_RetirementPenalties {
  import opened TaxCore
  import IrsSourceIds
  import IRC_062_Adjustments

  // ---------------------------------------------------------------------------
  // Numbers, each as its own block prints it (checked by checkNumbers.mjs)
  // ---------------------------------------------------------------------------

  // § 72: rates.
  const RATE_t1 := StatuteNumber(10, "an amount equal to 10 percent of the portion of such amount which is includible", IrsSourceIds.USC_s72__t_1)
  const RATE_SIMPLE_t6 := StatuteNumber(25, "substituting “25 percent” for “10 percent”", IrsSourceIds.USC_s72__t_6_cont)
  const RATE_ANNUITY_q1 := StatuteNumber(10, "an amount equal to 10 percent of the portion of such amount which is includible", IrsSourceIds.USC_s72__q_1)
  const RATE_ENDOWMENT_v1 := StatuteNumber(10, "an amount equal to 10 percent of the portion of such amount which is includible", IrsSourceIds.USC_s72__v)

  // § 72(t): the conditions and limits of the exceptions.
  const AGE_t2Av := StatuteNumber(55, "after separation from service after attainment of age 55", IrsSourceIds.USC_s72__t_2_A)
  const AGE_PUBLIC_SAFETY_t10 := StatuteNumber(50, "age 50 or 25 years of service under the plan, whichever is earlier", IrsSourceIds.USC_s72__t_10_A)
  const SERVICE_PUBLIC_SAFETY_t10 := StatuteNumber(25, "age 50 or 25 years of service under the plan, whichever is earlier", IrsSourceIds.USC_s72__t_10_A)
  const ACTIVE_DUTY_DAYS_t2G := StatuteNumber(179, "active duty for a period in excess of 179 days or for an indefinite period", IrsSourceIds.USC_s72__t_2_G_iii)
  const BIRTH_LIMIT_t2H := StatuteNumber(5000, "with respect to any birth or adoption shall not exceed $5,000", IrsSourceIds.USC_s72__t_2_H_ii)
  const EMERGENCY_LIMIT_t2I := StatuteNumber(1000, "shall not exceed the lesser of $1,000", IrsSourceIds.USC_s72__t_2_I_iii)
  const EMERGENCY_BALANCE_KEPT_t2I := StatuteNumber(1000, "(II) $1,000", IrsSourceIds.USC_s72__t_2_I_iii)
  const ABUSE_LIMIT_t2K := StatuteNumber(10000, "(I) $10,000, or", IrsSourceIds.USC_s72__t_2_K_ii)
  const ABUSE_SHARE_t2K := StatuteNumber(50, "50 percent of the present value", IrsSourceIds.USC_s72__t_2_K_ii)
  const ABUSE_INDEXED_AFTER_t2K := StatuteNumber(2024, "beginning in a calendar year after 2024", IrsSourceIds.USC_s72__t_2_K_vii)
  const ABUSE_ROUNDING_t2K := StatuteNumber(100, "nearest multiple of $100", IrsSourceIds.USC_s72__t_2_K_cont)
  const ABUSE_LIMIT_2025 := StatuteNumber(10300, "$10,300 for 2025 or 50% of the present value", IrsSourceIds.CORPUS_irs_pub_590b_2025__age_591_2_rule__b24)
  const FIRST_HOME_LIMIT_t8B := StatuteNumber(10000, "(i) $10,000, over", IrsSourceIds.USC_s72__t_8_B)
  const DISASTER_LIMIT_t11B := StatuteNumber(22000, "with respect to any qualified disaster in all taxable years shall not exceed $22,000", IrsSourceIds.USC_s72__t_11_B)

  // § 4973.
  const EXCESS_RATE_4973a := StatuteNumber(6, "a tax in an amount equal to 6 percent of the amount of the excess contributions", IrsSourceIds.USC_s4973__a_cont)
  const VALUE_CAP_RATE_4973a := StatuteNumber(6, "shall not exceed 6 percent of the value of the account", IrsSourceIds.USC_s4973__a_cont)
  const COVERDELL_LIMIT_4973e := StatuteNumber(2000, "exceeds $2,000 (or, if less, the sum of the maximum amounts", IrsSourceIds.USC_s4973__e)

  // § 219(b): what a person may put in IRAs, which §§ 4973(b) and 408A(c)(2) read.
  const DEDUCTIBLE_AMOUNT_219b5A := StatuteNumber(5000, "The deductible amount is $5,000", IrsSourceIds.USC_s219__b_5_A)
  const DEDUCTIBLE_INDEXED_AFTER_219b5C := StatuteNumber(2008, "beginning in a calendar year after 2008", IrsSourceIds.USC_s219__b_5_C)
  const DEDUCTIBLE_ROUNDING_219b5C := StatuteNumber(500, "next lower multiple of $500", IrsSourceIds.USC_s219__b_5_C)
  const DEDUCTIBLE_AMOUNT_2025 := StatuteNumber(7000, "the smaller of your taxable compensation or $7,000", IrsSourceIds.CORPUS_irs_5329_inst_2025__line_10__b01)
  const CATCH_UP_219b5B := StatuteNumber(1000, "the applicable amount is $1,000", IrsSourceIds.USC_s219__b_5_B)
  const LIMIT_AT_50_2025 := StatuteNumber(8000, "($8,000 if age 50 or older at the end of 2025)", IrsSourceIds.CORPUS_irs_5329_inst_2025__line_10__b01)

  // § 408A(c)(3): the reduction of the Roth IRA limit.
  const ROTH_RANGE_408Ac3 := StatuteNumber(15000, "(ii) $15,000 ($10,000 in the case of a joint return", IrsSourceIds.USC_s408a__c_3_A)
  const ROTH_RANGE_MARRIED_408Ac3 := StatuteNumber(10000, "($10,000 in the case of a joint return or a married individual filing a separate return)", IrsSourceIds.USC_s408a__c_3_A)
  const ROTH_START_JOINT_408Ac3 := StatuteNumber(150000, "a taxpayer filing a joint return, $150,000", IrsSourceIds.USC_s408a__c_3_B)
  const ROTH_START_OTHER_408Ac3 := StatuteNumber(95000, "(other than a married individual filing a separate return), $95,000", IrsSourceIds.USC_s408a__c_3_B)
  const ROTH_INDEXED_AFTER_408Ac3 := StatuteNumber(2006, "beginning in a calendar year after 2006", IrsSourceIds.USC_s408a__c_3_D)
  const ROTH_INDEX_ROUNDING_408Ac3 := StatuteNumber(1000, "nearest multiple of $1,000", IrsSourceIds.USC_s408a__c_3_D)
  const ROTH_START_JOINT_2025 := StatuteNumber(236000, "$236,000 if married filing jointly or qualifying surviving spouse", IrsSourceIds.CORPUS_irs_5329_inst_2025__line_19__b01)
  const ROTH_START_OTHER_2025 := StatuteNumber(150000, "$150,000 if single, head of household, or married filing separately and you didn’t live with your spouse", IrsSourceIds.CORPUS_irs_5329_inst_2025__line_19__b01)
  const REDUCTION_STEP_219g2C := StatuteNumber(10, "not a multiple of $10 shall be rounded to the next lowest $10", IrsSourceIds.USC_s219__g_2)
  const REDUCED_LIMIT_FLOOR_219g2B := StatuteNumber(200, "No dollar limitation shall be reduced below $200", IrsSourceIds.USC_s219__g_2)

  // Pub. 590-A, Worksheet 2-2, line 5: “rounded to at least three places”. The text prints a word, not a digit.
  const ROTH_RATIO_PLACES_AT_LEAST: nat := 1 + 1 + 1
  const DECIMAL_BASE: int := |"0123456789"|

  // § 4973(h): § 529A(b)(2)(B)(i) gives the limit as the § 2503(b) amount. The IRS prints the 2025 figure.
  const ABLE_LIMIT_2025 := StatuteNumber(19000, "may not exceed $19,000 plus", IrsSourceIds.CORPUS_irs_5329_inst_2025__line_50__b01)

  // § 4974.
  const SHORTFALL_RATE_4974a := StatuteNumber(25, "a tax equal to 25 percent of the amount by which such minimum required distribution exceeds", IrsSourceIds.USC_s4974__a)
  const CORRECTED_RATE_4974e := StatuteNumber(10, "substituting “10 percent” for “25 percent”", IrsSourceIds.USC_s4974__e)

  // ---------------------------------------------------------------------------
  // Conflicts between texts. The code reads `.chosen`.
  // ---------------------------------------------------------------------------

  datatype AgeFiftyFiveReading =
    | SeparatedInOrAfterTheYear      // the calendar year in which the person reaches 55
    | ReachedBeforeSeparation        // 55 on the day of the separation

  const ACTIVE_AGE_55_RULE: RuleChoice<AgeFiftyFiveReading> := RuleChoice(
    "72T2A5-YEAR-OF-AGE-55",
    SeparatedInOrAfterTheYear,
    ReachedBeforeSeparation,
    IrsSourceIds.CORPUS_irs_5329_inst_2025__exceptions_to_the_additional_tax_on_early__b01,
    IrsSourceIds.USC_s72__t_2_A,
    "The statute excepts a distribution made “after separation from service after attainment of age 55”. The form's instructions say “in or after the year you reach age 55”. IRS Notice 87-13, Q&A-20, is the source of the form's rule, and Notice 98-49 keeps it in force. The conference report of 1986 reads the statute more strictly: “attained age 55 on or before separation from service”."
  )

  datatype ExceptedIncomeReading =
    | IncomeBeforeBasis              // the excepted dollars cover the taxable part first
    | SameShareOfIncome              // an excepted share of the distribution excepts that share of its income

  const ACTIVE_EXCEPTED_INCOME_RULE: RuleChoice<ExceptedIncomeReading> := RuleChoice(
    "72T2-EXCEPTED-INCOME-BEFORE-BASIS",
    IncomeBeforeBasis,
    SameShareOfIncome,
    IrsSourceIds.CORPUS_irs_pub_970_2025__figuring_the_amount_not__b04,
    IrsSourceIds.USC_s72__t_2_E,
    "Paragraph (1) taxes the part of a distribution that is in income, and paragraph (2)(E) excepts distributions “to the extent such distributions do not exceed” the expenses. The statute does not say whether the excepted dollars are the taxable ones. Pub. 970 does: with a taxable part of $1,000 and expenses of $800, the tax is on $200, “the taxable part of their distribution ($1,000) that is more than their AQEE ($800)”. The other reading gives each excepted dollar the same share of income."
  )

  datatype MissingTinReading =
    | TinIsRequired                  // no exception without the child's TIN
    | StatementThatTheChildDied      // a statement takes the place of the TIN

  const ACTIVE_CHILD_TIN_RULE: RuleChoice<MissingTinReading> := RuleChoice(
    "72T2H-TIN-OF-A-CHILD-WHO-DIED",
    TinIsRequired,
    StatementThatTheChildDied,
    IrsSourceIds.USC_s72__t_2_H_vi,
    IrsSourceIds.CORPUS_irs_5329_inst_2025__exceptions_to_the_additional_tax_on_early__b04,
    "The statute gives no exception “unless the taxpayer includes the name, age, and TIN of such child”. The instructions let a person whose child died before a TIN was obtained write that on the statement. Notice 2020-68, Q&A D-2, repeats the statute and gives no such relief, and no other published source was found."
  )

  datatype PriorExcessReading =
    | AlwaysCarried                  // last year's excess, whatever the tax on it was
    | CarriedOnlyWhenTaxed           // last year's excess only when last year's tax line was above 0

  const ACTIVE_PRIOR_EXCESS_RULE: RuleChoice<PriorExcessReading> := RuleChoice(
    "5329-PRIOR-EXCESS-CARRY",
    AlwaysCarried,
    CarriedOnlyWhenTaxed,
    IrsSourceIds.USC_s4973__b_2,
    IrsSourceIds.CORPUS_irs_5329_inst_2025__line_9__b01,
    "The statute adds “the amount determined under this subsection for the preceding taxable year”, with no condition. The instructions for lines 9, 18, 26, 34 and 42 take last year's excess “only if” last year's tax line was more than zero. The two differ when the accounts were empty at the end of last year."
  )

  datatype EntireBalanceReading =
    | AmountDistributed              // the distributions of the year
    | AtLeastThePriorExcess          // with the whole balance withdrawn, never less than line 18

  const ACTIVE_ENTIRE_BALANCE_RULE: RuleChoice<EntireBalanceReading> := RuleChoice(
    "4973F2A-ROTH-ENTIRE-BALANCE",
    AmountDistributed,
    AtLeastThePriorExcess,
    IrsSourceIds.USC_s4973__f,
    IrsSourceIds.CORPUS_irs_5329_inst_2025__line_20__b01,
    "The statute reduces last year's excess by “the distributions out of the accounts for the taxable year”. The instructions say that a person who withdrew the entire balance does not enter less than last year's excess, also when the account lost value and paid out less."
  )

  datatype RothRoomReading =
    | TraditionalCountedOnce         // the Roth IRA limit less the Roth IRA contributions
    | TraditionalCountedTwice        // the Roth IRA limit less the contributions to every IRA

  const ACTIVE_ROTH_ROOM_RULE: RuleChoice<RothRoomReading> := RuleChoice(
    "4973F2B-TRADITIONAL-IRA-COUNTED-TWICE",
    TraditionalCountedOnce,
    TraditionalCountedTwice,
    IrsSourceIds.CFR_s1_408a_3__qa7,
    IrsSourceIds.USC_s4973__f,
    "The statute takes “the maximum amount allowable as a contribution under sections 408A(c)(2) and (c)(3)”, which § 408A(c)(2)(B) already reduced by the traditional IRA contributions, over “the amount contributed by the individual to all individual retirement plans”, which counts them again. The regulation treats the excess as contributed in a later year “to the extent that the Roth IRA owner does not actually make regular IRA contributions”, so it counts them once. The form does the same."
  )

  datatype SurvivingSpouseReading =
    | AsOnAJointReturn
    | AsAnyOtherTaxpayer

  const ACTIVE_SURVIVING_SPOUSE_RULE: RuleChoice<SurvivingSpouseReading> := RuleChoice(
    "408AC3-SURVIVING-SPOUSE",
    AsOnAJointReturn,
    AsAnyOtherTaxpayer,
    IrsSourceIds.CORPUS_irs_5329_inst_2025__line_19__b01,
    IrsSourceIds.USC_s408a__c_3_B,
    "The statute gives the higher threshold to “a taxpayer filing a joint return” and the lower one to “any other taxpayer”. A surviving spouse files no joint return. The form's instructions print $236,000 for a “qualifying surviving spouse”, and Notice 2024-80 sets that amount for “taxpayers filing as a qualifying widow(er)”."
  )

  datatype WholeMaximumReading =
    | WholeDeductionOfSection219     // the maximum, with the part that a section 501(c)(18) plan uses
    | LimitForTraditionalIras        // what the plan leaves for contributions to IRAs

  const ACTIVE_WHOLE_MAXIMUM_RULE: RuleChoice<WholeMaximumReading> := RuleChoice(
    "408AC2-PLAN-CONTRIBUTIONS",
    WholeDeductionOfSection219,
    LimitForTraditionalIras,
    IrsSourceIds.USC_s408a__c_2 + "; " + IrsSourceIds.USC_s4973__b_2,
    IrsSourceIds.CORPUS_irs_5329_inst_2025__line_19__b01 + "; " + IrsSourceIds.CORPUS_irs_pub_590a_2025__general_limit__b01,
    "Section 408A(c)(2) takes “the maximum amount allowable as a deduction under section 219 with respect to such individual”, and subtracts only the contributions to other individual retirement plans. By section 219(e)(2) that maximum holds the contributions to a section 501(c)(18) plan, and such a plan is not an individual retirement plan. So they do not lower the Roth IRA limit. The regulation figures the limit from the dollar amount and the compensation alone, and so does chapter 2 of Pub. 590-A. Form 5329 line 19 starts from the limit for traditional IRAs, which Pub. 590-A, chapter 1, reduces by the plan contributions. Section 4973(b)(2)(C) has the same words for last year's excess. Section 4973(b)(1)(B) has others, the deduction “for such contributions”, so this year's traditional IRA contributions have what the plan leaves (219B1-PLAN-CONTRIBUTIONS)."
  )

  datatype RothIncomeReading =
    | SameMannerAsSection219         // the income of § 219(g)(3)(A), without the conversions
    | FiledIncomeWithAddBacks        // adjusted gross income as filed, with the deductions added back

  const ACTIVE_ROTH_INCOME_RULE: RuleChoice<RothIncomeReading> := RuleChoice(
    "408AC3-WORKSHEET-2-1",
    SameMannerAsSection219,
    FiledIncomeWithAddBacks,
    IrsSourceIds.USC_s408a__c_3_B + "; " + IrsSourceIds.USC_s219__g_3,
    IrsSourceIds.CORPUS_irs_pub_590a_2025__can_you_contribute_to_a_roth__b06,
    "The statute figures the income “in the same manner as under section 219(g)(3)”, except the income of a conversion. That section applies section 86 to the income without the IRA deduction, so the taxable social security benefits are not those on the return. It also leaves out every deduction of section 219, the one for a section 501(c)(18) plan too. Each contribution of the year is basis then, so the IRA distributions on Form 1040 line 4b, and a conversion among them, are figured again (Pub. 590-B, Worksheet 1-1). Worksheet 2-1 of Pub. 590-A starts from line 11a, with line 4b as filed, and adds back Schedule 1 lines 20 and 21. Its note lets a filer figure the income again for social security, and only when it is over the end of the range. The two differ for a separate filer who lived with the spouse, whose range starts at zero. IRC_062_Adjustments has the one definition."
  )

  datatype RothRatioReading =
    | RoundedDecimal                 // the places that the filer uses, 3 or more
    | ExactRatio

  const ACTIVE_ROTH_RATIO_RULE: RuleChoice<RothRatioReading> := RuleChoice(
    "408AC3-ROTH-RATIO-PLACES",
    RoundedDecimal,
    ExactRatio,
    IrsSourceIds.CORPUS_irs_pub_590a_2025__worksheet_2_2_example_illustrated__b01,
    IrsSourceIds.USC_s408a__c_3_A,
    "The statute reduces the limit by “the same ratio” as the income over the start bears to the range, with no rounding. Worksheet 2-2 of Pub. 590-A enters that ratio “as a decimal (rounded to at least three places)”. The regulations under section 72 round the ratio of that section the same way. The filer picks the number of places, 3 or more; the check then requires the exact rounding to that number."
  )

  datatype TenDollarReading =
    | ReductionRoundedDown           // the reduction goes down to a multiple of $10
    | LimitRoundedUp                 // the reduced limit goes up to a multiple of $10

  const ACTIVE_ROTH_TEN_DOLLAR_RULE: RuleChoice<TenDollarReading> := RuleChoice(
    "408AC3-TEN-DOLLAR-ROUNDING",
    ReductionRoundedDown,
    LimitRoundedUp,
    IrsSourceIds.USC_s408a__c_3_A + "; " + IrsSourceIds.USC_s219__g_2,
    IrsSourceIds.CFR_s1_408a_3__qa3_b + "; " + IrsSourceIds.CORPUS_irs_pub_590a_2025__worksheet_2_2_example_illustrated__b02,
    "Section 408A(c)(3)(A) applies section 219(g)(2)(C) “to any reduction”: an amount of the reduction that is not a multiple of $10 “shall be rounded to the next lowest $10”. The regulation says that “the maximum amount is rounded up to the next higher multiple of $10”, and Worksheet 2-2 rounds the limit after the reduction. The two give one amount when the maximum is a multiple of $10. They differ by less than $10 when the compensation sets the maximum and is not one."
  )

  datatype ArcherExcessReading =
    | NotDeductible                  // every own contribution that is not deductible
    | OverTheLimit                   // the own contributions over the limit

  const ACTIVE_ARCHER_EXCESS_RULE: RuleChoice<ArcherExcessReading> := RuleChoice(
    "4973D1-ARCHER-EMPLOYER-BAR",
    NotDeductible,
    OverTheLimit,
    IrsSourceIds.USC_s4973__d,
    IrsSourceIds.CORPUS_irs_5329_inst_2025__line_39__b01,
    "The statute counts each contribution that is not “allowable as a deduction under section 220”, and § 220(b)(5) allows none when an employer contributed. The Form 5329 instructions for line 39 count only the contributions over the limit. The Form 8853 instructions agree with the statute."
  )

  datatype ArcherLimitReading =
    | MonthlyLimitsOnly              // § 220(b)(1): a share of the health plan's deductible
    | CompensationToo                // the smaller of that and § 220(b)(4), the compensation

  const ACTIVE_ARCHER_LIMIT_RULE: RuleChoice<ArcherLimitReading> := RuleChoice(
    "4973D2-ARCHER-COMPENSATION-CAP",
    MonthlyLimitsOnly,
    CompensationToo,
    IrsSourceIds.USC_s4973__d,
    IrsSourceIds.CORPUS_irs_5329_inst_2025__line_35__b01,
    "The room for last year's excess is “the maximum amount allowable as a deduction under section 220(b)(1)” over the amount contributed, and § 106(b)(1) excludes an employer's contributions up to “the limitation under section 220(b)(1)”. Neither names § 220(b)(4), the cap at the compensation. The form's instructions take “the smaller of line 3 or line 4 of Form 8853”, and line 4 is the compensation."
  )

  datatype WaiverReading =
    | RateOnWhatIsNotWaived          // 25 percent of the shortfall that stays
    | ShortfallOnTheTaxLine          // the shortfall that stays, with no rate

  const ACTIVE_WAIVER_RULE: RuleChoice<WaiverReading> := RuleChoice(
    "4974D-WAIVER-ON-THE-TAX-LINE",
    RateOnWhatIsNotWaived,
    ShortfallOnTheTaxLine,
    IrsSourceIds.USC_s4974__a,
    IrsSourceIds.CORPUS_irs_5329_inst_2025__lines_54a_and_54b__b02,
    "The statute's tax is a percentage of the shortfall, and the Secretary may waive it. The instructions say to subtract the waived amount from the total shortfall “and enter the result on line(s) 54a and/or 54b”, which are tax lines. Read word for word, that enters a shortfall as a tax."
  )

  function ConflictRecordOf<T>(rule: RuleChoice<T>, kind: string, chosen: string, rejected: string, whenScope: string): RuleConflictRecord {
    RuleConflictRecord(rule.id, "IRC_072t_4973_RetirementPenalties", kind, chosen, rejected, rule.chosenSource, rule.rejectedSource, whenScope, rule.reason)
  }

  function ModuleConflictRecords(): seq<RuleConflictRecord> {
    [
      ConflictRecordOf(ACTIVE_AGE_55_RULE, "partial_conflict", "SeparatedInOrAfterTheYear", "ReachedBeforeSeparation",
        "The person leaves the job in the year of the 55th birthday, before the birthday"),
      ConflictRecordOf(ACTIVE_EXCEPTED_INCOME_RULE, "partial_conflict", "IncomeBeforeBasis", "SameShareOfIncome",
        "A distribution with a part that is not taxable, when the exception covers less than the whole"),
      ConflictRecordOf(ACTIVE_CHILD_TIN_RULE, "partial_conflict", "TinIsRequired", "StatementThatTheChildDied",
        "The child died before a TIN was obtained"),
      ConflictRecordOf(ACTIVE_PRIOR_EXCESS_RULE, "partial_conflict", "AlwaysCarried", "CarriedOnlyWhenTaxed",
        "Last year's excess is above 0 and last year's tax on it was 0"),
      ConflictRecordOf(ACTIVE_ENTIRE_BALANCE_RULE, "partial_conflict", "AmountDistributed", "AtLeastThePriorExcess",
        "All Roth IRAs were emptied in the year and paid out less than last year's excess"),
      ConflictRecordOf(ACTIVE_ROTH_ROOM_RULE, "partial_conflict", "TraditionalCountedOnce", "TraditionalCountedTwice",
        "Last year's Roth IRA excess, and contributions to a traditional IRA this year"),
      ConflictRecordOf(ACTIVE_SURVIVING_SPOUSE_RULE, "partial_conflict", "AsOnAJointReturn", "AsAnyOtherTaxpayer",
        "A qualifying surviving spouse with modified AGI over $150,000"),
      ConflictRecordOf(ACTIVE_WHOLE_MAXIMUM_RULE, "partial_conflict", "WholeDeductionOfSection219", "LimitForTraditionalIras",
        "Contributions to a section 501(c)(18) plan, and a Roth IRA contribution or last year's excess"),
      ConflictRecordOf(ACTIVE_ROTH_INCOME_RULE, "partial_conflict", "SameMannerAsSection219", "FiledIncomeWithAddBacks",
        "A separate filer who lived with the spouse, with social security benefits and an IRA deduction, or a section 501(c)(18) plan"),
      ConflictRecordOf(ACTIVE_ROTH_RATIO_RULE, "form_mechanics", "RoundedDecimal", "ExactRatio",
        "The income is inside the range where the Roth IRA limit goes down"),
      ConflictRecordOf(ACTIVE_ROTH_TEN_DOLLAR_RULE, "partial_conflict", "ReductionRoundedDown", "LimitRoundedUp",
        "The income is inside the range, and the compensation is less than the dollar limit and no multiple of $10"),
      ConflictRecordOf(ACTIVE_ARCHER_EXCESS_RULE, "partial_conflict", "NotDeductible", "OverTheLimit",
        "The person and an employer both contributed to an Archer MSA"),
      ConflictRecordOf(ACTIVE_ARCHER_LIMIT_RULE, "partial_conflict", "MonthlyLimitsOnly", "CompensationToo",
        "The compensation from the employer with the health plan is less than the limit of § 220(b)(1)"),
      ConflictRecordOf(ACTIVE_WAIVER_RULE, "partial_conflict", "RateOnWhatIsNotWaived", "ShortfallOnTheTaxLine",
        "The person asks the IRS to waive a part of the tax")
    ]
  }

  // ---------------------------------------------------------------------------
  // Facts: one person
  // ---------------------------------------------------------------------------

  datatype PlanKind =
    | IndividualRetirementPlan                 // an IRA, an IRA annuity, a SEP or a SIMPLE IRA
    | EmployerPlan(definedBenefit: bool)       // § 4974(c)(1) to (3): 401(a), 403(a), 403(b)
    | AnnuityContract                          // § 72(q): not from a retirement plan
    | ModifiedEndowmentContract                // § 72(v)

  datatype Distribution = Distribution(
    plan: PlanKind,
    amount: Dollars,                 // Form 1099-R box 1
    // The part in gross income under § 402, 403, 408(d) or 72(e). A part rolled over is not in it, nor
    // one converted to a Roth IRA (§ 408A(d)(3)(A)(ii): § 72(t) “shall not apply”).
    includible: Dollars,
    simpleInFirstTwoYears: bool      // § 72(t)(6)(A): Form 1099-R code S
  )

  // One exception, with the facts that its own words need. The comment gives the form's number.
  datatype Exception =
    | AgeFiftyNineAndAHalf                                          // (2)(A)(i), 12
    | Death                                                         // (2)(A)(ii), 04
    | Disability                                                    // (2)(A)(iii), 03
    | PeriodicPayments(beganAfterSeparation: bool)                  // (2)(A)(iv), (3)(B), 02
    // (2)(A)(v) and (10), 01. The claim states that the distribution came after the separation.
    | SeparationFromService(ageAtSeparation: int, ageAtEndOfThatYear: int, publicSafetyOrFirefighter: bool, yearsOfService: int)
    | EmployerStockDividends                                        // (2)(A)(vi), 15
    | Levy                                                          // (2)(A)(vii), 10
    | PhasedRetirement                                              // (2)(A)(viii), 17
    | IncomeOnReturnedContribution                                  // (2)(A)(ix), 21
    | MedicalExpenses                                               // (2)(B), 05
    | DomesticRelationsOrder                                        // (2)(C), 06
    | HealthInsuranceWhileUnemployed                                // (2)(D), 07: the claim is the premiums paid
    | HigherEducation                                               // (2)(E) and (7), 08: the claim is the expenses paid
    | FirstHome                                                     // (2)(F) and (8), 09
    | Reservist(daysOfActiveDuty: int, indefinitePeriod: bool)      // (2)(G), 11
    // (2)(H), 19. `child` tells one birth or adoption from another.
    | BirthOrAdoption(child: string, nameAgeAndTinOnReturn: bool, childDiedBeforeTin: bool)
    // (2)(I), 23. `notMadeUp` is what an earlier such distribution of the last 3 years still lacks.
    | EmergencyExpense(vestedBalance: Dollars, notMadeUp: Dollars)
    // (2)(K), 22. `treatedBefore` counts what earlier years took from the same plan.
    | DomesticAbuse(plan: string, vestedBalance: Dollars, treatedBefore: Dollars)
    | TerminalIllness                                               // (2)(L), 20
    // (2)(M) and (11): Form 8915-F, not on Form 5329
    | DisasterRecovery(disaster: string, treatedInEarlierYears: Dollars)
    // (8)(F) and § 402(c)(13): paid out for a home that a disaster kept the person from buying. Only the
    // part paid back leaves the tax.
    | HomeNotBoughtInDisaster
    | AnnuityInvestmentBeforeAugust1982                             // § 72(q)(2)(F), 16
    | WithdrawalFromAutomaticEnrollment                             // § 414(w)(1)(B), 18
    | EligibleDeferredCompensationPlan                              // § 72(t)(9) read with § 4974(c), 13
    | PaymentsElectedByMarch1986                                    // Tax Reform Act of 1986 § 1123(e)(3), 14

  // One exception claimed for a part of one distribution. `amount` counts dollars distributed, the taxable
  // ones first. `repaid` is what the person paid back in time to a plan, of the dollars this claim excepts.
  datatype Claim = Claim(distribution: int, exception: Exception, amount: Dollars, repaid: Dollars)

  // Last year's Form 5329: the excess, and whether the 6 percent tax on it was above 0.
  datatype PriorExcess = PriorExcess(amount: Dollars, wasTaxed: bool)

  datatype Facts = Facts(
    distributions: seq<Distribution>,
    claims: seq<Claim>,
    // § 213(a) amount, itemized or not: module IRC_213_170_MedicalCharity. The engine takes the claim as stated.
    medicalDeduction: Dollars,
    // § 72(t)(8)(B)(ii): prior years only. This year's Form 8606 line 20, a first home paid from a Roth IRA, is a
    // Distribution with its own FirstHome claim: the Form 5329 instructions put it on lines 1 and 2.
    firstHomeTreatedBefore: Dollars,
    domesticAbuseTreatedBefore: Dollars,

    // §§ 219 and 408A: the person's IRA contribution limits
    filingStatus: FilingStatus,
    livedApartAllYear: bool,                 // § 219(g)(4)
    attained50: bool,                        // § 219(b)(5)(B): before the close of the taxable year
    compensation: Dollars,                   // § 219(b)(1)(B) and (f)(1)
    spouseCompensation: Dollars,             // § 219(c): a joint return only
    spouseIraContributions: Dollars,         // § 219(c)(1)(B)(ii)(I) to (III), with the spouse's § 501(c)(18) deduction
    planDeduction: Dollars,                  // § 219(b)(3): the person's § 501(c)(18) deduction, IRC_062_Adjustments
    adjustments: IRC_062_Adjustments.Facts,  // the whole return's: the income of § 219(g)(3)(A)
    // § 408A(d)(3), both spouses: the conversions, and plan rollovers to a Roth IRA on line 5b. The first is their part of
    // line 4b without the IRA deduction (`adjustments.iraDistributionsWithoutTheDeduction`), so that a conversion comes
    // out as it is in that income. The second is the amount on the return: Form 8606 line 18.
    conversionIncome: Dollars,
    conversionIncomeFiled: Dollars,

    // Each contribution counts neither a rollover nor an amount returned in time with its income
    // (§§ 408(d)(4), 220(f)(3), 530(d)(4)(C), 223(f)(3), 529A(b)(2)): it is “an amount not contributed”.
    // Each value is at the close of the year, with the contributions that § 219(f)(3) treats as made then.
    traditionalContributions: Dollars,
    traditionalPrior: PriorExcess,
    traditionalDistributionsInIncome: Dollars,   // § 4973(b)(2)(A)
    traditionalPriorReturned: Dollars,           // § 4973(b)(2)(B)
    traditionalValue: Dollars,
    rothContributions: Dollars,
    rothPrior: PriorExcess,
    rothDistributions: Dollars,                  // § 4973(f)(2)(A)
    rothEntireBalanceWithdrawn: bool,
    rothValue: Dollars,
    coverdellContributions: Dollars,
    coverdellContributorsMaximum: Dollars,       // § 4973(e)(1)(A): what § 530(c) lets the contributors give
    coverdellPrior: PriorExcess,
    coverdellDistributions: Dollars,
    coverdellValue: Dollars,
    // Form 8853 lines, § 220. No module checks them.
    archerMonthlyLimit: Dollars,                 // § 220(b)(1): line 3
    archerCompensation: Dollars,                 // § 220(b)(4): line 4
    archerOwnContributions: Dollars,
    archerEmployerContributions: Dollars,
    archerSpouseHasEmployerContributions: bool,  // § 220(b)(5)(B): the spouse has the same health plan
    archerPrior: PriorExcess,
    archerDistributionsInIncome: Dollars,        // § 220(f)(2)
    archerValue: Dollars,
    // Form 8889 lines 8, 10 and 16, § 223: module IRC_223_HSA
    hsaLimit: Dollars,                           // § 223(b)
    hsaFundingDistribution: Dollars,             // § 223(b)(4)(C)
    hsaOwnContributions: Dollars,
    hsaEmployerContributions: Dollars,
    hsaPrior: PriorExcess,
    hsaDistributionsInIncome: Dollars,           // § 223(f)(2)
    hsaValue: Dollars,
    ableContributions: Dollars,
    ableEmployedAmount: Dollars,                 // § 529A(b)(2)(B)(ii)
    ableValue: Dollars,

    // § 4974, for the plans whose shortfall was paid out in the correction window (§ 4974(e)) and for the others
    requiredCorrected: Dollars,
    distributedCorrected: Dollars,
    waivedCorrected: Dollars,                    // § 4974(d): the part of the shortfall the person asks to waive
    requiredOther: Dollars,
    distributedOther: Dollars,
    waivedOther: Dollars
  )

  predicate ValidException(exception: Exception) {
    match exception
    case SeparationFromService(ageAtSeparation, ageAtEndOfThatYear, _, yearsOfService) =>
      0 <= ageAtSeparation <= ageAtEndOfThatYear && yearsOfService >= 0
    case Reservist(daysOfActiveDuty, _) => daysOfActiveDuty >= 0
    case EmergencyExpense(vestedBalance, notMadeUp) => vestedBalance >= 0 && notMadeUp >= 0
    case DomesticAbuse(_, vestedBalance, treatedBefore) => vestedBalance >= 0 && treatedBefore >= 0
    case DisasterRecovery(_, treatedInEarlierYears) => treatedInEarlierYears >= 0
    case _ => true
  }

  // Whether the facts can be true. No amount is below 0, and each claim names a distribution of the list. Two kinds
  // of amounts can be below 0 on a real return: the adjusted gross income, and the compensation (wages less the
  // deferred pay in them).
  predicate ValidFacts(f: Facts) {
    && (forall i :: 0 <= i < |f.distributions| ==> f.distributions[i].amount >= 0 && f.distributions[i].includible >= 0)
    && (forall i :: 0 <= i < |f.claims| ==>
          && 0 <= f.claims[i].distribution < |f.distributions|
          && f.claims[i].amount >= 0 && f.claims[i].repaid >= 0 && ValidException(f.claims[i].exception))
    && f.medicalDeduction >= 0 && f.firstHomeTreatedBefore >= 0 && f.domesticAbuseTreatedBefore >= 0
    && f.spouseIraContributions >= 0 && f.planDeduction >= 0
    && IRC_062_Adjustments.ValidFacts(f.adjustments) && f.conversionIncome >= 0 && f.conversionIncomeFiled >= 0
    && f.adjustments.filingStatus == f.filingStatus && f.adjustments.livedApartAllYear == f.livedApartAllYear
    && f.traditionalContributions >= 0 && f.traditionalPrior.amount >= 0 && f.traditionalDistributionsInIncome >= 0
    && f.traditionalPriorReturned >= 0 && f.traditionalValue >= 0
    && f.rothContributions >= 0 && f.rothPrior.amount >= 0 && f.rothDistributions >= 0 && f.rothValue >= 0
    && f.coverdellContributions >= 0 && f.coverdellContributorsMaximum >= 0 && f.coverdellPrior.amount >= 0
    && f.coverdellDistributions >= 0 && f.coverdellValue >= 0
    && f.archerMonthlyLimit >= 0 && f.archerCompensation >= 0 && f.archerOwnContributions >= 0
    && f.archerEmployerContributions >= 0 && f.archerPrior.amount >= 0 && f.archerDistributionsInIncome >= 0
    && f.archerValue >= 0
    && f.hsaLimit >= 0 && f.hsaFundingDistribution >= 0 && f.hsaOwnContributions >= 0
    && f.hsaEmployerContributions >= 0 && f.hsaPrior.amount >= 0 && f.hsaDistributionsInIncome >= 0 && f.hsaValue >= 0
    && f.ableContributions >= 0 && f.ableEmployedAmount >= 0 && f.ableValue >= 0
    && f.requiredCorrected >= 0 && f.distributedCorrected >= 0 && f.waivedCorrected >= 0
    && f.requiredOther >= 0 && f.distributedOther >= 0 && f.waivedOther >= 0
  }

  // The lines of one excess-contribution part, in the order of the form (line 12 is in Part III only).
  datatype ExcessLines = ExcessLines(
    prior: Dollars,                  // 9, 18, 26, 34, 42
    room: Dollars,                   // 10, 19, 27, 35, 43
    distributions: Dollars,          // 11, 20, 28, 36, 44
    returned: Dollars,               // 12
    absorbed: Dollars,               // 13, 21, 29, 37, 45
    priorRemaining: Dollars,         // 14, 22, 30, 38, 46
    current: Dollars,                // 15, 23, 31, 39, 47, 50
    total: Dollars,                  // 16, 24, 32, 40, 48
    tax: Dollars                     // 17, 25, 33, 41, 49, 51
  )

  datatype ReturnSnapshot = ReturnSnapshot(
    line1: Dollars,
    line2: Dollars,
    line3: Dollars,
    line4: Dollars,
    traditional: ExcessLines,        // lines 9 to 17
    roth: ExcessLines,               // lines 18 to 25
    coverdell: ExcessLines,          // lines 26 to 33
    archer: ExcessLines,             // lines 34 to 41
    hsa: ExcessLines,                // lines 42 to 49
    line50: Dollars,
    line51: Dollars,
    line52a: Dollars,
    line52b: Dollars,
    line53a: Dollars,
    line53b: Dollars,
    line54a: Dollars,
    line54b: Dollars,
    line55: Dollars
  )

  // ---------------------------------------------------------------------------
  // § 72(t), (q) and (v): which exception covers which distribution
  // ---------------------------------------------------------------------------

  // Which exceptions reach a distribution from this kind of plan. § 72(t)(3)(A): the exceptions for age 55
  // and for a domestic relations order “shall not apply to distributions from an individual retirement
  // plan”. Paragraphs (2)(D), (E) and (F) reach only a distribution “from an individual retirement plan”.
  // § 72(q)(2) and (v)(2) are the whole lists for an annuity and for a modified endowment contract.
  predicate Clause_72t_3_ReachesPlan(exception: Exception, plan: PlanKind) {
    match plan
    case AnnuityContract =>
      exception.AgeFiftyNineAndAHalf? || exception.Death? || exception.Disability?
      || exception.PeriodicPayments? || exception.AnnuityInvestmentBeforeAugust1982?
    case ModifiedEndowmentContract =>
      exception.AgeFiftyNineAndAHalf? || exception.Disability? || exception.PeriodicPayments?
    case IndividualRetirementPlan =>
      !(exception.SeparationFromService? || exception.DomesticRelationsOrder? || exception.EmployerStockDividends?
        || exception.PhasedRetirement? || exception.EligibleDeferredCompensationPlan?
        || exception.PaymentsElectedByMarch1986? || exception.AnnuityInvestmentBeforeAugust1982?)
    case EmployerPlan(definedBenefit) =>
      !(exception.HealthInsuranceWhileUnemployed? || exception.HigherEducation? || exception.FirstHome?
        || exception.IncomeOnReturnedContribution? || exception.AnnuityInvestmentBeforeAugust1982?)
      // (2)(H)(vi)(I), (I)(iv) and (K)(vi)(I): a plan “other than a defined benefit plan”.
      // (2)(G)(iii)(I): an IRA, or elective deferrals, which a defined benefit plan does not take.
      && (definedBenefit ==>
            !(exception.Reservist? || exception.BirthOrAdoption? || exception.EmergencyExpense? || exception.DomesticAbuse?))
  }

  // § 72(t)(2)(A)(v), with (10)(A): “applied by substituting ‘age 50 or 25 years of service under the
  // plan, whichever is earlier’ for ‘age 55’”.
  predicate Clause_72t_2_A_v_SeparationQualifies(exception: Exception, reading: AgeFiftyFiveReading)
    requires exception.SeparationFromService?
  {
    var age := match reading
      case SeparatedInOrAfterTheYear => exception.ageAtEndOfThatYear
      case ReachedBeforeSeparation => exception.ageAtSeparation;
    if exception.publicSafetyOrFirefighter then
      age >= AGE_PUBLIC_SAFETY_t10.value || exception.yearsOfService >= SERVICE_PUBLIC_SAFETY_t10.value
    else
      age >= AGE_t2Av.value
  }

  // § 72(t)(2)(G)(iii)(II): “for a period in excess of 179 days or for an indefinite period”.
  predicate Clause_72t_2_G_ReservistQualifies(exception: Exception)
    requires exception.Reservist?
  {
    exception.indefinitePeriod || exception.daysOfActiveDuty > ACTIVE_DUTY_DAYS_t2G.value
  }

  // § 72(t)(2)(H)(vi)(III): not a qualified distribution “unless the taxpayer includes the name, age, and
  // TIN of such child or eligible adoptee”.
  predicate Clause_72t_2_H_vi_ChildIdentified(exception: Exception)
    requires exception.BirthOrAdoption?
  {
    match ACTIVE_CHILD_TIN_RULE.chosen
    case TinIsRequired => exception.nameAgeAndTinOnReturn
    case StatementThatTheChildDied => exception.nameAgeAndTinOnReturn || exception.childDiedBeforeTin
  }

  // § 72(t)(3)(B): from an employer's plan, the periodic payments must begin after the separation.
  predicate Clause_72t_3_B_PeriodicPaymentsQualify(exception: Exception, plan: PlanKind)
    requires exception.PeriodicPayments?
  {
    plan.EmployerPlan? ==> exception.beganAfterSeparation
  }

  predicate ConditionsMet(exception: Exception, plan: PlanKind) {
    match exception
    case PeriodicPayments(_) => Clause_72t_3_B_PeriodicPaymentsQualify(exception, plan)
    case SeparationFromService(_, _, _, _) => Clause_72t_2_A_v_SeparationQualifies(exception, ACTIVE_AGE_55_RULE.chosen)
    case Reservist(_, _) => Clause_72t_2_G_ReservistQualifies(exception)
    case BirthOrAdoption(_, _, _) => Clause_72t_2_H_vi_ChildIdentified(exception)
    case _ => true
  }

  // § 72(t)(2)(I)(iii): “the lesser of $1,000 or” the vested benefit over $1,000. Clause (vii): nothing
  // while an earlier emergency distribution from the plan is neither repaid nor made up by contributions.
  function Clause_72t_2_I_EmergencyLimit(vestedBalance: Dollars, notMadeUp: Dollars): Dollars {
    if notMadeUp > 0 then 0
    else Min(EMERGENCY_LIMIT_t2I.value, Pos(vestedBalance - EMERGENCY_BALANCE_KEPT_t2I.value))
  }

  // § 72(t)(2)(K)(ii)(II): half of the vested benefit under the plan.
  function Clause_72t_2_K_ii_HalfOfBenefit(vestedBalance: Dollars): Dollars {
    RoundRatio(Pos(vestedBalance) * ABUSE_SHARE_t2K.value, PERCENT)
  }

  // § 72(t)(2)(K)(ii)(I) and (vii): $10,000, increased “in the case of a taxable year beginning in a
  // calendar year after 2024”.
  function Clause_72t_2_K_vii_DollarLimit(taxYear: int): Dollars {
    if taxYear > ABUSE_INDEXED_AFTER_t2K.value then ABUSE_LIMIT_2025.value else ABUSE_LIMIT_t2K.value
  }

  // § 72(t)(2)(H)(v), (I)(vi), (K)(v), (L)(iv), (8)(F) and (11)(C): “to the extent of the amount of the
  // contribution”, such a distribution counts as rolled over in time. It is then not in income.
  function Clause_72t_2_H_v_PaidBack(c: Claim, excepted: Dollars): Dollars {
    var mayBePaidBack := c.exception.BirthOrAdoption? || c.exception.EmergencyExpense? || c.exception.DomesticAbuse?
      || c.exception.TerminalIllness? || c.exception.DisasterRecovery? || c.exception.HomeNotBoughtInDisaster?;
    if mayBePaidBack then Min(Pos(c.repaid), excepted) else 0
  }

  // What a claim can except on its own, before the limits that several claims share.
  function ClaimAlone(f: Facts, c: Claim): Dollars {
    if !(0 <= c.distribution < |f.distributions|) then 0 else
    var plan := f.distributions[c.distribution].plan;
    if !Clause_72t_3_ReachesPlan(c.exception, plan) || !ConditionsMet(c.exception, plan) then 0 else
    match c.exception
    case EmergencyExpense(vested, notMadeUp) => Min(Pos(c.amount), Clause_72t_2_I_EmergencyLimit(vested, notMadeUp))
    case HomeNotBoughtInDisaster => Min(Pos(c.amount), Pos(c.repaid))
    case _ => Pos(c.amount)
  }

  // § 72(t)(2)(I)(ii): “Not more than 1 distribution per calendar year”. With more than one claimed, the
  // one that excepts the most counts; the first, when two except the same.
  predicate Clause_72t_2_I_ii_IsTheOneOfTheYear(f: Facts, i: int)
    requires 0 <= i < |f.claims|
  {
    forall j | 0 <= j < |f.claims| && j != i && f.claims[j].exception.EmergencyExpense? ::
      if j < i then ClaimAlone(f, f.claims[j]) < ClaimAlone(f, f.claims[i])
      else ClaimAlone(f, f.claims[j]) <= ClaimAlone(f, f.claims[i])
  }

  // A limit on an aggregate amount. The claims with the same key count under it together.
  datatype LimitKey =
    | MedicalLimit
    | FirstHomeLimit
    | BirthLimit(child: string)
    | AbuseDollarLimit
    | AbusePlanLimit(plan: string)
    | DisasterLimit(disaster: string)

  datatype Limit = Limit(key: LimitKey, amount: Dollars)

  // § 72(t)(2)(B): “to the extent such distributions do not exceed the amount allowable as a deduction
  // under section 213”.
  function Clause_72t_2_B_MedicalLimit(f: Facts): Dollars {
    Pos(f.medicalDeduction)
  }

  // § 72(t)(8)(B): $10,000 over “the aggregate amounts treated as qualified first-time homebuyer
  // distributions with respect to such individual for all prior taxable years”.
  function Clause_72t_8_B_FirstHomeLimit(f: Facts): Dollars {
    Pos(FIRST_HOME_LIMIT_t8B.value - Pos(f.firstHomeTreatedBefore))
  }

  // § 72(t)(11)(B)(i): $22,000 for each disaster “in all taxable years”.
  function Clause_72t_11_B_DisasterLimit(treatedInEarlierYears: Dollars): Dollars {
    Pos(DISASTER_LIMIT_t11B.value - Pos(treatedInEarlierYears))
  }

  // § 72(t)(2)(K)(ii): “The aggregate amount which may be treated as an eligible distribution to a
  // domestic abuse victim by any individual shall not exceed an amount equal to the lesser of” the dollar
  // limit and half of the benefit under the plan. All draws count together, and those of earlier years.
  function Clause_72t_2_K_ii_Limits(f: Facts, exception: Exception): seq<Limit>
    requires exception.DomesticAbuse?
  {
    [
      Limit(AbuseDollarLimit, Pos(Clause_72t_2_K_vii_DollarLimit(TAX_YEAR) - Pos(f.domesticAbuseTreatedBefore))),
      Limit(AbusePlanLimit(exception.plan),
        Pos(Clause_72t_2_K_ii_HalfOfBenefit(exception.vestedBalance) - Pos(exception.treatedBefore)))
    ]
  }

  function LimitsOf(f: Facts, exception: Exception): seq<Limit> {
    match exception
    case MedicalExpenses => [Limit(MedicalLimit, Clause_72t_2_B_MedicalLimit(f))]
    case FirstHome => [Limit(FirstHomeLimit, Clause_72t_8_B_FirstHomeLimit(f))]
    // (2)(H)(ii): “with respect to any birth or adoption”: one limit for each child.
    case BirthOrAdoption(child, _, _) => [Limit(BirthLimit(child), BIRTH_LIMIT_t2H.value)]
    case DomesticAbuse(_, _, _) => Clause_72t_2_K_ii_Limits(f, exception)
    case DisasterRecovery(disaster, earlier) => [Limit(DisasterLimit(disaster), Clause_72t_11_B_DisasterLimit(earlier))]
    case _ => []
  }

  predicate CountsUnder(f: Facts, exception: Exception, key: LimitKey) {
    exists limit | limit in LimitsOf(f, exception) :: limit.key == key
  }

  // § 72(t)(2)(B), (E) and (F): medical expenses take no dollar “described in subparagraph (A), (C), or
  // (D)”, education takes none that those or medical expenses except, and a first home takes none that any
  // of these except. So the claims count in this order, whatever order the person states them in. The law
  // gives no place to the exceptions of (G) to (N): they count first here.
  datatype Turn = OtherExceptions | MedicalTurn | EducationTurn | FirstHomeTurn

  function Clause_72t_2_F_TurnOf(exception: Exception): Turn {
    match exception
    case MedicalExpenses => MedicalTurn
    case HigherEducation => EducationTurn
    case FirstHome => FirstHomeTurn
    case _ => OtherExceptions
  }

  function ClaimsOfTurn(claims: seq<Claim>, turn: Turn): seq<Claim> {
    if |claims| == 0 then []
    else (if Clause_72t_2_F_TurnOf(claims[0].exception) == turn then [claims[0]] else []) + ClaimsOfTurn(claims[1..], turn)
  }

  function Clause_72t_2_F_InOrder(claims: seq<Claim>): seq<Claim> {
    ClaimsOfTurn(claims, OtherExceptions) + ClaimsOfTurn(claims, MedicalTurn)
    + ClaimsOfTurn(claims, EducationTurn) + ClaimsOfTurn(claims, FirstHomeTurn)
  }

  // The dollars that the first claims except on distribution `d`.
  function ExceptedOn(f: Facts, excepted: seq<Dollars>, d: int): Dollars
    requires |excepted| <= |f.claims|
  {
    if |excepted| == 0 then 0 else
    var last := |excepted| - 1;
    ExceptedOn(f, excepted[..last], d) + (if f.claims[last].distribution == d then excepted[last] else 0)
  }

  // The dollars that the first claims except under one limit.
  function ExceptedUnder(f: Facts, excepted: seq<Dollars>, key: LimitKey): Dollars
    requires |excepted| <= |f.claims|
  {
    if |excepted| == 0 then 0 else
    var last := |excepted| - 1;
    ExceptedUnder(f, excepted[..last], key)
    + (if CountsUnder(f, f.claims[last].exception, key) then excepted[last] else 0)
  }

  function AmountOf(f: Facts, d: int): Dollars {
    if 0 <= d < |f.distributions| then Pos(f.distributions[d].amount) else 0
  }

  function WithinLimits(f: Facts, before: seq<Dollars>, amount: Dollars, limits: seq<Limit>): Dollars
    requires |before| <= |f.claims|
  {
    if |limits| == 0 then amount
    else Min(Pos(limits[0].amount - ExceptedUnder(f, before, limits[0].key)), WithinLimits(f, before, amount, limits[1..]))
  }

  // What claim `|before|` excepts: no dollar twice, and no more than its limits leave. The law does not say
  // which distribution a limit covers first; the claims of one exception count in the order stated.
  function Clause_72t_2_ExceptedByNextClaim(f: Facts, before: seq<Dollars>): Dollars
    requires |before| < |f.claims|
  {
    var c := f.claims[|before|];
    var alone := if c.exception.EmergencyExpense? && !Clause_72t_2_I_ii_IsTheOneOfTheYear(f, |before|) then 0 else ClaimAlone(f, c);
    var ofThisDistribution := Min(alone, Pos(AmountOf(f, c.distribution) - ExceptedOn(f, before, c.distribution)));
    WithinLimits(f, before, ofThisDistribution, LimitsOf(f, c.exception))
  }

  function ExceptedAmounts(f: Facts, n: int): seq<Dollars>
    requires 0 <= n <= |f.claims|
    ensures |ExceptedAmounts(f, n)| == n
  {
    if n == 0 then [] else
    var before := ExceptedAmounts(f, n - 1);
    before + [Clause_72t_2_ExceptedByNextClaim(f, before)]
  }

  // The excepted dollars that the form leaves off line 1: a qualified disaster recovery distribution, and an
  // amount paid back, which is not in income.
  function Clause_72t_2_M_OffLine1(f: Facts): seq<Dollars>
    ensures |Clause_72t_2_M_OffLine1(f)| == |f.claims|
  {
    var all := ExceptedAmounts(f, |f.claims|);
    seq(|f.claims|, i requires 0 <= i < |f.claims| =>
      if f.claims[i].exception.DisasterRecovery? then all[i] else Clause_72t_2_H_v_PaidBack(f.claims[i], all[i]))
  }

  // The income that `part` of a distribution holds. § 72(t)(1) taxes only “the portion of such amount which
  // is includible in gross income”.
  function Clause_72t_1_IncomeExcepted(income: Dollars, part: Dollars, whole: Dollars, reading: ExceptedIncomeReading): Dollars {
    match reading
    case IncomeBeforeBasis => Min(Pos(income), Pos(part))
    case SameShareOfIncome =>
      if part <= 0 then 0 else if part >= whole then Pos(income) else RoundRatio(Pos(income) * part, whole)
  }

  // The income of distribution `d` that the excepted dollars do not cover.
  function IncomeLeft(f: Facts, excepted: seq<Dollars>, d: int): Dollars
    requires 0 <= d < |f.distributions| && |excepted| <= |f.claims|
  {
    var income := Pos(f.distributions[d].includible);
    income - Clause_72t_1_IncomeExcepted(income, ExceptedOn(f, excepted, d), AmountOf(f, d), ACTIVE_EXCEPTED_INCOME_RULE.chosen)
  }

  // Form 5329 line 1 for the first `n` distributions.
  function Clause_72t_1_Line1(f: Facts, n: int): Dollars
    requires 0 <= n <= |f.distributions|
  {
    if n == 0 then 0 else Clause_72t_1_Line1(f, n - 1) + IncomeLeft(f, Clause_72t_2_M_OffLine1(f), n - 1)
  }

  function Clause_72t_2_IncomeTaxed(f: Facts, d: int): Dollars
    requires 0 <= d < |f.distributions|
  {
    IncomeLeft(f, ExceptedAmounts(f, |f.claims|), d)
  }

  function Clause_72t_2_Line3(f: Facts, n: int): Dollars
    requires 0 <= n <= |f.distributions|
  {
    if n == 0 then 0 else Clause_72t_2_Line3(f, n - 1) + Clause_72t_2_IncomeTaxed(f, n - 1)
  }

  // § 72(t)(6)(A): “paragraph (1) shall be applied by substituting ‘25 percent’ for ‘10 percent’”.
  function Clause_72t_6_Rate(distribution: Distribution): int {
    match distribution.plan
    case AnnuityContract => RATE_ANNUITY_q1.value
    case ModifiedEndowmentContract => RATE_ENDOWMENT_v1.value
    case _ => if distribution.simpleInFirstTwoYears then RATE_SIMPLE_t6.value else RATE_t1.value
  }

  // The tax in hundredths of a dollar: line 4 rounds once, on the total.
  function Clause_72t_1_TaxInCents(f: Facts, n: int): Cents
    requires 0 <= n <= |f.distributions|
  {
    if n == 0 then 0 else
    Clause_72t_1_TaxInCents(f, n - 1) + Clause_72t_6_Rate(f.distributions[n - 1]) * Clause_72t_2_IncomeTaxed(f, n - 1)
  }

  function Clause_72t_1_Line4(f: Facts): Dollars {
    RoundRatio(Clause_72t_1_TaxInCents(f, |f.distributions|), PERCENT)
  }

  // ---------------------------------------------------------------------------
  // §§ 219(b), (c) and 408A(c): the most a person may contribute
  // ---------------------------------------------------------------------------

  // § 219(b)(5)(A) to (C): $5,000, indexed after 2008; $1,000 more from age 50.
  function Clause_219_b_5_DeductibleAmount(taxYear: int, attained50: bool): Dollars {
    (if taxYear > DEDUCTIBLE_INDEXED_AFTER_219b5C.value then DEDUCTIBLE_AMOUNT_2025.value else DEDUCTIBLE_AMOUNT_219b5A.value)
    + (if attained50 then CATCH_UP_219b5B.value else 0)
  }

  // § 219(c): on a joint return, the spouse with the lower compensation also counts the other's, less the
  // other's own IRA contributions.
  function Clause_219_c_Compensation(f: Facts): Dollars {
    if f.filingStatus == MFJ && f.compensation < f.spouseCompensation
    then Pos(f.compensation) + Pos(f.spouseCompensation - Pos(f.spouseIraContributions))
    else Pos(f.compensation)
  }

  // § 219(b)(1): the lesser of the deductible amount and the compensation. § 4973(b) reads it “without
  // regard to section 219(g)”, the reduction for a person with a plan at work.
  function Clause_219_b_1_Maximum(f: Facts): Dollars {
    Min(Clause_219_b_5_DeductibleAmount(TAX_YEAR, f.attained50), Clause_219_c_Compensation(f))
  }

  // § 4973(b)(1)(B): the deduction “for such contributions”. Contributions to a § 501(c)(18) plan are deducted under
  // § 219(a) too, and use up a part of the maximum: 219B1-PLAN-CONTRIBUTIONS, the choice of IRC_062_Adjustments.
  function Clause_4973_b_1_B_ForIras(f: Facts): Dollars {
    Pos(Clause_219_b_1_Maximum(f) - Pos(f.planDeduction))
  }

  // §§ 408A(c)(2)(A) and 4973(b)(2)(C): “the maximum amount allowable as a deduction under section 219”.
  function Clause_408A_c_2_A_Maximum(f: Facts): Dollars {
    match ACTIVE_WHOLE_MAXIMUM_RULE.chosen
    case WholeDeductionOfSection219 => Clause_219_b_1_Maximum(f)
    case LimitForTraditionalIras => Clause_4973_b_1_B_ForIras(f)
  }

  // § 408A(c)(3)(B)(ii) and (D): where the reduction of the Roth IRA limit starts.
  function Clause_408A_c_3_B_Start(taxYear: int, joint: bool): Dollars {
    if taxYear > ROTH_INDEXED_AFTER_408Ac3.value then
      if joint then ROTH_START_JOINT_2025.value else ROTH_START_OTHER_2025.value
    else
      if joint then ROTH_START_JOINT_408Ac3.value else ROTH_START_OTHER_408Ac3.value
  }

  // 10, 100, 1,000 for one, two, three places.
  function DecimalScale(places: nat): int
    ensures DecimalScale(places) > 0
  {
    if places == 0 then 1 else DECIMAL_BASE * DecimalScale(places - 1)
  }

  datatype Ratio = Ratio(part: int, whole: int)

  predicate IsFromZeroToOne(ratio: Ratio) {
    0 <= ratio.part <= ratio.whole && ratio.whole > 0
  }

  // The income over the start, as a part of the range. The worksheet rounds it to a decimal, 1 at most.
  function Clause_408A_c_3_A_Ratio(over: Dollars, range: Dollars, places: nat, reading: RothRatioReading): Ratio
    requires 0 <= over < range
    ensures IsFromZeroToOne(Clause_408A_c_3_A_Ratio(over, range, places, reading))
  {
    match reading
    case ExactRatio => Ratio(over, range)
    case RoundedDecimal =>
      var scale := DecimalScale(places);
      assert over * scale >= 0;
      RoundRatioNonNeg(over * scale, range);
      Ratio(Min(scale, RoundRatio(over * scale, range)), scale)
  }

  // The maximum less its reduction, with the $10 of § 219(g)(2)(C).
  function Clause_219_g_2_C_Reduced(maximum: Dollars, ratio: Ratio, reading: TenDollarReading): Dollars
    requires maximum >= 0 && IsFromZeroToOne(ratio)
  {
    var step := REDUCTION_STEP_219g2C.value;
    assert maximum * (ratio.whole - ratio.part) >= 0;
    match reading
    case ReductionRoundedDown => maximum - FloorDiv(maximum * ratio.part, ratio.whole * step) * step
    case LimitRoundedUp => CeilDiv(maximum * (ratio.whole - ratio.part), ratio.whole * step) * step
  }

  // § 408A(c)(3)(A): the maximum “reduced (but not below zero) by the amount which bears the same ratio to
  // such amount as” the income over the start bears to the range. § 219(g)(2)(B): no limit is “reduced below
  // $200” until it is 0. A maximum under $200 is not lifted to $200.
  function Clause_408A_c_3_A_ReducedLimit(
    maximum: Dollars, income: Dollars, start: Dollars, range: Dollars, places: nat, reading: RothRatioReading, rounding: TenDollarReading
  ): Dollars
    requires range > 0
  {
    if income - start >= range then 0
    else if income <= start then Pos(maximum)
    else
      var ratio := Clause_408A_c_3_A_Ratio(income - start, range, places, reading);
      Max(Min(Pos(maximum), REDUCED_LIMIT_FLOOR_219g2B.value), Clause_219_g_2_C_Reduced(Pos(maximum), ratio, rounding))
  }

  // § 408A(c)(3)(B)(i): adjusted gross income “in the same manner as under section 219(g)(3), except that any
  // amount included in gross income under subsection (d)(3) shall not be taken into account”. So the conversion
  // is out before § 86 applies too.
  function Clause_408A_c_3_B_i_Income(f: Facts): Dollars {
    var a := f.adjustments;
    match ACTIVE_ROTH_INCOME_RULE.chosen
    case SameMannerAsSection219 =>
      IRC_062_Adjustments.Clause_219_g_3_A_Income(a.(totalIncome := a.totalIncome - f.conversionIncome))
    case FiledIncomeWithAddBacks =>
      a.totalIncome - f.conversionIncomeFiled - a.otherAdjustments - IRC_062_Adjustments.Line11(a) - IRC_062_Adjustments.Line24f(a)
      + a.savingsBondInterestExcluded + a.adoptionBenefitsExcluded + IRC_062_Adjustments.WithoutSection911(a)
  }

  function Clause_408A_c_3_LimitForIncome(f: Facts, places: nat): Dollars {
    var maximum := Clause_408A_c_2_A_Maximum(f);
    var income := Clause_408A_c_3_B_i_Income(f);
    var joint := match ACTIVE_SURVIVING_SPOUSE_RULE.chosen
      case AsOnAJointReturn => f.filingStatus == MFJ || f.filingStatus == QSS
      case AsAnyOtherTaxpayer => f.filingStatus == MFJ;
    // (3)(C), with § 219(g)(4): a separate filer who lived apart all year is “not … married”.
    if f.filingStatus == MFS && !f.livedApartAllYear then
      Clause_408A_c_3_A_ReducedLimit(maximum, income, 0, ROTH_RANGE_MARRIED_408Ac3.value, places, ACTIVE_ROTH_RATIO_RULE.chosen, ACTIVE_ROTH_TEN_DOLLAR_RULE.chosen)
    else if joint then
      Clause_408A_c_3_A_ReducedLimit(maximum, income, Clause_408A_c_3_B_Start(TAX_YEAR, true), ROTH_RANGE_MARRIED_408Ac3.value, places, ACTIVE_ROTH_RATIO_RULE.chosen, ACTIVE_ROTH_TEN_DOLLAR_RULE.chosen)
    else
      Clause_408A_c_3_A_ReducedLimit(maximum, income, Clause_408A_c_3_B_Start(TAX_YEAR, false), ROTH_RANGE_408Ac3.value, places, ACTIVE_ROTH_RATIO_RULE.chosen, ACTIVE_ROTH_TEN_DOLLAR_RULE.chosen)
  }

  // § 408A(c)(2): the maximum less the contributions to other IRAs, and not over the limit of (c)(3).
  function Clause_408A_c_2_RothLimit(f: Facts, places: nat): Dollars {
    Min(
      Pos(Clause_408A_c_2_A_Maximum(f) - Pos(f.traditionalContributions)),
      Clause_408A_c_3_LimitForIncome(f, places)
    )
  }

  // ---------------------------------------------------------------------------
  // § 4973: the excess, and the 6 percent tax
  // ---------------------------------------------------------------------------

  function Clause_4973_b_2_PriorExcess(prior: PriorExcess, reading: PriorExcessReading): Dollars {
    match reading
    case AlwaysCarried => Pos(prior.amount)
    case CarriedOnlyWhenTaxed => if prior.wasTaxed then Pos(prior.amount) else 0
  }

  // § 4973(a): 6 percent of the excess, and not over 6 percent of the value at the close of the year.
  function Clause_4973_a_Tax(excess: Dollars, value: Dollars): Dollars {
    Min(
      RoundRatio(EXCESS_RATE_4973a.value * Pos(excess), PERCENT),
      RoundRatio(VALUE_CAP_RATE_4973a.value * Pos(value), PERCENT)
    )
  }

  // § 4973(b), (d), (e), (f) and (g) have one form: the excess of this year, plus last year's excess reduced
  // by the distributions and by the room under this year's limit. The form skips the lines of the
  // reduction when there is no excess from last year (“If zero, go to line 15”).
  function Clause_4973_b_Lines(
    prior: Dollars, room: Dollars, distributions: Dollars, returned: Dollars, current: Dollars, value: Dollars
  ): ExcessLines {
    var applies := prior > 0;
    var roomUsed := if applies then Pos(room) else 0;
    var distributionsUsed := if applies then Pos(distributions) else 0;
    var returnedUsed := if applies then Pos(returned) else 0;
    var absorbed := roomUsed + distributionsUsed + returnedUsed;
    var remaining := Pos(prior - absorbed);
    var total := remaining + Pos(current);
    ExcessLines(prior, roomUsed, distributionsUsed, returnedUsed, absorbed, remaining, Pos(current), total, Clause_4973_a_Tax(total, value))
  }

  // Part III. § 4973(b)(1): contributed over the maximum. (b)(2)(C): the maximum over the amount contributed
  // to every IRA, “including the amount contributed to a Roth IRA”.
  function Clause_4973_b_Traditional(f: Facts): ExcessLines {
    Clause_4973_b_Lines(
      Clause_4973_b_2_PriorExcess(f.traditionalPrior, ACTIVE_PRIOR_EXCESS_RULE.chosen),
      Clause_408A_c_2_A_Maximum(f) - Pos(f.traditionalContributions) - Pos(f.rothContributions),
      f.traditionalDistributionsInIncome,
      f.traditionalPriorReturned,
      Pos(f.traditionalContributions) - Clause_4973_b_1_B_ForIras(f),
      f.traditionalValue
    )
  }

  // § 4973(f)(2)(B): the room under the Roth IRA limit.
  function Clause_4973_f_2_B_Room(f: Facts, places: nat, reading: RothRoomReading): Dollars {
    match reading
    case TraditionalCountedOnce => Clause_408A_c_2_RothLimit(f, places) - Pos(f.rothContributions)
    case TraditionalCountedTwice =>
      Clause_408A_c_2_RothLimit(f, places) - Pos(f.rothContributions) - Pos(f.traditionalContributions)
  }

  // § 4973(f)(2)(A): “the distributions out of the accounts for the taxable year”.
  function Clause_4973_f_2_A_Distributions(f: Facts, reading: EntireBalanceReading): Dollars {
    match reading
    case AmountDistributed => Pos(f.rothDistributions)
    case AtLeastThePriorExcess =>
      if f.rothEntireBalanceWithdrawn
      then Max(Pos(f.rothDistributions), Clause_4973_b_2_PriorExcess(f.rothPrior, ACTIVE_PRIOR_EXCESS_RULE.chosen))
      else Pos(f.rothDistributions)
  }

  // Part IV.
  function Clause_4973_f_Roth(f: Facts, places: nat): ExcessLines {
    Clause_4973_b_Lines(
      Clause_4973_b_2_PriorExcess(f.rothPrior, ACTIVE_PRIOR_EXCESS_RULE.chosen),
      Clause_4973_f_2_B_Room(f, places, ACTIVE_ROTH_ROOM_RULE.chosen),
      Clause_4973_f_2_A_Distributions(f, ACTIVE_ENTIRE_BALANCE_RULE.chosen),
      0,
      Pos(f.rothContributions) - Clause_408A_c_2_RothLimit(f, places),
      f.rothValue
    )
  }

  // Part V. § 4973(e)(1)(A): “$2,000 (or, if less, the sum of the maximum amounts permitted to be
  // contributed under section 530(c) by the contributors)”.
  function Clause_4973_e_Coverdell(f: Facts): ExcessLines {
    var limit := Min(COVERDELL_LIMIT_4973e.value, Pos(f.coverdellContributorsMaximum));
    Clause_4973_b_Lines(
      Clause_4973_b_2_PriorExcess(f.coverdellPrior, ACTIVE_PRIOR_EXCESS_RULE.chosen),
      limit - Pos(f.coverdellContributions),
      f.coverdellDistributions,
      0,
      Pos(f.coverdellContributions) - limit,
      f.coverdellValue
    )
  }

  function Clause_220_b_ArcherLimit(f: Facts, reading: ArcherLimitReading): Dollars {
    match reading
    case MonthlyLimitsOnly => Pos(f.archerMonthlyLimit)
    case CompensationToo => Min(Pos(f.archerMonthlyLimit), Pos(f.archerCompensation))
  }

  // § 4973(d)(1): contributed, and neither excluded from income (§ 106(b): an employer's, up to the limit)
  // nor deductible (§ 220: the person's own, up to the limit and the compensation, and none when an
  // employer contributed for the person or for a spouse with the same health plan, § 220(b)(5)).
  function Clause_4973_d_1_ArcherExcess(f: Facts, reading: ArcherExcessReading): Dollars {
    var deductible := Clause_220_b_ArcherLimit(f, CompensationToo);
    var own := Pos(f.archerOwnContributions);
    var employer := Pos(f.archerEmployerContributions);
    var ownExcess := match reading
      case NotDeductible => if employer > 0 || f.archerSpouseHasEmployerContributions then own else Pos(own - deductible)
      case OverTheLimit => Pos(own - deductible);
    ownExcess + Pos(employer - Clause_220_b_ArcherLimit(f, ACTIVE_ARCHER_LIMIT_RULE.chosen))
  }

  // Part VI. § 4973(d)(2)(B): the most that § 220(b)(1) allows over the amount contributed, by anyone.
  function Clause_4973_d_Archer(f: Facts): ExcessLines {
    Clause_4973_b_Lines(
      Clause_4973_b_2_PriorExcess(f.archerPrior, ACTIVE_PRIOR_EXCESS_RULE.chosen),
      Clause_220_b_ArcherLimit(f, ACTIVE_ARCHER_LIMIT_RULE.chosen) - Pos(f.archerOwnContributions) - Pos(f.archerEmployerContributions),
      f.archerDistributionsInIncome,
      0,
      Clause_4973_d_1_ArcherExcess(f, ACTIVE_ARCHER_EXCESS_RULE.chosen),
      f.archerValue
    )
  }

  // Part VII. § 4973(g)(1) and (2)(B): one limit for the contributions of the person and of the employer,
  // after the funding distribution that § 223(b)(4)(C) takes off it.
  function Clause_4973_g_Hsa(f: Facts): ExcessLines {
    var limit := Pos(Pos(f.hsaLimit) - Pos(f.hsaFundingDistribution));
    var contributed := Pos(f.hsaOwnContributions) + Pos(f.hsaEmployerContributions);
    Clause_4973_b_Lines(
      Clause_4973_b_2_PriorExcess(f.hsaPrior, ACTIVE_PRIOR_EXCESS_RULE.chosen),
      limit - contributed,
      f.hsaDistributionsInIncome,
      0,
      contributed - limit,
      f.hsaValue
    )
  }

  // Part VIII. § 4973(h): this year's excess only.
  function Clause_4973_h_AbleExcess(f: Facts): Dollars {
    Pos(Pos(f.ableContributions) - (ABLE_LIMIT_2025.value + Pos(f.ableEmployedAmount)))
  }

  // ---------------------------------------------------------------------------
  // § 4974: a required distribution not taken
  // ---------------------------------------------------------------------------

  // § 4974(a): a percentage of the required amount over the amount distributed. (e): “the first sentence of
  // subsection (a) shall be applied by substituting ‘10 percent’ for ‘25 percent’”. (d): the Secretary
  // “may waive the tax”, all or a part of it; the person asks by the amount of the shortfall.
  function Clause_4974_a_Tax(required: Dollars, distributed: Dollars, waived: Dollars, rate: int, reading: WaiverReading): Dollars {
    var shortfall := Pos(Pos(required) - Pos(distributed));
    var notWaived := Pos(shortfall - Pos(waived));
    match reading
    case RateOnWhatIsNotWaived => RoundRatio(rate * notWaived, PERCENT)
    case ShortfallOnTheTaxLine => if waived > 0 then notWaived else RoundRatio(rate * shortfall, PERCENT)
  }

  // The form's Part IX is for a person who “did not receive the minimum required distribution”.
  predicate Clause_4974_a_HasShortfall(f: Facts) {
    Pos(f.requiredCorrected) > Pos(f.distributedCorrected) || Pos(f.requiredOther) > Pos(f.distributedOther)
  }

  function LineOfPartIX(f: Facts, amount: Dollars): Dollars {
    if Clause_4974_a_HasShortfall(f) then Pos(amount) else 0
  }

  function Clause_4974_e_CorrectedTax(f: Facts): Dollars {
    Clause_4974_a_Tax(f.requiredCorrected, f.distributedCorrected, f.waivedCorrected, CORRECTED_RATE_4974e.value, ACTIVE_WAIVER_RULE.chosen)
  }

  function Clause_4974_a_OtherTax(f: Facts): Dollars {
    Clause_4974_a_Tax(f.requiredOther, f.distributedOther, f.waivedOther, SHORTFALL_RATE_4974a.value, ACTIVE_WAIVER_RULE.chosen)
  }

  // ---------------------------------------------------------------------------
  // The return the law asks for, and the check of a return
  // ---------------------------------------------------------------------------

  function ExpectedReturn(facts: Facts, places: nat): ReturnSnapshot {
    var f := facts.(claims := Clause_72t_2_F_InOrder(facts.claims));
    var n := |f.distributions|;
    var line1 := Clause_72t_1_Line1(f, n);
    var line3 := Clause_72t_2_Line3(f, n);
    var able := Clause_4973_h_AbleExcess(f);
    ReturnSnapshot(
      line1, line1 - line3, line3, Clause_72t_1_Line4(f),
      Clause_4973_b_Traditional(f),
      Clause_4973_f_Roth(f, places),
      Clause_4973_e_Coverdell(f),
      Clause_4973_d_Archer(f),
      Clause_4973_g_Hsa(f),
      able, Clause_4973_a_Tax(able, f.ableValue),
      LineOfPartIX(f, f.requiredCorrected), LineOfPartIX(f, f.requiredOther),
      LineOfPartIX(f, f.distributedCorrected), LineOfPartIX(f, f.distributedOther),
      Clause_4974_e_CorrectedTax(f), Clause_4974_a_OtherTax(f),
      Clause_4974_e_CorrectedTax(f) + Clause_4974_a_OtherTax(f)
    )
  }

  function CheckLine(clause: string, reason: string, expected: Dollars, actual: Dollars): seq<ClauseViolation>
    ensures |CheckLine(clause, reason, expected, actual)| == 0 <==> expected == actual
  {
    if expected == actual then [] else [ClauseViolation("IRC_072t_4973", clause, reason, expected, actual)]
  }

  function CheckExcessPart(clause: string, expected: ExcessLines, actual: ExcessLines): seq<ClauseViolation>
    ensures |CheckExcessPart(clause, expected, actual)| == 0 <==> expected == actual
  {
    CheckLine(clause + "/prior", "Last year's excess mismatch", expected.prior, actual.prior)
    + CheckLine(clause + "/room", "Room under this year's limit mismatch", expected.room, actual.room)
    + CheckLine(clause + "/distributions", "Distributions mismatch", expected.distributions, actual.distributions)
    + CheckLine(clause + "/returned", "Returned excess mismatch", expected.returned, actual.returned)
    + CheckLine(clause + "/absorbed", "Reduction of last year's excess mismatch", expected.absorbed, actual.absorbed)
    + CheckLine(clause + "/remaining", "Remaining excess of last year mismatch", expected.priorRemaining, actual.priorRemaining)
    + CheckLine(clause + "/current", "This year's excess mismatch", expected.current, actual.current)
    + CheckLine(clause + "/total", "Total excess mismatch", expected.total, actual.total)
    + CheckLine(clause + "/tax", "6 percent tax mismatch", expected.tax, actual.tax)
  }

  function InvalidFacts(): seq<ClauseViolation> {
    [ClauseViolation("IRC_072t_4973", "facts", "A fact is below 0, a claim is for a distribution that is not stated, or two ages contradict each other", 0, 0)]
  }

  // `places` is part of the return: the decimal places of the ratio in Worksheet 2-2 line 5.
  function Check_IRC_072t_4973(f: Facts, places: nat, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_IRC_072t_4973(f, places, r)| == 0 <==>
      ValidFacts(f) && r == ExpectedReturn(f, places) && places >= ROTH_RATIO_PLACES_AT_LEAST
  {
    if !ValidFacts(f) then InvalidFacts() else
    var e := ExpectedReturn(f, places);
    CheckLine("408A(c)(3)/places", "Too few places in the ratio", Max(places, ROTH_RATIO_PLACES_AT_LEAST), places) +
    CheckLine("72(t)(1)/line1", "Early distributions in income mismatch", e.line1, r.line1)
    + CheckLine("72(t)(2)/line2", "Excepted amount mismatch", e.line2, r.line2)
    + CheckLine("72(t)(2)/line3", "Amount taxed mismatch", e.line3, r.line3)
    + CheckLine("72(t)(1)/line4", "Tax on early distributions mismatch", e.line4, r.line4)
    + CheckExcessPart("4973(b)", e.traditional, r.traditional)
    + CheckExcessPart("4973(f)", e.roth, r.roth)
    + CheckExcessPart("4973(e)", e.coverdell, r.coverdell)
    + CheckExcessPart("4973(d)", e.archer, r.archer)
    + CheckExcessPart("4973(g)", e.hsa, r.hsa)
    + CheckLine("4973(h)/line50", "ABLE account excess mismatch", e.line50, r.line50)
    + CheckLine("4973(h)/line51", "ABLE account tax mismatch", e.line51, r.line51)
    + CheckLine("4974(b)/line52a", "Required distribution mismatch, corrected plans", e.line52a, r.line52a)
    + CheckLine("4974(b)/line52b", "Required distribution mismatch, other plans", e.line52b, r.line52b)
    + CheckLine("4974(a)/line53a", "Distributed amount mismatch, corrected plans", e.line53a, r.line53a)
    + CheckLine("4974(a)/line53b", "Distributed amount mismatch, other plans", e.line53b, r.line53b)
    + CheckLine("4974(e)/line54a", "10 percent tax mismatch", e.line54a, r.line54a)
    + CheckLine("4974(a)/line54b", "25 percent tax mismatch", e.line54b, r.line54b)
    + CheckLine("4974/line55", "Total tax on the shortfall mismatch", e.line55, r.line55)
  }

  // Every tax of one person's form.
  function Clause_5329_PersonTax(f: Facts, places: nat): Dollars {
    var e := ExpectedReturn(f, places);
    e.line4 + e.traditional.tax + e.roth.tax + e.coverdell.tax + e.archer.tax + e.hsa.tax + e.line51 + e.line55
  }

  // Schedule 2 line 8: the taxes of each person on the return, added.
  function Clause_5329_Schedule2Line8(people: seq<Facts>, places: nat): Dollars {
    if |people| == 0 then 0 else Clause_5329_PersonTax(people[0], places) + Clause_5329_Schedule2Line8(people[1..], places)
  }

  function Check_IRC_072t_4973_Schedule2Line8(people: seq<Facts>, places: nat, line8: Dollars): seq<ClauseViolation>
    ensures |Check_IRC_072t_4973_Schedule2Line8(people, places, line8)| == 0 <==>
      (forall i :: 0 <= i < |people| ==> ValidFacts(people[i])) && line8 == Clause_5329_Schedule2Line8(people, places)
  {
    if exists i :: 0 <= i < |people| && !ValidFacts(people[i]) then InvalidFacts() else
    CheckLine("72(t), 4973, 4974/schedule2-line8", "Schedule 2 line 8 mismatch", Clause_5329_Schedule2Line8(people, places), line8)
  }

  // ---------------------------------------------------------------------------
  // Statutory Subdivision Coverage & Compiled Citations
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<ClauseCitation> {
    [
      ClauseCitation("Clause_72t_3_ReachesPlan", [
        IrsSourceIds.USC_s72__t_2,
        IrsSourceIds.USC_s72__t_2_D_i,
        IrsSourceIds.USC_s72__t_2_D_ii,
        IrsSourceIds.USC_s72__t_2_D_iii,
        IrsSourceIds.USC_s72__t_2_E,
        IrsSourceIds.USC_s72__t_2_F,
        IrsSourceIds.USC_s72__t_2_G_i,
        IrsSourceIds.USC_s72__t_2_I_iv,
        IrsSourceIds.USC_s72__t_2_K_vi,
        IrsSourceIds.USC_s72__t_3,
        IrsSourceIds.USC_s72__t_5,
        IrsSourceIds.USC_s72__t_7,
        IrsSourceIds.USC_s72__t_8,
        IrsSourceIds.USC_s72__t_9,
        IrsSourceIds.USC_s72__t_10_B,
        IrsSourceIds.USC_s72__q_2,
        IrsSourceIds.USC_s72__q_2_A,
        IrsSourceIds.USC_s72__q_2_B,
        IrsSourceIds.USC_s72__q_2_C,
        IrsSourceIds.USC_s72__q_2_D,
        IrsSourceIds.USC_s72__q_2_F,
        IrsSourceIds.USC_s72__q_2_cont,
        IrsSourceIds.USC_s72__v,
        IrsSourceIds.USC_s72__m_7,
        IrsSourceIds.USC_s72__t_2_C,
        IrsSourceIds.USC_s72__t_2_L,
        IrsSourceIds.USC_s72__t_2_A,
        IrsSourceIds.USC_s72__t_2_cont,
        IrsSourceIds.USC_s4974__c,
        IrsSourceIds.CORPUS_irs_5329_inst_2025__exceptions_to_the_additional_tax_on_early__b03
      ]),
      ClauseCitation("Clause_72t_2_A_v_SeparationQualifies", [
        IrsSourceIds.USC_s72__t_2_A,
        IrsSourceIds.USC_s72__t_10_A,
        IrsSourceIds.CORPUS_irs_5329_inst_2025__exceptions_to_the_additional_tax_on_early__b01
      ]),
      ClauseCitation("Clause_72t_2_G_ReservistQualifies", [IrsSourceIds.USC_s72__t_2_G_iii]),
      ClauseCitation("Clause_72t_2_H_vi_ChildIdentified", [
        IrsSourceIds.USC_s72__t_2_H_i,
        IrsSourceIds.USC_s72__t_2_H_iii,
        IrsSourceIds.USC_s72__t_2_H_vi,
        IrsSourceIds.CORPUS_irs_5329_inst_2025__exceptions_to_the_additional_tax_on_early__b04
      ]),
      ClauseCitation("Clause_72t_3_B_PeriodicPaymentsQualify", [IrsSourceIds.USC_s72__t_3, IrsSourceIds.USC_s72__t_2_A]),
      ClauseCitation("Clause_72t_2_I_EmergencyLimit", [
        IrsSourceIds.USC_s72__t_2_I_i,
        IrsSourceIds.USC_s72__t_2_I_iii,
        IrsSourceIds.USC_s72__t_2_I_vii
      ]),
      ClauseCitation("Clause_72t_2_K_ii_HalfOfBenefit", [IrsSourceIds.USC_s72__t_2_K_i, IrsSourceIds.USC_s72__t_2_K_ii]),
      ClauseCitation("Clause_72t_2_K_vii_DollarLimit", [
        IrsSourceIds.USC_s72__t_2_K_ii,
        IrsSourceIds.USC_s72__t_2_K_vii,
        IrsSourceIds.USC_s72__t_2_K_cont,
        IrsSourceIds.CORPUS_irs_pub_590b_2025__age_591_2_rule__b24
      ]),
      ClauseCitation("Clause_72t_2_I_ii_IsTheOneOfTheYear", [IrsSourceIds.USC_s72__t_2_I_ii]),
      ClauseCitation("Clause_72t_2_B_MedicalLimit", [IrsSourceIds.USC_s72__t_2_B]),
      ClauseCitation("Clause_72t_8_B_FirstHomeLimit", [IrsSourceIds.USC_s72__t_8_B, IrsSourceIds.USC_s72__t_2_F]),
      ClauseCitation("Clause_72t_11_B_DisasterLimit", [
        IrsSourceIds.USC_s72__t_2_M,
        IrsSourceIds.USC_s72__t_11,
        IrsSourceIds.USC_s72__t_11_A,
        IrsSourceIds.USC_s72__t_11_B,
        IrsSourceIds.USC_s72__t_11_E,
        IrsSourceIds.USC_s72__t_11_F
      ]),
      ClauseCitation("Clause_72t_2_ExceptedByNextClaim", [
        IrsSourceIds.USC_s72__t_2,
        IrsSourceIds.USC_s72__t_2_H_ii,
        IrsSourceIds.USC_s72__t_2_K_ii,
        IrsSourceIds.CORPUS_irs_5329_inst_2025__line_2__b01
      ]),
      ClauseCitation("Clause_72t_2_H_v_PaidBack", [
        IrsSourceIds.USC_s72__t_2_H_v_I,
        IrsSourceIds.USC_s72__t_2_H_v_II,
        IrsSourceIds.USC_s72__t_2_H_v_III,
        IrsSourceIds.USC_s72__t_2_H_v_IV,
        IrsSourceIds.USC_s72__t_2_I_vi,
        IrsSourceIds.USC_s72__t_2_K_v,
        IrsSourceIds.USC_s72__t_8_F_i,
        IrsSourceIds.USC_s72__t_8_F_ii,
        IrsSourceIds.USC_s72__t_8_F_iii,
        IrsSourceIds.USC_s72__t_11_C_i,
        IrsSourceIds.USC_s72__t_11_C_ii,
        IrsSourceIds.USC_s72__t_11_C_iii
      ]),
      ClauseCitation("Clause_72t_1_IncomeExcepted", [
        IrsSourceIds.USC_s72__t_1,
        IrsSourceIds.USC_s72__t_2_E,
        IrsSourceIds.CORPUS_irs_pub_970_2025__figuring_the_amount_not__b03,
        IrsSourceIds.CORPUS_irs_pub_970_2025__figuring_the_amount_not__b04
      ]),
      ClauseCitation("Clause_72t_2_M_OffLine1", [IrsSourceIds.USC_s72__t_2_M, IrsSourceIds.CORPUS_irs_5329_inst_2025__line_1__b01]),
      ClauseCitation("Clause_72t_2_K_ii_Limits", [IrsSourceIds.USC_s72__t_2_K_ii]),
      ClauseCitation("Clause_72t_2_F_TurnOf", [IrsSourceIds.USC_s72__t_2_B, IrsSourceIds.USC_s72__t_2_E, IrsSourceIds.USC_s72__t_2_F]),
      ClauseCitation("Clause_72t_2_F_InOrder", [IrsSourceIds.USC_s72__t_2_B, IrsSourceIds.USC_s72__t_2_E, IrsSourceIds.USC_s72__t_2_F]),
      ClauseCitation("Clause_72t_1_Line1", [
        IrsSourceIds.USC_s72__t_1,
        IrsSourceIds.USC_s72__t_2_M,
        IrsSourceIds.CORPUS_irs_5329_inst_2025__line_1__b01,
        IrsSourceIds.CORPUS_irs_5329_face_2025__face_part_i__b01
      ]),
      ClauseCitation("Clause_72t_2_IncomeTaxed", [IrsSourceIds.USC_s72__t_1, IrsSourceIds.USC_s72__t_2]),
      ClauseCitation("Clause_72t_2_Line3", [
        IrsSourceIds.USC_s72__t_1,
        IrsSourceIds.USC_s72__t_2,
        IrsSourceIds.CORPUS_irs_5329_face_2025__face_part_i__b01
      ]),
      ClauseCitation("Clause_72t_6_Rate", [
        IrsSourceIds.USC_s72__t_1,
        IrsSourceIds.USC_s72__t_6_A,
        IrsSourceIds.USC_s72__t_6_cont,
        IrsSourceIds.USC_s72__q_1,
        IrsSourceIds.USC_s72__v,
        IrsSourceIds.CORPUS_irs_5329_inst_2025__line_4__b01
      ]),
      ClauseCitation("Clause_72t_1_TaxInCents", [IrsSourceIds.USC_s72__t_1]),
      ClauseCitation("Clause_72t_1_Line4", [IrsSourceIds.USC_s72__t_1, IrsSourceIds.CORPUS_irs_5329_face_2025__face_part_i__b01]),
      ClauseCitation("Clause_219_b_5_DeductibleAmount", [
        IrsSourceIds.USC_s219__b_5_A,
        IrsSourceIds.USC_s219__b_5_B,
        IrsSourceIds.USC_s219__b_5_C,
        IrsSourceIds.CORPUS_irs_5329_inst_2025__line_10__b01
      ]),
      ClauseCitation("Clause_219_c_Compensation", [IrsSourceIds.USC_s219__c_1, IrsSourceIds.USC_s219__c_2]),
      ClauseCitation("Clause_219_b_1_Maximum", [IrsSourceIds.USC_s219__b_1, IrsSourceIds.USC_s4973__b_cont]),
      ClauseCitation("Clause_4973_b_1_B_ForIras", [IrsSourceIds.USC_s4973__b_1, IrsSourceIds.USC_s219__b_3, IrsSourceIds.USC_s219__e, IrsSourceIds.CORPUS_irs_pub_590a_2025__general_limit__b01]),
      ClauseCitation("Clause_408A_c_2_A_Maximum", [IrsSourceIds.USC_s408a__c_2, IrsSourceIds.USC_s4973__b_2, IrsSourceIds.USC_s219__e, IrsSourceIds.CFR_s1_408a_3__qa3_a]),
      ClauseCitation("Clause_408A_c_3_B_Start", [
        IrsSourceIds.USC_s408a__c_3_B,
        IrsSourceIds.USC_s408a__c_3_D,
        IrsSourceIds.CORPUS_irs_5329_inst_2025__line_19__b01
      ]),
      ClauseCitation("Clause_408A_c_3_A_Ratio", [
        IrsSourceIds.USC_s408a__c_3_A,
        IrsSourceIds.CORPUS_irs_pub_590a_2025__worksheet_2_2_example_illustrated__b01
      ]),
      ClauseCitation("Clause_219_g_2_C_Reduced", [
        IrsSourceIds.USC_s219__g_2,
        IrsSourceIds.USC_s408a__c_3_A,
        IrsSourceIds.CFR_s1_408a_3__qa3_b,
        IrsSourceIds.CORPUS_irs_pub_590a_2025__worksheet_2_2_example_illustrated__b02
      ]),
      ClauseCitation("Clause_408A_c_3_A_ReducedLimit", [
        IrsSourceIds.USC_s408a__c_3_A,
        IrsSourceIds.USC_s219__g_2,
        IrsSourceIds.CFR_s1_408a_3__qa3_b
      ]),
      ClauseCitation("Clause_408A_c_3_B_i_Income", [
        IrsSourceIds.USC_s408a__c_3_B,
        IrsSourceIds.USC_s408a__d_3_A,
        IrsSourceIds.USC_s219__g_3,
        IrsSourceIds.CFR_s1_408a_3__qa5,
        IrsSourceIds.CORPUS_irs_pub_590a_2025__can_you_contribute_to_a_roth__b08
      ]),
      ClauseCitation("Clause_408A_c_3_LimitForIncome", [
        IrsSourceIds.USC_s408a__c_3_A,
        IrsSourceIds.USC_s408a__c_3_C,
        IrsSourceIds.USC_s219__g_4,
        IrsSourceIds.CORPUS_irs_5329_inst_2025__line_19__b01
      ]),
      ClauseCitation("Clause_408A_c_2_RothLimit", [IrsSourceIds.USC_s408a__c_2, IrsSourceIds.CFR_s1_408a_3__qa3_c]),
      ClauseCitation("Clause_4973_b_2_PriorExcess", [
        IrsSourceIds.USC_s4973__b_2,
        IrsSourceIds.CORPUS_irs_5329_inst_2025__line_9__b01,
        IrsSourceIds.CORPUS_irs_5329_inst_2025__line_18__b01
      ]),
      ClauseCitation("Clause_4973_a_Tax", [
        IrsSourceIds.USC_s4973__a,
        IrsSourceIds.USC_s4973__a_1,
        IrsSourceIds.USC_s4973__a_2,
        // (a)(3): an individual retirement annuity is taxed with the IRAs. Its § 403(b)(7) accounts are not here.
        IrsSourceIds.USC_s4973__a_3,
        IrsSourceIds.USC_s4973__a_4,
        IrsSourceIds.USC_s4973__a_5,
        IrsSourceIds.USC_s4973__a_6,
        IrsSourceIds.USC_s4973__a_cont
      ]),
      ClauseCitation("Clause_4973_b_Lines", [
        IrsSourceIds.USC_s4973__b,
        IrsSourceIds.USC_s4973__b_2,
        IrsSourceIds.CORPUS_irs_5329_face_2025__face_part_iii__b01
      ]),
      ClauseCitation("Clause_4973_b_Traditional", [
        IrsSourceIds.USC_s4973__b_1,
        IrsSourceIds.USC_s4973__b_2,
        IrsSourceIds.USC_s4973__b_cont,
        IrsSourceIds.CORPUS_irs_5329_inst_2025__line_10__b01,
        IrsSourceIds.CORPUS_irs_5329_face_2025__face_part_iii__b01
      ]),
      ClauseCitation("Clause_4973_f_2_B_Room", [
        IrsSourceIds.USC_s4973__f,
        IrsSourceIds.CFR_s1_408a_3__qa7,
        IrsSourceIds.CORPUS_irs_5329_inst_2025__line_19__b01
      ]),
      ClauseCitation("Clause_4973_f_2_A_Distributions", [IrsSourceIds.USC_s4973__f, IrsSourceIds.CORPUS_irs_5329_inst_2025__line_20__b01]),
      ClauseCitation("Clause_4973_f_Roth", [IrsSourceIds.USC_s4973__f, IrsSourceIds.CORPUS_irs_5329_face_2025__face_part_iv__b01]),
      ClauseCitation("Clause_4973_e_Coverdell", [IrsSourceIds.USC_s4973__e, IrsSourceIds.CORPUS_irs_5329_face_2025__face_part_v__b01]),
      ClauseCitation("Clause_220_b_ArcherLimit", [
        IrsSourceIds.USC_s220__b_1,
        IrsSourceIds.USC_s220__b_4,
        IrsSourceIds.CORPUS_irs_5329_inst_2025__line_35__b01
      ]),
      ClauseCitation("Clause_4973_d_1_ArcherExcess", [
        IrsSourceIds.USC_s4973__d,
        IrsSourceIds.USC_s220__b_5,
        IrsSourceIds.CORPUS_irs_5329_inst_2025__line_39__b01,
        IrsSourceIds.CORPUS_irs_8853_inst_2025__excess_contributions_you_make__b01
      ]),
      ClauseCitation("Clause_4973_d_Archer", [
        IrsSourceIds.USC_s4973__d,
        IrsSourceIds.USC_s220__b_1,
        IrsSourceIds.CORPUS_irs_5329_face_2025__face_part_vi__b01
      ]),
      ClauseCitation("Clause_4973_g_Hsa", [IrsSourceIds.USC_s4973__g, IrsSourceIds.CORPUS_irs_5329_face_2025__face_part_vii__b01]),
      ClauseCitation("Clause_4973_h_AbleExcess", [
        IrsSourceIds.USC_s4973__h,
        IrsSourceIds.USC_s529a__b_2_B,
        IrsSourceIds.CORPUS_irs_5329_inst_2025__line_50__b01,
        IrsSourceIds.CORPUS_irs_5329_face_2025__face_part_viii__b01
      ]),
      ClauseCitation("Clause_4974_a_Tax", [
        IrsSourceIds.USC_s4974__a,
        IrsSourceIds.USC_s4974__d,
        IrsSourceIds.CORPUS_irs_5329_inst_2025__lines_54a_and_54b__b02,
        IrsSourceIds.CORPUS_irs_5329_face_2025__face_part_ix__b01
      ]),
      ClauseCitation("Clause_4974_a_HasShortfall", [IrsSourceIds.USC_s4974__a, IrsSourceIds.CORPUS_irs_5329_face_2025__face_part_ix__b01]),
      ClauseCitation("Clause_4974_e_CorrectedTax", [IrsSourceIds.USC_s4974__e, IrsSourceIds.CORPUS_irs_5329_face_2025__face_part_ix__b01]),
      ClauseCitation("Clause_4974_a_OtherTax", [IrsSourceIds.USC_s4974__a, IrsSourceIds.CORPUS_irs_5329_face_2025__face_part_ix__b01]),
      ClauseCitation("Clause_5329_PersonTax", [
        IrsSourceIds.USC_s72__t_1,
        IrsSourceIds.USC_s4973__a_cont,
        IrsSourceIds.USC_s4974__a
      ]),
      ClauseCitation("Clause_5329_Schedule2Line8", [IrsSourceIds.CORPUS_irs_1040_inst_2025__line_8__b01])
    ]
  }

  function OutOfScopeFor(blocks: seq<string>, reason: string): seq<OutOfScopeBlock> {
    seq(|blocks|, i requires 0 <= i < |blocks| => OutOfScopeBlock(blocks[i], reason))
  }

  function OutOfScope(): seq<OutOfScopeBlock> {
OutOfScopeFor([
        IrsSourceIds.USC_s72__e_7,
        IrsSourceIds.USC_s72__i,
        IrsSourceIds.USC_s72__k,
        IrsSourceIds.USC_s72__m_1,
        IrsSourceIds.USC_s72__m_4,
        IrsSourceIds.USC_s72__m_8,
        IrsSourceIds.USC_s72__m_9,
        IrsSourceIds.USC_s72__o_2
      ], "Repealed: the block prints only the repeal.")
      + OutOfScopeFor([
        IrsSourceIds.USC_s72__m_5
      ], "Not covered: the separate 10 percent tax on amounts over the plan formula for a 5-percent owner. Form 5329 has no line for it, and the engine has no input for it.")
      + OutOfScopeFor([
        IrsSourceIds.USC_s72__p,
        IrsSourceIds.USC_s72__p_1,
        IrsSourceIds.USC_s72__p_2_A,
        IrsSourceIds.USC_s72__p_2_B,
        IrsSourceIds.USC_s72__p_2_C,
        IrsSourceIds.USC_s72__p_2_D,
        IrsSourceIds.USC_s72__p_2_E,
        IrsSourceIds.USC_s72__p_3,
        IrsSourceIds.USC_s72__p_4,
        IrsSourceIds.USC_s72__p_5,
        IrsSourceIds.USC_s72__p_6_A,
        IrsSourceIds.USC_s72__p_6_B,
        IrsSourceIds.USC_s72__p_6_C
      ], "A plan loan treated as a distribution. The plan reports it on Form 1099-R, and it reaches this module as a Distribution.")
      + OutOfScopeFor([
        IrsSourceIds.USC_s72__q_2_E,
        IrsSourceIds.USC_s72__q_2_H
      ], "Keeps a distribution from a retirement plan out of § 72(q). The plan kind of each Distribution does the same here.")
      + OutOfScopeFor([
        IrsSourceIds.USC_s72__q_2_G,
        IrsSourceIds.USC_s72__q_2_I,
        IrsSourceIds.USC_s72__q_2_J
      ], "Not covered: an annuity exception (structured settlement asset, immediate annuity, terminated plan) that has no number on Form 5329. The engine accepts no claim for it.")
      + OutOfScopeFor([
        IrsSourceIds.USC_s72__q_3_A,
        IrsSourceIds.USC_s72__q_3_B,
        IrsSourceIds.USC_s72__t_4_A,
        IrsSourceIds.USC_s72__t_4_B,
        IrsSourceIds.USC_s72__t_4_C
      ], "Not covered: the recapture tax when periodic payments are changed. It needs the distributions of earlier years and interest. The engine has no input for it either.")
      + OutOfScopeFor([
        IrsSourceIds.USC_s72__s_1,
        IrsSourceIds.USC_s72__s_2,
        IrsSourceIds.USC_s72__s_3,
        IrsSourceIds.USC_s72__s_4,
        IrsSourceIds.USC_s72__s_5,
        IrsSourceIds.USC_s72__s_6,
        IrsSourceIds.USC_s72__s_7
      ], "What an annuity contract must provide after the holder's death. It is a rule for the contract, not for a return.")
      + OutOfScopeFor([
        IrsSourceIds.USC_s72__a,
        IrsSourceIds.USC_s72__b_1,
        IrsSourceIds.USC_s72__b_2,
        IrsSourceIds.USC_s72__b_3,
        IrsSourceIds.USC_s72__b_4,
        IrsSourceIds.USC_s72__c_1,
        IrsSourceIds.USC_s72__c_2,
        IrsSourceIds.USC_s72__c_2_A,
        IrsSourceIds.USC_s72__c_2_B,
        IrsSourceIds.USC_s72__c_2_C,
        IrsSourceIds.USC_s72__c_2_cont,
        IrsSourceIds.USC_s72__c_3,
        IrsSourceIds.USC_s72__c_4,
        IrsSourceIds.USC_s72__d_1_A,
        IrsSourceIds.USC_s72__d_1_B_i,
        IrsSourceIds.USC_s72__d_1_B_ii,
        IrsSourceIds.USC_s72__d_1_B_iii,
        IrsSourceIds.USC_s72__d_1_B_iv,
        IrsSourceIds.USC_s72__d_1_C,
        IrsSourceIds.USC_s72__d_1_D,
        IrsSourceIds.USC_s72__d_1_E,
        IrsSourceIds.USC_s72__d_1_F,
        IrsSourceIds.USC_s72__d_1_G,
        IrsSourceIds.USC_s72__d_2,
        IrsSourceIds.USC_s72__d_3,
        IrsSourceIds.USC_s72__e_1,
        IrsSourceIds.USC_s72__e_2,
        IrsSourceIds.USC_s72__e_3,
        IrsSourceIds.USC_s72__e_4,
        IrsSourceIds.USC_s72__e_4_A,
        IrsSourceIds.USC_s72__e_4_B,
        IrsSourceIds.USC_s72__e_4_C,
        IrsSourceIds.USC_s72__e_5_A,
        IrsSourceIds.USC_s72__e_5_B,
        IrsSourceIds.USC_s72__e_5_C,
        IrsSourceIds.USC_s72__e_5_D,
        IrsSourceIds.USC_s72__e_5_E,
        IrsSourceIds.USC_s72__e_6,
        IrsSourceIds.USC_s72__e_8_A,
        IrsSourceIds.USC_s72__e_8_B,
        IrsSourceIds.USC_s72__e_8_C,
        IrsSourceIds.USC_s72__e_8_D,
        IrsSourceIds.USC_s72__e_9,
        IrsSourceIds.USC_s72__e_10,
        IrsSourceIds.USC_s72__e_11,
        IrsSourceIds.USC_s72__e_12,
        IrsSourceIds.USC_s72__f,
        IrsSourceIds.USC_s72__f_1,
        IrsSourceIds.USC_s72__f_2,
        IrsSourceIds.USC_s72__f_cont,
        IrsSourceIds.USC_s72__g,
        IrsSourceIds.USC_s72__g_1,
        IrsSourceIds.USC_s72__g_2,
        IrsSourceIds.USC_s72__g_3,
        IrsSourceIds.USC_s72__g_cont,
        IrsSourceIds.USC_s72__h,
        IrsSourceIds.USC_s72__j,
        IrsSourceIds.USC_s72__l,
        IrsSourceIds.USC_s72__m_2,
        IrsSourceIds.USC_s72__m_3_A,
        IrsSourceIds.USC_s72__m_3_B,
        IrsSourceIds.USC_s72__m_3_C,
        IrsSourceIds.USC_s72__m_6,
        IrsSourceIds.USC_s72__m_10,
        IrsSourceIds.USC_s72__n,
        IrsSourceIds.USC_s72__o_1,
        IrsSourceIds.USC_s72__o_3,
        IrsSourceIds.USC_s72__o_4,
        IrsSourceIds.USC_s72__o_5,
        IrsSourceIds.USC_s72__o_6,
        IrsSourceIds.USC_s72__r_1,
        IrsSourceIds.USC_s72__r_2_A,
        IrsSourceIds.USC_s72__r_2_B,
        IrsSourceIds.USC_s72__r_2_B_i,
        IrsSourceIds.USC_s72__r_2_B_ii,
        IrsSourceIds.USC_s72__r_2_B_cont,
        IrsSourceIds.USC_s72__r_2_B_iii,
        IrsSourceIds.USC_s72__r_2_C,
        IrsSourceIds.USC_s72__r_3,
        IrsSourceIds.USC_s72__u_1,
        IrsSourceIds.USC_s72__u_2,
        IrsSourceIds.USC_s72__u_3,
        IrsSourceIds.USC_s72__u_4,
        IrsSourceIds.USC_s72__w_1,
        IrsSourceIds.USC_s72__w_2,
        IrsSourceIds.USC_s72__w_3,
        IrsSourceIds.USC_s72__w_4,
        IrsSourceIds.USC_s72__x
      ], "Decides how much of a payment is in gross income. That amount reaches this module as Distribution.includible.")
      + OutOfScopeFor([
        IrsSourceIds.USC_s72__t_2_G_ii,
        IrsSourceIds.USC_s72__t_2_G_iv
      ], "Lets a reservist pay a distribution back within 2 years, after it was taxed and with no deduction. It changes neither this tax nor the income.")
      + OutOfScopeFor([
        IrsSourceIds.USC_s72__t_2_H_iv,
        IrsSourceIds.USC_s72__t_2_I_v,
        IrsSourceIds.USC_s72__t_2_I_viii,
        IrsSourceIds.USC_s72__t_2_K_iv,
        IrsSourceIds.USC_s72__t_11_G
      ], "A rule for the plan: when it may treat a payment as this kind of distribution, and withholding. The person's own limit is in the clause for the exception.")
      + OutOfScopeFor([
        IrsSourceIds.USC_s72__t_2_J
      ], "A withdrawal from a pension-linked emergency savings account is a qualified Roth distribution (§ 402A(e)(7)(B)), so nothing of it is in gross income and § 72(t)(1) taxes nothing.")
      + OutOfScopeFor([
        IrsSourceIds.USC_s72__t_2_K_iii
      ], "Who is a victim of domestic abuse, and the 1-year period. The person states it with the claim; the engine tests neither.")
      + OutOfScopeFor([
        IrsSourceIds.USC_s72__t_2_N
      ], "Not covered: a long-term care distribution counts only after December 29, 2025 (Notice 2024-80). The 2025 form has no number for it, and the engine accepts no claim for it.")
      + OutOfScopeFor([
        IrsSourceIds.USC_s72__t_6_B
      ], "The 25 percent rate does not reach a SIMPLE IRA rolled over to a 401(k) when the employer changes plans. An amount rolled over is not in Distribution.includible.")
      + OutOfScopeFor([
        IrsSourceIds.USC_s72__t_8_A,
        IrsSourceIds.USC_s72__t_8_C,
        IrsSourceIds.USC_s72__t_8_D,
        IrsSourceIds.USC_s72__t_8_E
      ], "Who is a first-time homebuyer, which costs count, and the 120 days. The person states it with the claim; the engine tests none of it.")
      + OutOfScopeFor([
        IrsSourceIds.USC_s72__t_11_D
      ], "Spreads the income of a disaster distribution over 3 years (Form 8915-F). The exception covers the whole distribution, so this tax is the same.")
      + OutOfScopeFor([
        IrsSourceIds.USC_s4973__c
      ], "The tax on excess contributions to a § 403(b)(7) custodial account goes on Form 5330, not on Form 5329 or Form 1040.")
      + OutOfScopeFor([
        IrsSourceIds.USC_s4974__b
      ], "How much a plan must pay out in a year. The person states the required amount, and the engine takes it as stated.")
  }

  function Coverage(): ModuleCoverage {
    ModuleCoverage(
      moduleName := "IRC_072t_4973_RetirementPenalties",
      coveredSections := [IrsSourceIds.SEC_USC_s72, IrsSourceIds.SEC_USC_s4973, IrsSourceIds.SEC_USC_s4974],
      clauseCitations := ClauseCitations(),
      outOfScope := OutOfScope()
    )
  }

  // ---------------------------------------------------------------------------
  // Theorems
  // ---------------------------------------------------------------------------

  // The limits that several claims share.

  lemma ExceptedAmountsArePrefixes(f: Facts, n: int)
    requires 0 < n <= |f.claims|
    ensures ExceptedAmounts(f, n)[..n - 1] == ExceptedAmounts(f, n - 1)
    ensures ExceptedAmounts(f, n)[n - 1] == Clause_72t_2_ExceptedByNextClaim(f, ExceptedAmounts(f, n - 1))
  {}

  // § 72(t)(8)(B): however a person spreads the claims, this year's first-home amounts and those of
  // earlier years never pass the $10,000.
  lemma Theorem_FirstHomeLimitIsForLife(f: Facts, n: int)
    requires 0 <= n <= |f.claims|
    requires 0 <= f.firstHomeTreatedBefore <= FIRST_HOME_LIMIT_t8B.value
    ensures f.firstHomeTreatedBefore + ExceptedUnder(f, ExceptedAmounts(f, n), FirstHomeLimit) <= FIRST_HOME_LIMIT_t8B.value
  {
    if n > 0 {
      Theorem_FirstHomeLimitIsForLife(f, n - 1);
      NextClaimKeepsToItsLimits(f, n, FirstHomeLimit, Clause_72t_8_B_FirstHomeLimit(f));
    }
  }

  // § 72(t)(2)(H)(ii): the $5,000 holds for each child.
  lemma Theorem_BirthLimitIsForEachChild(f: Facts, n: int, child: string)
    requires 0 <= n <= |f.claims|
    ensures ExceptedUnder(f, ExceptedAmounts(f, n), BirthLimit(child)) <= BIRTH_LIMIT_t2H.value
  {
    if n > 0 {
      Theorem_BirthLimitIsForEachChild(f, n - 1, child);
      NextClaimKeepsToItsLimits(f, n, BirthLimit(child), BIRTH_LIMIT_t2H.value);
    }
  }

  // § 72(t)(2)(K)(ii): the dollar limit holds for all the draws of a victim of domestic abuse together.
  lemma Theorem_AbuseLimitIsOnTheAggregate(f: Facts, n: int)
    requires 0 <= n <= |f.claims|
    requires 0 <= f.domesticAbuseTreatedBefore <= ABUSE_LIMIT_2025.value
    ensures f.domesticAbuseTreatedBefore + ExceptedUnder(f, ExceptedAmounts(f, n), AbuseDollarLimit) <= ABUSE_LIMIT_2025.value
  {
    if n > 0 {
      Theorem_AbuseLimitIsOnTheAggregate(f, n - 1);
      NextClaimKeepsToItsLimits(f, n, AbuseDollarLimit, ABUSE_LIMIT_2025.value - f.domesticAbuseTreatedBefore);
    }
  }

  lemma NextClaimKeepsToItsLimits(f: Facts, n: int, key: LimitKey, limit: Dollars)
    requires 0 < n <= |f.claims| && limit >= 0
    requires ExceptedUnder(f, ExceptedAmounts(f, n - 1), key) <= limit
    requires forall each | each in LimitsOf(f, f.claims[n - 1].exception) :: each.key == key ==> each.amount == limit
    ensures ExceptedUnder(f, ExceptedAmounts(f, n), key) <= limit
  {
    ExceptedAmountsArePrefixes(f, n);
    var before := ExceptedAmounts(f, n - 1);
    var c := f.claims[n - 1];
    if CountsUnder(f, c.exception, key) {
      var limits := LimitsOf(f, c.exception);
      var i :| 0 <= i < |limits| && limits[i].key == key;
      WithinEachLimit(f, before, Min(ClaimPart(f, before), Pos(AmountOf(f, c.distribution) - ExceptedOn(f, before, c.distribution))), limits, i);
    }
  }

  ghost function ClaimPart(f: Facts, before: seq<Dollars>): Dollars
    requires |before| < |f.claims|
  {
    var c := f.claims[|before|];
    if c.exception.EmergencyExpense? && !Clause_72t_2_I_ii_IsTheOneOfTheYear(f, |before|) then 0 else ClaimAlone(f, c)
  }

  lemma WithinEachLimit(f: Facts, before: seq<Dollars>, amount: Dollars, limits: seq<Limit>, i: int)
    requires |before| <= |f.claims| && 0 <= i < |limits|
    ensures WithinLimits(f, before, amount, limits) <= Pos(limits[i].amount - ExceptedUnder(f, before, limits[i].key))
  {
    if i > 0 {
      WithinEachLimit(f, before, amount, limits[1..], i - 1);
    }
  }

  lemma WithinLimitsIsAPart(f: Facts, before: seq<Dollars>, amount: Dollars, limits: seq<Limit>)
    requires |before| <= |f.claims| && amount >= 0
    ensures 0 <= WithinLimits(f, before, amount, limits) <= amount
  {
    if |limits| > 0 {
      WithinLimitsIsAPart(f, before, amount, limits[1..]);
    }
  }

  // No dollar of a distribution is excepted twice.
  lemma Theorem_NoDollarIsExceptedTwice(f: Facts, n: int, d: int)
    requires 0 <= n <= |f.claims|
    ensures 0 <= ExceptedOn(f, ExceptedAmounts(f, n), d) <= AmountOf(f, d)
  {
    if n > 0 {
      Theorem_NoDollarIsExceptedTwice(f, n - 1, d);
      ExceptedAmountsArePrefixes(f, n);
      var before := ExceptedAmounts(f, n - 1);
      var c := f.claims[n - 1];
      Theorem_NoDollarIsExceptedTwice(f, n - 1, c.distribution);
      var left := AmountOf(f, c.distribution) - ExceptedOn(f, before, c.distribution);
      var part := Min(ClaimPart(f, before), Pos(left));
      ClaimPartIsNotNegative(f, before);
      WithinLimitsIsAPart(f, before, part, LimitsOf(f, c.exception));
      var next := Clause_72t_2_ExceptedByNextClaim(f, before);
      assert 0 <= next <= left;
      var all := ExceptedAmounts(f, n);
      assert all[..n - 1] == before && all[n - 1] == next;
      assert ExceptedOn(f, all, d) == ExceptedOn(f, before, d) + (if c.distribution == d then next else 0);
    }
  }

  lemma ClaimPartIsNotNegative(f: Facts, before: seq<Dollars>)
    requires |before| < |f.claims|
    ensures ClaimPart(f, before) >= 0
  {}

  // § 72(t)(2)(B), (E) and (F): the order drops no claim and adds none.
  lemma Theorem_TheOrderKeepsEveryClaim(claims: seq<Claim>)
    ensures multiset(Clause_72t_2_F_InOrder(claims)) == multiset(claims)
  {
    if |claims| > 0 {
      Theorem_TheOrderKeepsEveryClaim(claims[1..]);
      assert claims == [claims[0]] + claims[1..];
    }
  }

  // § 72(t)(3)(A) and (2)(F): a distribution from an employer's plan is never a first-home distribution, and
  // one from an IRA never has the exception for age 55.
  lemma Theorem_PlanKindDecides(f: Facts, c: Claim)
    requires 0 <= c.distribution < |f.distributions|
    ensures c.exception.FirstHome? && f.distributions[c.distribution].plan.EmployerPlan? ==> ClaimAlone(f, c) == 0
    ensures c.exception.SeparationFromService? && f.distributions[c.distribution].plan.IndividualRetirementPlan? ==> ClaimAlone(f, c) == 0
  {}

  // § 4973(a) states two percentages. The form takes one, “6% (0.06) of the smaller of” the two amounts.
  lemma Theorem_FormLine17IsTheStatutesTax(excess: Dollars, value: Dollars)
    ensures Clause_4973_a_Tax(excess, value) == RoundRatio(EXCESS_RATE_4973a.value * Min(Pos(excess), Pos(value)), PERCENT)
  {
    if Pos(excess) <= Pos(value) {
      RoundRatioMonotone(EXCESS_RATE_4973a.value * Pos(excess), VALUE_CAP_RATE_4973a.value * Pos(value), PERCENT);
    } else {
      RoundRatioMonotone(VALUE_CAP_RATE_4973a.value * Pos(value), EXCESS_RATE_4973a.value * Pos(excess), PERCENT);
    }
  }

  // Worked examples.

  const EXAMPLE_IRA_PAID := StatuteNumber(3200, "(taxable part is $500) . . . . . . . . . . . . . . . . . . 3,200", IrsSourceIds.CORPUS_irs_pub_970_2025__figuring_the_amount_not__b03)
  const EXAMPLE_IRA_TAXABLE := StatuteNumber(500, "taxable part of their IRA distribution ($500)", IrsSourceIds.CORPUS_irs_pub_970_2025__figuring_the_amount_not__b03)
  const EXAMPLE_EXPENSES := StatuteNumber(800, "AQEE ($800) is more than", IrsSourceIds.CORPUS_irs_pub_970_2025__figuring_the_amount_not__b03)
  const EXAMPLE_IRA_TAXABLE_2 := StatuteNumber(1000, "The taxable part of the teacher’s IRA distribution ($1,000)", IrsSourceIds.CORPUS_irs_pub_970_2025__figuring_the_amount_not__b04)
  const EXAMPLE_IRA_TAXED_2 := StatuteNumber(200, "tional tax on $200, the taxable part", IrsSourceIds.CORPUS_irs_pub_970_2025__figuring_the_amount_not__b04)

  // Pub. 970, chapter 8: $3,200 paid from an IRA and $800 of expenses. With $500 taxable, no part takes the
  // tax. With $1,000 taxable, $200 does.
  lemma Example_Pub970_EducationExpenses()
    ensures Clause_72t_1_IncomeExcepted(EXAMPLE_IRA_TAXABLE.value, EXAMPLE_EXPENSES.value, EXAMPLE_IRA_PAID.value,
              ACTIVE_EXCEPTED_INCOME_RULE.chosen) == EXAMPLE_IRA_TAXABLE.value
    ensures EXAMPLE_IRA_TAXABLE_2.value
              - Clause_72t_1_IncomeExcepted(EXAMPLE_IRA_TAXABLE_2.value, EXAMPLE_EXPENSES.value, EXAMPLE_IRA_PAID.value,
                  ACTIVE_EXCEPTED_INCOME_RULE.chosen) == EXAMPLE_IRA_TAXED_2.value
  {}

  const EXAMPLE_CONTRIBUTED := StatuteNumber(7500, "you contributed $7,500", IrsSourceIds.CORPUS_irs_pub_590a_2025__tax_on_excess_contributions__b01)
  const EXAMPLE_EXCESS_TAX := StatuteNumber(30, "$30", IrsSourceIds.CORPUS_irs_pub_590a_2025__tax_on_excess_contributions__b01)

  // Pub. 590-A: $7,500 contributed under a $7,000 limit is an excess of $500 and a tax of $30.
  lemma Example_Pub590A_ExcessContribution(value: Dollars)
    requires value >= EXAMPLE_CONTRIBUTED.value
    ensures
      var excess := EXAMPLE_CONTRIBUTED.value - Clause_219_b_5_DeductibleAmount(TAX_YEAR, false);
      Clause_4973_a_Tax(excess, value) == EXAMPLE_EXCESS_TAX.value
  {
    var excess := EXAMPLE_CONTRIBUTED.value - Clause_219_b_5_DeductibleAmount(TAX_YEAR, false);
    Theorem_FormLine17IsTheStatutesTax(excess, value);
  }

  const EXAMPLE_1998_MAXIMUM := StatuteNumber(2000, "C's total IRA contributions do not exceed $2,000", IrsSourceIds.CFR_s1_408a_3__qa3_d_ex4)
  const EXAMPLE_1998_INCOME := StatuteNumber(100000, "modified AGI of $100,000", IrsSourceIds.CFR_s1_408a_3__qa3_d_ex4)
  const EXAMPLE_1998_LIMIT := StatuteNumber(1340, "maximum Roth IRA contribution of $1,340", IrsSourceIds.CFR_s1_408a_3__qa3_d_ex4)

  // 26 CFR § 1.408A-3, A-3(d), Example 4: modified AGI of $100,000 in 1998, a limit of $1,340.
  lemma Example_Regulation_PhasedOutLimit()
    ensures forall reading, rounding :: Clause_408A_c_3_A_ReducedLimit(EXAMPLE_1998_MAXIMUM.value, EXAMPLE_1998_INCOME.value,
              ROTH_START_OTHER_408Ac3.value, ROTH_RANGE_408Ac3.value, ROTH_RATIO_PLACES_AT_LEAST, reading, rounding) == EXAMPLE_1998_LIMIT.value
  {}

  const EXAMPLE_2025_INCOME := StatuteNumber(151000, "1. 151,000", IrsSourceIds.CORPUS_irs_pub_590a_2025__worksheet_2_2_example_illustrated__b01)
  const EXAMPLE_2025_LIMIT := StatuteNumber(6540, "8. 6,540", IrsSourceIds.CORPUS_irs_pub_590a_2025__worksheet_2_2_example_illustrated__b02)

  // Pub. 590-A, Worksheet 2-2: modified AGI of $151,000, a limit of $6,540. The text beside the worksheet
  // says $6,530; the statute gives the worksheet's amount.
  lemma Example_Pub590A_Worksheet2_2()
    ensures forall reading, rounding :: Clause_408A_c_3_A_ReducedLimit(DEDUCTIBLE_AMOUNT_2025.value, EXAMPLE_2025_INCOME.value,
              Clause_408A_c_3_B_Start(TAX_YEAR, false), ROTH_RANGE_408Ac3.value, ROTH_RATIO_PLACES_AT_LEAST, reading, rounding) == EXAMPLE_2025_LIMIT.value
  {}

  // The published 2025 amounts follow the rules that index them.
  lemma Theorem_PublishedAmountsFollowTheIndexingRules()
    ensures DEDUCTIBLE_AMOUNT_2025.value > DEDUCTIBLE_AMOUNT_219b5A.value && DEDUCTIBLE_AMOUNT_2025.value % DEDUCTIBLE_ROUNDING_219b5C.value == 0
    ensures Clause_219_b_5_DeductibleAmount(TAX_YEAR, true) == LIMIT_AT_50_2025.value
    ensures ABUSE_LIMIT_2025.value > ABUSE_LIMIT_t2K.value && ABUSE_LIMIT_2025.value % ABUSE_ROUNDING_t2K.value == 0
    ensures (ROTH_START_JOINT_2025.value - ROTH_START_JOINT_408Ac3.value) % ROTH_INDEX_ROUNDING_408Ac3.value == 0
    ensures (ROTH_START_OTHER_2025.value - ROTH_START_OTHER_408Ac3.value) % ROTH_INDEX_ROUNDING_408Ac3.value == 0
  {}

  // § 408A(c)(3)(A): “reduced”. The income never lifts the limit, also when the compensation is under $200.
  lemma Theorem_TheReducedLimitIsNotOverTheMaximum(maximum: Dollars, income: Dollars, start: Dollars, range: Dollars, places: nat, reading: RothRatioReading)
    requires range > 0
    ensures Clause_408A_c_3_A_ReducedLimit(maximum, income, start, range, places, reading, ReductionRoundedDown) <= Pos(maximum)
  {
    if start < income < start + range {
      var ratio := Clause_408A_c_3_A_Ratio(income - start, range, places, reading);
      DivideNonNeg(Pos(maximum) * ratio.part, ratio.whole * REDUCTION_STEP_219g2C.value);
    }
  }

  lemma DivideNonNeg(n: int, d: int)
    requires n >= 0 && d > 0
    ensures FloorDiv(n, d) >= 0
  {}

  // Where the two readings of a conflict agree.

  // With 10 times `tens` as the maximum, to round the reduction down is to round the limit up.
  lemma Conflict_TenDollars_DiffersOnlyForAnOddMaximum(tens: nat, ratio: Ratio)
    requires IsFromZeroToOne(ratio)
    ensures Clause_219_g_2_C_Reduced(tens * REDUCTION_STEP_219g2C.value, ratio, ReductionRoundedDown)
         == Clause_219_g_2_C_Reduced(tens * REDUCTION_STEP_219g2C.value, ratio, LimitRoundedUp)
  {
    var step := REDUCTION_STEP_219g2C.value;
    var whole := ratio.whole * step;
    var off := tens * step * ratio.part;
    var left := tens * step * (ratio.whole - ratio.part);
    assert left == tens * whole - off;
    assert left >= 0;
    CeilOfTheRest(tens, off, whole);
    assert CeilDiv(left, whole) * step == (tens - FloorDiv(off, whole)) * step;
  }

  lemma CeilOfTheRest(q: int, off: int, d: int)
    requires d > 0 && q * d - off >= 0
    ensures CeilDiv(q * d - off, d) == q - FloorDiv(off, d)
  {
    var down := off / d;
    var rest := off % d;
    assert off == down * d + rest;
    assert (q - down) * d == q * d - down * d;
    QuotientIs(q * d - off + d - 1, d, q - down, d - 1 - rest);
  }

  lemma QuotientIs(n: int, d: int, q: int, rest: int)
    requires d > 0 && n == q * d + rest && 0 <= rest < d
    ensures n / d == q
  {
    var other := n / d;
    assert n == other * d + n % d && 0 <= n % d < d;
    if other > q {
      assert (other - q - 1) * d >= 0;
      assert (other - q) * d == (other - q - 1) * d + d;
    } else if other < q {
      assert (q - other - 1) * d >= 0;
      assert (q - other) * d == (q - other - 1) * d + d;
    }
  }

  lemma Conflict_Age55_DiffersOnlyInTheYearOfTheBirthday(e: Exception)
    requires e.SeparationFromService? && !e.publicSafetyOrFirefighter
    requires e.ageAtSeparation >= AGE_t2Av.value || e.ageAtEndOfThatYear < AGE_t2Av.value
    requires e.ageAtSeparation <= e.ageAtEndOfThatYear
    ensures Clause_72t_2_A_v_SeparationQualifies(e, SeparatedInOrAfterTheYear)
         == Clause_72t_2_A_v_SeparationQualifies(e, ReachedBeforeSeparation)
  {}

  lemma Conflict_ExceptedIncome_DiffersOnlyForAPartWithBasis(income: Dollars, part: Dollars, whole: Dollars)
    requires 0 <= income <= whole && 0 <= part <= whole
    requires income == whole || part == whole || part == 0
    ensures Clause_72t_1_IncomeExcepted(income, part, whole, IncomeBeforeBasis)
         == Clause_72t_1_IncomeExcepted(income, part, whole, SameShareOfIncome)
  {
    if income == whole && 0 < part < whole {
      assert RoundRatio(whole * part, whole) == part by { WholeTimesPart(whole, part); }
    }
  }

  lemma WholeTimesPart(whole: int, part: int)
    requires whole > 0
    ensures RoundRatio(whole * part, whole) == part
  {
    var doubled := whole + whole;
    assert (whole * part) + (whole * part) + whole == doubled * part + whole;
    var sum := doubled * part + whole;
    var quotient := sum / doubled;
    assert doubled * quotient + sum % doubled == sum;
    var gap := quotient - part;
    assert doubled * gap == whole - sum % doubled;
    if gap >= 1 {
      assert doubled * gap >= doubled;
    } else if gap <= -1 {
      assert doubled * gap <= -doubled;
    }
  }

  lemma Conflict_PriorExcess_DiffersOnlyWithNoTaxLastYear(prior: PriorExcess)
    requires prior.wasTaxed || prior.amount <= 0
    ensures Clause_4973_b_2_PriorExcess(prior, AlwaysCarried) == Clause_4973_b_2_PriorExcess(prior, CarriedOnlyWhenTaxed)
  {}

  lemma Conflict_EntireBalance_DiffersOnlyAfterALoss(f: Facts)
    requires !f.rothEntireBalanceWithdrawn || f.rothDistributions >= f.rothPrior.amount
    ensures Clause_4973_f_2_A_Distributions(f, AmountDistributed) == Clause_4973_f_2_A_Distributions(f, AtLeastThePriorExcess)
  {}

  lemma Conflict_RothRoom_DiffersOnlyWithTraditionalContributions(f: Facts, places: nat)
    requires f.traditionalContributions <= 0
    ensures Clause_4973_f_2_B_Room(f, places, TraditionalCountedOnce) == Clause_4973_f_2_B_Room(f, places, TraditionalCountedTwice)
  {}

  lemma Conflict_Archer_DiffersOnlyWithAnEmployerContribution(f: Facts)
    requires f.archerEmployerContributions <= 0 && !f.archerSpouseHasEmployerContributions
    ensures Clause_4973_d_1_ArcherExcess(f, NotDeductible) == Clause_4973_d_1_ArcherExcess(f, OverTheLimit)
  {}

  lemma Conflict_ArcherLimit_DiffersOnlyUnderTheLimit(f: Facts)
    requires f.archerCompensation >= f.archerMonthlyLimit
    ensures Clause_220_b_ArcherLimit(f, MonthlyLimitsOnly) == Clause_220_b_ArcherLimit(f, CompensationToo)
  {}

  lemma Conflict_Waiver_DiffersOnlyWithAWaiver(required: Dollars, distributed: Dollars, rate: int)
    ensures Clause_4974_a_Tax(required, distributed, 0, rate, RateOnWhatIsNotWaived)
         == Clause_4974_a_Tax(required, distributed, 0, rate, ShortfallOnTheTaxLine)
  {}
}
