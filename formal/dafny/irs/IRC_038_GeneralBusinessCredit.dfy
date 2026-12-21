/*
 * Blind Pass-1 Dafny 4.11 Formalization:
 * IRC §§ 38, 39 — General Business Credit (Form 3800, TY 2025)
 *
 * Packet: formal/dafny/packets/IRC_038_GeneralBusinessCredit.md
 * Exact integer arithmetic only (no `real`, `assume`, `{:verify false}`, `expect`).
 *
 * Missing Packet Items (documented for upstream completeness):
 * - Verbatim IRC § 38(c)(6)(A) (MFS $12,500 threshold split & spouse-has-no-credit
 *   exception) is omitted from Part 1 of the packet; modeled via `FilingStatus`
 *   and `mfsSpouseHasNoBusinessCredit: bool`.
 * - Verbatim IRC § 38(c)(4) (specified credits), § 38(c)(5), § 38(c)(6)(E)
 *   (corporate CAMT base), § 39(b)/(c)/(d), and § 196 (expired credit deduction)
 *   are omitted from Part 1; Form 3800 face text (`face-part-ii-2::b01`, `b02`)
 *   supplies the TY 2025 Section B/C mechanics.
 * - Part 2 instructions truncate after `irs-3800-inst-2025::sec::line-7::b01`
 *   (line 8–38 instructions omitted).
 * - Whole-dollar half-up rounding via `TaxCore.RoundRatio(n, d)` follows
 *   § 6102 convention; packet does not separately specify rounding direction.
 */

include "../shared/TaxCore.dfy"

module IRC_038_GeneralBusinessCredit {
  import opened TaxCore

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

  datatype CorpExcessBaseMode =
    | CorpUseNetIncomeTax  // Form 3800 line 13: "(line 11 for corporations)"
    | CorpUseNetRegularTax // Literal § 38(c)(1)(B): "net regular tax liability"

  datatype CorpTmtMode =
    | CorpTmtZero          // Form 3800 line 14: "Corporations. Enter -0-."
    | CorpTmtInput         // Literal § 38(c)(1)(A): raw tentative minimum tax

  datatype CarrybackBaseMode =
    | StatuteCurrentYearOnly // § 39(a)(1): excess "attributable to the current year business credit"
    | InstructionAllUnused   // Form 3800 inst. summary: "carry the unused credit back"

  datatype Policy = Policy(
    corpExcessBase: CorpExcessBaseMode,
    corpTmt: CorpTmtMode,
    carrybackBase: CarrybackBaseMode
  )

  const ACTIVE_CORP_EXCESS_BASE_RULE: RuleChoice<CorpExcessBaseMode> := RuleChoice(
    "38-CORP-NRL-VS-NIT",
    CorpUseNetIncomeTax,
    CorpUseNetRegularTax,
    "irs-3800-face-2025::sec::face-part-ii::b02",
    "usc-26-2025::sec::s38::c-1",
    "Form 3800 line 13 directs corporations to compute 25% of excess over $25,000 using line 11 (net income tax, which includes CAMT on line 8). The packet excerpt of IRC § 38(c)(1)(B) states 'net regular tax liability' without including § 38(c)(6)(E). For TY 2025 corporate Form 3800 filing, line 11 is active; CPA review recommended if corporate CAMT > 0."
  )

  const ACTIVE_CORP_TMT_RULE: RuleChoice<CorpTmtMode> := RuleChoice(
    "38-AMT-ZERO-TMT-CORP",
    CorpTmtZero,
    CorpTmtInput,
    "irs-3800-face-2025::sec::face-part-ii::b02",
    "usc-26-2025::sec::s38::c-1",
    "Form 3800 line 14 explicitly instructs corporations to enter -0- for tentative minimum tax (post-TCJA corporations have no § 55 regular AMT TMT; CAMT is reported on line 8). IRC § 38(c)(1)(A) generically cites 'tentative minimum tax for the taxable year'."
  )

  const ACTIVE_CARRYBACK_BASE_RULE: RuleChoice<CarrybackBaseMode> := RuleChoice(
    "38-CARRYOVER-SCOPE",
    StatuteCurrentYearOnly,
    InstructionAllUnused,
    "usc-26-2025::sec::s39::a-1",
    "irs-3800-inst-2025::sec::carryback-and-carryforward-of::b01",
    "IRC § 39(a)(1) strictly limits carrybacks to unused excess 'to the extent attributable to the amount of the current year business credit' (prior carryforwards are used FIFO first and never carried back). The Form 3800 instruction prose loosely says 'carry the unused credit back to prior years'. Statute wins over imprecise instruction prose."
  )

  const DEFAULT_POLICY: Policy := Policy(
    corpExcessBase := ACTIVE_CORP_EXCESS_BASE_RULE.chosen,
    corpTmt := ACTIVE_CORP_TMT_RULE.chosen,
    carrybackBase := ACTIVE_CARRYBACK_BASE_RULE.chosen
  )

