/*
 * Blind Pass-1 Dafny 4.11 Formalization:
 * IRC § 911 — Foreign Earned Income & Housing Exclusions (Form 2555, TY 2025)
 *
 * Strictly translated from:
 *   formal/dafny/packets/IRC_911_ForeignEarnedIncome.md
 *
 * All amounts are exact mathematical integers (Dollars / Cents / BasisPoints)
 * via TaxCore. No floating-point numbers, no `assume`, no `{:verify false}`,
 * and no `expect`.
 */

include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"

module IRC_911_ForeignEarnedIncome {
  import opened TaxCore
  import IrsSourceIds

  // =========================================================================
  // TY 2025 Statutory & Form 2555 Constants
  // =========================================================================

  // irs-2555-face-2025::sec::face-part-vii::b01 (line 37)
  // irs-2555-inst-2025::sec::what-s-new::b01
  const FEIE_MAX_2025: Dollars := 130_000

  // usc-26-2025::sec::s911::b-2-D (pre-COLA statutory base)
  const FEIE_STATUTORY_BASE_2005: Dollars := 80_000

  // irs-2555-face-2025::sec::face-part-vi::b01 (line 32)
  // irs-2555-inst-2025::sec::line-29b::b01
  // irs-2555-inst-2025::sec::limit-on-housing-expenses-worksheet-line-29b::b01
  const DAYS_IN_TAX_YEAR_2025: int := 365

  // usc-26-2025::sec::s911::d-1 (subparagraph (B))
  // irs-2555-inst-2025::sec::part-iii-taxpayers-qualifying-under::b01
  const PHYSICAL_PRESENCE_MIN_DAYS: int := 330

  // usc-26-2025::sec::s911::c-1 (16% of exclusion amount)
  // irs-2555-face-2025::sec::face-part-vi::b01 (line 32: $20,800 full year, $56.99/day)
  const HOUSING_BASE_PERCENT: int := 16
  const HOUSING_BASE_FULL_YEAR_2025: Dollars := 20_800
  const HOUSING_BASE_DAILY_CENTS_2025: Cents := 5_699

  // usc-26-2025::sec::s911::c-2 (30% of exclusion amount)
  // irs-2555-inst-2025::sec::line-29b::b01 (line 29b: $39,000 full year, $106.85/day)
  const HOUSING_LIMIT_DEFAULT_PERCENT: int := 30
  const HOUSING_LIMIT_DEFAULT_FULL_YEAR_2025: Dollars := 39_000
  const HOUSING_LIMIT_DEFAULT_DAILY_CENTS_2025: Cents := 10_685

  // usc-26-2025::sec::s911::d-2 (subparagraph (B): 30% cap for capital+services business)
  const TRADE_BUSINESS_MAX_EARNED_PCT: int := 30

  // =========================================================================
  // Conflict & Ambiguity Choices (Single Source of Truth)
  // =========================================================================

  datatype DailyRateRoundingMode =
    | FormDailyCentsRate      // $56.99/day & $106.85/day when days < 365; exact full year at 365
    | ExactAnnualProration    // RoundRatio(20800 * days, 365) & RoundRatio(39000 * days, 365)

  datatype FactorRoundingMode =
    | ExactFraction           // Exact integer ratio RoundRatio(amount * num, den)
    | ThreeDecimalFactor      // Round num/den to 3 decimal places first, then multiply

  datatype TradeBusinessProfitBasis =
    | AfterHalfSeTax          // Subtract deductible employer-equivalent half of SE tax first
    | GrossNetProfits         // Literal statutory "net profits of such trade or business"

  // Conflict 1: Partial/delegated rounding difference on housing base & default limit
  // for partial qualifying years (1 <= days < 365).
  const ACTIVE_DAILY_RATE_RULE: RuleChoice<DailyRateRoundingMode> := RuleChoice(
    id := "911-DAILY-RATE-ROUNDING-2025",
    chosen := FormDailyCentsRate,
    rejected := ExactAnnualProration,
    chosenSource := IrsSourceIds.CORPUS_irs_2555_face_2025__face_part_vi__b01 + "; " + IrsSourceIds.CORPUS_irs_2555_inst_2025__line_29b__b01 + "; " + IrsSourceIds.CORPUS_irs_2555_inst_2025__line_29b__b02,
    rejectedSource := IrsSourceIds.USC_s911__c_1 + "; " + IrsSourceIds.USC_s911__c_2,
    reason := "Form 2555 Line 32 ($56.99/day) and Line 29b Worksheet ($106.85/day) publish cent-rounded daily rates for partial years (<365 days) under delegated housing-cost guidance, matching the official $29,491 example for 276 days (vs $29,490 exact). Both agree at 0 and 365 days."
  )

  // Conflict 2: Form 2555 Line 39 allows "at least three places" for the FEIE day ratio;
  // rounding strictly to 3 decimal places diverges from exact daily proration.
  const ACTIVE_FEIE_PRORATION_RULE: RuleChoice<FactorRoundingMode> := RuleChoice(
    id := "911-FEIE-PRORATION-FACTOR-2025",
    chosen := ExactFraction,
    rejected := ThreeDecimalFactor,
    chosenSource := IrsSourceIds.USC_s911__b_2_A,
    rejectedSource := IrsSourceIds.CORPUS_irs_2555_face_2025__face_part_vii__b01,
    reason := "Statute requires computing FEIE 'on a daily basis'. Form 2555 Line 39 permits rounding 'to at least three places', so exact daily proration satisfies both statute and form without introducing up to $65 of truncation drift."
  )

  // Conflict 3: Form 2555 Line 35 allows "at least three places" for the employer-provided
  // housing ratio; rounding strictly to 3 decimal places diverges from exact proportion.
  const ACTIVE_HOUSING_RATIO_RULE: RuleChoice<FactorRoundingMode> := RuleChoice(
    id := "911-HOUSING-RATIO-FACTOR-2025",
    chosen := ExactFraction,
    rejected := ThreeDecimalFactor,
    chosenSource := IrsSourceIds.USC_s911__c_4_A,
    rejectedSource := IrsSourceIds.CORPUS_irs_2555_face_2025__face_part_vi__b01,
    reason := "Form 2555 Line 35 permits rounding 'to at least three places'. Exact ratio preserves the statutory employer-provided share under § 911(c)(4)(A) and agrees with 3-decimal rounding at 0%, 100%, and zero FEI."
  )

  // Conflict 4: Ambiguity in § 911(d)(2)(B) "net profits of such trade or business"
  // vs Form 2555 Line 20 instructions subtracting the deductible half of SE tax first.
  const ACTIVE_TRADE_BUSINESS_BASIS_RULE: RuleChoice<TradeBusinessProfitBasis> := RuleChoice(
    id := "911-TRADE-BUSINESS-NET-PROFIT-BASIS",
    chosen := AfterHalfSeTax,
    rejected := GrossNetProfits,
    chosenSource := IrsSourceIds.CORPUS_irs_2555_inst_2025__line_20__b01,
    rejectedSource := IrsSourceIds.USC_s911__d_2,
    reason := "Statute leaves 'net profits of such trade or business' undefined without specifying whether the employer-equivalent SE tax deduction is subtracted first; Form 2555 Line 20 instructions clarify subtracting it before applying the 30% cap."
  )

  function ConflictRecords(): seq<RuleConflictRecord> {
    [
      RuleConflictRecord(
        id := ACTIVE_DAILY_RATE_RULE.id,
        moduleName := "IRC_911_ForeignEarnedIncome",
        kind := "delegated_table",
        chosenLabel := "FormDailyCentsRate ($56.99 / $106.85 per day for <365 days)",
        rejectedLabel := "ExactAnnualProration (20800*days/365, 39000*days/365)",
        chosenSource := ACTIVE_DAILY_RATE_RULE.chosenSource,
        rejectedSource := ACTIVE_DAILY_RATE_RULE.rejectedSource,
        whenScope := "1 <= qualifyingDays < 365 with non-Notice-2025-16 location",
        reason := ACTIVE_DAILY_RATE_RULE.reason
      ),
      RuleConflictRecord(
        id := ACTIVE_FEIE_PRORATION_RULE.id,
        moduleName := "IRC_911_ForeignEarnedIncome",
        kind := "choice",
        chosenLabel := "ExactFraction (130000 * days / 365)",
        rejectedLabel := "ThreeDecimalFactor (Round(days/365, 3) * 130000)",
        chosenSource := ACTIVE_FEIE_PRORATION_RULE.chosenSource,
        rejectedSource := ACTIVE_FEIE_PRORATION_RULE.rejectedSource,
        whenScope := "1 <= qualifyingDays < 365",
        reason := ACTIVE_FEIE_PRORATION_RULE.reason
      ),
      RuleConflictRecord(
        id := ACTIVE_HOUSING_RATIO_RULE.id,
        moduleName := "IRC_911_ForeignEarnedIncome",
        kind := "choice",
        chosenLabel := "ExactFraction (housingCost * employerProvided / eligibleFei)",
        rejectedLabel := "ThreeDecimalFactor (Round(employerProvided/eligibleFei, 3) * housingCost)",
        chosenSource := ACTIVE_HOUSING_RATIO_RULE.chosenSource,
        rejectedSource := ACTIVE_HOUSING_RATIO_RULE.rejectedSource,
        whenScope := "0 < employerProvided < eligibleFei and housingCost > 0",
        reason := ACTIVE_HOUSING_RATIO_RULE.reason
      ),
      RuleConflictRecord(
        id := ACTIVE_TRADE_BUSINESS_BASIS_RULE.id,
        moduleName := "IRC_911_ForeignEarnedIncome",
        kind := "choice",
        chosenLabel := "AfterHalfSeTax (30% of netProfits - halfSeTax)",
        rejectedLabel := "GrossNetProfits (30% of netProfits)",
        chosenSource := ACTIVE_TRADE_BUSINESS_BASIS_RULE.chosenSource,
        rejectedSource := ACTIVE_TRADE_BUSINESS_BASIS_RULE.rejectedSource,
        whenScope := "tradeBusinessCapitalMaterial && halfSeTaxDeduction > 0",
        reason := ACTIVE_TRADE_BUSINESS_BASIS_RULE.reason
      )
    ]
  }

