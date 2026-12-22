/*
 * Blind Pass-1 Statute-Up Dafny 4.11 Return Checker
 * Statute: IRC § 461(l) — Limitation on Excess Business Losses of Noncorporate Taxpayers
 * Form: IRS Form 461 (TY 2025)
 *
 * Blindly authored solely from:
 *   - formal/dafny/packets/IRC_461l_ExcessBusinessLoss.md
 *   - formal/dafny/shared/TaxCore.dfy
 *   - formal/dafny/CONFLICTS.md
 *
 * Exact integer arithmetic only (`Dollars = int`, zero floating point).
 */

include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"

module IRC_461l_ExcessBusinessLoss {
  import opened TaxCore
  import IrsSourceIds

  // =========================================================================
  // Constants — TY 2025 Thresholds & Filing Trigger
  // =========================================================================

  // Rev. Proc. 2024-40, Sec. 2.32; irs-461-inst-2025::sec::who-must-file::b02;
  // irs-461-face-2025::sec::face-part-iii::b01
  const THRESHOLD_2025_OTHER: Dollars := 313_000
  const THRESHOLD_2025_MFJ: Dollars := 626_000

  // usc-26-2025::sec::s461::l-3-A (unindexed statutory base in snapshot)
  const THRESHOLD_STATUTORY_BASE_OTHER: Dollars := 250_000
  const THRESHOLD_STATUTORY_BASE_MFJ: Dollars := 500_000

  // irs-461-inst-2025::sec::who-must-file::b01 (single-line loss filing trigger)
  const WHO_MUST_FILE_SINGLE_LINE_LOSS_2025: Dollars := 156_500

  // =========================================================================
  // Statutory Conflict / Policy Record
  // =========================================================================

  datatype ThresholdRule =
    | RevProc2024_40_2025
    | LiteralUnindexed250k

  // In-code conflict record: effective-date / inflation-delegation lag between
  // the usc-26-2025 snapshot (showing post-OBBBA reset to $250k base with COLA
  // after Dec 31, 2025) and official TY 2025 Form 461 / Rev. Proc. 2024-40.
  const ACTIVE_461L_THRESHOLD_RULE: RuleChoice<ThresholdRule> := RuleChoice(
    "461l-THRESHOLD-2025",
    RevProc2024_40_2025,
    LiteralUnindexed250k,
    IrsSourceIds.CORPUS_irs_461_inst_2025__who_must_file__b02,
    IrsSourceIds.USC_s461__l_3_A,
    "TY 2025 Form 461 and Rev. Proc. 2024-40 Sec. 2.32 govern TY 2025 at $313,000 ($626,000 MFJ); IRC § 461(l)(3)(C) reflects post-OBBBA effective-date reset for taxable years beginning after Dec 31, 2025."
  )

  function ConflictRecord(): RuleConflictRecord {
    RuleConflictRecord(
      ACTIVE_461L_THRESHOLD_RULE.id,
      "IRC_461l_ExcessBusinessLoss",
      "effective_date",
      "RevProc2024_40_2025 ($313,000 / $626,000)",
      "LiteralUnindexed250k ($250,000 / $500,000)",
      ACTIVE_461L_THRESHOLD_RULE.chosenSource,
      ACTIVE_461L_THRESHOLD_RULE.rejectedSource,
      "Tax year 2025",
      ACTIVE_461L_THRESHOLD_RULE.reason
    )
  }

  datatype Policy = Policy(
    thresholdRule: ThresholdRule
  )

  const DEFAULT_POLICY: Policy := Policy(ACTIVE_461L_THRESHOLD_RULE.chosen)

  // =========================================================================
  // Typed Facts, Activity Witness, and Return Snapshot
  // =========================================================================

  datatype ActivityCategory =
    | Line1_Blank
    | Line2_ScheduleC
    | Line3_CapitalGainOrLoss
    | Line4_Form4797
    | Line5_ScheduleE
    | Line6_ScheduleF
    | Line7_Unused
    | Line8_OtherTradeOrBusiness

  datatype BusinessActivityItem = BusinessActivityItem(
    id: string,
    category: ActivityCategory,
    amount: Dollars,
    isTradeOrBusiness: bool,
    isEmployeeServices: bool
  )

  datatype Facts = Facts(
    filingStatus: FilingStatus,
    isNoncorporateTaxpayer: bool,
    atRiskAndPassiveApplied: bool,
    excludesSec172And199A: bool,
    activities: seq<BusinessActivityItem>,
    // usc-26-2025::sec::s461::l-3-B(ii) inputs for capital gain net income cap
    bizCapitalGainNetIncome: Dollars,
    totalCapitalGainNetIncome: Dollars
  )

  datatype ReturnSnapshot = ReturnSnapshot(
    line2ScheduleC: Dollars,
    line3CapitalGainLoss: Dollars,
    line4Form4797: Dollars,
    line5ScheduleE: Dollars,
    line6ScheduleF: Dollars,
    line8Other: Dollars,
    line9Total: Dollars,
    line10NonBizIncome: Dollars,
    line11NonBizLosses: Dollars,
    line12NetNonBiz: Dollars,
    line13Adjustment: Dollars,
    line14NetBizIncomeLoss: Dollars,
    line15Threshold: Dollars,
    line16Sum: Dollars,
    schedule1Line8pAddback: Dollars,
    excessBusinessLoss: Dollars,
    nolCarryforwardOut: Dollars
  )

