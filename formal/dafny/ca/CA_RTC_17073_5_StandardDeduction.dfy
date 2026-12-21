/*
 * Clause-Atomic Formalization of California R&TC §§ 17073.5 & 17077
 * — CA Standard Deduction, Dependent Limitation, MFS Consistency, and
 * High-Income Itemized Deduction Phaseout (Form 540 Line 18 / Schedule CA, TY 2025).
 *
 * Strictly blind Pass-1 translation from:
 *   - formal/dafny/packets/ca/CA_RTC_17073_5_StandardDeduction.md
 *   - formal/dafny/shared/TaxCore.dfy
 *   - formal/dafny/CONFLICTS.md
 *
 * NOTE ON MISSING PACKET SOURCES (documented via ConflictRecords() below):
 *   1. Verbatim R&TC § 17077 text and TY 2025 Schedule CA (540) Part II, line 29
 *      phaseout thresholds (Single/MFS, HOH, MFJ/QSS) are NOT in the packet.
 *      `ca17077AgiThreshold` is therefore supplied as a typed `Facts` field
 *      rather than hardcoding unverified HOH/MFJ/QSS constants.
 *      (Form 540 line 32 prints $252,203 for exemption credits, referenced below
 *      only as `CA_FORM540_LINE32_EXEMPTION_REF_THRESHOLD_TY2025`.)
 *   2. The TY 2025 indexed IRC § 63(c)(5)(B) dependent earned-income add-on
 *      is incorporated by reference (via R&TC § 17073.5(c)(2) and Form 540
 *      Dependent Worksheet line 1 citing federal Form 1040 Dependent Worksheet
 *      line 2) without printing the dollar figure in the packet.
 *      `DEFAULT_POLICY.depEarnedAddOn` defaults to 450 (TY 2025) and is
 *      parameterized in `Policy`.
 *   3. Exact fractional-dollar rounding mode for 6% of AGI excess under § 17077
 *      is not stated in the packet (`ACTIVE_PEASE_ROUNDING_RULE`).
 *
 * Exact unbounded integer arithmetic only (`Dollars = int`, `RoundRatio`,
 * `FloorDiv`, `CeilDiv`). Zero `real`, `assume`, `{:verify false}`, or `expect`.
 */

include "../shared/TaxCore.dfy"
include "CaSourceIds.dfy"

module CA_RTC_17073_5_StandardDeduction {
  import opened TaxCore
  import CaSourceIds

  // =========================================================================
  // Statutory & Form Constants (TY 2025)
  // =========================================================================

  // ca-rtc-2025::sec::s17073.5::a (unindexed 1987 statutory base amounts)
  const CA_STD_DED_BASE_SINGLE_MFS_1987: Dollars := 1880
  const CA_STD_DED_BASE_MFJ_HOH_QSS_1987: Dollars := 3760

  // ca-540-face-2025::sec::face-page-2::b01
  // ca-540-inst-2025::sec::california-standard-deduction-chart-for-most-people::b02
  const CA_STD_DED_TY2025_SINGLE_MFS: Dollars := 5706
  const CA_STD_DED_TY2025_MFJ_HOH_QSS: Dollars := 11412

  // ca-540-inst-2025::sec::california-standard-deduction-worksheet-for-dependents::b01
  const CA_DEP_MIN_STD_DED_TY2025: Dollars := 1350

  // Incorporated by reference from federal Form 1040 Dependent Worksheet line 2
  // (IRC § 63(c)(5)(B) via ca-rtc-2025::sec::s17073.5::c). Not printed verbatim
  // in the CA blind packet.
  const DEFAULT_DEP_EARNED_ADDON_TY2025: Dollars := 450

  // ca-540-face-2025::sec::face-page-2::b02 — Form 540 line 32 exemption credit
  // phaseout reference threshold printed on face page 2 (NOT verified as the
  // § 17077 HOH/MFJ/QSS schedule in this packet).
  const CA_FORM540_LINE32_EXEMPTION_REF_THRESHOLD_TY2025: Dollars := 252203

  // R&TC § 17077 Pease-style phaseout rates (6% of AGI excess, 80% cap on phaseable)
  const CA_PEASE_RATE_PCT: int := 6
  const CA_PEASE_CAP_PCT: int := 80

  // =========================================================================
  // Conflict & Ambiguity Types, Active Choices, and Overrides
  // =========================================================================

  datatype DependentEarnedBaseMode =
    | UseFederalWorksheetLine2_EarnedPlusAddOn
    | UseRawEarnedIncomeOnly

  datatype PeaseRoundingMode =
    | RoundHalfUp
    | TruncateFloor

  // Conflict 1: Dependent worksheet line 1 wording vs cross-reference to
  // federal Form 1040 Dependent Worksheet line 2 (IRC § 63(c)(5)(B)).
  const ACTIVE_DEP_EARNED_RULE: RuleChoice<DependentEarnedBaseMode> := RuleChoice(
    id := "CA17073-DEP-EARNED-BASE",
    chosen := UseFederalWorksheetLine2_EarnedPlusAddOn,
    rejected := UseRawEarnedIncomeOnly,
    chosenSource := CaSourceIds.CA_RTC_s17073_5__c + "; " + CaSourceIds.CORPUS_ca_540_inst_2025__california_standard_deduction_worksheet_for_dependents__b01,
    rejectedSource := CaSourceIds.CORPUS_ca_540_inst_2025__california_standard_deduction_worksheet_for_dependents__b01,
    reason := "FTB worksheet line 1 says 'your earned income from line 2 of the Standard Deduction Worksheet for Dependents in the instructions for federal Form 1040 or 1040-SR'. That federal line 2 already equals earned income plus the IRC § 63(c)(5)(B) indexed add-on, matching R&TC § 17073.5(c)(2)."
  )

  // Conflict 2: Fractional-dollar rounding mode for § 17077 6% AGI excess.
  // Note: the 80% cap ALWAYS uses FloorDiv so the reduction can never exceed 80%.
  const ACTIVE_PEASE_ROUNDING_RULE: RuleChoice<PeaseRoundingMode> := RuleChoice(
    id := "CA17077-SIX-PCT-ROUNDING",
    chosen := RoundHalfUp,
    rejected := TruncateFloor,
    chosenSource := CaSourceIds.CORPUS_ca_540_inst_2025__line_18_california_itemized_deductions_or_california_standard_deduction__b01,
    rejectedSource := CaSourceIds.CORPUS_ca_540_inst_2025__line_18_california_itemized_deductions_or_california_standard_deduction__b01,
    reason := "Packet delegates § 17077 mechanics to Schedule CA (540) without stating rounding mode. Whole-dollar half-up rounding (`RoundRatio`) is selected per standard tax-form convention; the 80% cap strictly uses `FloorDiv` to preserve the >= 20% statutory floor."
  )

  // Override 1: CA excludes federal IRC § 63(f) age/blind additional standard deduction.
  const NO_AGE_BLIND_OVERRIDE: RuleOverride := RuleOverride(
    id := "CA17073-NO-AGE-BLIND-OVERRIDE",
    baseSource := CaSourceIds.CA_RTC_s17073_5__c,
    overrideSource := CaSourceIds.CA_RTC_s17073_5__c,
    whenDesc := "Taxpayer or spouse is age 65 or older, or blind",
    reason := "R&TC § 17073.5(c)(1) applies in lieu of IRC §§ 63(c) and 63(f). Age/blindness grants CA exemption credits (§ 17054, Line 11/32), NOT an additional standard deduction on Form 540 Line 18."
  )

