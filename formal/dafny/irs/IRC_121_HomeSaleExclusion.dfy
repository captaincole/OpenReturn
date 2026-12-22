/*
 * IRC § 121 — Exclusion of Gain from Sale of Principal Residence (TY 2025)
 * Clause-atomic Dafny 4.11 Statute-Up Return Checker.
 *
 * Strictly blind translation from:
 *   formal/dafny/packets/IRC_121_HomeSaleExclusion.md
 *
 * Sources covered:
 *   - 26 U.S.C. § 121(a), (b)(1)-(5), (c)(1)-(2), (d)(6), (d)(9) [usc-26-2025]
 *   - 2025 Form 1040 Schedule D Instructions (Sale of Your Home) [irs-1040sd-inst-2025]
 *     (including surviving spouse $500,000 rule under § 121(b)(4)).
 *
 * No inflation adjustment applies: $250,000 and $500,000 are fixed statutory
 * amounts under IRC § 121(b)(1)-(2).
 *
 * All arithmetic uses unbounded integers (`Dollars` / `int`) and exact half-up
 * integer rounding via `TaxCore.RoundRatio`. Zero floating point (`real`).
 */

include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"

module IRC_121_HomeSaleExclusion {
  import opened TaxCore
  import IrsSourceIds

  // Statutory constants (2 years = 730 days, 5 years = 1825 days, 10 years = 3650 days).
  // Note: Statute states "2 years", "5-year period", and "10 years" without specifying
  // leap-year day counts (730 vs 731 days); 365-day years are used throughout.
  const DAYS_2_YEARS: int := 730
  const DAYS_5_YEARS: int := 1825
  const DAYS_10_YEARS: int := 3650

  // usc-26-2025::sec::s121::b-1
  const CAP_250K: Dollars := 250_000
  // usc-26-2025::sec::s121::b-2
  const CAP_500K: Dollars := 500_000

  /*
   * Ambiguous wording / policy choice for § 121(c)(1) applied to joint returns
   * when spouses have asymmetric qualifying periods (e.g., one spouse meets the
   * full 2-year requirement or has a different prior § 121 exclusion date).
   *
   * Source: usc-26-2025::sec::s121::c-1 (read with s121::b-2).
   *   - PerSpouseSum: compute each spouse's separate limitation under (b)(1)
   *     (up to $250,000, pro-rated under (c)(1) if that spouse fails (a)/(b)(3)),
   *     treating either spouse's ownership as both spouses' ownership per (b)(2)(B),
   *     and sum the two limitations.
   *   - JointBaseRatio: apply a single ratio RoundRatio($500,000 * min(sp1, sp2), 730)
   *     directly to the (b)(2)(A) $500,000 base limitation.
   *
   * When both spouses share the same qualifying days (e.g. 365 days each),
   * both readings produce $250,000 (agreeing up to at most $1 half-up rounding
   * on odd day counts).
   */
  datatype PartialJointReading =
    | PerSpouseSum
    | JointBaseRatio

  const ACTIVE_PARTIAL_JOINT_RULE: RuleChoice<PartialJointReading> := RuleChoice(
    "121-C1-JOINT-PARTIAL",
    PerSpouseSum,
    JointBaseRatio,
    IrsSourceIds.USC_s121__c_1,
    IrsSourceIds.USC_s121__c_1,
    "Ambiguous joint partial-exclusion wording in s121(c)(1) cross-referencing s121(b)(2). PerSpouseSum applies s121(b)(2)(B)'s sum-of-individual-entitlements structure so a married couple never receives less than what a single qualifying spouse is entitled to on their own; JointBaseRatio multiplies $500,000 by the shorter spouse's qualifying-days ratio."
  )

  datatype Policy = Policy(
    partialJointReading: PartialJointReading
  )

  const DEFAULT_POLICY: Policy := Policy(
    ACTIVE_PARTIAL_JOINT_RULE.chosen
  )

  function ConflictRecord(): RuleConflictRecord {
    RuleConflictRecord(
      ACTIVE_PARTIAL_JOINT_RULE.id,
      "IRC_121_HomeSaleExclusion",
      "choice",
      "PerSpouseSum",
      "JointBaseRatio",
      ACTIVE_PARTIAL_JOINT_RULE.chosenSource,
      ACTIVE_PARTIAL_JOINT_RULE.rejectedSource,
      "MFJ returns claiming reduced exclusion under s121(c) where spouses have unequal qualifying days",
      ACTIVE_PARTIAL_JOINT_RULE.reason
    )
  }

