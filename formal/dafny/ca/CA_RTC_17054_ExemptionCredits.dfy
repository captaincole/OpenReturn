/*
 * Blind Pass-1 Dafny 4.11 Formalization:
 * California Revenue & Taxation Code §§ 17054, 17054.1
 * Personal, Blind, Senior & Dependent Exemption Credits + High-AGI Phaseout
 * (FTB Form 540, Tax Year 2025)
 *
 * Blindness note: Derived strictly from:
 *   - formal/dafny/packets/ca/CA_RTC_17054_ExemptionCredits.md
 *   - formal/dafny/shared/TaxCore.dfy
 *   - formal/dafny/CONFLICTS.md
 *
 * All dollar amounts are exact unbounded integers (`Dollars = int`).
 * Zero floating-point numbers, zero `assume`, zero `{:verify false}`, zero `expect`.
 */

include "../shared/TaxCore.dfy"
include "CaSourceIds.dfy"

module CA_RTC_17054_ExemptionCredits {
  import opened TaxCore
  import CaSourceIds

  // =========================================================================
  // 1. Constants (TY 2025 FTB Indexed & Unindexed Base Statutory Figures)
  // =========================================================================

  // ca-540-face-2025::sec::face-page-1::b02
  const UNIT_PBS_2025: Dollars := 153
  // ca-540-face-2025::sec::face-page-2::b01
  const UNIT_DEP_2025: Dollars := 475

  // ca-rtc-2025::sec::s17054::a, ::c, ::e, ::f (base unindexed)
  const UNIT_PBS_BASE: Dollars := 52
  // ca-rtc-2025::sec::s17054::b (base unindexed = 2 * $52)
  const UNIT_JOINT_PERSONAL_BASE: Dollars := 104
  // ca-rtc-2025::sec::s17054::d-1 (base unindexed)
  const UNIT_DEP_BASE: Dollars := 227

  // ca-540-inst-2025::sec::line-32-exemption-credits::b02
  // ca-540-inst-2025::sec::agi-limitation-worksheet::b01
  const THRESHOLD_SINGLE_MFS_2025: Dollars := 252203
  const THRESHOLD_HOH_2025: Dollars := 378310
  const THRESHOLD_MFJ_QSS_2025: Dollars := 504411

  // ca-rtc-2025::sec::s17054.1::b (base unindexed)
  const THRESHOLD_SINGLE_MFS_BASE: Dollars := 100000
  const THRESHOLD_HOH_BASE: Dollars := 150000
  const THRESHOLD_MFJ_QSS_BASE: Dollars := 200000

  // ca-rtc-2025::sec::s17054.1::a (1)-(3)
  const REDUCTION_PER_INCREMENT: Dollars := 6
  const JOINT_PERSONAL_REDUCTION_PER_INCREMENT: Dollars := 12
  const INCREMENT_STANDARD: Dollars := 2500
  const INCREMENT_MFS: Dollars := 1250

  // =========================================================================
  // 2. Conflict & Ambiguity Annotations (Single Source of Truth)
  // =========================================================================

  datatype IndexingReading =
    | IndexedTY2025
    | UnindexedBaseStatute

  datatype MfjDependentBarReading =
    | PerIndividualBar
    | WholeJointCreditBar

  datatype MfsBlindSpouseReading =
    | RequireStatuteSpouseBlindTest
    | AllowSpouseBlindWithoutIncomeTest

  const ACTIVE_INDEXING_RULE: RuleChoice<IndexingReading> := RuleChoice(
    id := "ca-17054-TY2025-INDEXING",
    chosen := IndexedTY2025,
    rejected := UnindexedBaseStatute,
    chosenSource := CaSourceIds.CORPUS_ca_540_face_2025__face_page_1__b02 + "; " + CaSourceIds.CORPUS_ca_540_face_2025__face_page_2__b01 + "; " + CaSourceIds.CORPUS_ca_540_inst_2025__line_32_exemption_credits__b02,
    rejectedSource := CaSourceIds.CA_RTC_s17054__a + "; " + CaSourceIds.CA_RTC_s17054__b + "; " + CaSourceIds.CA_RTC_s17054__d_1 + "; " + CaSourceIds.CA_RTC_s17054_1__b,
    reason := "R&TC § 17054(i) and § 17054.1(f) explicitly delegate annual CCPI inflation recomputation to the FTB; TY 2025 Form 540 publishes $153 (personal/blind/senior), $475 (dependent), and thresholds $252,203 / $378,310 / $504,411."
  )

  const ACTIVE_MFJ_DEP_BAR_RULE: RuleChoice<MfjDependentBarReading> := RuleChoice(
    id := "ca-17054-MFJ-ONE-DEP-BAR",
    chosen := PerIndividualBar,
    rejected := WholeJointCreditBar,
    chosenSource := CaSourceIds.CORPUS_ca_540_inst_2025__line_7_personal_exemptions__b01,
    rejectedSource := CaSourceIds.CA_RTC_s17054__h,
    reason := "§ 17054(h) zeros 'the credit amount applicable to that individual', which is ambiguous for a joint return where only one spouse can be claimed as a dependent. Form 540 Line 7 instructions adopt the per-individual reading (enter 1 on Line 7)."
  )

  const ACTIVE_MFS_BLIND_SPOUSE_RULE: RuleChoice<MfsBlindSpouseReading> := RuleChoice(
    id := "ca-17054-MFS-BLIND-SPOUSE",
    chosen := RequireStatuteSpouseBlindTest,
    rejected := AllowSpouseBlindWithoutIncomeTest,
    chosenSource := CaSourceIds.CA_RTC_s17054__f,
    rejectedSource := CaSourceIds.CORPUS_ca_540_face_2025__face_page_1__b02,
    reason := "Form 540 face line 8 omits the statutory MFS conditions in § 17054(f) requiring the blind spouse to have no gross income and not be the dependent of another taxpayer. Under the 4-test checklist no override applies, so the statute governs."
  )

  function ConflictRecords(): seq<RuleConflictRecord> {
    [
      RuleConflictRecord(
        id := ACTIVE_INDEXING_RULE.id,
        moduleName := "CA_RTC_17054_ExemptionCredits",
        kind := "delegated_table",
        chosenLabel := "IndexedTY2025 ($153 / $475; thresholds $252,203 / $378,310 / $504,411)",
        rejectedLabel := "UnindexedBaseStatute ($52 / $104 / $227; thresholds $100,000 / $150,000 / $200,000)",
        chosenSource := ACTIVE_INDEXING_RULE.chosenSource,
        rejectedSource := ACTIVE_INDEXING_RULE.rejectedSource,
        whenScope := "all TY 2025 Form 540 returns",
        reason := ACTIVE_INDEXING_RULE.reason
      ),
      RuleConflictRecord(
        id := ACTIVE_MFJ_DEP_BAR_RULE.id,
        moduleName := "CA_RTC_17054_ExemptionCredits",
        kind := "choice",
        chosenLabel := "PerIndividualBar (Line 7 = 1 when exactly one MFJ spouse is a dependent)",
        rejectedLabel := "WholeJointCreditBar (Line 7 = 0 if either MFJ spouse is a dependent)",
        chosenSource := ACTIVE_MFJ_DEP_BAR_RULE.chosenSource,
        rejectedSource := ACTIVE_MFJ_DEP_BAR_RULE.rejectedSource,
        whenScope := "MFJ returns where exactly one spouse can be claimed as a dependent",
        reason := ACTIVE_MFJ_DEP_BAR_RULE.reason
      ),
      RuleConflictRecord(
        id := ACTIVE_MFS_BLIND_SPOUSE_RULE.id,
        moduleName := "CA_RTC_17054_ExemptionCredits",
        kind := "choice",
        chosenLabel := "RequireStatuteSpouseBlindTest (blind && no gross income && not dependent)",
        rejectedLabel := "AllowSpouseBlindWithoutIncomeTest (blind only, literal face line 8)",
        chosenSource := ACTIVE_MFS_BLIND_SPOUSE_RULE.chosenSource,
        rejectedSource := ACTIVE_MFS_BLIND_SPOUSE_RULE.rejectedSource,
        whenScope := "MFS returns with a blind spouse who has gross income or is a dependent of another",
        reason := ACTIVE_MFS_BLIND_SPOUSE_RULE.reason
      )
    ]
  }

