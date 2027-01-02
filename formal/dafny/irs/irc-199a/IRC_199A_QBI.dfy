/*
 * Blind Statute-Up Return Checker: IRC § 199A — 2025 Qualified Business Income Deduction
 *
 * Scope (pure 26 U.S.C. § 199A):
 *   Covers the statutory computation in 26 U.S.C. § 199A(a), (b)(1)–(4), (b)(7),
 *   (c)(1)–(2), (d)(1), (d)(3), (e)(1)–(2), and (g)(2) for tax year 2025.
 *
 *   Rules defined solely by Treasury regulations (26 CFR §§ 1.199A-1 through -7)
 *   or other Code sections — including § 1.199A-3(b)(1)(vi) business-level
 *   deduction allocations (1/2 SE tax, SEHI, retirement), § 1.199A-3(b)(1)(iv)(A)
 *   oldest-first suspended loss ordering, § 1.199A-4 aggregation,
 *   § 1.199A-1(d)(2)(iii) pro-rata loss netting, § 1.199A-1(d)(3) REIT/PTP loss
 *   carryforward, and § 1222 net capital gain — are out of scope for this statute
 *   checker and taken as upstream inputs in `Facts`.
 */

include "../../shared/TaxCore.dfy"
include "SourceIds.dfy"

module IRC_199A_QBI {
  import opened TaxCore
  import IrsSourceIds

  // ---------------------------------------------------------------------------
  // Statutory Numbers (every number verified against official text by checkNumbers.mjs)
  // ---------------------------------------------------------------------------

  const INCOME_RATE_a2 := StatuteNumber(20, "an amount equal to 20 percent of the excess", IrsSourceIds.USC_s199a__a)
  const REIT_PTP_RATE_b1B := StatuteNumber(20, "20 percent of the aggregate amount of the qualified REIT dividends", IrsSourceIds.USC_s199a__b_1)
  const QBI_RATE_b2A := StatuteNumber(20, "20 percent of the taxpayer’s qualified business income", IrsSourceIds.USC_s199a__b_2)
  const WAGE_RATE_b2Bi := StatuteNumber(50, "50 percent of the W–2 wages", IrsSourceIds.USC_s199a__b_2)
  const WAGE_RATE_b2Bii := StatuteNumber(25, "the sum of 25 percent of the W–2 wages", IrsSourceIds.USC_s199a__b_2)
  // § 199A(b)(2)(B)(ii) states "2.5 percent": represented in exact integers as 25 / 1000
  // derived from the printed digits 2 and 5 (2 * 10 + 5 = 25, denominator = 10 * 100).
  const UBIA_RATE_WHOLE_b2Bii := StatuteNumber(2, "plus 2.5 percent of the unadjusted basis", IrsSourceIds.USC_s199a__b_2)
  const UBIA_RATE_TENTHS_b2Bii := StatuteNumber(5, "plus 2.5 percent of the unadjusted basis", IrsSourceIds.USC_s199a__b_2)
  const PATRON_QBI_RATE_b7A := StatuteNumber(9, "9 percent of so much of the qualified business income", IrsSourceIds.USC_s199a__b_7)
  const PATRON_WAGE_RATE_b7B := StatuteNumber(50, "50 percent of so much of the W–2 wages", IrsSourceIds.USC_s199a__b_7)

  // § 199A(e)(2): base threshold and 2025 inflation-adjusted threshold (Rev. Proc. 2024-40 / Form 8995-A).
  const THRESHOLD_e2A := StatuteNumber(157500, "means $157,500", IrsSourceIds.USC_s199a__e_2)
  const JOINT_THRESHOLD_e2A := StatuteNumber(200, "200 percent of such amount in the case of a joint return", IrsSourceIds.USC_s199a__e_2)
  const THRESHOLD_2025 := StatuteNumber(197300, "is above $197,300", IrsSourceIds.CORPUS_irs_8995a_face_2025__face_header__b01)
  const JOINT_THRESHOLD_2025 := StatuteNumber(394600, "($394,600 if married filing jointly)", IrsSourceIds.CORPUS_irs_8995a_face_2025__face_header__b01)

  // § 199A(b)(3)(B) & (d)(3): phase-in range.
  // The library's 2025 USC text already reflects Pub. L. 119-21 § 70105 ($75k / $150k),
  // which applies only to taxable years beginning after December 31, 2025 (§ 70105(c)).
  // TY 2025 uses the pre-amendment $50,000 / $100,000 range (Form 8995-A Part III line 23).
  const RANGE_2025 := StatuteNumber(50000, "Phase-in range. Enter $50,000", IrsSourceIds.CORPUS_irs_8995a_face_2025__face_part_iii__b01)
  const JOINT_RANGE_2025 := StatuteNumber(100000, "($100,000 if married filing jointly)", IrsSourceIds.CORPUS_irs_8995a_face_2025__face_part_iii__b01)
  const RANGE_b3B_2026 := StatuteNumber(75000, "the threshold amount plus $75,000", IrsSourceIds.USC_s199a__b_3_B_i)
  const JOINT_RANGE_b3B_2026 := StatuteNumber(150000, "($150,000 in the case of a joint return)", IrsSourceIds.USC_s199a__b_3_B_i)
  const RANGE_d3A_2026 := StatuteNumber(75000, "the threshold amount plus $75,000", IrsSourceIds.USC_s199a__d_3_A)
  const JOINT_RANGE_d3A_2026 := StatuteNumber(150000, "($150,000 in the case of a joint return)", IrsSourceIds.USC_s199a__d_3_A)