  /*
   * Typed input facts.
   *
   * Notes on upstream facts owned by Cade / Canon / CPA sign-off:
   *  - `ownershipDaysT1/T2` and `useDaysT1/T2` are aggregate days within the
   *    5-year lookback period (after any elected qualified official extended
   *    duty suspension up to 10 years per irs-1040sd-inst-2025::sec::exceptions-to-test-1::b02).
   *  - `qualifiesForReducedExclusion` reflects the non-algorithmic legal
   *    determination under § 121(c)(2)(B) (change in place of employment,
   *    health, or unforeseen circumstances).
   *  - `exceptionPostLastUseDays`, `exceptionExtendedDutyDays`, and
   *    `exceptionTempAbsenceDays` represent disjoint post-2008 exception
   *    periods included in `nonqualifiedUseDaysPost2008` (pass 0 if already
   *    netted out upstream).
   */
  datatype Facts = Facts(
    filingStatus: FilingStatus,
    realizedGain: Dollars,                      // Net sale gain (proceeds - selling expenses - adjusted basis); may be <= 0
    postMay6_1997_Depreciation: Dollars,        // § 1250(b)(3) depreciation adjustments attributable to periods after May 6, 1997
    totalOwnershipDays: int,                    // Total days property was owned by taxpayer
    nonqualifiedUseDaysPost2008: int,           // Aggregate post-2008 days not used as principal residence during ownership
    exceptionPostLastUseDays: int,              // § 121(b)(5)(C)(ii)(I) days in 5-yr window after last principal-residence use
    exceptionExtendedDutyDays: int,             // § 121(b)(5)(C)(ii)(II) qualified official extended duty days (capped at 10 yrs / 3650 days)
    exceptionTempAbsenceDays: int,              // § 121(b)(5)(C)(ii)(III) temporary absence days (capped at 2 yrs / 730 days)
    ownershipDaysT1: int,                       // Taxpayer 1 ownership days in 5-yr lookback (after any extended-duty suspension)
    useDaysT1: int,                             // Taxpayer 1 principal-residence use days in 5-yr lookback
    priorExclusionIn2YearsT1: bool,             // True if T1 excluded gain under § 121(a) on another sale in prior 2 years
    daysSincePriorExclusionT1: int,             // Days between most recent prior § 121 sale by T1 and this sale (used if priorExclusionIn2YearsT1)
    ownershipDaysT2: int,                       // Spouse (T2) ownership days in 5-yr lookback (for MFJ / surviving spouse)
    useDaysT2: int,                             // Spouse (T2) principal-residence use days in 5-yr lookback
    priorExclusionIn2YearsT2: bool,             // True if T2 excluded gain under § 121(a) on another sale in prior 2 years
    daysSincePriorExclusionT2: int,             // Days between most recent prior § 121 sale by T2 and this sale
    qualifiesForReducedExclusion: bool,         // § 121(c)(2)(B) sale due to job change, health, or unforeseen circumstances
    spouseDeceasedBeforeSale: bool,             // Surviving spouse facts (irs-1040sd-inst-2025::sec::reduced-exclusion::b01; § 121(b)(4))
    daysSinceSpouseDeath: int,                  // Days from spouse's death to sale date
    remarriedBeforeSale: bool,                  // True if surviving spouse remarried before sale date
    receivedForm1099S: bool                     // Reporting trigger per irs-1040sd-inst-2025::sec::sale-of-your-home::b01
  )

  datatype ReturnSnapshot = ReturnSnapshot(
    effectiveDollarCap: Dollars,                // Applicable § 121(b)/(c) dollar cap ($0..$500,000)
    unrecaptured1250Gain: Dollars,              // Gain disallowed under § 121(d)(6) (post-May 6, 1997 depreciation)
    nonqualifiedUseGain: Dollars,               // Gain disallowed under § 121(b)(5)
    excludedGain: Dollars,                      // Final gain excluded from gross income under § 121
    recognizedGain: Dollars,                    // Final taxable gain recognized (= Pos(realizedGain) - excludedGain)
    mustReportOnForm8949: bool                  // Form 8949 reporting trigger (taxable gain > 0 or Form 1099-S received)
  )

  // =========================================================================
  // Section 1: Cade/Canon Decision Predicates (§ 121(a), (b)(2), (b)(3), (b)(4))
  // =========================================================================

  // usc-26-2025::sec::s121::a & irs-1040sd-inst-2025::sec::test-1::b01
  predicate Clause_121_a_MeetsOwnershipTest(ownershipDays: int) {
    ownershipDays >= DAYS_2_YEARS
  }

  // usc-26-2025::sec::s121::a & irs-1040sd-inst-2025::sec::test-1::b01
  predicate Clause_121_a_MeetsUseTest(useDays: int) {
    useDays >= DAYS_2_YEARS
  }

  // usc-26-2025::sec::s121::a & irs-1040sd-inst-2025::sec::test-1::b01
  predicate Clause_121_a_MeetsOwnershipAndUseTest(ownershipDays: int, useDays: int) {
    Clause_121_a_MeetsOwnershipTest(ownershipDays) &&
    Clause_121_a_MeetsUseTest(useDays)
  }

  // usc-26-2025::sec::s121::b-3 & irs-1040sd-inst-2025::sec::test-2::b01
  predicate Clause_121_b3_NoPriorExclusionIn2Years(priorExclusionIn2Years: bool) {
    !priorExclusionIn2Years
  }

  // usc-26-2025::sec::s121::b-2 (subparagraph (A)(i)-(iii))
  predicate Clause_121_b2A_QualifiesJoint500k(f: Facts) {
    f.filingStatus == MFJ &&
    (Clause_121_a_MeetsOwnershipTest(f.ownershipDaysT1) ||
     Clause_121_a_MeetsOwnershipTest(f.ownershipDaysT2)) &&
    Clause_121_a_MeetsUseTest(f.useDaysT1) &&
    Clause_121_a_MeetsUseTest(f.useDaysT2) &&
    Clause_121_b3_NoPriorExclusionIn2Years(f.priorExclusionIn2YearsT1) &&
    Clause_121_b3_NoPriorExclusionIn2Years(f.priorExclusionIn2YearsT2)
  }

  // usc-26-2025::sec::s121::b-4 & irs-1040sd-inst-2025::sec::reduced-exclusion::b01 (surviving spouse rule)
  predicate Clause_121_b4_QualifiesSurvivingSpouse500k(f: Facts) {
    f.filingStatus != MFS &&
    f.spouseDeceasedBeforeSale &&
    !f.remarriedBeforeSale &&
    0 <= f.daysSinceSpouseDeath &&
    f.daysSinceSpouseDeath <= DAYS_2_YEARS &&
    (Clause_121_a_MeetsOwnershipTest(f.ownershipDaysT1) ||
     Clause_121_a_MeetsOwnershipTest(f.ownershipDaysT2)) &&
    Clause_121_a_MeetsUseTest(f.useDaysT1) &&
    Clause_121_a_MeetsUseTest(f.useDaysT2) &&
    Clause_121_b3_NoPriorExclusionIn2Years(f.priorExclusionIn2YearsT1) &&
    Clause_121_b3_NoPriorExclusionIn2Years(f.priorExclusionIn2YearsT2)
  }

