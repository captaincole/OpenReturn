/*
 * Strictly blind Pass-1 Dafny 4.11 formalization of:
 *   IRC §§ 61, 103, 162, 274(a)/(n), 280A(c)(5), 465, 471
 *   Schedule B (Interest, Ordinary Dividends, Foreign Accounts & Trusts)
 *   Schedule C (Profit or Loss From Business) — Tax Year 2025
 *
 * Source packet: formal/dafny/packets/IRC_061_103_ScheduleB_C.md
 * All dollar arithmetic uses exact unbounded integers (`Dollars` / `int`)
 * with IRS whole-dollar half-up rounding (`RoundRatio`) or `FloorDiv`.
 * Zero `real`, zero `assume`, zero `{:verify false}`, zero `expect`.
 */

include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"

module IRC_061_103_ScheduleB_C {
  import opened TaxCore
  import IrsSourceIds

  // =========================================================================
  // Statutory Constants (TY 2025)
  // =========================================================================

  // irs-1040sb-face-2025::sec::face-part-i::b01, face-part-ii::b01, face-part-iii::b01
  const SCH_B_PART_III_THRESHOLD: Dollars := 1500

  // irs-1040sb-inst-2025::sec::line-7a-question-2-see-fincen-form-114-and-its::b01
  const FBAR_AGGREGATE_THRESHOLD: Dollars := 10000

  // irs-1040sc-inst-2025::sec::line-9::b01 (70 cents/mile for TY 2025)
  const STANDARD_MILEAGE_RATE_CENTS_2025: Cents := 70
  const FLEET_VEHICLE_THRESHOLD: int := 5

  // irs-1040sc-inst-2025::sec::line-24a::b01
  const OPTIONAL_INCIDENTAL_PER_DAY: Dollars := 5

  // usc-26-2025::sec::s274::n-1 & n-3; irs-1040sc-inst-2025::sec::line-24b::b04
  const MEAL_RATE_GENERAL_PCT: int := 50
  const MEAL_RATE_DOT_PCT: int := 80
  const MEAL_RATE_FULL_PCT: int := 100

  // irs-1040sc-inst-2025::sec::line-2-3::b06
  const SIMPLIFIED_HO_MAX_SQFT_PER_MONTH: int := 300
  const MONTHS_PER_YEAR: int := 12

  // Delegated IRS rate (Rev. Proc. 2013-13); truncated from packet text
  const DEFAULT_SIMPLIFIED_HO_RATE_PER_SQFT: Dollars := 5

  // =========================================================================
  // Conflict & Ambiguity Policy Types (in-code single source of truth)
  // =========================================================================

  // Schedule B Part III "$1,500 of taxable interest or ordinary dividends"
  datatype PartIIIThresholdMode =
    | EitherOver1500      // Line 4 > $1,500 OR Line 6 > $1,500
    | CombinedOver1500    // (Line 4 + Line 6) > $1,500

  // Schedule C Line 31 pre-limitation vs post-§465/§469 loss reporting
  datatype Line31LimitMode =
    | Line31RawFace            // face-part-ii::b02: Line 31 = Line 29 - Line 30
    | Line31PostAtRiskAndPal   // line-31::b01: apply § 465 at-risk & Form 8582 PAL before Line 31

  const ACTIVE_RESTAURANT_100PCT_RULE: RuleChoice<bool> := RuleChoice(
    "SCHBC-274N-RESTAURANT-EXPIRED",
    false,
    true,
    IrsSourceIds.USC_s274__n_2_D,
    IrsSourceIds.USC_s274__n_2_D,
    "Section 274(n)(2)(D)(ii) expressly limits the 100% restaurant meal deduction to expenses paid or incurred before January 1, 2023. For TY 2025 the 50% cap applies (matching Schedule C What's New and Line 24b instructions)."
  )

  const ACTIVE_SB_PART_III_RULE: RuleChoice<PartIIIThresholdMode> := RuleChoice(
    "SCHBC-SB-PART-III-OR-VS-SUM",
    EitherOver1500,
    CombinedOver1500,
    IrsSourceIds.CORPUS_irs_1040sb_face_2025__face_part_i__b01,
    IrsSourceIds.CORPUS_irs_1040sb_face_2025__face_part_iii__b01,
    "Part III wording ('over $1,500 of taxable interest or ordinary dividends') is disjunctive, confirmed by the separate notes on Line 4 ('If line 4 is over $1,500') and Line 6 ('If line 6 is over $1,500')."
  )

  const ACTIVE_SC_LINE31_RULE: RuleChoice<Line31LimitMode> := RuleChoice(
    "SCHBC-SC-LINE31-LIMIT-ORDER",
    Line31PostAtRiskAndPal,
    Line31RawFace,
    IrsSourceIds.CORPUS_irs_1040sc_inst_2025__line_31__b01,
    IrsSourceIds.CORPUS_irs_1040sc_face_2025__face_part_ii__b02,
    "Line 31 instructions explicitly direct taxpayers not to enter a loss on Line 31 until applying § 465 at-risk (Form 6198) and § 469 passive activity loss (Form 8582) limitations, and to apply prior-year unallowed PALs when profitable. Form 461 EBL remains excluded from Line 31 per what-s-new::b04."
  )

  const SIMPLIFIED_HO_RATE_OVERRIDE: RuleOverride := RuleOverride(
    "SCHBC-SC-SIMPLIFIED-HO-RATE",
    IrsSourceIds.CORPUS_irs_1040sc_inst_2025__line_2_3__b06,
    "Rev. Proc. 2013-13 (parameterized in Facts.simplifiedRatePerSqFt; default $5/sq ft)",
    "When HomeOfficeMethod is SimplifiedMethod",
    "Packet contains the 300 sq ft monthly cap and 12-month averaging rule but truncates the Simplified Method Worksheet dollar-per-sq-ft multiplier. Parameterized cleanly with default $5/sq ft."
  )

  function ConflictRecords(): seq<RuleConflictRecord> {
    [
      RuleConflictRecord(
        ACTIVE_RESTAURANT_100PCT_RULE.id,
        "IRC_061_103_ScheduleB_C",
        "effective_date",
        "50pct_restaurant_meals_ty2025",
        "100pct_restaurant_meals_pre2023",
        ACTIVE_RESTAURANT_100PCT_RULE.chosenSource,
        ACTIVE_RESTAURANT_100PCT_RULE.rejectedSource,
        "TY 2025 restaurant business meals > $0",
        ACTIVE_RESTAURANT_100PCT_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_SB_PART_III_RULE.id,
        "IRC_061_103_ScheduleB_C",
        "choice",
        "EitherOver1500",
        "CombinedOver1500",
        ACTIVE_SB_PART_III_RULE.chosenSource,
        ACTIVE_SB_PART_III_RULE.rejectedSource,
        "Schedule B Line 4 <= $1,500, Line 6 <= $1,500, and Line 4 + Line 6 > $1,500",
        ACTIVE_SB_PART_III_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_SC_LINE31_RULE.id,
        "IRC_061_103_ScheduleB_C",
        "partial_override",
        "Line31PostAtRiskAndPal",
        "Line31RawFace",
        ACTIVE_SC_LINE31_RULE.chosenSource,
        ACTIVE_SC_LINE31_RULE.rejectedSource,
        "Schedule C pre-limitation loss with at-risk/PAL limitation or profit with prior-year PAL",
        ACTIVE_SC_LINE31_RULE.reason
      ),
      RuleConflictRecord(
        SIMPLIFIED_HO_RATE_OVERRIDE.id,
        "IRC_061_103_ScheduleB_C",
        "delegated_table",
        "parameterized_default_5_per_sqft",
        "omitted_from_truncated_packet",
        SIMPLIFIED_HO_RATE_OVERRIDE.overrideSource,
        SIMPLIFIED_HO_RATE_OVERRIDE.baseSource,
        SIMPLIFIED_HO_RATE_OVERRIDE.whenDesc,
        SIMPLIFIED_HO_RATE_OVERRIDE.reason
      )
    ]
  }

  datatype Policy = Policy(
    allowRestaurant100PctTy2025: bool,
    partIIIThresholdMode: PartIIIThresholdMode,
    line31LimitMode: Line31LimitMode
  )

  const DEFAULT_POLICY: Policy := Policy(
    ACTIVE_RESTAURANT_100PCT_RULE.chosen,
    ACTIVE_SB_PART_III_RULE.chosen,
    ACTIVE_SC_LINE31_RULE.chosen
  )

  // =========================================================================
  // Typed Input Facts & Return Snapshot
  // =========================================================================

  datatype CarExpenseMethod =
    | StandardMileage
    | ActualExpenses

  datatype HomeOfficeMethod =
    | NoHomeOffice
    | Form8829Actual
    | SimplifiedMethod

  datatype ScheduleBFacts = ScheduleBFacts(
    // Taxable interest inputs (1099-INT/OID/savings bonds/seller-financed)
    grossInterest1099: Dollars,
    taxExemptBondMarketDiscount: Dollars,
    nomineeInterest: Dollars,
    accruedInterestOrOidAdjustment: Dollars,
    excludableSavingsBondInterest: Dollars,
    // Ordinary dividends inputs (1099-DIV Box 1a)
    grossOrdinaryDividends1099: Dollars,
    nomineeDividends: Dollars,
    // § 103(a) Tax-exempt interest & Form 1040 Line 2a
    stateLocalBondInterest: Dollars,
    stateLocalBondAmortizedPremium: Dollars,
    taxExemptOid: Dollars,
    taxExemptOidAcquisitionPremium: Dollars,
    exemptInterestDividends: Dollars,
    // Qualified private activity bond interest (1099-INT Box 9; AMT Form 6251 Line 2g)
    privateActivityBondInterest: Dollars,
    // § 103(b) Exceptions (taxable interest!)
    nonQualifiedPrivateActivityInterest: Dollars,
    arbitrageBondInterest: Dollars,
    unregisteredBondInterest: Dollars,
    // Trigger flags & Part III / FBAR
    hasSellerFinancedMortgage: bool,
    hasAccruedOrPremiumOrOidTrigger: bool,
    hasForeignAccountInterestOrSignature: bool,
    maxAggregateForeignAccountValue: Dollars,
    fbarExceptionApplies: bool,
    hasForeignTrustEvent: bool
  )

