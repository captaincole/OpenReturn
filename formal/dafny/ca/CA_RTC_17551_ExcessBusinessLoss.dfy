/*
 * Blind Pass-1 Statute-Up Return Checker:
 *   California R&TC § 17551 (Subchapter E Conformity) &
 *   2025 FTB Form 3461 — California Limitation on Business Losses
 *
 * Strict blindness sources:
 *   - formal/dafny/packets/ca/CA_RTC_17551_ExcessBusinessLoss.md
 *   - formal/dafny/shared/TaxCore.dfy
 *   - formal/dafny/CONFLICTS.md
 *
 * Note on packet coverage:
 *   Part 1 of the blind packet contains verbatim R&TC § 17551(a)-(h) (Subchapter E
 *   accounting periods and methods conformity). It does NOT contain verbatim statutory
 *   text for IRC § 461(l) conformity / AB 85 / SB 167 / SB 175 / CA NOL suspension
 *   (e.g., R&TC § 17560.5 or § 17276.*). All excess business loss thresholds, carryover
 *   rules, line arithmetic, and exclusions below trace strictly to Part 2 (2025 FTB
 *   Form 3461 face and instructions) and Part 1's § 17551(a) Subchapter E hook.
 *
 * Exact integer arithmetic only (`Dollars = int`). Zero `assume`, `{:verify false}`,
 * `expect`, or `real`.
 */

include "../shared/TaxCore.dfy"
include "CaSourceIds.dfy"

module CA_RTC_17551_ExcessBusinessLoss {
  import opened TaxCore
  import CaSourceIds

  // =========================================================================
  // 1. Domain Types & Statutory Constants
  // =========================================================================

  datatype TaxpayerKind =
    | IndividualOrJoint
    | TrustIRC511

  datatype ReturnForm =
    | Form540
    | Form540NR
    | Form541
    | Form541QFT
    | Form109Trust

  // Schedule CA (540) column arithmetic: col A - col B + col C
  // Source: ca-3461-face-2025::sec::face-part-i::b01
  // For non-540 returns (540NR, 541, 541-QFT, 109), put direct line amount in colA and 0 in colB/colC.
  datatype SchCALine = SchCALine(
    colA: Dollars,
    colB: Dollars,
    colC: Dollars
  )

  // TY 2025 California thresholds
  // Source: ca-3461-face-2025::sec::face-part-iii::b01
  //         ca-3461-inst-2025::sec::excess-business-loss-limitation::b01
  //         ca-3461-inst-2025::sec::b-who-must-file::b01
  //         ca-3461-inst-2025::sec::c-definitions::b01
  const THRESHOLD_SINGLE_2025: Dollars := 313000
  const THRESHOLD_MFJ_2025: Dollars := 626000

  // Capital loss limit cited in Form 3461 line 11 instruction Note
  // Source: ca-3461-inst-2025::sec::line-11::b01
  const CAP_LOSS_LIMIT_STD: Dollars := 3000
  const CAP_LOSS_LIMIT_MFS: Dollars := 1500

  // =========================================================================
  // 2. Conflict & Ambiguity Annotations (Single Source of Truth)
  // =========================================================================

  datatype CarryoverDeductionRule =
    | AllowCarryoverUpToIncomePlusThreshold
    | AllowCarryoverUpToBusinessIncomeOnly

  datatype QssThresholdRule =
    | QssUsesSingleThreshold313k
    | QssUsesJointThreshold626k

  datatype Line11CapLossRule =
    | Flat3000PerInstruction
    | HalveTo1500ForMFS

  datatype AttachTriggerRule =
    | AttachWhenLine16Negative
    | AttachWhenCurrentYearLossExceedsThreshold

  const ACTIVE_CARRYOVER_14B_RULE: RuleChoice<CarryoverDeductionRule> := RuleChoice(
    "CA3461-CARRYOVER-14B-VS-15",
    AllowCarryoverUpToIncomePlusThreshold,
    AllowCarryoverUpToBusinessIncomeOnly,
    CaSourceIds.CORPUS_ca_3461_inst_2025__line_15__b01 + "; " + CaSourceIds.CORPUS_ca_3461_inst_2025__line_16__b01,
    CaSourceIds.CORPUS_ca_3461_inst_2025__line_14b__b01,
    "Narrow conflict zone when line 14b < 0 and 0 <= line 14a < -line 14b. Literal line-14b text allows carryover up to line 14a only while line 16 carries forward only -(line 14a + line 14b + threshold), permanently destroying up to threshold of carryover loss. Allowing Min(-line 14b, line 14a + threshold) matches line 15 for line 14a < 0, matches line 14b for full offset (line 14a >= -line 14b), and preserves exact loss conservation with line 16."
  )

  const ACTIVE_QSS_THRESHOLD_RULE: RuleChoice<QssThresholdRule> := RuleChoice(
    "CA3461-FILING-THRESHOLD-QSS",
    QssUsesSingleThreshold313k,
    QssUsesJointThreshold626k,
    CaSourceIds.CORPUS_ca_3461_inst_2025__c_definitions__b01,
    CaSourceIds.CORPUS_ca_3461_inst_2025__c_definitions__b01,
    "Form 3461 face and instructions state '$313,000 ($626,000 for married/RDP taxpayers filing a joint return)' without mentioning Qualifying Surviving Spouse (QSS). Literal reading grants $626,000 only to MFJ/RDP joint returns and $313,000 to all other statuses including QSS; requires CPA/statutory confirmation under R&TC § 17046/§ 17560.5 (not in packet)."
  )

  const ACTIVE_LINE11_CAP_LOSS_RULE: RuleChoice<Line11CapLossRule> := RuleChoice(
    "CA3461-LINE11-CAP-LOSS-MFS",
    HalveTo1500ForMFS,
    Flat3000PerInstruction,
    "26 U.S.C. § 1211(b)(1); " + CaSourceIds.CA_RTC_s18151__text + "; " + CaSourceIds.CORPUS_ca_540_sched_d_face_2025__face_page_4__b01,
    CaSourceIds.CORPUS_ca_3461_inst_2025__line_11__b01,
    "Neon High web adjudication (FLIP_DEFAULT): 26 U.S.C. § 1211(b)(1), incorporated by Cal. R&TC § 18151 and enforced on 2025 CA Schedule D (540) Line 9, caps MFS net capital loss on Line 3 at -$1,500. Adding back $3,000 on Form 3461 Line 11 would over-reverse the capital loss by $1,500 and create a phantom trade-or-business loss deduction."
  )

  const ACTIVE_ATTACH_TRIGGER_RULE: RuleChoice<AttachTriggerRule> := RuleChoice(
    "CA3461-ATTACH-WITH-CARRYOVER",
    AttachWhenLine16Negative,
    AttachWhenCurrentYearLossExceedsThreshold,
    CaSourceIds.CORPUS_ca_3461_face_2025__face_part_iii__b01,
    CaSourceIds.CORPUS_ca_3461_inst_2025__b_who_must_file__b01,
    "When prior-year carryover on line 14b pushes line 16 below zero even though current-year line 14a alone does not exceed the threshold, face Part III requires reporting line 16 (and line 17 if applicable) on Form 3461, whereas 'Who Must File' summarizes the trigger as net trade/business losses exceeding $313,000/$626,000. Face Part III governs so carryover returns stay reconcilable."
  )

