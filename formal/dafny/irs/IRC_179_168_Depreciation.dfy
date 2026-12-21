/*
 * IRC §§ 179, 168(k) — Section 179 Expensing & Bonus Depreciation
 * (Form 4562 Parts I & II, Tax Year 2025)
 *
 * Strictly blind statute-up formalization derived solely from:
 *   - packets/IRC_179_168_Depreciation.md
 *   - shared/TaxCore.dfy
 *   - CONFLICTS.md
 */

include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"

module IRC_179_168_Depreciation {
  import opened TaxCore
  import IrsSourceIds

  // =========================================================================
  // 1. Tax Year 2025 Statutory Constants
  // =========================================================================

  const TAX_YEAR: int := 2025

  // usc-26-2025::sec::s179::b-1; irs-4562-inst-2025::sec::what-s-new::b01; line-1::b01
  const SEC179_MAX_DOLLAR_LIMIT_2025: Dollars := 2_500_000

  // usc-26-2025::sec::s179::b-2; irs-4562-inst-2025::sec::what-s-new::b02; line-3::b01
  const SEC179_PHASEOUT_THRESHOLD_2025: Dollars := 4_000_000

  // usc-26-2025::sec::s179::b-5-A (unindexed statutory base)
  const SEC179_SUV_BASE_STATUTE: Dollars := 25_000

  // irs-4562-inst-2025::sec::what-s-new::b02 (2025 inflation-adjusted limit via § 179(b)(6))
  const SEC179_SUV_LIMIT_2025: Dollars := 31_300

  // usc-26-2025::sec::s179::b-4; irs-4562-inst-2025::sec::line-5::b01
  const MFS_DEFAULT_ALLOC_BPS: BasisPoints := 5000
  const FULL_BPS: BasisPoints := 10000

  // usc-26-2025::sec::s168::k-1, k-10; irs-4562-inst-2025::sec::line-14::b02, b03, b11
  const BONUS_BPS_100: BasisPoints := 10000
  const BONUS_BPS_60: BasisPoints := 6000
  const BONUS_BPS_40: BasisPoints := 4000
  const BONUS_BPS_0: BasisPoints := 0

  // =========================================================================
  // 2. Statutory Conflicts, Ambiguities & Policy Choices
  // =========================================================================

  datatype Line1LimitRule =
    | StatuteFlatMax        // Line 1 = $2,500,000 (§ 179(b)(1), § 179(b)(3)(B))
    | Worksheet1CapAtCost   // Line 1 = Min(totalCost, $2,500,000) (Worksheet 1 line 3)

  const ACTIVE_LINE1_RULE: RuleChoice<Line1LimitRule> := RuleChoice(
    "179-LINE1-WS1-2025",
    StatuteFlatMax,
    Worksheet1CapAtCost,
    IrsSourceIds.USC_s179__b_1 + "; " + IrsSourceIds.USC_s179__b_3_B,
    IrsSourceIds.CORPUS_irs_4562_inst_2025__line_3__b01 + "; " + IrsSourceIds.CORPUS_irs_4562_inst_2025__line_3__b02,
    "Statute sets the § 179 dollar limit at $2,500,000 without capping it at current-year cost. Worksheet 1 line 3 caps line 1 at total cost, which improperly blocks prior-year § 179 carryovers (and halves MFS limits below cost) when total cost < $2,500,000. Statute governs."
  )

  const ACTIVE_SUV_LIMIT_RULE: RuleChoice<Dollars> := RuleChoice(
    "179-SUV-COLA-2025",
    SEC179_SUV_LIMIT_2025,
    SEC179_SUV_BASE_STATUTE,
    IrsSourceIds.CORPUS_irs_4562_inst_2025__what_s_new__b02,
    IrsSourceIds.USC_s179__b_5_A,
    "Delegated inflation adjustment under § 179(b)(6)(A)(ii)(II): base $25,000 is indexed from calendar year 2017 and rounded to the nearest $100, yielding $31,300 for tax year 2025."
  )

  datatype PreJan20BonusRule =
    | PreJan20Phasedown40or60  // 40% standard / 60% long-prod or aircraft (pre-OBBBA effective law)
    | RepealedK6Literal100     // Literal 2025 federal.db text where § 168(k)(6) is repealed

  const ACTIVE_PRE_JAN20_BONUS_RULE: RuleChoice<PreJan20BonusRule> := RuleChoice(
    "168k-PRE-JAN20-PHASEDOWN-2025",
    PreJan20Phasedown40or60,
    RepealedK6Literal100,
    IrsSourceIds.CORPUS_irs_4562_inst_2025__line_14__b03 + "; " + IrsSourceIds.CORPUS_irs_4562_inst_2025__line_14__b04,
    IrsSourceIds.USC_s168__k_1 + "; " + IrsSourceIds.USC_s168__k_6,
    "Effective-date amendment lag in federal.db: Pub. L. 119-21 § 70301 repealed § 168(k)(6) only for property acquired after January 19, 2025. Qualified property acquired after Sept. 27, 2017 and before Jan. 20, 2025 placed in service in 2025 remains subject to the 40% (60% long-production/aircraft) phasedown."
  )

  datatype RealPropCarryoverRule =
    | AllowRealPropCarryover       // Disallowed qualified § 179 real property carries over to 2026
    | ExcludeRealPropAtZeroLimit   // Legacy parenthetical in line-5::b01 excluding real property when line 5 = 0

  const ACTIVE_REAL_PROP_CARRYOVER_RULE: RuleChoice<RealPropCarryoverRule> := RuleChoice(
    "179-REALPROP-CARRYOVER-2025",
    AllowRealPropCarryover,
    ExcludeRealPropAtZeroLimit,
    IrsSourceIds.CORPUS_irs_4562_inst_2025__section_179_property__b03,
    IrsSourceIds.CORPUS_irs_4562_inst_2025__line_5__b01,
    "Scrivener/legacy carryover wording in line-5::b01 contradicts section-179-property::b03 and post-TCJA § 179, which allows disallowed qualified § 179 real property deductions to carry over on line 13."
  )

  datatype Policy = Policy(
    line1Rule: Line1LimitRule,
    suvLimit: Dollars,
    preJan20BonusRule: PreJan20BonusRule,
    realPropCarryoverRule: RealPropCarryoverRule
  )

  const DEFAULT_POLICY: Policy := Policy(
    ACTIVE_LINE1_RULE.chosen,
    ACTIVE_SUV_LIMIT_RULE.chosen,
    ACTIVE_PRE_JAN20_BONUS_RULE.chosen,
    ACTIVE_REAL_PROP_CARRYOVER_RULE.chosen
  )

  function ConflictRecord_Line1(): RuleConflictRecord {
    RuleConflictRecord(
      ACTIVE_LINE1_RULE.id,
      "IRC_179_168_Depreciation",
      "choice",
      "StatuteFlatMax ($2,500,000)",
      "Worksheet1CapAtCost (Min(totalCost, $2,500,000))",
      ACTIVE_LINE1_RULE.chosenSource,
      ACTIVE_LINE1_RULE.rejectedSource,
      "Diverges when totalCost < $2,500,000 and either priorCarryover > 0 (with activeBusinessIncome > totalCost) or MFS allocation reduces limit below cost",
      ACTIVE_LINE1_RULE.reason
    )
  }

  function ConflictRecord_SuvLimit(): RuleConflictRecord {
    RuleConflictRecord(
      ACTIVE_SUV_LIMIT_RULE.id,
      "IRC_179_168_Depreciation",
      "delegated_table",
      "$31,300 (TY 2025 COLA)",
      "$25,000 (unindexed base)",
      ACTIVE_SUV_LIMIT_RULE.chosenSource,
      ACTIVE_SUV_LIMIT_RULE.rejectedSource,
      "All SUV § 179 elections in TY 2025",
      ACTIVE_SUV_LIMIT_RULE.reason
    )
  }

  function ConflictRecord_PreJan20Bonus(): RuleConflictRecord {
    RuleConflictRecord(
      ACTIVE_PRE_JAN20_BONUS_RULE.id,
      "IRC_179_168_Depreciation",
      "effective_date",
      "PreJan20Phasedown40or60 (40% / 60%)",
      "RepealedK6Literal100 (100%)",
      ACTIVE_PRE_JAN20_BONUS_RULE.chosenSource,
      ACTIVE_PRE_JAN20_BONUS_RULE.rejectedSource,
      "Qualified property acquired before Jan. 20, 2025 and placed in service in TY 2025",
      ACTIVE_PRE_JAN20_BONUS_RULE.reason
    )
  }

  function ConflictRecord_RealPropCarryover(): RuleConflictRecord {
    RuleConflictRecord(
      ACTIVE_REAL_PROP_CARRYOVER_RULE.id,
      "IRC_179_168_Depreciation",
      "scrivener",
      "AllowRealPropCarryover",
      "ExcludeRealPropAtZeroLimit",
      ACTIVE_REAL_PROP_CARRYOVER_RULE.chosenSource,
      ACTIVE_REAL_PROP_CARRYOVER_RULE.rejectedSource,
      "When line 5 == 0 and taxpayer has prior disallowed qualified § 179 real property carryover",
      ACTIVE_REAL_PROP_CARRYOVER_RULE.reason
    )
  }

  function ConflictRecords(): seq<RuleConflictRecord> {
    [
      ConflictRecord_Line1(),
      ConflictRecord_SuvLimit(),
      ConflictRecord_PreJan20Bonus(),
      ConflictRecord_RealPropCarryover()
    ]
  }

  // =========================================================================
  // 3. Input Facts & Return Snapshot
  // =========================================================================

