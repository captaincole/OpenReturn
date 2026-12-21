/*
 * Formal Statute-Up Return Checker: IRC § 465 — At-Risk Limitations & Carryforward Witness
 * Form 6198 (Rev. November 2025), Tax Year 2025.
 *
 * Strictly blind pass-1 translation from official 26 U.S.C. § 465 text and
 * IRS Form 6198 (2025) face & instructions (`packets/IRC_465_AtRisk.md`).
 *
 * All dollar amounts use exact unbounded integers (`Dollars = int`).
 * Zero floating-point numbers (`real`), zero `assume`, zero `{:verify false}`, zero `expect`.
 */

include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"

module IRC_465_AtRisk {
  import opened TaxCore
  import IrsSourceIds

  // =========================================================================
  // Section 1: Policies & In-Code Conflict / Override Registry (CONFLICTS.md)
  // =========================================================================

  /*
   * Narrow ambiguity when a taxpayer completes BOTH Part II (line 10a) and
   * Part III (line 19a) and their pre-floor amounts at risk disagree.
   *
   * - `RecaptureUsesBestMethod`: Pre-floor at-risk for § 465(e) recapture is
   *   `Max(line10a, line19a)`, mirroring Form 6198 line 20 = `Max(line10b, line19b)`
   *   via the identity `Pos(Max(a, b)) == Max(Pos(a), Pos(b))`.
   * - `RecaptureUsesPartIIIOnlyWhenPresent`: Whenever Part III is completed,
   *   use `line19a` exclusively (even if Part II `line10a` is higher).
   */
  datatype RecaptureBasePolicy =
    | RecaptureUsesBestMethod
    | RecaptureUsesPartIIIOnlyWhenPresent

  datatype Policy = Policy(
    recaptureBase: RecaptureBasePolicy
  )

  const ACTIVE_RECAPTURE_BASE_RULE: RuleChoice<RecaptureBasePolicy> := RuleChoice(
    "465-LINE20-RECAPTURE-BASE",
    RecaptureUsesBestMethod,
    RecaptureUsesPartIIIOnlyWhenPresent,
    IrsSourceIds.CORPUS_irs_6198_face_2025__face_part_iv__b01 + "; " + IrsSourceIds.USC_s465__e,
    IrsSourceIds.CORPUS_irs_6198_inst_2025__part_ii_simplified__b01 + "; " + IrsSourceIds.CORPUS_irs_6198_inst_2025__line_15__b01,
    "Neither Form 6198 nor § 465(e) explicitly states which pre-floor line governs recapture when both Part II (10a) and Part III (19a) are completed and disagree. Taking Max(10a, 19a) guarantees recapture == 0 whenever line 20 = Max(10b, 19b) > 0, via Pos(Max(a, b)) == Max(Pos(a), Pos(b))."
  )

  const CAT6_RELATED_PARTY_OVERRIDE: RuleOverride := RuleOverride(
    "465-B3-CAT6-REGS",
    IrsSourceIds.USC_s465__b_3_A,
    IrsSourceIds.CORPUS_irs_6198_inst_2025__amounts_not_at_risk__b03 + "; " + IrsSourceIds.CORPUS_irs_6198_inst_2025__line_9__b02 + "; " + IrsSourceIds.CORPUS_irs_6198_inst_2025__line_18__b02,
    "Category (6) ('other') activity: loans borrowed before May 4, 2004, or post-May 3, 2004 loans secured by real property (non-mineral) that would be qualified nonrecourse financing if nonrecourse.",
    "§ 465(b)(3)(A) expressly qualifies its related-party exclusion with 'Except to the extent provided in regulations', delegating regulatory carve-outs reflected in the Form 6198 instructions."
  )

  const DEFAULT_POLICY: Policy := Policy(
    recaptureBase := ACTIVE_RECAPTURE_BASE_RULE.chosen
  )

  function ConflictRecord(): RuleConflictRecord {
    RuleConflictRecord(
      ACTIVE_RECAPTURE_BASE_RULE.id,
      "IRC_465_AtRisk",
      "choice",
      "RecaptureUsesBestMethod (Max(line10a, line19a))",
      "RecaptureUsesPartIIIOnlyWhenPresent (line19a whenever Part III used)",
      ACTIVE_RECAPTURE_BASE_RULE.chosenSource,
      ACTIVE_RECAPTURE_BASE_RULE.rejectedSource,
      "Both Part II and Part III are completed and line10a > line19a with line19a < 0",
      ACTIVE_RECAPTURE_BASE_RULE.reason
    )
  }

  function Cat6OverrideRecord(): RuleConflictRecord {
    RuleConflictRecord(
      CAT6_RELATED_PARTY_OVERRIDE.id,
      "IRC_465_AtRisk",
      "partial_override",
      "Apply Form 6198 regulatory carve-outs for Category (6) loans",
      "Categorical § 465(b)(3)(A) exclusion without Category (6) carve-outs",
      CAT6_RELATED_PARTY_OVERRIDE.overrideSource,
      CAT6_RELATED_PARTY_OVERRIDE.baseSource,
      CAT6_RELATED_PARTY_OVERRIDE.whenDesc,
      CAT6_RELATED_PARTY_OVERRIDE.reason
    )
  }

  function ConflictRecords(): seq<RuleConflictRecord> {
    [ConflictRecord(), Cat6OverrideRecord()]
  }

  // =========================================================================
  // Section 2: Typed Facts & Completed Return Snapshot
  // =========================================================================

  /*
   * Taxpayer & activity scope flags.
   * Note: `taxpayerSubjectTo465` covers individuals (§ 465(a)(1)(A)), closely held
   * C corporations meeting § 542(a)(2) as modified by § 465(a)(3), and estates/trusts
   * per Form 6198 Who Must File (`irs-6198-inst-2025::sec::who-must-file::b01`).
   */
  datatype ActivityScope = ActivityScope(
    taxpayerSubjectTo465: bool,
    isPre1987RealPropertyException: bool,
    isQualifiedCCorpException: bool,
    isHoldingRealProperty: bool,
    isMineralProperty: bool,
    isOtherActivityCategory6: bool,
    isCorporation: bool,
    isPartnership: bool
  )

  /*
   * Form 6198 Part I inputs.
   *
   * Sign convention:
   * - `line1OrdinaryCurrentYear`, `line2aScheduleD`, `line2bForm4797`, `line2cOtherForm`
   *   are signed (profit/gain > 0, loss/deduction < 0) and exclude prior-year § 465(a)(2)
   *   and § 465(e)(1)(B) carryovers (which are provided separately so they cannot be
   *   double-counted or omitted).
   * - `line3OtherIncomeGains >= 0` (excluding current-year § 465(e)(1)(A) recapture income
   *   per § 465(d)).
   * - `line4OtherDeductionsLosses <= 0` (signed negative entry so "Combine lines 1 through 4"
   *   equals their exact sum).
   * - `priorYearUnallowedAtRiskLoss >= 0` (magnitude of § 465(a)(2) carryover entering Part I).
   * - `priorYearRecaptureDeduction >= 0` (magnitude of § 465(e)(1)(B) deduction entering Part I).
   */
  datatype PartIInputs = PartIInputs(
    line1OrdinaryCurrentYear: Dollars,
    line2aScheduleD: Dollars,
    line2bForm4797: Dollars,
    line2cOtherForm: Dollars,
    line3OtherIncomeGains: Dollars,
    line4OtherDeductionsLosses: Dollars,
    priorYearUnallowedAtRiskLoss: Dollars,
    priorYearRecaptureDeduction: Dollars
  )

