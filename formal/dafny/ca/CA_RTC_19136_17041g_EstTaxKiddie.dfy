/*
 * California R&TC §§ 19136, 17041(g) — CA Underpayment of Estimated Tax (FTB 5805)
 * and CA Kiddie Tax / Parents' Election (FTB 3800 / FTB 3803), Tax Year 2025.
 *
 * Strictly blind, clause-atomic Dafny 4.11 formalization from:
 *   - formal/dafny/packets/ca/CA_RTC_19136_17041g_EstTaxKiddie.md
 *   - formal/dafny/shared/TaxCore.dfy
 *   - formal/dafny/CONFLICTS.md
 *
 * Every dollar amount uses unbounded exact integers (`Dollars` = `int`) and
 * `RoundRatio` (half-up whole-dollar rounding) — zero floating-point math.
 */

include "../shared/TaxCore.dfy"
include "CaSourceIds.dfy"

module CA_RTC_19136_17041g_EstTaxKiddie {
  import opened TaxCore
  import CaSourceIds

  // =========================================================================
  // 1. Statutory & Official 2025 Form Constants
  // =========================================================================

  // CA R&TC § 19136(e)(2)(B) (referencing § 19136.1) & FTB 5805 General Info:
  // Front-loaded 30% / 40% / 0% / 30% required installment schedule
  // [ca-rtc-2025::sec::s19136::e; ca-5805-inst-2025::sec::general-information::b01;
  //  ca-5805-face-2025::sec::face-part-iii-2::b01;
  //  ca-5805-inst-2025::sec::part-i-figure-your-underpayment::b01]
  const CA_INSTALL_PCT_Q1: int := 30
  const CA_INSTALL_PCT_Q2: int := 40
  const CA_INSTALL_PCT_Q3: int := 0
  const CA_INSTALL_PCT_Q4: int := 30

  // CA R&TC § 19136(a) (incorporating IRC § 6654) & FTB 5805 Face Header / Part II
  // [ca-rtc-2025::sec::s19136::a; ca-5805-face-2025::sec::face-header::b02;
  //  ca-5805-face-2025::sec::face-part-ii::b01]
  const CA_CURRENT_YEAR_PCT: int := 90
  const CA_PRIOR_YEAR_PCT_BASE: int := 100
  const CA_PRIOR_YEAR_PCT_HIGH: int := 110

  // CA R&TC § 19136(c)(2) & FTB 5805 Face Header / Part II Line 4:
  // $500 de minimis safe harbor ($250 MFS/RDP filing separately)
  // [ca-rtc-2025::sec::s19136::c; ca-5805-face-2025::sec::face-header::b01;
  //  ca-5805-face-2025::sec::face-part-ii::b01]
  const CA_DE_MINIMIS_DEFAULT: Dollars := 500
  const CA_DE_MINIMIS_MFS: Dollars := 250

  // FTB 5805 Part II Line 5: 110% prior-year safe harbor AGI threshold (> $150k / > $75k MFS)
  // [ca-5805-face-2025::sec::face-header::b02; ca-5805-face-2025::sec::face-part-ii::b01;
  //  ca-5805-inst-2025::sec::part-ii-computing-the-required-annual-payment::b02]
  const CA_110_AGI_THRESHOLD_DEFAULT: Dollars := 150_000
  const CA_110_AGI_THRESHOLD_MFS: Dollars := 75_000

  // FTB 5805 Face Header / Part II Line 6: NO prior-year safe harbor at >= $1M CA AGI (>= $500k MFS)
  // [ca-5805-face-2025::sec::face-header::b02; ca-5805-face-2025::sec::face-part-ii::b01;
  //  ca-5805-inst-2025::sec::general-information::b01;
  //  ca-5805-inst-2025::sec::part-ii-computing-the-required-annual-payment::b02]
  const CA_NO_PRIOR_YEAR_AGI_DEFAULT: Dollars := 1_000_000
  const CA_NO_PRIOR_YEAR_AGI_MFS: Dollars := 500_000

  // FTB 5805 Part III Line 15: annualized income applicable percentages (27% / 63% / 63% / 90%)
  // [ca-5805-face-2025::sec::face-part-iii-2::b01]
  const CA_ANNUALIZED_PCT_Q1: int := 27
  const CA_ANNUALIZED_PCT_Q2: int := 63
  const CA_ANNUALIZED_PCT_Q3: int := 63
  const CA_ANNUALIZED_PCT_Q4: int := 90

  // FTB 5805 Part III Line 2 & Line 5: individual annualization multipliers (4, 2.4, 1.5, 1)
  // [ca-5805-face-2025::sec::face-part-iii::b03]
  const CA_ANN_MULT_NUM_Q1: int := 40
  const CA_ANN_MULT_NUM_Q2: int := 24
  const CA_ANN_MULT_NUM_Q3: int := 15
  const CA_ANN_MULT_NUM_Q4: int := 10
  const CA_ANN_MULT_DEN: int := 10

  // FTB 5805 Part III Line 6 instructions: TY 2025 annualized itemized deduction thresholds
  // [ca-5805-inst-2025::sec::part-iii-annualized-income-installment-method-schedule::b02]
  const CA_ITEMIZED_LIMIT_MFJ_QSS: Dollars := 504_411
  const CA_ITEMIZED_LIMIT_SINGLE_MFS: Dollars := 252_203
  const CA_ITEMIZED_LIMIT_HOH: Dollars := 378_310

  // FTB 5805 General Info: Behavioral Health Services Act 1% tax over $1,000,000 taxable income
  // [ca-5805-inst-2025::sec::general-information::b02]
  const CA_BEHAVIORAL_HEALTH_THRESHOLD: Dollars := 1_000_000
  const CA_BEHAVIORAL_HEALTH_PCT: int := 1

  // FTB 5805 Part II Short Method factors (Line 11: .05028767; Line 12: .00019)
  // [ca-5805-face-2025::sec::face-part-ii::b02]
  const CA_SHORT_FACTOR_PRINTED_NUM: int := 5_028_767
  const CA_SHORT_FACTOR_PRINTED_DEN: int := 100_000_000
  const CA_EARLY_PAY_PRINTED_NUM: int := 19
  const CA_EARLY_PAY_PRINTED_DEN: int := 100_000

  // Exact period rates & day counts for 2025 computation period
  // [ca-5805-inst-2025::sec::k-penalty-rates::b01;
  //  ca-5805-inst-2025::sec::part-ii-figure-the-penalty::b02;
  //  ca-5805-inst-2025::sec::part-ii-figure-the-penalty-complete-line-10-through-line-13-of-each-column-before-going-to-the-next-column::b01]
  const CA_RATE_PERIOD1_BPS: BasisPoints := 800 // 8% (4/15/25 through 6/30/25)
  const CA_RATE_PERIOD2_BPS: BasisPoints := 700 // 7% (7/1/25 through 4/15/26)
  const CA_DAYS_IN_YEAR: int := 365
  const CA_PERIOD1_DAYS_Q1: int := 76
  const CA_PERIOD2_DAYS_Q1: int := 289
  const CA_PERIOD1_DAYS_Q2: int := 15
  const CA_PERIOD2_DAYS_Q2: int := 289
  const CA_PERIOD2_DAYS_Q3: int := 212
  const CA_PERIOD2_DAYS_Q4: int := 90
  // Weighted annual numerator over 3,650,000:
  //   30*(76*8 + 289*7) + 40*(15*8 + 289*7) + 0 + 30*(90*7) = 183,550
  const CA_SHORT_FACTOR_EXACT_NUM: int := 183_550
  const CA_SHORT_FACTOR_EXACT_DEN: int := 3_650_000
  const CA_EARLY_PAY_EXACT_NUM: int := 7
  const CA_EARLY_PAY_EXACT_DEN: int := 36_500

  // CA R&TC § 17041(g) & FTB Form 3803 (TY 2025) constants
  // [ca-rtc-2025::sec::s17041::g; ca-3803-face-2025::sec::face-part-i::b01;
  //  ca-3803-face-2025::sec::face-part-ii::b01; ca-3803-inst-2025::sec::a-purpose::b01]
  const CA_KIDDIE_UNEARNED_BASE_2025: Dollars := 2_700
  const CA_KIDDIE_EXEMPT_2025: Dollars := 1_350
  const CA_KIDDIE_1PCT_BAND_2025: Dollars := 1_350
  const CA_3803_GROSS_INCOME_CAP_2025: Dollars := 13_500
  const CA_3803_TAX_RATE_PCT: int := 1
  const FEDERAL_8814_TAX_RATE_PCT: int := 10
  const CA_3803_MAX_LINE9_TAX_PRINTED: Dollars := 14
  const CA_3803_MAX_LINE9_TAX_FLOOR: Dollars := 13

  // =========================================================================
  // 2. Genuine Conflicts, Ambiguities & Policy Selection
  // =========================================================================

  // Conflict 1: Literal R&TC § 19136(c)(2) omits § 17062 (AMT) in its current-year
  // clause while including § 17062 in its prior-year clause. FTB 5805 Part II Line 1
  // includes AMT, Behavioral Health Tax, and IRC § 453A interest for both years.
  datatype DeMinimisAmtPolicy =
    | IncludeAmtInCurrentYear
    | ExcludeAmtFromCurrentYear

  // Conflict 2: FTB 5805 Line 11 prints truncated 8-decimal factor .05028767 vs
  // the exact rate-weighted ratio 183,550 / 3,650,000 (= .0502876712328...).
  datatype ShortFactorPolicy =
    | PrintedFormFactor05028767
    | ExactRateRatio183550Over3650000

  // Conflict 3: FTB 5805 Line 12 prints .00019 vs exact daily 7% rate 7/36500 (= .00019178...).
  datatype EarlyPayFactorPolicy =
    | PrintedDailyFactor00019
    | ExactDaily7Pct

  // Conflict 4: CA R&TC § 17041(g)(2) yields 1% * $1,350 = $13.50 at the top of the
  // FTB 3803 Line 9 band; printed FTB 3803 Line 9 says $14.00 (half-up rounding) vs $13 (floor).
  datatype Ftb3803CapPolicy =
    | PrintedCap14
    | FloorCap13