  function ConflictRecords(): seq<RuleConflictRecord> {
    [
      RuleConflictRecord(
        ACTIVE_CARRYOVER_14B_RULE.id,
        "CA_RTC_17551_ExcessBusinessLoss",
        "partial_conflict",
        "AllowCarryoverUpToIncomePlusThreshold",
        "AllowCarryoverUpToBusinessIncomeOnly",
        ACTIVE_CARRYOVER_14B_RULE.chosenSource,
        ACTIVE_CARRYOVER_14B_RULE.rejectedSource,
        "line 14b < 0 and 0 <= line 14a < -line 14b",
        ACTIVE_CARRYOVER_14B_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_QSS_THRESHOLD_RULE.id,
        "CA_RTC_17551_ExcessBusinessLoss",
        "partial_conflict",
        "QssUsesSingleThreshold313k",
        "QssUsesJointThreshold626k",
        ACTIVE_QSS_THRESHOLD_RULE.chosenSource,
        ACTIVE_QSS_THRESHOLD_RULE.rejectedSource,
        "filingStatus == QSS and taxpayerKind == IndividualOrJoint",
        ACTIVE_QSS_THRESHOLD_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_LINE11_CAP_LOSS_RULE.id,
        "CA_RTC_17551_ExcessBusinessLoss",
        "partial_conflict",
        "HalveTo1500ForMFS",
        "Flat3000PerInstruction",
        ACTIVE_LINE11_CAP_LOSS_RULE.chosenSource,
        ACTIVE_LINE11_CAP_LOSS_RULE.rejectedSource,
        "filingStatus == MFS and line3IsCapLossLimited",
        ACTIVE_LINE11_CAP_LOSS_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_ATTACH_TRIGGER_RULE.id,
        "CA_RTC_17551_ExcessBusinessLoss",
        "partial_conflict",
        "AttachWhenLine16Negative",
        "AttachWhenCurrentYearLossExceedsThreshold",
        ACTIVE_ATTACH_TRIGGER_RULE.chosenSource,
        ACTIVE_ATTACH_TRIGGER_RULE.rejectedSource,
        "line 14b < 0 and line 14a >= -threshold and line 14c < -threshold",
        ACTIVE_ATTACH_TRIGGER_RULE.reason
      )
    ]
  }

  datatype Policy = Policy(
    carryoverRule: CarryoverDeductionRule,
    qssThresholdRule: QssThresholdRule,
    line11CapLossRule: Line11CapLossRule,
    attachTriggerRule: AttachTriggerRule
  )

  const DEFAULT_POLICY: Policy := Policy(
    ACTIVE_CARRYOVER_14B_RULE.chosen,
    ACTIVE_QSS_THRESHOLD_RULE.chosen,
    ACTIVE_LINE11_CAP_LOSS_RULE.chosen,
    ACTIVE_ATTACH_TRIGGER_RULE.chosen
  )

  // =========================================================================
  // 3. Input Facts & Return Snapshot
  // =========================================================================

  datatype Facts = Facts(
    filingStatus: FilingStatus,
    taxpayerKind: TaxpayerKind,
    returnForm: ReturnForm,
    // ca-3461-inst-2025::sec::registered-domestic-partners::b01
    isCaliforniaRDPJoint: bool,

    // Ordering & transition prerequisites
    // ca-3461-inst-2025::sec::d-ordering-rules::b01
    atRiskRulesAppliedFirst: bool,
    passiveLossRulesAppliedFirst: bool,
    // ca-3461-inst-2025::sec::e-transition-rules::b01
    priorYearOtherLimitedLossesIncluded: bool,

    // Part I — Total Income/Loss Items
    // ca-3461-face-2025::sec::face-part-i::b01
    // ca-3461-inst-2025::sec::line-2::b01 .. line-8::b01
    line2BusinessIncome: SchCALine,
    line3CapitalGainLoss: SchCALine,
    line4OtherGainsLosses: SchCALine,
    line5SupplementalIncomeLoss: SchCALine,
    line6FarmIncomeLoss: SchCALine,
    line8OtherTradeOrBizIncomeLoss: Dollars,

    // Part II — Amounts NOT attributable to trade or business
    // ca-3461-face-2025::sec::face-part-ii::b01
    // ca-3461-inst-2025::sec::line-10::b01, line-11::b01
    nonBizOtherIncomeGain: Dollars,
    nonBizOtherLossesPositive: Dollars,

    // Employee wages and services performed exclusion
    // ca-3461-inst-2025::sec::wages-and-income-for-services-performed::b01
    // ca-3461-inst-2025::sec::c-definitions::b01
    // W-2 wages on Form 540 line 1a sit outside lines 1-8 and must never affect Part I/II/III.
    employeeWagesOutsidePartI: Dollars,
    // Any employee-service income or loss reported inside lines 1-8 must be backed out in Part II.
    employeeServiceIncomeInPartI: Dollars,
    employeeServiceLossInPartIPositive: Dollars,

    // Schedule D limited capital loss rule on line 11
    // ca-3461-inst-2025::sec::line-11::b01
    line3IsCapLossLimited: bool,
    bizCapitalLossMagOnSchD: Dollars,

    // Prior-year excess business loss carryover & prior-year addback
    // ca-3461-inst-2025::sec::line-14b::b01
    // ca-3461-inst-2025::sec::line-17::b01
    priorYearEBLCarryoverNeg: Dollars,       // Entered as negative number (<= 0)
    priorYearEBLIncomeAdjustment: Dollars    // Prior-year Sch CA line 8p col C (>= 0)
  )

  predicate ValidFacts(f: Facts) {
    f.nonBizOtherIncomeGain >= 0
    && f.nonBizOtherLossesPositive >= 0
    && f.employeeWagesOutsidePartI >= 0
    && f.employeeServiceIncomeInPartI >= 0
    && f.employeeServiceLossInPartIPositive >= 0
    && f.bizCapitalLossMagOnSchD >= 0
    && f.priorYearEBLCarryoverNeg <= 0
    && f.priorYearEBLIncomeAdjustment >= 0
    && (f.isCaliforniaRDPJoint ==> f.filingStatus == MFJ)
    && (f.taxpayerKind == TrustIRC511 ==> f.returnForm == Form109Trust)
  }

  datatype ReturnSnapshot = ReturnSnapshot(
    // Part I
    line1Reserved: Dollars,
    line2: Dollars,
    line3: Dollars,
    line4: Dollars,
    line5: Dollars,
    line6: Dollars,
    line7Reserved: Dollars,
    line8: Dollars,
    line9: Dollars,

    // Part II
    line10: Dollars,
    line11: Dollars,
    line12: Dollars,

    // Part III
    line13: Dollars,
    line14a: Dollars,
    line14b: Dollars,
    line14c: Dollars,
    line15Threshold: Dollars,
    line16: Dollars,
    line17: Dollars,

    // California return & carryover consequences
    mustAttachForm3461: bool,
    schCA8pColCAddback: Dollars,
    schCA8zColBCarryoverDed: Dollars,
    caEBLCarryforwardTo2026: Dollars,
    nolCarryoverFromEBL: Dollars,
    convertsToNOL: bool
  )

  // =========================================================================
  // 4. Clause-Atomic Statutory & Form Functions
  // =========================================================================

  // Subchapter E conformity hook (basis for California adopting federal accounting periods/methods
  // except as otherwise provided).
  // Source: ca-rtc-2025::sec::s17551::a
  predicate Clause_s17551_a_SubchapterEApplies() {
    true
  }