  // =========================================================================
  // Witness Sequence Aggregation Helpers (uses TaxCore.SumSeq)
  // =========================================================================

  function ActivityAmounts(items: seq<BusinessActivityItem>): seq<Dollars> {
    if |items| == 0 then []
    else [items[0].amount] + ActivityAmounts(items[1..])
  }

  function FilterCategoryAmounts(items: seq<BusinessActivityItem>, cat: ActivityCategory): seq<Dollars> {
    if |items| == 0 then []
    else if items[0].category == cat then [items[0].amount] + FilterCategoryAmounts(items[1..], cat)
    else FilterCategoryAmounts(items[1..], cat)
  }

  function SumCategory(items: seq<BusinessActivityItem>, cat: ActivityCategory): Dollars {
    SumSeq(FilterCategoryAmounts(items, cat))
  }

  // Non-business / employee-service positive income on non-capital lines (2, 4, 5, 6, 8)
  function NonBizIncomeNonCapAmounts(items: seq<BusinessActivityItem>): seq<Dollars> {
    if |items| == 0 then []
    else
      var it := items[0];
      var rest := NonBizIncomeNonCapAmounts(items[1..]);
      if it.category != Line3_CapitalGainOrLoss
         && (!it.isTradeOrBusiness || it.isEmployeeServices)
         && it.amount > 0
      then [it.amount] + rest
      else rest
  }

  // Non-business / employee-service losses (as positive magnitudes) on non-capital lines (2, 4, 5, 6, 8)
  function NonBizLossNonCapAmounts(items: seq<BusinessActivityItem>): seq<Dollars> {
    if |items| == 0 then []
    else
      var it := items[0];
      var rest := NonBizLossNonCapAmounts(items[1..]);
      if it.category != Line3_CapitalGainOrLoss
         && (!it.isTradeOrBusiness || it.isEmployeeServices)
         && it.amount < 0
      then [-it.amount] + rest
      else rest
  }

  // =========================================================================
  // Clause-Atomic Statutory Functions (citing verbatim block_ids)
  // =========================================================================

  // usc-26-2025::sec::s461::l-1
  predicate Clause_461l_1_IsNoncorporate(f: Facts) {
    f.isNoncorporateTaxpayer
  }

  // usc-26-2025::sec::s461::l-6; irs-461-inst-2025::sec::ordering-rules::b01
  predicate Clause_461l_6_OrderingSatisfied(f: Facts) {
    f.atRiskAndPassiveApplied
  }

  // usc-26-2025::sec::s461::l-3-A (excluding §§ 172 and 199A deductions)
  predicate Clause_461l_3A_Excludes172And199A(f: Facts) {
    f.excludesSec172And199A
  }

  // irs-461-inst-2025::sec::line-1::b01 ("Leave line 1 blank.")
  predicate Clause_461_Line1_Blank(items: seq<BusinessActivityItem>) {
    SumCategory(items, Line1_Blank) == 0 && SumCategory(items, Line7_Unused) == 0
  }

  // Form 461 Part I, Line 2: Schedule C net profit or loss
  function Clause_461_Line2_ScheduleC(items: seq<BusinessActivityItem>): Dollars {
    SumCategory(items, Line2_ScheduleC)
  }

  // irs-461-inst-2025::sec::line-3::b01: Form 461 Part I, Line 3
  function Clause_461_Line3_CapitalGainLoss(items: seq<BusinessActivityItem>): Dollars {
    SumCategory(items, Line3_CapitalGainOrLoss)
  }

  // Form 461 Part I, Line 4: Form 4797 other gains or losses
  function Clause_461_Line4_Form4797(items: seq<BusinessActivityItem>): Dollars {
    SumCategory(items, Line4_Form4797)
  }

  // usc-26-2025::sec::s461::l-4: Form 461 Part I, Line 5 (Schedule E, incl. K-1 allocable share)
  function Clause_461_Line5_ScheduleE(items: seq<BusinessActivityItem>): Dollars {
    SumCategory(items, Line5_ScheduleE)
  }

  // Form 461 Part I, Line 6: Schedule F farm profit or loss
  function Clause_461_Line6_ScheduleF(items: seq<BusinessActivityItem>): Dollars {
    SumCategory(items, Line6_ScheduleF)
  }

  // Form 461 Part I, Line 8: Other trade or business income or loss
  function Clause_461_Line8_Other(items: seq<BusinessActivityItem>): Dollars {
    SumCategory(items, Line8_OtherTradeOrBusiness)
  }

  // irs-461-inst-2025::sec::line-9::b01: Combine lines 1 through 8 via TaxCore.SumSeq
  function Clause_461_Line9_Total(items: seq<BusinessActivityItem>): Dollars {
    SumSeq(ActivityAmounts(items))
  }

  // usc-26-2025::sec::s461::l-3-B(ii):
  // Capital gains taken into account shall not exceed the lesser of
  // (I) business capital gain net income, or (II) overall capital gain net income.
  function Clause_461l_3B_ii_AllowableBizCapGain(
    bizCapGainNet: Dollars,
    totalCapGainNet: Dollars
  ): Dollars {
    Pos(Min(bizCapGainNet, totalCapGainNet))
  }