  const ACTIVE_DEMINIMIS_AMT_RULE: RuleChoice<DeMinimisAmtPolicy> := RuleChoice(
    "CA5805-DEMINIMIS-19136C",
    IncludeAmtInCurrentYear,
    ExcludeAmtFromCurrentYear,
    CaSourceIds.CORPUS_ca_5805_face_2025__face_part_ii__b01 + "; " + CaSourceIds.CORPUS_ca_5805_inst_2025__part_ii_computing_the_required_annual_payment__b01 + "; " + CaSourceIds.CORPUS_ca_5805_inst_2025__general_information__b02,
    CaSourceIds.CA_RTC_s19136__c,
    "Literal R&TC § 19136(c)(2) cites §§ 17041/17048 + § 17062 for prior year but omits § 17062 in the current-year clause; § 19136(d) and FTB 5805 Part II Line 1 include AMT (§ 17062), Behavioral Health Tax, and § 453A interest for both years (pending CPA review)."
  )

  const ACTIVE_SHORT_FACTOR_RULE: RuleChoice<ShortFactorPolicy> := RuleChoice(
    "CA5805-SHORT-FACTOR-2025",
    PrintedFormFactor05028767,
    ExactRateRatio183550Over3650000,
    CaSourceIds.CORPUS_ca_5805_face_2025__face_part_ii__b02,
    CaSourceIds.CORPUS_ca_5805_inst_2025__k_penalty_rates__b01 + "; " + CaSourceIds.CORPUS_ca_5805_inst_2025__part_ii_figure_the_penalty__b02,
    "form_mechanics: FTB 5805 Part II Line 11 instructs multiplying Line 10 by the 8-decimal printed factor .05028767, which truncates the exact 30/40/0/30 rate-weighted ratio 183,550/3,650,000 (.05028767123...)."
  )

  const ACTIVE_EARLY_PAY_FACTOR_RULE: RuleChoice<EarlyPayFactorPolicy> := RuleChoice(
    "CA5805-EARLY-PAY-FACTOR-2025",
    PrintedDailyFactor00019,
    ExactDaily7Pct,
    CaSourceIds.CORPUS_ca_5805_face_2025__face_part_ii__b02,
    CaSourceIds.CORPUS_ca_5805_inst_2025__k_penalty_rates__b01,
    "form_mechanics: FTB 5805 Part II Line 12 instructs multiplying by .00019 per day paid before 4/15/26, truncating the exact 7%/365 daily rate (7/36,500 = .00019178...)."
  )

  const ACTIVE_3803_CAP_RULE: RuleChoice<Ftb3803CapPolicy> := RuleChoice(
    "CA3803-MAX-TAX-ROUNDING",
    PrintedCap14,
    FloorCap13,
    CaSourceIds.CORPUS_ca_3803_face_2025__face_part_ii__b01,
    CaSourceIds.CA_RTC_s17041__g,
    "delegated_table / form_mechanics: 1% * $1,350 = $13.50; FTB 3803 Part II Line 9 prints $14.00, matching whole-dollar half-up rounding RoundRatio(1350, 100) == 14 rather than floor truncation ($13)."
  )

  const GROUP_RETURN_NONRESIDENT_OVERRIDE: RuleOverride := RuleOverride(
    "CA19136J-EFFDATE-2026",
    CaSourceIds.CA_RTC_s19136__f,
    CaSourceIds.CA_RTC_s19136__j,
    "Taxable years beginning on or after January 1, 2026 (NOT applicable to TY 2025)",
    "effective_date: § 19136(f) subjects all nonresident individuals to § 19136 in TY 2025; the § 18537 group-return nonresident exemption in § 19136(j) takes effect only for TY 2026+."
  )

  datatype Policy = Policy(
    deMinimisAmt: DeMinimisAmtPolicy,
    shortFactor: ShortFactorPolicy,
    earlyPayFactor: EarlyPayFactorPolicy,
    ftb3803Cap: Ftb3803CapPolicy
  )

  const DEFAULT_POLICY: Policy := Policy(
    ACTIVE_DEMINIMIS_AMT_RULE.chosen,
    ACTIVE_SHORT_FACTOR_RULE.chosen,
    ACTIVE_EARLY_PAY_FACTOR_RULE.chosen,
    ACTIVE_3803_CAP_RULE.chosen
  )

  function ConflictRecords(): seq<RuleConflictRecord> {
    [
      RuleConflictRecord(
        ACTIVE_DEMINIMIS_AMT_RULE.id,
        "CA_RTC_19136_17041g_EstTaxKiddie",
        "partial_conflict",
        "IncludeAmtInCurrentYear",
        "ExcludeAmtFromCurrentYear",
        ACTIVE_DEMINIMIS_AMT_RULE.chosenSource,
        ACTIVE_DEMINIMIS_AMT_RULE.rejectedSource,
        "Current-year de minimis check when AMT/BHT/453A > 0 and regular net tax < $500/$250",
        ACTIVE_DEMINIMIS_AMT_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_SHORT_FACTOR_RULE.id,
        "CA_RTC_19136_17041g_EstTaxKiddie",
        "choice",
        "PrintedFormFactor05028767",
        "ExactRateRatio183550Over3650000",
        ACTIVE_SHORT_FACTOR_RULE.chosenSource,
        ACTIVE_SHORT_FACTOR_RULE.rejectedSource,
        "FTB 5805 Short Method Line 11 on very large underpayments (>= $406M)",
        ACTIVE_SHORT_FACTOR_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_EARLY_PAY_FACTOR_RULE.id,
        "CA_RTC_19136_17041g_EstTaxKiddie",
        "choice",
        "PrintedDailyFactor00019",
        "ExactDaily7Pct",
        ACTIVE_EARLY_PAY_FACTOR_RULE.chosenSource,
        ACTIVE_EARLY_PAY_FACTOR_RULE.rejectedSource,
        "FTB 5805 Short Method Line 12 when underpayment is paid before 4/15/26",
        ACTIVE_EARLY_PAY_FACTOR_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_3803_CAP_RULE.id,
        "CA_RTC_19136_17041g_EstTaxKiddie",
        "delegated_table",
        "PrintedCap14",
        "FloorCap13",
        ACTIVE_3803_CAP_RULE.chosenSource,
        ACTIVE_3803_CAP_RULE.rejectedSource,
        "FTB 3803 Part II Line 9 when Line 8 >= $1,350 (i.e., Line 4 >= $2,700)",
        ACTIVE_3803_CAP_RULE.reason
      ),
      RuleConflictRecord(
        GROUP_RETURN_NONRESIDENT_OVERRIDE.id,
        "CA_RTC_19136_17041g_EstTaxKiddie",
        "effective_date",
        "ApplyToNonresidentsTY2025",
        "ExemptGroupReturnNonresidents",
        GROUP_RETURN_NONRESIDENT_OVERRIDE.baseSource,
        GROUP_RETURN_NONRESIDENT_OVERRIDE.overrideSource,
        GROUP_RETURN_NONRESIDENT_OVERRIDE.whenDesc,
        GROUP_RETURN_NONRESIDENT_OVERRIDE.reason
      )
    ]
  }

  // =========================================================================
  // 3. Input Facts & Return Snapshot Types
  // =========================================================================

  datatype Ftb3803ChildFacts = Ftb3803ChildFacts(
    under19OrStudentUnder24: bool,
    requiredToFile: bool,
    filesJointReturn: bool,
    onlyInterestDividendsAndCapGainDist: bool,
    madeEstimatedTaxPayments: bool,
    appliedPriorOverpayment: bool,
    hadStateWithholding: bool,
    parentQualifiesToElect: bool,
    electionMade: bool,
    taxableInterest: Dollars,           // Line 1a
    taxExemptInterest: Dollars,         // Line 1b (excluded from Line 4)
    ordinaryDividends: Dollars,         // Line 2
    capitalGainDistributions: Dollars,  // Line 3
    filedFederal8814: bool,
    federal8814Line6: Dollars
  )

  datatype Ftb3800Facts = Ftb3800Facts(
    applicable: bool,
    unearnedIncome: Dollars,
    parentMarginalTaxOnNetUnearned: Dollars,
    childOwnRateTaxOnNetUnearned: Dollars
  )

  datatype Ftb5805Facts = Ftb5805Facts(
    filingStatus: FilingStatus,
    isNonresident: bool,
    isGroupReturnNonresident: bool,
    isFarmerOrFisherman: bool,
    farmerPaidInFullByMarch1: bool,
    lawChapteredWaiverAmount: Dollars,
    credit17052ReductionWaiverAmount: Dollars,
    currentYearCaAgi: Dollars,
    priorYearCaAgi: Dollars,
    currentYearRegularTaxAfterCredits: Dollars,
    currentYearAmtAndBhtTax: Dollars,
    currentYearWithholding: Dollars,
    priorYearFull12Months: bool,
    priorYearFiled: bool,
    priorYearTaxAfterCredits: Dollars,
    priorYearWithholding: Dollars,
    totalEstimatedPayments: Dollars,
    usesUnevenWithholding: bool,
    actualWithholdingQ1: Dollars,
    actualWithholdingQ2: Dollars,
    actualWithholdingQ3: Dollars,
    actualWithholdingQ4: Dollars,
    usesAnnualizedMethod: bool,
    annualizedInstallmentQ1: Dollars,
    annualizedInstallmentQ2: Dollars,
    annualizedInstallmentQ3: Dollars,
    annualizedInstallmentQ4: Dollars,
    usesShortMethod: bool,
    shortMethodPaidBeforeApril15Days: int,
    regularMethodPenaltyOverride: Dollars,
    requestedWaiverAmount: Dollars
  )

  datatype Facts = Facts(
    estTax: Ftb5805Facts,
    kiddie3800: Ftb3800Facts,
    children3803: seq<Ftb3803ChildFacts>
  )

  datatype Ftb3803ChildSnapshot = Ftb3803ChildSnapshot(
    eligible: bool,
    line4Total: Dollars,
    line6ParentIncome: Dollars,
    line8TaxableBand: Dollars,
    line9Tax: Dollars,
    schCaNetAdjustment: Dollars // positive = Col C addition; negative = Col B subtraction
  )