  datatype ScheduleCFacts = ScheduleCFacts(
    // Part I Income
    grossReceipts: Dollars,
    returnsAndAllowances: Dollars,
    otherBusinessIncome: Dollars,
    // Part III Cost of Goods Sold (§ 471)
    beginningInventory: Dollars,
    purchasesLessPersonal: Dollars,
    costOfLabor: Dollars,
    materialsAndSupplies: Dollars,
    otherCogsCosts: Dollars,
    endingInventory: Dollars,
    // Part II Ordinary & necessary § 162 expenses (excluding car, travel, meals, home office)
    otherOrdinaryExpenses: Dollars,
    // Line 9 Car and truck expenses
    carMethod: CarExpenseMethod,
    businessMiles: int,
    parkingAndTolls: Dollars,
    actualCarExpenses: Dollars,
    simultaneousFleetSize: int,
    isVehicleLeased: bool,
    previouslyUsedStandardMileage: bool,
    usedStandardMileageInFirstYear: bool,
    usedStandardMileageEntireLease: bool,
    // Line 24a Travel
    travelLodgingAndTransport: Dollars,
    useOptionalIncidentals: bool,
    incidentalTravelDays: int,
    hadMealExpensesOnTravelDays: bool,
    usedStandardMealAllowance: bool,
    // Line 24b Meals & § 274(a) Entertainment
    mealsGeneral50: Dollars,
    mealsRestaurantTy2025: Dollars,
    mealsDot80: Dollars,
    mealsException100NonVessel: Dollars,
    mealsVesselRequiredByLaw: Dollars,
    isLuxuryWaterTransport: bool,
    mealsNonQualifying: Dollars,
    entertainmentExpenses: Dollars,
    // Line 30 Home office (§ 280A(c)(5))
    homeOfficeMethod: HomeOfficeMethod,
    form8829ExpenseTentative: Dollars,
    simplifiedMonthlySqFt: seq<int>,
    simplifiedRatePerSqFt: Dollars,
    homeAllocableCapitalGains: Dollars,
    nonHomeBusinessCapitalLosses: Dollars,
    // Line 31 / 32 At-risk (§ 465) & PAL (§ 469)
    allInvestmentAtRisk: bool,
    materiallyParticipates: bool,
    atRiskAllowedLoss: Dollars,
    palAllowedLoss: Dollars,
    priorYearUnallowedPalApplied: Dollars
  )

  datatype Facts = Facts(
    sb: ScheduleBFacts,
    sc: ScheduleCFacts
  )

  predicate ValidScheduleBFacts(sb: ScheduleBFacts) {
    sb.grossInterest1099 >= 0
    && sb.taxExemptBondMarketDiscount >= 0
    && sb.nomineeInterest >= 0
    && sb.accruedInterestOrOidAdjustment >= 0
    && sb.excludableSavingsBondInterest >= 0
    && sb.grossOrdinaryDividends1099 >= 0
    && sb.nomineeDividends >= 0
    && sb.stateLocalBondInterest >= 0
    && sb.stateLocalBondAmortizedPremium >= 0
    && sb.taxExemptOid >= 0
    && sb.taxExemptOidAcquisitionPremium >= 0
    && sb.exemptInterestDividends >= 0
    && sb.privateActivityBondInterest >= 0
    && sb.nonQualifiedPrivateActivityInterest >= 0
    && sb.arbitrageBondInterest >= 0
    && sb.unregisteredBondInterest >= 0
    && sb.maxAggregateForeignAccountValue >= 0
  }

  predicate ValidScheduleCFacts(sc: ScheduleCFacts) {
    sc.grossReceipts >= 0
    && sc.returnsAndAllowances >= 0
    && sc.otherBusinessIncome >= 0
    && sc.beginningInventory >= 0
    && sc.purchasesLessPersonal >= 0
    && sc.costOfLabor >= 0
    && sc.materialsAndSupplies >= 0
    && sc.otherCogsCosts >= 0
    && sc.endingInventory >= 0
    && sc.otherOrdinaryExpenses >= 0
    && sc.businessMiles >= 0
    && sc.parkingAndTolls >= 0
    && sc.actualCarExpenses >= 0
    && sc.simultaneousFleetSize >= 0
    && sc.travelLodgingAndTransport >= 0
    && sc.incidentalTravelDays >= 0
    && sc.mealsGeneral50 >= 0
    && sc.mealsRestaurantTy2025 >= 0
    && sc.mealsDot80 >= 0
    && sc.mealsException100NonVessel >= 0
    && sc.mealsVesselRequiredByLaw >= 0
    && sc.mealsNonQualifying >= 0
    && sc.entertainmentExpenses >= 0
    && sc.form8829ExpenseTentative >= 0
    && |sc.simplifiedMonthlySqFt| <= MONTHS_PER_YEAR
    && sc.simplifiedRatePerSqFt >= 0
    && sc.homeAllocableCapitalGains >= 0
    && sc.nonHomeBusinessCapitalLosses >= 0
    && sc.atRiskAllowedLoss >= 0
    && sc.palAllowedLoss >= 0
    && sc.priorYearUnallowedPalApplied >= 0
  }

  predicate ValidFacts(f: Facts) {
    ValidScheduleBFacts(f.sb) && ValidScheduleCFacts(f.sc)
  }

  datatype ReturnSnapshot = ReturnSnapshot(
    // Schedule B outputs
    sbLine1GrossInterest: Dollars,
    sbLine2NetInterestBeforeExcl: Dollars,
    sbLine3SavingsBondExclusion: Dollars,
    sbLine4TaxableInterest: Dollars,        // Form 1040 Line 2b
    form1040Line2aTaxExemptInterest: Dollars,
    amtPrivateActivityBondInterest: Dollars, // Form 6251 Line 2g
    amtForm6251Required: bool,
    sbLine5GrossDividends: Dollars,
    sbLine6OrdinaryDividends: Dollars,      // Form 1040 Line 3b
    sbPartIIIRequired: bool,
    sbFilingRequired: bool,
    fbarRequired: bool,
    // Schedule C outputs
    scLine3NetReceipts: Dollars,
    scLine42CostOfGoodsSold: Dollars,
    scLine5GrossProfit: Dollars,
    scLine7GrossIncome: Dollars,
    scLine9CarExpense: Dollars,
    scCarMethodValid: bool,
    scLine24aTravel: Dollars,
    scLine24bDeductibleMeals: Dollars,
    scLine28TotalExpensesBeforeHome: Dollars,
    scLine29TentativeProfitOrLoss: Dollars,
    scLine30HomeOfficeExpense: Dollars,
    scPreLimitationNetProfitOrLoss: Dollars,
    scLine31NetProfitOrLoss: Dollars,
    scBox32Required: bool,
    scBox32aAllAtRisk: bool,
    scBox32bSomeNotAtRisk: bool,
    scForm6198Required: bool,
    scForm8582Required: bool
  )

  // =========================================================================
  // Schedule B — Clause-Atomic Statutory Rules (§§ 61(a)(4),(7), 103, FBAR)
  // =========================================================================

  // usc-26-2025::sec::s103::b — Taxable exceptions to § 103(a) exclusion
  function Clause_103_b_TaxableBondExceptions(sb: ScheduleBFacts): Dollars {
    sb.nonQualifiedPrivateActivityInterest
      + sb.arbitrageBondInterest
      + sb.unregisteredBondInterest
  }

  // usc-26-2025::sec::s61::a (4); irs-1040sb-inst-2025::sec::line-1::b01
  // Gross Schedule B Line 1 taxable interest (excludes § 103(a) tax-exempt interest;
  // includes market discount on tax-exempt bonds and § 103(b) taxable exceptions).
  function Clause_61_a_4_SbLine1GrossInterest(sb: ScheduleBFacts): Dollars {
    sb.grossInterest1099
      + sb.taxExemptBondMarketDiscount
      + Clause_103_b_TaxableBondExceptions(sb)
  }

  // irs-1040sb-inst-2025::sec::line-1::b02; general-instructions::b01
  // Subtract nominee distribution and accrued interest / OID / bond premium adjustments.
  function Clause_Sb_Line2_NetBeforeSavingsBondExcl(sb: ScheduleBFacts): Dollars {
    Pos(Clause_61_a_4_SbLine1GrossInterest(sb)
          - sb.nomineeInterest
          - sb.accruedInterestOrOidAdjustment)
  }

  // irs-1040sb-face-2025::sec::face-part-i::b01 (Line 3: Form 8815 EE/I bond exclusion)
  function Clause_Sb_Line3_SavingsBondExclusion(sb: ScheduleBFacts): Dollars {
    Min(Pos(sb.excludableSavingsBondInterest), Clause_Sb_Line2_NetBeforeSavingsBondExcl(sb))
  }

  // irs-1040sb-face-2025::sec::face-part-i::b01 (Line 4 = Line 2 - Line 3 -> 1040 Line 2b)
  function Clause_Sb_Line4_TaxableInterest(sb: ScheduleBFacts): Dollars {
    Clause_Sb_Line2_NetBeforeSavingsBondExcl(sb) - Clause_Sb_Line3_SavingsBondExclusion(sb)
  }

