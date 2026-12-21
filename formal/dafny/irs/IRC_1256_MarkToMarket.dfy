/*
 * Blind Statute-Up Dafny 4.11 Return Checker
 * Statute: IRC § 1256 — Section 1256 Contracts Marked to Market (60/40 Split) & Straddles
 * Form:    IRS Form 6781 (2025), Part I (lines 1–9)
 *
 * All citations trace verbatim to block_ids in packets/IRC_1256_MarkToMarket.md.
 * Zero floating-point numbers, zero `assume`, zero `{:verify false}`, zero `expect`.
 */

include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"

module IRC_1256_MarkToMarket {
  import opened TaxCore
  import IrsSourceIds

  // ---------------------------------------------------------------------------
  // Domain datatypes
  // ---------------------------------------------------------------------------

  // Entity classification relevant to Form 6781 Part I lines 5–9 & Box D eligibility.
  // Source: irs-6781-form-2025::sec::line-5::b01;
  //         irs-6781-form-2025::sec::box-c-mixed-straddle-account::b02
  datatype EntityType =
    | Individual
    | CCorp
    | EstateOrTrust
    | Partnership
    | SCorp

  // Contract classifications enumerated in § 1256(b)(1) and excluded in § 1256(b)(2).
  // Source: usc-26-2025::sec::s1256::b
  datatype ContractKind =
    | RegulatedFutures          // § 1256(b)(1)(A)
    | ForeignCurrency           // § 1256(b)(1)(B)
    | NonequityOption           // § 1256(b)(1)(C)
    | DealerEquityOption        // § 1256(b)(1)(D)
    | DealerSecuritiesFutures   // § 1256(b)(1)(E)
    | NonDealerSecuritiesFutures // § 1256(b)(2)(A) exclusion
    | SwapOrSimilar             // § 1256(b)(2)(B) exclusion

  // Whole-dollar rounding method for the § 1256(a)(3) 40% / 60% character split.
  datatype SplitRoundingMethod =
    | IndependentRoundRatio  // ST = RoundRatio(line7 * 40, 100), LT = RoundRatio(line7 * 60, 100)
    | ResidualLongTerm       // ST = RoundRatio(line7 * 40, 100), LT = line7 - ST (proven equal!)
    | TruncateTowardZero     // ST = TruncDiv(line7 * 40, 100),   LT = TruncDiv(line7 * 60, 100)

  // Basis for Box D net section 1256 contracts loss "excess over gains + allowance" prong.
  datatype BoxDLossBasis =
    | AdjustedLine5NetLoss   // Pos(-line5 - allowance): reflects line 4 adjustments
    | UnadjustedLine2Loss    // Pos(line2Loss - (line2Gain + allowance)): literal pre-line-4 wording

  datatype Policy = Policy(
    splitRounding: SplitRoundingMethod,
    boxDLossBasis: BoxDLossBasis
  )

  // ---------------------------------------------------------------------------
  // In-code conflict & ambiguity annotations (TaxCore.RuleChoice<T>)
  // ---------------------------------------------------------------------------

  const ACTIVE_SPLIT_ROUNDING_RULE: RuleChoice<SplitRoundingMethod> := RuleChoice(
    "1256-SPLIT-ROUND",
    IndependentRoundRatio,
    TruncateTowardZero,
    IrsSourceIds.USC_s1256__a + "; " + IrsSourceIds.CORPUS_irs_6781_form_2025__face_part_i__b01,
    IrsSourceIds.CORPUS_irs_6781_form_2025__face_part_i__b01,
    "Form 6781 lines 8 and 9 multiply line 7 by 0.40 and 0.60 independently. Using whole-dollar half-up rounding (RoundRatio) is tie-free because 40/100 = 2/5 and 60/100 = 3/5 never hit .5, conserves ST + LT == line7 identically for every integer dollar (positive, zero, or negative), and agrees identically with ResidualLongTerm (line7 - line8). Truncation toward zero drops $1 whenever line7 is not a multiple of 5."
  )

  const ACTIVE_BOXD_BASIS_RULE: RuleChoice<BoxDLossBasis> := RuleChoice(
    "6781-BOXD-BASIS",
    AdjustedLine5NetLoss,
    UnadjustedLine2Loss,
    IrsSourceIds.CORPUS_irs_6781_form_2025__face_part_i__b01,
    IrsSourceIds.CORPUS_irs_6781_form_2025__box_c_mixed_straddle_account__b02,
    "Box D instructions define the excess prong as losses from section 1256 contracts minus (gains + $3,000/$1,500 MFS), which literally echoes line 2 columns (b) and (c). However, line 4 removes non-section 1256 mixed straddle, deferred straddle loss, and hedging amounts before determining whether line 5 shows a net section 1256 loss eligible for line 6. Both readings agree identically whenever line4Adjustments == 0; when line4Adjustments != 0, AdjustedLine5NetLoss is chosen so line 6 tracks the true adjusted net section 1256 loss."
  )

  const DEFAULT_POLICY: Policy := Policy(
    ACTIVE_SPLIT_ROUNDING_RULE.chosen,
    ACTIVE_BOXD_BASIS_RULE.chosen
  )

  function SplitRoundingConflictRecord(): RuleConflictRecord {
    RuleConflictRecord(
      ACTIVE_SPLIT_ROUNDING_RULE.id,
      "IRC_1256_MarkToMarket",
      "delegated_table",
      "IndependentRoundRatio (RoundRatio 40%/60%, equal to line7 - line8)",
      "TruncateTowardZero (drops $1 on non-multiples of 5)",
      ACTIVE_SPLIT_ROUNDING_RULE.chosenSource,
      ACTIVE_SPLIT_ROUNDING_RULE.rejectedSource,
      "All line7 values not divisible by 5",
      ACTIVE_SPLIT_ROUNDING_RULE.reason
    )
  }

