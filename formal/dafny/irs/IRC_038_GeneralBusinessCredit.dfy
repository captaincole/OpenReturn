/*
 * Blind Pass-1 Dafny 4.11 Formalization:
 * IRC §§ 38, 39 — General Business Credit (Form 3800, TY 2025)
 *
 * Packet: formal/dafny/packets/IRC_038_GeneralBusinessCredit.md
 * Exact integer arithmetic only (no `real`, `assume`, `{:verify false}`, `expect`).
 *
 * Tax Year 2025 statutory grounding:
 * - Verbatim IRC §§ 38(a)-(d) (including § 38(c)(6)(A) MFS $12,500 threshold split
 *   and § 38(c)(6)(E) corporate special rule substituting 25% of net income tax over
 *   $25,000 and eliminating TMT floors for corporations) and §§ 39(a)(1)-(4) are in
 *   federal.db (`IrsSourceIds`).
 * - Form 3800 face text (`face-part-ii-2::b01`, `b02`) supplies TY 2025 Section B/C
 *   line mechanics.
 * - Whole-dollar half-up rounding via `TaxCore.RoundRatio(n, d)` follows § 6102.
 */

include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"

module IRC_038_GeneralBusinessCredit {
  import opened TaxCore
  import IrsSourceIds

  // ============================================================================
  // 1. Domain Types & Policy (Conflicts / Ambiguities)
  // ============================================================================

  datatype TaxpayerKind =
    | Individual
    | Corporation
    | EstateOrTrust

  datatype CreditCarryoverClass =
    | StandardGbc          // § 39(a)(1)-(2): 1 back, 20 forward (21 total)
    | MarginalOilGas       // § 39(a)(3): 5 back, 20 forward (25 total)
    | ApplicableCredit6417 // § 39(a)(4): 3 back, 20 forward (23 total)

  datatype CarrybackBaseMode =
    | StatuteCurrentYearOnly // § 39(a)(1): excess "attributable to the current year business credit"
    | InstructionAllUnused   // Form 3800 inst. summary: "carry the unused credit back"

  datatype Policy = Policy(
    carrybackBase: CarrybackBaseMode
  )

  const ACTIVE_CARRYBACK_BASE_RULE: RuleChoice<CarrybackBaseMode> := RuleChoice(
    "38-CARRYOVER-SCOPE",
    StatuteCurrentYearOnly,
    InstructionAllUnused,
    IrsSourceIds.USC_s39__a_1,
    IrsSourceIds.CORPUS_irs_3800_inst_2025__carryback_and_carryforward_of__b01,
    "IRC § 39(a)(1) strictly limits carrybacks to unused excess 'to the extent attributable to the amount of the current year business credit' (prior carryforwards are used FIFO first and never carried back). The Form 3800 instruction prose loosely says 'carry the unused credit back to prior years'. Statute wins over imprecise instruction prose."
  )

  const DEFAULT_POLICY: Policy := Policy(
    carrybackBase := ACTIVE_CARRYBACK_BASE_RULE.chosen
  )

  function ConflictRecords(): seq<RuleConflictRecord> {
    [
      RuleConflictRecord(
        ACTIVE_CARRYBACK_BASE_RULE.id,
        "IRC_038_GeneralBusinessCredit",
        "partial_conflict",
        "StatuteCurrentYearOnly (§ 39(a)(1))",
        "InstructionAllUnused (Form 3800 inst. summary)",
        ACTIVE_CARRYBACK_BASE_RULE.chosenSource,
        ACTIVE_CARRYBACK_BASE_RULE.rejectedSource,
        "totalCarryforwards > allowedTotalGbc",
        ACTIVE_CARRYBACK_BASE_RULE.reason
      )
    ]
  }

  // ============================================================================
  // 2. Typed Input Facts & Completed Return Snapshot
  // ============================================================================

  datatype Facts = Facts(
    taxpayerKind: TaxpayerKind,
    filingStatus: FilingStatus,
    mfsSpouseHasNoBusinessCredit: bool,

    // Form 3800 Part II tax inputs
    regularTaxBeforeCredits: Dollars,       // Line 7
    amt: Dollars,                           // Line 8 (§ 55 tax / corporate CAMT)
    foreignTaxCredit: Dollars,              // Line 10a
    otherNonrefundableCredits: Dollars,     // Line 10b (subparts A & B)
    tentativeMinimumTax: Dollars,           // Line 14 (Form 6251 line 9 / Sch I line 52)

    // Part I / Part II Section A — General credits not allowed against TMT
    genNonPassiveCurrent: Dollars,          // Line 1
    genPassiveAllowed: Dollars,             // Line 3
    genCarryforwards: Dollars,              // Line 4
    genCarrybacks: Dollars,                 // Line 5

    // Part II Section B — § 38(c)(2) Empowerment zone employment credit
    ezNonPassiveAndCarryover: Dollars,      // Line 22
    ezPassiveAllowed: Dollars,              // Line 24
    ezCarryforwardsIncluded: Dollars,       // Carryforward share of line 22
    ezCarrybacksIncluded: Dollars,          // Carryback share of line 22

    // Part II Section C — § 38(c)(4) Specified credits not subject to TMT floor
    specNonPassiveCurrent: Dollars,         // Line 30
    specPassiveAllowed: Dollars,            // Line 33
    specCarryforwards: Dollars,             // Line 34
    specCarrybacks: Dollars,                // Line 35

    // Form 6765 line 36 payroll tax credit election (reduces lines 6 & 36 proportionately)
    payrollTaxCreditElection: Dollars,

    // Part III column (h) gross elective payment election (EPE) eligible amount (§ 6417)
    grossEpeEligible: Dollars,

    // Part IV column (h) carryforwards/carrybacks recaptured or otherwise adjusted
    partIvRecapturedOrAdjusted: Dollars,

    // § 39 carryover classification for current-year unused credit
    carryoverClass: CreditCarryoverClass,

    // § 39(a)(2) optional carryover-year allocation ledger for a prior unused credit
    unusedPriorYearAmount: Dollars,
    appliedByCarryoverYear: seq<Dollars>,
    remainingUnexpiredAfterLedger: Dollars
  )

  datatype ReturnSnapshot = ReturnSnapshot(
    // Section A (Form 3800 Part II lines 11–17)
    netIncomeTax: Dollars,
    netRegularTax: Dollars,
    excess25Pct: Dollars,
    effectiveTmt: Dollars,
    sectionALimitFloor: Dollars,
    sectionATaxLimit: Dollars,
    allowedGeneral: Dollars,

    // Section B (Form 3800 Part II lines 18–26, § 38(c)(2))
    tmt75Pct: Dollars,
    sectionBLimitFloor: Dollars,
    sectionBRawLimit: Dollars,
    sectionBTaxLimit: Dollars,
    allowedEz: Dollars,

    // Section C (Form 3800 Part II lines 27–37, § 38(c)(4))
    sectionCRawLimit: Dollars,
    allowedAandB: Dollars,
    sectionCTaxLimit: Dollars,
    allowedSpecified: Dollars,

    // Section D (Form 3800 Part II line 38)
    allowedTotalGbc: Dollars,

    // Part III col (j) & § 39 carryover / carryback decomposition
    netEpeAmount: Dollars,
    totalUnusedBeforeEpe: Dollars,
    carrybackEligible: Dollars,
    carryforwardOnlyUnused: Dollars,
    unusedAfterEpe: Dollars,

    // Part IV col (i) rollover to 2026
    partIvCarryforwardTo2026: Dollars
  )

  // ============================================================================
  // 3. Clause-Atomic Statutory Functions (citing packet block_ids)
  // ============================================================================

  // --- Input validity ---

  predicate ValidTaxInputs(f: Facts) {
    f.regularTaxBeforeCredits >= 0 &&
    f.amt >= 0 &&
    f.foreignTaxCredit >= 0 &&
    f.otherNonrefundableCredits >= 0 &&
    f.tentativeMinimumTax >= 0
  }

  predicate ValidCreditInputs(f: Facts) {
    f.genNonPassiveCurrent >= 0 &&
    f.genPassiveAllowed >= 0 &&
    f.genCarryforwards >= 0 &&
    f.genCarrybacks >= 0 &&
    f.ezNonPassiveAndCarryover >= 0 &&
    f.ezPassiveAllowed >= 0 &&
    f.ezCarryforwardsIncluded >= 0 &&
    f.ezCarrybacksIncluded >= 0 &&
    f.ezCarryforwardsIncluded + f.ezCarrybacksIncluded <= f.ezNonPassiveAndCarryover &&
    f.specNonPassiveCurrent >= 0 &&
    f.specPassiveAllowed >= 0 &&
    f.specCarryforwards >= 0 &&
    f.specCarrybacks >= 0 &&
    f.payrollTaxCreditElection >= 0 &&
    f.payrollTaxCreditElection <= GenAndSpecCurrentYearCredits(f) &&
    f.grossEpeEligible >= 0 &&
    f.partIvRecapturedOrAdjusted >= 0 &&
    f.partIvRecapturedOrAdjusted <= TotalCarryovers(f)
  }