  // =========================================================================
  // Policy, Facts, and ReturnSnapshot
  // =========================================================================

  datatype Policy = Policy(
    dailyRateRounding: DailyRateRoundingMode,
    feieProrationRounding: FactorRoundingMode,
    housingRatioRounding: FactorRoundingMode,
    tradeBusinessProfitBasis: TradeBusinessProfitBasis
  )

  const DEFAULT_POLICY: Policy := Policy(
    dailyRateRounding := ACTIVE_DAILY_RATE_RULE.chosen,
    feieProrationRounding := ACTIVE_FEIE_PRORATION_RULE.chosen,
    housingRatioRounding := ACTIVE_HOUSING_RATIO_RULE.chosen,
    tradeBusinessProfitBasis := ACTIVE_TRADE_BUSINESS_BASIS_RULE.chosen
  )

  datatype Facts = Facts(
    // Elections (§ 911(a))
    electsFeie: bool,
    electsHousing: bool,

    // Qualification & Tax Home (§ 911(d)(1), (d)(3), (d)(4), (d)(5))
    isUSCitizen: bool,
    isUSResidentAlien: bool,
    taxHomeInForeignCountry: bool,
    abodeInUS: bool,
    servingInCombatZone: bool,
    bonaFideForeignResidentFullYear: bool,
    submittedNonResidentStatement: bool,
    exemptFromForeignTaxAsNonResident: bool,
    hasValid12MoPeriodIn2025: bool,
    physicalPresenceDaysIn12Mo: int,
    qualifyingDaysIn2025: int,

    // Waiver of Period of Stay (§ 911(d)(4))
    waiverWasResidentOrPresent: bool,
    waiverLeftAfterAug31_1978: bool,
    waiverAdverseConditionDetermined: bool,
    waiverWouldHaveQualifiedButFor: bool,

    // Restricted Country (§ 911(d)(8))
    inRestrictedCountry: bool,
    restrictedActivityExempt: bool,
    restrictedCountryPresenceDays12Mo: int,
    restrictedCountryDaysIn2025: int,
    restrictedCountryEarnedIncome: Dollars,
    restrictedCountryHousingExpenses: Dollars,

    // Foreign Earned Income Components (§ 911(b)(1), (b)(2)(B)-(C), (d)(2))
    foreignWagesAndSalaries: Dollars,
    tradeBusinessCapitalMaterial: bool,
    tradeBusinessGrossIncome: Dollars,     // § 911(d)(2)(A) & Form 2555 Line 20: gross income when capital is NOT material
    tradeBusinessNetProfits: Dollars,      // § 911(d)(2)(B) & Form 2555 Line 20: net profits (30% cap) ONLY when capital IS material
    halfSeTaxDeduction: Dollars,
    pensionOrAnnuityAmounts: Dollars,
    usGovEmployeeAmounts: Dollars,
    sec402bOr403cAmounts: Dollars,
    receivedAfterFollowingYearAmounts: Dollars,
    disguisedCorpDistributions: Dollars,
    priorYearServiceAmounts: Dollars,
    communityIncomeFromSpouseServices: Dollars,

    // Prior-year 2024 income received in 2025 (Form 2555 inst., line 45)
    priorYear2024ExclusionReceivedIn2025: Dollars,

    // Housing Expenses & Notice 2025-16 Location Limit (§ 911(c)(1)-(3))
    primaryHousingExpenses: Dollars,
    secondHouseholdExpenses: Dollars,
    secondHouseholdAdverseConditions: bool,
    lavishOrExtravagantExpenses: Dollars,
    interestTaxesCoopExpenses: Dollars,
    spouseClaimedJointHousing: bool,
    highCostLocationListed: bool,
    noticeFullYearLimit: Dollars,
    noticeDailyLimitCents: Cents,

    // Employer-Provided Amounts & Self-Employment (§ 911(c)(4)(D), inst. line 34)
    employerProvidedAmounts: Dollars,
    allIncomeIsSelfEmployment: bool,

    // Prior-year 2024 housing deduction carryover (§ 911(c)(4)(C))
    priorYearHousingCarryover: Dollars,

    // § 911(d)(6) disallowed deductions & § 911(f) tax stacking inputs
    // (IRC §§ 1, 1(h), and 55 rate tables are outside this packet.)
    disallowedDoubleBenefitDeductions: Dollars,
    taxableIncome: Dollars,
    netCapitalGainExclQualDiv: Dollars,
    qualifiedDividends: Dollars,
    regularTaxOnTaxableOnly: Dollars,
    regularTaxOnStacked: Dollars,
    regularTaxOnExcluded: Dollars,
    amtTaxableExcess: Dollars,
    amtTaxOnExcessOnly: Dollars,
    amtTaxOnStacked: Dollars,
    amtTaxOnExcluded: Dollars
  )

  datatype ReturnSnapshot = ReturnSnapshot(
    qualifiedIndividual: bool,
    qualifyingDays2025: int,
    eligibleForeignEarnedIncome: Dollars,       // Form 2555 Line 27
    qualifiedHousingExpenses: Dollars,          // Form 2555 Line 28
    housingExpenseLimit: Dollars,               // Form 2555 Line 29b
    housingBaseAmount: Dollars,                 // Form 2555 Line 32
    housingCostAmount: Dollars,                 // Form 2555 Line 33
    housingExclusion: Dollars,                  // Form 2555 Line 36
    proratedMaxFeie: Dollars,                   // Form 2555 Line 40
    foreignEarnedIncomeExclusion: Dollars,      // Form 2555 Line 42
    totalExcluded911a: Dollars,                 // Form 2555 Line 43
    totalLine45Exclusion: Dollars,              // Form 2555 Line 45 (incl. 2024 income)
    currentYearHousingDeduction: Dollars,       // Form 2555 Line 48
    priorYearCarryoverUsed: Dollars,            // Form 2555 Line 49
    totalHousingDeduction: Dollars,             // Form 2555 Line 50
    newCarryoverTo2026: Dollars,                // Carryover to succeeding year only
    expiredPriorCarryover: Dollars,             // Unused 2024 carryover (expires)
    netExcludedForStacking: Dollars,            // § 911(f)(1) cont.
    stackedRegularTax: Dollars,                 // § 911(f)(1)(A)
    stackedAmtTentativeMinTax: Dollars,         // § 911(f)(1)(B)
    regAdjustedNetCapGainExclQdi: Dollars,      // § 911(f)(2)(A)(i)
    regAdjustedQualDividends: Dollars,          // § 911(f)(2)(A)(ii)
    amtAdjustedNetCapGainExclQdi: Dollars,      // § 911(f)(2)(B)(i)
    amtAdjustedQualDividends: Dollars           // § 911(f)(2)(B)(i)
  )

  // =========================================================================
  // Clause-Atomic Statutory Predicates & Functions
  // =========================================================================

  // usc-26-2025::sec::s911::d-3
  predicate Clause_911_d3_HasForeignTaxHome(f: Facts) {
    f.taxHomeInForeignCountry && (!f.abodeInUS || f.servingInCombatZone)
  }

  // usc-26-2025::sec::s911::d-5
  predicate Clause_911_d5_DisqualifiedByForeignStatement(f: Facts) {
    f.submittedNonResidentStatement && f.exemptFromForeignTaxAsNonResident
  }

  // usc-26-2025::sec::s911::d-1 (subparagraph (A))
  predicate Clause_911_d1A_MeetsBonaFideResidence(f: Facts) {
    f.isUSCitizen &&
    f.bonaFideForeignResidentFullYear &&
    !Clause_911_d5_DisqualifiedByForeignStatement(f)
  }

  // usc-26-2025::sec::s911::d-8-A (clause (iii)), usc-26-2025::sec::s911::d-8-C
  predicate Clause_911_d8_IsRestrictedAndNotExempt(f: Facts) {
    f.inRestrictedCountry && !f.restrictedActivityExempt
  }

  // usc-26-2025::sec::s911::d-1 (subparagraph (B))
  // usc-26-2025::sec::s911::d-8-A (clause (iii))
  // irs-2555-inst-2025::sec::line-16::b01
  // irs-2555-inst-2025::sec::part-iii-taxpayers-qualifying-under::b01
  function Clause_911_d1B_EffectivePresenceDays12Mo(f: Facts): int {
    var disallowed :=
      if Clause_911_d8_IsRestrictedAndNotExempt(f)
      then Pos(f.restrictedCountryPresenceDays12Mo)
      else 0;
    Pos(Pos(f.physicalPresenceDaysIn12Mo) - disallowed)
  }