  function BoxDBasisConflictRecord(): RuleConflictRecord {
    RuleConflictRecord(
      ACTIVE_BOXD_BASIS_RULE.id,
      "IRC_1256_MarkToMarket",
      "choice",
      "AdjustedLine5NetLoss (uses net line 5 after line 4 adjustments)",
      "UnadjustedLine2Loss (uses raw line 2(b) - line 2(c))",
      ACTIVE_BOXD_BASIS_RULE.chosenSource,
      ACTIVE_BOXD_BASIS_RULE.rejectedSource,
      "Only when line4Adjustments != 0 and Box D election is checked",
      ACTIVE_BOXD_BASIS_RULE.reason
    )
  }

  function ConflictRecords(): seq<RuleConflictRecord> {
    [SplitRoundingConflictRecord(), BoxDBasisConflictRecord()]
  }

  // ---------------------------------------------------------------------------
  // Typed inputs (`Facts`) and completed return values (`ReturnSnapshot`)
  // ---------------------------------------------------------------------------

  datatype Facts = Facts(
    filingStatus: FilingStatus,
    entityType: EntityType,
    line1Losses: seq<Dollars>,                // Line 1 col (b) loss magnitudes (>= 0)
    line1Gains: seq<Dollars>,                 // Line 1 col (c) gain amounts (>= 0)
    line4Adjustments: Dollars,                // Line 4 signed Form 1099-B / straddle / hedge adjustments
    boxDElectionChecked: bool,                // Box D: net § 1256 contracts loss carryback election
    electedCarrybackRequested: Dollars,       // Taxpayer's requested carryback amount on line 6 (>= 0)
    capitalLossCarryoverIfLine6Zero: Dollars, // ST+LT carryover to next year if line 6 were 0 (>= 0)
    prior3YrCarrybackCapacity: Dollars        // 3-year Sch D line 16 limit, no NOL increase (>= 0)
  )

  predicate FactsValid(f: Facts) {
    AllNonNeg(f.line1Losses) &&
    AllNonNeg(f.line1Gains) &&
    f.electedCarrybackRequested >= 0 &&
    f.capitalLossCarryoverIfLine6Zero >= 0 &&
    f.prior3YrCarrybackCapacity >= 0
  }

  datatype ReturnSnapshot = ReturnSnapshot(
    line2Loss: Dollars,
    line2Gain: Dollars,
    line3Net: Dollars,
    line5NetGainOrLoss: Dollars,
    line6Carryback: Dollars,
    line7CombinedNet: Dollars,
    line8ShortTerm: Dollars,
    line9LongTerm: Dollars
  )

  // ---------------------------------------------------------------------------
  // Helper: exact integer truncation toward zero (no floating point)
  // ---------------------------------------------------------------------------

  function TruncDiv(numerator: int, denominator: int): int
    requires denominator > 0
  {
    if numerator >= 0 then numerator / denominator
    else -((-numerator) / denominator)
  }

  // ---------------------------------------------------------------------------
  // Clause-atomic statutory predicates & functions — IRC § 1256(a)–(c)
  // ---------------------------------------------------------------------------

  // § 1256(a)(1): Mark-to-market gain or loss on year-end FMV vs adjusted basis.
  // Source: usc-26-2025::sec::s1256::a
  function Clause_1256_a_1_MarkToMarketGainLoss(
    fmvLastBusinessDay: Dollars,
    adjustedBasis: Dollars
  ): Dollars {
    fmvLastBusinessDay - adjustedBasis
  }

  // § 1256(a)(2): Proper basis adjustment for gain or loss previously marked to market.
  // Source: usc-26-2025::sec::s1256::a
  function Clause_1256_a_2_SubsequentAdjustedBasis(
    originalBasis: Dollars,
    priorMarkedGainLoss: Dollars
  ): Dollars {
    originalBasis + priorMarkedGainLoss
  }

  // § 1256(a)(3)(A): 40% short-term capital gain or loss share.
  // Source: usc-26-2025::sec::s1256::a; irs-6781-form-2025::sec::face-part-i::b01
  function Clause_1256_a_3_A_ShortTermShare(
    netGainLoss: Dollars,
    rounding: SplitRoundingMethod
  ): Dollars {
    match rounding
      case IndependentRoundRatio => RoundRatio(netGainLoss * 40, 100)
      case ResidualLongTerm      => RoundRatio(netGainLoss * 40, 100)
      case TruncateTowardZero    => TruncDiv(netGainLoss * 40, 100)
  }

  // § 1256(a)(3)(B): 60% long-term capital gain or loss share.
  // Source: usc-26-2025::sec::s1256::a; irs-6781-form-2025::sec::face-part-i::b01
  function Clause_1256_a_3_B_LongTermShare(
    netGainLoss: Dollars,
    stShare: Dollars,
    rounding: SplitRoundingMethod
  ): Dollars {
    match rounding
      case IndependentRoundRatio => RoundRatio(netGainLoss * 60, 100)
      case ResidualLongTerm      => netGainLoss - stShare
      case TruncateTowardZero    => TruncDiv(netGainLoss * 60, 100)
  }

  // § 1256(a)(4): All-§ 1256 straddle exempt from §§ 1092 and 263(g)
  // (provided it is not part of a larger straddle).
  // Source: usc-26-2025::sec::s1256::a
  predicate Clause_1256_a_4_ExemptFrom1092And263g(
    allPositionsAre1256: bool,
    partOfLargerStraddle: bool
  ) {
    allPositionsAre1256 && !partOfLargerStraddle
  }

  // § 1256(b)(1): Enumerated section 1256 contracts.
  // Source: usc-26-2025::sec::s1256::b
  predicate Clause_1256_b_1_IsEnumeratedContract(k: ContractKind) {
    match k
      case RegulatedFutures          => true
      case ForeignCurrency           => true
      case NonequityOption           => true
      case DealerEquityOption        => true
      case DealerSecuritiesFutures   => true
      case NonDealerSecuritiesFutures => false
      case SwapOrSimilar             => false
  }