  // usc-26-2025::sec::s103::a; irs-1040sb-inst-2025::sec::line-1::b05
  // Net tax-exempt stated interest, net tax-exempt OID, and exempt-interest dividends.
  function Clause_103_a_Form1040Line2aTaxExemptInterest(sb: ScheduleBFacts): Dollars {
    Pos(sb.stateLocalBondInterest - sb.stateLocalBondAmortizedPremium)
      + Pos(sb.taxExemptOid - sb.taxExemptOidAcquisitionPremium)
      + sb.exemptInterestDividends
  }

  // irs-1040sb-inst-2025::sec::line-1::b05 (1099-INT Box 9 -> Form 6251 Line 2g; AMT § 57(a)(5))
  function Clause_57_a_5_AmtPrivateActivityBondInterest(sb: ScheduleBFacts): Dollars {
    Pos(sb.privateActivityBondInterest)
  }

  predicate Clause_57_a_5_AmtForm6251Required(sb: ScheduleBFacts) {
    Clause_57_a_5_AmtPrivateActivityBondInterest(sb) > 0
  }

  // usc-26-2025::sec::s61::a (7); irs-1040sb-face-2025::sec::face-part-ii::b01
  function Clause_61_a_7_SbLine5GrossDividends(sb: ScheduleBFacts): Dollars {
    sb.grossOrdinaryDividends1099
  }

  // irs-1040sb-face-2025::sec::face-part-ii::b01; general-instructions::b01 (nominee dividends)
  function Clause_61_a_7_SbLine6OrdinaryDividends(sb: ScheduleBFacts): Dollars {
    Pos(Clause_61_a_7_SbLine5GrossDividends(sb) - sb.nomineeDividends)
  }

  // irs-1040sb-face-2025::sec::face-part-i::b01, face-part-ii::b01, face-part-iii::b01
  predicate Clause_Sb_PartIII_ThresholdExceeded(sb: ScheduleBFacts, mode: PartIIIThresholdMode) {
    var line4 := Clause_Sb_Line4_TaxableInterest(sb);
    var line6 := Clause_61_a_7_SbLine6OrdinaryDividends(sb);
    match mode
      case EitherOver1500 =>
        line4 > SCH_B_PART_III_THRESHOLD || line6 > SCH_B_PART_III_THRESHOLD
      case CombinedOver1500 =>
        line4 + line6 > SCH_B_PART_III_THRESHOLD
  }

  // irs-1040sb-face-2025::sec::face-part-iii::b01
  predicate Clause_Sb_PartIII_Required(sb: ScheduleBFacts, p: Policy) {
    Clause_Sb_PartIII_ThresholdExceeded(sb, p.partIIIThresholdMode)
      || sb.hasForeignAccountInterestOrSignature
      || sb.hasForeignTrustEvent
  }

  // irs-1040sb-inst-2025::sec::general-instructions::b01
  predicate Clause_Sb_FilingRequired(sb: ScheduleBFacts, p: Policy) {
    Clause_Sb_PartIII_Required(sb, p)
      || sb.hasSellerFinancedMortgage
      || sb.hasAccruedOrPremiumOrOidTrigger
      || sb.excludableSavingsBondInterest > 0
      || sb.nomineeInterest > 0
      || sb.nomineeDividends > 0
      || sb.accruedInterestOrOidAdjustment > 0
  }

  // irs-1040sb-inst-2025::sec::line-7a-question-2-see-fincen-form-114-and-its::b01
  predicate Clause_FBAR_Required(sb: ScheduleBFacts) {
    sb.hasForeignAccountInterestOrSignature
      && sb.maxAggregateForeignAccountValue > FBAR_AGGREGATE_THRESHOLD
      && !sb.fbarExceptionApplies
  }

  // =========================================================================
  // Schedule C — Clause-Atomic Statutory Rules (§§ 61, 162, 274, 280A, 465, 471)
  // =========================================================================

  // Schedule C Part I Line 3 (net receipts = Line 1 - Line 2)
  function Clause_Sc_Line3_NetReceipts(sc: ScheduleCFacts): Dollars {
    sc.grossReceipts - sc.returnsAndAllowances
  }

  // irs-1040sc-face-2025::sec::face-part-iii::b01 (Line 40 = sum of Lines 35..39)
  function Clause_Sc_Line40_TotalInventoryCost(sc: ScheduleCFacts): Dollars {
    sc.beginningInventory
      + sc.purchasesLessPersonal
      + sc.costOfLabor
      + sc.materialsAndSupplies
      + sc.otherCogsCosts
  }

  // irs-1040sc-face-2025::sec::face-part-iii::b01 (Line 42 = Line 40 - Line 41)
  function Clause_Sc_Line42_CostOfGoodsSold(sc: ScheduleCFacts): Dollars {
    Clause_Sc_Line40_TotalInventoryCost(sc) - sc.endingInventory
  }

  // Schedule C Part I Line 5 (gross profit = Line 3 - Line 4)
  function Clause_Sc_Line5_GrossProfit(sc: ScheduleCFacts): Dollars {
    Clause_Sc_Line3_NetReceipts(sc) - Clause_Sc_Line42_CostOfGoodsSold(sc)
  }

  // usc-26-2025::sec::s61::a (2); irs-1040sc-inst-2025::sec::line-6::b01
  function Clause_61_a_2_ScLine7_GrossIncome(sc: ScheduleCFacts): Dollars {
    Clause_Sc_Line5_GrossProfit(sc) + sc.otherBusinessIncome
  }

  // irs-1040sc-inst-2025::sec::line-9::b01 (car expense method eligibility)
  predicate Clause_Sc_Line9_CanUseStandardMileage(sc: ScheduleCFacts) {
    sc.simultaneousFleetSize < FLEET_VEHICLE_THRESHOLD
      && (if sc.isVehicleLeased then sc.usedStandardMileageEntireLease
          else sc.usedStandardMileageInFirstYear)
  }

  predicate Clause_Sc_Line9_CanUseActualExpenses(sc: ScheduleCFacts) {
    // Fleet rule mandates actual; leased vehicle that used standard cannot switch to actual
    sc.simultaneousFleetSize >= FLEET_VEHICLE_THRESHOLD
      || !(sc.isVehicleLeased && sc.previouslyUsedStandardMileage)
  }

  predicate Clause_Sc_Line9_CarMethodValid(sc: ScheduleCFacts) {
    match sc.carMethod
      case StandardMileage => Clause_Sc_Line9_CanUseStandardMileage(sc)
      case ActualExpenses => Clause_Sc_Line9_CanUseActualExpenses(sc)
  }

  // irs-1040sc-inst-2025::sec::line-9::b01 (70¢/mile + parking & tolls)
  function Clause_Sc_Line9_StandardMileageAmount(miles: int, parkingAndTolls: Dollars): Dollars
    requires miles >= 0
  {
    RoundRatio(miles * STANDARD_MILEAGE_RATE_CENTS_2025, 100) + parkingAndTolls
  }

  function Clause_Sc_Line9_CarExpense(sc: ScheduleCFacts): Dollars
    requires sc.businessMiles >= 0
  {
    match sc.carMethod
      case StandardMileage => Clause_Sc_Line9_StandardMileageAmount(sc.businessMiles, sc.parkingAndTolls)
      case ActualExpenses => sc.actualCarExpenses
  }

  // irs-1040sc-inst-2025::sec::line-24a::b01 ($5/day optional incidentals only when no meals & no standard meal allowance)
  function Clause_Sc_Line24a_Incidentals(sc: ScheduleCFacts): Dollars {
    if sc.useOptionalIncidentals
       && !sc.hadMealExpensesOnTravelDays
       && !sc.usedStandardMealAllowance
    then sc.incidentalTravelDays * OPTIONAL_INCIDENTAL_PER_DAY
    else 0
  }

  function Clause_Sc_Line24a_Travel(sc: ScheduleCFacts): Dollars {
    sc.travelLodgingAndTransport + Clause_Sc_Line24a_Incidentals(sc)
  }

  // usc-26-2025::sec::s274::n-1; irs-1040sc-inst-2025::sec::line-24b::b04 (50% cap)
  function Clause_274_n_1_Meal50(amount: Dollars): Dollars {
    RoundRatio(amount * MEAL_RATE_GENERAL_PCT, 100)
  }

  // usc-26-2025::sec::s274::n-3; irs-1040sc-inst-2025::sec::line-24b::b04 (80% DOT cap)
  function Clause_274_n_3_MealDot80(amount: Dollars): Dollars {
    RoundRatio(amount * MEAL_RATE_DOT_PCT, 100)
  }

  // usc-26-2025::sec::s274::n-2-D & what-s-new::b03 (expired pre-2023 restaurant 100% exception)
  function Clause_274_n_2_D_RestaurantMeals(amount: Dollars, p: Policy): Dollars {
    if p.allowRestaurant100PctTy2025 then amount else Clause_274_n_1_Meal50(amount)
  }

  // usc-26-2025::sec::s274::n-2-C-i/ii & n-2-cont (luxury water transport bars 100% vessel exception)
  function Clause_274_n_2_C_VesselMeals(amount: Dollars, isLuxuryWater: bool): Dollars {
    if isLuxuryWater then Clause_274_n_1_Meal50(amount) else amount
  }

  // § 274(a) & irs-1040sc-inst-2025::sec::line-24b::b01 (entertainment & non-qualifying meals = 0%)
  function Clause_274_a_EntertainmentAllowed(entertainment: Dollars): Dollars {
    0
  }

  // Total Schedule C Line 24b deductible meals
  function Clause_274_n_TotalDeductibleMeals(sc: ScheduleCFacts, p: Policy): Dollars {
    Clause_274_n_1_Meal50(sc.mealsGeneral50)
      + Clause_274_n_2_D_RestaurantMeals(sc.mealsRestaurantTy2025, p)
      + Clause_274_n_3_MealDot80(sc.mealsDot80)
      + sc.mealsException100NonVessel
      + Clause_274_n_2_C_VesselMeals(sc.mealsVesselRequiredByLaw, sc.isLuxuryWaterTransport)
      + Clause_274_a_EntertainmentAllowed(sc.entertainmentExpenses)
  }

