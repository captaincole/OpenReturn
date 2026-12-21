/*
 * IRC § 170(b), (d), (f)(11) — Multi-Tier Charitable Contributions & Form 8283 Substantiation (TY 2025)
 *
 * Strictly blind Statute-Up Dafny 4.11 checker derived from:
 *   formal/dafny/packets/IRC_170_MultiTierCharity.md
 *
 * Covers:
 *   - Contribution base percentage caps (60%, 50%, 30%, 20%, and 10% offset):
 *       § 170(b)(1)(G), (A), (C), (B), (D)
 *   - 4-tier deduction ordering with explicit conflict Policy choices:
 *       Tier 1: 60% cash to public charities                 (§ 170(b)(1)(G))
 *       Tier 2: 50% ordinary-income/noncash public charities (§ 170(b)(1)(A))
 *       Tier 3: 30% capital gain property public charities   (§ 170(b)(1)(C))
 *               incl. optional § 170(b)(1)(C)(iii) basis-reduction election
 *       Tier 4a: 30% other/private non-operating foundation  (§ 170(b)(1)(B))
 *       Tier 4b: 20% capital gain property to private found. (§ 170(b)(1)(D))
 *   - Per-tier 5-year carryforward out & FIFO rollover helper (§ 170(d)(1)(A)-(C))
 *   - Form 8283 substantiation & qualified appraisal rules   (§ 170(f)(11)(A)-(G))
 *
 * Note on TY 2025 effective date:
 *   `federal.db` includes `§ 170(d)(1)(C)` cross-referencing a 0.5% floor under
 *   `§ 170(b)(1)(I)`. That floor applies to tax years beginning after Dec 31, 2025
 *   (TY 2026+) and is NOT applied in TY 2025 (see ACTIVE_FLOOR_OVERRIDE).
 */

include "../shared/TaxCore.dfy"

module IRC_170_MultiTierCharity {
  import opened TaxCore

  // =========================================================================
  // Statutory Constants (Fixed by Statute — Not COLA-Indexed)
  // =========================================================================

  // Percentage caps (basis points / percent)
  const PCT_60: int := 60  // usc-26-2025::sec::s170::b-1-G-i
  const PCT_50: int := 50  // usc-26-2025::sec::s170::b-1-A-cont
  const PCT_30: int := 30  // usc-26-2025::sec::s170::b-1-B, b-1-C-i, b-1-D-i
  const PCT_20: int := 20  // usc-26-2025::sec::s170::b-1-D-i
  const PCT_10: int := 10  // usc-26-2025::sec::s170::b-1-B

  // Carryover duration (usc-26-2025::sec::s170::d-1-A, b-1-B, b-1-C-ii, b-1-D-ii, b-1-G-ii)
  const CARRYOVER_MAX_YEARS: int := 5

  // Form 8283 substantiation thresholds (usc-26-2025::sec::s170::f-11-B, C, D)
  const FORM_8283_SEC_A_THRESHOLD: Dollars := 500      // strictly > $500
  const FORM_8283_SEC_B_THRESHOLD: Dollars := 5000     // strictly > $5,000
  const APPRAISAL_ATTACH_THRESHOLD: Dollars := 500000  // strictly > $500,000

  // =========================================================================
  // Conflict & Ambiguity Declarations (Single Source of Truth)
  // =========================================================================

  datatype Cash60OrderReading =
    | Cash60First  // § 170(b)(1)(G)(iii)(II): Tier 1 cash60 up to 60%, then Tier 2 prop50 capped at Pos(50% - cash60Allowed)
    | Prop50First  // § 170(b)(1)(G)(i) literal: Tier 2 prop50 up to 50%, then Tier 1 cash60 capped at Pos(60% - prop50 - capGain30)

  datatype B1BOffsetReading =
    | With10PctOffset  // OBBBA P.L. 119-21 § 70425(b)(2)(B)(ii) (eff. TY 2026+): subtract Min(cash60Allowed, 10% cap) from (A)+(G)
    | No10PctOffset    // TY 2025 law (2025 Pub. 526 Worksheet 2, Lines 19-24): Pos(50% - (cash60 + prop50 + capGain30))

  const ACTIVE_CASH_ORDER_RULE: RuleChoice<Cash60OrderReading> := RuleChoice(
    "170MT-G-ORDER",
    Cash60First,
    Prop50First,
    "usc-26-2025::sec::s170::b-1-G-iii",
    "usc-26-2025::sec::s170::b-1-G-i",
    "§ 170(b)(1)(G)(iii)(II) explicitly reduces the § 170(b)(1)(A) 50% limit by allowed (G) cash contributions, yielding Tier 1 (60% cash) before Tier 2 (50% noncash). Literal (G)(i) text instead subtracts (A) from 60%, producing a different result when cash60 and prop50 together exceed 50% of contribution base."
  )

  const ACTIVE_B1B_OFFSET_RULE: RuleChoice<B1BOffsetReading> := RuleChoice(
    "170MT-B1B-OFFSET",
    No10PctOffset,
    With10PctOffset,
    "2025 IRS Pub. 526 Worksheet 2, Lines 19-24; P.L. 119-21 § 70425(c) (TY 2026+ effective date)",
    "usc-26-2025::sec::s170::b-1-B (P.L. 119-21 § 70425(b)(2)(B)(ii), eff. TY 2026+)",
    "Neon High web adjudication (FLIP_DEFAULT): OBBBA P.L. 119-21 § 70425(b)(2)(B)(ii) inserted the 10% cash offset into § 170(b)(1)(B)(ii)(II), but § 70425(c) makes it effective only for tax years beginning after Dec. 31, 2025 (TY 2026+). Confirmed by 2025 IRS Pub. 526 Worksheet 2, Lines 19-24: TY 2025 uses No10PctOffset."
  )

  const ACTIVE_FLOOR_OVERRIDE: RuleOverride := RuleOverride(
    "170MT-EFFDATE-FLOOR",
    "usc-26-2025::sec::s170::d-1-C-i",
    "TY 2025 effective law (pre-OBBBA 0.5% floor)",
    "All TY 2025 individual charitable contribution returns",
    "federal.db snapshot includes § 170(d)(1)(C) referencing a 0.5-percent floor under § 170(b)(1)(I) (§ 170(b)(1)(I) itself is omitted from the packet). That floor applies beginning in TY 2026+, so TY 2025 enforces a $0 floor."
  )

  function ConflictRecord_CashOrder(): RuleConflictRecord {
    RuleConflictRecord(
      ACTIVE_CASH_ORDER_RULE.id,
      "IRC_170_MultiTierCharity",
      "choice",
      "Cash60First (§ 170(b)(1)(G)(iii)(II))",
      "Prop50First (§ 170(b)(1)(G)(i) literal)",
      ACTIVE_CASH_ORDER_RULE.chosenSource,
      ACTIVE_CASH_ORDER_RULE.rejectedSource,
      "cash60 > 0 && (prop50 > 0 || capGain30 > 0) && cash60 + prop50 + capGain30 > 50% CB",
      ACTIVE_CASH_ORDER_RULE.reason
    )
  }

  function ConflictRecord_B1BOffset(): RuleConflictRecord {
    RuleConflictRecord(
      ACTIVE_B1B_OFFSET_RULE.id,
      "IRC_170_MultiTierCharity",
      "effective_date",
      "No10PctOffset (TY 2025 law; Pub. 526 WS 2 L19-24)",
      "With10PctOffset (OBBBA P.L. 119-21 § 70425, eff. TY 2026+)",
      ACTIVE_B1B_OFFSET_RULE.chosenSource,
      ACTIVE_B1B_OFFSET_RULE.rejectedSource,
      "cash60 > 0 && (priv30 > 0 || privCapGain20 > 0)",
      ACTIVE_B1B_OFFSET_RULE.reason
    )
  }