  // irs-461-inst-2025::sec::line-3::b01; usc-26-2025::sec::s461::l-3-B(ii):
  // Non-business / excess capital gains reported on line 3 added back on line 10.
  function Clause_461l_3B_CapGainAddbackLine10(
    line3: Dollars,
    bizCapGainNet: Dollars,
    totalCapGainNet: Dollars
  ): Dollars {
    Pos(line3 - Clause_461l_3B_ii_AllowableBizCapGain(bizCapGainNet, totalCapGainNet))
  }

  // usc-26-2025::sec::s461::l-3-B(i); irs-461-inst-2025::sec::line-3::b01;
  // irs-461-inst-2025::sec::line-11::b01:
  // Capital losses excluded from business deductions; entered positive on line 11.
  function Clause_461l_3B_CapLossAddbackLine11(line3: Dollars): Dollars {
    Pos(-line3)
  }

  // irs-461-face-2025::sec::face-part-ii::b01; usc-26-2025::sec::s461::l-3-A:
  // Line 10 = non-business / employee-service income on lines 2,4,5,6,8 + excess cap gain on line 3.
  function Clause_461_Line10_NonBizIncome(f: Facts): Dollars {
    var line3 := Clause_461_Line3_CapitalGainLoss(f.activities);
    SumSeq(NonBizIncomeNonCapAmounts(f.activities))
      + Clause_461l_3B_CapGainAddbackLine10(line3, f.bizCapitalGainNetIncome, f.totalCapitalGainNetIncome)
  }

  // irs-461-face-2025::sec::face-part-ii::b01; irs-461-inst-2025::sec::line-11::b01;
  // usc-26-2025::sec::s461::l-3-A:
  // Line 11 = positive magnitude of non-business / employee-service losses on lines 2,4,5,6,8
  //           + disallowed capital loss on line 3.
  function Clause_461_Line11_NonBizLosses(f: Facts): Dollars {
    var line3 := Clause_461_Line3_CapitalGainLoss(f.activities);
    SumSeq(NonBizLossNonCapAmounts(f.activities))
      + Clause_461l_3B_CapLossAddbackLine11(line3)
  }

  // irs-461-face-2025::sec::face-part-ii::b01; irs-461-inst-2025::sec::line-12::b01:
  // Line 12 = Line 10 - Line 11
  function Clause_461_Line12_NetNonBiz(line10: Dollars, line11: Dollars): Dollars {
    line10 - line11
  }

  // irs-461-face-2025::sec::face-part-iii::b01:
  // Line 13 = negate Line 12 (positive if Line 12 < 0, negative if Line 12 > 0)
  function Clause_461_Line13_Adjustment(line12: Dollars): Dollars {
    -line12
  }

  // irs-461-face-2025::sec::face-part-iii::b01:
  // Line 14 = Line 9 + Line 13
  function Clause_461_Line14_NetBizIncomeLoss(line9: Dollars, line13: Dollars): Dollars {
    line9 + line13
  }

  // usc-26-2025::sec::s461::l-3-A; l-3-C; irs-461-inst-2025::sec::who-must-file::b02;
  // irs-461-face-2025::sec::face-part-iii::b01
  function Clause_461l_3A_Threshold(status: FilingStatus, policy: Policy): Dollars {
    match policy.thresholdRule {
      case RevProc2024_40_2025 =>
        if status == MFJ then THRESHOLD_2025_MFJ else THRESHOLD_2025_OTHER
      case LiteralUnindexed250k =>
        if status == MFJ then THRESHOLD_STATUTORY_BASE_MFJ else THRESHOLD_STATUTORY_BASE_OTHER
    }
  }

  // irs-461-face-2025::sec::face-part-iii::b01: Line 15 = threshold
  function Clause_461_Line15_Threshold(status: FilingStatus, policy: Policy): Dollars {
    Clause_461l_3A_Threshold(status, policy)
  }

  // irs-461-face-2025::sec::face-part-iii::b01: Line 16 = Line 14 + Line 15
  function Clause_461_Line16_Sum(line14: Dollars, line15: Dollars): Dollars {
    line14 + line15
  }

  // usc-26-2025::sec::s461::l-1(B); irs-461-inst-2025::sec::line-16::b01:
  // If Line 16 < 0, excess business loss is -Line 16 (positive); else 0.
  function Clause_461l_1B_ExcessBusinessLoss(isNoncorporate: bool, line16: Dollars): Dollars {
    if isNoncorporate then Pos(-line16) else 0
  }

  // irs-461-inst-2025::sec::line-16::b01:
  // Positive adjustment reported on Schedule 1 (Form 1040), line 8p ("ELA").
  function Clause_461_Schedule1Line8pAddback(excessBusinessLoss: Dollars): Dollars {
    excessBusinessLoss
  }

  // usc-26-2025::sec::s461::l-2:
  // Disallowed excess business loss is treated as an NOL carryover under § 172(b).
  function Clause_461l_2_NolCarryforward(excessBusinessLoss: Dollars): Dollars {
    excessBusinessLoss
  }