  // irs-1040sc-face-2025::sec::face-part-ii::b01 (Line 28 = sum of Lines 8..27b)
  function Clause_Sc_Line28_TotalExpensesBeforeHome(sc: ScheduleCFacts, p: Policy): Dollars
    requires sc.businessMiles >= 0
  {
    sc.otherOrdinaryExpenses
      + Clause_Sc_Line9_CarExpense(sc)
      + Clause_Sc_Line24a_Travel(sc)
      + Clause_274_n_TotalDeductibleMeals(sc, p)
  }

  // irs-1040sc-face-2025::sec::face-part-ii::b01 (Line 29 = Line 7 - Line 28)
  function Clause_Sc_Line29_TentativeProfitOrLoss(sc: ScheduleCFacts, p: Policy): Dollars
    requires sc.businessMiles >= 0
  {
    Clause_61_a_2_ScLine7_GrossIncome(sc) - Clause_Sc_Line28_TotalExpensesBeforeHome(sc, p)
  }

  // irs-1040sc-inst-2025::sec::line-2-3::b06 (monthly sq ft capped at 300)
  function SumCappedMonthlySqFt(xs: seq<int>): int {
    if |xs| == 0 then 0
    else Min(SIMPLIFIED_HO_MAX_SQFT_PER_MONTH, Pos(xs[0])) + SumCappedMonthlySqFt(xs[1..])
  }

  // irs-1040sc-inst-2025::sec::line-2-3::b06 & b07 (average monthly sq ft = sum / 12)
  function Clause_Sc_SimplifiedAvgSqFt(monthlySqFt: seq<int>): int {
    FloorDiv(SumCappedMonthlySqFt(monthlySqFt), MONTHS_PER_YEAR)
  }

  // irs-1040sc-inst-2025::sec::line-1-2::b01 (gross income limitation = Pos(L29 + homeGains - nonHomeLosses))
  function Clause_280A_c_5_HomeOfficeIncomeLimit(
    tentativeProfitOrLoss: Dollars,
    homeAllocableCapitalGains: Dollars,
    nonHomeBusinessCapitalLosses: Dollars
  ): Dollars {
    Pos(tentativeProfitOrLoss + homeAllocableCapitalGains - nonHomeBusinessCapitalLosses)
  }

  function Clause_Sc_TentativeHomeOffice(sc: ScheduleCFacts): Dollars {
    match sc.homeOfficeMethod
      case NoHomeOffice => 0
      case Form8829Actual => Pos(sc.form8829ExpenseTentative)
      case SimplifiedMethod =>
        if |SIMPLIFIED_HO_RATE_OVERRIDE.id| > 0 then
          Clause_Sc_SimplifiedAvgSqFt(sc.simplifiedMonthlySqFt) * Pos(sc.simplifiedRatePerSqFt)
        else 0
  }

  // irs-1040sc-face-2025::sec::face-part-ii::b02; § 280A(c)(5) (Line 30 cannot exceed gross income limit)
  function Clause_280A_c_5_Line30HomeOfficeExpense(sc: ScheduleCFacts, p: Policy): Dollars
    requires sc.businessMiles >= 0
  {
    var limit := Clause_280A_c_5_HomeOfficeIncomeLimit(
      Clause_Sc_Line29_TentativeProfitOrLoss(sc, p),
      sc.homeAllocableCapitalGains,
      sc.nonHomeBusinessCapitalLosses
    );
    Min(Clause_Sc_TentativeHomeOffice(sc), limit)
  }

  // irs-1040sc-face-2025::sec::face-part-ii::b02 (Line 29 - Line 30 before § 465 / § 469)
  function Clause_Sc_PreLimitationNetProfitOrLoss(sc: ScheduleCFacts, p: Policy): Dollars
    requires sc.businessMiles >= 0
  {
    Clause_Sc_Line29_TentativeProfitOrLoss(sc, p) - Clause_280A_c_5_Line30HomeOfficeExpense(sc, p)
  }

  // irs-1040sc-inst-2025::sec::line-31::b01 vs face-part-ii::b02 (Line 31)
  function Clause_Sc_Line31_NetProfitOrLoss(sc: ScheduleCFacts, p: Policy): Dollars
    requires sc.businessMiles >= 0
  {
    var preNet := Clause_Sc_PreLimitationNetProfitOrLoss(sc, p);
    match p.line31LimitMode
      case Line31RawFace => preNet
      case Line31PostAtRiskAndPal =>
        if preNet < 0 then
          var rawLoss := -preNet;
          var afterAtRisk := if sc.allInvestmentAtRisk then rawLoss else Min(rawLoss, Pos(sc.atRiskAllowedLoss));
          var afterPal := if sc.materiallyParticipates then afterAtRisk else Min(afterAtRisk, Pos(sc.palAllowedLoss));
          -afterPal
        else
          preNet - Min(preNet, Pos(sc.priorYearUnallowedPalApplied))
  }

  // irs-1040sc-face-2025::sec::face-part-ii::b02 (§ 465 Line 32 trigger when loss < 0)
  predicate Clause_465_Box32Required(sc: ScheduleCFacts, p: Policy)
    requires sc.businessMiles >= 0
  {
    Clause_Sc_PreLimitationNetProfitOrLoss(sc, p) < 0
  }

  predicate Clause_465_Box32aChecked(sc: ScheduleCFacts, p: Policy)
    requires sc.businessMiles >= 0
  {
    Clause_465_Box32Required(sc, p) && sc.allInvestmentAtRisk
  }

  predicate Clause_465_Box32bChecked(sc: ScheduleCFacts, p: Policy)
    requires sc.businessMiles >= 0
  {
    Clause_465_Box32Required(sc, p) && !sc.allInvestmentAtRisk
  }

  // irs-1040sc-inst-2025::sec::line-g::b06 & face-part-ii::b02
  predicate Clause_469_Form8582Required(sc: ScheduleCFacts, p: Policy)
    requires sc.businessMiles >= 0
  {
    var preNet := Clause_Sc_PreLimitationNetProfitOrLoss(sc, p);
    (preNet < 0 && !sc.materiallyParticipates)
      || (preNet > 0 && sc.priorYearUnallowedPalApplied > 0)
  }

  // =========================================================================
  // Declarative Compliance Predicate
  // =========================================================================

  predicate ReturnObeys_ScheduleBC(f: Facts, p: Policy, r: ReturnSnapshot)
    requires ValidFacts(f)
  {
    // Schedule B
    r.sbLine1GrossInterest == Clause_61_a_4_SbLine1GrossInterest(f.sb)
    && r.sbLine2NetInterestBeforeExcl == Clause_Sb_Line2_NetBeforeSavingsBondExcl(f.sb)
    && r.sbLine3SavingsBondExclusion == Clause_Sb_Line3_SavingsBondExclusion(f.sb)
    && r.sbLine4TaxableInterest == Clause_Sb_Line4_TaxableInterest(f.sb)
    && r.form1040Line2aTaxExemptInterest == Clause_103_a_Form1040Line2aTaxExemptInterest(f.sb)
    && r.amtPrivateActivityBondInterest == Clause_57_a_5_AmtPrivateActivityBondInterest(f.sb)
    && r.amtForm6251Required == Clause_57_a_5_AmtForm6251Required(f.sb)
    && r.sbLine5GrossDividends == Clause_61_a_7_SbLine5GrossDividends(f.sb)
    && r.sbLine6OrdinaryDividends == Clause_61_a_7_SbLine6OrdinaryDividends(f.sb)
    && r.sbPartIIIRequired == Clause_Sb_PartIII_Required(f.sb, p)
    && r.sbFilingRequired == Clause_Sb_FilingRequired(f.sb, p)
    && r.fbarRequired == Clause_FBAR_Required(f.sb)
    // Schedule C
    && r.scLine3NetReceipts == Clause_Sc_Line3_NetReceipts(f.sc)
    && r.scLine42CostOfGoodsSold == Clause_Sc_Line42_CostOfGoodsSold(f.sc)
    && r.scLine5GrossProfit == Clause_Sc_Line5_GrossProfit(f.sc)
    && r.scLine7GrossIncome == Clause_61_a_2_ScLine7_GrossIncome(f.sc)
    && r.scLine9CarExpense == Clause_Sc_Line9_CarExpense(f.sc)
    && r.scCarMethodValid == Clause_Sc_Line9_CarMethodValid(f.sc)
    && r.scLine24aTravel == Clause_Sc_Line24a_Travel(f.sc)
    && r.scLine24bDeductibleMeals == Clause_274_n_TotalDeductibleMeals(f.sc, p)
    && r.scLine28TotalExpensesBeforeHome == Clause_Sc_Line28_TotalExpensesBeforeHome(f.sc, p)
    && r.scLine29TentativeProfitOrLoss == Clause_Sc_Line29_TentativeProfitOrLoss(f.sc, p)
    && r.scLine30HomeOfficeExpense == Clause_280A_c_5_Line30HomeOfficeExpense(f.sc, p)
    && r.scPreLimitationNetProfitOrLoss == Clause_Sc_PreLimitationNetProfitOrLoss(f.sc, p)
    && r.scLine31NetProfitOrLoss == Clause_Sc_Line31_NetProfitOrLoss(f.sc, p)
    && r.scBox32Required == Clause_465_Box32Required(f.sc, p)
    && r.scBox32aAllAtRisk == Clause_465_Box32aChecked(f.sc, p)
    && r.scBox32bSomeNotAtRisk == Clause_465_Box32bChecked(f.sc, p)
    && r.scForm6198Required == Clause_465_Box32bChecked(f.sc, p)
    && r.scForm8582Required == Clause_469_Form8582Required(f.sc, p)
  }