  datatype BonusProperty = BonusProperty(
    isQualifiedProperty: bool,       // Tangible MACRS <= 20yr, §167(f)(1) software, water utility, §181 film/TV/sound, specified plant, or QPP
    isListedProperty: bool,          // Part V listed property goes on line 25, excluded from Part II line 14
    isAcquiredAfterJan19_2025: bool, // True = post-Jan 19, 2025 OBBBA rule; False = pre-Jan 20, 2025 transitional property
    isLongProdOrAircraft: bool,      // § 168(k)(2)(B) or (C) (60% transition rate instead of 40%)
    electsK10TransitionRate: bool,   // § 168(k)(10) election to take 40%/60% instead of 100%
    electsOutOfBonus: bool,          // Class election out of § 168(k) (line-14::b11)
    businessBasis: Dollars,          // Business/investment portion of cost or other basis
    sec179Allocated: Dollars,        // § 179 deduction allocable to this property
    otherBasisReductions: Dollars    // Credits/deductions reducing depreciable basis (e.g. § 50(c), § 181, disabled access)
  )

  datatype Facts = Facts(
    filingStatus: FilingStatus,
    isEstateOrTrust: bool,
    // Form 4562 Part I (§ 179)
    totalCost179: Dollars,                   // Taxpayer's § 179 property placed in service (incl. listed & QRP)
    spouseTotalCost179: Dollars,             // Spouse's § 179 property placed in service (aggregated if MFS)
    mfsAllocationBps: BasisPoints,           // Elected MFS dollar-limit share (5000 = 50% default)
    electedNonListedCost: Dollars,           // Form 4562 line 6(c)
    electedListedCost: Dollars,              // Form 4562 line 7 (from line 29)
    suvElectedCosts: seq<Dollars>,           // Per-SUV elected § 179 cost (each capped at $31,300)
    priorCarryoverFrom2024: Dollars,         // Form 4562 line 10 (from 2024 Form 4562 line 13)
    priorCarryoverRealPropPart: Dollars,     // Portion of prior carryover attributable to qualified § 179 real property
    activeBusinessIncomeWithout179: Dollars, // Active trade/business taxable income computed without § 179
    // Form 4562 Part II (§ 168(k))
    bonusProperties: seq<BonusProperty>
  )

  predicate ValidBonusProperty(prop: BonusProperty) {
    prop.businessBasis >= 0
    && prop.sec179Allocated >= 0
    && prop.otherBasisReductions >= 0
    && prop.sec179Allocated <= prop.businessBasis
  }

  predicate ValidFacts(f: Facts) {
    f.totalCost179 >= 0
    && f.spouseTotalCost179 >= 0
    && 0 <= f.mfsAllocationBps <= FULL_BPS
    && f.electedNonListedCost >= 0
    && f.electedListedCost >= 0
    && AllNonNeg(f.suvElectedCosts)
    && f.priorCarryoverFrom2024 >= 0
    && 0 <= f.priorCarryoverRealPropPart <= f.priorCarryoverFrom2024
    && (forall i :: 0 <= i < |f.bonusProperties| ==> ValidBonusProperty(f.bonusProperties[i]))
  }

  datatype ReturnSnapshot = ReturnSnapshot(
    // Form 4562 Part I
    line1MaxAmount: Dollars,
    line2TotalCost: Dollars,
    line3Threshold: Dollars,
    line4Reduction: Dollars,
    line5DollarLimit: Dollars,
    line8TotalElected: Dollars,
    line9TentativeDeduction: Dollars,
    line10PriorCarryover: Dollars,
    line11BusinessIncomeLimit: Dollars,
    line12Sec179Deduction: Dollars,
    line13CarryoverTo2026: Dollars,
    // Form 4562 Part II
    line14SpecialAllowance: Dollars
  )

  // =========================================================================
  // 4. Clause-Atomic Statutory Functions
  // =========================================================================

  // usc-26-2025::sec::s179::b-4; irs-4562-inst-2025::sec::line-2::b01
  // Line 2: Combined cost of § 179 property placed in service (includes spouse if MFS).
  function Clause_4562_Line2_CombinedTotalCost(f: Facts): Dollars
    requires ValidFacts(f)
  {
    if f.filingStatus == MFS then f.totalCost179 + f.spouseTotalCost179
    else f.totalCost179
  }

  // usc-26-2025::sec::s179::b-1; irs-4562-inst-2025::sec::line-1::b01; line-3::b01, b02
  // Line 1: Maximum § 179 dollar limit before phaseout reduction.
  function Clause_179_b_1_MaxDollarLimit(combinedLine2: Dollars, p: Policy): Dollars
    requires combinedLine2 >= 0
  {
    match p.line1Rule {
      case StatuteFlatMax => SEC179_MAX_DOLLAR_LIMIT_2025
      case Worksheet1CapAtCost => Min(combinedLine2, SEC179_MAX_DOLLAR_LIMIT_2025)
    }
  }

  // usc-26-2025::sec::s179::b-2; irs-4562-inst-2025::sec::what-s-new::b02; line-3::b01
  // Line 3: Threshold cost before dollar-for-dollar phaseout reduction.
  function Clause_179_b_2_PhaseoutThreshold(): Dollars {
    SEC179_PHASEOUT_THRESHOLD_2025
  }

  // usc-26-2025::sec::s179::b-2; irs-4562-face-2025::sec::face-part-i::b01
  // Line 4: Reduction in limitation = Max(0, line 2 - line 3).
  function Clause_179_b_2_PhaseoutReduction(line2: Dollars, line3: Dollars): Dollars {
    Pos(line2 - line3)
  }

  // usc-26-2025::sec::s179::b-2; irs-4562-face-2025::sec::face-part-i::b01
  // Line 5 (combined before MFS split): Max(0, line 1 - line 4).
  function Clause_179_b_2_CombinedDollarLimit(line1: Dollars, line4: Dollars): Dollars {
    Pos(line1 - line4)
  }

  // usc-26-2025::sec::s179::b-4; irs-4562-inst-2025::sec::line-5::b01
  // Line 5 (taxpayer share): if MFS, allocate combined limit (default 50% unless otherwise elected).
  function Clause_179_b_4_DollarLimitForFilingStatus(
    combinedLine5: Dollars,
    status: FilingStatus,
    mfsAllocationBps: BasisPoints
  ): Dollars
    requires combinedLine5 >= 0 && 0 <= mfsAllocationBps <= FULL_BPS
  {
    if status == MFS then RoundRatio(combinedLine5 * mfsAllocationBps, FULL_BPS)
    else combinedLine5
  }

  // usc-26-2025::sec::s179::b-5-A; s179::b-6; irs-4562-inst-2025::sec::what-s-new::b02
  // Per-SUV maximum § 179 cost ($31,300 for TY 2025).
  function Clause_179_b_5_SuvDollarCap(p: Policy): Dollars {
    p.suvLimit
  }

  // usc-26-2025::sec::s179::b-5-A
  // Checks every SUV's elected § 179 cost does not exceed the SUV dollar cap.
  predicate Clause_179_b_5_AllSuvsWithinCap(suvCosts: seq<Dollars>, p: Policy) {
    forall i :: 0 <= i < |suvCosts| ==> suvCosts[i] <= Clause_179_b_5_SuvDollarCap(p)
  }

  // irs-4562-inst-2025::sec::specific-instructions::b01
  // Estates and trusts cannot elect § 179 expensing.
  predicate Clause_179_CanElect(isEstateOrTrust: bool) {
    !isEstateOrTrust
  }

  // irs-4562-face-2025::sec::face-part-i::b01; line-5::b01; specific-instructions::b01
  // Line 8: Total elected cost (0 if estate/trust or if line 5 is zero).
  function Clause_4562_Line8_TotalElected(f: Facts, line5: Dollars): Dollars
    requires ValidFacts(f)
  {
    if !Clause_179_CanElect(f.isEstateOrTrust) || line5 == 0 then 0
    else f.electedNonListedCost + f.electedListedCost
  }

  // irs-4562-face-2025::sec::face-part-i::b01
  // Line 9: Tentative deduction = Min(line 5, line 8).
  function Clause_4562_Line9_TentativeDeduction(line5: Dollars, line8: Dollars): Dollars {
    Min(line5, line8)
  }

  // usc-26-2025::sec::s179::b-3-B; irs-4562-inst-2025::sec::line-10::b01; section-179-property::b03; line-5::b01
  // Line 10: Prior-year disallowed § 179 carryover from 2024 Form 4562 line 13.
  function Clause_4562_Line10_PriorCarryover(f: Facts, line5: Dollars, p: Policy): Dollars
    requires ValidFacts(f)
  {
    match p.realPropCarryoverRule {
      case AllowRealPropCarryover => f.priorCarryoverFrom2024
      case ExcludeRealPropAtZeroLimit =>
        if line5 == 0 then f.priorCarryoverFrom2024 - f.priorCarryoverRealPropPart
        else f.priorCarryoverFrom2024
    }
  }

  // usc-26-2025::sec::s179::b-3-A; s179::b-3-C; irs-4562-face-2025::sec::face-part-i::b01; line-11::b01
  // Line 11: Business income limitation = Min(Max(0, active business income w/o § 179), line 5).
  function Clause_179_b_3_A_BusinessIncomeLimit(
    activeBusinessIncomeWithout179: Dollars,
    line5: Dollars
  ): Dollars {
    Min(Pos(activeBusinessIncomeWithout179), line5)
  }

  // usc-26-2025::sec::s179::b-3-A; s179::b-3-B; irs-4562-face-2025::sec::face-part-i::b01
  // Line 12: Allowed § 179 expense deduction = Min(line 9 + line 10, line 11).
  function Clause_179_b_3_AllowedDeduction(
    line9: Dollars,
    line10: Dollars,
    line11: Dollars
  ): Dollars {
    Min(line9 + line10, line11)
  }

  // usc-26-2025::sec::s179::b-3-B; irs-4562-face-2025::sec::face-part-i::b01
  // Line 13: Disallowed § 179 carryover to 2026 = (line 9 + line 10) - line 12.
  function Clause_179_b_3_B_CarryoverTo2026(
    line9: Dollars,
    line10: Dollars,
    line12: Dollars
  ): Dollars {
    (line9 + line10) - line12
  }

