/*
 * IRC § 469, passive activity losses: which losses a return may deduct, the $25,000 allowance for
 * rental real estate, and how the disallowed loss is shared among activities (Form 8582, 2025).
 *
 * The facts are the taxpayer's activities. The module sorts them into passive and not passive, nets
 * them, figures the allowance with modified adjusted gross income, shares the allowance and the
 * disallowed loss, and compares each amount with the return.
 *
 * `IRC_469_PassiveCredits` checks the credits of § 469 (Form 8582-CR). The two modules share
 * §§ 469(a), (b), (d), (i)(1), (i)(2), (i)(3)(A), (i)(3)(E) and (i)(5). By § 469(i)(3)(D) the loss uses the
 * $25,000 first, and that module takes the amount used here, Form 8582 line 9, as an input.
 */

include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"

module IRC_469_PassiveLoss {
  import opened TaxCore
  import IrsSourceIds

  // ---------------------------------------------------------------------------
  // Numbers, each as its own block prints it (checked by checkNumbers.mjs)
  // ---------------------------------------------------------------------------

  const ALLOWANCE_i2 := StatuteNumber(25000, "shall not exceed $25,000", IrsSourceIds.USC_s469__i_2)
  const REDUCTION_RATE_i3A := StatuteNumber(50, "by 50 percent of the amount by which the adjusted gross income", IrsSourceIds.USC_s469__i_3_A)
  const THRESHOLD_i3A := StatuteNumber(100000, "for the taxable year exceeds $100,000", IrsSourceIds.USC_s469__i_3_A)
  const ALLOWANCE_SEPARATE_i5Ai := StatuteNumber(12500, "“$12,500” for “$25,000” each place it appears", IrsSourceIds.USC_s469__i_5)
  const THRESHOLD_SEPARATE_i5Aii := StatuteNumber(50000, "“$50,000” for “$100,000” in paragraph (3)(A)", IrsSourceIds.USC_s469__i_5)
  const HOURS_c7Bii := StatuteNumber(750, "performs more than 750 hours of services", IrsSourceIds.USC_s469__c_7_B)

  // 26 CFR § 1.469-1T(e)(3)(ii)(A) says "seven days or less" in words; the instructions print the digit.
  const SHORT_USE_DAYS := StatuteNumber(7, "7 days or less, or", IrsSourceIds.CORPUS_irs_8582_inst_2025__rental_activities__b01)
  const SERVICED_USE_DAYS := StatuteNumber(30, "is 30 days or less, and significant personal services", IrsSourceIds.CFR_s1_469_1t__e_3_ii_B)

  // Form 8582 line 5, for the lemma that compares line 8 with the statute.
  const FORM_LINE_5 := StatuteNumber(150000, "5 Enter $150,000", IrsSourceIds.CORPUS_irs_8582_face_2025__face_part_ii__b01)
  const FORM_LINE_5_SEPARATE := StatuteNumber(75000, "enter $75,000 on line 5", IrsSourceIds.CORPUS_irs_8582_inst_2025__line_5__b01)

  // 26 CFR § 1.469-1T(f)(2)(i)(D) Example 1, for a lemma.
  const EXAMPLE_LOSS_A := StatuteNumber(9000, "($9,000) | ($16,000) | $4,000 | ($21,000)", IrsSourceIds.CFR_s1_469_1t__f_2_i_D_ex1)
  const EXAMPLE_LOSS_B := StatuteNumber(16000, "($9,000) | ($16,000) | $4,000 | ($21,000)", IrsSourceIds.CFR_s1_469_1t__f_2_i_D_ex1)
  const EXAMPLE_DISALLOWED := StatuteNumber(21000, "taxpayer's $21,000 passive activity loss", IrsSourceIds.CFR_s1_469_1t__f_2_i_D_ex1)
  const EXAMPLE_SHARE_A := StatuteNumber(7560, "A: $21,000 × $9,000/$25,000 | $7,560", IrsSourceIds.CFR_s1_469_1t__f_2_i_D_ex1)
  const EXAMPLE_SHARE_B := StatuteNumber(13440, "B: $21,000 × $16,000/$25,000 | $13,440", IrsSourceIds.CFR_s1_469_1t__f_2_i_D_ex1)

  // ---------------------------------------------------------------------------
  // Conflicts between the official texts
  // ---------------------------------------------------------------------------

  // § 469(i)(3)(E): the deductions that modified adjusted gross income leaves out.
  datatype ModifiedAgiReading = DeductionsTheStatuteLists | AlsoHalfOfSelfEmploymentTax

  const ACTIVE_MODIFIED_AGI_RULE: RuleChoice<ModifiedAgiReading> := RuleChoice(
    "469-I3E-SELF-EMPLOYMENT-TAX",
    DeductionsTheStatuteLists,
    AlsoHalfOfSelfEmploymentTax,
    IrsSourceIds.USC_s469__i_3_E,
    IrsSourceIds.CORPUS_irs_8582_inst_2025__line_6__b01,
    "The statute leaves out the deductions under sections 219, 221 and 250. The 2025 instructions also leave out the deduction for half of self-employment tax, section 164(f), which the statute does not list. No regulation adds it. The IRS took it off the list for 2026 and later years, and names no change of the law. The instructions give a higher modified adjusted gross income, so a smaller allowance."
  )

  // § 469(i)(1): the part of the passive activity loss that is attributable to rental real estate.
  datatype AttributableReading = NetLossOfTheRentals | RatableShareOfTheLoss

  const ACTIVE_ATTRIBUTABLE_RULE: RuleChoice<AttributableReading> := RuleChoice(
    "469-I1-ATTRIBUTABLE",
    NetLossOfTheRentals,
    RatableShareOfTheLoss,
    IrsSourceIds.USC_s469__i_1,
    IrsSourceIds.USC_s469__i_1,
    "The statute does not say how much of the loss is attributable to the rentals when another activity has a loss too. Form 8582 lines 1d, 3 and 4 net the rentals with active participation first, then use other passive income against them, and take the smaller amount. A ratable share is the other reading. The regulations point to rules to be contained in 1.469-9T, and the library holds no such section."
  )

  // § 469(j)(4), between activities: a loss of this year and a carried loss of one activity.
  datatype LossOfActivityReading = OneNetLossForEachActivity | OneLossForEachPartOfForm8582

  const ACTIVE_LOSS_OF_ACTIVITY_RULE: RuleChoice<LossOfActivityReading> := RuleChoice(
    "469-J4-LOSS-FROM-AN-ACTIVITY",
    OneNetLossForEachActivity,
    OneLossForEachPartOfForm8582,
    IrsSourceIds.CFR_s1_469_1t__f_2_i_B,
    IrsSourceIds.CORPUS_irs_8582_inst_2025__part_vii_allocation_of_unallowed_losses__b01,
    "The regulation shares the disallowed loss by the loss of each activity: its deductions less its income. Form 8582 puts a loss carried from a year without active participation in Part V and this year's amounts in Part IV, and Part VII takes the loss of each part. They differ when the activity has income this year in Part IV and a carried loss in Part V."
  )

