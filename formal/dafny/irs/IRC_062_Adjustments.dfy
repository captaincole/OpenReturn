/*
 * Clause-Atomic Statute-Up Return Checker: IRC § 62(a)(2)(D), § 219, § 221
 * Schedule 1 Adjustments to Income (Educator Expenses, Traditional IRA,
 * Student Loan Interest) — Tax Year 2025.
 *
 * Blind translation from packet:
 *   formal/dafny/packets/IRC_062_Adjustments.md
 *
 * NOTE ON PACKET TRUNCATION / MISSING 2025 COLA BLOCKS:
 * Part 1 contains verbatim IRC § 62(a)(2)(D) (base $250), § 219 (base $5,000
 * + $1,000 catch-up; base phaseout thresholds $80,000/$50,000/$150,000/$0),
 * and § 221 (base phaseout thresholds $50,000/$100,000). Part 2 of the packet
 * was truncated before Schedule 1 Line 11, the IRA Deduction Worksheet, and the
 * Student Loan Interest Deduction Worksheet. The 2025 inflation-adjusted
 * constants below are flagged explicitly as Tax Year 2025 COLA constants.
 */

include "../shared/TaxCore.dfy"

module IRC_062_Adjustments {
  import opened TaxCore

  // ===========================================================================
  // Tax Year 2025 Statutory & Inflation-Adjusted Constants
  // ===========================================================================

  // § 62(a)(2)(D) Educator Expenses — packet base is $250; 2025 COLA is $300.
  const EDUCATOR_CAP_2025: Dollars := 300

  // § 219(b)(5)(A)-(C) Traditional IRA Deductible Amount — 2025 COLA.
  const IRA_BASE_LIMIT_2025: Dollars := 7000
  const IRA_CATCHUP_AGE50_2025: Dollars := 1000

  // § 219(g)(2)(B)-(C) Phaseout floor and rounding increment.
  const IRA_PHASEOUT_MIN_FLOOR: Dollars := 200
  const IRA_REDUCTION_ROUND_MULT: Dollars := 10

  // § 219(g)(3)(B), (g)(7), (g)(8) Active Participant Phaseout Thresholds (2025 COLA).
  const IRA_SINGLE_LOWER_2025: Dollars := 79000
  const IRA_SINGLE_WIDTH_2025: Dollars := 10000
  const IRA_MFJ_COVERED_LOWER_2025: Dollars := 126000
  const IRA_MFJ_COVERED_WIDTH_2025: Dollars := 20000
  const IRA_MFJ_SPOUSE_ONLY_LOWER_2025: Dollars := 236000
  const IRA_MFJ_SPOUSE_ONLY_WIDTH_2025: Dollars := 10000
  const IRA_MFS_TOGETHER_LOWER_2025: Dollars := 0
  const IRA_MFS_TOGETHER_WIDTH_2025: Dollars := 10000

  // § 221(b)(1) Student Loan Interest Maximum Deduction.
  const STUDENT_LOAN_CAP: Dollars := 2500

  // § 221(b)(2)(B), (f) Phaseout Thresholds (2025 COLA).
  const SL_SINGLE_LOWER_2025: Dollars := 85000
  const SL_SINGLE_WIDTH_2025: Dollars := 15000
  const SL_MFJ_LOWER_2025: Dollars := 170000
  const SL_MFJ_WIDTH_2025: Dollars := 30000

  // ===========================================================================
  // Input Facts and Return Snapshot
  // ===========================================================================

