/*
 * IRC § 469 — Passive Activity Loss Limitations, $25,000 Rental Real Estate
 * Special Allowance, Allocation Witness Checker, and Real Estate Professional
 * Decision Predicate (Form 8582, Tax Year 2025).
 *
 * Strictly blind Pass-1 formalization derived solely from the verbatim
 * statutory packet `formal/dafny/packets/IRC_469_PassiveLoss.md`.
 *
 * Note on Form 8582 (TY 2025) line numbering:
 *   - Part I, lines 1a–1d: Rental real estate activities with active participation.
 *   - Part I, lines 2a–2d: All other passive activities.
 *   - Part I, line 3:      Overall passive net (1d + 2d).
 *   - Part II, lines 4–9:  Special allowance for rental real estate (§ 469(i)).
 *   - Part III, lines 10–11: Total passive income (line 10) and total losses allowed (line 11).
 *
 * All dollar amounts use exact unbounded integers (`Dollars = int`).
 */

include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"

module IRC_469_PassiveLoss {
  import opened TaxCore
  import IrsSourceIds

  // ---------------------------------------------------------------------------
  // Policy & Conflict Annotation (per CONFLICTS.md)
  // ---------------------------------------------------------------------------

  /*
   * Minor $1 rounding-direction difference on odd MAGI values strictly inside
   * the § 469(i)(3)(A) phaseout range ($100,000..$150,000, or $50,000..$75,000
   * for MFS living apart all year):
   *   - Statute:   Pos(maxAllowance - RoundRatio(Pos(magi - threshold), 2))
   *   - Form 8582: Min(maxAllowance, RoundRatio(Pos(upperThreshold - Pos(magi)), 2))
   * On every even MAGI and everywhere outside the phaseout range, both agree.
   * For odd MAGI inside the range (e.g. $100,001), half-up rounding rounds the
   * reduction UP under the statute ($24,999) vs the remaining allowance UP under
   * Form 8582 ($25,000). The statute legally governs.
   */
  datatype PhaseoutRoundingPolicy =
    | StatuteReduceFromMax      // maxAllowance - RoundRatio(Pos(magi - threshold), 2)
    | Form8582HalfOfRemaining   // RoundRatio(Pos(upperThreshold - Pos(magi)), 2)

  const ACTIVE_469_PHASEOUT_ROUNDING_RULE: RuleChoice<PhaseoutRoundingPolicy> := RuleChoice(
    "469-I3A-ROUNDING",
    StatuteReduceFromMax,
    Form8582HalfOfRemaining,
    IrsSourceIds.USC_s469__i_3_A,
    IrsSourceIds.CORPUS_irs_8582_face_2025__face_part_ii__b01,
    "Statute specifies reducing the $25,000 ($12,500 MFS apart) limit by 50% of (MAGI - threshold). Both agree on all even MAGIs and outside the phaseout band; they differ by $1 on odd MAGIs inside the phaseout band due to half-up rounding direction. Statute controls."
  )

  function ConflictRecord(): RuleConflictRecord {
    RuleConflictRecord(
      ACTIVE_469_PHASEOUT_ROUNDING_RULE.id,
      "IRC_469_PassiveLoss",
      "choice",
      "StatuteReduceFromMax",
      "Form8582HalfOfRemaining",
      ACTIVE_469_PHASEOUT_ROUNDING_RULE.chosenSource,
      ACTIVE_469_PHASEOUT_ROUNDING_RULE.rejectedSource,
      "Odd MAGI strictly inside ($100k, $150k) or ($50k, $75k) MFS living apart",
      ACTIVE_469_PHASEOUT_ROUNDING_RULE.reason
    )
  }

  // ---------------------------------------------------------------------------
  // Witness & Fact Datatypes
  // ---------------------------------------------------------------------------

  /*
   * Per-activity loss inputs for the deterministic Form 8582 Parts IV–VIII
   * allocation witness checker. All dollar fields are non-negative magnitudes.
   */
  datatype ActivityLoss = ActivityLoss(
    activityId: string,
    currentLoss: Dollars,
    priorUnallowedLoss: Dollars,
    netIncome: Dollars
  )

  /*
   * Solver/engine-supplied allocation witness for each activity in `activities`.
   * Proves exact per-activity and global conservation of passive losses.
   */
  datatype AllocationWitness = AllocationWitness(
    allowedLoss: Dollars,
    suspendedLoss: Dollars
  )

  /*
   * Taxpayer facts for IRC § 469 / Form 8582 (TY 2025).
   * All income/loss magnitude fields are non-negative (`>= 0`).
   */
  datatype Facts = Facts(
    filingStatus: FilingStatus,
    mfsLivedApartAllYear: bool,
    magi: Dollars,
    // Part I lines 1a–1c magnitudes (Part IV totals: rental real estate with active participation)
    rentalNetIncome: Dollars,
    rentalCurrentLoss: Dollars,
    rentalPriorUnallowedLoss: Dollars,
    // Part I lines 2a–2c magnitudes (Part V totals: all other passive activities)
    otherNetIncome: Dollars,
    otherCurrentLoss: Dollars,
    otherPriorUnallowedLoss: Dollars,
    // Per-activity ledger for witness verification
    activities: seq<ActivityLoss>
  )

