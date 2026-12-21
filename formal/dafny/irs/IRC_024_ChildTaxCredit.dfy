/*
 * Clause-Atomic Dafny 4.11 Statute-Up Return Checker
 * IRC § 24 — Child Tax Credit, Credit for Other Dependents & Additional CTC
 * Tax Year 2025 (including OBBBA amendments and Schedule 8812 face figures)
 *
 * Blind translation from official statutory packet:
 *   formal/dafny/packets/IRC_024_ChildTaxCredit.md
 */

include "../shared/TaxCore.dfy"

module IRC_024_ChildTaxCredit {
  import opened TaxCore

  // ---------------------------------------------------------------------------
  // 2025 Statutory & IRS Form Constants
  // ---------------------------------------------------------------------------

  // `usc-26-2025::sec::s24::h-2`; `irs-1040s8-face-2025::sec::face-part-i::b01`
  const CTC_PER_CHILD_2025: Dollars := 2200

  // `usc-26-2025::sec::s24::h-4`; `irs-1040s8-face-2025::sec::face-part-i::b01`
  const ODC_PER_DEPENDENT_2025: Dollars := 500

  // `irs-1040s8-face-2025::sec::face-part-i::b03`; `irs-1040s8-inst-2025::sec::what-s-new::b02`
  // (Inflation-adjusted for TY 2025 from $1,400 in `usc-26-2025::sec::s24::h-5` via `s24::i`.)
  const ACTC_MAX_PER_CHILD_2025: Dollars := 1700

  // `usc-26-2025::sec::s24::h-3`; `irs-1040s8-face-2025::sec::face-part-i::b01`
  const PHASEOUT_THRESHOLD_MFJ_2025: Dollars := 400000
  const PHASEOUT_THRESHOLD_OTHER_2025: Dollars := 200000

  // `usc-26-2025::sec::s24::b`; `irs-1040s8-face-2025::sec::face-part-i::b01`
  const PHASEOUT_UNIT_DOLLARS: Dollars := 1000
  const PHASEOUT_RATE_PER_UNIT: Dollars := 50

  // `usc-26-2025::sec::s24::h-6`; `irs-1040s8-face-2025::sec::face-part-i::b03`
  const ACTC_EARNED_INCOME_THRESHOLD_2025: Dollars := 2500

  // `usc-26-2025::sec::s24::d-1-B`; `irs-1040s8-face-2025::sec::face-part-i::b03`
  const ACTC_EARNED_INCOME_NUM: int := 15
  const ACTC_EARNED_INCOME_DEN: int := 100

  // `usc-26-2025::sec::s24::d-1-B`
  const ACTC_SS_ALT_MIN_CHILDREN: int := 3

  // ---------------------------------------------------------------------------
  // Typed Input Facts & Completed Return Snapshot
  // ---------------------------------------------------------------------------

  datatype Facts = Facts(
    filingStatus: FilingStatus,
    agi: Dollars,                   // Form 1040 line 11a
    excludedSec911: Dollars,        // Form 2555 foreign earned income/housing exclusion
    excludedSec931: Dollars,        // Form 4563 American Samoa exclusion
    excludedSec933: Dollars,        // Puerto Rico excluded income
    qualifyingChildren: int,        // Under age 17 with required SSN (§ 24(c), (h)(7))
    otherDependents: int,           // Other dependents incl. children lacking SSN (§ 24(h)(4))
    taxLiabilityLimit: Dollars,     // § 26(a) tax liability limit (Schedule 8812 line 12)
    earnedIncome: Dollars,          // Earned income incl. § 112 combat pay election (§ 24(d)(1)(B))
    socialSecurityTaxes: Dollars,   // § 24(d)(2) social security taxes
    earnedIncomeCredit: Dollars,    // § 32 earned income credit
    electsSec911: bool,             // True if filing Form 2555 / electing § 911 exclusion
    bonaFidePRResident: bool,       // Bona fide resident of Puerto Rico (§ 24(k)(2)(B))
    hasValidTaxpayerSSN: bool,      // Taxpayer (or 1 spouse if MFJ) TIN/SSN valid before due date
    isFullTaxYearOrDeath: bool,     // 12-month taxable year or closed by death (§ 24(f))
    inDisallowancePeriod: bool,     // Prior fraud (10y) or reckless (2y) disallowance (§ 24(g)(1))
    mirrorCodeEligible: bool        // Credit allowable in mirror-code possession (§ 24(k)(1)(B))
  )

