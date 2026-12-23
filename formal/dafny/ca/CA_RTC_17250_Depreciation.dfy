/*
 * Blind Pass-1 Dafny 4.11 formalization of:
 *   California Revenue & Taxation Code §§ 17250, 17255
 *   California Depreciation, Section 179 ($25,000 Cap), & No Bonus Depreciation
 *   FTB Form 3885A (TY 2025)
 *
 * Packet: formal/dafny/packets/ca/CA_RTC_17250_Depreciation.md
 * Zero `assume`, `{:verify false}`, `expect`, or `real`.
 * Exact integer arithmetic only (`Dollars = int`).
 */

include "../shared/TaxCore.dfy"
include "CaSourceIds.dfy"

module CA_RTC_17250_Depreciation {
  import opened TaxCore
  import CaSourceIds

  // ---------------------------------------------------------------------------
  // Statutory Constants (TY 2025)
  // ---------------------------------------------------------------------------

  // ca-rtc-2025::sec::s17255::a
  const CA_SEC179_MAX_DOLLAR_LIMIT: Dollars := 25_000

  // ca-rtc-2025::sec::s17255::b
  const CA_SEC179_PHASEOUT_THRESHOLD: Dollars := 200_000

  // Derived complete phase-out cost: $25,000 + $200,000 = $225,000
  const CA_SEC179_FULL_PHASEOUT_COST: Dollars := 225_000

  // IRC § 179(b)(4) 50% split for Married Filing Separately (omitted from packet; see CA3885A-MFS-SPLIT)
  const CA_SEC179_MFS_MAX_DOLLAR_LIMIT: Dollars := 12_500
  const CA_SEC179_MFS_STANDALONE_THRESHOLD: Dollars := 100_000

  // ca-rtc-2025::sec::s17250::a-11 (IRC § 168(k) shall not apply -> 0%)
  const CA_BONUS_DEPRECIATION_RATE_BPS: BasisPoints := 0

  // ca-rtc-2025::sec::s17250::a-3-A & a-3-B (grapevine replacement rules)
  const CA_GRAPEVINE_MACRS_YEARS: int := 5
  const CA_GRAPEVINE_DEFAULT_MACRS_YEARS: int := 10
  const CA_GRAPEVINE_ADS_CLASS_LIFE_YEARS: int := 10
  const CA_GRAPEVINE_PHYLLOXERA_START_YEAR: int := 1992
  const CA_GRAPEVINE_PIERCES_START_YEAR: int := 1997

  // ca-rtc-2025::sec::s17250::a-9 (IRC § 168(i)(15)(D) termination substituted)
  const CA_IRC_168I15D_TERMINATION_YEAR: int := 2007

  // ---------------------------------------------------------------------------
  // Conflict & Ambiguity Declarations (Single Source of Truth)
  // ---------------------------------------------------------------------------

  datatype MfsCapRule =
    | AggregateThenHalveLimit    // IRC § 179(b)(4)(A): aggregate cost vs $200k, then split cap 50/50
    | HalveBothStandalone        // Standalone per-return: $12,500 cap and $100,000 threshold

  datatype BasisReductionRule =
    | ReduceByTentativeSec179    // Reduce basis by Line 9 tentative deduction (capped at Line 5)
    | ReduceByLiteralElectedCost // Literal Line 6(b) - Line 6(c) without Line 5 cap

  const ACTIVE_MFS_CAP_RULE: RuleChoice<MfsCapRule> := RuleChoice(
    id := "CA3885A-MFS-SPLIT",
    chosen := AggregateThenHalveLimit,
    rejected := HalveBothStandalone,
    chosenSource := CaSourceIds.CA_RTC_s17255__a + "; " + CaSourceIds.CA_RTC_s17255__b,
    rejectedSource := CaSourceIds.CORPUS_ca_3885a_inst_2025__tangible_property_expense_worksheet__b01,
    reason := "IRC 179(b)(4)(A) treats married individuals filing separately as one taxpayer for the $200,000 investment threshold and splits the resulting dollar limitation 50/50 ($12,500 max each) absent an election to allocate otherwise. Halving the threshold independently to $100,000 penalizes asymmetric spouses; both readings agree outside MFS and whenever both spouses place equal Sec. 179 cost in service."
  )

  const ACTIVE_BASIS_REDUCTION_RULE: RuleChoice<BasisReductionRule> := RuleChoice(
    id := "CA3885A-BASIS-LIMIT",
    chosen := ReduceByTentativeSec179,
    rejected := ReduceByLiteralElectedCost,
    chosenSource := CaSourceIds.CORPUS_ca_3885a_inst_2025__part_ii_election_to_expense_certain_tangible_property_irc_section_179__b01 + "; " + CaSourceIds.CORPUS_ca_3885a_inst_2025__tangible_property_expense_worksheet__b01,
    rejectedSource := CaSourceIds.CORPUS_ca_3885a_inst_2025__line_3__b01,
    reason := "Reducing California depreciable basis by an elected amount exceeding the $25,000 dollar limitation would permanently destroy basis with neither a current deduction nor a carryover. Capping the basis reduction at the Line 9 tentative deduction preserves basis for disallowed over-elections while still reducing basis for business-income carryovers; both readings agree whenever Line 7 is zero and elected cost does not exceed the dollar limitation."
  )

  function ConflictRecords(): seq<RuleConflictRecord> {
    [
      RuleConflictRecord(
        id := ACTIVE_MFS_CAP_RULE.id,
        moduleName := "CA_RTC_17250_Depreciation",
        kind := "choice",
        chosenLabel := "AggregateThenHalveLimit",
        rejectedLabel := "HalveBothStandalone",
        chosenSource := ACTIVE_MFS_CAP_RULE.chosenSource,
        rejectedSource := ACTIVE_MFS_CAP_RULE.rejectedSource,
        whenScope := "filingStatus == MFS and spouseSec179PropertyCost != sec179PropertyCost",
        reason := ACTIVE_MFS_CAP_RULE.reason
      ),
      RuleConflictRecord(
        id := ACTIVE_BASIS_REDUCTION_RULE.id,
        moduleName := "CA_RTC_17250_Depreciation",
        kind := "choice",
        chosenLabel := "ReduceByTentativeSec179",
        rejectedLabel := "ReduceByLiteralElectedCost",
        chosenSource := ACTIVE_BASIS_REDUCTION_RULE.chosenSource,
        rejectedSource := ACTIVE_BASIS_REDUCTION_RULE.rejectedSource,
        whenScope := "electedSec179Line6c + electedSec179ListedLine7 > dollarLimitation or electedSec179ListedLine7 > 0",
        reason := ACTIVE_BASIS_REDUCTION_RULE.reason
      )
    ]
  }

  // ---------------------------------------------------------------------------
  // Typed Policy, Input Facts, and Return Snapshot
  // ---------------------------------------------------------------------------

  datatype Policy = Policy(
    mfsCapRule: MfsCapRule,
    basisReductionRule: BasisReductionRule
  )

  const DEFAULT_POLICY: Policy := Policy(
    mfsCapRule := ACTIVE_MFS_CAP_RULE.chosen,
    basisReductionRule := ACTIVE_BASIS_REDUCTION_RULE.chosen
  )

  datatype GrapevineCause =
    | NoGrapevineReplacement
    | Phylloxera
    | PiercesDisease

  datatype PollutionFacilityLocation =
    | NotPollutionControl
    | InCalifornia
    | OutsideCalifornia