  predicate Clause_911_d1B_MeetsPhysicalPresence(f: Facts) {
    (f.isUSCitizen || f.isUSResidentAlien) &&
    f.hasValid12MoPeriodIn2025 &&
    Clause_911_d1B_EffectivePresenceDays12Mo(f) >= PHYSICAL_PRESENCE_MIN_DAYS
  }

  // usc-26-2025::sec::s911::d-4, d-4-A, d-4-B, d-4-C, d-4-cont
  predicate Clause_911_d4_MeetsAdverseConditionWaiver(f: Facts) {
    f.waiverWasResidentOrPresent &&
    f.waiverLeftAfterAug31_1978 &&
    f.waiverAdverseConditionDetermined &&
    f.waiverWouldHaveQualifiedButFor
  }

  // usc-26-2025::sec::s911::d-1
  predicate Clause_911_d1_IsQualifiedIndividual(f: Facts) {
    Clause_911_d3_HasForeignTaxHome(f) && (
      Clause_911_d1A_MeetsBonaFideResidence(f) ||
      Clause_911_d1B_MeetsPhysicalPresence(f) ||
      Clause_911_d4_MeetsAdverseConditionWaiver(f)
    )
  }

  // usc-26-2025::sec::s911::b-2-A, c-1, c-2, d-4-cont, d-8-A (clause (iii))
  function Clause_911_QualifyingDays2025(f: Facts): int
    ensures 0 <= Clause_911_QualifyingDays2025(f) <= DAYS_IN_TAX_YEAR_2025
  {
    if !Clause_911_d1_IsQualifiedIndividual(f) then
      0
    else
      var disallowed :=
        if Clause_911_d8_IsRestrictedAndNotExempt(f)
        then Pos(f.restrictedCountryDaysIn2025)
        else 0;
      Min(DAYS_IN_TAX_YEAR_2025, Pos(Pos(f.qualifyingDaysIn2025) - disallowed))
  }

  // § 911(d)(2)(B) & Form 2555 Line 20: 30% of net profits when capital IS a material income-producing factor
  function Clause_911_d2B_CapitalBusinessEarnedIncome(f: Facts, p: Policy): Dollars
    ensures Clause_911_d2B_CapitalBusinessEarnedIncome(f, p) >= 0
  {
    var base :=
      match p.tradeBusinessProfitBasis {
        case AfterHalfSeTax =>
          Pos(Pos(f.tradeBusinessNetProfits) - Pos(f.halfSeTaxDeduction))
        case GrossNetProfits =>
          Pos(f.tradeBusinessNetProfits)
      };
    RoundRatio(TRADE_BUSINESS_MAX_EARNED_PCT * base, 100)
  }

  // § 911(d)(2)(A) & (B); Form 2555 Line 20:
  // If capital is NOT a material income-producing factor, the 30% rule does not apply and
  // the taxpayer's entire GROSS INCOME from personal-services business is earned income.
  // ONLY when capital IS a material income-producing factor is earned income limited to 30% of net profits.
  function Clause_911_d2_SelfEmploymentEarnedIncome(f: Facts, p: Policy): Dollars
    ensures Clause_911_d2_SelfEmploymentEarnedIncome(f, p) >= 0
  {
    if f.tradeBusinessCapitalMaterial
    then Clause_911_d2B_CapitalBusinessEarnedIncome(f, p)
    else Pos(f.tradeBusinessGrossIncome)
  }

  // § 911(b)(1), (b)(2)(B)-(C), (d)(2), (d)(8)(A)(i)
  function Clause_911_b1_EligibleForeignEarnedIncome(f: Facts, p: Policy): Dollars
    ensures Clause_911_b1_EligibleForeignEarnedIncome(f, p) >= 0
  {
    if !Clause_911_d1_IsQualifiedIndividual(f) then
      0
    else
      var businessEarned := Clause_911_d2_SelfEmploymentEarnedIncome(f, p);
      var gross := Pos(f.foreignWagesAndSalaries) + businessEarned;
      var excludedKinds :=
        Pos(f.pensionOrAnnuityAmounts) +
        Pos(f.usGovEmployeeAmounts) +
        Pos(f.sec402bOr403cAmounts) +
        Pos(f.receivedAfterFollowingYearAmounts) +
        Pos(f.disguisedCorpDistributions) +
        Pos(f.priorYearServiceAmounts) +
        Pos(f.communityIncomeFromSpouseServices) +
        (if Clause_911_d8_IsRestrictedAndNotExempt(f)
         then Pos(f.restrictedCountryEarnedIncome)
         else 0);
      Pos(gross - excludedKinds)
  }

  // usc-26-2025::sec::s911::c-3-A, c-3-B, d-8-A (clause (ii))
  // irs-2555-inst-2025::sec::line-28::b03
  function Clause_911_c3_QualifiedHousingExpenses(f: Facts): Dollars
    ensures Clause_911_c3_QualifiedHousingExpenses(f) >= 0
  {
    if !Clause_911_d1_IsQualifiedIndividual(f) || f.spouseClaimedJointHousing then
      0
    else
      var second :=
        if f.secondHouseholdAdverseConditions
        then Pos(f.secondHouseholdExpenses)
        else 0;
      var raw := Pos(f.primaryHousingExpenses) + second;
      var disallowed :=
        Pos(f.lavishOrExtravagantExpenses) +
        Pos(f.interestTaxesCoopExpenses) +
        (if Clause_911_d8_IsRestrictedAndNotExempt(f)
         then Pos(f.restrictedCountryHousingExpenses)
         else 0);
      Pos(raw - disallowed)
  }

  // usc-26-2025::sec::s911::c-2
  // irs-2555-inst-2025::sec::line-29b::b01, b02
  // irs-2555-inst-2025::sec::limit-on-housing-expenses-worksheet-line-29b::b01, b02
  function Clause_911_c2_DefaultHousingLimit(days: int, mode: DailyRateRoundingMode): Dollars
    requires 0 <= days <= DAYS_IN_TAX_YEAR_2025
    ensures Clause_911_c2_DefaultHousingLimit(days, mode) >= 0
  {
    if days == 0 then
      0
    else if days == DAYS_IN_TAX_YEAR_2025 then
      HOUSING_LIMIT_DEFAULT_FULL_YEAR_2025
    else
      match mode {
        case FormDailyCentsRate =>
          RoundRatio(HOUSING_LIMIT_DEFAULT_DAILY_CENTS_2025 * days, 100)
        case ExactAnnualProration =>
          RoundRatio(HOUSING_LIMIT_DEFAULT_FULL_YEAR_2025 * days, DAYS_IN_TAX_YEAR_2025)
      }
  }

  function Clause_911_c2_HousingExpenseLimit(f: Facts, p: Policy, days: int): Dollars
    requires 0 <= days <= DAYS_IN_TAX_YEAR_2025
    ensures Clause_911_c2_HousingExpenseLimit(f, p, days) >= 0
  {
    if days == 0 then
      0
    else if f.highCostLocationListed then
      if days == DAYS_IN_TAX_YEAR_2025
      then Pos(f.noticeFullYearLimit)
      else RoundRatio(Pos(f.noticeDailyLimitCents) * days, 100)
    else
      Clause_911_c2_DefaultHousingLimit(days, p.dailyRateRounding)
  }

  // usc-26-2025::sec::s911::c-1 (subparagraph (B))
  // irs-2555-face-2025::sec::face-part-vi::b01 (line 32)
  function Clause_911_c1B_HousingBaseAmount(days: int, mode: DailyRateRoundingMode): Dollars
    requires 0 <= days <= DAYS_IN_TAX_YEAR_2025
    ensures Clause_911_c1B_HousingBaseAmount(days, mode) >= 0
  {
    if days == 0 then
      0
    else if days == DAYS_IN_TAX_YEAR_2025 then
      HOUSING_BASE_FULL_YEAR_2025
    else
      match mode {
        case FormDailyCentsRate =>
          RoundRatio(HOUSING_BASE_DAILY_CENTS_2025 * days, 100)
        case ExactAnnualProration =>
          RoundRatio(HOUSING_BASE_FULL_YEAR_2025 * days, DAYS_IN_TAX_YEAR_2025)
      }
  }

  // usc-26-2025::sec::s911::c-1
  // irs-2555-face-2025::sec::face-part-vi::b01 (lines 30, 33)
  function Clause_911_c1_HousingCostAmount(
    electsHousing: bool,
    qualifiedExpenses: Dollars,
    housingLimit: Dollars,
    housingBase: Dollars
  ): Dollars
    requires qualifiedExpenses >= 0 && housingLimit >= 0 && housingBase >= 0
    ensures Clause_911_c1_HousingCostAmount(electsHousing, qualifiedExpenses, housingLimit, housingBase) >= 0
  {
    if !electsHousing then
      0
    else
      Pos(Min(qualifiedExpenses, housingLimit) - housingBase)
  }