  predicate ValidFacts(f: Facts) {
    && f.qualifyingChildren >= 0
    && f.otherDependents >= 0
    && f.excludedSec911 >= 0
    && f.excludedSec931 >= 0
    && f.excludedSec933 >= 0
    && f.taxLiabilityLimit >= 0
    && f.earnedIncome >= 0
    && f.socialSecurityTaxes >= 0
    && f.earnedIncomeCredit >= 0
  }

  datatype ReturnSnapshot = ReturnSnapshot(
    magi: Dollars,
    initialChildCredit: Dollars,
    initialOtherDependentCredit: Dollars,
    initialTotalCredit: Dollars,
    phaseoutThreshold: Dollars,
    phaseoutReduction: Dollars,
    creditAfterPhaseout: Dollars,
    nonrefundableCredit: Dollars,
    additionalChildTaxCredit: Dollars
  )

  // ---------------------------------------------------------------------------
  // Clause-Atomic Statutory Functions
  // ---------------------------------------------------------------------------

  // `usc-26-2025::sec::s24::e`, `s24::f`, `s24::g`, `s24::h-7`, `s24::k-1-B`
  // General taxpayer eligibility for any credit under § 24.
  function Clause_24_Eligibility(f: Facts): bool {
    f.hasValidTaxpayerSSN
      && f.isFullTaxYearOrDeath
      && !f.inDisallowancePeriod
      && !f.mirrorCodeEligible
  }

  // `usc-26-2025::sec::s24::b`; `irs-1040s8-face-2025::sec::face-part-i::b01` (lines 1–3)
  // Modified AGI = AGI + excluded income under §§ 911, 931, and 933.
  function Clause_24_b_1_MAGI(f: Facts): Dollars {
    f.agi + Pos(f.excludedSec911) + Pos(f.excludedSec931) + Pos(f.excludedSec933)
  }

  // `usc-26-2025::sec::s24::a`, `s24::h-2`; `irs-1040s8-face-2025::sec::face-part-i::b01` (line 5)
  // Initial CTC = $2,200 × qualifying children under age 17 with required SSN.
  function Clause_24_h_2_ChildCredit(f: Facts): Dollars {
    if Clause_24_Eligibility(f)
    then Pos(f.qualifyingChildren) * CTC_PER_CHILD_2025
    else 0
  }

  // `usc-26-2025::sec::s24::h-4`; `irs-1040s8-face-2025::sec::face-part-i::b01` (line 7)
  // Initial ODC = $500 × other dependents (including children lacking required SSN).
  function Clause_24_h_4_OtherDependentCredit(f: Facts): Dollars {
    if Clause_24_Eligibility(f)
    then Pos(f.otherDependents) * ODC_PER_DEPENDENT_2025
    else 0
  }

  // `usc-26-2025::sec::s24::h-4`; `irs-1040s8-face-2025::sec::face-part-i::b01` (line 8)
  function Clause_24_InitialTotalCredit(f: Facts): Dollars {
    Clause_24_h_2_ChildCredit(f) + Clause_24_h_4_OtherDependentCredit(f)
  }

  // `usc-26-2025::sec::s24::b`, `s24::h-3`; `irs-1040s8-face-2025::sec::face-part-i::b01` (line 9)
  // Threshold amount: $400,000 for MFJ, $200,000 for all other filing statuses.
  function Clause_24_h_3_PhaseoutThreshold(f: Facts): Dollars {
    if f.filingStatus == MFJ
    then PHASEOUT_THRESHOLD_MFJ_2025
    else PHASEOUT_THRESHOLD_OTHER_2025
  }