  // § 1256(b)(2): Excluded contracts (non-dealer securities futures and swaps).
  // Source: usc-26-2025::sec::s1256::b
  predicate Clause_1256_b_2_IsExcludedContract(k: ContractKind) {
    match k
      case NonDealerSecuritiesFutures => true
      case SwapOrSimilar              => true
      case _                          => false
  }

  // § 1256(b): Net definition of a section 1256 contract.
  // Source: usc-26-2025::sec::s1256::b
  predicate Clause_1256_b_IsSection1256Contract(k: ContractKind) {
    Clause_1256_b_1_IsEnumeratedContract(k) && !Clause_1256_b_2_IsExcludedContract(k)
  }

  // § 1256(c)(1) & Form 6781 hedging exception: mark-to-market & 60/40 apply to
  // terminations/transfers of qualifying § 1256 contracts unless timely identified as a hedge.
  // Source: usc-26-2025::sec::s1256::c; irs-6781-form-2025::sec::mark-to-market-rules::b01
  predicate Clause_1256_c_1_AppliesToTermination(k: ContractKind, isHedging: bool) {
    Clause_1256_b_IsSection1256Contract(k) && !isHedging
  }

  // ---------------------------------------------------------------------------
  // Clause-atomic Form 6781 (2025) Part I functions (lines 1–9)
  // ---------------------------------------------------------------------------

  // Line 2, column (b): Sum of losses on line 1 column (b).
  // Source: irs-6781-form-2025::sec::face-part-i::b01
  function Clause_6781_L2b_TotalLosses(f: Facts): Dollars {
    SumSeq(f.line1Losses)
  }

  // Line 2, column (c): Sum of gains on line 1 column (c).
  // Source: irs-6781-form-2025::sec::face-part-i::b01
  function Clause_6781_L2c_TotalGains(f: Facts): Dollars {
    SumSeq(f.line1Gains)
  }

  // Line 3: Net gain or (loss) combining line 2 columns (b) and (c).
  // Source: irs-6781-form-2025::sec::face-part-i::b01
  function Clause_6781_L3_NetGainOrLoss(totalLosses: Dollars, totalGains: Dollars): Dollars {
    totalGains - totalLosses
  }

  // Line 5: Combine lines 3 and 4.
  // Source: irs-6781-form-2025::sec::face-part-i::b01
  function Clause_6781_L5_CombinedNet(line3: Dollars, line4: Dollars): Dollars {
    line3 + line4
  }

  // Pass-through entity stop rule: partnerships and S corps stop at line 5;
  // lines 6 through 9 do not apply and are left blank (modeled as 0).
  // Source: irs-6781-form-2025::sec::line-5::b01
  predicate Clause_6781_IsPassThroughEntity(e: EntityType) {
    e == Partnership || e == SCorp
  }

  // Box D eligibility: corporations, estates, trusts (and pass-throughs) are ineligible.
  // Source: irs-6781-form-2025::sec::box-c-mixed-straddle-account::b02;
  //         irs-6781-form-2025::sec::line-5::b01
  predicate Clause_6781_BoxD_IsEligibleEntity(e: EntityType) {
    e == Individual
  }

  // Box D fixed statutory capital-loss allowance: $3,000 ($1,500 if MFS).
  // Note: Not inflation-indexed in TY 2025.
  // Source: irs-6781-form-2025::sec::box-c-mixed-straddle-account::b02
  function Clause_6781_BoxD_CapitalLossAllowance(status: FilingStatus): Dollars {
    if status == MFS then 1500 else 3000
  }

  // Box D prong 1: excess of § 1256 losses over (§ 1256 gains + $3,000 / $1,500 MFS).
  // See ACTIVE_BOXD_BASIS_RULE for AdjustedLine5NetLoss vs UnadjustedLine2Loss.
  // Source: irs-6781-form-2025::sec::box-c-mixed-straddle-account::b02;
  //         irs-6781-form-2025::sec::face-part-i::b01
  function Clause_6781_BoxD_ExcessLoss(
    f: Facts,
    line2Loss: Dollars,
    line2Gain: Dollars,
    line5: Dollars,
    basisRule: BoxDLossBasis
  ): Dollars {
    var allowance := Clause_6781_BoxD_CapitalLossAllowance(f.filingStatus);
    match basisRule
      case AdjustedLine5NetLoss => Pos(-line5 - allowance)
      case UnadjustedLine2Loss  => Pos(line2Loss - (line2Gain + allowance))
  }

  // Box D net section 1256 contracts loss: smaller of prong 1 and capital loss carryover
  // if line 6 were zero.
  // Source: irs-6781-form-2025::sec::box-c-mixed-straddle-account::b02
  function Clause_6781_BoxD_NetSection1256ContractsLoss(
    f: Facts,
    line2Loss: Dollars,
    line2Gain: Dollars,
    line5: Dollars,
    basisRule: BoxDLossBasis
  ): Dollars {
    var excess := Clause_6781_BoxD_ExcessLoss(f, line2Loss, line2Gain, line5, basisRule);
    Pos(Min(excess, f.capitalLossCarryoverIfLine6Zero))
  }

  // Box D maximum allowable carryback: capped by 3-year carryback capacity (Sch D line 16
  // gain limits without increasing or producing an NOL).
  // Source: irs-6781-form-2025::sec::box-c-mixed-straddle-account::b02;
  //         irs-6781-form-2025::sec::box-c-mixed-straddle-account::b03
  function Clause_6781_BoxD_MaxCarryback(
    f: Facts,
    line2Loss: Dollars,
    line2Gain: Dollars,
    line5: Dollars,
    basisRule: BoxDLossBasis
  ): Dollars {
    var netLoss := Clause_6781_BoxD_NetSection1256ContractsLoss(f, line2Loss, line2Gain, line5, basisRule);
    Pos(Min(netLoss, f.prior3YrCarrybackCapacity))
  }

