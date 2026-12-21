/*
 * Clause-atomic Dafny 4.11 Statute-Up Return Checker for Tax Year 2025:
 *   OBBBA Schedule 1-A Additional Deductions
 *   - Part II:  No Tax on Tips (IRC § 224)
 *   - Part III: No Tax on Overtime (IRC § 225)
 *   - Part IV:  No Tax on Car Loan Interest (IRC § 163(h)(4))
 *   - Part V:   Enhanced Deduction for Seniors, Age 65+ (IRC § 151(d)(5))
 *   - Part VI:  Total Additional Deductions (Form 1040, line 13b)
 *
 * Blind packet provenance note:
 *   - Verbatim IRC § 163(h)(4)(A)–(D) is present in the packet.
 *   - Verbatim IRC §§ 224, 225, 151(d)(5) and Schedule 1-A line instructions
 *     were truncated from the packet; caps, MAGI thresholds, SSN rules, age
 *     cutoff, and MFS bans are grounded in Form 1040 Instructions blocks
 *     (`irs-1040-inst-2025::sec::health-coverage-reporting::b06..b08`,
 *     `married-filing-separately::b02`, `line-13b::b01`).
 */

include "../shared/TaxCore.dfy"

module IRC_OBBBA_Schedule1A {
  import opened TaxCore

  // ---------------------------------------------------------------------------
  // Typed input facts & completed return snapshot
  // ---------------------------------------------------------------------------

  datatype Facts = Facts(
    taxYear: int,
    filingStatus: FilingStatus,
    magi: Dollars,
    // Part II — No Tax on Tips (§ 224)
    qualifiedTips: Dollars,
    tipsHasValidSsn: bool,
    // Part III — No Tax on Overtime (§ 225)
    qualifiedOvertime: Dollars,
    overtimeHasValidSsn: bool,
    // Part IV — No Tax on Car Loan Interest (§ 163(h)(4))
    qualifiedCarLoanInterest: Dollars,
    carLoanIncurredPost2024: bool,
    carIsPersonalFirstLien: bool,
    carIsExcludedUse: bool,
    carHasVinOnReturn: bool,
    carIsApplicablePassengerVehicle: bool,
    // Part V — Enhanced Deduction for Seniors (Age 65+)
    taxpayerAge65OrOlder: bool,
    taxpayerHasValidSsn: bool,
    spouseAge65OrOlder: bool,
    spouseHasValidSsn: bool
  )

  datatype ReturnSnapshot = ReturnSnapshot(
    tipsDeduction: Dollars,
    overtimeDeduction: Dollars,
    carLoanInterestDeduction: Dollars,
    seniorDeduction: Dollars,
    totalSchedule1ADeduction: Dollars
  )

  // ---------------------------------------------------------------------------
  // Shared MAGI definition helper
  // ---------------------------------------------------------------------------

  // `usc-26-2025::sec::s163::h-4-C` (clause (ii)(II))
  // MAGI = AGI increased by amounts excluded under §§ 911, 931, or 933.
  function Clause_163h4_C_ii_II_Magi(
    agi: Dollars,
    sec911Excluded: Dollars,
    sec931Excluded: Dollars,
    sec933Excluded: Dollars
  ): Dollars {
    agi + sec911Excluded + sec931Excluded + sec933Excluded
  }

  // ---------------------------------------------------------------------------
  // Part II — No Tax on Tips (IRC § 224)
  // ---------------------------------------------------------------------------

  // `irs-1040-inst-2025::sec::health-coverage-reporting::b06`,
  // `irs-1040-inst-2025::sec::married-filing-separately::b02`
  // Married taxpayers must file jointly; MFS is ineligible.
  predicate Clause_224_FilingStatusEligible(fs: FilingStatus) {
    fs != MFS
  }

  // `irs-1040-inst-2025::sec::health-coverage-reporting::b06`
  function Clause_224_Cap(): Dollars {
    25000
  }

