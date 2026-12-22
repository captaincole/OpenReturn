/*
 * California R&TC § 17561, passive activity losses and credits of an individual who files Form 540, for tax
 * year 2025 (forms FTB 3801 and FTB 3801-CR, and Schedule CA (540), Part I, lines 3, 5 and 6 of Section B).
 *
 * § 17551(a) adopts IRC § 469 as of January 1, 2025 (§ 17024.5(a)(1)(Q)), and § 17561 changes it:
 *   (a) § 469(c)(7), real estate professionals, does not apply. Each rental activity is passive.
 *   (b) § 469(d)(2) covers only the California credits that (b) lists.
 *   (c) § 469(g)(1)(A), the sale of a whole activity, has its own words.
 *   (d) The dollar limit of § 469(i)(2) does not apply to the low-income housing credit.
 *   (f) § 469(k), publicly traded partnerships, applies.
 * The facts are the taxpayer's activities and credits in California amounts. The module sorts and nets them,
 * figures the $25,000 allowance and the shares of each activity, and compares each amount with the return.
 *
 * What it does not cover:
 *   - Form 540NR. A nonresident or part-year resident figures the forms twice (R&TC § 17041(i)). The engine
 *     reports a gap.
 *   - Estates, trusts and S corporations, which file Form 541 or Form 100S (IRC § 469(i)(4); R&TC § 23802).
 *   - IRC § 469(c)(3), working interests in oil and gas; (g)(2), death; (j)(6) and (12), a gift or a
 *     distribution of the interest; (f)(1)(B), credits of a former passive activity.
 *   - 26 CFR § 1.469-2T(f)(2) and (f)(4), significant participation and equity-financed lending. The engine
 *     reports a gap for a passive business with net income and for a passive Schedule K-1.
 *   - Credits from a publicly traded partnership (IRC § 469(k)(1)). The engine reports a gap.
 *   - The federal return of registered domestic partners "as if" they were spouses (§ 17024.5(h)(2)(B)). The
 *     module takes its amounts as facts. The engine reports a gap.
 *   - A child's tax (form FTB 3800) on lines 6 and 15 of form FTB 3801-CR. The engine reports a gap.
 * IRC § 469(h) and (i)(6), participation, and (c)(7)(B), the hours of a professional, are stated answers.
 * So is the grouping of rentals into activities. The federal election to treat all rentals as one is part of
 * § 469(c)(7), so it does not group them for California.
 */

include "../shared/TaxCore.dfy"
include "CaSourceIds.dfy"
include "CA_RTC_17041_TaxBrackets.dfy"
include "CA_RTC_17072_ScheduleCA_Conformity.dfy"

module CA_RTC_17561_PassiveLoss {
  import opened TaxCore
  import CaSourceIds
  import TaxBrackets = CA_RTC_17041_TaxBrackets
  import ScheduleCA = CA_RTC_17072_ScheduleCA_Conformity

  // ---------------------------------------------------------------------------
  // Numbers, each as its own block prints it (checked by checkNumbers.mjs)
  // ---------------------------------------------------------------------------

  // IRC § 469(i)(2), (i)(3)(A) and (i)(5)(A), in the California texts that print them.
  const ALLOWANCE_i2 := StatuteNumber(25000, "the twenty-five thousand dollars ($25,000) offset for rental real estate activities", CaSourceIds.CA_RTC_s17561__d)
  const ALLOWANCE_SEPARATE_i5Ai := StatuteNumber(12500, "$12,500 if married/RDP filing a separate return and you lived apart for the entire year", CaSourceIds.CORPUS_ca_3801cr_face_2025__face_part_ii__b01)
  const THRESHOLD_i3A := StatuteNumber(100000, "if your modified AGI is over $100,000", CaSourceIds.CORPUS_ftb_pub_737_2025__line_5__b01)
  const THRESHOLD_SEPARATE_i5Aii := StatuteNumber(50000, "$50,000 if you are an RDP filing separately", CaSourceIds.CORPUS_ftb_pub_737_2025__line_5__b01)
  const REDUCTION_RATE_i3A := StatuteNumber(50, "8 Multiply line 7 by 50%", CaSourceIds.CORPUS_ca_3801_face_2025__face_part_ii__b01)

  // § 17561(d)(2) and (f): the first taxable years.
  const HOUSING_FROM_d2 := StatuteNumber(2020, "each taxable year beginning on or after January 1, 2020", CaSourceIds.CA_RTC_s17561__d)
  const PARTNERSHIPS_FROM_f := StatuteNumber(1987, "For taxable years beginning on or after January 1, 1987", CaSourceIds.CA_RTC_s17561__f)

  // 26 CFR § 1.469-1T(e)(3)(ii)(A) and (B).
  const SHORT_USE_DAYS := StatuteNumber(7, "7 days or less, or", CaSourceIds.CORPUS_irs_8582_inst_2025__rental_activities__b01)
  const SERVICED_USE_DAYS := StatuteNumber(30, "30 days or less and significant personal services", CaSourceIds.CORPUS_irs_8582_inst_2025__rental_activities__b01)

  // Line 5 of form FTB 3801, for the lemma that compares line 8 with the statute.
  const FORM_LINE_5 := StatuteNumber(150000, "5 Enter $150,000", CaSourceIds.CORPUS_ca_3801_face_2025__face_part_ii__b01)
  const FORM_LINE_5_SEPARATE := StatuteNumber(75000, "enter $75,000 on line 5", CaSourceIds.CORPUS_ca_3801_inst_2025__part_ii__b01)

  // The Board's example of a publicly traded partnership, for a lemma.
  const EXAMPLE_INCOME := StatuteNumber(7000, "ordinary income of $7,000 for California purposes", CaSourceIds.CORPUS_ca_3801_inst_2025__passive_activity_loss_rules_for_partners_in_ptps__b04)
  const EXAMPLE_CARRIED := StatuteNumber(5000, "loss of $5,000 for California purposes", CaSourceIds.CORPUS_ca_3801_inst_2025__passive_activity_loss_rules_for_partners_in_ptps__b04)
  const EXAMPLE_GAIN := StatuteNumber(2000, "overall gain of $2,000 (7,000 - 5,000) for California purposes", CaSourceIds.CORPUS_ca_3801_inst_2025__passive_activity_loss_rules_for_partners_in_ptps__b04)

  // ---------------------------------------------------------------------------
  // Conflicts between the official texts
  // ---------------------------------------------------------------------------

  // § 17561(c): a whole activity sold at a gain that is less than its losses.
  datatype SaleGainReading = PartOfTheActivitysLoss | IncomeForAllActivities

  const ACTIVE_SALE_GAIN_RULE: RuleChoice<SaleGainReading> := RuleChoice(
    "CA17561-C-SALE-GAIN",
    PartOfTheActivitysLoss,
    IncomeForAllActivities,
    CaSourceIds.CA_RTC_s17561__c + "; 26 CFR § 1.469-2T(c)(2)(i)(A)(1)",
    CaSourceIds.CA_RTC_s17561__c,
    "§ 17561(c) keeps the words that IRC § 469(g)(1)(A) had from 1988 to 1996. They set the activity's loss against the income of all passive activities and do not say where a gain on the sale goes. Congress rewrote them back to 1987, because they are \"not entirely clear where the activity is disposed of at a gain\": the loss takes into account \"all income, gain, and loss, including gain or loss recognized on the disposition\" (H.R. Rep. 104-586). Form FTB 3801 uses the federal instructions, which do the same. 26 CFR § 1.469-2T(c)(2)(i)(A)(1), which § 17024.5(d) applies, treats the gain \"as gross income from such activity\". The other reading counts the gain with the other passive activities. The two differ only when those have a loss."
  )

  // § 17561(a) and IRC § 469(i)(3)(E)(iv): modified adjusted gross income of a federal professional.
  datatype ProfessionalLossReading = FederalLossGoesBack | OnlyTheNetPassiveLoss

  const ACTIVE_PROFESSIONAL_AGI_RULE: RuleChoice<ProfessionalLossReading> := RuleChoice(
    "CA17561-A-PROFESSIONAL-AGI",
    FederalLossGoesBack,
    OnlyTheNetPassiveLoss,
    "IRC § 469(i)(3)(E)(iv); 26 CFR § 1.469-9(j)(1); " + CaSourceIds.CORPUS_ca_3801_inst_2025__part_ii__b02,
    CaSourceIds.CA_RTC_s17561__a,
    "The limit uses federal adjusted gross income (§ 17024.5(h)(2)(A)), \"without regard to\" a passive activity loss \"or any loss allowable by reason of subsection (c)(7)\". The federal return of a real estate professional deducts such a loss, and 26 CFR § 1.469-9(j)(1) says that such losses \"are not taken into account in determining adjusted gross income\" for this limit. Line 6 takes the federal amount, which leaves this year's loss of each losing rental out and keeps each profitable one in. The other reading: subsection (c)(7) \"shall not apply\", so each rental is passive, and only the net loss of all the passive activities is left out. OPEN: for a person. The two differ when a professional has a rental with a loss and passive income or a rental with a profit."
  )

  // IRC § 469(i)(3)(E)(iii): the deductions that modified adjusted gross income leaves out.
  datatype ModifiedAgiReading = DeductionsTheStatuteLists | AlsoHalfOfSelfEmploymentTax

  const ACTIVE_MODIFIED_AGI_RULE: RuleChoice<ModifiedAgiReading> := RuleChoice(
    "CA3801-LINE6-SELF-EMPLOYMENT-TAX",
    DeductionsTheStatuteLists,
    AlsoHalfOfSelfEmploymentTax,
    "IRC § 469(i)(3)(E)(iii)",
    CaSourceIds.CORPUS_ca_3801_inst_2025__part_ii__b02 + "; " + CaSourceIds.CORPUS_irs_8582_inst_2025__line_6__b01,
    "The statute leaves out the deductions under sections 219, 221 and 250. Line 6 takes the amount of federal Form 8582, whose instructions also leave out the deduction for half of self-employment tax, section 164(f). The statute does not list it, and no regulation adds it. The form gives a higher income, so a smaller allowance. OPEN: for a person, as on the federal return."
  )

  // IRC § 469(i)(5)(A)(i): line 8 for a separate return of spouses who lived apart.
  datatype SeparateLimitReading = HalfOfTheLimit | TheLimitOfLine8

  const ACTIVE_SEPARATE_LIMIT_RULE: RuleChoice<SeparateLimitReading> := RuleChoice(
    "CA3801-MFS-CAP",
    HalfOfTheLimit,
    TheLimitOfLine8,
    "IRC § 469(i)(5)(A)(i)",
    CaSourceIds.CORPUS_ca_3801_face_2025__face_part_ii__b01,
    "The statute substitutes $12,500 for $25,000 on a separate return. Line 8 of form FTB 3801 prints \"Do not enter more than $25,000\" for everyone, and its instructions change only line 5. Line 12 of form FTB 3801-CR prints $12,500."
  )

  // IRC § 469(i)(1): the part of the passive activity loss that is attributable to rental real estate.
  datatype AttributableReading = NetLossOfTheRentals | RatableShareOfTheLoss

  const ACTIVE_ATTRIBUTABLE_RULE: RuleChoice<AttributableReading> := RuleChoice(
    "CA3801-LINE4-ATTRIBUTABLE",
    NetLossOfTheRentals,
    RatableShareOfTheLoss,
    "IRC § 469(i)(1); " + CaSourceIds.CORPUS_ca_3801_face_2025__face_part_ii__b01,
    "IRC § 469(i)(1)",
    "The statute does not say how much of the loss is attributable to the rentals when another activity has a loss too. The conference report on the 1986 Act does (H.R. Rep. 99-841, page II-141): first net the rentals, then apply the net passive income of the other activities to a net loss. Lines 1d, 3 and 4 do the same. A ratable share is the other reading."
  )