  datatype Facts = Facts(
    filingStatus: FilingStatus,
    livedApartAllYear: bool,

    // § 62(a)(2)(D) Educator Expenses
    taxpayerIsEligibleEducator: bool,
    taxpayerEducatorExpenses: Dollars,
    spouseIsEligibleEducator: bool,
    spouseEducatorExpenses: Dollars,

    // § 219 Traditional IRA (Taxpayer & Spouse)
    taxpayerAge50OrOlder: bool,
    taxpayerActiveParticipant: bool,
    taxpayerCompensation: Dollars,
    taxpayerTraditionalIraContrib: Dollars,
    taxpayerNondeductibleIraContrib: Dollars,
    taxpayerRothIraContrib: Dollars,
    taxpayerIraMagi: Dollars,

    spouseAge50OrOlder: bool,
    spouseActiveParticipant: bool,
    spouseCompensation: Dollars,
    spouseTraditionalIraContrib: Dollars,
    spouseNondeductibleIraContrib: Dollars,
    spouseRothIraContrib: Dollars,

    // § 221 Student Loan Interest
    claimableAsDependent: bool,
    qualifiedStudentLoanInterestPaid: Dollars,
    studentLoanMagi: Dollars
  )

  datatype ReturnSnapshot = ReturnSnapshot(
    educatorTaxpayerDeduction: Dollars,
    educatorSpouseDeduction: Dollars,
    educatorTotalDeduction: Dollars,
    iraTaxpayerDeduction: Dollars,
    iraSpouseDeduction: Dollars,
    iraTotalDeduction: Dollars,
    studentLoanDeduction: Dollars,
    totalAdjustments: Dollars
  )

  // ===========================================================================
  // Section 1: Educator Expenses — IRC § 62(a)(2)(D)
  // ===========================================================================

  // block_id: usc-26-2025::sec::s62::a-2-D
  // Per-educator deduction capped at $300 (2025 COLA; base statute $250).
  function Clause_62_a_2_D_PerEducator(isEligible: bool, expenses: Dollars): Dollars {
    if !isEligible then 0
    else Min(Pos(expenses), EDUCATOR_CAP_2025)
  }

  // block_id: usc-26-2025::sec::s62::a-2-D
  function Clause_62_a_2_D_Taxpayer(f: Facts): Dollars {
    Clause_62_a_2_D_PerEducator(f.taxpayerIsEligibleEducator, f.taxpayerEducatorExpenses)
  }

  // block_id: usc-26-2025::sec::s62::a-2-D
  // Only MFJ returns may include a spouse's educator expenses.
  function Clause_62_a_2_D_Spouse(f: Facts): Dollars {
    if f.filingStatus != MFJ then 0
    else Clause_62_a_2_D_PerEducator(f.spouseIsEligibleEducator, f.spouseEducatorExpenses)
  }

  // block_id: usc-26-2025::sec::s62::a-2-D
  function Clause_62_a_2_D_Total(f: Facts): Dollars {
    Clause_62_a_2_D_Taxpayer(f) + Clause_62_a_2_D_Spouse(f)
  }

  // ===========================================================================
  // Section 2: Traditional IRA Deduction — IRC § 219
  // ===========================================================================

  // block_id: usc-26-2025::sec::s219::b-5-A, usc-26-2025::sec::s219::b-5-B
  function Clause_219_b_5_DeductibleAmount(age50OrOlder: bool): Dollars {
    if age50OrOlder then IRA_BASE_LIMIT_2025 + IRA_CATCHUP_AGE50_2025
    else IRA_BASE_LIMIT_2025
  }

  // block_id: usc-26-2025::sec::s219::g-1, usc-26-2025::sec::s219::g-4, usc-26-2025::sec::s219::g-7
  // Returns (lower, width) of phaseout range, or (0, 0) if no phaseout applies.
  function Clause_219_g_PhaseoutRange(
    status: FilingStatus,
    livedApartAllYear: bool,
    selfActive: bool,
    spouseActive: bool
  ): (Dollars, Dollars) {
    match status
      case MFJ =>
        if selfActive then
          (IRA_MFJ_COVERED_LOWER_2025, IRA_MFJ_COVERED_WIDTH_2025)
        else if spouseActive then
          (IRA_MFJ_SPOUSE_ONLY_LOWER_2025, IRA_MFJ_SPOUSE_ONLY_WIDTH_2025)
        else
          (0, 0)
      case MFS =>
        if livedApartAllYear then
          if selfActive then (IRA_SINGLE_LOWER_2025, IRA_SINGLE_WIDTH_2025)
          else (0, 0)
        else if selfActive || spouseActive then
          (IRA_MFS_TOGETHER_LOWER_2025, IRA_MFS_TOGETHER_WIDTH_2025)
        else
          (0, 0)
      case _ => // Single, HOH, QSS
        if selfActive then (IRA_SINGLE_LOWER_2025, IRA_SINGLE_WIDTH_2025)
        else (0, 0)
  }