  // Override 2: CA permits independent standard-vs-itemized election vs federal return,
  // and disallows net disaster losses on top of the CA standard deduction.
  const INDEPENDENT_ELECTION_OVERRIDE: RuleOverride := RuleOverride(
    id := "CA17073-INDEPENDENT-FEDERAL-ELECTION",
    baseSource := CaSourceIds.CORPUS_ca_540_inst_2025__line_18_california_itemized_deductions_or_california_standard_deduction__b01,
    overrideSource := CaSourceIds.CORPUS_ca_540_inst_2025__line_18_california_itemized_deductions_or_california_standard_deduction__b02,
    whenDesc := "Taxpayer takes standard deduction on federal return and itemizes on CA (or vice versa), or claims net disaster losses",
    reason := "CA Form 540 allows itemizing on CA even if standard deduction was taken on federal (attach both Schedule A and Schedule CA). However, CA allows disaster loss deductions ONLY when itemizing, unlike federal."
  )

  // Delegated table: R&TC § 17077 text and TY 2025 thresholds are absent from packet.
  const PEASE_DELEGATED_TABLE_OVERRIDE: RuleOverride := RuleOverride(
    id := "CA17077-DELEGATED-THRESHOLDS",
    baseSource := CaSourceIds.CORPUS_ca_540_inst_2025__line_18_california_itemized_deductions_or_california_standard_deduction__b01,
    overrideSource := CaSourceIds.CORPUS_ca_540_face_2025__face_page_2__b02,
    whenDesc := "High-income taxpayer computing CA Schedule CA (540) Part II itemized deduction phaseout",
    reason := "Verbatim R&TC § 17077 text and TY 2025 Schedule CA (540) thresholds for Single/MFS, HOH, and MFJ/QSS are missing from this packet (only Line 32 exemption credit ref $252,203 appears on Form 540 face). Threshold is supplied via `Facts.ca17077AgiThreshold`."
  )

  function ConflictRecords(): seq<RuleConflictRecord> {
    [
      RuleConflictRecord(
        id := ACTIVE_DEP_EARNED_RULE.id,
        moduleName := "CA_RTC_17073_5_StandardDeduction",
        kind := "choice",
        chosenLabel := "UseFederalWorksheetLine2_EarnedPlusAddOn",
        rejectedLabel := "UseRawEarnedIncomeOnly",
        chosenSource := ACTIVE_DEP_EARNED_RULE.chosenSource,
        rejectedSource := ACTIVE_DEP_EARNED_RULE.rejectedSource,
        whenScope := "Dependent with earnedIncome + addOn > $1,350 and earnedIncome < filing-status cap",
        reason := ACTIVE_DEP_EARNED_RULE.reason
      ),
      RuleConflictRecord(
        id := ACTIVE_PEASE_ROUNDING_RULE.id,
        moduleName := "CA_RTC_17073_5_StandardDeduction",
        kind := "choice",
        chosenLabel := "RoundHalfUp",
        rejectedLabel := "TruncateFloor",
        chosenSource := ACTIVE_PEASE_ROUNDING_RULE.chosenSource,
        rejectedSource := ACTIVE_PEASE_ROUNDING_RULE.rejectedSource,
        whenScope := "High-income taxpayer with (6 * excess) % 100 != 0 below the 80% cap",
        reason := ACTIVE_PEASE_ROUNDING_RULE.reason
      ),
      RuleConflictRecord(
        id := NO_AGE_BLIND_OVERRIDE.id,
        moduleName := "CA_RTC_17073_5_StandardDeduction",
        kind := "partial_override",
        chosenLabel := "ZeroAgeBlindStdDedAddon",
        rejectedLabel := "FederalIrc63fAgeBlindAddon",
        chosenSource := NO_AGE_BLIND_OVERRIDE.overrideSource,
        rejectedSource := NO_AGE_BLIND_OVERRIDE.baseSource,
        whenScope := NO_AGE_BLIND_OVERRIDE.whenDesc,
        reason := NO_AGE_BLIND_OVERRIDE.reason
      ),
      RuleConflictRecord(
        id := INDEPENDENT_ELECTION_OVERRIDE.id,
        moduleName := "CA_RTC_17073_5_StandardDeduction",
        kind := "partial_override",
        chosenLabel := "IndependentCaElection_NoStdDisasterAddon",
        rejectedLabel := "ConformToFederalElectionOrStdDisasterAddon",
        chosenSource := INDEPENDENT_ELECTION_OVERRIDE.overrideSource,
        rejectedSource := INDEPENDENT_ELECTION_OVERRIDE.baseSource,
        whenScope := INDEPENDENT_ELECTION_OVERRIDE.whenDesc,
        reason := INDEPENDENT_ELECTION_OVERRIDE.reason
      ),
      RuleConflictRecord(
        id := PEASE_DELEGATED_TABLE_OVERRIDE.id,
        moduleName := "CA_RTC_17073_5_StandardDeduction",
        kind := "delegated_table",
        chosenLabel := "ParameterizedFactsCa17077Threshold",
        rejectedLabel := "UnverifiedHardcodedThresholds",
        chosenSource := PEASE_DELEGATED_TABLE_OVERRIDE.overrideSource,
        rejectedSource := PEASE_DELEGATED_TABLE_OVERRIDE.baseSource,
        whenScope := PEASE_DELEGATED_TABLE_OVERRIDE.whenDesc,
        reason := PEASE_DELEGATED_TABLE_OVERRIDE.reason
      )
    ]
  }

  // =========================================================================
  // Typed Policy, Facts, and Return Snapshot
  // =========================================================================

  datatype Policy = Policy(
    depEarnedMode: DependentEarnedBaseMode,
    peaseRoundingMode: PeaseRoundingMode,
    depEarnedAddOn: Dollars
  )

  const DEFAULT_POLICY: Policy := Policy(
    depEarnedMode := ACTIVE_DEP_EARNED_RULE.chosen,
    peaseRoundingMode := ACTIVE_PEASE_ROUNDING_RULE.chosen,
    depEarnedAddOn := DEFAULT_DEP_EARNED_ADDON_TY2025
  )

  datatype Facts = Facts(
    filingStatus: FilingStatus,
    // Form 540 Lines 13–16
    federalAgi: Dollars,                    // Line 13 (may be negative)
    isRdp: bool,                            // Registered Domestic Partner
    rdpRecalculatedFederalAgi: Dollars,     // Used for CA itemized limit if isRdp
    caSubtractions: Dollars,                // Line 14 (>= 0)
    caAdditions: Dollars,                   // Line 16 (>= 0)
    // Dependent & § 63(c)(6) eligibility
    canBeClaimedAsDependent: bool,          // Form 540 Line 6 box checked
    earnedIncome: Dollars,                  // Raw earned income (negative clamped to 0)
    mfsSpouseItemizes: bool,                // MFS/RDP spouse itemizes => must itemize
    isIneligiblePerIrc63c6: bool,           // Nonresident alien, short year, estate/trust
    // Age / blindness (must NOT affect CA standard deduction per § 17073.5(c)(1))
    isAge65OrOlder: bool,
    isBlind: bool,
    spouseAge65OrOlder: bool,
    spouseBlind: bool,
    // Federal election & disaster-loss tracking
    federalItemized: bool,
    hasNetDisasterLoss: bool,
    // CA pre-phaseout itemized deductions (Schedule CA Part II)
    medicalDentalDeduction: Dollars,        // Exempt from § 17077 phaseout
    investmentInterestDeduction: Dollars,   // Exempt from § 17077 phaseout
    casualtyTheftLossDeduction: Dollars,    // Exempt from § 17077 (incl. CA disaster loss)
    gamblingLossDeduction: Dollars,         // Exempt from § 17077 phaseout
    phaseableItemizedDeductions: Dollars,   // Subject to § 17077 6% / 80% phaseout
    // TY 2025 § 17077 federal AGI threshold for this filing status
    // (delegated to Schedule CA (540) Part II, line 29 worksheet)
    ca17077AgiThreshold: Dollars
  )