  // Line 6: Loss carried back under Box D election (positive number, or 0 if inapplicable).
  // Source: irs-6781-form-2025::sec::face-part-i::b01;
  //         irs-6781-form-2025::sec::line-5::b01;
  //         irs-6781-form-2025::sec::box-c-mixed-straddle-account::b02
  function Clause_6781_L6_Carryback(
    f: Facts,
    line2Loss: Dollars,
    line2Gain: Dollars,
    line5: Dollars,
    p: Policy
  ): Dollars {
    if Clause_6781_IsPassThroughEntity(f.entityType)
       || !Clause_6781_BoxD_IsEligibleEntity(f.entityType)
       || !f.boxDElectionChecked
       || line5 >= 0
    then 0
    else
      var maxCb := Clause_6781_BoxD_MaxCarryback(f, line2Loss, line2Gain, line5, p.boxDLossBasis);
      Pos(Min(f.electedCarrybackRequested, maxCb))
  }

  // Line 7: Combine lines 5 and 6 (blank / 0 for partnerships and S corps).
  // Source: irs-6781-form-2025::sec::face-part-i::b01;
  //         irs-6781-form-2025::sec::line-5::b01
  function Clause_6781_L7_CombinedNetAfterCarryback(
    f: Facts,
    line5: Dollars,
    line6: Dollars
  ): Dollars {
    if Clause_6781_IsPassThroughEntity(f.entityType) then 0
    else line5 + line6
  }

  // Line 8: Short-term capital gain or (loss) = 40% of line 7 (0 for pass-throughs).
  // Source: usc-26-2025::sec::s1256::a;
  //         irs-6781-form-2025::sec::face-part-i::b01;
  //         irs-6781-form-2025::sec::line-5::b01
  function Clause_6781_L8_ShortTerm(f: Facts, line7: Dollars, p: Policy): Dollars {
    if Clause_6781_IsPassThroughEntity(f.entityType) then 0
    else Clause_1256_a_3_A_ShortTermShare(line7, p.splitRounding)
  }

  // Line 9: Long-term capital gain or (loss) = 60% of line 7 (0 for pass-throughs).
  // Source: usc-26-2025::sec::s1256::a;
  //         irs-6781-form-2025::sec::face-part-i::b01;
  //         irs-6781-form-2025::sec::line-5::b01
  function Clause_6781_L9_LongTerm(f: Facts, line7: Dollars, line8: Dollars, p: Policy): Dollars {
    if Clause_6781_IsPassThroughEntity(f.entityType) then 0
    else Clause_1256_a_3_B_LongTermShare(line7, line8, p.splitRounding)
  }

  // ---------------------------------------------------------------------------
  // Canonical expected return, declarative predicate, and sound checker
  // ---------------------------------------------------------------------------

  function ExpectedReturn_IRC_1256(f: Facts, p: Policy): ReturnSnapshot {
    var l2b := Clause_6781_L2b_TotalLosses(f);
    var l2c := Clause_6781_L2c_TotalGains(f);
    var l3  := Clause_6781_L3_NetGainOrLoss(l2b, l2c);
    var l5  := Clause_6781_L5_CombinedNet(l3, f.line4Adjustments);
    var l6  := Clause_6781_L6_Carryback(f, l2b, l2c, l5, p);
    var l7  := Clause_6781_L7_CombinedNetAfterCarryback(f, l5, l6);
    var l8  := Clause_6781_L8_ShortTerm(f, l7, p);
    var l9  := Clause_6781_L9_LongTerm(f, l7, l8, p);
    ReturnSnapshot(l2b, l2c, l3, l5, l6, l7, l8, l9)
  }

  predicate ReturnObeys_IRC_1256(f: Facts, r: ReturnSnapshot, p: Policy) {
    var exp := ExpectedReturn_IRC_1256(f, p);
    r.line2Loss == exp.line2Loss &&
    r.line2Gain == exp.line2Gain &&
    r.line3Net == exp.line3Net &&
    r.line5NetGainOrLoss == exp.line5NetGainOrLoss &&
    r.line6Carryback == exp.line6Carryback &&
    r.line7CombinedNet == exp.line7CombinedNet &&
    r.line8ShortTerm == exp.line8ShortTerm &&
    r.line9LongTerm == exp.line9LongTerm
  }

  function Check_IRC_1256(f: Facts, r: ReturnSnapshot, p: Policy): seq<ClauseViolation>
    ensures |Check_IRC_1256(f, r, p)| == 0 <==> ReturnObeys_IRC_1256(f, r, p)
  {
    var exp := ExpectedReturn_IRC_1256(f, p);
    (if r.line2Loss != exp.line2Loss then
       [ClauseViolation("IRC 1256 / Form 6781", "Line 2(b)",
         "Total line 1(b) losses must equal SumSeq(line1Losses)",
         exp.line2Loss, r.line2Loss)]
     else []) +
    (if r.line2Gain != exp.line2Gain then
       [ClauseViolation("IRC 1256 / Form 6781", "Line 2(c)",
         "Total line 1(c) gains must equal SumSeq(line1Gains)",
         exp.line2Gain, r.line2Gain)]
     else []) +
    (if r.line3Net != exp.line3Net then
       [ClauseViolation("IRC 1256 / Form 6781", "Line 3",
         "Net gain or (loss) must equal line 2(c) minus line 2(b)",
         exp.line3Net, r.line3Net)]
     else []) +
    (if r.line5NetGainOrLoss != exp.line5NetGainOrLoss then
       [ClauseViolation("IRC 1256 / Form 6781", "Line 5",
         "Combined line 5 must equal line 3 plus line 4 adjustments",
         exp.line5NetGainOrLoss, r.line5NetGainOrLoss)]
     else []) +
    (if r.line6Carryback != exp.line6Carryback then
       [ClauseViolation("IRC 1256 / Form 6781 / Box D", "Line 6",
         "Box D net section 1256 contracts loss carryback mismatch",
         exp.line6Carryback, r.line6Carryback)]
     else []) +
    (if r.line7CombinedNet != exp.line7CombinedNet then
       [ClauseViolation("IRC 1256 / Form 6781", "Line 7",
         "Line 7 must equal line 5 plus line 6 (0 for partnerships/S corps)",
         exp.line7CombinedNet, r.line7CombinedNet)]
     else []) +
    (if r.line8ShortTerm != exp.line8ShortTerm then
       [ClauseViolation("IRC 1256(a)(3)(A) / Form 6781", "Line 8",
         "Short-term capital gain or (loss) must be 40% of line 7 (0 for pass-throughs)",
         exp.line8ShortTerm, r.line8ShortTerm)]
     else []) +
    (if r.line9LongTerm != exp.line9LongTerm then
       [ClauseViolation("IRC 1256(a)(3)(B) / Form 6781", "Line 9",
         "Long-term capital gain or (loss) must be 60% of line 7 (0 for pass-throughs)",
         exp.line9LongTerm, r.line9LongTerm)]
     else [])
  }