  /*
   * Qualified nonrecourse financing (§ 465(b)(6)).
   * For partnerships, `taxpayerLoanShare` is the partner's § 752 share (§ 465(b)(6)(C)).
   */
  datatype QualifiedNonrecourseFinancing = QualifiedNonrecourseFinancing(
    taxpayerLoanShare: Dollars,
    borrowedForRealPropertyActivity: bool,
    securedByActivityRealProperty: bool,
    fromQualifiedPersonOrGov: bool,
    noPersonPersonallyLiable: bool,
    isConvertibleDebt: bool
  )

  /*
   * Exceptions to the § 465(b)(3)(A) related-party borrowing exclusion.
   */
  datatype RelatedPartyExceptions = RelatedPartyExceptions(
    creditorInterestOnly: bool,
    corpLoanFromShareholder: bool,
    cat6PreMay42004: bool,
    cat6RealPropertyPostMay32004QnfEligible: bool
  )

  /*
   * § 465(b)(2)–(6) borrowing and protection-against-loss inputs.
   */
  datatype BorrowingFacts = BorrowingFacts(
    qnf: QualifiedNonrecourseFinancing,
    nonrecourseProtectedExcluded: Dollars,
    relatedPartyBorrowed: Dollars,
    relatedPartyExceptions: RelatedPartyExceptions,
    pledgedOutsidePropertyNetFmv: Dollars,
    pledgedPropertyFinancedByActivityDebt: bool
  )

  /*
   * Form 6198 Part II (Simplified Computation of Amount at Risk).
   * `addQnfToPartII` / `addPledgedToPartII` / `deductExcludedDebtFromPartII`
   * prevent double-counting if those statutory adjustments are already folded into
   * `line6AdjustedBasisStartOfYear` / `line7OtherIncreases` / `line9OtherDecreases`.
   */
  datatype PartIIInputs = PartIIInputs(
    usePartII: bool,
    line6AdjustedBasisStartOfYear: Dollars,
    line7OtherIncreases: Dollars,
    line9OtherDecreases: Dollars,
    addQnfToPartII: bool,
    addPledgedToPartII: bool,
    deductExcludedDebtFromPartII: bool
  )

  /*
   * Form 6198 Part III (Detailed Computation of Amount at Risk).
   * `priorYearLine21AllowedLoss` reduces at-risk per § 465(b)(5) (only the allowed
   * portion, NEVER the suspended carryover).
   */
  datatype PartIIIInputs = PartIIIInputs(
    usePartIII: bool,
    completedPartIIIPriorYear: bool,
    beganOnOrAfterEffectiveDate: bool,
    line11InvestmentAtEffDate: Dollars,
    line12IncreasesAtEffDate: Dollars,
    line14DecreasesAtEffDate: Dollars,
    priorYearLine19b: Dollars,
    line16OtherIncreasesSince: Dollars,
    line18OtherDecreasesSince: Dollars,
    addQnfToPartIII: bool,
    addPledgedToPartIII: bool,
    deductExcludedDebtFromPartIII: bool,
    priorYearLine21AllowedLoss: Dollars,
    addPriorYearLine21ToLine18: bool
  )

  /*
   * § 465(e)(2) recapture limitation ledger.
   */
  datatype RecaptureInputs = RecaptureInputs(
    cumulativePriorPost1978LossReductions: Dollars,
    cumulativePrior465eRecaptureIncome: Dollars
  )

  datatype Facts = Facts(
    scope: ActivityScope,
    partI: PartIInputs,
    borrowing: BorrowingFacts,
    partII: PartIIInputs,
    partIII: PartIIIInputs,
    recapture: RecaptureInputs
  )

  predicate ValidFacts(f: Facts) {
    f.partI.line3OtherIncomeGains >= 0 &&
    f.partI.line4OtherDeductionsLosses <= 0 &&
    f.partI.priorYearUnallowedAtRiskLoss >= 0 &&
    f.partI.priorYearRecaptureDeduction >= 0 &&
    f.borrowing.qnf.taxpayerLoanShare >= 0 &&
    f.borrowing.nonrecourseProtectedExcluded >= 0 &&
    f.borrowing.relatedPartyBorrowed >= 0 &&
    f.borrowing.pledgedOutsidePropertyNetFmv >= 0 &&
    f.partII.line7OtherIncreases >= 0 &&
    f.partII.line9OtherDecreases >= 0 &&
    f.partIII.line12IncreasesAtEffDate >= 0 &&
    f.partIII.line14DecreasesAtEffDate >= 0 &&
    f.partIII.priorYearLine19b >= 0 &&
    f.partIII.line16OtherIncreasesSince >= 0 &&
    f.partIII.line18OtherDecreasesSince >= 0 &&
    f.partIII.priorYearLine21AllowedLoss >= 0 &&
    f.recapture.cumulativePriorPost1978LossReductions >= 0 &&
    f.recapture.cumulativePrior465eRecaptureIncome >= 0
  }

  /*
   * Completed Form 6198 return snapshot (TY 2025).
   * Note: `line21DeductibleLoss` is stored as a non-negative loss magnitude
   * (`Min(Pos(-line5), Pos(line20))`); Form 6198 paper face prints it in parentheses.
   */
  datatype ReturnSnapshot = ReturnSnapshot(
    line5ProfitLoss: Dollars,
    line6AdjustedBasis: Dollars,
    line7Increases: Dollars,
    line8Subtotal: Dollars,
    line9Decreases: Dollars,
    line10aRawAtRisk: Dollars,
    line10bAtRisk: Dollars,
    line11Investment: Dollars,
    line12IncreasesEff: Dollars,
    line13SubtotalEff: Dollars,
    line14DecreasesEff: Dollars,
    line15StartAtRisk: Dollars,
    line16IncreasesSince: Dollars,
    line17SubtotalSince: Dollars,
    line18DecreasesSince: Dollars,
    line19aRawAtRisk: Dollars,
    line19bAtRisk: Dollars,
    line20AmountAtRisk: Dollars,
    line21DeductibleLoss: Dollars,
    suspendedCarryforward: Dollars,
    nextYearAtRiskReduction: Dollars,
    recaptureIncome: Dollars,
    recaptureCarryforwardDeduction: Dollars
  )

  // =========================================================================
  // Section 3: Clause-Atomic Statutory Rules (citing exact packet block_ids)
  // =========================================================================

  // --- Scope & Applicability ---

  // block_id: irs-6198-inst-2025::sec::at-risk-activities::b01
  // Holding real property placed in service before 1987 is exempt, EXCEPT mineral property.
  predicate Clause_465_Pre1987ExceptionApplies(s: ActivityScope) {
    s.isPre1987RealPropertyException && !s.isMineralProperty
  }

  // block_id: usc-26-2025::sec::s465::a; irs-6198-inst-2025::sec::who-must-file::b01; at-risk-activities::b01
  predicate Clause_465_a_1_IsSubjectTo465(s: ActivityScope) {
    s.taxpayerSubjectTo465 &&
    !Clause_465_Pre1987ExceptionApplies(s) &&
    !s.isQualifiedCCorpException
  }

  // --- Part I: Profit (Loss) From Activity Including Prior-Year Carryovers ---

  // block_id: usc-26-2025::sec::s465::a; irs-6198-inst-2025::sec::part-i::b01; part-i-2::b01
  // § 465(a)(2) disallowed loss from prior year is treated as a deduction in the succeeding year.
  function Clause_465_a_2_PriorYearCarryoverDeduction(p: PartIInputs): Dollars {
    Pos(p.priorYearUnallowedAtRiskLoss)
  }

  // block_id: usc-26-2025::sec::s465::e
  // § 465(e)(1)(B) prior-year recapture income is treated as a deduction in the succeeding year.
  function Clause_465_e_1_B_PriorYearRecaptureDeduction(p: PartIInputs): Dollars {
    Pos(p.priorYearRecaptureDeduction)
  }