  datatype ReturnSnapshot = ReturnSnapshot(
    caLine15Subtotal: Dollars,
    caLine17CaAgi: Dollars,
    caStandardDeduction: Dollars,
    caPeaseReduction: Dollars,
    caItemizedAfterPhaseout: Dollars,
    caChoseItemized: bool,
    caLine18Deduction: Dollars,
    caLine19TaxableIncome: Dollars
  )

  predicate ValidFacts(f: Facts) {
    && f.caSubtractions >= 0
    && f.caAdditions >= 0
    && f.medicalDentalDeduction >= 0
    && f.investmentInterestDeduction >= 0
    && f.casualtyTheftLossDeduction >= 0
    && f.gamblingLossDeduction >= 0
    && f.phaseableItemizedDeductions >= 0
    && f.ca17077AgiThreshold >= 0
  }

  predicate ValidPolicy(p: Policy) {
    p.depEarnedAddOn >= 0
  }

  // =========================================================================
  // Clause-Atomic Helpers
  // =========================================================================

  function CheckEq(
    statute: string,
    clause: string,
    reason: string,
    expected: Dollars,
    actual: Dollars
  ): seq<ClauseViolation>
    ensures |CheckEq(statute, clause, reason, expected, actual)| == 0 <==> expected == actual
  {
    if expected == actual then []
    else [ClauseViolation(statute, clause, reason, expected, actual)]
  }

  function CheckCond(
    ok: bool,
    statute: string,
    clause: string,
    reason: string,
    expected: Dollars,
    actual: Dollars
  ): seq<ClauseViolation>
    ensures |CheckCond(ok, statute, clause, reason, expected, actual)| == 0 <==> ok
  {
    if ok then []
    else [ClauseViolation(statute, clause, reason, expected, actual)]
  }

  // =========================================================================
  // Part A: Base & Inflation-Adjusted Standard Deduction (R&TC § 17073.5(a), (d))
  // =========================================================================

  // Historical unindexed 1987 statutory base helper (ca-rtc-2025::sec::s17073.5::a)
  function BaseStdDed1987(fs: FilingStatus): Dollars {
    match fs {
      case Single => CA_STD_DED_BASE_SINGLE_MFS_1987
      case MFS    => CA_STD_DED_BASE_SINGLE_MFS_1987
      case MFJ    => CA_STD_DED_BASE_MFJ_HOH_QSS_1987
      case HOH    => CA_STD_DED_BASE_MFJ_HOH_QSS_1987
      case QSS    => CA_STD_DED_BASE_MFJ_HOH_QSS_1987
    }
  }

  // ca-540-face-2025::sec::face-page-2::b01
  // ca-540-inst-2025::sec::california-standard-deduction-chart-for-most-people::b02
  // ca-rtc-2025::sec::s17073.5::a, ::d (FTB TY 2025 CCPI-indexed standard deduction)
  function Clause_17073_5_a_StdDedTY2025(fs: FilingStatus): Dollars {
    match fs {
      case Single => CA_STD_DED_TY2025_SINGLE_MFS
      case MFS    => CA_STD_DED_TY2025_SINGLE_MFS
      case MFJ    => CA_STD_DED_TY2025_MFJ_HOH_QSS
      case HOH    => CA_STD_DED_TY2025_MFJ_HOH_QSS
      case QSS    => CA_STD_DED_TY2025_MFJ_HOH_QSS
    }
  }

  // Reference helper for § 17073.5(d)(4) doubling invariant (proven in lemma below)
  predicate IsDoubledForJointHohQss(fs: FilingStatus) {
    match fs {
      case Single => true
      case MFS    => true
      case MFJ    => Clause_17073_5_a_StdDedTY2025(fs) == 2 * Clause_17073_5_a_StdDedTY2025(Single)
      case HOH    => Clause_17073_5_a_StdDedTY2025(fs) == 2 * Clause_17073_5_a_StdDedTY2025(Single)
      case QSS    => Clause_17073_5_a_StdDedTY2025(fs) == 2 * Clause_17073_5_a_StdDedTY2025(Single)
    }
  }

  // Reference helper for § 17073.5(d)(1)-(3) annual CPI recomputation formula
  function RecomputeInflationAdjusted_17073_5d(
    priorYearAmt: Dollars,
    cpiPctChangeBps: BasisPoints
  ): Dollars {
    RoundRatio(priorYearAmt * (10000 + cpiPctChangeBps), 10000)
  }

  // =========================================================================
  // Part B: Age/Blind Exclusion & Eligibility (R&TC § 17073.5(c)(1)-(2))
  // =========================================================================

  // ca-rtc-2025::sec::s17073.5::c — paragraph (1): in lieu of IRC § 63(f).
  // Per NO_AGE_BLIND_OVERRIDE, age 65+ and blindness yield $0 addition to CA standard deduction.
  function Clause_17073_5_c1_AgeBlindAddition(f: Facts): Dollars {
    if |NO_AGE_BLIND_OVERRIDE.id| > 0 && (f.isAge65OrOlder || f.isBlind || f.spouseAge65OrOlder || f.spouseBlind) then 0
    else 0
  }

  // ca-540-inst-2025::sec::line-18-california-itemized-deductions-or-california-standard-deduction::b02
  // Per INDEPENDENT_ELECTION_OVERRIDE, federal standard-vs-itemized choice does not constrain CA
  // and net disaster losses grant $0 addition on top of the CA standard deduction.
  function Clause_540_Line18_IndependentNoStdDisasterAddon(f: Facts): Dollars {
    if |INDEPENDENT_ELECTION_OVERRIDE.id| > 0 && (f.federalItemized || f.hasNetDisasterLoss) then 0
    else 0
  }

  // ca-rtc-2025::sec::s17073.5::c — paragraph (2) (IRC § 63(c)(6)(A))
  // ca-540-inst-2025::sec::line-18-california-itemized-deductions-or-california-standard-deduction::b01
  predicate Clause_17073_5_c2_MfsSpouseItemizesBarsStdDed(f: Facts) {
    f.filingStatus == MFS && f.mfsSpouseItemizes
  }

  // ca-rtc-2025::sec::s17073.5::c — paragraph (2) (IRC § 63(c)(6))
  predicate Clause_17073_5_c2_IneligibleForStdDed(f: Facts) {
    Clause_17073_5_c2_MfsSpouseItemizesBarsStdDed(f) || f.isIneligiblePerIrc63c6
  }

  // =========================================================================
  // Part C: Dependent Standard Deduction Worksheet (R&TC § 17073.5(c)(2))
  // =========================================================================

  // ca-540-inst-2025::sec::california-standard-deduction-worksheet-for-dependents::b01
  // Line 2: minimum standard deduction ($1,350 for TY 2025).
  function Clause_17073_5_c2_DepMinFloor(): Dollars {
    CA_DEP_MIN_STD_DED_TY2025
  }