  function ConflictRecord_FloorEffectiveDate(): RuleConflictRecord {
    RuleConflictRecord(
      ACTIVE_FLOOR_OVERRIDE.id,
      "IRC_170_MultiTierCharity",
      "effective_date",
      "No 0.5% floor for TY 2025",
      "0.5% floor carryforward rule (§ 170(d)(1)(C) / (b)(1)(I))",
      ACTIVE_FLOOR_OVERRIDE.overrideSource,
      ACTIVE_FLOOR_OVERRIDE.baseSource,
      ACTIVE_FLOOR_OVERRIDE.whenDesc,
      ACTIVE_FLOOR_OVERRIDE.reason
    )
  }

  function AllConflictRecords(): seq<RuleConflictRecord> {
    [
      ConflictRecord_CashOrder(),
      ConflictRecord_B1BOffset(),
      ConflictRecord_FloorEffectiveDate()
    ]
  }

  // =========================================================================
  // Core Data Types
  // =========================================================================

  datatype Policy = Policy(
    cashOrder: Cash60OrderReading,
    b1bOffset: B1BOffsetReading
  )

  const DEFAULT_POLICY: Policy := Policy(
    ACTIVE_CASH_ORDER_RULE.chosen,
    ACTIVE_B1B_OFFSET_RULE.chosen
  )

  // Property categories for § 170(f)(11)(A)(ii)(I) readily valued exception
  datatype PropertyKind =
    | Cash
    | PubliclyTradedSecurity   // § 6050L(a)(2)(B)
    | Inventory1221a1          // § 1221(a)(1)
    | QualifiedIp170e1Biii     // § 170(e)(1)(B)(iii)
    | QualifiedVehicleWithAck  // § 170(f)(12)(A)(ii) with (12)(B)(iii) ack
    | OtherNoncashProperty     // Requires qualified appraisal above $5,000

  // One aggregated group of similar items per § 170(f)(11)(F)
  datatype NoncashPropertyGroup = NoncashPropertyGroup(
    groupId: string,
    kind: PropertyKind,
    claimedDeduction: Dollars,          // Aggregated similar-item deduction claimed
    claimedOnReturn: bool,              // Taxpayer seeks to deduct this group
    isNonPscNonCloselyHeldCCorp: bool,  // § 170(f)(11)(B) C-corp exception
    hasForm8283SectionA: bool,          // § 170(f)(11)(B) property description
    hasForm8283SectionB: bool,          // § 170(f)(11)(C) appraisal summary info
    hasQualifiedAppraisal: bool,        // § 170(f)(11)(E)(i) qualified appraisal obtained
    appraiserHasDesignationOrEdu: bool, // § 170(f)(11)(E)(ii)(I)
    appraiserRegularlyCompensated: bool,// § 170(f)(11)(E)(ii)(II)
    appraiserVerifiableEduExp: bool,    // § 170(f)(11)(E)(iii)(I)
    appraiserProhibited330cIn3Yr: bool, // § 170(f)(11)(E)(iii)(II) (must be false!)
    appraisalAttachedToReturn: bool,    // § 170(f)(11)(D) required when > $500,000
    hasReasonableCause: bool            // § 170(f)(11)(A)(ii)(II) reasonable cause, not willful neglect
  )

  datatype Facts = Facts(
    agi: Dollars,                       // Contribution base (AGI w/o NOL carryback; § 170(b)(1)(H) not in packet)
    cash60: Dollars,                    // Tier 1: cash to § 170(b)(1)(A) public charities
    prop50: Dollars,                    // Tier 2: noncash ordinary-income / reduced-gain property to public charities
    capGain30: Dollars,                 // Tier 3: long-term capital gain property to public charities (FMV)
    electC3ReduceToBasis: bool,         // § 170(b)(1)(C)(iii) election to apply § 170(e)(1)
    capGain30ReducedBasis: Dollars,     // Reduced amount moving to Tier 2 when electC3ReduceToBasis is true
    priv30: Dollars,                    // Tier 4a: other / private non-operating foundation (non-cap-gain)
    privCapGain20: Dollars,             // Tier 4b: capital gain property to private non-operating foundation
    noncashGroups: seq<NoncashPropertyGroup>
  )

  datatype TierAmounts = TierAmounts(
    prop50Eff: Dollars,
    capGain30Eff: Dollars,
    cash60Allowed: Dollars,
    cash60Carryforward: Dollars,
    prop50Allowed: Dollars,
    prop50Carryforward: Dollars,
    capGain30Allowed: Dollars,
    capGain30Carryforward: Dollars,
    priv30Allowed: Dollars,
    priv30Carryforward: Dollars,
    privCapGain20Allowed: Dollars,
    privCapGain20Carryforward: Dollars,
    totalDeduction: Dollars,
    totalCarryforward: Dollars
  )

  datatype ReturnSnapshot = ReturnSnapshot(
    cash60Allowed: Dollars,
    cash60Carryforward: Dollars,
    prop50Allowed: Dollars,
    prop50Carryforward: Dollars,
    capGain30Allowed: Dollars,
    capGain30Carryforward: Dollars,
    priv30Allowed: Dollars,
    priv30Carryforward: Dollars,
    privCapGain20Allowed: Dollars,
    privCapGain20Carryforward: Dollars,
    totalDeduction: Dollars,
    totalCarryforward: Dollars,
    form8283SecARequired: bool,
    form8283SecBRequired: bool,
    appraisalAttachRequired: bool,
    noncashGroupAllowed: seq<bool>
  )

  predicate ValidContributionFacts(f: Facts) {
    f.cash60 >= 0 &&
    f.prop50 >= 0 &&
    f.capGain30 >= 0 &&
    f.capGain30ReducedBasis >= 0 &&
    (f.electC3ReduceToBasis ==> f.capGain30ReducedBasis <= f.capGain30) &&
    f.priv30 >= 0 &&
    f.privCapGain20 >= 0
  }

  predicate ValidFacts(f: Facts) {
    ValidContributionFacts(f) &&
    (forall i :: 0 <= i < |f.noncashGroups| ==> f.noncashGroups[i].claimedDeduction >= 0)
  }

  // =========================================================================
  // Clause-Atomic Statutory Functions — Percentage Caps
  // =========================================================================

  // Positive contribution base (negative or zero AGI yields $0 cap)
  function Clause_170b1_PosBase(agi: Dollars): Dollars {
    Pos(agi)
  }

  // 60% cash limit (usc-26-2025::sec::s170::b-1-G-i)
  function Clause_170b1G_Cap60(agi: Dollars): Dollars {
    RoundRatio(PCT_60 * Clause_170b1_PosBase(agi), 100)
  }

  // 50% general limit (usc-26-2025::sec::s170::b-1-A-cont)
  function Clause_170b1A_Cap50(agi: Dollars): Dollars {
    RoundRatio(PCT_50 * Clause_170b1_PosBase(agi), 100)
  }

  // 30% capital-gain / other limit (usc-26-2025::sec::s170::b-1-B, b-1-C-i, b-1-D-i)
  function Clause_170b1C_Cap30(agi: Dollars): Dollars {
    RoundRatio(PCT_30 * Clause_170b1_PosBase(agi), 100)
  }

  // 20% private-foundation capital-gain limit (usc-26-2025::sec::s170::b-1-D-i)
  function Clause_170b1D_Cap20(agi: Dollars): Dollars {
    RoundRatio(PCT_20 * Clause_170b1_PosBase(agi), 100)
  }