  datatype ReturnSnapshot = ReturnSnapshot(
    exemptFromPenalty: bool,
    requiredAnnualPayment: Dollars,
    usedPriorYearSafeHarbor: bool,
    requiredInstallmentQ1: Dollars,
    requiredInstallmentQ2: Dollars,
    requiredInstallmentQ3: Dollars,
    requiredInstallmentQ4: Dollars,
    withholdingQ1: Dollars,
    withholdingQ2: Dollars,
    withholdingQ3: Dollars,
    withholdingQ4: Dollars,
    shortMethodUnderpayment: Dollars,
    shortMethodGrossPenalty: Dollars,
    shortMethodEarlyCredit: Dollars,
    underpaymentPenalty: Dollars,
    ftb3800NetUnearnedIncome: Dollars,
    ftb3800KiddieTax: Dollars,
    child3803Snapshots: seq<Ftb3803ChildSnapshot>,
    total3803Line6ParentIncome: Dollars,
    total3803Line9Tax: Dollars
  )

  predicate ValidChildFacts(c: Ftb3803ChildFacts) {
    c.taxableInterest >= 0 &&
    c.taxExemptInterest >= 0 &&
    c.ordinaryDividends >= 0 &&
    c.capitalGainDistributions >= 0 &&
    c.federal8814Line6 >= 0
  }

  predicate ValidFtb5805Facts(f: Ftb5805Facts) {
    f.lawChapteredWaiverAmount >= 0 &&
    f.credit17052ReductionWaiverAmount >= 0 &&
    f.currentYearRegularTaxAfterCredits >= 0 &&
    f.currentYearAmtAndBhtTax >= 0 &&
    f.currentYearWithholding >= 0 &&
    f.priorYearTaxAfterCredits >= 0 &&
    f.priorYearWithholding >= 0 &&
    f.totalEstimatedPayments >= 0 &&
    f.actualWithholdingQ1 >= 0 &&
    f.actualWithholdingQ2 >= 0 &&
    f.actualWithholdingQ3 >= 0 &&
    f.actualWithholdingQ4 >= 0 &&
    f.annualizedInstallmentQ1 >= 0 &&
    f.annualizedInstallmentQ2 >= 0 &&
    f.annualizedInstallmentQ3 >= 0 &&
    f.annualizedInstallmentQ4 >= 0 &&
    f.shortMethodPaidBeforeApril15Days >= 0 &&
    f.regularMethodPenaltyOverride >= 0 &&
    f.requestedWaiverAmount >= 0
  }

  predicate ValidFacts(f: Facts) {
    ValidFtb5805Facts(f.estTax) &&
    f.kiddie3800.unearnedIncome >= 0 &&
    f.kiddie3800.parentMarginalTaxOnNetUnearned >= 0 &&
    f.kiddie3800.childOwnRateTaxOnNetUnearned >= 0 &&
    (forall i :: 0 <= i < |f.children3803| ==> ValidChildFacts(f.children3803[i]))
  }

  // =========================================================================
  // 4. Clause-Atomic FTB 5805 (CA R&TC § 19136) Definitions
  // =========================================================================

  // [ca-rtc-2025::sec::s19136::c]
  function Clause_19136c_DeMinimisThreshold(status: FilingStatus): Dollars {
    if status == MFS then CA_DE_MINIMIS_MFS else CA_DE_MINIMIS_DEFAULT
  }

  // [ca-5805-inst-2025::sec::part-ii-computing-the-required-annual-payment::b02]
  function Clause_5805_Line5_AgiThreshold(status: FilingStatus): Dollars {
    if status == MFS then CA_110_AGI_THRESHOLD_MFS else CA_110_AGI_THRESHOLD_DEFAULT
  }

  // [ca-5805-face-2025::sec::face-header::b02; ca-5805-face-2025::sec::face-part-ii::b01]
  function Clause_5805_HighEarnerAgiThreshold(status: FilingStatus): Dollars {
    if status == MFS then CA_NO_PRIOR_YEAR_AGI_MFS else CA_NO_PRIOR_YEAR_AGI_DEFAULT
  }

  // [ca-5805-face-2025::sec::face-header::b02; ca-5805-inst-2025::sec::general-information::b01]
  predicate Clause_5805_IsHighEarnerNoPriorYear(f: Ftb5805Facts) {
    f.currentYearCaAgi >= Clause_5805_HighEarnerAgiThreshold(f.filingStatus)
  }

  // [ca-rtc-2025::sec::s19136::d; ca-5805-inst-2025::sec::part-ii-computing-the-required-annual-payment::b01]
  function Clause_5805_Line1_CurrentYearTax(f: Ftb5805Facts): Dollars {
    Pos(f.currentYearRegularTaxAfterCredits) + Pos(f.currentYearAmtAndBhtTax)
  }

  // [ca-rtc-2025::sec::s19136::c] (see Conflict 1: ACTIVE_DEMINIMIS_AMT_RULE)
  function Clause_19136c_CurrentYearNetTaxForDeMinimis(f: Ftb5805Facts, pol: Policy): Dollars {
    var baseTax :=
      if pol.deMinimisAmt == IncludeAmtInCurrentYear
      then Clause_5805_Line1_CurrentYearTax(f)
      else Pos(f.currentYearRegularTaxAfterCredits);
    baseTax - f.currentYearWithholding
  }

  // [ca-rtc-2025::sec::s19136::c; ca-5805-face-2025::sec::face-header::b01]
  function Clause_19136c_PriorYearNetTaxForDeMinimis(f: Ftb5805Facts): Dollars {
    Pos(f.priorYearTaxAfterCredits) - f.priorYearWithholding
  }

  // [ca-rtc-2025::sec::s19136::c; ca-5805-face-2025::sec::face-header::b01; ca-5805-face-2025::sec::face-part-ii::b01]
  predicate Clause_19136c_MeetsDeMinimisSafeHarbor(f: Ftb5805Facts, pol: Policy) {
    var thresh := Clause_19136c_DeMinimisThreshold(f.filingStatus);
    Clause_19136c_CurrentYearNetTaxForDeMinimis(f, pol) < thresh ||
    (f.priorYearFull12Months && Clause_19136c_PriorYearNetTaxForDeMinimis(f) < thresh)
  }

  // [ca-5805-face-2025::sec::face-header::b01]
  predicate Clause_5805_ZeroPriorYearTaxException(f: Ftb5805Facts) {
    f.priorYearFull12Months && f.priorYearTaxAfterCredits == 0
  }

  // [ca-5805-inst-2025::sec::g-farmers-and-fishermen::b01]
  predicate Clause_5805_FarmerFishermanMarch1Exception(f: Ftb5805Facts) {
    f.isFarmerOrFisherman && f.farmerPaidInFullByMarch1
  }

  // [ca-rtc-2025::sec::s19136::f; ca-rtc-2025::sec::s19136::j]
  // TY 2025: § 19136(j) is NOT effective until TY 2026+, so group-return nonresidents are NOT exempt.
  predicate Clause_19136j_GroupReturnExemptTY2025(f: Ftb5805Facts) {
    false
  }

  // [ca-rtc-2025::sec::s19136::c; ca-5805-face-2025::sec::face-header::b01;
  //  ca-5805-inst-2025::sec::g-farmers-and-fishermen::b01]
  predicate Clause_5805_IsExemptFromPenalty(f: Ftb5805Facts, pol: Policy) {
    Clause_19136c_MeetsDeMinimisSafeHarbor(f, pol) ||
    Clause_5805_ZeroPriorYearTaxException(f) ||
    Clause_5805_FarmerFishermanMarch1Exception(f) ||
    Clause_19136j_GroupReturnExemptTY2025(f)
  }

  // [ca-5805-face-2025::sec::face-part-ii::b01] Line 2 = 90% of current-year tax
  function Clause_5805_Line2_NinetyPctCurrent(f: Ftb5805Facts): Dollars {
    RoundRatio(Clause_5805_Line1_CurrentYearTax(f) * CA_CURRENT_YEAR_PCT, 100)
  }

  // [ca-5805-face-2025::sec::face-part-ii::b01;
  //  ca-5805-inst-2025::sec::part-ii-computing-the-required-annual-payment::b02]
  function Clause_5805_PriorYearPct(f: Ftb5805Facts): int {
    if f.priorYearCaAgi > Clause_5805_Line5_AgiThreshold(f.filingStatus)
    then CA_PRIOR_YEAR_PCT_HIGH
    else CA_PRIOR_YEAR_PCT_BASE
  }

  // [ca-5805-face-2025::sec::face-part-ii::b01;
  //  ca-5805-inst-2025::sec::part-ii-computing-the-required-annual-payment::b02]
  function Clause_5805_Line5_PriorYearSafeHarbor(f: Ftb5805Facts): Dollars {
    if Clause_5805_IsHighEarnerNoPriorYear(f) || !f.priorYearFiled || !f.priorYearFull12Months
    then Clause_5805_Line2_NinetyPctCurrent(f)
    else RoundRatio(Pos(f.priorYearTaxAfterCredits) * Clause_5805_PriorYearPct(f), 100)
  }

  // [ca-5805-face-2025::sec::face-part-ii::b01] Line 6 = Required Annual Payment
  function Clause_5805_Line6_RequiredAnnualPayment(f: Ftb5805Facts): Dollars {
    var line2 := Clause_5805_Line2_NinetyPctCurrent(f);
    var line5 := Clause_5805_Line5_PriorYearSafeHarbor(f);
    if Clause_5805_IsHighEarnerNoPriorYear(f) || !f.priorYearFiled || !f.priorYearFull12Months
    then line2
    else Min(line2, line5)
  }

  // True iff the taxpayer's Required Annual Payment strictly relies on the prior-year safe harbor
  predicate Clause_5805_UsedPriorYearSafeHarbor(f: Ftb5805Facts, pol: Policy) {
    !Clause_5805_IsExemptFromPenalty(f, pol) &&
    !Clause_5805_IsHighEarnerNoPriorYear(f) &&
    f.priorYearFiled &&
    f.priorYearFull12Months &&
    Clause_5805_Line5_PriorYearSafeHarbor(f) < Clause_5805_Line2_NinetyPctCurrent(f)
  }

  // [ca-rtc-2025::sec::s19136::e; ca-5805-inst-2025::sec::general-information::b01;
  //  ca-5805-inst-2025::sec::part-i-figure-your-underpayment::b01]
  function Clause_5805_RegularInstallmentPct(quarter: int): int
    requires 1 <= quarter <= 4
  {
    match quarter
    case 1 => CA_INSTALL_PCT_Q1
    case 2 => CA_INSTALL_PCT_Q2
    case 3 => CA_INSTALL_PCT_Q3
    case 4 => CA_INSTALL_PCT_Q4
  }