  // irs-461-inst-2025::sec::who-must-file::b01:
  // Helper: true if any single item reports a loss exceeding $156,500.
  predicate AnySingleLineLossOverTrigger(items: seq<BusinessActivityItem>) {
    exists i :: 0 <= i < |items| && items[i].amount < -WHO_MUST_FILE_SINGLE_LINE_LOSS_2025
  }

  predicate Clause_461_WhoMustFile(f: Facts, policy: Policy) {
    if !f.isNoncorporateTaxpayer then false
    else
      var line9 := Clause_461_Line9_Total(f.activities);
      var line10 := Clause_461_Line10_NonBizIncome(f);
      var line11 := Clause_461_Line11_NonBizLosses(f);
      var line12 := Clause_461_Line12_NetNonBiz(line10, line11);
      var line13 := Clause_461_Line13_Adjustment(line12);
      var line14 := Clause_461_Line14_NetBizIncomeLoss(line9, line13);
      var threshold := Clause_461l_3A_Threshold(f.filingStatus, policy);
      line14 < -threshold || AnySingleLineLossOverTrigger(f.activities)
  }

  // =========================================================================
  // Expected Computation
  // =========================================================================

  function ExpectedReturn(f: Facts, policy: Policy): ReturnSnapshot {
    var l2 := Clause_461_Line2_ScheduleC(f.activities);
    var l3 := Clause_461_Line3_CapitalGainLoss(f.activities);
    var l4 := Clause_461_Line4_Form4797(f.activities);
    var l5 := Clause_461_Line5_ScheduleE(f.activities);
    var l6 := Clause_461_Line6_ScheduleF(f.activities);
    var l8 := Clause_461_Line8_Other(f.activities);
    var l9 := Clause_461_Line9_Total(f.activities);
    var l10 := Clause_461_Line10_NonBizIncome(f);
    var l11 := Clause_461_Line11_NonBizLosses(f);
    var l12 := Clause_461_Line12_NetNonBiz(l10, l11);
    var l13 := Clause_461_Line13_Adjustment(l12);
    var l14 := Clause_461_Line14_NetBizIncomeLoss(l9, l13);
    var l15 := Clause_461_Line15_Threshold(f.filingStatus, policy);
    var l16 := Clause_461_Line16_Sum(l14, l15);
    var ebl := Clause_461l_1B_ExcessBusinessLoss(Clause_461l_1_IsNoncorporate(f), l16);
    ReturnSnapshot(
      l2, l3, l4, l5, l6, l8, l9,
      l10, l11, l12, l13, l14, l15, l16,
      Clause_461_Schedule1Line8pAddback(ebl),
      ebl,
      Clause_461l_2_NolCarryforward(ebl)
    )
  }

  // =========================================================================
  // Declarative Compliance Predicate
  // =========================================================================

  predicate ReturnObeys_IRC_461l(f: Facts, policy: Policy, r: ReturnSnapshot) {
    var exp := ExpectedReturn(f, policy);
    Clause_461l_6_OrderingSatisfied(f)
    && Clause_461l_3A_Excludes172And199A(f)
    && Clause_461_Line1_Blank(f.activities)
    && r.line2ScheduleC == exp.line2ScheduleC
    && r.line3CapitalGainLoss == exp.line3CapitalGainLoss
    && r.line4Form4797 == exp.line4Form4797
    && r.line5ScheduleE == exp.line5ScheduleE
    && r.line6ScheduleF == exp.line6ScheduleF
    && r.line8Other == exp.line8Other
    && r.line9Total == exp.line9Total
    && r.line10NonBizIncome == exp.line10NonBizIncome
    && r.line11NonBizLosses == exp.line11NonBizLosses
    && r.line12NetNonBiz == exp.line12NetNonBiz
    && r.line13Adjustment == exp.line13Adjustment
    && r.line14NetBizIncomeLoss == exp.line14NetBizIncomeLoss
    && r.line15Threshold == exp.line15Threshold
    && r.line16Sum == exp.line16Sum
    && r.schedule1Line8pAddback == exp.schedule1Line8pAddback
    && r.excessBusinessLoss == exp.excessBusinessLoss
    && r.nolCarryforwardOut == exp.nolCarryforwardOut
  }

  // =========================================================================
  // Runtime Checker (proven sound against ReturnObeys_IRC_461l)
  // =========================================================================

  function CheckEq(clause: string, reason: string, expected: Dollars, actual: Dollars): seq<ClauseViolation> {
    if expected == actual then []
    else [ClauseViolation("IRC 461(l)", clause, reason, expected, actual)]
  }

  function CheckBool(clause: string, reason: string, ok: bool, actual: Dollars): seq<ClauseViolation> {
    if ok then []
    else [ClauseViolation("IRC 461(l)", clause, reason, 1, actual)]
  }