  datatype Facts = Facts(
    filingStatus: FilingStatus,
    // Part I: activity & form eligibility
    isPassiveActivity: bool,
    isForm2106EmployeeBusinessExpense: bool,
    // Part II: California Section 179 (R&TC § 17255 & Tangible Property Expense Worksheet)
    sec179PropertyCost: Dollars,                  // Line 2: qualifying CA § 179 property placed in service
    spouseSec179PropertyCost: Dollars,            // Spouse's qualifying cost (for MFS aggregation under § 179(b)(4))
    electedSec179Line6c: Dollars,                 // Line 6(c): elected non-listed § 179 cost
    electedSec179ListedLine7: Dollars,            // Line 7: elected listed property § 179 cost
    qualifiedRealPropertyExpansionCost: Dollars,  // Federal TCJA § 13101 expansion (disallowed under § 17255(h))
    qualifiedDisasterPropertyCost: Dollars,       // Federal § 179(e) disaster property (disallowed under § 17255(f))
    priorCarryover2024: Dollars,                  // Line 10: disallowed deduction carried from 2024 (§ 17255(c))
    businessIncome: Dollars,                      // Business income before § 179 (may be negative; floored at 0)
    // Part III: Depreciation (FTB 3885A lines 3–8)
    caNewAssetCost: Dollars,                      // Cost basis of newly placed-in-service assets prior to § 179
    caCurrentYearRegularDepr: Dollars,            // Line 4: CA regular/MACRS depreciation for 2025 assets
    caPriorAssetsDepr: Dollars,                   // Line 5: CA depreciation for pre-2025 assets
    fedBonusDepreciation: Dollars,                // Federal IRC § 168(k) bonus depreciation (0% allowed for CA)
    fedTotalDepreciation: Dollars,                // Line 7: federal Form 4562, line 22
    // Part IV: Amortization (FTB 3885A lines 9–14)
    caCurrentYearAmort: Dollars,                  // Line 10: CA amortization for costs begun in 2025
    caPriorYearAmort: Dollars,                    // Line 11: CA amortization for costs begun before 2025
    fedTotalAmortization: Dollars,                // Line 13: federal Form 4562, line 44
    // Optional disposition reconciliation (basis difference & gain/loss mirror)
    hasDisposition: bool,
    disposedAssetOriginalCost: Dollars,
    caPriorCumulativeDeprOnDisposed: Dollars,     // Cumulative CA depr (incl. CA § 179) taken prior to disposition
    fedPriorCumulativeDeprOnDisposed: Dollars,    // Cumulative Fed depr (incl. Fed § 179 + bonus) taken prior to disposition
    dispositionSalePrice: Dollars,
    // Specific R&TC § 17250 statutory modifications
    grapevineCause: GrapevineCause,
    grapevineReplacementYear: int,
    grapevineInCalifornia: bool,
    grapevineHasPestCertification: bool,
    isQualifiedImprovementProperty: bool,         // IRC § 168(e)(6) QIP — N/A for CA (§ 17250(a)(7))
    isBiofuelPlantProperty: bool,                 // IRC § 168(l) — N/A for CA (§ 17250(a)(12))
    isReuseRecyclingProperty: bool,               // IRC § 168(m) — N/A for CA (§ 17250(a)(13))
    pollutionLocation: PollutionFacilityLocation, // IRC § 169 — CA facilities only (§ 17250(b)(1))
    pollutionHasCaCertifyingAuthority: bool       // CARB / SWRCB certification (§ 17250(b)(2))
  )

  predicate ValidFacts(f: Facts) {
    && f.sec179PropertyCost >= 0
    && f.spouseSec179PropertyCost >= 0
    && f.electedSec179Line6c >= 0
    && f.electedSec179ListedLine7 >= 0
    && f.electedSec179Line6c + f.electedSec179ListedLine7 <= f.sec179PropertyCost
    && f.electedSec179Line6c + f.electedSec179ListedLine7 <= f.caNewAssetCost
    && f.qualifiedRealPropertyExpansionCost >= 0
    && f.qualifiedDisasterPropertyCost >= 0
    && f.priorCarryover2024 >= 0
    && f.caNewAssetCost >= 0
    && f.caCurrentYearRegularDepr >= 0
    && f.caPriorAssetsDepr >= 0
    && f.fedBonusDepreciation >= 0
    && f.fedTotalDepreciation >= 0
    && f.caCurrentYearAmort >= 0
    && f.caPriorYearAmort >= 0
    && f.fedTotalAmortization >= 0
    && f.disposedAssetOriginalCost >= 0
    && f.caPriorCumulativeDeprOnDisposed >= 0
    && f.fedPriorCumulativeDeprOnDisposed >= 0
    && f.dispositionSalePrice >= 0
  }

  datatype ReturnSnapshot = ReturnSnapshot(
    // Form 3885A eligibility & passive activity routing (Part I Line 1)
    form3885aAllowedForActivity: bool,
    routesToForm3801: bool,
    // Tangible Property Expense Worksheet (Part II / Line 2)
    wsLine1MaxDollarLimit: Dollars,
    wsLine3ThresholdCost: Dollars,
    wsLine4ReductionInLimit: Dollars,
    wsLine5DollarLimitation: Dollars,
    wsLine8TotalElectedCost: Dollars,
    wsLine9TentativeDeduction: Dollars,
    wsLine10PriorCarryover: Dollars,
    wsLine11BusinessIncomeCap: Dollars,
    wsLine12Sec179Deduction: Dollars,
    wsLine13CarryoverTo2026: Dollars,
    // Excluded federal § 179 expansions (§ 17255(e)–(h))
    caExcludedSec179ExpansionAmount: Dollars,
    // CA bonus depreciation (§ 17250(a)(11))
    caBonusDepreciation: Dollars,
    // Line 3 depreciable CA basis
    caNewAssetDepreciableBasis: Dollars,
    // Part III Depreciation (Lines 4–8)
    line4CaCurrentYearRegularDepr: Dollars,
    line5CaPriorAssetsDepr: Dollars,
    line6TotalCaDepreciation: Dollars,
    line7TotalFedDepreciation: Dollars,
    line8aCaMoreThanFed: Dollars,
    line8bCaLessThanFed: Dollars,
    signedScheduleCaDeprAdj: Dollars,
    // Part IV Amortization (Lines 10–14)
    line12TotalCaAmortization: Dollars,
    line13TotalFedAmortization: Dollars,
    line14aCaMoreThanFed: Dollars,
    line14bCaLessThanFed: Dollars,
    signedScheduleCaAmortAdj: Dollars,
    // Disposition reconciliation (meaningful when f.hasDisposition; zeroed otherwise)
    caAdjustedBasisOnDisposition: Dollars,
    fedAdjustedBasisOnDisposition: Dollars,
    dispositionBasisDifference: Dollars,
    caGainLossOnDisposition: Dollars,
    fedGainLossOnDisposition: Dollars,
    dispositionGainDifference: Dollars,
    // § 17250(a)(3) grapevine rules
    caGrapevineQualifiesFor5Year: bool,
    caGrapevineRecoveryYears: int,
    caGrapevineAdsClassLifeYears: int,
    // § 17250(a)(7) QIP nonconformity (39-year recovery instead of federal 15-year QIP)
    caQipRecoveryYears: int,
    // § 17250(b) pollution control facility rule
    caPollutionAmortizationAllowed: bool
  )

  // ---------------------------------------------------------------------------
  // Clause-Atomic Statutory Functions & Predicates
  // ---------------------------------------------------------------------------

  // ca-3885a-inst-2025::sec::for-trucks-and-vans::b02
  // Do not use Form 3885A to report depreciation from federal Form 2106.
  function Clause_3885A_AllowedForActivity(f: Facts): bool {
    !f.isForm2106EmployeeBusinessExpense
  }

  // ca-3885a-face-2025::sec::face-part-i::b01 & line-8a-and-line-8b::b01
  // Passive activities route Form 3885A Lines 8a/8b & 14a/14b through FTB 3801 Side 2.
  function Clause_3885A_PartI_RoutesToForm3801(f: Facts): bool {
    f.isPassiveActivity
  }

  // ca-rtc-2025::sec::s17255::a
  // ca-3885a-inst-2025::sec::tangible-property-expense-worksheet::b01 (Line 1)
  // Maximum dollar limitation: $25,000 ($12,500 for MFS 50% split).
  function Clause_17255_a_MaxDollarLimit(f: Facts): Dollars {
    if f.filingStatus == MFS then CA_SEC179_MFS_MAX_DOLLAR_LIMIT
    else CA_SEC179_MAX_DOLLAR_LIMIT
  }

  // ca-rtc-2025::sec::s17255::b
  // ca-3885a-inst-2025::sec::tangible-property-expense-worksheet::b01 (Line 3)
  // Phase-out threshold: $200,000 (or $100,000 under rejected standalone MFS reading).
  function Clause_17255_b_PhaseoutThreshold(f: Facts, p: Policy): Dollars {
    if f.filingStatus == MFS && p.mfsCapRule == HalveBothStandalone
    then CA_SEC179_MFS_STANDALONE_THRESHOLD
    else CA_SEC179_PHASEOUT_THRESHOLD
  }