  // `usc-26-2025::sec::s24::b`; `irs-1040s8-face-2025::sec::face-part-i::b01` (line 10)
  function Clause_24_b_1_PhaseoutExcess(f: Facts): Dollars {
    Pos(Clause_24_b_1_MAGI(f) - Clause_24_h_3_PhaseoutThreshold(f))
  }

  // `usc-26-2025::sec::s24::b`; `irs-1040s8-face-2025::sec::face-part-i::b01` (lines 10–11)
  // Reduction = $50 for each $1,000 (or fraction thereof) of MAGI over threshold.
  function Clause_24_b_1_PhaseoutReduction(f: Facts): Dollars {
    CeilDiv(Clause_24_b_1_PhaseoutExcess(f), PHASEOUT_UNIT_DOLLARS) * PHASEOUT_RATE_PER_UNIT
  }

  // `usc-26-2025::sec::s24::b`; `irs-1040s8-face-2025::sec::face-part-i::b01` (line 12)
  // Credit after AGI phaseout, floored at $0.
  function Clause_24_b_1_CreditAfterPhaseout(f: Facts): Dollars {
    Pos(Clause_24_InitialTotalCredit(f) - Clause_24_b_1_PhaseoutReduction(f))
  }

  // `usc-26-2025::sec::s24::d-1-A`; `irs-1040s8-inst-2025::sec::limits-on-the-ctc-and-odc::b01`
  // Nonrefundable CTC/ODC limited to § 26(a) tax liability limit.
  function Clause_24_d_1_A_NonrefundableCredit(f: Facts): Dollars {
    Min(Clause_24_b_1_CreditAfterPhaseout(f), Pos(f.taxLiabilityLimit))
  }

  // `usc-26-2025::sec::s24::d-3`; `irs-1040s8-face-2025::sec::face-part-i::b03`
  // Taxpayers electing § 911 exclusion (Form 2555) cannot claim ACTC.
  function Clause_24_d_3_ActcDisqualified(f: Facts): bool {
    f.electsSec911 || f.excludedSec911 > 0
  }

  // `usc-26-2025::sec::s24::h-5`, `s24::i`; `irs-1040s8-face-2025::sec::face-part-i::b03` (line 16b)
  // Maximum refundable ACTC = $1,700 × qualifying children (ODC excluded).
  function Clause_24_h_5_ActcMaxPerChildCap(f: Facts): Dollars {
    if Clause_24_Eligibility(f)
    then Pos(f.qualifyingChildren) * ACTC_MAX_PER_CHILD_2025
    else 0
  }

  // `usc-26-2025::sec::s24::d-1-A`; `irs-1040s8-face-2025::sec::face-part-i::b03` (line 16a)
  // Unused credit after nonrefundable CTC/ODC.
  function Clause_24_d_1_A_RemainingCredit(f: Facts): Dollars {
    Pos(Clause_24_b_1_CreditAfterPhaseout(f) - Clause_24_d_1_A_NonrefundableCredit(f))
  }

  // `usc-26-2025::sec::s24::d-1-A`, `s24::h-5`; `irs-1040s8-face-2025::sec::face-part-i::b03` (line 17)
  function Clause_24_d_1_A_TentativeActc(f: Facts): Dollars {
    Min(Clause_24_d_1_A_RemainingCredit(f), Clause_24_h_5_ActcMaxPerChildCap(f))
  }

  // `usc-26-2025::sec::s24::d-1-B`, `s24::h-6`; `irs-1040s8-face-2025::sec::face-part-i::b03` (line 19)
  // Earned income in excess of $2,500.
  function Clause_24_h_6_ActcEarnedIncomeExcess(f: Facts): Dollars {
    Pos(Pos(f.earnedIncome) - ACTC_EARNED_INCOME_THRESHOLD_2025)
  }

