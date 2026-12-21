/*
 * IRC § 25A — American Opportunity and Lifetime Learning Credits (Form 8863)
 * Tax Year 2025 — Blind Statute-Up Dafny 4.11 Return Checker
 *
 * Derived strictly from:
 *   formal/dafny/packets/IRC_025A_Education.md
 */

include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"

module IRC_025A_Education {
  import opened TaxCore
  import IrsSourceIds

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
    form1040Line18Tax: Dollars,            // Form 1040 line 18 (Form 8863 Credit Limit Worksheet line 4)
    priorCreditsSched3: Dollars,           // Schedule 3 lines 1, 2, 6d, 6l (Credit Limit Worksheet line 5)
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

  // IrsSourceIds.CORPUS_irs_8863_inst_2025__credit_limit_worksheet__b01
  // Credit Limit Worksheet line 6: Form 1040 line 18 minus Schedule 3 lines 1, 2, 6d, 6l.
  function Clause_8863_CreditLimitLine6(f: Facts): Dollars {
    Pos(Pos(f.form1040Line18Tax) - Pos(f.priorCreditsSched3))
  }

  // IrsSourceIds.CORPUS_irs_8863_inst_2025__credit_limit_worksheet__b01
  function Clause_8863_CreditLimit(nonrefundableAotc: Dollars, phasedLlc: Dollars, taxLiabilityLimit: Dollars): Dollars {
    Min(Pos(nonrefundableAotc) + Pos(phasedLlc), Pos(taxLiabilityLimit))
  }

  // IrsSourceIds.USC_s25a__a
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
    var taxLimit := Clause_8863_CreditLimitLine6(f);
    var nonrefCredit := Clause_8863_CreditLimit(nonrefAotc, phasedLlc, taxLimit);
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
  // Statutory Subdivision Coverage & Compiled Citations
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<ClauseCitation> {
    [
      ClauseCitation("Clause_25A_g_6_NotMFS", [IrsSourceIds.USC_s25a__g_6]),
      ClauseCitation("Clause_25A_g_3_NotDependent", [IrsSourceIds.USC_s25a__g_3]),
      ClauseCitation("Clause_25A_g_7_ResidentStatus", [IrsSourceIds.USC_s25a__g_7]),
      ClauseCitation("Clause_25A_g_1_TaxpayerSSN", [IrsSourceIds.USC_s25a__g_1]),
      ClauseCitation("Clause_25A_TaxpayerEligible", [IrsSourceIds.USC_s25a__a]),
      ClauseCitation("Clause_25A_d_2_Magi", [IrsSourceIds.USC_s25a__d]),
      ClauseCitation("Clause_25A_d_1_Phaseout", [IrsSourceIds.USC_s25a__d]),
      ClauseCitation("Clause_25A_g_2_AdjustedExpenses", [IrsSourceIds.USC_s25a__g_2]),
      ClauseCitation("Clause_25A_b_StudentAotcEligible", [
        IrsSourceIds.USC_s25a__b_2_A,
        IrsSourceIds.USC_s25a__b_2_B,
        IrsSourceIds.USC_s25a__b_2_C,
        IrsSourceIds.USC_s25a__b_2_D,
        IrsSourceIds.USC_s25a__b_3,
        IrsSourceIds.USC_s25a__g_1,
        IrsSourceIds.USC_s25a__g_8
      ]),
      ClauseCitation("Clause_25A_b_4_A_AotcAllowedForTaxpayer", [IrsSourceIds.USC_s25a__b_4_A]),
      ClauseCitation("Clause_25A_b_1_StudentAotc", [
        IrsSourceIds.USC_s25a__b_1,
        IrsSourceIds.USC_s25a__e
      ]),
      ClauseCitation("Clause_25A_b_1_SumAotc", [
        IrsSourceIds.USC_s25a__b_1,
        IrsSourceIds.CORPUS_irs_8863_face_2025__face_part_i__b01
      ]),
      ClauseCitation("Clause_25A_c_2_A_StudentLlcExpenses", [
        IrsSourceIds.USC_s25a__c,
        IrsSourceIds.USC_s25a__g_1,
        IrsSourceIds.USC_s25a__g_8
      ]),
      ClauseCitation("Clause_25A_c_SumLlcExpenses", [
        IrsSourceIds.USC_s25a__c,
        IrsSourceIds.CORPUS_irs_8863_face_2025__face_part_ii__b01
      ]),
      ClauseCitation("Clause_25A_c_1_TentativeLlc", [IrsSourceIds.USC_s25a__c]),
      ClauseCitation("Clause_25A_i_RefundableAotc", [IrsSourceIds.USC_s25a__i]),
      ClauseCitation("Clause_25A_i_NonrefundableAotc", [
        IrsSourceIds.USC_s25a__i,
        IrsSourceIds.CORPUS_irs_8863_face_2025__face_part_ii__b01
      ]),
      ClauseCitation("Clause_8863_CreditLimitLine6", [
        IrsSourceIds.CORPUS_irs_8863_inst_2025__credit_limit_worksheet__b01
      ]),
      ClauseCitation("Clause_8863_CreditLimit", [
        IrsSourceIds.CORPUS_irs_8863_inst_2025__credit_limit_worksheet__b01
      ])
    ]
  }

  function Coverage(): ModuleCoverage {
    ModuleCoverage(
      moduleName := "IRC_025A_Education",
      coveredSections := [IrsSourceIds.SEC_USC_s25a],
      clauseCitations := ClauseCitations(),
      outOfScope := [
        OutOfScopeBlock(IrsSourceIds.USC_s25a__b_4_B, "Form 8862 recertification after prior improper AOTC claim is a procedural filing requirement."),
        OutOfScopeBlock(IrsSourceIds.USC_s25a__f, "Definitions heading with no standalone numeric computation rule."),
        OutOfScopeBlock(IrsSourceIds.USC_s25a__f_1, "Qualified tuition and related expenses definition is determined upstream in StudentFacts expense inputs."),
        OutOfScopeBlock(IrsSourceIds.USC_s25a__f_2, "Eligible educational institution (Title IV HEA) qualification is determined upstream before Form 8863."),
        OutOfScopeBlock(IrsSourceIds.USC_s25a__g_4, "Prepayment rule for academic periods beginning in Jan-Mar of following year is applied upstream to expense timing."),
        OutOfScopeBlock(IrsSourceIds.USC_s25a__g_5, "Denial of double benefit with business/other deductions is enforced upstream when classifying qualified expenses."),
        OutOfScopeBlock(IrsSourceIds.USC_s25a__h, "Subsection (h) was repealed by Pub. L. 116-260 and has no operative text in TY 2025."),
        OutOfScopeBlock(IrsSourceIds.USC_s25a__j, "Secretarial regulatory authority (including recapture rules) imposes no standalone numeric formula on TY 2025 Form 8863.")
      ]
    )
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