  // ca-rtc-2025::sec::s17255::b + IRC § 179(b)(4)(A) aggregation under AggregateThenHalveLimit
  function Clause_17255_b_AggregateCostForPhaseout(f: Facts, p: Policy): Dollars {
    if f.filingStatus == MFS && p.mfsCapRule == AggregateThenHalveLimit
    then f.sec179PropertyCost + f.spouseSec179PropertyCost
    else f.sec179PropertyCost
  }

  // ca-rtc-2025::sec::s17255::b
  // ca-3885a-inst-2025::sec::tangible-property-expense-worksheet::b01 (Line 4)
  // Reduction in limitation: dollar-for-dollar excess above threshold, floored at 0.
  function Clause_17255_b_ReductionInLimit(f: Facts, p: Policy): Dollars {
    Pos(Clause_17255_b_AggregateCostForPhaseout(f, p) - Clause_17255_b_PhaseoutThreshold(f, p))
  }

  // ca-rtc-2025::sec::s17255::a, ca-rtc-2025::sec::s17255::b
  // ca-3885a-inst-2025::sec::tangible-property-expense-worksheet::b01 (Line 5)
  // Dollar limitation for tax year, floored at 0.
  function Clause_17255_ab_DollarLimitation(f: Facts, p: Policy): Dollars {
    if f.filingStatus == MFS && p.mfsCapRule == AggregateThenHalveLimit
    then FloorDiv(Pos(CA_SEC179_MAX_DOLLAR_LIMIT - Clause_17255_b_ReductionInLimit(f, p)), 2)
    else Pos(Clause_17255_a_MaxDollarLimit(f) - Clause_17255_b_ReductionInLimit(f, p))
  }

  // ca-rtc-2025::sec::s17255::e, s17255::f, s17255::g, s17255::h
  // California does NOT conform to IRC § 179(d)(1)(A)(ii), § 179(e) disaster property,
  // CAA 2016 § 124, or TCJA 2017 § 13101 (no qualified real property expansion / higher cap).
  function Clause_17255_efgh_ExcludedExpansions(): Dollars {
    0
  }

  // ca-3885a-inst-2025::sec::tangible-property-expense-worksheet::b01 (Line 8)
  function Clause_3885A_WS_Line8_TotalElectedCost(f: Facts): Dollars {
    f.electedSec179Line6c + f.electedSec179ListedLine7
  }

  // ca-3885a-inst-2025::sec::tangible-property-expense-worksheet::b01 (Line 9)
  // Tentative deduction: smaller of Line 5 or Line 8.
  function Clause_3885A_WS_Line9_TentativeDeduction(f: Facts, p: Policy): Dollars {
    Min(Clause_17255_ab_DollarLimitation(f, p), Clause_3885A_WS_Line8_TotalElectedCost(f))
  }

  // ca-rtc-2025::sec::s17255::c
  // ca-3885a-inst-2025::sec::tangible-property-expense-worksheet::b01 (Line 10)
  // Carryover from 2024 (amount determined under law in effect when placed in service).
  function Clause_17255_c_PriorCarryover(f: Facts): Dollars {
    f.priorCarryover2024
  }

  // ca-3885a-inst-2025::sec::tangible-property-expense-worksheet::b01 (Line 11)
  // Smaller of business income (not less than zero) or Line 5.
  function Clause_3885A_WS_Line11_BusinessIncomeCap(f: Facts, p: Policy): Dollars {
    Min(Pos(f.businessIncome), Clause_17255_ab_DollarLimitation(f, p))
  }

  // ca-3885a-inst-2025::sec::tangible-property-expense-worksheet::b01 (Line 12)
  // ca-3885a-face-2025::sec::face-part-ii::b01 (Line 2)
  // Allowed CA Section 179 deduction: Min(Line 9 + Line 10, Line 11).
  function Clause_3885A_WS_Line12_Sec179Deduction(f: Facts, p: Policy): Dollars {
    Min(
      Clause_3885A_WS_Line9_TentativeDeduction(f, p) + Clause_17255_c_PriorCarryover(f),
      Clause_3885A_WS_Line11_BusinessIncomeCap(f, p)
    )
  }

  // ca-3885a-inst-2025::sec::tangible-property-expense-worksheet::b01 (Line 13)
  // Carryover of disallowed deduction to 2026: (Line 9 + Line 10) - Line 12.
  function Clause_3885A_WS_Line13_CarryoverTo2026(f: Facts, p: Policy): Dollars {
    (Clause_3885A_WS_Line9_TentativeDeduction(f, p) + Clause_17255_c_PriorCarryover(f))
      - Clause_3885A_WS_Line12_Sec179Deduction(f, p)
  }

  // ca-rtc-2025::sec::s17250::a-11 (IRC § 168(k) bonus depreciation N/A)
  // ca-rtc-2025::sec::s17250::a-12 (IRC § 168(l) biofuel plant special allowance N/A)
  // ca-rtc-2025::sec::s17250::a-13 (IRC § 168(m) reuse/recycling special allowance N/A)
  function Clause_17250_a11_BonusDepreciation(f: Facts): Dollars {
    if f.isBiofuelPlantProperty || f.isReuseRecyclingProperty || f.fedBonusDepreciation > 0 then 0 else 0
  }

  // ca-rtc-2025::sec::s17250::a-7 (IRC § 168(e)(6) 15-year QIP does not apply in CA; 39-year nonresidential real)
  function Clause_17250_a7_QipRecoveryYears(f: Facts): int {
    if f.isQualifiedImprovementProperty then 39 else 0
  }

  // ca-3885a-inst-2025::sec::line-3::b01
  // ca-3885a-inst-2025::sec::part-ii-election-to-expense-certain-tangible-property-irc-section-179::b01
  // Depreciable California basis after § 179 basis reduction (subject to CA3885A-BASIS-LIMIT).
  function Clause_3885A_Line3_DepreciableBasis(f: Facts, p: Policy): Dollars {
    match p.basisReductionRule
    case ReduceByTentativeSec179 =>
      Pos(f.caNewAssetCost - Clause_3885A_WS_Line9_TentativeDeduction(f, p))
    case ReduceByLiteralElectedCost =>
      Pos(f.caNewAssetCost - f.electedSec179Line6c)
  }

  // ca-3885a-face-2025::sec::face-part-iii::b01 (Line 6)
  // Total California depreciation: Line 2 (§ 179) + Line 4 + Line 5 (+ 0 bonus).
  function Clause_3885A_Line6_TotalCaDepreciation(f: Facts, p: Policy): Dollars {
    Clause_3885A_WS_Line12_Sec179Deduction(f, p)
      + f.caCurrentYearRegularDepr
      + f.caPriorAssetsDepr
      + Clause_17250_a11_BonusDepreciation(f)
  }

  // ca-3885a-face-2025::sec::face-part-iii::b01 (Line 8a)
  // ca-3885a-inst-2025::sec::line-8a-and-line-8b::b01
  // If CA > Fed, Schedule CA column B subtraction.
  function Clause_3885A_Line8a_CaMoreThanFed(f: Facts, p: Policy): Dollars {
    Pos(Clause_3885A_Line6_TotalCaDepreciation(f, p) - f.fedTotalDepreciation)
  }

  // ca-3885a-face-2025::sec::face-part-iii::b01 (Line 8b)
  // ca-3885a-inst-2025::sec::line-8a-and-line-8b::b01
  // If CA < Fed, Schedule CA column C addition.
  function Clause_3885A_Line8b_CaLessThanFed(f: Facts, p: Policy): Dollars {
    Pos(f.fedTotalDepreciation - Clause_3885A_Line6_TotalCaDepreciation(f, p))
  }

  // Signed Schedule CA depreciation adjustment: caDepreciation - fedDepreciation.
  // Negative when federal depreciation exceeds CA depreciation (CA addition).
  function Clause_SchedCA_SignedDeprAdj(f: Facts, p: Policy): Dollars {
    Clause_3885A_Line6_TotalCaDepreciation(f, p) - f.fedTotalDepreciation
  }

  // ca-3885a-face-2025::sec::face-part-iv::b01 (Line 12)
  function Clause_3885A_Line12_TotalCaAmortization(f: Facts): Dollars {
    f.caCurrentYearAmort + f.caPriorYearAmort
  }

  // ca-3885a-face-2025::sec::face-part-iv::b01 (Line 14a)
  // ca-3885a-inst-2025::sec::line-14a-and-line-14b::b01
  function Clause_3885A_Line14a_CaMoreThanFed(f: Facts): Dollars {
    Pos(Clause_3885A_Line12_TotalCaAmortization(f) - f.fedTotalAmortization)
  }