  function ConflictRecords(): seq<RuleConflictRecord> {
    [
      RuleConflictRecord(
        ACTIVE_CORP_EXCESS_BASE_RULE.id,
        "IRC_038_GeneralBusinessCredit",
        "partial_conflict",
        "CorpUseNetIncomeTax (Form 3800 line 11)",
        "CorpUseNetRegularTax (literal § 38(c)(1)(B))",
        ACTIVE_CORP_EXCESS_BASE_RULE.chosenSource,
        ACTIVE_CORP_EXCESS_BASE_RULE.rejectedSource,
        "taxpayerKind == Corporation && amt > 0",
        ACTIVE_CORP_EXCESS_BASE_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_CORP_TMT_RULE.id,
        "IRC_038_GeneralBusinessCredit",
        "partial_conflict",
        "CorpTmtZero (Form 3800 line 14 = 0)",
        "CorpTmtInput (literal § 38(c)(1)(A))",
        ACTIVE_CORP_TMT_RULE.chosenSource,
        ACTIVE_CORP_TMT_RULE.rejectedSource,
        "taxpayerKind == Corporation && tentativeMinimumTax > 0",
        ACTIVE_CORP_TMT_RULE.reason
      ),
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

  // § 38(c)(6)(A) (omitted from packet verbatim text; MFS splits $25,000 to $12,500)
  function Clause_38c6A_Threshold(f: Facts): Dollars {
    if f.filingStatus == MFS && !f.mfsSpouseHasNoBusinessCredit then 12500 else 25000
  }

  // Conflict #1: `38-CORP-NRL-VS-NIT` (`face-part-ii::b02` vs `s38::c-1`)
  function Clause_38c1_ExcessBase(f: Facts, mode: CorpExcessBaseMode): Dollars {
    if f.taxpayerKind == Corporation && mode == CorpUseNetIncomeTax
    then Clause_38c1_NetIncomeTax(f)
    else Clause_38c1_NetRegularTax(f)
  }

  // `usc-26-2025::sec::s38::c-1` & `irs-3800-face-2025::sec::face-part-ii::b02` (line 13)
  function Clause_38c1_Excess25Pct(f: Facts, mode: CorpExcessBaseMode): Dollars {
    RoundRatio(Pos(Clause_38c1_ExcessBase(f, mode) - Clause_38c6A_Threshold(f)), 4)
  }

  // Conflict #2: `38-AMT-ZERO-TMT-CORP` (`face-part-ii::b02` vs `s38::c-1`)
  function Clause_38c1_EffectiveTmt(f: Facts, mode: CorpTmtMode): Dollars {
    if f.taxpayerKind == Corporation && mode == CorpTmtZero
    then 0
    else f.tentativeMinimumTax
  }

  // `irs-3800-face-2025::sec::face-part-ii::b02` (line 15)
  function Clause_38c1_LimitFloor(f: Facts, p: Policy): Dollars {
    Max(Clause_38c1_Excess25Pct(f, p.corpExcessBase), Clause_38c1_EffectiveTmt(f, p.corpTmt))
  }

  // `usc-26-2025::sec::s38::c-1` & `irs-3800-face-2025::sec::face-part-ii::b02` (line 16)
  function Clause_38c1_TaxLimit(f: Facts, p: Policy): Dollars {
    Pos(Clause_38c1_NetIncomeTax(f) - Clause_38c1_LimitFloor(f, p))
  }

  // `irs-3800-face-2025::sec::face-part-ii::b02` (line 17)
  function Clause_38c1_AllowedGeneral(f: Facts, p: Policy): Dollars {
    Min(Clause_PartI_Line6_Net(f), Clause_38c1_TaxLimit(f, p))
  }

  // --- Form 3800 Part II Section B — § 38(c)(2) Empowerment Zone Credit ---

  // `usc-26-2025::sec::s38::c-2` & `irs-3800-face-2025::sec::face-part-ii-2::b01` (line 18)
  function Clause_38c2_Tmt75Pct(f: Facts, p: Policy): Dollars {
    RoundRatio(3 * Clause_38c1_EffectiveTmt(f, p.corpTmt), 4)
  }

  // `irs-3800-face-2025::sec::face-part-ii-2::b01` (line 19)
  function Clause_38c2_LimitFloor(f: Facts, p: Policy): Dollars {
    Max(Clause_38c1_Excess25Pct(f, p.corpExcessBase), Clause_38c2_Tmt75Pct(f, p))
  }

  // `irs-3800-face-2025::sec::face-part-ii-2::b01` (line 20)
  function Clause_38c2_RawTaxLimit(f: Facts, p: Policy): Dollars {
    Pos(Clause_38c1_NetIncomeTax(f) - Clause_38c2_LimitFloor(f, p))
  }

  // `usc-26-2025::sec::s38::c-2` & `irs-3800-face-2025::sec::face-part-ii-2::b01` (line 21)
  function Clause_38c2_TaxLimit(f: Facts, p: Policy): Dollars {
    Pos(Clause_38c2_RawTaxLimit(f, p) - Clause_38c1_AllowedGeneral(f, p))
  }

  // `irs-3800-face-2025::sec::face-part-ii-2::b01` (line 26)
  function Clause_38c2_AllowedEz(f: Facts, p: Policy): Dollars {
    Min(Clause_PartII_Line25_EzTotal(f), Clause_38c2_TaxLimit(f, p))
  }

  // --- Form 3800 Part II Section C — § 38(c)(4) Specified Credits ---

  // `irs-3800-face-2025::sec::face-part-ii-2::b01` (line 27 — no TMT floor)
  function Clause_38c4_RawTaxLimit(f: Facts, p: Policy): Dollars {
    Pos(Clause_38c1_NetIncomeTax(f) - Clause_38c1_Excess25Pct(f, p.corpExcessBase))
  }

  // `irs-3800-face-2025::sec::face-part-ii-2::b01` (line 28)
  function Clause_PartII_Line28_AllowedAandB(f: Facts, p: Policy): Dollars {
    Clause_38c1_AllowedGeneral(f, p) + Clause_38c2_AllowedEz(f, p)
  }

  // `irs-3800-face-2025::sec::face-part-ii-2::b01` (line 29)
  function Clause_38c4_TaxLimit(f: Facts, p: Policy): Dollars {
    Pos(Clause_38c4_RawTaxLimit(f, p) - Clause_PartII_Line28_AllowedAandB(f, p))
  }

  // `irs-3800-face-2025::sec::face-part-ii-2::b02` (line 37)
  function Clause_38c4_AllowedSpecified(f: Facts, p: Policy): Dollars {
    Min(Clause_PartII_Line36_Net(f), Clause_38c4_TaxLimit(f, p))
  }

  // --- Form 3800 Part II Section D — Total Allowed Credit ---

  // `irs-3800-face-2025::sec::face-part-ii-2::b02` (line 38)
  function Clause_PartII_Line38_AllowedTotal(f: Facts, p: Policy): Dollars {
    Clause_PartII_Line28_AllowedAandB(f, p) + Clause_38c4_AllowedSpecified(f, p)
  }

  // --- FIFO Ordering, § 6417 EPE, & § 39 Carryback / Carryforward ---

  // `irs-3800-inst-2025::sec::credit-ordering-rule::b01` — FIFO: CF -> CY -> CB
  function Clause_FIFO_CarryforwardApplied(f: Facts, p: Policy): Dollars {
    Min(TotalCarryforwards(f), Clause_PartII_Line38_AllowedTotal(f, p))
  }

  function Clause_FIFO_CurrentYearApplied(f: Facts, p: Policy): Dollars {
    Min(
      NetCurrentYearCredits(f),
      Pos(Clause_PartII_Line38_AllowedTotal(f, p) - Clause_FIFO_CarryforwardApplied(f, p))
    )
  }

  function Clause_FIFO_CarrybackApplied(f: Facts, p: Policy): Dollars {
    Min(
      TotalCarrybacks(f),
      Pos(
        Clause_PartII_Line38_AllowedTotal(f, p)
        - Clause_FIFO_CarryforwardApplied(f, p)
        - Clause_FIFO_CurrentYearApplied(f, p)
      )
    )
  }

  function Clause_FIFO_CarryforwardUnused(f: Facts, p: Policy): Dollars {
    TotalCarryforwards(f) - Clause_FIFO_CarryforwardApplied(f, p)
  }

  function Clause_FIFO_CurrentYearUnused(f: Facts, p: Policy): Dollars {
    NetCurrentYearCredits(f) - Clause_FIFO_CurrentYearApplied(f, p)
  }

  function Clause_FIFO_CarrybackUnused(f: Facts, p: Policy): Dollars {
    TotalCarrybacks(f) - Clause_FIFO_CarrybackApplied(f, p)
  }

  // `irs-3800-inst-2025::sec::part-iii::b01` (column (j)) & `credit-ordering-rule::b01`
  function Clause_PartIII_ColJ_NetEpe(f: Facts, p: Policy): Dollars {
    Min(f.grossEpeEligible, Pos(Clause_FIFO_CurrentYearUnused(f, p)))
  }

  // `irs-3800-inst-2025::sec::carryback-and-carryforward-of::b01`
  function Clause_39a_TotalUnusedBeforeEpe(f: Facts, p: Policy): Dollars {
    Clause_38a_TotalAvailable(f) - Clause_PartII_Line38_AllowedTotal(f, p)
  }

  // Conflict #3: `38-CARRYOVER-SCOPE` (`s39::a-1` vs `carryback-and-carryforward-of::b01`)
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
      Clause_39a_TotalUnusedBeforeEpe(f, p),
      TotalCarryforwards(f),
      Clause_PartII_Line38_AllowedTotal(f, p),
      NetCurrentYearCredits(f),
      p.carrybackBase
    )
  }

