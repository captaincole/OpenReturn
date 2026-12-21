/*
 * IRC § 25A — American Opportunity and Lifetime Learning Credits (Form 8863)
 * Tax Year 2025 — Blind Statute-Up Dafny 4.11 Return Checker
 *
 * Derived strictly from:
 *   formal/dafny/packets/IRC_025A_Education.md
 */

include "../shared/TaxCore.dfy"

module IRC_025A_Education {
  import opened TaxCore

  // ---------------------------------------------------------------------------
  // 2025 Statutory Constants
  // ---------------------------------------------------------------------------
  const AOTC_TIER1_CAP: Dollars := 2000           // § 25A(b)(1)(A)
  const AOTC_TOTAL_EXP_CAP: Dollars := 4000       // § 25A(b)(1)(B)
  const AOTC_TIER2_RATE_PCT: int := 25            // § 25A(b)(1)(B)
  const AOTC_MAX_PER_STUDENT: Dollars := 2500     // § 25A(b)(1)
  const AOTC_REFUNDABLE_RATE_PCT: int := 40       // § 25A(i)
  const AOTC_MAX_PRIOR_YEARS: int := 4            // § 25A(b)(2)(A)

  const LLC_EXP_CAP: Dollars := 10000             // § 25A(c)(1)
  const LLC_RATE_PCT: int := 20                   // § 25A(c)(1)
  const LLC_MAX_PER_RETURN: Dollars := 2000       // § 25A(c)(1)

  const MAGI_LOWER_SINGLE: Dollars := 80000       // § 25A(d)(1)(A)(ii)
  const MAGI_UPPER_SINGLE: Dollars := 90000       // § 25A(d)(1)(A)(ii) + (B)
  const MAGI_WIDTH_SINGLE: Dollars := 10000       // § 25A(d)(1)(B)

  const MAGI_LOWER_MFJ: Dollars := 160000         // § 25A(d)(1)(A)(ii)
  const MAGI_UPPER_MFJ: Dollars := 180000         // § 25A(d)(1)(A)(ii) + (B)
  const MAGI_WIDTH_MFJ: Dollars := 20000          // § 25A(d)(1)(B)

  // ---------------------------------------------------------------------------
  // Typed Input Facts & Return Snapshot
  // ---------------------------------------------------------------------------
  datatype StudentFacts = StudentFacts(
    qualifiedExpensesAotc: Dollars,        // Tuition, fees, required course materials (§ 25A(f)(1)(D))
    qualifiedExpensesLlc: Dollars,         // Tuition and fees (§ 25A(f)(1)(A))
    taxFreeScholarships: Dollars,          // § 117 / VA / excludable assistance (§ 25A(g)(2))
    priorAotcYears: int,                   // § 25A(b)(2)(A): must be < 4
    isHalfTimeEligibleStudent: bool,       // § 25A(b)(2)(B), (b)(3)
    completedFirst4YearsPostsec: bool,     // § 25A(b)(2)(C)
    hasFelonyDrugConviction: bool,         // § 25A(b)(2)(D)
    hasValidStudentSSN: bool,              // § 25A(g)(1)(A)(ii)
    hasInstitutionEIN: bool,               // § 25A(g)(1)(B)
    hasForm1098T: bool,                    // § 25A(g)(8)
    electAotc: bool                        // § 25A(e), § 25A(c)(2)(A)
  )

  datatype Facts = Facts(
    filingStatus: FilingStatus,
    agi: Dollars,                          // Form 1040 line 11b
    excludedSec911: Dollars,               // Foreign earned income exclusion
    excludedSec931: Dollars,               // American Samoa exclusion
    excludedSec933: Dollars,               // Puerto Rico exclusion
    isClaimableAsDependent: bool,          // § 25A(g)(3)
    isNonresidentAlienNoElection: bool,    // § 25A(g)(7)
    hasValidTaxpayerSSN: bool,             // § 25A(g)(1)(A)(i)
    inAotcDisallowancePeriod: bool,        // § 25A(b)(4)(A) (fraud 10yr / reckless 2yr)
    subjectToKiddieTax: bool,              // § 25A(i) cross-ref to § 1(g) (under 24 rules)
    taxLiabilityLimit: Dollars,            // Form 8863 Credit Limit Worksheet line 6
    students: seq<StudentFacts>
  )