  // block_id: irs-6198-face-2025::sec::face-part-i::b01; usc-26-2025::sec::s465::d
  // block_id: irs-6198-inst-2025::sec::line-1::b01; lines-2a-2b-and-2c::b01; line-4::b01; line-5::b01
  // Current-year § 465(e)(1)(A) recapture income is excluded from Part I per § 465(d).
  function Clause_465_PartI_Line5(p: PartIInputs): Dollars {
    p.line1OrdinaryCurrentYear +
    p.line2aScheduleD +
    p.line2bForm4797 +
    p.line2cOtherForm +
    p.line3OtherIncomeGains +
    p.line4OtherDeductionsLosses -
    Clause_465_a_2_PriorYearCarryoverDeduction(p) -
    Clause_465_e_1_B_PriorYearRecaptureDeduction(p)
  }

  // block_id: usc-26-2025::sec::s465::d
  function Clause_465_d_OverallLossMagnitude(line5: Dollars): Dollars {
    Pos(-line5)
  }

  // block_id: irs-6198-inst-2025::sec::part-iv-deductible-loss::b02
  // Helper for pro-rata allocation of line 21 across multiple deduction/loss items (exact integer rounding).
  function Clause_465_ProRataItemAllowed(
    itemLoss: Dollars,
    totalLoss: Dollars,
    allowedLoss: Dollars
  ): Dollars
    requires itemLoss >= 0 && totalLoss > 0 && allowedLoss >= 0
  {
    RoundRatio(itemLoss * allowedLoss, totalLoss)
  }

  // --- § 465(b): Amounts Considered at Risk & Exclusions ---

  // block_id: usc-26-2025::sec::s465::b-6-E
  // Holding real property excludes mineral property.
  predicate Clause_465_b_6_E_IsRealPropertyActivity(s: ActivityScope) {
    s.isHoldingRealProperty && !s.isMineralProperty
  }

  // block_id: usc-26-2025::sec::s465::b-6-B; usc-26-2025::sec::s465::b-6-D
  predicate Clause_465_b_6_B_MeetsQnfCriteria(q: QualifiedNonrecourseFinancing) {
    q.taxpayerLoanShare > 0 &&
    q.borrowedForRealPropertyActivity &&
    q.securedByActivityRealProperty &&
    q.fromQualifiedPersonOrGov &&
    q.noPersonPersonallyLiable &&
    !q.isConvertibleDebt
  }

  // block_id: usc-26-2025::sec::s465::b-6-A; b-6-B; b-6-E
  predicate Clause_465_b_6_A_IsQualifiedNonrecourseFinancing(f: Facts) {
    Clause_465_b_6_E_IsRealPropertyActivity(f.scope) &&
    Clause_465_b_6_B_MeetsQnfCriteria(f.borrowing.qnf)
  }

  // block_id: usc-26-2025::sec::s465::b-6-A; b-6-C
  // Qualified nonrecourse financing counts as amount at risk notwithstanding § 465(b)(4).
  function Clause_465_b_6_QnfAtRiskAmount(f: Facts): Dollars {
    if Clause_465_b_6_A_IsQualifiedNonrecourseFinancing(f)
    then Pos(f.borrowing.qnf.taxpayerLoanShare)
    else 0
  }

  // block_id: usc-26-2025::sec::s465::b-2
  // Pledged property not used in the activity counts up to net FMV unless financed by activity debt.
  function Clause_465_b_2_B_EligiblePledgedPropertyFmv(f: Facts): Dollars {
    if f.borrowing.pledgedPropertyFinancedByActivityDebt
    then 0
    else Pos(f.borrowing.pledgedOutsidePropertyNetFmv)
  }

  // block_id: usc-26-2025::sec::s465::b-3-B
  // block_id: irs-6198-inst-2025::sec::amounts-not-at-risk::b03; line-9::b02; line-18::b02
  predicate Clause_465_b_3_B_RelatedPartyExceptionApplies(f: Facts) {
    var ex := f.borrowing.relatedPartyExceptions;
    ex.creditorInterestOnly ||
    (f.scope.isCorporation && ex.corpLoanFromShareholder) ||
    (f.scope.isOtherActivityCategory6 && ex.cat6PreMay42004) ||
    (f.scope.isOtherActivityCategory6 &&
     Clause_465_b_6_E_IsRealPropertyActivity(f.scope) &&
     ex.cat6RealPropertyPostMay32004QnfEligible)
  }

  // block_id: usc-26-2025::sec::s465::b-3-A; b-3-B; b-3-C
  function Clause_465_b_3_A_ExcludedRelatedPartyAmount(f: Facts): Dollars {
    if Clause_465_b_3_B_RelatedPartyExceptionApplies(f)
    then 0
    else Pos(f.borrowing.relatedPartyBorrowed)
  }

  // block_id: usc-26-2025::sec::s465::b-4
  function Clause_465_b_4_ProtectedExcludedAmount(f: Facts): Dollars {
    Pos(f.borrowing.nonrecourseProtectedExcluded)
  }

  // block_id: usc-26-2025::sec::s465::b-3-A; b-4
  function Clause_465_TotalExcludedDebt(f: Facts): Dollars {
    Clause_465_b_3_A_ExcludedRelatedPartyAmount(f) +
    Clause_465_b_4_ProtectedExcludedAmount(f)
  }

  // --- Part II: Simplified Computation of Amount at Risk ---

  // block_id: irs-6198-face-2025::sec::face-part-ii::b01; irs-6198-inst-2025::sec::line-6::b01
  function Clause_465_PartII_Line6(f: Facts): Dollars {
    if f.partII.usePartII then Pos(f.partII.line6AdjustedBasisStartOfYear) else 0
  }

  // block_id: irs-6198-face-2025::sec::face-part-ii::b01; irs-6198-inst-2025::sec::line-7::b02
  function Clause_465_PartII_Line7(f: Facts): Dollars {
    if !f.partII.usePartII then 0
    else
      Pos(f.partII.line7OtherIncreases) +
      (if f.partII.addQnfToPartII then Clause_465_b_6_QnfAtRiskAmount(f) else 0) +
      (if f.partII.addPledgedToPartII then Clause_465_b_2_B_EligiblePledgedPropertyFmv(f) else 0)
  }

  // block_id: irs-6198-face-2025::sec::face-part-ii::b01
  function Clause_465_PartII_Line8(f: Facts): Dollars {
    Clause_465_PartII_Line6(f) + Clause_465_PartII_Line7(f)
  }

  // block_id: irs-6198-face-2025::sec::face-part-ii::b01; irs-6198-inst-2025::sec::line-9::b02
  function Clause_465_PartII_Line9(f: Facts): Dollars {
    if !f.partII.usePartII then 0
    else
      Pos(f.partII.line9OtherDecreases) +
      (if f.partII.deductExcludedDebtFromPartII then Clause_465_TotalExcludedDebt(f) else 0)
  }

  // block_id: irs-6198-face-2025::sec::face-part-ii::b01
  function Clause_465_PartII_Line10a(f: Facts): Dollars {
    if f.partII.usePartII then Clause_465_PartII_Line8(f) - Clause_465_PartII_Line9(f) else 0
  }

  // block_id: irs-6198-face-2025::sec::face-part-ii::b01; irs-6198-inst-2025::sec::line-10b::b01
  function Clause_465_PartII_Line10b(f: Facts): Dollars {
    Pos(Clause_465_PartII_Line10a(f))
  }

  // --- Part III: Detailed Computation of Amount at Risk ---