  // =========================================================================
  // 3. Typed Inputs, Policy, and Return Snapshot
  // =========================================================================

  datatype DependentInfo = DependentInfo(
    qualifiesUnderSec151cAnd17056: bool,  // ca-rtc-2025::sec::s17054::d-1
    hasSec6109Tin: bool,                  // ca-rtc-2025::sec::s17054::d-2-A (I)
    ineligibleForTin: bool,               // ca-rtc-2025::sec::s17054::d-2-A (II)
    hasFtb3568AltId: bool                 // ca-540-inst-2025::sec::line-10-dependent-exemptions::b02
  )

  datatype Facts = Facts(
    filingStatus: FilingStatus,
    federalAgi: Dollars,                  // Form 540 line 13 (or RDP pro forma AGI)
    primaryIsDependent: bool,             // Line 6 / § 17054(h)
    spouseIsDependent: bool,              // Line 6 / § 17054(h) (MFJ; also MFS § 17054(f))
    primaryIsBlind: bool,                 // § 17054(e), (g)
    spouseIsBlind: bool,                  // § 17054(e), (f), (g)
    spouseHasNoGrossIncome: bool,         // § 17054(f) (MFS blind spouse condition)
    primaryIsSenior: bool,                // § 17054(c): 65+ by Dec 31, 2025 (or Jan 1, 2026)
    spouseIsSenior: bool,                 // § 17054(c) (MFJ)
    dependents: seq<DependentInfo>,       // § 17054(d)(1)-(2)
    line31TaxBeforeExemptions: Dollars    // Form 540 line 31
  )

  predicate ValidFacts(f: Facts) {
    f.line31TaxBeforeExemptions >= 0
  }

  datatype Policy = Policy(
    indexing: IndexingReading,
    mfjDepBar: MfjDependentBarReading,
    mfsBlindSpouse: MfsBlindSpouseReading
  )

  const DEFAULT_POLICY: Policy := Policy(
    indexing := ACTIVE_INDEXING_RULE.chosen,
    mfjDepBar := ACTIVE_MFJ_DEP_BAR_RULE.chosen,
    mfsBlindSpouse := ACTIVE_MFS_BLIND_SPOUSE_RULE.chosen
  )

  // Printed Form 540 exemption lines only (internal AGI Limitation Worksheet
  // intermediate lines are computed inside the checker without requiring callers
  // to copy unprinted worksheet lines into ReturnSnapshot).
  datatype ReturnSnapshot = ReturnSnapshot(
    line6DependentChecked: bool,
    line7Count: int,
    line7Amount: Dollars,
    line8Count: int,
    line8Amount: Dollars,
    line9Count: int,
    line9Amount: Dollars,
    line10Count: int,
    line10Amount: Dollars,
    line11TotalBeforePhaseout: Dollars,
    line32ExemptionCredits: Dollars,      // Worksheet line n / Form 540 line 32
    line33TaxAfterExemptions: Dollars     // Form 540 line 33
  )

  // =========================================================================
  // 4. Clause-Atomic Statutory Functions
  // =========================================================================

  // ca-rtc-2025::sec::s17054::a, ::b, ::c, ::e, ::f, ::i
  // ca-540-face-2025::sec::face-page-1::b02
  function Clause_17054_i_UnitPersonalBlindSenior(p: Policy): Dollars {
    match p.indexing
      case IndexedTY2025 => UNIT_PBS_2025
      case UnindexedBaseStatute => UNIT_PBS_BASE
  }

  // ca-rtc-2025::sec::s17054::d-1, ::d-3, ::i
  // Note: § 17054(d)(3)(A) parity ceased to be operative after 2011 (or 2013 if DOF notice);
  // § 17054(d)(3)(B) restores the § 17054(d)(1) credit amount for TY 2025.
  // ca-540-face-2025::sec::face-page-2::b01
  function Clause_17054_d1_UnitDependent(p: Policy): Dollars {
    match p.indexing
      case IndexedTY2025 => UNIT_DEP_2025
      case UnindexedBaseStatute => UNIT_DEP_BASE
  }

  // ca-rtc-2025::sec::s17054.1::b, ::f
  // ca-540-inst-2025::sec::line-32-exemption-credits::b02
  function Clause_17054_1_b_Threshold(status: FilingStatus, p: Policy): Dollars {
    match p.indexing {
      case IndexedTY2025 =>
        (match status {
          case Single => THRESHOLD_SINGLE_MFS_2025
          case MFS => THRESHOLD_SINGLE_MFS_2025
          case HOH => THRESHOLD_HOH_2025
          case MFJ => THRESHOLD_MFJ_QSS_2025
          case QSS => THRESHOLD_MFJ_QSS_2025
        })
      case UnindexedBaseStatute =>
        (match status {
          case Single => THRESHOLD_SINGLE_MFS_BASE
          case MFS => THRESHOLD_SINGLE_MFS_BASE
          case HOH => THRESHOLD_HOH_BASE
          case MFJ => THRESHOLD_MFJ_QSS_BASE
          case QSS => THRESHOLD_MFJ_QSS_BASE
        })
    }
  }

  // ca-rtc-2025::sec::s17054.1::a (1), (3)
  // ca-540-inst-2025::sec::agi-limitation-worksheet::b01 (line d)
  function Clause_17054_1_a3_IncrementSize(status: FilingStatus): Dollars {
    if status == MFS then INCREMENT_MFS else INCREMENT_STANDARD
  }

  // ca-540-face-2025::sec::face-page-1::b02 (line 6)
  // ca-rtc-2025::sec::s17054::h
  function Clause_540_Line6_DependentChecked(f: Facts): bool {
    if f.filingStatus == MFJ then f.primaryIsDependent || f.spouseIsDependent
    else f.primaryIsDependent
  }

  // ca-rtc-2025::sec::s17054::a, ::b
  // ca-540-face-2025::sec::face-page-1::b02 (line 7)
  function Clause_17054_ab_BasePersonalCount(status: FilingStatus): int {
    match status
      case Single => 1
      case MFS => 1
      case HOH => 1
      case MFJ => 2
      case QSS => 2
  }