  predicate ValidLedgerInputs(f: Facts) {
    f.unusedPriorYearAmount >= 0 &&
    f.remainingUnexpiredAfterLedger >= 0 &&
    AllNonNeg(f.appliedByCarryoverYear)
  }

  predicate ValidFacts(f: Facts) {
    ValidTaxInputs(f) && ValidCreditInputs(f) && ValidLedgerInputs(f)
  }

  // --- Credit Pools & Payroll Tax Credit Election ---

  // `irs-3800-face-2025::sec::face-part-i::b01` (line 6 before payroll adjustment)
  function Clause_PartI_Line6_Raw(f: Facts): Dollars {
    f.genNonPassiveCurrent + f.genPassiveAllowed + f.genCarryforwards + f.genCarrybacks
  }

  // `irs-3800-face-2025::sec::face-part-ii-2::b01` (line 25)
  function Clause_PartII_Line25_EzTotal(f: Facts): Dollars {
    f.ezNonPassiveAndCarryover + f.ezPassiveAllowed
  }

  // `irs-3800-face-2025::sec::face-part-ii-2::b02` (line 36 before payroll adjustment)
  function Clause_PartII_Line36_Raw(f: Facts): Dollars {
    f.specNonPassiveCurrent + f.specPassiveAllowed + f.specCarryforwards + f.specCarrybacks
  }

  // `usc-26-2025::sec::s38::a` — three statutory buckets (CF, current year, CB)
  function TotalCarryforwards(f: Facts): Dollars {
    f.genCarryforwards + f.ezCarryforwardsIncluded + f.specCarryforwards
  }

  function TotalCarrybacks(f: Facts): Dollars {
    f.genCarrybacks + f.ezCarrybacksIncluded + f.specCarrybacks
  }

  function TotalCarryovers(f: Facts): Dollars {
    TotalCarryforwards(f) + TotalCarrybacks(f)
  }

  function GenAndSpecCurrentYearCredits(f: Facts): Dollars {
    f.genNonPassiveCurrent + f.genPassiveAllowed +
    f.specNonPassiveCurrent + f.specPassiveAllowed
  }

  function RawCurrentYearCredits(f: Facts): Dollars {
    GenAndSpecCurrentYearCredits(f) +
    (f.ezNonPassiveAndCarryover - f.ezCarryforwardsIncluded - f.ezCarrybacksIncluded) +
    f.ezPassiveAllowed
  }

  // `irs-3800-inst-2025::sec::carryback-and-carryforward-of::b03`, `b04`
  // Proportional reduction of line 6 and line 36 for Form 6765 line 36 payroll tax credit election.
  function Clause_PayrollElection_GenReduction(f: Facts): Dollars {
    var r6 := Clause_PartI_Line6_Raw(f);
    var r36 := Clause_PartII_Line36_Raw(f);
    if r6 + r36 > 0 && f.payrollTaxCreditElection >= 0 && r6 >= 0 && r36 >= 0
    then RoundRatio(f.payrollTaxCreditElection * r6, r6 + r36)
    else 0
  }

  // Residual assignment preserves exact integer sum: genReduction + specReduction == payrollElection.
  function Clause_PayrollElection_SpecReduction(f: Facts): Dollars {
    var r6 := Clause_PartI_Line6_Raw(f);
    var r36 := Clause_PartII_Line36_Raw(f);
    if r6 + r36 > 0 && f.payrollTaxCreditElection >= 0 && r6 >= 0 && r36 >= 0
    then f.payrollTaxCreditElection - Clause_PayrollElection_GenReduction(f)
    else 0
  }

  // `irs-3800-face-2025::sec::face-part-i::b01` & `carryback-and-carryforward-of::b03`
  function Clause_PartI_Line6_Net(f: Facts): Dollars {
    Pos(Clause_PartI_Line6_Raw(f) - Clause_PayrollElection_GenReduction(f))
  }

  // `irs-3800-face-2025::sec::face-part-ii-2::b02` & `carryback-and-carryforward-of::b03`
  function Clause_PartII_Line36_Net(f: Facts): Dollars {
    Pos(Clause_PartII_Line36_Raw(f) - Clause_PayrollElection_SpecReduction(f))
  }

  // `usc-26-2025::sec::s38::a` — total available general business credit pool
  function Clause_38a_TotalAvailable(f: Facts): Dollars {
    Clause_PartI_Line6_Net(f) + Clause_PartII_Line25_EzTotal(f) + Clause_PartII_Line36_Net(f)
  }

  function NetCurrentYearCredits(f: Facts): Dollars {
    Pos(RawCurrentYearCredits(f) - f.payrollTaxCreditElection)
  }

  // --- Form 3800 Part II Section A — § 38(c)(1) General Limitation ---

  // `irs-3800-face-2025::sec::face-part-ii::b01` (line 9 = line 7 + line 8)
  function Clause_PartII_Line9_TotalTax(f: Facts): Dollars {
    f.regularTaxBeforeCredits + f.amt
  }

  // `irs-3800-face-2025::sec::face-part-ii::b01` (line 10c = line 10a + line 10b)
  function Clause_PartII_Line10c_PersonalCredits(f: Facts): Dollars {
    f.foreignTaxCredit + f.otherNonrefundableCredits
  }

  // `usc-26-2025::sec::s38::c-1` & `irs-3800-face-2025::sec::face-part-ii::b01` (line 11)
  function Clause_38c1_NetIncomeTax(f: Facts): Dollars {
    Pos(Clause_PartII_Line9_TotalTax(f) - Clause_PartII_Line10c_PersonalCredits(f))
  }

  // `usc-26-2025::sec::s38::c-1` & `irs-3800-face-2025::sec::face-part-ii::b01` (line 12)
  function Clause_38c1_NetRegularTax(f: Facts): Dollars {
    Pos(f.regularTaxBeforeCredits - Clause_PartII_Line10c_PersonalCredits(f))
  }

  // `usc-26-2025::sec::s38::c-6-A` (MFS splits $25,000 to $12,500 unless spouse has no credit)
  function Clause_38c6A_Threshold(f: Facts): Dollars {
    if f.filingStatus == MFS && !f.mfsSpouseHasNoBusinessCredit then 12500 else 25000
  }

  // `usc-26-2025::sec::s38::c-6-E`(i) & `s38::c-1` & `irs-3800-face-2025::sec::face-part-ii::b02`
  // Under § 38(c)(6)(E)(i), corporations apply 25% against net income tax (Form 3800 line 11)
  // rather than net regular tax liability (line 12).
  function Clause_38c1_ExcessBase(f: Facts): Dollars {
    if f.taxpayerKind == Corporation
    then Clause_38c1_NetIncomeTax(f)
    else Clause_38c1_NetRegularTax(f)
  }

  // `usc-26-2025::sec::s38::c-1`, `s38::c-6-E` & `irs-3800-face-2025::sec::face-part-ii::b02` (line 13)
  function Clause_38c1_Excess25Pct(f: Facts): Dollars {
    RoundRatio(Pos(Clause_38c1_ExcessBase(f) - Clause_38c6A_Threshold(f)), 4)
  }

  // `usc-26-2025::sec::s38::c-6-E`(i)-(iii) & `irs-3800-face-2025::sec::face-part-ii::b02` (line 14)
  // Under § 38(c)(6)(E), corporations have no TMT floor under § 38(c)(1), (c)(2)(A), or (c)(4)(A).
  function Clause_38c1_EffectiveTmt(f: Facts): Dollars {
    if f.taxpayerKind == Corporation
    then 0
    else f.tentativeMinimumTax
  }

  // `irs-3800-face-2025::sec::face-part-ii::b02` (line 15)
  function Clause_38c1_LimitFloor(f: Facts): Dollars {
    Max(Clause_38c1_Excess25Pct(f), Clause_38c1_EffectiveTmt(f))
  }

  // `usc-26-2025::sec::s38::c-1`, `s38::c-6-E` & `irs-3800-face-2025::sec::face-part-ii::b02` (line 16)
  function Clause_38c1_TaxLimit(f: Facts): Dollars {
    Pos(Clause_38c1_NetIncomeTax(f) - Clause_38c1_LimitFloor(f))
  }

  // `irs-3800-face-2025::sec::face-part-ii::b02` (line 17)
  function Clause_38c1_AllowedGeneral(f: Facts): Dollars {
    Min(Clause_PartI_Line6_Net(f), Clause_38c1_TaxLimit(f))
  }

  // --- Form 3800 Part II Section B — § 38(c)(2) Empowerment Zone Credit ---

  // `usc-26-2025::sec::s38::c-2`, `s38::c-6-E`(ii) & `irs-3800-face-2025::sec::face-part-ii-2::b01` (line 18)
  function Clause_38c2_Tmt75Pct(f: Facts): Dollars {
    RoundRatio(3 * Clause_38c1_EffectiveTmt(f), 4)
  }