  // =========================================================================
  // Typed Violation Check Helpers & Executable Checker
  // =========================================================================

  function CheckEq(
    statute: string,
    clause: string,
    reason: string,
    expected: Dollars,
    actual: Dollars
  ): seq<ClauseViolation>
    ensures |CheckEq(statute, clause, reason, expected, actual)| == 0 <==> actual == expected
  {
    if actual == expected then []
    else [ClauseViolation(statute, clause, reason, expected, actual)]
  }

  function CheckBool(
    statute: string,
    clause: string,
    reason: string,
    expected: bool,
    actual: bool
  ): seq<ClauseViolation>
    ensures |CheckBool(statute, clause, reason, expected, actual)| == 0 <==> actual == expected
  {
    if actual == expected then []
    else [ClauseViolation(statute, clause, reason, if expected then 1 else 0, if actual then 1 else 0)]
  }

  function Check_ScheduleBC(f: Facts, p: Policy, r: ReturnSnapshot): seq<ClauseViolation>
    requires ValidFacts(f)
    ensures |Check_ScheduleBC(f, p, r)| == 0 ==> ReturnObeys_ScheduleBC(f, p, r)
    ensures ReturnObeys_ScheduleBC(f, p, r) ==> |Check_ScheduleBC(f, p, r)| == 0
  {
    CheckEq("IRC § 61(a)(4)", "s61::a / line-1::b01", "Schedule B Line 1 gross taxable interest mismatch",
      Clause_61_a_4_SbLine1GrossInterest(f.sb), r.sbLine1GrossInterest)
    + CheckEq("Sch B Line 2", "line-1::b02", "Schedule B Line 2 net interest before Form 8815 mismatch",
      Clause_Sb_Line2_NetBeforeSavingsBondExcl(f.sb), r.sbLine2NetInterestBeforeExcl)
    + CheckEq("Sch B Line 3", "face-part-i::b01", "Schedule B Line 3 EE/I savings bond exclusion mismatch",
      Clause_Sb_Line3_SavingsBondExclusion(f.sb), r.sbLine3SavingsBondExclusion)
    + CheckEq("IRC § 61(a)(4)", "face-part-i::b01", "Schedule B Line 4 / Form 1040 Line 2b taxable interest mismatch",
      Clause_Sb_Line4_TaxableInterest(f.sb), r.sbLine4TaxableInterest)
    + CheckEq("IRC § 103(a)", "s103::a / line-1::b05", "Form 1040 Line 2a tax-exempt interest mismatch",
      Clause_103_a_Form1040Line2aTaxExemptInterest(f.sb), r.form1040Line2aTaxExemptInterest)
    + CheckEq("IRC § 57(a)(5)", "line-1::b05", "Form 6251 Line 2g private activity bond interest mismatch",
      Clause_57_a_5_AmtPrivateActivityBondInterest(f.sb), r.amtPrivateActivityBondInterest)
    + CheckBool("IRC § 57(a)(5)", "line-1::b05", "AMT Form 6251 Line 2g trigger mismatch",
      Clause_57_a_5_AmtForm6251Required(f.sb), r.amtForm6251Required)
    + CheckEq("IRC § 61(a)(7)", "face-part-ii::b01", "Schedule B Line 5 gross ordinary dividends mismatch",
      Clause_61_a_7_SbLine5GrossDividends(f.sb), r.sbLine5GrossDividends)
    + CheckEq("IRC § 61(a)(7)", "face-part-ii::b01", "Schedule B Line 6 / Form 1040 Line 3b ordinary dividends mismatch",
      Clause_61_a_7_SbLine6OrdinaryDividends(f.sb), r.sbLine6OrdinaryDividends)
    + CheckBool("Sch B Part III", "face-part-iii::b01", "Schedule B Part III requirement mismatch",
      Clause_Sb_PartIII_Required(f.sb, p), r.sbPartIIIRequired)
    + CheckBool("Sch B Filing", "general-instructions::b01", "Schedule B filing requirement mismatch",
      Clause_Sb_FilingRequired(f.sb, p), r.sbFilingRequired)
    + CheckBool("FinCEN 114", "line-7a-question-2::b01", "FBAR filing requirement mismatch",
      Clause_FBAR_Required(f.sb), r.fbarRequired)
    + CheckEq("Sch C Line 3", "face-part-i", "Schedule C Line 3 net receipts mismatch",
      Clause_Sc_Line3_NetReceipts(f.sc), r.scLine3NetReceipts)
    + CheckEq("IRC § 471", "face-part-iii::b01", "Schedule C Line 42 cost of goods sold mismatch",
      Clause_Sc_Line42_CostOfGoodsSold(f.sc), r.scLine42CostOfGoodsSold)
    + CheckEq("Sch C Line 5", "face-part-i", "Schedule C Line 5 gross profit mismatch",
      Clause_Sc_Line5_GrossProfit(f.sc), r.scLine5GrossProfit)
    + CheckEq("IRC § 61(a)(2)", "s61::a / line-6::b01", "Schedule C Line 7 gross income mismatch",
      Clause_61_a_2_ScLine7_GrossIncome(f.sc), r.scLine7GrossIncome)
    + CheckEq("IRC § 162 / Line 9", "line-9::b01", "Schedule C Line 9 car/truck expense mismatch",
      Clause_Sc_Line9_CarExpense(f.sc), r.scLine9CarExpense)
    + CheckBool("Sch C Line 9", "line-9::b01", "Schedule C car expense method eligibility mismatch",
      Clause_Sc_Line9_CarMethodValid(f.sc), r.scCarMethodValid)
    + CheckEq("IRC § 162 / Line 24a", "line-24a::b01", "Schedule C Line 24a travel expense mismatch",
      Clause_Sc_Line24a_Travel(f.sc), r.scLine24aTravel)
    + CheckEq("IRC § 274(a)/(n)", "s274::n-1 / line-24b::b01", "Schedule C Line 24b deductible meals mismatch",
      Clause_274_n_TotalDeductibleMeals(f.sc, p), r.scLine24bDeductibleMeals)
    + CheckEq("Sch C Line 28", "face-part-ii::b01", "Schedule C Line 28 total expenses before home mismatch",
      Clause_Sc_Line28_TotalExpensesBeforeHome(f.sc, p), r.scLine28TotalExpensesBeforeHome)
    + CheckEq("Sch C Line 29", "face-part-ii::b01", "Schedule C Line 29 tentative profit/loss mismatch",
      Clause_Sc_Line29_TentativeProfitOrLoss(f.sc, p), r.scLine29TentativeProfitOrLoss)
    + CheckEq("IRC § 280A(c)(5)", "face-part-ii::b02 / line-1-2::b01", "Schedule C Line 30 home office expense mismatch",
      Clause_280A_c_5_Line30HomeOfficeExpense(f.sc, p), r.scLine30HomeOfficeExpense)
    + CheckEq("Sch C Pre-Lim Net", "face-part-ii::b02", "Schedule C pre-limitation net profit/loss mismatch",
      Clause_Sc_PreLimitationNetProfitOrLoss(f.sc, p), r.scPreLimitationNetProfitOrLoss)
    + CheckEq("Sch C Line 31", "line-31::b01", "Schedule C Line 31 net profit/loss mismatch",
      Clause_Sc_Line31_NetProfitOrLoss(f.sc, p), r.scLine31NetProfitOrLoss)
    + CheckBool("IRC § 465", "face-part-ii::b02", "Schedule C Line 32 at-risk check requirement mismatch",
      Clause_465_Box32Required(f.sc, p), r.scBox32Required)
    + CheckBool("IRC § 465", "face-part-ii::b02", "Schedule C Box 32a all-at-risk mismatch",
      Clause_465_Box32aChecked(f.sc, p), r.scBox32aAllAtRisk)
    + CheckBool("IRC § 465", "face-part-ii::b02", "Schedule C Box 32b some-not-at-risk mismatch",
      Clause_465_Box32bChecked(f.sc, p), r.scBox32bSomeNotAtRisk)
    + CheckBool("IRC § 465 / Form 6198", "face-part-ii::b02", "Form 6198 attachment requirement mismatch",
      Clause_465_Box32bChecked(f.sc, p), r.scForm6198Required)
    + CheckBool("IRC § 469 / Form 8582", "line-g::b06 / line-31::b01", "Form 8582 requirement mismatch",
      Clause_469_Form8582Required(f.sc, p), r.scForm8582Required)
  }