  // ca-3885a-face-2025::sec::face-part-iv::b01 (Line 14b)
  // ca-3885a-inst-2025::sec::line-14a-and-line-14b::b01
  function Clause_3885A_Line14b_CaLessThanFed(f: Facts): Dollars {
    Pos(f.fedTotalAmortization - Clause_3885A_Line12_TotalCaAmortization(f))
  }

  // Signed Schedule CA amortization adjustment: caAmortization - fedAmortization.
  function Clause_SchedCA_SignedAmortAdj(f: Facts): Dollars {
    Clause_3885A_Line12_TotalCaAmortization(f) - f.fedTotalAmortization
  }

  // Disposition basis & gain difference reconciliation (derived from CA vs Fed depr difference).
  function Clause_Disposition_CaAdjustedBasis(f: Facts): Dollars {
    if !f.hasDisposition then 0
    else f.disposedAssetOriginalCost - f.caPriorCumulativeDeprOnDisposed
  }

  function Clause_Disposition_FedAdjustedBasis(f: Facts): Dollars {
    if !f.hasDisposition then 0
    else f.disposedAssetOriginalCost - f.fedPriorCumulativeDeprOnDisposed
  }

  function Clause_Disposition_BasisDifference(f: Facts): Dollars {
    if !f.hasDisposition then 0
    else Clause_Disposition_CaAdjustedBasis(f) - Clause_Disposition_FedAdjustedBasis(f)
  }

  function Clause_Disposition_CaGainLoss(f: Facts): Dollars {
    if !f.hasDisposition then 0
    else f.dispositionSalePrice - Clause_Disposition_CaAdjustedBasis(f)
  }

  function Clause_Disposition_FedGainLoss(f: Facts): Dollars {
    if !f.hasDisposition then 0
    else f.dispositionSalePrice - Clause_Disposition_FedAdjustedBasis(f)
  }

  function Clause_Disposition_GainDifference(f: Facts): Dollars {
    if !f.hasDisposition then 0
    else Clause_Disposition_CaGainLoss(f) - Clause_Disposition_FedGainLoss(f)
  }

  // ca-rtc-2025::sec::s17250::a-3-A & s17250::a-3-C
  // Grapevines replaced in California vineyard due to phylloxera (>= 1992) or
  // Pierce's disease (>= 1997) with written pest certification qualify as 5-year property.
  function Clause_17250_a3_GrapevineQualifies5Year(f: Facts): bool {
    && f.grapevineInCalifornia
    && f.grapevineHasPestCertification
    && (
      (f.grapevineCause == Phylloxera && f.grapevineReplacementYear >= CA_GRAPEVINE_PHYLLOXERA_START_YEAR)
      || (f.grapevineCause == PiercesDisease && f.grapevineReplacementYear >= CA_GRAPEVINE_PIERCES_START_YEAR)
    )
  }

  // ca-rtc-2025::sec::s17250::a-3-A
  function Clause_17250_a3_GrapevineRecoveryYears(f: Facts): int {
    if Clause_17250_a3_GrapevineQualifies5Year(f) then CA_GRAPEVINE_MACRS_YEARS
    else CA_GRAPEVINE_DEFAULT_MACRS_YEARS
  }

  // ca-rtc-2025::sec::s17250::a-3-B
  function Clause_17250_a3_GrapevineAdsClassLife(f: Facts): int {
    if f.grapevineCause == NoGrapevineReplacement then 0
    else CA_GRAPEVINE_ADS_CLASS_LIFE_YEARS
  }

  // ca-rtc-2025::sec::s17250::b
  // IRC § 169 pollution control facility amortization allowed ONLY for CA facilities
  // certified by State Air Resources Board or State Water Resources Control Board.
  function Clause_17250_b_PollutionControlAllowed(f: Facts): bool {
    f.pollutionLocation == InCalifornia && f.pollutionHasCaCertifyingAuthority
  }

  // ---------------------------------------------------------------------------
  // Canonical Expected Return, Declarative Spec, and Runtime Checker
  // ---------------------------------------------------------------------------

  function ExpectedReturn(f: Facts, p: Policy): ReturnSnapshot {
    ReturnSnapshot(
      form3885aAllowedForActivity := Clause_3885A_AllowedForActivity(f),
      routesToForm3801 := Clause_3885A_PartI_RoutesToForm3801(f),
      wsLine1MaxDollarLimit := Clause_17255_a_MaxDollarLimit(f),
      wsLine3ThresholdCost := Clause_17255_b_PhaseoutThreshold(f, p),
      wsLine4ReductionInLimit := Clause_17255_b_ReductionInLimit(f, p),
      wsLine5DollarLimitation := Clause_17255_ab_DollarLimitation(f, p),
      wsLine8TotalElectedCost := Clause_3885A_WS_Line8_TotalElectedCost(f),
      wsLine9TentativeDeduction := Clause_3885A_WS_Line9_TentativeDeduction(f, p),
      wsLine10PriorCarryover := Clause_17255_c_PriorCarryover(f),
      wsLine11BusinessIncomeCap := Clause_3885A_WS_Line11_BusinessIncomeCap(f, p),
      wsLine12Sec179Deduction := Clause_3885A_WS_Line12_Sec179Deduction(f, p),
      wsLine13CarryoverTo2026 := Clause_3885A_WS_Line13_CarryoverTo2026(f, p),
      caExcludedSec179ExpansionAmount := Clause_17255_efgh_ExcludedExpansions(),
      caBonusDepreciation := Clause_17250_a11_BonusDepreciation(f),
      caNewAssetDepreciableBasis := Clause_3885A_Line3_DepreciableBasis(f, p),
      line4CaCurrentYearRegularDepr := f.caCurrentYearRegularDepr,
      line5CaPriorAssetsDepr := f.caPriorAssetsDepr,
      line6TotalCaDepreciation := Clause_3885A_Line6_TotalCaDepreciation(f, p),
      line7TotalFedDepreciation := f.fedTotalDepreciation,
      line8aCaMoreThanFed := Clause_3885A_Line8a_CaMoreThanFed(f, p),
      line8bCaLessThanFed := Clause_3885A_Line8b_CaLessThanFed(f, p),
      signedScheduleCaDeprAdj := Clause_SchedCA_SignedDeprAdj(f, p),
      line12TotalCaAmortization := Clause_3885A_Line12_TotalCaAmortization(f),
      line13TotalFedAmortization := f.fedTotalAmortization,
      line14aCaMoreThanFed := Clause_3885A_Line14a_CaMoreThanFed(f),
      line14bCaLessThanFed := Clause_3885A_Line14b_CaLessThanFed(f),
      signedScheduleCaAmortAdj := Clause_SchedCA_SignedAmortAdj(f),
      caAdjustedBasisOnDisposition := Clause_Disposition_CaAdjustedBasis(f),
      fedAdjustedBasisOnDisposition := Clause_Disposition_FedAdjustedBasis(f),
      dispositionBasisDifference := Clause_Disposition_BasisDifference(f),
      caGainLossOnDisposition := Clause_Disposition_CaGainLoss(f),
      fedGainLossOnDisposition := Clause_Disposition_FedGainLoss(f),
      dispositionGainDifference := Clause_Disposition_GainDifference(f),
      caGrapevineQualifiesFor5Year := Clause_17250_a3_GrapevineQualifies5Year(f),
      caGrapevineRecoveryYears := Clause_17250_a3_GrapevineRecoveryYears(f),
      caGrapevineAdsClassLifeYears := Clause_17250_a3_GrapevineAdsClassLife(f),
      caQipRecoveryYears := Clause_17250_a7_QipRecoveryYears(f),
      caPollutionAmortizationAllowed := Clause_17250_b_PollutionControlAllowed(f)
    )
  }

  predicate ReturnObeys_CA_Depreciation(f: Facts, p: Policy, r: ReturnSnapshot) {
    ValidFacts(f) && r == ExpectedReturn(f, p)
  }

  // Typed violation-appending helpers
  function CheckEq(
    clause: string,
    reason: string,
    expected: Dollars,
    actual: Dollars
  ): seq<ClauseViolation>
    ensures |CheckEq(clause, reason, expected, actual)| == 0 <==> actual == expected
  {
    if actual == expected then []
    else [ClauseViolation("CA RTC 17250/17255", clause, reason, expected, actual)]
  }