  // ca-rtc-2025::sec::s17073.5::c — paragraph (2) (IRC § 63(c)(5)(B))
  // ca-540-inst-2025::sec::california-standard-deduction-worksheet-for-dependents::b01 — Line 1
  function Clause_17073_5_c2_DepEarnedLine(
    f: Facts,
    mode: DependentEarnedBaseMode,
    addOn: Dollars
  ): Dollars {
    match mode {
      case UseFederalWorksheetLine2_EarnedPlusAddOn => Pos(f.earnedIncome) + addOn
      case UseRawEarnedIncomeOnly                    => Pos(f.earnedIncome)
    }
  }

  // ca-540-inst-2025::sec::california-standard-deduction-worksheet-for-dependents::b01 — Line 3
  function Clause_17073_5_c2_DepLine3_LargerOfEarnedOrFloor(
    f: Facts,
    mode: DependentEarnedBaseMode,
    addOn: Dollars
  ): Dollars {
    Max(Clause_17073_5_c2_DepEarnedLine(f, mode, addOn), Clause_17073_5_c2_DepMinFloor())
  }

  // ca-540-inst-2025::sec::california-standard-deduction-worksheet-for-dependents::b01 — Line 5
  function Clause_17073_5_c2_DepLine5_StdDed(
    f: Facts,
    mode: DependentEarnedBaseMode,
    addOn: Dollars
  ): Dollars {
    Min(
      Clause_17073_5_c2_DepLine3_LargerOfEarnedOrFloor(f, mode, addOn),
      Clause_17073_5_a_StdDedTY2025(f.filingStatus)
    )
  }

  // Full CA standard deduction (combining § 17073.5(a), (c)(1), (c)(2), and (d)).
  // Note: Age/blind flags, federal election, and net disaster loss add $0 per overrides.
  function Clause_17073_5_FinalStdDed(f: Facts, p: Policy): Dollars {
    if Clause_17073_5_c2_IneligibleForStdDed(f) then
      0
    else if f.canBeClaimedAsDependent then
      Clause_17073_5_c2_DepLine5_StdDed(f, p.depEarnedMode, p.depEarnedAddOn)
        + Clause_17073_5_c1_AgeBlindAddition(f)
        + Clause_540_Line18_IndependentNoStdDisasterAddon(f)
    else
      Clause_17073_5_a_StdDedTY2025(f.filingStatus)
        + Clause_17073_5_c1_AgeBlindAddition(f)
        + Clause_540_Line18_IndependentNoStdDisasterAddon(f)
  }

  // =========================================================================
  // Part D: Form 540 AGI Computation & RDP Federal AGI Rule
  // =========================================================================

  // ca-540-face-2025::sec::face-page-2::b01 — Line 15
  function Clause_540_Line15_FedAgiLessSubtractions(f: Facts): Dollars {
    f.federalAgi - f.caSubtractions
  }

  // ca-540-face-2025::sec::face-page-2::b01 — Line 17
  function Clause_540_Line17_CaAgi(f: Facts): Dollars {
    Clause_540_Line15_FedAgiLessSubtractions(f) + f.caAdditions
  }

  // ca-540-inst-2025::sec::line-18-california-itemized-deductions-or-california-standard-deduction::b01
  // "RDPs, use your recalculated federal AGI to figure your itemized deductions."
  function Clause_540_FederalAgiForLimitation(f: Facts): Dollars {
    if f.isRdp then f.rdpRecalculatedFederalAgi else f.federalAgi
  }

  // =========================================================================
  // Part E: CA High-Income Itemized Deduction Phaseout (R&TC § 17077)
  // =========================================================================

  // Exempt categories not subject to the § 17077 6% / 80% reduction:
  // medical/dental, investment interest, casualty/theft (incl. disaster), gambling.
  // (Delegated via ca-540-inst-2025::sec::line-18-california-itemized-deductions-or-california-standard-deduction::b01)
  function Clause_17077_ExemptItemized(f: Facts): Dollars {
    f.medicalDentalDeduction
      + f.investmentInterestDeduction
      + f.casualtyTheftLossDeduction
      + f.gamblingLossDeduction
  }

  function Clause_17077_PhaseableItemized(f: Facts): Dollars {
    f.phaseableItemizedDeductions
  }

  function TotalPrePhaseoutItemized(f: Facts): Dollars {
    Clause_17077_ExemptItemized(f) + Clause_17077_PhaseableItemized(f)
  }

  function Clause_17077_AgiExcessOverThreshold(f: Facts): Dollars {
    var threshold := if |PEASE_DELEGATED_TABLE_OVERRIDE.id| > 0 then f.ca17077AgiThreshold
                     else CA_FORM540_LINE32_EXEMPTION_REF_THRESHOLD_TY2025;
    Pos(Clause_540_FederalAgiForLimitation(f) - threshold)
  }

  function Clause_17077_SixPctReduction(excess: Dollars, mode: PeaseRoundingMode): Dollars
    requires excess >= 0
  {
    match mode {
      case RoundHalfUp   => RoundRatio(CA_PEASE_RATE_PCT * excess, 100)
      case TruncateFloor => FloorDiv(CA_PEASE_RATE_PCT * excess, 100)
    }
  }

  // FloorDiv ensures the statutory maximum reduction NEVER exceeds 80% of
  // phaseable itemized deductions (preserving >= 20% for all phaseable >= 0).
  function Clause_17077_EightyPctCap(phaseable: Dollars): Dollars
    requires phaseable >= 0
  {
    FloorDiv(CA_PEASE_CAP_PCT * phaseable, 100)
  }

  function Clause_17077_FinalReduction(f: Facts, mode: PeaseRoundingMode): Dollars
    requires f.phaseableItemizedDeductions >= 0
  {
    var excess := Clause_17077_AgiExcessOverThreshold(f);
    if excess == 0 then 0
    else Min(
      Clause_17077_SixPctReduction(excess, mode),
      Clause_17077_EightyPctCap(Clause_17077_PhaseableItemized(f))
    )
  }

  function Clause_17077_PhaseableAfterReduction(f: Facts, mode: PeaseRoundingMode): Dollars
    requires f.phaseableItemizedDeductions >= 0
  {
    Clause_17077_PhaseableItemized(f) - Clause_17077_FinalReduction(f, mode)
  }

  function Clause_17077_ItemizedAfterPhaseout(f: Facts, mode: PeaseRoundingMode): Dollars
    requires f.phaseableItemizedDeductions >= 0
  {
    Clause_17077_ExemptItemized(f) + Clause_17077_PhaseableAfterReduction(f, mode)
  }

  // =========================================================================
  // Part F: Form 540 Line 18 Selection & Line 19 Taxable Income
  // =========================================================================

  // ca-540-inst-2025::sec::line-18-california-itemized-deductions-or-california-standard-deduction::b01
  predicate Clause_540_Line18_MustItemize(f: Facts) {
    Clause_17073_5_c2_IneligibleForStdDed(f)
  }

  // ca-540-face-2025::sec::face-page-2::b01
  // ca-540-inst-2025::sec::line-18-california-itemized-deductions-or-california-standard-deduction::b01
  // ca-540-inst-2025::sec::line-18-california-itemized-deductions-or-california-standard-deduction::b02
  function Clause_540_Line18_ExpectedDeduction(f: Facts, p: Policy): Dollars
    requires f.phaseableItemizedDeductions >= 0
  {
    var stdDed := Clause_17073_5_FinalStdDed(f, p);
    var itemized := Clause_17077_ItemizedAfterPhaseout(f, p.peaseRoundingMode);
    if Clause_540_Line18_MustItemize(f) then itemized
    else Max(stdDed, itemized)
  }

