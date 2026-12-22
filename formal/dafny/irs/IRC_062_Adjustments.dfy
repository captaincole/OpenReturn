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
include "IrsSourceIds.dfy"

module IRC_062_Adjustments {
  import opened TaxCore
  import IrsSourceIds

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
  //   (A) exact rational reduction = dollarLimit * (MAGI - lower) / width
  //   (C) round exact reduction DOWN to next lowest multiple of $10 WITHOUT pre-rounding
  //       to whole dollars (equivalently, when dollarLimit % 10 == 0, rounds exact
  //       remaining allowable deduction UP to next multiple of $10 per 2025 Form 1040
  //       IRA Deduction Worksheet Line 7)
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
      var roundedReduction :=
        FloorDiv(dollarLimit * (magi - lower), width * IRA_REDUCTION_ROUND_MULT)
        * IRA_REDUCTION_ROUND_MULT;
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
      assert FloorDiv(tpBase * (f.taxpayerIraMagi - tpLow), tpWid * IRA_REDUCTION_ROUND_MULT) >= 0;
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
      assert FloorDiv(spBase * (f.taxpayerIraMagi - spLow), spWid * IRA_REDUCTION_ROUND_MULT) >= 0;
    }
    assert 0 <= spPhased <= spBase;
  }

  // Theorem 3b: Exact § 219(g)(2)(C) rounding equivalence (floor of exact reduction
  // to multiple of $10 == ceiling of exact remaining allowable deduction to multiple
  // of $10 when dollarLimit is a multiple of $10) plus boundary regression cases.
  lemma IraPhaseoutRoundingExact(dollarLimit: Dollars, excess: Dollars, width: Dollars)
    requires dollarLimit >= 0 && dollarLimit % 10 == 0
    requires width > 0 && 0 < excess < width
    ensures dollarLimit - FloorDiv(dollarLimit * excess, width * 10) * 10
              == CeilDiv(dollarLimit * (width - excess), width * 10) * 10
  {
    var d := width * 10;
    var k := dollarLimit / 10;
    assert dollarLimit == k * 10;
    var numR := dollarLimit * excess;
    var numA := dollarLimit * (width - excess);
    calc {
      numR + numA;
      == dollarLimit * excess + dollarLimit * (width - excess);
      == dollarLimit * (excess + (width - excess));
      == dollarLimit * width;
      == (k * 10) * width;
      == k * (width * 10);
      == k * d;
    }
    var qR := numR / d;
    var rR := numR % d;
    assert qR * d + rR == numR && 0 <= rR < d;
    var x := numA + d - 1;
    var qA := x / d;
    var rA := x % d;
    assert qA * d + rA == x && 0 <= rA < d;
    var diff := qA - (k - qR);
    calc {
      diff * d;
      == qA * d - (k - qR) * d;
      == (x - rA) - (k * d - qR * d);
      == (numA + d - 1 - rA) - (numA + rR);
      == d - 1 - rR - rA;
    }
    assert -d < diff * d < d;
    if diff >= 1 {
      assert (diff - 1) * d >= 0;
      assert diff * d >= d;
    } else if diff <= -1 {
      assert (-1 - diff) * d >= 0;
      assert diff * d <= -d;
    }
    assert diff == 0;
    assert qA == k - qR;
  }

  lemma IraPhaseoutRoundingEdgeCases()
    // Exact deduction = $6,990.20 (exact reduction = $9.80) -> rounds UP to $7,000, NOT $6,990
    ensures Clause_219_g_2_ReducedLimit(7000, 79014, 79000, 10000) == 7000
    // Exact deduction = $490.70 (exact reduction = $6,509.30) -> rounds UP to $500
    ensures Clause_219_g_2_ReducedLimit(7000, 88299, 79000, 10000) == 500
    // Exact deduction = $6,300.00 (exact multiple of $10) -> stays $6,300
    ensures Clause_219_g_2_ReducedLimit(7000, 80000, 79000, 10000) == 6300
    // Exact deduction below $200 before complete phase-out -> floored at $200 (§ 219(g)(2)(B))
    ensures Clause_219_g_2_ReducedLimit(7000, 88999, 79000, 10000) == 200
    // Complete phase-out -> $0
    ensures Clause_219_g_2_ReducedLimit(7000, 89000, 79000, 10000) == 0
  {}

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

  // ===========================================================================
  // Statutory Subdivision Coverage & Citation Traceability
  // ===========================================================================

  function ClauseCitations(): seq<TaxCore.ClauseCitation> {
    [
      ClauseCitation("Clause_62_a_2_D_PerEducator", [IrsSourceIds.USC_s62__a_2_D, IrsSourceIds.USC_s62__d_3]),
      ClauseCitation("Clause_62_a_2_D_Taxpayer", [IrsSourceIds.USC_s62__a_2_D]),
      ClauseCitation("Clause_62_a_2_D_Spouse", [IrsSourceIds.USC_s62__a_2_D]),
      ClauseCitation("Clause_62_a_2_D_Total", [IrsSourceIds.USC_s62__a_2_D]),
      ClauseCitation("Clause_219_b_5_DeductibleAmount", [IrsSourceIds.USC_s219__b_5, IrsSourceIds.USC_s219__b_5_A, IrsSourceIds.USC_s219__b_5_B, IrsSourceIds.USC_s219__b_5_C, IrsSourceIds.USC_s219__b_cont]),
      ClauseCitation("Clause_219_g_PhaseoutRange", [IrsSourceIds.USC_s219__g_1, IrsSourceIds.USC_s219__g_3, IrsSourceIds.USC_s219__g_4, IrsSourceIds.USC_s219__g_7, IrsSourceIds.USC_s219__g_8]),
      ClauseCitation("Clause_219_g_2_ReducedLimit", [IrsSourceIds.USC_s219__g_2]),
      ClauseCitation("Clause_219_g_PhasedLimit", [IrsSourceIds.USC_s219__g_1, IrsSourceIds.USC_s219__g_2]),
      ClauseCitation("Clause_219_c_CompLimit", [IrsSourceIds.USC_s219__b_1, IrsSourceIds.USC_s219__c_1, IrsSourceIds.USC_s219__c_2]),
      ClauseCitation("Clause_219_IndividualDeduction", [IrsSourceIds.USC_s219__a, IrsSourceIds.USC_s219__b_1, IrsSourceIds.USC_s219__f_2]),
      ClauseCitation("Clause_219_Taxpayer", [IrsSourceIds.USC_s219__f_2]),
      ClauseCitation("Clause_219_Spouse", [IrsSourceIds.USC_s219__f_2]),
      ClauseCitation("Clause_219_Total", [IrsSourceIds.USC_s62__a_7]),
      ClauseCitation("Clause_221_IsEligible", [IrsSourceIds.USC_s221__c, IrsSourceIds.USC_s221__e]),
      ClauseCitation("Clause_221_b_1_BaseAmount", [IrsSourceIds.USC_s221__b]),
      ClauseCitation("Clause_221_b_2_PhaseoutRange", [IrsSourceIds.USC_s221__b, IrsSourceIds.USC_s221__f]),
      ClauseCitation("Clause_221_b_2_Reduction", [IrsSourceIds.USC_s221__b]),
      ClauseCitation("Clause_221_Deduction", [IrsSourceIds.USC_s62__a_17, IrsSourceIds.USC_s221__a, IrsSourceIds.USC_s221__b])
    ]
  }

  function Coverage(): TaxCore.ModuleCoverage {
    ModuleCoverage(
      "IRC_062_Adjustments",
      [IrsSourceIds.SEC_USC_s62, IrsSourceIds.SEC_USC_s219, IrsSourceIds.SEC_USC_s221],
      ClauseCitations(),
      [
        // IRC § 62 blocks outside Educator Expenses (§ 62(a)(2)(D)), IRA (§ 62(a)(7)), and Student Loan (§ 62(a)(17))
        OutOfScopeBlock(IrsSourceIds.USC_s62__a, "General AGI definition aggregating all Schedule 1 lines is handled at the Form 1040 layer."),
        OutOfScopeBlock(IrsSourceIds.USC_s62__a_1, "Trade and business deductions (§ 162) are modeled in Schedule C (IRC_061_103_ScheduleB_C)."),
        OutOfScopeBlock(IrsSourceIds.USC_s62__a_2_A, "Reimbursed employee expenses under accountable plans are excluded from W-2 wages upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s62__a_2_B, "Qualified performing artist expenses (Form 2106) are outside this three-adjustment module."),
        OutOfScopeBlock(IrsSourceIds.USC_s62__a_2_C, "Fee-basis state/local official expenses (Form 2106) are outside this three-adjustment module."),
        OutOfScopeBlock(IrsSourceIds.USC_s62__a_2_E, "Armed Forces reservist travel expenses (Form 2106) are outside this three-adjustment module."),
        OutOfScopeBlock(IrsSourceIds.USC_s62__a_3, "Losses from sale or exchange of property are modeled in Schedule D / IRC §§ 1211-1212."),
        OutOfScopeBlock(IrsSourceIds.USC_s62__a_4, "Deductions attributable to rents and royalties are modeled in Schedule E / IRC §§ 280A, 469."),
        OutOfScopeBlock(IrsSourceIds.USC_s62__a_5, "Life tenant and income beneficiary depreciation/depletion deductions are outside individual core scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s62__a_6, "Self-employed retirement plans (SEP/SIMPLE/qualified plans) are separate Schedule 1 Line 16 rules."),
        OutOfScopeBlock(IrsSourceIds.USC_s62__a_8, "Repealed statutory paragraph (Pub. L. 104-188) with no operative Tax Year 2025 rule."),
        OutOfScopeBlock(IrsSourceIds.USC_s62__a_9, "Early withdrawal of savings penalties (Schedule 1 Line 18) are direct 1099-INT pass-through amounts."),
        OutOfScopeBlock(IrsSourceIds.USC_s62__a_10, "Repealed statutory paragraph (TCJA Pub. L. 115-97 alimony repeal for post-2018 instruments)."),
        OutOfScopeBlock(IrsSourceIds.USC_s62__a_11, "Reforestation amortization/expenses (§ 194) are outside individual Schedule 1 scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s62__a_12, "Supplemental unemployment compensation repayments are outside this three-adjustment module."),
        OutOfScopeBlock(IrsSourceIds.USC_s62__a_13, "Jury duty pay remitted to employer is outside this three-adjustment module."),
        OutOfScopeBlock(IrsSourceIds.USC_s62__a_14, "Repealed statutory paragraph (Pub. L. 113-295) with no operative Tax Year 2025 rule."),
        OutOfScopeBlock(IrsSourceIds.USC_s62__a_15, "Military moving expenses (§ 217 / Form 3903) are outside this three-adjustment module."),
        OutOfScopeBlock(IrsSourceIds.USC_s62__a_16, "Archer MSA deductions (§ 220 / Form 8853) are legacy accounts outside core scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s62__a_18, "Repealed tuition and fees deduction (Pub. L. 116-260) with no operative Tax Year 2025 rule."),
        OutOfScopeBlock(IrsSourceIds.USC_s62__a_19, "Health savings account deductions (§ 223) are formalized in dedicated module IRC_223_HSA."),
        OutOfScopeBlock(IrsSourceIds.USC_s62__a_20, "Attorney fees in unlawful discrimination suits are specialized Schedule 1 Line 24h adjustments."),
        OutOfScopeBlock(IrsSourceIds.USC_s62__a_21, "Whistleblower award attorney fees are specialized Schedule 1 Line 24i adjustments."),
        OutOfScopeBlock(IrsSourceIds.USC_s62__a_cont, "Anti-double-deduction flush rule applies across the full return aggregation layer."),
        OutOfScopeBlock(IrsSourceIds.USC_s62__b_1, "Qualified performing artist definition applies only to out-of-scope § 62(a)(2)(B)."),
        OutOfScopeBlock(IrsSourceIds.USC_s62__b_2, "Nominal employer rule for performing artists applies only to out-of-scope § 62(a)(2)(B)."),
        OutOfScopeBlock(IrsSourceIds.USC_s62__b_3, "Married performing artist joint-filing rule applies only to out-of-scope § 62(a)(2)(B)."),
        OutOfScopeBlock(IrsSourceIds.USC_s62__c, "Accountable vs nonaccountable reimbursement arrangements apply only to out-of-scope § 62(a)(2)(A)."),
        OutOfScopeBlock(IrsSourceIds.USC_s62__d_1, "Eligible educator 900-hour K-12 status definition is an upstream eligibility fact supplied via boolean flag."),
        OutOfScopeBlock(IrsSourceIds.USC_s62__d_2, "Coordination of educator expenses with Coverdell/QTP/savings-bond exclusions is netted upstream in expenses input."),
        OutOfScopeBlock(IrsSourceIds.USC_s62__e, "Unlawful discrimination definition applies only to out-of-scope § 62(a)(20)."),
        OutOfScopeBlock(IrsSourceIds.USC_s62__e_1, "Civil Rights Act § 302 cross-reference applies only to out-of-scope § 62(a)(20)."),
        OutOfScopeBlock(IrsSourceIds.USC_s62__e_2, "Congressional Accountability Act cross-reference applies only to out-of-scope § 62(a)(20)."),
        OutOfScopeBlock(IrsSourceIds.USC_s62__e_3, "National Labor Relations Act cross-reference applies only to out-of-scope § 62(a)(20)."),
        OutOfScopeBlock(IrsSourceIds.USC_s62__e_4, "Fair Labor Standards Act cross-reference applies only to out-of-scope § 62(a)(20)."),
        OutOfScopeBlock(IrsSourceIds.USC_s62__e_5, "ADEA cross-reference applies only to out-of-scope § 62(a)(20)."),
        OutOfScopeBlock(IrsSourceIds.USC_s62__e_6, "Rehabilitation Act cross-reference applies only to out-of-scope § 62(a)(20)."),
        OutOfScopeBlock(IrsSourceIds.USC_s62__e_7, "ERISA § 510 cross-reference applies only to out-of-scope § 62(a)(20)."),
        OutOfScopeBlock(IrsSourceIds.USC_s62__e_8, "Title IX cross-reference applies only to out-of-scope § 62(a)(20)."),
        OutOfScopeBlock(IrsSourceIds.USC_s62__e_9, "Employee Polygraph Protection Act cross-reference applies only to out-of-scope § 62(a)(20)."),
        OutOfScopeBlock(IrsSourceIds.USC_s62__e_10, "WARN Act cross-reference applies only to out-of-scope § 62(a)(20)."),
        OutOfScopeBlock(IrsSourceIds.USC_s62__e_11, "FMLA cross-reference applies only to out-of-scope § 62(a)(20)."),
        OutOfScopeBlock(IrsSourceIds.USC_s62__e_12, "USERRA cross-reference applies only to out-of-scope § 62(a)(20)."),
        OutOfScopeBlock(IrsSourceIds.USC_s62__e_13, "42 U.S.C. §§ 1981/1983/1985 cross-reference applies only to out-of-scope § 62(a)(20)."),
        OutOfScopeBlock(IrsSourceIds.USC_s62__e_14, "Civil Rights Act Title VII cross-reference applies only to out-of-scope § 62(a)(20)."),
        OutOfScopeBlock(IrsSourceIds.USC_s62__e_15, "Fair Housing Act cross-reference applies only to out-of-scope § 62(a)(20)."),
        OutOfScopeBlock(IrsSourceIds.USC_s62__e_16, "ADA cross-reference applies only to out-of-scope § 62(a)(20)."),
        OutOfScopeBlock(IrsSourceIds.USC_s62__e_17, "Federal whistleblower statute cross-reference applies only to out-of-scope § 62(a)(20)."),
        OutOfScopeBlock(IrsSourceIds.USC_s62__e_18, "Civil rights / employment claims catch-all applies only to out-of-scope § 62(a)(20)."),
        // IRC § 219 blocks outside core individual/spousal traditional IRA deduction
        OutOfScopeBlock(IrsSourceIds.USC_s219__b_2, "Employer SEP contributions (§ 408(k)) are excluded from § 219 and handled on Schedule 1 Line 16."),
        OutOfScopeBlock(IrsSourceIds.USC_s219__b_3, "Legacy § 501(c)(18) pre-1959 trust plan contributions are outside individual IRA scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s219__b_4, "SIMPLE retirement account contributions (§ 408(p)) are excluded from § 219 and handled separately."),
        OutOfScopeBlock(IrsSourceIds.USC_s219__d, "Rollover, inherited IRA, and endowment contract restrictions are upstream contribution eligibility facts."),
        OutOfScopeBlock(IrsSourceIds.USC_s219__e, "Definition of qualified retirement contribution is an upstream classification of IRA contributions."),
        OutOfScopeBlock(IrsSourceIds.USC_s219__f_1, "Definition of compensation (W-2 wages, earned income, taxable fellowship/difficulty-of-care) is computed upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s219__f_3, "Contribution deadline timing rule (on or before return due date without extensions) is an upstream timing fact."),
        OutOfScopeBlock(IrsSourceIds.USC_s219__f_4, "Repealed statutory paragraph (Pub. L. 113-295) with no operative Tax Year 2025 rule."),
        OutOfScopeBlock(IrsSourceIds.USC_s219__f_5, "Employer payments treated as compensation and employee contribution are reflected upstream in W-2/IRA facts."),
        OutOfScopeBlock(IrsSourceIds.USC_s219__f_6_A, "Prior-year excess IRA contribution absorption is tracked in IRC_072t_4973_RetirementPenalties (Form 5329 Part III)."),
        OutOfScopeBlock(IrsSourceIds.USC_s219__f_6_B, "Excess contribution carryforward amount definition is tracked in Form 5329 / Form 8606 modules."),
        OutOfScopeBlock(IrsSourceIds.USC_s219__f_6_C, "Closed-year excess deduction reduction adjustment is outside single-year return checking."),
        OutOfScopeBlock(IrsSourceIds.USC_s219__f_7, "Nontaxable combat pay inclusion in IRA compensation is aggregated upstream into taxpayerCompensation."),
        OutOfScopeBlock(IrsSourceIds.USC_s219__f_8, "Election to treat deductible IRA contributions as nondeductible (§ 408(o)) is modeled in IRC_408_ProRataIraBasis."),
        OutOfScopeBlock(IrsSourceIds.USC_s219__g_5, "Employer-plan active participant definition (W-2 Box 13 retirement plan box) is supplied upstream as a boolean flag."),
        OutOfScopeBlock(IrsSourceIds.USC_s219__g_6, "Volunteer firefighter and military reserve active-participant carve-outs are resolved upstream in activeParticipant flag."),
        // IRC § 221 definitional blocks supplied upstream
        OutOfScopeBlock(IrsSourceIds.USC_s221__d, "Introductory definitional heading for § 221(d)(1)-(4) upstream qualification facts."),
        OutOfScopeBlock(IrsSourceIds.USC_s221__d_1, "Qualified education loan definition is verified upstream via Form 1098-E / loan eligibility facts."),
        OutOfScopeBlock(IrsSourceIds.USC_s221__d_2, "Qualified higher education expenses definition is an upstream loan qualification fact."),
        OutOfScopeBlock(IrsSourceIds.USC_s221__d_3, "Eligible student definition (cross-referencing § 25A(b)(3)) is an upstream loan qualification fact."),
        OutOfScopeBlock(IrsSourceIds.USC_s221__d_4, "Dependent cross-reference to § 152 is verified in IRC_152_DependentEligibility.")
      ]
    )
  }
}