  /*
   * Completed return values reported on Form 8582 Parts I–III (TY 2025).
   */
  datatype ReturnSnapshot = ReturnSnapshot(
    line1d: Dollars,
    line2d: Dollars,
    line3: Dollars,
    maxAllowance: Dollars,
    phaseoutReduction: Dollars,
    specialAllowance: Dollars,
    totalPassiveIncome: Dollars,
    totalPassiveLosses: Dollars,
    totalAllowedLoss: Dollars,
    totalSuspendedLoss: Dollars
  )

  predicate ValidFacts(f: Facts) {
    f.rentalNetIncome >= 0 &&
    f.rentalCurrentLoss >= 0 &&
    f.rentalPriorUnallowedLoss >= 0 &&
    f.otherNetIncome >= 0 &&
    f.otherCurrentLoss >= 0 &&
    f.otherPriorUnallowedLoss >= 0 &&
    (forall i :: 0 <= i < |f.activities| ==>
      f.activities[i].currentLoss >= 0 &&
      f.activities[i].priorUnallowedLoss >= 0 &&
      f.activities[i].netIncome >= 0)
  }

  // ---------------------------------------------------------------------------
  // Clause-Atomic Functions — Form 8582 Part I (Netting)
  // ---------------------------------------------------------------------------

  // Source: irs-8582-face-2025::sec::face-header::b01, irs-8582-inst-2025::sec::part-iv-2::b01
  // Part I, line 1d: Rental real estate activities with active participation combined net.
  function Clause_469_PartI_Line1d(f: Facts): Dollars {
    f.rentalNetIncome - f.rentalCurrentLoss - f.rentalPriorUnallowedLoss
  }

  // Source: irs-8582-face-2025::sec::face-header::b01, irs-8582-inst-2025::sec::part-v::b01
  // Part I, line 2d: All other passive activities combined net.
  function Clause_469_PartI_Line2d(f: Facts): Dollars {
    f.otherNetIncome - f.otherCurrentLoss - f.otherPriorUnallowedLoss
  }

  // Source: irs-8582-face-2025::sec::face-header::b02, usc-26-2025::sec::s469::d
  // Part I, line 3: Overall passive activity net (line 1d + line 2d).
  function Clause_469_PartI_Line3(f: Facts): Dollars {
    Clause_469_PartI_Line1d(f) + Clause_469_PartI_Line2d(f)
  }

  // Source: irs-8582-face-2025::sec::face-part-iii::b01, usc-26-2025::sec::s469::d
  // Part III, line 10: Aggregate passive income (line 1a + line 2a).
  function Clause_469_TotalPassiveIncome(f: Facts): Dollars {
    f.rentalNetIncome + f.otherNetIncome
  }

  // Source: usc-26-2025::sec::s469::d, irs-8582-face-2025::sec::face-header::b01
  // Aggregate passive losses (lines 1b + 1c + 2b + 2c as positive magnitudes).
  function Clause_469_TotalPassiveLosses(f: Facts): Dollars {
    f.rentalCurrentLoss + f.rentalPriorUnallowedLoss +
    f.otherCurrentLoss + f.otherPriorUnallowedLoss
  }

  // ---------------------------------------------------------------------------
  // Clause-Atomic Functions — IRC § 469(i) / Form 8582 Part II (Special Allowance)
  // ---------------------------------------------------------------------------

  // Source: usc-26-2025::sec::s469::i-2, usc-26-2025::sec::s469::i-5
  // Maximum rental real estate special allowance before phaseout:
  //   - $0 if married filing separately and NOT living apart all year
  //   - $12,500 if married filing separately and living apart all year
  //   - $25,000 otherwise
  function Clause_469_i2_MaxAllowance(status: FilingStatus, mfsLivedApartAllYear: bool): Dollars {
    if status == MFS then
      if mfsLivedApartAllYear then 12500 else 0
    else
      25000
  }

  // Source: usc-26-2025::sec::s469::i-3-A, usc-26-2025::sec::s469::i-5
  // Lower MAGI phaseout threshold ($50,000 MFS living apart; $100,000 otherwise).
  function Clause_469_i3_PhaseoutThreshold(status: FilingStatus, mfsLivedApartAllYear: bool): Dollars {
    if status == MFS && mfsLivedApartAllYear then 50000 else 100000
  }

  // Source: irs-8582-face-2025::sec::face-part-ii::b01, irs-8582-inst-2025::sec::line-5::b01
  // Upper MAGI phaseout limit where allowance reaches $0 ($75,000 MFS apart; $150,000 otherwise).
  function Clause_469_i3_UpperThreshold(status: FilingStatus, mfsLivedApartAllYear: bool): Dollars {
    if status == MFS && mfsLivedApartAllYear then 75000 else 150000
  }