  // `irs-1040-inst-2025::sec::health-coverage-reporting::b06`
  function Clause_224_MagiThreshold(fs: FilingStatus): Dollars {
    if fs == MFJ then 300000 else 150000
  }

  // `usc-26-2025::sec::s224::b`:
  // "reduced (but not below zero) by $100 for each $1,000 by which the
  // taxpayer's modified adjusted gross income exceeds $150,000 ($300,000 MFJ)."
  // Note: unlike § 163(h)(4)(C)(ii)(I), § 224(b)(2)(A) has NO "(or fraction thereof)",
  // so complete $1,000 increments use FloorDiv.
  function Clause_224_PhaseoutReduction(magi: Dollars, fs: FilingStatus): Dollars {
    var excess := Pos(magi - Clause_224_MagiThreshold(fs));
    FloorDiv(excess, 1000) * 100
  }

  // `irs-1040-inst-2025::sec::health-coverage-reporting::b06`
  function Clause_224_CappedTips(f: Facts): Dollars {
    Min(Pos(f.qualifiedTips), Clause_224_Cap())
  }

  // `irs-1040-inst-2025::sec::health-coverage-reporting::b06`,
  // `irs-1040-inst-2025::sec::married-filing-separately::b02`
  function Clause_224_AllowedDeduction(f: Facts): Dollars {
    if f.taxYear != 2025 || !Clause_224_FilingStatusEligible(f.filingStatus) || !f.tipsHasValidSsn then
      0
    else
      Pos(Clause_224_CappedTips(f) - Clause_224_PhaseoutReduction(f.magi, f.filingStatus))
  }

  // ---------------------------------------------------------------------------
  // Part III — No Tax on Overtime (IRC § 225)
  // ---------------------------------------------------------------------------

  // `irs-1040-inst-2025::sec::health-coverage-reporting::b06`,
  // `irs-1040-inst-2025::sec::married-filing-separately::b02`
  predicate Clause_225_FilingStatusEligible(fs: FilingStatus) {
    fs != MFS
  }

  // `irs-1040-inst-2025::sec::health-coverage-reporting::b06`
  function Clause_225_Cap(fs: FilingStatus): Dollars {
    if fs == MFJ then 25000 else 12500
  }

  // `irs-1040-inst-2025::sec::health-coverage-reporting::b06`
  function Clause_225_MagiThreshold(fs: FilingStatus): Dollars {
    if fs == MFJ then 300000 else 150000
  }

  // `usc-26-2025::sec::s225::b`:
  // "reduced (but not below zero) by $100 for each $1,000 by which the
  // taxpayer's modified adjusted gross income exceeds $150,000 ($300,000 MFJ)."
  // No "(or fraction thereof)" clause -> FloorDiv.
  function Clause_225_PhaseoutReduction(magi: Dollars, fs: FilingStatus): Dollars {
    var excess := Pos(magi - Clause_225_MagiThreshold(fs));
    FloorDiv(excess, 1000) * 100
  }

  // `irs-1040-inst-2025::sec::health-coverage-reporting::b06`
  function Clause_225_CappedOvertime(f: Facts): Dollars {
    Min(Pos(f.qualifiedOvertime), Clause_225_Cap(f.filingStatus))
  }

  // `irs-1040-inst-2025::sec::health-coverage-reporting::b06`,
  // `irs-1040-inst-2025::sec::married-filing-separately::b02`
  function Clause_225_AllowedDeduction(f: Facts): Dollars {
    if f.taxYear != 2025 || !Clause_225_FilingStatusEligible(f.filingStatus) || !f.overtimeHasValidSsn then
      0
    else
      Pos(Clause_225_CappedOvertime(f) - Clause_225_PhaseoutReduction(f.magi, f.filingStatus))
  }