  // [ca-5805-face-2025::sec::face-part-iii-2::b01] Line 19 / Worksheet II Line 1
  function Clause_5805_WksII_Line1_RequiredInstallment(f: Ftb5805Facts, pol: Policy, quarter: int): Dollars
    requires 1 <= quarter <= 4
  {
    if Clause_5805_IsExemptFromPenalty(f, pol) then 0
    else if f.usesAnnualizedMethod then
      match quarter
      case 1 => Pos(f.annualizedInstallmentQ1)
      case 2 => Pos(f.annualizedInstallmentQ2)
      case 3 => Pos(f.annualizedInstallmentQ3)
      case 4 => Pos(f.annualizedInstallmentQ4)
    else
      RoundRatio(Clause_5805_Line6_RequiredAnnualPayment(f) * Clause_5805_RegularInstallmentPct(quarter), 100)
  }

  // [ca-rtc-2025::sec::s19136::e; ca-5805-face-2025::sec::face-part-i::b01;
  //  ca-5805-inst-2025::sec::part-i-figure-your-underpayment::b01]
  // Default withholding allocation uses 30% / 40% / 0% / 30% (NOT federal 25/25/25/25!).
  function Clause_5805_WksII_Line2_WithholdingAllocated(f: Ftb5805Facts, quarter: int): Dollars
    requires 1 <= quarter <= 4
  {
    if f.usesUnevenWithholding then
      match quarter
      case 1 => Pos(f.actualWithholdingQ1)
      case 2 => Pos(f.actualWithholdingQ2)
      case 3 => Pos(f.actualWithholdingQ3)
      case 4 => Pos(f.actualWithholdingQ4)
    else
      RoundRatio(Pos(f.currentYearWithholding) * Clause_5805_RegularInstallmentPct(quarter), 100)
  }

  // [ca-5805-face-2025::sec::face-part-iii-2::b01] Part III Line 15 applicable percentages
  function Clause_5805_PartIII_Line15_Pct(quarter: int): int
    requires 1 <= quarter <= 4
  {
    match quarter
    case 1 => CA_ANNUALIZED_PCT_Q1
    case 2 => CA_ANNUALIZED_PCT_Q2
    case 3 => CA_ANNUALIZED_PCT_Q3
    case 4 => CA_ANNUALIZED_PCT_Q4
  }

  // [ca-5805-face-2025::sec::face-part-iii::b03] Part III Line 2 / Line 5 annualization numerator (over 10)
  function Clause_5805_PartIII_AnnMultNum(quarter: int): int
    requires 1 <= quarter <= 4
  {
    match quarter
    case 1 => CA_ANN_MULT_NUM_Q1
    case 2 => CA_ANN_MULT_NUM_Q2
    case 3 => CA_ANN_MULT_NUM_Q3
    case 4 => CA_ANN_MULT_NUM_Q4
  }

  // [ca-5805-inst-2025::sec::part-iii-annualized-income-installment-method-schedule::b02]
  function Clause_5805_PartIII_ItemizedLimitThreshold(status: FilingStatus): Dollars {
    match status
    case MFJ => CA_ITEMIZED_LIMIT_MFJ_QSS
    case QSS => CA_ITEMIZED_LIMIT_MFJ_QSS
    case Single => CA_ITEMIZED_LIMIT_SINGLE_MFS
    case MFS => CA_ITEMIZED_LIMIT_SINGLE_MFS
    case HOH => CA_ITEMIZED_LIMIT_HOH
  }

  // [ca-5805-inst-2025::sec::part-ii-figure-the-penalty-complete-line-10-through-line-13-of-each-column-before-going-to-the-next-column::b01]
  function Clause_5805_WksII_Line11_Period1Penalty(underpayment: Dollars, daysInPeriod1: int): Dollars
    requires underpayment >= 0 && daysInPeriod1 >= 0
  {
    RoundRatio(underpayment * daysInPeriod1 * CA_RATE_PERIOD1_BPS, CA_DAYS_IN_YEAR * 10_000)
  }

  // [ca-5805-inst-2025::sec::part-ii-figure-the-penalty-complete-line-10-through-line-13-of-each-column-before-going-to-the-next-column::b01]
  function Clause_5805_WksII_Line13_Period2Penalty(underpayment: Dollars, daysInPeriod2: int): Dollars
    requires underpayment >= 0 && daysInPeriod2 >= 0
  {
    RoundRatio(underpayment * daysInPeriod2 * CA_RATE_PERIOD2_BPS, CA_DAYS_IN_YEAR * 10_000)
  }

  // [ca-5805-face-2025::sec::face-part-ii::b02] Short Method Line 10
  function Clause_5805_Line10_ShortUnderpayment(f: Ftb5805Facts, pol: Policy): Dollars {
    if Clause_5805_IsExemptFromPenalty(f, pol) || !f.usesShortMethod then 0
    else Pos(Clause_5805_Line6_RequiredAnnualPayment(f) - (Pos(f.currentYearWithholding) + Pos(f.totalEstimatedPayments)))
  }

  // [ca-5805-face-2025::sec::face-part-ii::b02] Short Method Line 11 (see Conflict 2)
  function Clause_5805_Line11_ShortGrossPenalty(underpayment: Dollars, pol: Policy): Dollars
    requires underpayment >= 0
  {
    if pol.shortFactor == PrintedFormFactor05028767
    then RoundRatio(underpayment * CA_SHORT_FACTOR_PRINTED_NUM, CA_SHORT_FACTOR_PRINTED_DEN)
    else RoundRatio(underpayment * CA_SHORT_FACTOR_EXACT_NUM, CA_SHORT_FACTOR_EXACT_DEN)
  }

  // [ca-5805-face-2025::sec::face-part-ii::b02] Short Method Line 12 (see Conflict 3)
  function Clause_5805_Line12_ShortEarlyCredit(underpayment: Dollars, daysBeforeApril15: int, pol: Policy): Dollars
    requires underpayment >= 0
  {
    if daysBeforeApril15 <= 0 || underpayment == 0 then 0
    else if pol.earlyPayFactor == PrintedDailyFactor00019
    then RoundRatio(underpayment * daysBeforeApril15 * CA_EARLY_PAY_PRINTED_NUM, CA_EARLY_PAY_PRINTED_DEN)
    else RoundRatio(underpayment * daysBeforeApril15 * CA_EARLY_PAY_EXACT_NUM, CA_EARLY_PAY_EXACT_DEN)
  }

  // [ca-rtc-2025::sec::s19136::g; ca-5805-inst-2025::sec::c-waiver-of-the-penalty::b02]
  function Clause_19136g_TotalWaiver(f: Ftb5805Facts): Dollars {
    Pos(f.lawChapteredWaiverAmount) +
    Pos(f.credit17052ReductionWaiverAmount) +
    Pos(f.requestedWaiverAmount)
  }

  // [ca-5805-face-2025::sec::face-part-ii::b02; ca-rtc-2025::sec::s19136::g]
  function Clause_5805_Line13_Penalty(f: Ftb5805Facts, pol: Policy): Dollars {
    if Clause_5805_IsExemptFromPenalty(f, pol) then 0
    else
      var preWaiver :=
        if f.usesShortMethod then
          var u := Clause_5805_Line10_ShortUnderpayment(f, pol);
          if u == 0 then 0
          else Pos(Clause_5805_Line11_ShortGrossPenalty(u, pol) -
                   Clause_5805_Line12_ShortEarlyCredit(u, f.shortMethodPaidBeforeApril15Days, pol))
        else
          Pos(f.regularMethodPenaltyOverride);
      Pos(preWaiver - Clause_19136g_TotalWaiver(f))
  }

  // =========================================================================
  // 5. Clause-Atomic FTB 3800 & FTB 3803 (CA R&TC § 17041(g)) Definitions
  // =========================================================================

  // [ca-rtc-2025::sec::s17041::g; ca-3803-face-2025::sec::face-part-i::b01]
  // Note: FTB 3800 form face is not in the packet; CA conforms to IRC § 1(g) with
  // TY 2025 unearned-income base $2,700 (= 2 * $1,350 from FTB 3803 Lines 5 & 7).
  function Clause_3800_NetUnearnedIncome(k: Ftb3800Facts): Dollars {
    if !k.applicable then 0
    else Pos(Pos(k.unearnedIncome) - CA_KIDDIE_UNEARNED_BASE_2025)
  }

  // [ca-rtc-2025::sec::s17041::g]
  // Child's net unearned income is taxed at parent's CA marginal rate (if higher,
  // per IRC § 1(g) allocable parental tax incorporated by § 17041(g)(1)).
  function Clause_3800_KiddieTax(k: Ftb3800Facts): Dollars {
    if !k.applicable || Clause_3800_NetUnearnedIncome(k) == 0 then 0
    else Max(Pos(k.parentMarginalTaxOnNetUnearned), Pos(k.childOwnRateTaxOnNetUnearned))
  }

  // [ca-3803-face-2025::sec::face-part-i::b01] Line 4 = Line 1a + Line 2 + Line 3 (Line 1b excluded!)
  function Clause_3803_Line4_TotalIncome(c: Ftb3803ChildFacts): Dollars {
    Pos(c.taxableInterest) + Pos(c.ordinaryDividends) + Pos(c.capitalGainDistributions)
  }

  // [ca-3803-inst-2025::sec::a-purpose::b01;
  //  ca-3803-inst-2025::sec::b-parents-who-qualify-to-make-the-election::b01;
  //  ca-3803-face-2025::sec::face-part-i::b01]
  predicate Clause_3803_IsEligible(c: Ftb3803ChildFacts) {
    c.electionMade &&
    c.under19OrStudentUnder24 &&
    c.requiredToFile &&
    !c.filesJointReturn &&
    c.onlyInterestDividendsAndCapGainDist &&
    Clause_3803_Line4_TotalIncome(c) < CA_3803_GROSS_INCOME_CAP_2025 &&
    !c.madeEstimatedTaxPayments &&
    !c.appliedPriorOverpayment &&
    !c.hadStateWithholding &&
    c.parentQualifiesToElect
  }