  // block_id: usc-26-2025::sec::s219::g-2
  // Computes the reduced dollar limitation under § 219(g)(2):
  //   (A) reduction = dollarLimit * (MAGI - lower) / width
  //   (C) round reduction down to next lowest multiple of $10
  //   (B) no reduction below $200 unless reduced to zero
  function Clause_219_g_2_ReducedLimit(
    dollarLimit: Dollars,
    magi: Dollars,
    lower: Dollars,
    width: Dollars
  ): Dollars
    requires dollarLimit >= 0 && width >= 0
  {
    if width == 0 || magi <= lower then
      dollarLimit
    else if magi - lower >= width then
      0
    else
      var rawReduction := RoundRatio(dollarLimit * (magi - lower), width);
      var roundedReduction := FloorDiv(rawReduction, IRA_REDUCTION_ROUND_MULT) * IRA_REDUCTION_ROUND_MULT;
      var remaining := Pos(dollarLimit - roundedReduction);
      if remaining == 0 then 0
      else if remaining < IRA_PHASEOUT_MIN_FLOOR then IRA_PHASEOUT_MIN_FLOOR
      else remaining
  }

  // block_id: usc-26-2025::sec::s219::g-1, usc-26-2025::sec::s219::g-2
  function Clause_219_g_PhasedLimit(
    status: FilingStatus,
    livedApartAllYear: bool,
    age50OrOlder: bool,
    selfActive: bool,
    spouseActive: bool,
    magi: Dollars
  ): Dollars {
    var base := Clause_219_b_5_DeductibleAmount(age50OrOlder);
    var (lower, width) := Clause_219_g_PhaseoutRange(status, livedApartAllYear, selfActive, spouseActive);
    Clause_219_g_2_ReducedLimit(base, magi, lower, width)
  }

  // block_id: usc-26-2025::sec::s219::b-1, usc-26-2025::sec::s219::c-1, usc-26-2025::sec::s219::c-2
  // Effective compensation limit including Kay Bailey Hutchison Spousal IRA rule.
  function Clause_219_c_CompLimit(
    status: FilingStatus,
    selfComp: Dollars,
    spouseComp: Dollars,
    spouseDeductibleUsed: Dollars,
    spouseNondeductible: Dollars,
    spouseRoth: Dollars
  ): Dollars {
    var own := Pos(selfComp);
    if status == MFJ && selfComp < spouseComp then
      var spouseRemaining := Pos(spouseComp) - Pos(spouseDeductibleUsed) - Pos(spouseNondeductible) - Pos(spouseRoth);
      Pos(own + spouseRemaining)
    else
      own
  }

  // block_id: usc-26-2025::sec::s219::a, usc-26-2025::sec::s219::b-1, usc-26-2025::sec::s219::f-2
  function Clause_219_IndividualDeduction(
    contrib: Dollars,
    compLimit: Dollars,
    phasedLimit: Dollars
  ): Dollars {
    Min(Pos(contrib), Min(Pos(compLimit), Pos(phasedLimit)))
  }