  // usc-26-2025::sec::s179::b-3-A; s179::b-3-B
  // Direct statutory expression of § 179(b)(3) allowed deduction (for equivalence proof).
  function Clause_179_b_3_StatuteAllowedDeduction(
    line5: Dollars,
    line8: Dollars,
    line10: Dollars,
    activeBusinessIncomeWithout179: Dollars
  ): Dollars {
    var cap := Min(line5, Pos(activeBusinessIncomeWithout179));
    var currentYearAllowed := Min(Min(line5, line8), Pos(activeBusinessIncomeWithout179));
    var carryoverAllowed := Min(line10, Pos(cap - currentYearAllowed));
    currentYearAllowed + carryoverAllowed
  }

  // -------------------------------------------------------------------------
  // Part II: IRC § 168(k) Special (Bonus) Depreciation Allowance (Line 14)
  // -------------------------------------------------------------------------

  // usc-26-2025::sec::s168::k-1; irs-4562-inst-2025::sec::specific-instructions::b03; line-14::b10
  // Depreciable basis after subtracting § 179 deduction and other basis-reducing credits/deductions.
  function Clause_168_k_1_B_DepreciableBasisAfter179(prop: BonusProperty): Dollars {
    Pos(prop.businessBasis - prop.sec179Allocated - prop.otherBasisReductions)
  }

  // irs-4562-face-2025::sec::face-part-ii::b01; irs-4562-inst-2025::sec::line-14::b02
  // Part II Line 14 covers qualified property OTHER than listed property (listed goes on Part V line 25).
  predicate Clause_168_k_PartIIEligible(prop: BonusProperty) {
    prop.isQualifiedProperty && !prop.isListedProperty
  }

  // usc-26-2025::sec::s168::k-1, k-6, k-10; irs-4562-inst-2025::sec::line-14::b02, b03, b04, b11, b12
  // Applicable bonus depreciation rate in basis points.
  function Clause_168_k_ApplicableRateBps(prop: BonusProperty, p: Policy): BasisPoints {
    if !Clause_168_k_PartIIEligible(prop) || prop.electsOutOfBonus then BONUS_BPS_0
    else if prop.isAcquiredAfterJan19_2025 then
      if prop.electsK10TransitionRate then
        if prop.isLongProdOrAircraft then BONUS_BPS_60 else BONUS_BPS_40
      else BONUS_BPS_100
    else
      match p.preJan20BonusRule {
        case PreJan20Phasedown40or60 =>
          if prop.isLongProdOrAircraft then BONUS_BPS_60 else BONUS_BPS_40
        case RepealedK6Literal100 => BONUS_BPS_100
      }
  }

  // usc-26-2025::sec::s168::k-1; irs-4562-inst-2025::sec::line-14::b10
  // Property-level special depreciation allowance, rounded half-up to nearest whole dollar.
  function Clause_168_k_PropertyBonusAllowance(prop: BonusProperty, p: Policy): Dollars {
    var basis := Clause_168_k_1_B_DepreciableBasisAfter179(prop);
    var rate := Clause_168_k_ApplicableRateBps(prop, p);
    RoundRatio(basis * rate, FULL_BPS)
  }

  // Proof helper: Remaining adjusted basis after § 168(k) bonus before Part III MACRS.
  function RemainingBasisAfterBonus(prop: BonusProperty, p: Policy): Dollars {
    Pos(Clause_168_k_1_B_DepreciableBasisAfter179(prop) - Clause_168_k_PropertyBonusAllowance(prop, p))
  }

  // irs-4562-face-2025::sec::face-part-ii::b01; irs-4562-inst-2025::sec::line-14::b01
  // Form 4562 Line 14: Sum of special depreciation allowances for all non-listed qualified properties.
  function Clause_4562_Line14_TotalSpecialAllowance(props: seq<BonusProperty>, p: Policy): Dollars {
    if |props| == 0 then 0
    else Clause_168_k_PropertyBonusAllowance(props[0], p)
         + Clause_4562_Line14_TotalSpecialAllowance(props[1..], p)
  }

  // =========================================================================
  // 5. Expected Return Computation Helper
  // =========================================================================

  function ExpectedReturn(f: Facts, p: Policy): ReturnSnapshot
    requires ValidFacts(f)
  {
    var line2 := Clause_4562_Line2_CombinedTotalCost(f);
    var line1 := Clause_179_b_1_MaxDollarLimit(line2, p);
    var line3 := Clause_179_b_2_PhaseoutThreshold();
    var line4 := Clause_179_b_2_PhaseoutReduction(line2, line3);
    var combinedLine5 := Clause_179_b_2_CombinedDollarLimit(line1, line4);
    var line5 := Clause_179_b_4_DollarLimitForFilingStatus(combinedLine5, f.filingStatus, f.mfsAllocationBps);
    var line8 := Clause_4562_Line8_TotalElected(f, line5);
    var line9 := Clause_4562_Line9_TentativeDeduction(line5, line8);
    var line10 := Clause_4562_Line10_PriorCarryover(f, line5, p);
    var line11 := Clause_179_b_3_A_BusinessIncomeLimit(f.activeBusinessIncomeWithout179, line5);
    var line12 := Clause_179_b_3_AllowedDeduction(line9, line10, line11);
    var line13 := Clause_179_b_3_B_CarryoverTo2026(line9, line10, line12);
    var line14 := Clause_4562_Line14_TotalSpecialAllowance(f.bonusProperties, p);
    ReturnSnapshot(
      line1, line2, line3, line4, line5,
      line8, line9, line10, line11, line12, line13,
      line14
    )
  }

  // =========================================================================
  // 6. Declarative Compliance Predicate
  // =========================================================================

  predicate ReturnObeys_IRC_179_168(f: Facts, r: ReturnSnapshot, p: Policy := DEFAULT_POLICY)
    requires ValidFacts(f)
  {
    var exp := ExpectedReturn(f, p);
    r.line1MaxAmount == exp.line1MaxAmount
    && r.line2TotalCost == exp.line2TotalCost
    && r.line3Threshold == exp.line3Threshold
    && r.line4Reduction == exp.line4Reduction
    && r.line5DollarLimit == exp.line5DollarLimit
    && r.line8TotalElected == exp.line8TotalElected
    && r.line8TotalElected <= f.totalCost179
    && Clause_179_b_5_AllSuvsWithinCap(f.suvElectedCosts, p)
    && r.line9TentativeDeduction == exp.line9TentativeDeduction
    && r.line10PriorCarryover == exp.line10PriorCarryover
    && r.line11BusinessIncomeLimit == exp.line11BusinessIncomeLimit
    && r.line12Sec179Deduction == exp.line12Sec179Deduction
    && r.line12Sec179Deduction == Clause_179_b_3_StatuteAllowedDeduction(
         exp.line5DollarLimit, exp.line8TotalElected, exp.line10PriorCarryover, f.activeBusinessIncomeWithout179)
    && r.line13CarryoverTo2026 == exp.line13CarryoverTo2026
    && r.line14SpecialAllowance == exp.line14SpecialAllowance
  }

  // =========================================================================
  // 7. Runtime Sound Checker
  // =========================================================================

  function CheckSuvCaps(suvCosts: seq<Dollars>, p: Policy, idx: nat := 0): seq<ClauseViolation>
    decreases |suvCosts| - idx
  {
    if idx >= |suvCosts| then []
    else
      var cap := Clause_179_b_5_SuvDollarCap(p);
      var rest := CheckSuvCaps(suvCosts, p, idx + 1);
      if suvCosts[idx] > cap then
        [ClauseViolation("IRC 179", "179(b)(5)(A)", "SUV elected section 179 cost exceeds TY 2025 SUV dollar cap", cap, suvCosts[idx])] + rest
      else
        rest
  }

  lemma CheckSuvCapsSound(suvCosts: seq<Dollars>, p: Policy, idx: nat)
    requires idx <= |suvCosts|
    ensures |CheckSuvCaps(suvCosts, p, idx)| == 0 ==>
      (forall i :: idx <= i < |suvCosts| ==> suvCosts[i] <= Clause_179_b_5_SuvDollarCap(p))
    decreases |suvCosts| - idx
  {
    if idx < |suvCosts| {
      CheckSuvCapsSound(suvCosts, p, idx + 1);
    }
  }