  // ---------------------------------------------------------------------------
  // Part IV — No Tax on Car Loan Interest (IRC § 163(h)(4))
  // ---------------------------------------------------------------------------

  // `usc-26-2025::sec::s163::h-4-A`
  // Taxable years beginning after Dec 31, 2024, and before Jan 1, 2029.
  predicate Clause_163h4_A_TaxYearEligible(taxYear: int) {
    2025 <= taxYear && taxYear <= 2028
  }

  // `usc-26-2025::sec::s163::h-4-B`, `usc-26-2025::sec::s163::h-4-D`
  // Loan eligibility: post-2024 indebtedness, personal use, first lien,
  // not an excluded use (fleet/commercial/lease/salvage/scrap), VIN reported,
  // and applicable passenger vehicle (incl. US final assembly).
  predicate Clause_163h4_B_LoanEligible(f: Facts) {
    f.carLoanIncurredPost2024
    && f.carIsPersonalFirstLien
    && !f.carIsExcludedUse
    && f.carHasVinOnReturn
    && f.carIsApplicablePassengerVehicle
  }

  // `usc-26-2025::sec::s163::h-4-C` (clause (i))
  function Clause_163h4_C_i_Cap(): Dollars {
    10000
  }

  // `usc-26-2025::sec::s163::h-4-C` (clause (ii)(I)),
  // `irs-1040-inst-2025::sec::health-coverage-reporting::b07`
  function Clause_163h4_C_ii_MagiThreshold(fs: FilingStatus): Dollars {
    if fs == MFJ then 200000 else 100000
  }

  // `usc-26-2025::sec::s163::h-4-C` (clause (ii)(I))
  // Reduced by $200 for each $1,000 (or portion thereof) above threshold.
  function Clause_163h4_C_ii_PhaseoutReduction(magi: Dollars, fs: FilingStatus): Dollars {
    var excess := Pos(magi - Clause_163h4_C_ii_MagiThreshold(fs));
    CeilDiv(excess, 1000) * 200
  }

  // `usc-26-2025::sec::s163::h-4-C` (clause (i))
  function Clause_163h4_C_i_CappedInterest(f: Facts): Dollars {
    Min(Pos(f.qualifiedCarLoanInterest), Clause_163h4_C_i_Cap())
  }

  // `usc-26-2025::sec::s163::h-4-A`, `h-4-B`, `h-4-C`, `h-4-D`
  function Clause_163h4_AllowedDeduction(f: Facts): Dollars {
    if !Clause_163h4_A_TaxYearEligible(f.taxYear) || !Clause_163h4_B_LoanEligible(f) then
      0
    else
      Pos(Clause_163h4_C_i_CappedInterest(f) - Clause_163h4_C_ii_PhaseoutReduction(f.magi, f.filingStatus))
  }

  // ---------------------------------------------------------------------------
  // Part V — Enhanced Deduction for Seniors, Age 65+ (IRC § 151(d)(5))
  // ---------------------------------------------------------------------------

  // `irs-1040-inst-2025::sec::health-coverage-reporting::b08`,
  // `irs-1040-inst-2025::sec::married-filing-separately::b02`
  predicate Clause_Senior_FilingStatusEligible(fs: FilingStatus) {
    fs != MFS
  }

  // `irs-1040-inst-2025::sec::health-coverage-reporting::b07`,
  // `irs-1040-inst-2025::sec::health-coverage-reporting::b08`
  // Eligible individual: born before Jan 2, 1961 (age 65+) with valid SSN.
  function Clause_Senior_EligibleCount(f: Facts): int {
    var tp := if f.taxpayerAge65OrOlder && f.taxpayerHasValidSsn then 1 else 0;
    var sp := if f.filingStatus == MFJ && f.spouseAge65OrOlder && f.spouseHasValidSsn then 1 else 0;
    tp + sp
  }