  function CheckCond(
    clause: string,
    reason: string,
    ok: bool,
    expected: Dollars,
    actual: Dollars
  ): seq<ClauseViolation>
    ensures |CheckCond(clause, reason, ok, expected, actual)| == 0 <==> ok
  {
    if ok then []
    else [ClauseViolation("CA RTC 17250/17255", clause, reason, expected, actual)]
  }

  function Check_CA_Depreciation(
    f: Facts,
    p: Policy,
    r: ReturnSnapshot
  ): seq<ClauseViolation>
    ensures |Check_CA_Depreciation(f, p, r)| == 0 ==> ReturnObeys_CA_Depreciation(f, p, r)
    ensures ReturnObeys_CA_Depreciation(f, p, r) ==> |Check_CA_Depreciation(f, p, r)| == 0
  {
    var e := ExpectedReturn(f, p);
    CheckCond("valid_facts", "Input facts satisfy non-negativity and Sec. 179 election bounds", ValidFacts(f), 1, 0)
    + CheckCond(CaSourceIds.CORPUS_ca_3885a_inst_2025__for_trucks_and_vans__b02, "Form 3885A cannot be used for Form 2106 employee business expenses", r.form3885aAllowedForActivity == e.form3885aAllowedForActivity, if e.form3885aAllowedForActivity then 1 else 0, if r.form3885aAllowedForActivity then 1 else 0)
    + CheckCond(CaSourceIds.CORPUS_ca_3885a_face_2025__face_part_i__b01, "Form 3885A Part I passive/nonpassive FTB 3801 routing flag mismatch", r.routesToForm3801 == e.routesToForm3801, if e.routesToForm3801 then 1 else 0, if r.routesToForm3801 then 1 else 0)
    + CheckEq(CaSourceIds.CA_RTC_s17255__a, "WS Line 1: CA Sec. 179 maximum dollar limit ($25,000; $12,500 MFS)", e.wsLine1MaxDollarLimit, r.wsLine1MaxDollarLimit)
    + CheckEq(CaSourceIds.CA_RTC_s17255__b + "#line3", "WS Line 3: CA Sec. 179 phase-out threshold ($200,000)", e.wsLine3ThresholdCost, r.wsLine3ThresholdCost)
    + CheckEq(CaSourceIds.CA_RTC_s17255__b + "#line4", "WS Line 4: CA Sec. 179 dollar-for-dollar reduction in limit", e.wsLine4ReductionInLimit, r.wsLine4ReductionInLimit)
    + CheckEq(CaSourceIds.CA_RTC_s17255__a + "; " + CaSourceIds.CA_RTC_s17255__b + "#line5", "WS Line 5: CA Sec. 179 dollar limitation for tax year", e.wsLine5DollarLimitation, r.wsLine5DollarLimitation)
    + CheckEq(CaSourceIds.CORPUS_ca_3885a_inst_2025__tangible_property_expense_worksheet__b01 + "#line8", "WS Line 8: Total elected Sec. 179 cost (Line 6(c) + Line 7)", e.wsLine8TotalElectedCost, r.wsLine8TotalElectedCost)
    + CheckEq(CaSourceIds.CORPUS_ca_3885a_inst_2025__tangible_property_expense_worksheet__b01 + "#line9", "WS Line 9: Tentative Sec. 179 deduction = Min(Line 5, Line 8)", e.wsLine9TentativeDeduction, r.wsLine9TentativeDeduction)
    + CheckEq(CaSourceIds.CA_RTC_s17255__c + "#line10", "WS Line 10: Prior-year (2024) disallowed Sec. 179 carryover", e.wsLine10PriorCarryover, r.wsLine10PriorCarryover)
    + CheckEq(CaSourceIds.CORPUS_ca_3885a_inst_2025__tangible_property_expense_worksheet__b01 + "#line11", "WS Line 11: Business income limitation = Min(Pos(businessIncome), Line 5)", e.wsLine11BusinessIncomeCap, r.wsLine11BusinessIncomeCap)
    + CheckEq(CaSourceIds.CORPUS_ca_3885a_face_2025__face_part_ii__b01 + "; " + CaSourceIds.CORPUS_ca_3885a_inst_2025__tangible_property_expense_worksheet__b01 + "#line12", "WS Line 12 / Form 3885A Line 2: Allowed CA Sec. 179 deduction", e.wsLine12Sec179Deduction, r.wsLine12Sec179Deduction)
    + CheckEq(CaSourceIds.CORPUS_ca_3885a_inst_2025__tangible_property_expense_worksheet__b01 + "#line13", "WS Line 13: Carryover of disallowed Sec. 179 deduction to 2026", e.wsLine13CarryoverTo2026, r.wsLine13CarryoverTo2026)
    + CheckEq(CaSourceIds.CA_RTC_s17255__e + "; " + CaSourceIds.CA_RTC_s17255__f + "; " + CaSourceIds.CA_RTC_s17255__g + "; " + CaSourceIds.CA_RTC_s17255__h, "No CA Sec. 179 deduction for disallowed federal expansions (QRP / disaster)", e.caExcludedSec179ExpansionAmount, r.caExcludedSec179ExpansionAmount)
    + CheckEq(CaSourceIds.CA_RTC_s17250__a_11 + "; " + CaSourceIds.CA_RTC_s17250__a_12 + "; " + CaSourceIds.CA_RTC_s17250__a_13, "CA does not conform to IRC 168(k)/(l)/(m) bonus/special allowance (0% allowed)", e.caBonusDepreciation, r.caBonusDepreciation)
    + CheckEq(CaSourceIds.CORPUS_ca_3885a_inst_2025__line_3__b01, "CA depreciable basis of new assets after Sec. 179 reduction", e.caNewAssetDepreciableBasis, r.caNewAssetDepreciableBasis)
    + CheckEq(CaSourceIds.CORPUS_ca_3885a_face_2025__face_part_iii__b01 + "#line4", "Line 4: CA current-year regular depreciation", e.line4CaCurrentYearRegularDepr, r.line4CaCurrentYearRegularDepr)
    + CheckEq(CaSourceIds.CORPUS_ca_3885a_face_2025__face_part_iii__b01 + "#line5", "Line 5: CA depreciation for pre-2025 assets", e.line5CaPriorAssetsDepr, r.line5CaPriorAssetsDepr)
    + CheckEq(CaSourceIds.CORPUS_ca_3885a_face_2025__face_part_iii__b01 + "#line6", "Line 6: Total CA depreciation (Line 2 + Line 4 + Line 5 + 0 bonus)", e.line6TotalCaDepreciation, r.line6TotalCaDepreciation)
    + CheckEq(CaSourceIds.CORPUS_ca_3885a_face_2025__face_part_iii__b01 + "#line7", "Line 7: Total federal depreciation (Form 4562, line 22)", e.line7TotalFedDepreciation, r.line7TotalFedDepreciation)
    + CheckEq(CaSourceIds.CORPUS_ca_3885a_face_2025__face_part_iii__b01 + "; " + CaSourceIds.CORPUS_ca_3885a_inst_2025__line_8a_and_line_8b__b01 + "#line8a", "Line 8a: CA depreciation exceeding federal (Schedule CA col B)", e.line8aCaMoreThanFed, r.line8aCaMoreThanFed)
    + CheckEq(CaSourceIds.CORPUS_ca_3885a_face_2025__face_part_iii__b01 + "; " + CaSourceIds.CORPUS_ca_3885a_inst_2025__line_8a_and_line_8b__b01 + "#line8b", "Line 8b: Federal depreciation exceeding CA (Schedule CA col C)", e.line8bCaLessThanFed, r.line8bCaLessThanFed)
    + CheckEq(CaSourceIds.CORPUS_ca_3885a_inst_2025__line_8a_and_line_8b__b01 + "#depr_adj", "Signed Schedule CA depreciation adjustment (CA - Fed)", e.signedScheduleCaDeprAdj, r.signedScheduleCaDeprAdj)
    + CheckEq(CaSourceIds.CORPUS_ca_3885a_face_2025__face_part_iv__b01 + "#line12", "Line 12: Total CA amortization (Line 10 + Line 11)", e.line12TotalCaAmortization, r.line12TotalCaAmortization)
    + CheckEq(CaSourceIds.CORPUS_ca_3885a_face_2025__face_part_iv__b01 + "#line13", "Line 13: Total federal amortization (Form 4562, line 44)", e.line13TotalFedAmortization, r.line13TotalFedAmortization)
    + CheckEq(CaSourceIds.CORPUS_ca_3885a_face_2025__face_part_iv__b01 + "; " + CaSourceIds.CORPUS_ca_3885a_inst_2025__line_14a_and_line_14b__b01 + "#line14a", "Line 14a: CA amortization exceeding federal (Schedule CA col B)", e.line14aCaMoreThanFed, r.line14aCaMoreThanFed)
    + CheckEq(CaSourceIds.CORPUS_ca_3885a_face_2025__face_part_iv__b01 + "; " + CaSourceIds.CORPUS_ca_3885a_inst_2025__line_14a_and_line_14b__b01 + "#line14b", "Line 14b: Federal amortization exceeding CA (Schedule CA col C)", e.line14bCaLessThanFed, r.line14bCaLessThanFed)
    + CheckEq(CaSourceIds.CORPUS_ca_3885a_inst_2025__line_14a_and_line_14b__b01 + "#amort_adj", "Signed Schedule CA amortization adjustment (CA - Fed)", e.signedScheduleCaAmortAdj, r.signedScheduleCaAmortAdj)
    + CheckEq(CaSourceIds.CA_RTC_s17250__a + "; " + CaSourceIds.CA_RTC_s18031__text + "#ca_basis", "CA adjusted basis on disposition", e.caAdjustedBasisOnDisposition, r.caAdjustedBasisOnDisposition)
    + CheckEq(CaSourceIds.CA_RTC_s17250__a + "; " + CaSourceIds.CA_RTC_s18031__text + "#fed_basis", "Federal adjusted basis on disposition", e.fedAdjustedBasisOnDisposition, r.fedAdjustedBasisOnDisposition)
    + CheckEq(CaSourceIds.CA_RTC_s17250__a + "; " + CaSourceIds.CA_RTC_s18031__text + "#basis_diff", "Disposition basis difference (CA basis - Fed basis)", e.dispositionBasisDifference, r.dispositionBasisDifference)
    + CheckEq(CaSourceIds.CA_RTC_s17250__a + "; " + CaSourceIds.CA_RTC_s18031__text + "#ca_gain_loss", "CA gain/loss on disposition", e.caGainLossOnDisposition, r.caGainLossOnDisposition)
    + CheckEq(CaSourceIds.CA_RTC_s17250__a + "; " + CaSourceIds.CA_RTC_s18031__text + "#fed_gain_loss", "Federal gain/loss on disposition", e.fedGainLossOnDisposition, r.fedGainLossOnDisposition)
    + CheckEq(CaSourceIds.CA_RTC_s17250__a + "; " + CaSourceIds.CA_RTC_s18031__text + "#gain_diff", "Disposition gain/loss difference (CA gain/loss - Fed gain/loss)", e.dispositionGainDifference, r.dispositionGainDifference)
    + CheckCond(CaSourceIds.CA_RTC_s17250__a_3_A + "; " + CaSourceIds.CA_RTC_s17250__a_3_C, "Grapevine 5-year eligibility requires CA vineyard, valid date, and written pest certification", r.caGrapevineQualifiesFor5Year == e.caGrapevineQualifiesFor5Year, if e.caGrapevineQualifiesFor5Year then 1 else 0, if r.caGrapevineQualifiesFor5Year then 1 else 0)
    + CheckEq(CaSourceIds.CA_RTC_s17250__a_3_A, "Grapevine CA MACRS recovery years (5 if qualifying else 10)", e.caGrapevineRecoveryYears, r.caGrapevineRecoveryYears)
    + CheckEq(CaSourceIds.CA_RTC_s17250__a_3_B, "Grapevine CA ADS class life (10 years if replaced)", e.caGrapevineAdsClassLifeYears, r.caGrapevineAdsClassLifeYears)
    + CheckEq(CaSourceIds.CA_RTC_s17250__a_7, "CA does not conform to IRC 168(e)(6) 15-year QIP (39-year nonresidential real)", e.caQipRecoveryYears, r.caQipRecoveryYears)
    + CheckCond(CaSourceIds.CA_RTC_s17250__b, "IRC 169 pollution control amortization allowed only in CA with CARB/SWRCB certification", r.caPollutionAmortizationAllowed == e.caPollutionAmortizationAllowed, if e.caPollutionAmortizationAllowed then 1 else 0, if r.caPollutionAmortizationAllowed then 1 else 0)
  }