  // `irs-3800-face-2025::sec::face-part-ii-2::b01` (line 19)
  function Clause_38c2_LimitFloor(f: Facts): Dollars {
    Max(Clause_38c1_Excess25Pct(f), Clause_38c2_Tmt75Pct(f))
  }

  // `irs-3800-face-2025::sec::face-part-ii-2::b01` (line 20)
  function Clause_38c2_RawTaxLimit(f: Facts): Dollars {
    Pos(Clause_38c1_NetIncomeTax(f) - Clause_38c2_LimitFloor(f))
  }

  // `usc-26-2025::sec::s38::c-2` & `irs-3800-face-2025::sec::face-part-ii-2::b01` (line 21)
  function Clause_38c2_TaxLimit(f: Facts): Dollars {
    Pos(Clause_38c2_RawTaxLimit(f) - Clause_38c1_AllowedGeneral(f))
  }

  // `irs-3800-face-2025::sec::face-part-ii-2::b01` (line 26)
  function Clause_38c2_AllowedEz(f: Facts): Dollars {
    Min(Clause_PartII_Line25_EzTotal(f), Clause_38c2_TaxLimit(f))
  }

  // --- Form 3800 Part II Section C — § 38(c)(4) Specified Credits ---

  // `usc-26-2025::sec::s38::c-4-A`, `s38::c-6-E`(iii) & `irs-3800-face-2025::sec::face-part-ii-2::b01` (line 27)
  function Clause_38c4_RawTaxLimit(f: Facts): Dollars {
    Pos(Clause_38c1_NetIncomeTax(f) - Clause_38c1_Excess25Pct(f))
  }

  // `irs-3800-face-2025::sec::face-part-ii-2::b01` (line 28)
  function Clause_PartII_Line28_AllowedAandB(f: Facts): Dollars {
    Clause_38c1_AllowedGeneral(f) + Clause_38c2_AllowedEz(f)
  }

  // `irs-3800-face-2025::sec::face-part-ii-2::b01` (line 29)
  function Clause_38c4_TaxLimit(f: Facts): Dollars {
    Pos(Clause_38c4_RawTaxLimit(f) - Clause_PartII_Line28_AllowedAandB(f))
  }

  // `irs-3800-face-2025::sec::face-part-ii-2::b02` (line 37)
  function Clause_38c4_AllowedSpecified(f: Facts): Dollars {
    Min(Clause_PartII_Line36_Net(f), Clause_38c4_TaxLimit(f))
  }

  // --- Form 3800 Part II Section D — Total Allowed Credit ---

  // `irs-3800-face-2025::sec::face-part-ii-2::b02` (line 38)
  function Clause_PartII_Line38_AllowedTotal(f: Facts): Dollars {
    Clause_PartII_Line28_AllowedAandB(f) + Clause_38c4_AllowedSpecified(f)
  }

  // --- FIFO Ordering, § 6417 EPE, & § 39 Carryback / Carryforward ---

  // `irs-3800-inst-2025::sec::credit-ordering-rule::b01` — FIFO: CF -> CY -> CB
  function Clause_FIFO_CarryforwardApplied(f: Facts): Dollars {
    Min(TotalCarryforwards(f), Clause_PartII_Line38_AllowedTotal(f))
  }

  function Clause_FIFO_CurrentYearApplied(f: Facts): Dollars {
    Min(
      NetCurrentYearCredits(f),
      Pos(Clause_PartII_Line38_AllowedTotal(f) - Clause_FIFO_CarryforwardApplied(f))
    )
  }

  function Clause_FIFO_CarrybackApplied(f: Facts): Dollars {
    Min(
      TotalCarrybacks(f),
      Pos(
        Clause_PartII_Line38_AllowedTotal(f)
        - Clause_FIFO_CarryforwardApplied(f)
        - Clause_FIFO_CurrentYearApplied(f)
      )
    )
  }

  function Clause_FIFO_CarryforwardUnused(f: Facts): Dollars {
    TotalCarryforwards(f) - Clause_FIFO_CarryforwardApplied(f)
  }

  function Clause_FIFO_CurrentYearUnused(f: Facts): Dollars {
    NetCurrentYearCredits(f) - Clause_FIFO_CurrentYearApplied(f)
  }

  function Clause_FIFO_CarrybackUnused(f: Facts): Dollars {
    TotalCarrybacks(f) - Clause_FIFO_CarrybackApplied(f)
  }

  // `irs-3800-inst-2025::sec::part-iii::b01` (column (j)) & `credit-ordering-rule::b01`
  function Clause_PartIII_ColJ_NetEpe(f: Facts): Dollars {
    Min(f.grossEpeEligible, Pos(Clause_FIFO_CurrentYearUnused(f)))
  }

  // `irs-3800-inst-2025::sec::carryback-and-carryforward-of::b01`
  function Clause_39a_TotalUnusedBeforeEpe(f: Facts): Dollars {
    Clause_38a_TotalAvailable(f) - Clause_PartII_Line38_AllowedTotal(f)
  }

  // Conflict `38-CARRYOVER-SCOPE` (`s39::a-1` vs `carryback-and-carryforward-of::b01`)
  function Clause_39a1_CarrybackEligibleByMode(
    totalUnused: Dollars,
    carryforwards: Dollars,
    allowed: Dollars,
    netCurrentYear: Dollars,
    mode: CarrybackBaseMode
  ): Dollars {
    if mode == StatuteCurrentYearOnly
    then Min(Pos(netCurrentYear - Pos(allowed - carryforwards)), Pos(totalUnused))
    else Pos(totalUnused)
  }

  function Clause_39a1_CarrybackEligible(f: Facts, p: Policy): Dollars {
    Clause_39a1_CarrybackEligibleByMode(
      Clause_39a_TotalUnusedBeforeEpe(f),
      TotalCarryforwards(f),
      Clause_PartII_Line38_AllowedTotal(f),
      NetCurrentYearCredits(f),
      p.carrybackBase
    )
  }

  function Clause_39a1_CarryforwardOnlyUnused(f: Facts, p: Policy): Dollars {
    Clause_39a_TotalUnusedBeforeEpe(f) - Clause_39a1_CarrybackEligible(f, p)
  }

  // `irs-3800-inst-2025::sec::credit-ordering-rule::b01` — EPE excluded from carryover pool
  function Clause_39a_UnusedAfterEpe(f: Facts): Dollars {
    Clause_39a_TotalUnusedBeforeEpe(f) - Clause_PartIII_ColJ_NetEpe(f)
  }

  // `irs-3800-face-2025::sec::face-part-iv::b01` (column (i) = unused carryforwards + unused carrybacks - recaptured/adjusted)
  function Clause_PartIV_ColI_CarryforwardTo2026(f: Facts): Dollars {
    Pos(
      Clause_FIFO_CarryforwardUnused(f)
      + Clause_FIFO_CarrybackUnused(f)
      - f.partIvRecapturedOrAdjusted
    )
  }

  // --- § 39(a)(1), (a)(2), (a)(3), (a)(4) Carryover Window Lengths ---

  function Clause_39a_CarrybackYears(cls: CreditCarryoverClass): int {
    match cls {
      case StandardGbc => 1          // `usc-26-2025::sec::s39::a-1`
      case MarginalOilGas => 5       // `usc-26-2025::sec::s39::a-3`
      case ApplicableCredit6417 => 3 // `usc-26-2025::sec::s39::a-4`
    }
  }

  function Clause_39a_CarryforwardYears(cls: CreditCarryoverClass): int {
    match cls {
      case StandardGbc => 20          // `usc-26-2025::sec::s39::a-1`
      case MarginalOilGas => 20       // `usc-26-2025::sec::s39::a-3`
      case ApplicableCredit6417 => 20 // `usc-26-2025::sec::s39::a-4`
    }
  }

  // `usc-26-2025::sec::s39::a-2`, `a-3`, `a-4` (20 / 24 / 22 subsequent taxable years after earliest carryback year)
  function Clause_39a_SubsequentYears(cls: CreditCarryoverClass): int {
    Clause_39a_CarrybackYears(cls) + Clause_39a_CarryforwardYears(cls) - 1
  }

  // `usc-26-2025::sec::s39::a-2`, `a-3`, `a-4` (total carryover window: 21 / 25 / 23 years)
  function Clause_39a_TotalWindowYears(cls: CreditCarryoverClass): int {
    1 + Clause_39a_SubsequentYears(cls)
  }

  // `usc-26-2025::sec::s39::a-2` — carryforward ledger conservation across statutory window
  predicate Clause_39a2_LedgerValid(f: Facts) {
    |f.appliedByCarryoverYear| <= Clause_39a_TotalWindowYears(f.carryoverClass) &&
    AllNonNeg(f.appliedByCarryoverYear) &&
    f.remainingUnexpiredAfterLedger >= 0 &&
    SumSeq(f.appliedByCarryoverYear) + f.remainingUnexpiredAfterLedger == f.unusedPriorYearAmount
  }