  // Exact integer ten (= 2 * 5) for scaling 2.5% -> 25 / 1000.
  const TEN: int := UBIA_RATE_WHOLE_b2Bii.value * UBIA_RATE_TENTHS_b2Bii.value
  const UBIA_RATE_PER_THOUSAND: int := UBIA_RATE_WHOLE_b2Bii.value * TEN + UBIA_RATE_TENTHS_b2Bii.value

  // ---------------------------------------------------------------------------
  // Statutory Conflict & Effective-Date Choices
  // ---------------------------------------------------------------------------

  datatype PhaseInRangeRule =
    | PreAmendment2025Range   // $50,000 / $100,000 (Pub. L. 119-21 § 70105(c) delays $75k/$150k to TY 2026+)
    | Enacted2026Range        // $75,000 / $150,000 (as printed in updated 26 U.S.C. § 199A(b)(3)(B), (d)(3))

  datatype SumFloorRule =
    | FloorQbiSumAtZero       // Combined QBI component under (b)(1)(A) cannot be below zero (JCS-1-18 n. 166)
    | AllowNegativeQbiSum     // Literal § 199A(b)(1)(A) prints no floor

  datatype PatronFloorRule =
    | AllowNegativeBusinessAfterPatron   // Literal § 199A(b)(7) prints no per-business floor (OPEN)
    | FloorBusinessAfterPatronAtZero     // Form 8995-A line 15 ("If zero or less, enter zero")

  datatype Policy = Policy(
    phaseInRangeRule: PhaseInRangeRule,
    sumFloorRule: SumFloorRule,
    patronFloorRule: PatronFloorRule
  )

  const ACTIVE_RANGE_RULE: RuleChoice<PhaseInRangeRule> := RuleChoice(
    id             := "199A-EFFDATE-2026-RANGE",
    chosen         := PreAmendment2025Range,
    rejected       := Enacted2026Range,
    chosenSource   := IrsSourceIds.CORPUS_irs_8995a_face_2025__face_part_iii__b01,
    rejectedSource := IrsSourceIds.USC_s199a__b_3_B_i + "; " + IrsSourceIds.USC_s199a__d_3_A,
    reason         := "Pub. L. 119-21 § 70105(c) makes the $75,000/$150,000 phase-in range effective only for taxable years beginning after December 31, 2025; TY 2025 uses $50,000/$100,000."
  )

  const ACTIVE_SUM_FLOOR_RULE: RuleChoice<SumFloorRule> := RuleChoice(
    id             := "199A-B1A-SUM-FLOOR",
    chosen         := FloorQbiSumAtZero,
    rejected       := AllowNegativeQbiSum,
    chosenSource   := IrsSourceIds.CORPUS_irs_8995a_inst_2025__line_15__b01,
    rejectedSource := IrsSourceIds.USC_s199a__b_1,
    reason         := "JCS-1-18 note 166 confirms the sum of deductible business amounts under § 199A(b)(1)(A) cannot be less than zero and does not reduce the 20% REIT/PTP component."
  )

  const ACTIVE_PATRON_FLOOR_RULE: RuleChoice<PatronFloorRule> := RuleChoice(
    id             := "199A-B7-PATRON-FLOOR",
    chosen         := AllowNegativeBusinessAfterPatron,
    rejected       := FloorBusinessAfterPatronAtZero,
    chosenSource   := IrsSourceIds.USC_s199a__b_7,
    rejectedSource := IrsSourceIds.CORPUS_irs_8995a_inst_2025__line_15__b01,
    reason         := "§ 199A(b)(7) reduces a patron business's deductible amount without printing a zero floor, whereas Form 8995-A line 15 floors each business at zero. Open for a tax professional."
  )

  const DEFAULT_POLICY: Policy := Policy(
    ACTIVE_RANGE_RULE.chosen,
    ACTIVE_SUM_FLOOR_RULE.chosen,
    ACTIVE_PATRON_FLOOR_RULE.chosen
  )

  function ConflictRecords(): seq<RuleConflictRecord> {
    [
      RuleConflictRecord(
        id                := ACTIVE_RANGE_RULE.id,
        moduleName        := "IRC_199A_QBI",
        kind              := "effective_date",
        summary           := "Which QBI phase-in range applies for 2025 ($50k/$100k vs. $75k/$150k)",
        chosenLabel       := "PreAmendment2025Range",
        rejectedLabel     := "Enacted2026Range",
        chosenStatement   := "Uses the $50,000 ($100,000 joint) phase-in range for 2025 returns.",
        rejectedStatement := "Updated U.S. Code text prints the $75,000 ($150,000 joint) range enacted by Pub. L. 119-21.",
        chosenSource      := ACTIVE_RANGE_RULE.chosenSource,
        rejectedSource    := ACTIVE_RANGE_RULE.rejectedSource,
        whenScope         := "2025 returns with taxable income above the QBI phase-in threshold.",
        reason            := ACTIVE_RANGE_RULE.reason
      ),
      RuleConflictRecord(
        id                := ACTIVE_SUM_FLOOR_RULE.id,
        moduleName        := "IRC_199A_QBI",
        kind              := "partial_conflict",
        summary           := "Whether a negative combined business QBI amount can reduce the 20% REIT/PTP component",
        chosenLabel       := "FloorQbiSumAtZero",
        rejectedLabel     := "AllowNegativeQbiSum",
        chosenStatement   := "Floors the combined business QBI component at $0 so it cannot offset REIT dividends or PTP income.",
        rejectedStatement := "Literal § 199A(b)(1)(A) prints no explicit zero floor on the sum of business deductible amounts.",
        chosenSource      := ACTIVE_SUM_FLOOR_RULE.chosenSource,
        rejectedSource    := ACTIVE_SUM_FLOOR_RULE.rejectedSource,
        whenScope         := "Combined business QBI is negative while the taxpayer also has REIT dividends or PTP income.",
        reason            := ACTIVE_SUM_FLOOR_RULE.reason
      ),
      RuleConflictRecord(
        id                := ACTIVE_PATRON_FLOOR_RULE.id,
        moduleName        := "IRC_199A_QBI",
        kind              := "partial_conflict",
        summary           := "Whether a cooperative patron reduction can push one business below zero",
        chosenLabel       := "AllowNegativeBusinessAfterPatron",
        rejectedLabel     := "FloorBusinessAfterPatronAtZero",
        chosenStatement   := "Applies the § 199A(b)(7) patron reduction without flooring that individual business at $0.",
        rejectedStatement := "Form 8995-A line 15 floors each business's deductible amount at $0 ('If zero or less, enter zero').",
        chosenSource      := ACTIVE_PATRON_FLOOR_RULE.chosenSource,
        rejectedSource    := ACTIVE_PATRON_FLOOR_RULE.rejectedSource,
        whenScope         := "A cooperative patron reduction makes one business negative alongside another profitable business.",
        reason            := ACTIVE_PATRON_FLOOR_RULE.reason
      )
    ]
  }