  // California nonconformity to CARES Act / ARPA / IRA changes to IRC § 461(l)
  // Source: ca-3461-inst-2025::sec::excess-business-loss-limitation::b01
  predicate Clause_Inst_CARES_ARPA_IRA_NonConforming() {
    true
  }

  // California RDP equivalence to spouse/married filing jointly
  // Source: ca-3461-inst-2025::sec::registered-domestic-partners::b01
  predicate Clause_Inst_RDP_TreatedAsMFJ(f: Facts) {
    f.isCaliforniaRDPJoint ==> f.filingStatus == MFJ
  }

  // Applicable return forms listed under Who Must File
  // Source: ca-3461-inst-2025::sec::b-who-must-file::b01
  predicate Clause_Inst_ApplicableForm(f: Facts) {
    match f.taxpayerKind
      case TrustIRC511 => f.returnForm == Form109Trust
      case IndividualOrJoint => f.returnForm != Form109Trust
  }

  // Ordering rule: at-risk -> passive activity loss (FTB 3801) -> excess business loss (FTB 3461)
  // Source: ca-3461-inst-2025::sec::d-ordering-rules::b01
  predicate Clause_Inst_OrderingRulesSatisfied(f: Facts) {
    f.atRiskRulesAppliedFirst && f.passiveLossRulesAppliedFirst
  }

  // Transition rule: prior-year losses limited under other provisions included in 2025 EBL
  // Source: ca-3461-inst-2025::sec::e-transition-rules::b01
  predicate Clause_Inst_TransitionRuleSatisfied(f: Facts) {
    f.priorYearOtherLimitedLossesIncluded
  }

  // Employee W-2 wages outside Part I are non-negative and excluded from Form 3461 trade/business loss
  // Source: ca-3461-inst-2025::sec::wages-and-income-for-services-performed::b01
  predicate Clause_Inst_WagesExcludedOutsidePartI(f: Facts) {
    f.employeeWagesOutsidePartI >= 0
  }

  // Schedule CA (540) column adjustment formula: col A - col B + col C
  // Source: ca-3461-face-2025::sec::face-part-i::b01
  function Clause_PartI_SchCAAdjustment(l: SchCALine): Dollars {
    l.colA - l.colB + l.colC
  }

  // --- Part I: Lines 1-9 ---
  // Source: ca-3461-face-2025::sec::face-part-i::b01
  function Clause_Face_Line1(): Dollars { 0 }

  // Source: ca-3461-face-2025::sec::face-part-i::b01; ca-3461-inst-2025::sec::line-2::b01
  function Clause_Face_Line2(f: Facts): Dollars {
    Clause_PartI_SchCAAdjustment(f.line2BusinessIncome)
  }

  // Source: ca-3461-face-2025::sec::face-part-i::b01; ca-3461-inst-2025::sec::line-3::b01
  function Clause_Face_Line3(f: Facts): Dollars {
    Clause_PartI_SchCAAdjustment(f.line3CapitalGainLoss)
  }

  // Source: ca-3461-face-2025::sec::face-part-i::b01; ca-3461-inst-2025::sec::line-4::b01
  function Clause_Face_Line4(f: Facts): Dollars {
    Clause_PartI_SchCAAdjustment(f.line4OtherGainsLosses)
  }

  // Source: ca-3461-face-2025::sec::face-part-i::b01; ca-3461-inst-2025::sec::line-5::b01
  function Clause_Face_Line5(f: Facts): Dollars {
    Clause_PartI_SchCAAdjustment(f.line5SupplementalIncomeLoss)
  }

  // Source: ca-3461-face-2025::sec::face-part-i::b01; ca-3461-inst-2025::sec::line-6::b01
  function Clause_Face_Line6(f: Facts): Dollars {
    Clause_PartI_SchCAAdjustment(f.line6FarmIncomeLoss)
  }

  // Source: ca-3461-face-2025::sec::face-part-i::b01
  function Clause_Face_Line7(): Dollars { 0 }

  // Source: ca-3461-face-2025::sec::face-part-i::b01; ca-3461-inst-2025::sec::line-8::b01
  function Clause_Face_Line8(f: Facts): Dollars {
    f.line8OtherTradeOrBizIncomeLoss
  }

  // Source: ca-3461-face-2025::sec::face-part-i::b01; ca-3461-inst-2025::sec::line-9::b01
  function Clause_Face_Line9(f: Facts): Dollars {
    Clause_Face_Line1()
    + Clause_Face_Line2(f)
    + Clause_Face_Line3(f)
    + Clause_Face_Line4(f)
    + Clause_Face_Line5(f)
    + Clause_Face_Line6(f)
    + Clause_Face_Line7()
    + Clause_Face_Line8(f)
  }

  // --- Part II: Lines 10-12 ---
  // Source: ca-3461-face-2025::sec::face-part-ii::b01; ca-3461-inst-2025::sec::line-10::b01
  // Employee services income reported in Part I is excluded from trade/business income.
  // Source: ca-3461-inst-2025::sec::wages-and-income-for-services-performed::b01
  //         ca-3461-inst-2025::sec::c-definitions::b01
  function Clause_Face_Line10(f: Facts): Dollars {
    f.nonBizOtherIncomeGain + f.employeeServiceIncomeInPartI
  }

  // Capital loss cap for line 11 Note
  // Source: ca-3461-inst-2025::sec::line-11::b01
  function Clause_Line11_CapLossLimit(f: Facts, p: Policy): Dollars {
    if f.filingStatus == MFS && p.line11CapLossRule == HalveTo1500ForMFS then
      CAP_LOSS_LIMIT_MFS
    else
      CAP_LOSS_LIMIT_STD
  }

  // Non-business capital loss from Schedule D when line 3 is limited to ($3,000) [or ($1,500) under MFS reading]
  // - If biz capital loss magnitude < limit: enter (limit - bizCapitalLossMagOnSchD)
  // - If biz capital loss magnitude >= limit: enter 0
  // Source: ca-3461-inst-2025::sec::line-11::b01
  function Clause_Inst_Line11_SchDCapLossAdj(f: Facts, p: Policy): Dollars {
    if !f.line3IsCapLossLimited then
      0
    else
      Pos(Clause_Line11_CapLossLimit(f, p) - f.bizCapitalLossMagOnSchD)
  }

  // Line 11: Non-business losses/deductions entered as a POSITIVE number.
  // Source: ca-3461-face-2025::sec::face-part-ii::b01; ca-3461-inst-2025::sec::line-11::b01
  // Employee service deductions/losses in Part I are excluded as non-trade-or-business.
  // Source: ca-3461-inst-2025::sec::c-definitions::b01
  function Clause_Face_Line11(f: Facts, p: Policy): Dollars {
    f.nonBizOtherLossesPositive
    + f.employeeServiceLossInPartIPositive
    + Clause_Inst_Line11_SchDCapLossAdj(f, p)
  }

  // Line 12: Subtract line 11 from line 10.
  // Source: ca-3461-face-2025::sec::face-part-ii::b01; ca-3461-inst-2025::sec::line-12::b01
  function Clause_Face_Line12(f: Facts, p: Policy): Dollars {
    Clause_Face_Line10(f) - Clause_Face_Line11(f, p)
  }

  // --- Part III: Lines 13-17 ---
  // Line 13: Negate line 12 (negative -> positive, positive -> negative).
  // Source: ca-3461-face-2025::sec::face-part-iii::b01
  function Clause_Face_Line13(f: Facts, p: Policy): Dollars {
    -Clause_Face_Line12(f, p)
  }