  // IRC § 469(j)(4), between activities: a loss of this year and a carried loss of one activity.
  datatype LossOfActivityReading = OneNetLossForEachActivity | OneLossForEachPart

  const ACTIVE_LOSS_OF_ACTIVITY_RULE: RuleChoice<LossOfActivityReading> := RuleChoice(
    "CA3801-PART-VII-LOSS",
    OneNetLossForEachActivity,
    OneLossForEachPart,
    "26 CFR § 1.469-1T(f)(2)(i)(B)",
    CaSourceIds.CORPUS_ca_3801_face_2025__face_part_vii__b01 + "; " + CaSourceIds.CORPUS_irs_8582_inst_2025__part_vii_allocation_of_unallowed_losses__b01,
    "The regulation, which § 17024.5(d) applies, shares the disallowed loss by the loss of each activity: its deductions less its income. The form puts a loss carried from a year without active participation in Part V and this year's amounts in Part IV, and Part VII takes the loss of each part. They differ when the activity has income in Part IV and a carried loss in Part V."
  )

  // IRC § 469(j)(4), within an activity: a loss that two forms report.
  datatype WithinActivityReading = EachDeductionByItsAmount | EachFormByItsNetLoss

  const ACTIVE_WITHIN_ACTIVITY_RULE: RuleChoice<WithinActivityReading> := RuleChoice(
    "CA3801-PART-IX-ITEMS",
    EachDeductionByItsAmount,
    EachFormByItsNetLoss,
    "26 CFR § 1.469-1T(f)(2)(ii)(A)",
    CaSourceIds.CORPUS_ca_3801_face_2025__face_part_ix__b01,
    "The regulation, which § 17024.5(d) applies, disallows the same part of each deduction of the activity. Part IX first takes the income on a form off the losses on that form, and shares by what is left. The total is the same. The parts differ when the activity has income on one of the forms. The engine puts no such activity on form FTB 3801 and leaves Part IX blank."
  )

  // Lines 10 and 11 of form FTB 3801 when line 3 is not a loss.
  datatype AfterLine3Reading = StopAtLine3 | GoToLine10

  const ACTIVE_AFTER_LINE_3_RULE: RuleChoice<AfterLine3Reading> := RuleChoice(
    "CA3801-LINE3-INCOME",
    StopAtLine3,
    GoToLine10,
    CaSourceIds.CORPUS_ca_3801_inst_2025__part_i__b01,
    CaSourceIds.CORPUS_ca_3801_face_2025__face_header__b01,
    "When line 3 is income or zero there is no passive activity loss (IRC § 469(d)(1)). The instructions: \"all of your losses are allowed\", and they go to the forms where they belong. The words on line 3 can also send this return to line 10. Lines 10 and 11 would then show all the passive income as losses allowed, which is more than the losses. No tax changes."
  )

  // § 17561(d): the low-income housing credit above the tax on passive income.
  datatype HousingReading = NoDollarLimit | OnlyLines6And16

  const ACTIVE_HOUSING_RULE: RuleChoice<HousingReading> := RuleChoice(
    "CA3801CR-LIHC-17561D",
    NoDollarLimit,
    OnlyLines6And16,
    CaSourceIds.CA_RTC_s17561__d + "; " + CaSourceIds.CORPUS_ca_3801cr_inst_2025__rental_real_estate_activities__b01,
    CaSourceIds.CORPUS_ca_3801cr_face_2025__face_part_iii__b01,
    "The offset of IRC § 469(i) covers the low-income housing credit, and § 17561(d)(1) takes away its dollar limit, so no amount is left to phase out. The instructions repeat the rule. The form has no line for it: Part II takes line 1c only, and line 17 adds lines 6 and 16."
  )

  // Line 17 of form FTB 3801-CR when line 6 is more than the credits.
  datatype AllCreditsReading = NotMoreThanTheCredits | SumOfLines6And16

  const ACTIVE_ALL_CREDITS_RULE: RuleChoice<AllCreditsReading> := RuleChoice(
    "CA3801CR-LINE7-ZERO",
    NotMoreThanTheCredits,
    SumOfLines6And16,
    "IRC § 469(d)(2); " + CaSourceIds.CORPUS_ca_3801cr_inst_2025__line_7__b01,
    CaSourceIds.CORPUS_ca_3801cr_face_2025__face_part_iii__b01,
    "With no credits above the tax on passive income there is no passive activity credit, and all the credits are allowed. The instructions for line 7 enter line 5 on line 17. The words on line 17 add lines 6 and 16, which is more than the credits."
  )

  // Line 13 of form FTB 3801-CR when the return does not need form FTB 3801.
  datatype Line13Reading = LossUsesTheLimitFirst | OnlyLine9OfTheForm

  const ACTIVE_LINE_13_RULE: RuleChoice<Line13Reading> := RuleChoice(
    "CA3801CR-LINE13-NO-3801",
    LossUsesTheLimitFirst,
    OnlyLine9OfTheForm,
    "IRC § 469(i)(2) and (i)(3)(D)(i)",
    CaSourceIds.CORPUS_ca_3801cr_face_2025__face_part_ii__b01,
    "The statute has one limit for \"the aggregate amount\" of losses and credits, and applies it \"first, to the passive activity loss\". A return does not need form FTB 3801 when the allowance covers a rental loss in full (General Information B). Line 13 then has no line 9 to take: \"Enter the amount, if any, from line 9 of form FTB 3801\". Read word for word, the loss and the credits each get the whole limit."
  )

  // IRC § 469(j)(10): a loss carried from years before the owner used the rental as a home.
  datatype HomeIncomeReading = NotTakenIntoAccount | AbsorbsTheCarriedLoss

  const ACTIVE_HOME_INCOME_RULE: RuleChoice<HomeIncomeReading> := RuleChoice(
    "CA17561-HOME-INCOME",
    NotTakenIntoAccount,
    AbsorbsTheCarriedLoss,
    "IRC § 469(j)(10); 26 CFR § 1.469-2(c)(7)(vii)",
    "IRC § 469(f)(1)(A); " + CaSourceIds.CORPUS_irs_8582_inst_2025__former_passive_activities__b01,
    "In a year when § 280A(c)(5) applies to a rental, its income \"shall not be taken into account for purposes of this section\", and the regulation takes it out of passive income. So it does not absorb a loss that earlier years carried, and the loss is carried on. The other reading treats the home as a former passive activity, whose income the carried loss offsets."
  )

  function Conflict<T>(rule: RuleChoice<T>, kind: string, chosen: string, rejected: string, scope: string): RuleConflictRecord {
    RuleConflictRecord(rule.id, "CA_RTC_17561_PassiveLoss", kind, chosen, rejected, rule.chosenSource, rule.rejectedSource, scope, rule.reason)
  }

  function ConflictRecords(): seq<RuleConflictRecord> {
    [
      Conflict(ACTIVE_SALE_GAIN_RULE, "choice",
        "The gain reduces the loss of the activity that was sold", "The gain counts with the other passive activities",
        "A whole activity sold at a gain, with a carried loss, next to a loss of the other passive activities"),
      Conflict(ACTIVE_PROFESSIONAL_AGI_RULE, "choice",
        "Each rental loss of this year goes back", "Only the net loss of all the passive activities goes back",
        "A federal real estate professional with a rental loss and another rental's profit or passive income, a California passive loss, and income between $100,000 and $150,000"),
      Conflict(ACTIVE_MODIFIED_AGI_RULE, "partial_conflict",
        "Only the deductions the statute lists", "Also half of self-employment tax",
        "Self-employment tax, a rental loss with active participation, and income between $100,000 and $150,000"),
      Conflict(ACTIVE_SEPARATE_LIMIT_RULE, "partial_conflict",
        "$12,500", "$25,000",
        "A separate return of spouses who lived apart all year, with income below $50,000"),
      Conflict(ACTIVE_ATTRIBUTABLE_RULE, "choice",
        "The net loss of the rentals, up to the passive activity loss", "A ratable share of the passive activity loss",
        "A rental loss with active participation, another passive loss, and other passive income"),
      Conflict(ACTIVE_LOSS_OF_ACTIVITY_RULE, "partial_conflict",
        "One net loss for each activity", "The loss of each part of the form",
        "A rental with income this year and a loss carried from a year without active participation, and another losing activity"),
      Conflict(ACTIVE_WITHIN_ACTIVITY_RULE, "partial_conflict",
        "The same part of each deduction", "By the net loss on each form",
        "An activity with income on Schedule E and a loss on Schedule D-1"),
      Conflict(ACTIVE_AFTER_LINE_3_RULE, "form_mechanics",
        "Lines 10 and 11 stay blank", "Lines 10 and 11 show the passive income",
        "Line 3 of form FTB 3801 is income or zero"),
      Conflict(ACTIVE_HOUSING_RULE, "partial_conflict",
        "Line 17 adds the housing credit above line 6", "Line 17 is line 6 plus line 16",
        "A low-income housing credit above the tax on net passive income"),
      Conflict(ACTIVE_ALL_CREDITS_RULE, "partial_conflict",
        "Line 17 is line 5", "Line 17 is line 6 plus line 16",
        "The tax on net passive income is more than the credits"),
      Conflict(ACTIVE_LINE_13_RULE, "partial_conflict",
        "The rental loss uses the limit first", "Line 13 is blank with no form FTB 3801",
        "A rental loss that the allowance covers in full, no form FTB 3801, and a credit on line 1"),
      Conflict(ACTIVE_HOME_INCOME_RULE, "partial_conflict",
        "The home's income does not absorb the carried loss", "The carried loss offsets the home's income",
        "A rental used as a home this year, with income and a loss carried from an earlier year")
    ]
  }

  // ---------------------------------------------------------------------------
  // Facts and return
  // ---------------------------------------------------------------------------

  // What the taxpayer does. Only the use of tangible property can be a rental activity (IRC § 469(j)(8)).
  datatype ActivityKind = TradeOrBusiness | UseOfRealEstate | UseOfPersonalProperty | PortfolioInvestment

  // The average period of customer use, when a rental to short-term guests states it.
  datatype CustomerUse = LongTerm | AverageDays(days: int)

  datatype Disposition =
    | Kept
    | SoldInFull                                                    // Fully taxable, to an unrelated person
    | SoldToRelatedPerson                                           // IRC § 469(g)(1)(B): fully taxable
    | SoldOnInstallments(gainThisYear: Dollars, gainNotYetRecognized: Dollars)  // IRC § 469(g)(3), at the start of the year

  // The federal schedule that reports the item. OtherForm is Schedule D or Form 4797: Schedules D (540) and D-1.
  datatype Schedule = ScheduleC | ScheduleE | ScheduleF | OtherForm

  // One item for each schedule that reports a part of the activity, in California amounts.
  datatype Item = Item(
    schedule: Schedule,
    income: Dollars,
    deductions: Dollars,          // Of this year, with California depreciation (CA_RTC_17250_Depreciation)
    carriedLoss: Dollars,         // Column (c) of Parts IV and V: disallowed for California in earlier years
    federalOfThisYear: Dollars,   // Passive Activity Worksheet, column (d): the federal net amount before the limits
    federalAfterLimits: Dollars   // Adjustment Worksheet, column (d): with the carried losses allowed (IRC_469_PassiveLoss)
  )