  // usc-26-2025::sec::s121::b-2 & irs-1040sd-inst-2025::sec::reduced-exclusion::b01
  predicate Clause_121_b2_QualifiesFor500kJoint(f: Facts) {
    Clause_121_b2A_QualifiesJoint500k(f) ||
    Clause_121_b4_QualifiesSurvivingSpouse500k(f)
  }

  // irs-1040sd-inst-2025::sec::exceptions-to-test-1::b02 (5-year suspension capped at 10 years)
  function Clause_121_d9_ExtendedDutySuspensionCap(rawDays: int): int {
    Min(Pos(rawDays), DAYS_10_YEARS)
  }

  // =========================================================================
  // Section 2: Partial Exclusion (§ 121(c)) & Effective Dollar Cap (§ 121(b)-(c))
  // =========================================================================

  // usc-26-2025::sec::s121::c-1 (subparagraph (B)(i)(I)-(II))
  // Note: If ownership and use periods within the 5-yr window are non-overlapping,
  // Min(owned, used) is an upper bound; upstream intake should supply overlapping days.
  function Clause_121_c1Bi_QualifyingDays(
    ownershipDays: int,
    useDays: int,
    priorExclusionIn2Years: bool,
    daysSincePriorExclusion: int
  ): int {
    var ownedAndUsed := Min(Pos(ownershipDays), Pos(useDays));
    if priorExclusionIn2Years then
      Min(ownedAndUsed, Pos(daysSincePriorExclusion))
    else
      ownedAndUsed
  }

  // usc-26-2025::sec::s121::c-1
  // Reduced exclusion ratio: RoundRatio(baseCap * qualifyingDays, 730), clamped to [0, baseCap].
  function Clause_121_c_PartialCap(baseCap: Dollars, qualifyingDays: int): Dollars
    requires baseCap >= 0
  {
    var clampedDays := Min(Pos(qualifyingDays), DAYS_2_YEARS);
    RoundRatio(baseCap * clampedDays, DAYS_2_YEARS)
  }

  // usc-26-2025::sec::s121::b-1, b-2 (subparagraph (B)), b-3, c-1, c-2
  function Clause_121_SingleSpouseCap(
    ownershipDays: int,
    useDays: int,
    priorExclusionIn2Years: bool,
    daysSincePriorExclusion: int,
    qualifiesForReducedExclusion: bool
  ): Dollars {
    if Clause_121_a_MeetsOwnershipAndUseTest(ownershipDays, useDays) &&
       Clause_121_b3_NoPriorExclusionIn2Years(priorExclusionIn2Years) then
      CAP_250K
    else if qualifiesForReducedExclusion then
      var qDays := Clause_121_c1Bi_QualifyingDays(
        ownershipDays, useDays, priorExclusionIn2Years, daysSincePriorExclusion
      );
      Clause_121_c_PartialCap(CAP_250K, qDays)
    else
      0
  }

  // usc-26-2025::sec::s121::b-2 (subparagraph (B): each spouse treated as owning while either owned)
  // combined with usc-26-2025::sec::s121::c-1 under PerSpouseSum policy.
  function Clause_121_b2B_OtherJointCapPerSpouse(f: Facts): Dollars {
    var jointOwnershipDays := Max(Pos(f.ownershipDaysT1), Pos(f.ownershipDaysT2));
    var cap1 := Clause_121_SingleSpouseCap(
      jointOwnershipDays, f.useDaysT1,
      f.priorExclusionIn2YearsT1, f.daysSincePriorExclusionT1,
      f.qualifiesForReducedExclusion
    );
    var cap2 := Clause_121_SingleSpouseCap(
      jointOwnershipDays, f.useDaysT2,
      f.priorExclusionIn2YearsT2, f.daysSincePriorExclusionT2,
      f.qualifiesForReducedExclusion
    );
    cap1 + cap2
  }

  // Alternative reading of usc-26-2025::sec::s121::c-1 for joint returns under JointBaseRatio.
  function Clause_121_c1_OtherJointCapRatio(f: Facts): Dollars {
    var jointOwnershipDays := Max(Pos(f.ownershipDaysT1), Pos(f.ownershipDaysT2));
    var q1 := Clause_121_c1Bi_QualifyingDays(
      jointOwnershipDays, f.useDaysT1,
      f.priorExclusionIn2YearsT1, f.daysSincePriorExclusionT1
    );
    var q2 := Clause_121_c1Bi_QualifyingDays(
      jointOwnershipDays, f.useDaysT2,
      f.priorExclusionIn2YearsT2, f.daysSincePriorExclusionT2
    );
    if f.qualifiesForReducedExclusion then
      Clause_121_c_PartialCap(CAP_500K, Min(q1, q2))
    else
      // Without (c), falls back to § 121(b)(2)(B) sum of full individual entitlements.
      var cap1 := if Clause_121_a_MeetsOwnershipAndUseTest(jointOwnershipDays, f.useDaysT1) &&
                     Clause_121_b3_NoPriorExclusionIn2Years(f.priorExclusionIn2YearsT1)
                  then CAP_250K else 0;
      var cap2 := if Clause_121_a_MeetsOwnershipAndUseTest(jointOwnershipDays, f.useDaysT2) &&
                     Clause_121_b3_NoPriorExclusionIn2Years(f.priorExclusionIn2YearsT2)
                  then CAP_250K else 0;
      cap1 + cap2
  }

  // usc-26-2025::sec::s121::b-1, b-2, b-3, c-1, c-2 & irs-1040sd-inst-2025::sec::reduced-exclusion::b01
  function Clause_121_EffectiveDollarCap(f: Facts, p: Policy := DEFAULT_POLICY): Dollars {
    if Clause_121_b2_QualifiesFor500kJoint(f) then
      CAP_500K
    else if f.filingStatus == MFJ then
      match p.partialJointReading
        case PerSpouseSum => Clause_121_b2B_OtherJointCapPerSpouse(f)
        case JointBaseRatio => Clause_121_c1_OtherJointCapRatio(f)
    else
      Clause_121_SingleSpouseCap(
        f.ownershipDaysT1, f.useDaysT1,
        f.priorExclusionIn2YearsT1, f.daysSincePriorExclusionT1,
        f.qualifiesForReducedExclusion
      )
  }