  // Line 14a: Add line 9 and line 13 (net current-year trade or business income/(loss)).
  // Source: ca-3461-face-2025::sec::face-part-iii::b01; ca-3461-inst-2025::sec::line-14a::b01
  function Clause_Face_Line14a(f: Facts, p: Policy): Dollars {
    Clause_Face_Line9(f) + Clause_Face_Line13(f, p)
  }

  // Line 14b: Prior years (2019-2024) excess business losses carryover, entered as negative number.
  // Source: ca-3461-face-2025::sec::face-part-iii::b01; ca-3461-inst-2025::sec::line-14b::b01
  function Clause_Face_Line14b(f: Facts): Dollars {
    f.priorYearEBLCarryoverNeg
  }

  // Line 14c: Add line 14a and line 14b.
  // Source: ca-3461-face-2025::sec::face-part-iii::b01; ca-3461-inst-2025::sec::line-14c::b01
  function Clause_Face_Line14c(f: Facts, p: Policy): Dollars {
    Clause_Face_Line14a(f, p) + Clause_Face_Line14b(f)
  }

  // Line 15: TY 2025 California threshold amount.
  // - IRC § 511 trusts: $313,000
  // - Married/RDP filing jointly: $626,000
  // - Single, MFS, HOH (and QSS under literal instruction text): $313,000
  // Source: ca-3461-face-2025::sec::face-part-iii::b01
  //         ca-3461-inst-2025::sec::b-who-must-file::b01
  //         ca-3461-inst-2025::sec::c-definitions::b01
  function Clause_Face_Line15_Threshold(f: Facts, p: Policy): Dollars {
    if f.taxpayerKind == TrustIRC511 then
      THRESHOLD_SINGLE_2025
    else if f.filingStatus == MFJ then
      THRESHOLD_MFJ_2025
    else if f.filingStatus == QSS && p.qssThresholdRule == QssUsesJointThreshold626k then
      THRESHOLD_MFJ_2025
    else
      THRESHOLD_SINGLE_2025
  }

  // Line 16: Add line 14c and line 15; enter negative result, or 0 if >= 0 (no EBL).
  // Source: ca-3461-face-2025::sec::face-part-iii::b01; ca-3461-inst-2025::sec::line-16::b01
  function Clause_Face_Line16(f: Facts, p: Policy): Dollars {
    var raw16 := Clause_Face_Line14c(f, p) + Clause_Face_Line15_Threshold(f, p);
    if raw16 < 0 then raw16 else 0
  }

  // Excess business loss carryforward to 2026 (positive magnitude of line 16).
  // Treated as CA excess business loss carryover, NOT an NOL carryover.
  // Source: ca-3461-inst-2025::sec::a-purpose::b01; ca-3461-inst-2025::sec::line-16::b01
  function Clause_CA_EBLCarryforward2026(f: Facts, p: Policy): Dollars {
    -Clause_Face_Line16(f, p)
  }

  // Line 17: When line 14b < 0, reduce |line 16| by prior-year EBL adjustment included as income.
  // If |line 16| <= prior-year adjustment, result is 0.
  // Source: ca-3461-face-2025::sec::face-part-iii::b02; ca-3461-inst-2025::sec::line-17::b01
  function Clause_Face_Line17(f: Facts, p: Policy): Dollars {
    if Clause_Face_Line14b(f) < 0 then
      Pos((-Clause_Face_Line16(f, p)) - f.priorYearEBLIncomeAdjustment)
    else
      0
  }

  // Schedule CA (540), Part I, Section B, line 8p, column C (2025 EBL adjustment added as income).
  // - If line 14b == 0: positive magnitude of line 16 (0 if no excess business loss).
  // - If line 14b < 0: line 17 amount (positive, or 0 if no adjustment).
  // Source: ca-3461-face-2025::sec::face-part-iii::b01; ca-3461-face-2025::sec::face-part-iii::b02
  //         ca-3461-inst-2025::sec::line-16::b01; ca-3461-inst-2025::sec::line-16::b02
  //         ca-3461-inst-2025::sec::line-17::b01
  function Clause_SchCA8pColC_Addback(f: Facts, p: Policy): Dollars {
    if Clause_Face_Line14b(f) == 0 then
      -Clause_Face_Line16(f, p)
    else
      Clause_Face_Line17(f, p)
  }

  // Schedule CA (540/540NR), line 8z, column B: prior-year EBL carryover deduction allowed in 2025.
  // Source: ca-3461-inst-2025::sec::line-14b::b01
  //         ca-3461-inst-2025::sec::adjustments::b01
  //         ca-3461-inst-2025::sec::line-15::b01
  function Clause_CarryoverDed_FromValues(
    line14a: Dollars,
    line14bNeg: Dollars,
    threshold: Dollars,
    rule: CarryoverDeductionRule
  ): Dollars {
    var carryMag := -line14bNeg;
    if carryMag <= 0 then
      0
    else if line14a >= 0 then
      match rule
        case AllowCarryoverUpToIncomePlusThreshold => Min(carryMag, Pos(line14a + threshold))
        case AllowCarryoverUpToBusinessIncomeOnly => Min(carryMag, line14a)
    else
      var currLossMag := -line14a;
      if currLossMag <= threshold then
        Min(carryMag, threshold - currLossMag)
      else
        0
  }

  function Clause_SchCA8zColB_CarryoverDed(f: Facts, p: Policy): Dollars {
    Clause_CarryoverDed_FromValues(
      Clause_Face_Line14a(f, p),
      Clause_Face_Line14b(f),
      Clause_Face_Line15_Threshold(f, p),
      p.carryoverRule
    )
  }

  // Whether Form FTB 3461 must be attached to the California tax return.
  // Source: ca-3461-face-2025::sec::face-part-iii::b01
  //         ca-3461-inst-2025::sec::b-who-must-file::b01
  function Clause_MustAttachForm3461(f: Facts, p: Policy): bool {
    match p.attachTriggerRule
      case AttachWhenLine16Negative => Clause_Face_Line16(f, p) < 0
      case AttachWhenCurrentYearLossExceedsThreshold =>
        Clause_Face_Line14a(f, p) < -Clause_Face_Line15_Threshold(f, p)
  }

  // California divergence from federal IRC § 461(l):
  // Disallowed excess business loss is carried forward as a CA excess business loss carryover,
  // NOT converted into a Net Operating Loss (NOL) carryover.
  // Source: ca-3461-inst-2025::sec::a-purpose::b01; ca-3461-inst-2025::sec::line-16::b01
  function Clause_CA_NOLCarryoverFromEBL(): Dollars { 0 }
  function Clause_CA_ConvertsToNOL(): bool { false }

  // =========================================================================
  // 5. Declarative Compliance Predicate
  // =========================================================================