  // [ca-3803-face-2025::sec::face-part-i::b01] Line 6 = max(0, Line 4 - $2,700)
  function Clause_3803_Line6_ParentIncome(c: Ftb3803ChildFacts): Dollars {
    if !Clause_3803_IsEligible(c) then 0
    else Pos(Clause_3803_Line4_TotalIncome(c) - CA_KIDDIE_UNEARNED_BASE_2025)
  }

  // [ca-3803-face-2025::sec::face-part-ii::b01] Line 8 = max(0, Line 4 - $1,350)
  function Clause_3803_Line8_TaxableBand(c: Ftb3803ChildFacts): Dollars {
    if !Clause_3803_IsEligible(c) then 0
    else Pos(Clause_3803_Line4_TotalIncome(c) - CA_KIDDIE_EXEMPT_2025)
  }

  // [ca-rtc-2025::sec::s17041::g; ca-3803-face-2025::sec::face-part-ii::b01]
  // Line 9: 1% of Line 8 if Line 8 < $1,350; else $14.00 (printed) or $13 (floor) — Conflict 4.
  function Clause_3803_Line9_TaxFromBand(line8: Dollars, pol: Policy): Dollars
    requires line8 >= 0
  {
    if line8 < CA_KIDDIE_1PCT_BAND_2025
    then RoundRatio(line8 * CA_3803_TAX_RATE_PCT, 100)
    else if pol.ftb3803Cap == PrintedCap14
    then CA_3803_MAX_LINE9_TAX_PRINTED
    else CA_3803_MAX_LINE9_TAX_FLOOR
  }

  // [ca-3803-face-2025::sec::face-part-ii::b01; ca-rtc-2025::sec::s17041::g]
  function Clause_3803_Line9_Tax(c: Ftb3803ChildFacts, pol: Policy): Dollars {
    if !Clause_3803_IsEligible(c) then 0
    else Clause_3803_Line9_TaxFromBand(Clause_3803_Line8_TaxableBand(c), pol)
  }

  // [ca-3803-inst-2025::sec::line-6::b01]
  // Schedule CA (540)/(540NR) line 8z adjustment relative to federal Form 8814 Line 6.
  function Clause_3803_SchCaAdjustment(c: Ftb3803ChildFacts): Dollars {
    var caLine6 := Clause_3803_Line6_ParentIncome(c);
    var fedLine6 := if c.filedFederal8814 then Pos(c.federal8814Line6) else 0;
    caLine6 - fedLine6
  }

  function Expected3803ChildSnapshot(c: Ftb3803ChildFacts, pol: Policy): Ftb3803ChildSnapshot {
    Ftb3803ChildSnapshot(
      Clause_3803_IsEligible(c),
      Clause_3803_Line4_TotalIncome(c),
      Clause_3803_Line6_ParentIncome(c),
      Clause_3803_Line8_TaxableBand(c),
      Clause_3803_Line9_Tax(c, pol),
      Clause_3803_SchCaAdjustment(c)
    )
  }

  function Expected3803Snapshots(children: seq<Ftb3803ChildFacts>, pol: Policy): seq<Ftb3803ChildSnapshot>
    ensures |Expected3803Snapshots(children, pol)| == |children|
  {
    if |children| == 0 then []
    else [Expected3803ChildSnapshot(children[0], pol)] + Expected3803Snapshots(children[1..], pol)
  }

  function Sum3803Line6(children: seq<Ftb3803ChildFacts>): Dollars {
    if |children| == 0 then 0
    else Clause_3803_Line6_ParentIncome(children[0]) + Sum3803Line6(children[1..])
  }

  function Sum3803Line9(children: seq<Ftb3803ChildFacts>, pol: Policy): Dollars {
    if |children| == 0 then 0
    else Clause_3803_Line9_Tax(children[0], pol) + Sum3803Line9(children[1..], pol)
  }

  // =========================================================================
  // 6. Declarative Compliance Predicate & Verified Runtime Checker
  // =========================================================================

  function ExpectedRequiredAnnualPayment(f: Ftb5805Facts, pol: Policy): Dollars {
    if Clause_5805_IsExemptFromPenalty(f, pol) then 0
    else Clause_5805_Line6_RequiredAnnualPayment(f)
  }

  function ExpectedShortGrossPenalty(f: Ftb5805Facts, pol: Policy): Dollars {
    Clause_5805_Line11_ShortGrossPenalty(Clause_5805_Line10_ShortUnderpayment(f, pol), pol)
  }

  function ExpectedShortEarlyCredit(f: Ftb5805Facts, pol: Policy): Dollars {
    Clause_5805_Line12_ShortEarlyCredit(
      Clause_5805_Line10_ShortUnderpayment(f, pol),
      f.shortMethodPaidBeforeApril15Days,
      pol
    )
  }

  function ExpectedReturn(f: Facts, pol: Policy): ReturnSnapshot {
    ReturnSnapshot(
      Clause_5805_IsExemptFromPenalty(f.estTax, pol),
      ExpectedRequiredAnnualPayment(f.estTax, pol),
      Clause_5805_UsedPriorYearSafeHarbor(f.estTax, pol),
      Clause_5805_WksII_Line1_RequiredInstallment(f.estTax, pol, 1),
      Clause_5805_WksII_Line1_RequiredInstallment(f.estTax, pol, 2),
      Clause_5805_WksII_Line1_RequiredInstallment(f.estTax, pol, 3),
      Clause_5805_WksII_Line1_RequiredInstallment(f.estTax, pol, 4),
      Clause_5805_WksII_Line2_WithholdingAllocated(f.estTax, 1),
      Clause_5805_WksII_Line2_WithholdingAllocated(f.estTax, 2),
      Clause_5805_WksII_Line2_WithholdingAllocated(f.estTax, 3),
      Clause_5805_WksII_Line2_WithholdingAllocated(f.estTax, 4),
      Clause_5805_Line10_ShortUnderpayment(f.estTax, pol),
      ExpectedShortGrossPenalty(f.estTax, pol),
      ExpectedShortEarlyCredit(f.estTax, pol),
      Clause_5805_Line13_Penalty(f.estTax, pol),
      Clause_3800_NetUnearnedIncome(f.kiddie3800),
      Clause_3800_KiddieTax(f.kiddie3800),
      Expected3803Snapshots(f.children3803, pol),
      Sum3803Line6(f.children3803),
      Sum3803Line9(f.children3803, pol)
    )
  }

  predicate ReturnObeys_CA_19136_17041g(f: Facts, r: ReturnSnapshot, pol: Policy) {
    r == ExpectedReturn(f, pol)
  }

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

  function Check_3803Child(
    c: Ftb3803ChildFacts,
    s: Ftb3803ChildSnapshot,
    pol: Policy
  ): seq<ClauseViolation>
    ensures |Check_3803Child(c, s, pol)| == 0 <==> s == Expected3803ChildSnapshot(c, pol)
  {
    var exp := Expected3803ChildSnapshot(c, pol);
    CheckBool("CA R&TC § 17041(g)", "FTB 3803 Eligibility", "Child election eligibility mismatch", exp.eligible, s.eligible) +
    CheckEq("CA R&TC § 17041(g)", "FTB 3803 Line 4", "Child interest/dividend total (excl. tax-exempt 1b) mismatch", exp.line4Total, s.line4Total) +
    CheckEq("CA R&TC § 17041(g)", "FTB 3803 Line 6", "Child income reported on parent return (over $2,700) mismatch", exp.line6ParentIncome, s.line6ParentIncome) +
    CheckEq("CA R&TC § 17041(g)", "FTB 3803 Line 8", "Child taxable band amount (over $1,350) mismatch", exp.line8TaxableBand, s.line8TaxableBand) +
    CheckEq("CA R&TC § 17041(g)(2)", "FTB 3803 Line 9", "CA 1% tax on first $2,700 of child unearned income mismatch", exp.line9Tax, s.line9Tax) +
    CheckEq("CA R&TC § 17041(g)", "FTB 3803 Sch CA Adj", "Schedule CA adjustment vs federal Form 8814 Line 6 mismatch", exp.schCaNetAdjustment, s.schCaNetAdjustment)
  }

  function Check_All3803Children(
    children: seq<Ftb3803ChildFacts>,
    snaps: seq<Ftb3803ChildSnapshot>,
    pol: Policy
  ): seq<ClauseViolation>
    ensures |Check_All3803Children(children, snaps, pol)| == 0 <==> snaps == Expected3803Snapshots(children, pol)
  {
    if |children| != |snaps| then
      [ClauseViolation("CA R&TC § 17041(g)", "FTB 3803 Count", "One FTB 3803 snapshot required per child", |children|, |snaps|)]
    else if |children| == 0 then
      []
    else
      Check_3803Child(children[0], snaps[0], pol) +
      Check_All3803Children(children[1..], snaps[1..], pol)
  }