  // =========================================================================
  // Section 3: Unrecaptured § 1250 Depreciation Disallowance (§ 121(d)(6))
  // =========================================================================

  // usc-26-2025::sec::s121::d-6
  function Clause_121_d6_DisallowedDepreciation(realizedGain: Dollars, postMay6_1997_Depreciation: Dollars): Dollars {
    Min(Pos(realizedGain), Pos(postMay6_1997_Depreciation))
  }

  // usc-26-2025::sec::s121::b-5-D (apply (d)(6) before (b)(5))
  function Clause_121_b5D_GainAfterDepreciation(realizedGain: Dollars, postMay6_1997_Depreciation: Dollars): Dollars {
    Pos(realizedGain) - Clause_121_d6_DisallowedDepreciation(realizedGain, postMay6_1997_Depreciation)
  }

  // =========================================================================
  // Section 4: Nonqualified Use Gain Disallowance (§ 121(b)(5))
  // =========================================================================

  // usc-26-2025::sec::s121::b-5-C & s121::d-9-B (exception (ii)(II): max 10 years extended duty)
  function Clause_121_b5C_ExtendedDutyExceptionCap(rawDays: int): int {
    Clause_121_d9_ExtendedDutySuspensionCap(rawDays)
  }

  // usc-26-2025::sec::s121::b-5-C (exception (ii)(III): max 2 years temporary absence)
  function Clause_121_b5C_TempAbsenceExceptionCap(rawDays: int): int {
    Min(Pos(rawDays), DAYS_2_YEARS)
  }

  // usc-26-2025::sec::s121::b-5-C (net post-2008 nonqualified use days after (ii)(I)-(III),
  // clamped to [0, Pos(totalOwnershipDays)]).
  function Clause_121_b5C_NetNonqualifiedUseDays(f: Facts): int {
    var net := Pos(f.nonqualifiedUseDaysPost2008)
             - Pos(f.exceptionPostLastUseDays)
             - Clause_121_b5C_ExtendedDutyExceptionCap(f.exceptionExtendedDutyDays)
             - Clause_121_b5C_TempAbsenceExceptionCap(f.exceptionTempAbsenceDays);
    Min(Pos(net), Pos(f.totalOwnershipDays))
  }

  // usc-26-2025::sec::s121::b-5-A, b-5-B, b-5-D
  function Clause_121_b5_NonqualifiedUseGain(
    gainAfterDepreciation: Dollars,
    nonqualifiedUseDays: int,
    totalOwnershipDays: int
  ): Dollars {
    var g := Pos(gainAfterDepreciation);
    var t := Pos(totalOwnershipDays);
    if t == 0 then
      0
    else
      var n := Min(Pos(nonqualifiedUseDays), t);
      RoundRatio(g * n, t)
  }

  // =========================================================================
  // Section 5: Final Excluded Gain, Recognized Gain & Reporting Trigger
  // =========================================================================

  // usc-26-2025::sec::s121::a, b-1, b-2, b-5-A, d-6
  function Clause_121_EligibleGainBeforeCap(f: Facts): Dollars {
    var afterDep := Clause_121_b5D_GainAfterDepreciation(f.realizedGain, f.postMay6_1997_Depreciation);
    var nqDays := Clause_121_b5C_NetNonqualifiedUseDays(f);
    var nqGain := Clause_121_b5_NonqualifiedUseGain(afterDep, nqDays, f.totalOwnershipDays);
    Pos(afterDep - nqGain)
  }

  // usc-26-2025::sec::s121::a, b-1, b-2, c-1
  function Clause_121_ExcludedGain(f: Facts, p: Policy := DEFAULT_POLICY): Dollars {
    Min(Clause_121_EligibleGainBeforeCap(f), Clause_121_EffectiveDollarCap(f, p))
  }

  // irs-1040sd-inst-2025::sec::sale-of-your-home::b01 ("Any gain you can't exclude is taxable.")
  function Clause_121_RecognizedGain(f: Facts, p: Policy := DEFAULT_POLICY): Dollars {
    Pos(f.realizedGain) - Clause_121_ExcludedGain(f, p)
  }

  // irs-1040sd-inst-2025::sec::sale-of-your-home::b01
  predicate Clause_Inst_MustReportOnForm8949(f: Facts, p: Policy := DEFAULT_POLICY) {
    Clause_121_RecognizedGain(f, p) > 0 || f.receivedForm1099S
  }

  // =========================================================================
  // Section 6: Declarative Specification & Sound Runtime Checker
  // =========================================================================

  predicate ReturnObeys_IRC_121(f: Facts, ret: ReturnSnapshot, p: Policy := DEFAULT_POLICY) {
    var expectedCap := Clause_121_EffectiveDollarCap(f, p);
    var expectedDep := Clause_121_d6_DisallowedDepreciation(f.realizedGain, f.postMay6_1997_Depreciation);
    var expectedAfterDep := Clause_121_b5D_GainAfterDepreciation(f.realizedGain, f.postMay6_1997_Depreciation);
    var expectedNqDays := Clause_121_b5C_NetNonqualifiedUseDays(f);
    var expectedNqGain := Clause_121_b5_NonqualifiedUseGain(expectedAfterDep, expectedNqDays, f.totalOwnershipDays);
    var expectedExcluded := Clause_121_ExcludedGain(f, p);
    var expectedRecognized := Clause_121_RecognizedGain(f, p);
    var expectedReport8949 := Clause_Inst_MustReportOnForm8949(f, p);
    ret.effectiveDollarCap == expectedCap &&
    ret.unrecaptured1250Gain == expectedDep &&
    ret.nonqualifiedUseGain == expectedNqGain &&
    ret.excludedGain == expectedExcluded &&
    ret.recognizedGain == expectedRecognized &&
    ret.mustReportOnForm8949 == expectedReport8949
  }

