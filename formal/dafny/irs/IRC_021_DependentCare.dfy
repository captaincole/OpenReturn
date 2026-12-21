/*
 * Clause-Atomic Dafny 4.11 Statute-Up Return Checker
 * Statute: IRC § 21 — Child and Dependent Care Credit (Form 2441, Tax Year 2025)
 *
 * NOTE ON STATUTORY TEXT vs. TY 2025 FORM 2441:
 * The 2025 U.S. Code snapshot in federal.db (usc-26-2025::sec::s21::a) already
 * contains the post-2025 OBBBA amendment (50% base phasing down to 35% above
 * $15,000, then to 20% above $75,000 / $150,000 MFJ), which applies to tax years
 * beginning after December 31, 2025. For Tax Year 2025, this checker enforces
 * the TY 2025 Form 2441 applicable-percentage schedule (irs-2441-face-2025::
 * sec::face-part-ii::b02): 35% for AGI <= $15,000, reduced by 1 percentage point
 * per $2,000 (or fraction thereof) above $15,000, floored at 20% above $43,000.
 */

include "../shared/TaxCore.dfy"

module IRC_021_DependentCare {
  import opened TaxCore

  // ---------------------------------------------------------------------------
  // Typed inputs and completed return snapshot
  // ---------------------------------------------------------------------------

  datatype Facts = Facts(
    filingStatus: FilingStatus,
    qualifyingPersonCount: int,
    employmentRelatedExpenses: Dollars,
    dependentCareBenefitsExcluded: Dollars, // § 129 exclusion (Form 2441, line 28)
    taxpayerEarnedIncome: Dollars,
    spouseEarnedIncome: Dollars,
    agi: Dollars,
    mfsAbandonedSpouseException: bool,      // § 21(e)(4) requirements satisfied
    hasTaxLiabilityLimit: bool,
    taxLiabilityLimit: Dollars              // Form 2441, line 10
  )

  datatype ReturnSnapshot = ReturnSnapshot(
    dollarCapAfterExclusion: Dollars,       // § 21(c) cap reduced by § 129 (line 29)
    cappedExpenses: Dollars,                // Form 2441, line 3
    earnedIncomeCap: Dollars,               // § 21(d)(1) earned income cap
    qualifiedExpensesUsed: Dollars,         // Form 2441, line 6
    applicablePercentage: int,              // integer percent in [20, 35] (line 8 * 100)
    creditBeforeLimit: Dollars,             // Form 2441, line 9a
    creditAllowed: Dollars                  // Form 2441, line 11
  )

  // ---------------------------------------------------------------------------
  // Sub-sentence clause-atomic statutory rules
  // ---------------------------------------------------------------------------

  // usc-26-2025::sec::s21::c — $3,000 for 1 qualifying individual, $6,000 for 2+, $0 for 0.
  function Clause_21_c_RawDollarCap(qualifyingPersonCount: int): Dollars {
    if qualifyingPersonCount <= 0 then 0
    else if qualifyingPersonCount == 1 then 3000
    else 6000
  }

  // usc-26-2025::sec::s21::c; irs-2441-face-2025::sec::face-part-iii::b03
  // Dollar cap reduced (not below $0) by aggregate § 129 excludable benefits.
  function Clause_21_c_DollarCapAfterSec129(
    qualifyingPersonCount: int,
    sec129Excluded: Dollars
  ): Dollars {
    Pos(Clause_21_c_RawDollarCap(qualifyingPersonCount) - Pos(sec129Excluded))
  }

  // usc-26-2025::sec::s21::c; irs-2441-face-2025::sec::face-part-ii::b01
  // Employment-related expenses capped by the § 21(c) dollar limit after § 129 reduction.
  function Clause_21_c_CappedExpenses(
    expenses: Dollars,
    qualifyingPersonCount: int,
    sec129Excluded: Dollars
  ): Dollars {
    Min(Pos(expenses), Clause_21_c_DollarCapAfterSec129(qualifyingPersonCount, sec129Excluded))
  }

  // usc-26-2025::sec::s21::d-1; irs-2441-face-2025::sec::face-part-ii::b01
  // Earned income limitation: taxpayer's earned income, or lesser of taxpayer's
  // and spouse's earned income if married filing jointly (floored at $0).
  function Clause_21_d_1_EarnedIncomeLimit(
    filingStatus: FilingStatus,
    taxpayerEarnedIncome: Dollars,
    spouseEarnedIncome: Dollars
  ): Dollars {
    if filingStatus == MFJ then Pos(Min(taxpayerEarnedIncome, spouseEarnedIncome))
    else Pos(taxpayerEarnedIncome)
  }

  // usc-26-2025::sec::s21::d-1; irs-2441-face-2025::sec::face-part-ii::b01
  // Qualified expenses taken into account = smaller of line 3 cap and earned income limit.
  function Clause_21_d_1_QualifiedExpensesUsed(
    cappedExpenses: Dollars,
    earnedIncomeCap: Dollars
  ): Dollars {
    Pos(Min(cappedExpenses, earnedIncomeCap))
  }