  function Check_CA_19136_17041g(
    f: Facts,
    r: ReturnSnapshot,
    pol: Policy
  ): seq<ClauseViolation>
    ensures |Check_CA_19136_17041g(f, r, pol)| == 0 <==> ReturnObeys_CA_19136_17041g(f, r, pol)
  {
    var exp := ExpectedReturn(f, pol);
    CheckBool("CA R&TC § 19136(c)", CaSourceIds.CA_RTC_s19136__c + ";" + GROUP_RETURN_NONRESIDENT_OVERRIDE.id, "Penalty exemption ($500/$250, zero 2024 tax, farmer Mar 1) mismatch", exp.exemptFromPenalty, r.exemptFromPenalty) +
    CheckEq("CA R&TC § 19136", "FTB 5805 Line 6", "Required annual payment (incl. $1M/$500k no-prior-year rule) mismatch", exp.requiredAnnualPayment, r.requiredAnnualPayment) +
    CheckBool("CA R&TC § 19136", "FTB 5805 Safe Harbor", "Prior-year safe harbor flag mismatch", exp.usedPriorYearSafeHarbor, r.usedPriorYearSafeHarbor) +
    CheckEq("CA R&TC § 19136(e)", "FTB 5805 Q1 Req", "Q1 required installment (30%) mismatch", exp.requiredInstallmentQ1, r.requiredInstallmentQ1) +
    CheckEq("CA R&TC § 19136(e)", "FTB 5805 Q2 Req", "Q2 required installment (40%) mismatch", exp.requiredInstallmentQ2, r.requiredInstallmentQ2) +
    CheckEq("CA R&TC § 19136(e)", "FTB 5805 Q3 Req", "Q3 required installment (0%) mismatch", exp.requiredInstallmentQ3, r.requiredInstallmentQ3) +
    CheckEq("CA R&TC § 19136(e)", "FTB 5805 Q4 Req", "Q4 required installment (30%) mismatch", exp.requiredInstallmentQ4, r.requiredInstallmentQ4) +
    CheckEq("CA R&TC § 19136(e)", "FTB 5805 Q1 WH", "Q1 withholding allocation (30% default or actual) mismatch", exp.withholdingQ1, r.withholdingQ1) +
    CheckEq("CA R&TC § 19136(e)", "FTB 5805 Q2 WH", "Q2 withholding allocation (40% default or actual) mismatch", exp.withholdingQ2, r.withholdingQ2) +
    CheckEq("CA R&TC § 19136(e)", "FTB 5805 Q3 WH", "Q3 withholding allocation (0% default or actual) mismatch", exp.withholdingQ3, r.withholdingQ3) +
    CheckEq("CA R&TC § 19136(e)", "FTB 5805 Q4 WH", "Q4 withholding allocation (30% default or actual) mismatch", exp.withholdingQ4, r.withholdingQ4) +
    CheckEq("CA R&TC § 19136", "FTB 5805 Line 10", "Short-method underpayment mismatch", exp.shortMethodUnderpayment, r.shortMethodUnderpayment) +
    CheckEq("CA R&TC § 19136(b)", "FTB 5805 Line 11", "Short-method gross penalty mismatch", exp.shortMethodGrossPenalty, r.shortMethodGrossPenalty) +
    CheckEq("CA R&TC § 19136(b)", "FTB 5805 Line 12", "Short-method early-payment credit mismatch", exp.shortMethodEarlyCredit, r.shortMethodEarlyCredit) +
    CheckEq("CA R&TC § 19136", "FTB 5805 Line 13", "Total underpayment penalty mismatch", exp.underpaymentPenalty, r.underpaymentPenalty) +
    CheckEq("CA R&TC § 17041(g)(1)", "FTB 3800 Net Unearned", "Net unearned income above $2,700 mismatch", exp.ftb3800NetUnearnedIncome, r.ftb3800NetUnearnedIncome) +
    CheckEq("CA R&TC § 17041(g)(1)", "FTB 3800 Tax", "Kiddie tax at parent CA marginal rate mismatch", exp.ftb3800KiddieTax, r.ftb3800KiddieTax) +
    Check_All3803Children(f.children3803, r.child3803Snapshots, pol) +
    CheckEq("CA R&TC § 17041(g)", "FTB 3803 Total Line 6", "Aggregate FTB 3803 Line 6 income mismatch", exp.total3803Line6ParentIncome, r.total3803Line6ParentIncome) +
    CheckEq("CA R&TC § 17041(g)(2)", "FTB 3803 Total Line 9", "Aggregate FTB 3803 Line 9 tax mismatch", exp.total3803Line9Tax, r.total3803Line9Tax)
  }

  function Check_CA_19136_17041g_Default(
    f: Facts,
    r: ReturnSnapshot
  ): seq<ClauseViolation>
    ensures |Check_CA_19136_17041g_Default(f, r)| == 0 <==> ReturnObeys_CA_19136_17041g(f, r, DEFAULT_POLICY)
  {
    Check_CA_19136_17041g(f, r, DEFAULT_POLICY)
  }

  // FTB 5805 Part III Annualized Income Installment Method parameter checker
  function Check_5805_PartIII_AnnualizedParams(
    status: FilingStatus,
    quarter: int,
    reportedLine15Pct: int,
    reportedAnnMultNum: int,
    reportedItemizedThreshold: Dollars
  ): seq<ClauseViolation>
    requires 1 <= quarter <= 4
  {
    CheckEq("CA FTB 5805 Part III", CaSourceIds.CORPUS_ca_5805_face_2025__face_part_iii_2__b01,
      "Part III Line 15 annualized applicable percentage (27/63/63/90) mismatch",
      Clause_5805_PartIII_Line15_Pct(quarter), reportedLine15Pct) +
    CheckEq("CA FTB 5805 Part III", CaSourceIds.CORPUS_ca_5805_face_2025__face_part_iii__b03,
      "Part III Line 2/5 annualization multiplier numerator (40/24/15/10 over 10) mismatch",
      Clause_5805_PartIII_AnnMultNum(quarter), reportedAnnMultNum) +
    CheckEq("CA FTB 5805 Part III", CaSourceIds.CORPUS_ca_5805_inst_2025__part_iii_annualized_income_installment_method_schedule__b02,
      "Part III Line 6 annualized itemized deduction threshold mismatch",
      Clause_5805_PartIII_ItemizedLimitThreshold(status), reportedItemizedThreshold)
  }

  // FTB 5805 Worksheet II Regular Method per-period penalty checker (8% Period 1 / 7% Period 2)
  function Check_5805_WksII_RegularMethodPenalty(
    underpayment: Dollars,
    daysInPeriod1: int,
    daysInPeriod2: int,
    reportedPeriod1Penalty: Dollars,
    reportedPeriod2Penalty: Dollars,
    reportedTotalPenalty: Dollars
  ): seq<ClauseViolation>
    requires underpayment >= 0 && daysInPeriod1 >= 0 && daysInPeriod2 >= 0
  {
    var p1 := Clause_5805_WksII_Line11_Period1Penalty(underpayment, daysInPeriod1);
    var p2 := Clause_5805_WksII_Line13_Period2Penalty(underpayment, daysInPeriod2);
    CheckEq("CA FTB 5805 Wks II", CaSourceIds.CORPUS_ca_5805_inst_2025__part_ii_figure_the_penalty_complete_line_10_through_line_13_of_each_column_before_going_to_the_next_column__b01 + "#L11",
      "Worksheet II Line 11 Period 1 (8%) penalty mismatch", p1, reportedPeriod1Penalty) +
    CheckEq("CA FTB 5805 Wks II", CaSourceIds.CORPUS_ca_5805_inst_2025__part_ii_figure_the_penalty_complete_line_10_through_line_13_of_each_column_before_going_to_the_next_column__b01 + "#L13",
      "Worksheet II Line 13 Period 2 (7%) penalty mismatch", p2, reportedPeriod2Penalty) +
    CheckEq("CA FTB 5805 Wks II", CaSourceIds.CORPUS_ca_5805_inst_2025__k_penalty_rates__b01,
      "Worksheet II total regular-method period penalty mismatch", p1 + p2, reportedTotalPenalty)
  }

  // =========================================================================
  // 7. Machine-Checked Z3 Theorems & Conflict Divergence / Boundary Lemmas
  // =========================================================================

  // Theorem 1: Soundness (checker passing implies statutory compliance).
  lemma Lemma_Check_Soundness(f: Facts, r: ReturnSnapshot, pol: Policy)
    requires |Check_CA_19136_17041g(f, r, pol)| == 0
    ensures ReturnObeys_CA_19136_17041g(f, r, pol)
  {}

  // Theorem 2: Uniqueness / Zero Loophole (exact determination of every return field).
  lemma Lemma_Return_Uniqueness(f: Facts, r1: ReturnSnapshot, r2: ReturnSnapshot, pol: Policy)
    requires ReturnObeys_CA_19136_17041g(f, r1, pol)
    requires ReturnObeys_CA_19136_17041g(f, r2, pol)
    ensures r1 == r2
  {}

  // Theorem 3: CA 30% / 40% / 0% / 30% installment schedule sums to 100% with Q3 == 0.
  lemma Lemma_CA_InstallmentPctSum100(f: Ftb5805Facts, pol: Policy)
    requires !f.usesAnnualizedMethod
    ensures CA_INSTALL_PCT_Q1 + CA_INSTALL_PCT_Q2 + CA_INSTALL_PCT_Q3 + CA_INSTALL_PCT_Q4 == 100
    ensures CA_INSTALL_PCT_Q3 == 0
    ensures Clause_5805_WksII_Line1_RequiredInstallment(f, pol, 3) == 0
  {}

  // Theorem 4: Exact dollar preservation when required annual payment is a multiple of 10.
  lemma Lemma_CA_InstallmentSumExactForMultiplesOf10(rap: Dollars)
    requires rap >= 0 && rap % 10 == 0
    ensures RoundRatio(rap * CA_INSTALL_PCT_Q1, 100) +
            RoundRatio(rap * CA_INSTALL_PCT_Q2, 100) +
            RoundRatio(rap * CA_INSTALL_PCT_Q3, 100) +
            RoundRatio(rap * CA_INSTALL_PCT_Q4, 100) == rap
  {
    var k := rap / 10;
    assert rap == 10 * k;
    assert (rap * 30) == 3 * k * 100;
    assert (rap * 40) == 4 * k * 100;
    assert RoundRatio(rap * 30, 100) == 3 * k;
    assert RoundRatio(rap * 40, 100) == 4 * k;
    assert RoundRatio(rap * 0, 100) == 0;
  }

  // Theorem 5: Annualized percentages (27/63/63/90) match cumulative (30/70/70/100) * 90%.
  lemma Lemma_CA_AnnualizedPercentagesMatchCumulative()
    ensures CA_ANNUALIZED_PCT_Q1 == RoundRatio(CA_INSTALL_PCT_Q1 * CA_CURRENT_YEAR_PCT, 100)
    ensures CA_ANNUALIZED_PCT_Q2 == RoundRatio((CA_INSTALL_PCT_Q1 + CA_INSTALL_PCT_Q2) * CA_CURRENT_YEAR_PCT, 100)
    ensures CA_ANNUALIZED_PCT_Q3 == RoundRatio((CA_INSTALL_PCT_Q1 + CA_INSTALL_PCT_Q2 + CA_INSTALL_PCT_Q3) * CA_CURRENT_YEAR_PCT, 100)
    ensures CA_ANNUALIZED_PCT_Q4 == RoundRatio((CA_INSTALL_PCT_Q1 + CA_INSTALL_PCT_Q2 + CA_INSTALL_PCT_Q3 + CA_INSTALL_PCT_Q4) * CA_CURRENT_YEAR_PCT, 100)
  {}