  predicate UsesLines11To14(p3: PartIIIInputs) {
    p3.usePartIII && !p3.completedPartIIIPriorYear && !p3.beganOnOrAfterEffectiveDate
  }

  // block_id: irs-6198-face-2025::sec::face-part-iii::b01; irs-6198-inst-2025::sec::part-iii-detailed::b01
  function Clause_465_PartIII_Line11(f: Facts): Dollars {
    if UsesLines11To14(f.partIII) then Pos(f.partIII.line11InvestmentAtEffDate) else 0
  }

  // block_id: irs-6198-face-2025::sec::face-part-iii::b01; irs-6198-inst-2025::sec::line-12::b01
  function Clause_465_PartIII_Line12(f: Facts): Dollars {
    if UsesLines11To14(f.partIII) then Pos(f.partIII.line12IncreasesAtEffDate) else 0
  }

  // block_id: irs-6198-face-2025::sec::face-part-iii::b01
  function Clause_465_PartIII_Line13(f: Facts): Dollars {
    Clause_465_PartIII_Line11(f) + Clause_465_PartIII_Line12(f)
  }

  // block_id: irs-6198-face-2025::sec::face-part-iii::b01; irs-6198-inst-2025::sec::line-14::b02
  function Clause_465_PartIII_Line14(f: Facts): Dollars {
    if UsesLines11To14(f.partIII) then Pos(f.partIII.line14DecreasesAtEffDate) else 0
  }

  // block_id: irs-6198-face-2025::sec::face-part-iii::b01; irs-6198-inst-2025::sec::line-15::b01; part-iii-detailed::b01
  // Box b uses prior year line 19b (NOT prior year line 10b). Box a is floored at 0.
  function Clause_465_PartIII_Line15(f: Facts): Dollars {
    if !f.partIII.usePartIII then 0
    else if f.partIII.completedPartIIIPriorYear then Pos(f.partIII.priorYearLine19b)
    else if f.partIII.beganOnOrAfterEffectiveDate then 0
    else Pos(Clause_465_PartIII_Line13(f) - Clause_465_PartIII_Line14(f))
  }

  // block_id: irs-6198-face-2025::sec::face-part-iii::b01; irs-6198-inst-2025::sec::line-16::b01
  function Clause_465_PartIII_Line16(f: Facts): Dollars {
    if !f.partIII.usePartIII then 0
    else
      Pos(f.partIII.line16OtherIncreasesSince) +
      (if f.partIII.addQnfToPartIII then Clause_465_b_6_QnfAtRiskAmount(f) else 0) +
      (if f.partIII.addPledgedToPartIII then Clause_465_b_2_B_EligiblePledgedPropertyFmv(f) else 0)
  }

  // block_id: irs-6198-face-2025::sec::face-part-iii::b01
  function Clause_465_PartIII_Line17(f: Facts): Dollars {
    Clause_465_PartIII_Line15(f) + Clause_465_PartIII_Line16(f)
  }

  // block_id: irs-6198-face-2025::sec::face-part-iii::b01; irs-6198-inst-2025::sec::line-18::b01; line-18::b02; line-14-2::b01
  // block_id: usc-26-2025::sec::s465::b-5
  function Clause_465_PartIII_Line18(f: Facts): Dollars {
    if !f.partIII.usePartIII then 0
    else
      Pos(f.partIII.line18OtherDecreasesSince) +
      (if f.partIII.addPriorYearLine21ToLine18 then Pos(f.partIII.priorYearLine21AllowedLoss) else 0) +
      (if f.partIII.deductExcludedDebtFromPartIII then Clause_465_TotalExcludedDebt(f) else 0)
  }

  // block_id: irs-6198-face-2025::sec::face-part-iii::b01
  function Clause_465_PartIII_Line19a(f: Facts): Dollars {
    if f.partIII.usePartIII then Clause_465_PartIII_Line17(f) - Clause_465_PartIII_Line18(f) else 0
  }

  // block_id: irs-6198-face-2025::sec::face-part-iii::b01
  function Clause_465_PartIII_Line19b(f: Facts): Dollars {
    Pos(Clause_465_PartIII_Line19a(f))
  }

  // --- Part IV: Deductible Loss, Carryforward & § 465(b)(5) Basis Reduction ---

  // block_id: irs-6198-face-2025::sec::face-part-iv::b01
  // Amount at risk: larger of line 10b or line 19b.
  function Clause_465_PartIV_Line20(f: Facts): Dollars {
    Max(Clause_465_PartII_Line10b(f), Clause_465_PartIII_Line19b(f))
  }

  // block_id: usc-26-2025::sec::s465::a; irs-6198-face-2025::sec::face-part-iv::b01; part-iv-deductible-loss::b01
  function Clause_465_a_1_Line21DeductibleLoss(f: Facts): Dollars {
    var overallLoss := Clause_465_d_OverallLossMagnitude(Clause_465_PartI_Line5(f.partI));
    if !Clause_465_a_1_IsSubjectTo465(f.scope) then overallLoss
    else Min(overallLoss, Pos(Clause_465_PartIV_Line20(f)))
  }

  // block_id: usc-26-2025::sec::s465::a
  // § 465(a)(2) suspended loss carryforward to first succeeding taxable year.
  function Clause_465_a_2_SuspendedCarryforward(f: Facts): Dollars {
    var overallLoss := Clause_465_d_OverallLossMagnitude(Clause_465_PartI_Line5(f.partI));
    overallLoss - Clause_465_a_1_Line21DeductibleLoss(f)
  }

  // block_id: usc-26-2025::sec::s465::b-5
  // Only the portion of the loss allowable as a deduction reduces at-risk in subsequent years.
  function Clause_465_b_5_NextYearAtRiskReduction(f: Facts): Dollars {
    if !Clause_465_a_1_IsSubjectTo465(f.scope) then 0
    else Clause_465_a_1_Line21DeductibleLoss(f)
  }

  // --- § 465(e): Recapture of Losses Where Amount at Risk Is Less Than Zero ---

  // block_id: usc-26-2025::sec::s465::e; irs-6198-face-2025::sec::face-part-ii::b01; face-part-iii::b01; face-part-iv::b01
  function Clause_465_e_PreFloorAtRisk(f: Facts, pol: Policy): Dollars {
    if !f.partII.usePartII && !f.partIII.usePartIII then 0
    else if !f.partIII.usePartIII then Clause_465_PartII_Line10a(f)
    else if !f.partII.usePartII then Clause_465_PartIII_Line19a(f)
    else
      match pol.recaptureBase
      case RecaptureUsesBestMethod =>
        Max(Clause_465_PartII_Line10a(f), Clause_465_PartIII_Line19a(f))
      case RecaptureUsesPartIIIOnlyWhenPresent =>
        Clause_465_PartIII_Line19a(f)
  }

  // block_id: usc-26-2025::sec::s465::e
  // § 465(e)(2) limitation cap: aggregate post-1978 § 465(b)(5) reductions minus prior § 465(e) recapture.
  function Clause_465_e_2_RecaptureCap(rec: RecaptureInputs): Dollars {
    Pos(Pos(rec.cumulativePriorPost1978LossReductions) - Pos(rec.cumulativePrior465eRecaptureIncome))
  }

  // block_id: usc-26-2025::sec::s465::e; irs-6198-inst-2025::sec::line-5::b01
  // Note: triggers whenever pre-floor at-risk < 0 at close of year, EVEN IF line 5 shows a profit!
  function Clause_465_e_1_A_RecaptureIncome(f: Facts, pol: Policy): Dollars {
    if !Clause_465_a_1_IsSubjectTo465(f.scope) then 0
    else
      var excessBelowZero := Pos(-Clause_465_e_PreFloorAtRisk(f, pol));
      Min(excessBelowZero, Clause_465_e_2_RecaptureCap(f.recapture))
  }