  predicate ReturnObeys_CA3461(f: Facts, p: Policy, r: ReturnSnapshot) {
    Clause_s17551_a_SubchapterEApplies()
    && Clause_Inst_CARES_ARPA_IRA_NonConforming()
    && Clause_Inst_RDP_TreatedAsMFJ(f)
    && Clause_Inst_ApplicableForm(f)
    && Clause_Inst_OrderingRulesSatisfied(f)
    && Clause_Inst_TransitionRuleSatisfied(f)
    && Clause_Inst_WagesExcludedOutsidePartI(f)
    && r.line1Reserved == Clause_Face_Line1()
    && r.line2 == Clause_Face_Line2(f)
    && r.line3 == Clause_Face_Line3(f)
    && r.line4 == Clause_Face_Line4(f)
    && r.line5 == Clause_Face_Line5(f)
    && r.line6 == Clause_Face_Line6(f)
    && r.line7Reserved == Clause_Face_Line7()
    && r.line8 == Clause_Face_Line8(f)
    && r.line9 == Clause_Face_Line9(f)
    && r.line10 == Clause_Face_Line10(f)
    && r.line11 == Clause_Face_Line11(f, p)
    && r.line12 == Clause_Face_Line12(f, p)
    && r.line13 == Clause_Face_Line13(f, p)
    && r.line14a == Clause_Face_Line14a(f, p)
    && r.line14b == Clause_Face_Line14b(f)
    && r.line14c == Clause_Face_Line14c(f, p)
    && r.line15Threshold == Clause_Face_Line15_Threshold(f, p)
    && r.line16 == Clause_Face_Line16(f, p)
    && r.line17 == Clause_Face_Line17(f, p)
    && r.mustAttachForm3461 == Clause_MustAttachForm3461(f, p)
    && r.schCA8pColCAddback == Clause_SchCA8pColC_Addback(f, p)
    && r.schCA8zColBCarryoverDed == Clause_SchCA8zColB_CarryoverDed(f, p)
    && r.caEBLCarryforwardTo2026 == Clause_CA_EBLCarryforward2026(f, p)
    && r.nolCarryoverFromEBL == Clause_CA_NOLCarryoverFromEBL()
    && r.convertsToNOL == Clause_CA_ConvertsToNOL()
  }

  // =========================================================================
  // 6. Runtime Checker Helpers & Check_CA3461
  // =========================================================================

  function CheckEq(clause: string, reason: string, expected: Dollars, actual: Dollars): seq<ClauseViolation>
    ensures |CheckEq(clause, reason, expected, actual)| == 0 <==> actual == expected
  {
    if actual == expected then
      []
    else
      [ClauseViolation("CA_RTC_17551_FTB_3461", clause, reason, expected, actual)]
  }

  function CheckCond(clause: string, reason: string, ok: bool): seq<ClauseViolation>
    ensures |CheckCond(clause, reason, ok)| == 0 <==> ok
  {
    if ok then
      []
    else
      [ClauseViolation("CA_RTC_17551_FTB_3461", clause, reason, 1, 0)]
  }

  function CheckBoolEq(clause: string, reason: string, expected: bool, actual: bool): seq<ClauseViolation>
    ensures |CheckBoolEq(clause, reason, expected, actual)| == 0 <==> actual == expected
  {
    if actual == expected then
      []
    else
      [ClauseViolation(
        "CA_RTC_17551_FTB_3461",
        clause,
        reason,
        if expected then 1 else 0,
        if actual then 1 else 0
      )]
  }