  datatype Activity = Activity(
    kind: ActivityKind,
    customerUse: CustomerUse,
    significantServices: bool,          // With an average use of 30 days or less
    otherRentalException: bool,         // 26 CFR § 1.469-1T(e)(3)(ii)(C) to (F), a stated answer
    homeUnder280A: bool,                // IRC § 280A(c)(5) applies to the unit this year
    materiallyParticipated: bool,
    activelyParticipated: bool,
    activelyParticipatedThen: bool,     // Also in the year the carried loss arose
    limitedPartner: bool,
    netIncomeIsNonpassive: bool,        // 26 CFR §§ 1.469-2T(f)(3), 1.469-2(f)(5), (f)(6): land, development, self-rental
    publiclyTraded: bool,               // One activity holds all the items of one partnership
    disposition: Disposition,
    items: seq<Item>
  )

  // § 17561(b)(1) to (4). OtherCredit is any other California credit.
  datatype CreditKind = Research | TargetedJobs | ClinicalTesting | LowIncomeHousing | OtherCredit

  // A California credit from a passive activity.
  datatype Credit = Credit(
    kind: CreditKind,
    current: Dollars,
    carried: Dollars,                   // Disallowed under this section in earlier years
    basisElection: Dollars,             // IRC § 469(j)(9): the part of `carried` that the taxpayer elects to add to basis
    rentalRealEstate: bool,
    activelyParticipated: bool,
    activelyParticipatedThen: bool,     // Also in the year the carried credit arose
    before1990: bool                    // Which worksheet a housing credit goes on
  )

  datatype Facts = Facts(
    filingStatus: FilingStatus,         // The California status
    livedApartAllYear: bool,
    federalProfessional: bool,          // IRC § 469(c)(7)(B), the stated answer on the federal return
    activities: seq<Activity>,          // With the nonpassive ones on the same schedules
    credits: seq<Credit>,
    // § 17024.5(h)(2)(A): Form 1040 line 11. No module figures this total. For registered domestic partners,
    // (B) takes a federal return "computed as if" they were spouses. This field, the federal amounts of the
    // activities and the adjustments below must then come from that return. The engine figures none of it:
    // every amount of forms FTB 3801 and FTB 3801-CR is a gap on such a filing.
    federalAgi: Dollars,
    // In federal adjusted gross income: the pay of a servicemember not domiciled in California. Form 540 can hold
    // it: a resident spouse who files separately has half of it as community income (FTB Pub. 1032).
    militaryPayOutsideCalifornia: Dollars,
    tribalMilitaryPay: Dollars,         // Also in it: of a tribal member domiciled on a reservation (§ 17140.5(c)(4))
    federalAllowance: Dollars,          // Form 8582 line 9 (IRC_469_PassiveLoss)
    taxableSocialSecurity: Dollars,     // IRC § 86 (IRC_086_SocialSecurity)
    excludedBondInterest: Dollars,      // IRC § 135, Form 8815. No module figures it
    excludedAdoptionBenefits: Dollars,  // IRC § 137, Form 8839. No module figures it
    retirementDeduction: Dollars,       // IRC § 219 (IRC_062_Adjustments)
    studentLoanInterest: Dollars,       // IRC § 221 (IRC_062_Adjustments)
    section250Deduction: Dollars,       // IRC § 250. No module figures it
    halfSelfEmploymentTax: Dollars,     // IRC § 164(f) (IRC_1401_SelfEmployment)
    taxableIncome: Dollars,             // Form 540 line 19 (CA_RTC_17041_TaxBrackets)
    hasLumpSumTax: bool                 // Schedule G-1 files (CA_RTC_17041_TaxBrackets)
  )

  // Part II of either form. Lines that a step only carries are left out.
  datatype PartII = Skipped | Completed(modifiedAgi: Dollars, ceiling: Dollars, allowance: Dollars)

  // How the return rounds the ratio columns of Parts VI and VII. RoundedTo(100) is two places.
  datatype Ratios = Exact | RoundedTo(parts: int)

  // Lines a, b and c of line 1 or line 2 of form FTB 3801, or one row of Part IV or V.
  datatype Row = Row(income: Dollars, loss: Dollars, carried: Dollars)

  datatype Form3801 =
    | NotFiled
    // Lines 1a to 1c, 1d, 2a to 2c, 2d, 3, 6 to 9, 10 and 11.
    | Filed(rentals: Row, rentalNet: Dollars, others: Row, otherNet: Dollars, combined: Dollars, partII: PartII,
            passiveIncome: Dollars, allowed: Dollars, ratios: Ratios)

  // What the return shows for one activity.
  datatype Result = Result(
    allowance: Dollars,                 // Part VI column (c)
    unallowed: Dollars,                 // Part VII column (c), or the carried loss of a publicly traded partnership
    unallowedOfItem: seq<Dollars>       // Part IX column (d), or the whole amount on one form
  )

  // One Schedule CA (540) line of Section B: line 3 for Schedule C, line 5 for E, line 6 for F.
  datatype ScheduleCaLine = ScheduleCaLine(federal: Dollars, subtraction: Dollars, addition: Dollars)

  // A total row of the California Adjustment Worksheets: columns (c), (d) and (e).
  datatype Worksheet = Blank | Totals(california: Dollars, federal: Dollars, adjustment: Dollars)

  datatype ScheduleResult = ScheduleResult(worksheet: Worksheet, line: ScheduleCaLine)

  // Part II of form FTB 3801-CR: lines 8, 10, 12, 14, 15 and 16.
  datatype CreditPartII =
    | CreditSkipped
    | CreditCompleted(line8: Dollars, modifiedAgi: Dollars, ceiling: Dollars, leftOfLimit: Dollars, taxOnIt: Dollars, allowed: Dollars)

  // Lines a and b of one of lines 1 to 4.
  datatype CreditLine = CreditLine(current: Dollars, carried: Dollars, total: Dollars)

  datatype Form3801CR =
    | CreditFormNotFiled
    | CreditFormFiled(line1: CreditLine, line2: CreditLine, line3: CreditLine, line4: CreditLine,
                      line5: Dollars, line6: Dollars, line7: Dollars, partII: CreditPartII, line17: Dollars)

  datatype ReturnSnapshot = ReturnSnapshot(
    form3801: Form3801,
    results: seq<Result>,
    scheduleC: ScheduleResult,
    scheduleE: ScheduleResult,
    scheduleF: ScheduleResult,
    form3801CR: Form3801CR,
    unallowedCredits: seq<Dollars>      // Of each credit: what is carried to next year
  )

  predicate ValidActivity(a: Activity) {
    && |a.items| > 0
    && (forall i :: 0 <= i < |a.items| ==>
          a.items[i].income >= 0 && a.items[i].deductions >= 0 && a.items[i].carriedLoss >= 0)
    && (a.disposition.SoldOnInstallments? ==>
          0 <= a.disposition.gainThisYear <= a.disposition.gainNotYetRecognized && a.disposition.gainNotYetRecognized > 0)
  }

  predicate ValidCredit(c: Credit) {
    c.current >= 0 && 0 <= c.basisElection <= c.carried
  }

  predicate ValidFacts(f: Facts) {
    && (forall i :: 0 <= i < |f.activities| ==> ValidActivity(f.activities[i]))
    && (forall i :: 0 <= i < |f.credits| ==> ValidCredit(f.credits[i]))
    && f.taxableIncome >= 0 && f.militaryPayOutsideCalifornia >= 0 && f.tribalMilitaryPay >= 0
  }

  // ---------------------------------------------------------------------------
  // § 17561(a) and IRC § 469(c), (e), (j)(8) and (j)(10): passive activities
  // ---------------------------------------------------------------------------

  // IRC § 469(j)(8): "payments are principally for the use of tangible property", with the exceptions of
  // 26 CFR § 1.469-1T(e)(3)(ii).
  predicate Clause_469_j_8_IsRentalActivity(a: Activity) {
    && (a.kind.UseOfRealEstate? || a.kind.UseOfPersonalProperty?)
    && !a.otherRentalException
    && match a.customerUse
       case LongTerm => true
       case AverageDays(days) =>
         days > SHORT_USE_DAYS.value && !(days <= SERVICED_USE_DAYS.value && a.significantServices)
  }

  /*
   * IRC § 469(c)(1), (2) and (4) with § 17561(a): "Section 469(c)(7) ... shall not apply", so each rental
   * activity is passive, also when a real estate professional materially participates in it. Not passive:
   * portfolio income (§ 469(e)(1)), and a dwelling unit to which § 280A(c)(5) applies, whose items "shall
   * not be taken into account" (§ 469(j)(10)).
   */
  predicate Clause_17561_a_IsPassive(a: Activity) {
    && !a.kind.PortfolioInvestment?
    && !a.homeUnder280A
    && (Clause_469_j_8_IsRentalActivity(a) || !a.materiallyParticipated)
  }

  // ---------------------------------------------------------------------------
  // Amounts of one activity
  // ---------------------------------------------------------------------------

  function NetOfThisYear(a: Activity): Dollars {
    SumSeq(seq(|a.items|, i requires 0 <= i < |a.items| => a.items[i].income - a.items[i].deductions))
  }

  // IRC § 469(b): a disallowed loss is "a deduction ... allocable to such activity in the next taxable year".
  function Clause_469_b_CarriedLoss(a: Activity): Dollars {
    SumSeq(seq(|a.items|, i requires 0 <= i < |a.items| => a.items[i].carriedLoss))
  }

  function Net(a: Activity): Dollars {
    NetOfThisYear(a) - Clause_469_b_CarriedLoss(a)
  }

  // IRC § 469(g)(3): "the same ratio to all such losses as the gain recognized on such sale during such
  // taxable year bears to the gross profit". `loss` is what earlier years did not release, so the gain that
  // earlier years did not recognize is the denominator.
  function Clause_469_g_3_InstallmentPart(loss: Dollars, gainThisYear: Dollars, gainNotYetRecognized: Dollars): Dollars
    requires gainNotYetRecognized > 0
  {
    RoundRatio(loss * gainThisYear, gainNotYetRecognized)
  }

  // The part of `loss` that a sale of the entire interest takes out of this section.
  function ReleasedPart(a: Activity, loss: Dollars): Dollars
    requires ValidActivity(a)
  {
    match a.disposition
    case Kept => 0
    case SoldToRelatedPerson => 0
    case SoldInFull => loss
    case SoldOnInstallments(now, left) => Clause_469_g_3_InstallmentPart(loss, now, left)
  }

  /*
   * IRC § 469(f)(1)(A), for an activity that is not passive this year: a carried loss "shall be offset against
   * the income from such activity". The income of a home of § 280A(c)(5) is not taken into account, so it
   * offsets nothing (§ 469(j)(10)).
   */
  function Clause_469_f_1_A_OffsetByItsIncome(a: Activity): Dollars {
    if a.homeUnder280A && ACTIVE_HOME_INCOME_RULE.chosen == NotTakenIntoAccount then 0
    else Min(Pos(NetOfThisYear(a)), Clause_469_b_CarriedLoss(a))
  }

  /*
   * § 17561(c)(1): "Any loss from that activity ... plus any loss realized on that disposition".
   * An activity that is not passive this year, a "former passive activity" or a home, has one passive loss: the
   * carried loss that is left (§ 469(f)(1)(C)). Its loss of this year, also from the sale, was never limited (26
   * CFR § 1.469-2T(d)(1)(i) and (d)(5)(i)(B)), and a home's is not taken into account.
   */
  function Clause_17561_c_1_LossOfTheActivity(a: Activity): Dollars {
    if !Clause_17561_a_IsPassive(a) then Clause_469_b_CarriedLoss(a) - Clause_469_f_1_A_OffsetByItsIncome(a)
    else match ACTIVE_SALE_GAIN_RULE.chosen
      case PartOfTheActivitysLoss => Pos(-Net(a))
      case IncomeForAllActivities => LossesOnForms(a) + Clause_469_b_CarriedLoss(a)
  }