  // Primary taxpayer IRA deduction (computed using spouse's standalone limit if
  // spousal IRA applies).
  // block_id: usc-26-2025::sec::s219::f-2
  function Clause_219_Taxpayer(f: Facts): Dollars {
    var phased := Clause_219_g_PhasedLimit(
      f.filingStatus, f.livedApartAllYear, f.taxpayerAge50OrOlder,
      f.taxpayerActiveParticipant, f.spouseActiveParticipant, f.taxpayerIraMagi
    );
    var spouseStandalonePhased := Clause_219_g_PhasedLimit(
      f.filingStatus, f.livedApartAllYear, f.spouseAge50OrOlder,
      f.spouseActiveParticipant, f.taxpayerActiveParticipant, f.taxpayerIraMagi
    );
    var spouseStandaloneDed := Clause_219_IndividualDeduction(
      f.spouseTraditionalIraContrib, f.spouseCompensation, spouseStandalonePhased
    );
    var compLim := Clause_219_c_CompLimit(
      f.filingStatus, f.taxpayerCompensation, f.spouseCompensation,
      spouseStandaloneDed, f.spouseNondeductibleIraContrib, f.spouseRothIraContrib
    );
    Clause_219_IndividualDeduction(f.taxpayerTraditionalIraContrib, compLim, phased)
  }

  // Spouse IRA deduction (MFJ only; computed separately under § 219(f)(2)).
  // block_id: usc-26-2025::sec::s219::f-2
  function Clause_219_Spouse(f: Facts): Dollars {
    if f.filingStatus != MFJ then 0
    else
      var phased := Clause_219_g_PhasedLimit(
        f.filingStatus, f.livedApartAllYear, f.spouseAge50OrOlder,
        f.spouseActiveParticipant, f.taxpayerActiveParticipant, f.taxpayerIraMagi
      );
      var tpStandalonePhased := Clause_219_g_PhasedLimit(
        f.filingStatus, f.livedApartAllYear, f.taxpayerAge50OrOlder,
        f.taxpayerActiveParticipant, f.spouseActiveParticipant, f.taxpayerIraMagi
      );
      var tpStandaloneDed := Clause_219_IndividualDeduction(
        f.taxpayerTraditionalIraContrib, f.taxpayerCompensation, tpStandalonePhased
      );
      var compLim := Clause_219_c_CompLimit(
        f.filingStatus, f.spouseCompensation, f.taxpayerCompensation,
        tpStandaloneDed, f.taxpayerNondeductibleIraContrib, f.taxpayerRothIraContrib
      );
      Clause_219_IndividualDeduction(f.spouseTraditionalIraContrib, compLim, phased)
  }

  // block_id: usc-26-2025::sec::s62::a-7
  function Clause_219_Total(f: Facts): Dollars {
    Clause_219_Taxpayer(f) + Clause_219_Spouse(f)
  }

  // ===========================================================================
  // Section 3: Student Loan Interest Deduction — IRC § 221
  // ===========================================================================

  // block_id: usc-26-2025::sec::s221::c, usc-26-2025::sec::s221::e
  function Clause_221_IsEligible(f: Facts): bool {
    f.filingStatus != MFS && !f.claimableAsDependent
  }

  // block_id: usc-26-2025::sec::s221::b
  function Clause_221_b_1_BaseAmount(f: Facts): Dollars {
    if !Clause_221_IsEligible(f) then 0
    else Min(Pos(f.qualifiedStudentLoanInterestPaid), STUDENT_LOAN_CAP)
  }

  // block_id: usc-26-2025::sec::s221::b, usc-26-2025::sec::s221::f
  function Clause_221_b_2_PhaseoutRange(status: FilingStatus): (Dollars, Dollars) {
    match status
      case MFJ => (SL_MFJ_LOWER_2025, SL_MFJ_WIDTH_2025)
      case MFS => (0, 0)
      case _ => (SL_SINGLE_LOWER_2025, SL_SINGLE_WIDTH_2025)
  }

  // block_id: usc-26-2025::sec::s221::b
  function Clause_221_b_2_Reduction(base: Dollars, magi: Dollars, lower: Dollars, width: Dollars): Dollars
    requires base >= 0 && width >= 0
  {
    if width == 0 || magi <= lower then 0
    else if magi - lower >= width then base
    else RoundRatio(base * (magi - lower), width)
  }