  // Effective 10% offset band for § 170(b)(1)(B)(ii)(II).
  // Defined as Pos(Cap60 - Cap50) to guarantee Cap50 + Cap10Eff == Cap60 exactly
  // (avoids the $1 half-up rounding overshoot when e.g. agi == 5: Round(2.5)+Round(0.5) = 4 > Round(3.0) = 3).
  // Matches RoundRatio(10 * Pos(agi), 100) identically whenever agi % 10 == 0.
  function Clause_170b1B_Cap10Offset(agi: Dollars): Dollars {
    Pos(Clause_170b1G_Cap60(agi) - Clause_170b1A_Cap50(agi))
  }

  // =========================================================================
  // Clause-Atomic Statutory Functions — § 170(b)(1)(C)(iii) Election
  // =========================================================================

  // Effective Tier 2 pool after optional § 170(b)(1)(C)(iii) election
  // (usc-26-2025::sec::s170::b-1-C-iii)
  function Clause_170b1Ciii_EffectiveProp50(f: Facts): Dollars {
    if f.electC3ReduceToBasis then f.prop50 + f.capGain30ReducedBasis else f.prop50
  }

  // Effective Tier 3 pool after optional § 170(b)(1)(C)(iii) election
  // When elected, clauses (C)(i) and (C)(ii) do not apply.
  // (usc-26-2025::sec::s170::b-1-C-iii)
  function Clause_170b1Ciii_EffectiveCapGain30(f: Facts): Dollars {
    if f.electC3ReduceToBasis then 0 else f.capGain30
  }

  // =========================================================================
  // Clause-Atomic Statutory Functions — Tiers 1, 2, 3 Ordering
  // =========================================================================

  // Tier 1 under Cash60First: cash60 capped at 60% * Pos(AGI)
  // (usc-26-2025::sec::s170::b-1-G-i, b-1-G-iii)
  function Clause_170b1G_Cash60Allowed_CashFirst(cash60: Dollars, cap60: Dollars): Dollars {
    Min(cash60, cap60)
  }

  // Tier 2 under Cash60First: prop50 capped at Pos(50% * Pos(AGI) - cash60Allowed)
  // (usc-26-2025::sec::s170::b-1-A-cont, b-1-G-iii)
  function Clause_170b1A_Prop50Allowed_CashFirst(
    prop50Eff: Dollars,
    cap50: Dollars,
    cash60Allowed: Dollars
  ): Dollars {
    Min(prop50Eff, Pos(cap50 - cash60Allowed))
  }

  // Tier 3 under Cash60First: capGain30 capped at Min(30%, Pos(50% - cash60Allowed - prop50Allowed))
  // (usc-26-2025::sec::s170::b-1-C-i, b-1-A-cont, b-1-G-iii)
  function Clause_170b1C_CapGain30Allowed(
    capGain30Eff: Dollars,
    cap30: Dollars,
    cap50: Dollars,
    cash60Allowed: Dollars,
    prop50Allowed: Dollars
  ): Dollars {
    Min(capGain30Eff, Min(cap30, Pos(cap50 - cash60Allowed - prop50Allowed)))
  }

  // Alternative Prop50First reading (rejected in ACTIVE_CASH_ORDER_RULE):
  // (usc-26-2025::sec::s170::b-1-G-i literal text)
  function Clause_170b1A_Prop50Allowed_PropFirst(prop50Eff: Dollars, cap50: Dollars): Dollars {
    Min(prop50Eff, cap50)
  }

  function Clause_170b1C_CapGain30Allowed_PropFirst(
    capGain30Eff: Dollars,
    cap30: Dollars,
    cap50: Dollars,
    prop50Allowed: Dollars
  ): Dollars {
    Min(capGain30Eff, Min(cap30, Pos(cap50 - prop50Allowed)))
  }

  function Clause_170b1G_Cash60Allowed_PropFirst(
    cash60: Dollars,
    cap60: Dollars,
    prop50Allowed: Dollars,
    capGain30Allowed: Dollars
  ): Dollars {
    Min(cash60, Pos(cap60 - prop50Allowed - capGain30Allowed))
  }

  // =========================================================================
  // Clause-Atomic Statutory Functions — Tier 4 (§ 170(b)(1)(B) & (D))
  // =========================================================================

  // Subparagraph (A) allowable amount determined WITHOUT regard to subparagraph (C)
  // (usc-26-2025::sec::s170::b-1-B clause (ii)(I))
  function Clause_170b1B_SubAWithoutC(
    prop50Eff: Dollars,
    capGain30Eff: Dollars,
    cap50: Dollars,
    cash60Allowed: Dollars
  ): Dollars {
    Min(prop50Eff + capGain30Eff, Pos(cap50 - cash60Allowed))
  }

  // § 170(b)(1)(B)(ii) 50% cross-tier cap with optional 10% offset under (ii)(II)
  // (usc-26-2025::sec::s170::b-1-B)
  function Clause_170b1B_FiftyPctCrossTierCap(
    offsetReading: B1BOffsetReading,
    cap50: Dollars,
    cap10: Dollars,
    cash60Allowed: Dollars,
    prop50Allowed: Dollars,
    capGain30Allowed: Dollars,
    subAWithoutC: Dollars
  ): Dollars {
    match offsetReading
    case With10PctOffset =>
      var subGOffset := Min(cash60Allowed, cap10);
      var combinedAG := Pos(subAWithoutC + cash60Allowed - subGOffset);
      Pos(cap50 - combinedAG)
    case No10PctOffset =>
      Pos(cap50 - cash60Allowed - prop50Allowed - capGain30Allowed)
  }

  // Overall § 170(b)(1)(B) limit: Min(30% * Pos(AGI), cross-tier 50% excess)
  // (usc-26-2025::sec::s170::b-1-B clauses (i) and (ii))
  function Clause_170b1B_OverallLimit(cap30: Dollars, crossTier50Cap: Dollars): Dollars {
    Min(cap30, crossTier50Cap)
  }

  // Tier 4a: 30% private non-operating foundation (non-cap-gain)
  // (usc-26-2025::sec::s170::b-1-B)
  function Clause_170b1B_Priv30Allowed(priv30: Dollars, b1bOverallCap: Dollars): Dollars {
    Min(priv30, b1bOverallCap)
  }

  // Tier 4b: 20% private non-operating foundation capital gain property cap
  // Taken after all other contributions; limited to Min(20% CB, 30% CB - §170(b)(1)(C), remaining §170(b)(1)(B) room)
  // (usc-26-2025::sec::s170::b-1-D-i, b-1-D-cont)
  function Clause_170b1D_PrivCapGain20Cap(
    cap20: Dollars,
    cap30: Dollars,
    capGain30Eff: Dollars,
    b1bOverallCap: Dollars,
    priv30Allowed: Dollars
  ): Dollars {
    Min(cap20, Min(Pos(cap30 - capGain30Eff), Pos(b1bOverallCap - priv30Allowed)))
  }

  function Clause_170b1D_PrivCapGain20Allowed(
    privCapGain20: Dollars,
    privCapGain20Cap: Dollars
  ): Dollars {
    Min(privCapGain20, privCapGain20Cap)
  }

  // =========================================================================
  // Clause-Atomic Statutory Functions — Carryforward Out & 5-Year FIFO Window
  // =========================================================================