  /*
   * § 17561(c): the loss above the net income of the other passive activities "shall be treated as a loss
   * which is not from a passive activity". The loss up to that income is allowed against it, so the whole
   * loss is allowed, and the rest of the section leaves it out (see ReleaseLeavesTheSameLoss).
   */
  function Clause_17561_c_ReleasedLoss(a: Activity): Dollars
    requires ValidActivity(a)
  {
    ReleasedPart(a, Clause_17561_c_1_LossOfTheActivity(a))
  }

  // ---------------------------------------------------------------------------
  // IRC § 469(d)(1): the passive activity loss
  // ---------------------------------------------------------------------------

  function IncomeOnForms(a: Activity): Dollars {
    SumSeq(seq(|a.items|, i requires 0 <= i < |a.items| => Pos(a.items[i].income - a.items[i].deductions)))
  }

  function LossesOnForms(a: Activity): Dollars {
    SumSeq(seq(|a.items|, i requires 0 <= i < |a.items| => Pos(a.items[i].deductions - a.items[i].income)))
  }

  function NetOfRow(row: Row): Dollars {
    row.income - row.loss - row.carried
  }

  const NOTHING := Row(0, 0, 0)

  /*
   * What the activity adds to the income and the losses of IRC § 469(d)(1): its columns (a) to (c) of Part IV
   * or V.
   *   - Not passive this year: a carried loss, and the income of the activity that it offsets (§ 469(f)(1)).
   *     § 17561(c) covers a "former passive activity" too, so a sale releases what is left.
   *   - Sold: the part of the loss that § 17561(c) does not release. An installment sale releases the same
   *     part of this year's loss and of the carried loss.
   *   - Net income that the regulations treat as nonpassive: none of it.
   *   - Any other: the net amount on each form that reports a part of it, and the carried loss.
   */
  function Clause_469_d_1_Row(a: Activity): Row
    requires ValidActivity(a)
  {
    var carried := Clause_469_b_CarriedLoss(a);
    var released := Clause_17561_c_ReleasedLoss(a);
    if !Clause_17561_a_IsPassive(a) then
      if a.disposition.SoldInFull? then NOTHING
      else Row(Clause_469_f_1_A_OffsetByItsIncome(a), 0, carried - released)
    else if released > 0 then
      var ofThisYear := ReleasedPart(a, Pos(-NetOfThisYear(a)));
      if a.disposition.SoldInFull? then Row(Pos(Net(a) + released), 0, 0)
      else Row(IncomeOnForms(a), LossesOnForms(a) - ofThisYear, carried - (released - ofThisYear))
    else if a.netIncomeIsNonpassive && Net(a) > 0 then NOTHING
    else Row(IncomeOnForms(a), LossesOnForms(a), carried)
  }

  // § 17561(f) and IRC § 469(k)(1): "applied separately with respect to items attributable to each publicly
  // traded partnership". Its items are on no line of form FTB 3801.
  predicate Clause_17561_f_AppliedSeparately(a: Activity, taxYear: int) {
    a.publiclyTraded && taxYear >= PARTNERSHIPS_FROM_f.value
  }

  // IRC § 469(k)(1): "subsection (i) shall not apply" to it either, so its whole net loss is disallowed.
  function Clause_17561_f_PartnershipUnallowed(a: Activity): Dollars
    requires ValidActivity(a)
  {
    Pos(-NetOfRow(Clause_469_d_1_Row(a)))
  }

  // The rows of Parts IV and V together, without the publicly traded partnerships.
  function RowOf(a: Activity): Row
    requires ValidActivity(a)
  {
    if Clause_17561_f_AppliedSeparately(a, TAX_YEAR) then NOTHING else Clause_469_d_1_Row(a)
  }

  // Line 3: "the aggregate income" less "the aggregate losses from all passive activities".
  function Combined(f: Facts): Dollars
    requires ValidFacts(f)
  {
    SumSeq(seq(|f.activities|, i requires 0 <= i < |f.activities| => NetOfRow(RowOf(f.activities[i]))))
  }

  function Clause_469_d_1_PassiveActivityLoss(f: Facts): Dollars
    requires ValidFacts(f)
  {
    Pos(-Combined(f))
  }

  // ---------------------------------------------------------------------------
  // IRC § 469(i): the allowance for rental real estate
  // ---------------------------------------------------------------------------

  // IRC § 469(i)(5)(B): "This subsection shall not apply to a taxpayer who" files a separate return and
  // "does not live apart from his spouse at all times during such taxable year".
  predicate Clause_469_i_5_B_SubsectionApplies(f: Facts) {
    f.filingStatus != MFS || f.livedApartAllYear
  }

  // IRC § 469(i)(1) and (6)(C): a rental real estate activity in which the individual actively
  // participated; an interest as a limited partner does not count.
  predicate Clause_469_i_6_ActivelyParticipates(f: Facts, a: Activity) {
    && Clause_469_i_5_B_SubsectionApplies(f)
    && a.kind.UseOfRealEstate?
    && Clause_469_j_8_IsRentalActivity(a)
    && a.activelyParticipated
    && !a.limitedPartner
  }

  // Part IV: the part of the row that the allowance covers. A carried loss counts only with active
  // participation "in such other taxable year" too (IRC § 469(i)(1)).
  function Clause_469_i_1_PartIV(f: Facts, a: Activity): Row
    requires ValidActivity(a)
  {
    var row := RowOf(a);
    if !Clause_469_i_6_ActivelyParticipates(f, a) then NOTHING
    else if a.activelyParticipatedThen then row
    else Row(row.income, row.loss, 0)
  }

  // Part V: the rest.
  function PartV(f: Facts, a: Activity): Row
    requires ValidActivity(a)
  {
    var row := RowOf(a);
    var partIV := Clause_469_i_1_PartIV(f, a);
    Row(row.income - partIV.income, row.loss - partIV.loss, row.carried - partIV.carried)
  }

  function PartsIV(f: Facts): seq<Row>
    requires ValidFacts(f)
  {
    seq(|f.activities|, i requires 0 <= i < |f.activities| => Clause_469_i_1_PartIV(f, f.activities[i]))
  }

  function PartsV(f: Facts): seq<Row>
    requires ValidFacts(f)
  {
    seq(|f.activities|, i requires 0 <= i < |f.activities| => PartV(f, f.activities[i]))
  }

  // The total line of Part IV or V.
  function TotalOf(rows: seq<Row>): Row {
    Row(
      SumSeq(seq(|rows|, i requires 0 <= i < |rows| => rows[i].income)),
      SumSeq(seq(|rows|, i requires 0 <= i < |rows| => rows[i].loss)),
      SumSeq(seq(|rows|, i requires 0 <= i < |rows| => rows[i].carried))
    )
  }

  // The losses that share the allowance (Part VI column (a)).
  function RentalLosses(f: Facts): seq<Dollars>
    requires ValidFacts(f)
  {
    var rows := PartsIV(f);
    seq(|rows|, i requires 0 <= i < |rows| => Pos(-NetOfRow(rows[i])))
  }

  // IRC § 469(i)(1): "that portion of the passive activity loss ... which is attributable to all rental
  // real estate activities" (line 4).
  function Clause_469_i_1_AttributableLoss(f: Facts): Dollars
    requires ValidFacts(f)
  {
    var loss := Clause_469_d_1_PassiveActivityLoss(f);
    match ACTIVE_ATTRIBUTABLE_RULE.chosen
    case NetLossOfTheRentals => Min(Pos(-NetOfRow(TotalOf(PartsIV(f)))), loss)
    case RatableShareOfTheLoss =>
      var losses := SumSeq(LossesOfActivities(f));
      if losses > 0 then RoundRatio(loss * SumSeq(RentalLosses(f)), losses) else 0
  }

  // IRC § 469(i)(2) and (5)(A)(i).
  function Clause_469_i_2_DollarLimit(f: Facts): Dollars {
    if f.filingStatus == MFS && ACTIVE_SEPARATE_LIMIT_RULE.chosen == HalfOfTheLimit then ALLOWANCE_SEPARATE_i5Ai.value
    else ALLOWANCE_i2.value
  }

  // IRC § 469(i)(3)(A) and (5)(A)(ii).
  function Clause_469_i_3_A_Threshold(f: Facts): Dollars {
    if f.filingStatus == MFS then THRESHOLD_SEPARATE_i5Aii.value else THRESHOLD_i3A.value
  }

  function FederalOfThisYear(a: Activity): Dollars {
    SumSeq(seq(|a.items|, i requires 0 <= i < |a.items| => a.items[i].federalOfThisYear))
  }

  function FederalAfterLimits(a: Activity): Dollars {
    SumSeq(seq(|a.items|, i requires 0 <= i < |a.items| => a.items[i].federalAfterLimits))
  }

  // IRC § 469(c)(7)(A): a rental that is not passive on the federal return of a professional.
  predicate Clause_469_c_7_A_NonpassiveFederally(f: Facts, a: Activity) {
    f.federalProfessional && a.kind.UseOfRealEstate? && Clause_469_j_8_IsRentalActivity(a) && a.materiallyParticipated
  }

  // IRC § 469(i)(3)(E)(iv): "any loss allowable by reason of subsection (c)(7)". It is the rental's loss of
  // this year. A carried loss stays a passive one, which the federal limits allow (26 CFR § 1.469-9(e)(2)).
  function ProfessionalLoss(f: Facts, a: Activity): Dollars {
    if Clause_469_c_7_A_NonpassiveFederally(f, a) then Pos(-FederalOfThisYear(a)) else 0
  }

  // What a passive activity, as California counts them, adds to federal adjusted gross income. The loss of
  // one that was sold is not a passive one.
  function PassiveInFederalAgi(a: Activity): Dollars {
    if !Clause_17561_a_IsPassive(a) || Clause_17561_f_AppliedSeparately(a, TAX_YEAR) then 0
    else if a.disposition.SoldInFull? then Pos(FederalAfterLimits(a))
    else FederalAfterLimits(a)
  }

  /*
   * IRC § 469(i)(3)(E)(iv): adjusted gross income "without regard to ... any passive activity loss or any loss
   * allowable by reason of subsection (c)(7)". The federal return deducted `federalAllowance` of a passive
   * activity loss and the professional's losses of this year.
   */
  function Clause_469_i_3_E_LossesThatGoBack(f: Facts): Dollars {
    match ACTIVE_PROFESSIONAL_AGI_RULE.chosen
    case FederalLossGoesBack =>
      f.federalAllowance
      + SumSeq(seq(|f.activities|, i requires 0 <= i < |f.activities| => ProfessionalLoss(f, f.activities[i])))
    case OnlyTheNetPassiveLoss =>
      Pos(-SumSeq(seq(|f.activities|, i requires 0 <= i < |f.activities| => PassiveInFederalAgi(f.activities[i]))))
  }

  // § 17140.5(d)(2): that amount "reduced by the amount of the compensation for military service ... of a
  // servicemember not domiciled in this state". FTB Pub. 1001 does the same for a tribal member, by the choice
  // that Schedule CA makes (CA17140_5-TRIBAL-MILITARY-PAY).
  function Clause_17140_5_d_2_MilitaryPay(f: Facts): Dollars {
    f.militaryPayOutsideCalifornia
    + (match ScheduleCA.ACTIVE_TRIBAL_AGI_RULE.chosen
       case LeftOutOfTheAgi => f.tribalMilitaryPay
       case InTheAgi => 0)
  }