  // ============================================================================
  // 4. Declarative Return Compliance Predicate
  // ============================================================================

  predicate ReturnObeys_IRC_038_GeneralBusinessCredit(f: Facts, r: ReturnSnapshot, p: Policy) {
    ValidFacts(f) &&
    r.netIncomeTax == Clause_38c1_NetIncomeTax(f) &&
    r.netRegularTax == Clause_38c1_NetRegularTax(f) &&
    r.excess25Pct == Clause_38c1_Excess25Pct(f) &&
    r.effectiveTmt == Clause_38c1_EffectiveTmt(f) &&
    r.sectionALimitFloor == Clause_38c1_LimitFloor(f) &&
    r.sectionATaxLimit == Clause_38c1_TaxLimit(f) &&
    r.allowedGeneral == Clause_38c1_AllowedGeneral(f) &&
    r.tmt75Pct == Clause_38c2_Tmt75Pct(f) &&
    r.sectionBLimitFloor == Clause_38c2_LimitFloor(f) &&
    r.sectionBRawLimit == Clause_38c2_RawTaxLimit(f) &&
    r.sectionBTaxLimit == Clause_38c2_TaxLimit(f) &&
    r.allowedEz == Clause_38c2_AllowedEz(f) &&
    r.sectionCRawLimit == Clause_38c4_RawTaxLimit(f) &&
    r.allowedAandB == Clause_PartII_Line28_AllowedAandB(f) &&
    r.sectionCTaxLimit == Clause_38c4_TaxLimit(f) &&
    r.allowedSpecified == Clause_38c4_AllowedSpecified(f) &&
    r.allowedTotalGbc == Clause_PartII_Line38_AllowedTotal(f) &&
    r.netEpeAmount == Clause_PartIII_ColJ_NetEpe(f) &&
    r.totalUnusedBeforeEpe == Clause_39a_TotalUnusedBeforeEpe(f) &&
    r.carrybackEligible == Clause_39a1_CarrybackEligible(f, p) &&
    r.carryforwardOnlyUnused == Clause_39a1_CarryforwardOnlyUnused(f, p) &&
    r.unusedAfterEpe == Clause_39a_UnusedAfterEpe(f) &&
    r.partIvCarryforwardTo2026 == Clause_PartIV_ColI_CarryforwardTo2026(f) &&
    Clause_39a2_LedgerValid(f)
  }

  predicate ReturnObeys_IRC_038(f: Facts, r: ReturnSnapshot) {
    ReturnObeys_IRC_038_GeneralBusinessCredit(f, r, DEFAULT_POLICY)
  }

  // ============================================================================
  // 5. Runtime Checker with Proven Soundness
  // ============================================================================

  function CheckEq(
    clause: string,
    reason: string,
    expected: Dollars,
    actual: Dollars
  ): seq<ClauseViolation>
    ensures |CheckEq(clause, reason, expected, actual)| == 0 <==> expected == actual
  {
    if expected == actual then []
    else [ClauseViolation("IRC §§ 38, 39", clause, reason, expected, actual)]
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
    else [ClauseViolation("IRC §§ 38, 39", clause, reason, expected, actual)]
  }

  function Check_IRC_038_GeneralBusinessCredit(
    f: Facts,
    r: ReturnSnapshot,
    p: Policy
  ): seq<ClauseViolation>
    ensures |Check_IRC_038_GeneralBusinessCredit(f, r, p)| == 0 ==>
              ReturnObeys_IRC_038_GeneralBusinessCredit(f, r, p)
  {
    CheckCond(
      "IRC_038::ValidFacts",
      "Input tax, credit, carryover, payroll-election, or EPE amounts violate non-negativity/range preconditions",
      ValidFacts(f),
      1,
      if ValidFacts(f) then 1 else 0
    ) +
    CheckEq("38c1::Line11_NetIncomeTax", "Form 3800 line 11 net income tax mismatch", Clause_38c1_NetIncomeTax(f), r.netIncomeTax) +
    CheckEq("38c1::Line12_NetRegularTax", "Form 3800 line 12 net regular tax mismatch", Clause_38c1_NetRegularTax(f), r.netRegularTax) +
    CheckEq("38c1::Line13_Excess25Pct", "Form 3800 line 13 (25% of excess over threshold) mismatch", Clause_38c1_Excess25Pct(f), r.excess25Pct) +
    CheckEq("38c1::Line14_EffectiveTmt", "Form 3800 line 14 effective tentative minimum tax mismatch", Clause_38c1_EffectiveTmt(f), r.effectiveTmt) +
    CheckEq("38c1::Line15_LimitFloor", "Form 3800 line 15 max(line 13, line 14) mismatch", Clause_38c1_LimitFloor(f), r.sectionALimitFloor) +
    CheckEq("38c1::Line16_TaxLimit", "Form 3800 line 16 § 38(c)(1) tax limit mismatch", Clause_38c1_TaxLimit(f), r.sectionATaxLimit) +
    CheckEq("38c1::Line17_AllowedGeneral", "Form 3800 line 17 allowed general credit mismatch", Clause_38c1_AllowedGeneral(f), r.allowedGeneral) +
    CheckEq("38c2::Line18_Tmt75Pct", "Form 3800 line 18 (75% of TMT) mismatch", Clause_38c2_Tmt75Pct(f), r.tmt75Pct) +
    CheckEq("38c2::Line19_LimitFloor", "Form 3800 line 19 max(line 13, line 18) mismatch", Clause_38c2_LimitFloor(f), r.sectionBLimitFloor) +
    CheckEq("38c2::Line20_RawTaxLimit", "Form 3800 line 20 pos(line 11 - line 19) mismatch", Clause_38c2_RawTaxLimit(f), r.sectionBRawLimit) +
    CheckEq("38c2::Line21_TaxLimit", "Form 3800 line 21 pos(line 20 - line 17) mismatch", Clause_38c2_TaxLimit(f), r.sectionBTaxLimit) +
    CheckEq("38c2::Line26_AllowedEz", "Form 3800 line 26 allowed empowerment zone credit mismatch", Clause_38c2_AllowedEz(f), r.allowedEz) +
    CheckEq("38c4::Line27_RawTaxLimit", "Form 3800 line 27 pos(line 11 - line 13) mismatch", Clause_38c4_RawTaxLimit(f), r.sectionCRawLimit) +
    CheckEq("PartII::Line28_AllowedAandB", "Form 3800 line 28 sum of lines 17 and 26 mismatch", Clause_PartII_Line28_AllowedAandB(f), r.allowedAandB) +
    CheckEq("38c4::Line29_TaxLimit", "Form 3800 line 29 pos(line 27 - line 28) mismatch", Clause_38c4_TaxLimit(f), r.sectionCTaxLimit) +
    CheckEq("38c4::Line37_AllowedSpecified", "Form 3800 line 37 allowed specified credit mismatch", Clause_38c4_AllowedSpecified(f), r.allowedSpecified) +
    CheckEq("PartII::Line38_AllowedTotal", "Form 3800 line 38 total allowed GBC mismatch", Clause_PartII_Line38_AllowedTotal(f), r.allowedTotalGbc) +
    CheckEq("PartIII::ColJ_NetEpe", "Form 3800 Part III col (j) net EPE amount mismatch", Clause_PartIII_ColJ_NetEpe(f), r.netEpeAmount) +
    CheckEq("39a::TotalUnusedBeforeEpe", "Total unused GBC before EPE mismatch", Clause_39a_TotalUnusedBeforeEpe(f), r.totalUnusedBeforeEpe) +
    CheckEq("39a1::CarrybackEligible", "§ 39(a)(1) carryback-eligible unused credit mismatch", Clause_39a1_CarrybackEligible(f, p), r.carrybackEligible) +
    CheckEq("39a1::CarryforwardOnlyUnused", "Carryforward-only unused credit mismatch", Clause_39a1_CarryforwardOnlyUnused(f, p), r.carryforwardOnlyUnused) +
    CheckEq("39a::UnusedAfterEpe", "Unused credit after subtracting net EPE payment mismatch", Clause_39a_UnusedAfterEpe(f), r.unusedAfterEpe) +
    CheckEq("PartIV::ColI_CarryforwardTo2026", "Form 3800 Part IV col (i) carryforward to 2026 mismatch", Clause_PartIV_ColI_CarryforwardTo2026(f), r.partIvCarryforwardTo2026) +
    CheckCond(
      "39a2::CarryoverWindowLength",
      "Carryover ledger exceeds statutory § 39(a) total window length",
      |f.appliedByCarryoverYear| <= Clause_39a_TotalWindowYears(f.carryoverClass),
      Clause_39a_TotalWindowYears(f.carryoverClass),
      |f.appliedByCarryoverYear|
    ) +
    CheckEq(
      "39a2::CarryoverLedgerConservation",
      "§ 39(a)(2) carryover ledger sum + remaining unexpired must equal prior unused credit",
      f.unusedPriorYearAmount,
      SumSeq(f.appliedByCarryoverYear) + f.remainingUnexpiredAfterLedger
    )
  }