  function Check_IRC_121(f: Facts, ret: ReturnSnapshot, p: Policy := DEFAULT_POLICY): seq<ClauseViolation>
    ensures |Check_IRC_121(f, ret, p)| == 0 ==> ReturnObeys_IRC_121(f, ret, p)
    ensures ReturnObeys_IRC_121(f, ret, p) ==> |Check_IRC_121(f, ret, p)| == 0
  {
    var expectedCap := Clause_121_EffectiveDollarCap(f, p);
    var expectedDep := Clause_121_d6_DisallowedDepreciation(f.realizedGain, f.postMay6_1997_Depreciation);
    var expectedAfterDep := Clause_121_b5D_GainAfterDepreciation(f.realizedGain, f.postMay6_1997_Depreciation);
    var expectedNqDays := Clause_121_b5C_NetNonqualifiedUseDays(f);
    var expectedNqGain := Clause_121_b5_NonqualifiedUseGain(expectedAfterDep, expectedNqDays, f.totalOwnershipDays);
    var expectedExcluded := Clause_121_ExcludedGain(f, p);
    var expectedRecognized := Clause_121_RecognizedGain(f, p);
    var expectedReport8949 := Clause_Inst_MustReportOnForm8949(f, p);

    var v1 := if ret.effectiveDollarCap != expectedCap then
      [ClauseViolation("IRC 121", IrsSourceIds.USC_s121__b_1, "Effective dollar cap mismatch", expectedCap, ret.effectiveDollarCap)]
    else [];
    var v2 := if ret.unrecaptured1250Gain != expectedDep then
      [ClauseViolation("IRC 121", IrsSourceIds.USC_s121__d_6, "Unrecaptured s1250 depreciation disallowance mismatch", expectedDep, ret.unrecaptured1250Gain)]
    else [];
    var v3 := if ret.nonqualifiedUseGain != expectedNqGain then
      [ClauseViolation("IRC 121", IrsSourceIds.USC_s121__b_5_A, "Nonqualified use gain disallowance mismatch", expectedNqGain, ret.nonqualifiedUseGain)]
    else [];
    var v4 := if ret.excludedGain != expectedExcluded then
      [ClauseViolation("IRC 121", IrsSourceIds.USC_s121__a, "Excluded gain mismatch", expectedExcluded, ret.excludedGain)]
    else [];
    var v5 := if ret.recognizedGain != expectedRecognized then
      [ClauseViolation("IRC 121", IrsSourceIds.USC_s121__a, "Recognized taxable gain mismatch", expectedRecognized, ret.recognizedGain)]
    else [];
    var v6 := if ret.mustReportOnForm8949 != expectedReport8949 then
      [ClauseViolation("IRC 121", IrsSourceIds.CORPUS_irs_1040sd_inst_2025__sale_of_your_home__b01, "Form 8949 reporting requirement mismatch (taxable gain or Form 1099-S)",
        if expectedReport8949 then 1 else 0, if ret.mustReportOnForm8949 then 1 else 0)]
    else [];

    v1 + v2 + v3 + v4 + v5 + v6
  }

  // =========================================================================
  // Section 7: Machine-Checked Z3 Theorems (Lemmas)
  // =========================================================================

  // Helper: RoundRatio(baseCap * d, 730) is bounded in [0, baseCap] when 0 <= d <= 730.
  lemma PartialCapBounded(baseCap: Dollars, qualifyingDays: int)
    requires baseCap >= 0
    ensures 0 <= Clause_121_c_PartialCap(baseCap, qualifyingDays) <= baseCap
  {
    var d := Min(Pos(qualifyingDays), DAYS_2_YEARS);
    assert 0 <= d <= DAYS_2_YEARS;
    assert 0 <= baseCap * d <= baseCap * DAYS_2_YEARS;
    RoundRatioMonotone(0, baseCap * d, DAYS_2_YEARS);
    RoundRatioMonotone(baseCap * d, baseCap * DAYS_2_YEARS, DAYS_2_YEARS);
    assert RoundRatio(0, DAYS_2_YEARS) == 0;
    assert RoundRatio(baseCap * DAYS_2_YEARS, DAYS_2_YEARS) == baseCap;
  }

  // Theorem 1a: Effective dollar cap is always in [0, $500,000], and <= $250,000
  // when neither joint-return MFJ nor surviving spouse rules apply.
  lemma EffectiveCapBounds(f: Facts, p: Policy := DEFAULT_POLICY)
    ensures 0 <= Clause_121_EffectiveDollarCap(f, p) <= CAP_500K
    ensures (!Clause_121_b2_QualifiesFor500kJoint(f) && f.filingStatus != MFJ)
            ==> Clause_121_EffectiveDollarCap(f, p) <= CAP_250K
  {
    PartialCapBounded(CAP_250K, f.ownershipDaysT1);
    PartialCapBounded(CAP_250K, f.useDaysT1);
    PartialCapBounded(CAP_250K, f.daysSincePriorExclusionT1);
    PartialCapBounded(CAP_250K, Min(Pos(f.ownershipDaysT1), Pos(f.useDaysT1)));
    PartialCapBounded(CAP_250K, Min(Min(Pos(f.ownershipDaysT1), Pos(f.useDaysT1)), Pos(f.daysSincePriorExclusionT1)));
    var jOwn := Max(Pos(f.ownershipDaysT1), Pos(f.ownershipDaysT2));
    var q1 := Clause_121_c1Bi_QualifyingDays(jOwn, f.useDaysT1, f.priorExclusionIn2YearsT1, f.daysSincePriorExclusionT1);
    var q2 := Clause_121_c1Bi_QualifyingDays(jOwn, f.useDaysT2, f.priorExclusionIn2YearsT2, f.daysSincePriorExclusionT2);
    PartialCapBounded(CAP_250K, q1);
    PartialCapBounded(CAP_250K, q2);
    PartialCapBounded(CAP_500K, Min(q1, q2));
  }