  /*
   * § 17024.5(h)(2)(A): the adjusted gross income of a limit is "the amount required to be shown ... on the
   * federal tax return". IRC § 469(i)(3)(E) determines it "without regard to" each amount it lists.
   */
  function Clause_469_i_3_E_ModifiedAgi(f: Facts): Dollars {
    f.federalAgi - Clause_17140_5_d_2_MilitaryPay(f)
    - f.taxableSocialSecurity
    + f.excludedBondInterest + f.excludedAdoptionBenefits
    + f.retirementDeduction + f.studentLoanInterest + f.section250Deduction
    + Clause_469_i_3_E_LossesThatGoBack(f)
    + (match ACTIVE_MODIFIED_AGI_RULE.chosen
       case DeductionsTheStatuteLists => 0
       case AlsoHalfOfSelfEmploymentTax => f.halfSelfEmploymentTax)
  }

  // IRC § 469(i)(3)(A): the dollar limit "reduced (but not below zero) by 50 percent" of the excess, in whole
  // dollars (line 8 of form FTB 3801, line 12 of form FTB 3801-CR).
  function Clause_469_i_3_A_Ceiling(f: Facts): Dollars {
    var excess := Pos(Clause_469_i_3_E_ModifiedAgi(f) - Clause_469_i_3_A_Threshold(f));
    RoundRatio(Pos(PERCENT * Clause_469_i_2_DollarLimit(f) - REDUCTION_RATE_i3A.value * excess), PERCENT)
  }

  function Clause_469_i_Allowance(f: Facts): Dollars
    requires ValidFacts(f)
  {
    if !Clause_469_i_5_B_SubsectionApplies(f) then 0
    else Min(Clause_469_i_1_AttributableLoss(f), Clause_469_i_3_A_Ceiling(f))
  }

  // ---------------------------------------------------------------------------
  // IRC § 469(j)(4): the shares of each activity, and of each item within it
  // ---------------------------------------------------------------------------

  /*
   * `printed` is the ratable share `part` / `whole` of `total`, in whole dollars. The law gives an exact
   * fraction, and a return prints whole dollars that add up to `total`. So each share may be rounded, and one
   * share takes what the others leave. With n shares:
   *   - a rounded share is off by at most 1/2 dollar, and by total / (2 * parts) when the return rounds its
   *     ratios to one of `parts`;
   *   - the share that takes the rest is off by at most n - 1 times that.
   */
  predicate IsRatableShare(printed: Dollars, total: Dollars, part: Dollars, whole: Dollars, sharing: nat, ratios: Ratios) {
    if part <= 0 || whole <= 0 then printed == 0
    else
      var off := Abs(printed * whole - total * part);
      var steps := Max(1, sharing - 1);
      match ratios
      case Exact => (1 + 1) * off <= steps * whole
      case RoundedTo(parts) => parts > 0 && (1 + 1) * parts * off <= steps * (parts + total) * whole
  }

  function Abs(x: int): int {
    if x < 0 then -x else x
  }

  function CountPositive(xs: seq<Dollars>): nat {
    if |xs| == 0 then 0 else (if xs[0] > 0 then 1 else 0) + CountPositive(xs[1..])
  }