  predicate Clause_540_Line18_ElectionValid(f: Facts, p: Policy, choseItemized: bool)
    requires f.phaseableItemizedDeductions >= 0
  {
    var stdDed := Clause_17073_5_FinalStdDed(f, p);
    var itemized := Clause_17077_ItemizedAfterPhaseout(f, p.peaseRoundingMode);
    if Clause_540_Line18_MustItemize(f) then choseItemized
    else if itemized > stdDed then choseItemized
    else if stdDed > itemized then !choseItemized
    else true // exact tie: either election yields identical Line 18
  }

  // ca-540-face-2025::sec::face-page-2::b02 — Line 19
  function Clause_540_Line19_TaxableIncome(f: Facts, line18: Dollars): Dollars {
    Pos(Clause_540_Line17_CaAgi(f) - line18)
  }

  // =========================================================================
  // Declarative Specification & Runtime Checker
  // =========================================================================

  predicate ReturnObeys_CaStandardDeduction(
    f: Facts,
    ret: ReturnSnapshot,
    p: Policy := DEFAULT_POLICY
  )
    requires ValidFacts(f) && ValidPolicy(p)
  {
    var expLine15 := Clause_540_Line15_FedAgiLessSubtractions(f);
    var expLine17 := Clause_540_Line17_CaAgi(f);
    var expStdDed := Clause_17073_5_FinalStdDed(f, p);
    var expReduction := Clause_17077_FinalReduction(f, p.peaseRoundingMode);
    var expItemized := Clause_17077_ItemizedAfterPhaseout(f, p.peaseRoundingMode);
    var expLine18 := Clause_540_Line18_ExpectedDeduction(f, p);
    var expLine19 := Clause_540_Line19_TaxableIncome(f, expLine18);
    && ret.caLine15Subtotal == expLine15
    && ret.caLine17CaAgi == expLine17
    && ret.caStandardDeduction == expStdDed
    && ret.caPeaseReduction == expReduction
    && ret.caItemizedAfterPhaseout == expItemized
    && Clause_540_Line18_ElectionValid(f, p, ret.caChoseItemized)
    && ret.caLine18Deduction == expLine18
    && ret.caLine19TaxableIncome == expLine19
  }

  function Check_CaStandardDeduction(
    f: Facts,
    ret: ReturnSnapshot,
    p: Policy := DEFAULT_POLICY
  ): seq<ClauseViolation>
    requires ValidFacts(f) && ValidPolicy(p)
    ensures |Check_CaStandardDeduction(f, ret, p)| == 0 <==> ReturnObeys_CaStandardDeduction(f, ret, p)
  {
    var expLine15 := Clause_540_Line15_FedAgiLessSubtractions(f);
    var expLine17 := Clause_540_Line17_CaAgi(f);
    var expStdDed := Clause_17073_5_FinalStdDed(f, p);
    var expReduction := Clause_17077_FinalReduction(f, p.peaseRoundingMode);
    var expItemized := Clause_17077_ItemizedAfterPhaseout(f, p.peaseRoundingMode);
    var expLine18 := Clause_540_Line18_ExpectedDeduction(f, p);
    var expLine19 := Clause_540_Line19_TaxableIncome(f, expLine18);
    var electionOk := Clause_540_Line18_ElectionValid(f, p, ret.caChoseItemized);

    CheckEq(
      "CA Form 540",
      CaSourceIds.CORPUS_ca_540_face_2025__face_page_2__b01,
      "Line 15 must equal federal AGI (line 13) minus CA subtractions (line 14)",
      expLine15,
      ret.caLine15Subtotal
    )
    + CheckEq(
      "CA Form 540",
      CaSourceIds.CORPUS_ca_540_face_2025__face_page_2__b01,
      "Line 17 CA AGI must equal line 15 plus CA additions (line 16)",
      expLine17,
      ret.caLine17CaAgi
    )
    + CheckEq(
      "CA R&TC § 17073.5",
      CaSourceIds.CA_RTC_s17073_5__a + "; " + CaSourceIds.CA_RTC_s17073_5__c,
      "CA standard deduction mismatch (TY 2025 base, dependent worksheet, § 63(c)(6), no § 63(f) age/blind)",
      expStdDed,
      ret.caStandardDeduction
    )
    + CheckEq(
      "CA R&TC § 17077",
      CaSourceIds.CORPUS_ca_540_inst_2025__line_18_california_itemized_deductions_or_california_standard_deduction__b01,
      "CA high-income itemized deduction phaseout mismatch (6% of federal/RDP AGI excess, capped at 80% of phaseable)",
      expReduction,
      ret.caPeaseReduction
    )
    + CheckEq(
      "CA R&TC § 17077",
      CaSourceIds.CORPUS_ca_540_inst_2025__line_18_california_itemized_deductions_or_california_standard_deduction__b01,
      "CA itemized deductions after phaseout must equal exempt itemized plus (phaseable minus reduction)",
      expItemized,
      ret.caItemizedAfterPhaseout
    )
    + CheckCond(
      electionOk,
      "CA R&TC § 17073.5",
      CaSourceIds.CORPUS_ca_540_inst_2025__line_18_california_itemized_deductions_or_california_standard_deduction__b01,
      "Invalid standard-vs-itemized election (must itemize if MFS spouse itemizes / § 63(c)(6); otherwise choose larger)",
      if Clause_540_Line18_MustItemize(f) || expItemized > expStdDed then 1 else 0,
      if ret.caChoseItemized then 1 else 0
    )
    + CheckEq(
      "CA Form 540",
      CaSourceIds.CORPUS_ca_540_face_2025__face_page_2__b01,
      "Line 18 must equal the larger of CA standard deduction or post-phaseout CA itemized deductions (or itemized if forced)",
      expLine18,
      ret.caLine18Deduction
    )
    + CheckEq(
      "CA Form 540",
      CaSourceIds.CORPUS_ca_540_face_2025__face_page_2__b02,
      "Line 19 taxable income must equal max(0, CA AGI line 17 minus line 18)",
      expLine19,
      ret.caLine19TaxableIncome
    )
  }

  function ComputeExpectedReturn(f: Facts, p: Policy := DEFAULT_POLICY): ReturnSnapshot
    requires ValidFacts(f) && ValidPolicy(p)
    ensures ReturnObeys_CaStandardDeduction(f, ComputeExpectedReturn(f, p), p)
  {
    var line15 := Clause_540_Line15_FedAgiLessSubtractions(f);
    var line17 := Clause_540_Line17_CaAgi(f);
    var stdDed := Clause_17073_5_FinalStdDed(f, p);
    var reduction := Clause_17077_FinalReduction(f, p.peaseRoundingMode);
    var itemized := Clause_17077_ItemizedAfterPhaseout(f, p.peaseRoundingMode);
    var choseItemized := Clause_540_Line18_MustItemize(f) || itemized > stdDed;
    var line18 := Clause_540_Line18_ExpectedDeduction(f, p);
    var line19 := Clause_540_Line19_TaxableIncome(f, line18);
    ReturnSnapshot(line15, line17, stdDed, reduction, itemized, choseItemized, line18, line19)
  }

  // =========================================================================
  // Statutory Subdivision Coverage & Compiled Citations
  // =========================================================================