  datatype ReturnSnapshot = ReturnSnapshot(
    magi: Dollars,
    tentativeAotcTotal: Dollars,           // Form 8863 line 1
    phasedAotcTotal: Dollars,              // Form 8863 line 7
    refundableAotc: Dollars,               // Form 8863 line 8 -> Form 1040 line 29
    nonrefundableAotc: Dollars,            // Form 8863 line 9
    llcQualifiedExpenses: Dollars,         // Form 8863 line 10
    tentativeLlc: Dollars,                 // Form 8863 line 12
    phasedLlc: Dollars,                    // Form 8863 line 18
    nonrefundableCredit: Dollars,          // Form 8863 line 19 -> Schedule 3 line 3
    totalCredit: Dollars                   // refundableAotc + nonrefundableCredit
  )

  // ---------------------------------------------------------------------------
  // Clause-Atomic Statutory Functions
  // ---------------------------------------------------------------------------

  // block_id: usc-26-2025::sec::s25a::g-6
  predicate Clause_25A_g_6_NotMFS(status: FilingStatus) {
    status != MFS
  }

  // block_id: usc-26-2025::sec::s25a::g-3
  predicate Clause_25A_g_3_NotDependent(isClaimableAsDependent: bool) {
    !isClaimableAsDependent
  }

  // block_id: usc-26-2025::sec::s25a::g-7
  predicate Clause_25A_g_7_ResidentStatus(isNonresidentAlienNoElection: bool) {
    !isNonresidentAlienNoElection
  }

  // block_id: usc-26-2025::sec::s25a::g-1
  predicate Clause_25A_g_1_TaxpayerSSN(hasValidTaxpayerSSN: bool) {
    hasValidTaxpayerSSN
  }

  // Taxpayer-level eligibility for any education credit under § 25A.
  predicate Clause_25A_TaxpayerEligible(f: Facts) {
    Clause_25A_g_6_NotMFS(f.filingStatus) &&
    Clause_25A_g_3_NotDependent(f.isClaimableAsDependent) &&
    Clause_25A_g_7_ResidentStatus(f.isNonresidentAlienNoElection) &&
    Clause_25A_g_1_TaxpayerSSN(f.hasValidTaxpayerSSN)
  }

  // block_id: usc-26-2025::sec::s25a::d
  function Clause_25A_d_2_Magi(f: Facts): Dollars {
    f.agi + Pos(f.excludedSec911) + Pos(f.excludedSec931) + Pos(f.excludedSec933)
  }

  // block_id: usc-26-2025::sec::s25a::d
  function Clause_25A_d_1_LowerThreshold(status: FilingStatus): Dollars {
    if status == MFJ then MAGI_LOWER_MFJ else MAGI_LOWER_SINGLE
  }

  // block_id: usc-26-2025::sec::s25a::d
  function Clause_25A_d_1_UpperThreshold(status: FilingStatus): Dollars {
    if status == MFJ then MAGI_UPPER_MFJ else MAGI_UPPER_SINGLE
  }

  // block_id: usc-26-2025::sec::s25a::d
  function Clause_25A_d_1_PhaseoutWidth(status: FilingStatus): Dollars
    ensures Clause_25A_d_1_PhaseoutWidth(status) > 0
  {
    if status == MFJ then MAGI_WIDTH_MFJ else MAGI_WIDTH_SINGLE
  }

  // block_id: usc-26-2025::sec::s25a::d
  function Clause_25A_d_1_Phaseout(baseCredit: Dollars, magi: Dollars, status: FilingStatus): Dollars
    requires baseCredit >= 0
  {
    var lower := Clause_25A_d_1_LowerThreshold(status);
    var upper := Clause_25A_d_1_UpperThreshold(status);
    var width := Clause_25A_d_1_PhaseoutWidth(status);
    if magi <= lower then
      baseCredit
    else if magi >= upper then
      0
    else
      var excess := magi - lower;
      var reduction := RoundRatio(baseCredit * excess, width);
      Pos(baseCredit - reduction)
  }

  // block_id: usc-26-2025::sec::s25a::g-2
  function Clause_25A_g_2_AdjustedExpenses(rawExpenses: Dollars, taxFreeScholarships: Dollars): Dollars {
    Pos(Pos(rawExpenses) - Pos(taxFreeScholarships))
  }