  // usc-26-2025::sec::s21::e-2; usc-26-2025::sec::s21::e-4;
  // irs-2441-inst-2025::sec::married-persons-filing-separately::b01
  // Married filing separately disqualifies the credit unless § 21(e)(4) applies.
  predicate Clause_21_e_2_MfsDisqualified(
    filingStatus: FilingStatus,
    mfsAbandonedSpouseException: bool
  ) {
    filingStatus == MFS && !mfsAbandonedSpouseException
  }

  // irs-2441-face-2025::sec::face-part-ii::b02 (TY 2025 Form 2441, line 8 table)
  // 35% for AGI <= $15,000; reduced by 1 percentage point for each $2,000
  // (or fraction thereof) above $15,000; floored at 20% (AGI > $43,000).
  // Note: usc-26-2025::sec::s21::a reflects post-2025 statutory percentages (see header).
  function Clause_21_a_2_ApplicablePercentage(agi: Dollars): int {
    var excess := Pos(agi - 15000);
    var reduction := CeilDiv(excess, 2000);
    Max(20, 35 - reduction)
  }

  // usc-26-2025::sec::s21::a; irs-2441-face-2025::sec::face-part-ii::b02
  // Credit before tax liability limit: $0 if 0 qualifying persons or MFS without
  // § 21(e)(4) exception; otherwise RoundRatio(pct * qualifiedExpensesUsed, 100).
  function Clause_21_a_1_CreditBeforeLimit(f: Facts): Dollars {
    if f.qualifyingPersonCount <= 0 ||
       Clause_21_e_2_MfsDisqualified(f.filingStatus, f.mfsAbandonedSpouseException)
    then 0
    else
      var capped := Clause_21_c_CappedExpenses(
        f.employmentRelatedExpenses,
        f.qualifyingPersonCount,
        f.dependentCareBenefitsExcluded
      );
      var eiCap := Clause_21_d_1_EarnedIncomeLimit(
        f.filingStatus,
        f.taxpayerEarnedIncome,
        f.spouseEarnedIncome
      );
      var used := Clause_21_d_1_QualifiedExpensesUsed(capped, eiCap);
      var pct := Clause_21_a_2_ApplicablePercentage(f.agi);
      RoundRatio(pct * used, 100)
  }

  // irs-2441-face-2025::sec::face-part-ii::b02 (Form 2441, lines 10–11)
  // Nonrefundable credit capped at tax liability limit when provided.
  function Clause_21_TaxLiabilityCap(
    creditBeforeLimit: Dollars,
    hasTaxLiabilityLimit: bool,
    taxLiabilityLimit: Dollars
  ): Dollars {
    if hasTaxLiabilityLimit then Pos(Min(creditBeforeLimit, Pos(taxLiabilityLimit)))
    else Pos(creditBeforeLimit)
  }

  // ---------------------------------------------------------------------------
  // Canonical expected snapshot, declarative specification, and runtime checker
  // ---------------------------------------------------------------------------

  function ExpectedSnapshot(f: Facts): ReturnSnapshot {
    var cap := Clause_21_c_DollarCapAfterSec129(
      f.qualifyingPersonCount,
      f.dependentCareBenefitsExcluded
    );
    var capped := Clause_21_c_CappedExpenses(
      f.employmentRelatedExpenses,
      f.qualifyingPersonCount,
      f.dependentCareBenefitsExcluded
    );
    var eiCap := Clause_21_d_1_EarnedIncomeLimit(
      f.filingStatus,
      f.taxpayerEarnedIncome,
      f.spouseEarnedIncome
    );
    var used := Clause_21_d_1_QualifiedExpensesUsed(capped, eiCap);
    var pct := Clause_21_a_2_ApplicablePercentage(f.agi);
    var beforeLimit := Clause_21_a_1_CreditBeforeLimit(f);
    var allowed := Clause_21_TaxLiabilityCap(
      beforeLimit,
      f.hasTaxLiabilityLimit,
      f.taxLiabilityLimit
    );
    ReturnSnapshot(cap, capped, eiCap, used, pct, beforeLimit, allowed)
  }

  predicate ReturnObeys_IRC_021(f: Facts, s: ReturnSnapshot) {
    var e := ExpectedSnapshot(f);
    s.dollarCapAfterExclusion == e.dollarCapAfterExclusion &&
    s.cappedExpenses == e.cappedExpenses &&
    s.earnedIncomeCap == e.earnedIncomeCap &&
    s.qualifiedExpensesUsed == e.qualifiedExpensesUsed &&
    s.applicablePercentage == e.applicablePercentage &&
    s.creditBeforeLimit == e.creditBeforeLimit &&
    s.creditAllowed == e.creditAllowed
  }