  // usc-26-2025::sec::s911::c-4-A, c-4-D
  // irs-2555-face-2025::sec::face-part-vi::b01 (lines 34, 35, 36)
  // irs-2555-inst-2025::sec::line-34::b01
  function Clause_911_c4D_EffectiveEmployerProvided(
    f: Facts,
    eligibleFei: Dollars
  ): Dollars
    requires eligibleFei >= 0
    ensures 0 <= Clause_911_c4D_EffectiveEmployerProvided(f, eligibleFei) <= eligibleFei
  {
    if f.allIncomeIsSelfEmployment then
      0
    else
      Min(Pos(f.employerProvidedAmounts), eligibleFei)
  }

  lemma MulNonNeg(a: int, b: int)
    requires a >= 0 && b >= 0
    ensures a * b >= 0
  {}

  function Clause_911_c4A_HousingExclusion(
    housingCost: Dollars,
    employerProvided: Dollars,
    eligibleFei: Dollars,
    mode: FactorRoundingMode
  ): Dollars
    requires housingCost >= 0 && 0 <= employerProvided <= eligibleFei
    ensures 0 <= Clause_911_c4A_HousingExclusion(housingCost, employerProvided, eligibleFei, mode)
    ensures Clause_911_c4A_HousingExclusion(housingCost, employerProvided, eligibleFei, mode) <= housingCost
    ensures Clause_911_c4A_HousingExclusion(housingCost, employerProvided, eligibleFei, mode) <= employerProvided
  {
    if housingCost == 0 || employerProvided == 0 || eligibleFei == 0 then
      0
    else if employerProvided == eligibleFei then
      Min(housingCost, employerProvided)
    else
      var raw :=
        match mode {
          case ExactFraction =>
            MulNonNeg(housingCost, employerProvided);
            RoundRatioNonNeg(housingCost * employerProvided, eligibleFei);
            RoundRatio(housingCost * employerProvided, eligibleFei)
          case ThreeDecimalFactor =>
            RoundRatioNonNeg(employerProvided * 1000, eligibleFei);
            var factor := Min(1000, RoundRatio(employerProvided * 1000, eligibleFei));
            MulNonNeg(housingCost, factor);
            RoundRatioNonNeg(housingCost * factor, 1000);
            RoundRatio(housingCost * factor, 1000)
        };
      Min(housingCost, Min(raw, employerProvided))
  }

  // usc-26-2025::sec::s911::b-2-A, b-2-D
  // irs-2555-face-2025::sec::face-part-vii::b01 (lines 37-40)
  function Clause_911_b2A_ProratedMaxFeie(days: int, mode: FactorRoundingMode): Dollars
    requires 0 <= days <= DAYS_IN_TAX_YEAR_2025
    ensures 0 <= Clause_911_b2A_ProratedMaxFeie(days, mode) <= FEIE_MAX_2025
  {
    if days == 0 then
      0
    else if days == DAYS_IN_TAX_YEAR_2025 then
      FEIE_MAX_2025
    else
      match mode {
        case ExactFraction =>
          RoundRatio(FEIE_MAX_2025 * days, DAYS_IN_TAX_YEAR_2025)
        case ThreeDecimalFactor =>
          var factor := Min(1000, RoundRatio(days * 1000, DAYS_IN_TAX_YEAR_2025));
          RoundRatio(FEIE_MAX_2025 * factor, 1000)
      }
  }

  // usc-26-2025::sec::s911::a (paragraph (1)), d-7
  // irs-2555-face-2025::sec::face-part-vii::b01 (lines 41, 42)
  function Clause_911_a1_ForeignEarnedIncomeExclusion(
    electsFeie: bool,
    qualified: bool,
    proratedMaxFeie: Dollars,
    eligibleFei: Dollars,
    housingExclusion: Dollars
  ): Dollars
    requires proratedMaxFeie >= 0 && eligibleFei >= 0 && 0 <= housingExclusion <= eligibleFei
    ensures 0 <= Clause_911_a1_ForeignEarnedIncomeExclusion(
                   electsFeie, qualified, proratedMaxFeie, eligibleFei, housingExclusion)
    ensures Clause_911_a1_ForeignEarnedIncomeExclusion(
              electsFeie, qualified, proratedMaxFeie, eligibleFei, housingExclusion) <= proratedMaxFeie
    ensures Clause_911_a1_ForeignEarnedIncomeExclusion(
              electsFeie, qualified, proratedMaxFeie, eligibleFei, housingExclusion)
            <= eligibleFei - housingExclusion
  {
    if !electsFeie || !qualified then
      0
    else
      Min(proratedMaxFeie, Pos(eligibleFei - housingExclusion))
  }

  // usc-26-2025::sec::s911::c-4-A, c-4-B, c-4-E, d-7
  // irs-2555-face-2025::sec::face-part-ix::b01 (lines 46-48)
  function Clause_911_c4B_CurrentYearHousingDeduction(
    electsHousing: bool,
    qualified: bool,
    housingCost: Dollars,
    housingExclusion: Dollars,
    eligibleFei: Dollars,
    totalExcluded911a: Dollars
  ): Dollars
    requires 0 <= housingExclusion <= housingCost
    requires 0 <= totalExcluded911a <= eligibleFei
    ensures 0 <= Clause_911_c4B_CurrentYearHousingDeduction(
                   electsHousing, qualified, housingCost, housingExclusion, eligibleFei, totalExcluded911a)
    ensures Clause_911_c4B_CurrentYearHousingDeduction(
              electsHousing, qualified, housingCost, housingExclusion, eligibleFei, totalExcluded911a)
            <= housingCost - housingExclusion
    ensures Clause_911_c4B_CurrentYearHousingDeduction(
              electsHousing, qualified, housingCost, housingExclusion, eligibleFei, totalExcluded911a)
            <= eligibleFei - totalExcluded911a
  {
    if !electsHousing || !qualified then
      0
    else
      Min(housingCost - housingExclusion, eligibleFei - totalExcluded911a)
  }

  // usc-26-2025::sec::s911::c-4-C
  // irs-2555-face-2025::sec::face-part-ix::b01 (lines 49-50)
  function Clause_911_c4C_PriorYearCarryoverUsed(
    electsHousing: bool,
    qualified: bool,
    priorCarryover: Dollars,
    eligibleFei: Dollars,
    totalExcluded911a: Dollars,
    currentYearHousingDeduction: Dollars
  ): Dollars
    requires priorCarryover >= 0
    requires 0 <= totalExcluded911a <= eligibleFei
    requires 0 <= currentYearHousingDeduction <= eligibleFei - totalExcluded911a
    ensures 0 <= Clause_911_c4C_PriorYearCarryoverUsed(
                   electsHousing, qualified, priorCarryover, eligibleFei,
                   totalExcluded911a, currentYearHousingDeduction)
    ensures Clause_911_c4C_PriorYearCarryoverUsed(
              electsHousing, qualified, priorCarryover, eligibleFei,
              totalExcluded911a, currentYearHousingDeduction) <= priorCarryover
    ensures Clause_911_c4C_PriorYearCarryoverUsed(
              electsHousing, qualified, priorCarryover, eligibleFei,
              totalExcluded911a, currentYearHousingDeduction)
            <= eligibleFei - totalExcluded911a - currentYearHousingDeduction
  {
    if !electsHousing || !qualified then
      0
    else
      Min(priorCarryover, eligibleFei - totalExcluded911a - currentYearHousingDeduction)
  }

  // usc-26-2025::sec::s911::f-1-cont
  function Clause_911_f1_NetExcludedForStacking(
    totalExcluded911a: Dollars,
    disallowedDoubleBenefitDeductions: Dollars
  ): Dollars
    requires totalExcluded911a >= 0
    ensures 0 <= Clause_911_f1_NetExcludedForStacking(
                   totalExcluded911a, disallowedDoubleBenefitDeductions) <= totalExcluded911a
  {
    Pos(totalExcluded911a - Pos(disallowedDoubleBenefitDeductions))
  }

  // usc-26-2025::sec::s911::f-1-A
  // irs-2555-inst-2025::sec::figuring-tax-on-income-not-excluded::b01
  function Clause_911_f1A_StackedRegularTax(
    totalExcluded911a: Dollars,
    taxableIncome: Dollars,
    taxOnTaxableOnly: Dollars,
    taxOnStacked: Dollars,
    taxOnExcluded: Dollars
  ): Dollars
    ensures Clause_911_f1A_StackedRegularTax(
              totalExcluded911a, taxableIncome, taxOnTaxableOnly, taxOnStacked, taxOnExcluded) >= 0
  {
    if taxableIncome <= 0 then
      0
    else if totalExcluded911a <= 0 then
      Pos(taxOnTaxableOnly)
    else
      Pos(Pos(taxOnStacked) - Pos(taxOnExcluded))
  }

  // usc-26-2025::sec::s911::f-1-B
  function Clause_911_f1B_StackedAmtTax(
    totalExcluded911a: Dollars,
    amtTaxableExcess: Dollars,
    amtOnExcessOnly: Dollars,
    amtOnStacked: Dollars,
    amtOnExcluded: Dollars
  ): Dollars
    ensures Clause_911_f1B_StackedAmtTax(
              totalExcluded911a, amtTaxableExcess, amtOnExcessOnly, amtOnStacked, amtOnExcluded) >= 0
  {
    if amtTaxableExcess <= 0 then
      0
    else if totalExcluded911a <= 0 then
      Pos(amtOnExcessOnly)
    else
      Pos(Pos(amtOnStacked) - Pos(amtOnExcluded))
  }