  // Per-tier excess carried forward to the 5 succeeding taxable years:
  //   Tier 1: usc-26-2025::sec::s170::b-1-G-ii
  //   Tier 2: usc-26-2025::sec::s170::d-1-A
  //   Tier 3: usc-26-2025::sec::s170::b-1-C-ii
  //   Tier 4a: usc-26-2025::sec::s170::b-1-B (second sentence)
  //   Tier 4b: usc-26-2025::sec::s170::b-1-D-ii
  function Clause_170d1_TierCarryforward(contributed: Dollars, allowed: Dollars): Dollars {
    contributed - allowed
  }

  // § 170(d)(1)(B): NOL carryover reduction to excess charitable carryforward
  // (usc-26-2025::sec::s170::d-1-B)
  function Clause_170d1B_NolAdjustedCarryover(excess: Dollars, nolReduction: Dollars): Dollars {
    Pos(excess - Pos(nolReduction))
  }

  // § 170(d)(1)(A): carryover age validity (1st through 5th succeeding taxable year)
  // (usc-26-2025::sec::s170::d-1-A)
  predicate Clause_170d1A_CarryoverAgeValid(ageYears: int) {
    1 <= ageYears && ageYears <= CARRYOVER_MAX_YEARS
  }

  // Recursive FIFO carryover consumption (oldest bucket first, index 0 = oldest)
  // (usc-26-2025::sec::s170::d-1-A-i, d-1-A-ii)
  function Clause_170d1A_ConsumeFifo(bucketsOldestFirst: seq<Dollars>, remainingCap: Dollars): (Dollars, seq<Dollars>)
    requires remainingCap >= 0
    requires AllNonNeg(bucketsOldestFirst)
    ensures var (used, left) := Clause_170d1A_ConsumeFifo(bucketsOldestFirst, remainingCap);
            |left| == |bucketsOldestFirst| && used >= 0 && used <= remainingCap && AllNonNeg(left)
            && used + SumSeq(left) == SumSeq(bucketsOldestFirst)
  {
    if |bucketsOldestFirst| == 0 then
      (0, [])
    else
      var usedHere := Min(bucketsOldestFirst[0], remainingCap);
      var leftHere := bucketsOldestFirst[0] - usedHere;
      var (usedRest, leftRest) := Clause_170d1A_ConsumeFifo(bucketsOldestFirst[1..], remainingCap - usedHere);
      (usedHere + usedRest, [leftHere] + leftRest)
  }

  // =========================================================================
  // Full 4-Tier Computation (Single Authoritative Spec)
  // =========================================================================

  function ComputeMultiTierFromCaps(
    f: Facts,
    p: Policy,
    cap60: Dollars,
    cap50: Dollars,
    cap30: Dollars,
    cap20: Dollars,
    cap10: Dollars
  ): TierAmounts {
    var prop50Eff := Clause_170b1Ciii_EffectiveProp50(f);
    var capGain30Eff := Clause_170b1Ciii_EffectiveCapGain30(f);

    var cash60Allowed :=
      match p.cashOrder
      case Cash60First => Clause_170b1G_Cash60Allowed_CashFirst(f.cash60, cap60)
      case Prop50First =>
        var p50 := Clause_170b1A_Prop50Allowed_PropFirst(prop50Eff, cap50);
        var cg30 := Clause_170b1C_CapGain30Allowed_PropFirst(capGain30Eff, cap30, cap50, p50);
        Clause_170b1G_Cash60Allowed_PropFirst(f.cash60, cap60, p50, cg30);

    var prop50Allowed :=
      match p.cashOrder
      case Cash60First => Clause_170b1A_Prop50Allowed_CashFirst(prop50Eff, cap50, cash60Allowed)
      case Prop50First => Clause_170b1A_Prop50Allowed_PropFirst(prop50Eff, cap50);

    var capGain30Allowed :=
      match p.cashOrder
      case Cash60First => Clause_170b1C_CapGain30Allowed(capGain30Eff, cap30, cap50, cash60Allowed, prop50Allowed)
      case Prop50First => Clause_170b1C_CapGain30Allowed_PropFirst(capGain30Eff, cap30, cap50, prop50Allowed);

    var subAWithoutC :=
      match p.cashOrder
      case Cash60First => Clause_170b1B_SubAWithoutC(prop50Eff, capGain30Eff, cap50, cash60Allowed)
      case Prop50First => Min(prop50Eff + capGain30Eff, cap50);

    var crossTier50 := Clause_170b1B_FiftyPctCrossTierCap(
      p.b1bOffset, cap50, cap10, cash60Allowed, prop50Allowed, capGain30Allowed, subAWithoutC
    );
    var b1bCap := Clause_170b1B_OverallLimit(cap30, crossTier50);

    var priv30Allowed := Clause_170b1B_Priv30Allowed(f.priv30, b1bCap);
    var privCG20Cap := Clause_170b1D_PrivCapGain20Cap(cap20, cap30, capGain30Eff, b1bCap, priv30Allowed);
    var privCapGain20Allowed := Clause_170b1D_PrivCapGain20Allowed(f.privCapGain20, privCG20Cap);

    var cash60CF := Clause_170d1_TierCarryforward(f.cash60, cash60Allowed);
    var prop50CF := Clause_170d1_TierCarryforward(prop50Eff, prop50Allowed);
    var capGain30CF := Clause_170d1_TierCarryforward(capGain30Eff, capGain30Allowed);
    var priv30CF := Clause_170d1_TierCarryforward(f.priv30, priv30Allowed);
    var privCapGain20CF := Clause_170d1_TierCarryforward(f.privCapGain20, privCapGain20Allowed);

    var totalDed := cash60Allowed + prop50Allowed + capGain30Allowed + priv30Allowed + privCapGain20Allowed;
    var totalCF := cash60CF + prop50CF + capGain30CF + priv30CF + privCapGain20CF;

    TierAmounts(
      prop50Eff,
      capGain30Eff,
      cash60Allowed,
      cash60CF,
      prop50Allowed,
      prop50CF,
      capGain30Allowed,
      capGain30CF,
      priv30Allowed,
      priv30CF,
      privCapGain20Allowed,
      privCapGain20CF,
      totalDed,
      totalCF
    )
  }

  function ComputeMultiTier(f: Facts, p: Policy): TierAmounts {
    ComputeMultiTierFromCaps(
      f, p,
      Clause_170b1G_Cap60(f.agi),
      Clause_170b1A_Cap50(f.agi),
      Clause_170b1C_Cap30(f.agi),
      Clause_170b1D_Cap20(f.agi),
      Clause_170b1B_Cap10Offset(f.agi)
    )
  }

  function ComputeMultiTierDefault(f: Facts): TierAmounts {
    ComputeMultiTier(f, DEFAULT_POLICY)
  }

  // =========================================================================
  // Clause-Atomic Statutory Functions — Form 8283 Substantiation (§ 170(f)(11))
  // =========================================================================

  // § 170(f)(11)(F): aggregate similar items donated to 1 or more donees as 1 property
  // (usc-26-2025::sec::s170::f-11-F)
  function Clause_170f11F_AggregateSimilarItems(itemAmounts: seq<Dollars>): Dollars {
    SumSeq(itemAmounts)
  }

  // § 170(f)(11)(A)(ii)(I): readily valued property exempt from (C) and (D)
  // (usc-26-2025::sec::s170::f-11-A)
  predicate Clause_170f11AiiI_IsReadilyValued(kind: PropertyKind) {
    match kind
    case Cash => true
    case PubliclyTradedSecurity => true
    case Inventory1221a1 => true
    case QualifiedIp170e1Biii => true
    case QualifiedVehicleWithAck => true
    case OtherNoncashProperty => false
  }