  // block_id: usc-26-2025::sec::s25a::b-2-A, b-2-B, b-2-C, b-2-D, b-3, g-1, g-8
  predicate Clause_25A_b_StudentAotcEligible(s: StudentFacts) {
    s.isHalfTimeEligibleStudent &&
    s.priorAotcYears < AOTC_MAX_PRIOR_YEARS &&
    !s.completedFirst4YearsPostsec &&
    !s.hasFelonyDrugConviction &&
    s.hasValidStudentSSN &&
    s.hasInstitutionEIN &&
    s.hasForm1098T
  }

  // block_id: usc-26-2025::sec::s25a::b-4-A
  predicate Clause_25A_b_4_A_AotcAllowedForTaxpayer(f: Facts) {
    Clause_25A_TaxpayerEligible(f) && !f.inAotcDisallowancePeriod
  }

  // block_id: usc-26-2025::sec::s25a::b-1
  function Clause_25A_b_1_StudentAotcFromExpenses(adjExpenses: Dollars): Dollars {
    var capped := Min(Pos(adjExpenses), AOTC_TOTAL_EXP_CAP);
    var tier1 := Min(capped, AOTC_TIER1_CAP);
    var tier2 := Pos(capped - AOTC_TIER1_CAP);
    tier1 + RoundRatio(AOTC_TIER2_RATE_PCT * tier2, 100)
  }

  // block_id: usc-26-2025::sec::s25a::b-1, e
  function Clause_25A_b_1_StudentAotc(s: StudentFacts): Dollars {
    if s.electAotc && Clause_25A_b_StudentAotcEligible(s) then
      Clause_25A_b_1_StudentAotcFromExpenses(
        Clause_25A_g_2_AdjustedExpenses(s.qualifiedExpensesAotc, s.taxFreeScholarships)
      )
    else
      0
  }

  // block_id: usc-26-2025::sec::s25a::b-1, irs-8863-face-2025::sec::face-part-i::b01
  function Clause_25A_b_1_SumAotc(students: seq<StudentFacts>): Dollars
    ensures Clause_25A_b_1_SumAotc(students) >= 0
  {
    if |students| == 0 then 0
    else Clause_25A_b_1_StudentAotc(students[0]) + Clause_25A_b_1_SumAotc(students[1..])
  }

  // block_id: usc-26-2025::sec::s25a::c, g-1, g-8
  // Coordination rule § 25A(c)(2)(A): if AOTC is claimed for a student, do not include in LLC.
  function Clause_25A_c_2_A_StudentLlcExpenses(s: StudentFacts): Dollars {
    var claimedAotc := s.electAotc && Clause_25A_b_StudentAotcEligible(s);
    if !claimedAotc && s.hasValidStudentSSN && s.hasForm1098T then
      Clause_25A_g_2_AdjustedExpenses(s.qualifiedExpensesLlc, s.taxFreeScholarships)
    else
      0
  }

  // block_id: usc-26-2025::sec::s25a::c, irs-8863-face-2025::sec::face-part-ii::b01
  function Clause_25A_c_SumLlcExpenses(students: seq<StudentFacts>): Dollars
    ensures Clause_25A_c_SumLlcExpenses(students) >= 0
  {
    if |students| == 0 then 0
    else Clause_25A_c_2_A_StudentLlcExpenses(students[0]) + Clause_25A_c_SumLlcExpenses(students[1..])
  }

  // block_id: usc-26-2025::sec::s25a::c
  function Clause_25A_c_1_TentativeLlc(totalLlcExpenses: Dollars): Dollars {
    var capped := Min(Pos(totalLlcExpenses), LLC_EXP_CAP);
    RoundRatio(LLC_RATE_PCT * capped, 100)
  }

  // block_id: usc-26-2025::sec::s25a::i
  function Clause_25A_i_RefundableAotc(phasedAotc: Dollars, subjectToKiddieTax: bool): Dollars
    requires phasedAotc >= 0
  {
    if subjectToKiddieTax then 0
    else RoundRatio(AOTC_REFUNDABLE_RATE_PCT * phasedAotc, 100)
  }

  // block_id: usc-26-2025::sec::s25a::i, irs-8863-face-2025::sec::face-part-ii::b01
  function Clause_25A_i_NonrefundableAotc(phasedAotc: Dollars, refundableAotc: Dollars): Dollars {
    Pos(phasedAotc - refundableAotc)
  }

  // block_id: irs-8863-inst-2025::sec::credit-limit-worksheet::b01
  function Clause_8863_CreditLimit(nonrefundableAotc: Dollars, phasedLlc: Dollars, taxLiabilityLimit: Dollars): Dollars {
    Min(Pos(nonrefundableAotc) + Pos(phasedLlc), Pos(taxLiabilityLimit))
  }