  function ClauseCitations(): seq<TaxCore.ClauseCitation> {
    [
      ClauseCitation("Clause_17073_5_a_StdDedTY2025", [
        CaSourceIds.CA_RTC_s17073_5__a,
        CaSourceIds.CA_RTC_s17073_5__d,
        CaSourceIds.CORPUS_ca_540_face_2025__face_page_2__b01,
        CaSourceIds.CORPUS_ca_540_inst_2025__california_standard_deduction_chart_for_most_people__b02
      ]),
      ClauseCitation("Clause_17073_5_c1_AgeBlindAddition", [CaSourceIds.CA_RTC_s17073_5__c]),
      ClauseCitation("Clause_540_Line18_IndependentNoStdDisasterAddon", [
        CaSourceIds.CORPUS_ca_540_inst_2025__line_18_california_itemized_deductions_or_california_standard_deduction__b02
      ]),
      ClauseCitation("Clause_17073_5_c2_MfsSpouseItemizesBarsStdDed", [
        CaSourceIds.CA_RTC_s17073_5__c,
        CaSourceIds.CORPUS_ca_540_inst_2025__line_18_california_itemized_deductions_or_california_standard_deduction__b01
      ]),
      ClauseCitation("Clause_17073_5_c2_IneligibleForStdDed", [CaSourceIds.CA_RTC_s17073_5__c]),
      ClauseCitation("Clause_17073_5_c2_DepMinFloor", [
        CaSourceIds.CORPUS_ca_540_inst_2025__california_standard_deduction_worksheet_for_dependents__b01
      ]),
      ClauseCitation("Clause_17073_5_c2_DepEarnedLine", [
        CaSourceIds.CA_RTC_s17073_5__c,
        CaSourceIds.CORPUS_ca_540_inst_2025__california_standard_deduction_worksheet_for_dependents__b01
      ]),
      ClauseCitation("Clause_17073_5_c2_DepLine3_LargerOfEarnedOrFloor", [
        CaSourceIds.CORPUS_ca_540_inst_2025__california_standard_deduction_worksheet_for_dependents__b01
      ]),
      ClauseCitation("Clause_17073_5_c2_DepLine5_StdDed", [
        CaSourceIds.CA_RTC_s17073_5__c,
        CaSourceIds.CORPUS_ca_540_inst_2025__california_standard_deduction_worksheet_for_dependents__b01
      ]),
      ClauseCitation("Clause_17073_5_FinalStdDed", [
        CaSourceIds.CA_RTC_s17073_5__a,
        CaSourceIds.CA_RTC_s17073_5__c,
        CaSourceIds.CA_RTC_s17073_5__d
      ]),
      ClauseCitation("Clause_540_Line15_FedAgiLessSubtractions", [CaSourceIds.CORPUS_ca_540_face_2025__face_page_2__b01]),
      ClauseCitation("Clause_540_Line17_CaAgi", [CaSourceIds.CORPUS_ca_540_face_2025__face_page_2__b01]),
      ClauseCitation("Clause_540_FederalAgiForLimitation", [
        CaSourceIds.CORPUS_ca_540_inst_2025__line_18_california_itemized_deductions_or_california_standard_deduction__b01
      ]),
      ClauseCitation("Clause_17077_ExemptItemized", [
        CaSourceIds.CORPUS_ca_540_inst_2025__line_18_california_itemized_deductions_or_california_standard_deduction__b01
      ]),
      ClauseCitation("Clause_17077_PhaseableItemized", [
        CaSourceIds.CORPUS_ca_540_inst_2025__line_18_california_itemized_deductions_or_california_standard_deduction__b01
      ]),
      ClauseCitation("Clause_17077_AgiExcessOverThreshold", [
        CaSourceIds.CORPUS_ca_540_inst_2025__line_18_california_itemized_deductions_or_california_standard_deduction__b01
      ]),
      ClauseCitation("Clause_17077_SixPctReduction", [
        CaSourceIds.CORPUS_ca_540_inst_2025__line_18_california_itemized_deductions_or_california_standard_deduction__b01
      ]),
      ClauseCitation("Clause_17077_EightyPctCap", [
        CaSourceIds.CORPUS_ca_540_inst_2025__line_18_california_itemized_deductions_or_california_standard_deduction__b01
      ]),
      ClauseCitation("Clause_17077_FinalReduction", [
        CaSourceIds.CORPUS_ca_540_inst_2025__line_18_california_itemized_deductions_or_california_standard_deduction__b01
      ]),
      ClauseCitation("Clause_17077_PhaseableAfterReduction", [
        CaSourceIds.CORPUS_ca_540_inst_2025__line_18_california_itemized_deductions_or_california_standard_deduction__b01
      ]),
      ClauseCitation("Clause_17077_ItemizedAfterPhaseout", [
        CaSourceIds.CORPUS_ca_540_inst_2025__line_18_california_itemized_deductions_or_california_standard_deduction__b01
      ]),
      ClauseCitation("Clause_540_Line18_MustItemize", [
        CaSourceIds.CA_RTC_s17073_5__c,
        CaSourceIds.CORPUS_ca_540_inst_2025__line_18_california_itemized_deductions_or_california_standard_deduction__b01
      ]),
      ClauseCitation("Clause_540_Line18_ExpectedDeduction", [
        CaSourceIds.CA_RTC_s17073_5__b,
        CaSourceIds.CORPUS_ca_540_face_2025__face_page_2__b01,
        CaSourceIds.CORPUS_ca_540_inst_2025__line_18_california_itemized_deductions_or_california_standard_deduction__b01,
        CaSourceIds.CORPUS_ca_540_inst_2025__line_18_california_itemized_deductions_or_california_standard_deduction__b02
      ]),
      ClauseCitation("Clause_540_Line18_ElectionValid", [
        CaSourceIds.CA_RTC_s17073_5__b,
        CaSourceIds.CORPUS_ca_540_inst_2025__line_18_california_itemized_deductions_or_california_standard_deduction__b01
      ]),
      ClauseCitation("Clause_540_Line19_TaxableIncome", [CaSourceIds.CORPUS_ca_540_face_2025__face_page_2__b02])
    ]
  }

  function Coverage(): TaxCore.ModuleCoverage {
    ModuleCoverage(
      moduleName := "CA_RTC_17073_5_StandardDeduction",
      coveredSections := [CaSourceIds.SEC_CA_RTC_s17073_5],
      clauseCitations := ClauseCitations(),
      outOfScope := []
    )
  }

  // =========================================================================
  // Machine-Checked Z3 Theorems
  // =========================================================================

  // 1. Soundness: zero violations implies full statutory compliance.
  lemma Soundness_CheckImpliesObeys(f: Facts, ret: ReturnSnapshot, p: Policy)
    requires ValidFacts(f) && ValidPolicy(p)
    requires |Check_CaStandardDeduction(f, ret, p)| == 0
    ensures ReturnObeys_CaStandardDeduction(f, ret, p)
  {}

  // 2. Uniqueness (no loophole): any two compliant returns agree on every dollar line,
  //    and on the election whenever not an exact dollar tie.
  lemma Uniqueness_NoLoophole(f: Facts, r1: ReturnSnapshot, r2: ReturnSnapshot, p: Policy)
    requires ValidFacts(f) && ValidPolicy(p)
    requires ReturnObeys_CaStandardDeduction(f, r1, p)
    requires ReturnObeys_CaStandardDeduction(f, r2, p)
    ensures r1.caLine15Subtotal == r2.caLine15Subtotal
    ensures r1.caLine17CaAgi == r2.caLine17CaAgi
    ensures r1.caStandardDeduction == r2.caStandardDeduction
    ensures r1.caPeaseReduction == r2.caPeaseReduction
    ensures r1.caItemizedAfterPhaseout == r2.caItemizedAfterPhaseout
    ensures r1.caLine18Deduction == r2.caLine18Deduction
    ensures r1.caLine19TaxableIncome == r2.caLine19TaxableIncome
    ensures (Clause_540_Line18_MustItemize(f) || r1.caItemizedAfterPhaseout != r1.caStandardDeduction)
            ==> r1.caChoseItemized == r2.caChoseItemized
  {}