  // Source: usc-26-2025::sec::s469::i-3-A, usc-26-2025::sec::s469::i-5
  // 50% phaseout reduction of excess MAGI above threshold (active statutory reading).
  function Clause_469_i3_PhaseoutReduction(
    status: FilingStatus,
    mfsLivedApartAllYear: bool,
    magi: Dollars
  ): Dollars {
    var threshold := Clause_469_i3_PhaseoutThreshold(status, mfsLivedApartAllYear);
    RoundRatio(Pos(magi - threshold), 2)
  }

  // Rejected alternative reading from Form 8582 Part II lines 5–8 (kept for divergence lemma).
  // Source: irs-8582-face-2025::sec::face-part-ii::b01
  function Clause_469_i3_Form8582AllowanceCap(
    status: FilingStatus,
    mfsLivedApartAllYear: bool,
    magi: Dollars
  ): Dollars {
    var maxAllow := Clause_469_i2_MaxAllowance(status, mfsLivedApartAllYear);
    var upper := Clause_469_i3_UpperThreshold(status, mfsLivedApartAllYear);
    Min(maxAllow, RoundRatio(Pos(upper - Pos(magi)), 2))
  }

  // Source: usc-26-2025::sec::s469::i-1, usc-26-2025::sec::s469::i-3-A,
  //         irs-8582-face-2025::sec::face-part-ii::b01, irs-8582-inst-2025::sec::line-4::b01
  // Form 8582 Part II, line 9: Special allowance for rental real estate with active participation.
  function Clause_469_PartII_SpecialAllowance(f: Facts): Dollars {
    var line1d := Clause_469_PartI_Line1d(f);
    var line3 := Clause_469_PartI_Line3(f);
    var maxAllow := Clause_469_i2_MaxAllowance(f.filingStatus, f.mfsLivedApartAllYear);
    var reduction := Clause_469_i3_PhaseoutReduction(f.filingStatus, f.mfsLivedApartAllYear, f.magi);
    var remainingCap :=
      match ACTIVE_469_PHASEOUT_ROUNDING_RULE.chosen {
        case StatuteReduceFromMax => Pos(maxAllow - reduction)
        case Form8582HalfOfRemaining => Clause_469_i3_Form8582AllowanceCap(f.filingStatus, f.mfsLivedApartAllYear, f.magi)
      };
    if line3 < 0 && line1d < 0 then
      Min(Min(Pos(-line1d), Pos(-line3)), remainingCap)
    else
      0
  }

  // ---------------------------------------------------------------------------
  // Clause-Atomic Functions — Form 8582 Part III & § 469(b) Carryforward
  // ---------------------------------------------------------------------------

  // Source: usc-26-2025::sec::s469::a, usc-26-2025::sec::s469::d,
  //         irs-8582-face-2025::sec::face-part-iii::b01
  // Form 8582 Part III, line 11: Total passive losses allowed for the taxable year.
  function Clause_469_PartIII_TotalAllowedLoss(f: Facts): Dollars {
    var totalIncome := Clause_469_TotalPassiveIncome(f);
    var totalLosses := Clause_469_TotalPassiveLosses(f);
    var line3 := Clause_469_PartI_Line3(f);
    if line3 >= 0 then
      totalLosses
    else
      var specialAllowance := Clause_469_PartII_SpecialAllowance(f);
      Min(totalLosses, totalIncome + specialAllowance)
  }

  // Source: usc-26-2025::sec::s469::b
  // Disallowed passive activity loss carried forward to the next taxable year.
  function Clause_469_b_TotalSuspendedLoss(f: Facts): Dollars {
    var totalLosses := Clause_469_TotalPassiveLosses(f);
    var totalAllowed := Clause_469_PartIII_TotalAllowedLoss(f);
    Pos(totalLosses - totalAllowed)
  }

  // ---------------------------------------------------------------------------
  // Per-Activity Allocation Witness Checker (Form 8582 Parts VI–VIII)
  // ---------------------------------------------------------------------------

  // Source: irs-8582-inst-2025::sec::part-iv-2::b02, irs-8582-inst-2025::sec::part-v::b02
  // Overall net loss for a single activity (column (e) of Part IV/V).
  function ActivityNetLoss(a: ActivityLoss): Dollars {
    Pos(a.currentLoss + a.priorUnallowedLoss - a.netIncome)
  }

  // Income within an activity that directly offsets that same activity's own loss.
  function ActivitySelfOffset(a: ActivityLoss): Dollars {
    Min(a.netIncome, a.currentLoss + a.priorUnallowedLoss)
  }

  function AllowedSeq(w: seq<AllocationWitness>): seq<Dollars> {
    if |w| == 0 then [] else [w[0].allowedLoss] + AllowedSeq(w[1..])
  }