  // block_id: usc-26-2025::sec::s221::a, usc-26-2025::sec::s221::b
  function Clause_221_Deduction(f: Facts): Dollars {
    var base := Clause_221_b_1_BaseAmount(f);
    var (lower, width) := Clause_221_b_2_PhaseoutRange(f.filingStatus);
    var reduction := Clause_221_b_2_Reduction(base, f.studentLoanMagi, lower, width);
    Pos(base - reduction)
  }

  // ===========================================================================
  // Combined Schedule 1 Adjustments Total & Declarative Specification
  // ===========================================================================

  function ComputeTotalAdjustments(f: Facts): Dollars {
    Clause_62_a_2_D_Total(f) + Clause_219_Total(f) + Clause_221_Deduction(f)
  }

  predicate ReturnObeys_IRC_062_Adjustments(f: Facts, r: ReturnSnapshot) {
    && r.educatorTaxpayerDeduction == Clause_62_a_2_D_Taxpayer(f)
    && r.educatorSpouseDeduction == Clause_62_a_2_D_Spouse(f)
    && r.educatorTotalDeduction == Clause_62_a_2_D_Total(f)
    && r.iraTaxpayerDeduction == Clause_219_Taxpayer(f)
    && r.iraSpouseDeduction == Clause_219_Spouse(f)
    && r.iraTotalDeduction == Clause_219_Total(f)
    && r.studentLoanDeduction == Clause_221_Deduction(f)
    && r.totalAdjustments == ComputeTotalAdjustments(f)
  }

  // ===========================================================================
  // Runtime Checker with Proven Soundness
  // ===========================================================================

  function CheckField(clause: string, reason: string, expected: Dollars, actual: Dollars): seq<ClauseViolation> {
    if expected == actual then []
    else [ClauseViolation("IRC_062_Adjustments", clause, reason, expected, actual)]
  }