  // ca-rtc-2025::sec::s17054::a, ::b, ::h
  // ca-540-inst-2025::sec::line-7-personal-exemptions::b01
  // Note: QSS is omitted from the line-7 instructions' "Yes" table, but § 17054(h)
  // bars the credit for any individual claimable as a dependent by another taxpayer.
  function Clause_17054_h_Line7PersonalCount(f: Facts, p: Policy): int {
    match f.filingStatus {
      case MFJ =>
        if f.primaryIsDependent && f.spouseIsDependent then 0
        else if f.primaryIsDependent || f.spouseIsDependent then
          (match p.mfjDepBar {
            case PerIndividualBar => 1
            case WholeJointCreditBar => 0
          })
        else 2
      case QSS =>
        if f.primaryIsDependent then 0 else Clause_17054_ab_BasePersonalCount(QSS)
      case Single =>
        if f.primaryIsDependent then 0 else 1
      case MFS =>
        if f.primaryIsDependent then 0 else 1
      case HOH =>
        if f.primaryIsDependent then 0 else 1
    }
  }

  // ca-rtc-2025::sec::s17054::e, ::g, ::h
  // ca-540-inst-2025::sec::line-8-blind-exemptions::b01
  function Clause_17054_e_PrimaryBlindCount(f: Facts): int {
    if f.primaryIsBlind && !f.primaryIsDependent then 1 else 0
  }

  // ca-rtc-2025::sec::s17054::e, ::f, ::g, ::h
  // ca-540-face-2025::sec::face-page-1::b02 (line 8)
  // ca-540-inst-2025::sec::line-8-blind-exemptions::b01
  function Clause_17054_f_SpouseBlindCount(f: Facts, p: Policy): int {
    match f.filingStatus {
      case MFJ =>
        if f.spouseIsBlind && !f.spouseIsDependent then 1 else 0
      case MFS =>
        (match p.mfsBlindSpouse {
          case RequireStatuteSpouseBlindTest =>
            if f.spouseIsBlind && f.spouseHasNoGrossIncome && !f.spouseIsDependent then 1 else 0
          case AllowSpouseBlindWithoutIncomeTest =>
            if f.spouseIsBlind then 1 else 0
        })
      case Single => 0
      case HOH => 0
      case QSS => 0
    }
  }

  // ca-rtc-2025::sec::s17054::e, ::f, ::g, ::h
  // ca-540-face-2025::sec::face-page-1::b02 (line 8)
  function Clause_17054_efg_Line8BlindCount(f: Facts, p: Policy): int {
    Clause_17054_e_PrimaryBlindCount(f) + Clause_17054_f_SpouseBlindCount(f, p)
  }

  // ca-rtc-2025::sec::s17054::c, ::h
  // ca-540-inst-2025::sec::line-9-senior-exemptions::b01
  function Clause_17054_c_PrimarySeniorCount(f: Facts): int {
    if f.primaryIsSenior && !f.primaryIsDependent then 1 else 0
  }

  // ca-rtc-2025::sec::s17054::c, ::h
  // ca-540-inst-2025::sec::line-9-senior-exemptions::b01
  function Clause_17054_c_SpouseSeniorCount(f: Facts): int {
    if f.filingStatus == MFJ && f.spouseIsSenior && !f.spouseIsDependent then 1 else 0
  }

  // ca-rtc-2025::sec::s17054::c, ::h
  // ca-540-face-2025::sec::face-page-1::b02 (line 9)
  function Clause_17054_c_Line9SeniorCount(f: Facts): int {
    Clause_17054_c_PrimarySeniorCount(f) + Clause_17054_c_SpouseSeniorCount(f)
  }

  // ca-rtc-2025::sec::s17054::d-2-A (ii)(I)-(II)
  // ca-540-inst-2025::sec::line-10-dependent-exemptions::b01, ::b02
  predicate Clause_17054_d2A_DependentIdSatisfied(d: DependentInfo) {
    d.hasSec6109Tin || (d.ineligibleForTin && d.hasFtb3568AltId)
  }

  // ca-rtc-2025::sec::s17054::d-1, ::d-2-A
  predicate Clause_17054_d1_DependentQualifies(d: DependentInfo) {
    d.qualifiesUnderSec151cAnd17056 && Clause_17054_d2A_DependentIdSatisfied(d)
  }

  // ca-rtc-2025::sec::s17054::d-1, ::d-2-A
  // ca-540-face-2025::sec::face-page-2::b01 (line 10)
  function Clause_17054_d_Line10DependentCount(ds: seq<DependentInfo>): int {
    if |ds| == 0 then 0
    else (if Clause_17054_d1_DependentQualifies(ds[0]) then 1 else 0)
         + Clause_17054_d_Line10DependentCount(ds[1..])
  }

  // ca-540-face-2025::sec::face-page-1::b02 (line 7 amount)
  function Clause_540_Line7Amount(f: Facts, p: Policy): Dollars {
    Clause_17054_h_Line7PersonalCount(f, p) * Clause_17054_i_UnitPersonalBlindSenior(p)
  }

  // ca-540-face-2025::sec::face-page-1::b02 (line 8 amount)
  function Clause_540_Line8Amount(f: Facts, p: Policy): Dollars {
    Clause_17054_efg_Line8BlindCount(f, p) * Clause_17054_i_UnitPersonalBlindSenior(p)
  }

  // ca-540-face-2025::sec::face-page-1::b02 (line 9 amount)
  function Clause_540_Line9Amount(f: Facts, p: Policy): Dollars {
    Clause_17054_c_Line9SeniorCount(f) * Clause_17054_i_UnitPersonalBlindSenior(p)
  }

  // ca-540-face-2025::sec::face-page-2::b01 (line 10 amount)
  function Clause_540_Line10Amount(f: Facts, p: Policy): Dollars {
    Clause_17054_d_Line10DependentCount(f.dependents) * Clause_17054_d1_UnitDependent(p)
  }

  // ca-540-inst-2025::sec::line-11-exemption-amount::b01
  function Clause_540_Line11Total(f: Facts, p: Policy): Dollars {
    Clause_540_Line7Amount(f, p)
    + Clause_540_Line8Amount(f, p)
    + Clause_540_Line9Amount(f, p)
    + Clause_540_Line10Amount(f, p)
  }

  // ca-rtc-2025::sec::s17054.1::a (1)
  // ca-540-inst-2025::sec::agi-limitation-worksheet::b01 (line c)
  function Clause_17054_1_ExcessAgi(f: Facts, p: Policy): Dollars {
    Pos(f.federalAgi - Clause_17054_1_b_Threshold(f.filingStatus, p))
  }

  // ca-rtc-2025::sec::s17054.1::a (1), (3) — "or fraction thereof" -> CeilDiv
  // ca-540-inst-2025::sec::agi-limitation-worksheet::b01 (line d)
  function Clause_17054_1_Increments(f: Facts, p: Policy): int {
    var excess := Clause_17054_1_ExcessAgi(f, p);
    var incSize := Clause_17054_1_a3_IncrementSize(f.filingStatus);
    if excess > 0 then CeilDiv(excess, incSize) else 0
  }

  // ca-rtc-2025::sec::s17054.1::a (1)
  // ca-540-inst-2025::sec::agi-limitation-worksheet::b01 (line e)
  function Clause_17054_1_ReductionPerExemption(f: Facts, p: Policy): Dollars {
    Clause_17054_1_Increments(f, p) * REDUCTION_PER_INCREMENT
  }

  // Statutory per-unit reference helpers used by `PerUnitFloorMatchesWorksheet`
  // to prove algebraic equivalence with the Form 540 AGI Limitation Worksheet.
  // ca-rtc-2025::sec::s17054.1::a (2) — joint / surviving spouse $12 reduction
  function StatutoryPerUnit_JointPersonalAllowed(increments: int, p: Policy): Dollars {
    var unit := Clause_17054_i_UnitPersonalBlindSenior(p);
    Pos(2 * unit - increments * JOINT_PERSONAL_REDUCTION_PER_INCREMENT)
  }