  function SuspendedSeq(w: seq<AllocationWitness>): seq<Dollars> {
    if |w| == 0 then [] else [w[0].suspendedLoss] + SuspendedSeq(w[1..])
  }

  function ActivityNetLossSeq(acts: seq<ActivityLoss>): seq<Dollars> {
    if |acts| == 0 then [] else [ActivityNetLoss(acts[0])] + ActivityNetLossSeq(acts[1..])
  }

  function ActivitySelfOffsetSeq(acts: seq<ActivityLoss>): seq<Dollars> {
    if |acts| == 0 then [] else [ActivitySelfOffset(acts[0])] + ActivitySelfOffsetSeq(acts[1..])
  }

  // Source: usc-26-2025::sec::s469::j-4, irs-8582-inst-2025::sec::part-viii-allowed-losses::b02
  // Deterministic Witness Checker verifying:
  //   (a) |witness| == |activities|
  //   (b) every witness entry has non-negative allowedLoss and suspendedLoss
  //   (c) per-activity conservation: allowedLoss + suspendedLoss == Pos(currentLoss + priorUnallowedLoss - netIncome)
  //   (d) global conservation: SumSeq(allowed) == totalAllowedLoss && SumSeq(suspended) == totalSuspendedLoss
  predicate Check_469_AllocationWitness(
    activities: seq<ActivityLoss>,
    allocWitness: seq<AllocationWitness>,
    totalAllowedLoss: Dollars,
    totalSuspendedLoss: Dollars
  ) {
    |allocWitness| == |activities| &&
    (forall i :: 0 <= i < |allocWitness| ==>
      allocWitness[i].allowedLoss >= 0 && allocWitness[i].suspendedLoss >= 0) &&
    (forall i :: 0 <= i < |allocWitness| ==>
      allocWitness[i].allowedLoss + allocWitness[i].suspendedLoss == ActivityNetLoss(activities[i])) &&
    SumSeq(AllowedSeq(allocWitness)) == totalAllowedLoss &&
    SumSeq(SuspendedSeq(allocWitness)) == totalSuspendedLoss
  }

  // ---------------------------------------------------------------------------
  // Cade / Canon Decision Predicate — Real Estate Professional (§ 469(c)(7))
  // ---------------------------------------------------------------------------

  // Source: usc-26-2025::sec::s469::c-7-B
  // A taxpayer qualifies as a Real Estate Professional for a taxable year iff:
  //   (i)  more than 50% of personal services in trades or businesses are in
  //        real property trades or businesses (2 * realPropertyTradeHours > totalPersonalServiceHours), AND
  //   (ii) more than 750 hours during the taxable year are in real property
  //        trades or businesses (realPropertyTradeHours > 750).
  // Note: Under § 469(c)(7)(D)(ii), employee services count only for a 5%-owner;
  //       that factual eligibility determination is owned upstream by Cade/Canon.
  predicate Clause_469_c7_IsRealEstateProfessional(
    realPropertyTradeHours: int,
    totalPersonalServiceHours: int
  ) {
    realPropertyTradeHours > 750 &&
    2 * realPropertyTradeHours > totalPersonalServiceHours
  }

  // Source: usc-26-2025::sec::s469::c-7-B
  // Joint return rule: requirements are satisfied iff EITHER spouse separately qualifies.
  predicate Clause_469_c7_IsRealEstateProfessionalJoint(
    spouse1RealHours: int,
    spouse1TotalHours: int,
    spouse2RealHours: int,
    spouse2TotalHours: int
  ) {
    Clause_469_c7_IsRealEstateProfessional(spouse1RealHours, spouse1TotalHours) ||
    Clause_469_c7_IsRealEstateProfessional(spouse2RealHours, spouse2TotalHours)
  }

  // ---------------------------------------------------------------------------
  // Declarative Return Specification & Sound Runtime Checker
  // ---------------------------------------------------------------------------

  predicate ReturnObeys_IRC_469(f: Facts, w: seq<AllocationWitness>, r: ReturnSnapshot) {
    r.line1d == Clause_469_PartI_Line1d(f) &&
    r.line2d == Clause_469_PartI_Line2d(f) &&
    r.line3 == Clause_469_PartI_Line3(f) &&
    r.maxAllowance == Clause_469_i2_MaxAllowance(f.filingStatus, f.mfsLivedApartAllYear) &&
    r.phaseoutReduction == Clause_469_i3_PhaseoutReduction(f.filingStatus, f.mfsLivedApartAllYear, f.magi) &&
    r.specialAllowance == Clause_469_PartII_SpecialAllowance(f) &&
    r.totalPassiveIncome == Clause_469_TotalPassiveIncome(f) &&
    r.totalPassiveLosses == Clause_469_TotalPassiveLosses(f) &&
    r.totalAllowedLoss == Clause_469_PartIII_TotalAllowedLoss(f) &&
    r.totalSuspendedLoss == Clause_469_b_TotalSuspendedLoss(f) &&
    Check_469_AllocationWitness(
      f.activities,
      w,
      r.totalAllowedLoss - SumSeq(ActivitySelfOffsetSeq(f.activities)),
      r.totalSuspendedLoss
    )
  }