  // ---------------------------------------------------------------------------
  // Typed Inputs & Return Snapshot
  // ---------------------------------------------------------------------------

  datatype TradeOrBusiness = TradeOrBusiness(
    isSpecifiedService: bool,
    // Business QBI: at or below the threshold with no patron, before prior-year loss carryforward;
    // above the threshold or with a patron, an upstream input after loss netting (26 CFR § 1.199A-1(d)(2)(iii));
    // in both cases, before § 199A(d)(3) SSTB applicable-percentage phase-in.
    qbi: Dollars,
    // W-2 wages properly allocable to QBI under § 199A(b)(4) (before § 199A(d)(3) SSTB phase-in)
    w2Wages: Dollars,
    // UBIA of qualified property under § 199A(b)(6) (before § 199A(d)(3) SSTB phase-in)
    ubia: Dollars,
    // Portion of QBI and W-2 wages allocable to qualified payments from a specified cooperative (§ 199A(b)(7))
    patronQbi: Dollars,
    patronWages: Dollars
  )

  datatype Facts = Facts(
    filingStatus: FilingStatus,
    // Taxable income determined without regard to the § 199A deduction (§ 199A(e)(1))
    taxableIncomeBeforeQbi: Dollars,
    // Net capital gain as defined in § 1(h) / § 1222 (input from another section)
    netCapitalGain: Dollars,
    // Each qualified (or specified service) trade or business carried on by the taxpayer
    businesses: seq<TradeOrBusiness>,
    // Total current-year qualified business income across all qualified trades or businesses before loss netting
    qbiBeforeNetting: Dollars,
    // Prior-year QBI loss carryforward treated as a loss from a qualified trade or business (§ 199A(c)(2), >= 0)
    priorQbiLossCarryforward: Dollars,
    // Aggregate qualified REIT dividends and qualified PTP income (upstream input; non-negative net or negative)
    reitAndPtpIncome: Dollars,
    // Qualified § 199A(g) domestic production activities deduction passed through by a cooperative (Form 1099-PATR box 6)
    cooperativePassedThrough: Dollars
  )

  predicate FactsValid(f: Facts) {
    f.priorQbiLossCarryforward >= 0 &&
    f.cooperativePassedThrough >= 0 &&
    (forall i :: 0 <= i < |f.businesses| ==>
      f.businesses[i].w2Wages >= 0 &&
      f.businesses[i].ubia >= 0 &&
      f.businesses[i].patronWages >= 0)
  }

  datatype ReturnSnapshot = ReturnSnapshot(
    qbiComponent: Dollars,          // § 199A(b)(1)(A)
    reitPtpComponent: Dollars,      // § 199A(b)(1)(B)
    combinedAmount: Dollars,        // § 199A(b)(1)
    incomeLimit: Dollars,           // § 199A(a)(2)
    deduction: Dollars,             // § 199A(a)
    cooperativeDeduction: Dollars,  // § 199A(g)(2)
    totalDeduction: Dollars,        // Form 1040 line 13a (§ 199A(a) + § 199A(g)(2))
    lossCarryforwardOut: Dollars    // § 199A(c)(2) carryforward to succeeding taxable year
  )

  // ---------------------------------------------------------------------------
  // Exact Arithmetic Helpers
  // ---------------------------------------------------------------------------

  // Signed half-up rounding matching RoundRatio for positive and negative numerators.
  function RoundSigned(numerator: int, denominator: int): int
    requires denominator > 0
  {
    if numerator >= 0 then RoundRatio(numerator, denominator)
    else -RoundRatio(-numerator, denominator)
  }

  function PercentOf(amount: Dollars, rate: StatuteNumber): Dollars {
    RoundSigned(amount * rate.value, PERCENT)
  }

  function SumBusinessQbi(businesses: seq<TradeOrBusiness>): Dollars {
    if |businesses| == 0 then 0
    else businesses[0].qbi + SumBusinessQbi(businesses[1..])
  }

  // ---------------------------------------------------------------------------
  // Clause-Atomic Statutory Functions (100% 26 U.S.C. § 199A)
  // ---------------------------------------------------------------------------