  function Check_IRC_179_168(f: Facts, r: ReturnSnapshot, p: Policy := DEFAULT_POLICY): seq<ClauseViolation>
    requires ValidFacts(f)
    ensures |Check_IRC_179_168(f, r, p)| == 0 ==> ReturnObeys_IRC_179_168(f, r, p)
  {
    var exp := ExpectedReturn(f, p);
    CheckSuvCapsSound(f.suvElectedCosts, p, 0);
    (if r.line1MaxAmount != exp.line1MaxAmount
      then [ClauseViolation("IRC 179", "179(b)(1) / 4562 L1", "Maximum section 179 dollar limit mismatch", exp.line1MaxAmount, r.line1MaxAmount)] else [])
    + (if r.line2TotalCost != exp.line2TotalCost
      then [ClauseViolation("IRC 179", "179(b)(2),(4) / 4562 L2", "Total section 179 property placed in service mismatch", exp.line2TotalCost, r.line2TotalCost)] else [])
    + (if r.line3Threshold != exp.line3Threshold
      then [ClauseViolation("IRC 179", "179(b)(2) / 4562 L3", "Phaseout threshold mismatch", exp.line3Threshold, r.line3Threshold)] else [])
    + (if r.line4Reduction != exp.line4Reduction
      then [ClauseViolation("IRC 179", "179(b)(2) / 4562 L4", "Reduction in section 179 limitation mismatch", exp.line4Reduction, r.line4Reduction)] else [])
    + (if r.line5DollarLimit != exp.line5DollarLimit
      then [ClauseViolation("IRC 179", "179(b)(2),(4) / 4562 L5", "Dollar limitation for tax year mismatch", exp.line5DollarLimit, r.line5DollarLimit)] else [])
    + (if r.line8TotalElected != exp.line8TotalElected
      then [ClauseViolation("IRC 179", "179(a) / 4562 L8", "Total elected section 179 cost mismatch", exp.line8TotalElected, r.line8TotalElected)] else [])
    + (if r.line8TotalElected > f.totalCost179
      then [ClauseViolation("IRC 179", "179(a) / 4562 L8", "Elected section 179 cost exceeds taxpayer placed-in-service cost", f.totalCost179, r.line8TotalElected)] else [])
    + CheckSuvCaps(f.suvElectedCosts, p, 0)
    + (if r.line9TentativeDeduction != exp.line9TentativeDeduction
      then [ClauseViolation("IRC 179", "4562 L9", "Tentative section 179 deduction mismatch", exp.line9TentativeDeduction, r.line9TentativeDeduction)] else [])
    + (if r.line10PriorCarryover != exp.line10PriorCarryover
      then [ClauseViolation("IRC 179", "179(b)(3)(B) / 4562 L10", "Prior-year disallowed section 179 carryover mismatch", exp.line10PriorCarryover, r.line10PriorCarryover)] else [])
    + (if r.line11BusinessIncomeLimit != exp.line11BusinessIncomeLimit
      then [ClauseViolation("IRC 179", "179(b)(3)(A) / 4562 L11", "Business income limitation mismatch", exp.line11BusinessIncomeLimit, r.line11BusinessIncomeLimit)] else [])
    + (if r.line12Sec179Deduction != exp.line12Sec179Deduction
          || r.line12Sec179Deduction != Clause_179_b_3_StatuteAllowedDeduction(
               exp.line5DollarLimit, exp.line8TotalElected, exp.line10PriorCarryover, f.activeBusinessIncomeWithout179)
      then [ClauseViolation("IRC 179", "179(b)(3) / 4562 L12", "Allowed section 179 expense deduction mismatch", exp.line12Sec179Deduction, r.line12Sec179Deduction)] else [])
    + (if r.line13CarryoverTo2026 != exp.line13CarryoverTo2026
      then [ClauseViolation("IRC 179", "179(b)(3)(B) / 4562 L13", "Disallowed section 179 carryover to 2026 mismatch", exp.line13CarryoverTo2026, r.line13CarryoverTo2026)] else [])
    + (if r.line14SpecialAllowance != exp.line14SpecialAllowance
      then [ClauseViolation("IRC 168(k)", "168(k) / 4562 L14", "Special (bonus) depreciation allowance mismatch", exp.line14SpecialAllowance, r.line14SpecialAllowance)] else [])
  }

  // =========================================================================
  // 7b. Statutory Subdivision Coverage & Citation Manifest
  // =========================================================================

  opaque function ClauseCitations(): seq<TaxCore.ClauseCitation> {
    [
      TaxCore.ClauseCitation("Clause_4562_Line2_CombinedTotalCost", [
        IrsSourceIds.USC_s179__b_4,
        IrsSourceIds.CORPUS_irs_4562_inst_2025__line_2__b01
      ]),
      TaxCore.ClauseCitation("Clause_179_b_1_MaxDollarLimit", [
        IrsSourceIds.USC_s179__b_1,
        IrsSourceIds.CORPUS_irs_4562_inst_2025__line_1__b01,
        IrsSourceIds.CORPUS_irs_4562_inst_2025__line_3__b01,
        IrsSourceIds.CORPUS_irs_4562_inst_2025__line_3__b02
      ]),
      TaxCore.ClauseCitation("Clause_179_b_2_PhaseoutThreshold", [
        IrsSourceIds.USC_s179__b_2,
        IrsSourceIds.CORPUS_irs_4562_inst_2025__what_s_new__b02,
        IrsSourceIds.CORPUS_irs_4562_inst_2025__line_3__b01
      ]),
      TaxCore.ClauseCitation("Clause_179_b_2_PhaseoutReduction", [
        IrsSourceIds.USC_s179__b_2,
        IrsSourceIds.CORPUS_irs_4562_face_2025__face_part_i__b01
      ]),
      TaxCore.ClauseCitation("Clause_179_b_2_CombinedDollarLimit", [
        IrsSourceIds.USC_s179__b_2,
        IrsSourceIds.CORPUS_irs_4562_face_2025__face_part_i__b01
      ]),
      TaxCore.ClauseCitation("Clause_179_b_4_DollarLimitForFilingStatus", [
        IrsSourceIds.USC_s179__b_4,
        IrsSourceIds.CORPUS_irs_4562_inst_2025__line_5__b01
      ]),
      TaxCore.ClauseCitation("Clause_179_b_5_SuvDollarCap", [
        IrsSourceIds.USC_s179__b_5_A,
        IrsSourceIds.USC_s179__b_6,
        IrsSourceIds.CORPUS_irs_4562_inst_2025__what_s_new__b02
      ]),
      TaxCore.ClauseCitation("Clause_179_b_5_AllSuvsWithinCap", [
        IrsSourceIds.USC_s179__b_5_A
      ]),
      TaxCore.ClauseCitation("Clause_179_CanElect", [
        IrsSourceIds.USC_s179__a,
        IrsSourceIds.CORPUS_irs_4562_inst_2025__specific_instructions__b01
      ]),
      TaxCore.ClauseCitation("Clause_4562_Line8_TotalElected", [
        IrsSourceIds.USC_s179__a,
        IrsSourceIds.CORPUS_irs_4562_face_2025__face_part_i__b01,
        IrsSourceIds.CORPUS_irs_4562_inst_2025__line_5__b01,
        IrsSourceIds.CORPUS_irs_4562_inst_2025__specific_instructions__b01
      ]),
      TaxCore.ClauseCitation("Clause_4562_Line9_TentativeDeduction", [
        IrsSourceIds.CORPUS_irs_4562_face_2025__face_part_i__b01
      ]),
      TaxCore.ClauseCitation("Clause_4562_Line10_PriorCarryover", [
        IrsSourceIds.USC_s179__b_3_B,
        IrsSourceIds.CORPUS_irs_4562_inst_2025__line_10__b01,
        IrsSourceIds.CORPUS_irs_4562_inst_2025__section_179_property__b03,
        IrsSourceIds.CORPUS_irs_4562_inst_2025__line_5__b01
      ]),
      TaxCore.ClauseCitation("Clause_179_b_3_A_BusinessIncomeLimit", [
        IrsSourceIds.USC_s179__b_3_A,
        IrsSourceIds.USC_s179__b_3_C,
        IrsSourceIds.CORPUS_irs_4562_face_2025__face_part_i__b01
      ]),
      TaxCore.ClauseCitation("Clause_179_b_3_AllowedDeduction", [
        IrsSourceIds.USC_s179__b_3_A,
        IrsSourceIds.USC_s179__b_3_B,
        IrsSourceIds.CORPUS_irs_4562_face_2025__face_part_i__b01
      ]),
      TaxCore.ClauseCitation("Clause_179_b_3_B_CarryoverTo2026", [
        IrsSourceIds.USC_s179__b_3_B,
        IrsSourceIds.CORPUS_irs_4562_face_2025__face_part_i__b01
      ]),
      TaxCore.ClauseCitation("Clause_179_b_3_StatuteAllowedDeduction", [
        IrsSourceIds.USC_s179__b_3_A,
        IrsSourceIds.USC_s179__b_3_B
      ]),
      TaxCore.ClauseCitation("Clause_168_k_1_B_DepreciableBasisAfter179", [
        IrsSourceIds.USC_s168__k_1,
        IrsSourceIds.CORPUS_irs_4562_inst_2025__specific_instructions__b03,
        IrsSourceIds.CORPUS_irs_4562_inst_2025__line_14__b10
      ]),
      TaxCore.ClauseCitation("Clause_168_k_PartIIEligible", [
        IrsSourceIds.CORPUS_irs_4562_face_2025__face_part_ii__b01,
        IrsSourceIds.CORPUS_irs_4562_inst_2025__line_14__b02
      ]),
      TaxCore.ClauseCitation("Clause_168_k_ApplicableRateBps", [
        IrsSourceIds.USC_s168__k_1,
        IrsSourceIds.USC_s168__k_6,
        IrsSourceIds.USC_s168__k_10,
        IrsSourceIds.CORPUS_irs_4562_inst_2025__line_14__b02,
        IrsSourceIds.CORPUS_irs_4562_inst_2025__line_14__b03,
        IrsSourceIds.CORPUS_irs_4562_inst_2025__line_14__b04
      ]),
      TaxCore.ClauseCitation("Clause_168_k_PropertyBonusAllowance", [
        IrsSourceIds.USC_s168__k_1,
        IrsSourceIds.CORPUS_irs_4562_inst_2025__line_14__b10
      ]),
      TaxCore.ClauseCitation("Clause_4562_Line14_TotalSpecialAllowance", [
        IrsSourceIds.CORPUS_irs_4562_face_2025__face_part_ii__b01,
        IrsSourceIds.CORPUS_irs_4562_inst_2025__line_14__b01
      ])
    ]
  }

