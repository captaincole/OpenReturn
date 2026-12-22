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
include "IrsSourceIds.dfy"

module IRC_213_170_MedicalCharity {
  import opened TaxCore
  import IrsSourceIds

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

  // Only real Schedule A printed lines:
  // - Line 3 (`medicalFloorLine3`): 7.5% of AGI (blank/0 permitted when line 1 medicalExpenses == 0)
  // - Line 4 (`medicalDeductibleLine4`): deductible medical expenses exceeding line 3
  // - Line 14 (`charityDeductibleLine14`): total deductible cash charity (when no noncash/carryover)
  // Unprinted internal 60% charity cap and 5-year carryforward are checked internally, never copied from Dafny.
  datatype ReturnSnapshot = ReturnSnapshot(
    medicalFloorLine3: Dollars,       // Schedule A line 3
    medicalDeductibleLine4: Dollars,  // Schedule A line 4
    charityDeductibleLine14: Dollars  // Schedule A line 14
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

  // Combined expected Schedule A medical & cash charity return snapshot (printed lines only).
  function ComputeExpected(f: Facts): ReturnSnapshot
    requires ValidFacts(f)
  {
    ReturnSnapshot(
      medicalFloorLine3 := if f.medicalExpenses == 0 then 0 else Clause_213_a_Floor(f.agi),
      medicalDeductibleLine4 := Clause_213_a_Deductible(f),
      charityDeductibleLine14 := Clause_170_b_1_G_i_Deductible(f)
    )
  }

  // ---------------------------------------------------------------------------
  // Declarative compliance predicate
  // ---------------------------------------------------------------------------

  predicate ReturnObeys_IRC_213_170(f: Facts, r: ReturnSnapshot)
    requires ValidFacts(f)
  {
    && (if f.medicalExpenses > 0
        then r.medicalFloorLine3 == Clause_213_a_Floor(f.agi)
        else r.medicalFloorLine3 == 0 || r.medicalFloorLine3 == Clause_213_a_Floor(f.agi))
    && r.medicalDeductibleLine4 == Clause_213_a_Deductible(f)
    && r.charityDeductibleLine14 == Clause_170_b_1_G_i_Deductible(f)
    && Pos(f.cashCharity - r.charityDeductibleLine14) == Clause_170_b_1_G_ii_Carryforward(f)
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
    var expFloor := Clause_213_a_Floor(f.agi);
    var expMedDed := Clause_213_a_Deductible(f);
    var expCharDed := Clause_170_b_1_G_i_Deductible(f);
    var expCharCf := Clause_170_b_1_G_ii_Carryforward(f);
    var vFloor :=
      if f.medicalExpenses > 0 then
        CheckField(
          "IRC 213(a)",
          "Clause_213_a_Floor",
          "Schedule A line 3 must equal RoundRatio(75 * Pos(AGI), 1000) when line 1 > 0",
          expFloor,
          r.medicalFloorLine3
        )
      else if r.medicalFloorLine3 == 0 || r.medicalFloorLine3 == expFloor then
        []
      else
        [ClauseViolation(
          "IRC 213(a)",
          "Clause_213_a_Floor",
          "Schedule A line 3 must be 0 (blank) or RoundRatio(75 * Pos(AGI), 1000) when line 1 == 0",
          0,
          r.medicalFloorLine3
        )];
    vFloor
    + CheckField(
      "IRC 213(a)",
      "Clause_213_a_Deductible",
      "Schedule A line 4 must equal Pos(medicalExpenses - medicalFloor)",
      expMedDed,
      r.medicalDeductibleLine4
    )
    + CheckField(
      "IRC 170(b)(1)(G)(i)",
      "Clause_170_b_1_G_i_Deductible",
      "Schedule A line 14 cash charity deduction must equal Min(cashCharity, 60% AGI cap)",
      expCharDed,
      r.charityDeductibleLine14
    )
    + CheckField(
      "IRC 170(b)(1)(G)(ii)",
      "Clause_170_b_1_G_ii_Carryforward",
      "Implied excess cash charity carryforward must equal Pos(cashCharity - charityDeductible)",
      expCharCf,
      Pos(f.cashCharity - r.charityDeductibleLine14)
    )
  }

  // ---------------------------------------------------------------------------
  // Statutory subdivision coverage & citation manifest
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<TaxCore.ClauseCitation> {
    [
      TaxCore.ClauseCitation("Clause_213_a_AgiBase", [
        IrsSourceIds.USC_s213__a,
        IrsSourceIds.CORPUS_irs_1040sa_face_2025__face_page_1__b01
      ]),
      TaxCore.ClauseCitation("Clause_213_a_Floor", [
        IrsSourceIds.USC_s213__a,
        IrsSourceIds.CORPUS_irs_1040sa_face_2025__face_page_1__b01,
        IrsSourceIds.CORPUS_irs_1040sa_inst_2025__specific_instructions__b01
      ]),
      TaxCore.ClauseCitation("Clause_213_a_Deductible", [
        IrsSourceIds.USC_s213__a,
        IrsSourceIds.CORPUS_irs_1040sa_face_2025__face_page_1__b01
      ]),
      TaxCore.ClauseCitation("Clause_170_b_1_H_ContributionBase", [
        IrsSourceIds.USC_s170__b_1_H
      ]),
      TaxCore.ClauseCitation("Clause_170_b_1_G_i_CashCap", [
        IrsSourceIds.USC_s170__b_1_G_i
      ]),
      TaxCore.ClauseCitation("Clause_170_b_1_G_i_Deductible", [
        IrsSourceIds.USC_s170__a_1,
        IrsSourceIds.USC_s170__b_1_G_i
      ]),
      TaxCore.ClauseCitation("Clause_170_b_1_G_ii_Carryforward", [
        IrsSourceIds.USC_s170__b_1_G_ii
      ])
    ]
  }

  function OutOfScopeSubdivisions(): seq<TaxCore.OutOfScopeBlock> {
    [
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s213__b, "Prescription drug and insulin qualification is an upstream medical expense eligibility fact."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s213__c, "Decedent medical expenses paid out of an estate within 1 year of death are outside standard return scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s213__d, "Introductory heading for § 213(d) definitions; individual definitional rules are scoped out below."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s213__d_1, "Substantive definition of qualified medical care is determined upstream before Schedule A line 1."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s213__d_2, "Medical lodging away from home ($50/night limit) is an upstream Schedule A line 1 eligibility rule."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s213__d_3, "Definition of prescribed drug is an upstream medical expense qualification rule."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s213__d_4, "Definition of physician under Social Security Act § 1861(r) is an upstream qualification rule."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s213__d_5, "Special rule treating child of divorced parents as dependent of both parents is an upstream line 1 fact."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s213__d_6, "Allocation of multi-benefit insurance contract premiums is an upstream line 1 determination."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s213__d_7, "Prepaid insurance premiums for coverage after age 65 are an upstream line 1 determination."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s213__d_8, "Marital status determination timing rule is an upstream filing-status / dependent-medical determination."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s213__d_9, "Exclusion for elective cosmetic surgery is an upstream medical expense qualification rule."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s213__d_10_A, "Age-based eligible long-term care insurance premium caps are upstream Schedule A line 1 inputs."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s213__d_10_B, "Annual inflation indexing of eligible long-term care insurance premium caps is upstream of line 1."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s213__d_11, "Disallowance of long-term care payments to unlicensed relatives is an upstream line 1 rule."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s213__e, "Coordination excluding expenses claimed under the § 21 dependent care credit is enforced upstream.")
    ]
  }

  function Coverage(): TaxCore.ModuleCoverage {
    TaxCore.ModuleCoverage(
      moduleName := "IRC_213_170_MedicalCharity",
      coveredSections := [IrsSourceIds.SEC_USC_s213],
      clauseCitations := ClauseCitations(),
      outOfScope := OutOfScopeSubdivisions()
    )
  }

  // ---------------------------------------------------------------------------
  // Machine-checked Z3 theorems
  // ---------------------------------------------------------------------------

  // The two halves of Theorem 1. Proved as one, the solver can run out of time.
  lemma Lemma_NegativeAgiMedical(f: Facts)
    requires ValidFacts(f) && f.agi <= 0
    ensures Clause_213_a_Floor(f.agi) == 0
    ensures Clause_213_a_Deductible(f) == f.medicalExpenses
  {}

  lemma Lemma_NegativeAgiCharity(f: Facts)
    requires ValidFacts(f) && f.agi <= 0
    ensures Clause_170_b_1_G_i_CashCap(f.agi) == 0
    ensures Clause_170_b_1_G_i_Deductible(f) == 0
    ensures Clause_170_b_1_G_ii_Carryforward(f) == f.cashCharity
  {}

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
    Lemma_NegativeAgiMedical(f);
    Lemma_NegativeAgiCharity(f);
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

  // Theorem 4: Uniqueness (no loophole) — deductible medical and cash charity lines are uniquely determined
  // (and line 3 is uniquely determined whenever medicalExpenses > 0).
  lemma Lemma_Uniqueness(f: Facts, r1: ReturnSnapshot, r2: ReturnSnapshot)
    requires ValidFacts(f)
    requires ReturnObeys_IRC_213_170(f, r1)
    requires ReturnObeys_IRC_213_170(f, r2)
    ensures r1.medicalDeductibleLine4 == r2.medicalDeductibleLine4
    ensures r1.charityDeductibleLine14 == r2.charityDeductibleLine14
    ensures f.medicalExpenses > 0 ==> r1 == r2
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