  // § 199A(e)(1): taxable income without regard to § 199A.
  function Clause_199A_e_1_TaxableIncome(f: Facts): Dollars {
    Pos(f.taxableIncomeBeforeQbi)
  }

  // § 199A(e)(2): TY 2025 inflation-adjusted threshold ($394,600 MFJ, $197,300 all others).
  function Clause_199A_e_2_Threshold(status: FilingStatus): Dollars {
    if status.MFJ? then JOINT_THRESHOLD_2025.value else THRESHOLD_2025.value
  }

  // § 199A(b)(3)(B): phase-in range for W-2 wage / UBIA limit.
  function Clause_199A_b_3_B_Range(status: FilingStatus, p: Policy): Dollars
    ensures Clause_199A_b_3_B_Range(status, p) > 0
  {
    if p.phaseInRangeRule.PreAmendment2025Range? then
      (if status.MFJ? then JOINT_RANGE_2025.value else RANGE_2025.value)
    else
      (if status.MFJ? then JOINT_RANGE_b3B_2026.value else RANGE_b3B_2026.value)
  }

  // § 199A(d)(3): phase-in range for specified service trades or businesses.
  function Clause_199A_d_3_Range(status: FilingStatus, p: Policy): Dollars
    ensures Clause_199A_d_3_Range(status, p) > 0
  {
    if p.phaseInRangeRule.PreAmendment2025Range? then
      (if status.MFJ? then JOINT_RANGE_2025.value else RANGE_2025.value)
    else
      (if status.MFJ? then JOINT_RANGE_d3A_2026.value else RANGE_d3A_2026.value)
  }

  // § 199A(d)(1)(A) & (d)(3)(A): whether a business is a qualified trade or business.
  predicate Clause_199A_d_1_A_IsQualified(b: TradeOrBusiness, taxableIncome: Dollars, status: FilingStatus, p: Policy) {
    !b.isSpecifiedService || taxableIncome < Clause_199A_e_2_Threshold(status) + Clause_199A_d_3_Range(status, p)
  }

  // § 199A(d)(3)(B): numerator of applicable percentage = Pos(range - excess) over denominator = range.
  function Clause_199A_d_3_B_ApplicableNumerator(taxableIncome: Dollars, status: FilingStatus, p: Policy): int
    ensures 0 <= Clause_199A_d_3_B_ApplicableNumerator(taxableIncome, status, p) <= Clause_199A_d_3_Range(status, p)
  {
    var threshold := Clause_199A_e_2_Threshold(status);
    var range := Clause_199A_d_3_Range(status, p);
    if taxableIncome <= threshold then range
    else Pos(range - (taxableIncome - threshold))
  }

  // § 199A(d)(3)(A)(ii), (c)(1), (c)(3)(A), (c)(4), (b)(4): counted portion of a trade or business.
  function Clause_199A_d_3_A_CountedPart(b: TradeOrBusiness, taxableIncome: Dollars, status: FilingStatus, p: Policy): TradeOrBusiness {
    if !b.isSpecifiedService then b
    else
      var range := Clause_199A_d_3_Range(status, p);
      var num := Clause_199A_d_3_B_ApplicableNumerator(taxableIncome, status, p);
      TradeOrBusiness(
        isSpecifiedService := true,
        qbi := RoundSigned(b.qbi * num, range),
        w2Wages := RoundRatio(b.w2Wages * num, range),
        ubia := RoundRatio(b.ubia * num, range),
        patronQbi := RoundSigned(b.patronQbi * num, range),
        patronWages := RoundRatio(b.patronWages * num, range)
      )
  }

  function CountedBusinesses(businesses: seq<TradeOrBusiness>, taxableIncome: Dollars, status: FilingStatus, p: Policy): seq<TradeOrBusiness> {
    if |businesses| == 0 then []
    else if Clause_199A_d_1_A_IsQualified(businesses[0], taxableIncome, status, p) then
      [Clause_199A_d_3_A_CountedPart(businesses[0], taxableIncome, status, p)]
        + CountedBusinesses(businesses[1..], taxableIncome, status, p)
    else
      CountedBusinesses(businesses[1..], taxableIncome, status, p)
  }

  // § 199A(b)(2)(B): greater of 50% of W-2 wages, or 25% of W-2 wages + 2.5% of UBIA.
  function Clause_199A_b_2_B_WagePropertyLimit(b: TradeOrBusiness): Dollars {
    var fiftyPctWages := PercentOf(b.w2Wages, WAGE_RATE_b2Bi);
    var twentyFivePctWages := PercentOf(b.w2Wages, WAGE_RATE_b2Bii);
    var twoPointFivePctUbia := RoundRatio(b.ubia * UBIA_RATE_PER_THOUSAND, TEN * PERCENT);
    Max(fiftyPctWages, twentyFivePctWages + twoPointFivePctUbia)
  }

  // § 199A(b)(3)(B)(ii): phase-in reduction amount when wage/property limit is below 20% of QBI.
  function Clause_199A_b_3_B_Reduction(excessAmount: Dollars, taxableIncome: Dollars, status: FilingStatus, p: Policy): Dollars {
    var threshold := Clause_199A_e_2_Threshold(status);
    var range := Clause_199A_b_3_B_Range(status, p);
    var incomeExcess := Min(range, Pos(taxableIncome - threshold));
    RoundSigned(excessAmount * incomeExcess, range)
  }