  opaque function OutOfScopeSubdivisions(): seq<TaxCore.OutOfScopeBlock> {
    [
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s179__b_5_B, "SUV gross vehicle weight rating (6,000-14,000 lbs) definition under § 179(b)(5)(B) is an upstream asset classification."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s179__c, "Section 179 election and revocation procedural rules under § 179(c) are outside numeric Form 4562 verification."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s179__d_1, "Section 179 property definitions, controlled groups, partnerships/S-corps, and recapture under § 179(d) are upstream."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s179__d_10, "Section 179 property definitions, controlled groups, partnerships/S-corps, and recapture under § 179(d) are upstream."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s179__d_2, "Section 179 property definitions, controlled groups, partnerships/S-corps, and recapture under § 179(d) are upstream."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s179__d_3, "Section 179 property definitions, controlled groups, partnerships/S-corps, and recapture under § 179(d) are upstream."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s179__d_4, "Section 179 property definitions, controlled groups, partnerships/S-corps, and recapture under § 179(d) are upstream."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s179__d_5, "Section 179 property definitions, controlled groups, partnerships/S-corps, and recapture under § 179(d) are upstream."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s179__d_6, "Section 179 property definitions, controlled groups, partnerships/S-corps, and recapture under § 179(d) are upstream."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s179__d_7, "Section 179 property definitions, controlled groups, partnerships/S-corps, and recapture under § 179(d) are upstream."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s179__d_8, "Section 179 property definitions, controlled groups, partnerships/S-corps, and recapture under § 179(d) are upstream."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s179__d_9, "Section 179 property definitions, controlled groups, partnerships/S-corps, and recapture under § 179(d) are upstream."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s179__e, "Qualified real property definitions (QIP, roofs, HVAC, fire/alarm systems) under § 179(e) are upstream classifications."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__a, "Regular MACRS depreciation methods, recovery periods, conventions, and property classes (§ 168(a)-(e), Form 4562 Part III) are out of scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__b, "Regular MACRS depreciation methods, recovery periods, conventions, and property classes (§ 168(a)-(e), Form 4562 Part III) are out of scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__b_1, "Regular MACRS depreciation methods, recovery periods, conventions, and property classes (§ 168(a)-(e), Form 4562 Part III) are out of scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__b_2, "Regular MACRS depreciation methods, recovery periods, conventions, and property classes (§ 168(a)-(e), Form 4562 Part III) are out of scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__b_3, "Regular MACRS depreciation methods, recovery periods, conventions, and property classes (§ 168(a)-(e), Form 4562 Part III) are out of scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__b_4, "Regular MACRS depreciation methods, recovery periods, conventions, and property classes (§ 168(a)-(e), Form 4562 Part III) are out of scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__b_5, "Regular MACRS depreciation methods, recovery periods, conventions, and property classes (§ 168(a)-(e), Form 4562 Part III) are out of scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__c, "Regular MACRS depreciation methods, recovery periods, conventions, and property classes (§ 168(a)-(e), Form 4562 Part III) are out of scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__d, "Regular MACRS depreciation methods, recovery periods, conventions, and property classes (§ 168(a)-(e), Form 4562 Part III) are out of scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__d_1, "Regular MACRS depreciation methods, recovery periods, conventions, and property classes (§ 168(a)-(e), Form 4562 Part III) are out of scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__d_2, "Regular MACRS depreciation methods, recovery periods, conventions, and property classes (§ 168(a)-(e), Form 4562 Part III) are out of scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__d_3, "Regular MACRS depreciation methods, recovery periods, conventions, and property classes (§ 168(a)-(e), Form 4562 Part III) are out of scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__d_4, "Regular MACRS depreciation methods, recovery periods, conventions, and property classes (§ 168(a)-(e), Form 4562 Part III) are out of scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__e, "Regular MACRS depreciation methods, recovery periods, conventions, and property classes (§ 168(a)-(e), Form 4562 Part III) are out of scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__e_1, "Regular MACRS depreciation methods, recovery periods, conventions, and property classes (§ 168(a)-(e), Form 4562 Part III) are out of scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__e_2, "Regular MACRS depreciation methods, recovery periods, conventions, and property classes (§ 168(a)-(e), Form 4562 Part III) are out of scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__e_3_A, "Regular MACRS depreciation methods, recovery periods, conventions, and property classes (§ 168(a)-(e), Form 4562 Part III) are out of scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__e_3_B, "Regular MACRS depreciation methods, recovery periods, conventions, and property classes (§ 168(a)-(e), Form 4562 Part III) are out of scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__e_3_B_cont, "Regular MACRS depreciation methods, recovery periods, conventions, and property classes (§ 168(a)-(e), Form 4562 Part III) are out of scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__e_3_B_i, "Regular MACRS depreciation methods, recovery periods, conventions, and property classes (§ 168(a)-(e), Form 4562 Part III) are out of scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__e_3_B_ii, "Regular MACRS depreciation methods, recovery periods, conventions, and property classes (§ 168(a)-(e), Form 4562 Part III) are out of scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__e_3_B_iii, "Regular MACRS depreciation methods, recovery periods, conventions, and property classes (§ 168(a)-(e), Form 4562 Part III) are out of scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__e_3_B_iv, "Regular MACRS depreciation methods, recovery periods, conventions, and property classes (§ 168(a)-(e), Form 4562 Part III) are out of scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__e_3_B_v, "Regular MACRS depreciation methods, recovery periods, conventions, and property classes (§ 168(a)-(e), Form 4562 Part III) are out of scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__e_3_B_vi, "Regular MACRS depreciation methods, recovery periods, conventions, and property classes (§ 168(a)-(e), Form 4562 Part III) are out of scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__e_3_B_vii, "Regular MACRS depreciation methods, recovery periods, conventions, and property classes (§ 168(a)-(e), Form 4562 Part III) are out of scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__e_3_B_viii, "Regular MACRS depreciation methods, recovery periods, conventions, and property classes (§ 168(a)-(e), Form 4562 Part III) are out of scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__e_3_C, "Regular MACRS depreciation methods, recovery periods, conventions, and property classes (§ 168(a)-(e), Form 4562 Part III) are out of scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__e_3_D, "Regular MACRS depreciation methods, recovery periods, conventions, and property classes (§ 168(a)-(e), Form 4562 Part III) are out of scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__e_3_E, "Regular MACRS depreciation methods, recovery periods, conventions, and property classes (§ 168(a)-(e), Form 4562 Part III) are out of scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__e_3_F, "Regular MACRS depreciation methods, recovery periods, conventions, and property classes (§ 168(a)-(e), Form 4562 Part III) are out of scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__e_4, "Regular MACRS depreciation methods, recovery periods, conventions, and property classes (§ 168(a)-(e), Form 4562 Part III) are out of scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__e_5, "Regular MACRS depreciation methods, recovery periods, conventions, and property classes (§ 168(a)-(e), Form 4562 Part III) are out of scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__e_6, "Regular MACRS depreciation methods, recovery periods, conventions, and property classes (§ 168(a)-(e), Form 4562 Part III) are out of scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__f, "Property excluded from MACRS (churning, unit-of-production, films, public utility) under § 168(f) is upstream."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__f_1, "Property excluded from MACRS (churning, unit-of-production, films, public utility) under § 168(f) is upstream."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__f_2, "Property excluded from MACRS (churning, unit-of-production, films, public utility) under § 168(f) is upstream."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__f_3, "Property excluded from MACRS (churning, unit-of-production, films, public utility) under § 168(f) is upstream."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__f_4, "Property excluded from MACRS (churning, unit-of-production, films, public utility) under § 168(f) is upstream."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__f_5_A, "Property excluded from MACRS (churning, unit-of-production, films, public utility) under § 168(f) is upstream."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__f_5_B, "Property excluded from MACRS (churning, unit-of-production, films, public utility) under § 168(f) is upstream."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__f_5_C, "Property excluded from MACRS (churning, unit-of-production, films, public utility) under § 168(f) is upstream."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__g_1, "Alternative Depreciation System (ADS) rules under § 168(g) are outside Form 4562 Part I/II bonus depreciation scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__g_2, "Alternative Depreciation System (ADS) rules under § 168(g) are outside Form 4562 Part I/II bonus depreciation scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__g_3_A, "Alternative Depreciation System (ADS) rules under § 168(g) are outside Form 4562 Part I/II bonus depreciation scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__g_3_B, "Alternative Depreciation System (ADS) rules under § 168(g) are outside Form 4562 Part I/II bonus depreciation scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__g_3_C, "Alternative Depreciation System (ADS) rules under § 168(g) are outside Form 4562 Part I/II bonus depreciation scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__g_3_D, "Alternative Depreciation System (ADS) rules under § 168(g) are outside Form 4562 Part I/II bonus depreciation scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__g_3_E, "Alternative Depreciation System (ADS) rules under § 168(g) are outside Form 4562 Part I/II bonus depreciation scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__g_4, "Alternative Depreciation System (ADS) rules under § 168(g) are outside Form 4562 Part I/II bonus depreciation scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__g_4_A, "Alternative Depreciation System (ADS) rules under § 168(g) are outside Form 4562 Part I/II bonus depreciation scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__g_4_B, "Alternative Depreciation System (ADS) rules under § 168(g) are outside Form 4562 Part I/II bonus depreciation scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__g_4_C, "Alternative Depreciation System (ADS) rules under § 168(g) are outside Form 4562 Part I/II bonus depreciation scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__g_4_D, "Alternative Depreciation System (ADS) rules under § 168(g) are outside Form 4562 Part I/II bonus depreciation scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__g_4_E, "Alternative Depreciation System (ADS) rules under § 168(g) are outside Form 4562 Part I/II bonus depreciation scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__g_4_F, "Alternative Depreciation System (ADS) rules under § 168(g) are outside Form 4562 Part I/II bonus depreciation scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__g_4_G, "Alternative Depreciation System (ADS) rules under § 168(g) are outside Form 4562 Part I/II bonus depreciation scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__g_4_H, "Alternative Depreciation System (ADS) rules under § 168(g) are outside Form 4562 Part I/II bonus depreciation scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__g_4_I, "Alternative Depreciation System (ADS) rules under § 168(g) are outside Form 4562 Part I/II bonus depreciation scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__g_4_J, "Alternative Depreciation System (ADS) rules under § 168(g) are outside Form 4562 Part I/II bonus depreciation scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__g_4_K, "Alternative Depreciation System (ADS) rules under § 168(g) are outside Form 4562 Part I/II bonus depreciation scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__g_4_L, "Alternative Depreciation System (ADS) rules under § 168(g) are outside Form 4562 Part I/II bonus depreciation scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__g_4_cont, "Alternative Depreciation System (ADS) rules under § 168(g) are outside Form 4562 Part I/II bonus depreciation scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__g_5, "Alternative Depreciation System (ADS) rules under § 168(g) are outside Form 4562 Part I/II bonus depreciation scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__g_6_A, "Alternative Depreciation System (ADS) rules under § 168(g) are outside Form 4562 Part I/II bonus depreciation scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__g_6_B, "Alternative Depreciation System (ADS) rules under § 168(g) are outside Form 4562 Part I/II bonus depreciation scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__g_7, "Alternative Depreciation System (ADS) rules under § 168(g) are outside Form 4562 Part I/II bonus depreciation scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__g_8, "Alternative Depreciation System (ADS) rules under § 168(g) are outside Form 4562 Part I/II bonus depreciation scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__h_1, "Tax-exempt use and tax-exempt bond financed property rules under § 168(h) are outside individual Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__h_1_A, "Tax-exempt use and tax-exempt bond financed property rules under § 168(h) are outside individual Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__h_1_B_i, "Tax-exempt use and tax-exempt bond financed property rules under § 168(h) are outside individual Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__h_1_B_ii, "Tax-exempt use and tax-exempt bond financed property rules under § 168(h) are outside individual Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__h_1_B_iii, "Tax-exempt use and tax-exempt bond financed property rules under § 168(h) are outside individual Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__h_1_B_iv, "Tax-exempt use and tax-exempt bond financed property rules under § 168(h) are outside individual Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__h_1_B_v, "Tax-exempt use and tax-exempt bond financed property rules under § 168(h) are outside individual Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__h_1_C, "Tax-exempt use and tax-exempt bond financed property rules under § 168(h) are outside individual Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__h_1_D, "Tax-exempt use and tax-exempt bond financed property rules under § 168(h) are outside individual Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__h_1_E, "Tax-exempt use and tax-exempt bond financed property rules under § 168(h) are outside individual Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__h_2_A, "Tax-exempt use and tax-exempt bond financed property rules under § 168(h) are outside individual Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__h_2_B, "Tax-exempt use and tax-exempt bond financed property rules under § 168(h) are outside individual Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__h_2_C, "Tax-exempt use and tax-exempt bond financed property rules under § 168(h) are outside individual Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__h_2_D, "Tax-exempt use and tax-exempt bond financed property rules under § 168(h) are outside individual Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__h_2_E_i, "Tax-exempt use and tax-exempt bond financed property rules under § 168(h) are outside individual Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__h_2_E_ii, "Tax-exempt use and tax-exempt bond financed property rules under § 168(h) are outside individual Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__h_2_E_iii, "Tax-exempt use and tax-exempt bond financed property rules under § 168(h) are outside individual Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__h_2_E_iv, "Tax-exempt use and tax-exempt bond financed property rules under § 168(h) are outside individual Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__h_3_A, "Tax-exempt use and tax-exempt bond financed property rules under § 168(h) are outside individual Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__h_3_B, "Tax-exempt use and tax-exempt bond financed property rules under § 168(h) are outside individual Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__h_4, "Tax-exempt use and tax-exempt bond financed property rules under § 168(h) are outside individual Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__h_4_A, "Tax-exempt use and tax-exempt bond financed property rules under § 168(h) are outside individual Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__h_4_B, "Tax-exempt use and tax-exempt bond financed property rules under § 168(h) are outside individual Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__h_4_C, "Tax-exempt use and tax-exempt bond financed property rules under § 168(h) are outside individual Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__h_4_D, "Tax-exempt use and tax-exempt bond financed property rules under § 168(h) are outside individual Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__h_5, "Tax-exempt use and tax-exempt bond financed property rules under § 168(h) are outside individual Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__h_6_A, "Tax-exempt use and tax-exempt bond financed property rules under § 168(h) are outside individual Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__h_6_B, "Tax-exempt use and tax-exempt bond financed property rules under § 168(h) are outside individual Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__h_6_C, "Tax-exempt use and tax-exempt bond financed property rules under § 168(h) are outside individual Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__h_6_D, "Tax-exempt use and tax-exempt bond financed property rules under § 168(h) are outside individual Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__h_6_E, "Tax-exempt use and tax-exempt bond financed property rules under § 168(h) are outside individual Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__h_6_F_cont, "Tax-exempt use and tax-exempt bond financed property rules under § 168(h) are outside individual Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__h_6_F_i, "Tax-exempt use and tax-exempt bond financed property rules under § 168(h) are outside individual Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__h_6_F_ii, "Tax-exempt use and tax-exempt bond financed property rules under § 168(h) are outside individual Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__h_6_F_iii, "Tax-exempt use and tax-exempt bond financed property rules under § 168(h) are outside individual Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__h_6_G, "Tax-exempt use and tax-exempt bond financed property rules under § 168(h) are outside individual Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__h_7, "Tax-exempt use and tax-exempt bond financed property rules under § 168(h) are outside individual Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__h_8, "Tax-exempt use and tax-exempt bond financed property rules under § 168(h) are outside individual Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__i, "General MACRS definitions, general asset accounts, and special rules under § 168(i) are outside Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__i_1, "General MACRS definitions, general asset accounts, and special rules under § 168(i) are outside Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__i_10, "General MACRS definitions, general asset accounts, and special rules under § 168(i) are outside Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__i_11, "General MACRS definitions, general asset accounts, and special rules under § 168(i) are outside Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__i_12, "General MACRS definitions, general asset accounts, and special rules under § 168(i) are outside Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__i_13_A, "General MACRS definitions, general asset accounts, and special rules under § 168(i) are outside Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__i_13_B, "General MACRS definitions, general asset accounts, and special rules under § 168(i) are outside Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__i_13_B_i, "General MACRS definitions, general asset accounts, and special rules under § 168(i) are outside Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__i_13_B_ii, "General MACRS definitions, general asset accounts, and special rules under § 168(i) are outside Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__i_13_B_iii, "General MACRS definitions, general asset accounts, and special rules under § 168(i) are outside Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__i_13_B_iv, "General MACRS definitions, general asset accounts, and special rules under § 168(i) are outside Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__i_14_A, "General MACRS definitions, general asset accounts, and special rules under § 168(i) are outside Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__i_14_B, "General MACRS definitions, general asset accounts, and special rules under § 168(i) are outside Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__i_14_C, "General MACRS definitions, general asset accounts, and special rules under § 168(i) are outside Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__i_14_D, "General MACRS definitions, general asset accounts, and special rules under § 168(i) are outside Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__i_14_D_i, "General MACRS definitions, general asset accounts, and special rules under § 168(i) are outside Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__i_14_D_ii, "General MACRS definitions, general asset accounts, and special rules under § 168(i) are outside Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__i_14_D_iii, "General MACRS definitions, general asset accounts, and special rules under § 168(i) are outside Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__i_14_D_iv, "General MACRS definitions, general asset accounts, and special rules under § 168(i) are outside Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__i_14_D_v, "General MACRS definitions, general asset accounts, and special rules under § 168(i) are outside Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__i_14_D_vi, "General MACRS definitions, general asset accounts, and special rules under § 168(i) are outside Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__i_14_D_vii, "General MACRS definitions, general asset accounts, and special rules under § 168(i) are outside Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__i_14_D_viii, "General MACRS definitions, general asset accounts, and special rules under § 168(i) are outside Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__i_15_A, "General MACRS definitions, general asset accounts, and special rules under § 168(i) are outside Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__i_15_B, "General MACRS definitions, general asset accounts, and special rules under § 168(i) are outside Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__i_15_C, "General MACRS definitions, general asset accounts, and special rules under § 168(i) are outside Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__i_15_D, "General MACRS definitions, general asset accounts, and special rules under § 168(i) are outside Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__i_16, "General MACRS definitions, general asset accounts, and special rules under § 168(i) are outside Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__i_17, "General MACRS definitions, general asset accounts, and special rules under § 168(i) are outside Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__i_18, "General MACRS definitions, general asset accounts, and special rules under § 168(i) are outside Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__i_19, "General MACRS definitions, general asset accounts, and special rules under § 168(i) are outside Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__i_2_A, "General MACRS definitions, general asset accounts, and special rules under § 168(i) are outside Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__i_2_B, "General MACRS definitions, general asset accounts, and special rules under § 168(i) are outside Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__i_2_C, "General MACRS definitions, general asset accounts, and special rules under § 168(i) are outside Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__i_3, "General MACRS definitions, general asset accounts, and special rules under § 168(i) are outside Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__i_4, "General MACRS definitions, general asset accounts, and special rules under § 168(i) are outside Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__i_5, "General MACRS definitions, general asset accounts, and special rules under § 168(i) are outside Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__i_6, "General MACRS definitions, general asset accounts, and special rules under § 168(i) are outside Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__i_7_A, "General MACRS definitions, general asset accounts, and special rules under § 168(i) are outside Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__i_7_B, "General MACRS definitions, general asset accounts, and special rules under § 168(i) are outside Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__i_7_C, "General MACRS definitions, general asset accounts, and special rules under § 168(i) are outside Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__i_8, "General MACRS definitions, general asset accounts, and special rules under § 168(i) are outside Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__i_9_A, "General MACRS definitions, general asset accounts, and special rules under § 168(i) are outside Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__i_9_B, "General MACRS definitions, general asset accounts, and special rules under § 168(i) are outside Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__i_9_C, "General MACRS definitions, general asset accounts, and special rules under § 168(i) are outside Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__j_1, "Indian reservation property special recovery periods under § 168(j) are outside Form 4562 Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__j_2, "Indian reservation property special recovery periods under § 168(j) are outside Form 4562 Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__j_3, "Indian reservation property special recovery periods under § 168(j) are outside Form 4562 Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__j_4, "Indian reservation property special recovery periods under § 168(j) are outside Form 4562 Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__j_4_A, "Indian reservation property special recovery periods under § 168(j) are outside Form 4562 Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__j_4_B, "Indian reservation property special recovery periods under § 168(j) are outside Form 4562 Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__j_4_C, "Indian reservation property special recovery periods under § 168(j) are outside Form 4562 Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__j_5, "Indian reservation property special recovery periods under § 168(j) are outside Form 4562 Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__j_6, "Indian reservation property special recovery periods under § 168(j) are outside Form 4562 Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__j_7, "Indian reservation property special recovery periods under § 168(j) are outside Form 4562 Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__j_8, "Indian reservation property special recovery periods under § 168(j) are outside Form 4562 Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__j_9, "Indian reservation property special recovery periods under § 168(j) are outside Form 4562 Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__k_2, "Detailed § 168(k) qualified property definitions, acquisition-date rules, plants, and films/TV are upstream of BonusProperty facts."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__k_2_A, "Detailed § 168(k) qualified property definitions, acquisition-date rules, plants, and films/TV are upstream of BonusProperty facts."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__k_2_A_i, "Detailed § 168(k) qualified property definitions, acquisition-date rules, plants, and films/TV are upstream of BonusProperty facts."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__k_2_A_ii, "Detailed § 168(k) qualified property definitions, acquisition-date rules, plants, and films/TV are upstream of BonusProperty facts."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__k_2_B, "Detailed § 168(k) qualified property definitions, acquisition-date rules, plants, and films/TV are upstream of BonusProperty facts."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__k_2_C, "Detailed § 168(k) qualified property definitions, acquisition-date rules, plants, and films/TV are upstream of BonusProperty facts."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__k_2_D, "Detailed § 168(k) qualified property definitions, acquisition-date rules, plants, and films/TV are upstream of BonusProperty facts."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__k_2_E_cont, "Detailed § 168(k) qualified property definitions, acquisition-date rules, plants, and films/TV are upstream of BonusProperty facts."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__k_2_E_i, "Detailed § 168(k) qualified property definitions, acquisition-date rules, plants, and films/TV are upstream of BonusProperty facts."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__k_2_E_ii, "Detailed § 168(k) qualified property definitions, acquisition-date rules, plants, and films/TV are upstream of BonusProperty facts."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__k_2_F, "Detailed § 168(k) qualified property definitions, acquisition-date rules, plants, and films/TV are upstream of BonusProperty facts."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__k_2_G, "Detailed § 168(k) qualified property definitions, acquisition-date rules, plants, and films/TV are upstream of BonusProperty facts."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__k_2_H, "Detailed § 168(k) qualified property definitions, acquisition-date rules, plants, and films/TV are upstream of BonusProperty facts."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__k_3, "Detailed § 168(k) qualified property definitions, acquisition-date rules, plants, and films/TV are upstream of BonusProperty facts."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__k_4, "Detailed § 168(k) qualified property definitions, acquisition-date rules, plants, and films/TV are upstream of BonusProperty facts."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__k_5_A, "Detailed § 168(k) qualified property definitions, acquisition-date rules, plants, and films/TV are upstream of BonusProperty facts."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__k_5_B, "Detailed § 168(k) qualified property definitions, acquisition-date rules, plants, and films/TV are upstream of BonusProperty facts."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__k_5_C, "Detailed § 168(k) qualified property definitions, acquisition-date rules, plants, and films/TV are upstream of BonusProperty facts."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__k_5_D, "Detailed § 168(k) qualified property definitions, acquisition-date rules, plants, and films/TV are upstream of BonusProperty facts."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__k_5_E, "Detailed § 168(k) qualified property definitions, acquisition-date rules, plants, and films/TV are upstream of BonusProperty facts."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__k_7, "Detailed § 168(k) qualified property definitions, acquisition-date rules, plants, and films/TV are upstream of BonusProperty facts."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__k_8, "Detailed § 168(k) qualified property definitions, acquisition-date rules, plants, and films/TV are upstream of BonusProperty facts."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__k_9, "Detailed § 168(k) qualified property definitions, acquisition-date rules, plants, and films/TV are upstream of BonusProperty facts."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__l_1, "Second generation biofuel plant special allowance under § 168(l) is outside individual Form 4562 Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__l_2, "Second generation biofuel plant special allowance under § 168(l) is outside individual Form 4562 Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__l_3, "Second generation biofuel plant special allowance under § 168(l) is outside individual Form 4562 Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__l_4, "Second generation biofuel plant special allowance under § 168(l) is outside individual Form 4562 Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__l_5, "Second generation biofuel plant special allowance under § 168(l) is outside individual Form 4562 Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__l_6, "Second generation biofuel plant special allowance under § 168(l) is outside individual Form 4562 Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__l_7, "Second generation biofuel plant special allowance under § 168(l) is outside individual Form 4562 Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__m_1, "Reuse and recycling property special allowance under § 168(m) is outside individual Form 4562 Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__m_2, "Reuse and recycling property special allowance under § 168(m) is outside individual Form 4562 Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__m_2_A, "Reuse and recycling property special allowance under § 168(m) is outside individual Form 4562 Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__m_2_B, "Reuse and recycling property special allowance under § 168(m) is outside individual Form 4562 Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__m_2_C, "Reuse and recycling property special allowance under § 168(m) is outside individual Form 4562 Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__m_2_D, "Reuse and recycling property special allowance under § 168(m) is outside individual Form 4562 Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__m_3, "Reuse and recycling property special allowance under § 168(m) is outside individual Form 4562 Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__m_3_A, "Reuse and recycling property special allowance under § 168(m) is outside individual Form 4562 Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__m_3_B, "Reuse and recycling property special allowance under § 168(m) is outside individual Form 4562 Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__m_3_C, "Reuse and recycling property special allowance under § 168(m) is outside individual Form 4562 Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__n_1, "Qualified production property special allowance under § 168(n) is outside standard individual Form 4562 Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__n_2, "Qualified production property special allowance under § 168(n) is outside standard individual Form 4562 Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__n_2_A, "Qualified production property special allowance under § 168(n) is outside standard individual Form 4562 Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__n_2_B_i, "Qualified production property special allowance under § 168(n) is outside standard individual Form 4562 Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__n_2_B_ii, "Qualified production property special allowance under § 168(n) is outside standard individual Form 4562 Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__n_2_C, "Qualified production property special allowance under § 168(n) is outside standard individual Form 4562 Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__n_2_D, "Qualified production property special allowance under § 168(n) is outside standard individual Form 4562 Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__n_2_E, "Qualified production property special allowance under § 168(n) is outside standard individual Form 4562 Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__n_2_F, "Qualified production property special allowance under § 168(n) is outside standard individual Form 4562 Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__n_2_G, "Qualified production property special allowance under § 168(n) is outside standard individual Form 4562 Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__n_2_H, "Qualified production property special allowance under § 168(n) is outside standard individual Form 4562 Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__n_3, "Qualified production property special allowance under § 168(n) is outside standard individual Form 4562 Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__n_4, "Qualified production property special allowance under § 168(n) is outside standard individual Form 4562 Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__n_5, "Qualified production property special allowance under § 168(n) is outside standard individual Form 4562 Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__n_6, "Qualified production property special allowance under § 168(n) is outside standard individual Form 4562 Part I/II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s168__n_7, "Qualified production property special allowance under § 168(n) is outside standard individual Form 4562 Part I/II scope.")
    ]
  }