  // usc-26-2025::sec::s911::f-2-A (clause (i))
  function Clause_911_f2A_AdjustedNetCapGain(
    netCapGainExclQdi: Dollars,
    qualDividends: Dollars,
    baseIncome: Dollars
  ): Dollars
    ensures Clause_911_f2A_AdjustedNetCapGain(netCapGainExclQdi, qualDividends, baseIncome) >= 0
  {
    var rawNcg := Pos(netCapGainExclQdi);
    var rawQdi := Pos(qualDividends);
    var excess := Pos(rawNcg + rawQdi - Pos(baseIncome));
    Pos(rawNcg - excess)
  }

  // usc-26-2025::sec::s911::f-2-A (clause (ii))
  function Clause_911_f2A_AdjustedQualDividends(
    netCapGainExclQdi: Dollars,
    qualDividends: Dollars,
    baseIncome: Dollars
  ): Dollars
    ensures Clause_911_f2A_AdjustedQualDividends(netCapGainExclQdi, qualDividends, baseIncome) >= 0
  {
    var rawNcg := Pos(netCapGainExclQdi);
    var rawQdi := Pos(qualDividends);
    var excess := Pos(rawNcg + rawQdi - Pos(baseIncome));
    var excessPastNcg := Pos(excess - rawNcg);
    Pos(rawQdi - excessPastNcg)
  }

  // =========================================================================
  // Complete Reference Computation
  // =========================================================================

  function Compute_IRC_911(f: Facts, p: Policy): ReturnSnapshot {
    var qualified := Clause_911_d1_IsQualifiedIndividual(f);
    var days := Clause_911_QualifyingDays2025(f);
    var eligibleFei := Clause_911_b1_EligibleForeignEarnedIncome(f, p);
    var qualHousingExp := Clause_911_c3_QualifiedHousingExpenses(f);
    var housingLimit := Clause_911_c2_HousingExpenseLimit(f, p, days);
    var housingBase := Clause_911_c1B_HousingBaseAmount(days, p.dailyRateRounding);
    var housingCost := Clause_911_c1_HousingCostAmount(
      f.electsHousing && qualified, qualHousingExp, housingLimit, housingBase);
    var effEmployerProvided := Clause_911_c4D_EffectiveEmployerProvided(f, eligibleFei);
    var housingExcl := Clause_911_c4A_HousingExclusion(
      housingCost, effEmployerProvided, eligibleFei, p.housingRatioRounding);
    var proratedMax := Clause_911_b2A_ProratedMaxFeie(days, p.feieProrationRounding);
    var feie := Clause_911_a1_ForeignEarnedIncomeExclusion(
      f.electsFeie, qualified, proratedMax, eligibleFei, housingExcl);
    var totalExcl911a := housingExcl + feie;
    var totalLine45 := totalExcl911a + Pos(f.priorYear2024ExclusionReceivedIn2025);
    var curHousingDed := Clause_911_c4B_CurrentYearHousingDeduction(
      f.electsHousing, qualified, housingCost, housingExcl, eligibleFei, totalExcl911a);
    var priorCarryUsed := Clause_911_c4C_PriorYearCarryoverUsed(
      f.electsHousing, qualified, Pos(f.priorYearHousingCarryover),
      eligibleFei, totalExcl911a, curHousingDed);
    var totalHousingDed := curHousingDed + priorCarryUsed;
    var newCarry2026 :=
      if f.electsHousing && qualified
      then Pos(housingCost - housingExcl - curHousingDed)
      else 0;
    var expiredCarry := Pos(Pos(f.priorYearHousingCarryover) - priorCarryUsed);
    var netExclStacking := Clause_911_f1_NetExcludedForStacking(
      totalExcl911a, f.disallowedDoubleBenefitDeductions);
    var regTax := Clause_911_f1A_StackedRegularTax(
      totalExcl911a, f.taxableIncome, f.regularTaxOnTaxableOnly,
      f.regularTaxOnStacked, f.regularTaxOnExcluded);
    var amtTax := Clause_911_f1B_StackedAmtTax(
      totalExcl911a, f.amtTaxableExcess, f.amtTaxOnExcessOnly,
      f.amtTaxOnStacked, f.amtTaxOnExcluded);
    var regAdjNcg := Clause_911_f2A_AdjustedNetCapGain(
      f.netCapitalGainExclQualDiv, f.qualifiedDividends, f.taxableIncome);
    var regAdjQdi := Clause_911_f2A_AdjustedQualDividends(
      f.netCapitalGainExclQualDiv, f.qualifiedDividends, f.taxableIncome);
    var amtAdjNcg := Clause_911_f2A_AdjustedNetCapGain(
      f.netCapitalGainExclQualDiv, f.qualifiedDividends, f.amtTaxableExcess);
    var amtAdjQdi := Clause_911_f2A_AdjustedQualDividends(
      f.netCapitalGainExclQualDiv, f.qualifiedDividends, f.amtTaxableExcess);

    ReturnSnapshot(
      qualifiedIndividual := qualified,
      qualifyingDays2025 := days,
      eligibleForeignEarnedIncome := eligibleFei,
      qualifiedHousingExpenses := qualHousingExp,
      housingExpenseLimit := housingLimit,
      housingBaseAmount := housingBase,
      housingCostAmount := housingCost,
      housingExclusion := housingExcl,
      proratedMaxFeie := proratedMax,
      foreignEarnedIncomeExclusion := feie,
      totalExcluded911a := totalExcl911a,
      totalLine45Exclusion := totalLine45,
      currentYearHousingDeduction := curHousingDed,
      priorYearCarryoverUsed := priorCarryUsed,
      totalHousingDeduction := totalHousingDed,
      newCarryoverTo2026 := newCarry2026,
      expiredPriorCarryover := expiredCarry,
      netExcludedForStacking := netExclStacking,
      stackedRegularTax := regTax,
      stackedAmtTentativeMinTax := amtTax,
      regAdjustedNetCapGainExclQdi := regAdjNcg,
      regAdjustedQualDividends := regAdjQdi,
      amtAdjustedNetCapGainExclQdi := amtAdjNcg,
      amtAdjustedQualDividends := amtAdjQdi
    )
  }

  // =========================================================================
  // Declarative Compliance Predicate
  // =========================================================================

  predicate ReturnObeys_IRC_911(f: Facts, p: Policy, r: ReturnSnapshot) {
    var e := Compute_IRC_911(f, p);
    && r.qualifiedIndividual == e.qualifiedIndividual
    && r.qualifyingDays2025 == e.qualifyingDays2025
    && r.eligibleForeignEarnedIncome == e.eligibleForeignEarnedIncome
    && r.qualifiedHousingExpenses == e.qualifiedHousingExpenses
    && r.housingExpenseLimit == e.housingExpenseLimit
    && r.housingBaseAmount == e.housingBaseAmount
    && r.housingCostAmount == e.housingCostAmount
    && r.housingExclusion == e.housingExclusion
    && r.proratedMaxFeie == e.proratedMaxFeie
    && r.foreignEarnedIncomeExclusion == e.foreignEarnedIncomeExclusion
    && r.totalExcluded911a == e.totalExcluded911a
    && r.totalLine45Exclusion == e.totalLine45Exclusion
    && r.currentYearHousingDeduction == e.currentYearHousingDeduction
    && r.priorYearCarryoverUsed == e.priorYearCarryoverUsed
    && r.totalHousingDeduction == e.totalHousingDeduction
    && r.newCarryoverTo2026 == e.newCarryoverTo2026
    && r.expiredPriorCarryover == e.expiredPriorCarryover
    && r.netExcludedForStacking == e.netExcludedForStacking
    && r.stackedRegularTax == e.stackedRegularTax
    && r.stackedAmtTentativeMinTax == e.stackedAmtTentativeMinTax
    && r.regAdjustedNetCapGainExclQdi == e.regAdjustedNetCapGainExclQdi
    && r.regAdjustedQualDividends == e.regAdjustedQualDividends
    && r.amtAdjustedNetCapGainExclQdi == e.amtAdjustedNetCapGainExclQdi
    && r.amtAdjustedQualDividends == e.amtAdjustedQualDividends
  }

  predicate ReturnObeys_IRC_911_Default(f: Facts, r: ReturnSnapshot) {
    ReturnObeys_IRC_911(f, DEFAULT_POLICY, r)
  }

  // =========================================================================
  // Runtime Violation Checker (Sound & Complete)
  // =========================================================================

  function CheckEq(
    clause: string,
    reason: string,
    expected: Dollars,
    actual: Dollars
  ): seq<ClauseViolation> {
    if actual == expected then
      []
    else
      [ClauseViolation("IRC § 911", clause, reason, expected, actual)]
  }

  function CheckBool(
    clause: string,
    reason: string,
    expected: bool,
    actual: bool
  ): seq<ClauseViolation> {
    if actual == expected then
      []
    else
      [ClauseViolation(
        "IRC § 911",
        clause,
        reason,
        if expected then 1 else 0,
        if actual then 1 else 0
      )]
  }

