/*
 * Clause-atomic Dafny 4.11 Statute-Up Return Checker:
 * IRC § 213(a) Medical & Dental Expense Floor (7.5% of AGI) and
 * IRC § 170(b)(1)(G) Cash Charitable Contribution Cap (60% of AGI)
 * for Tax Year 2025 (Schedule A, Form 1040).
 *
 * Blind translation from:
 *   formal/dafny/packets/IRC_213_170_MedicalCharity.md
 */

include "../shared/TaxCore.dfy"

module IRC_213_170_MedicalCharity {
  import opened TaxCore

  // ---------------------------------------------------------------------------
  // Typed inputs & return snapshot (Tax Year 2025, Schedule A)
  // ---------------------------------------------------------------------------

  datatype Facts = Facts(
    agi: Dollars,              // Form 1040 line 11b (may be negative); contribution base ignores NOL carryback
    medicalExpenses: Dollars,  // Schedule A line 1 (unreimbursed qualified medical & dental expenses)
    cashCharity: Dollars       // Schedule A line 11 (qualified cash contributions to § 170(b)(1)(A) orgs)
  )

  predicate ValidFacts(f: Facts) {
    f.medicalExpenses >= 0 && f.cashCharity >= 0
  }

  datatype ReturnSnapshot = ReturnSnapshot(
    medicalFloor: Dollars,        // Schedule A line 3
    medicalDeductible: Dollars,   // Schedule A line 4
    charityCap: Dollars,          // § 170(b)(1)(G)(i) 60% limit
    charityDeductible: Dollars,   // Current-year deductible cash charity
    charityCarryforward: Dollars  // § 170(b)(1)(G)(ii) 5-year carryforward
  )

  // ---------------------------------------------------------------------------
  // Statutory constants (Tax Year 2025)
  // ---------------------------------------------------------------------------

  // block_id: irs-1040sa-face-2025::sec::face-page-1::b01
  // block_id: irs-1040sa-inst-2025::sec::specific-instructions::b01
  const MEDICAL_FLOOR_NUM: int := 75
  const MEDICAL_FLOOR_DEN: int := 1000

  // block_id: usc-26-2025::sec::s170::b-1-G-i
  const CHARITY_CASH_CAP_NUM: int := 60
  const CHARITY_CASH_CAP_DEN: int := 100

  // ---------------------------------------------------------------------------
  // Clause-atomic § 213(a) Medical & Dental Expense Floor
  // ---------------------------------------------------------------------------

  // block_id: irs-1040sa-face-2025::sec::face-page-1::b01
  // Negative or zero AGI yields a $0 base so the 7.5% floor never turns negative.
  function Clause_213_a_AgiBase(agi: Dollars): Dollars {
    Pos(agi)
  }

  // block_id: irs-1040sa-face-2025::sec::face-page-1::b01
  // block_id: irs-1040sa-inst-2025::sec::specific-instructions::b01
  // Schedule A line 3: 7.5% of positive AGI, rounded half-up to whole dollars.
  function Clause_213_a_Floor(agi: Dollars): Dollars {
    RoundRatio(MEDICAL_FLOOR_NUM * Clause_213_a_AgiBase(agi), MEDICAL_FLOOR_DEN)
  }

  // block_id: irs-1040sa-face-2025::sec::face-page-1::b01
  // Schedule A line 4: medical expenses exceeding the 7.5% floor, floored at $0.
  function Clause_213_a_Deductible(f: Facts): Dollars
    requires ValidFacts(f)
  {
    Pos(f.medicalExpenses - Clause_213_a_Floor(f.agi))
  }

  // ---------------------------------------------------------------------------
  // Clause-atomic § 170(b)(1)(G) Cash Charitable Contribution 60% AGI Cap
  // ---------------------------------------------------------------------------

  // block_id: usc-26-2025::sec::s170::b-1-H
  // Contribution base is AGI (computed without NOL carryback), floored at $0
  // for percentage-limitation purposes so negative AGI cannot produce a negative cap.
  function Clause_170_b_1_H_ContributionBase(agi: Dollars): Dollars {
    Pos(agi)
  }