  // 26 CFR § 1.469-1T(f)(2)(i)(B): the "loss from an activity".
  function Clause_469_j_4_LossFromActivity(f: Facts, a: Activity): Dollars
    requires ValidActivity(a)
  {
    match ACTIVE_LOSS_OF_ACTIVITY_RULE.chosen
    case OneNetLossForEachActivity => Pos(-NetOfRow(RowOf(a)))
    case OneLossForEachPart => Pos(-NetOfRow(Clause_469_i_1_PartIV(f, a))) + Pos(-NetOfRow(PartV(f, a)))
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
  // § 17561(b) and (d), and IRC § 469(d)(2), (i) and (j)(5): the credits
  // ---------------------------------------------------------------------------

  // § 17561(b): § 469(d)(2) "is modified to refer to the following credits".
  predicate Clause_17561_b_IsLimited(kind: CreditKind) {
    kind.Research? || kind.TargetedJobs? || kind.ClinicalTesting? || kind.LowIncomeHousing?
  }

  // IRC § 469(j)(9): the elected part "shall not be allowed for any taxable year", so it is no longer carried.
  function Clause_469_j_9_CarriedCredit(c: Credit): Dollars {
    c.carried - c.basisElection
  }

  datatype LineOfCredit = Line1 | Line2 | Line3 | Line4

  /*
   * The line of form FTB 3801-CR for this year's part of a credit, or its carried part.
   *   - IRC § 469(i)(6)(B): a housing credit needs no active participation.
   *   - IRC § 469(i)(1): any other needs it this year, and in the year the credit arose.
   *   - IRC § 469(i)(5)(B): spouses who lived together have every credit on line 4.
   */
  function Clause_469_i_1_LineOfCredit(f: Facts, c: Credit, isCarried: bool): LineOfCredit {
    if !Clause_469_i_5_B_SubsectionApplies(f) then Line4
    else if c.kind.LowIncomeHousing? then (if c.before1990 then Line2 else Line3)
    else if c.rentalRealEstate && c.activelyParticipated && (isCarried ==> c.activelyParticipatedThen) then Line1
    else Line4
  }

  function CurrentOn(f: Facts, line: LineOfCredit, c: Credit): Dollars {
    if Clause_17561_b_IsLimited(c.kind) && Clause_469_i_1_LineOfCredit(f, c, false) == line then c.current else 0
  }

  function CarriedOn(f: Facts, line: LineOfCredit, c: Credit): Dollars {
    if Clause_17561_b_IsLimited(c.kind) && Clause_469_i_1_LineOfCredit(f, c, true) == line
    then Clause_469_j_9_CarriedCredit(c) else 0
  }

  function CreditsOn(f: Facts, line: LineOfCredit): CreditLine {
    var current := SumSeq(seq(|f.credits|, i requires 0 <= i < |f.credits| => CurrentOn(f, line, f.credits[i])));
    var carried := SumSeq(seq(|f.credits|, i requires 0 <= i < |f.credits| => CarriedOn(f, line, f.credits[i])));
    CreditLine(current, carried, current + carried)
  }

  // Line 5: "the sum of the credits from all passive activities".
  function TotalCredits(f: Facts): Dollars {
    CreditsOn(f, Line1).total + CreditsOn(f, Line2).total + CreditsOn(f, Line3).total + CreditsOn(f, Line4).total
  }

  // The net income of all passive activities. § 17561(c) sets the loss of an activity that was sold, passive
  // or formerly passive, against it first, and the instructions for line 6 take it off.
  function NetPassiveIncome(f: Facts): Dollars
    requires ValidFacts(f)
  {
    Pos(Combined(f) - SumSeq(seq(|f.activities|, i requires 0 <= i < |f.activities| =>
      var a := f.activities[i];
      if Clause_17561_f_AppliedSeparately(a, TAX_YEAR) then 0 else Clause_17561_c_ReleasedLoss(a))))
  }

  // The tax of Form 540 line 31 less the tax without `amount` of the taxable income.
  function TaxAttributableTo(f: Facts, amount: Dollars): Dollars
    requires ValidFacts(f)
  {
    TaxBrackets.Clause_17048_Tax(f.filingStatus, f.taxableIncome, f.hasLumpSumTax)
    - TaxBrackets.Clause_17048_Tax(f.filingStatus, Pos(f.taxableIncome - amount), f.hasLumpSumTax)
  }

  // IRC § 469(d)(2)(B): "the regular tax liability ... allocable to all passive activities" (line 6), which
  // 26 CFR § 1.469-3T(d)(1) figures with and without the net passive income.
  function Clause_469_d_2_TaxOnPassiveIncome(f: Facts): Dollars
    requires ValidFacts(f)
  {
    TaxAttributableTo(f, NetPassiveIncome(f))
  }

  // IRC § 469(d)(2): the passive activity credit (line 7).
  function Clause_469_d_2_PassiveActivityCredit(f: Facts): Dollars
    requires ValidFacts(f)
  {
    Pos(TotalCredits(f) - Clause_469_d_2_TaxOnPassiveIncome(f))
  }

  // IRC § 469(i)(3)(D)(i): the loss uses the limit first. `usedByLoss` is line 9 of form FTB 3801.
  function Clause_469_i_3_D_LeftOfLimit(f: Facts, usedByLoss: Dollars): Dollars {
    Pos(Clause_469_i_3_A_Ceiling(f) - usedByLoss)
  }

  // IRC § 469(i)(2) and (i)(3)(D)(i): what the loss used of the limit (line 13).
  function Clause_469_i_3_D_UsedByLoss(f: Facts, r: ReturnSnapshot): Dollars
    requires ValidFacts(f) && |r.results| == |f.activities|
  {
    if r.form3801.Filed? then AllowanceOnReturn(f, r)
    else match ACTIVE_LINE_13_RULE.chosen
      case LossUsesTheLimitFirst => Clause_469_i_Allowance(f)
      case OnlyLine9OfTheForm => 0
  }

  // IRC § 469(j)(5): the credits whose "deduction equivalent" fits in what is left of the limit (line 16).
  function Clause_469_j_5_RentalCredits(f: Facts, usedByLoss: Dollars): Dollars
    requires ValidFacts(f)
  {
    if !Clause_469_i_5_B_SubsectionApplies(f) then 0
    else Min(Min(CreditsOn(f, Line1).total, Clause_469_d_2_PassiveActivityCredit(f)),
             TaxAttributableTo(f, Clause_469_i_3_D_LeftOfLimit(f, usedByLoss)))
  }

  // § 17561(d): the dollar limit applies to a credit unless it is the housing credit, from 2020.
  predicate Clause_17561_d_DollarLimitApplies(kind: CreditKind, taxYear: int) {
    !(kind.LowIncomeHousing? && taxYear >= HOUSING_FROM_d2.value)
  }

  // § 17561(d)(1): the housing credits above the tax on passive income, with no dollar limit. IRC
  // § 469(i)(3)(D)(iv) puts them after the other rental credits.
  function Clause_17561_d_HousingCredits(f: Facts, usedByLoss: Dollars): Dollars
    requires ValidFacts(f)
  {
    if Clause_17561_d_DollarLimitApplies(LowIncomeHousing, TAX_YEAR) || ACTIVE_HOUSING_RULE.chosen == OnlyLines6And16 then 0
    else Min(CreditsOn(f, Line2).total + CreditsOn(f, Line3).total,
             Clause_469_d_2_PassiveActivityCredit(f) - Clause_469_j_5_RentalCredits(f, usedByLoss))
  }

  // Line 17: the credits less the part of the passive activity credit that the offset does not cover.
  function Clause_469_a_1_AllowedCredits(f: Facts, usedByLoss: Dollars): Dollars
    requires ValidFacts(f)
  {
    var covered := Clause_469_j_5_RentalCredits(f, usedByLoss) + Clause_17561_d_HousingCredits(f, usedByLoss);
    if ACTIVE_ALL_CREDITS_RULE.chosen == NotMoreThanTheCredits && Clause_469_d_2_PassiveActivityCredit(f) == 0
    then TotalCredits(f)
    else Clause_469_d_2_TaxOnPassiveIncome(f) + covered
  }

  // ---------------------------------------------------------------------------
  // The return
  // ---------------------------------------------------------------------------

  // Line 9 as the return has it. With no form FTB 3801 the return shows only what it did not deduct.
  function AllowanceOnReturn(f: Facts, r: ReturnSnapshot): Dollars
    requires ValidFacts(f) && |r.results| == |f.activities|
  {
    match r.form3801
    case NotFiled => Clause_469_d_1_PassiveActivityLoss(f) - TotalUnallowed(f, r)
    case Filed(_, _, _, _, _, Skipped, _, _, _) => 0
    case Filed(_, _, _, _, _, Completed(_, _, allowance), _, _, _) => allowance
  }

  // The unallowed losses of the activities on form FTB 3801.
  function TotalUnallowed(f: Facts, r: ReturnSnapshot): Dollars
    requires |r.results| == |f.activities|
  {
    SumSeq(seq(|r.results|, i requires 0 <= i < |r.results| =>
      if Clause_17561_f_AppliedSeparately(f.activities[i], TAX_YEAR) then 0 else r.results[i].unallowed))
  }

  function Dollar(clause: string, reason: string, expected: Dollars, actual: Dollars): seq<ClauseViolation> {
    if expected == actual then [] else [ClauseViolation("CA_RTC_17561", clause, reason, expected, actual)]
  }

  function Rule(clause: string, reason: string, holds: bool, actual: Dollars): seq<ClauseViolation> {
    if holds then [] else [ClauseViolation("CA_RTC_17561", clause, reason, 0, actual)]
  }

  /*
   * General Information B: individuals file form FTB 3801 when they have "losses (including prior year
   * unallowed losses) from passive activities". Not needed when the only passive activities are rentals with
   * a net loss that the allowance covers in full.
   */
  predicate Clause_3801_B_MustFile(f: Facts)
    requires ValidFacts(f)
  {
    var losses := TotalOf(PartsIV(f)).loss + TotalOf(PartsIV(f)).carried + TotalOf(PartsV(f)).loss + TotalOf(PartsV(f)).carried;
    var onlyRentals := forall i :: 0 <= i < |f.activities| ==> PartV(f, f.activities[i]) == NOTHING;
    && losses > 0
    && !(onlyRentals && Combined(f) < 0 && -Combined(f) <= Clause_469_i_Allowance(f))
  }

  function CheckRow(clause: string, expected: Row, actual: Row): seq<ClauseViolation> {
    Dollar(clause + "a", "Net income", expected.income, actual.income)
    + Dollar(clause + "b", "Net loss", expected.loss, actual.loss)
    + Dollar(clause + "c", "Prior year unallowed losses", expected.carried, actual.carried)
  }

  // Line 10: the income of lines 1a and 2a. The form stops at line 3 when that is not a loss.
  function Line10(f: Facts): Dollars
    requires ValidFacts(f)
  {
    if Combined(f) < 0 || ACTIVE_AFTER_LINE_3_RULE.chosen == GoToLine10
    then TotalOf(PartsIV(f)).income + TotalOf(PartsV(f)).income else 0
  }

  function CheckForm3801(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    requires ValidFacts(f) && |r.results| == |f.activities|
  {
    match r.form3801
    case NotFiled =>
      Rule("3801 B/who must file", "A passive loss, and the return has no form FTB 3801",
        !Clause_3801_B_MustFile(f), Clause_469_d_1_PassiveActivityLoss(f))
    case Filed(rentals, rentalNet, others, otherNet, combined, partII, passiveIncome, allowed, _) =>
      var partIV := TotalOf(PartsIV(f));
      var partV := TotalOf(PartsV(f));
      CheckRow("469(i)(1)/3801 L1", partIV, rentals)
      + Dollar("469(i)(1)/3801 L1d", "Rentals with active participation, combined", NetOfRow(partIV), rentalNet)
      + CheckRow("469(d)(1)/3801 L2", partV, others)
      + Dollar("469(d)(1)/3801 L2d", "All other passive activities, combined", NetOfRow(partV), otherNet)
      + Dollar("469(d)(1)/3801 L3", "All passive activities, combined", Combined(f), combined)
      + CheckPartII(f, partII)
      + Dollar("469(d)(1)/3801 L10", "The income of the passive activities", Line10(f), passiveIncome)
      + Dollar("469(d)(1)/3801 L11", "Losses allowed: the passive income and the allowance",
          Line10(f) + (if Combined(f) < 0 then AllowanceOnReturn(f, r) else 0), allowed)
  }

  function CheckPartII(f: Facts, partII: PartII): seq<ClauseViolation>
    requires ValidFacts(f)
  {
    var needed := Clause_469_i_5_B_SubsectionApplies(f) && Combined(f) < 0 && NetOfRow(TotalOf(PartsIV(f))) < 0;
    match partII
    case Skipped => Rule("469(i)(5)(B)/3801 Part II", "The return leaves out an allowance it can take", !needed, 0)
    case Completed(modifiedAgi, ceiling, taken) =>
      Rule("469(i)(5)(B)/3801 Part II", "The return takes an allowance it cannot take", needed, taken)
      + Dollar("469(i)(3)(E)/3801 L6", "Modified adjusted gross income", Pos(Clause_469_i_3_E_ModifiedAgi(f)), modifiedAgi)
      + Dollar("469(i)(3)(A)/3801 L8", "The dollar limit after the reduction", Clause_469_i_3_A_Ceiling(f), ceiling)
      + Dollar("469(i)(1)/3801 L9", "The allowance for rental real estate", Clause_469_i_Allowance(f), taken)
  }

  // A share that is off. The expected amount is the exact share, rounded to the nearest dollar.
  function Share(
    clause: string, reason: string, printed: Dollars, total: Dollars, part: Dollars, whole: Dollars, sharing: nat, ratios: Ratios
  ): seq<ClauseViolation> {
    if IsRatableShare(printed, total, part, whole, sharing, ratios) then []
    else [ClauseViolation("CA_RTC_17561", clause, reason, if part > 0 && whole > 0 then RoundRatio(total * part, whole) else 0, printed)]
  }

  function RatiosOf(r: ReturnSnapshot): Ratios {
    if r.form3801.Filed? then r.form3801.ratios else Exact
  }

  // One activity's share of the allowance and of the disallowed loss.
  function CheckResult(f: Facts, r: ReturnSnapshot, a: Activity, result: Result): seq<ClauseViolation>
    requires ValidFacts(f) && ValidActivity(a) && |r.results| == |f.activities|
  {
    var allowance := AllowanceOnReturn(f, r);
    var losses := LossesOfActivities(f);
    var rentals := RentalLosses(f);
    (if Clause_17561_f_AppliedSeparately(a, TAX_YEAR) then
       Dollar("17561(f)/allowance", "No allowance for a publicly traded partnership", 0, result.allowance)
       + Dollar("17561(f)/unallowed", "The partnership's own net loss", Clause_17561_f_PartnershipUnallowed(a), result.unallowed)
     else if r.form3801.NotFiled? then
       Dollar("469(j)(4)/3801 Part VI", "A share of an allowance with no form FTB 3801", 0, result.allowance)
     else
       Share("469(j)(4)/3801 Part VI", "The activity's ratable share of the allowance",
         result.allowance, allowance, Pos(-NetOfRow(Clause_469_i_1_PartIV(f, a))), SumSeq(rentals), CountPositive(rentals), RatiosOf(r))
       + Share("469(j)(4)/3801 Part VII", "The activity's ratable share of the disallowed loss",
           result.unallowed, Clause_469_d_1_PassiveActivityLoss(f) - Clause_469_i_Allowance(f),
           Clause_469_j_4_LossFromActivity(f, a) - result.allowance, SumSeq(losses) - allowance, CountPositive(losses), RatiosOf(r)))
    + CheckItems(a, result, RatiosOf(r))
  }

  function CheckItems(a: Activity, result: Result, ratios: Ratios): seq<ClauseViolation> {
    if |result.unallowedOfItem| != |a.items| then
      [ClauseViolation("CA_RTC_17561", "facts/items", "One unallowed amount for each item", |a.items|, |result.unallowedOfItem|)]
    else
      var bases := BasesOfItems(a);
      Dollar("469(j)(4)/activity total", "The items' unallowed amounts", result.unallowed, SumSeq(result.unallowedOfItem))
      + CheckItemShares(result.unallowed, result.unallowedOfItem, bases, SumSeq(bases), CountPositive(bases), ratios)
  }

  function CheckItemShares(
    total: Dollars, printed: seq<Dollars>, bases: seq<Dollars>, whole: Dollars, sharing: nat, ratios: Ratios
  ): seq<ClauseViolation>
    requires |printed| == |bases|
  {
    if |printed| == 0 then []
    else
      Share("469(j)(4)/within the activity", "The item's ratable share of the activity's unallowed loss",
        printed[0], total, bases[0], whole, sharing, ratios)
      + CheckItemShares(total, printed[1..], bases[1..], whole, sharing, ratios)
  }

  function CheckResults(f: Facts, r: ReturnSnapshot, i: nat): seq<ClauseViolation>
    requires ValidFacts(f) && |r.results| == |f.activities| && i <= |f.activities|
    decreases |f.activities| - i
  {
    if i == |f.activities| then []
    else CheckResult(f, r, f.activities[i], r.results[i]) + CheckResults(f, r, i + 1)
  }

  // ---------------------------------------------------------------------------
  // The California adjustment: Step 4 and Schedule CA (540)
  // ---------------------------------------------------------------------------

  // Column (c): the item's California income less the losses that this section allows. The amount the
  // return did not allow is `unallowed`.
  function CaliforniaAfterLimits(item: Item, unallowed: Dollars): Dollars {
    item.income - item.deductions - item.carriedLoss + unallowed
  }

  function CaliforniaOn(schedule: Schedule, a: Activity, result: Result): Dollars {
    SumSeq(seq(|a.items|, i requires 0 <= i < |a.items| =>
      if a.items[i].schedule == schedule && i < |result.unallowedOfItem|
      then CaliforniaAfterLimits(a.items[i], result.unallowedOfItem[i]) else 0))
  }

  function FederalOn(schedule: Schedule, a: Activity): Dollars {
    SumSeq(seq(|a.items|, i requires 0 <= i < |a.items| =>
      if a.items[i].schedule == schedule then a.items[i].federalAfterLimits else 0))
  }

  predicate IsOn(schedule: Schedule, a: Activity) {
    exists j :: 0 <= j < |a.items| && a.items[j].schedule == schedule
  }

  predicate ReportsOn(f: Facts, schedule: Schedule) {
    exists i :: 0 <= i < |f.activities| && IsOn(schedule, f.activities[i])
  }

  predicate ReportsPassiveOn(f: Facts, schedule: Schedule) {
    exists i :: 0 <= i < |f.activities| && IsOn(schedule, f.activities[i]) && Clause_17561_a_IsPassive(f.activities[i])
  }

  /*
   * §§ 17072 and 17551(a): California income takes these activities with the losses that this section allows,
   * and Schedule CA (540) shows the difference from the federal amount on the line of the schedule that
   * reports them: line 3 for Schedule C, line 5 for Schedule E, line 6 for Schedule F. More California income
   * is column C, less is column B. A schedule with no activity in the facts is not checked.
   */
  function Clause_17551_a_CheckAdjustment(f: Facts, r: ReturnSnapshot, schedule: Schedule, printed: ScheduleResult, name: string): seq<ClauseViolation>
    requires |r.results| == |f.activities|
  {
    var california := SumSeq(seq(|f.activities|, i requires 0 <= i < |f.activities| =>
      CaliforniaOn(schedule, f.activities[i], r.results[i])));
    var federal := SumSeq(seq(|f.activities|, i requires 0 <= i < |f.activities| => FederalOn(schedule, f.activities[i])));
    if !ReportsOn(f, schedule) then
      Rule("3801 Step 4/" + name, "A worksheet for a schedule with no activity", printed.worksheet.Blank?, 0)
    else
      (match printed.worksheet
       case Blank =>
         Rule("3801 Step 4/" + name, "Form FTB 3801 files with no worksheet for a passive activity",
           r.form3801.NotFiled? || !ReportsPassiveOn(f, schedule), 0)
       case Totals(columnC, columnD, columnE) =>
         Dollar("3801 Step 4/" + name + " (c)", "California amount after the limits", california, columnC)
         + Dollar("3801 Step 4/" + name + " (d)", "Federal amount after the limits", federal, columnD)
         + Dollar("3801 Step 4/" + name + " (e)", "California less federal", california - federal, columnE))
      + Dollar("17551(a)/" + name + " column A", "The federal amount", federal, printed.line.federal)
      + Dollar("17551(a)/" + name + " column B", "California income is less", Pos(federal - california), printed.line.subtraction)
      + Dollar("17551(a)/" + name + " column C", "California income is more", Pos(california - federal), printed.line.addition)
  }

  // ---------------------------------------------------------------------------
  // Form FTB 3801-CR
  // ---------------------------------------------------------------------------

  function CheckCreditLine(clause: string, expected: CreditLine, actual: CreditLine): seq<ClauseViolation> {
    Dollar(clause + "a", "Credits of this year", expected.current, actual.current)
    + Dollar(clause + "b", "Prior year unallowed credits", expected.carried, actual.carried)
    + Dollar(clause + "c", "Lines a and b", expected.total, actual.total)
  }

  function CheckCredits(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    requires ValidFacts(f) && |r.results| == |f.activities| && |r.unallowedCredits| == |f.credits|
  {
    var usedByLoss := Clause_469_i_3_D_UsedByLoss(f, r);
    var allowed := Clause_469_a_1_AllowedCredits(f, usedByLoss);
    match r.form3801CR
    case CreditFormNotFiled =>
      Rule("17561(b)/3801-CR", "A limited credit, and the return has no form FTB 3801-CR", TotalCredits(f) == 0, TotalCredits(f))
    case CreditFormFiled(line1, line2, line3, line4, line5, line6, line7, partII, line17) =>
      CheckCreditLine("469(i)(1)/3801-CR L1", CreditsOn(f, Line1), line1)
      + CheckCreditLine("17561(d)/3801-CR L2", CreditsOn(f, Line2), line2)
      + CheckCreditLine("17561(d)/3801-CR L3", CreditsOn(f, Line3), line3)
      + CheckCreditLine("469(d)(2)/3801-CR L4", CreditsOn(f, Line4), line4)
      + Dollar("469(d)(2)/3801-CR L5", "The credits of all passive activities", TotalCredits(f), line5)
      + Dollar("469(d)(2)/3801-CR L6", "The tax on net passive income", Clause_469_d_2_TaxOnPassiveIncome(f), line6)
      + Dollar("469(d)(2)/3801-CR L7", "The passive activity credit", Clause_469_d_2_PassiveActivityCredit(f), line7)
      + CheckCreditPartII(f, partII, usedByLoss)
      + Dollar("469(a)(1)/3801-CR L17", "Credits allowed", allowed, line17)
      + CheckUnallowed(f, r, usedByLoss, 0)
  }

  function CheckCreditPartII(f: Facts, partII: CreditPartII, usedByLoss: Dollars): seq<ClauseViolation>
    requires ValidFacts(f)
  {
    var credit := Clause_469_d_2_PassiveActivityCredit(f);
    var rentals := CreditsOn(f, Line1).total;
    match partII
    case CreditSkipped =>
      Rule("469(i)(1)/3801-CR Part II", "The return leaves out an allowance it can take", rentals == 0 || credit == 0, rentals)
    case CreditCompleted(line8, modifiedAgi, ceiling, leftOfLimit, taxOnIt, allowed) =>
      Rule("469(i)(1)/3801-CR Part II", "The return takes an allowance it cannot take", rentals > 0, allowed)
      + Dollar("469(i)(1)/3801-CR L8", "The rentals' part of the credit", Min(rentals, credit), line8)
      + Dollar("469(i)(3)(E)/3801-CR L10", "Modified adjusted gross income", Pos(Clause_469_i_3_E_ModifiedAgi(f)), modifiedAgi)
      + Dollar("469(i)(3)(A)/3801-CR L12", "The dollar limit after the reduction", Clause_469_i_3_A_Ceiling(f), ceiling)
      + Dollar("469(i)(3)(D)/3801-CR L14", "What the loss leaves of the limit", Clause_469_i_3_D_LeftOfLimit(f, usedByLoss), leftOfLimit)
      + Dollar("469(j)(5)/3801-CR L15", "The tax on what is left", TaxAttributableTo(f, Clause_469_i_3_D_LeftOfLimit(f, usedByLoss)), taxOnIt)
      + Dollar("469(i)(1)/3801-CR L16", "The credits of the rentals", Clause_469_j_5_RentalCredits(f, usedByLoss), allowed)
  }

  /*
   * IRC § 469(j)(4): the disallowed credit "shall be allocated ... on a pro rata basis" (federal Worksheets 5
   * to 9). A credit first takes its share of line 16, by its part of line 1c, and the rest shares what is
   * disallowed. The housing credits of lines 2 and 3 are covered in full before anything is disallowed.
   * Two shares are rounded, so the share may be off by n - 1 dollars, with n credits, and by 1 for one.
   */
  function Clause_469_j_4_PoolOfCredit(f: Facts, c: Credit, ofRentals: Dollars): int {
    var onLine1 := CurrentOn(f, Line1, c) + CarriedOn(f, Line1, c);
    var onLine4 := CurrentOn(f, Line4, c) + CarriedOn(f, Line4, c);
    var rentals := CreditsOn(f, Line1).total;
    // The credit less its share of line 16, times `rentals`.
    if rentals == 0 then onLine4 else (onLine1 + onLine4) * rentals - ofRentals * onLine1
  }

  function CheckUnallowed(f: Facts, r: ReturnSnapshot, usedByLoss: Dollars, i: nat): seq<ClauseViolation>
    requires ValidFacts(f) && |r.unallowedCredits| == |f.credits| && i <= |f.credits|
    decreases |f.credits| - i
  {
    if i == |f.credits| then
      Dollar("469(j)(4)/credits total", "The credits' unallowed parts",
        TotalCredits(f) - Clause_469_a_1_AllowedCredits(f, usedByLoss), SumSeq(r.unallowedCredits))
    else
      var ofRentals := Clause_469_j_5_RentalCredits(f, usedByLoss);
      var pools := seq(|f.credits|, j requires 0 <= j < |f.credits| => Clause_469_j_4_PoolOfCredit(f, f.credits[j], ofRentals));
      var whole := SumSeq(pools);
      var disallowed := TotalCredits(f) - Clause_469_a_1_AllowedCredits(f, usedByLoss);
      var off := Abs(r.unallowedCredits[i] * whole - disallowed * pools[i]);
      var isShare := if whole <= 0 || pools[i] <= 0 then r.unallowedCredits[i] == 0
                     else off <= Max(1, CountPositive(pools) - 1) * whole;
      (if isShare then [] else
         [ClauseViolation("CA_RTC_17561", "469(j)(4)/credit", "The credit's ratable share of the disallowed credit",
            if whole > 0 then RoundRatio(disallowed * pools[i], whole) else 0, r.unallowedCredits[i])])
      + CheckUnallowed(f, r, usedByLoss, i + 1)
  }

  // ---------------------------------------------------------------------------
  // The check
  // ---------------------------------------------------------------------------

  function Check_CA_RTC_17561(f: Facts, r: ReturnSnapshot): seq<ClauseViolation> {
    if !ValidFacts(f) then
      [ClauseViolation("CA_RTC_17561", "facts", "An amount is below 0, or an activity has no item", 0, 0)]
    else if |r.results| != |f.activities| || |r.unallowedCredits| != |f.credits| then
      [ClauseViolation("CA_RTC_17561", "facts/results", "One result for each activity and each credit", |f.activities| + |f.credits|, |r.results| + |r.unallowedCredits|)]
    else
      CheckForm3801(f, r)
      + Dollar("469(a)(1)/unallowed", "The passive activity loss less the allowance",
          Clause_469_d_1_PassiveActivityLoss(f) - Clause_469_i_Allowance(f), TotalUnallowed(f, r))
      + CheckResults(f, r, 0)
      + Clause_17551_a_CheckAdjustment(f, r, ScheduleC, r.scheduleC, "Sch CA line 3")
      + Clause_17551_a_CheckAdjustment(f, r, ScheduleE, r.scheduleE, "Sch CA line 5")
      + Clause_17551_a_CheckAdjustment(f, r, ScheduleF, r.scheduleF, "Sch CA line 6")
      + CheckCredits(f, r)
  }

  // ---------------------------------------------------------------------------
  // What the text means
  // ---------------------------------------------------------------------------

  // § 17561(a): the federal answer on real estate professionals changes no line but the income limit. With
  // the same facts and another answer, the passive activity loss and what the allowance covers are the same.
  lemma ProfessionalChangesOnlyTheIncomeLimit(f: Facts, answer: bool)
    requires ValidFacts(f)
    ensures var other := f.(federalProfessional := answer);
      && Clause_469_d_1_PassiveActivityLoss(other) == Clause_469_d_1_PassiveActivityLoss(f)
      && Clause_469_i_1_AttributableLoss(other) == Clause_469_i_1_AttributableLoss(f)
  {
    var other := f.(federalProfessional := answer);
    assert PartsIV(other) == PartsIV(f);
    assert seq(|other.activities|, i requires 0 <= i < |other.activities| => NetOfRow(RowOf(other.activities[i])))
        == seq(|f.activities|, i requires 0 <= i < |f.activities| => NetOfRow(RowOf(f.activities[i])));
    assert LossesOfActivities(other) == LossesOfActivities(f);
    assert RentalLosses(other) == RentalLosses(f);
  }

  // § 17561(a): a rental activity is passive, also with material participation.
  lemma EachRentalIsPassive(a: Activity)
    requires Clause_469_j_8_IsRentalActivity(a) && !a.homeUnder280A
    ensures Clause_17561_a_IsPassive(a)
  {}

  /*
   * 26 CFR § 1.469-9(j)(2), its example with any amounts. A professional has `other` income, a rental X with a
   * loss of this year and carried losses, and a rental Y with income that the carried losses offset. The
   * federal return allows X's loss, Y's income and an allowance. Modified adjusted gross income is `other`:
   * no loss goes back twice. (The example: 50,000, 20,000, 40,000 and 25,000, so federal AGI is 5,000.)
   */
  lemma ProfessionalExample(f: Facts, other: Dollars, loss: Dollars, income: Dollars, allowance: Dollars)
    requires loss >= 0 && income >= 0 && allowance >= 0
    requires f.federalProfessional && |f.activities| == 1 + 1
    requires forall i :: 0 <= i < |f.activities| ==>
      var a := f.activities[i];
      a.kind.UseOfRealEstate? && a.customerUse.LongTerm? && !a.otherRentalException && |a.items| == 1
    requires f.activities[0].materiallyParticipated && !f.activities[1].materiallyParticipated
    requires f.activities[0].items[0].federalOfThisYear == -loss
    requires f.federalAllowance == allowance && f.federalAgi == other - loss - income - allowance + income
    requires f.militaryPayOutsideCalifornia == 0 && f.tribalMilitaryPay == 0
    requires f.taxableSocialSecurity == 0 && f.excludedBondInterest == 0 && f.excludedAdoptionBenefits == 0
    requires f.retirementDeduction == 0 && f.studentLoanInterest == 0 && f.section250Deduction == 0
    ensures Clause_469_i_3_E_ModifiedAgi(f) == other
  {
    var x := f.activities[0];
    var losses := seq(|f.activities|, i requires 0 <= i < |f.activities| => ProfessionalLoss(f, f.activities[i]));
    SumOfOne(x.items[0].federalOfThisYear);
    assert seq(|x.items|, i requires 0 <= i < |x.items| => x.items[i].federalOfThisYear) == [x.items[0].federalOfThisYear];
    assert losses == [loss, 0];
    assert losses[1..] == [0];
    SumOfOne(0);
  }

  // IRC § 469(i)(2): the loss and the credits share one limit. What the loss used and what is left for the
  // credits add up to the limit.
  lemma OneLimitForLossesAndCredits(f: Facts, r: ReturnSnapshot)
    requires ValidFacts(f) && |r.results| == |f.activities| && r.form3801.NotFiled?
    requires Clause_469_i_5_B_SubsectionApplies(f)
    ensures var used := Clause_469_i_3_D_UsedByLoss(f, r);
      used + Clause_469_i_3_D_LeftOfLimit(f, used) == Clause_469_i_3_A_Ceiling(f)
  {}

  // The statute takes 50 percent of the excess off the limit. Lines 5 to 8 take 50 percent of what is left
  // below $150,000. The two agree at every income.
  lemma CeilingIsFormLine8(f: Facts)
    requires Clause_469_i_5_B_SubsectionApplies(f)
    ensures var line5 := if f.filingStatus == MFS then FORM_LINE_5_SEPARATE.value else FORM_LINE_5.value;
      var line7 := Pos(line5 - Pos(Clause_469_i_3_E_ModifiedAgi(f)));
      Clause_469_i_3_A_Ceiling(f)
        == Min(Clause_469_i_2_DollarLimit(f), RoundRatio(REDUCTION_RATE_i3A.value * line7, PERCENT))
  {}

  // IRC § 469(i): the allowance is never above the dollar limit or the passive activity loss, and a married
  // person who files separately and did not live apart all year has none.
  lemma AllowanceLimits(f: Facts)
    requires ValidFacts(f)
    ensures 0 <= Clause_469_i_Allowance(f) <= Clause_469_i_2_DollarLimit(f)
    ensures Clause_469_i_Allowance(f) <= Clause_469_d_1_PassiveActivityLoss(f)
    ensures f.filingStatus == MFS && !f.livedApartAllYear ==> Clause_469_i_Allowance(f) == 0
  {}

  // § 17561(c) releases the loss above the net income of the other passive activities. The form leaves the
  // whole loss off. The passive activity loss is the same: with the literal text, the loss that stays
  // passive is no more than the income it is set against.
  lemma ReleaseLeavesTheSameLoss(loss: Dollars, netOfOthers: Dollars)
    requires loss >= 0
    ensures var released := Pos(loss - Pos(netOfOthers));
      Pos(-(netOfOthers - (loss - released))) == Pos(-netOfOthers)
  {}

  // IRC § 469(f)(1)(C) and § 17561(c): an activity that is not passive this year keeps or releases its carried
  // loss, and no more. What the sale releases is the same whatever the activity loses this year.
  lemma ANonpassiveLossIsNotReleased(a: Activity)
    requires ValidActivity(a) && !Clause_17561_a_IsPassive(a) && NetOfThisYear(a) <= 0 && a.disposition.SoldInFull?
    ensures Clause_17561_c_ReleasedLoss(a) == Clause_469_b_CarriedLoss(a)
  {
    var carried := seq(|a.items|, i requires 0 <= i < |a.items| => a.items[i].carriedLoss);
    SumSeqNonNeg(carried);
  }

  // § 17561(d): with only housing credits on the return, all of them are allowed, whatever the income is and
  // whatever the loss used. Spouses who file separately and lived together are the exception.
  lemma HousingCreditsAreAllowedInFull(f: Facts, usedByLoss: Dollars)
    requires ValidFacts(f) && Clause_469_i_5_B_SubsectionApplies(f)
    requires CreditsOn(f, Line1).total == 0 && CreditsOn(f, Line4).total == 0
    requires CreditsOn(f, Line2).total + CreditsOn(f, Line3).total >= 0
    requires Clause_469_d_2_TaxOnPassiveIncome(f) >= 0
    requires TaxAttributableTo(f, Clause_469_i_3_D_LeftOfLimit(f, usedByLoss)) >= 0
    ensures Clause_469_a_1_AllowedCredits(f, usedByLoss) == TotalCredits(f)
  {}

  // The Board's example of a publicly traded partnership: $7,000 of income and $5,000 carried. Nothing is
  // disallowed, and $2,000 is left.
  lemma PartnershipExample(a: Activity)
    requires ValidActivity(a) && a.publiclyTraded && a.disposition == Kept
    requires !a.netIncomeIsNonpassive && !a.homeUnder280A && a.kind == TradeOrBusiness && !a.materiallyParticipated
    requires |a.items| == 1
    requires a.items[0].income == EXAMPLE_INCOME.value && a.items[0].deductions == 0
    requires a.items[0].carriedLoss == EXAMPLE_CARRIED.value
    ensures Clause_17561_f_PartnershipUnallowed(a) == 0
    ensures CaliforniaAfterLimits(a.items[0], 0) == EXAMPLE_GAIN.value
  {
    var item := a.items[0];
    SumOfOne(item.carriedLoss);
    SumOfOne(item.income - item.deductions);
    SumOfOne(Pos(item.deductions - item.income));
    assert seq(|a.items|, i requires 0 <= i < |a.items| => a.items[i].carriedLoss) == [item.carriedLoss];
    assert seq(|a.items|, i requires 0 <= i < |a.items| => a.items[i].income - a.items[i].deductions) == [item.income - item.deductions];
    assert seq(|a.items|, i requires 0 <= i < |a.items| => Pos(a.items[i].income - a.items[i].deductions)) == [item.income - item.deductions];
    assert seq(|a.items|, i requires 0 <= i < |a.items| => Pos(a.items[i].deductions - a.items[i].income)) == [Pos(item.deductions - item.income)];
  }

  lemma SumOfOne(x: Dollars)
    ensures SumSeq([x]) == x
  {
    assert [x][1..] == [];
  }

  // ---------------------------------------------------------------------------
  // Coverage
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<ClauseCitation> {
    [
      ClauseCitation("Clause_17561_a_IsPassive", [CaSourceIds.CA_RTC_s17561__a, CaSourceIds.CORPUS_ca_3801_inst_2025__material_participation_in_real_property_business_irc_section_469_c_7__b01]),
      ClauseCitation("Clause_17561_b_IsLimited", [CaSourceIds.CA_RTC_s17561__b, CaSourceIds.CORPUS_ca_3801cr_inst_2025__c_who_must_file__b01]),
      ClauseCitation("Clause_17561_c_1_LossOfTheActivity", [CaSourceIds.CA_RTC_s17561__c]),
      ClauseCitation("Clause_17561_c_ReleasedLoss", [CaSourceIds.CA_RTC_s17561__c, CaSourceIds.CORPUS_irs_8582_inst_2025__reporting_an_entire_disposition_on_form_4797_or__b01]),
      ClauseCitation("Clause_17561_d_DollarLimitApplies", [CaSourceIds.CA_RTC_s17561__d]),
      ClauseCitation("Clause_17561_d_HousingCredits", [CaSourceIds.CA_RTC_s17561__d, CaSourceIds.CORPUS_ca_3801cr_inst_2025__rental_real_estate_activities__b01]),
      ClauseCitation("Clause_17561_f_AppliedSeparately", [CaSourceIds.CA_RTC_s17561__f, CaSourceIds.CORPUS_ca_3801_inst_2025__passive_activity_loss_rules_for_partners_in_ptps__b01]),
      ClauseCitation("Clause_17561_f_PartnershipUnallowed", [CaSourceIds.CA_RTC_s17561__f, CaSourceIds.CORPUS_ca_3801_inst_2025__passive_activity_loss_rules_for_partners_in_ptps__b01]),
      ClauseCitation("Clause_469_d_1_Row", [CaSourceIds.CORPUS_ca_3801_face_2025__face_part_iv__b01, CaSourceIds.CORPUS_ca_3801_face_2025__face_part_v__b01, CaSourceIds.CORPUS_irs_8582_inst_2025__former_passive_activities__b02]),
      ClauseCitation("Clause_469_f_1_A_OffsetByItsIncome", [CaSourceIds.CORPUS_irs_8582_inst_2025__former_passive_activities__b01, CaSourceIds.CORPUS_irs_8582_inst_2025__former_passive_activities__b02]),
      ClauseCitation("Clause_17140_5_d_2_MilitaryPay", [CaSourceIds.CA_RTC_s17140_5__d, CaSourceIds.CORPUS_ca_3801_inst_2025__part_ii__b01, CaSourceIds.CORPUS_ca_3801cr_inst_2025__line_10__b01, CaSourceIds.CORPUS_ftb_pub_1001_2025__item_differences_between_federal__b02]),
      ClauseCitation("Clause_469_i_2_DollarLimit", [CaSourceIds.CORPUS_ca_3801_face_2025__face_part_ii__b01, CaSourceIds.CORPUS_ca_3801cr_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_469_i_3_E_ModifiedAgi", [CaSourceIds.CORPUS_ca_3801_inst_2025__part_ii__b02, CaSourceIds.CORPUS_ca_3801cr_inst_2025__line_10__b01, CaSourceIds.CORPUS_irs_8582_inst_2025__line_6__b01]),
      ClauseCitation("Clause_469_i_3_E_LossesThatGoBack", [CaSourceIds.CORPUS_ca_3801_inst_2025__part_ii__b02, CaSourceIds.CORPUS_irs_8582_inst_2025__line_6__b01]),
      ClauseCitation("Clause_469_i_3_D_UsedByLoss", [CaSourceIds.CORPUS_ca_3801cr_face_2025__face_part_ii__b01, CaSourceIds.CORPUS_ca_3801_inst_2025__b_who_must_file__b01]),
      ClauseCitation("Clause_469_d_2_TaxOnPassiveIncome", [CaSourceIds.CORPUS_ca_3801cr_inst_2025__line_6__b01]),
      ClauseCitation("Clause_469_j_5_RentalCredits", [CaSourceIds.CORPUS_ca_3801cr_inst_2025__line_15__b01]),
      ClauseCitation("Clause_469_a_1_AllowedCredits", [CaSourceIds.CORPUS_ca_3801cr_inst_2025__line_7__b01, CaSourceIds.CORPUS_ca_3801cr_face_2025__face_part_iii__b01]),
      ClauseCitation("Clause_469_j_9_CarriedCredit", [CaSourceIds.CORPUS_ca_3801cr_inst_2025__dispositions__b01]),
      ClauseCitation("Clause_3801_B_MustFile", [CaSourceIds.CORPUS_ca_3801_inst_2025__b_who_must_file__b01]),
      ClauseCitation("Clause_17551_a_CheckAdjustment", [CaSourceIds.CORPUS_ca_3801_inst_2025__individuals__b01, CaSourceIds.CORPUS_ca_3801_inst_2025__step_4_figuring_the_california_adjustment__b02])
    ]
  }

  function OutOfScopeBlocks(): seq<OutOfScopeBlock> {
    [
      OutOfScopeBlock(CaSourceIds.CA_RTC_s17561__e, "Section 502 of the Tax Reform Act of 1986 let an investor in low-income housing built before the Act deduct losses for a period that ended in the 1990s. It changes no 2025 return.")
    ]
  }

  function Coverage(): ModuleCoverage {
    ModuleCoverage("CA_RTC_17561_PassiveLoss", [CaSourceIds.SEC_CA_RTC_s17561], ClauseCitations(), OutOfScopeBlocks())
  }
}