  // Theorem 1b: Excluded gain never exceeds $250,000 (non-MFJ non-surviving-spouse)
  // or $500,000 (always).
  lemma ExclusionBoundedByStatutoryCaps(f: Facts, ret: ReturnSnapshot, p: Policy := DEFAULT_POLICY)
    requires ReturnObeys_IRC_121(f, ret, p)
    ensures 0 <= ret.excludedGain <= CAP_500K
    ensures (!Clause_121_b2_QualifiesFor500kJoint(f) && f.filingStatus != MFJ)
            ==> ret.excludedGain <= CAP_250K
  {
    EffectiveCapBounds(f, p);
  }

  // Helper: exact integer multiple division for symbolic t > 0.
  lemma RoundRatioExactMultiple(g: int, t: int)
    requires t > 0
    ensures RoundRatio(g * t, t) == g
  {
    var k := 2 * t;
    var num := 2 * (g * t) + t;
    assert num == g * k + t;
    assert 0 <= t < k;
    var q := num / k;
    var r := num % k;
    assert q * k + r == num;
    assert 0 <= r < k;
    assert (q - g) * k == t - r;
    assert -k < t - r < k;
    if q - g >= 1 {
      assert (q - g) * k >= k;
    } else if q - g <= -1 {
      assert (q - g) * k <= -k;
    }
    assert q == g;
  }

  // Helper: Nonqualified use gain is always bounded in [0, Pos(gainAfterDepreciation)].
  lemma NonqualifiedUseGainBounded(gainAfterDep: Dollars, nqDays: int, totalDays: int)
    ensures 0 <= Clause_121_b5_NonqualifiedUseGain(gainAfterDep, nqDays, totalDays) <= Pos(gainAfterDep)
  {
    var g := Pos(gainAfterDep);
    var t := Pos(totalDays);
    if t > 0 {
      var n := Min(Pos(nqDays), t);
      assert 0 <= n <= t;
      assert g * n >= 0;
      assert g * (t - n) >= 0;
      assert g * n <= g * t;
      RoundRatioMonotone(0, g * n, t);
      RoundRatioMonotone(g * n, g * t, t);
      RoundRatioExactMultiple(0, t);
      RoundRatioExactMultiple(g, t);
      assert RoundRatio(0, t) == 0;
      assert RoundRatio(g * t, t) == g;
    }
  }

  // Theorem 2: Post-May 6, 1997 § 1250 depreciation recapture is NEVER excluded.
  lemma DepreciationRecaptureNeverExcluded(f: Facts, ret: ReturnSnapshot, p: Policy := DEFAULT_POLICY)
    requires ReturnObeys_IRC_121(f, ret, p)
    ensures ret.recognizedGain >= ret.unrecaptured1250Gain
    ensures ret.unrecaptured1250Gain == Min(Pos(f.realizedGain), Pos(f.postMay6_1997_Depreciation))
    ensures ret.excludedGain <= Pos(f.realizedGain) - ret.unrecaptured1250Gain
  {
    var afterDep := Clause_121_b5D_GainAfterDepreciation(f.realizedGain, f.postMay6_1997_Depreciation);
    var nqDays := Clause_121_b5C_NetNonqualifiedUseDays(f);
    NonqualifiedUseGainBounded(afterDep, nqDays, f.totalOwnershipDays);
    assert ret.excludedGain <= afterDep;
    assert afterDep == Pos(f.realizedGain) - ret.unrecaptured1250Gain;
  }

  // Theorem 3: Gain conservation — excluded + recognized == Pos(realizedGain), both non-negative.
  lemma GainConservation(f: Facts, ret: ReturnSnapshot, p: Policy := DEFAULT_POLICY)
    requires ReturnObeys_IRC_121(f, ret, p)
    ensures ret.excludedGain >= 0
    ensures ret.recognizedGain >= 0
    ensures ret.excludedGain + ret.recognizedGain == Pos(f.realizedGain)
  {
    var afterDep := Clause_121_b5D_GainAfterDepreciation(f.realizedGain, f.postMay6_1997_Depreciation);
    var nqDays := Clause_121_b5C_NetNonqualifiedUseDays(f);
    NonqualifiedUseGainBounded(afterDep, nqDays, f.totalOwnershipDays);
    EffectiveCapBounds(f, p);
    assert ret.excludedGain <= afterDep <= Pos(f.realizedGain);
  }

  // Theorem 4: Uniqueness (no loophole) — any two compliant snapshots are identical.
  lemma ReturnSnapshotUniqueness(f: Facts, r1: ReturnSnapshot, r2: ReturnSnapshot, p: Policy := DEFAULT_POLICY)
    requires ReturnObeys_IRC_121(f, r1, p)
    requires ReturnObeys_IRC_121(f, r2, p)
    ensures r1 == r2
  {}

  // Theorem 5: Monotonicity of nonqualified use gain disallowance.
  lemma NonqualifiedUseGainMonotone(gainAfterDep: Dollars, nq1: int, nq2: int, totalDays: int)
    requires nq1 <= nq2
    ensures Clause_121_b5_NonqualifiedUseGain(gainAfterDep, nq1, totalDays)
         <= Clause_121_b5_NonqualifiedUseGain(gainAfterDep, nq2, totalDays)
  {
    var g := Pos(gainAfterDep);
    var t := Pos(totalDays);
    if t > 0 {
      var c1 := Min(Pos(nq1), t);
      var c2 := Min(Pos(nq2), t);
      assert c1 <= c2;
      assert g * c1 <= g * c2;
      RoundRatioMonotone(g * c1, g * c2, t);
    }
  }