  // § 469(j)(4), within an activity: a loss that two forms report.
  datatype WithinActivityReading = EachDeductionByItsAmount | EachFormByItsNetLoss

  const ACTIVE_WITHIN_ACTIVITY_RULE: RuleChoice<WithinActivityReading> := RuleChoice(
    "469-J4-WITHIN-ACTIVITY",
    EachDeductionByItsAmount,
    EachFormByItsNetLoss,
    IrsSourceIds.CFR_s1_469_1t__f_2_ii_A,
    IrsSourceIds.CORPUS_irs_8582_inst_2025__part_ix_activities_with_losses_reported_on_two__b03,
    "The regulation disallows the same part of each deduction of the activity. Form 8582 Part IX first takes the activity's income on a form off the losses on that form, and shares by what is left. The total is the same. The parts differ when the activity has income on one of the forms."
  )

  // § 469(g)(1)(A): the column of Schedule E line 28 for a loss that a full disposition releases.
  datatype ReleasedLossColumn = PassiveColumnG | NonpassiveColumnI

  const ACTIVE_RELEASED_COLUMN_RULE: RuleChoice<ReleasedLossColumn> := RuleChoice(
    "469-G1-SCHEDULE-E-COLUMN",
    PassiveColumnG,
    NonpassiveColumnI,
    IrsSourceIds.CORPUS_irs_1040se_inst_2025__prior_year_unallowed_losses_from_a_passive__b01,
    IrsSourceIds.USC_s469__g_1,
    "The statute treats the released loss as a loss that is not from a passive activity, and the worked example of the Form 8582 instructions enters it in column (i), nonpassive loss. The Schedule E instructions put the prior-year part in column (g), passive loss. No line after the columns differs. The statute names no column, and section 6011(a) leaves the entries on a return to the forms, so the instructions of Schedule E decide the entry."
  )

  function Conflict<T>(rule: RuleChoice<T>, kind: string, chosen: string, rejected: string, scope: string): RuleConflictRecord {
    RuleConflictRecord(rule.id, "IRC_469_PassiveLoss", kind, chosen, rejected, rule.chosenSource, rule.rejectedSource, scope, rule.reason)
  }

  function ConflictRecords(): seq<RuleConflictRecord> {
    [
      Conflict(ACTIVE_MODIFIED_AGI_RULE, "partial_conflict",
        "Only the deductions the statute lists", "Also half of self-employment tax",
        "Self-employment tax, a rental loss with active participation, and income between $100,000 and $150,000"),
      Conflict(ACTIVE_ATTRIBUTABLE_RULE, "choice",
        "The net loss of the rentals, up to the passive activity loss", "A ratable share of the passive activity loss",
        "A rental loss with active participation, another passive loss, and other passive income"),
      Conflict(ACTIVE_LOSS_OF_ACTIVITY_RULE, "partial_conflict",
        "One net loss for each activity", "The loss of each part of Form 8582",
        "A rental with income this year and a loss carried from a year without active participation, and another losing activity"),
      Conflict(ACTIVE_WITHIN_ACTIVITY_RULE, "partial_conflict",
        "The same part of each deduction", "By the net loss on each form",
        "An activity with income on Schedule E and a loss on Form 4797"),
      Conflict(ACTIVE_RELEASED_COLUMN_RULE, "form_mechanics",
        "Schedule E line 28 column (g)", "Schedule E line 28 column (i)",
        "A partnership interest that was sold in full, with an overall loss")
    ]
  }

  // ---------------------------------------------------------------------------
  // Facts and return
  // ---------------------------------------------------------------------------

  // What the taxpayer does. Only the use of tangible property can be a rental activity (§ 469(j)(8)).
  datatype ActivityKind = TradeOrBusiness | UseOfRealEstate | UseOfPersonalProperty | PortfolioInvestment

  // The average period of customer use, when a rental to short-term guests states it.
  datatype CustomerUse = LongTerm | AverageDays(days: int)

  // Rules of the regulations that take net income out of passive income.
  datatype IncomeRule =
    | StaysPassive
    | NetIncomeIsNonpassive     // 26 CFR §§ 1.469-2T(f)(3), 1.469-2(f)(5), (f)(6): land, development, self-rental
    | SignificantParticipation  // 26 CFR § 1.469-2T(f)(2)

  datatype Disposition =
    | Kept
    | SoldInFull                                                    // § 469(g)(1)(A): all gain or loss recognized
    | SoldToRelatedPerson                                           // § 469(g)(1)(B)
    | SoldOnInstallments(gainThisYear: Dollars, gainNotYetRecognized: Dollars)  // § 469(g)(3), at the start of the year

  // One item for each form that reports a part of the activity. The first is its own schedule.
  datatype Item = Item(
    income: Dollars,
    deductions: Dollars,        // Of this year, after §§ 704(d), 1366(d) and 465 (IRC_1366_704d, IRC_465)
    carriedLoss: Dollars        // Disallowed under § 469 in earlier years (§ 469(b))
  )

  datatype Activity = Activity(
    kind: ActivityKind,
    customerUse: CustomerUse,
    significantServices: bool,          // With an average use of 30 days or less
    otherRentalException: bool,         // 26 CFR § 1.469-1T(e)(3)(ii)(C) to (F), a stated answer
    homeUnder280A: bool,                // § 280A(d)(1); IRC_280A_HomeOfficeRental checks the days
    materiallyParticipated: bool,
    activelyParticipated: bool,
    activelyParticipatedThen: bool,     // Also in the year the carried loss arose
    limitedPartner: bool,
    incomeRule: IncomeRule,
    disposition: Disposition,
    onScheduleELine28: bool,            // A partnership, whose losses line 28 puts in column (g) or (i)
    items: seq<Item>
  )

  datatype Facts = Facts(
    filingStatus: FilingStatus,
    livedApartAllYear: bool,
    realEstateProfessional: bool,       // § 469(c)(7)(B), the stated answer of the taxpayer or spouse
    activities: seq<Activity>,
    adjustedGrossIncome: Dollars,       // As the return reports it (IRC_062_Adjustments)
    taxableSocialSecurity: Dollars,     // § 86 (IRC_086_SocialSecurity)
    excludedBondInterest: Dollars,      // § 135, Form 8815
    excludedAdoptionBenefits: Dollars,  // § 137, Form 8839
    retirementDeduction: Dollars,       // § 219, with § 501(c)(18) plans by § 219(e)(2)
    studentLoanInterest: Dollars,       // § 221
    section250Deduction: Dollars,       // § 250
    halfSelfEmploymentTax: Dollars      // § 164(f) (IRC_1401_SelfEmployment)
  )