  // § 170(f)(11)(E)(ii) & (iii): qualified appraiser requirements
  // (usc-26-2025::sec::s170::f-11-E-ii, f-11-E-iii)
  predicate Clause_170f11E_IsQualifiedAppraiser(g: NoncashPropertyGroup) {
    g.appraiserHasDesignationOrEdu &&
    g.appraiserRegularlyCompensated &&
    g.appraiserVerifiableEduExp &&
    !g.appraiserProhibited330cIn3Yr
  }

  // § 170(f)(11)(E)(i): qualified appraisal = appraisal conducted by a qualified appraiser
  // (usc-26-2025::sec::s170::f-11-E-i)
  predicate Clause_170f11E_HasValidQualifiedAppraisal(g: NoncashPropertyGroup) {
    g.hasQualifiedAppraisal && Clause_170f11E_IsQualifiedAppraiser(g)
  }

  // Does this group require Form 8283 Section A property description? (> $500, noncash, not exempt C-corp)
  // (usc-26-2025::sec::s170::f-11-B)
  predicate Clause_170f11B_RequiresSecA(g: NoncashPropertyGroup) {
    g.claimedDeduction > FORM_8283_SEC_A_THRESHOLD &&
    g.kind != Cash &&
    !g.isNonPscNonCloselyHeldCCorp
  }

  // Does this group require Form 8283 Section B + qualified appraisal? (> $5,000, not readily valued)
  // (usc-26-2025::sec::s170::f-11-C, f-11-A)
  predicate Clause_170f11C_RequiresSecB(g: NoncashPropertyGroup) {
    g.claimedDeduction > FORM_8283_SEC_B_THRESHOLD &&
    !Clause_170f11AiiI_IsReadilyValued(g.kind)
  }

  // Does this group require attaching the qualified appraisal to the return? (> $500,000, not readily valued)
  // (usc-26-2025::sec::s170::f-11-D, f-11-A)
  predicate Clause_170f11D_RequiresAppraisalAttach(g: NoncashPropertyGroup) {
    g.claimedDeduction > APPRAISAL_ATTACH_THRESHOLD &&
    !Clause_170f11AiiI_IsReadilyValued(g.kind)
  }

  // § 170(f)(11)(B) satisfied
  predicate Clause_170f11B_Met(g: NoncashPropertyGroup) {
    !Clause_170f11B_RequiresSecA(g) || g.hasForm8283SectionA
  }

  // § 170(f)(11)(C) satisfied
  predicate Clause_170f11C_Met(g: NoncashPropertyGroup) {
    !Clause_170f11C_RequiresSecB(g) || (g.hasForm8283SectionB && Clause_170f11E_HasValidQualifiedAppraisal(g))
  }

  // § 170(f)(11)(D) satisfied
  predicate Clause_170f11D_Met(g: NoncashPropertyGroup) {
    !Clause_170f11D_RequiresAppraisalAttach(g) || g.appraisalAttachedToReturn
  }

  // § 170(f)(11)(A): deduction permitted if <= $500, OR (B)+(C)+(D) all met, OR reasonable cause
  // (usc-26-2025::sec::s170::f-11-A)
  predicate Clause_170f11A_DeductionPermitted(g: NoncashPropertyGroup) {
    g.claimedDeduction <= FORM_8283_SEC_A_THRESHOLD ||
    g.hasReasonableCause ||
    (Clause_170f11B_Met(g) && Clause_170f11C_Met(g) && Clause_170f11D_Met(g))
  }

  // § 170(f)(11)(G): pass-thru entity level rule (denial happens at partner/shareholder level)
  // (usc-26-2025::sec::s170::f-11-G)
  predicate Clause_170f11G_PassThruAllowed(entityMetRequirements: bool) {
    entityMetRequirements
  }

  // Return-level Form 8283 filing flags (over groups claimed on return)
  function AnyRequiresSecA(groups: seq<NoncashPropertyGroup>): bool {
    if |groups| == 0 then false
    else (groups[0].claimedOnReturn && Clause_170f11B_RequiresSecA(groups[0])) || AnyRequiresSecA(groups[1..])
  }

  function AnyRequiresSecB(groups: seq<NoncashPropertyGroup>): bool {
    if |groups| == 0 then false
    else (groups[0].claimedOnReturn && Clause_170f11C_RequiresSecB(groups[0])) || AnyRequiresSecB(groups[1..])
  }

  function AnyRequiresAppraisalAttach(groups: seq<NoncashPropertyGroup>): bool {
    if |groups| == 0 then false
    else (groups[0].claimedOnReturn && Clause_170f11D_RequiresAppraisalAttach(groups[0])) || AnyRequiresAppraisalAttach(groups[1..])
  }

  function ExpectedGroupAllowed(g: NoncashPropertyGroup): bool {
    g.claimedOnReturn && Clause_170f11A_DeductionPermitted(g)
  }

  function ExpectedGroupAllowedSeq(groups: seq<NoncashPropertyGroup>): seq<bool> {
    if |groups| == 0 then []
    else [ExpectedGroupAllowed(groups[0])] + ExpectedGroupAllowedSeq(groups[1..])
  }

  // =========================================================================
  // Declarative Return-Obeys Predicates
  // =========================================================================

  predicate ReturnObeys_IRC_170_MultiTierWithPolicy(f: Facts, p: Policy, r: ReturnSnapshot) {
    ValidFacts(f) &&
    var t := ComputeMultiTier(f, p);
    r.cash60Allowed == t.cash60Allowed &&
    r.cash60Carryforward == t.cash60Carryforward &&
    r.prop50Allowed == t.prop50Allowed &&
    r.prop50Carryforward == t.prop50Carryforward &&
    r.capGain30Allowed == t.capGain30Allowed &&
    r.capGain30Carryforward == t.capGain30Carryforward &&
    r.priv30Allowed == t.priv30Allowed &&
    r.priv30Carryforward == t.priv30Carryforward &&
    r.privCapGain20Allowed == t.privCapGain20Allowed &&
    r.privCapGain20Carryforward == t.privCapGain20Carryforward &&
    r.totalDeduction == t.totalDeduction &&
    r.totalCarryforward == t.totalCarryforward &&
    r.form8283SecARequired == AnyRequiresSecA(f.noncashGroups) &&
    r.form8283SecBRequired == AnyRequiresSecB(f.noncashGroups) &&
    r.appraisalAttachRequired == AnyRequiresAppraisalAttach(f.noncashGroups) &&
    r.noncashGroupAllowed == ExpectedGroupAllowedSeq(f.noncashGroups)
  }

  predicate ReturnObeys_IRC_170_MultiTier(f: Facts, r: ReturnSnapshot) {
    ReturnObeys_IRC_170_MultiTierWithPolicy(f, DEFAULT_POLICY, r)
  }

  // =========================================================================
  // Sound Runtime Checkers
  // =========================================================================

  function CheckEq(
    clause: string,
    reason: string,
    expected: Dollars,
    actual: Dollars
  ): seq<ClauseViolation> {
    if actual == expected then []
    else [ClauseViolation("IRC 170", clause, reason, expected, actual)]
  }

  function CheckBool(
    clause: string,
    reason: string,
    expected: bool,
    actual: bool
  ): seq<ClauseViolation> {
    if actual == expected then []
    else [ClauseViolation("IRC 170", clause, reason, if expected then 1 else 0, if actual then 1 else 0)]
  }