  // block_id: usc-26-2025::sec::s25a::a
  function Expected_IRC_025A(f: Facts): ReturnSnapshot {
    var magi := Clause_25A_d_2_Magi(f);
    var tentativeAotc :=
      if Clause_25A_b_4_A_AotcAllowedForTaxpayer(f) then Clause_25A_b_1_SumAotc(f.students) else 0;
    var phasedAotc := Clause_25A_d_1_Phaseout(tentativeAotc, magi, f.filingStatus);
    var refundable := Clause_25A_i_RefundableAotc(phasedAotc, f.subjectToKiddieTax);
    var nonrefAotc := Clause_25A_i_NonrefundableAotc(phasedAotc, refundable);
    var llcExp :=
      if Clause_25A_TaxpayerEligible(f) then Clause_25A_c_SumLlcExpenses(f.students) else 0;
    var tentativeLlc := Clause_25A_c_1_TentativeLlc(llcExp);
    var phasedLlc := Clause_25A_d_1_Phaseout(tentativeLlc, magi, f.filingStatus);
    var nonrefCredit := Clause_8863_CreditLimit(nonrefAotc, phasedLlc, f.taxLiabilityLimit);
    ReturnSnapshot(
      magi := magi,
      tentativeAotcTotal := tentativeAotc,
      phasedAotcTotal := phasedAotc,
      refundableAotc := refundable,
      nonrefundableAotc := nonrefAotc,
      llcQualifiedExpenses := llcExp,
      tentativeLlc := tentativeLlc,
      phasedLlc := phasedLlc,
      nonrefundableCredit := nonrefCredit,
      totalCredit := refundable + nonrefCredit
    )
  }

  // ---------------------------------------------------------------------------
  // Declarative Compliance Predicate & Runtime Checker
  // ---------------------------------------------------------------------------
  predicate ReturnObeys_IRC_025A(f: Facts, r: ReturnSnapshot) {
    var e := Expected_IRC_025A(f);
    r.magi == e.magi &&
    r.tentativeAotcTotal == e.tentativeAotcTotal &&
    r.phasedAotcTotal == e.phasedAotcTotal &&
    r.refundableAotc == e.refundableAotc &&
    r.nonrefundableAotc == e.nonrefundableAotc &&
    r.llcQualifiedExpenses == e.llcQualifiedExpenses &&
    r.tentativeLlc == e.tentativeLlc &&
    r.phasedLlc == e.phasedLlc &&
    r.nonrefundableCredit == e.nonrefundableCredit &&
    r.totalCredit == e.totalCredit
  }

  function CheckField(clause: string, reason: string, expected: Dollars, actual: Dollars): seq<ClauseViolation> {
    if expected == actual then []
    else [ClauseViolation("IRC_025A_Education", clause, reason, expected, actual)]
  }