  // Part II of Form 8582. Lines 5 and 7 are steps.
  datatype PartII = Skipped | Completed(modifiedAgi: Dollars, ceiling: Dollars, allowance: Dollars)

  datatype Form8582 =
    | NotFiled
    | Filed(rentalNet: Dollars, combined: Dollars, partII: PartII, allowed: Dollars)  // Lines 1d, 3, 6 to 9, 11

  // What the return shows for one activity.
  datatype Result = Result(
    allowance: Dollars,                 // Form 8582 Part VI column (c)
    unallowed: Dollars,                 // Part VII column (c)
    unallowedOfItem: seq<Dollars>,      // Part IX column (d), or the whole amount on one form
    netOnSchedule: Dollars,             // Its own schedule: income less the allowed losses
    passiveLossColumn: Dollars          // Schedule E line 28 column (g); 0 for any other activity
  )

  datatype ReturnSnapshot = ReturnSnapshot(form8582: Form8582, results: seq<Result>)

  predicate ValidActivity(a: Activity) {
    && |a.items| > 0
    && (forall i :: 0 <= i < |a.items| ==>
          a.items[i].income >= 0 && a.items[i].deductions >= 0 && a.items[i].carriedLoss >= 0)
    && (a.disposition.SoldOnInstallments? ==>
          0 <= a.disposition.gainThisYear <= a.disposition.gainNotYetRecognized && a.disposition.gainNotYetRecognized > 0)
  }

  predicate ValidFacts(f: Facts) {
    forall i :: 0 <= i < |f.activities| ==> ValidActivity(f.activities[i])
  }

  // ---------------------------------------------------------------------------
  // Subsections (c), (e), (j)(8) and (j)(10): passive activities
  // ---------------------------------------------------------------------------

  // § 469(j)(8): "payments are principally for the use of tangible property", with the exceptions of
  // 26 CFR § 1.469-1T(e)(3)(ii).
  predicate Clause_469_j_8_IsRentalActivity(a: Activity) {
    && (a.kind.UseOfRealEstate? || a.kind.UseOfPersonalProperty?)
    && !a.otherRentalException
    && match a.customerUse
       case LongTerm => true
       case AverageDays(days) =>
         days > SHORT_USE_DAYS.value && !(days <= SERVICED_USE_DAYS.value && a.significantServices)
  }

  // § 469(c)(7)(A)(i): paragraph (2) does not apply to the rental real estate of a real estate professional.
  predicate Clause_469_c_7_A_ProfessionalRental(f: Facts, a: Activity) {
    f.realEstateProfessional && a.kind.UseOfRealEstate? && Clause_469_j_8_IsRentalActivity(a)
  }

  // § 469(c)(1), (2) and (4), without portfolio income (§ 469(e)(1)) and without a dwelling unit to
  // which § 280A(c)(5) applies: its items "shall not be taken into account" (§ 469(j)(10)).
  predicate Clause_469_c_IsPassive(f: Facts, a: Activity) {
    && !a.kind.PortfolioInvestment?
    && !a.homeUnder280A
    && (if Clause_469_j_8_IsRentalActivity(a) && !Clause_469_c_7_A_ProfessionalRental(f, a)
        then true
        else !a.materiallyParticipated)
  }

  // ---------------------------------------------------------------------------
  // Amounts of one activity
  // ---------------------------------------------------------------------------

  function NetOfThisYear(a: Activity): Dollars {
    SumSeq(seq(|a.items|, i requires 0 <= i < |a.items| => a.items[i].income - a.items[i].deductions))
  }

  // § 469(b): a disallowed loss is "a deduction ... allocable to such activity in the next taxable year".
  function Clause_469_b_CarriedLoss(a: Activity): Dollars {
    SumSeq(seq(|a.items|, i requires 0 <= i < |a.items| => a.items[i].carriedLoss))
  }

  function Net(a: Activity): Dollars {
    NetOfThisYear(a) - Clause_469_b_CarriedLoss(a)
  }

  // § 469(g)(3): "the same ratio to all such losses as the gain recognized on such sale during such
  // taxable year bears to the gross profit". `loss` is what earlier years did not release, so the gain
  // that earlier years did not recognize is the denominator (see InstallmentFractionsAgree).
  function Clause_469_g_3_InstallmentPart(loss: Dollars, gainThisYear: Dollars, gainNotYetRecognized: Dollars): Dollars
    requires gainNotYetRecognized > 0
  {
    RoundRatio(loss * gainThisYear, gainNotYetRecognized)
  }

  // § 469(g)(1)(A) and (B): the loss that a disposition of the entire interest takes out of this section.
  // The statute releases the loss above the net income of the other passive activities. The loss up to
  // that income is allowed against it, so the whole loss is allowed (see ReleaseLeavesTheSameLoss).
  function Clause_469_g_1_ReleasedLoss(a: Activity): Dollars
    requires ValidActivity(a)
  {
    match a.disposition
    case Kept => 0
    case SoldToRelatedPerson => 0
    case SoldInFull => Pos(-Net(a))
    case SoldOnInstallments(now, left) => Clause_469_g_3_InstallmentPart(Pos(-Net(a)), now, left)
  }

  // ---------------------------------------------------------------------------
  // Subsection (d)(1): the passive activity loss
  // ---------------------------------------------------------------------------

  // 26 CFR § 1.469-2T(f)(2)(i): income above deductions from all significant participation activities.
  function Clause_SignificantParticipationExcess(f: Facts): Dollars {
    Pos(SumSeq(seq(|f.activities|, i requires 0 <= i < |f.activities| =>
      var a := f.activities[i];
      if a.incomeRule.SignificantParticipation? && Clause_469_c_IsPassive(f, a) then Net(a) else 0)))
  }

  // § 469(f)(1): the carried loss of a former passive activity is "offset against the income from such
  // activity", and what remains "shall continue to be treated as arising from a passive activity".
  function Clause_469_f_1_RemainingLoss(a: Activity): Dollars {
    Pos(Clause_469_b_CarriedLoss(a) - Pos(NetOfThisYear(a)))
  }