  function CheckValidFacts(f: Facts): seq<ClauseViolation> {
    (if f.cash60 >= 0 then [] else [ClauseViolation("IRC 170", "facts.cash60", "cash60 contribution must be non-negative", 0, f.cash60)]) +
    (if f.prop50 >= 0 then [] else [ClauseViolation("IRC 170", "facts.prop50", "prop50 contribution must be non-negative", 0, f.prop50)]) +
    (if f.capGain30 >= 0 then [] else [ClauseViolation("IRC 170", "facts.capGain30", "capGain30 contribution must be non-negative", 0, f.capGain30)]) +
    (if f.capGain30ReducedBasis >= 0 then [] else [ClauseViolation("IRC 170", "facts.capGain30ReducedBasis", "reduced basis must be non-negative", 0, f.capGain30ReducedBasis)]) +
    (if !f.electC3ReduceToBasis || f.capGain30ReducedBasis <= f.capGain30 then [] else [ClauseViolation("IRC 170", "s170(b)(1)(C)(iii)", "reduced basis cannot exceed FMV contribution", f.capGain30, f.capGain30ReducedBasis)]) +
    (if f.priv30 >= 0 then [] else [ClauseViolation("IRC 170", "facts.priv30", "priv30 contribution must be non-negative", 0, f.priv30)]) +
    (if f.privCapGain20 >= 0 then [] else [ClauseViolation("IRC 170", "facts.privCapGain20", "privCapGain20 contribution must be non-negative", 0, f.privCapGain20)])
  }

  function CheckNoncashGroupFacts(groups: seq<NoncashPropertyGroup>, idx: int): seq<ClauseViolation>
    ensures |CheckNoncashGroupFacts(groups, idx)| == 0 ==>
      (forall i :: 0 <= i < |groups| ==> groups[i].claimedDeduction >= 0)
  {
    if |groups| == 0 then []
    else
      var here :=
        if groups[0].claimedDeduction >= 0 then []
        else [ClauseViolation("IRC 170", "s170(f)(11)", "noncash group claimedDeduction must be non-negative", 0, groups[0].claimedDeduction)];
      here + CheckNoncashGroupFacts(groups[1..], idx + 1)
  }

  function CheckNoncashGroupAllowed(
    groups: seq<NoncashPropertyGroup>,
    allowed: seq<bool>,
    idx: int
  ): seq<ClauseViolation>
    ensures |CheckNoncashGroupAllowed(groups, allowed, idx)| == 0 ==>
      allowed == ExpectedGroupAllowedSeq(groups)
  {
    if |groups| == 0 then
      if |allowed| == 0 then []
      else [ClauseViolation("IRC 170", "s170(f)(11)", "noncashGroupAllowed length mismatch", 0, |allowed|)]
    else if |allowed| == 0 then
      [ClauseViolation("IRC 170", "s170(f)(11)", "noncashGroupAllowed length mismatch", |groups|, 0)]
    else
      var exp := ExpectedGroupAllowed(groups[0]);
      var here :=
        if allowed[0] == exp then []
        else if allowed[0] && !groups[0].claimedOnReturn then
          [ClauseViolation("IRC 170", "s170(f)(11)(A)", "unclaimed noncash group marked allowed", 0, 1)]
        else if allowed[0] && !Clause_170f11B_Met(groups[0]) then
          [ClauseViolation("IRC 170", "s170(f)(11)(B)", "Form 8283 Section A property description required for noncash > $500", 1, 0)]
        else if allowed[0] && !Clause_170f11C_Met(groups[0]) then
          [ClauseViolation("IRC 170", "s170(f)(11)(C)", "Form 8283 Section B and valid qualified appraisal required for non-readily-valued > $5,000", 1, 0)]
        else if allowed[0] && !Clause_170f11D_Met(groups[0]) then
          [ClauseViolation("IRC 170", "s170(f)(11)(D)", "qualified appraisal must be attached to return for non-readily-valued > $500,000", 1, 0)]
        else
          [ClauseViolation("IRC 170", "s170(f)(11)(A)", "noncash group allowance flag does not match statutory substantiation result", if exp then 1 else 0, if allowed[0] then 1 else 0)];
      here + CheckNoncashGroupAllowed(groups[1..], allowed[1..], idx + 1)
  }

  function Check_IRC_170_MultiTierWithPolicy(
    f: Facts,
    p: Policy,
    r: ReturnSnapshot
  ): seq<ClauseViolation>
    ensures |Check_IRC_170_MultiTierWithPolicy(f, p, r)| == 0 ==>
      ReturnObeys_IRC_170_MultiTierWithPolicy(f, p, r)
  {
    var t := ComputeMultiTier(f, p);
    CheckValidFacts(f) +
    CheckNoncashGroupFacts(f.noncashGroups, 0) +
    CheckEq("s170(b)(1)(G)(i).cash60Allowed", "Tier 1 60% cash deduction mismatch", t.cash60Allowed, r.cash60Allowed) +
    CheckEq("s170(b)(1)(G)(ii).cash60Carryforward", "Tier 1 60% cash carryforward mismatch", t.cash60Carryforward, r.cash60Carryforward) +
    CheckEq("s170(b)(1)(A).prop50Allowed", "Tier 2 50% noncash deduction mismatch", t.prop50Allowed, r.prop50Allowed) +
    CheckEq("s170(d)(1)(A).prop50Carryforward", "Tier 2 50% noncash carryforward mismatch", t.prop50Carryforward, r.prop50Carryforward) +
    CheckEq("s170(b)(1)(C)(i).capGain30Allowed", "Tier 3 30% capital gain deduction mismatch", t.capGain30Allowed, r.capGain30Allowed) +
    CheckEq("s170(b)(1)(C)(ii).capGain30Carryforward", "Tier 3 30% capital gain carryforward mismatch", t.capGain30Carryforward, r.capGain30Carryforward) +
    CheckEq("s170(b)(1)(B).priv30Allowed", "Tier 4a 30% private foundation deduction mismatch", t.priv30Allowed, r.priv30Allowed) +
    CheckEq("s170(b)(1)(B).priv30Carryforward", "Tier 4a 30% private foundation carryforward mismatch", t.priv30Carryforward, r.priv30Carryforward) +
    CheckEq("s170(b)(1)(D)(i).privCapGain20Allowed", "Tier 4b 20% private foundation cap gain deduction mismatch", t.privCapGain20Allowed, r.privCapGain20Allowed) +
    CheckEq("s170(b)(1)(D)(ii).privCapGain20Carryforward", "Tier 4b 20% private foundation cap gain carryforward mismatch", t.privCapGain20Carryforward, r.privCapGain20Carryforward) +
    CheckEq("s170(a).totalDeduction", "Total charitable deduction mismatch", t.totalDeduction, r.totalDeduction) +
    CheckEq("s170(d)(1).totalCarryforward", "Total charitable carryforward mismatch", t.totalCarryforward, r.totalCarryforward) +
    CheckBool("s170(f)(11)(B).secARequired", "Form 8283 Section A required flag mismatch", AnyRequiresSecA(f.noncashGroups), r.form8283SecARequired) +
    CheckBool("s170(f)(11)(C).secBRequired", "Form 8283 Section B required flag mismatch", AnyRequiresSecB(f.noncashGroups), r.form8283SecBRequired) +
    CheckBool("s170(f)(11)(D).appraisalAttachRequired", "Appraisal attachment required flag mismatch", AnyRequiresAppraisalAttach(f.noncashGroups), r.appraisalAttachRequired) +
    CheckNoncashGroupAllowed(f.noncashGroups, r.noncashGroupAllowed, 0)
  }