  opaque function Coverage(): TaxCore.ModuleCoverage {
    TaxCore.ModuleCoverage(
      moduleName := "IRC_179_168_Depreciation",
      coveredSections := [IrsSourceIds.SEC_USC_s179, IrsSourceIds.SEC_USC_s168],
      clauseCitations := ClauseCitations(),
      outOfScope := OutOfScopeSubdivisions()
    )
  }

  // =========================================================================
  // 8. Machine-Checked Z3 Theorems (Lemmas)
  // =========================================================================

  // Theorem 1: Uniqueness — no loophole / no two distinct valid snapshots exist.
  lemma Lemma_ReturnUniqueness(f: Facts, r1: ReturnSnapshot, r2: ReturnSnapshot, p: Policy)
    requires ValidFacts(f)
    requires ReturnObeys_IRC_179_168(f, r1, p)
    requires ReturnObeys_IRC_179_168(f, r2, p)
    ensures r1 == r2
  {}

  // Theorem 2: Non-negativity and statutory bounds for § 179 deduction and carryover.
  lemma Lemma_Sec179Bounds(f: Facts, r: ReturnSnapshot, p: Policy)
    requires ValidFacts(f)
    requires ReturnObeys_IRC_179_168(f, r, p)
    ensures 0 <= r.line1MaxAmount <= SEC179_MAX_DOLLAR_LIMIT_2025
    ensures 0 <= r.line5DollarLimit <= r.line1MaxAmount
    ensures 0 <= r.line11BusinessIncomeLimit <= r.line5DollarLimit
    ensures r.line11BusinessIncomeLimit <= Pos(f.activeBusinessIncomeWithout179)
    ensures 0 <= r.line12Sec179Deduction <= r.line11BusinessIncomeLimit
    ensures r.line12Sec179Deduction <= r.line5DollarLimit
    ensures r.line12Sec179Deduction <= Pos(f.activeBusinessIncomeWithout179)
    ensures r.line13CarryoverTo2026 >= 0
  {
    var line2 := Clause_4562_Line2_CombinedTotalCost(f);
    var line1 := Clause_179_b_1_MaxDollarLimit(line2, p);
    var line4 := Clause_179_b_2_PhaseoutReduction(line2, Clause_179_b_2_PhaseoutThreshold());
    var combinedLine5 := Clause_179_b_2_CombinedDollarLimit(line1, line4);
    assert 0 <= combinedLine5 <= line1;
    if f.filingStatus == MFS {
      var n1 := combinedLine5 * f.mfsAllocationBps;
      var n2 := combinedLine5 * FULL_BPS;
      assert 0 <= n1;
      assert n1 <= n2 by {
        assert combinedLine5 * (FULL_BPS - f.mfsAllocationBps) >= 0;
      }
      RoundRatioNonNeg(n1, FULL_BPS);
      RoundRatioMonotone(n1, n2, FULL_BPS);
      assert RoundRatio(n2, FULL_BPS) == (2 * (combinedLine5 * FULL_BPS) + FULL_BPS) / (2 * FULL_BPS) == combinedLine5;
    }
  }