  /*
   * What the activity adds to the income (above 0) or the losses (below 0) of subsection (d)(1).
   *   - Not passive this year: only the rest of a carried loss.
   *   - Sold in full with a loss: the part that subsection (g) does not release.
   *   - Net income that the regulations treat as nonpassive: none of it.
   *   - Significant participation activities with an excess: together they have neither income nor a loss
   *     (26 CFR § 1.469-1T(f)(2)(i)(C)).
   */
  function Clause_469_d_1_PassiveNet(f: Facts, a: Activity): Dollars
    requires ValidActivity(a)
  {
    if !a.disposition.Kept? && Net(a) < 0 then
      if Clause_469_c_IsPassive(f, a) || Clause_469_b_CarriedLoss(a) > 0
      then Clause_469_g_1_ReleasedLoss(a) + Net(a)
      else 0
    else if !Clause_469_c_IsPassive(f, a) then
      -Clause_469_f_1_RemainingLoss(a)
    else if a.incomeRule.NetIncomeIsNonpassive? then
      Min(Net(a), 0)
    else if a.incomeRule.SignificantParticipation? && Clause_SignificantParticipationExcess(f) > 0 then
      0
    else
      Net(a)
  }

  // § 469(d)(1): "the aggregate losses from all passive activities" against "the aggregate income".
  // Below 0 on Form 8582 line 3 is a loss.
  function Combined(f: Facts): Dollars
    requires ValidFacts(f)
  {
    SumSeq(seq(|f.activities|, i requires 0 <= i < |f.activities| => Clause_469_d_1_PassiveNet(f, f.activities[i])))
  }

  function Clause_469_d_1_PassiveActivityLoss(f: Facts): Dollars
    requires ValidFacts(f)
  {
    Pos(-Combined(f))
  }

  // ---------------------------------------------------------------------------
  // Subsection (i): the allowance for rental real estate
  // ---------------------------------------------------------------------------

  // § 469(i)(5)(B): "This subsection shall not apply to a taxpayer who" files a separate return and
  // "does not live apart from his spouse at all times during such taxable year".
  predicate Clause_469_i_5_B_SubsectionApplies(f: Facts) {
    f.filingStatus != MFS || f.livedApartAllYear
  }

  // § 469(i)(1) and (6)(C): a rental real estate activity in which the individual actively participated;
  // an interest as a limited partner does not count.
  predicate Clause_469_i_6_ActivelyParticipates(f: Facts, a: Activity) {
    && Clause_469_i_5_B_SubsectionApplies(f)
    && a.kind.UseOfRealEstate?
    && Clause_469_j_8_IsRentalActivity(a)
    && a.activelyParticipated
    && !a.limitedPartner
  }

  // § 469(i)(1): the part of the activity's passive income or loss that the allowance covers. A carried
  // loss counts only with active participation "in such other taxable year" too.
  function Clause_469_i_1_AllowancePart(f: Facts, a: Activity): Dollars
    requires ValidActivity(a)
  {
    var carried := Clause_469_b_CarriedLoss(a);
    if !Clause_469_i_6_ActivelyParticipates(f, a) then 0
    else if carried == 0 || a.activelyParticipatedThen then Clause_469_d_1_PassiveNet(f, a)
    else if !Clause_469_c_IsPassive(f, a) || (!a.disposition.Kept? && Net(a) < 0) then 0
    else Clause_469_d_1_PassiveNet(f, a) + carried
  }

  // Form 8582 line 1d: the rentals with active participation, combined.
  function RentalNet(f: Facts): Dollars
    requires ValidFacts(f)
  {
    SumSeq(seq(|f.activities|, i requires 0 <= i < |f.activities| => Clause_469_i_1_AllowancePart(f, f.activities[i])))
  }

  function RentalLosses(f: Facts): Dollars
    requires ValidFacts(f)
  {
    SumSeq(seq(|f.activities|, i requires 0 <= i < |f.activities| => Pos(-Clause_469_i_1_AllowancePart(f, f.activities[i]))))
  }

  // § 469(i)(1): "that portion of the passive activity loss ... which is attributable to all rental real
  // estate activities" (Form 8582 line 4).
  function Clause_469_i_1_AttributableLoss(f: Facts): Dollars
    requires ValidFacts(f)
  {
    var loss := Clause_469_d_1_PassiveActivityLoss(f);
    match ACTIVE_ATTRIBUTABLE_RULE.chosen
    case NetLossOfTheRentals => Min(Pos(-RentalNet(f)), loss)
    case RatableShareOfTheLoss =>
      var losses := SumSeq(LossesOfActivities(f));
      if losses > 0 then RoundRatio(loss * RentalLosses(f), losses) else 0
  }

  // § 469(i)(2) and (5)(A)(i).
  function Clause_469_i_2_DollarLimit(f: Facts): Dollars {
    if f.filingStatus == MFS then ALLOWANCE_SEPARATE_i5Ai.value else ALLOWANCE_i2.value
  }

  // § 469(i)(3)(A) and (5)(A)(ii).
  function Clause_469_i_3_A_Threshold(f: Facts): Dollars {
    if f.filingStatus == MFS then THRESHOLD_SEPARATE_i5Aii.value else THRESHOLD_i3A.value
  }

  // § 469(i)(3)(E)(iv), "any loss allowable by reason of subsection (c)(7)": the losses of this year
  // from the rentals of a real estate professional.
  function Clause_469_i_3_E_ProfessionalLosses(f: Facts): Dollars {
    SumSeq(seq(|f.activities|, i requires 0 <= i < |f.activities| =>
      var a := f.activities[i];
      if Clause_469_c_7_A_ProfessionalRental(f, a) && a.materiallyParticipated then Pos(-NetOfThisYear(a)) else 0))
  }

  /*
   * § 469(i)(3)(E): adjusted gross income "determined without regard to" each amount it lists. The
   * return's adjusted gross income already deducts `allowance`, the passive activity loss that the
   * return allowed, so that amount goes back. (Section 85(c) applied to 2020 only.)
   */
  function Clause_469_i_3_E_ModifiedAgi(f: Facts, allowance: Dollars): Dollars {
    f.adjustedGrossIncome
    - f.taxableSocialSecurity
    + f.excludedBondInterest + f.excludedAdoptionBenefits
    + f.retirementDeduction + f.studentLoanInterest + f.section250Deduction
    + allowance + Clause_469_i_3_E_ProfessionalLosses(f)
    + (match ACTIVE_MODIFIED_AGI_RULE.chosen
       case DeductionsTheStatuteLists => 0
       case AlsoHalfOfSelfEmploymentTax => f.halfSelfEmploymentTax)
  }

  // § 469(i)(3)(A): the dollar limit "reduced (but not below zero) by 50 percent" of the excess. The
  // return takes whole dollars, so the result is rounded once (Form 8582 line 8).
  function Clause_469_i_3_A_Ceiling(f: Facts, modifiedAgi: Dollars): Dollars {
    var reductionInHundredths := REDUCTION_RATE_i3A.value * Pos(modifiedAgi - Clause_469_i_3_A_Threshold(f));
    RoundRatio(Pos(PERCENT * Clause_469_i_2_DollarLimit(f) - reductionInHundredths), PERCENT)
  }