  // block_id: usc-26-2025::sec::s465::e
  // § 465(e)(1)(B): amount included in gross income is treated as a deduction in the first succeeding year.
  function Clause_465_e_1_B_RecaptureCarryforwardDeduction(f: Facts, pol: Policy): Dollars {
    Clause_465_e_1_A_RecaptureIncome(f, pol)
  }

  // =========================================================================
  // Section 4: Expected Snapshot, Declarative Spec & Sound Runtime Checker
  // =========================================================================

  function ExpectedReturn_IRC_465(f: Facts, pol: Policy := DEFAULT_POLICY): ReturnSnapshot {
    ReturnSnapshot(
      line5ProfitLoss := Clause_465_PartI_Line5(f.partI),
      line6AdjustedBasis := Clause_465_PartII_Line6(f),
      line7Increases := Clause_465_PartII_Line7(f),
      line8Subtotal := Clause_465_PartII_Line8(f),
      line9Decreases := Clause_465_PartII_Line9(f),
      line10aRawAtRisk := Clause_465_PartII_Line10a(f),
      line10bAtRisk := Clause_465_PartII_Line10b(f),
      line11Investment := Clause_465_PartIII_Line11(f),
      line12IncreasesEff := Clause_465_PartIII_Line12(f),
      line13SubtotalEff := Clause_465_PartIII_Line13(f),
      line14DecreasesEff := Clause_465_PartIII_Line14(f),
      line15StartAtRisk := Clause_465_PartIII_Line15(f),
      line16IncreasesSince := Clause_465_PartIII_Line16(f),
      line17SubtotalSince := Clause_465_PartIII_Line17(f),
      line18DecreasesSince := Clause_465_PartIII_Line18(f),
      line19aRawAtRisk := Clause_465_PartIII_Line19a(f),
      line19bAtRisk := Clause_465_PartIII_Line19b(f),
      line20AmountAtRisk := Clause_465_PartIV_Line20(f),
      line21DeductibleLoss := Clause_465_a_1_Line21DeductibleLoss(f),
      suspendedCarryforward := Clause_465_a_2_SuspendedCarryforward(f),
      nextYearAtRiskReduction := Clause_465_b_5_NextYearAtRiskReduction(f),
      recaptureIncome := Clause_465_e_1_A_RecaptureIncome(f, pol),
      recaptureCarryforwardDeduction := Clause_465_e_1_B_RecaptureCarryforwardDeduction(f, pol)
    )
  }

  predicate ReturnObeys_IRC_465(f: Facts, r: ReturnSnapshot, pol: Policy := DEFAULT_POLICY) {
    r == ExpectedReturn_IRC_465(f, pol)
  }

  function CheckField(
    clause: string,
    reason: string,
    expected: Dollars,
    actual: Dollars
  ): seq<ClauseViolation> {
    if expected == actual then []
    else [ClauseViolation("IRC_465", clause, reason, expected, actual)]
  }

  function Check_IRC_465(
    f: Facts,
    r: ReturnSnapshot,
    pol: Policy := DEFAULT_POLICY
  ): seq<ClauseViolation>
    ensures |Check_IRC_465(f, r, pol)| == 0 <==> ReturnObeys_IRC_465(f, r, pol)
  {
    var e := ExpectedReturn_IRC_465(f, pol);
    CheckField("Form6198.Line5", "Part I profit (loss) must combine lines 1-4 and prior-year carryovers (§ 465(a)(2), (d), (e)(1)(B))", e.line5ProfitLoss, r.line5ProfitLoss) +
    CheckField("Form6198.Line6", "Part II line 6 adjusted basis must be floored at 0", e.line6AdjustedBasis, r.line6AdjustedBasis) +
    CheckField("Form6198.Line7", "Part II line 7 increases must reflect eligible QNF and pledged property (§ 465(b)(2), (b)(6))", e.line7Increases, r.line7Increases) +
    CheckField("Form6198.Line8", "Part II line 8 must equal line 6 + line 7", e.line8Subtotal, r.line8Subtotal) +
    CheckField("Form6198.Line9 [" + CAT6_RELATED_PARTY_OVERRIDE.id + "]", "Part II line 9 decreases must exclude protected/related non-at-risk debt (§ 465(b)(3)-(4))", e.line9Decreases, r.line9Decreases) +
    CheckField("Form6198.Line10a", "Part II line 10a must equal line 8 - line 9", e.line10aRawAtRisk, r.line10aRawAtRisk) +
    CheckField("Form6198.Line10b", "Part II line 10b must be Pos(line 10a)", e.line10bAtRisk, r.line10bAtRisk) +
    CheckField("Form6198.Line11", "Part III line 11 investment at effective date must be floored at 0", e.line11Investment, r.line11Investment) +
    CheckField("Form6198.Line12", "Part III line 12 increases at effective date mismatch", e.line12IncreasesEff, r.line12IncreasesEff) +
    CheckField("Form6198.Line13", "Part III line 13 must equal line 11 + line 12", e.line13SubtotalEff, r.line13SubtotalEff) +
    CheckField("Form6198.Line14", "Part III line 14 decreases at effective date mismatch", e.line14DecreasesEff, r.line14DecreasesEff) +
    CheckField("Form6198.Line15", "Part III line 15 must use prior line 19b or Pos(line 13 - line 14)", e.line15StartAtRisk, r.line15StartAtRisk) +
    CheckField("Form6198.Line16", "Part III line 16 increases since must reflect eligible QNF and pledged property", e.line16IncreasesSince, r.line16IncreasesSince) +
    CheckField("Form6198.Line17", "Part III line 17 must equal line 15 + line 16", e.line17SubtotalSince, r.line17SubtotalSince) +
    CheckField("Form6198.Line18", "Part III line 18 decreases since must include allowed prior-year loss (§ 465(b)(5)) and exclusions", e.line18DecreasesSince, r.line18DecreasesSince) +
    CheckField("Form6198.Line19a", "Part III line 19a must equal line 17 - line 18", e.line19aRawAtRisk, r.line19aRawAtRisk) +
    CheckField("Form6198.Line19b", "Part III line 19b must be Pos(line 19a)", e.line19bAtRisk, r.line19bAtRisk) +
    CheckField("Form6198.Line20", "Part IV line 20 must equal Max(line 10b, line 19b)", e.line20AmountAtRisk, r.line20AmountAtRisk) +
    CheckField("Form6198.Line21", "Part IV line 21 deductible loss must equal Min(Pos(-line 5), Pos(line 20)) (§ 465(a)(1))", e.line21DeductibleLoss, r.line21DeductibleLoss) +
    CheckField("IRC465.a.2.Carryforward", "Suspended at-risk carryforward must equal Pos(-line 5) - line 21 (§ 465(a)(2))", e.suspendedCarryforward, r.suspendedCarryforward) +
    CheckField("IRC465.b.5.Reduction", "Subsequent-year at-risk reduction must equal allowed loss only (§ 465(b)(5))", e.nextYearAtRiskReduction, r.nextYearAtRiskReduction) +
    CheckField("IRC465.e.1.A.Recapture", "§ 465(e) recapture income must equal Min(Pos(-preFloorAtRisk), recaptureCap)", e.recaptureIncome, r.recaptureIncome) +
    CheckField("IRC465.e.1.B.RecaptureDeduction", "§ 465(e)(1)(B) carryforward deduction must equal recapture income", e.recaptureCarryforwardDeduction, r.recaptureCarryforwardDeduction)
  }