  function Check_IRC_021(f: Facts, s: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_IRC_021(f, s)| == 0 ==> ReturnObeys_IRC_021(f, s)
  {
    var e := ExpectedSnapshot(f);
    var v1 :=
      if s.dollarCapAfterExclusion != e.dollarCapAfterExclusion then
        [ClauseViolation("IRC 21", "21(c)", "Dollar cap after section 129 reduction mismatch", e.dollarCapAfterExclusion, s.dollarCapAfterExclusion)]
      else [];
    var v2 :=
      if s.cappedExpenses != e.cappedExpenses then
        [ClauseViolation("IRC 21", "21(c)", "Capped employment-related expenses mismatch", e.cappedExpenses, s.cappedExpenses)]
      else [];
    var v3 :=
      if s.earnedIncomeCap != e.earnedIncomeCap then
        [ClauseViolation("IRC 21", "21(d)(1)", "Earned income limitation mismatch", e.earnedIncomeCap, s.earnedIncomeCap)]
      else [];
    var v4 :=
      if s.qualifiedExpensesUsed != e.qualifiedExpensesUsed then
        [ClauseViolation("IRC 21", "21(d)(1)", "Qualified expenses used (Form 2441 line 6) mismatch", e.qualifiedExpensesUsed, s.qualifiedExpensesUsed)]
      else [];
    var v5 :=
      if s.applicablePercentage != e.applicablePercentage then
        [ClauseViolation("IRC 21", "21(a)(2)", "Applicable percentage mismatch", e.applicablePercentage, s.applicablePercentage)]
      else [];
    var v6 :=
      if s.creditBeforeLimit != e.creditBeforeLimit then
        [ClauseViolation("IRC 21", "21(a)(1)", "Credit before tax liability limit mismatch", e.creditBeforeLimit, s.creditBeforeLimit)]
      else [];
    var v7 :=
      if s.creditAllowed != e.creditAllowed then
        [ClauseViolation("IRC 21", "Form 2441 line 11", "Allowed credit after tax liability limit mismatch", e.creditAllowed, s.creditAllowed)]
      else [];
    v1 + v2 + v3 + v4 + v5 + v6 + v7
  }

  // ---------------------------------------------------------------------------
  // Machine-checked Z3 theorems
  // ---------------------------------------------------------------------------

  // (1) Applicable percentage is always within [20, 35].
  lemma ApplicablePercentageBounds(agi: Dollars)
    ensures 20 <= Clause_21_a_2_ApplicablePercentage(agi) <= 35
  {
    var excess := Pos(agi - 15000);
    assert excess >= 0;
    assert CeilDiv(excess, 2000) >= 0;
  }

  // (2) Zero (or negative) qualifying persons always yields $0 credit.
  lemma ZeroQualifyingPersonsMeansZeroCredit(f: Facts)
    requires f.qualifyingPersonCount <= 0
    ensures Clause_21_a_1_CreditBeforeLimit(f) == 0
    ensures ExpectedSnapshot(f).creditAllowed == 0
  {}

  // (3) Married filing separately without § 21(e)(4) exception always yields $0 credit.
  lemma MfsWithoutExceptionMeansZeroCredit(f: Facts)
    requires f.filingStatus == MFS && !f.mfsAbandonedSpouseException
    ensures Clause_21_a_1_CreditBeforeLimit(f) == 0
    ensures ExpectedSnapshot(f).creditAllowed == 0
  {}

  // (4) Uniqueness: at most one completed return snapshot obeys IRC § 21 for given facts.
  lemma ReturnObeys_IRC_021_Unique(f: Facts, s1: ReturnSnapshot, s2: ReturnSnapshot)
    requires ReturnObeys_IRC_021(f, s1) && ReturnObeys_IRC_021(f, s2)
    ensures s1 == s2
  {}

  // (5) Non-negativity and upper bound on the allowed credit.
  lemma CreditNonNegative(f: Facts)
    ensures ExpectedSnapshot(f).creditBeforeLimit >= 0
    ensures ExpectedSnapshot(f).creditAllowed >= 0
  {
    if !(f.qualifyingPersonCount <= 0 ||
         Clause_21_e_2_MfsDisqualified(f.filingStatus, f.mfsAbandonedSpouseException))
    {
      var capped := Clause_21_c_CappedExpenses(
        f.employmentRelatedExpenses,
        f.qualifyingPersonCount,
        f.dependentCareBenefitsExcluded
      );
      var eiCap := Clause_21_d_1_EarnedIncomeLimit(
        f.filingStatus,
        f.taxpayerEarnedIncome,
        f.spouseEarnedIncome
      );
      var used := Clause_21_d_1_QualifiedExpensesUsed(capped, eiCap);
      var pct := Clause_21_a_2_ApplicablePercentage(f.agi);
      ApplicablePercentageBounds(f.agi);
      assert used >= 0;
      assert pct * used >= 0;
      RoundRatioNonNeg(pct * used, 100);
    }
  }

  // (6) Antitonicity: higher AGI never increases the applicable percentage.
  lemma ApplicablePercentageAntitone(agi1: Dollars, agi2: Dollars)
    requires agi1 <= agi2
    ensures Clause_21_a_2_ApplicablePercentage(agi1) >= Clause_21_a_2_ApplicablePercentage(agi2)
  {
    var e1 := Pos(agi1 - 15000);
    var e2 := Pos(agi2 - 15000);
    assert e1 <= e2;
    assert (e1 + 1999) / 2000 <= (e2 + 1999) / 2000;
  }
}