  // block_id: usc-26-2025::sec::s170::b-1-G-i
  // 60% of contribution base, rounded half-up to whole dollars.
  function Clause_170_b_1_G_i_CashCap(agi: Dollars): Dollars {
    RoundRatio(CHARITY_CASH_CAP_NUM * Clause_170_b_1_H_ContributionBase(agi), CHARITY_CASH_CAP_DEN)
  }

  // block_id: usc-26-2025::sec::s170::a-1
  // block_id: usc-26-2025::sec::s170::b-1-G-i
  // Allowed cash charity deduction is the lesser of cash gifts and the 60% cap.
  function Clause_170_b_1_G_i_Deductible(f: Facts): Dollars
    requires ValidFacts(f)
  {
    Min(f.cashCharity, Clause_170_b_1_G_i_CashCap(f.agi))
  }

  // block_id: usc-26-2025::sec::s170::b-1-G-ii
  // Excess cash contributions above the 60% cap carry forward up to 5 years.
  function Clause_170_b_1_G_ii_Carryforward(f: Facts): Dollars
    requires ValidFacts(f)
  {
    Pos(f.cashCharity - Clause_170_b_1_G_i_Deductible(f))
  }

  // Combined expected Schedule A medical & cash charity return snapshot.
  function ComputeExpected(f: Facts): ReturnSnapshot
    requires ValidFacts(f)
  {
    ReturnSnapshot(
      medicalFloor := Clause_213_a_Floor(f.agi),
      medicalDeductible := Clause_213_a_Deductible(f),
      charityCap := Clause_170_b_1_G_i_CashCap(f.agi),
      charityDeductible := Clause_170_b_1_G_i_Deductible(f),
      charityCarryforward := Clause_170_b_1_G_ii_Carryforward(f)
    )
  }

  // ---------------------------------------------------------------------------
  // Declarative compliance predicate
  // ---------------------------------------------------------------------------

  predicate ReturnObeys_IRC_213_170(f: Facts, r: ReturnSnapshot)
    requires ValidFacts(f)
  {
    && r.medicalFloor == Clause_213_a_Floor(f.agi)
    && r.medicalDeductible == Clause_213_a_Deductible(f)
    && r.charityCap == Clause_170_b_1_G_i_CashCap(f.agi)
    && r.charityDeductible == Clause_170_b_1_G_i_Deductible(f)
    && r.charityCarryforward == Clause_170_b_1_G_ii_Carryforward(f)
  }

  // ---------------------------------------------------------------------------
  // Runtime checker with proven soundness
  // ---------------------------------------------------------------------------

  function CheckField(
    statute: string,
    clause: string,
    reason: string,
    expected: Dollars,
    actual: Dollars
  ): seq<ClauseViolation> {
    if actual == expected then []
    else [ClauseViolation(statute, clause, reason, expected, actual)]
  }