  function Check_IRC_465_ProRataAllocation(
    itemLoss: Dollars,
    totalLoss: Dollars,
    allowedLoss: Dollars,
    claimedItemAllowed: Dollars
  ): seq<ClauseViolation>
    requires itemLoss >= 0 && totalLoss > 0 && allowedLoss >= 0
    ensures |Check_IRC_465_ProRataAllocation(itemLoss, totalLoss, allowedLoss, claimedItemAllowed)| == 0 <==>
            claimedItemAllowed == Clause_465_ProRataItemAllowed(itemLoss, totalLoss, allowedLoss)
  {
    CheckField(
      "Form6198.PartIV.ProRata",
      "Pro-rata allowed loss allocation across activity items mismatch",
      Clause_465_ProRataItemAllowed(itemLoss, totalLoss, allowedLoss),
      claimedItemAllowed
    )
  }

  // =========================================================================
  // Section 5: Machine-Checked Z3 Theorems (11 Lemmas)
  // =========================================================================

  // Theorem 1: Uniqueness (no loophole — at most one compliant return for given facts & policy).
  lemma ReturnUniqueness(f: Facts, r1: ReturnSnapshot, r2: ReturnSnapshot, pol: Policy)
    requires ReturnObeys_IRC_465(f, r1, pol)
    requires ReturnObeys_IRC_465(f, r2, pol)
    ensures r1 == r2
  {}

  // Theorem 2: Exact conservation of overall loss (§ 465(a)(1)–(2)).
  lemma LossConservation(f: Facts)
    ensures Clause_465_a_1_Line21DeductibleLoss(f) + Clause_465_a_2_SuspendedCarryforward(f)
            == Pos(-Clause_465_PartI_Line5(f.partI))
  {}

  // Theorem 3: Non-negativity and statutory upper bounds on allowed and suspended loss.
  lemma DeductibleLossWithinBounds(f: Facts)
    ensures Clause_465_a_1_Line21DeductibleLoss(f) >= 0
    ensures Clause_465_a_2_SuspendedCarryforward(f) >= 0
    ensures Clause_465_a_1_Line21DeductibleLoss(f) <= Pos(-Clause_465_PartI_Line5(f.partI))
    ensures Clause_465_a_2_SuspendedCarryforward(f) <= Pos(-Clause_465_PartI_Line5(f.partI))
    ensures Clause_465_a_1_IsSubjectTo465(f.scope) ==>
              Clause_465_a_1_Line21DeductibleLoss(f) <= Pos(Clause_465_PartIV_Line20(f))
  {}

  // Theorem 4: Positive or zero profit implies $0 deductible loss, $0 suspended carryforward, and $0 § 465(b)(5) reduction.
  lemma PositiveProfitMeansZeroSuspended(f: Facts)
    requires Clause_465_PartI_Line5(f.partI) >= 0
    ensures Clause_465_a_1_Line21DeductibleLoss(f) == 0
    ensures Clause_465_a_2_SuspendedCarryforward(f) == 0
    ensures Clause_465_b_5_NextYearAtRiskReduction(f) == 0
  {}

  // Theorem 5: Disallowed loss never reduces subsequent-year at-risk basis (§ 465(b)(5)).
  lemma DisallowedLossDoesNotReduceAtRisk(f: Facts)
    requires Clause_465_a_1_IsSubjectTo465(f.scope)
    requires Clause_465_PartIV_Line20(f) < Pos(-Clause_465_PartI_Line5(f.partI))
    ensures Clause_465_b_5_NextYearAtRiskReduction(f) == Clause_465_PartIV_Line20(f)
    ensures Clause_465_b_5_NextYearAtRiskReduction(f) < Pos(-Clause_465_PartI_Line5(f.partI))
  {}

  // Theorem 6: Mineral property is excluded from both § 465(b)(6) QNF and the pre-1987 real property exception.
  lemma MineralPropertyExcluded(f: Facts)
    requires f.scope.isMineralProperty
    ensures Clause_465_b_6_QnfAtRiskAmount(f) == 0
    ensures !Clause_465_Pre1987ExceptionApplies(f.scope)
  {}

  // Theorem 7: Pos distributes over Max — justifying line 20 alignment with Max(10a, 19a).
  lemma PosMaxDistributes(a: Dollars, b: Dollars)
    ensures Pos(Max(a, b)) == Max(Pos(a), Pos(b))
  {}

  // Theorem 8: § 465(e) recapture bounds, conservation with (e)(1)(B) deduction, and zero when line 20 > 0.
  lemma RecaptureBoundsAndZeroWhenPositiveAtRisk(f: Facts, pol: Policy)
    ensures Clause_465_e_1_A_RecaptureIncome(f, pol) >= 0
    ensures Clause_465_e_1_A_RecaptureIncome(f, pol) <= Clause_465_e_2_RecaptureCap(f.recapture)
    ensures Clause_465_e_1_B_RecaptureCarryforwardDeduction(f, pol) == Clause_465_e_1_A_RecaptureIncome(f, pol)
    ensures (pol.recaptureBase == RecaptureUsesBestMethod && Clause_465_PartIV_Line20(f) > 0) ==>
              Clause_465_e_1_A_RecaptureIncome(f, pol) == 0
  {
    if pol.recaptureBase == RecaptureUsesBestMethod && Clause_465_PartIV_Line20(f) > 0 {
      if f.partII.usePartII && f.partIII.usePartIII {
        PosMaxDistributes(Clause_465_PartII_Line10a(f), Clause_465_PartIII_Line19a(f));
      }
    }
  }

  // Theorem 9: § 465(e) recapture can trigger even when Part I line 5 shows a current-year profit.
  lemma RecapturePossibleEvenWithProfit()
    ensures exists f: Facts ::
      ValidFacts(f) &&
      Clause_465_PartI_Line5(f.partI) > 0 &&
      Clause_465_e_1_A_RecaptureIncome(f, DEFAULT_POLICY) > 0
  {
    var f := Facts(
      scope := ActivityScope(true, false, false, false, false, true, false, false),
      partI := PartIInputs(1000, 0, 0, 0, 0, 0, 0, 0),
      borrowing := BorrowingFacts(
        QualifiedNonrecourseFinancing(0, false, false, false, false, false),
        0, 0, RelatedPartyExceptions(false, false, false, false), 0, false
      ),
      partII := PartIIInputs(true, 200, 0, 500, false, false, false),
      partIII := PartIIIInputs(false, false, false, 0, 0, 0, 0, 0, 0, false, false, false, 0, false),
      recapture := RecaptureInputs(1000, 0)
    );
    assert ValidFacts(f);
    assert Clause_465_PartI_Line5(f.partI) == 1000;
    assert Clause_465_PartII_Line10a(f) == -300;
    assert Clause_465_e_1_A_RecaptureIncome(f, DEFAULT_POLICY) == 300;
  }

  // Theorem 10a (Conflict-zone divergence witness per CONFLICTS.md § 2):
  // RecaptureUsesBestMethod != RecaptureUsesPartIIIOnlyWhenPresent when line10a = 100, line19a = -200.
  lemma RecaptureBasePoliciesDivergeWitness()
    ensures exists f: Facts ::
      ValidFacts(f) &&
      Clause_465_e_1_A_RecaptureIncome(f, Policy(RecaptureUsesBestMethod)) !=
      Clause_465_e_1_A_RecaptureIncome(f, Policy(RecaptureUsesPartIIIOnlyWhenPresent))
  {
    var f := Facts(
      scope := ActivityScope(true, false, false, false, false, true, false, false),
      partI := PartIInputs(-500, 0, 0, 0, 0, 0, 0, 0),
      borrowing := BorrowingFacts(
        QualifiedNonrecourseFinancing(0, false, false, false, false, false),
        0, 0, RelatedPartyExceptions(false, false, false, false), 0, false
      ),
      partII := PartIIInputs(true, 100, 0, 0, false, false, false),
      partIII := PartIIIInputs(true, true, false, 0, 0, 0, 0, 0, 200, false, false, false, 0, false),
      recapture := RecaptureInputs(500, 0)
    );
    assert ValidFacts(f);
    assert Clause_465_PartII_Line10a(f) == 100;
    assert Clause_465_PartIII_Line19a(f) == -200;
    assert Clause_465_e_1_A_RecaptureIncome(f, Policy(RecaptureUsesBestMethod)) == 0;
    assert Clause_465_e_1_A_RecaptureIncome(f, Policy(RecaptureUsesPartIIIOnlyWhenPresent)) == 200;
  }