  function Check_IRC_038(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_IRC_038(f, r)| == 0 ==> ReturnObeys_IRC_038(f, r)
  {
    Check_IRC_038_GeneralBusinessCredit(f, r, DEFAULT_POLICY)
  }

  // ============================================================================
  // 6. Machine-Checked Z3 Theorems
  // ============================================================================

  // Helper lemma: RoundRatio(3 * t, 4) <= t for all t >= 0.
  lemma Lemma_ThreeFourthsLeWhole(t: Dollars)
    requires t >= 0
    ensures 0 <= RoundRatio(3 * t, 4) <= t
  {
    var num := 2 * (3 * t) + 4;
    assert num == 6 * t + 4;
    assert num / 8 <= t;
  }

  // 1. Uniqueness (zero loophole): a valid return snapshot is uniquely determined.
  lemma Lemma_Uniqueness(f: Facts, r1: ReturnSnapshot, r2: ReturnSnapshot, p: Policy)
    requires ReturnObeys_IRC_038_GeneralBusinessCredit(f, r1, p)
    requires ReturnObeys_IRC_038_GeneralBusinessCredit(f, r2, p)
    ensures r1 == r2
  {}

  // Divisibility identity: for k > 0, x / k is uniquely characterized by k * q + r == x, 0 <= r < k.
  lemma Lemma_DivModShiftPos(x: int, k: int)
    requires k > 0
    ensures (x + k) / k == x / k + 1
  {
    var q1 := x / k;
    var r1 := x % k;
    var q2 := (x + k) / k;
    var r2 := (x + k) % k;
    assert q1 * k + r1 == x;
    assert q2 * k + r2 == x + k;
    assert 0 <= r1 < k && 0 <= r2 < k;
    // (q2 - (q1 + 1)) * k == r1 - r2, with -k < r1 - r2 < k
    var dq := q2 - (q1 + 1);
    assert dq * k == r1 - r2;
    assert -k < dq * k < k;
    if dq >= 1 {
      assert (dq - 1) * k >= 0;
      assert dq * k >= k;
    } else if dq <= -1 {
      assert (-1 - dq) * k >= 0;
      assert dq * k <= -k;
    }
  }

  lemma Lemma_RoundRatioMulExact(m: int, d: int)
    requires d > 0
    ensures RoundRatio(m * d, d) == m
    decreases if m >= 0 then m else -m
  {
    var k := 2 * d;
    if m == 0 {
      assert 2 * (0 * d) + d == d;
      assert d / k == 0;
    } else if m > 0 {
      Lemma_RoundRatioMulExact(m - 1, d);
      var prev := 2 * ((m - 1) * d) + d;
      assert 2 * (m * d) + d == prev + k;
      Lemma_DivModShiftPos(prev, k);
    } else {
      Lemma_RoundRatioMulExact(m + 1, d);
      var cur := 2 * (m * d) + d;
      assert 2 * ((m + 1) * d) + d == cur + k;
      Lemma_DivModShiftPos(cur, k);
    }
  }

  // Pure integer helper for proportional half-up rounding split.
  lemma Lemma_ProportionalRoundingSplit(pe: int, a: int, b: int)
    requires 0 <= a && 0 <= b && a + b > 0 && 0 <= pe <= a + b
    ensures 0 <= RoundRatio(pe * a, a + b) <= a
    ensures 0 <= pe - RoundRatio(pe * a, a + b) <= b
  {
    var s := a + b;
    RoundRatioNonNeg(pe * a, s);

    // 1. RoundRatio(pe * a, s) <= a  because pe * a <= a * s
    assert pe * a <= a * s by {
      assert (s - pe) * a >= 0;
    }
    RoundRatioMonotone(pe * a, a * s, s);
    Lemma_RoundRatioMulExact(a, s);

    // 2. RoundRatio(pe * a, s) <= pe  because pe * a <= pe * s
    assert pe * a <= pe * s by {
      assert pe * b >= 0;
    }
    RoundRatioMonotone(pe * a, pe * s, s);
    Lemma_RoundRatioMulExact(pe, s);

    // 3. pe - RoundRatio(pe * a, s) <= b  <=>  RoundRatio(pe * a, s) >= pe - b
    //    follows from (pe - b) * s <= pe * a since pe <= s and b >= 0.
    assert (pe - b) * s <= pe * a by {
      assert pe * a - (pe - b) * s == b * (s - pe);
      assert b * (s - pe) >= 0;
    }
    RoundRatioMonotone((pe - b) * s, pe * a, s);
    Lemma_RoundRatioMulExact(pe - b, s);
  }

  // 2. Payroll tax credit proportional reduction bounds and exact conservation.
  lemma Lemma_PayrollReductionBoundsAndConservation(f: Facts)
    requires ValidFacts(f)
    ensures 0 <= Clause_PayrollElection_GenReduction(f) <= Clause_PartI_Line6_Raw(f)
    ensures 0 <= Clause_PayrollElection_SpecReduction(f) <= Clause_PartII_Line36_Raw(f)
    ensures Clause_PayrollElection_GenReduction(f) + Clause_PayrollElection_SpecReduction(f)
              == f.payrollTaxCreditElection
    ensures NetCurrentYearCredits(f) + TotalCarryforwards(f) + TotalCarrybacks(f)
              == Clause_38a_TotalAvailable(f)
  {
    var r6 := Clause_PartI_Line6_Raw(f);
    var r36 := Clause_PartII_Line36_Raw(f);
    var pe := f.payrollTaxCreditElection;
    assert r6 + Clause_PartII_Line25_EzTotal(f) + r36
             == RawCurrentYearCredits(f) + TotalCarryforwards(f) + TotalCarrybacks(f);
    if r6 + r36 == 0 {
      assert GenAndSpecCurrentYearCredits(f) == 0;
      assert pe == 0;
    } else {
      assert pe <= GenAndSpecCurrentYearCredits(f) <= r6 + r36;
      Lemma_ProportionalRoundingSplit(pe, r6, r36);
    }
  }

  // 3. Statutory bounds: 0 <= allowedGeneral <= allowedAandB <= allowedTotalGbc <= sectionCRawLimit <= netIncomeTax
  //    and allowedTotalGbc <= totalAvailable.
  lemma Lemma_AllowedGbcBounds(f: Facts)
    requires ValidFacts(f)
    ensures 0 <= Clause_38c1_AllowedGeneral(f)
    ensures Clause_38c1_AllowedGeneral(f) <= Clause_PartII_Line28_AllowedAandB(f)
    ensures Clause_PartII_Line28_AllowedAandB(f) <= Clause_PartII_Line38_AllowedTotal(f)
    ensures Clause_PartII_Line38_AllowedTotal(f) <= Clause_38c4_RawTaxLimit(f)
    ensures Clause_38c4_RawTaxLimit(f) <= Clause_38c1_NetIncomeTax(f)
    ensures Clause_PartII_Line38_AllowedTotal(f) <= Clause_38a_TotalAvailable(f)
  {
    var tmt := Clause_38c1_EffectiveTmt(f);
    assert tmt >= 0;
    Lemma_ThreeFourthsLeWhole(tmt);
    var excess25 := Clause_38c1_Excess25Pct(f);
    RoundRatioNonNeg(Pos(Clause_38c1_ExcessBase(f) - Clause_38c6A_Threshold(f)), 4);
    assert excess25 >= 0;
    var floorA := Clause_38c1_LimitFloor(f);
    var floorB := Clause_38c2_LimitFloor(f);
    assert excess25 <= floorB <= floorA;
    var limA := Clause_38c1_TaxLimit(f);
    var rawB := Clause_38c2_RawTaxLimit(f);
    var rawC := Clause_38c4_RawTaxLimit(f);
    var nit := Clause_38c1_NetIncomeTax(f);
    assert 0 <= limA <= rawB <= rawC <= nit;
    var genAllowed := Clause_38c1_AllowedGeneral(f);
    assert 0 <= genAllowed <= limA <= rawB;
    var ezAllowed := Clause_38c2_AllowedEz(f);
    assert 0 <= ezAllowed <= rawB - genAllowed;
    var abAllowed := Clause_PartII_Line28_AllowedAandB(f);
    assert abAllowed == genAllowed + ezAllowed <= rawB <= rawC;
    var specAllowed := Clause_38c4_AllowedSpecified(f);
    assert 0 <= specAllowed <= rawC - abAllowed;
    assert abAllowed + specAllowed <= rawC <= nit;
  }

  // 4. Credit conservation: allowed + unused == totalAvailable, FIFO split, and EPE payment exclusion.
  lemma Lemma_CreditConservation(f: Facts, p: Policy)
    requires ValidFacts(f)
    ensures Clause_PartII_Line38_AllowedTotal(f) + Clause_39a_TotalUnusedBeforeEpe(f)
              == Clause_38a_TotalAvailable(f)
    ensures Clause_39a_TotalUnusedBeforeEpe(f) >= 0
    ensures 0 <= Clause_39a1_CarrybackEligible(f, p) <= Clause_39a_TotalUnusedBeforeEpe(f)
    ensures Clause_39a1_CarrybackEligible(f, p) + Clause_39a1_CarryforwardOnlyUnused(f, p)
              == Clause_39a_TotalUnusedBeforeEpe(f)
    ensures Clause_FIFO_CarryforwardApplied(f)
              + Clause_FIFO_CurrentYearApplied(f)
              + Clause_FIFO_CarrybackApplied(f)
              == Clause_PartII_Line38_AllowedTotal(f)
    ensures Clause_FIFO_CarryforwardUnused(f)
              + Clause_FIFO_CurrentYearUnused(f)
              + Clause_FIFO_CarrybackUnused(f)
              == Clause_39a_TotalUnusedBeforeEpe(f)
    ensures 0 <= Clause_PartIII_ColJ_NetEpe(f) <= Clause_39a_TotalUnusedBeforeEpe(f)
    ensures Clause_PartII_Line38_AllowedTotal(f)
              + Clause_PartIII_ColJ_NetEpe(f)
              + Clause_39a_UnusedAfterEpe(f)
              == Clause_38a_TotalAvailable(f)
  {
    Lemma_PayrollReductionBoundsAndConservation(f);
    Lemma_AllowedGbcBounds(f);
    assert Clause_FIFO_CarryforwardApplied(f)
             + Clause_FIFO_CurrentYearApplied(f)
             + Clause_FIFO_CarrybackApplied(f)
             == Clause_PartII_Line38_AllowedTotal(f);
    assert Clause_FIFO_CurrentYearUnused(f) >= 0;
    assert Clause_FIFO_CarryforwardUnused(f) >= 0;
    assert Clause_FIFO_CarrybackUnused(f) >= 0;
    assert Clause_39a1_CarrybackEligible(f, p) >= 0;
    assert Clause_39a1_CarrybackEligible(f, p) <= Clause_39a_TotalUnusedBeforeEpe(f);
  }

  // 5. § 39(a) carryover window consistency (standard 1+20=21, oil/gas 5+20=25, § 6417 3+20=23).
  lemma Lemma_CarryoverWindowConsistency(cls: CreditCarryoverClass)
    ensures Clause_39a_CarrybackYears(cls) + Clause_39a_CarryforwardYears(cls)
              == Clause_39a_TotalWindowYears(cls)
    ensures Clause_39a_SubsequentYears(cls) == Clause_39a_TotalWindowYears(cls) - 1
  {}

  // 6. Key statutory exception: § 38(c)(4) specified credits bypass the TMT floor.
  lemma Lemma_SpecifiedCreditBypassesTmtFloor(f: Facts)
    requires ValidFacts(f)
    requires Clause_PartII_Line25_EzTotal(f) == 0
    requires Clause_38c1_EffectiveTmt(f) >= Clause_38c1_NetIncomeTax(f)
    requires Clause_38c1_NetIncomeTax(f) > Clause_38c1_Excess25Pct(f)
    requires Clause_PartII_Line36_Net(f) > 0
    ensures Clause_38c1_AllowedGeneral(f) == 0
    ensures Clause_38c2_AllowedEz(f) == 0
    ensures Clause_38c4_AllowedSpecified(f)
              == Min(Clause_PartII_Line36_Net(f), Clause_38c1_NetIncomeTax(f) - Clause_38c1_Excess25Pct(f))
    ensures Clause_38c4_AllowedSpecified(f) > 0
    ensures Clause_PartII_Line38_AllowedTotal(f) == Clause_38c4_AllowedSpecified(f)
  {
    var tmt := Clause_38c1_EffectiveTmt(f);
    Lemma_ThreeFourthsLeWhole(tmt);
  }

  // 13. § 39(a)(2) carryover-year ledger conservation and upper bound.
  lemma Lemma_LedgerConservation(f: Facts)
    requires Clause_39a2_LedgerValid(f)
    ensures SumSeq(f.appliedByCarryoverYear) >= 0
    ensures 0 <= f.remainingUnexpiredAfterLedger <= f.unusedPriorYearAmount
    ensures SumSeq(f.appliedByCarryoverYear) + f.remainingUnexpiredAfterLedger
              == f.unusedPriorYearAmount
  {
    SumSeqNonNeg(f.appliedByCarryoverYear);
  }

  // 7. Key statutory exception: § 38(c)(2) empowerment zone credit offsets 25% of TMT.
  lemma Lemma_EmpowermentZone25PctTmtOffset(f: Facts)
    requires ValidFacts(f)
    requires Clause_38c1_EffectiveTmt(f) == Clause_38c1_NetIncomeTax(f)
    requires Clause_38c1_NetIncomeTax(f) >= 3
    requires Clause_38c1_Excess25Pct(f) == 0
    requires Clause_PartII_Line25_EzTotal(f) > 0
    ensures Clause_38c1_AllowedGeneral(f) == 0
    ensures Clause_38c2_AllowedEz(f)
              == Min(Clause_PartII_Line25_EzTotal(f), Clause_38c1_NetIncomeTax(f) - RoundRatio(3 * Clause_38c1_NetIncomeTax(f), 4))
    ensures Clause_38c2_AllowedEz(f) > 0
  {
    var nit := Clause_38c1_NetIncomeTax(f);
    assert (2 * (3 * nit) + 4) / 8 < nit;
  }

  // 8. MFS § 38(c)(6)(A) threshold halving property.
  lemma Lemma_MfsThresholdHalf(f: Facts)
    ensures f.filingStatus == MFS && !f.mfsSpouseHasNoBusinessCredit ==> Clause_38c6A_Threshold(f) == 12500
    ensures f.filingStatus != MFS || f.mfsSpouseHasNoBusinessCredit ==> Clause_38c6A_Threshold(f) == 25000
  {}

  // 9. Monotonicity: increasing regularTaxBeforeCredits never decreases Section C raw tax limit.
  lemma Lemma_SectionCTaxLimitMonotoneInRegularTax(f1: Facts, f2: Facts)
    requires ValidFacts(f1) && ValidFacts(f2)
    requires f2 == f1.(regularTaxBeforeCredits := f2.regularTaxBeforeCredits)
    requires f1.regularTaxBeforeCredits <= f2.regularTaxBeforeCredits
    ensures Clause_38c4_RawTaxLimit(f1) <= Clause_38c4_RawTaxLimit(f2)
  {
    var nit1 := Clause_38c1_NetIncomeTax(f1);
    var nit2 := Clause_38c1_NetIncomeTax(f2);
    var b1 := Clause_38c1_ExcessBase(f1);
    var b2 := Clause_38c1_ExcessBase(f2);
    var thr := Clause_38c6A_Threshold(f1);
    var dNit := nit2 - nit1;
    var dBase := b2 - b1;
    assert 0 <= dBase <= dNit;
    var x1 := Pos(b1 - thr);
    var x2 := Pos(b2 - thr);
    assert 0 <= x2 - x1 <= dBase <= dNit;
    var e1 := RoundRatio(x1, 4);
    var e2 := RoundRatio(x2, 4);
    var n1 := 2 * x1 + 4;
    var n2 := 2 * x2 + 4;
    assert e1 * 8 + n1 % 8 == n1;
    assert e2 * 8 + n2 % 8 == n2;
    assert 0 <= n1 % 8 < 8 && 0 <= n2 % 8 < 8;
    assert (e2 - e1) * 8 < (n2 - n1) + 8 == 2 * (x2 - x1) + 8 <= 8 * (x2 - x1) + 8;
    assert e2 - e1 <= x2 - x1;
    assert nit1 - e1 <= nit2 - e2;
  }

  // 10. IRC § 38(c)(6)(E) corporate rule: TMT floor is $0 and 25% base uses net income tax.
  lemma Lemma_38c6E_CorporateSpecialRule(f: Facts)
    requires ValidFacts(f) && f.taxpayerKind == Corporation
    ensures Clause_38c1_EffectiveTmt(f) == 0
    ensures Clause_38c2_Tmt75Pct(f) == 0
    ensures Clause_38c1_ExcessBase(f) == Clause_38c1_NetIncomeTax(f)
    ensures Clause_38c1_LimitFloor(f) == Clause_38c1_Excess25Pct(f)
  {
    RoundRatioNonNeg(Pos(Clause_38c1_NetIncomeTax(f) - Clause_38c6A_Threshold(f)), 4);
  }

  // 11. Conflict `38-CARRYOVER-SCOPE` divergence & boundary lemmas.
  lemma Lemma_CarrybackBaseDiverges()
    ensures Clause_39a1_CarrybackEligibleByMode(9000, 10000, 6000, 5000, StatuteCurrentYearOnly) == 5000
    ensures Clause_39a1_CarrybackEligibleByMode(9000, 10000, 6000, 5000, InstructionAllUnused) == 9000
    ensures Clause_39a1_CarrybackEligibleByMode(9000, 10000, 6000, 5000, StatuteCurrentYearOnly) !=
              Clause_39a1_CarrybackEligibleByMode(9000, 10000, 6000, 5000, InstructionAllUnused)
  {}

  lemma Lemma_CarrybackBaseAgreesOutsideZone(f: Facts)
    requires ValidFacts(f)
    requires TotalCarryforwards(f) <= Clause_PartII_Line38_AllowedTotal(f)
    requires TotalCarrybacks(f) == 0
    ensures Clause_39a1_CarrybackEligibleByMode(
              Clause_39a_TotalUnusedBeforeEpe(f),
              TotalCarryforwards(f),
              Clause_PartII_Line38_AllowedTotal(f),
              NetCurrentYearCredits(f),
              StatuteCurrentYearOnly
            ) ==
            Clause_39a1_CarrybackEligibleByMode(
              Clause_39a_TotalUnusedBeforeEpe(f),
              TotalCarryforwards(f),
              Clause_PartII_Line38_AllowedTotal(f),
              NetCurrentYearCredits(f),
              InstructionAllUnused
            )
  {
    Lemma_PayrollReductionBoundsAndConservation(f);
    Lemma_AllowedGbcBounds(f);
  }

  // ============================================================================
  // 7. Statutory Subdivision Coverage & Citation Traceability
  // ============================================================================

  function ClauseCitations(): seq<TaxCore.ClauseCitation> {
    [
      ClauseCitation("Clause_PartI_Line6_Raw", [IrsSourceIds.CORPUS_irs_3800_face_2025__face_part_i__b01]),
      ClauseCitation("Clause_PartII_Line25_EzTotal", [IrsSourceIds.CORPUS_irs_3800_face_2025__face_part_ii_2__b01]),
      ClauseCitation("Clause_PartII_Line36_Raw", [IrsSourceIds.CORPUS_irs_3800_face_2025__face_part_ii_2__b02]),
      ClauseCitation("Clause_PayrollElection_GenReduction", [IrsSourceIds.CORPUS_irs_3800_inst_2025__carryback_and_carryforward_of__b03]),
      ClauseCitation("Clause_PayrollElection_SpecReduction", [IrsSourceIds.CORPUS_irs_3800_inst_2025__carryback_and_carryforward_of__b03]),
      ClauseCitation("Clause_PartI_Line6_Net", [IrsSourceIds.CORPUS_irs_3800_face_2025__face_part_i__b01]),
      ClauseCitation("Clause_PartII_Line36_Net", [IrsSourceIds.CORPUS_irs_3800_face_2025__face_part_ii_2__b02]),
      ClauseCitation("Clause_38a_TotalAvailable", [IrsSourceIds.USC_s38__a]),
      ClauseCitation("Clause_PartII_Line9_TotalTax", [IrsSourceIds.CORPUS_irs_3800_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_PartII_Line10c_PersonalCredits", [IrsSourceIds.CORPUS_irs_3800_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_38c1_NetIncomeTax", [IrsSourceIds.USC_s38__c_1, IrsSourceIds.CORPUS_irs_3800_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_38c1_NetRegularTax", [IrsSourceIds.USC_s38__c_1, IrsSourceIds.CORPUS_irs_3800_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_38c6A_Threshold", [IrsSourceIds.USC_s38__c_6_A]),
      ClauseCitation("Clause_38c1_ExcessBase", [IrsSourceIds.USC_s38__c_1, IrsSourceIds.USC_s38__c_6_E, IrsSourceIds.CORPUS_irs_3800_face_2025__face_part_ii__b02]),
      ClauseCitation("Clause_38c1_Excess25Pct", [IrsSourceIds.USC_s38__c_1, IrsSourceIds.USC_s38__c_6_E, IrsSourceIds.CORPUS_irs_3800_face_2025__face_part_ii__b02]),
      ClauseCitation("Clause_38c1_EffectiveTmt", [IrsSourceIds.USC_s38__c_1, IrsSourceIds.USC_s38__c_6_E, IrsSourceIds.CORPUS_irs_3800_face_2025__face_part_ii__b02]),
      ClauseCitation("Clause_38c1_LimitFloor", [IrsSourceIds.USC_s38__c_1, IrsSourceIds.CORPUS_irs_3800_face_2025__face_part_ii__b02]),
      ClauseCitation("Clause_38c1_TaxLimit", [IrsSourceIds.USC_s38__c_1, IrsSourceIds.USC_s38__c_6_E]),
      ClauseCitation("Clause_38c1_AllowedGeneral", [IrsSourceIds.USC_s38__c_1, IrsSourceIds.CORPUS_irs_3800_face_2025__face_part_ii__b02]),
      ClauseCitation("Clause_38c2_Tmt75Pct", [IrsSourceIds.USC_s38__c_2, IrsSourceIds.USC_s38__c_6_E, IrsSourceIds.CORPUS_irs_3800_face_2025__face_part_ii_2__b01]),
      ClauseCitation("Clause_38c2_LimitFloor", [IrsSourceIds.USC_s38__c_2, IrsSourceIds.CORPUS_irs_3800_face_2025__face_part_ii_2__b01]),
      ClauseCitation("Clause_38c2_RawTaxLimit", [IrsSourceIds.USC_s38__c_2, IrsSourceIds.CORPUS_irs_3800_face_2025__face_part_ii_2__b01]),
      ClauseCitation("Clause_38c2_TaxLimit", [IrsSourceIds.USC_s38__c_2, IrsSourceIds.CORPUS_irs_3800_face_2025__face_part_ii_2__b01]),
      ClauseCitation("Clause_38c2_AllowedEz", [IrsSourceIds.USC_s38__c_2, IrsSourceIds.CORPUS_irs_3800_face_2025__face_part_ii_2__b01]),
      ClauseCitation("Clause_38c4_RawTaxLimit", [IrsSourceIds.USC_s38__c_4_A, IrsSourceIds.USC_s38__c_6_E, IrsSourceIds.CORPUS_irs_3800_face_2025__face_part_ii_2__b01]),
      ClauseCitation("Clause_PartII_Line28_AllowedAandB", [IrsSourceIds.CORPUS_irs_3800_face_2025__face_part_ii_2__b01]),
      ClauseCitation("Clause_38c4_TaxLimit", [IrsSourceIds.USC_s38__c_4_A, IrsSourceIds.CORPUS_irs_3800_face_2025__face_part_ii_2__b01]),
      ClauseCitation("Clause_38c4_AllowedSpecified", [IrsSourceIds.USC_s38__c_4_A, IrsSourceIds.CORPUS_irs_3800_face_2025__face_part_ii_2__b02]),
      ClauseCitation("Clause_PartII_Line38_AllowedTotal", [IrsSourceIds.USC_s38__a, IrsSourceIds.CORPUS_irs_3800_face_2025__face_part_ii_2__b02]),
      ClauseCitation("Clause_FIFO_CarryforwardApplied", [IrsSourceIds.USC_s38__d, IrsSourceIds.CORPUS_irs_3800_inst_2025__credit_ordering_rule__b01]),
      ClauseCitation("Clause_FIFO_CurrentYearApplied", [IrsSourceIds.USC_s38__d, IrsSourceIds.CORPUS_irs_3800_inst_2025__credit_ordering_rule__b01]),
      ClauseCitation("Clause_FIFO_CarrybackApplied", [IrsSourceIds.USC_s38__d, IrsSourceIds.CORPUS_irs_3800_inst_2025__credit_ordering_rule__b01]),
      ClauseCitation("Clause_FIFO_CarryforwardUnused", [IrsSourceIds.USC_s38__d]),
      ClauseCitation("Clause_FIFO_CurrentYearUnused", [IrsSourceIds.USC_s38__d]),
      ClauseCitation("Clause_FIFO_CarrybackUnused", [IrsSourceIds.USC_s38__d]),
      ClauseCitation("Clause_PartIII_ColJ_NetEpe", [IrsSourceIds.CORPUS_irs_3800_inst_2025__part_iii__b01, IrsSourceIds.CORPUS_irs_3800_inst_2025__credit_ordering_rule__b01]),
      ClauseCitation("Clause_39a_TotalUnusedBeforeEpe", [IrsSourceIds.USC_s39__a_1, IrsSourceIds.CORPUS_irs_3800_inst_2025__carryback_and_carryforward_of__b01]),
      ClauseCitation("Clause_39a1_CarrybackEligibleByMode", [IrsSourceIds.USC_s39__a_1]),
      ClauseCitation("Clause_39a1_CarrybackEligible", [IrsSourceIds.USC_s39__a_1]),
      ClauseCitation("Clause_39a1_CarryforwardOnlyUnused", [IrsSourceIds.USC_s39__a_1]),
      ClauseCitation("Clause_39a_UnusedAfterEpe", [IrsSourceIds.USC_s39__a_1, IrsSourceIds.CORPUS_irs_3800_inst_2025__credit_ordering_rule__b01]),
      ClauseCitation("Clause_PartIV_ColI_CarryforwardTo2026", [IrsSourceIds.CORPUS_irs_3800_face_2025__face_part_iv__b01]),
      ClauseCitation("Clause_39a_CarrybackYears", [IrsSourceIds.USC_s39__a_1, IrsSourceIds.USC_s39__a_3, IrsSourceIds.USC_s39__a_4]),
      ClauseCitation("Clause_39a_CarryforwardYears", [IrsSourceIds.USC_s39__a_1, IrsSourceIds.USC_s39__a_3, IrsSourceIds.USC_s39__a_4]),
      ClauseCitation("Clause_39a_SubsequentYears", [IrsSourceIds.USC_s39__a_2, IrsSourceIds.USC_s39__a_3, IrsSourceIds.USC_s39__a_4]),
      ClauseCitation("Clause_39a_TotalWindowYears", [IrsSourceIds.USC_s39__a_2, IrsSourceIds.USC_s39__a_3, IrsSourceIds.USC_s39__a_4]),
      ClauseCitation("Clause_39a2_LedgerValid", [IrsSourceIds.USC_s39__a_2])
    ]
  }

  function Coverage(): TaxCore.ModuleCoverage {
    ModuleCoverage(
      "IRC_038_GeneralBusinessCredit",
      [IrsSourceIds.SEC_USC_s38, IrsSourceIds.SEC_USC_s39],
      ClauseCitations(),
      [
        OutOfScopeBlock(IrsSourceIds.USC_s38__b, "Component credit enumeration header; individual business credits are computed on their upstream forms before Form 3800."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__b_1, "Investment credit (§ 46 / Form 3468) is computed upstream and enters Form 3800 Part III."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__b_2, "Work opportunity credit (§ 51 / Form 5884) is computed upstream and enters Form 3800 Part III."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__b_3, "Alcohol fuels credit (§ 40 / Form 6478) is computed upstream and enters Form 3800 Part III."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__b_4, "Research credit (§ 41 / Form 6765) is computed upstream and enters Form 3800 Part III."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__b_5, "Low-income housing credit (§ 42 / Form 8586) is computed upstream and enters Form 3800 Part III."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__b_6, "Enhanced oil recovery credit (§ 43 / Form 8830) is computed upstream and enters Form 3800 Part III."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__b_7, "Disabled access credit (§ 44 / Form 8826) is computed upstream and enters Form 3800 Part III."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__b_8, "Renewable electricity production credit (§ 45 / Form 8835) is computed upstream and enters Form 3800."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__b_9, "Empowerment zone employment credit (§ 1396 / Form 8844) is computed upstream and enters Form 3800 line 22."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__b_10, "Indian employment credit (§ 45A / Form 8845) is computed upstream and enters Form 3800 Part III."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__b_11, "Employer social security tip credit (§ 45B / Form 8846) is computed upstream and enters Form 3800."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__b_12, "Orphan drug credit (§ 45C / Form 8820) is computed upstream and enters Form 3800 Part III."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__b_13, "New markets tax credit (§ 45D / Form 8874) is computed upstream and enters Form 3800 Part III."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__b_14, "Small employer pension startup credit (§ 45E / Form 8881) is computed upstream and enters Form 3800."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__b_15, "Employer-provided child care credit (§ 45F / Form 8882) is computed upstream and enters Form 3800."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__b_16, "Railroad track maintenance credit (§ 45G / Form 8900) is computed upstream and enters Form 3800."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__b_17, "Biodiesel fuels credit (§ 40A / Form 8864) is computed upstream and enters Form 3800 Part III."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__b_18, "Low sulfur diesel fuel credit (§ 45H / Form 8896) is computed upstream and enters Form 3800."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__b_19, "Marginal oil and gas well production credit (§ 45I / Form 8904) is computed upstream and enters Form 3800."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__b_20, "Distilled spirits credit (§ 5011 / Form 8906) is computed upstream and enters Form 3800 Part III."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__b_21, "Advanced nuclear power production credit (§ 45J) is computed upstream and enters Form 3800."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__b_22, "Nonconventional source production credit (§ 45K / Form 8907) is computed upstream and enters Form 3800."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__b_23, "New energy efficient home credit (§ 45L / Form 8908) is computed upstream and enters Form 3800."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__b_24, "Alternative motor vehicle credit (§ 30B / Form 8910) business portion is computed upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__b_25, "Alternative fuel refueling property credit (§ 30C / Form 8911) business portion is computed upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__b_26, "Mine rescue team training credit (§ 45N / Form 8923) is computed upstream and enters Form 3800."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__b_27, "Agricultural chemicals security credit (§ 45O) is computed upstream and enters Form 3800."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__b_28, "Differential wage payment credit (§ 45P / Form 8932) is computed upstream and enters Form 3800."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__b_29, "Carbon oxide sequestration credit (§ 45Q / Form 8933) is computed upstream and enters Form 3800."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__b_30, "Clean vehicle credit business portion (§ 30D / Form 8936) is computed upstream and enters Form 3800."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__b_31, "Small employer health insurance credit (§ 45R / Form 8941) is computed upstream and enters Form 3800."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__b_32, "Paid family and medical leave credit (§ 45S / Form 8994) is computed upstream and enters Form 3800."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__b_33, "Retirement auto-enrollment credit (§ 45T / Form 8881 Part II) is computed upstream and enters Form 3800."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__b_34, "Zero-emission nuclear power production credit (§ 45U / Form 7213) is computed upstream and enters Form 3800."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__b_35, "Sustainable aviation fuel credit (§ 40B / Form 8864) is computed upstream and enters Form 3800."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__b_36, "Clean hydrogen production credit (§ 45V / Form 7210) is computed upstream and enters Form 3800."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__b_37, "Commercial clean vehicle credit (§ 45W / Form 8936-A) is computed upstream and enters Form 3800."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__b_38, "Advanced manufacturing production credit (§ 45X / Form 7207) is computed upstream and enters Form 3800."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__b_39, "Clean electricity production credit (§ 45Y / Form 7211) is computed upstream and enters Form 3800."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__b_40, "Clean fuel production credit (§ 45Z / Form 7218) is computed upstream and enters Form 3800."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__b_41, "Military spouse retirement plan eligibility credit (§ 45AA / Form 8881 Part III) is computed upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__c_3, "Repealed statutory paragraph (Pub. L. 115-141) with no operative Tax Year 2025 rule."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__c_4_B, "Specified credit classification header; credits are classified upstream into Section C inputs."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__c_4_B_i, "Specified credit classification for § 40 alcohol fuels is applied upstream into specNonPassiveCurrent."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__c_4_B_ii, "Specified credit classification for eligible small business § 41 R&D credit is applied upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__c_4_B_iii, "Specified credit classification for post-2007 § 42 LIHTC buildings is applied upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__c_4_B_iv, "Specified credit classification for § 45 renewable electricity facilities is applied upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__c_4_B_v, "Specified credit classification for § 45 refined coal facilities is applied upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__c_4_B_vi, "Specified credit classification for § 45B employer social security tip credit is applied upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__c_4_B_vii, "Specified credit classification for § 45G railroad track maintenance credit is applied upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__c_4_B_viii, "Specified credit classification for § 45R small employer health insurance credit is applied upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__c_4_B_ix, "Specified credit classification for § 45S paid family leave credit is applied upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__c_4_B_x, "Specified credit classification for § 46 rehabilitation credit is applied upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__c_4_B_xi, "Specified credit classification for § 46 energy credit is applied upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__c_4_B_xii, "Specified credit classification for § 51 work opportunity credit is applied upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__c_5, "Eligible small business $50M gross receipts definition for § 38(c)(4)(B)(ii) is evaluated upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__c_6_B, "Controlled-group § 1563 apportionment of the $25,000 threshold applies to corporate groups outside individual scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__c_6_C, "Ratable-share $25,000 limit for mutual savings banks, RICs, and REITs is outside individual scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s38__c_6_D, "Estate/trust beneficiary-allocation proration of the $25,000 threshold is outside individual Form 3800 scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s39__b, "Prior-year carryback tax-capacity absorption ceiling applies on amended prior-year returns, not current-year Form 3800."),
        OutOfScopeBlock(IrsSourceIds.USC_s39__c, "Future-year carryforward tax-capacity absorption ceiling applies on subsequent-year returns."),
        OutOfScopeBlock(IrsSourceIds.USC_s39__d, "Historical transitional carryback bars for newly enacted credits before effective dates are pre-2025 transitional rules.")
      ]
    )
  }
}