  function Clause_469_i_Allowance(f: Facts, allowanceOnReturn: Dollars): Dollars
    requires ValidFacts(f)
  {
    if !Clause_469_i_5_B_SubsectionApplies(f) then 0
    else Min(Clause_469_i_1_AttributableLoss(f),
             Clause_469_i_3_A_Ceiling(f, Clause_469_i_3_E_ModifiedAgi(f, allowanceOnReturn)))
  }

  // ---------------------------------------------------------------------------
  // Subsection (j)(4): the shares of each activity, and of each item within it
  // ---------------------------------------------------------------------------

  /*
   * `printed` is the ratable share `part` / `whole` of `total`, in whole dollars. The law gives an exact
   * fraction, so a share may be rounded up or down, but it is never a dollar away.
   */
  predicate IsRatableShare(printed: Dollars, total: Dollars, part: Dollars, whole: Dollars) {
    if whole <= 0 then printed == 0
    else -whole < printed * whole - total * part < whole
  }

  // 26 CFR § 1.469-1T(f)(2)(i)(B): the "loss from an activity".
  function Clause_469_j_4_LossFromActivity(f: Facts, a: Activity): Dollars
    requires ValidActivity(a)
  {
    var net := Clause_469_d_1_PassiveNet(f, a);
    match ACTIVE_LOSS_OF_ACTIVITY_RULE.chosen
    case OneNetLossForEachActivity => Pos(-net)
    case OneLossForEachPartOfForm8582 =>
      var part := Clause_469_i_1_AllowancePart(f, a);
      Pos(-part) + Pos(part - net)
  }

  function LossesOfActivities(f: Facts): seq<Dollars>
    requires ValidFacts(f)
  {
    seq(|f.activities|, i requires 0 <= i < |f.activities| => Clause_469_j_4_LossFromActivity(f, f.activities[i]))
  }

  // 26 CFR § 1.469-1T(f)(2)(ii)(A): "a ratable portion of each passive activity deduction".
  function Clause_469_j_4_BaseOfItem(item: Item): Dollars {
    match ACTIVE_WITHIN_ACTIVITY_RULE.chosen
    case EachDeductionByItsAmount => item.deductions + item.carriedLoss
    case EachFormByItsNetLoss => Pos(item.deductions + item.carriedLoss - item.income)
  }

  function BasesOfItems(a: Activity): seq<Dollars> {
    seq(|a.items|, i requires 0 <= i < |a.items| => Clause_469_j_4_BaseOfItem(a.items[i]))
  }

  // ---------------------------------------------------------------------------
  // The return
  // ---------------------------------------------------------------------------

  function AllowanceOnReturn(f: Facts, r: ReturnSnapshot): Dollars
    requires ValidFacts(f)
  {
    match r.form8582
    // With no Form 8582 the return shows only what it did not deduct.
    case NotFiled => Clause_469_d_1_PassiveActivityLoss(f) - TotalUnallowed(r)
    case Filed(_, _, Skipped, _) => 0
    case Filed(_, _, Completed(_, _, allowance), _) => allowance
  }

  function TotalUnallowed(r: ReturnSnapshot): Dollars {
    SumSeq(seq(|r.results|, i requires 0 <= i < |r.results| => r.results[i].unallowed))
  }

  // Form 8582 line 10: the net income of each activity on the form, one amount for each form that reports it.
  // An activity that was sold with a loss, or a former passive activity that was sold, is not on the form.
  function PassiveIncomeOnForm(f: Facts, a: Activity): Dollars {
    if !a.disposition.Kept? && (Net(a) < 0 || !Clause_469_c_IsPassive(f, a)) then 0
    else if !Clause_469_c_IsPassive(f, a) then Min(Pos(NetOfThisYear(a)), Clause_469_b_CarriedLoss(a))
    else if a.incomeRule.NetIncomeIsNonpassive? && Net(a) > 0 then 0
    else if a.incomeRule.SignificantParticipation? && Clause_SignificantParticipationExcess(f) > 0 then 0
    else SumSeq(seq(|a.items|, i requires 0 <= i < |a.items| => Pos(a.items[i].income - a.items[i].deductions)))
  }

  function Line10(f: Facts): Dollars {
    SumSeq(seq(|f.activities|, i requires 0 <= i < |f.activities| => PassiveIncomeOnForm(f, f.activities[i])))
  }

  function Dollar(clause: string, reason: string, expected: Dollars, actual: Dollars): seq<ClauseViolation> {
    if expected == actual then [] else [ClauseViolation("IRC_469", clause, reason, expected, actual)]
  }

  function Rule(clause: string, reason: string, holds: bool, actual: Dollars): seq<ClauseViolation> {
    if holds then [] else [ClauseViolation("IRC_469", clause, reason, 0, actual)]
  }