  // Theorem 10b (Conflict-zone boundary proof per CONFLICTS.md § 2):
  // Outside the narrow conflict zone, both recapture-base readings agree identically.
  lemma RecaptureBasePoliciesAgreeOutsideConflictZone(f: Facts)
    requires !f.partII.usePartII || !f.partIII.usePartIII ||
             Clause_465_PartIII_Line19a(f) >= Clause_465_PartII_Line10a(f)
    ensures Clause_465_e_1_A_RecaptureIncome(f, Policy(RecaptureUsesBestMethod)) ==
            Clause_465_e_1_A_RecaptureIncome(f, Policy(RecaptureUsesPartIIIOnlyWhenPresent))
  {}

  // Theorem 11: Monotonicity — increasing Part II increases never lowers line 20 or allowed loss,
  // and never raises suspended carryforward.
  lemma MonotoneInPartIIIncreases(f1: Facts, f2: Facts)
    requires f1.scope == f2.scope
    requires f1.partI == f2.partI
    requires f1.borrowing == f2.borrowing
    requires f1.partIII == f2.partIII
    requires f1.partII.usePartII == f2.partII.usePartII
    requires f1.partII.line6AdjustedBasisStartOfYear == f2.partII.line6AdjustedBasisStartOfYear
    requires f1.partII.line9OtherDecreases == f2.partII.line9OtherDecreases
    requires f1.partII.addQnfToPartII == f2.partII.addQnfToPartII
    requires f1.partII.addPledgedToPartII == f2.partII.addPledgedToPartII
    requires f1.partII.deductExcludedDebtFromPartII == f2.partII.deductExcludedDebtFromPartII
    requires f1.partII.line7OtherIncreases <= f2.partII.line7OtherIncreases
    ensures Clause_465_PartIV_Line20(f1) <= Clause_465_PartIV_Line20(f2)
    ensures Clause_465_a_1_Line21DeductibleLoss(f1) <= Clause_465_a_1_Line21DeductibleLoss(f2)
    ensures Clause_465_a_2_SuspendedCarryforward(f1) >= Clause_465_a_2_SuspendedCarryforward(f2)
  {}

  // =========================================================================
  // Section 6: Statutory Subdivision Coverage Manifest (IRC § 465)
  // =========================================================================