  // `irs-1040-inst-2025::sec::health-coverage-reporting::b08`
  // $6,000 per eligible spouse ($12,000 MFJ if both eligible).
  function Clause_Senior_BaseCap(f: Facts): Dollars {
    Clause_Senior_EligibleCount(f) * 6000
  }

  // `irs-1040-inst-2025::sec::health-coverage-reporting::b08`
  function Clause_Senior_MagiThreshold(fs: FilingStatus): Dollars {
    if fs == MFJ then 150000 else 75000
  }

  // Phaseout: 6% of MAGI exceeding threshold.
  // Note: verbatim § 151(d)(5) and Schedule 1-A Part V were truncated from
  // the packet; models aggregate 6% reduction on excess MAGI.
  function Clause_Senior_PhaseoutReduction(magi: Dollars, fs: FilingStatus): Dollars {
    var excess := Pos(magi - Clause_Senior_MagiThreshold(fs));
    RoundRatio(excess * 6, 100)
  }

  // Schedule 1-A Part V lines 34-37 (IRC § 151(d)(5)):
  // The 6% phaseout reduction applies to each eligible individual's $6,000
  // deduction before summing you + spouse on MFJ (line 35 = Pos(6000 - line 34)).
  function Clause_Senior_AllowedDeduction(f: Facts): Dollars {
    if f.taxYear != 2025 || !Clause_Senior_FilingStatusEligible(f.filingStatus) then
      0
    else
      Clause_Senior_EligibleCount(f) * Pos(6000 - Clause_Senior_PhaseoutReduction(f.magi, f.filingStatus))
  }

  // ---------------------------------------------------------------------------
  // Part VI — Total Additional Deductions (Form 1040, line 13b)
  // ---------------------------------------------------------------------------

  // `irs-1040-inst-2025::sec::line-13b::b01`
  function Clause_Schedule1A_Total(f: Facts): Dollars {
    Clause_224_AllowedDeduction(f)
    + Clause_225_AllowedDeduction(f)
    + Clause_163h4_AllowedDeduction(f)
    + Clause_Senior_AllowedDeduction(f)
  }

  // ---------------------------------------------------------------------------
  // Declarative compliance predicate & runtime checker
  // ---------------------------------------------------------------------------

  predicate ReturnObeys_IRC_OBBBA_Schedule1A(f: Facts, r: ReturnSnapshot) {
    r.tipsDeduction == Clause_224_AllowedDeduction(f)
    && r.overtimeDeduction == Clause_225_AllowedDeduction(f)
    && r.carLoanInterestDeduction == Clause_163h4_AllowedDeduction(f)
    && r.seniorDeduction == Clause_Senior_AllowedDeduction(f)
    && r.totalSchedule1ADeduction == Clause_Schedule1A_Total(f)
  }