  // ca-rtc-2025::sec::s17054.1::a (4) — per-unit personal/blind/senior floor at $0
  function StatutoryPerUnit_SinglePbsAllowed(increments: int, p: Policy): Dollars {
    Pos(Clause_17054_i_UnitPersonalBlindSenior(p) - increments * REDUCTION_PER_INCREMENT)
  }

  // ca-rtc-2025::sec::s17054.1::a (4) — per-unit dependent floor at $0
  function StatutoryPerUnit_SingleDepAllowed(increments: int, p: Policy): Dollars {
    Pos(Clause_17054_d1_UnitDependent(p) - increments * REDUCTION_PER_INCREMENT)
  }

  // ca-540-inst-2025::sec::agi-limitation-worksheet::b01 (line f)
  function Clause_Ws_PbsCount(f: Facts, p: Policy): int {
    Clause_17054_h_Line7PersonalCount(f, p)
    + Clause_17054_efg_Line8BlindCount(f, p)
    + Clause_17054_c_Line9SeniorCount(f)
  }

  // ca-540-inst-2025::sec::agi-limitation-worksheet::b01 (line g)
  function Clause_Ws_PbsReduction(f: Facts, p: Policy): Dollars {
    Clause_17054_1_ReductionPerExemption(f, p) * Clause_Ws_PbsCount(f, p)
  }

  // ca-540-inst-2025::sec::agi-limitation-worksheet::b01 (line h)
  function Clause_Ws_PbsGross(f: Facts, p: Policy): Dollars {
    Clause_540_Line7Amount(f, p) + Clause_540_Line8Amount(f, p) + Clause_540_Line9Amount(f, p)
  }

  // ca-540-inst-2025::sec::agi-limitation-worksheet::b01 (line i)
  // ca-rtc-2025::sec::s17054.1::a (4)
  function Clause_Ws_PbsAllowed(f: Facts, p: Policy): Dollars {
    Pos(Clause_Ws_PbsGross(f, p) - Clause_Ws_PbsReduction(f, p))
  }

  // ca-540-inst-2025::sec::agi-limitation-worksheet::b01 (line j)
  function Clause_Ws_DepCount(f: Facts): int {
    Clause_17054_d_Line10DependentCount(f.dependents)
  }

  // ca-540-inst-2025::sec::agi-limitation-worksheet::b01 (line k)
  function Clause_Ws_DepReduction(f: Facts, p: Policy): Dollars {
    Clause_17054_1_ReductionPerExemption(f, p) * Clause_Ws_DepCount(f)
  }

  // ca-540-inst-2025::sec::agi-limitation-worksheet::b01 (line l)
  function Clause_Ws_DepGross(f: Facts, p: Policy): Dollars {
    Clause_540_Line10Amount(f, p)
  }

  // ca-540-inst-2025::sec::agi-limitation-worksheet::b01 (line m)
  // ca-rtc-2025::sec::s17054.1::a (4)
  function Clause_Ws_DepAllowed(f: Facts, p: Policy): Dollars {
    Pos(Clause_Ws_DepGross(f, p) - Clause_Ws_DepReduction(f, p))
  }

  // ca-540-inst-2025::sec::agi-limitation-worksheet::b01 (line n)
  // ca-540-face-2025::sec::face-page-2::b02 (line 32)
  // ca-rtc-2025::sec::s17054.1::c (1)
  function Clause_540_Line32ExemptionCredits(f: Facts, p: Policy): Dollars {
    Clause_Ws_PbsAllowed(f, p) + Clause_Ws_DepAllowed(f, p)
  }

  // ca-rtc-2025::sec::s17054::text (nonrefundable deduction against tax)
  // ca-540-face-2025::sec::face-page-2::b02 (line 33)
  function Clause_540_Line33TaxAfterExemptions(f: Facts, p: Policy): Dollars {
    Pos(f.line31TaxBeforeExemptions - Clause_540_Line32ExemptionCredits(f, p))
  }

  // =========================================================================
  // 5. Declarative Specification Predicate
  // =========================================================================

  predicate ReturnObeys_CA_RTC_17054_WithPolicy(f: Facts, p: Policy, r: ReturnSnapshot) {
    ValidFacts(f)
    && r.line6DependentChecked == Clause_540_Line6_DependentChecked(f)
    && r.line7Count == Clause_17054_h_Line7PersonalCount(f, p)
    && r.line7Amount == Clause_540_Line7Amount(f, p)
    && r.line8Count == Clause_17054_efg_Line8BlindCount(f, p)
    && r.line8Amount == Clause_540_Line8Amount(f, p)
    && r.line9Count == Clause_17054_c_Line9SeniorCount(f)
    && r.line9Amount == Clause_540_Line9Amount(f, p)
    && r.line10Count == Clause_17054_d_Line10DependentCount(f.dependents)
    && r.line10Amount == Clause_540_Line10Amount(f, p)
    && r.line11TotalBeforePhaseout == Clause_540_Line11Total(f, p)
    && r.line32ExemptionCredits == Clause_540_Line32ExemptionCredits(f, p)
    && r.line33TaxAfterExemptions == Clause_540_Line33TaxAfterExemptions(f, p)
  }

  predicate ReturnObeys_CA_RTC_17054(f: Facts, r: ReturnSnapshot) {
    ReturnObeys_CA_RTC_17054_WithPolicy(f, DEFAULT_POLICY, r)
  }

  // =========================================================================
  // 6. Runtime Checker (with Proven Soundness)
  // =========================================================================

  function CheckCond(
    cond: bool,
    clause: string,
    reason: string,
    expected: Dollars,
    actual: Dollars
  ): seq<ClauseViolation> {
    if cond then []
    else [ClauseViolation("CA R&TC §§ 17054, 17054.1", clause, reason, expected, actual)]
  }

  function CheckEq(
    clause: string,
    reason: string,
    expected: Dollars,
    actual: Dollars
  ): seq<ClauseViolation> {
    CheckCond(actual == expected, clause, reason, expected, actual)
  }

  function BoolToInt(b: bool): int {
    if b then 1 else 0
  }