  function Check_CA_Depreciation_Default(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_CA_Depreciation_Default(f, r)| == 0 ==> ReturnObeys_CA_Depreciation(f, DEFAULT_POLICY, r)
  {
    Check_CA_Depreciation(f, DEFAULT_POLICY, r)
  }

  // ---------------------------------------------------------------------------
  // Machine-Checked Z3 Theorems (Lemmas)
  // ---------------------------------------------------------------------------

  // 1. Uniqueness (zero loophole): at most one ReturnSnapshot satisfies the statute.
  lemma Lemma_Uniqueness(f: Facts, p: Policy, r1: ReturnSnapshot, r2: ReturnSnapshot)
    requires ReturnObeys_CA_Depreciation(f, p, r1)
    requires ReturnObeys_CA_Depreciation(f, p, r2)
    ensures r1 == r2
  {}

  // 2. Complete CA § 179 phase-out at $225,000 placed in service (all filing statuses & policies).
  lemma Lemma_Sec179_CompletePhaseoutAt225k(f: Facts, p: Policy)
    requires ValidFacts(f)
    requires f.sec179PropertyCost >= CA_SEC179_FULL_PHASEOUT_COST
    ensures Clause_17255_ab_DollarLimitation(f, p) == 0
    ensures Clause_3885A_WS_Line9_TentativeDeduction(f, p) == 0
    ensures Clause_3885A_WS_Line11_BusinessIncomeCap(f, p) == 0
    ensures Clause_3885A_WS_Line12_Sec179Deduction(f, p) == 0
    ensures Clause_3885A_WS_Line13_CarryoverTo2026(f, p) == f.priorCarryover2024
  {}

  // 3. Exact § 179 conservation: allowed + carryover == tentative + priorCarryover.
  lemma Lemma_Sec179_Conservation(f: Facts, p: Policy, r: ReturnSnapshot)
    requires ReturnObeys_CA_Depreciation(f, p, r)
    ensures r.wsLine12Sec179Deduction + r.wsLine13CarryoverTo2026
            == r.wsLine9TentativeDeduction + r.wsLine10PriorCarryover
  {}

  // 4. Non-negativity and statutory upper/lower bounds on CA § 179.
  lemma Lemma_Sec179_NonNegAndStatutoryBounds(f: Facts, p: Policy, r: ReturnSnapshot)
    requires ReturnObeys_CA_Depreciation(f, p, r)
    ensures 0 <= r.wsLine5DollarLimitation <= r.wsLine1MaxDollarLimit <= CA_SEC179_MAX_DOLLAR_LIMIT
    ensures f.filingStatus == MFS ==> r.wsLine5DollarLimitation <= CA_SEC179_MFS_MAX_DOLLAR_LIMIT
    ensures 0 <= r.wsLine9TentativeDeduction <= r.wsLine5DollarLimitation
    ensures 0 <= r.wsLine12Sec179Deduction <= r.wsLine5DollarLimitation
    ensures 0 <= r.wsLine12Sec179Deduction <= Pos(f.businessIncome)
    ensures 0 <= r.wsLine13CarryoverTo2026
    ensures 0 <= r.line6TotalCaDepreciation
  {}

  // 5. Zero California bonus depreciation (§ 17250(a)(11)) and no § 179 expansion (§ 17255(e)-(h)).
  lemma Lemma_ZeroCaBonusAndNoExpansion(f: Facts, p: Policy, r: ReturnSnapshot)
    requires ReturnObeys_CA_Depreciation(f, p, r)
    ensures r.caBonusDepreciation == 0
    ensures r.caExcludedSec179ExpansionAmount == 0
    ensures r.line6TotalCaDepreciation == r.wsLine12Sec179Deduction + f.caCurrentYearRegularDepr + f.caPriorAssetsDepr
  {}

  // 6. Schedule CA Form 3885A Line 8a/8b (and 14a/14b) partition & sign theorem.
  lemma Lemma_ScheduleCaPartitionAndSign(f: Facts, p: Policy, r: ReturnSnapshot)
    requires ReturnObeys_CA_Depreciation(f, p, r)
    ensures r.line8aCaMoreThanFed >= 0 && r.line8bCaLessThanFed >= 0
    ensures r.line8aCaMoreThanFed == 0 || r.line8bCaLessThanFed == 0
    ensures r.signedScheduleCaDeprAdj == r.line8aCaMoreThanFed - r.line8bCaLessThanFed
    ensures r.line14aCaMoreThanFed >= 0 && r.line14bCaLessThanFed >= 0
    ensures r.line14aCaMoreThanFed == 0 || r.line14bCaLessThanFed == 0
    ensures r.signedScheduleCaAmortAdj == r.line14aCaMoreThanFed - r.line14bCaLessThanFed
  {}

  // 7. Disposition basis & gain difference exact mirror theorem:
  //    Lower CA depreciation during ownership => higher CA basis => lower CA gain on sale.
  lemma Lemma_DispositionBasisAndGainMirror(f: Facts, p: Policy, r: ReturnSnapshot)
    requires ReturnObeys_CA_Depreciation(f, p, r)
    requires f.hasDisposition
    ensures r.dispositionBasisDifference == f.fedPriorCumulativeDeprOnDisposed - f.caPriorCumulativeDeprOnDisposed
    ensures r.dispositionGainDifference == -r.dispositionBasisDifference
    ensures r.dispositionGainDifference == f.caPriorCumulativeDeprOnDisposed - f.fedPriorCumulativeDeprOnDisposed
  {}

  // 8. Monotonicity: higher § 179 property placed in service cannot increase the dollar limitation.
  lemma Lemma_Sec179_LimitAntitoneInCost(f1: Facts, f2: Facts, p: Policy)
    requires ValidFacts(f1) && ValidFacts(f2)
    requires f1.filingStatus == f2.filingStatus
    requires f1.spouseSec179PropertyCost == f2.spouseSec179PropertyCost
    requires f1.sec179PropertyCost <= f2.sec179PropertyCost
    ensures Clause_17255_ab_DollarLimitation(f2, p) <= Clause_17255_ab_DollarLimitation(f1, p)
  {}

  // 9. Conflict-1 (CA3885A-MFS-SPLIT) divergence witness.
  lemma Lemma_MfsCapRule_Diverges()
    ensures exists f: Facts ::
      ValidFacts(f)
      && f.filingStatus == MFS
      && f.sec179PropertyCost == 150_000
      && f.spouseSec179PropertyCost == 0
      && Clause_17255_ab_DollarLimitation(f, Policy(AggregateThenHalveLimit, ReduceByTentativeSec179)) == 12_500
      && Clause_17255_ab_DollarLimitation(f, Policy(HalveBothStandalone, ReduceByTentativeSec179)) == 0
      && Clause_17255_ab_DollarLimitation(f, Policy(AggregateThenHalveLimit, ReduceByTentativeSec179))
         != Clause_17255_ab_DollarLimitation(f, Policy(HalveBothStandalone, ReduceByTentativeSec179))
  {
    var sample := Facts(
      filingStatus := MFS,
      isPassiveActivity := false,
      isForm2106EmployeeBusinessExpense := false,
      sec179PropertyCost := 150_000,
      spouseSec179PropertyCost := 0,
      electedSec179Line6c := 12_500,
      electedSec179ListedLine7 := 0,
      qualifiedRealPropertyExpansionCost := 0,
      qualifiedDisasterPropertyCost := 0,
      priorCarryover2024 := 0,
      businessIncome := 100_000,
      caNewAssetCost := 150_000,
      caCurrentYearRegularDepr := 0,
      caPriorAssetsDepr := 0,
      fedBonusDepreciation := 0,
      fedTotalDepreciation := 0,
      caCurrentYearAmort := 0,
      caPriorYearAmort := 0,
      fedTotalAmortization := 0,
      hasDisposition := false,
      disposedAssetOriginalCost := 0,
      caPriorCumulativeDeprOnDisposed := 0,
      fedPriorCumulativeDeprOnDisposed := 0,
      dispositionSalePrice := 0,
      grapevineCause := NoGrapevineReplacement,
      grapevineReplacementYear := 0,
      grapevineInCalifornia := false,
      grapevineHasPestCertification := false,
      isQualifiedImprovementProperty := false,
      isBiofuelPlantProperty := false,
      isReuseRecyclingProperty := false,
      pollutionLocation := NotPollutionControl,
      pollutionHasCaCertifyingAuthority := false
    );
    assert ValidFacts(sample);
    assert Clause_17255_ab_DollarLimitation(sample, Policy(AggregateThenHalveLimit, ReduceByTentativeSec179)) == 12_500;
    assert Clause_17255_ab_DollarLimitation(sample, Policy(HalveBothStandalone, ReduceByTentativeSec179)) == 0;
  }

  // 10. Conflict-1 (CA3885A-MFS-SPLIT) boundary/equivalence proof outside conflict zone.
  lemma Lemma_MfsCapRule_AgreesOutsideConflictZone(f: Facts, br: BasisReductionRule)
    requires ValidFacts(f)
    requires f.filingStatus != MFS || f.spouseSec179PropertyCost == f.sec179PropertyCost
    ensures Clause_17255_ab_DollarLimitation(f, Policy(AggregateThenHalveLimit, br))
            == Clause_17255_ab_DollarLimitation(f, Policy(HalveBothStandalone, br))
  {}

  // 11. Conflict-2 (CA3885A-BASIS-LIMIT) divergence witness.
  lemma Lemma_BasisRule_Diverges()
    ensures exists f: Facts ::
      ValidFacts(f)
      && f.filingStatus == Single
      && f.sec179PropertyCost == 100_000
      && f.caNewAssetCost == 100_000
      && f.electedSec179Line6c == 50_000
      && Clause_3885A_Line3_DepreciableBasis(f, Policy(AggregateThenHalveLimit, ReduceByTentativeSec179)) == 75_000
      && Clause_3885A_Line3_DepreciableBasis(f, Policy(AggregateThenHalveLimit, ReduceByLiteralElectedCost)) == 50_000
      && Clause_3885A_Line3_DepreciableBasis(f, Policy(AggregateThenHalveLimit, ReduceByTentativeSec179))
         != Clause_3885A_Line3_DepreciableBasis(f, Policy(AggregateThenHalveLimit, ReduceByLiteralElectedCost))
  {
    var sample := Facts(
      filingStatus := Single,
      isPassiveActivity := false,
      isForm2106EmployeeBusinessExpense := false,
      sec179PropertyCost := 100_000,
      spouseSec179PropertyCost := 0,
      electedSec179Line6c := 50_000,
      electedSec179ListedLine7 := 0,
      qualifiedRealPropertyExpansionCost := 0,
      qualifiedDisasterPropertyCost := 0,
      priorCarryover2024 := 0,
      businessIncome := 100_000,
      caNewAssetCost := 100_000,
      caCurrentYearRegularDepr := 0,
      caPriorAssetsDepr := 0,
      fedBonusDepreciation := 0,
      fedTotalDepreciation := 0,
      caCurrentYearAmort := 0,
      caPriorYearAmort := 0,
      fedTotalAmortization := 0,
      hasDisposition := false,
      disposedAssetOriginalCost := 0,
      caPriorCumulativeDeprOnDisposed := 0,
      fedPriorCumulativeDeprOnDisposed := 0,
      dispositionSalePrice := 0,
      grapevineCause := NoGrapevineReplacement,
      grapevineReplacementYear := 0,
      grapevineInCalifornia := false,
      grapevineHasPestCertification := false,
      isQualifiedImprovementProperty := false,
      isBiofuelPlantProperty := false,
      isReuseRecyclingProperty := false,
      pollutionLocation := NotPollutionControl,
      pollutionHasCaCertifyingAuthority := false
    );
    assert ValidFacts(sample);
    assert Clause_3885A_Line3_DepreciableBasis(sample, Policy(AggregateThenHalveLimit, ReduceByTentativeSec179)) == 75_000;
    assert Clause_3885A_Line3_DepreciableBasis(sample, Policy(AggregateThenHalveLimit, ReduceByLiteralElectedCost)) == 50_000;
  }

  // 12. Conflict-2 (CA3885A-BASIS-LIMIT) boundary/equivalence proof outside conflict zone.
  lemma Lemma_BasisRule_AgreesWhenWithinDollarLimit(f: Facts, mc: MfsCapRule)
    requires ValidFacts(f)
    requires f.electedSec179ListedLine7 == 0
    requires f.electedSec179Line6c <= Clause_17255_ab_DollarLimitation(f, Policy(mc, ReduceByTentativeSec179))
    ensures Clause_3885A_Line3_DepreciableBasis(f, Policy(mc, ReduceByTentativeSec179))
            == Clause_3885A_Line3_DepreciableBasis(f, Policy(mc, ReduceByLiteralElectedCost))
  {}

  // 13. R&TC § 17250(a)(3)(C): Grapevine 5-year recovery requires written pest certification.
  lemma Lemma_Grapevine_RequiresCertification(f: Facts)
    requires !f.grapevineHasPestCertification
    ensures !Clause_17250_a3_GrapevineQualifies5Year(f)
    ensures Clause_17250_a3_GrapevineRecoveryYears(f) == CA_GRAPEVINE_DEFAULT_MACRS_YEARS
  {}

  // 14. R&TC § 17250(b)(1): IRC § 169 pollution control amortization disallowed outside California.
  lemma Lemma_PollutionControl_CaliforniaOnly(f: Facts)
    requires f.pollutionLocation != InCalifornia
    ensures !Clause_17250_b_PollutionControlAllowed(f)
  {}

  // ---------------------------------------------------------------------------
  // Statutory Subdivision Coverage & Citation Traceability
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<TaxCore.ClauseCitation> {
    [
      ClauseCitation("Clause_3885A_AllowedForActivity", [CaSourceIds.CORPUS_ca_3885a_inst_2025__for_trucks_and_vans__b02]),
      ClauseCitation("Clause_3885A_PartI_RoutesToForm3801", [
        CaSourceIds.CORPUS_ca_3885a_face_2025__face_part_i__b01,
        CaSourceIds.CORPUS_ca_3885a_inst_2025__line_8a_and_line_8b__b01
      ]),
      ClauseCitation("Clause_17255_a_MaxDollarLimit", [
        CaSourceIds.CA_RTC_s17255__a,
        CaSourceIds.CORPUS_ca_3885a_inst_2025__tangible_property_expense_worksheet__b01
      ]),
      ClauseCitation("Clause_17255_b_PhaseoutThreshold", [
        CaSourceIds.CA_RTC_s17255__b,
        CaSourceIds.CORPUS_ca_3885a_inst_2025__tangible_property_expense_worksheet__b01
      ]),
      ClauseCitation("Clause_17255_b_ReductionInLimit", [CaSourceIds.CA_RTC_s17255__b]),
      ClauseCitation("Clause_17255_ab_DollarLimitation", [CaSourceIds.CA_RTC_s17255__a, CaSourceIds.CA_RTC_s17255__b]),
      ClauseCitation("Clause_17255_c_PriorCarryover", [
        CaSourceIds.CA_RTC_s17255__c,
        CaSourceIds.CORPUS_ca_3885a_inst_2025__tangible_property_expense_worksheet__b01
      ]),
      ClauseCitation("Clause_17255_efgh_ExcludedExpansions", [
        CaSourceIds.CA_RTC_s17255__e,
        CaSourceIds.CA_RTC_s17255__f,
        CaSourceIds.CA_RTC_s17255__g,
        CaSourceIds.CA_RTC_s17255__h
      ]),
      ClauseCitation("Clause_3885A_WS_Line12_Sec179Deduction", [
        CaSourceIds.CORPUS_ca_3885a_face_2025__face_part_ii__b01,
        CaSourceIds.CORPUS_ca_3885a_inst_2025__tangible_property_expense_worksheet__b01
      ]),
      ClauseCitation("Clause_17250_a11_BonusDepreciation", [
        CaSourceIds.CA_RTC_s17250__a,
        CaSourceIds.CA_RTC_s17250__a_11,
        CaSourceIds.CA_RTC_s17250__a_12,
        CaSourceIds.CA_RTC_s17250__a_13
      ]),
      ClauseCitation("Clause_17250_a7_QipRecoveryYears", [CaSourceIds.CA_RTC_s17250__a_7]),
      ClauseCitation("Clause_3885A_Line3_DepreciableBasis", [
        CaSourceIds.CORPUS_ca_3885a_inst_2025__line_3__b01,
        CaSourceIds.CORPUS_ca_3885a_inst_2025__part_ii_election_to_expense_certain_tangible_property_irc_section_179__b01
      ]),
      ClauseCitation("Clause_3885A_Line6_TotalCaDepreciation", [CaSourceIds.CORPUS_ca_3885a_face_2025__face_part_iii__b01]),
      ClauseCitation("Clause_3885A_Line8a_CaMoreThanFed", [
        CaSourceIds.CORPUS_ca_3885a_face_2025__face_part_iii__b01,
        CaSourceIds.CORPUS_ca_3885a_inst_2025__line_8a_and_line_8b__b01
      ]),
      ClauseCitation("Clause_3885A_Line8b_CaLessThanFed", [
        CaSourceIds.CORPUS_ca_3885a_face_2025__face_part_iii__b01,
        CaSourceIds.CORPUS_ca_3885a_inst_2025__line_8a_and_line_8b__b01
      ]),
      ClauseCitation("Clause_3885A_Line12_TotalCaAmortization", [CaSourceIds.CORPUS_ca_3885a_face_2025__face_part_iv__b01]),
      ClauseCitation("Clause_3885A_Line14a_CaMoreThanFed", [
        CaSourceIds.CORPUS_ca_3885a_face_2025__face_part_iv__b01,
        CaSourceIds.CORPUS_ca_3885a_inst_2025__line_14a_and_line_14b__b01
      ]),
      ClauseCitation("Clause_3885A_Line14b_CaLessThanFed", [
        CaSourceIds.CORPUS_ca_3885a_face_2025__face_part_iv__b01,
        CaSourceIds.CORPUS_ca_3885a_inst_2025__line_14a_and_line_14b__b01
      ]),
      ClauseCitation("Clause_17250_a3_GrapevineQualifies5Year", [CaSourceIds.CA_RTC_s17250__a_3_A, CaSourceIds.CA_RTC_s17250__a_3_C]),
      ClauseCitation("Clause_17250_a3_GrapevineRecoveryYears", [CaSourceIds.CA_RTC_s17250__a_3_A]),
      ClauseCitation("Clause_17250_a3_GrapevineAdsClassLife", [CaSourceIds.CA_RTC_s17250__a_3_B]),
      ClauseCitation("Clause_17250_b_PollutionControlAllowed", [CaSourceIds.CA_RTC_s17250__b])
    ]
  }

  function Coverage(): TaxCore.ModuleCoverage {
    ModuleCoverage(
      moduleName := "CA_RTC_17250_Depreciation",
      coveredSections := [CaSourceIds.SEC_CA_RTC_s17250, CaSourceIds.SEC_CA_RTC_s17255],
      clauseCitations := ClauseCitations(),
      outOfScope := [
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17250__a_1, "Cross-reference mapping IRC § 168 'tax imposed by this chapter' to CA 'net tax' (§ 17039); definitional rule."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17250__a_2, "Nonconformity to IRC § 168(b)(3)(G) straight-line method for qualified improvement property; reflected in upstream CA regular depreciation."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17250__a_4, "Nonconformity to IRC § 168(e)(3)(B)(vii) 5-year classification for qualifying machinery/equipment; asset class life is computed upstream."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17250__a_5, "Nonconformity to IRC § 168(e)(3)(B)(viii) 5-year classification for specified energy property; asset class life is computed upstream."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17250__a_6, "Nonconformity to IRC § 168(e)(3)(E)(vii) 15-year classification for qualified improvement property; reflected in CA QIP 39-year rule."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17250__a_8, "Nonconformity to IRC § 168(g) ADS modifications (TCJA § 13204(a) and electing real property trades); ADS schedules are computed upstream."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17250__a_9, "Motorsports entertainment complex 7-year classification termination substituted to Dec 31, 2007; specialized industry rule out of scope."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17250__a_10, "Nonconformity to IRC § 168(j) accelerated recovery for Indian reservation property; specialized property class out of scope."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17255__d, "Nonconformity to IRC § 179(c)(2) election revocability rules; § 179 election validity and revocation are intake determinations upstream.")
      ]
    )
  }
}