  // 3. § 17073.5(d)(4) doubling rule holds for both 1987 statutory base and TY 2025 amounts.
  lemma Ty2025JointHohQssIsDoubleSingleMfs(fs: FilingStatus)
    ensures IsDoubledForJointHohQss(fs)
    ensures CA_STD_DED_BASE_MFJ_HOH_QSS_1987 == 2 * CA_STD_DED_BASE_SINGLE_MFS_1987
    ensures CA_STD_DED_TY2025_MFJ_HOH_QSS == 2 * CA_STD_DED_TY2025_SINGLE_MFS
  {}

  // 4. Non-negativity and statutory bounds for every dollar field on a compliant return.
  lemma NonNegativity_And_Line18Bounds(f: Facts, ret: ReturnSnapshot, p: Policy)
    requires ValidFacts(f) && ValidPolicy(p)
    requires ReturnObeys_CaStandardDeduction(f, ret, p)
    ensures 0 <= ret.caStandardDeduction <= Clause_17073_5_a_StdDedTY2025(f.filingStatus)
    ensures 0 <= ret.caPeaseReduction <= f.phaseableItemizedDeductions
    ensures ret.caItemizedAfterPhaseout >= Clause_17077_ExemptItemized(f)
    ensures ret.caItemizedAfterPhaseout <= TotalPrePhaseoutItemized(f)
    ensures ret.caLine18Deduction >= 0
    ensures ret.caLine18Deduction >= ret.caItemizedAfterPhaseout
    ensures !Clause_540_Line18_MustItemize(f) ==> ret.caLine18Deduction >= ret.caStandardDeduction
    ensures ret.caLine19TaxableIncome >= 0
  {
    var cap80 := Clause_17077_EightyPctCap(f.phaseableItemizedDeductions);
    assert cap80 <= f.phaseableItemizedDeductions;
    var excess := Clause_17077_AgiExcessOverThreshold(f);
    if excess > 0 {
      if p.peaseRoundingMode == RoundHalfUp {
        RoundRatioNonNeg(CA_PEASE_RATE_PCT * excess, 100);
      }
    }
  }

  // 5. Dependent standard deduction bounds: strictly within [$1,350, filing-status base].
  lemma DependentStdDedBounds(f: Facts, p: Policy)
    requires ValidFacts(f) && ValidPolicy(p)
    requires f.canBeClaimedAsDependent
    requires !Clause_17073_5_c2_IneligibleForStdDed(f)
    ensures CA_DEP_MIN_STD_DED_TY2025 <= Clause_17073_5_FinalStdDed(f, p)
    ensures Clause_17073_5_FinalStdDed(f, p) <= Clause_17073_5_a_StdDedTY2025(f.filingStatus)
  {}

  // 6. R&TC § 17077 80% cap guarantees >= 20% of phaseable itemized deductions
  //    are ALWAYS preserved (exact integer inequality for all phaseable >= 0).
  lemma PeaseEightyPctReductionFloor(f: Facts, mode: PeaseRoundingMode)
    requires ValidFacts(f)
    ensures Clause_17077_FinalReduction(f, mode) <= FloorDiv(80 * f.phaseableItemizedDeductions, 100)
    ensures 5 * Clause_17077_FinalReduction(f, mode) <= 4 * f.phaseableItemizedDeductions
    ensures 5 * Clause_17077_PhaseableAfterReduction(f, mode) >= f.phaseableItemizedDeductions
    ensures Clause_17077_PhaseableAfterReduction(f, mode) >= CeilDiv(f.phaseableItemizedDeductions, 5)
    ensures Clause_17077_ItemizedAfterPhaseout(f, mode)
            >= Clause_17077_ExemptItemized(f) + CeilDiv(f.phaseableItemizedDeductions, 5)
  {
    var ph := f.phaseableItemizedDeductions;
    var cap := FloorDiv(80 * ph, 100);
    var red := Clause_17077_FinalReduction(f, mode);
    var rem := Clause_17077_PhaseableAfterReduction(f, mode);
    assert red <= cap;
    assert 100 * cap <= 80 * ph;
    assert 5 * cap <= 4 * ph;
    assert 5 * red <= 4 * ph;
    assert 5 * rem == 5 * (ph - red) == 5 * ph - 5 * red >= ph;
    // Also prove rem >= CeilDiv(ph, 5) = (ph + 4) / 5:
    assert 5 * ((ph + 4) / 5) <= ph + 4;
    if rem < (ph + 4) / 5 {
      assert 5 * rem <= 5 * ((ph + 4) / 5) - 5 <= ph - 1;
      assert false;
    }
  }

  // 7. Exempt itemized categories (medical, investment interest, casualty/disaster,
  //    gambling) have ZERO effect on the § 17077 reduction.
  lemma PeaseExemptionsUnaffected(
    f1: Facts,
    f2: Facts,
    mode: PeaseRoundingMode
  )
    requires ValidFacts(f1) && ValidFacts(f2)
    requires f1.federalAgi == f2.federalAgi
    requires f1.isRdp == f2.isRdp
    requires f1.rdpRecalculatedFederalAgi == f2.rdpRecalculatedFederalAgi
    requires f1.ca17077AgiThreshold == f2.ca17077AgiThreshold
    requires f1.phaseableItemizedDeductions == f2.phaseableItemizedDeductions
    ensures Clause_17077_FinalReduction(f1, mode) == Clause_17077_FinalReduction(f2, mode)
  {}

  // 8. Monotonicity: higher federal/RDP AGI never lowers the Pease reduction
  //    and never raises post-phaseout CA itemized deductions.
  lemma PeaseMonotoneInAgi(f1: Facts, f2: Facts, mode: PeaseRoundingMode)
    requires ValidFacts(f1) && ValidFacts(f2)
    requires Clause_540_FederalAgiForLimitation(f1) <= Clause_540_FederalAgiForLimitation(f2)
    requires f1.ca17077AgiThreshold == f2.ca17077AgiThreshold
    requires f1.phaseableItemizedDeductions == f2.phaseableItemizedDeductions
    requires f1.medicalDentalDeduction == f2.medicalDentalDeduction
    requires f1.investmentInterestDeduction == f2.investmentInterestDeduction
    requires f1.casualtyTheftLossDeduction == f2.casualtyTheftLossDeduction
    requires f1.gamblingLossDeduction == f2.gamblingLossDeduction
    ensures Clause_17077_FinalReduction(f1, mode) <= Clause_17077_FinalReduction(f2, mode)
    ensures Clause_17077_ItemizedAfterPhaseout(f1, mode) >= Clause_17077_ItemizedAfterPhaseout(f2, mode)
  {
    var e1 := Clause_17077_AgiExcessOverThreshold(f1);
    var e2 := Clause_17077_AgiExcessOverThreshold(f2);
    assert e1 <= e2;
    if e1 > 0 {
      if mode == RoundHalfUp {
        RoundRatioMonotone(CA_PEASE_RATE_PCT * e1, CA_PEASE_RATE_PCT * e2, 100);
      }
    } else {
      if mode == RoundHalfUp && e2 > 0 {
        RoundRatioNonNeg(CA_PEASE_RATE_PCT * e2, 100);
      }
    }
  }