  // Theorem 3: Exact Form 4562 conservation of § 179 tentative deduction + carryover.
  lemma Lemma_Sec179Conservation(f: Facts, r: ReturnSnapshot, p: Policy)
    requires ValidFacts(f)
    requires ReturnObeys_IRC_179_168(f, r, p)
    ensures r.line12Sec179Deduction + r.line13CarryoverTo2026
            == r.line9TentativeDeduction + r.line10PriorCarryover
    ensures r.line12Sec179Deduction + r.line13CarryoverTo2026
            == Min(r.line5DollarLimit, r.line8TotalElected) + r.line10PriorCarryover
  {}

  // Theorem 4: Equivalence between Form 4562 lines 9–12 and literal § 179(b)(3)(A)-(B).
  lemma Lemma_Form4562MatchesStatute179b3(f: Facts, r: ReturnSnapshot, p: Policy)
    requires ValidFacts(f)
    requires ReturnObeys_IRC_179_168(f, r, p)
    ensures r.line12Sec179Deduction ==
            Clause_179_b_3_StatuteAllowedDeduction(
              r.line5DollarLimit,
              r.line8TotalElected,
              r.line10PriorCarryover,
              f.activeBusinessIncomeWithout179
            )
  {}

  // Theorem 5: Complete § 179 phaseout at $6,500,000+ placed in service.
  lemma Lemma_CompletePhaseoutAt6_5M(f: Facts, r: ReturnSnapshot)
    requires ValidFacts(f)
    requires Clause_4562_Line2_CombinedTotalCost(f) >= SEC179_MAX_DOLLAR_LIMIT_2025 + SEC179_PHASEOUT_THRESHOLD_2025
    requires ReturnObeys_IRC_179_168(f, r, DEFAULT_POLICY)
    ensures r.line5DollarLimit == 0
    ensures r.line8TotalElected == 0
    ensures r.line12Sec179Deduction == 0
    ensures r.line13CarryoverTo2026 == f.priorCarryoverFrom2024
  {}