  function Check_IRC_062_Adjustments(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_IRC_062_Adjustments(f, r)| == 0 ==> ReturnObeys_IRC_062_Adjustments(f, r)
  {
    CheckField("62(a)(2)(D)-taxpayer", "Taxpayer educator expense deduction mismatch", Clause_62_a_2_D_Taxpayer(f), r.educatorTaxpayerDeduction)
    + CheckField("62(a)(2)(D)-spouse", "Spouse educator expense deduction mismatch", Clause_62_a_2_D_Spouse(f), r.educatorSpouseDeduction)
    + CheckField("62(a)(2)(D)-total", "Total educator expense deduction mismatch", Clause_62_a_2_D_Total(f), r.educatorTotalDeduction)
    + CheckField("219-taxpayer", "Taxpayer IRA deduction mismatch", Clause_219_Taxpayer(f), r.iraTaxpayerDeduction)
    + CheckField("219-spouse", "Spouse IRA deduction mismatch", Clause_219_Spouse(f), r.iraSpouseDeduction)
    + CheckField("219-total", "Total IRA deduction mismatch", Clause_219_Total(f), r.iraTotalDeduction)
    + CheckField("221-deduction", "Student loan interest deduction mismatch", Clause_221_Deduction(f), r.studentLoanDeduction)
    + CheckField("62-total", "Total Schedule 1 adjustments mismatch", ComputeTotalAdjustments(f), r.totalAdjustments)
  }

  // ===========================================================================
  // Machine-Checked Z3 Theorems
  // ===========================================================================

  // Theorem 1: Educator expense deduction is non-negative and <= $300 per spouse
  // (<= $600 total MFJ, <= $300 total non-MFJ).
  lemma EducatorBounds(f: Facts)
    ensures 0 <= Clause_62_a_2_D_Taxpayer(f) <= EDUCATOR_CAP_2025
    ensures 0 <= Clause_62_a_2_D_Spouse(f) <= EDUCATOR_CAP_2025
    ensures 0 <= Clause_62_a_2_D_Total(f) <= (if f.filingStatus == MFJ then 2 * EDUCATOR_CAP_2025 else EDUCATOR_CAP_2025)
  {}

  // Theorem 2: Student loan interest deduction is $0 for MFS or dependents,
  // and always in [0, $2,500].
  lemma StudentLoanBoundsAndIneligibility(f: Facts)
    ensures 0 <= Clause_221_Deduction(f) <= STUDENT_LOAN_CAP
    ensures f.filingStatus == MFS ==> Clause_221_Deduction(f) == 0
    ensures f.claimableAsDependent ==> Clause_221_Deduction(f) == 0
  {}

  // Theorem 3: Traditional IRA deduction is non-negative, <= $7,000 ($8,000 if 50+),
  // and <= effective compensation limit.
  lemma IraBounds(f: Facts)
    ensures 0 <= Clause_219_Taxpayer(f) <= Clause_219_b_5_DeductibleAmount(f.taxpayerAge50OrOlder)
    ensures 0 <= Clause_219_Spouse(f) <= (if f.filingStatus == MFJ then Clause_219_b_5_DeductibleAmount(f.spouseAge50OrOlder) else 0)
    ensures f.filingStatus != MFJ ==> Clause_219_Taxpayer(f) <= Pos(f.taxpayerCompensation)
  {
    var tpPhased := Clause_219_g_PhasedLimit(
      f.filingStatus, f.livedApartAllYear, f.taxpayerAge50OrOlder,
      f.taxpayerActiveParticipant, f.spouseActiveParticipant, f.taxpayerIraMagi
    );
    var tpBase := Clause_219_b_5_DeductibleAmount(f.taxpayerAge50OrOlder);
    var (tpLow, tpWid) := Clause_219_g_PhaseoutRange(
      f.filingStatus, f.livedApartAllYear, f.taxpayerActiveParticipant, f.spouseActiveParticipant
    );
    if tpWid > 0 && f.taxpayerIraMagi > tpLow && f.taxpayerIraMagi - tpLow < tpWid {
      RoundRatioNonNeg(tpBase * (f.taxpayerIraMagi - tpLow), tpWid);
    }
    assert 0 <= tpPhased <= tpBase;

    var spPhased := Clause_219_g_PhasedLimit(
      f.filingStatus, f.livedApartAllYear, f.spouseAge50OrOlder,
      f.spouseActiveParticipant, f.taxpayerActiveParticipant, f.taxpayerIraMagi
    );
    var spBase := Clause_219_b_5_DeductibleAmount(f.spouseAge50OrOlder);
    var (spLow, spWid) := Clause_219_g_PhaseoutRange(
      f.filingStatus, f.livedApartAllYear, f.spouseActiveParticipant, f.taxpayerActiveParticipant
    );
    if spWid > 0 && f.taxpayerIraMagi > spLow && f.taxpayerIraMagi - spLow < spWid {
      RoundRatioNonNeg(spBase * (f.taxpayerIraMagi - spLow), spWid);
    }
    assert 0 <= spPhased <= spBase;
  }

  // Theorem 4: Uniqueness (no loophole) — only one ReturnSnapshot satisfies the statute.
  lemma ReturnUniqueness(f: Facts, r1: ReturnSnapshot, r2: ReturnSnapshot)
    requires ReturnObeys_IRC_062_Adjustments(f, r1)
    requires ReturnObeys_IRC_062_Adjustments(f, r2)
    ensures r1 == r2
  {}

  // Theorem 5: Non-negativity of total Schedule 1 adjustments.
  lemma TotalAdjustmentsNonNeg(f: Facts)
    ensures ComputeTotalAdjustments(f) >= 0
  {
    EducatorBounds(f);
    IraBounds(f);
    StudentLoanBoundsAndIneligibility(f);
  }
}