  function Check_CA3461(f: Facts, p: Policy, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_CA3461(f, p, r)| == 0 <==> ReturnObeys_CA3461(f, p, r)
  {
    CheckCond(CaSourceIds.CORPUS_ca_3461_inst_2025__registered_domestic_partners__b01, "RDP joint filer must use MFJ filing status", Clause_Inst_RDP_TreatedAsMFJ(f))
    + CheckCond(CaSourceIds.CORPUS_ca_3461_inst_2025__b_who_must_file__b01, "Return form must match taxpayer kind (IRC § 511 trusts file Form 109)", Clause_Inst_ApplicableForm(f))
    + CheckCond(CaSourceIds.CORPUS_ca_3461_inst_2025__d_ordering_rules__b01, "At-risk and passive activity loss rules must be applied before Form 3461", Clause_Inst_OrderingRulesSatisfied(f))
    + CheckCond(CaSourceIds.CORPUS_ca_3461_inst_2025__e_transition_rules__b01, "Prior-year losses limited under other provisions must be included in 2025 EBL", Clause_Inst_TransitionRuleSatisfied(f))
    + CheckCond(CaSourceIds.CORPUS_ca_3461_inst_2025__wages_and_income_for_services_performed__b01, "Employee W-2 wages outside Part I must be non-negative and excluded from Form 3461", Clause_Inst_WagesExcludedOutsidePartI(f))
    + CheckEq(CaSourceIds.CORPUS_ca_3461_face_2025__face_part_i__b01 + "#L1", "Line 1 is reserved for future use and must be 0", Clause_Face_Line1(), r.line1Reserved)
    + CheckEq(CaSourceIds.CORPUS_ca_3461_face_2025__face_part_i__b01 + "#L2", "Line 2 business income/loss must equal Sch CA col A - col B + col C", Clause_Face_Line2(f), r.line2)
    + CheckEq(CaSourceIds.CORPUS_ca_3461_face_2025__face_part_i__b01 + "#L3", "Line 3 capital gain/loss must equal Sch CA col A - col B + col C", Clause_Face_Line3(f), r.line3)
    + CheckEq(CaSourceIds.CORPUS_ca_3461_face_2025__face_part_i__b01 + "#L4", "Line 4 other gains/losses must equal Sch CA col A - col B + col C", Clause_Face_Line4(f), r.line4)
    + CheckEq(CaSourceIds.CORPUS_ca_3461_face_2025__face_part_i__b01 + "#L5", "Line 5 supplemental income/loss must equal Sch CA col A - col B + col C", Clause_Face_Line5(f), r.line5)
    + CheckEq(CaSourceIds.CORPUS_ca_3461_face_2025__face_part_i__b01 + "#L6", "Line 6 farm income/loss must equal Sch CA col A - col B + col C", Clause_Face_Line6(f), r.line6)
    + CheckEq(CaSourceIds.CORPUS_ca_3461_face_2025__face_part_i__b01 + "#L7", "Line 7 is reserved for future use and must be 0", Clause_Face_Line7(), r.line7Reserved)
    + CheckEq(CaSourceIds.CORPUS_ca_3461_inst_2025__line_8__b01, "Line 8 other trade or business income/gain/loss mismatch", Clause_Face_Line8(f), r.line8)
    + CheckEq(CaSourceIds.CORPUS_ca_3461_inst_2025__line_9__b01, "Line 9 must combine lines 1 through 8", Clause_Face_Line9(f), r.line9)
    + CheckEq(CaSourceIds.CORPUS_ca_3461_inst_2025__line_10__b01, "Line 10 must equal non-business income/gain (including any employee-service income reported in Part I)", Clause_Face_Line10(f), r.line10)
    + CheckEq(CaSourceIds.CORPUS_ca_3461_inst_2025__line_11__b01, "Line 11 must equal positive non-business losses including employee-service losses and Sch D limited cap loss adjustment", Clause_Face_Line11(f, p), r.line11)
    + CheckEq(CaSourceIds.CORPUS_ca_3461_inst_2025__line_12__b01, "Line 12 must equal line 10 minus line 11", Clause_Face_Line12(f, p), r.line12)
    + CheckEq(CaSourceIds.CORPUS_ca_3461_face_2025__face_part_iii__b01 + "#L13", "Line 13 must equal negated line 12", Clause_Face_Line13(f, p), r.line13)
    + CheckEq(CaSourceIds.CORPUS_ca_3461_inst_2025__line_14a__b01, "Line 14a must equal line 9 plus line 13", Clause_Face_Line14a(f, p), r.line14a)
    + CheckEq(CaSourceIds.CORPUS_ca_3461_inst_2025__line_14b__b01, "Line 14b must equal prior-year excess business loss carryover (negative)", Clause_Face_Line14b(f), r.line14b)
    + CheckEq(CaSourceIds.CORPUS_ca_3461_inst_2025__line_14c__b01, "Line 14c must equal line 14a plus line 14b", Clause_Face_Line14c(f, p), r.line14c)
    + CheckEq(CaSourceIds.CORPUS_ca_3461_inst_2025__c_definitions__b01, "Line 15 threshold must be $313,000 ($626,000 MFJ/RDP joint; $313,000 IRC § 511 trust)", Clause_Face_Line15_Threshold(f, p), r.line15Threshold)
    + CheckEq(CaSourceIds.CORPUS_ca_3461_inst_2025__line_16__b01, "Line 16 must equal negative excess business loss (line 14c + line 15), or 0 if >= 0", Clause_Face_Line16(f, p), r.line16)
    + CheckEq(CaSourceIds.CORPUS_ca_3461_inst_2025__line_17__b01, "Line 17 must equal Pos(|line 16| - priorYearEBLIncomeAdjustment) when line 14b < 0, else 0", Clause_Face_Line17(f, p), r.line17)
    + CheckBoolEq(CaSourceIds.CORPUS_ca_3461_face_2025__face_part_iii__b01 + "#attach", "Form 3461 attachment flag mismatch", Clause_MustAttachForm3461(f, p), r.mustAttachForm3461)
    + CheckEq(CaSourceIds.CORPUS_ca_3461_inst_2025__line_16__b01 + "#8p", "Schedule CA line 8p col C income addback mismatch", Clause_SchCA8pColC_Addback(f, p), r.schCA8pColCAddback)
    + CheckEq(CaSourceIds.CORPUS_ca_3461_inst_2025__line_15__b01 + "#8z", "Schedule CA line 8z col B prior-year carryover deduction mismatch", Clause_SchCA8zColB_CarryoverDed(f, p), r.schCA8zColBCarryoverDed)
    + CheckEq(CaSourceIds.CORPUS_ca_3461_inst_2025__line_16__b01 + "#cf", "2026 California excess business loss carryforward must equal -line 16", Clause_CA_EBLCarryforward2026(f, p), r.caEBLCarryforwardTo2026)
    + CheckEq(CaSourceIds.CORPUS_ca_3461_inst_2025__a_purpose__b01 + "#nol0", "California does not convert excess business loss to an NOL carryover", Clause_CA_NOLCarryoverFromEBL(), r.nolCarryoverFromEBL)
    + CheckBoolEq(CaSourceIds.CORPUS_ca_3461_inst_2025__a_purpose__b01 + "#nol", "California excess business loss never converts to NOL", Clause_CA_ConvertsToNOL(), r.convertsToNOL)
  }

  function Check_CA3461_Default(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_CA3461_Default(f, r)| == 0 <==> ReturnObeys_CA3461(f, DEFAULT_POLICY, r)
  {
    Check_CA3461(f, DEFAULT_POLICY, r)
  }

  // =========================================================================
  // 7. Machine-Checked Z3 Theorems (Lemmas)
  // =========================================================================

  // Theorem 1: Uniqueness (no loophole — at most one compliant return exists for given Facts & Policy)
  lemma Lemma_ReturnObeys_Unique(f: Facts, p: Policy, r1: ReturnSnapshot, r2: ReturnSnapshot)
    requires ReturnObeys_CA3461(f, p, r1)
    requires ReturnObeys_CA3461(f, p, r2)
    ensures r1 == r2
  {}

  // Theorem 2: Soundness & Completeness wrapper for Check_CA3461
  lemma Lemma_Check_SoundAndComplete(f: Facts, p: Policy, r: ReturnSnapshot)
    ensures |Check_CA3461(f, p, r)| == 0 <==> ReturnObeys_CA3461(f, p, r)
  {}

  // Theorem 3: Non-negativity and statutory bounds
  lemma Lemma_ExcessBusinessLoss_Bounds(f: Facts, p: Policy)
    requires ValidFacts(f)
    ensures Clause_Face_Line15_Threshold(f, p) == THRESHOLD_SINGLE_2025
            || Clause_Face_Line15_Threshold(f, p) == THRESHOLD_MFJ_2025
    ensures Clause_Face_Line16(f, p) <= 0
    ensures Clause_CA_EBLCarryforward2026(f, p) >= 0
    ensures Clause_Face_Line17(f, p) >= 0
    ensures Clause_SchCA8pColC_Addback(f, p) >= 0
    ensures Clause_SchCA8zColB_CarryoverDed(f, p) >= 0
    ensures Clause_SchCA8zColB_CarryoverDed(f, p) <= -Clause_Face_Line14b(f)
  {}

  // Theorem 4: Zero excess business loss when total net business loss <= threshold
  lemma Lemma_ZeroExcessWhenLossWithinThreshold(f: Facts, p: Policy)
    requires ValidFacts(f)
    requires Clause_Face_Line14c(f, p) >= -Clause_Face_Line15_Threshold(f, p)
    ensures Clause_Face_Line16(f, p) == 0
    ensures Clause_CA_EBLCarryforward2026(f, p) == 0
    ensures Clause_Face_Line17(f, p) == 0
    ensures Clause_SchCA8pColC_Addback(f, p) == 0
  {}

  // Theorem 5: California carryover never converts to NOL
  lemma Lemma_CA_NeverConvertsToNOL(f: Facts, p: Policy, r: ReturnSnapshot)
    requires ReturnObeys_CA3461(f, p, r)
    ensures !r.convertsToNOL
    ensures r.nolCarryoverFromEBL == 0
    ensures r.caEBLCarryforwardTo2026 == -r.line16
  {}

  // Theorem 6: Exact loss conservation under AllowCarryoverUpToIncomePlusThreshold
  // Total loss (current-year net loss + prior-year carryover) equals
  // current-year loss allowed + prior carryover allowed on Sch CA 8z col B + carryforward to 2026.
  lemma Lemma_CA_Carryover_LossConservation(f: Facts, p: Policy)
    requires ValidFacts(f)
    requires p.carryoverRule == AllowCarryoverUpToIncomePlusThreshold
    ensures
      Pos(-Clause_Face_Line14a(f, p)) + (-Clause_Face_Line14b(f))
      == Min(Pos(-Clause_Face_Line14a(f, p)), Clause_Face_Line15_Threshold(f, p))
         + Clause_SchCA8zColB_CarryoverDed(f, p)
         + Clause_CA_EBLCarryforward2026(f, p)
  {
    var a := Clause_Face_Line14a(f, p);
    var b := Clause_Face_Line14b(f);
    var t := Clause_Face_Line15_Threshold(f, p);
    assert b <= 0 && t > 0;
    if a >= 0 {
      assert Pos(-a) == 0;
    } else if -a <= t {
      assert Pos(-a) == -a;
      assert Min(-a, t) == -a;
    } else {
      assert Pos(-a) == -a;
      assert Min(-a, t) == t;
      assert a + b + t < 0;
    }
  }

  // Theorem 7: Employee W-2 wages outside Part I have zero effect on CA Form 3461 calculations
  lemma Lemma_EmployeeWages_Excluded(f: Facts, p: Policy, newWages: Dollars)
    ensures
      var f2 := f.(employeeWagesOutsidePartI := newWages);
      Clause_Face_Line14a(f2, p) == Clause_Face_Line14a(f, p)
      && Clause_Face_Line16(f2, p) == Clause_Face_Line16(f, p)
      && Clause_SchCA8pColC_Addback(f2, p) == Clause_SchCA8pColC_Addback(f, p)
      && Clause_SchCA8zColB_CarryoverDed(f2, p) == Clause_SchCA8zColB_CarryoverDed(f, p)
      && Clause_CA_EBLCarryforward2026(f2, p) == Clause_CA_EBLCarryforward2026(f, p)
  {}

  // Theorem 8: Line 11 employee-service loss/income backing out cancels Part I inclusion identically
  lemma Lemma_EmployeeServiceInPartI_Neutralized(f: Facts, p: Policy, svcInc: Dollars, svcLossPos: Dollars)
    requires svcInc >= 0 && svcLossPos >= 0
    ensures
      var f2 := f.(
        line8OtherTradeOrBizIncomeLoss := f.line8OtherTradeOrBizIncomeLoss + svcInc - svcLossPos,
        employeeServiceIncomeInPartI := f.employeeServiceIncomeInPartI + svcInc,
        employeeServiceLossInPartIPositive := f.employeeServiceLossInPartIPositive + svcLossPos
      );
      Clause_Face_Line14a(f2, p) == Clause_Face_Line14a(f, p)
      && Clause_Face_Line16(f2, p) == Clause_Face_Line16(f, p)
  {}

  // Theorem 9: Divergence & Boundary lemmas for CA3461-CARRYOVER-14B-VS-15
  lemma Lemma_Carryover14b_DivergesAt100kIncome()
    ensures
      Clause_CarryoverDed_FromValues(100000, -500000, THRESHOLD_SINGLE_2025, AllowCarryoverUpToIncomePlusThreshold) == 413000
      && Clause_CarryoverDed_FromValues(100000, -500000, THRESHOLD_SINGLE_2025, AllowCarryoverUpToBusinessIncomeOnly) == 100000
      && Clause_CarryoverDed_FromValues(100000, -500000, THRESHOLD_SINGLE_2025, AllowCarryoverUpToIncomePlusThreshold)
         != Clause_CarryoverDed_FromValues(100000, -500000, THRESHOLD_SINGLE_2025, AllowCarryoverUpToBusinessIncomeOnly)
  {}

  lemma Lemma_Carryover14b_AgreesOutsideConflictZone(
    line14a: Dollars,
    line14bNeg: Dollars,
    threshold: Dollars
  )
    requires line14bNeg <= 0 && threshold >= 0
    requires line14a < 0 || line14a >= -line14bNeg || line14bNeg == 0 || threshold == 0
    ensures
      Clause_CarryoverDed_FromValues(line14a, line14bNeg, threshold, AllowCarryoverUpToIncomePlusThreshold)
      == Clause_CarryoverDed_FromValues(line14a, line14bNeg, threshold, AllowCarryoverUpToBusinessIncomeOnly)
  {}

  // Theorem 10: Divergence & Boundary lemmas for CA3461-FILING-THRESHOLD-QSS
  lemma Lemma_QSS_Threshold_DivergesForQSS(f: Facts, p: Policy)
    requires f.taxpayerKind == IndividualOrJoint && f.filingStatus == QSS
    ensures
      var pSingle := p.(qssThresholdRule := QssUsesSingleThreshold313k);
      var pJoint := p.(qssThresholdRule := QssUsesJointThreshold626k);
      Clause_Face_Line15_Threshold(f, pSingle) == THRESHOLD_SINGLE_2025
      && Clause_Face_Line15_Threshold(f, pJoint) == THRESHOLD_MFJ_2025
      && Clause_Face_Line15_Threshold(f, pSingle) != Clause_Face_Line15_Threshold(f, pJoint)
  {}

  lemma Lemma_QSS_Threshold_AgreesOutsideQSS(f: Facts, p: Policy)
    requires f.filingStatus != QSS || f.taxpayerKind == TrustIRC511
    ensures
      Clause_Face_Line15_Threshold(f, p.(qssThresholdRule := QssUsesSingleThreshold313k))
      == Clause_Face_Line15_Threshold(f, p.(qssThresholdRule := QssUsesJointThreshold626k))
  {}

  // Theorem 11: Divergence & Boundary lemmas for CA3461-LINE11-CAP-LOSS-MFS
  lemma Lemma_Line11_CapLoss_DivergesForMFS(f: Facts, p: Policy)
    requires f.filingStatus == MFS && f.line3IsCapLossLimited && f.bizCapitalLossMagOnSchD == 0
    ensures
      Clause_Inst_Line11_SchDCapLossAdj(f, p.(line11CapLossRule := Flat3000PerInstruction)) == 3000
      && Clause_Inst_Line11_SchDCapLossAdj(f, p.(line11CapLossRule := HalveTo1500ForMFS)) == 1500
      && Clause_Inst_Line11_SchDCapLossAdj(f, p.(line11CapLossRule := Flat3000PerInstruction))
         != Clause_Inst_Line11_SchDCapLossAdj(f, p.(line11CapLossRule := HalveTo1500ForMFS))
  {}

  lemma Lemma_Line11_CapLoss_AgreesOutsideMFS(f: Facts, p: Policy)
    requires f.filingStatus != MFS || !f.line3IsCapLossLimited
    ensures
      Clause_Inst_Line11_SchDCapLossAdj(f, p.(line11CapLossRule := Flat3000PerInstruction))
      == Clause_Inst_Line11_SchDCapLossAdj(f, p.(line11CapLossRule := HalveTo1500ForMFS))
  {}

  // Theorem 12: Divergence & Boundary lemmas for CA3461-ATTACH-WITH-CARRYOVER
  lemma Lemma_AttachRule_DivergesWithCarryover(f: Facts, p: Policy)
    requires Clause_Face_Line14a(f, p) == -200000
    requires Clause_Face_Line14b(f) == -200000
    requires Clause_Face_Line15_Threshold(f, p) == THRESHOLD_SINGLE_2025
    ensures Clause_MustAttachForm3461(f, p.(attachTriggerRule := AttachWhenLine16Negative)) == true
    ensures Clause_MustAttachForm3461(f, p.(attachTriggerRule := AttachWhenCurrentYearLossExceedsThreshold)) == false
  {}

  lemma Lemma_AttachRule_AgreesWithoutCarryover(f: Facts, p: Policy)
    requires Clause_Face_Line14b(f) == 0
    ensures
      Clause_MustAttachForm3461(f, p.(attachTriggerRule := AttachWhenLine16Negative))
      == Clause_MustAttachForm3461(f, p.(attachTriggerRule := AttachWhenCurrentYearLossExceedsThreshold))
  {}

  // Theorem 13: Monotonicity — more prior-year carryover cannot reduce 2026 carryforward
  lemma Lemma_Carryforward2026_MonotoneInCarryover(f: Facts, p: Policy, b1: Dollars, b2: Dollars)
    requires b1 <= b2
    ensures
      Clause_CA_EBLCarryforward2026(f.(priorYearEBLCarryoverNeg := b1), p)
      >= Clause_CA_EBLCarryforward2026(f.(priorYearEBLCarryoverNeg := b2), p)
  {}

  // Theorem 14: MFJ joint threshold is exactly double the single/trust threshold
  lemma Lemma_MFJ_Threshold_IsDoubleSingle(f: Facts, p: Policy)
    requires f.taxpayerKind == IndividualOrJoint
    ensures
      Clause_Face_Line15_Threshold(f.(filingStatus := MFJ), p)
      == 2 * Clause_Face_Line15_Threshold(f.(filingStatus := Single), p)
  {}

  // =========================================================================
  // 8. Statutory Subdivision Coverage & Citation Traceability
  // =========================================================================

  function ClauseCitations(): seq<TaxCore.ClauseCitation> {
    [
      ClauseCitation("Clause_s17551_a_SubchapterEApplies", [CaSourceIds.CA_RTC_s17551__a]),
      ClauseCitation("Clause_Inst_CARES_ARPA_IRA_NonConforming", [CaSourceIds.CORPUS_ca_3461_inst_2025__excess_business_loss_limitation__b01]),
      ClauseCitation("Clause_Inst_RDP_TreatedAsMFJ", [CaSourceIds.CORPUS_ca_3461_inst_2025__registered_domestic_partners__b01]),
      ClauseCitation("Clause_Inst_ApplicableForm", [CaSourceIds.CORPUS_ca_3461_inst_2025__b_who_must_file__b01]),
      ClauseCitation("Clause_Inst_OrderingRulesSatisfied", [CaSourceIds.CORPUS_ca_3461_inst_2025__d_ordering_rules__b01]),
      ClauseCitation("Clause_Inst_TransitionRuleSatisfied", [CaSourceIds.CORPUS_ca_3461_inst_2025__e_transition_rules__b01]),
      ClauseCitation("Clause_Inst_WagesExcludedOutsidePartI", [CaSourceIds.CORPUS_ca_3461_inst_2025__wages_and_income_for_services_performed__b01]),
      ClauseCitation("Clause_Face_Line2", [CaSourceIds.CORPUS_ca_3461_face_2025__face_part_i__b01, CaSourceIds.CORPUS_ca_3461_inst_2025__line_2__b01]),
      ClauseCitation("Clause_Face_Line3", [CaSourceIds.CORPUS_ca_3461_face_2025__face_part_i__b01, CaSourceIds.CORPUS_ca_3461_inst_2025__line_3__b01]),
      ClauseCitation("Clause_Face_Line4", [CaSourceIds.CORPUS_ca_3461_face_2025__face_part_i__b01, CaSourceIds.CORPUS_ca_3461_inst_2025__line_4__b01]),
      ClauseCitation("Clause_Face_Line5", [CaSourceIds.CORPUS_ca_3461_face_2025__face_part_i__b01, CaSourceIds.CORPUS_ca_3461_inst_2025__line_5__b01]),
      ClauseCitation("Clause_Face_Line6", [CaSourceIds.CORPUS_ca_3461_face_2025__face_part_i__b01, CaSourceIds.CORPUS_ca_3461_inst_2025__line_6__b01]),
      ClauseCitation("Clause_Face_Line8", [CaSourceIds.CORPUS_ca_3461_face_2025__face_part_i__b01, CaSourceIds.CORPUS_ca_3461_inst_2025__line_8__b01]),
      ClauseCitation("Clause_Face_Line9", [CaSourceIds.CORPUS_ca_3461_face_2025__face_part_i__b01, CaSourceIds.CORPUS_ca_3461_inst_2025__line_9__b01]),
      ClauseCitation("Clause_Face_Line10", [CaSourceIds.CORPUS_ca_3461_face_2025__face_part_ii__b01, CaSourceIds.CORPUS_ca_3461_inst_2025__line_10__b01]),
      ClauseCitation("Clause_Face_Line11", [CaSourceIds.CORPUS_ca_3461_face_2025__face_part_ii__b01, CaSourceIds.CORPUS_ca_3461_inst_2025__line_11__b01]),
      ClauseCitation("Clause_Face_Line12", [CaSourceIds.CORPUS_ca_3461_face_2025__face_part_ii__b01, CaSourceIds.CORPUS_ca_3461_inst_2025__line_12__b01]),
      ClauseCitation("Clause_Face_Line13", [CaSourceIds.CORPUS_ca_3461_face_2025__face_part_iii__b01]),
      ClauseCitation("Clause_Face_Line14a", [CaSourceIds.CORPUS_ca_3461_face_2025__face_part_iii__b01, CaSourceIds.CORPUS_ca_3461_inst_2025__line_14a__b01]),
      ClauseCitation("Clause_Face_Line14b", [CaSourceIds.CORPUS_ca_3461_face_2025__face_part_iii__b01, CaSourceIds.CORPUS_ca_3461_inst_2025__line_14b__b01]),
      ClauseCitation("Clause_Face_Line14c", [CaSourceIds.CORPUS_ca_3461_face_2025__face_part_iii__b01, CaSourceIds.CORPUS_ca_3461_inst_2025__line_14c__b01]),
      ClauseCitation("Clause_Face_Line15_Threshold", [
        CaSourceIds.CORPUS_ca_3461_face_2025__face_part_iii__b01,
        CaSourceIds.CORPUS_ca_3461_inst_2025__b_who_must_file__b01,
        CaSourceIds.CORPUS_ca_3461_inst_2025__c_definitions__b01
      ]),
      ClauseCitation("Clause_Face_Line16", [CaSourceIds.CORPUS_ca_3461_face_2025__face_part_iii__b01, CaSourceIds.CORPUS_ca_3461_inst_2025__line_16__b01]),
      ClauseCitation("Clause_Face_Line17", [CaSourceIds.CORPUS_ca_3461_face_2025__face_part_iii__b02, CaSourceIds.CORPUS_ca_3461_inst_2025__line_17__b01]),
      ClauseCitation("Clause_SchCA8pColC_Addback", [CaSourceIds.CORPUS_ca_3461_inst_2025__line_16__b01, CaSourceIds.CORPUS_ca_3461_inst_2025__line_16__b02]),
      ClauseCitation("Clause_SchCA8zColB_CarryoverDed", [CaSourceIds.CORPUS_ca_3461_inst_2025__adjustments__b01, CaSourceIds.CORPUS_ca_3461_inst_2025__line_15__b01]),
      ClauseCitation("Clause_CA_NOLCarryoverFromEBL", [CaSourceIds.CORPUS_ca_3461_inst_2025__a_purpose__b01])
    ]
  }

  function Coverage(): TaxCore.ModuleCoverage {
    ModuleCoverage(
      moduleName := "CA_RTC_17551_ExcessBusinessLoss",
      coveredSections := [CaSourceIds.SEC_CA_RTC_s17551],
      clauseCitations := ClauseCitations(),
      outOfScope := [
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17551__b, "Nonconformity to IRC § 444(c)(1) fiscal-year election required payments; accounting period elections are outside Form 3461."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17551__c, "Nonconformity to IRC § 451(b) financial-statement inclusion for specified credit card fees; accounting method rule outside Form 3461."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17551__d, "Conformity rule for IRC § 457 state and local government deferred compensation plans; employee plan rule outside Form 3461."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17551__e, "Basis adjustment for pre-2002 non-conforming § 457 deferred compensation; employee plan rule outside Form 3461."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17551__f, "Treatment of income from post-2001 conforming § 457 deferred compensation plans; outside Form 3461 business loss limitation."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17551__g, "Nonconformity to IRC § 451(k) electric restructuring disposition deferral; specialized utility accounting rule outside Form 3461."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17551__h, "Nonconformity to IRC § 457A nonqualified deferred compensation from tax-indifferent parties; outside Form 3461.")
      ]
    )
  }
}