  function Check_ScheduleBC_Default(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    requires ValidFacts(f)
    ensures |Check_ScheduleBC_Default(f, r)| == 0 <==> ReturnObeys_ScheduleBC(f, DEFAULT_POLICY, r)
  {
    Check_ScheduleBC(f, DEFAULT_POLICY, r)
  }

  // =========================================================================
  // Machine-Checked Z3 Theorems & Conflict Divergence / Boundary Lemmas
  // =========================================================================

  // 1. Uniqueness (No Loophole): Two compliant snapshots for the same facts/policy are identical.
  lemma ReturnSnapshotUnique(f: Facts, p: Policy, r1: ReturnSnapshot, r2: ReturnSnapshot)
    requires ValidFacts(f)
    requires ReturnObeys_ScheduleBC(f, p, r1)
    requires ReturnObeys_ScheduleBC(f, p, r2)
    ensures r1 == r2
  {}

  // 2. Non-negativity of Schedule B taxable interest, Line 2a tax-exempt interest, & Line 6 dividends.
  lemma ScheduleBNonNegativeBounds(f: Facts, p: Policy, r: ReturnSnapshot)
    requires ValidFacts(f)
    requires ReturnObeys_ScheduleBC(f, p, r)
    ensures r.sbLine1GrossInterest >= 0
    ensures r.sbLine2NetInterestBeforeExcl >= 0
    ensures r.sbLine3SavingsBondExclusion >= 0
    ensures r.sbLine4TaxableInterest >= 0
    ensures r.form1040Line2aTaxExemptInterest >= 0
    ensures r.amtPrivateActivityBondInterest >= 0
    ensures r.sbLine6OrdinaryDividends >= 0
    ensures r.sbLine4TaxableInterest <= r.sbLine2NetInterestBeforeExcl
    ensures r.sbLine2NetInterestBeforeExcl <= r.sbLine1GrossInterest
    ensures r.sbLine6OrdinaryDividends <= r.sbLine5GrossDividends
  {}

  // 3. § 103(a) Tax-Exempt Exclusion Invariance:
  // Varying qualified § 103(a) state/local bond interest, tax-exempt OID, exempt-interest dividends,
  // or qualified private activity bond interest NEVER changes Form 1040 Line 2b taxable interest.
  lemma TaxExemptExclusionInvariance(
    sb: ScheduleBFacts,
    newStateLocal: Dollars,
    newPremium: Dollars,
    newOid: Dollars,
    newAcqPrem: Dollars,
    newExemptDivs: Dollars,
    newPab: Dollars
  )
    requires ValidScheduleBFacts(sb)
    requires newStateLocal >= 0 && newPremium >= 0 && newOid >= 0
    requires newAcqPrem >= 0 && newExemptDivs >= 0 && newPab >= 0
    ensures var sb' := sb.(
              stateLocalBondInterest := newStateLocal,
              stateLocalBondAmortizedPremium := newPremium,
              taxExemptOid := newOid,
              taxExemptOidAcquisitionPremium := newAcqPrem,
              exemptInterestDividends := newExemptDivs,
              privateActivityBondInterest := newPab
            );
            Clause_Sb_Line4_TaxableInterest(sb') == Clause_Sb_Line4_TaxableInterest(sb)
  {}

  // 4. § 103(b) Exception Inclusion: Non-qualified private activity, arbitrage, & unregistered bonds are taxable.
  lemma Section103bExceptionsIncludedInLine1(sb: ScheduleBFacts)
    requires ValidScheduleBFacts(sb)
    ensures Clause_61_a_4_SbLine1GrossInterest(sb)
              == sb.grossInterest1099
                 + sb.taxExemptBondMarketDiscount
                 + sb.nonQualifiedPrivateActivityInterest
                 + sb.arbitrageBondInterest
                 + sb.unregisteredBondInterest
  {}

  // 5. § 274(n)(1) 50% Meal Cap Bound, Whole-Dollar Exactness & Monotonicity.
  lemma Meal50CapBounds(amount: Dollars)
    requires amount >= 0
    ensures 0 <= Clause_274_n_1_Meal50(amount) <= amount
    ensures 2 * Clause_274_n_1_Meal50(amount) <= amount + 1
    ensures amount % 2 == 0 ==> 2 * Clause_274_n_1_Meal50(amount) == amount
  {
    assert amount * 50 == 50 * amount;
    assert (2 * (amount * 50) + 100) / 200 == (amount + 1) / 2;
  }

  lemma Meal50Monotone(a: Dollars, b: Dollars)
    requires 0 <= a <= b
    ensures Clause_274_n_1_Meal50(a) <= Clause_274_n_1_Meal50(b)
  {
    RoundRatioMonotone(a * MEAL_RATE_GENERAL_PCT, b * MEAL_RATE_GENERAL_PCT, 100);
  }

  // 6. § 274(n)(3) DOT 80% Limit >= § 274(n)(1) 50% Limit and <= 100%.
  lemma DotMeal80Between50And100(amount: Dollars)
    requires amount >= 0
    ensures Clause_274_n_1_Meal50(amount) <= Clause_274_n_3_MealDot80(amount)
    ensures Clause_274_n_3_MealDot80(amount) <= amount
  {
    RoundRatioMonotone(amount * MEAL_RATE_GENERAL_PCT, amount * MEAL_RATE_DOT_PCT, 100);
    RoundRatioMonotone(amount * MEAL_RATE_DOT_PCT, amount * MEAL_RATE_FULL_PCT, 100);
  }

  // 7. § 274(a) Entertainment Disallowance & Non-Qualifying Meal Disallowance Invariance:
  // Entertainment and non-qualifying meal expenses never increase deductible meals or alter Line 31.
  lemma EntertainmentDisallowanceInvariance(
    sc: ScheduleCFacts,
    p: Policy,
    ent1: Dollars,
    ent2: Dollars,
    nq1: Dollars,
    nq2: Dollars
  )
    requires ValidScheduleCFacts(sc)
    requires ent1 >= 0 && ent2 >= 0 && nq1 >= 0 && nq2 >= 0
    ensures var sc1 := sc.(entertainmentExpenses := ent1, mealsNonQualifying := nq1);
            var sc2 := sc.(entertainmentExpenses := ent2, mealsNonQualifying := nq2);
            Clause_274_n_TotalDeductibleMeals(sc1, p) == Clause_274_n_TotalDeductibleMeals(sc2, p)
            && Clause_Sc_Line31_NetProfitOrLoss(sc1, p) == Clause_Sc_Line31_NetProfitOrLoss(sc2, p)
  {}

  // 8. § 274(n)(2)-cont Luxury Water Transportation Bars Vessel 100% Exception.
  lemma LuxuryWaterBarsVesselException(amount: Dollars)
    requires amount >= 0
    ensures Clause_274_n_2_C_VesselMeals(amount, true) == Clause_274_n_1_Meal50(amount)
    ensures Clause_274_n_2_C_VesselMeals(amount, false) == amount
  {}

  // 9. Conflict SCHBC-274N-RESTAURANT-EXPIRED: Divergence witness & boundary lemma.
  lemma Restaurant100PctDivergesAt200()
    ensures Clause_274_n_2_D_RestaurantMeals(200, DEFAULT_POLICY) == 100
    ensures Clause_274_n_2_D_RestaurantMeals(200, DEFAULT_POLICY.(allowRestaurant100PctTy2025 := true)) == 200
    ensures Clause_274_n_2_D_RestaurantMeals(200, DEFAULT_POLICY)
              != Clause_274_n_2_D_RestaurantMeals(200, DEFAULT_POLICY.(allowRestaurant100PctTy2025 := true))
  {}

  lemma RestaurantPoliciesAgreeWhenZero(p1: Policy, p2: Policy)
    ensures Clause_274_n_2_D_RestaurantMeals(0, p1) == Clause_274_n_2_D_RestaurantMeals(0, p2)
  {}

  // 10. Conflict SCHBC-SB-PART-III-OR-VS-SUM: Divergence witness & boundary lemma.
  lemma PartIIIModesDivergeAt1000Each()
    ensures var sb := ScheduleBFacts(
              1000, 0, 0, 0, 0,
              1000, 0,
              0, 0, 0, 0, 0, 0,
              0, 0, 0,
              false, false, false, 0, false, false
            );
            Clause_Sb_PartIII_ThresholdExceeded(sb, EitherOver1500) == false
            && Clause_Sb_PartIII_ThresholdExceeded(sb, CombinedOver1500) == true
  {}

  lemma PartIIIModesAgreeOutsideConflictZone(sb: ScheduleBFacts)
    requires ValidScheduleBFacts(sb)
    requires Clause_Sb_Line4_TaxableInterest(sb) > SCH_B_PART_III_THRESHOLD
             || Clause_61_a_7_SbLine6OrdinaryDividends(sb) > SCH_B_PART_III_THRESHOLD
             || Clause_Sb_Line4_TaxableInterest(sb) + Clause_61_a_7_SbLine6OrdinaryDividends(sb) <= SCH_B_PART_III_THRESHOLD
    ensures Clause_Sb_PartIII_ThresholdExceeded(sb, EitherOver1500)
              == Clause_Sb_PartIII_ThresholdExceeded(sb, CombinedOver1500)
  {}

  // 11. Standard Mileage Rate (TY 2025 70¢/mile): Monotonicity & Fleet Rule.
  lemma StandardMileageMonotone(m1: int, m2: int, parking: Dollars)
    requires 0 <= m1 <= m2
    ensures Clause_Sc_Line9_StandardMileageAmount(m1, parking)
              <= Clause_Sc_Line9_StandardMileageAmount(m2, parking)
  {
    RoundRatioMonotone(m1 * STANDARD_MILEAGE_RATE_CENTS_2025, m2 * STANDARD_MILEAGE_RATE_CENTS_2025, 100);
  }

  lemma FleetOfFiveBarsStandardMileage(sc: ScheduleCFacts)
    requires sc.simultaneousFleetSize >= 5
    ensures !Clause_Sc_Line9_CanUseStandardMileage(sc)
    ensures Clause_Sc_Line9_CanUseActualExpenses(sc)
  {}

  // 12. Simplified Home Office 300 sq ft/month cap & packet Examples 1 & 2 verification.
  lemma SumCappedMonthlySqFtBound(xs: seq<int>)
    ensures 0 <= SumCappedMonthlySqFt(xs) <= |xs| * SIMPLIFIED_HO_MAX_SQFT_PER_MONTH
  {
    if |xs| > 0 {
      SumCappedMonthlySqFtBound(xs[1..]);
    }
  }

  lemma SimplifiedHomeOfficeMax300SqFt(monthlySqFt: seq<int>)
    requires |monthlySqFt| <= MONTHS_PER_YEAR
    ensures 0 <= Clause_Sc_SimplifiedAvgSqFt(monthlySqFt) <= SIMPLIFIED_HO_MAX_SQFT_PER_MONTH
  {
    SumCappedMonthlySqFtBound(monthlySqFt);
  }

  lemma SimplifiedHomeOfficePacketExamples()
    // irs-1040sc-inst-2025::sec::line-2-3::b07 Example 1 (Finley) & Example 2 (Riley)
    ensures Clause_Sc_SimplifiedAvgSqFt([0, 0, 0, 0, 0, 0, 0, 400, 400, 400, 400, 400]) == 125
    ensures Clause_Sc_SimplifiedAvgSqFt([0, 0, 0, 0, 100, 100, 100, 350, 350, 350, 350, 350]) == 150
  {}

  // 13. § 280A(c)(5) Home Office Loss-Creation Bar Theorem.
  lemma HomeOfficeCannotCreateOrIncreaseLoss(sc: ScheduleCFacts, p: Policy)
    requires ValidScheduleCFacts(sc)
    requires sc.homeAllocableCapitalGains == 0
    requires sc.nonHomeBusinessCapitalLosses == 0
    ensures var tentative := Clause_Sc_Line29_TentativeProfitOrLoss(sc, p);
            var ho := Clause_280A_c_5_Line30HomeOfficeExpense(sc, p);
            var net := Clause_Sc_PreLimitationNetProfitOrLoss(sc, p);
            0 <= ho <= Pos(tentative)
            && (tentative >= 0 ==> net >= 0)
            && (tentative <= 0 ==> ho == 0 && net == tentative)
  {
    SumCappedMonthlySqFtBound(sc.simplifiedMonthlySqFt);
  }

  // 14. § 465 At-Risk Box 32 Exclusivity & Loss Trigger.
  lemma Box32MutualExclusion(sc: ScheduleCFacts, p: Policy)
    requires ValidScheduleCFacts(sc)
    ensures !(Clause_465_Box32aChecked(sc, p) && Clause_465_Box32bChecked(sc, p))
    ensures Clause_465_Box32Required(sc, p)
            <==> (Clause_465_Box32aChecked(sc, p) || Clause_465_Box32bChecked(sc, p))
  {}

  // 15. Conflict SCHBC-SC-LINE31-LIMIT-ORDER: Divergence witness & boundary lemma.
  lemma Line31ModesDivergeWithAtRiskCap()
    ensures var sc := ScheduleCFacts(
              10000, 0, 0,
              0, 0, 0, 0, 0, 0,
              15000,
              ActualExpenses, 0, 0, 0, 0, false, false, true, true,
              0, false, 0, false, false,
              0, 0, 0, 0, 0, false, 0, 0,
              NoHomeOffice, 0, [], 5, 0, 0,
              false, true, 3000, 0, 0
            );
            Clause_Sc_Line31_NetProfitOrLoss(sc, DEFAULT_POLICY) == -3000
            && Clause_Sc_Line31_NetProfitOrLoss(sc, DEFAULT_POLICY.(line31LimitMode := Line31RawFace)) == -5000
  {}

  lemma Line31ModesAgreeWithoutLimitations(sc: ScheduleCFacts, p: Policy)
    requires ValidScheduleCFacts(sc)
    requires sc.allInvestmentAtRisk
    requires sc.materiallyParticipates
    requires sc.priorYearUnallowedPalApplied == 0
    ensures Clause_Sc_Line31_NetProfitOrLoss(sc, p.(line31LimitMode := Line31PostAtRiskAndPal))
              == Clause_Sc_Line31_NetProfitOrLoss(sc, p.(line31LimitMode := Line31RawFace))
  {}

  // 16. Conflict record ID uniqueness sanity theorem.
  lemma ConflictRecordIdsUnique()
    ensures var rs := ConflictRecords();
            forall i, j :: 0 <= i < j < |rs| ==> rs[i].id != rs[j].id
  {}

  // =========================================================================
  // Statutory Subdivision Coverage & Citation Traceability
  // =========================================================================

  function ClauseCitations(): seq<TaxCore.ClauseCitation> {
    [
      ClauseCitation("Clause_103_b_TaxableBondExceptions", [IrsSourceIds.USC_s103__b]),
      ClauseCitation("Clause_61_a_4_SbLine1GrossInterest", [IrsSourceIds.USC_s61__a, IrsSourceIds.CORPUS_irs_1040sb_inst_2025__line_1__b01]),
      ClauseCitation("Clause_Sb_Line2_NetBeforeSavingsBondExcl", [IrsSourceIds.CORPUS_irs_1040sb_inst_2025__line_1__b02, IrsSourceIds.CORPUS_irs_1040sb_inst_2025__general_instructions__b01]),
      ClauseCitation("Clause_Sb_Line3_SavingsBondExclusion", [IrsSourceIds.CORPUS_irs_1040sb_face_2025__face_part_i__b01]),
      ClauseCitation("Clause_Sb_Line4_TaxableInterest", [IrsSourceIds.CORPUS_irs_1040sb_face_2025__face_part_i__b01]),
      ClauseCitation("Clause_103_a_Form1040Line2aTaxExemptInterest", [IrsSourceIds.USC_s103__a, IrsSourceIds.CORPUS_irs_1040sb_inst_2025__line_1__b05]),
      ClauseCitation("Clause_57_a_5_AmtPrivateActivityBondInterest", [IrsSourceIds.CORPUS_irs_1040sb_inst_2025__line_1__b05]),
      ClauseCitation("Clause_57_a_5_AmtForm6251Required", [IrsSourceIds.CORPUS_irs_1040sb_inst_2025__line_1__b05]),
      ClauseCitation("Clause_61_a_7_SbLine5GrossDividends", [IrsSourceIds.USC_s61__a, IrsSourceIds.CORPUS_irs_1040sb_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_61_a_7_SbLine6OrdinaryDividends", [IrsSourceIds.USC_s61__a, IrsSourceIds.CORPUS_irs_1040sb_face_2025__face_part_ii__b01, IrsSourceIds.CORPUS_irs_1040sb_inst_2025__general_instructions__b01]),
      ClauseCitation("Clause_Sb_PartIII_ThresholdExceeded", [IrsSourceIds.CORPUS_irs_1040sb_face_2025__face_part_i__b01, IrsSourceIds.CORPUS_irs_1040sb_face_2025__face_part_ii__b01, IrsSourceIds.CORPUS_irs_1040sb_face_2025__face_part_iii__b01]),
      ClauseCitation("Clause_Sb_PartIII_Required", [IrsSourceIds.CORPUS_irs_1040sb_face_2025__face_part_iii__b01]),
      ClauseCitation("Clause_Sb_FilingRequired", [IrsSourceIds.CORPUS_irs_1040sb_inst_2025__general_instructions__b01]),
      ClauseCitation("Clause_FBAR_Required", [IrsSourceIds.CORPUS_irs_1040sb_inst_2025__line_7a_question_2_see_fincen_form_114_and_its__b01]),
      ClauseCitation("Clause_Sc_Line3_NetReceipts", [IrsSourceIds.USC_s61__a]),
      ClauseCitation("Clause_Sc_Line40_TotalInventoryCost", [IrsSourceIds.CORPUS_irs_1040sc_face_2025__face_part_iii__b01]),
      ClauseCitation("Clause_Sc_Line42_CostOfGoodsSold", [IrsSourceIds.CORPUS_irs_1040sc_face_2025__face_part_iii__b01]),
      ClauseCitation("Clause_Sc_Line5_GrossProfit", [IrsSourceIds.USC_s61__a]),
      ClauseCitation("Clause_61_a_2_ScLine7_GrossIncome", [IrsSourceIds.USC_s61__a]),
      ClauseCitation("Clause_Sc_Line9_CanUseStandardMileage", [IrsSourceIds.CORPUS_irs_1040sc_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_Sc_Line9_CanUseActualExpenses", [IrsSourceIds.CORPUS_irs_1040sc_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_Sc_Line9_CarMethodValid", [IrsSourceIds.CORPUS_irs_1040sc_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_Sc_Line9_StandardMileageAmount", [IrsSourceIds.CORPUS_irs_1040sc_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_Sc_Line9_CarExpense", [IrsSourceIds.CORPUS_irs_1040sc_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_Sc_Line24a_Incidentals", [IrsSourceIds.CORPUS_irs_1040sc_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_Sc_Line24a_Travel", [IrsSourceIds.CORPUS_irs_1040sc_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_274_n_1_Meal50", [IrsSourceIds.USC_s274__n_1]),
      ClauseCitation("Clause_274_n_3_MealDot80", [IrsSourceIds.USC_s274__n_3]),
      ClauseCitation("Clause_274_n_2_D_RestaurantMeals", [IrsSourceIds.USC_s274__n_2, IrsSourceIds.USC_s274__n_2_D]),
      ClauseCitation("Clause_274_n_2_C_VesselMeals", [IrsSourceIds.USC_s274__n_2_C, IrsSourceIds.USC_s274__n_2_C_i, IrsSourceIds.USC_s274__n_2_C_ii, IrsSourceIds.USC_s274__n_2_cont]),
      ClauseCitation("Clause_274_a_EntertainmentAllowed", [IrsSourceIds.USC_s274__a]),
      ClauseCitation("Clause_274_n_TotalDeductibleMeals", [IrsSourceIds.USC_s274__n_1, IrsSourceIds.USC_s274__n_2, IrsSourceIds.USC_s274__n_2_A, IrsSourceIds.USC_s274__n_2_B, IrsSourceIds.USC_s274__n_2_C_iii, IrsSourceIds.USC_s274__n_2_C_iv, IrsSourceIds.USC_s274__n_2_C_v, IrsSourceIds.USC_s274__n_3]),
      ClauseCitation("Clause_Sc_Line28_TotalExpensesBeforeHome", [IrsSourceIds.CORPUS_irs_1040sc_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_Sc_Line29_TentativeProfitOrLoss", [IrsSourceIds.CORPUS_irs_1040sc_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_Sc_SimplifiedAvgSqFt", [IrsSourceIds.CORPUS_irs_1040sc_inst_2025__line_2_3__b06]),
      ClauseCitation("Clause_280A_c_5_HomeOfficeIncomeLimit", [IrsSourceIds.USC_s280a__c_5]),
      ClauseCitation("Clause_Sc_TentativeHomeOffice", [IrsSourceIds.CORPUS_irs_1040sc_inst_2025__line_2_3__b06]),
      ClauseCitation("Clause_280A_c_5_Line30HomeOfficeExpense", [IrsSourceIds.CORPUS_irs_1040sc_face_2025__face_part_ii__b02, IrsSourceIds.USC_s280a__c_5]),
      ClauseCitation("Clause_Sc_PreLimitationNetProfitOrLoss", [IrsSourceIds.CORPUS_irs_1040sc_face_2025__face_part_ii__b02]),
      ClauseCitation("Clause_Sc_Line31_NetProfitOrLoss", [IrsSourceIds.CORPUS_irs_1040sc_inst_2025__line_31__b01, IrsSourceIds.CORPUS_irs_1040sc_face_2025__face_part_ii__b02]),
      ClauseCitation("Clause_465_Box32Required", [IrsSourceIds.CORPUS_irs_1040sc_face_2025__face_part_ii__b02]),
      ClauseCitation("Clause_465_Box32aChecked", [IrsSourceIds.CORPUS_irs_1040sc_face_2025__face_part_ii__b02]),
      ClauseCitation("Clause_465_Box32bChecked", [IrsSourceIds.CORPUS_irs_1040sc_face_2025__face_part_ii__b02]),
      ClauseCitation("Clause_469_Form8582Required", [IrsSourceIds.CORPUS_irs_1040sc_face_2025__face_part_ii__b02])
    ]
  }

  function Coverage(): TaxCore.ModuleCoverage {
    ModuleCoverage(
      "IRC_061_103_ScheduleB_C",
      [IrsSourceIds.SEC_USC_s61, IrsSourceIds.SEC_USC_s103, IrsSourceIds.SEC_USC_s274],
      ClauseCitations(),
      [
        OutOfScopeBlock(IrsSourceIds.USC_s61__b, "Cross-reference to part II gross income inclusions (alimony, annuities, prizes) modeled in dedicated modules."),
        OutOfScopeBlock(IrsSourceIds.USC_s103__c, "Technical municipal bond definitions (state/local bond, political subdivision) are supplied upstream via 1099-INT."),
        OutOfScopeBlock(IrsSourceIds.USC_s274__b, "Business gift $25-per-recipient cap is enforced upstream in otherOrdinaryExpenses."),
        OutOfScopeBlock(IrsSourceIds.USC_s274__c, "Foreign business travel allocation rules are computed upstream in travelLodgingAndTransport."),
        OutOfScopeBlock(IrsSourceIds.USC_s274__d, "Contemporaneous substantiation recordkeeping requirements are evidentiary facts outside return arithmetic."),
        OutOfScopeBlock(IrsSourceIds.USC_s274__e, "Introductory heading for specific § 274(e) exceptions to entertainment/meal disallowance."),
        OutOfScopeBlock(IrsSourceIds.USC_s274__e_1, "Employer-operated dining facility food/beverage exception is outside sole-proprietor Schedule C core scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s274__e_2_A, "Entertainment/meal expenses treated as employee W-2 compensation are classified upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s274__e_2_B, "Specified-individual corporate aircraft/entertainment deduction limits apply to C-corps/officers."),
        OutOfScopeBlock(IrsSourceIds.USC_s274__e_3, "Reimbursed employee expense pass-through rules shift the 50% cap to the reimbursing payor."),
        OutOfScopeBlock(IrsSourceIds.USC_s274__e_4, "Company-wide recreational/social expenses for employees are included upstream in mealsException100NonVessel."),
        OutOfScopeBlock(IrsSourceIds.USC_s274__e_5, "Stockholder and director business meeting exceptions apply to corporate governance, not sole proprietorships."),
        OutOfScopeBlock(IrsSourceIds.USC_s274__e_6, "Business league and chamber of commerce meeting exceptions are classified upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s274__e_7, "Promotional items made available to the general public are included upstream in mealsException100NonVessel."),
        OutOfScopeBlock(IrsSourceIds.USC_s274__e_8, "Entertainment/food sold to customers in bona fide transactions is included upstream in COGS or 100% bucket."),
        OutOfScopeBlock(IrsSourceIds.USC_s274__e_9, "Non-employee 1099-includible expenses are included upstream in mealsException100NonVessel."),
        OutOfScopeBlock(IrsSourceIds.USC_s274__e_cont, "Flush coordination sentence for § 274(e) entertainment facility exceptions is classified upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s274__f, "Otherwise-allowable interest, taxes, and casualty losses carve-out is handled in otherOrdinaryExpenses."),
        OutOfScopeBlock(IrsSourceIds.USC_s274__g, "Treatment of disallowed entertainment facilities as non-business assets is outside Schedule C arithmetic."),
        OutOfScopeBlock(IrsSourceIds.USC_s274__h_1, "Foreign convention attendance outside the North American area is an upstream travel eligibility fact."),
        OutOfScopeBlock(IrsSourceIds.USC_s274__h_2, "Cruise ship convention $2,000 cap and reporting rules are specialized travel limits outside core Schedule C."),
        OutOfScopeBlock(IrsSourceIds.USC_s274__h_3, "North American area definition applies only to out-of-scope § 274(h) foreign convention rules."),
        OutOfScopeBlock(IrsSourceIds.USC_s274__h_4, "Employer-side convention travel rule applies only to out-of-scope § 274(h)."),
        OutOfScopeBlock(IrsSourceIds.USC_s274__h_5, "Cruise ship written statement reporting requirements apply only to out-of-scope § 274(h)(2)."),
        OutOfScopeBlock(IrsSourceIds.USC_s274__h_6_A, "Caribbean beneficiary-country convention rules apply only to out-of-scope § 274(h)."),
        OutOfScopeBlock(IrsSourceIds.USC_s274__h_6_B, "Beneficiary country definition applies only to out-of-scope § 274(h)(6)."),
        OutOfScopeBlock(IrsSourceIds.USC_s274__h_6_C_i, "Tax information exchange agreement authority applies only to out-of-scope § 274(h)(6)."),
        OutOfScopeBlock(IrsSourceIds.USC_s274__h_6_C_i_p2, "Exchange agreement termination clause applies only to out-of-scope § 274(h)(6)."),
        OutOfScopeBlock(IrsSourceIds.USC_s274__h_6_C_ii, "Nondisclosure rule for civil tax information applies only to out-of-scope § 274(h)(6)."),
        OutOfScopeBlock(IrsSourceIds.USC_s274__h_6_C_iii, "Qualified confidential information definition applies only to out-of-scope § 274(h)(6)."),
        OutOfScopeBlock(IrsSourceIds.USC_s274__h_6_C_iv, "Civil tax purposes definition applies only to out-of-scope § 274(h)(6)."),
        OutOfScopeBlock(IrsSourceIds.USC_s274__h_6_D, "Coordination of exchange agreements with other provisions applies only to out-of-scope § 274(h)(6)."),
        OutOfScopeBlock(IrsSourceIds.USC_s274__h_6_E, "Federal Register publication requirement applies only to out-of-scope § 274(h)(6)."),
        OutOfScopeBlock(IrsSourceIds.USC_s274__h_7, "Investment-seminar disallowance under § 212 is outside Schedule C trade-or-business scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s274__i, "Qualified nonpersonal use vehicle definition is an upstream substantiation classification."),
        OutOfScopeBlock(IrsSourceIds.USC_s274__j_1, "Employee achievement award deduction disallowance is outside sole-proprietor Schedule C core scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s274__j_2, "Employee achievement award $400/$1,600 dollar limits apply only to out-of-scope § 274(j)."),
        OutOfScopeBlock(IrsSourceIds.USC_s274__j_3, "Introductory heading for § 274(j)(3) achievement award definitions."),
        OutOfScopeBlock(IrsSourceIds.USC_s274__j_3_A, "Employee achievement award definition applies only to out-of-scope § 274(j)."),
        OutOfScopeBlock(IrsSourceIds.USC_s274__j_3_B, "Qualified plan award definition applies only to out-of-scope § 274(j)."),
        OutOfScopeBlock(IrsSourceIds.USC_s274__j_4, "Partnership special rules for employee achievement awards apply only to out-of-scope § 274(j)."),
        OutOfScopeBlock(IrsSourceIds.USC_s274__k, "Lavish/extravagant and taxpayer-presence rules for business meals are upstream factual eligibility filters."),
        OutOfScopeBlock(IrsSourceIds.USC_s274__l, "Employer qualified transportation fringe / commuting disallowance is outside sole-proprietor Schedule C scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s274__m_1, "Luxury water transportation daily per-diem cap is enforced upstream in travelLodgingAndTransport."),
        OutOfScopeBlock(IrsSourceIds.USC_s274__m_2, "Travel as a form of education disallowance is an upstream business-travel eligibility filter."),
        OutOfScopeBlock(IrsSourceIds.USC_s274__m_3, "Travel expenses of spouse or dependent disallowance is an upstream business-travel eligibility filter."),
        OutOfScopeBlock(IrsSourceIds.USC_s274__o, "Employer-convenience de minimis eating facility disallowance applies to employer cafeterias, not sole proprietors."),
        OutOfScopeBlock(IrsSourceIds.USC_s274__p, "General Treasury regulatory delegation with no standalone numeric formula.")
      ]
    )
  }
}