  // `usc-26-2025::sec::s24::d-1-B`; `irs-1040s8-face-2025::sec::face-part-i::b03` (line 20)
  // 15% of earned income over $2,500, rounded half-up to whole dollars.
  function Clause_24_d_1_B_i_EarnedIncomeFormula(f: Facts): Dollars {
    RoundRatio(
      ACTC_EARNED_INCOME_NUM * Clause_24_h_6_ActcEarnedIncomeExcess(f),
      ACTC_EARNED_INCOME_DEN
    )
  }

  // `usc-26-2025::sec::s24::d-1-B`, `s24::k-2`; `irs-1040s8-face-2025::sec::face-part-i::b03`
  // Alternative SS-tax method applies to 3+ qualifying children or bona fide PR residents.
  function Clause_24_d_1_B_ii_EligibleForSSTaxAlt(f: Facts): bool {
    Pos(f.qualifyingChildren) >= ACTC_SS_ALT_MIN_CHILDREN || f.bonaFidePRResident
  }

  // `usc-26-2025::sec::s24::d-1-B`, `s24::d-2`, `s24::k-2`
  // Excess of social security taxes over § 32 earned income credit (when eligible).
  function Clause_24_d_1_B_ii_SSTaxFormula(f: Facts): Dollars {
    if Clause_24_d_1_B_ii_EligibleForSSTaxAlt(f)
    then Pos(Pos(f.socialSecurityTaxes) - Pos(f.earnedIncomeCredit))
    else 0
  }

  // `usc-26-2025::sec::s24::d-1-B`
  function Clause_24_d_1_B_ActcFormulaCap(f: Facts): Dollars {
    Max(
      Clause_24_d_1_B_i_EarnedIncomeFormula(f),
      Clause_24_d_1_B_ii_SSTaxFormula(f)
    )
  }

  // `usc-26-2025::sec::s24::d-1`, `s24::d-3`, `s24::h-5`; `irs-1040s8-face-2025::sec::face-part-i::b03`
  // Final Additional Child Tax Credit (refundable portion).
  function Clause_24_d_1_ACTC(f: Facts): Dollars {
    if !Clause_24_Eligibility(f) || Clause_24_d_3_ActcDisqualified(f)
    then 0
    else Min(Clause_24_d_1_A_TentativeActc(f), Clause_24_d_1_B_ActcFormulaCap(f))
  }

  // ---------------------------------------------------------------------------
  // Declarative Compliance Specification & Runtime Checker
  // ---------------------------------------------------------------------------

  predicate ReturnObeys_IRC_024(f: Facts, r: ReturnSnapshot) {
    && r.magi == Clause_24_b_1_MAGI(f)
    && r.initialChildCredit == Clause_24_h_2_ChildCredit(f)
    && r.initialOtherDependentCredit == Clause_24_h_4_OtherDependentCredit(f)
    && r.initialTotalCredit == Clause_24_InitialTotalCredit(f)
    && r.phaseoutThreshold == Clause_24_h_3_PhaseoutThreshold(f)
    && r.phaseoutReduction == Clause_24_b_1_PhaseoutReduction(f)
    && r.creditAfterPhaseout == Clause_24_b_1_CreditAfterPhaseout(f)
    && r.nonrefundableCredit == Clause_24_d_1_A_NonrefundableCredit(f)
    && r.additionalChildTaxCredit == Clause_24_d_1_ACTC(f)
  }

  function CheckField(
    clause: string,
    reason: string,
    expected: Dollars,
    actual: Dollars
  ): seq<ClauseViolation> {
    if expected == actual then []
    else [ClauseViolation("IRC_024", clause, reason, expected, actual)]
  }