  function CheckForm8582(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    requires ValidFacts(f)
  {
    var allowance := Clause_469_i_Allowance(f, AllowanceOnReturn(f, r));
    match r.form8582
    case NotFiled =>
      Rule("469(a)(1)/Form 8582", "A loss is disallowed, and the return has no Form 8582",
        Clause_469_d_1_PassiveActivityLoss(f) <= allowance, Clause_469_d_1_PassiveActivityLoss(f) - allowance)
    case Filed(rentalNet, combined, partII, allowed) =>
      Dollar("469(i)(1)/line 1d", "Rentals with active participation, combined", RentalNet(f), rentalNet)
      + Dollar("469(d)(1)/line 3", "All passive activities, combined", Combined(f), combined)
      + CheckPartII(f, partII, allowance)
      + Dollar("469(d)(1)/line 11", "Losses allowed: the passive income and the allowance",
          if Combined(f) < 0 then Line10(f) + AllowanceOnReturn(f, r) else 0, allowed)
  }

  function CheckPartII(f: Facts, partII: PartII, allowance: Dollars): seq<ClauseViolation>
    requires ValidFacts(f)
  {
    var needed := Clause_469_i_5_B_SubsectionApplies(f) && Combined(f) < 0 && RentalNet(f) < 0;
    match partII
    case Skipped => Rule("469(i)(5)(B)/Part II", "The return leaves out an allowance it can take", !needed, 0)
    case Completed(modifiedAgi, ceiling, taken) =>
      var expected := Clause_469_i_3_E_ModifiedAgi(f, taken);
      Rule("469(i)(5)(B)/Part II", "The return takes an allowance it cannot take", needed, taken)
      + Dollar("469(i)(3)(E)/line 6", "Modified adjusted gross income", Pos(expected), modifiedAgi)
      + Dollar("469(i)(3)(A)/line 8", "The dollar limit after the reduction", Clause_469_i_3_A_Ceiling(f, expected), ceiling)
      + Dollar("469(i)(1)/line 9", "The allowance for rental real estate", allowance, taken)
  }

  // A share that is off. The expected amount is the exact share, rounded to the nearest dollar.
  function Share(clause: string, reason: string, printed: Dollars, total: Dollars, part: Dollars, whole: Dollars): seq<ClauseViolation> {
    if IsRatableShare(printed, total, part, whole) then []
    else [ClauseViolation("IRC_469", clause, reason, if whole > 0 then RoundRatio(total * part, whole) else 0, printed)]
  }

  // One activity's share of the allowance and of the disallowed loss.
  function CheckShares(f: Facts, r: ReturnSnapshot, a: Activity, result: Result): seq<ClauseViolation>
    requires ValidFacts(f) && ValidActivity(a)
  {
    var allowance := AllowanceOnReturn(f, r);
    var disallowed := Clause_469_d_1_PassiveActivityLoss(f) - Clause_469_i_Allowance(f, allowance);
    (if r.form8582.NotFiled? then [] else
      Share("469(j)(4)/Part VI", "The activity's ratable share of the allowance",
        result.allowance, allowance, Pos(-Clause_469_i_1_AllowancePart(f, a)), RentalLosses(f))
      + Share("469(j)(4)/Part VII", "The activity's ratable share of the disallowed loss",
          result.unallowed, disallowed, Clause_469_j_4_LossFromActivity(f, a) - result.allowance, SumSeq(LossesOfActivities(f)) - allowance))
    + CheckItems(f, a, result)
  }

  function CheckItems(f: Facts, a: Activity, result: Result): seq<ClauseViolation>
    requires ValidFacts(f) && ValidActivity(a)
  {
    if |result.unallowedOfItem| != |a.items| then
      [ClauseViolation("IRC_469", "facts/items", "One unallowed amount for each item", |a.items|, |result.unallowedOfItem|)]
    else
      var own := a.items[0];
      Dollar("469(j)(4)/activity total", "The items' unallowed amounts", result.unallowed, SumSeq(result.unallowedOfItem))
      + CheckItemShares(result.unallowed, result.unallowedOfItem, BasesOfItems(a), SumSeq(BasesOfItems(a)))
      + Dollar("469(a)(1)/schedule", "Income less the allowed losses on the activity's own schedule",
          own.income - own.deductions - own.carriedLoss + result.unallowedOfItem[0], result.netOnSchedule)
      + Dollar("469(g)(1)(A)/line 28", "Passive losses in column (g)",
          PassiveLossColumn(f, a, result.unallowedOfItem[0]), result.passiveLossColumn)
  }

  function CheckItemShares(total: Dollars, printed: seq<Dollars>, bases: seq<Dollars>, whole: Dollars): seq<ClauseViolation>
    requires |printed| == |bases|
  {
    if |printed| == 0 then []
    else
      Share("469(j)(4)/within the activity", "The item's ratable share of the activity's unallowed loss", printed[0], total, bases[0], whole)
      + CheckItemShares(total, printed[1..], bases[1..], whole)
  }

  // Schedule E line 28 column (g). A loss that is not passive is in column (i).
  function PassiveLossColumn(f: Facts, a: Activity, unallowed: Dollars): Dollars
    requires ValidFacts(f) && ValidActivity(a)
  {
    var allowed := Pos(a.items[0].deductions - a.items[0].income) + a.items[0].carriedLoss - unallowed;
    if !a.onScheduleELine28 || !Clause_469_c_IsPassive(f, a) || (a.incomeRule.NetIncomeIsNonpassive? && Net(a) > 0) then 0
    else if Clause_469_g_1_ReleasedLoss(a) == 0 then allowed
    else match ACTIVE_RELEASED_COLUMN_RULE.chosen
      case PassiveColumnG => allowed
      // The released loss is the part above the net income of the other passive activities.
      case NonpassiveColumnI => Min(allowed, Pos(Combined(f)))
  }

  function CheckResults(f: Facts, r: ReturnSnapshot, i: nat): seq<ClauseViolation>
    requires ValidFacts(f) && |r.results| == |f.activities| && i <= |f.activities|
    decreases |f.activities| - i
  {
    if i == |f.activities| then []
    else CheckShares(f, r, f.activities[i], r.results[i]) + CheckResults(f, r, i + 1)
  }

  function Check_IRC_469(f: Facts, r: ReturnSnapshot): seq<ClauseViolation> {
    if !ValidFacts(f) then
      [ClauseViolation("IRC_469", "facts", "An amount is below 0, or an activity has no item", 0, 0)]
    else if |r.results| != |f.activities| then
      [ClauseViolation("IRC_469", "facts/activities", "One result for each activity", |f.activities|, |r.results|)]
    else
      var allowance := AllowanceOnReturn(f, r);
      CheckForm8582(f, r)
      + Dollar("469(a)(1)/unallowed", "The passive activity loss less the allowance",
          Clause_469_d_1_PassiveActivityLoss(f) - Clause_469_i_Allowance(f, allowance), TotalUnallowed(r))
      + (if r.form8582.NotFiled? then [] else
         Dollar("469(j)(4)/Part VI total", "The activities' shares of the allowance", allowance,
           SumSeq(seq(|r.results|, i requires 0 <= i < |r.results| => r.results[i].allowance))))
      + CheckResults(f, r, 0)
  }

  // ---------------------------------------------------------------------------
  // § 469(c)(7)(B): the hours of a real estate professional
  // ---------------------------------------------------------------------------

  // The engine takes the answer, not the hours, so no return reaches this. It is for intake.
  // (i) "more than one-half of the personal services", and (ii) "more than 750 hours of services".
  predicate Clause_469_c_7_B_Qualifies(realPropertyHours: int, otherHours: int) {
    realPropertyHours > otherHours && realPropertyHours > HOURS_c7Bii.value
  }

  // "In the case of a joint return, the requirements ... are satisfied if and only if either spouse
  // separately satisfies such requirements."
  function Check_469_c_7_B(
    realPropertyHours: int, otherHours: int,
    joint: bool, spouseRealPropertyHours: int, spouseOtherHours: int,
    claimed: bool
  ): seq<ClauseViolation> {
    var qualifies := Clause_469_c_7_B_Qualifies(realPropertyHours, otherHours)
      || (joint && Clause_469_c_7_B_Qualifies(spouseRealPropertyHours, spouseOtherHours));
    Rule("469(c)(7)(B)", "The hours do not give the claimed answer", claimed == qualifies, realPropertyHours)
  }

  // ---------------------------------------------------------------------------
  // What the text means
  // ---------------------------------------------------------------------------

  // The statute takes 50 percent of the excess off the limit. Form 8582 lines 5 to 8 take 50 percent of
  // what is left below $150,000. The two agree at every income, also at an odd one such as $100,001.
  lemma CeilingIsFormLine8(f: Facts, modifiedAgi: Dollars)
    requires Clause_469_i_5_B_SubsectionApplies(f)
    ensures var line5 := if f.filingStatus == MFS then FORM_LINE_5_SEPARATE.value else FORM_LINE_5.value;
      var line7 := Pos(line5 - Pos(modifiedAgi));
      Clause_469_i_3_A_Ceiling(f, modifiedAgi)
        == Min(Clause_469_i_2_DollarLimit(f), RoundRatio(REDUCTION_RATE_i3A.value * line7, PERCENT))
  {}

  // § 469(i): the allowance is never above the dollar limit or the passive activity loss, and a married
  // person who files separately and did not live apart all year has none.
  lemma AllowanceLimits(f: Facts, allowance: Dollars)
    requires ValidFacts(f)
    requires ACTIVE_ATTRIBUTABLE_RULE.chosen == NetLossOfTheRentals
    ensures 0 <= Clause_469_i_Allowance(f, allowance) <= Clause_469_i_2_DollarLimit(f)
    ensures Clause_469_i_Allowance(f, allowance) <= Clause_469_d_1_PassiveActivityLoss(f)
    ensures f.filingStatus == MFS && !f.livedApartAllYear ==> Clause_469_i_Allowance(f, allowance) == 0
  {}

  // § 469(g)(1)(A) releases the loss above the net income of the other passive activities. Form 8582
  // leaves the whole loss off the form. The passive activity loss is the same: with the literal text, the
  // loss that stays passive is no more than the income it is set against.
  lemma ReleaseLeavesTheSameLoss(loss: Dollars, netOfOthers: Dollars)
    requires loss >= 0
    ensures var released := Pos(loss - Pos(netOfOthers));
      Pos(-(netOfOthers - (loss - released))) == Pos(-netOfOthers)
  {}

  // § 469(g)(3): the statute's fraction of the first loss is the form's fraction of the loss that is left.
  // Year 1 leaves loss * (profit - gain1) / profit; both sides are multiplied by profit * (profit - gain1).
  lemma InstallmentFractionsAgree(loss: Dollars, profit: Dollars, gain1: Dollars, gain2: Dollars)
    requires 0 <= gain1 < profit
    ensures (loss * (profit - gain1)) * gain2 * profit == (loss * gain2) * (profit * (profit - gain1))
  {
    assert (loss * (profit - gain1)) * gain2 * profit == (loss * gain2) * (profit * (profit - gain1)) by {
      var left := profit - gain1;
      calc {
        (loss * left) * gain2 * profit;
        loss * (left * gain2) * profit;
        (loss * gain2) * left * profit;
        (loss * gain2) * (profit * left);
      }
    }
  }

  // § 469(j)(4): two activities with the same loss carry the same amount, to the dollar.
  lemma EqualLossesShareEqually(first: Dollars, second: Dollars, total: Dollars, loss: Dollars)
    requires loss > 0 && first + second == total
    requires IsRatableShare(first, total, loss, loss + loss) && IsRatableShare(second, total, loss, loss + loss)
    ensures -1 <= first - second <= 1
  {
    assert first * (loss + loss) - total * loss == (first - second) * loss;
    if first - second > 1 {
      var more := first - second - 1 - 1;
      assert more * loss >= 0;
      assert (first - second) * loss == more * loss + loss + loss;
    }
    if first - second < -1 {
      var more := second - first - 1 - 1;
      assert more * loss >= 0;
      assert (first - second) * loss == -(more * loss + loss + loss);
    }
  }

  // 26 CFR § 1.469-1T(f)(2)(i)(D) Example 1.
  lemma RegulationExample1()
    ensures var losses := EXAMPLE_LOSS_A.value + EXAMPLE_LOSS_B.value;
      && IsRatableShare(EXAMPLE_SHARE_A.value, EXAMPLE_DISALLOWED.value, EXAMPLE_LOSS_A.value, losses)
      && IsRatableShare(EXAMPLE_SHARE_B.value, EXAMPLE_DISALLOWED.value, EXAMPLE_LOSS_B.value, losses)
      && EXAMPLE_SHARE_A.value + EXAMPLE_SHARE_B.value == EXAMPLE_DISALLOWED.value
  {}

  // ---------------------------------------------------------------------------
  // Coverage
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<ClauseCitation> {
    [
      ClauseCitation("Clause_469_j_8_IsRentalActivity", [IrsSourceIds.USC_s469__j_8, IrsSourceIds.CFR_s1_469_1t__e_3_ii_A, IrsSourceIds.CFR_s1_469_1t__e_3_ii_B]),
      ClauseCitation("Clause_469_c_7_A_ProfessionalRental", [IrsSourceIds.USC_s469__c_7_A, IrsSourceIds.CFR_s1_469_9__e_1]),
      ClauseCitation("Clause_469_c_IsPassive", [IrsSourceIds.USC_s469__c, IrsSourceIds.USC_s469__c_1, IrsSourceIds.USC_s469__c_2, IrsSourceIds.USC_s469__c_4, IrsSourceIds.USC_s469__e_1, IrsSourceIds.USC_s469__j_10]),
      ClauseCitation("Clause_469_b_CarriedLoss", [IrsSourceIds.USC_s469__b]),
      ClauseCitation("Clause_469_g_3_InstallmentPart", [IrsSourceIds.USC_s469__g_3, IrsSourceIds.CORPUS_irs_8582_inst_2025__former_passive_activities__b02]),
      ClauseCitation("Clause_469_g_1_ReleasedLoss", [IrsSourceIds.USC_s469__g, IrsSourceIds.USC_s469__g_1, IrsSourceIds.CFR_s1_469_2t__d_2_v, IrsSourceIds.CORPUS_irs_8582_inst_2025__reporting_an_entire_disposition_on_form_4797_or__b01]),
      ClauseCitation("Clause_SignificantParticipationExcess", [IrsSourceIds.CFR_s1_469_2t__f_2_i, IrsSourceIds.CFR_s1_469_1t__f_2_i_C]),
      ClauseCitation("Clause_469_f_1_RemainingLoss", [IrsSourceIds.USC_s469__f, IrsSourceIds.USC_s469__f_1, IrsSourceIds.USC_s469__f_3, IrsSourceIds.CFR_s1_469_9__e_2]),
      ClauseCitation("Clause_469_d_1_PassiveNet", [IrsSourceIds.USC_s469__d, IrsSourceIds.CFR_s1_469_2__f_6, IrsSourceIds.CFR_s1_469_2t__f_3]),
      ClauseCitation("Clause_469_d_1_PassiveActivityLoss", [IrsSourceIds.USC_s469__a, IrsSourceIds.USC_s469__d]),
      ClauseCitation("Clause_469_i_5_B_SubsectionApplies", [IrsSourceIds.USC_s469__i_5]),
      ClauseCitation("Clause_469_i_6_ActivelyParticipates", [IrsSourceIds.USC_s469__i_1, IrsSourceIds.USC_s469__i_6]),
      ClauseCitation("Clause_469_i_1_AllowancePart", [IrsSourceIds.USC_s469__i_1, IrsSourceIds.CORPUS_irs_8582_inst_2025__part_iv_2__b01, IrsSourceIds.CFR_s1_469_9__j_1]),
      ClauseCitation("Clause_469_i_1_AttributableLoss", [IrsSourceIds.USC_s469__i_1, IrsSourceIds.CORPUS_irs_8582_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_469_i_2_DollarLimit", [IrsSourceIds.USC_s469__i_2, IrsSourceIds.USC_s469__i_5]),
      ClauseCitation("Clause_469_i_3_A_Threshold", [IrsSourceIds.USC_s469__i_3_A, IrsSourceIds.USC_s469__i_5]),
      ClauseCitation("Clause_469_i_3_E_ProfessionalLosses", [IrsSourceIds.USC_s469__i_3_E, IrsSourceIds.CFR_s1_469_9__j_1]),
      ClauseCitation("Clause_469_i_3_E_ModifiedAgi", [IrsSourceIds.USC_s469__i_3_E, IrsSourceIds.CORPUS_irs_8582_inst_2025__line_6__b01, IrsSourceIds.CORPUS_irs_pub_925_2025__rental_activities__b10]),
      ClauseCitation("Clause_469_i_3_A_Ceiling", [IrsSourceIds.USC_s469__i_3_A, IrsSourceIds.CORPUS_irs_8582_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_469_i_Allowance", [IrsSourceIds.USC_s469__i_1, IrsSourceIds.USC_s469__i_2, IrsSourceIds.USC_s469__i_5]),
      ClauseCitation("Clause_469_j_4_LossFromActivity", [IrsSourceIds.USC_s469__j_4, IrsSourceIds.CFR_s1_469_1t__f_2_i_A, IrsSourceIds.CFR_s1_469_1t__f_2_i_B, IrsSourceIds.CORPUS_irs_8582_inst_2025__part_vi__b02, IrsSourceIds.CORPUS_irs_8582_inst_2025__part_vii_allocation_of_unallowed_losses__b02]),
      ClauseCitation("Clause_469_j_4_BaseOfItem", [IrsSourceIds.USC_s469__j_4, IrsSourceIds.CFR_s1_469_1t__f_2_ii_A, IrsSourceIds.CFR_s1_469_1t__f_2_iii]),
      ClauseCitation("Clause_469_c_7_B_Qualifies", [IrsSourceIds.USC_s469__c_7_B])
    ]
  }

  function OutOfScopeBlocks(): seq<OutOfScopeBlock> {
    [
      OutOfScopeBlock(IrsSourceIds.USC_s469__c_3_A, "Not covered. A working interest in an oil or gas property is never passive. The engine asks only for material participation, so no fact says that an interest is one."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__c_3_B, "Not covered. Later income of a working interest that had a nonpassive loss. No fact says that an interest is one."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__c_5, "Decides whether research is a trade or business. The taxpayer states what the activity is."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__c_6, "Lets the regulations extend trade or business to other activities. The taxpayer states what the activity is."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__c_7_C, "Defines the businesses whose hours count under (c)(7)(B). The engine takes the answer, not the hours."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__c_7_D, "Hours of an employee, and closely held C corporations. The engine takes the answer, not the hours."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__e, "Heading of subsection (e). It states no amount."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__e_2, "Applies to closely held C corporations, which file Form 8810."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__e_3, "Earned income is no income of an activity. Wages and guaranteed payments are on other lines, so no activity in the facts holds them."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__e_4, "Reduces dividends by the dividends received deduction, which only a corporation has."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__f_2, "Applies when a closely held C corporation or personal service corporation changes status."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__g_2, "Not covered. The death of the owner releases the loss above the increase in basis, and ends the rest. The engine takes a date of death, but not the increase in basis, and releases nothing."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__h, "Heading of subsection (h). It states no amount."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__h_1, "Decides material participation. The taxpayer states the answer."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__h_2, "Decides material participation of a limited partner. The taxpayer states the answer."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__h_3, "Decides material participation of retired farmers and surviving spouses. The taxpayer states the answer."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__h_4, "Decides material participation of a corporation, which does not file Form 1040."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__h_5, "Counts the spouse's participation. It is part of the stated answer."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__i_3_B, "A credit rule. IRC_469_PassiveCredits checks the $200,000 threshold of the rehabilitation credit."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__i_3_C, "A credit rule. IRC_469_PassiveCredits checks the low-income housing credit."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__i_3_D, "The loss uses the allowance first, as here. IRC_469_PassiveCredits checks the credits that follow."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__i_4, "Applies to an estate, which files Form 1041."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__j, "Heading of subsection (j). It states no amount."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__j_1, "Defines a closely held C corporation, which files Form 8810."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__j_2, "Defines a personal service corporation, which files Form 8810."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__j_3, "Defines the tax for the passive activity credit, in IRC_469_PassiveCredits."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__j_5, "Turns a credit into a deduction equivalent, in IRC_469_PassiveCredits."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__j_6, "Not covered. A gift of the interest adds the unused loss to its basis and ends the deduction. The engine asks only whether the owner disposed of the entire interest, so it takes a gift as a sale."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__j_7, "Qualified residence interest is on Schedule A, so no activity in the facts holds it."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__j_9, "Not covered. An election to add an unused credit to the basis of property that is sold (Form 8582-CR line 38). It changes a gain, not a loss of this module."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__j_11, "Applies to an affiliated group that files a consolidated return."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__j_12, "Applies to an estate or trust that distributes the interest, on Form 1041."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__k_1, "Not covered. Each publicly traded partnership is figured on its own. The engine reports a gap for such a Schedule K-1 with a passive item."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__k_2, "Defines a publicly traded partnership, for (k)(1)."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__k_3, "The disposition rule of a publicly traded partnership, for (k)(1)."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__k_4, "Applies to regulated investment companies."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__l, "Tells the Secretary to write regulations. The clauses above cite the ones that decide an amount.")
    ]
  }

  function Coverage(): ModuleCoverage {
    ModuleCoverage("IRC_469_PassiveLoss", [IrsSourceIds.SEC_USC_s469], ClauseCitations(), OutOfScopeBlocks())
  }
}