  function Check_IRC_170_MultiTier(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_IRC_170_MultiTier(f, r)| == 0 ==> ReturnObeys_IRC_170_MultiTier(f, r)
  {
    Check_IRC_170_MultiTierWithPolicy(f, DEFAULT_POLICY, r)
  }

  // =========================================================================
  // Machine-Checked Z3 Theorems (Lemmas)
  // =========================================================================

  // Helper: ordering among percentage caps for every integer AGI
  lemma Lemma_PercentageCapsOrdered(agi: Dollars)
    ensures 0 <= Clause_170b1D_Cap20(agi)
    ensures Clause_170b1D_Cap20(agi) <= Clause_170b1C_Cap30(agi)
    ensures Clause_170b1C_Cap30(agi) <= Clause_170b1A_Cap50(agi)
    ensures Clause_170b1A_Cap50(agi) <= Clause_170b1G_Cap60(agi)
    ensures Clause_170b1A_Cap50(agi) + Clause_170b1B_Cap10Offset(agi) == Clause_170b1G_Cap60(agi)
  {
    var b := Clause_170b1_PosBase(agi);
    RoundRatioNonNeg(PCT_20 * b, 100);
    RoundRatioMonotone(PCT_20 * b, PCT_30 * b, 100);
    RoundRatioMonotone(PCT_30 * b, PCT_50 * b, 100);
    RoundRatioMonotone(PCT_50 * b, PCT_60 * b, 100);
  }

  // 1. Global statutory ceiling: total deduction <= 60% * Pos(AGI) across ALL tiers and ALL policies
  lemma Lemma_TotalDeductionBoundedBy60Pct(f: Facts, p: Policy)
    requires ValidFacts(f)
    ensures ComputeMultiTier(f, p).totalDeduction <= Clause_170b1G_Cap60(f.agi)
  {
    Lemma_PercentageCapsOrdered(f.agi);
    var t := ComputeMultiTier(f, p);
    var cap60 := Clause_170b1G_Cap60(f.agi);
    var cap50 := Clause_170b1A_Cap50(f.agi);
    var cap10 := Clause_170b1B_Cap10Offset(f.agi);

    // Tier 1+2+3 combined bound
    assert t.cash60Allowed + t.prop50Allowed + t.capGain30Allowed <= cap60;

    // Tier 4 combined bound via § 170(b)(1)(B)(ii) + cap50 + cap10 == cap60
    if t.priv30Allowed + t.privCapGain20Allowed == 0 {
      assert t.totalDeduction <= cap60;
    } else {
      assert cap50 + Min(t.cash60Allowed, cap10) <= cap50 + cap10;
      assert t.totalDeduction <= cap60;
    }
  }

  lemma Lemma_CapsAtZero(agi: Dollars)
    requires agi <= 0
    ensures Clause_170b1G_Cap60(agi) == 0
    ensures Clause_170b1A_Cap50(agi) == 0
    ensures Clause_170b1C_Cap30(agi) == 0
    ensures Clause_170b1D_Cap20(agi) == 0
    ensures Clause_170b1B_Cap10Offset(agi) == 0
  {
    assert Clause_170b1_PosBase(agi) == 0;
    assert RoundRatio(0, 100) == 0;
  }

  // 2. Negative or zero AGI => $0 deduction across every tier and 100% carryforward out
  //    Direct corollary of Lemma_CapsAtZero + Lemma_TotalDeductionBoundedBy60Pct +
  //    Lemma_AllOutputsNonNeg + Lemma_PerTierConservation (zero case explosion!).
  lemma Lemma_NegativeAgiZeroDeductionFullCarryforward(f: Facts, p: Policy)
    requires ValidFacts(f)
    requires f.agi <= 0
    ensures ComputeMultiTier(f, p) ==
      TierAmounts(
        Clause_170b1Ciii_EffectiveProp50(f),
        Clause_170b1Ciii_EffectiveCapGain30(f),
        0, f.cash60,
        0, Clause_170b1Ciii_EffectiveProp50(f),
        0, Clause_170b1Ciii_EffectiveCapGain30(f),
        0, f.priv30,
        0, f.privCapGain20,
        0,
        f.cash60 + Clause_170b1Ciii_EffectiveProp50(f) +
          Clause_170b1Ciii_EffectiveCapGain30(f) + f.priv30 + f.privCapGain20
      )
  {
    Lemma_CapsAtZero(f.agi);
    Lemma_AllOutputsNonNeg(f, p);
    Lemma_TotalDeductionBoundedBy60Pct(f, p);
    Lemma_PerTierConservation(f, p);
    var t := ComputeMultiTier(f, p);
    assert t.totalDeduction == 0;
  }

  // 3. Exact per-tier conservation: allowed + carryforward == contributed (effective & raw)
  lemma Lemma_PerTierConservation(f: Facts, p: Policy)
    requires ValidFacts(f)
    ensures var t := ComputeMultiTier(f, p);
            t.cash60Allowed + t.cash60Carryforward == f.cash60 &&
            t.prop50Allowed + t.prop50Carryforward == t.prop50Eff &&
            t.capGain30Allowed + t.capGain30Carryforward == t.capGain30Eff &&
            t.priv30Allowed + t.priv30Carryforward == f.priv30 &&
            t.privCapGain20Allowed + t.privCapGain20Carryforward == f.privCapGain20 &&
            t.totalDeduction + t.totalCarryforward ==
              f.cash60 + t.prop50Eff + t.capGain30Eff + f.priv30 + f.privCapGain20 &&
            (!f.electC3ReduceToBasis ==>
              t.prop50Allowed + t.prop50Carryforward == f.prop50 &&
              t.capGain30Allowed + t.capGain30Carryforward == f.capGain30 &&
              t.totalDeduction + t.totalCarryforward ==
                f.cash60 + f.prop50 + f.capGain30 + f.priv30 + f.privCapGain20)
  {}

  // 4. Non-negativity of every allowed deduction and carryforward out
  lemma Lemma_AllOutputsNonNeg(f: Facts, p: Policy)
    requires ValidFacts(f)
    ensures var t := ComputeMultiTier(f, p);
            t.cash60Allowed >= 0 && t.cash60Carryforward >= 0 &&
            t.prop50Allowed >= 0 && t.prop50Carryforward >= 0 &&
            t.capGain30Allowed >= 0 && t.capGain30Carryforward >= 0 &&
            t.priv30Allowed >= 0 && t.priv30Carryforward >= 0 &&
            t.privCapGain20Allowed >= 0 && t.privCapGain20Carryforward >= 0 &&
            t.totalDeduction >= 0 && t.totalCarryforward >= 0
  {
    Lemma_PercentageCapsOrdered(f.agi);
  }

  // 5. Uniqueness (zero loophole): any two obeying returns agree on every single field
  lemma Lemma_Uniqueness(f: Facts, p: Policy, r1: ReturnSnapshot, r2: ReturnSnapshot)
    requires ReturnObeys_IRC_170_MultiTierWithPolicy(f, p, r1)
    requires ReturnObeys_IRC_170_MultiTierWithPolicy(f, p, r2)
    ensures r1 == r2
  {}

  // 6. Monotonicity of every statutory percentage cap in contribution base (AGI)
  lemma Lemma_CapsMonotoneInAgi(agi1: Dollars, agi2: Dollars)
    requires agi1 <= agi2
    ensures Clause_170b1G_Cap60(agi1) <= Clause_170b1G_Cap60(agi2)
    ensures Clause_170b1A_Cap50(agi1) <= Clause_170b1A_Cap50(agi2)
    ensures Clause_170b1C_Cap30(agi1) <= Clause_170b1C_Cap30(agi2)
    ensures Clause_170b1D_Cap20(agi1) <= Clause_170b1D_Cap20(agi2)
  {
    var b1 := Clause_170b1_PosBase(agi1);
    var b2 := Clause_170b1_PosBase(agi2);
    RoundRatioMonotone(PCT_60 * b1, PCT_60 * b2, 100);
    RoundRatioMonotone(PCT_50 * b1, PCT_50 * b2, 100);
    RoundRatioMonotone(PCT_30 * b1, PCT_30 * b2, 100);
    RoundRatioMonotone(PCT_20 * b1, PCT_20 * b2, 100);
  }

  // Helper: exact statutory caps at $100,000 contribution base (avoids repeated Z3 division unfolding)
  lemma Lemma_CapsAt100k()
    ensures Clause_170b1G_Cap60(100000) == 60000
    ensures Clause_170b1A_Cap50(100000) == 50000
    ensures Clause_170b1C_Cap30(100000) == 30000
    ensures Clause_170b1D_Cap20(100000) == 20000
    ensures Clause_170b1B_Cap10Offset(100000) == 10000
  {
    assert RoundRatio(60 * 100000, 100) == 60000;
    assert RoundRatio(50 * 100000, 100) == 50000;
    assert RoundRatio(30 * 100000, 100) == 30000;
    assert RoundRatio(20 * 100000, 100) == 20000;
  }

  // 7. Divergence witness for 170MT-G-ORDER: Cash60First ($50k) != Prop50First ($60k)
  lemma Lemma_Cash60OrderDivergesAt100k()
    ensures var f := Facts(100000, 50000, 20000, 0, false, 0, 0, 0, []);
            var rCash := ComputeMultiTier(f, Policy(Cash60First, With10PctOffset));
            var rProp := ComputeMultiTier(f, Policy(Prop50First, With10PctOffset));
            rCash.totalDeduction == 50000 &&
            rProp.totalDeduction == 60000 &&
            rCash.totalDeduction != rProp.totalDeduction
  {
    Lemma_CapsAt100k();
  }

  // 8. Agreement boundary for 170MT-G-ORDER: readings agree when cash60 == 0 or no Tier 2/3 gifts
  lemma Lemma_Cash60OrderAgreesWhenSingleTier(f: Facts, off: B1BOffsetReading)
    requires ValidFacts(f)
    requires f.cash60 == 0 || (Clause_170b1Ciii_EffectiveProp50(f) == 0 && Clause_170b1Ciii_EffectiveCapGain30(f) == 0)
    ensures ComputeMultiTier(f, Policy(Cash60First, off)) == ComputeMultiTier(f, Policy(Prop50First, off))
  {
    Lemma_PercentageCapsOrdered(f.agi);
  }

  // 9. Divergence witness for 170MT-B1B-OFFSET: With10PctOffset ($60k) != No10PctOffset ($50k)
  lemma Lemma_B1BOffsetDivergesAt100k()
    ensures ComputeMultiTier(Facts(100000, 40000, 0, 0, false, 0, 20000, 0, []), Policy(Cash60First, With10PctOffset)).priv30Allowed == 20000
    ensures ComputeMultiTier(Facts(100000, 40000, 0, 0, false, 0, 20000, 0, []), Policy(Cash60First, With10PctOffset)).totalDeduction == 60000
    ensures ComputeMultiTier(Facts(100000, 40000, 0, 0, false, 0, 20000, 0, []), Policy(Cash60First, No10PctOffset)).priv30Allowed == 10000
    ensures ComputeMultiTier(Facts(100000, 40000, 0, 0, false, 0, 20000, 0, []), Policy(Cash60First, No10PctOffset)).totalDeduction == 50000
  {
    Lemma_CapsAt100k();
    var f := Facts(100000, 40000, 0, 0, false, 0, 20000, 0, []);
    assert ComputeMultiTier(f, Policy(Cash60First, With10PctOffset)) ==
      ComputeMultiTierFromCaps(f, Policy(Cash60First, With10PctOffset), 60000, 50000, 30000, 20000, 10000);
    assert ComputeMultiTier(f, Policy(Cash60First, No10PctOffset)) ==
      ComputeMultiTierFromCaps(f, Policy(Cash60First, No10PctOffset), 60000, 50000, 30000, 20000, 10000);
  }

  // 10. Agreement boundary for 170MT-B1B-OFFSET: readings agree whenever cash60 == 0 and no § 170(b)(1)(C) excess
  lemma Lemma_B1BOffsetAgreesWhenNoCash60(f: Facts, ord: Cash60OrderReading)
    requires ValidFacts(f)
    requires f.cash60 == 0
    requires Clause_170b1Ciii_EffectiveCapGain30(f) <= Clause_170b1C_Cap30(f.agi)
    ensures ComputeMultiTier(f, Policy(ord, With10PctOffset)) == ComputeMultiTier(f, Policy(ord, No10PctOffset))
  {
    Lemma_PercentageCapsOrdered(f.agi);
    var cap50 := Clause_170b1A_Cap50(f.agi);
    var cap30 := Clause_170b1C_Cap30(f.agi);
    var pEff := Clause_170b1Ciii_EffectiveProp50(f);
    var cEff := Clause_170b1Ciii_EffectiveCapGain30(f);
    var pAllowed := Min(pEff, cap50);
    var cAllowed := Min(cEff, Min(cap30, Pos(cap50 - pAllowed)));
    assert pAllowed + cAllowed == Min(pEff + cEff, cap50);
  }

  // 11. Exact Form 8283 threshold boundaries ($500/$501, $5,000/$5,001, $500,000/$500,001)
  //     plus readily-valued exemption & § 170(f)(11)(F) anti-splitting aggregation proof
  lemma Lemma_Form8283ThresholdsAndAggregation()
    ensures var base := NoncashPropertyGroup("g", OtherNoncashProperty, 500, true, false, false, false, false, false, false, false, false, false, false);
            !Clause_170f11B_RequiresSecA(base) &&
            Clause_170f11A_DeductionPermitted(base) &&
            Clause_170f11B_RequiresSecA(base.(claimedDeduction := 501)) &&
            !Clause_170f11A_DeductionPermitted(base.(claimedDeduction := 501)) &&
            !Clause_170f11C_RequiresSecB(base.(claimedDeduction := 5000)) &&
            Clause_170f11C_RequiresSecB(base.(claimedDeduction := 5001)) &&
            !Clause_170f11D_RequiresAppraisalAttach(base.(claimedDeduction := 500000)) &&
            Clause_170f11D_RequiresAppraisalAttach(base.(claimedDeduction := 500001)) &&
            // Publicly traded securities > $5,000 require Sec A, NOT Sec B or attached appraisal
            Clause_170f11B_RequiresSecA(base.(kind := PubliclyTradedSecurity, claimedDeduction := 600000)) &&
            !Clause_170f11C_RequiresSecB(base.(kind := PubliclyTradedSecurity, claimedDeduction := 600000)) &&
            !Clause_170f11D_RequiresAppraisalAttach(base.(kind := PubliclyTradedSecurity, claimedDeduction := 600000)) &&
            // Splitting a $6,000 similar-item donation into two $3,000 donations still triggers Sec B
            Clause_170f11F_AggregateSimilarItems([3000, 3000]) == 6000 &&
            Clause_170f11C_RequiresSecB(base.(claimedDeduction := Clause_170f11F_AggregateSimilarItems([3000, 3000])))
  {}

  // 12. 5-year carryover FIFO conservation (no dollars created or lost across buckets)
  lemma Lemma_Carryover5YrFifoConservation(buckets: seq<Dollars>, remainingCap: Dollars)
    requires remainingCap >= 0
    requires AllNonNeg(buckets)
    ensures var (used, left) := Clause_170d1A_ConsumeFifo(buckets, remainingCap);
            used + SumSeq(left) == SumSeq(buckets) &&
            used <= remainingCap &&
            used <= SumSeq(buckets)
  {
    SumSeqNonNeg(buckets);
  }
}