  function Check_IRC_213_170(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    requires ValidFacts(f)
    ensures |Check_IRC_213_170(f, r)| == 0 ==> ReturnObeys_IRC_213_170(f, r)
  {
    var exp := ComputeExpected(f);
    CheckField(
      "IRC 213(a)",
      "Clause_213_a_Floor",
      "Schedule A line 3 must equal RoundRatio(75 * Pos(AGI), 1000)",
      exp.medicalFloor,
      r.medicalFloor
    )
    + CheckField(
      "IRC 213(a)",
      "Clause_213_a_Deductible",
      "Schedule A line 4 must equal Pos(medicalExpenses - medicalFloor)",
      exp.medicalDeductible,
      r.medicalDeductible
    )
    + CheckField(
      "IRC 170(b)(1)(G)(i)",
      "Clause_170_b_1_G_i_CashCap",
      "60% cash charity cap must equal RoundRatio(60 * Pos(AGI), 100)",
      exp.charityCap,
      r.charityCap
    )
    + CheckField(
      "IRC 170(b)(1)(G)(i)",
      "Clause_170_b_1_G_i_Deductible",
      "Deductible cash charity must equal Min(cashCharity, charityCap)",
      exp.charityDeductible,
      r.charityDeductible
    )
    + CheckField(
      "IRC 170(b)(1)(G)(ii)",
      "Clause_170_b_1_G_ii_Carryforward",
      "Cash charity carryforward must equal Pos(cashCharity - charityDeductible)",
      exp.charityCarryforward,
      r.charityCarryforward
    )
  }

  // ---------------------------------------------------------------------------
  // Machine-checked Z3 theorems
  // ---------------------------------------------------------------------------

  // Theorem 1: Negative (or zero) AGI floors the 7.5% medical threshold at $0
  // (making all medical expenses deductible) and caps cash charity at $0
  // (carrying the entire cash contribution forward).
  lemma Lemma_NegativeAgiBehavior(f: Facts)
    requires ValidFacts(f) && f.agi <= 0
    ensures Clause_213_a_Floor(f.agi) == 0
    ensures Clause_213_a_Deductible(f) == f.medicalExpenses
    ensures Clause_170_b_1_G_i_CashCap(f.agi) == 0
    ensures Clause_170_b_1_G_i_Deductible(f) == 0
    ensures Clause_170_b_1_G_ii_Carryforward(f) == f.cashCharity
  {
    assert Pos(f.agi) == 0;
    assert RoundRatio(0, MEDICAL_FLOOR_DEN) == 0;
    assert RoundRatio(0, CHARITY_CASH_CAP_DEN) == 0;
  }

  // Theorem 2: Statutory bounds on the § 213(a) medical expense deduction.
  lemma Lemma_MedicalBounds(f: Facts)
    requires ValidFacts(f)
    ensures Clause_213_a_Floor(f.agi) >= 0
    ensures 0 <= Clause_213_a_Deductible(f) <= f.medicalExpenses
  {
    RoundRatioNonNeg(MEDICAL_FLOOR_NUM * Clause_213_a_AgiBase(f.agi), MEDICAL_FLOOR_DEN);
  }

  // Theorem 3: Statutory bounds and conservation of § 170(b)(1)(G) cash charity.
  lemma Lemma_CharityBoundsAndConservation(f: Facts)
    requires ValidFacts(f)
    ensures Clause_170_b_1_G_i_CashCap(f.agi) >= 0
    ensures 0 <= Clause_170_b_1_G_i_Deductible(f) <= f.cashCharity
    ensures Clause_170_b_1_G_i_Deductible(f) + Clause_170_b_1_G_ii_Carryforward(f) == f.cashCharity
  {
    RoundRatioNonNeg(CHARITY_CASH_CAP_NUM * Clause_170_b_1_H_ContributionBase(f.agi), CHARITY_CASH_CAP_DEN);
  }

  // Theorem 4: Uniqueness (no loophole) — at most one ReturnSnapshot obeys the statute.
  lemma Lemma_Uniqueness(f: Facts, r1: ReturnSnapshot, r2: ReturnSnapshot)
    requires ValidFacts(f)
    requires ReturnObeys_IRC_213_170(f, r1)
    requires ReturnObeys_IRC_213_170(f, r2)
    ensures r1 == r2
  {}

  // Theorem 5: Monotonicity of both percentage thresholds with respect to AGI.
  lemma Lemma_ThresholdsMonotoneInAgi(agi1: Dollars, agi2: Dollars)
    requires agi1 <= agi2
    ensures Clause_213_a_Floor(agi1) <= Clause_213_a_Floor(agi2)
    ensures Clause_170_b_1_G_i_CashCap(agi1) <= Clause_170_b_1_G_i_CashCap(agi2)
  {
    RoundRatioMonotone(
      MEDICAL_FLOOR_NUM * Clause_213_a_AgiBase(agi1),
      MEDICAL_FLOOR_NUM * Clause_213_a_AgiBase(agi2),
      MEDICAL_FLOOR_DEN
    );
    RoundRatioMonotone(
      CHARITY_CASH_CAP_NUM * Clause_170_b_1_H_ContributionBase(agi1),
      CHARITY_CASH_CAP_NUM * Clause_170_b_1_H_ContributionBase(agi2),
      CHARITY_CASH_CAP_DEN
    );
  }
}