  // Theorem 6: $1,000,000+ CA AGI ($500,000+ MFS) eliminates the prior-year safe harbor.
  lemma Lemma_CA_OneMillion_NoPriorYearSafeHarbor(f: Ftb5805Facts, pol: Policy)
    requires f.currentYearCaAgi >= (if f.filingStatus == MFS then 500_000 else 1_000_000)
    ensures Clause_5805_Line6_RequiredAnnualPayment(f) == Clause_5805_Line2_NinetyPctCurrent(f)
    ensures !Clause_5805_UsedPriorYearSafeHarbor(f, pol)
  {}

  // Theorem 7: Concrete $1M CA AGI counterexample proving prior-year safe harbor is barred.
  lemma Lemma_CA_OneMillion_ConcreteBar(f: Ftb5805Facts, pol: Policy)
    requires f.filingStatus == Single
    requires f.currentYearCaAgi == 1_000_000
    requires f.currentYearRegularTaxAfterCredits == 100_000
    requires f.currentYearAmtAndBhtTax == 0
    requires f.priorYearFiled && f.priorYearFull12Months
    requires f.priorYearTaxAfterCredits == 10_000
    ensures Clause_5805_Line6_RequiredAnnualPayment(f) == 90_000
    ensures Clause_5805_Line6_RequiredAnnualPayment(f) > 11_000
  {}

  // Theorem 8: $500 de minimis safe harbor ($250 MFS) yields zero penalty and strict boundary.
  lemma Lemma_CA_DeMinimis_500_250_SafeHarbor(f: Ftb5805Facts, pol: Policy)
    ensures (Clause_19136c_CurrentYearNetTaxForDeMinimis(f, pol) <
               (if f.filingStatus == MFS then 250 else 500))
            ==> (Clause_5805_IsExemptFromPenalty(f, pol) && Clause_5805_Line13_Penalty(f, pol) == 0)
    ensures Clause_19136c_DeMinimisThreshold(MFS) == 250
    ensures Clause_19136c_DeMinimisThreshold(Single) == 500
    ensures Clause_19136c_DeMinimisThreshold(MFJ) == 500
    ensures Clause_19136c_DeMinimisThreshold(HOH) == 500
    ensures Clause_19136c_DeMinimisThreshold(QSS) == 500
  {}

  // Theorem 9: 110% prior-year safe harbor boundary (> $150k / > $75k MFS).
  lemma Lemma_CA_110Pct_Boundary(f1: Ftb5805Facts, f2: Ftb5805Facts)
    requires f1.filingStatus == Single && f1.priorYearCaAgi == 150_000
    requires f2.filingStatus == Single && f2.priorYearCaAgi == 150_001
    ensures Clause_5805_PriorYearPct(f1) == 100
    ensures Clause_5805_PriorYearPct(f2) == 110
  {}

  // Theorem 10: Statutory non-negativity across all penalty and kiddie-tax outputs.
  lemma Lemma_AllOutputs_NonNegative(f: Facts, r: ReturnSnapshot, pol: Policy)
    requires ValidFacts(f)
    requires ReturnObeys_CA_19136_17041g(f, r, pol)
    ensures r.requiredAnnualPayment >= 0
    ensures r.requiredInstallmentQ1 >= 0 && r.requiredInstallmentQ2 >= 0
    ensures r.requiredInstallmentQ3 >= 0 && r.requiredInstallmentQ4 >= 0
    ensures r.shortMethodUnderpayment >= 0
    ensures r.shortMethodGrossPenalty >= 0
    ensures r.shortMethodEarlyCredit >= 0
    ensures r.underpaymentPenalty >= 0
    ensures r.ftb3800NetUnearnedIncome >= 0
    ensures r.ftb3800KiddieTax >= 0
    ensures r.total3803Line6ParentIncome >= 0
    ensures r.total3803Line9Tax >= 0
  {
    Lemma_Sum3803Line6NonNeg(f.children3803);
    Lemma_Sum3803Line9NonNeg(f.children3803, pol);
  }

  lemma Lemma_Sum3803Line6NonNeg(children: seq<Ftb3803ChildFacts>)
    ensures Sum3803Line6(children) >= 0
  {
    if |children| > 0 {
      Lemma_Sum3803Line6NonNeg(children[1..]);
    }
  }

  lemma Lemma_Sum3803Line9NonNeg(children: seq<Ftb3803ChildFacts>, pol: Policy)
    ensures Sum3803Line9(children, pol) >= 0
  {
    if |children| > 0 {
      Lemma_Sum3803Line9NonNeg(children[1..], pol);
    }
  }

  // Theorem 11: FTB 3803 bounds, $2,700 skip rule, $13,500 cap, and 1% < 10% federal comparison.
  lemma Lemma_FTB3803_BoundsAndThresholds(c: Ftb3803ChildFacts, pol: Policy)
    ensures Clause_3803_Line4_TotalIncome(c) <= 2_700 ==> Clause_3803_Line6_ParentIncome(c) == 0
    ensures Clause_3803_Line4_TotalIncome(c) >= 13_500 ==> !Clause_3803_IsEligible(c)
    ensures 0 <= Clause_3803_Line9_Tax(c, pol) <= (if pol.ftb3803Cap == PrintedCap14 then 14 else 13)
    ensures forall line8 :: 0 < line8 < 1_350 ==>
              RoundRatio(line8 * CA_3803_TAX_RATE_PCT, 100) <= RoundRatio(line8 * FEDERAL_8814_TAX_RATE_PCT, 100)
  {
    var line8 := Clause_3803_Line8_TaxableBand(c);
    if line8 < 1_350 {
      RoundRatioMonotone(line8, 1_350, 100);
      assert RoundRatio(1_350, 100) == 14;
    }
    forall line8' | 0 < line8' < 1_350
      ensures RoundRatio(line8' * CA_3803_TAX_RATE_PCT, 100) <= RoundRatio(line8' * FEDERAL_8814_TAX_RATE_PCT, 100)
    {
      RoundRatioMonotone(line8' * CA_3803_TAX_RATE_PCT, line8' * FEDERAL_8814_TAX_RATE_PCT, 100);
    }
  }

  // Theorem 12: FTB 3800 monotonicity and $2,700 base threshold.
  lemma Lemma_FTB3800_Monotone(k1: Ftb3800Facts, k2: Ftb3800Facts)
    requires k1.applicable == k2.applicable
    requires k1.unearnedIncome <= k2.unearnedIncome
    ensures Clause_3800_NetUnearnedIncome(k1) <= Clause_3800_NetUnearnedIncome(k2)
    ensures k1.unearnedIncome <= 2_700 ==> Clause_3800_NetUnearnedIncome(k1) == 0
  {}

  // Theorem 13: TY 2025 effective-date check for § 19136(j) group-return nonresidents.
  lemma Lemma_GroupReturnNonresident_NotExemptInTY2025(f: Ftb5805Facts)
    requires f.isNonresident && f.isGroupReturnNonresident
    ensures !Clause_19136j_GroupReturnExemptTY2025(f)
  {}

  // =========================================================================
  // Conflict Divergence Witnesses & Conflict-Zone Boundary Proofs
  // =========================================================================

  // Conflict 1: De minimis AMT inclusion (CA5805-DEMINIMIS-19136C)
  lemma Lemma_DeMinimisAmt_Diverges(f: Ftb5805Facts)
    requires f.filingStatus == Single
    requires f.currentYearRegularTaxAfterCredits == 400
    requires f.currentYearAmtAndBhtTax == 200
    requires f.currentYearWithholding == 0
    requires !f.priorYearFull12Months
    requires !f.isFarmerOrFisherman
    ensures Clause_5805_IsExemptFromPenalty(f, DEFAULT_POLICY.(deMinimisAmt := IncludeAmtInCurrentYear)) !=
            Clause_5805_IsExemptFromPenalty(f, DEFAULT_POLICY.(deMinimisAmt := ExcludeAmtFromCurrentYear))
  {}

  lemma Lemma_DeMinimisAmt_AgreesWhenNoAmt(f: Ftb5805Facts)
    requires f.currentYearAmtAndBhtTax <= 0
    ensures Clause_19136c_CurrentYearNetTaxForDeMinimis(f, DEFAULT_POLICY.(deMinimisAmt := IncludeAmtInCurrentYear)) ==
            Clause_19136c_CurrentYearNetTaxForDeMinimis(f, DEFAULT_POLICY.(deMinimisAmt := ExcludeAmtFromCurrentYear))
  {}

  // Conflict 2: Short-method factor .05028767 vs exact 183,550/3,650,000 (CA5805-SHORT-FACTOR-2025)
  lemma Lemma_ShortFactor_Diverges()
    ensures Clause_5805_Line11_ShortGrossPenalty(500_000_000, DEFAULT_POLICY.(shortFactor := PrintedFormFactor05028767)) !=
            Clause_5805_Line11_ShortGrossPenalty(500_000_000, DEFAULT_POLICY.(shortFactor := ExactRateRatio183550Over3650000))
  {}

  lemma Lemma_ShortFactor_AgreesOnZeroUnderpayment()
    ensures Clause_5805_Line11_ShortGrossPenalty(0, DEFAULT_POLICY.(shortFactor := PrintedFormFactor05028767)) ==
            Clause_5805_Line11_ShortGrossPenalty(0, DEFAULT_POLICY.(shortFactor := ExactRateRatio183550Over3650000))
  {}

  // Conflict 3: Early-payment daily factor .00019 vs exact 7/36,500 (CA5805-EARLY-PAY-FACTOR-2025)
  lemma Lemma_EarlyPayFactor_Diverges()
    ensures Clause_5805_Line12_ShortEarlyCredit(1_000_000, 10, DEFAULT_POLICY.(earlyPayFactor := PrintedDailyFactor00019)) == 1_900
    ensures Clause_5805_Line12_ShortEarlyCredit(1_000_000, 10, DEFAULT_POLICY.(earlyPayFactor := ExactDaily7Pct)) == 1_918
    ensures Clause_5805_Line12_ShortEarlyCredit(1_000_000, 10, DEFAULT_POLICY.(earlyPayFactor := PrintedDailyFactor00019)) !=
            Clause_5805_Line12_ShortEarlyCredit(1_000_000, 10, DEFAULT_POLICY.(earlyPayFactor := ExactDaily7Pct))
  {}