  // Theorem 6: Conflict divergence witness for ACTIVE_PARTIAL_JOINT_RULE (§ 121(c)(1)).
  // Spouse 1 meets full 2-year requirement (730 days); spouse 2 has 1 year (365 days)
  // and both sell due to a qualifying unforeseen circumstance.
  // PerSpouseSum = $250,000 + $125,000 = $375,000; JointBaseRatio = $250,000.
  lemma PartialJointReadingsDivergeWhenAsymmetric()
    ensures exists f: Facts ::
      Clause_121_EffectiveDollarCap(f, Policy(PerSpouseSum)) == 375_000 &&
      Clause_121_EffectiveDollarCap(f, Policy(JointBaseRatio)) == 250_000 &&
      Clause_121_EffectiveDollarCap(f, Policy(PerSpouseSum)) !=
      Clause_121_EffectiveDollarCap(f, Policy(JointBaseRatio))
  {
    var f := Facts(
      MFJ, 600_000, 0,
      730, 0, 0, 0, 0,
      730, 730, false, 0,
      365, 365, false, 0,
      true,
      false, 0, false,
      true
    );
    assert Clause_121_EffectiveDollarCap(f, Policy(PerSpouseSum)) == 375_000;
    assert Clause_121_EffectiveDollarCap(f, Policy(JointBaseRatio)) == 250_000;
  }

  // Theorem 7: Conflict boundary agreement — when both MFJ spouses share exactly
  // 365 qualifying days under § 121(c), both readings agree at $250,000.
  lemma PartialJointReadingsAgreeWhenSymmetricAt365()
    ensures forall f: Facts ::
      f.filingStatus == MFJ &&
      f.qualifiesForReducedExclusion &&
      !Clause_121_b2_QualifiesFor500kJoint(f) &&
      Clause_121_c1Bi_QualifyingDays(Max(Pos(f.ownershipDaysT1), Pos(f.ownershipDaysT2)), f.useDaysT1, f.priorExclusionIn2YearsT1, f.daysSincePriorExclusionT1) == 365 &&
      Clause_121_c1Bi_QualifyingDays(Max(Pos(f.ownershipDaysT1), Pos(f.ownershipDaysT2)), f.useDaysT2, f.priorExclusionIn2YearsT2, f.daysSincePriorExclusionT2) == 365
      ==>
      Clause_121_EffectiveDollarCap(f, Policy(PerSpouseSum)) == 250_000 &&
      Clause_121_EffectiveDollarCap(f, Policy(JointBaseRatio)) == 250_000
  {
    forall f: Facts
      ensures f.filingStatus == MFJ &&
              f.qualifiesForReducedExclusion &&
              !Clause_121_b2_QualifiesFor500kJoint(f) &&
              Clause_121_c1Bi_QualifyingDays(Max(Pos(f.ownershipDaysT1), Pos(f.ownershipDaysT2)), f.useDaysT1, f.priorExclusionIn2YearsT1, f.daysSincePriorExclusionT1) == 365 &&
              Clause_121_c1Bi_QualifyingDays(Max(Pos(f.ownershipDaysT1), Pos(f.ownershipDaysT2)), f.useDaysT2, f.priorExclusionIn2YearsT2, f.daysSincePriorExclusionT2) == 365
              ==>
              Clause_121_EffectiveDollarCap(f, Policy(PerSpouseSum)) == 250_000 &&
              Clause_121_EffectiveDollarCap(f, Policy(JointBaseRatio)) == 250_000
    {
      if f.filingStatus == MFJ &&
         f.qualifiesForReducedExclusion &&
         !Clause_121_b2_QualifiesFor500kJoint(f) &&
         Clause_121_c1Bi_QualifyingDays(Max(Pos(f.ownershipDaysT1), Pos(f.ownershipDaysT2)), f.useDaysT1, f.priorExclusionIn2YearsT1, f.daysSincePriorExclusionT1) == 365 &&
         Clause_121_c1Bi_QualifyingDays(Max(Pos(f.ownershipDaysT1), Pos(f.ownershipDaysT2)), f.useDaysT2, f.priorExclusionIn2YearsT2, f.daysSincePriorExclusionT2) == 365
      {
        assert Clause_121_c_PartialCap(CAP_250K, 365) == 125_000;
        assert Clause_121_c_PartialCap(CAP_500K, 365) == 250_000;
        var jOwn := Max(Pos(f.ownershipDaysT1), Pos(f.ownershipDaysT2));
        assert !(Clause_121_a_MeetsOwnershipAndUseTest(jOwn, f.useDaysT1) &&
                 Clause_121_b3_NoPriorExclusionIn2Years(f.priorExclusionIn2YearsT1));
        assert !(Clause_121_a_MeetsOwnershipAndUseTest(jOwn, f.useDaysT2) &&
                 Clause_121_b3_NoPriorExclusionIn2Years(f.priorExclusionIn2YearsT2));
      }
    }
  }

  // =========================================================================
  // Section 8: Statutory Subdivision Coverage & Citation Traceability
  // =========================================================================