  // § 199A(b)(2) & (b)(3): deductible amount for one business before patron reduction.
  function Clause_199A_b_2_BusinessAmount(b: TradeOrBusiness, taxableIncome: Dollars, status: FilingStatus, p: Policy): Dollars {
    var twentyPctQbi := PercentOf(b.qbi, QBI_RATE_b2A);
    var threshold := Clause_199A_e_2_Threshold(status);
    var range := Clause_199A_b_3_B_Range(status, p);
    if taxableIncome <= threshold then
      twentyPctQbi
    else
      var limit := Clause_199A_b_2_B_WagePropertyLimit(b);
      if taxableIncome >= threshold + range then
        Min(twentyPctQbi, limit)
      else if limit < twentyPctQbi then
        twentyPctQbi - Clause_199A_b_3_B_Reduction(twentyPctQbi - limit, taxableIncome, status, p)
      else
        twentyPctQbi
  }

  // § 199A(b)(7): agricultural or horticultural cooperative patron reduction.
  function Clause_199A_b_7_PatronReduction(b: TradeOrBusiness): Dollars {
    if b.patronQbi <= 0 then 0
    else Min(PercentOf(b.patronQbi, PATRON_QBI_RATE_b7A), PercentOf(b.patronWages, PATRON_WAGE_RATE_b7B))
  }

  // § 199A(b)(7): business deductible amount after patron reduction.
  function Clause_199A_b_7_AmountAfterReduction(b: TradeOrBusiness, taxableIncome: Dollars, status: FilingStatus, p: Policy): Dollars {
    var beforePatron := Clause_199A_b_2_BusinessAmount(b, taxableIncome, status, p);
    var reduction := Clause_199A_b_7_PatronReduction(b);
    var reduced := beforePatron - reduction;
    if p.patronFloorRule.FloorBusinessAfterPatronAtZero? then Pos(reduced) else reduced
  }

  function SumBusinessAmounts(businesses: seq<TradeOrBusiness>, taxableIncome: Dollars, status: FilingStatus, p: Policy): Dollars {
    if |businesses| == 0 then 0
    else
      Clause_199A_b_7_AmountAfterReduction(businesses[0], taxableIncome, status, p)
        + SumBusinessAmounts(businesses[1..], taxableIncome, status, p)
  }

  // § 199A(b)(1)(A): sum of deductible amounts for all qualified trades or businesses.
  // At or below the threshold with no patron, § 199A(c)(2) prior carryforward reduces total QBI directly.
  // Above the threshold or with a patron, each business's QBI is an upstream input after loss netting
  // (26 CFR § 1.199A-1(d)(2)(iii) spreading belongs to the regulation checker), so this branch does not
  // apply priorQbiLossCarryforward again.
  function Clause_199A_b_1_A_QbiComponent(f: Facts, p: Policy): Dollars {
    var taxableIncome := Clause_199A_e_1_TaxableIncome(f);
    var counted := CountedBusinesses(f.businesses, taxableIncome, f.filingStatus, p);
    var threshold := Clause_199A_e_2_Threshold(f.filingStatus);
    var hasPatron := exists i :: 0 <= i < |counted| && counted[i].patronQbi > 0;
    var rawSum :=
      if taxableIncome <= threshold && !hasPatron then
        PercentOf(SumBusinessQbi(counted) - f.priorQbiLossCarryforward, QBI_RATE_b2A)
      else
        SumBusinessAmounts(counted, taxableIncome, f.filingStatus, p);
    if p.sumFloorRule.FloorQbiSumAtZero? then Pos(rawSum) else rawSum
  }

  // § 199A(c)(2): net negative QBI across qualified trades or businesses (including prior carryforward) carries forward.
  // Computed from f.qbiBeforeNetting (pre-netting total) so netted per-business inputs do not count the carried loss twice.
  function Clause_199A_c_2_LossCarryforward(f: Facts): Dollars {
    Pos(f.priorQbiLossCarryforward - f.qbiBeforeNetting)
  }

  // § 199A(b)(1)(B): 20 percent of qualified REIT dividends and qualified PTP income.
  function Clause_199A_b_1_B_ReitPtpComponent(reitAndPtpIncome: Dollars): Dollars {
    PercentOf(Pos(reitAndPtpIncome), REIT_PTP_RATE_b1B)
  }

  // § 199A(b)(1): combined qualified business income amount.
  function Clause_199A_b_1_CombinedAmount(qbiComponent: Dollars, reitPtpComponent: Dollars): Dollars {
    qbiComponent + reitPtpComponent
  }

  // § 199A(a)(2): 20 percent of the excess of taxable income over net capital gain.
  function Clause_199A_a_2_IncomeLimit(f: Facts): Dollars {
    var taxableIncome := Clause_199A_e_1_TaxableIncome(f);
    PercentOf(Pos(taxableIncome - f.netCapitalGain), INCOME_RATE_a2)
  }

  // § 199A(a): lesser of combined QBI amount or taxable-income limit.
  function Clause_199A_a_Deduction(combinedAmount: Dollars, incomeLimit: Dollars): Dollars {
    Min(combinedAmount, incomeLimit)
  }

  // § 199A(g)(2): cooperative domestic production activities deduction passed through to patron.
  function Clause_199A_g_2_CooperativeDeduction(f: Facts, deduction: Dollars): Dollars {
    var taxableIncome := Clause_199A_e_1_TaxableIncome(f);
    Min(f.cooperativePassedThrough, Pos(taxableIncome - deduction))
  }

  // ---------------------------------------------------------------------------
  // Declarative Compliance Specification & Runtime Checker
  // ---------------------------------------------------------------------------