  function Check_IRC_025A(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_IRC_025A(f, r)| == 0 ==> ReturnObeys_IRC_025A(f, r)
  {
    var e := Expected_IRC_025A(f);
    CheckField("25A(d)(2)", "MAGI mismatch", e.magi, r.magi) +
    CheckField("25A(b)(1)", "Tentative AOTC total mismatch", e.tentativeAotcTotal, r.tentativeAotcTotal) +
    CheckField("25A(d)(1)/AOTC", "Phased AOTC mismatch", e.phasedAotcTotal, r.phasedAotcTotal) +
    CheckField("25A(i)/refund", "Refundable AOTC mismatch", e.refundableAotc, r.refundableAotc) +
    CheckField("25A(i)/nonref", "Nonrefundable AOTC mismatch", e.nonrefundableAotc, r.nonrefundableAotc) +
    CheckField("25A(c)(2)(A)", "LLC qualified expenses mismatch", e.llcQualifiedExpenses, r.llcQualifiedExpenses) +
    CheckField("25A(c)(1)", "Tentative LLC mismatch", e.tentativeLlc, r.tentativeLlc) +
    CheckField("25A(d)(1)/LLC", "Phased LLC mismatch", e.phasedLlc, r.phasedLlc) +
    CheckField("8863-L19", "Nonrefundable education credit mismatch", e.nonrefundableCredit, r.nonrefundableCredit) +
    CheckField("25A(a)", "Total education credit mismatch", e.totalCredit, r.totalCredit)
  }

  // ---------------------------------------------------------------------------
  // Machine-Checked Statutory Lemmas
  // ---------------------------------------------------------------------------

  // (1) MFS disallowance (§ 25A(g)(6)): zero credit across all lines.
  lemma Lemma_MFS_ZeroCredit(f: Facts)
    requires f.filingStatus == MFS
    ensures Expected_IRC_025A(f).refundableAotc == 0
    ensures Expected_IRC_025A(f).nonrefundableCredit == 0
    ensures Expected_IRC_025A(f).totalCredit == 0
  {
    assert !Clause_25A_TaxpayerEligible(f);
    assert !Clause_25A_b_4_A_AotcAllowedForTaxpayer(f);
    assert Clause_25A_c_1_TentativeLlc(0) == 0;
    assert Clause_25A_d_1_Phaseout(0, Clause_25A_d_2_Magi(f), f.filingStatus) == 0;
    assert Clause_25A_i_RefundableAotc(0, f.subjectToKiddieTax) == 0;
  }

  // (2a) Dependent disallowance (§ 25A(g)(3)): zero credit across all lines.
  lemma Lemma_Dependent_ZeroCredit(f: Facts)
    requires f.isClaimableAsDependent
    ensures Expected_IRC_025A(f).refundableAotc == 0
    ensures Expected_IRC_025A(f).nonrefundableCredit == 0
    ensures Expected_IRC_025A(f).totalCredit == 0
  {
    assert !Clause_25A_TaxpayerEligible(f);
    assert !Clause_25A_b_4_A_AotcAllowedForTaxpayer(f);
    assert Clause_25A_c_1_TentativeLlc(0) == 0;
    assert Clause_25A_d_1_Phaseout(0, Clause_25A_d_2_Magi(f), f.filingStatus) == 0;
    assert Clause_25A_i_RefundableAotc(0, f.subjectToKiddieTax) == 0;
  }

  // (2b) Per-student AOTC statutory bounds: $0 <= AOTC <= $2,500 (§ 25A(b)(1)).
  lemma Lemma_PerStudent_AOTC_Bound(s: StudentFacts)
    ensures 0 <= Clause_25A_b_1_StudentAotc(s) <= AOTC_MAX_PER_STUDENT
  {}

  // (2c) Return-level LLC statutory bounds: $0 <= LLC <= $2,000 (§ 25A(c)(1)).
  lemma Lemma_Return_LLC_Bound(totalLlcExpenses: Dollars)
    ensures 0 <= Clause_25A_c_1_TentativeLlc(totalLlcExpenses) <= LLC_MAX_PER_RETURN
  {}

  // (3) MAGI >= upper threshold implies zero phased AOTC, LLC, refundable, and nonrefundable credit.
  lemma Lemma_MAGI_AtOrAboveUpper_ZeroCredit(f: Facts)
    requires Clause_25A_d_2_Magi(f) >= Clause_25A_d_1_UpperThreshold(f.filingStatus)
    ensures Expected_IRC_025A(f).phasedAotcTotal == 0
    ensures Expected_IRC_025A(f).phasedLlc == 0
    ensures Expected_IRC_025A(f).refundableAotc == 0
    ensures Expected_IRC_025A(f).nonrefundableCredit == 0
    ensures Expected_IRC_025A(f).totalCredit == 0
  {}

  // (4) Refundable + Nonrefundable AOTC partitions phased AOTC exactly (§ 25A(i)).
  lemma Lemma_AOTC_Split_Exact(phasedAotc: Dollars, subjectToKiddieTax: bool)
    requires phasedAotc >= 0
    ensures var ref := Clause_25A_i_RefundableAotc(phasedAotc, subjectToKiddieTax);
            var nonref := Clause_25A_i_NonrefundableAotc(phasedAotc, ref);
            ref >= 0 && nonref >= 0 && ref + nonref == phasedAotc
  {
    var ref := Clause_25A_i_RefundableAotc(phasedAotc, subjectToKiddieTax);
    if !subjectToKiddieTax {
      assert ref == (80 * phasedAotc + 100) / 200;
      assert 80 * phasedAotc + 100 <= 200 * phasedAotc + 100;
      assert ref <= phasedAotc;
    }
  }

  // (5) Uniqueness (no loophole): any two compliant returns are identical.
  lemma Lemma_Uniqueness(f: Facts, r1: ReturnSnapshot, r2: ReturnSnapshot)
    requires ReturnObeys_IRC_025A(f, r1)
    requires ReturnObeys_IRC_025A(f, r2)
    ensures r1 == r2
  {}
}