  // Convenience entry points using DEFAULT_POLICY
  predicate ReturnObeys_IRC_1256_Default(f: Facts, r: ReturnSnapshot) {
    ReturnObeys_IRC_1256(f, r, DEFAULT_POLICY)
  }

  function Check_IRC_1256_Default(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_IRC_1256_Default(f, r)| == 0 <==> ReturnObeys_IRC_1256_Default(f, r)
  {
    Check_IRC_1256(f, r, DEFAULT_POLICY)
  }

  // ---------------------------------------------------------------------------
  // Contract-Level Checker (§ 1256(a)(1)-(2), (a)(4), (b), (c)(1))
  // ---------------------------------------------------------------------------

  datatype ContractPositionFacts = ContractPositionFacts(
    kind: ContractKind,
    isHedging: bool,
    originalBasis: Dollars,
    priorMarkedGainLoss: Dollars,
    fmvLastBusinessDay: Dollars,
    allPositionsAre1256: bool,
    partOfLargerStraddle: bool
  )

  datatype ContractPositionSnapshot = ContractPositionSnapshot(
    isSection1256Contract: bool,
    appliesToTermination: bool,
    adjustedBasisBeforeMtm: Dollars,
    markToMarketGainLoss: Dollars,
    exemptFrom1092And263g: bool
  )

  predicate ReturnObeys_IRC_1256_Contract(
    c: ContractPositionFacts,
    s: ContractPositionSnapshot
  ) {
    var is1256 := Clause_1256_b_IsSection1256Contract(c.kind);
    var applies := Clause_1256_c_1_AppliesToTermination(c.kind, c.isHedging);
    var adjBasis := Clause_1256_a_2_SubsequentAdjustedBasis(c.originalBasis, c.priorMarkedGainLoss);
    var mtm := if applies then Clause_1256_a_1_MarkToMarketGainLoss(c.fmvLastBusinessDay, adjBasis) else 0;
    var exempt := Clause_1256_a_4_ExemptFrom1092And263g(c.allPositionsAre1256, c.partOfLargerStraddle);
    s.isSection1256Contract == is1256 &&
    s.appliesToTermination == applies &&
    s.adjustedBasisBeforeMtm == adjBasis &&
    s.markToMarketGainLoss == mtm &&
    s.exemptFrom1092And263g == exempt
  }

  function Check_IRC_1256_Contract(
    c: ContractPositionFacts,
    s: ContractPositionSnapshot
  ): seq<ClauseViolation>
    ensures |Check_IRC_1256_Contract(c, s)| == 0 <==> ReturnObeys_IRC_1256_Contract(c, s)
  {
    var is1256 := Clause_1256_b_IsSection1256Contract(c.kind);
    var applies := Clause_1256_c_1_AppliesToTermination(c.kind, c.isHedging);
    var adjBasis := Clause_1256_a_2_SubsequentAdjustedBasis(c.originalBasis, c.priorMarkedGainLoss);
    var mtm := if applies then Clause_1256_a_1_MarkToMarketGainLoss(c.fmvLastBusinessDay, adjBasis) else 0;
    var exempt := Clause_1256_a_4_ExemptFrom1092And263g(c.allPositionsAre1256, c.partOfLargerStraddle);
    (if s.isSection1256Contract != is1256 then
       [ClauseViolation("IRC 1256", IrsSourceIds.USC_s1256__b,
         "Section 1256 contract classification mismatch (§ 1256(b)(1)-(2))",
         if is1256 then 1 else 0, if s.isSection1256Contract then 1 else 0)]
     else []) +
    (if s.appliesToTermination != applies then
       [ClauseViolation("IRC 1256", IrsSourceIds.USC_s1256__c,
         "Section 1256(c)(1) / hedging applicability mismatch",
         if applies then 1 else 0, if s.appliesToTermination then 1 else 0)]
     else []) +
    (if s.adjustedBasisBeforeMtm != adjBasis then
       [ClauseViolation("IRC 1256", IrsSourceIds.USC_s1256__a,
         "Section 1256(a)(2) prior mark-to-market basis adjustment mismatch",
         adjBasis, s.adjustedBasisBeforeMtm)]
     else []) +
    (if s.markToMarketGainLoss != mtm then
       [ClauseViolation("IRC 1256", IrsSourceIds.USC_s1256__a,
         "Section 1256(a)(1) year-end mark-to-market gain/loss mismatch",
         mtm, s.markToMarketGainLoss)]
     else []) +
    (if s.exemptFrom1092And263g != exempt then
       [ClauseViolation("IRC 1256", IrsSourceIds.USC_s1256__a,
         "Section 1256(a)(4) straddle exemption from §§ 1092/263(g) mismatch",
         if exempt then 1 else 0, if s.exemptFrom1092And263g then 1 else 0)]
     else [])
  }

  // ---------------------------------------------------------------------------
  // Machine-checked Z3 lemmas (10 theorems)
  // ---------------------------------------------------------------------------

  // 1. Exact 60/40 sum conservation: RoundRatio(net*40, 100) + RoundRatio(net*60, 100) == net
  //    for ALL integer dollars (positive, zero, negative, even, and odd).
  lemma Lemma_IRC_1256_SumConservation(net: Dollars, rounding: SplitRoundingMethod)
    requires rounding == IndependentRoundRatio || rounding == ResidualLongTerm
    ensures var st := Clause_1256_a_3_A_ShortTermShare(net, rounding);
            var lt := Clause_1256_a_3_B_LongTermShare(net, st, rounding);
            st + lt == net
  {
    if rounding == IndependentRoundRatio {
      var a := 2 * (net * 40) + 100;
      var b := 2 * (net * 60) + 100;
      var q1 := a / 200;
      var q2 := b / 200;
      var r1 := a % 200;
      var r2 := b % 200;
      assert q1 * 200 + r1 == a;
      assert q2 * 200 + r2 == b;
      assert 0 <= r1 < 200 && 0 <= r2 < 200;
      // 80 * net + 100 ≡ 20 (mod 40), so r1 != 0 and r2 != 0.
      assert r1 % 40 == 20;
      assert r2 % 40 == 20;
      assert 0 < r1 && 0 < r2;
      assert a + b == 200 * net + 200;
      assert (q1 + q2) * 200 + (r1 + r2) == 200 * (net + 1);
      assert 0 < r1 + r2 < 400;
      assert r1 + r2 == 200;
      assert q1 + q2 == net;
    }
  }

  // 2. Equivalence of IndependentRoundRatio and ResidualLongTerm for EVERY integer dollar.
  lemma Lemma_IRC_1256_IndependentEqualsResidual(net: Dollars)
    ensures var st := Clause_1256_a_3_A_ShortTermShare(net, IndependentRoundRatio);
            Clause_1256_a_3_B_LongTermShare(net, st, IndependentRoundRatio)
              == Clause_1256_a_3_B_LongTermShare(net, st, ResidualLongTerm)
  {
    Lemma_IRC_1256_SumConservation(net, IndependentRoundRatio);
  }

  // 3. Sign preservation (and strict sign preservation on LT for any nonzero net).
  lemma Lemma_IRC_1256_SignPreservation(net: Dollars, rounding: SplitRoundingMethod)
    requires rounding == IndependentRoundRatio || rounding == ResidualLongTerm
    ensures var st := Clause_1256_a_3_A_ShortTermShare(net, rounding);
            var lt := Clause_1256_a_3_B_LongTermShare(net, st, rounding);
            (net >= 0 ==> st >= 0 && lt >= 0) &&
            (net <= 0 ==> st <= 0 && lt <= 0) &&
            (net > 0 ==> lt > 0) &&
            (net < 0 ==> lt < 0)
  {
    var st := Clause_1256_a_3_A_ShortTermShare(net, rounding);
    var lt := Clause_1256_a_3_B_LongTermShare(net, st, rounding);
    Lemma_IRC_1256_IndependentEqualsResidual(net);
    assert lt == RoundRatio(net * 60, 100);
    if net >= 0 {
      RoundRatioNonNeg(net * 40, 100);
      RoundRatioNonNeg(net * 60, 100);
    }
    if net > 0 {
      assert 2 * (net * 60) + 100 >= 220;
    }
    if net <= 0 {
      assert 2 * (net * 40) + 100 <= 100;
      assert 2 * (net * 60) + 100 <= 100;
    }
    if net < 0 {
      assert 2 * (net * 60) + 100 <= -20;
    }
  }

  // 4. Zero net gain/loss yields zero short-term and zero long-term share under all methods.
  lemma Lemma_IRC_1256_ZeroNetGivesZeroSplits(rounding: SplitRoundingMethod)
    ensures var st := Clause_1256_a_3_A_ShortTermShare(0, rounding);
            var lt := Clause_1256_a_3_B_LongTermShare(0, st, rounding);
            st == 0 && lt == 0
  {}

  // 5. Uniqueness (no loophole): any two compliant returns for the same Facts & Policy are equal.
  lemma Lemma_IRC_1256_Uniqueness(f: Facts, p: Policy, r1: ReturnSnapshot, r2: ReturnSnapshot)
    requires ReturnObeys_IRC_1256(f, r1, p) && ReturnObeys_IRC_1256(f, r2, p)
    ensures r1 == r2
  {}

  // 6. Carryback statutory bounds & no-gain-flip property under DEFAULT_POLICY.
  lemma Lemma_IRC_1256_CarrybackBoundsAndNoGainFlip(f: Facts, r: ReturnSnapshot)
    requires FactsValid(f)
    requires ReturnObeys_IRC_1256(f, r, DEFAULT_POLICY)
    ensures r.line6Carryback >= 0
    ensures r.line5NetGainOrLoss >= 0 ==> r.line6Carryback == 0
    ensures r.line6Carryback > 0 ==>
              r.line7CombinedNet <= -Clause_6781_BoxD_CapitalLossAllowance(f.filingStatus) &&
              r.line7CombinedNet < 0
    ensures !Clause_6781_IsPassThroughEntity(f.entityType) ==>
              r.line8ShortTerm + r.line9LongTerm == r.line7CombinedNet
    ensures Clause_6781_IsPassThroughEntity(f.entityType) ==>
              r.line6Carryback == 0 && r.line7CombinedNet == 0 &&
              r.line8ShortTerm == 0 && r.line9LongTerm == 0
  {
    if !Clause_6781_IsPassThroughEntity(f.entityType) {
      Lemma_IRC_1256_SumConservation(r.line7CombinedNet, DEFAULT_POLICY.splitRounding);
    }
    if r.line6Carryback > 0 {
      var allowance := Clause_6781_BoxD_CapitalLossAllowance(f.filingStatus);
      assert !Clause_6781_IsPassThroughEntity(f.entityType);
      assert Clause_6781_BoxD_IsEligibleEntity(f.entityType);
      assert f.boxDElectionChecked;
      assert r.line5NetGainOrLoss < 0;
      assert r.line6Carryback <= -r.line5NetGainOrLoss - allowance;
      assert r.line7CombinedNet == r.line5NetGainOrLoss + r.line6Carryback;
      assert r.line7CombinedNet <= -allowance;
    }
  }

  // 7. Divergence witness for ACTIVE_SPLIT_ROUNDING_RULE:
  //    At net = $1, IndependentRoundRatio gives (0, 1) summing to $1, whereas
  //    TruncateTowardZero gives (0, 0) losing $1.
  lemma Lemma_IRC_1256_SplitRoundingDivergesAtOne()
    ensures var stR := Clause_1256_a_3_A_ShortTermShare(1, IndependentRoundRatio);
            var ltR := Clause_1256_a_3_B_LongTermShare(1, stR, IndependentRoundRatio);
            var stT := Clause_1256_a_3_A_ShortTermShare(1, TruncateTowardZero);
            var ltT := Clause_1256_a_3_B_LongTermShare(1, stT, TruncateTowardZero);
            stR == 0 && ltR == 1 && stR + ltR == 1 &&
            stT == 0 && ltT == 0 && stT + ltT == 0 &&
            ltR != ltT
  {}

  // 8. Partial-conflict pair for ACTIVE_BOXD_BASIS_RULE:
  //    (a) Boundary agreement when line4Adjustments == 0.
  lemma Lemma_IRC_1256_BoxDBasisAgreesWhenLine4Zero(f: Facts)
    requires f.line4Adjustments == 0
    ensures ExpectedReturn_IRC_1256(f, Policy(IndependentRoundRatio, AdjustedLine5NetLoss))
              == ExpectedReturn_IRC_1256(f, Policy(IndependentRoundRatio, UnadjustedLine2Loss))
  {
    var l2b := Clause_6781_L2b_TotalLosses(f);
    var l2c := Clause_6781_L2c_TotalGains(f);
    var l3  := Clause_6781_L3_NetGainOrLoss(l2b, l2c);
    var l5  := Clause_6781_L5_CombinedNet(l3, f.line4Adjustments);
    assert -l5 == l2b - l2c;
  }

  //    (b) Divergence witness when line4Adjustments != 0 (e.g. $5,000 adjustment on $10,000 loss).
  lemma Lemma_IRC_1256_BoxDBasisDivergesWithLine4()
    ensures var f := Facts(
              Single, Individual,
              [10000], [], 5000,
              true, 10000, 10000, 10000
            );
            var rAdj := ExpectedReturn_IRC_1256(f, Policy(IndependentRoundRatio, AdjustedLine5NetLoss));
            var rRaw := ExpectedReturn_IRC_1256(f, Policy(IndependentRoundRatio, UnadjustedLine2Loss));
            rAdj.line6Carryback == 2000 &&
            rRaw.line6Carryback == 7000 &&
            rAdj.line6Carryback != rRaw.line6Carryback
  {}

  // 9. Monotonicity in gains (non-passthrough, no Box D election): adding a non-negative
  //    gain entry cannot decrease line 3, line 5, line 7, line 8, or line 9.
  lemma Lemma_IRC_1256_MonotonicityInGains(f: Facts, extraGain: Dollars, p: Policy)
    requires FactsValid(f) && extraGain >= 0
    requires !Clause_6781_IsPassThroughEntity(f.entityType)
    requires !f.boxDElectionChecked
    requires p.splitRounding == IndependentRoundRatio || p.splitRounding == ResidualLongTerm
    ensures var f2 := f.(line1Gains := f.line1Gains + [extraGain]);
            var r1 := ExpectedReturn_IRC_1256(f, p);
            var r2 := ExpectedReturn_IRC_1256(f2, p);
            r1.line3Net <= r2.line3Net &&
            r1.line5NetGainOrLoss <= r2.line5NetGainOrLoss &&
            r1.line7CombinedNet <= r2.line7CombinedNet &&
            r1.line8ShortTerm <= r2.line8ShortTerm &&
            r1.line9LongTerm <= r2.line9LongTerm
  {
    var f2 := f.(line1Gains := f.line1Gains + [extraGain]);
    SumSeqAppend(f.line1Gains, extraGain);
    var r1 := ExpectedReturn_IRC_1256(f, p);
    var r2 := ExpectedReturn_IRC_1256(f2, p);
    assert r1.line7CombinedNet <= r2.line7CombinedNet;
    RoundRatioMonotone(r1.line7CombinedNet * 40, r2.line7CombinedNet * 40, 100);
    Lemma_IRC_1256_IndependentEqualsResidual(r1.line7CombinedNet);
    Lemma_IRC_1256_IndependentEqualsResidual(r2.line7CombinedNet);
    RoundRatioMonotone(r1.line7CombinedNet * 60, r2.line7CombinedNet * 60, 100);
  }

  // 10. Partition soundness of § 1256(b)(1) enumerations and § 1256(b)(2) exclusions.
  lemma Lemma_IRC_1256_ContractDefinitionDisjointness(k: ContractKind)
    ensures Clause_1256_b_1_IsEnumeratedContract(k) <==> !Clause_1256_b_2_IsExcludedContract(k)
  {}

  // ---------------------------------------------------------------------------
  // Statutory Subdivision Coverage & Citation Traceability
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<ClauseCitation> {
    [
      ClauseCitation("Clause_1256_a_1_MarkToMarketGainLoss", [IrsSourceIds.USC_s1256__a]),
      ClauseCitation("Clause_1256_a_2_SubsequentAdjustedBasis", [IrsSourceIds.USC_s1256__a]),
      ClauseCitation("Clause_1256_a_3_A_ShortTermShare", [IrsSourceIds.USC_s1256__a, IrsSourceIds.CORPUS_irs_6781_form_2025__face_part_i__b01]),
      ClauseCitation("Clause_1256_a_3_B_LongTermShare", [IrsSourceIds.USC_s1256__a, IrsSourceIds.CORPUS_irs_6781_form_2025__face_part_i__b01]),
      ClauseCitation("Clause_1256_a_4_ExemptFrom1092And263g", [IrsSourceIds.USC_s1256__a]),
      ClauseCitation("Clause_1256_b_1_IsEnumeratedContract", [IrsSourceIds.USC_s1256__b]),
      ClauseCitation("Clause_1256_b_2_IsExcludedContract", [IrsSourceIds.USC_s1256__b]),
      ClauseCitation("Clause_1256_b_IsSection1256Contract", [IrsSourceIds.USC_s1256__b]),
      ClauseCitation("Clause_1256_c_1_AppliesToTermination", [IrsSourceIds.USC_s1256__c, IrsSourceIds.USC_s1256__e_1, IrsSourceIds.CORPUS_irs_6781_form_2025__mark_to_market_rules__b01]),
      ClauseCitation("Clause_6781_L6_Carryback", [IrsSourceIds.CORPUS_irs_6781_form_2025__face_part_i__b01, IrsSourceIds.CORPUS_irs_6781_form_2025__box_c_mixed_straddle_account__b02])
    ]
  }

  function Coverage(): ModuleCoverage {
    ModuleCoverage(
      moduleName := "IRC_1256_MarkToMarket",
      coveredSections := [IrsSourceIds.SEC_USC_s1256],
      clauseCitations := ClauseCitations(),
      outOfScope := [
        OutOfScopeBlock(IrsSourceIds.USC_s1256__d, "Mixed straddle elections (Form 6781 Boxes A/B/C and Part II); adjustments enter Part I upstream via line4Adjustments."),
        OutOfScopeBlock(IrsSourceIds.USC_s1256__e_2, "Cross-reference to § 1221(b)(2) hedging transaction definition and identification rules; determined upstream in isHedging."),
        OutOfScopeBlock(IrsSourceIds.USC_s1256__e_3_A, "Syndicate disqualification from hedging exception; entity-level syndicate status screened upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1256__e_3_B, "Definition of syndicate (>35% losses allocated to limited partners/entrepreneurs); entity-level test upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1256__e_3_C, "Active management attribution exceptions to syndicate test heading; entity-level test upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1256__e_3_C_cont, "Adopted child blood-relationship rule for § 1256(e)(3)(C); entity-level attribution upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1256__e_3_C_i, "Active management participation exception for syndicate test; entity-level test upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1256__e_3_C_ii, "Family member attribution of active management for syndicate test; entity-level test upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1256__e_3_C_iii, "5-year prior active management exception for syndicate test; entity-level test upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1256__e_3_C_iv, "Estate of active manager exception for syndicate test; entity-level test upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1256__e_3_C_v, "Treasury regulatory active-management determination for syndicate test; entity-level test upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1256__e_4_A, "Limitation on hedging losses allocable to limited partners/entrepreneurs; entity-level loss limitation out of scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1256__e_4_B, "Economic-loss exception to limited-partner hedging loss cap; entity-level loss limitation out of scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1256__e_4_C, "Non-stock/non-securities hedging exception to § 1256(e)(4); entity-level rule out of scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1256__e_4_D, "Definition of hedging loss for § 1256(e)(4); entity-level rule out of scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1256__e_4_E, "Cross-reference to § 1092(a)(3) unrecognized gain for hedging loss limitation; out of scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1256__f_1, "Denial of capital gain treatment for property identified as part of a hedging transaction; character screened upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1256__f_2, "Exclusion of ordinary income property from 60/40 capital gain split; screened upstream before Form 6781."),
        OutOfScopeBlock(IrsSourceIds.USC_s1256__f_3, "Capital gain/loss treatment for traders in § 1256 contracts (excluding hedging); character reflected in Part I."),
        OutOfScopeBlock(IrsSourceIds.USC_s1256__f_4, "Limited partner/entrepreneur capital loss limitation on dealer equity options; pass-through K-1 rule out of scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1256__f_5, "Exemption of § 1256 mark-to-market losses from § 1091 wash-sale rules; cross-statute coordination."),
        OutOfScopeBlock(IrsSourceIds.USC_s1256__g, "Subsection (g) definitions heading for section 1256 contract categories."),
        OutOfScopeBlock(IrsSourceIds.USC_s1256__g_1, "Regulated futures contract definition (marked-to-market on qualified board/exchange); classified upstream into ContractKind."),
        OutOfScopeBlock(IrsSourceIds.USC_s1256__g_2, "Foreign currency contract definition (interbank market); classified upstream into ContractKind."),
        OutOfScopeBlock(IrsSourceIds.USC_s1256__g_3, "Nonequity option definition (listed option other than equity option); classified upstream into ContractKind."),
        OutOfScopeBlock(IrsSourceIds.USC_s1256__g_4, "Dealer equity option definition (options dealer on qualified board); classified upstream into ContractKind."),
        OutOfScopeBlock(IrsSourceIds.USC_s1256__g_5, "Listed option definition; instrument classification performed upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1256__g_6, "Equity option definition (stock or narrow-based index); instrument classification performed upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1256__g_7, "Qualified board or exchange definition (SEC/CFTC registered); exchange classification performed upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1256__g_8, "Options dealer definition (registered market maker/specialist); taxpayer status determined upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1256__g_9, "Dealer securities futures contract definition; classified upstream into ContractKind.")
      ]
    )
  }
}