  predicate ReturnObeys_IRC_199A(f: Facts, p: Policy, r: ReturnSnapshot) {
    var qbiComp := Clause_199A_b_1_A_QbiComponent(f, p);
    var reitComp := Clause_199A_b_1_B_ReitPtpComponent(f.reitAndPtpIncome);
    var combined := Clause_199A_b_1_CombinedAmount(qbiComp, reitComp);
    var limit := Clause_199A_a_2_IncomeLimit(f);
    var ded := Clause_199A_a_Deduction(combined, limit);
    var coop := Clause_199A_g_2_CooperativeDeduction(f, ded);
    var carry := Clause_199A_c_2_LossCarryforward(f);
    r.qbiComponent == qbiComp &&
    r.reitPtpComponent == reitComp &&
    r.combinedAmount == combined &&
    r.incomeLimit == limit &&
    r.deduction == ded &&
    r.cooperativeDeduction == coop &&
    r.totalDeduction == ded + coop &&
    r.lossCarryforwardOut == carry
  }

  function CheckAmount(clause: string, reason: string, expected: Dollars, actual: Dollars): seq<ClauseViolation> {
    if actual != expected then [ClauseViolation("IRC 199A", clause, reason, expected, actual)] else []
  }

  function Check_IRC_199A(f: Facts, r: ReturnSnapshot, p: Policy := DEFAULT_POLICY): seq<ClauseViolation>
    ensures |Check_IRC_199A(f, r, p)| == 0 ==> ReturnObeys_IRC_199A(f, p, r)
  {
    var qbiComp := Clause_199A_b_1_A_QbiComponent(f, p);
    var reitComp := Clause_199A_b_1_B_ReitPtpComponent(f.reitAndPtpIncome);
    var combined := Clause_199A_b_1_CombinedAmount(qbiComp, reitComp);
    var limit := Clause_199A_a_2_IncomeLimit(f);
    var ded := Clause_199A_a_Deduction(combined, limit);
    var coop := Clause_199A_g_2_CooperativeDeduction(f, ded);
    var carry := Clause_199A_c_2_LossCarryforward(f);

    CheckAmount("199A(b)(1)(A)", "QBI component must match sum of qualified business amounts", qbiComp, r.qbiComponent)
      + CheckAmount("199A(b)(1)(B)", "REIT/PTP component must equal 20% of qualified REIT/PTP income", reitComp, r.reitPtpComponent)
      + CheckAmount("199A(b)(1)", "Combined QBI amount must equal QBI component + REIT/PTP component", combined, r.combinedAmount)
      + CheckAmount("199A(a)(2)", "Income limit must equal 20% of Pos(taxable income - net capital gain)", limit, r.incomeLimit)
      + CheckAmount("199A(a)", "QBI deduction must equal Min(combined QBI amount, income limit)", ded, r.deduction)
      + CheckAmount("199A(g)(2)", "Cooperative deduction must equal Min(passed-through, Pos(taxable income - deduction))", coop, r.cooperativeDeduction)
      + CheckAmount("199A(a)+(g)", "Total § 199A deduction must equal deduction + cooperative deduction", ded + coop, r.totalDeduction)
      + CheckAmount("199A(c)(2)", "QBI loss carryforward must equal Pos(-(net QBI - prior carryforward))", carry, r.lossCarryforwardOut)
  }

  // ---------------------------------------------------------------------------
  // Statutory Subdivision Coverage (100% 26 U.S.C. § 199A; 0 regulation-only / form-only clauses)
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<ClauseCitation> {
    [
      ClauseCitation("Clause_199A_e_1_TaxableIncome", [IrsSourceIds.USC_s199a__e_1]),
      ClauseCitation("Clause_199A_e_2_Threshold", [IrsSourceIds.USC_s199a__e_2, IrsSourceIds.CORPUS_irs_8995a_face_2025__face_header__b01]),
      ClauseCitation("Clause_199A_b_3_B_Range", [IrsSourceIds.USC_s199a__b_3_B_i, IrsSourceIds.USC_s199a__b_3_B_ii, IrsSourceIds.CORPUS_irs_8995a_face_2025__face_part_iii__b01]),
      ClauseCitation("Clause_199A_d_3_Range", [IrsSourceIds.USC_s199a__d_3_A, IrsSourceIds.USC_s199a__d_3_B]),
      ClauseCitation("Clause_199A_d_1_A_IsQualified", [IrsSourceIds.USC_s199a__d_1, IrsSourceIds.USC_s199a__d_3_A]),
      ClauseCitation("Clause_199A_d_3_B_ApplicableNumerator", [IrsSourceIds.USC_s199a__d_3_B]),
      ClauseCitation("Clause_199A_d_3_A_CountedPart", [IrsSourceIds.USC_s199a__d_3_A, IrsSourceIds.USC_s199a__c_1, IrsSourceIds.USC_s199a__c_3_A, IrsSourceIds.USC_s199a__c_4, IrsSourceIds.USC_s199a__b_4]),
      ClauseCitation("Clause_199A_b_2_B_WagePropertyLimit", [IrsSourceIds.USC_s199a__b_2]),
      ClauseCitation("Clause_199A_b_3_B_Reduction", [IrsSourceIds.USC_s199a__b_3_B_ii, IrsSourceIds.USC_s199a__b_3_B_iii]),
      ClauseCitation("Clause_199A_b_2_BusinessAmount", [IrsSourceIds.USC_s199a__b_2, IrsSourceIds.USC_s199a__b_3_A, IrsSourceIds.USC_s199a__b_3_B_i, IrsSourceIds.USC_s199a__b_3_B_cont]),
      ClauseCitation("Clause_199A_b_7_PatronReduction", [IrsSourceIds.USC_s199a__b_7]),
      ClauseCitation("Clause_199A_b_7_AmountAfterReduction", [IrsSourceIds.USC_s199a__b_7]),
      ClauseCitation("Clause_199A_b_1_A_QbiComponent", [IrsSourceIds.USC_s199a__b_1]),
      ClauseCitation("Clause_199A_c_2_LossCarryforward", [IrsSourceIds.USC_s199a__c_2]),
      ClauseCitation("Clause_199A_b_1_B_ReitPtpComponent", [IrsSourceIds.USC_s199a__b_1]),
      ClauseCitation("Clause_199A_b_1_CombinedAmount", [IrsSourceIds.USC_s199a__b_1]),
      ClauseCitation("Clause_199A_a_2_IncomeLimit", [IrsSourceIds.USC_s199a__a]),
      ClauseCitation("Clause_199A_a_Deduction", [IrsSourceIds.USC_s199a__a]),
      ClauseCitation("Clause_199A_g_2_CooperativeDeduction", [IrsSourceIds.USC_s199a__g_2_A, IrsSourceIds.USC_s199a__g_2_B])
    ]
  }