  function Check_IRC_469(f: Facts, w: seq<AllocationWitness>, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_IRC_469(f, w, r)| == 0 ==> ReturnObeys_IRC_469(f, w, r)
  {
    var exp1d := Clause_469_PartI_Line1d(f);
    var exp2d := Clause_469_PartI_Line2d(f);
    var exp3 := Clause_469_PartI_Line3(f);
    var expMax := Clause_469_i2_MaxAllowance(f.filingStatus, f.mfsLivedApartAllYear);
    var expRed := Clause_469_i3_PhaseoutReduction(f.filingStatus, f.mfsLivedApartAllYear, f.magi);
    var expSpec := Clause_469_PartII_SpecialAllowance(f);
    var expInc := Clause_469_TotalPassiveIncome(f);
    var expLoss := Clause_469_TotalPassiveLosses(f);
    var expAllow := Clause_469_PartIII_TotalAllowedLoss(f);
    var expSusp := Clause_469_b_TotalSuspendedLoss(f);
    var expWitnessAllow := r.totalAllowedLoss - SumSeq(ActivitySelfOffsetSeq(f.activities));

    (if r.line1d == exp1d then [] else [ClauseViolation("IRC 469", "Part I Line 1d", "Rental real estate combined net mismatch", exp1d, r.line1d)]) +
    (if r.line2d == exp2d then [] else [ClauseViolation("IRC 469", "Part I Line 2d", "Other passive activities combined net mismatch", exp2d, r.line2d)]) +
    (if r.line3 == exp3 then [] else [ClauseViolation("IRC 469", "Part I Line 3", "Overall passive activity net mismatch", exp3, r.line3)]) +
    (if r.maxAllowance == expMax then [] else [ClauseViolation("IRC 469", "s469(i)(2)/(5)", "Maximum rental special allowance mismatch", expMax, r.maxAllowance)]) +
    (if r.phaseoutReduction == expRed then [] else [ClauseViolation("IRC 469", "s469(i)(3)(A)", "MAGI phaseout reduction mismatch", expRed, r.phaseoutReduction)]) +
    (if r.specialAllowance == expSpec then [] else [ClauseViolation("IRC 469", "Part II Line 9", "Special allowance amount mismatch", expSpec, r.specialAllowance)]) +
    (if r.totalPassiveIncome == expInc then [] else [ClauseViolation("IRC 469", "Part III Line 10", "Total passive income mismatch", expInc, r.totalPassiveIncome)]) +
    (if r.totalPassiveLosses == expLoss then [] else [ClauseViolation("IRC 469", "s469(d)(1)(A)", "Total passive losses mismatch", expLoss, r.totalPassiveLosses)]) +
    (if r.totalAllowedLoss == expAllow then [] else [ClauseViolation("IRC 469", "Part III Line 11", "Total passive losses allowed mismatch", expAllow, r.totalAllowedLoss)]) +
    (if r.totalSuspendedLoss == expSusp then [] else [ClauseViolation("IRC 469", "s469(b)", "Total suspended passive loss carryforward mismatch", expSusp, r.totalSuspendedLoss)]) +
    (if Check_469_AllocationWitness(f.activities, w, expWitnessAllow, r.totalSuspendedLoss) then [] else [ClauseViolation("IRC 469", "s469(j)(4)", "Per-activity passive loss allocation witness failed conservation or bounds", expWitnessAllow + r.totalSuspendedLoss, SumSeq(AllowedSeq(w)) + SumSeq(SuspendedSeq(w)))])
  }

  function Check_469_c7_RealEstateProfessional(
    spouse1RealHours: int,
    spouse1TotalHours: int,
    spouse2RealHours: int,
    spouse2TotalHours: int,
    isJointReturn: bool,
    claimedQualifies: bool
  ): seq<ClauseViolation>
    ensures |Check_469_c7_RealEstateProfessional(
               spouse1RealHours, spouse1TotalHours, spouse2RealHours, spouse2TotalHours, isJointReturn, claimedQualifies)| == 0
            <==> claimedQualifies == (if isJointReturn
                                      then Clause_469_c7_IsRealEstateProfessionalJoint(spouse1RealHours, spouse1TotalHours, spouse2RealHours, spouse2TotalHours)
                                      else Clause_469_c7_IsRealEstateProfessional(spouse1RealHours, spouse1TotalHours))
  {
    var exp := if isJointReturn
      then Clause_469_c7_IsRealEstateProfessionalJoint(spouse1RealHours, spouse1TotalHours, spouse2RealHours, spouse2TotalHours)
      else Clause_469_c7_IsRealEstateProfessional(spouse1RealHours, spouse1TotalHours);
    if claimedQualifies == exp then []
    else [ClauseViolation("IRC 469", "s469(c)(7)(B)", "Real estate professional qualification mismatch", if exp then 1 else 0, if claimedQualifies then 1 else 0)]
  }

  // ---------------------------------------------------------------------------
  // Machine-Checked Z3 Theorems (Lemmas)
  // ---------------------------------------------------------------------------

  // Lemma 1: MFS living together at any time during the year receives $0 special allowance.
  lemma MfsLivingTogetherZeroAllowance(f: Facts)
    requires f.filingStatus == MFS && !f.mfsLivedApartAllYear
    ensures Clause_469_i2_MaxAllowance(f.filingStatus, f.mfsLivedApartAllYear) == 0
    ensures Clause_469_PartII_SpecialAllowance(f) == 0
  {}

  // Lemma 2: Global conservation — allowed + suspended always equals total passive losses.
  lemma AllowedPlusSuspendedEqualsTotalLoss(f: Facts)
    requires ValidFacts(f)
    ensures Clause_469_PartIII_TotalAllowedLoss(f) >= 0
    ensures Clause_469_b_TotalSuspendedLoss(f) >= 0
    ensures Clause_469_PartIII_TotalAllowedLoss(f) + Clause_469_b_TotalSuspendedLoss(f)
            == Clause_469_TotalPassiveLosses(f)
  {}

  // Lemma 3: Special allowance non-negativity and statutory upper bounds.
  lemma SpecialAllowanceBounds(f: Facts)
    requires ValidFacts(f)
    ensures 0 <= Clause_469_PartII_SpecialAllowance(f)
    ensures Clause_469_PartII_SpecialAllowance(f) <= Clause_469_i2_MaxAllowance(f.filingStatus, f.mfsLivedApartAllYear)
    ensures Clause_469_PartII_SpecialAllowance(f) <= Pos(-Clause_469_PartI_Line1d(f))
    ensures Clause_469_PartII_SpecialAllowance(f) <= Pos(-Clause_469_PartI_Line3(f))
  {}

  // Lemma 4: Uniqueness — any two compliant snapshots for the same Facts are identical.
  lemma AggregateLinesUnique(
    f: Facts,
    w1: seq<AllocationWitness>,
    w2: seq<AllocationWitness>,
    r1: ReturnSnapshot,
    r2: ReturnSnapshot
  )
    requires ReturnObeys_IRC_469(f, w1, r1)
    requires ReturnObeys_IRC_469(f, w2, r2)
    ensures r1 == r2
  {}

  // Helper lemma: summing allowed + suspended sequences over a valid witness equals net loss sum.
  lemma WitnessPairSumLemma(acts: seq<ActivityLoss>, w: seq<AllocationWitness>)
    requires |w| == |acts|
    requires forall i :: 0 <= i < |w| ==>
      w[i].allowedLoss + w[i].suspendedLoss == ActivityNetLoss(acts[i])
    ensures SumSeq(AllowedSeq(w)) + SumSeq(SuspendedSeq(w)) == SumSeq(ActivityNetLossSeq(acts))
  {
    if |acts| > 0 {
      assert forall i :: 0 <= i < |w[1..]| ==>
        w[1..][i].allowedLoss + w[1..][i].suspendedLoss == ActivityNetLoss(acts[1..][i]);
      WitnessPairSumLemma(acts[1..], w[1..]);
    }
  }

  // Lemma 5: Witness global conservation implies allowed + suspended == sum of per-activity net losses.
  lemma WitnessConservation(
    acts: seq<ActivityLoss>,
    w: seq<AllocationWitness>,
    totalAllowed: Dollars,
    totalSuspended: Dollars
  )
    requires Check_469_AllocationWitness(acts, w, totalAllowed, totalSuspended)
    ensures totalAllowed + totalSuspended == SumSeq(ActivityNetLossSeq(acts))
  {
    WitnessPairSumLemma(acts, w);
  }

  // Lemma 6 (Conflict-zone divergence witness per CONFLICTS.md):
  // At odd MAGI $100,001 for Single, statute gives $24,999 while Form 8582 formula gives $25,000.
  lemma PhaseoutRoundingDivergesAt100001()
    ensures Pos(Clause_469_i2_MaxAllowance(Single, false) - Clause_469_i3_PhaseoutReduction(Single, false, 100001)) == 24999
    ensures Clause_469_i3_Form8582AllowanceCap(Single, false, 100001) == 25000
  {}

  // Lemma 7 (Conflict-zone boundary proof per CONFLICTS.md):
  // Outside the phaseout range, statute and Form 8582 agree identically.
  lemma PhaseoutRoundingAgreesOutsideBand(
    status: FilingStatus,
    mfsLivedApartAllYear: bool,
    magi: Dollars
  )
    requires !(status == MFS && !mfsLivedApartAllYear)
    requires magi >= 0
    requires magi <= Clause_469_i3_PhaseoutThreshold(status, mfsLivedApartAllYear) ||
             magi >= Clause_469_i3_UpperThreshold(status, mfsLivedApartAllYear)
    ensures Pos(Clause_469_i2_MaxAllowance(status, mfsLivedApartAllYear)
                - Clause_469_i3_PhaseoutReduction(status, mfsLivedApartAllYear, magi))
            == Clause_469_i3_Form8582AllowanceCap(status, mfsLivedApartAllYear, magi)
  {}

  // Lemma 8: Real estate professional strictly requires BOTH > 750 hours and > 50% of personal services.
  lemma RealEstateProRequiresBothTests(realHrs: int, totalHrs: int)
    ensures Clause_469_c7_IsRealEstateProfessional(realHrs, totalHrs) ==> realHrs > 750
    ensures Clause_469_c7_IsRealEstateProfessional(realHrs, totalHrs) ==> 2 * realHrs > totalHrs
    ensures !Clause_469_c7_IsRealEstateProfessional(750, 750)
    ensures !Clause_469_c7_IsRealEstateProfessional(1000, 2000)
  {}

  // ---------------------------------------------------------------------------
  // Statutory Subdivision Coverage Manifest (IRC § 469 — Passive Loss Scope)
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<ClauseCitation> {
    [
      ClauseCitation("Clause_469_PartI_Line1d", [IrsSourceIds.CORPUS_irs_8582_face_2025__face_header__b01, IrsSourceIds.CORPUS_irs_8582_inst_2025__part_iv_2__b01]),
      ClauseCitation("Clause_469_PartI_Line2d", [IrsSourceIds.CORPUS_irs_8582_face_2025__face_header__b01, IrsSourceIds.CORPUS_irs_8582_inst_2025__part_v__b01]),
      ClauseCitation("Clause_469_PartI_Line3", [IrsSourceIds.USC_s469__d, IrsSourceIds.CORPUS_irs_8582_face_2025__face_header__b02]),
      ClauseCitation("Clause_469_TotalPassiveIncome", [IrsSourceIds.USC_s469__d, IrsSourceIds.CORPUS_irs_8582_face_2025__face_part_iii__b01]),
      ClauseCitation("Clause_469_TotalPassiveLosses", [IrsSourceIds.USC_s469__d, IrsSourceIds.CORPUS_irs_8582_face_2025__face_header__b01]),
      ClauseCitation("Clause_469_i2_MaxAllowance", [IrsSourceIds.USC_s469__i_2, IrsSourceIds.USC_s469__i_5]),
      ClauseCitation("Clause_469_i3_PhaseoutThreshold", [IrsSourceIds.USC_s469__i_3_A, IrsSourceIds.USC_s469__i_5]),
      ClauseCitation("Clause_469_i3_UpperThreshold", [IrsSourceIds.CORPUS_irs_8582_face_2025__face_part_ii__b01, IrsSourceIds.CORPUS_irs_8582_inst_2025__line_5__b01]),
      ClauseCitation("Clause_469_i3_PhaseoutReduction", [IrsSourceIds.USC_s469__i_3_A, IrsSourceIds.USC_s469__i_3_E, IrsSourceIds.USC_s469__i_5]),
      ClauseCitation("Clause_469_i3_Form8582AllowanceCap", [IrsSourceIds.CORPUS_irs_8582_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_469_PartII_SpecialAllowance", [IrsSourceIds.USC_s469__i_1, IrsSourceIds.USC_s469__i_3_A, IrsSourceIds.CORPUS_irs_8582_face_2025__face_part_ii__b01, IrsSourceIds.CORPUS_irs_8582_inst_2025__line_4__b01]),
      ClauseCitation("Clause_469_PartIII_TotalAllowedLoss", [IrsSourceIds.USC_s469__a, IrsSourceIds.USC_s469__d, IrsSourceIds.USC_s469__j_4, IrsSourceIds.CORPUS_irs_8582_face_2025__face_part_iii__b01, IrsSourceIds.CORPUS_irs_8582_inst_2025__part_viii_allowed_losses__b02]),
      ClauseCitation("Clause_469_b_TotalSuspendedLoss", [IrsSourceIds.USC_s469__b]),
      ClauseCitation("Clause_469_c7_IsRealEstateProfessional", [IrsSourceIds.USC_s469__c_7_A, IrsSourceIds.USC_s469__c_7_B]),
      ClauseCitation("Clause_469_c7_IsRealEstateProfessionalJoint", [IrsSourceIds.USC_s469__c_7_B])
    ]
  }

  function OutOfScopeBlocks(): seq<OutOfScopeBlock> {
    [
      OutOfScopeBlock(IrsSourceIds.USC_s469__c, "Passive activity definition heading is an activity-classification rule evaluated upstream of Form 8582."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__c_1, "Trade or business without material participation test is classified upstream before Form 8582."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__c_2, "Per se rental activity passive classification is determined upstream before Form 8582."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__c_3_A, "Oil and gas working-interest non-passive exception is classified upstream of Form 8582."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__c_3_B, "Subsequent-year oil and gas working-interest income rule is classified upstream of Form 8582."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__c_4, "Material participation irrelevance for paragraphs (2) and (3) is an upstream classification rule."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__c_5, "Research and experimentation trade-or-business inclusion is an upstream classification rule."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__c_6, "Regulatory trade-or-business extension under § 469(c)(6) is an upstream classification rule."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__c_7_C, "Real property trade or business definition is classified upstream when tallying realPropertyTradeHours."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__c_7_D, "Closely-held C corporation and 5%-owner employee rules for § 469(c)(7) are evaluated upstream."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__e, "Special passive income/loss rules heading is applied upstream when populating passive activity amounts."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__e_1, "Portfolio income exclusion (interest, dividends, royalties) is excluded upstream before Form 8582."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__e_2, "Closely-held C corporation net active income offset applies to Form 8810 corporate returns."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__e_3, "Earned income personal-services exclusion is excluded upstream before Form 8582."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__e_4, "Dividends-received deduction adjustment applies only to C corporations under § 469(e)(2)."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__f, "Former passive activities heading is handled at activity-level carryover tracking upstream."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__f_1, "Former passive activity prior-year loss offset against same-activity income is handled upstream."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__f_2, "Change in status of closely-held C corp or PSC applies only to corporate returns."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__f_3, "Former passive activity definition applies only within § 469(f)."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__g, "Entire-interest disposition heading triggers release of suspended losses upstream of Form 8582."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__g_1, "Fully taxable disposition loss release is applied upstream before remaining passive losses enter Form 8582."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__g_2, "Disposition by death basis step-up loss reduction is applied upstream on final returns."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__g_3, "Installment sale proportionate passive loss release is coordinated upstream with Form 6252."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__h, "Material participation definition heading is evaluated upstream during activity classification."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__h_1, "Regular, continuous, and substantial material participation test is determined upstream."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__h_2, "Limited partner material participation restriction is determined upstream during activity intake."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__h_3, "Retired farmer/surviving spouse material participation rule is determined upstream."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__h_4, "Closely-held C corporation and PSC material participation tests apply to corporate returns."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__h_5, "Spousal material participation attribution is evaluated upstream during activity classification."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__i_3_B, "Rehabilitation credit $200k-$250k phase-out is formalized in IRC_469_PassiveCredits (Form 8582-CR)."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__i_3_C, "Low-income housing credit phase-out exception is formalized in IRC_469_PassiveCredits (Form 8582-CR)."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__i_3_D, "Ordering of losses before rehabilitation/LIHTC credits is formalized in IRC_469_PassiveCredits."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__i_4, "Estate 2-year active-participation special allowance applies to Form 1041 fiduciary returns."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__i_6, "Active participation 10%-ownership and limited-partner test is evaluated upstream for Part I Line 1."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__j, "Other definitions heading contains no standalone Form 8582 computation formula."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__j_1, "Closely-held C corporation definition applies to corporate Form 8810, not individual Form 8582."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__j_2, "Personal service corporation definition applies to corporate Form 8810, not individual Form 8582."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__j_3, "Regular tax liability cross-reference to § 26(b) applies to passive credits on Form 8582-CR."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__j_5, "Deduction equivalent of credits is formalized in IRC_469_PassiveCredits (Form 8582-CR)."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__j_6, "Gift disposition basis increase for suspended passive losses is an upstream basis adjustment."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__j_7, "Qualified residence interest exclusion is applied upstream before rental expenses enter Form 8582."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__j_8, "Rental activity definition is evaluated upstream when classifying activities."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__j_9, "Election to increase basis by disallowed credit upon disposition applies to passive credits."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__j_10, "Section 280A dwelling-unit coordination is formalized in IRC_280A_HomeOfficeRental."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__j_11, "Affiliated corporate group aggregation applies only to consolidated C corporation returns."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__j_12, "Estate/trust distribution basis adjustment applies to Form 1041 fiduciary returns."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__k_1, "Publicly traded partnership (PTP) separate basket rule is computed on separate PTP worksheets."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__k_2, "Publicly traded partnership definition applies only to § 469(k) separate PTP worksheets."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__k_3, "PTP disposition coordination with § 469(g) applies only to separate PTP worksheets."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__k_4, "Regulated investment company application of § 469(k) applies only to corporate/RIC returns."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__l, "Treasury regulatory authority under § 469(l) contains no self-executing Form 8582 formula.")
    ]
  }

  function Coverage(): ModuleCoverage {
    ModuleCoverage(
      "IRC_469_PassiveLoss",
      [IrsSourceIds.SEC_USC_s469],
      ClauseCitations(),
      OutOfScopeBlocks()
    )
  }
}