  function Clause_39a1_CarryforwardOnlyUnused(f: Facts, p: Policy): Dollars {
    Clause_39a_TotalUnusedBeforeEpe(f, p) - Clause_39a1_CarrybackEligible(f, p)
  }

  // `irs-3800-inst-2025::sec::credit-ordering-rule::b01` — EPE excluded from carryover pool
  function Clause_39a_UnusedAfterEpe(f: Facts, p: Policy): Dollars {
    Clause_39a_TotalUnusedBeforeEpe(f, p) - Clause_PartIII_ColJ_NetEpe(f, p)
  }

  // `irs-3800-face-2025::sec::face-part-iv::b01` (column (i) = (e)+(f) - ((g)+(h)))
  function Clause_PartIV_ColI_CarryforwardTo2026(f: Facts, p: Policy): Dollars {
    var applied := Clause_FIFO_CarryforwardApplied(f, p) + Clause_FIFO_CarrybackApplied(f, p);
    Pos(TotalCarryovers(f) - (applied + f.partIvRecapturedOrAdjusted))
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

  function Clause_39a_TotalWindowYears(cls: CreditCarryoverClass): int {
    match cls {
      case StandardGbc => 21          // `usc-26-2025::sec::s39::a-2`
      case MarginalOilGas => 25       // `usc-26-2025::sec::s39::a-3`
      case ApplicableCredit6417 => 23 // `usc-26-2025::sec::s39::a-4`
    }
  }

  function Clause_39a_SubsequentYears(cls: CreditCarryoverClass): int {
    match cls {
      case StandardGbc => 20          // `usc-26-2025::sec::s39::a-2`
      case MarginalOilGas => 24       // `usc-26-2025::sec::s39::a-3`
      case ApplicableCredit6417 => 22 // `usc-26-2025::sec::s39::a-4`
    }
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
    r.excess25Pct == Clause_38c1_Excess25Pct(f, p.corpExcessBase) &&
    r.effectiveTmt == Clause_38c1_EffectiveTmt(f, p.corpTmt) &&
    r.sectionALimitFloor == Clause_38c1_LimitFloor(f, p) &&
    r.sectionATaxLimit == Clause_38c1_TaxLimit(f, p) &&
    r.allowedGeneral == Clause_38c1_AllowedGeneral(f, p) &&
    r.tmt75Pct == Clause_38c2_Tmt75Pct(f, p) &&
    r.sectionBLimitFloor == Clause_38c2_LimitFloor(f, p) &&
    r.sectionBRawLimit == Clause_38c2_RawTaxLimit(f, p) &&
    r.sectionBTaxLimit == Clause_38c2_TaxLimit(f, p) &&
    r.allowedEz == Clause_38c2_AllowedEz(f, p) &&
    r.sectionCRawLimit == Clause_38c4_RawTaxLimit(f, p) &&
    r.allowedAandB == Clause_PartII_Line28_AllowedAandB(f, p) &&
    r.sectionCTaxLimit == Clause_38c4_TaxLimit(f, p) &&
    r.allowedSpecified == Clause_38c4_AllowedSpecified(f, p) &&
    r.allowedTotalGbc == Clause_PartII_Line38_AllowedTotal(f, p) &&
    r.netEpeAmount == Clause_PartIII_ColJ_NetEpe(f, p) &&
    r.totalUnusedBeforeEpe == Clause_39a_TotalUnusedBeforeEpe(f, p) &&
    r.carrybackEligible == Clause_39a1_CarrybackEligible(f, p) &&
    r.carryforwardOnlyUnused == Clause_39a1_CarryforwardOnlyUnused(f, p) &&
    r.unusedAfterEpe == Clause_39a_UnusedAfterEpe(f, p) &&
    r.partIvCarryforwardTo2026 == Clause_PartIV_ColI_CarryforwardTo2026(f, p) &&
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
    CheckEq("38c1::Line13_Excess25Pct", "Form 3800 line 13 (25% of excess over threshold) mismatch", Clause_38c1_Excess25Pct(f, p.corpExcessBase), r.excess25Pct) +
    CheckEq("38c1::Line14_EffectiveTmt", "Form 3800 line 14 effective tentative minimum tax mismatch", Clause_38c1_EffectiveTmt(f, p.corpTmt), r.effectiveTmt) +
    CheckEq("38c1::Line15_LimitFloor", "Form 3800 line 15 max(line 13, line 14) mismatch", Clause_38c1_LimitFloor(f, p), r.sectionALimitFloor) +
    CheckEq("38c1::Line16_TaxLimit", "Form 3800 line 16 § 38(c)(1) tax limit mismatch", Clause_38c1_TaxLimit(f, p), r.sectionATaxLimit) +
    CheckEq("38c1::Line17_AllowedGeneral", "Form 3800 line 17 allowed general credit mismatch", Clause_38c1_AllowedGeneral(f, p), r.allowedGeneral) +
    CheckEq("38c2::Line18_Tmt75Pct", "Form 3800 line 18 (75% of TMT) mismatch", Clause_38c2_Tmt75Pct(f, p), r.tmt75Pct) +
    CheckEq("38c2::Line19_LimitFloor", "Form 3800 line 19 max(line 13, line 18) mismatch", Clause_38c2_LimitFloor(f, p), r.sectionBLimitFloor) +
    CheckEq("38c2::Line20_RawTaxLimit", "Form 3800 line 20 pos(line 11 - line 19) mismatch", Clause_38c2_RawTaxLimit(f, p), r.sectionBRawLimit) +
    CheckEq("38c2::Line21_TaxLimit", "Form 3800 line 21 pos(line 20 - line 17) mismatch", Clause_38c2_TaxLimit(f, p), r.sectionBTaxLimit) +
    CheckEq("38c2::Line26_AllowedEz", "Form 3800 line 26 allowed empowerment zone credit mismatch", Clause_38c2_AllowedEz(f, p), r.allowedEz) +
    CheckEq("38c4::Line27_RawTaxLimit", "Form 3800 line 27 pos(line 11 - line 13) mismatch", Clause_38c4_RawTaxLimit(f, p), r.sectionCRawLimit) +
    CheckEq("PartII::Line28_AllowedAandB", "Form 3800 line 28 sum of lines 17 and 26 mismatch", Clause_PartII_Line28_AllowedAandB(f, p), r.allowedAandB) +
    CheckEq("38c4::Line29_TaxLimit", "Form 3800 line 29 pos(line 27 - line 28) mismatch", Clause_38c4_TaxLimit(f, p), r.sectionCTaxLimit) +
    CheckEq("38c4::Line37_AllowedSpecified", "Form 3800 line 37 allowed specified credit mismatch", Clause_38c4_AllowedSpecified(f, p), r.allowedSpecified) +
    CheckEq("PartII::Line38_AllowedTotal", "Form 3800 line 38 total allowed GBC mismatch", Clause_PartII_Line38_AllowedTotal(f, p), r.allowedTotalGbc) +
    CheckEq("PartIII::ColJ_NetEpe", "Form 3800 Part III col (j) net EPE amount mismatch", Clause_PartIII_ColJ_NetEpe(f, p), r.netEpeAmount) +
    CheckEq("39a::TotalUnusedBeforeEpe", "Total unused GBC before EPE mismatch", Clause_39a_TotalUnusedBeforeEpe(f, p), r.totalUnusedBeforeEpe) +
    CheckEq("39a1::CarrybackEligible", "§ 39(a)(1) carryback-eligible unused credit mismatch", Clause_39a1_CarrybackEligible(f, p), r.carrybackEligible) +
    CheckEq("39a1::CarryforwardOnlyUnused", "Carryforward-only unused credit mismatch", Clause_39a1_CarryforwardOnlyUnused(f, p), r.carryforwardOnlyUnused) +
    CheckEq("39a::UnusedAfterEpe", "Unused credit after subtracting net EPE payment mismatch", Clause_39a_UnusedAfterEpe(f, p), r.unusedAfterEpe) +
    CheckEq("PartIV::ColI_CarryforwardTo2026", "Form 3800 Part IV col (i) carryforward to 2026 mismatch", Clause_PartIV_ColI_CarryforwardTo2026(f, p), r.partIvCarryforwardTo2026) +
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
  lemma Lemma_AllowedGbcBounds(f: Facts, p: Policy)
    requires ValidFacts(f)
    ensures 0 <= Clause_38c1_AllowedGeneral(f, p)
    ensures Clause_38c1_AllowedGeneral(f, p) <= Clause_PartII_Line28_AllowedAandB(f, p)
    ensures Clause_PartII_Line28_AllowedAandB(f, p) <= Clause_PartII_Line38_AllowedTotal(f, p)
    ensures Clause_PartII_Line38_AllowedTotal(f, p) <= Clause_38c4_RawTaxLimit(f, p)
    ensures Clause_38c4_RawTaxLimit(f, p) <= Clause_38c1_NetIncomeTax(f)
    ensures Clause_PartII_Line38_AllowedTotal(f, p) <= Clause_38a_TotalAvailable(f)
  {
    var tmt := Clause_38c1_EffectiveTmt(f, p.corpTmt);
    assert tmt >= 0;
    Lemma_ThreeFourthsLeWhole(tmt);
    var excess25 := Clause_38c1_Excess25Pct(f, p.corpExcessBase);
    RoundRatioNonNeg(Pos(Clause_38c1_ExcessBase(f, p.corpExcessBase) - Clause_38c6A_Threshold(f)), 4);
    assert excess25 >= 0;
    var floorA := Clause_38c1_LimitFloor(f, p);
    var floorB := Clause_38c2_LimitFloor(f, p);
    assert excess25 <= floorB <= floorA;
    var limA := Clause_38c1_TaxLimit(f, p);
    var rawB := Clause_38c2_RawTaxLimit(f, p);
    var rawC := Clause_38c4_RawTaxLimit(f, p);
    var nit := Clause_38c1_NetIncomeTax(f);
    assert 0 <= limA <= rawB <= rawC <= nit;
    var genAllowed := Clause_38c1_AllowedGeneral(f, p);
    assert 0 <= genAllowed <= limA <= rawB;
    var ezAllowed := Clause_38c2_AllowedEz(f, p);
    assert 0 <= ezAllowed <= rawB - genAllowed;
    var abAllowed := Clause_PartII_Line28_AllowedAandB(f, p);
    assert abAllowed == genAllowed + ezAllowed <= rawB <= rawC;
    var specAllowed := Clause_38c4_AllowedSpecified(f, p);
    assert 0 <= specAllowed <= rawC - abAllowed;
    assert abAllowed + specAllowed <= rawC <= nit;
  }

  // 4. Credit conservation: allowed + unused == totalAvailable, FIFO split, and EPE payment exclusion.
  lemma Lemma_CreditConservation(f: Facts, p: Policy)
    requires ValidFacts(f)
    ensures Clause_PartII_Line38_AllowedTotal(f, p) + Clause_39a_TotalUnusedBeforeEpe(f, p)
              == Clause_38a_TotalAvailable(f)
    ensures Clause_39a_TotalUnusedBeforeEpe(f, p) >= 0
    ensures 0 <= Clause_39a1_CarrybackEligible(f, p) <= Clause_39a_TotalUnusedBeforeEpe(f, p)
    ensures Clause_39a1_CarrybackEligible(f, p) + Clause_39a1_CarryforwardOnlyUnused(f, p)
              == Clause_39a_TotalUnusedBeforeEpe(f, p)
    ensures Clause_FIFO_CarryforwardApplied(f, p)
              + Clause_FIFO_CurrentYearApplied(f, p)
              + Clause_FIFO_CarrybackApplied(f, p)
              == Clause_PartII_Line38_AllowedTotal(f, p)
    ensures Clause_FIFO_CarryforwardUnused(f, p)
              + Clause_FIFO_CurrentYearUnused(f, p)
              + Clause_FIFO_CarrybackUnused(f, p)
              == Clause_39a_TotalUnusedBeforeEpe(f, p)
    ensures 0 <= Clause_PartIII_ColJ_NetEpe(f, p) <= Clause_39a_TotalUnusedBeforeEpe(f, p)
    ensures Clause_PartII_Line38_AllowedTotal(f, p)
              + Clause_PartIII_ColJ_NetEpe(f, p)
              + Clause_39a_UnusedAfterEpe(f, p)
              == Clause_38a_TotalAvailable(f)
  {
    Lemma_PayrollReductionBoundsAndConservation(f);
    Lemma_AllowedGbcBounds(f, p);
    assert Clause_FIFO_CarryforwardApplied(f, p)
             + Clause_FIFO_CurrentYearApplied(f, p)
             + Clause_FIFO_CarrybackApplied(f, p)
             == Clause_PartII_Line38_AllowedTotal(f, p);
    assert Clause_FIFO_CurrentYearUnused(f, p) >= 0;
    assert Clause_FIFO_CarryforwardUnused(f, p) >= 0;
    assert Clause_FIFO_CarrybackUnused(f, p) >= 0;
    assert Clause_39a1_CarrybackEligible(f, p) >= 0;
    assert Clause_39a1_CarrybackEligible(f, p) <= Clause_39a_TotalUnusedBeforeEpe(f, p);
  }

  // 5. § 39(a) carryover window consistency (standard 1+20=21, oil/gas 5+20=25, § 6417 3+20=23).
  lemma Lemma_CarryoverWindowConsistency(cls: CreditCarryoverClass)
    ensures Clause_39a_CarrybackYears(cls) + Clause_39a_CarryforwardYears(cls)
              == Clause_39a_TotalWindowYears(cls)
    ensures Clause_39a_SubsequentYears(cls) == Clause_39a_TotalWindowYears(cls) - 1
  {}

  // 6. Key statutory exception: § 38(c)(4) specified credits bypass the TMT floor.
  lemma Lemma_SpecifiedCreditBypassesTmtFloor(f: Facts, p: Policy)
    requires ValidFacts(f)
    requires Clause_PartII_Line25_EzTotal(f) == 0
    requires Clause_38c1_EffectiveTmt(f, p.corpTmt) >= Clause_38c1_NetIncomeTax(f)
    requires Clause_38c1_NetIncomeTax(f) > Clause_38c1_Excess25Pct(f, p.corpExcessBase)
    requires Clause_PartII_Line36_Net(f) > 0
    ensures Clause_38c1_AllowedGeneral(f, p) == 0
    ensures Clause_38c2_AllowedEz(f, p) == 0
    ensures Clause_38c4_AllowedSpecified(f, p)
              == Min(Clause_PartII_Line36_Net(f), Clause_38c1_NetIncomeTax(f) - Clause_38c1_Excess25Pct(f, p.corpExcessBase))
    ensures Clause_38c4_AllowedSpecified(f, p) > 0
    ensures Clause_PartII_Line38_AllowedTotal(f, p) == Clause_38c4_AllowedSpecified(f, p)
  {
    var tmt := Clause_38c1_EffectiveTmt(f, p.corpTmt);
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
  // Note: under IRS half-up whole-dollar rounding (`RoundRatio`), 75% of $1 is $1 and
  // 75% of $2 is $2, so strict positivity begins at netIncomeTax >= $3 ($2.25 -> $2).
  lemma Lemma_EmpowermentZone25PctTmtOffset(f: Facts, p: Policy)
    requires ValidFacts(f)
    requires Clause_38c1_EffectiveTmt(f, p.corpTmt) == Clause_38c1_NetIncomeTax(f)
    requires Clause_38c1_NetIncomeTax(f) >= 3
    requires Clause_38c1_Excess25Pct(f, p.corpExcessBase) == 0
    requires Clause_PartII_Line25_EzTotal(f) > 0
    ensures Clause_38c1_AllowedGeneral(f, p) == 0
    ensures Clause_38c2_AllowedEz(f, p)
              == Min(Clause_PartII_Line25_EzTotal(f), Clause_38c1_NetIncomeTax(f) - RoundRatio(3 * Clause_38c1_NetIncomeTax(f), 4))
    ensures Clause_38c2_AllowedEz(f, p) > 0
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
  lemma Lemma_SectionCTaxLimitMonotoneInRegularTax(f1: Facts, f2: Facts, p: Policy)
    requires ValidFacts(f1) && ValidFacts(f2)
    requires f2 == f1.(regularTaxBeforeCredits := f2.regularTaxBeforeCredits)
    requires f1.regularTaxBeforeCredits <= f2.regularTaxBeforeCredits
    ensures Clause_38c4_RawTaxLimit(f1, p) <= Clause_38c4_RawTaxLimit(f2, p)
  {
    var nit1 := Clause_38c1_NetIncomeTax(f1);
    var nit2 := Clause_38c1_NetIncomeTax(f2);
    var b1 := Clause_38c1_ExcessBase(f1, p.corpExcessBase);
    var b2 := Clause_38c1_ExcessBase(f2, p.corpExcessBase);
    var thr := Clause_38c6A_Threshold(f1);
    var dNit := nit2 - nit1;
    var dBase := b2 - b1;
    assert 0 <= dBase <= dNit;
    var x1 := Pos(b1 - thr);
    var x2 := Pos(b2 - thr);
    assert 0 <= x2 - x1 <= dBase <= dNit;
    var e1 := RoundRatio(x1, 4);
    var e2 := RoundRatio(x2, 4);
    // e2 - e1 <= x2 - x1 <= dNit
    var n1 := 2 * x1 + 4;
    var n2 := 2 * x2 + 4;
    assert e1 * 8 + n1 % 8 == n1;
    assert e2 * 8 + n2 % 8 == n2;
    assert 0 <= n1 % 8 < 8 && 0 <= n2 % 8 < 8;
    assert (e2 - e1) * 8 < (n2 - n1) + 8 == 2 * (x2 - x1) + 8 <= 8 * (x2 - x1) + 8;
    assert e2 - e1 <= x2 - x1;
    assert nit1 - e1 <= nit2 - e2;
  }

  // 10. Conflict #1 (`38-CORP-NRL-VS-NIT`) divergence & boundary lemmas.
  lemma Lemma_CorpExcessBaseDiverges()
    ensures exists f: Facts ::
      ValidFacts(f) &&
      f.taxpayerKind == Corporation &&
      Clause_38c1_Excess25Pct(f, CorpUseNetIncomeTax) !=
        Clause_38c1_Excess25Pct(f, CorpUseNetRegularTax)
  {
    var f := Facts(
      taxpayerKind := Corporation,
      filingStatus := Single,
      mfsSpouseHasNoBusinessCredit := false,
      regularTaxBeforeCredits := 100000,
      amt := 40000,
      foreignTaxCredit := 0,
      otherNonrefundableCredits := 0,
      tentativeMinimumTax := 0,
      genNonPassiveCurrent := 0,
      genPassiveAllowed := 0,
      genCarryforwards := 0,
      genCarrybacks := 0,
      ezNonPassiveAndCarryover := 0,
      ezPassiveAllowed := 0,
      ezCarryforwardsIncluded := 0,
      ezCarrybacksIncluded := 0,
      specNonPassiveCurrent := 0,
      specPassiveAllowed := 0,
      specCarryforwards := 0,
      specCarrybacks := 0,
      payrollTaxCreditElection := 0,
      grossEpeEligible := 0,
      partIvRecapturedOrAdjusted := 0,
      carryoverClass := StandardGbc,
      unusedPriorYearAmount := 0,
      appliedByCarryoverYear := [],
      remainingUnexpiredAfterLedger := 0
    );
    assert Clause_38c1_Excess25Pct(f, CorpUseNetIncomeTax) == 28750;
    assert Clause_38c1_Excess25Pct(f, CorpUseNetRegularTax) == 18750;
  }

  lemma Lemma_CorpExcessBaseAgreesOutsideZone(f: Facts)
    requires f.taxpayerKind != Corporation || f.amt == 0
    ensures Clause_38c1_Excess25Pct(f, CorpUseNetIncomeTax) ==
              Clause_38c1_Excess25Pct(f, CorpUseNetRegularTax)
  {}

  // 11. Conflict #2 (`38-AMT-ZERO-TMT-CORP`) divergence & boundary lemmas.
  lemma Lemma_CorpTmtDiverges()
    ensures exists f: Facts ::
      ValidFacts(f) &&
      f.taxpayerKind == Corporation &&
      Clause_38c1_EffectiveTmt(f, CorpTmtZero) !=
        Clause_38c1_EffectiveTmt(f, CorpTmtInput)
  {
    var f := Facts(
      taxpayerKind := Corporation,
      filingStatus := Single,
      mfsSpouseHasNoBusinessCredit := false,
      regularTaxBeforeCredits := 100000,
      amt := 0,
      foreignTaxCredit := 0,
      otherNonrefundableCredits := 0,
      tentativeMinimumTax := 50000,
      genNonPassiveCurrent := 60000,
      genPassiveAllowed := 0,
      genCarryforwards := 0,
      genCarrybacks := 0,
      ezNonPassiveAndCarryover := 0,
      ezPassiveAllowed := 0,
      ezCarryforwardsIncluded := 0,
      ezCarrybacksIncluded := 0,
      specNonPassiveCurrent := 0,
      specPassiveAllowed := 0,
      specCarryforwards := 0,
      specCarrybacks := 0,
      payrollTaxCreditElection := 0,
      grossEpeEligible := 0,
      partIvRecapturedOrAdjusted := 0,
      carryoverClass := StandardGbc,
      unusedPriorYearAmount := 0,
      appliedByCarryoverYear := [],
      remainingUnexpiredAfterLedger := 0
    );
    assert Clause_38c1_EffectiveTmt(f, CorpTmtZero) == 0;
    assert Clause_38c1_EffectiveTmt(f, CorpTmtInput) == 50000;
  }

  lemma Lemma_CorpTmtAgreesOutsideZone(f: Facts)
    requires f.taxpayerKind != Corporation || f.tentativeMinimumTax == 0
    ensures Clause_38c1_EffectiveTmt(f, CorpTmtZero) ==
              Clause_38c1_EffectiveTmt(f, CorpTmtInput)
  {}

  // 12. Conflict #3 (`38-CARRYOVER-SCOPE`) divergence & boundary lemmas.
  lemma Lemma_CarrybackBaseDiverges()
    ensures Clause_39a1_CarrybackEligibleByMode(9000, 10000, 6000, 5000, StatuteCurrentYearOnly) == 5000
    ensures Clause_39a1_CarrybackEligibleByMode(9000, 10000, 6000, 5000, InstructionAllUnused) == 9000
    ensures Clause_39a1_CarrybackEligibleByMode(9000, 10000, 6000, 5000, StatuteCurrentYearOnly) !=
              Clause_39a1_CarrybackEligibleByMode(9000, 10000, 6000, 5000, InstructionAllUnused)
  {}

  lemma Lemma_CarrybackBaseAgreesOutsideZone(f: Facts, p: Policy)
    requires ValidFacts(f)
    requires TotalCarryforwards(f) <= Clause_PartII_Line38_AllowedTotal(f, p)
    requires TotalCarrybacks(f) == 0
    ensures Clause_39a1_CarrybackEligibleByMode(
              Clause_39a_TotalUnusedBeforeEpe(f, p),
              TotalCarryforwards(f),
              Clause_PartII_Line38_AllowedTotal(f, p),
              NetCurrentYearCredits(f),
              StatuteCurrentYearOnly
            ) ==
            Clause_39a1_CarrybackEligibleByMode(
              Clause_39a_TotalUnusedBeforeEpe(f, p),
              TotalCarryforwards(f),
              Clause_PartII_Line38_AllowedTotal(f, p),
              NetCurrentYearCredits(f),
              InstructionAllUnused
            )
  {
    Lemma_PayrollReductionBoundsAndConservation(f);
    Lemma_AllowedGbcBounds(f, p);
  }
}