  function Check_IRC_461l(f: Facts, policy: Policy, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_IRC_461l(f, policy, r)| == 0 ==> ReturnObeys_IRC_461l(f, policy, r)
  {
    var exp := ExpectedReturn(f, policy);
    CheckBool("§461(l)(6)", "At-risk (§465) and passive loss (§469) rules must apply before §461(l).", Clause_461l_6_OrderingSatisfied(f), 0)
    + CheckBool("§461(l)(3)(A)", "Deductions under §§172 and 199A must be excluded from Form 461.", Clause_461l_3A_Excludes172And199A(f), 0)
    + CheckBool("Form 461 Line 1", "Line 1 must be blank and Line 7 unused.", Clause_461_Line1_Blank(f.activities), SumCategory(f.activities, Line1_Blank) + SumCategory(f.activities, Line7_Unused))
    + CheckEq("Form 461 Line 2", "Schedule C net profit/loss mismatch.", exp.line2ScheduleC, r.line2ScheduleC)
    + CheckEq("Form 461 Line 3", "Capital gain/loss mismatch.", exp.line3CapitalGainLoss, r.line3CapitalGainLoss)
    + CheckEq("Form 461 Line 4", "Form 4797 other gain/loss mismatch.", exp.line4Form4797, r.line4Form4797)
    + CheckEq("Form 461 Line 5", "Schedule E supplemental business income/loss mismatch.", exp.line5ScheduleE, r.line5ScheduleE)
    + CheckEq("Form 461 Line 6", "Schedule F farm profit/loss mismatch.", exp.line6ScheduleF, r.line6ScheduleF)
    + CheckEq("Form 461 Line 8", "Other trade/business income/loss mismatch.", exp.line8Other, r.line8Other)
    + CheckEq("Form 461 Line 9", "Total Part I (SumSeq of lines 1-8) mismatch.", exp.line9Total, r.line9Total)
    + CheckEq("Form 461 Line 10", "Non-business/excess capital gain addback mismatch.", exp.line10NonBizIncome, r.line10NonBizIncome)
    + CheckEq("Form 461 Line 11", "Non-business/capital loss addback mismatch.", exp.line11NonBizLosses, r.line11NonBizLosses)
    + CheckEq("Form 461 Line 12", "Line 10 minus Line 11 mismatch.", exp.line12NetNonBiz, r.line12NetNonBiz)
    + CheckEq("Form 461 Line 13", "Negated Line 12 adjustment mismatch.", exp.line13Adjustment, r.line13Adjustment)
    + CheckEq("Form 461 Line 14", "Line 9 plus Line 13 mismatch.", exp.line14NetBizIncomeLoss, r.line14NetBizIncomeLoss)
    + CheckEq("Form 461 Line 15", "Excess business loss threshold mismatch.", exp.line15Threshold, r.line15Threshold)
    + CheckEq("Form 461 Line 16", "Line 14 plus Line 15 mismatch.", exp.line16Sum, r.line16Sum)
    + CheckEq("Sch 1 Line 8p", "Schedule 1 line 8p ELA addback mismatch.", exp.schedule1Line8pAddback, r.schedule1Line8pAddback)
    + CheckEq("§461(l)(1)(B)", "Excess business loss mismatch.", exp.excessBusinessLoss, r.excessBusinessLoss)
    + CheckEq("§461(l)(2)", "NOL carryforward must equal disallowed excess business loss.", exp.nolCarryforwardOut, r.nolCarryforwardOut)
  }

  function Check_IRC_461l_Default(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_IRC_461l_Default(f, r)| == 0 ==> ReturnObeys_IRC_461l(f, DEFAULT_POLICY, r)
  {
    Check_IRC_461l(f, DEFAULT_POLICY, r)
  }

  function Check_IRC_461l_MustFile(f: Facts, policy: Policy, claimedMustFile: bool): seq<ClauseViolation>
    ensures |Check_IRC_461l_MustFile(f, policy, claimedMustFile)| == 0 <==>
            claimedMustFile == Clause_461_WhoMustFile(f, policy)
  {
    var exp := Clause_461_WhoMustFile(f, policy);
    if claimedMustFile == exp then []
    else [ClauseViolation("IRC 461(l)", "Form 461 Who Must File", "Form 461 filing requirement mismatch.", if exp then 1 else 0, if claimedMustFile then 1 else 0)]
  }

  // =========================================================================
  // Machine-Checked Z3 Lemma Theorems
  // =========================================================================

  // 1. Positive or break-even net trade/business income => $0 excess business loss
  lemma Lemma_PositiveBusinessIncomeZeroEbl(
    isNoncorporate: bool,
    status: FilingStatus,
    policy: Policy,
    line14: Dollars
  )
    requires line14 >= 0
    ensures Clause_461l_1B_ExcessBusinessLoss(
              isNoncorporate,
              Clause_461_Line16_Sum(line14, Clause_461_Line15_Threshold(status, policy))) == 0
  {}

  // 2. Statutory bounds: 0 <= excessBusinessLoss <= Pos(-line14)
  lemma Lemma_ExcessBusinessLossBounds(
    isNoncorporate: bool,
    status: FilingStatus,
    policy: Policy,
    line14: Dollars
  )
    ensures 0 <= Clause_461l_1B_ExcessBusinessLoss(
                   isNoncorporate,
                   Clause_461_Line16_Sum(line14, Clause_461_Line15_Threshold(status, policy)))
    ensures Clause_461l_1B_ExcessBusinessLoss(
              isNoncorporate,
              Clause_461_Line16_Sum(line14, Clause_461_Line15_Threshold(status, policy))) <= Pos(-line14)
  {}

  // 3. § 461(l)(2) carryforward identity: NOL carryforward equals excess business loss
  lemma Lemma_NolCarryforwardEqualsExcessLoss(f: Facts, policy: Policy, r: ReturnSnapshot)
    requires ReturnObeys_IRC_461l(f, policy, r)
    ensures r.nolCarryforwardOut == r.excessBusinessLoss
  {}

  // 4. Uniqueness (no loophole): any two compliant snapshots are identical on every line
  lemma Lemma_ExcessBusinessLossUnique(f: Facts, policy: Policy, r1: ReturnSnapshot, r2: ReturnSnapshot)
    requires ReturnObeys_IRC_461l(f, policy, r1)
    requires ReturnObeys_IRC_461l(f, policy, r2)
    ensures r1 == r2
  {}

  // 5. Monotonicity: larger business loss (more negative line14) never reduces EBL
  lemma Lemma_EblMonotoneInLoss(
    isNoncorporate: bool,
    status: FilingStatus,
    policy: Policy,
    line14a: Dollars,
    line14b: Dollars
  )
    requires line14a <= line14b
    ensures Clause_461l_1B_ExcessBusinessLoss(
              isNoncorporate,
              Clause_461_Line16_Sum(line14a, Clause_461_Line15_Threshold(status, policy)))
         >= Clause_461l_1B_ExcessBusinessLoss(
              isNoncorporate,
              Clause_461_Line16_Sum(line14b, Clause_461_Line15_Threshold(status, policy)))
  {}

  // 6. § 461(l)(3)(B)(i): any net capital loss on line 3 is fully canceled out of line 14
  lemma Lemma_CapitalLossFullyRemoved(
    line3: Dollars,
    bizCapGainNet: Dollars,
    totalCapGainNet: Dollars
  )
    requires line3 < 0
    ensures line3
            - Clause_461l_3B_CapGainAddbackLine10(line3, bizCapGainNet, totalCapGainNet)
            + Clause_461l_3B_CapLossAddbackLine11(line3) == 0
  {}

  // 7. Divergence witness for ACTIVE_461L_THRESHOLD_RULE (effective_date lag)
  lemma Lemma_ThresholdReadingsDiverge()
    ensures Clause_461l_3A_Threshold(Single, Policy(RevProc2024_40_2025))
         != Clause_461l_3A_Threshold(Single, Policy(LiteralUnindexed250k))
    ensures Clause_461l_3A_Threshold(MFJ, Policy(RevProc2024_40_2025))
         != Clause_461l_3A_Threshold(MFJ, Policy(LiteralUnindexed250k))
  {}

  // =========================================================================
  // Statutory Subdivision Coverage Manifest (IRC § 461)
  // =========================================================================

  function ClauseCitations(): seq<ClauseCitation> {
    [
      ClauseCitation("Clause_461l_1_IsNoncorporate", [IrsSourceIds.USC_s461__l_1]),
      ClauseCitation("Clause_461l_6_OrderingSatisfied", [IrsSourceIds.USC_s461__l_6, IrsSourceIds.CORPUS_irs_461_inst_2025__ordering_rules__b01]),
      ClauseCitation("Clause_461l_3A_Excludes172And199A", [IrsSourceIds.USC_s461__l_3, IrsSourceIds.USC_s461__l_3_A]),
      ClauseCitation("Clause_461_Line1_Blank", [IrsSourceIds.CORPUS_irs_461_inst_2025__line_1__b01]),
      ClauseCitation("Clause_461_Line2_ScheduleC", [IrsSourceIds.USC_s461__l_3_A]),
      ClauseCitation("Clause_461_Line3_CapitalGainLoss", [IrsSourceIds.CORPUS_irs_461_inst_2025__line_3__b01]),
      ClauseCitation("Clause_461_Line4_Form4797", [IrsSourceIds.USC_s461__l_3_A]),
      ClauseCitation("Clause_461_Line5_ScheduleE", [IrsSourceIds.USC_s461__l_4]),
      ClauseCitation("Clause_461_Line6_ScheduleF", [IrsSourceIds.USC_s461__l_3_A]),
      ClauseCitation("Clause_461_Line8_Other", [IrsSourceIds.USC_s461__l_3_A]),
      ClauseCitation("Clause_461_Line9_Total", [IrsSourceIds.CORPUS_irs_461_inst_2025__line_9__b01]),
      ClauseCitation("Clause_461l_3B_ii_AllowableBizCapGain", [IrsSourceIds.USC_s461__l_3_B]),
      ClauseCitation("Clause_461l_3B_CapGainAddbackLine10", [IrsSourceIds.USC_s461__l_3_B, IrsSourceIds.CORPUS_irs_461_inst_2025__line_3__b01]),
      ClauseCitation("Clause_461l_3B_CapLossAddbackLine11", [IrsSourceIds.USC_s461__l_3_B, IrsSourceIds.CORPUS_irs_461_inst_2025__line_11__b01]),
      ClauseCitation("Clause_461_Line10_NonBizIncome", [IrsSourceIds.USC_s461__l_3_A, IrsSourceIds.CORPUS_irs_461_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_461_Line11_NonBizLosses", [IrsSourceIds.USC_s461__l_3_A, IrsSourceIds.CORPUS_irs_461_face_2025__face_part_ii__b01, IrsSourceIds.CORPUS_irs_461_inst_2025__line_11__b01]),
      ClauseCitation("Clause_461_Line12_NetNonBiz", [IrsSourceIds.CORPUS_irs_461_face_2025__face_part_ii__b01, IrsSourceIds.CORPUS_irs_461_inst_2025__line_12__b01]),
      ClauseCitation("Clause_461_Line13_Adjustment", [IrsSourceIds.CORPUS_irs_461_face_2025__face_part_iii__b01]),
      ClauseCitation("Clause_461_Line14_NetBizIncomeLoss", [IrsSourceIds.CORPUS_irs_461_face_2025__face_part_iii__b01]),
      ClauseCitation("Clause_461l_3A_Threshold", [IrsSourceIds.USC_s461__l_3_A, IrsSourceIds.USC_s461__l_3_C, IrsSourceIds.CORPUS_irs_461_inst_2025__who_must_file__b02, IrsSourceIds.CORPUS_irs_461_face_2025__face_part_iii__b01]),
      ClauseCitation("Clause_461_Line15_Threshold", [IrsSourceIds.CORPUS_irs_461_face_2025__face_part_iii__b01]),
      ClauseCitation("Clause_461_Line16_Sum", [IrsSourceIds.CORPUS_irs_461_face_2025__face_part_iii__b01]),
      ClauseCitation("Clause_461l_1B_ExcessBusinessLoss", [IrsSourceIds.USC_s461__l_1, IrsSourceIds.CORPUS_irs_461_inst_2025__line_16__b01]),
      ClauseCitation("Clause_461_Schedule1Line8pAddback", [IrsSourceIds.CORPUS_irs_461_inst_2025__line_16__b01]),
      ClauseCitation("Clause_461l_2_NolCarryforward", [IrsSourceIds.USC_s461__l_2]),
      ClauseCitation("Clause_461_WhoMustFile", [IrsSourceIds.CORPUS_irs_461_inst_2025__who_must_file__b01, IrsSourceIds.CORPUS_irs_461_inst_2025__who_must_file__b02])
    ]
  }

  function OutOfScopeBlocks(): seq<OutOfScopeBlock> {
    [
      OutOfScopeBlock(IrsSourceIds.USC_s461__a, "General taxable-year accounting method timing rule is outside § 461(l) excess business loss computation."),
      OutOfScopeBlock(IrsSourceIds.USC_s461__b, "Accrual-method death timing rule applies to decedent final accounting, not Form 461 excess business loss."),
      OutOfScopeBlock(IrsSourceIds.USC_s461__c, "Ratable accrual election for real property taxes is an accrual accounting rule outside Form 461."),
      OutOfScopeBlock(IrsSourceIds.USC_s461__d, "Limitation on accelerating accrual of state/local taxes is an accrual accounting rule outside Form 461."),
      OutOfScopeBlock(IrsSourceIds.USC_s461__e, "Mutual savings bank/depository institution dividend timing rule is a financial-institution rule outside Form 461."),
      OutOfScopeBlock(IrsSourceIds.USC_s461__f, "Contested liabilities deduction timing rule is a general accounting rule outside Form 461."),
      OutOfScopeBlock(IrsSourceIds.USC_s461__g, "Cash-method prepaid interest and mortgage points timing belongs to Schedule A / Schedule C accounting."),
      OutOfScopeBlock(IrsSourceIds.USC_s461__h_1, "Accrual economic performance general rule is an accounting-method timing rule outside Form 461."),
      OutOfScopeBlock(IrsSourceIds.USC_s461__h_2, "Time when economic performance occurs is an accrual accounting timing rule outside Form 461."),
      OutOfScopeBlock(IrsSourceIds.USC_s461__h_2_A, "Economic performance for services/property provided to taxpayer is an accrual timing rule outside Form 461."),
      OutOfScopeBlock(IrsSourceIds.USC_s461__h_2_B, "Economic performance for services/property provided by taxpayer is an accrual timing rule outside Form 461."),
      OutOfScopeBlock(IrsSourceIds.USC_s461__h_2_C, "Economic performance for workers compensation and tort liabilities is an accrual timing rule outside Form 461."),
      OutOfScopeBlock(IrsSourceIds.USC_s461__h_2_D, "Economic performance regulatory timing for other liabilities is an accrual timing rule outside Form 461."),
      OutOfScopeBlock(IrsSourceIds.USC_s461__h_3_A, "Recurring item exception to economic performance is an accrual accounting rule outside Form 461."),
      OutOfScopeBlock(IrsSourceIds.USC_s461__h_3_B, "Financial statement materiality check for recurring items is an accrual accounting rule outside Form 461."),
      OutOfScopeBlock(IrsSourceIds.USC_s461__h_3_C, "Exclusion of tort/workers-comp from recurring item exception is an accrual accounting rule outside Form 461."),
      OutOfScopeBlock(IrsSourceIds.USC_s461__h_4, "All-events test definition is a general accrual accounting rule outside Form 461."),
      OutOfScopeBlock(IrsSourceIds.USC_s461__h_5, "Carve-out for statutory reserve deductions under § 461(h)(5) is an accrual accounting rule outside Form 461."),
      OutOfScopeBlock(IrsSourceIds.USC_s461__i_1, "Tax shelter denial of recurring item exception is an accrual accounting rule outside Form 461."),
      OutOfScopeBlock(IrsSourceIds.USC_s461__i_2_A, "Oil and gas well spudding economic performance rule is an accrual accounting rule outside Form 461."),
      OutOfScopeBlock(IrsSourceIds.USC_s461__i_2_B, "Tax shelter partnership cash-basis deduction limit is an accrual accounting rule outside Form 461."),
      OutOfScopeBlock(IrsSourceIds.USC_s461__i_2_C, "Partner cash-basis definition for oil/gas tax shelters applies only within § 461(i)(2)."),
      OutOfScopeBlock(IrsSourceIds.USC_s461__i_3, "Tax shelter definition applies only to § 461(i) economic performance rules."),
      OutOfScopeBlock(IrsSourceIds.USC_s461__i_4, "Farming syndicate economic performance special rule applies within § 461(i), not § 461(l)."),
      OutOfScopeBlock(IrsSourceIds.USC_s461__i_5, "Economic performance cross-reference applies only within § 461(i)."),
      OutOfScopeBlock(IrsSourceIds.USC_s461__j_1, "Excess farm loss limitation under § 461(j) is suspended while § 461(l) applies (TY 2025)."),
      OutOfScopeBlock(IrsSourceIds.USC_s461__j_2, "Excess farm loss carryforward under § 461(j)(2) is suspended while § 461(l) applies."),
      OutOfScopeBlock(IrsSourceIds.USC_s461__j_3, "Applicable farm subsidy definition applies only to § 461(j) when not suspended by § 461(l)."),
      OutOfScopeBlock(IrsSourceIds.USC_s461__j_4, "Excess farm loss definition heading applies only to § 461(j) when not suspended."),
      OutOfScopeBlock(IrsSourceIds.USC_s461__j_4_A, "Excess farm loss formula applies only to § 461(j) when not suspended by § 461(l)."),
      OutOfScopeBlock(IrsSourceIds.USC_s461__j_4_B, "Excess farm loss threshold applies only to § 461(j) when not suspended by § 461(l)."),
      OutOfScopeBlock(IrsSourceIds.USC_s461__j_4_C, "Farming business definition applies only to § 461(j) when not suspended by § 461(l)."),
      OutOfScopeBlock(IrsSourceIds.USC_s461__j_4_D, "Casualty/drought loss exclusion applies only to § 461(j) when not suspended by § 461(l)."),
      OutOfScopeBlock(IrsSourceIds.USC_s461__j_5, "Partnership/S-corp application of § 461(j) is suspended while § 461(l) applies."),
      OutOfScopeBlock(IrsSourceIds.USC_s461__j_6, "Additional reporting authority under § 461(j)(6) is suspended while § 461(l) applies."),
      OutOfScopeBlock(IrsSourceIds.USC_s461__j_7, "Section 469 coordination under § 461(j)(7) is suspended while § 461(l) applies."),
      OutOfScopeBlock(IrsSourceIds.USC_s461__k_1, "Farming syndicate definition applies to § 461(i)(4) economic performance, not § 461(l)."),
      OutOfScopeBlock(IrsSourceIds.USC_s461__k_2, "Active farm management attribution heading applies only to § 461(k) farming syndicates."),
      OutOfScopeBlock(IrsSourceIds.USC_s461__k_2_A, "5-year active farm participation test applies only to § 461(k) farming syndicates."),
      OutOfScopeBlock(IrsSourceIds.USC_s461__k_2_B, "Farm principal residence test applies only to § 461(k) farming syndicates."),
      OutOfScopeBlock(IrsSourceIds.USC_s461__k_2_C, "Active management of farm/livestock test applies only to § 461(k) farming syndicates."),
      OutOfScopeBlock(IrsSourceIds.USC_s461__k_2_D, "Principal business of farming test applies only to § 461(k) farming syndicates."),
      OutOfScopeBlock(IrsSourceIds.USC_s461__k_2_E, "Family member farm interest attribution applies only to § 461(k) farming syndicates."),
      OutOfScopeBlock(IrsSourceIds.USC_s461__k_2_cont, "Substituted farm continuity proviso applies only to § 461(k) farming syndicates."),
      OutOfScopeBlock(IrsSourceIds.USC_s461__k_3, "Farming definition cross-reference applies only to § 461(k) farming syndicates."),
      OutOfScopeBlock(IrsSourceIds.USC_s461__k_4, "Limited entrepreneur definition applies only to § 461(k) farming syndicates."),
      OutOfScopeBlock(IrsSourceIds.USC_s461__l_5, "Treasury additional reporting authority under § 461(l)(5) contains no self-executing Form 461 formula.")
    ]
  }

  function Coverage(): ModuleCoverage {
    ModuleCoverage(
      "IRC_461l_ExcessBusinessLoss",
      [IrsSourceIds.SEC_USC_s461],
      ClauseCitations(),
      OutOfScopeBlocks()
    )
  }
}