  function ClauseCitations(): seq<ClauseCitation> {
    [
      ClauseCitation("Clause_121_a_MeetsOwnershipTest", [IrsSourceIds.USC_s121__a]),
      ClauseCitation("Clause_121_a_MeetsUseTest", [IrsSourceIds.USC_s121__a]),
      ClauseCitation("Clause_121_a_MeetsOwnershipAndUseTest", [IrsSourceIds.USC_s121__a]),
      ClauseCitation("Clause_121_b3_NoPriorExclusionIn2Years", [IrsSourceIds.USC_s121__b_3]),
      ClauseCitation("Clause_121_b2A_QualifiesJoint500k", [IrsSourceIds.USC_s121__b_2, IrsSourceIds.USC_s121__d_1]),
      ClauseCitation("Clause_121_b4_QualifiesSurvivingSpouse500k", [IrsSourceIds.USC_s121__b_4]),
      ClauseCitation("Clause_121_b2_QualifiesFor500kJoint", [IrsSourceIds.USC_s121__b_2, IrsSourceIds.USC_s121__b_4]),
      ClauseCitation("Clause_121_d9_ExtendedDutySuspensionCap", [IrsSourceIds.USC_s121__d_9_A, IrsSourceIds.USC_s121__d_9_B]),
      ClauseCitation("Clause_121_c1Bi_QualifyingDays", [IrsSourceIds.USC_s121__c_1]),
      ClauseCitation("Clause_121_c_PartialCap", [IrsSourceIds.USC_s121__c_1]),
      ClauseCitation("Clause_121_SingleSpouseCap", [IrsSourceIds.USC_s121__b_1, IrsSourceIds.USC_s121__c_1, IrsSourceIds.USC_s121__c_2]),
      ClauseCitation("Clause_121_b2B_OtherJointCapPerSpouse", [IrsSourceIds.USC_s121__b_2, IrsSourceIds.USC_s121__c_1]),
      ClauseCitation("Clause_121_c1_OtherJointCapRatio", [IrsSourceIds.USC_s121__c_1]),
      ClauseCitation("Clause_121_EffectiveDollarCap", [IrsSourceIds.USC_s121__b_1, IrsSourceIds.USC_s121__b_2, IrsSourceIds.USC_s121__b_4, IrsSourceIds.USC_s121__c_1]),
      ClauseCitation("Clause_121_d6_DisallowedDepreciation", [IrsSourceIds.USC_s121__d_6]),
      ClauseCitation("Clause_121_b5D_GainAfterDepreciation", [IrsSourceIds.USC_s121__b_5_D]),
      ClauseCitation("Clause_121_b5C_ExtendedDutyExceptionCap", [IrsSourceIds.USC_s121__b_5_C, IrsSourceIds.USC_s121__d_9_B]),
      ClauseCitation("Clause_121_b5C_TempAbsenceExceptionCap", [IrsSourceIds.USC_s121__b_5_C]),
      ClauseCitation("Clause_121_b5C_NetNonqualifiedUseDays", [IrsSourceIds.USC_s121__b_5_C]),
      ClauseCitation("Clause_121_b5_NonqualifiedUseGain", [IrsSourceIds.USC_s121__b_5_A, IrsSourceIds.USC_s121__b_5_B, IrsSourceIds.USC_s121__b_5_D]),
      ClauseCitation("Clause_121_ExcludedGain", [IrsSourceIds.USC_s121__a, IrsSourceIds.USC_s121__b_1, IrsSourceIds.USC_s121__b_2]),
      ClauseCitation("Clause_Inst_MustReportOnForm8949", [IrsSourceIds.CORPUS_irs_1040sd_inst_2025__sale_of_your_home__b01])
    ]
  }

  function Coverage(): ModuleCoverage {
    ModuleCoverage(
      moduleName := "IRC_121_HomeSaleExclusion",
      coveredSections := [IrsSourceIds.SEC_USC_s121],
      clauseCitations := ClauseCitations(),
      outOfScope := [
        OutOfScopeBlock(IrsSourceIds.USC_s121__d_2, "Tacking of deceased spouse's ownership and use periods; reflected upstream in Facts ownership/use days."),
        OutOfScopeBlock(IrsSourceIds.USC_s121__d_3, "Spousal § 1041 transfer ownership tacking and divorce-decree use attribution; reflected upstream in Facts."),
        OutOfScopeBlock(IrsSourceIds.USC_s121__d_4, "Cooperative housing corporation tenant-stockholder rules; treated as principal residence upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s121__d_5, "Involuntary conversion (§ 1033) coordination with § 121; basis/holding-period tacking applied upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s121__d_7, "Out-of-residence licensed care facility use rule (1-year threshold); reflected upstream in useDays."),
        OutOfScopeBlock(IrsSourceIds.USC_s121__d_8, "Election to apply § 121 to sales of remainder interests; specialized property-interest election out of scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s121__d_9_C, "Qualified official extended duty definition heading; eligibility screened upstream before entering days."),
        OutOfScopeBlock(IrsSourceIds.USC_s121__d_9_C_i, "50-mile duty station or government-quarters test for extended duty; factual determination upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s121__d_9_C_ii, "Uniformed services statutory definition cross-reference (10 U.S.C. § 101(a)(5)); factual status upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s121__d_9_C_iii, "Foreign Service member statutory definition cross-reference; factual status upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s121__d_9_C_iv, "Intelligence community employee definition cross-reference; factual status upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s121__d_9_C_v, "Extended duty >90-day or indefinite call-to-duty definition; factual determination upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s121__d_9_D, "One-property-at-a-time and revocation mechanics for § 121(d)(9) suspension election; tracked upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s121__d_10, "5-year holding bar on residence acquired in a § 1031 like-kind exchange; screened upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s121__d_11, "Repealed § 121(d)(11) (Pub. L. 111-312, Dec. 17, 2010); no operative statutory text."),
        OutOfScopeBlock(IrsSourceIds.USC_s121__d_12, "Peace Corps volunteer 5-year suspension election; reflected upstream in ownership/use lookback days."),
        OutOfScopeBlock(IrsSourceIds.USC_s121__e, "Denial of § 121 exclusion for § 877 expatriates; expatriation tax status screened upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s121__f, "Taxpayer election out of § 121 nonrecognition; elective opt-out handled upstream before invoking checker."),
        OutOfScopeBlock(IrsSourceIds.USC_s121__g, "Holding-period tacking for pre-1997 § 1034 rollover residences; reflected upstream in ownership/use days.")
      ]
    )
  }
}