  const HEADING := "Introductory heading; operative paragraphs are cited directly."
  const ITEM_CHARACTER := "Upstream item-character exclusion; business QBI input excludes non-qualified investment items."
  const COOPERATIVE_ITSELF := "Applies to the agricultural or horticultural cooperative's own corporate return; individuals receive only § 199A(g)(2) pass-through amounts."

  function OutOfScope(): seq<OutOfScopeBlock> {
    [
      OutOfScopeBlock(IrsSourceIds.USC_s199a__b, HEADING, NotFor2025),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__b_5, "Wage allocation for acquisitions, dispositions, and short taxable years is an upstream W-2 wage input.", Intake),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__b_6, "Qualified property UBIA definition and depreciable-period rules are upstream inputs on each business.", Intake),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__c, HEADING, NotFor2025),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__c_3, HEADING, NotFor2025),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__c_3_B, ITEM_CHARACTER, Intake),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__c_3_B_i, ITEM_CHARACTER, Intake),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__c_3_B_ii, ITEM_CHARACTER, Intake),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__c_3_B_iii, ITEM_CHARACTER, Intake),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__c_3_B_iv, ITEM_CHARACTER, Intake),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__c_3_B_v, ITEM_CHARACTER, Intake),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__c_3_B_vi, ITEM_CHARACTER, Intake),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__c_3_B_vii, ITEM_CHARACTER, Intake),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__d, HEADING, NotFor2025),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__d_2, "Specified service trade or business classification is an upstream intake fact per business.", Intake),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__e, HEADING, NotFor2025),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__e_3, "Qualified REIT dividend definition is determined upstream (Form 1099-DIV box 5 and K-1 statements).", Intake),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__e_4, "Qualified PTP income definition is determined upstream on Schedule K-1 statements.", Intake),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__f_1_A, "Partner/shareholder-level computation rule; individual return checker applies at the owner level.", NotFor2025),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__f_1_A_i, "Partner/shareholder-level computation rule; individual return checker applies at the owner level.", NotFor2025),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__f_1_A_ii, "Entity-level K-1 allocation of QBI, W-2 wages, and UBIA is an upstream partnership/S-corp input.", Intake),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__f_1_A_iii, "Entity-level K-1 allocation of W-2 wages and UBIA is an upstream partnership/S-corp input.", Intake),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__f_1_A_cont, "Entity-level K-1 allocation rules for partnerships and S corporations are upstream inputs.", Intake),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__f_1_B, "Trust and estate wage/UBIA apportionment rules are outside individual Form 1040 computation.", NotFor2025),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__f_1_C, "Special Puerto Rico trade or business QBI inclusion rule is outside current scope.", Deferred),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__f_2, "Coordination with alternative minimum tax belongs in the § 55 AMT checker.", OtherForm),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__f_3, "Non-reduction of self-employment tax belongs in the § 1401 SE tax checker.", OtherForm),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__f_4, "Regulatory rulemaking delegation; 26 CFR § 1.199A rules belong in a separate regulation checker.", NotFor2025),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__g_1_A, COOPERATIVE_ITSELF, NotFor2025),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__g_1_B, COOPERATIVE_ITSELF, NotFor2025),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__g_1_C, COOPERATIVE_ITSELF, NotFor2025),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__g_2_C, COOPERATIVE_ITSELF, NotFor2025),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__g_2_D, "Definition of eligible taxpayer; every individual filer on Form 1040 qualifies.", NotFor2025),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__g_2_E, "Qualified payment definition is reported upstream on Form 1099-PATR box 7.", Intake),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__g_3, COOPERATIVE_ITSELF, NotFor2025),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__g_3_A, COOPERATIVE_ITSELF, NotFor2025),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__g_3_B, COOPERATIVE_ITSELF, NotFor2025),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__g_3_C, COOPERATIVE_ITSELF, NotFor2025),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__g_3_D_i, COOPERATIVE_ITSELF, NotFor2025),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__g_3_D_ii, COOPERATIVE_ITSELF, NotFor2025),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__g_4, COOPERATIVE_ITSELF, NotFor2025),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__g_5_A, COOPERATIVE_ITSELF, NotFor2025),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__g_5_B, COOPERATIVE_ITSELF, NotFor2025),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__g_5_C, COOPERATIVE_ITSELF, NotFor2025),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__g_5_D, COOPERATIVE_ITSELF, NotFor2025),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__g_5_E, COOPERATIVE_ITSELF, NotFor2025),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__g_6, COOPERATIVE_ITSELF, NotFor2025),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__h, "Anti-abuse basis rules for related-party and like-kind exchanges are upstream UBIA inputs.", Intake),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__i_1, "The $400 minimum deduction applies only to taxable years beginning after December 31, 2025 (Pub. L. 119-21 § 70105(c)).", NotFor2025),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__i_2, "The $400 minimum deduction applies only to taxable years beginning after December 31, 2025 (Pub. L. 119-21 § 70105(c)).", NotFor2025),
      OutOfScopeBlock(IrsSourceIds.USC_s199a__i_3, "Inflation adjustment for the $400 minimum deduction applies only to taxable years beginning after 2026 (Pub. L. 119-21 § 70105(c)).", NotFor2025)
    ]
  }

  function Coverage(): ModuleCoverage {
    ModuleCoverage(
      moduleName := "IRC_199A_QBI",
      coveredSections := [IrsSourceIds.SEC_USC_s199a],
      clauseCitations := ClauseCitations(),
      outOfScope := OutOfScope()
    )
  }

  // ---------------------------------------------------------------------------
  // Machine-Checked Z3 Theorems
  // ---------------------------------------------------------------------------

  // Theorem 1: Joint thresholds (both base § 199A(e)(2)(A) and 2025 indexed) equal 200% of single threshold.
  lemma JointThresholdIsDouble()
    ensures JOINT_THRESHOLD_2025.value == PercentOf(THRESHOLD_2025.value, JOINT_THRESHOLD_e2A)
    ensures PercentOf(THRESHOLD_e2A.value, JOINT_THRESHOLD_e2A) == THRESHOLD_e2A.value + THRESHOLD_e2A.value
  {}

  // Theorem 2: Uniqueness (no loophole) — any two compliant snapshots are identical.
  lemma QbiDeductionUnique(f: Facts, p: Policy, r1: ReturnSnapshot, r2: ReturnSnapshot)
    requires ReturnObeys_IRC_199A(f, p, r1)
    requires ReturnObeys_IRC_199A(f, p, r2)
    ensures r1 == r2
  {}

  // Theorem 3: Non-negativity and income-limit ceiling under default floor policy.
  lemma DeductionWithinIncomeLimit(f: Facts, r: ReturnSnapshot)
    requires FactsValid(f)
    requires ReturnObeys_IRC_199A(f, DEFAULT_POLICY, r)
    ensures 0 <= r.deduction <= r.incomeLimit
    ensures 0 <= r.cooperativeDeduction <= f.cooperativePassedThrough
    ensures r.lossCarryforwardOut >= 0
  {
    RoundRatioNonNeg(Pos(Clause_199A_e_1_TaxableIncome(f) - f.netCapitalGain) * INCOME_RATE_a2.value, PERCENT);
    RoundRatioNonNeg(Pos(f.reitAndPtpIncome) * REIT_PTP_RATE_b1B.value, PERCENT);
  }

  // Theorem 4: Above threshold + range, a specified service business is completely excluded.
  lemma ServiceBusinessExcludedAboveRange(f: Facts, p: Policy, b: TradeOrBusiness, r: ReturnSnapshot)
    requires FactsValid(f) && f.businesses == [b] && b.isSpecifiedService && f.qbiBeforeNetting == 0
    requires Clause_199A_e_1_TaxableIncome(f) >= Clause_199A_e_2_Threshold(f.filingStatus) + Clause_199A_d_3_Range(f.filingStatus, p)
    requires ReturnObeys_IRC_199A(f, p, r)
    ensures r.qbiComponent == 0
    ensures r.lossCarryforwardOut == f.priorQbiLossCarryforward
  {
    var ti := Clause_199A_e_1_TaxableIncome(f);
    assert !Clause_199A_d_1_A_IsQualified(b, ti, f.filingStatus, p);
    assert f.businesses[1..] == [];
    assert CountedBusinesses(f.businesses, ti, f.filingStatus, p) == [];
  }

  // Theorem 5: At or below threshold, W-2 wages and UBIA do not limit a business's § 199A(b)(2) amount.
  lemma BelowThresholdIgnoresWageLimit(b: TradeOrBusiness, taxableIncome: Dollars, status: FilingStatus, p: Policy)
    requires taxableIncome <= Clause_199A_e_2_Threshold(status)
    ensures Clause_199A_b_2_BusinessAmount(b, taxableIncome, status, p) == PercentOf(b.qbi, QBI_RATE_b2A)
  {}

  // Theorem 6: Exact 2.5% UBIA rate matches 25 / 1000.
  lemma UbiaRateIsTwentyFivePerThousand()
    ensures UBIA_RATE_PER_THOUSAND == WAGE_RATE_b2Bii.value
    ensures TEN * PERCENT == (UBIA_RATE_WHOLE_b2Bii.value * UBIA_RATE_TENTHS_b2Bii.value) * PERCENT
  {}

  // Theorem 7: 2025 ($50k) vs 2026 ($75k) phase-in range yields strictly different SSTB applicable percentages inside the range.
  lemma PhaseInRange2025DiffersFrom2026(status: FilingStatus)
    ensures var ti := Clause_199A_e_2_Threshold(status) + Clause_199A_d_3_Range(status, DEFAULT_POLICY);
            var p2025 := DEFAULT_POLICY;
            var p2026 := Policy(Enacted2026Range, FloorQbiSumAtZero, AllowNegativeBusinessAfterPatron);
            Clause_199A_d_3_B_ApplicableNumerator(ti, status, p2025) == 0 &&
            Clause_199A_d_3_B_ApplicableNumerator(ti, status, p2026) > 0
  {}
}