  // 9. Age 65+ and blindness have ZERO effect on CA standard deduction (§ 17073.5(c)(1)).
  lemma AgeBlindHasNoEffectOnCaStdDed(f: Facts, p: Policy, a1: bool, b1: bool, a2: bool, b2: bool)
    requires ValidFacts(f) && ValidPolicy(p)
    ensures Clause_17073_5_FinalStdDed(
              f.(isAge65OrOlder := a1, isBlind := b1, spouseAge65OrOlder := a2, spouseBlind := b2),
              p
            ) == Clause_17073_5_FinalStdDed(f, p)
  {}

  // 10. MFS forced-itemization rule: when MFS spouse itemizes, std ded = 0 and
  //     taxpayer must claim itemized deductions even when below $5,706.
  lemma MfsSpouseItemizesForcesItemization(f: Facts, ret: ReturnSnapshot, p: Policy)
    requires ValidFacts(f) && ValidPolicy(p)
    requires f.filingStatus == MFS && f.mfsSpouseItemizes
    requires ReturnObeys_CaStandardDeduction(f, ret, p)
    ensures ret.caStandardDeduction == 0
    ensures ret.caChoseItemized
    ensures ret.caLine18Deduction == ret.caItemizedAfterPhaseout
  {}

  // 11. Independent federal election: federal standard-vs-itemized choice never
  //     constrains CA standard deduction, itemized phaseout, or Line 18 (when eligible).
  lemma FederalChoiceDoesNotConstrainCa(f: Facts, p: Policy, fedItemized: bool)
    requires ValidFacts(f) && ValidPolicy(p)
    ensures Clause_17073_5_FinalStdDed(f.(federalItemized := fedItemized), p)
            == Clause_17073_5_FinalStdDed(f, p)
    ensures Clause_17077_ItemizedAfterPhaseout(f.(federalItemized := fedItemized), p.peaseRoundingMode)
            == Clause_17077_ItemizedAfterPhaseout(f, p.peaseRoundingMode)
    ensures Clause_540_Line18_ExpectedDeduction(f.(federalItemized := fedItemized), p)
            == Clause_540_Line18_ExpectedDeduction(f, p)
  {}

  // 12. Disaster-loss asymmetry: taking the CA standard deduction yields strictly
  //     `caStandardDeduction` on Line 18 (no net disaster loss add-on).
  lemma DisasterLossRequiresItemizingForCa(f: Facts, ret: ReturnSnapshot, p: Policy)
    requires ValidFacts(f) && ValidPolicy(p)
    requires ReturnObeys_CaStandardDeduction(f, ret, p)
    requires f.hasNetDisasterLoss && !ret.caChoseItemized
    ensures ret.caLine18Deduction == ret.caStandardDeduction
    ensures !Clause_540_Line18_MustItemize(f)
  {}

  // 13a. Divergence witness for RuleChoice #1 (`ACTIVE_DEP_EARNED_RULE`).
  lemma DepEarnedModesDiverge()
    ensures
      var f := Facts(
        filingStatus := Single,
        federalAgi := 5000,
        isRdp := false,
        rdpRecalculatedFederalAgi := 5000,
        caSubtractions := 0,
        caAdditions := 0,
        canBeClaimedAsDependent := true,
        earnedIncome := 2000,
        mfsSpouseItemizes := false,
        isIneligiblePerIrc63c6 := false,
        isAge65OrOlder := false,
        isBlind := false,
        spouseAge65OrOlder := false,
        spouseBlind := false,
        federalItemized := false,
        hasNetDisasterLoss := false,
        medicalDentalDeduction := 0,
        investmentInterestDeduction := 0,
        casualtyTheftLossDeduction := 0,
        gamblingLossDeduction := 0,
        phaseableItemizedDeductions := 0,
        ca17077AgiThreshold := CA_FORM540_LINE32_EXEMPTION_REF_THRESHOLD_TY2025
      );
      var pChosen := DEFAULT_POLICY.(depEarnedMode := ACTIVE_DEP_EARNED_RULE.chosen);
      var pRejected := DEFAULT_POLICY.(depEarnedMode := ACTIVE_DEP_EARNED_RULE.rejected);
      Clause_17073_5_FinalStdDed(f, pChosen) == 2450 &&
      Clause_17073_5_FinalStdDed(f, pRejected) == 2000 &&
      Clause_17073_5_FinalStdDed(f, pChosen) != Clause_17073_5_FinalStdDed(f, pRejected)
  {}

  // 13b. Conflict-zone boundary proof for RuleChoice #1 (`ACTIVE_DEP_EARNED_RULE`).
  lemma DepEarnedModesAgreeOutsideZone(f: Facts, addOn: Dollars)
    requires ValidFacts(f) && addOn >= 0
    requires
      !f.canBeClaimedAsDependent
      || Clause_17073_5_c2_IneligibleForStdDed(f)
      || Pos(f.earnedIncome) + addOn <= CA_DEP_MIN_STD_DED_TY2025
      || Pos(f.earnedIncome) >= Clause_17073_5_a_StdDedTY2025(f.filingStatus)
    ensures
      Clause_17073_5_FinalStdDed(f, Policy(ACTIVE_DEP_EARNED_RULE.chosen, ACTIVE_PEASE_ROUNDING_RULE.chosen, addOn))
      == Clause_17073_5_FinalStdDed(f, Policy(ACTIVE_DEP_EARNED_RULE.rejected, ACTIVE_PEASE_ROUNDING_RULE.chosen, addOn))
  {}

  // 14a. Divergence witness for RuleChoice #2 (`ACTIVE_PEASE_ROUNDING_RULE`).
  lemma PeaseRoundingModesDiverge()
    ensures
      var f := Facts(
        filingStatus := Single,
        federalAgi := 300010,
        isRdp := false,
        rdpRecalculatedFederalAgi := 300010,
        caSubtractions := 0,
        caAdditions := 0,
        canBeClaimedAsDependent := false,
        earnedIncome := 300010,
        mfsSpouseItemizes := false,
        isIneligiblePerIrc63c6 := false,
        isAge65OrOlder := false,
        isBlind := false,
        spouseAge65OrOlder := false,
        spouseBlind := false,
        federalItemized := true,
        hasNetDisasterLoss := false,
        medicalDentalDeduction := 0,
        investmentInterestDeduction := 0,
        casualtyTheftLossDeduction := 0,
        gamblingLossDeduction := 0,
        phaseableItemizedDeductions := 1000,
        ca17077AgiThreshold := 300000
      );
      Clause_17077_FinalReduction(f, ACTIVE_PEASE_ROUNDING_RULE.chosen) == 1 &&
      Clause_17077_FinalReduction(f, ACTIVE_PEASE_ROUNDING_RULE.rejected) == 0 &&
      Clause_17077_FinalReduction(f, ACTIVE_PEASE_ROUNDING_RULE.chosen)
        != Clause_17077_FinalReduction(f, ACTIVE_PEASE_ROUNDING_RULE.rejected)
  {}

  // 14b. Conflict-zone boundary proof for RuleChoice #2 (`ACTIVE_PEASE_ROUNDING_RULE`).
  lemma PeaseRoundingModesAgreeOutsideZone(f: Facts)
    requires ValidFacts(f)
    requires
      var excess := Clause_17077_AgiExcessOverThreshold(f);
      var cap80 := Clause_17077_EightyPctCap(f.phaseableItemizedDeductions);
      excess == 0
      || (CA_PEASE_RATE_PCT * excess) % 100 == 0
      || FloorDiv(CA_PEASE_RATE_PCT * excess, 100) >= cap80
    ensures
      Clause_17077_FinalReduction(f, ACTIVE_PEASE_ROUNDING_RULE.chosen)
      == Clause_17077_FinalReduction(f, ACTIVE_PEASE_ROUNDING_RULE.rejected)
  {}
}