  function Check_IRC_024(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_IRC_024(f, r)| == 0 ==> ReturnObeys_IRC_024(f, r)
  {
    CheckField("24(b)(1)", "MAGI mismatch", Clause_24_b_1_MAGI(f), r.magi)
    + CheckField("24(h)(2)", "Initial CTC mismatch", Clause_24_h_2_ChildCredit(f), r.initialChildCredit)
    + CheckField("24(h)(4)", "Initial ODC mismatch", Clause_24_h_4_OtherDependentCredit(f), r.initialOtherDependentCredit)
    + CheckField("24(h)(4)/total", "Initial total credit mismatch", Clause_24_InitialTotalCredit(f), r.initialTotalCredit)
    + CheckField("24(h)(3)", "Phaseout threshold mismatch", Clause_24_h_3_PhaseoutThreshold(f), r.phaseoutThreshold)
    + CheckField("24(b)(1)/red", "Phaseout reduction mismatch", Clause_24_b_1_PhaseoutReduction(f), r.phaseoutReduction)
    + CheckField("24(b)(1)/after", "Credit after phaseout mismatch", Clause_24_b_1_CreditAfterPhaseout(f), r.creditAfterPhaseout)
    + CheckField("24(d)(1)(A)", "Nonrefundable CTC/ODC mismatch", Clause_24_d_1_A_NonrefundableCredit(f), r.nonrefundableCredit)
    + CheckField("24(d)(1)", "Additional CTC mismatch", Clause_24_d_1_ACTC(f), r.additionalChildTaxCredit)
  }

  // ---------------------------------------------------------------------------
  // Machine-Checked Z3 Theorems
  // ---------------------------------------------------------------------------

  // Helper: non-negativity of formula cap.
  lemma Lemma_FormulaCapNonNeg(f: Facts)
    ensures Clause_24_d_1_B_ActcFormulaCap(f) >= 0
  {
    RoundRatioNonNeg(
      ACTC_EARNED_INCOME_NUM * Clause_24_h_6_ActcEarnedIncomeExcess(f),
      ACTC_EARNED_INCOME_DEN
    );
  }

  // Theorem 1: Nonrefundable CTC/ODC + ACTC never exceeds initial credit before phaseout.
  lemma Theorem_TotalCreditBoundedByInitial(f: Facts)
    ensures
      Clause_24_d_1_A_NonrefundableCredit(f) + Clause_24_d_1_ACTC(f)
        <= Clause_24_InitialTotalCredit(f)
  {
    Lemma_FormulaCapNonNeg(f);
    assert Clause_24_b_1_PhaseoutReduction(f) >= 0;
    assert Clause_24_b_1_CreditAfterPhaseout(f) <= Clause_24_InitialTotalCredit(f);
    assert Clause_24_d_1_A_NonrefundableCredit(f) <= Clause_24_b_1_CreditAfterPhaseout(f);
    assert Clause_24_d_1_ACTC(f) <= Clause_24_d_1_A_RemainingCredit(f);
  }

  // Theorem 2: Zero qualifying children and zero other dependents yields $0 credit.
  lemma Theorem_ZeroDependentsZeroCredit(f: Facts)
    requires f.qualifyingChildren == 0 && f.otherDependents == 0
    ensures Clause_24_InitialTotalCredit(f) == 0
    ensures Clause_24_b_1_CreditAfterPhaseout(f) == 0
    ensures Clause_24_d_1_A_NonrefundableCredit(f) == 0
    ensures Clause_24_d_1_ACTC(f) == 0
  {
    Lemma_FormulaCapNonNeg(f);
  }

  // Theorem 3: ACTC is always non-negative and at most $1,700 per qualifying child.
  lemma Theorem_ActcBounds(f: Facts)
    requires ValidFacts(f)
    ensures 0 <= Clause_24_d_1_ACTC(f)
    ensures Clause_24_d_1_ACTC(f) <= ACTC_MAX_PER_CHILD_2025 * f.qualifyingChildren
  {
    Lemma_FormulaCapNonNeg(f);
  }

  // Theorem 4: Uniqueness — any two compliant return snapshots for the same facts are identical.
  lemma Theorem_Uniqueness(f: Facts, r1: ReturnSnapshot, r2: ReturnSnapshot)
    requires ReturnObeys_IRC_024(f, r1)
    requires ReturnObeys_IRC_024(f, r2)
    ensures r1 == r2
  {}
}