  function Check_CA_RTC_17054_WithPolicy(f: Facts, p: Policy, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_CA_RTC_17054_WithPolicy(f, p, r)| == 0 <==> ReturnObeys_CA_RTC_17054_WithPolicy(f, p, r)
  {
    CheckCond(ValidFacts(f), "ValidFacts", "Form 540 line 31 tax before exemptions must be non-negative", 0, f.line31TaxBeforeExemptions)
    + CheckEq("line6DependentChecked", "Form 540 line 6 / R&TC § 17054(h) dependent box mismatch", BoolToInt(Clause_540_Line6_DependentChecked(f)), BoolToInt(r.line6DependentChecked))
    + CheckEq("line7Count", "R&TC § 17054(a),(b),(h) personal exemption count mismatch", Clause_17054_h_Line7PersonalCount(f, p), r.line7Count)
    + CheckEq("line7Amount", "Form 540 line 7 personal exemption credit amount mismatch", Clause_540_Line7Amount(f, p), r.line7Amount)
    + CheckEq("line8Count", "R&TC § 17054(e),(f),(g),(h) blind exemption count mismatch", Clause_17054_efg_Line8BlindCount(f, p), r.line8Count)
    + CheckEq("line8Amount", "Form 540 line 8 blind exemption credit amount mismatch", Clause_540_Line8Amount(f, p), r.line8Amount)
    + CheckEq("line9Count", "R&TC § 17054(c),(h) senior exemption count mismatch", Clause_17054_c_Line9SeniorCount(f), r.line9Count)
    + CheckEq("line9Amount", "Form 540 line 9 senior exemption credit amount mismatch", Clause_540_Line9Amount(f, p), r.line9Amount)
    + CheckEq("line10Count", "R&TC § 17054(d)(1),(d)(2)(A) dependent exemption count mismatch", Clause_17054_d_Line10DependentCount(f.dependents), r.line10Count)
    + CheckEq("line10Amount", "Form 540 line 10 dependent exemption credit amount mismatch", Clause_540_Line10Amount(f, p), r.line10Amount)
    + CheckEq("line11TotalBeforePhaseout", "Form 540 line 11 total exemption credits before phaseout mismatch", Clause_540_Line11Total(f, p), r.line11TotalBeforePhaseout)
    + CheckEq("line32ExemptionCredits", "Form 540 line 32 / § 17054.1 phased-out exemption credits mismatch", Clause_540_Line32ExemptionCredits(f, p), r.line32ExemptionCredits)
    + CheckEq("line33TaxAfterExemptions", "Form 540 line 33 tax after exemption credits mismatch", Clause_540_Line33TaxAfterExemptions(f, p), r.line33TaxAfterExemptions)
  }

  function Check_CA_RTC_17054(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_CA_RTC_17054(f, r)| == 0 <==> ReturnObeys_CA_RTC_17054(f, r)
  {
    Check_CA_RTC_17054_WithPolicy(f, DEFAULT_POLICY, r)
  }

  // Convenience constructor for a compliant snapshot (useful for testing & callers)
  function ComputeExpectedSnapshot(f: Facts, p: Policy): ReturnSnapshot
    requires ValidFacts(f)
    ensures ReturnObeys_CA_RTC_17054_WithPolicy(f, p, ComputeExpectedSnapshot(f, p))
  {
    ReturnSnapshot(
      line6DependentChecked := Clause_540_Line6_DependentChecked(f),
      line7Count := Clause_17054_h_Line7PersonalCount(f, p),
      line7Amount := Clause_540_Line7Amount(f, p),
      line8Count := Clause_17054_efg_Line8BlindCount(f, p),
      line8Amount := Clause_540_Line8Amount(f, p),
      line9Count := Clause_17054_c_Line9SeniorCount(f),
      line9Amount := Clause_540_Line9Amount(f, p),
      line10Count := Clause_17054_d_Line10DependentCount(f.dependents),
      line10Amount := Clause_540_Line10Amount(f, p),
      line11TotalBeforePhaseout := Clause_540_Line11Total(f, p),
      line32ExemptionCredits := Clause_540_Line32ExemptionCredits(f, p),
      line33TaxAfterExemptions := Clause_540_Line33TaxAfterExemptions(f, p)
    )
  }

  // =========================================================================
  // 6b. Statutory Subdivision Coverage & Compiled Citations
  // =========================================================================

  function ClauseCitations(): seq<TaxCore.ClauseCitation> {
    [
      ClauseCitation("Clause_17054_i_UnitPersonalBlindSenior", [
        CaSourceIds.CA_RTC_s17054__a,
        CaSourceIds.CA_RTC_s17054__b,
        CaSourceIds.CA_RTC_s17054__c,
        CaSourceIds.CA_RTC_s17054__e,
        CaSourceIds.CA_RTC_s17054__f,
        CaSourceIds.CA_RTC_s17054__i,
        CaSourceIds.CORPUS_ca_540_face_2025__face_page_1__b02
      ]),
      ClauseCitation("Clause_17054_d1_UnitDependent", [
        CaSourceIds.CA_RTC_s17054__d_1,
        CaSourceIds.CA_RTC_s17054__d_3,
        CaSourceIds.CA_RTC_s17054__i,
        CaSourceIds.CORPUS_ca_540_face_2025__face_page_2__b01
      ]),
      ClauseCitation("Clause_17054_1_b_Threshold", [
        CaSourceIds.CA_RTC_s17054_1__b,
        CaSourceIds.CA_RTC_s17054_1__f,
        CaSourceIds.CORPUS_ca_540_inst_2025__line_32_exemption_credits__b02
      ]),
      ClauseCitation("Clause_17054_1_a3_IncrementSize", [
        CaSourceIds.CA_RTC_s17054_1__a,
        CaSourceIds.CORPUS_ca_540_inst_2025__agi_limitation_worksheet__b01
      ]),
      ClauseCitation("Clause_540_Line6_DependentChecked", [
        CaSourceIds.CA_RTC_s17054__h,
        CaSourceIds.CORPUS_ca_540_face_2025__face_page_1__b02
      ]),
      ClauseCitation("Clause_17054_ab_BasePersonalCount", [
        CaSourceIds.CA_RTC_s17054__a,
        CaSourceIds.CA_RTC_s17054__b,
        CaSourceIds.CORPUS_ca_540_face_2025__face_page_1__b02
      ]),
      ClauseCitation("Clause_17054_h_Line7PersonalCount", [
        CaSourceIds.CA_RTC_s17054__a,
        CaSourceIds.CA_RTC_s17054__b,
        CaSourceIds.CA_RTC_s17054__h,
        CaSourceIds.CORPUS_ca_540_inst_2025__line_7_personal_exemptions__b01
      ]),
      ClauseCitation("Clause_17054_e_PrimaryBlindCount", [
        CaSourceIds.CA_RTC_s17054__e,
        CaSourceIds.CA_RTC_s17054__h,
        CaSourceIds.CORPUS_ca_540_inst_2025__line_8_blind_exemptions__b01
      ]),
      ClauseCitation("Clause_17054_f_SpouseBlindCount", [
        CaSourceIds.CA_RTC_s17054__e,
        CaSourceIds.CA_RTC_s17054__f,
        CaSourceIds.CA_RTC_s17054__h,
        CaSourceIds.CORPUS_ca_540_face_2025__face_page_1__b02,
        CaSourceIds.CORPUS_ca_540_inst_2025__line_8_blind_exemptions__b01
      ]),
      ClauseCitation("Clause_17054_efg_Line8BlindCount", [
        CaSourceIds.CA_RTC_s17054__e,
        CaSourceIds.CA_RTC_s17054__f,
        CaSourceIds.CA_RTC_s17054__h,
        CaSourceIds.CORPUS_ca_540_face_2025__face_page_1__b02
      ]),
      ClauseCitation("Clause_17054_c_PrimarySeniorCount", [
        CaSourceIds.CA_RTC_s17054__c,
        CaSourceIds.CA_RTC_s17054__h,
        CaSourceIds.CORPUS_ca_540_inst_2025__line_9_senior_exemptions__b01
      ]),
      ClauseCitation("Clause_17054_c_SpouseSeniorCount", [
        CaSourceIds.CA_RTC_s17054__c,
        CaSourceIds.CA_RTC_s17054__h,
        CaSourceIds.CORPUS_ca_540_inst_2025__line_9_senior_exemptions__b01
      ]),
      ClauseCitation("Clause_17054_c_Line9SeniorCount", [
        CaSourceIds.CA_RTC_s17054__c,
        CaSourceIds.CA_RTC_s17054__h,
        CaSourceIds.CORPUS_ca_540_face_2025__face_page_1__b02
      ]),
      ClauseCitation("Clause_17054_d2A_DependentIdSatisfied", [
        CaSourceIds.CA_RTC_s17054__d_2_A,
        CaSourceIds.CORPUS_ca_540_inst_2025__line_10_dependent_exemptions__b01,
        CaSourceIds.CORPUS_ca_540_inst_2025__line_10_dependent_exemptions__b02
      ]),
      ClauseCitation("Clause_17054_d1_DependentQualifies", [
        CaSourceIds.CA_RTC_s17054__d_1,
        CaSourceIds.CA_RTC_s17054__d_2_A
      ]),
      ClauseCitation("Clause_17054_d_Line10DependentCount", [
        CaSourceIds.CA_RTC_s17054__d_1,
        CaSourceIds.CA_RTC_s17054__d_2_A,
        CaSourceIds.CORPUS_ca_540_face_2025__face_page_2__b01
      ]),
      ClauseCitation("Clause_540_Line7Amount", [CaSourceIds.CORPUS_ca_540_face_2025__face_page_1__b02]),
      ClauseCitation("Clause_540_Line8Amount", [CaSourceIds.CORPUS_ca_540_face_2025__face_page_1__b02]),
      ClauseCitation("Clause_540_Line9Amount", [CaSourceIds.CORPUS_ca_540_face_2025__face_page_1__b02]),
      ClauseCitation("Clause_540_Line10Amount", [CaSourceIds.CORPUS_ca_540_face_2025__face_page_2__b01]),
      ClauseCitation("Clause_540_Line11Total", [CaSourceIds.CORPUS_ca_540_inst_2025__line_11_exemption_amount__b01]),
      ClauseCitation("Clause_17054_1_ExcessAgi", [
        CaSourceIds.CA_RTC_s17054_1__a,
        CaSourceIds.CORPUS_ca_540_inst_2025__agi_limitation_worksheet__b01
      ]),
      ClauseCitation("Clause_17054_1_Increments", [
        CaSourceIds.CA_RTC_s17054_1__a,
        CaSourceIds.CORPUS_ca_540_inst_2025__agi_limitation_worksheet__b01
      ]),
      ClauseCitation("Clause_17054_1_ReductionPerExemption", [
        CaSourceIds.CA_RTC_s17054_1__a,
        CaSourceIds.CORPUS_ca_540_inst_2025__agi_limitation_worksheet__b01
      ]),
      ClauseCitation("Clause_Ws_PbsCount", [CaSourceIds.CORPUS_ca_540_inst_2025__agi_limitation_worksheet__b01]),
      ClauseCitation("Clause_Ws_PbsReduction", [CaSourceIds.CORPUS_ca_540_inst_2025__agi_limitation_worksheet__b01]),
      ClauseCitation("Clause_Ws_PbsGross", [CaSourceIds.CORPUS_ca_540_inst_2025__agi_limitation_worksheet__b01]),
      ClauseCitation("Clause_Ws_PbsAllowed", [
        CaSourceIds.CA_RTC_s17054_1__a,
        CaSourceIds.CORPUS_ca_540_inst_2025__agi_limitation_worksheet__b01
      ]),
      ClauseCitation("Clause_Ws_DepCount", [CaSourceIds.CORPUS_ca_540_inst_2025__agi_limitation_worksheet__b01]),
      ClauseCitation("Clause_Ws_DepReduction", [CaSourceIds.CORPUS_ca_540_inst_2025__agi_limitation_worksheet__b01]),
      ClauseCitation("Clause_Ws_DepGross", [CaSourceIds.CORPUS_ca_540_inst_2025__agi_limitation_worksheet__b01]),
      ClauseCitation("Clause_Ws_DepAllowed", [
        CaSourceIds.CA_RTC_s17054_1__a,
        CaSourceIds.CORPUS_ca_540_inst_2025__agi_limitation_worksheet__b01
      ]),
      ClauseCitation("Clause_540_Line32ExemptionCredits", [
        CaSourceIds.CA_RTC_s17054_1__c,
        CaSourceIds.CORPUS_ca_540_inst_2025__agi_limitation_worksheet__b01,
        CaSourceIds.CORPUS_ca_540_face_2025__face_page_2__b02
      ]),
      ClauseCitation("Clause_540_Line33TaxAfterExemptions", [
        CaSourceIds.CA_RTC_s17054__text,
        CaSourceIds.CORPUS_ca_540_face_2025__face_page_2__b02
      ])
    ]
  }

  function Coverage(): TaxCore.ModuleCoverage {
    ModuleCoverage(
      moduleName := "CA_RTC_17054_ExemptionCredits",
      coveredSections := [CaSourceIds.SEC_CA_RTC_s17054, CaSourceIds.SEC_CA_RTC_s17054_1],
      clauseCitations := ClauseCitations(),
      outOfScope := [
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17054__d_2_B, "FTB math-error assessment procedure under R&TC § 19051 for omitted dependent TINs is administrative, not a return-line calculation."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17054__g, "Medical visual-acuity definition of blindness (20/200 or 20-degree field) is an upstream medical fact supplied via boolean flags."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17054_1__d, "Nonresident and part-year resident pre-proration sequencing rule is covered by sibling module CA_RTC_17041_NR_NonresidentRatio."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17054_1__e, "Cross-reference to R&TC § 17021.5 for marital status determination is supplied upstream via FilingStatus."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17054_1__g, "Historical effective-date clause applying section to taxable years beginning on or after January 1, 1991.")
      ]
    )
  }

  // =========================================================================
  // 7. Helper Arithmetic Lemmas
  // =========================================================================

  lemma CeilDivMonotone(a: int, b: int, d: int)
    requires 0 <= a <= b && d > 0
    ensures CeilDiv(a, d) <= CeilDiv(b, d)
  {
    var qa := (a + d - 1) / d;
    var qb := (b + d - 1) / d;
    assert qa * d + (a + d - 1) % d == a + d - 1;
    assert qb * d + (b + d - 1) % d == b + d - 1;
    assert 0 <= (a + d - 1) % d < d && 0 <= (b + d - 1) % d < d;
    if qa > qb {
      assert (qa - qb) >= 1;
      assert (qa - qb) * d >= d;
    }
  }

  lemma PosScaleDistributes(k: int, x: int)
    requires k >= 0
    ensures k * Pos(x) == Pos(k * x)
  {
    if x >= 0 {
      assert k * x >= 0;
    } else {
      assert k * x <= 0;
    }
  }

  lemma Line10CountNonNeg(ds: seq<DependentInfo>)
    ensures 0 <= Clause_17054_d_Line10DependentCount(ds) <= |ds|
  {
    if |ds| > 0 {
      Line10CountNonNeg(ds[1..]);
    }
  }

  // =========================================================================
  // 8. Machine-Checked Statutory Theorems (Z3 Lemmas)
  // =========================================================================

  // Theorem 1: Uniqueness (zero loophole — statute uniquely determines every line)
  lemma ExemptionCreditsUnique(f: Facts, p: Policy, r1: ReturnSnapshot, r2: ReturnSnapshot)
    requires ReturnObeys_CA_RTC_17054_WithPolicy(f, p, r1)
    requires ReturnObeys_CA_RTC_17054_WithPolicy(f, p, r2)
    ensures r1 == r2
  {}

  // Theorem 2: Non-negativity and Statutory Bounds
  lemma ExemptionCreditsBounds(f: Facts, p: Policy, r: ReturnSnapshot)
    requires ReturnObeys_CA_RTC_17054_WithPolicy(f, p, r)
    ensures r.line7Count >= 0 && r.line8Count >= 0 && r.line9Count >= 0 && r.line10Count >= 0
    ensures r.line7Amount >= 0 && r.line8Amount >= 0 && r.line9Amount >= 0 && r.line10Amount >= 0
    ensures r.line11TotalBeforePhaseout >= 0
    ensures Clause_17054_1_ExcessAgi(f, p) >= 0 && Clause_17054_1_Increments(f, p) >= 0 && Clause_17054_1_ReductionPerExemption(f, p) >= 0
    ensures Clause_Ws_PbsAllowed(f, p) >= 0 && Clause_Ws_PbsAllowed(f, p) <= Clause_Ws_PbsGross(f, p)
    ensures Clause_Ws_DepAllowed(f, p) >= 0 && Clause_Ws_DepAllowed(f, p) <= Clause_Ws_DepGross(f, p)
    ensures 0 <= r.line32ExemptionCredits <= r.line11TotalBeforePhaseout
    ensures 0 <= r.line33TaxAfterExemptions <= f.line31TaxBeforeExemptions
  {
    Line10CountNonNeg(f.dependents);
  }

  // Theorem 3: Below-or-at-threshold means zero phaseout (Line 32 == Line 11)
  lemma NoPhaseoutAtOrBelowThreshold(f: Facts, p: Policy)
    requires f.federalAgi <= Clause_17054_1_b_Threshold(f.filingStatus, p)
    ensures Clause_17054_1_ExcessAgi(f, p) == 0
    ensures Clause_17054_1_Increments(f, p) == 0
    ensures Clause_17054_1_ReductionPerExemption(f, p) == 0
    ensures Clause_540_Line32ExemptionCredits(f, p) == Clause_540_Line11Total(f, p)
  {
    Line10CountNonNeg(f.dependents);
  }

  lemma MulLeRight(a: int, b: int, c: int)
    requires a <= b && c >= 0
    ensures a * c <= b * c
  {
    assert (b - a) * c >= 0;
  }

  // Theorem 4: Step-function monotonicity in federal AGI
  // Higher federal AGI NEVER increases exemption credits (and never decreases tax after exemptions).
  lemma MonotoneNonIncreasingInFederalAgi(f1: Facts, f2: Facts, p: Policy)
    requires f2 == f1.(federalAgi := f2.federalAgi)
    requires f1.federalAgi <= f2.federalAgi
    ensures Clause_17054_1_ExcessAgi(f1, p) <= Clause_17054_1_ExcessAgi(f2, p)
    ensures Clause_17054_1_Increments(f1, p) <= Clause_17054_1_Increments(f2, p)
    ensures Clause_540_Line32ExemptionCredits(f2, p) <= Clause_540_Line32ExemptionCredits(f1, p)
    ensures Clause_540_Line33TaxAfterExemptions(f1, p) <= Clause_540_Line33TaxAfterExemptions(f2, p)
  {
    var ex1 := Clause_17054_1_ExcessAgi(f1, p);
    var ex2 := Clause_17054_1_ExcessAgi(f2, p);
    var incSize := Clause_17054_1_a3_IncrementSize(f1.filingStatus);
    assert 0 <= ex1 <= ex2;
    if ex1 > 0 {
      CeilDivMonotone(ex1, ex2, incSize);
    }
    var inc1 := Clause_17054_1_Increments(f1, p);
    var inc2 := Clause_17054_1_Increments(f2, p);
    assert inc1 <= inc2;
    var r1 := Clause_17054_1_ReductionPerExemption(f1, p);
    var r2 := Clause_17054_1_ReductionPerExemption(f2, p);
    assert r1 <= r2;
    var pbsCount := Clause_Ws_PbsCount(f1, p);
    var depCount := Clause_Ws_DepCount(f1);
    Line10CountNonNeg(f1.dependents);
    assert pbsCount >= 0 && depCount >= 0;
    assert Clause_Ws_PbsCount(f2, p) == pbsCount;
    assert Clause_Ws_DepCount(f2) == depCount;
    assert Clause_Ws_PbsGross(f2, p) == Clause_Ws_PbsGross(f1, p);
    assert Clause_Ws_DepGross(f2, p) == Clause_Ws_DepGross(f1, p);
    MulLeRight(r1, r2, pbsCount);
    MulLeRight(r1, r2, depCount);
    assert Clause_Ws_PbsReduction(f1, p) <= Clause_Ws_PbsReduction(f2, p);
    assert Clause_Ws_DepReduction(f1, p) <= Clause_Ws_DepReduction(f2, p);
    assert Clause_Ws_PbsAllowed(f2, p) <= Clause_Ws_PbsAllowed(f1, p);
    assert Clause_Ws_DepAllowed(f2, p) <= Clause_Ws_DepAllowed(f1, p);
  }

  // Theorem 5: Full phaseout bounds (TY 2025: 26 increments zeros PBS, 80 increments zeros dependents & total)
  lemma FullPhaseoutBounds2025(f: Facts, p: Policy)
    requires p.indexing == IndexedTY2025
    ensures Clause_17054_1_Increments(f, p) >= 26 ==> Clause_Ws_PbsAllowed(f, p) == 0
    ensures Clause_17054_1_Increments(f, p) >= 80 ==> Clause_Ws_DepAllowed(f, p) == 0
    ensures Clause_17054_1_Increments(f, p) >= 80 ==> Clause_540_Line32ExemptionCredits(f, p) == 0
  {
    var incs := Clause_17054_1_Increments(f, p);
    var pbsCount := Clause_Ws_PbsCount(f, p);
    var depCount := Clause_Ws_DepCount(f);
    Line10CountNonNeg(f.dependents);
    if incs >= 26 {
      assert incs * REDUCTION_PER_INCREMENT >= 156 >= UNIT_PBS_2025;
      assert Clause_Ws_PbsReduction(f, p) >= Clause_Ws_PbsGross(f, p);
    }
    if incs >= 80 {
      assert incs * REDUCTION_PER_INCREMENT >= 480 >= UNIT_DEP_2025;
      assert Clause_Ws_DepReduction(f, p) >= Clause_Ws_DepGross(f, p);
    }
  }

  // Theorem 6: Exact equivalence of per-unit statutory flooring (§ 17054.1(a)(1),(2),(4))
  // and Form 540 AGI Limitation Worksheet category-grouped flooring (lines i, m, n).
  lemma PerUnitFloorMatchesWorksheet(f: Facts, p: Policy)
    ensures Clause_Ws_PbsAllowed(f, p) ==
      Clause_Ws_PbsCount(f, p) * StatutoryPerUnit_SinglePbsAllowed(Clause_17054_1_Increments(f, p), p)
    ensures Clause_Ws_DepAllowed(f, p) ==
      Clause_Ws_DepCount(f) * StatutoryPerUnit_SingleDepAllowed(Clause_17054_1_Increments(f, p), p)
    ensures StatutoryPerUnit_JointPersonalAllowed(Clause_17054_1_Increments(f, p), p) ==
      2 * StatutoryPerUnit_SinglePbsAllowed(Clause_17054_1_Increments(f, p), p)
  {
    var incs := Clause_17054_1_Increments(f, p);
    var r := incs * REDUCTION_PER_INCREMENT;
    var pbsCount := Clause_Ws_PbsCount(f, p);
    var depCount := Clause_Ws_DepCount(f);
    var unitPbs := Clause_17054_i_UnitPersonalBlindSenior(p);
    var unitDep := Clause_17054_d1_UnitDependent(p);
    Line10CountNonNeg(f.dependents);
    PosScaleDistributes(pbsCount, unitPbs - r);
    PosScaleDistributes(depCount, unitDep - r);
    PosScaleDistributes(2, unitPbs - r);
    assert pbsCount * (unitPbs - r) == pbsCount * unitPbs - r * pbsCount;
    assert depCount * (unitDep - r) == depCount * unitDep - r * depCount;
  }

  // Theorem 7: Separate category flooring strictly preserves dependent credits when PBS is phased out
  // (concrete proof showing why pooling lines 7-10 into a single floor violates § 17054.1(a)(4)).
  lemma SeparateFloorsStrictlyExceedPooledFloor()
    ensures (
      var f := Facts(
        filingStatus := Single,
        federalAgi := THRESHOLD_SINGLE_MFS_2025 + 30 * INCREMENT_STANDARD,
        primaryIsDependent := false,
        spouseIsDependent := false,
        primaryIsBlind := false,
        spouseIsBlind := false,
        spouseHasNoGrossIncome := false,
        primaryIsSenior := false,
        spouseIsSenior := false,
        dependents := [DependentInfo(true, true, false, false)],
        line31TaxBeforeExemptions := 20000
      );
      var p := DEFAULT_POLICY;
      var separateTotal := Clause_540_Line32ExemptionCredits(f, p);
      var pooledTotal := Pos(Clause_540_Line11Total(f, p) - (Clause_Ws_PbsReduction(f, p) + Clause_Ws_DepReduction(f, p)));
      separateTotal == 295 && pooledTotal == 268 && separateTotal > pooledTotal
    )
  {}

  // Theorem 8: Dependent-of-another bar (§ 17054(h)) zeros primary's own credits
  lemma DependentBarZerosPrimaryCredits(f: Facts, p: Policy)
    requires f.primaryIsDependent
    requires f.filingStatus != MFJ
    ensures Clause_17054_h_Line7PersonalCount(f, p) == 0
    ensures Clause_17054_e_PrimaryBlindCount(f) == 0
    ensures Clause_17054_c_PrimarySeniorCount(f) == 0
  {}

  // =========================================================================
  // 9. Conflict Divergence & Conflict-Zone Boundary Lemmas
  // =========================================================================

  // Conflict 1 (ACTIVE_MFJ_DEP_BAR_RULE): Divergence witness
  lemma MfjDepBarReadingsDiverge()
    ensures (
      var f := Facts(
        filingStatus := MFJ,
        federalAgi := 100000,
        primaryIsDependent := false,
        spouseIsDependent := true,
        primaryIsBlind := false,
        spouseIsBlind := false,
        spouseHasNoGrossIncome := false,
        primaryIsSenior := false,
        spouseIsSenior := false,
        dependents := [],
        line31TaxBeforeExemptions := 5000
      );
      var pChosen := DEFAULT_POLICY.(mfjDepBar := PerIndividualBar);
      var pRejected := DEFAULT_POLICY.(mfjDepBar := WholeJointCreditBar);
      Clause_540_Line32ExemptionCredits(f, pChosen) == 153
      && Clause_540_Line32ExemptionCredits(f, pRejected) == 0
      && Clause_540_Line32ExemptionCredits(f, pChosen) != Clause_540_Line32ExemptionCredits(f, pRejected)
    )
  {}

  // Conflict 1 (ACTIVE_MFJ_DEP_BAR_RULE): Boundary proof
  lemma MfjDepBarReadingsAgreeOutsideOneDepJoint(f: Facts, p: Policy)
    requires !(f.filingStatus == MFJ && (f.primaryIsDependent != f.spouseIsDependent))
    ensures Clause_540_Line32ExemptionCredits(f, p.(mfjDepBar := PerIndividualBar))
         == Clause_540_Line32ExemptionCredits(f, p.(mfjDepBar := WholeJointCreditBar))
  {}

  // Conflict 2 (ACTIVE_MFS_BLIND_SPOUSE_RULE): Divergence witness
  lemma MfsBlindSpouseReadingsDiverge()
    ensures (
      var f := Facts(
        filingStatus := MFS,
        federalAgi := 100000,
        primaryIsDependent := false,
        spouseIsDependent := false,
        primaryIsBlind := false,
        spouseIsBlind := true,
        spouseHasNoGrossIncome := false,
        primaryIsSenior := false,
        spouseIsSenior := false,
        dependents := [],
        line31TaxBeforeExemptions := 5000
      );
      var pChosen := DEFAULT_POLICY.(mfsBlindSpouse := RequireStatuteSpouseBlindTest);
      var pRejected := DEFAULT_POLICY.(mfsBlindSpouse := AllowSpouseBlindWithoutIncomeTest);
      Clause_540_Line8Amount(f, pChosen) == 0
      && Clause_540_Line8Amount(f, pRejected) == 153
      && Clause_540_Line32ExemptionCredits(f, pChosen) != Clause_540_Line32ExemptionCredits(f, pRejected)
    )
  {}

  // Conflict 2 (ACTIVE_MFS_BLIND_SPOUSE_RULE): Boundary proof
  lemma MfsBlindSpouseReadingsAgreeOutsideStatuteZone(f: Facts, p: Policy)
    requires !(f.filingStatus == MFS && f.spouseIsBlind && (!f.spouseHasNoGrossIncome || f.spouseIsDependent))
    ensures Clause_540_Line32ExemptionCredits(f, p.(mfsBlindSpouse := RequireStatuteSpouseBlindTest))
         == Clause_540_Line32ExemptionCredits(f, p.(mfsBlindSpouse := AllowSpouseBlindWithoutIncomeTest))
  {}

  // Conflict 3 (ACTIVE_INDEXING_RULE): Divergence witness (TY 2025 indexed vs unindexed base)
  lemma IndexingReadingsDiverge()
    ensures (
      var f := Facts(
        filingStatus := Single,
        federalAgi := 150000,
        primaryIsDependent := false,
        spouseIsDependent := false,
        primaryIsBlind := false,
        spouseIsBlind := false,
        spouseHasNoGrossIncome := false,
        primaryIsSenior := false,
        spouseIsSenior := false,
        dependents := [DependentInfo(true, true, false, false)],
        line31TaxBeforeExemptions := 10000
      );
      var pChosen := DEFAULT_POLICY.(indexing := IndexedTY2025);
      var pRejected := DEFAULT_POLICY.(indexing := UnindexedBaseStatute);
      Clause_540_Line32ExemptionCredits(f, pChosen) == 628
      && Clause_540_Line32ExemptionCredits(f, pRejected) == 107
      && Clause_540_Line32ExemptionCredits(f, pChosen) != Clause_540_Line32ExemptionCredits(f, pRejected)
    )
  {}

  // Conflict 3 (ACTIVE_INDEXING_RULE): Boundary proof — when zero credits are claimed, both agree at $0
  lemma IndexingReadingsAgreeWhenNoCredits(f: Facts, p: Policy)
    requires Clause_Ws_PbsCount(f, p) == 0 && Clause_Ws_DepCount(f) == 0
    ensures Clause_540_Line32ExemptionCredits(f, p.(indexing := IndexedTY2025)) == 0
    ensures Clause_540_Line32ExemptionCredits(f, p.(indexing := UnindexedBaseStatute)) == 0
  {}
}