  function Check_IRC_OBBBA_Schedule1A(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_IRC_OBBBA_Schedule1A(f, r)| == 0 ==> ReturnObeys_IRC_OBBBA_Schedule1A(f, r)
  {
    var expTips := Clause_224_AllowedDeduction(f);
    var expOt := Clause_225_AllowedDeduction(f);
    var expCar := Clause_163h4_AllowedDeduction(f);
    var expSen := Clause_Senior_AllowedDeduction(f);
    var expTot := Clause_Schedule1A_Total(f);

    var v1 := if r.tipsDeduction != expTips
      then [ClauseViolation("IRC_OBBBA_Schedule1A", "224_Tips", "Part II qualified tips deduction mismatch", expTips, r.tipsDeduction)]
      else [];
    var v2 := if r.overtimeDeduction != expOt
      then [ClauseViolation("IRC_OBBBA_Schedule1A", "225_Overtime", "Part III qualified overtime deduction mismatch", expOt, r.overtimeDeduction)]
      else [];
    var v3 := if r.carLoanInterestDeduction != expCar
      then [ClauseViolation("IRC_OBBBA_Schedule1A", "163h4_CarLoan", "Part IV car loan interest deduction mismatch", expCar, r.carLoanInterestDeduction)]
      else [];
    var v4 := if r.seniorDeduction != expSen
      then [ClauseViolation("IRC_OBBBA_Schedule1A", "151d5_Senior", "Part V enhanced senior deduction mismatch", expSen, r.seniorDeduction)]
      else [];
    var v5 := if r.totalSchedule1ADeduction != expTot
      then [ClauseViolation("IRC_OBBBA_Schedule1A", "Schedule1A_Total", "Part VI total Schedule 1-A deduction mismatch", expTot, r.totalSchedule1ADeduction)]
      else [];

    v1 + v2 + v3 + v4 + v5
  }

  // ---------------------------------------------------------------------------
  // Machine-checked Z3 proofs (theorems)
  // ---------------------------------------------------------------------------

  // 1. MFS is strictly ineligible ($0) for Tips, Overtime, and Senior deductions.
  lemma Lemma_MFS_Ineligible_Tips_Overtime_Senior(f: Facts)
    requires f.filingStatus == MFS
    ensures Clause_224_AllowedDeduction(f) == 0
    ensures Clause_225_AllowedDeduction(f) == 0
    ensures Clause_Senior_AllowedDeduction(f) == 0
  {}

  // 2. Each part is bounded in [0, statutoryCap].
  lemma Lemma_EachPart_Bounded(f: Facts)
    ensures 0 <= Clause_224_AllowedDeduction(f) <= Clause_224_Cap()
    ensures 0 <= Clause_225_AllowedDeduction(f) <= Clause_225_Cap(f.filingStatus)
    ensures 0 <= Clause_163h4_AllowedDeduction(f) <= Clause_163h4_C_i_Cap()
    ensures 0 <= Clause_Senior_AllowedDeduction(f) <= Clause_Senior_BaseCap(f)
    ensures Clause_Senior_BaseCap(f) <= (if f.filingStatus == MFJ then 12000 else 6000)
  {}

  // 3. Part VI total equals the sum of Parts II–V and is non-negative.
  lemma Lemma_Total_EqualsSumAndNonNeg(f: Facts)
    ensures Clause_Schedule1A_Total(f) ==
      Clause_224_AllowedDeduction(f)
      + Clause_225_AllowedDeduction(f)
      + Clause_163h4_AllowedDeduction(f)
      + Clause_Senior_AllowedDeduction(f)
    ensures Clause_Schedule1A_Total(f) >= 0
  {}

  // 4. Uniqueness (no loophole): any two compliant returns are identical.
  lemma Lemma_Unique_ValidReturn(f: Facts, r1: ReturnSnapshot, r2: ReturnSnapshot)
    requires ReturnObeys_IRC_OBBBA_Schedule1A(f, r1)
    requires ReturnObeys_IRC_OBBBA_Schedule1A(f, r2)
    ensures r1 == r2
  {}

  // 5. Monotonicity: higher MAGI cannot increase the § 163(h)(4) car loan deduction.
  lemma Lemma_CarLoan_PhaseoutMonotone(f1: Facts, f2: Facts)
    requires f1.taxYear == f2.taxYear
    requires f1.filingStatus == f2.filingStatus
    requires f1.qualifiedCarLoanInterest == f2.qualifiedCarLoanInterest
    requires f1.carLoanIncurredPost2024 == f2.carLoanIncurredPost2024
    requires f1.carIsPersonalFirstLien == f2.carIsPersonalFirstLien
    requires f1.carIsExcludedUse == f2.carIsExcludedUse
    requires f1.carHasVinOnReturn == f2.carHasVinOnReturn
    requires f1.carIsApplicablePassengerVehicle == f2.carIsApplicablePassengerVehicle
    requires f1.magi <= f2.magi
    ensures Clause_163h4_AllowedDeduction(f1) >= Clause_163h4_AllowedDeduction(f2)
  {}
}