  function Check_IRC_911(f: Facts, p: Policy, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_IRC_911(f, p, r)| == 0 ==> ReturnObeys_IRC_911(f, p, r)
    ensures ReturnObeys_IRC_911(f, p, r) ==> |Check_IRC_911(f, p, r)| == 0
  {
    var e := Compute_IRC_911(f, p);
    CheckBool("§911(d)(1)", "Qualified individual status mismatch", e.qualifiedIndividual, r.qualifiedIndividual)
    + CheckEq("§911(b)(2)(A)/d(4)", "Qualifying days in 2025 mismatch", e.qualifyingDays2025, r.qualifyingDays2025)
    + CheckEq("§911(b)(1)/(d)(2)", "Eligible foreign earned income (Line 27) mismatch", e.eligibleForeignEarnedIncome, r.eligibleForeignEarnedIncome)
    + CheckEq("§911(c)(3)", "Qualified housing expenses (Line 28) mismatch", e.qualifiedHousingExpenses, r.qualifiedHousingExpenses)
    + CheckEq("§911(c)(2)", "Housing expense limit (Line 29b) mismatch", e.housingExpenseLimit, r.housingExpenseLimit)
    + CheckEq("§911(c)(1)(B)", "Housing base amount (Line 32) mismatch", e.housingBaseAmount, r.housingBaseAmount)
    + CheckEq("§911(c)(1)", "Housing cost amount (Line 33) mismatch", e.housingCostAmount, r.housingCostAmount)
    + CheckEq("§911(c)(4)(A)/(D)", "Housing exclusion (Line 36) mismatch", e.housingExclusion, r.housingExclusion)
    + CheckEq("§911(b)(2)(A)/(D)", "Prorated max FEIE (Line 40) mismatch", e.proratedMaxFeie, r.proratedMaxFeie)
    + CheckEq("§911(a)(1)", "Foreign earned income exclusion (Line 42) mismatch", e.foreignEarnedIncomeExclusion, r.foreignEarnedIncomeExclusion)
    + CheckEq("§911(a)", "Total § 911(a) exclusion (Line 43) mismatch", e.totalExcluded911a, r.totalExcluded911a)
    + CheckEq("§911(b)(2)(B)/Line45", "Total Line 45 exclusion mismatch", e.totalLine45Exclusion, r.totalLine45Exclusion)
    + CheckEq("§911(c)(4)(B)", "Current-year housing deduction (Line 48) mismatch", e.currentYearHousingDeduction, r.currentYearHousingDeduction)
    + CheckEq("§911(c)(4)(C)", "Prior-year housing carryover used (Line 49) mismatch", e.priorYearCarryoverUsed, r.priorYearCarryoverUsed)
    + CheckEq("§911(c)(4)", "Total housing deduction (Line 50) mismatch", e.totalHousingDeduction, r.totalHousingDeduction)
    + CheckEq("§911(c)(4)(C)(i)", "New carryover to 2026 mismatch", e.newCarryoverTo2026, r.newCarryoverTo2026)
    + CheckEq("§911(c)(4)(C)(i)", "Expired prior-year carryover mismatch", e.expiredPriorCarryover, r.expiredPriorCarryover)
    + CheckEq("§911(f)(1)/d(6)", "Net excluded amount for stacking mismatch", e.netExcludedForStacking, r.netExcludedForStacking)
    + CheckEq("§911(f)(1)(A)", "Stacked regular tax mismatch", e.stackedRegularTax, r.stackedRegularTax)
    + CheckEq("§911(f)(1)(B)", "Stacked AMT tentative minimum tax mismatch", e.stackedAmtTentativeMinTax, r.stackedAmtTentativeMinTax)
    + CheckEq("§911(f)(2)(A)(i)", "Regular adjusted net capital gain (excl. QDI) mismatch", e.regAdjustedNetCapGainExclQdi, r.regAdjustedNetCapGainExclQdi)
    + CheckEq("§911(f)(2)(A)(ii)", "Regular adjusted qualified dividends mismatch", e.regAdjustedQualDividends, r.regAdjustedQualDividends)
    + CheckEq("§911(f)(2)(B)(i)", "AMT adjusted net capital gain (excl. QDI) mismatch", e.amtAdjustedNetCapGainExclQdi, r.amtAdjustedNetCapGainExclQdi)
    + CheckEq("§911(f)(2)(B)(i)", "AMT adjusted qualified dividends mismatch", e.amtAdjustedQualDividends, r.amtAdjustedQualDividends)
  }

  function Check_IRC_911_Default(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_IRC_911_Default(f, r)| == 0 ==> ReturnObeys_IRC_911_Default(f, r)
  {
    Check_IRC_911(f, DEFAULT_POLICY, r)
  }

  // =========================================================================
  // Formal Z3 Theorems & Proofs
  // =========================================================================

  // 1. Uniqueness (No Loophole)
  lemma ReturnObeys_IRC_911_Unique(f: Facts, p: Policy, r1: ReturnSnapshot, r2: ReturnSnapshot)
    requires ReturnObeys_IRC_911(f, p, r1)
    requires ReturnObeys_IRC_911(f, p, r2)
    ensures r1 == r2
  {}

  // 2. Statutory Bounds & Non-Negativity (§ 911(d)(7) combined cap)
  lemma StatutoryBoundsAndCombinedCap(f: Facts, p: Policy, r: ReturnSnapshot)
    requires ReturnObeys_IRC_911(f, p, r)
    ensures 0 <= r.qualifyingDays2025 <= DAYS_IN_TAX_YEAR_2025
    ensures 0 <= r.housingExclusion <= r.housingCostAmount
    ensures 0 <= r.foreignEarnedIncomeExclusion <= r.proratedMaxFeie <= FEIE_MAX_2025
    ensures 0 <= r.totalExcluded911a <= r.eligibleForeignEarnedIncome
    ensures 0 <= r.totalHousingDeduction
    ensures r.totalExcluded911a + r.totalHousingDeduction <= r.eligibleForeignEarnedIncome
    ensures 0 <= r.newCarryoverTo2026 <= r.housingCostAmount
    ensures 0 <= r.priorYearCarryoverUsed <= Pos(f.priorYearHousingCarryover)
    ensures 0 <= r.netExcludedForStacking <= r.totalExcluded911a
    ensures r.stackedRegularTax >= 0 && r.stackedAmtTentativeMinTax >= 0
  {}

  // 3. Unqualified individuals receive zero TY 2025 § 911 benefits
  lemma UnqualifiedReceivesZeroBenefits(f: Facts, p: Policy, r: ReturnSnapshot)
    requires !Clause_911_d1_IsQualifiedIndividual(f)
    requires ReturnObeys_IRC_911(f, p, r)
    ensures r.qualifyingDays2025 == 0
    ensures r.eligibleForeignEarnedIncome == 0
    ensures r.housingExclusion == 0
    ensures r.foreignEarnedIncomeExclusion == 0
    ensures r.totalExcluded911a == 0
    ensures r.currentYearHousingDeduction == 0
    ensures r.priorYearCarryoverUsed == 0
    ensures r.totalHousingDeduction == 0
    ensures r.newCarryoverTo2026 == 0
  {}

  // 4. Day-Proration Monotonicity (FEIE, Housing Base, Default Housing Limit)
  lemma FeieProrationMonotoneInDays(d1: int, d2: int, mode: FactorRoundingMode)
    requires 0 <= d1 <= d2 <= DAYS_IN_TAX_YEAR_2025
    ensures Clause_911_b2A_ProratedMaxFeie(d1, mode) <= Clause_911_b2A_ProratedMaxFeie(d2, mode)
  {
    if d1 == d2 || d1 == 0 {
      return;
    }
    if d2 == DAYS_IN_TAX_YEAR_2025 {
      return;
    }
    match mode {
      case ExactFraction =>
        RoundRatioMonotone(FEIE_MAX_2025 * d1, FEIE_MAX_2025 * d2, DAYS_IN_TAX_YEAR_2025);
      case ThreeDecimalFactor =>
        RoundRatioMonotone(d1 * 1000, d2 * 1000, DAYS_IN_TAX_YEAR_2025);
        var f1 := Min(1000, RoundRatio(d1 * 1000, DAYS_IN_TAX_YEAR_2025));
        var f2 := Min(1000, RoundRatio(d2 * 1000, DAYS_IN_TAX_YEAR_2025));
        RoundRatioMonotone(FEIE_MAX_2025 * f1, FEIE_MAX_2025 * f2, 1000);
    }
  }

  lemma HousingBaseMonotoneInDays(d1: int, d2: int, mode: DailyRateRoundingMode)
    requires 0 <= d1 <= d2 <= DAYS_IN_TAX_YEAR_2025
    ensures Clause_911_c1B_HousingBaseAmount(d1, mode) <= Clause_911_c1B_HousingBaseAmount(d2, mode)
  {
    if d1 == d2 || d1 == 0 {
      return;
    }
    match mode {
      case FormDailyCentsRate =>
        if d2 == DAYS_IN_TAX_YEAR_2025 {
          assert d1 <= 364;
          assert RoundRatio(HOUSING_BASE_DAILY_CENTS_2025 * d1, 100) <= HOUSING_BASE_FULL_YEAR_2025;
        } else {
          RoundRatioMonotone(HOUSING_BASE_DAILY_CENTS_2025 * d1, HOUSING_BASE_DAILY_CENTS_2025 * d2, 100);
        }
      case ExactAnnualProration =>
        if d2 == DAYS_IN_TAX_YEAR_2025 {
          RoundRatioMonotone(
            HOUSING_BASE_FULL_YEAR_2025 * d1,
            HOUSING_BASE_FULL_YEAR_2025 * DAYS_IN_TAX_YEAR_2025,
            DAYS_IN_TAX_YEAR_2025);
        } else {
          RoundRatioMonotone(
            HOUSING_BASE_FULL_YEAR_2025 * d1,
            HOUSING_BASE_FULL_YEAR_2025 * d2,
            DAYS_IN_TAX_YEAR_2025);
        }
    }
  }

  lemma DefaultHousingLimitMonotoneInDays(d1: int, d2: int, mode: DailyRateRoundingMode)
    requires 0 <= d1 <= d2 <= DAYS_IN_TAX_YEAR_2025
    ensures Clause_911_c2_DefaultHousingLimit(d1, mode) <= Clause_911_c2_DefaultHousingLimit(d2, mode)
  {
    if d1 == d2 || d1 == 0 {
      return;
    }
    match mode {
      case FormDailyCentsRate =>
        if d2 == DAYS_IN_TAX_YEAR_2025 {
          assert d1 <= 364;
          assert RoundRatio(HOUSING_LIMIT_DEFAULT_DAILY_CENTS_2025 * d1, 100) <= HOUSING_LIMIT_DEFAULT_FULL_YEAR_2025;
        } else {
          RoundRatioMonotone(HOUSING_LIMIT_DEFAULT_DAILY_CENTS_2025 * d1, HOUSING_LIMIT_DEFAULT_DAILY_CENTS_2025 * d2, 100);
        }
      case ExactAnnualProration =>
        if d2 == DAYS_IN_TAX_YEAR_2025 {
          RoundRatioMonotone(
            HOUSING_LIMIT_DEFAULT_FULL_YEAR_2025 * d1,
            HOUSING_LIMIT_DEFAULT_FULL_YEAR_2025 * DAYS_IN_TAX_YEAR_2025,
            DAYS_IN_TAX_YEAR_2025);
        } else {
          RoundRatioMonotone(
            HOUSING_LIMIT_DEFAULT_FULL_YEAR_2025 * d1,
            HOUSING_LIMIT_DEFAULT_FULL_YEAR_2025 * d2,
            DAYS_IN_TAX_YEAR_2025);
        }
    }
  }

  // 5. Key Statutory Exception & Special-Rule Theorems
  lemma CombatZonePreservesForeignTaxHome(f: Facts)
    requires f.taxHomeInForeignCountry && f.abodeInUS && f.servingInCombatZone
    ensures Clause_911_d3_HasForeignTaxHome(f)
  {}

  lemma ForeignNonResidentStatementBlocksBonaFide(f: Facts)
    requires f.submittedNonResidentStatement && f.exemptFromForeignTaxAsNonResident
    ensures !Clause_911_d1A_MeetsBonaFideResidence(f)
  {}

  lemma AdverseConditionWaiverQualifiesWithout330Days(f: Facts)
    requires Clause_911_d3_HasForeignTaxHome(f)
    requires Clause_911_d4_MeetsAdverseConditionWaiver(f)
    requires !f.bonaFideForeignResidentFullYear
    requires f.physicalPresenceDaysIn12Mo < PHYSICAL_PRESENCE_MIN_DAYS
    ensures Clause_911_d1_IsQualifiedIndividual(f)
  {}

  lemma SelfEmployedHasZeroHousingExclusion(f: Facts, p: Policy, r: ReturnSnapshot)
    requires f.allIncomeIsSelfEmployment || f.employerProvidedAmounts <= 0
    requires ReturnObeys_IRC_911(f, p, r)
    ensures r.housingExclusion == 0
  {}

  lemma RestrictedCountryBlocksIncomeAndDays(f: Facts, p: Policy)
    requires f.inRestrictedCountry && !f.restrictedActivityExempt
    requires f.restrictedCountryDaysIn2025 >= f.qualifyingDaysIn2025
    ensures Clause_911_QualifyingDays2025(f) == 0
    ensures Clause_911_c2_HousingExpenseLimit(f, p, Clause_911_QualifyingDays2025(f)) == 0
  {}

  lemma CapitalGainExcessConservation(netCapGainExclQdi: Dollars, qualDividends: Dollars, baseIncome: Dollars)
    requires netCapGainExclQdi >= 0 && qualDividends >= 0 && baseIncome >= 0
    ensures Clause_911_f2A_AdjustedNetCapGain(netCapGainExclQdi, qualDividends, baseIncome)
            + Clause_911_f2A_AdjustedQualDividends(netCapGainExclQdi, qualDividends, baseIncome)
            == Min(netCapGainExclQdi + qualDividends, baseIncome)
  {}

  // =========================================================================
  // RuleChoice Divergence & Conflict-Zone Boundary Theorems
  // =========================================================================

  // Conflict 1: 911-DAILY-RATE-ROUNDING-2025
  // Official Form 2555 Line 29b instruction example: 276 days => $29,491 vs $29,490 exact.
  lemma DailyRateLimitDivergesAt276Days()
    ensures Clause_911_c2_DefaultHousingLimit(276, FormDailyCentsRate) == 29_491
    ensures Clause_911_c2_DefaultHousingLimit(276, ExactAnnualProration) == 29_490
    ensures Clause_911_c2_DefaultHousingLimit(276, FormDailyCentsRate)
            != Clause_911_c2_DefaultHousingLimit(276, ExactAnnualProration)
  {}

  lemma DailyRateBaseDivergesAt136Days()
    ensures Clause_911_c1B_HousingBaseAmount(136, FormDailyCentsRate) == 7_751
    ensures Clause_911_c1B_HousingBaseAmount(136, ExactAnnualProration) == 7_750
    ensures Clause_911_c1B_HousingBaseAmount(136, FormDailyCentsRate)
            != Clause_911_c1B_HousingBaseAmount(136, ExactAnnualProration)
  {}

  lemma DailyRateAgreesAtZeroAndFullYear(days: int)
    requires days == 0 || days == DAYS_IN_TAX_YEAR_2025
    ensures Clause_911_c2_DefaultHousingLimit(days, FormDailyCentsRate)
            == Clause_911_c2_DefaultHousingLimit(days, ExactAnnualProration)
    ensures Clause_911_c1B_HousingBaseAmount(days, FormDailyCentsRate)
            == Clause_911_c1B_HousingBaseAmount(days, ExactAnnualProration)
  {}

  // Conflict 2: 911-FEIE-PRORATION-FACTOR-2025
  lemma FeieProrationDivergesAt200Days()
    ensures Clause_911_b2A_ProratedMaxFeie(200, ExactFraction) == 71_233
    ensures Clause_911_b2A_ProratedMaxFeie(200, ThreeDecimalFactor) == 71_240
    ensures Clause_911_b2A_ProratedMaxFeie(200, ExactFraction)
            != Clause_911_b2A_ProratedMaxFeie(200, ThreeDecimalFactor)
  {}

  lemma FeieProrationAgreesAtZeroAndFullYear(days: int)
    requires days == 0 || days == DAYS_IN_TAX_YEAR_2025
    ensures Clause_911_b2A_ProratedMaxFeie(days, ExactFraction)
            == Clause_911_b2A_ProratedMaxFeie(days, ThreeDecimalFactor)
  {}

  // Conflict 3: 911-HOUSING-RATIO-FACTOR-2025
  lemma HousingRatioDivergesAtOneThird()
    ensures Clause_911_c4A_HousingExclusion(10_000, 100_000, 300_000, ExactFraction) == 3_333
    ensures Clause_911_c4A_HousingExclusion(10_000, 100_000, 300_000, ThreeDecimalFactor) == 3_330
    ensures Clause_911_c4A_HousingExclusion(10_000, 100_000, 300_000, ExactFraction)
            != Clause_911_c4A_HousingExclusion(10_000, 100_000, 300_000, ThreeDecimalFactor)
  {}

  lemma HousingRatioAgreesAtBoundary(housingCost: Dollars, employerProvided: Dollars, eligibleFei: Dollars)
    requires housingCost >= 0 && 0 <= employerProvided <= eligibleFei
    requires employerProvided == 0 || employerProvided == eligibleFei || eligibleFei == 0
    ensures Clause_911_c4A_HousingExclusion(housingCost, employerProvided, eligibleFei, ExactFraction)
            == Clause_911_c4A_HousingExclusion(housingCost, employerProvided, eligibleFei, ThreeDecimalFactor)
  {}

  // Conflict 4: 911-TRADE-BUSINESS-NET-PROFIT-BASIS
  lemma TradeBusinessBasisDivergesWithHalfSeTax(f: Facts)
    requires f.tradeBusinessNetProfits == 100_000
    requires f.halfSeTaxDeduction == 7_065
    ensures Clause_911_d2B_CapitalBusinessEarnedIncome(f, Policy(FormDailyCentsRate, ExactFraction, ExactFraction, AfterHalfSeTax)) == 27_881
    ensures Clause_911_d2B_CapitalBusinessEarnedIncome(f, Policy(FormDailyCentsRate, ExactFraction, ExactFraction, GrossNetProfits)) == 30_000
    ensures Clause_911_d2B_CapitalBusinessEarnedIncome(f, Policy(FormDailyCentsRate, ExactFraction, ExactFraction, AfterHalfSeTax))
            != Clause_911_d2B_CapitalBusinessEarnedIncome(f, Policy(FormDailyCentsRate, ExactFraction, ExactFraction, GrossNetProfits))
  {}

  lemma TradeBusinessBasisAgreesWithoutHalfSeTax(f: Facts)
    requires f.halfSeTaxDeduction <= 0
    ensures Clause_911_d2B_CapitalBusinessEarnedIncome(f, Policy(FormDailyCentsRate, ExactFraction, ExactFraction, AfterHalfSeTax))
            == Clause_911_d2B_CapitalBusinessEarnedIncome(f, Policy(FormDailyCentsRate, ExactFraction, ExactFraction, GrossNetProfits))
  {}

  // § 911(d)(2)(A) & Form 2555 Line 20: personal-services business without material capital uses GROSS income, not net profits.
  lemma PersonalServicesBusinessUsesGrossIncome(f: Facts, p: Policy)
    requires !f.tradeBusinessCapitalMaterial
    requires f.tradeBusinessGrossIncome > f.tradeBusinessNetProfits && f.tradeBusinessNetProfits >= 0
    ensures Clause_911_d2_SelfEmploymentEarnedIncome(f, p) == f.tradeBusinessGrossIncome
    ensures Clause_911_d2_SelfEmploymentEarnedIncome(f, p) > f.tradeBusinessNetProfits
  {}

  // =========================================================================
  // Statutory Subdivision Coverage Manifest (IRC § 911)
  // =========================================================================

  function ClauseCitations(): seq<ClauseCitation> {
    [
      ClauseCitation("Clause_911_d3_HasForeignTaxHome", [IrsSourceIds.USC_s911__d_3]),
      ClauseCitation("Clause_911_d5_DisqualifiedByForeignStatement", [IrsSourceIds.USC_s911__d_5]),
      ClauseCitation("Clause_911_d1A_MeetsBonaFideResidence", [IrsSourceIds.USC_s911__d_1]),
      ClauseCitation("Clause_911_d8_IsRestrictedAndNotExempt", [IrsSourceIds.USC_s911__d_8_A, IrsSourceIds.USC_s911__d_8_C]),
      ClauseCitation("Clause_911_d1B_EffectivePresenceDays12Mo", [IrsSourceIds.USC_s911__d_1, IrsSourceIds.USC_s911__d_8_A, IrsSourceIds.CORPUS_irs_2555_inst_2025__line_16__b01]),
      ClauseCitation("Clause_911_d1B_MeetsPhysicalPresence", [IrsSourceIds.USC_s911__d_1, IrsSourceIds.CORPUS_irs_2555_inst_2025__part_iii_taxpayers_qualifying_under__b01]),
      ClauseCitation("Clause_911_d4_MeetsAdverseConditionWaiver", [IrsSourceIds.USC_s911__d_4, IrsSourceIds.USC_s911__d_4_A, IrsSourceIds.USC_s911__d_4_B, IrsSourceIds.USC_s911__d_4_C, IrsSourceIds.USC_s911__d_4_cont]),
      ClauseCitation("Clause_911_d1_IsQualifiedIndividual", [IrsSourceIds.USC_s911__d, IrsSourceIds.USC_s911__d_1]),
      ClauseCitation("Clause_911_QualifyingDays2025", [IrsSourceIds.USC_s911__b_2_A, IrsSourceIds.USC_s911__d_4_cont, IrsSourceIds.USC_s911__d_8_A]),
      ClauseCitation("Clause_911_d2B_CapitalBusinessEarnedIncome", [IrsSourceIds.USC_s911__d_2, IrsSourceIds.CORPUS_irs_2555_inst_2025__line_20__b01]),
      ClauseCitation("Clause_911_d2_SelfEmploymentEarnedIncome", [IrsSourceIds.USC_s911__d_2, IrsSourceIds.CORPUS_irs_2555_inst_2025__line_20__b01]),
      ClauseCitation("Clause_911_b1_EligibleForeignEarnedIncome", [IrsSourceIds.USC_s911__b_1, IrsSourceIds.USC_s911__b_2_B, IrsSourceIds.USC_s911__b_2_C, IrsSourceIds.USC_s911__d_2, IrsSourceIds.USC_s911__d_8_A]),
      ClauseCitation("Clause_911_c3_QualifiedHousingExpenses", [IrsSourceIds.USC_s911__c_3_A, IrsSourceIds.USC_s911__c_3_B, IrsSourceIds.USC_s911__d_8_A, IrsSourceIds.CORPUS_irs_2555_inst_2025__line_28__b03]),
      ClauseCitation("Clause_911_c2_DefaultHousingLimit", [IrsSourceIds.USC_s911__c_2, IrsSourceIds.CORPUS_irs_2555_inst_2025__line_29b__b01, IrsSourceIds.CORPUS_irs_2555_inst_2025__line_29b__b02]),
      ClauseCitation("Clause_911_c2_HousingExpenseLimit", [IrsSourceIds.USC_s911__c_2, IrsSourceIds.CORPUS_irs_2555_inst_2025__limit_on_housing_expenses_worksheet_line_29b__b01]),
      ClauseCitation("Clause_911_c1B_HousingBaseAmount", [IrsSourceIds.USC_s911__c_1, IrsSourceIds.CORPUS_irs_2555_face_2025__face_part_vi__b01]),
      ClauseCitation("Clause_911_c1_HousingCostAmount", [IrsSourceIds.USC_s911__c, IrsSourceIds.USC_s911__c_1, IrsSourceIds.CORPUS_irs_2555_face_2025__face_part_vi__b01]),
      ClauseCitation("Clause_911_c4D_EffectiveEmployerProvided", [IrsSourceIds.USC_s911__c_4_D, IrsSourceIds.CORPUS_irs_2555_inst_2025__line_34__b01]),
      ClauseCitation("Clause_911_c4A_HousingExclusion", [IrsSourceIds.USC_s911__c_4_A, IrsSourceIds.CORPUS_irs_2555_face_2025__face_part_vi__b01]),
      ClauseCitation("Clause_911_b2A_ProratedMaxFeie", [IrsSourceIds.USC_s911__b_2_A, IrsSourceIds.USC_s911__b_2_D, IrsSourceIds.CORPUS_irs_2555_face_2025__face_part_vii__b01, IrsSourceIds.CORPUS_irs_2555_inst_2025__what_s_new__b01]),
      ClauseCitation("Clause_911_a1_ForeignEarnedIncomeExclusion", [IrsSourceIds.USC_s911__a, IrsSourceIds.USC_s911__d_7, IrsSourceIds.CORPUS_irs_2555_face_2025__face_part_vii__b01]),
      ClauseCitation("Clause_911_c4B_CurrentYearHousingDeduction", [IrsSourceIds.USC_s911__c_4_B, IrsSourceIds.USC_s911__c_4_E, IrsSourceIds.USC_s911__d_7, IrsSourceIds.CORPUS_irs_2555_face_2025__face_part_ix__b01]),
      ClauseCitation("Clause_911_c4C_PriorYearCarryoverUsed", [IrsSourceIds.USC_s911__c_4_C, IrsSourceIds.CORPUS_irs_2555_face_2025__face_part_ix__b01]),
      ClauseCitation("Clause_911_f1_NetExcludedForStacking", [IrsSourceIds.USC_s911__d_6, IrsSourceIds.USC_s911__f_1, IrsSourceIds.USC_s911__f_1_cont]),
      ClauseCitation("Clause_911_f1A_StackedRegularTax", [IrsSourceIds.USC_s911__f_1_A, IrsSourceIds.CORPUS_irs_2555_inst_2025__figuring_tax_on_income_not_excluded__b01]),
      ClauseCitation("Clause_911_f1B_StackedAmtTax", [IrsSourceIds.USC_s911__f_1_B]),
      ClauseCitation("Clause_911_f2A_AdjustedNetCapGain", [IrsSourceIds.USC_s911__f_2_A, IrsSourceIds.USC_s911__f_2_B]),
      ClauseCitation("Clause_911_f2A_AdjustedQualDividends", [IrsSourceIds.USC_s911__f_2_A, IrsSourceIds.USC_s911__f_2_B, IrsSourceIds.USC_s911__f_2_C])
    ]
  }

  function OutOfScopeBlocks(): seq<OutOfScopeBlock> {
    [
      OutOfScopeBlock(IrsSourceIds.USC_s911__d_8_B, "Definition of restricted-country travel regulations is an executive-agency classification supplied upstream via inRestrictedCountry."),
      OutOfScopeBlock(IrsSourceIds.USC_s911__d_9, "Treasury regulatory authority under § 911(d)(9) contains no self-executing Form 2555 calculation formula."),
      OutOfScopeBlock(IrsSourceIds.USC_s911__e, "Multi-year election binding and 5-year revocation rules are procedural return-election facts owned upstream by intake."),
      OutOfScopeBlock(IrsSourceIds.USC_s911__g, "Cross-reference list in § 911(g) contains no operative Form 2555 calculation rules.")
    ]
  }

  function Coverage(): ModuleCoverage {
    ModuleCoverage(
      "IRC_911_ForeignEarnedIncome",
      [IrsSourceIds.SEC_USC_s911],
      ClauseCitations(),
      OutOfScopeBlocks()
    )
  }
}