  function ClauseCitations(): seq<ClauseCitation> {
    [
      ClauseCitation("Clause_465_Pre1987ExceptionApplies", [IrsSourceIds.CORPUS_irs_6198_inst_2025__at_risk_activities__b01]),
      ClauseCitation("Clause_465_a_1_IsSubjectTo465", [IrsSourceIds.USC_s465__a, IrsSourceIds.USC_s465__c_1, IrsSourceIds.USC_s465__c_3_A, IrsSourceIds.USC_s465__c_7_A, IrsSourceIds.CORPUS_irs_6198_inst_2025__who_must_file__b01]),
      ClauseCitation("Clause_465_a_2_PriorYearCarryoverDeduction", [IrsSourceIds.USC_s465__a, IrsSourceIds.CORPUS_irs_6198_inst_2025__part_i__b01]),
      ClauseCitation("Clause_465_e_1_B_PriorYearRecaptureDeduction", [IrsSourceIds.USC_s465__e]),
      ClauseCitation("Clause_465_PartI_Line5", [IrsSourceIds.USC_s465__d, IrsSourceIds.CORPUS_irs_6198_face_2025__face_part_i__b01, IrsSourceIds.CORPUS_irs_6198_inst_2025__line_1__b01, IrsSourceIds.CORPUS_irs_6198_inst_2025__line_5__b01]),
      ClauseCitation("Clause_465_d_OverallLossMagnitude", [IrsSourceIds.USC_s465__d]),
      ClauseCitation("Clause_465_ProRataItemAllowed", [IrsSourceIds.CORPUS_irs_6198_inst_2025__part_iv_deductible_loss__b02]),
      ClauseCitation("Clause_465_b_6_E_IsRealPropertyActivity", [IrsSourceIds.USC_s465__b_6_E]),
      ClauseCitation("Clause_465_b_6_B_MeetsQnfCriteria", [IrsSourceIds.USC_s465__b_6_B, IrsSourceIds.USC_s465__b_6_D]),
      ClauseCitation("Clause_465_b_6_A_IsQualifiedNonrecourseFinancing", [IrsSourceIds.USC_s465__b_6, IrsSourceIds.USC_s465__b_6_A, IrsSourceIds.USC_s465__b_6_B, IrsSourceIds.USC_s465__b_6_E]),
      ClauseCitation("Clause_465_b_6_QnfAtRiskAmount", [IrsSourceIds.USC_s465__b_6_A, IrsSourceIds.USC_s465__b_6_C]),
      ClauseCitation("Clause_465_b_2_B_EligiblePledgedPropertyFmv", [IrsSourceIds.USC_s465__b_1, IrsSourceIds.USC_s465__b_2]),
      ClauseCitation("Clause_465_b_3_B_RelatedPartyExceptionApplies", [IrsSourceIds.USC_s465__b_3_B, IrsSourceIds.USC_s465__c_3_D, IrsSourceIds.CORPUS_irs_6198_inst_2025__amounts_not_at_risk__b03]),
      ClauseCitation("Clause_465_b_3_A_ExcludedRelatedPartyAmount", [IrsSourceIds.USC_s465__b_3_A, IrsSourceIds.USC_s465__b_3_B, IrsSourceIds.USC_s465__b_3_C]),
      ClauseCitation("Clause_465_b_4_ProtectedExcludedAmount", [IrsSourceIds.USC_s465__b_4]),
      ClauseCitation("Clause_465_TotalExcludedDebt", [IrsSourceIds.USC_s465__b_3_A, IrsSourceIds.USC_s465__b_4]),
      ClauseCitation("Clause_465_PartII_Line6", [IrsSourceIds.CORPUS_irs_6198_face_2025__face_part_ii__b01, IrsSourceIds.CORPUS_irs_6198_inst_2025__line_6__b01]),
      ClauseCitation("Clause_465_PartII_Line7", [IrsSourceIds.CORPUS_irs_6198_face_2025__face_part_ii__b01, IrsSourceIds.CORPUS_irs_6198_inst_2025__line_7__b02]),
      ClauseCitation("Clause_465_PartII_Line8", [IrsSourceIds.CORPUS_irs_6198_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_465_PartII_Line9", [IrsSourceIds.CORPUS_irs_6198_face_2025__face_part_ii__b01, IrsSourceIds.CORPUS_irs_6198_inst_2025__line_9__b02]),
      ClauseCitation("Clause_465_PartII_Line10a", [IrsSourceIds.CORPUS_irs_6198_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_465_PartII_Line10b", [IrsSourceIds.CORPUS_irs_6198_face_2025__face_part_ii__b01, IrsSourceIds.CORPUS_irs_6198_inst_2025__line_10b__b01]),
      ClauseCitation("Clause_465_PartIII_Line11", [IrsSourceIds.CORPUS_irs_6198_face_2025__face_part_iii__b01, IrsSourceIds.CORPUS_irs_6198_inst_2025__part_iii_detailed__b01]),
      ClauseCitation("Clause_465_PartIII_Line12", [IrsSourceIds.CORPUS_irs_6198_face_2025__face_part_iii__b01, IrsSourceIds.CORPUS_irs_6198_inst_2025__line_12__b01]),
      ClauseCitation("Clause_465_PartIII_Line13", [IrsSourceIds.CORPUS_irs_6198_face_2025__face_part_iii__b01]),
      ClauseCitation("Clause_465_PartIII_Line14", [IrsSourceIds.CORPUS_irs_6198_face_2025__face_part_iii__b01, IrsSourceIds.CORPUS_irs_6198_inst_2025__line_14__b02]),
      ClauseCitation("Clause_465_PartIII_Line15", [IrsSourceIds.CORPUS_irs_6198_face_2025__face_part_iii__b01, IrsSourceIds.CORPUS_irs_6198_inst_2025__line_15__b01]),
      ClauseCitation("Clause_465_PartIII_Line16", [IrsSourceIds.CORPUS_irs_6198_face_2025__face_part_iii__b01, IrsSourceIds.CORPUS_irs_6198_inst_2025__line_16__b01]),
      ClauseCitation("Clause_465_PartIII_Line17", [IrsSourceIds.CORPUS_irs_6198_face_2025__face_part_iii__b01]),
      ClauseCitation("Clause_465_PartIII_Line18", [IrsSourceIds.USC_s465__b_5, IrsSourceIds.CORPUS_irs_6198_face_2025__face_part_iii__b01, IrsSourceIds.CORPUS_irs_6198_inst_2025__line_18__b01, IrsSourceIds.CORPUS_irs_6198_inst_2025__line_18__b02]),
      ClauseCitation("Clause_465_PartIII_Line19a", [IrsSourceIds.CORPUS_irs_6198_face_2025__face_part_iii__b01]),
      ClauseCitation("Clause_465_PartIII_Line19b", [IrsSourceIds.CORPUS_irs_6198_face_2025__face_part_iii__b01]),
      ClauseCitation("Clause_465_PartIV_Line20", [IrsSourceIds.CORPUS_irs_6198_face_2025__face_part_iv__b01]),
      ClauseCitation("Clause_465_a_1_Line21DeductibleLoss", [IrsSourceIds.USC_s465__a, IrsSourceIds.CORPUS_irs_6198_face_2025__face_part_iv__b01]),
      ClauseCitation("Clause_465_a_2_SuspendedCarryforward", [IrsSourceIds.USC_s465__a]),
      ClauseCitation("Clause_465_b_5_NextYearAtRiskReduction", [IrsSourceIds.USC_s465__b_5]),
      ClauseCitation("Clause_465_e_PreFloorAtRisk", [IrsSourceIds.USC_s465__e, IrsSourceIds.CORPUS_irs_6198_face_2025__face_part_iv__b01]),
      ClauseCitation("Clause_465_e_2_RecaptureCap", [IrsSourceIds.USC_s465__e]),
      ClauseCitation("Clause_465_e_1_A_RecaptureIncome", [IrsSourceIds.USC_s465__e, IrsSourceIds.CORPUS_irs_6198_inst_2025__line_5__b01]),
      ClauseCitation("Clause_465_e_1_B_RecaptureCarryforwardDeduction", [IrsSourceIds.USC_s465__e])
    ]
  }

  function OutOfScopeBlocks(): seq<OutOfScopeBlock> {
    [
      OutOfScopeBlock(IrsSourceIds.USC_s465__c_2, "Separate-activity vs partnership/S-corp aggregation grouping is performed upstream before each Form 6198."),
      OutOfScopeBlock(IrsSourceIds.USC_s465__c_3_B, "Active-management aggregation of Category (6) trades or businesses is determined upstream before Form 6198."),
      OutOfScopeBlock(IrsSourceIds.USC_s465__c_3_C, "Regulatory aggregation or separation authority contains no self-executing Form 6198 line formula."),
      OutOfScopeBlock(IrsSourceIds.USC_s465__c_4, "Equipment leasing exclusion applies only to closely-held C corporations, not individual Form 6198."),
      OutOfScopeBlock(IrsSourceIds.USC_s465__c_5_A, "Controlled-group equipment leasing waiver applies only to corporate controlled groups."),
      OutOfScopeBlock(IrsSourceIds.USC_s465__c_5_B, "Qualified leasing group definition applies only to closely-held corporate controlled groups."),
      OutOfScopeBlock(IrsSourceIds.USC_s465__c_5_C, "Qualified leasing member definition applies only to closely-held corporate controlled groups."),
      OutOfScopeBlock(IrsSourceIds.USC_s465__c_6, "Equipment leasing definitions under § 465(c)(6) apply only to closely-held C corporations."),
      OutOfScopeBlock(IrsSourceIds.USC_s465__c_7_B, "Qualified C corporation definition applies only to corporate active-business exemption (isQualifiedCCorpException)."),
      OutOfScopeBlock(IrsSourceIds.USC_s465__c_7_C, "Qualifying business 3-employee/15%-deduction test applies only to closely-held C corporations."),
      OutOfScopeBlock(IrsSourceIds.USC_s465__c_7_D_cont, "Corporate partner proportionate share continuation clause applies only to closely-held C corporations."),
      OutOfScopeBlock(IrsSourceIds.USC_s465__c_7_D_cont2, "Property contribution valuation rule applies only to § 465(c)(7) corporate active-business exemption."),
      OutOfScopeBlock(IrsSourceIds.USC_s465__c_7_D_i, "Corporate partner look-through rule applies only to closely-held C corporations."),
      OutOfScopeBlock(IrsSourceIds.USC_s465__c_7_D_ii, "Qualified corporate partner definition applies only to closely-held C corporations."),
      OutOfScopeBlock(IrsSourceIds.USC_s465__c_7_D_iii, "Owner-employee compensation exclusion applies only to closely-held C corporation § 465(c)(7) tests."),
      OutOfScopeBlock(IrsSourceIds.USC_s465__c_7_D_iv, "Special rule for banks applies only to closely-held C corporation § 465(c)(7) tests."),
      OutOfScopeBlock(IrsSourceIds.USC_s465__c_7_D_v, "Special rule for life insurance companies applies only to closely-held C corporation § 465(c)(7) tests."),
      OutOfScopeBlock(IrsSourceIds.USC_s465__c_7_E, "Definitions heading under § 465(c)(7)(E) applies only to closely-held C corporations."),
      OutOfScopeBlock(IrsSourceIds.USC_s465__c_7_E_i, "Non-owner employee definition applies only to closely-held C corporation § 465(c)(7) tests."),
      OutOfScopeBlock(IrsSourceIds.USC_s465__c_7_E_ii, "Excluded business definition applies only to closely-held C corporation § 465(c)(7) tests."),
      OutOfScopeBlock(IrsSourceIds.USC_s465__c_7_E_iii, "Communications industry special rules apply only to closely-held C corporation § 465(c)(7) tests."),
      OutOfScopeBlock(IrsSourceIds.USC_s465__c_7_F, "Affiliated group single-taxpayer treatment applies only to consolidated C corporation groups."),
      OutOfScopeBlock(IrsSourceIds.USC_s465__c_7_G, "Affiliated group personal-holding-company loss restriction applies only to corporate groups.")
    ]
  }

  function Coverage(): ModuleCoverage {
    ModuleCoverage(
      "IRC_465_AtRisk",
      [IrsSourceIds.SEC_USC_s465],
      ClauseCitations(),
      OutOfScopeBlocks()
    )
  }
}