  // Theorem 6: Monotonicity of allowed § 179 deduction in active business income.
  lemma Lemma_Sec179DeductionMonotoneInIncome(f1: Facts, f2: Facts, r1: ReturnSnapshot, r2: ReturnSnapshot, p: Policy)
    requires ValidFacts(f1) && ValidFacts(f2)
    requires f2 == f1.(activeBusinessIncomeWithout179 := f2.activeBusinessIncomeWithout179)
    requires f1.activeBusinessIncomeWithout179 <= f2.activeBusinessIncomeWithout179
    requires ReturnObeys_IRC_179_168(f1, r1, p)
    requires ReturnObeys_IRC_179_168(f2, r2, p)
    ensures r1.line12Sec179Deduction <= r2.line12Sec179Deduction
    ensures r1.line13CarryoverTo2026 >= r2.line13CarryoverTo2026
  {}

  // Theorem 7: Bonus depreciation basis bounds & 100% full expensing property.
  lemma Lemma_BonusPropertyBounds(prop: BonusProperty, p: Policy)
    requires ValidBonusProperty(prop)
    ensures 0 <= Clause_168_k_1_B_DepreciableBasisAfter179(prop) <= prop.businessBasis
    ensures 0 <= Clause_168_k_PropertyBonusAllowance(prop, p)
              <= Clause_168_k_1_B_DepreciableBasisAfter179(prop)
    ensures (prop.isQualifiedProperty && !prop.isListedProperty && !prop.electsOutOfBonus
             && prop.isAcquiredAfterJan19_2025 && !prop.electsK10TransitionRate)
            ==> (Clause_168_k_PropertyBonusAllowance(prop, p) == Clause_168_k_1_B_DepreciableBasisAfter179(prop)
                 && RemainingBasisAfterBonus(prop, p) == 0)
  {
    var basis := Clause_168_k_1_B_DepreciableBasisAfter179(prop);
    var rate := Clause_168_k_ApplicableRateBps(prop, p);
    assert 0 <= rate <= FULL_BPS;
    RoundRatioNonNeg(basis * rate, FULL_BPS);
    RoundRatioMonotone(basis * rate, basis * FULL_BPS, FULL_BPS);
    assert RoundRatio(basis * FULL_BPS, FULL_BPS) == basis;
  }

  // Theorem 8: Line 14 total bonus allowance is always non-negative.
  lemma Lemma_BonusLine14NonNeg(props: seq<BonusProperty>, p: Policy)
    ensures Clause_4562_Line14_TotalSpecialAllowance(props, p) >= 0
  {
    if |props| > 0 {
      var basis := Clause_168_k_1_B_DepreciableBasisAfter179(props[0]);
      var rate := Clause_168_k_ApplicableRateBps(props[0], p);
      RoundRatioNonNeg(basis * rate, FULL_BPS);
      Lemma_BonusLine14NonNeg(props[1..], p);
    }
  }

  // Theorem 9a: Conflict divergence witness for ACTIVE_LINE1_RULE (StatuteFlatMax vs Worksheet1CapAtCost).
  lemma Lemma_Line1RuleDivergenceWitness()
    ensures exists f: Facts ::
      ValidFacts(f)
      && ExpectedReturn(f, DEFAULT_POLICY).line12Sec179Deduction
         != ExpectedReturn(f, DEFAULT_POLICY.(line1Rule := Worksheet1CapAtCost)).line12Sec179Deduction
      && ExpectedReturn(f, DEFAULT_POLICY).line12Sec179Deduction == 600_000
      && ExpectedReturn(f, DEFAULT_POLICY.(line1Rule := Worksheet1CapAtCost)).line12Sec179Deduction == 100_000
  {
    var f := Facts(
      Single, false,
      100_000, 0, MFS_DEFAULT_ALLOC_BPS,
      100_000, 0, [],
      500_000, 0,
      1_000_000,
      []
    );
    var p1 := DEFAULT_POLICY;
    var p2 := DEFAULT_POLICY.(line1Rule := Worksheet1CapAtCost);
    assert ValidFacts(f);
    assert Clause_4562_Line2_CombinedTotalCost(f) == 100_000;
    assert Clause_179_b_1_MaxDollarLimit(100_000, p1) == 2_500_000;
    assert Clause_179_b_1_MaxDollarLimit(100_000, p2) == 100_000;
    assert ExpectedReturn(f, p1).line5DollarLimit == 2_500_000;
    assert ExpectedReturn(f, p1).line11BusinessIncomeLimit == 1_000_000;
    assert ExpectedReturn(f, p1).line12Sec179Deduction == 600_000;
    assert ExpectedReturn(f, p2).line5DollarLimit == 100_000;
    assert ExpectedReturn(f, p2).line11BusinessIncomeLimit == 100_000;
    assert ExpectedReturn(f, p2).line12Sec179Deduction == 100_000;
  }

  // Theorem 9b: Boundary agreement for ACTIVE_LINE1_RULE outside the divergence zone.
  lemma Lemma_Line1RuleBoundaryAgreement(f: Facts, p: Policy)
    requires ValidFacts(f)
    requires (f.priorCarryoverFrom2024 == 0 && f.filingStatus != MFS)
             || Clause_4562_Line2_CombinedTotalCost(f) >= SEC179_MAX_DOLLAR_LIMIT_2025
    requires f.electedNonListedCost + f.electedListedCost <= f.totalCost179
    ensures ExpectedReturn(f, p.(line1Rule := StatuteFlatMax)).line12Sec179Deduction
            == ExpectedReturn(f, p.(line1Rule := Worksheet1CapAtCost)).line12Sec179Deduction
    ensures ExpectedReturn(f, p.(line1Rule := StatuteFlatMax)).line13CarryoverTo2026
            == ExpectedReturn(f, p.(line1Rule := Worksheet1CapAtCost)).line13CarryoverTo2026
  {}

  // Theorem 10a: Conflict divergence witness for ACTIVE_PRE_JAN20_BONUS_RULE.
  lemma Lemma_PreJan20BonusDivergenceWitness()
    ensures exists prop: BonusProperty ::
      ValidBonusProperty(prop)
      && Clause_168_k_PropertyBonusAllowance(prop, DEFAULT_POLICY) == 40_000
      && Clause_168_k_PropertyBonusAllowance(prop, DEFAULT_POLICY.(preJan20BonusRule := RepealedK6Literal100)) == 100_000
  {
    var prop := BonusProperty(true, false, false, false, false, false, 100_000, 0, 0);
    assert ValidBonusProperty(prop);
    assert Clause_168_k_PropertyBonusAllowance(prop, DEFAULT_POLICY) == 40_000;
    assert Clause_168_k_PropertyBonusAllowance(prop, DEFAULT_POLICY.(preJan20BonusRule := RepealedK6Literal100)) == 100_000;
  }

  // Theorem 10b: Boundary agreement for ACTIVE_PRE_JAN20_BONUS_RULE on post-Jan 19, 2025 / ineligible / elected-out property.
  lemma Lemma_PreJan20BonusBoundaryAgreement(prop: BonusProperty, p: Policy)
    requires prop.isAcquiredAfterJan19_2025 || !Clause_168_k_PartIIEligible(prop) || prop.electsOutOfBonus
    ensures Clause_168_k_PropertyBonusAllowance(prop, p.(preJan20BonusRule := PreJan20Phasedown40or60))
            == Clause_168_k_PropertyBonusAllowance(prop, p.(preJan20BonusRule := RepealedK6Literal100))
  {}
}