  lemma Lemma_EarlyPayFactor_AgreesWhenPaidOnOrAfterDue(u: Dollars, d: int)
    requires u >= 0 && d <= 0
    ensures Clause_5805_Line12_ShortEarlyCredit(u, d, DEFAULT_POLICY.(earlyPayFactor := PrintedDailyFactor00019)) ==
            Clause_5805_Line12_ShortEarlyCredit(u, d, DEFAULT_POLICY.(earlyPayFactor := ExactDaily7Pct))
  {}

  // Conflict 4: FTB 3803 Line 9 cap $14 (half-up) vs $13 (floor) (CA3803-MAX-TAX-ROUNDING)
  lemma Lemma_Ftb3803Cap_Diverges()
    ensures Clause_3803_Line9_TaxFromBand(1_350, DEFAULT_POLICY.(ftb3803Cap := PrintedCap14)) == 14
    ensures Clause_3803_Line9_TaxFromBand(1_350, DEFAULT_POLICY.(ftb3803Cap := FloorCap13)) == 13
    ensures Clause_3803_Line9_TaxFromBand(1_350, DEFAULT_POLICY.(ftb3803Cap := PrintedCap14)) !=
            Clause_3803_Line9_TaxFromBand(1_350, DEFAULT_POLICY.(ftb3803Cap := FloorCap13))
  {}

  lemma Lemma_Ftb3803Cap_AgreesBelowBandCap(line8: Dollars)
    requires 0 <= line8 < 1_350
    ensures Clause_3803_Line9_TaxFromBand(line8, DEFAULT_POLICY.(ftb3803Cap := PrintedCap14)) ==
            Clause_3803_Line9_TaxFromBand(line8, DEFAULT_POLICY.(ftb3803Cap := FloorCap13))
  {}

  // Metadata integrity: all exported conflict IDs are pairwise distinct.
  lemma Lemma_ConflictRecords_UniqueIds()
    ensures var recs := ConflictRecords();
            |recs| == 5 &&
            (forall i, j :: 0 <= i < j < |recs| ==> recs[i].id != recs[j].id)
  {}

  // =========================================================================
  // 8. Statutory Subdivision Coverage & Citation Traceability
  // =========================================================================

  function ClauseCitations(): seq<TaxCore.ClauseCitation> {
    [
      ClauseCitation("Clause_19136c_DeMinimisThreshold", [CaSourceIds.CA_RTC_s19136__c, CaSourceIds.CORPUS_ca_5805_face_2025__face_header__b01]),
      ClauseCitation("Clause_19136c_MeetsDeMinimisSafeHarbor", [
        CaSourceIds.CA_RTC_s19136__c,
        CaSourceIds.CORPUS_ca_5805_face_2025__face_header__b01,
        CaSourceIds.CORPUS_ca_5805_face_2025__face_part_ii__b01
      ]),
      ClauseCitation("Clause_5805_Line1_CurrentYearTax", [
        CaSourceIds.CA_RTC_s19136__d,
        CaSourceIds.CORPUS_ca_5805_inst_2025__part_ii_computing_the_required_annual_payment__b01,
        CaSourceIds.CORPUS_ca_5805_inst_2025__general_information__b02
      ]),
      ClauseCitation("Clause_5805_Line2_NinetyPctCurrent", [
        CaSourceIds.CA_RTC_s19136__a,
        CaSourceIds.CORPUS_ca_5805_face_2025__face_part_ii__b01
      ]),
      ClauseCitation("Clause_5805_Line5_PriorYearSafeHarbor", [
        CaSourceIds.CA_RTC_s19136__a,
        CaSourceIds.CORPUS_ca_5805_face_2025__face_header__b02,
        CaSourceIds.CORPUS_ca_5805_inst_2025__part_ii_computing_the_required_annual_payment__b02
      ]),
      ClauseCitation("Clause_5805_IsHighEarnerNoPriorYear", [
        CaSourceIds.CORPUS_ca_5805_face_2025__face_header__b02,
        CaSourceIds.CORPUS_ca_5805_inst_2025__general_information__b01
      ]),
      ClauseCitation("Clause_5805_FarmerFishermanMarch1Exception", [CaSourceIds.CORPUS_ca_5805_inst_2025__g_farmers_and_fishermen__b01]),
      ClauseCitation("Clause_19136j_GroupReturnExemptTY2025", [CaSourceIds.CA_RTC_s19136__f, CaSourceIds.CA_RTC_s19136__j]),
      ClauseCitation("Clause_5805_RegularInstallmentPct", [
        CaSourceIds.CA_RTC_s19136__e,
        CaSourceIds.CORPUS_ca_5805_inst_2025__general_information__b01,
        CaSourceIds.CORPUS_ca_5805_inst_2025__part_i_figure_your_underpayment__b01
      ]),
      ClauseCitation("Clause_5805_WksII_Line2_WithholdingAllocated", [
        CaSourceIds.CA_RTC_s19136__e,
        CaSourceIds.CORPUS_ca_5805_face_2025__face_part_i__b01
      ]),
      ClauseCitation("Clause_5805_PartIII_Line15_Pct", [CaSourceIds.CORPUS_ca_5805_face_2025__face_part_iii_2__b01]),
      ClauseCitation("Clause_5805_PartIII_AnnMultNum", [CaSourceIds.CORPUS_ca_5805_face_2025__face_part_iii__b03]),
      ClauseCitation("Clause_5805_PartIII_ItemizedLimitThreshold", [CaSourceIds.CORPUS_ca_5805_inst_2025__part_iii_annualized_income_installment_method_schedule__b02]),
      ClauseCitation("Clause_5805_WksII_Line11_Period1Penalty", [
        CaSourceIds.CA_RTC_s19136__b,
        CaSourceIds.CORPUS_ca_5805_inst_2025__k_penalty_rates__b01,
        CaSourceIds.CORPUS_ca_5805_inst_2025__part_ii_figure_the_penalty_complete_line_10_through_line_13_of_each_column_before_going_to_the_next_column__b01
      ]),
      ClauseCitation("Clause_5805_WksII_Line13_Period2Penalty", [
        CaSourceIds.CA_RTC_s19136__b,
        CaSourceIds.CORPUS_ca_5805_inst_2025__k_penalty_rates__b01,
        CaSourceIds.CORPUS_ca_5805_inst_2025__part_ii_figure_the_penalty_complete_line_10_through_line_13_of_each_column_before_going_to_the_next_column__b01
      ]),
      ClauseCitation("Clause_5805_Line11_ShortGrossPenalty", [
        CaSourceIds.CA_RTC_s19136__b,
        CaSourceIds.CORPUS_ca_5805_face_2025__face_part_ii__b02,
        CaSourceIds.CORPUS_ca_5805_inst_2025__part_ii_figure_the_penalty__b02
      ]),
      ClauseCitation("Clause_5805_Line12_ShortEarlyCredit", [
        CaSourceIds.CA_RTC_s19136__b,
        CaSourceIds.CORPUS_ca_5805_face_2025__face_part_ii__b02
      ]),
      ClauseCitation("Clause_19136g_TotalWaiver", [
        CaSourceIds.CA_RTC_s19136__g,
        CaSourceIds.CORPUS_ca_5805_inst_2025__c_waiver_of_the_penalty__b02
      ]),
      ClauseCitation("Clause_3800_NetUnearnedIncome", [CaSourceIds.CA_RTC_s17041__g]),
      ClauseCitation("Clause_3800_KiddieTax", [CaSourceIds.CA_RTC_s17041__g]),
      ClauseCitation("Clause_3803_IsEligible", [
        CaSourceIds.CORPUS_ca_3803_inst_2025__a_purpose__b01,
        CaSourceIds.CORPUS_ca_3803_inst_2025__b_parents_who_qualify_to_make_the_election__b01,
        CaSourceIds.CORPUS_ca_3803_face_2025__face_part_i__b01
      ]),
      ClauseCitation("Clause_3803_Line9_TaxFromBand", [
        CaSourceIds.CA_RTC_s17041__g,
        CaSourceIds.CORPUS_ca_3803_face_2025__face_part_ii__b01
      ]),
      ClauseCitation("Clause_3803_SchCaAdjustment", [CaSourceIds.CORPUS_ca_3803_inst_2025__line_6__b01])
    ]
  }

  function Coverage(): TaxCore.ModuleCoverage {
    ModuleCoverage(
      moduleName := "CA_RTC_19136_17041g_EstTaxKiddie",
      coveredSections := [CaSourceIds.SEC_CA_RTC_s19136, CaSourceIds.SEC_CA_RTC_s17041],
      clauseCitations := ClauseCitations(),
      outOfScope := [
        OutOfScopeBlock(CaSourceIds.CA_RTC_s19136__h, "Historical effective-date clause making 2008 Stats. Ch. 305 amendments operative for TY 2009+; already active in TY 2025."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s19136__i, "Historical effective-date clause making 2009 4th Ex. Sess. Ch. 15 wage-withholding amendments operative for TY 2009+; active in TY 2025."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17041__a, "Resident individual tax rate schedule; owned and verified by CA_RTC_17041_TaxBrackets."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17041__b, "Nonresident and part-year resident ratio tax computation; owned and verified by CA_RTC_17041_NR_NonresidentRatio."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17041__c_1, "Resident head-of-household tax rate schedule; owned and verified by CA_RTC_17041_TaxBrackets."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17041__c_2, "Historical 2009-2010 temporary 0.25% HOH bracket surcharge; expired prior to TY 2025 and owned by CA_RTC_17041_TaxBrackets."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17041__d, "Nonresident and part-year resident head-of-household ratio tax; owned and verified by CA_RTC_17041_NR_NonresidentRatio."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17041__e, "Tax imposition on estates, trusts, and common trust funds (Form 541); fiduciary return scope outside individual kiddie tax."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17041__f, "Statutory declaration that the Part 10 income tax is not a surtax; owned by CA_RTC_17041_TaxBrackets."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17041__h, "Annual FTB inflation indexing formula for tax brackets; owned and verified by CA_RTC_17041_TaxBrackets."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17041__i_1, "Definition of California-source taxable income for nonresidents/part-year residents; owned by CA_RTC_17041_NR_NonresidentRatio."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17041__i_2, "Nonresident prior-year NOL carryforward limitation; owned by CA_RTC_17041_NR_NonresidentRatio."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17041__i_3, "Nonresident carryover, deferred income, and suspended loss sourcing rules; owned by CA_RTC_17041_NR_NonresidentRatio.")
      ]
    )
  }
}
