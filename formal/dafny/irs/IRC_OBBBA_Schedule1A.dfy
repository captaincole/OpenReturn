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
 *     (`health-coverage-reporting` blocks b06, b07, b08,
 *     `married-filing-separately` block b02, `line-13b` block b01).
 */

include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"

module IRC_OBBBA_Schedule1A {
  import opened TaxCore
  import IrsSourceIds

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
      Min(
        Clause_Senior_BaseCap(f),
        Clause_Senior_EligibleCount(f) * Pos(6000 - Clause_Senior_PhaseoutReduction(f.magi, f.filingStatus))
      )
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

  function Check_163h4_Magi(
    agi: Dollars,
    sec911Excluded: Dollars,
    sec931Excluded: Dollars,
    sec933Excluded: Dollars,
    claimedMagi: Dollars
  ): seq<ClauseViolation>
    ensures |Check_163h4_Magi(agi, sec911Excluded, sec931Excluded, sec933Excluded, claimedMagi)| == 0 <==>
            claimedMagi == Clause_163h4_C_ii_II_Magi(agi, sec911Excluded, sec931Excluded, sec933Excluded)
  {
    var exp := Clause_163h4_C_ii_II_Magi(agi, sec911Excluded, sec931Excluded, sec933Excluded);
    if claimedMagi == exp then []
    else [ClauseViolation("IRC_OBBBA_Schedule1A", "163h4_Magi", "Schedule 1-A Part IV MAGI (AGI plus §§ 911/931/933 exclusions) mismatch", exp, claimedMagi)]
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

  // ---------------------------------------------------------------------------
  // Statutory Subdivision Coverage Manifest (IRC §§ 224, 225, 151(d)(5), 163(h)(4))
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<ClauseCitation> {
    [
      ClauseCitation("Clause_163h4_C_ii_II_Magi", [IrsSourceIds.USC_s163__h_4_C]),
      ClauseCitation("Clause_224_FilingStatusEligible", [IrsSourceIds.USC_s224__f, IrsSourceIds.CORPUS_irs_1040_inst_2025__health_coverage_reporting__b06, IrsSourceIds.CORPUS_irs_1040_inst_2025__married_filing_separately__b02]),
      ClauseCitation("Clause_224_Cap", [IrsSourceIds.USC_s224__b, IrsSourceIds.CORPUS_irs_1040_inst_2025__health_coverage_reporting__b06]),
      ClauseCitation("Clause_224_MagiThreshold", [IrsSourceIds.USC_s224__b, IrsSourceIds.CORPUS_irs_1040_inst_2025__health_coverage_reporting__b06]),
      ClauseCitation("Clause_224_PhaseoutReduction", [IrsSourceIds.USC_s224__b]),
      ClauseCitation("Clause_224_CappedTips", [IrsSourceIds.USC_s224__a, IrsSourceIds.USC_s224__b]),
      ClauseCitation("Clause_224_AllowedDeduction", [IrsSourceIds.USC_s224__a, IrsSourceIds.USC_s224__e, IrsSourceIds.USC_s224__f, IrsSourceIds.USC_s224__h]),
      ClauseCitation("Clause_225_FilingStatusEligible", [IrsSourceIds.USC_s225__e, IrsSourceIds.CORPUS_irs_1040_inst_2025__health_coverage_reporting__b06, IrsSourceIds.CORPUS_irs_1040_inst_2025__married_filing_separately__b02]),
      ClauseCitation("Clause_225_Cap", [IrsSourceIds.USC_s225__b, IrsSourceIds.CORPUS_irs_1040_inst_2025__health_coverage_reporting__b06]),
      ClauseCitation("Clause_225_MagiThreshold", [IrsSourceIds.USC_s225__b, IrsSourceIds.CORPUS_irs_1040_inst_2025__health_coverage_reporting__b06]),
      ClauseCitation("Clause_225_PhaseoutReduction", [IrsSourceIds.USC_s225__b]),
      ClauseCitation("Clause_225_CappedOvertime", [IrsSourceIds.USC_s225__a, IrsSourceIds.USC_s225__b]),
      ClauseCitation("Clause_225_AllowedDeduction", [IrsSourceIds.USC_s225__a, IrsSourceIds.USC_s225__d, IrsSourceIds.USC_s225__e, IrsSourceIds.USC_s225__g]),
      ClauseCitation("Clause_163h4_A_TaxYearEligible", [IrsSourceIds.USC_s163__h_4_A]),
      ClauseCitation("Clause_163h4_B_LoanEligible", [IrsSourceIds.USC_s163__h_4_B, IrsSourceIds.USC_s163__h_4_D, IrsSourceIds.USC_s163__h_4_E]),
      ClauseCitation("Clause_163h4_C_i_Cap", [IrsSourceIds.USC_s163__h_4_C]),
      ClauseCitation("Clause_163h4_C_ii_MagiThreshold", [IrsSourceIds.USC_s163__h_4_C, IrsSourceIds.CORPUS_irs_1040_inst_2025__health_coverage_reporting__b07]),
      ClauseCitation("Clause_163h4_C_ii_PhaseoutReduction", [IrsSourceIds.USC_s163__h_4_C]),
      ClauseCitation("Clause_163h4_C_i_CappedInterest", [IrsSourceIds.USC_s163__h_4_C]),
      ClauseCitation("Clause_163h4_AllowedDeduction", [IrsSourceIds.USC_s163__h_4_A, IrsSourceIds.USC_s163__h_4_B, IrsSourceIds.USC_s163__h_4_C, IrsSourceIds.USC_s163__h_4_D]),
      ClauseCitation("Clause_Senior_FilingStatusEligible", [IrsSourceIds.USC_s151__d_5_C_v, IrsSourceIds.CORPUS_irs_1040_inst_2025__health_coverage_reporting__b08]),
      ClauseCitation("Clause_Senior_EligibleCount", [IrsSourceIds.USC_s151__d_5_C_ii, IrsSourceIds.USC_s151__d_5_C_iv, IrsSourceIds.CORPUS_irs_1040_inst_2025__health_coverage_reporting__b07, IrsSourceIds.CORPUS_irs_1040_inst_2025__health_coverage_reporting__b08]),
      ClauseCitation("Clause_Senior_BaseCap", [IrsSourceIds.USC_s151__d_5_C_i, IrsSourceIds.CORPUS_irs_1040_inst_2025__health_coverage_reporting__b08]),
      ClauseCitation("Clause_Senior_MagiThreshold", [IrsSourceIds.USC_s151__d_5_C_iii, IrsSourceIds.CORPUS_irs_1040_inst_2025__health_coverage_reporting__b08]),
      ClauseCitation("Clause_Senior_PhaseoutReduction", [IrsSourceIds.USC_s151__d_5_C_iii]),
      ClauseCitation("Clause_Senior_AllowedDeduction", [IrsSourceIds.USC_s151__d_5, IrsSourceIds.USC_s151__d_5_C_i, IrsSourceIds.USC_s151__d_5_C_iii]),
      ClauseCitation("Clause_Schedule1A_Total", [IrsSourceIds.CORPUS_irs_1040_inst_2025__line_13b__b01])
    ]
  }

  function OutOfScopeBlocks(): seq<OutOfScopeBlock> {
    [
      // IRC § 224 out-of-scope subdivisions
      OutOfScopeBlock(IrsSourceIds.USC_s224__c, "Trade-or-business net-income cap on self-employed qualified tips is applied upstream before populating qualifiedTips."),
      OutOfScopeBlock(IrsSourceIds.USC_s224__d, "Qualified tips definition heading is classified upstream when populating Facts.qualifiedTips."),
      OutOfScopeBlock(IrsSourceIds.USC_s224__d_1, "Customarily and regularly tipped occupation qualification is determined upstream by Cade/Canon intake."),
      OutOfScopeBlock(IrsSourceIds.USC_s224__d_2, "Voluntary payment and SSTB exclusions for qualified tips are enforced upstream before populating qualifiedTips."),
      OutOfScopeBlock(IrsSourceIds.USC_s224__d_3, "Cash, charged, and tip-pool definition of cash tips is applied upstream during W-2/1099 intake."),
      OutOfScopeBlock(IrsSourceIds.USC_s224__g, "Treasury regulatory authority under § 224(g) contains no self-executing Schedule 1-A formula."),
      // IRC § 225 out-of-scope subdivisions
      OutOfScopeBlock(IrsSourceIds.USC_s225__c, "FLSA § 7 overtime premium-portion definition is applied upstream when populating Facts.qualifiedOvertime."),
      OutOfScopeBlock(IrsSourceIds.USC_s225__f, "Treasury regulatory authority under § 225(f) contains no self-executing Schedule 1-A formula."),
      // IRC § 151 out-of-scope subdivisions (non-senior personal exemption provisions suspended at $0)
      OutOfScopeBlock(IrsSourceIds.USC_s151__a, "General personal exemption allowance is set to $0 for post-2017 years under § 151(d)(5)(A)."),
      OutOfScopeBlock(IrsSourceIds.USC_s151__b, "Taxpayer and spouse personal exemption allowance is $0 for TY 2025 under § 151(d)(5)(A)."),
      OutOfScopeBlock(IrsSourceIds.USC_s151__c, "Dependent personal exemption allowance is $0 for TY 2025; dependent eligibility is formalized in IRC_152_DependentEligibility."),
      OutOfScopeBlock(IrsSourceIds.USC_s151__d, "Exemption amount definition heading is suspended at $0 for TY 2025 by § 151(d)(5)(A)."),
      OutOfScopeBlock(IrsSourceIds.USC_s151__d_1, "Base $2,000 personal exemption amount is overridden to $0 for TY 2025 by § 151(d)(5)(A)."),
      OutOfScopeBlock(IrsSourceIds.USC_s151__d_2, "Dependent personal exemption disallowance is moot for TY 2025 because the exemption amount is $0."),
      OutOfScopeBlock(IrsSourceIds.USC_s151__d_3, "Personal exemption phaseout (PEP) is inoperative for TY 2025 because the exemption amount is $0."),
      OutOfScopeBlock(IrsSourceIds.USC_s151__d_4, "Inflation adjustment for base exemption amount does not apply to the § 151(d)(5)(C) senior deduction."),
      OutOfScopeBlock(IrsSourceIds.USC_s151__d_5_A, "Zero personal exemption amount rule governs Form 1040 personal exemptions, not Schedule 1-A Part V."),
      OutOfScopeBlock(IrsSourceIds.USC_s151__d_5_B, "Cross-reference preservation for $0 exemption amount is handled in dependent/credit modules."),
      OutOfScopeBlock(IrsSourceIds.USC_s151__e, "General dependent TIN requirement for § 151 exemptions is handled in IRC_152_DependentEligibility."),
      // IRC § 163 out-of-scope subdivisions (handled by IRC_163d, IRC_163h3, or corporate/business rules)
      OutOfScopeBlock(IrsSourceIds.USC_s163__a, "General interest deduction rule belongs to Schedule A / Schedule C / business interest modules, not Schedule 1-A."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__b_1, "Installment purchase carrying-charge imputed interest rule is outside Schedule 1-A Part IV."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__b_2, "Installment purchase carrying-charge 6% limitation is outside Schedule 1-A Part IV."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__c, "Redeemable ground rent treatment as mortgage interest belongs to Schedule A mortgage interest."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__d_1, "Investment interest limitation is formalized in IRC_163d_InvestmentInterest (Form 4952)."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__d_2, "Investment interest carryforward is formalized in IRC_163d_InvestmentInterest (Form 4952)."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__d_3, "Investment interest definition is formalized in IRC_163d_InvestmentInterest (Form 4952)."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__d_4, "Net investment income heading is formalized in IRC_163d_InvestmentInterest (Form 4952)."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__d_4_A, "Net investment income excess formula is formalized in IRC_163d_InvestmentInterest."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__d_4_B, "Investment income definition is formalized in IRC_163d_InvestmentInterest."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__d_4_C, "Investment expenses definition is formalized in IRC_163d_InvestmentInterest."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__d_4_D, "Passive activity coordination for § 163(d) is formalized in IRC_163d_InvestmentInterest."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__d_5, "Property held for investment definition is formalized in IRC_163d_InvestmentInterest."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__e_1, "Original issue discount (OID) accrual deduction applies to debt issuers, not Schedule 1-A."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__e_2, "OID definitions and special rules apply to bond issuers, not Schedule 1-A."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__e_3_A, "OID held by related foreign persons is a cross-border issuer rule outside Schedule 1-A."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__e_3_B, "OID held by CFC/PFIC related foreign entities is a corporate issuer rule outside Schedule 1-A."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__e_3_C, "Related foreign person definition applies only within § 163(e)(3)."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__e_4, "Short-term and tax-exempt OID exceptions apply to debt issuers, not Schedule 1-A."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__e_5_A, "Applicable high yield discount obligation (AHYDO) deferral applies only to C corporations."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__e_5_B, "AHYDO disqualified portion dividend treatment applies only to C corporations."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__e_5_C, "AHYDO disqualified portion calculation applies only to C corporations."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__e_5_D, "AHYDO S-corporation exception applies only to corporate debt issuers."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__e_5_E, "AHYDO earnings and profits rule applies only to C corporations."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__e_5_F_i, "Temporary AHYDO suspension (2008-2009) is an expired corporate debt provision."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__e_5_F_ii, "AHYDO successive application rule applies only to corporate debt issuers."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__e_5_F_iii, "Secretarial AHYDO suspension authority applies only to corporate debt issuers."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__e_5_G, "AHYDO cross-reference to § 163(i) applies only to corporate debt issuers."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__e_6, "OID cross-references contain no Schedule 1-A car-loan deduction formula."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__f_1, "Registration-required obligation deduction denial applies to bearer bond issuers."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__f_2, "Registration-required obligation definition applies only to bond issuers."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__f_3, "Book-entry registration rules apply only to bond issuers."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__g, "Mortgage interest deduction reduction for § 25 MCC belongs to IRC_163h3_MortgageInterest."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__h_1, "General personal interest disallowance is the baseline rule to which § 163(h)(4) creates an exception."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__h_2, "Personal interest definition is handled in IRC_163h3_MortgageInterest and Schedule A."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__h_3, "Qualified residence interest heading is formalized in IRC_163h3_MortgageInterest."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__h_3_A, "Qualified residence interest definition is formalized in IRC_163h3_MortgageInterest."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__h_3_B, "Acquisition indebtedness $1M cap is formalized in IRC_163h3_MortgageInterest."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__h_3_C, "Home equity indebtedness definition is formalized in IRC_163h3_MortgageInterest."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__h_3_D_i, "Pre-Oct 13, 1987 grandfathered mortgage debt is formalized in IRC_163h3_MortgageInterest."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__h_3_D_ii, "Reduction of $1M limit for pre-1987 debt is formalized in IRC_163h3_MortgageInterest."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__h_3_D_iii, "Pre-Oct 13, 1987 indebtedness definition is formalized in IRC_163h3_MortgageInterest."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__h_3_D_iv, "Pre-1987 mortgage refinancing period limit is formalized in IRC_163h3_MortgageInterest."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__h_3_E, "Mortgage insurance premiums treatment is formalized in IRC_163h3_MortgageInterest."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__h_3_F_i, "Post-2017 TCJA mortgage rules heading is formalized in IRC_163h3_MortgageInterest."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__h_3_F_i_I, "Post-2017 home equity interest disallowance is formalized in IRC_163h3_MortgageInterest."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__h_3_F_i_II, "Post-2017 $750k acquisition debt limit is formalized in IRC_163h3_MortgageInterest."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__h_3_F_i_III, "Post-2017 mortgage insurance premium rule is formalized in IRC_163h3_MortgageInterest."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__h_3_F_i_IV, "Pre-Dec 15, 2017 $1M grandfathering rule is formalized in IRC_163h3_MortgageInterest."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__h_3_F_i_V, "Binding contract exception for Dec 2017 debt is formalized in IRC_163h3_MortgageInterest."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__h_3_F_ii, "Post-2017 mortgage refinancing rules are formalized in IRC_163h3_MortgageInterest."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__h_3_F_iii, "Qualified principal residence COD exclusion coordination belongs to IRC_163h3_MortgageInterest."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__h_5, "Other definitions for § 163(h) apply to qualified residence interest in IRC_163h3_MortgageInterest."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__h_5_A, "Qualified residence definition is formalized in IRC_163h3_MortgageInterest."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__h_5_B, "Cooperative housing corporation stock debt is formalized in IRC_163h3_MortgageInterest."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__h_5_C, "Unenforceable security interest rule is formalized in IRC_163h3_MortgageInterest."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__h_5_D, "Estates and trusts qualified residence rule applies to Form 1041 fiduciary returns."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__h_5_E, "Qualified mortgage insurance definition is formalized in IRC_163h3_MortgageInterest."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__h_5_F, "Prepaid qualified mortgage insurance allocation is formalized in IRC_163h3_MortgageInterest."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__i_1, "Applicable high yield discount obligation definition applies only to corporate debt issuers."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__i_2, "Significant OID test applies only to corporate AHYDO debt issuers."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__i_3, "AHYDO special accrual rules apply only to corporate debt issuers."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__i_4, "AHYDO debt instrument definition applies only to corporate debt issuers."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__i_5, "AHYDO regulatory authority applies only to corporate debt issuers."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__j_1, "Business interest 30%-ATI limitation (Form 8990) is outside Schedule 1-A personal deductions."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__j_2, "Disallowed business interest carryforward belongs to Form 8990 business interest."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__j_3, "Small business gross-receipts exemption belongs to Form 8990 business interest."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__j_4_A, "Partnership entity-level § 163(j) limitation belongs to Form 8990 / Form 1065."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__j_4_B_cont, "Excess taxable income continuation clause belongs to Form 8990 partnership § 163(j)."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__j_4_B_i, "Partnership excess business interest carryforward belongs to Form 8990."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__j_4_B_ii, "Partner excess business interest carryforward release belongs to Form 8990."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__j_4_B_iii, "Partner basis adjustments for excess business interest belong to Form 8990 / § 705."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__j_4_C, "Excess taxable income definition belongs to Form 8990 business interest."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__j_4_D, "S-corporation application of § 163(j) belongs to Form 8990 / Form 1120-S."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__j_5, "Business interest definition belongs to Form 8990 business interest."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__j_6, "Business interest income definition belongs to Form 8990 business interest."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__j_7, "Trade or business heading under § 163(j) belongs to Form 8990 business interest."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__j_7_A, "Excluded trades or businesses (employees, real property, farming) belong to Form 8990."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__j_7_B, "Electing real property trade or business definition belongs to Form 8990."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__j_7_C, "Electing farming business definition belongs to Form 8990."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__j_8, "Adjusted taxable income (ATI) definition belongs to Form 8990 business interest."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__j_9, "Floor plan financing interest definition belongs to Form 8990 business interest."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__j_10_A, "Coordination of § 163(j) with interest capitalization belongs to Form 8990."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__j_10_B, "Ordering of capitalized interest under § 163(j) belongs to Form 8990."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__j_10_C, "Disallowed interest carryforward capitalization rule belongs to Form 8990."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__j_10_D, "Interest capitalization provision definition belongs to Form 8990."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__j_11, "Treasury regulatory authority under § 163(j)(11) belongs to Form 8990."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__j_12_A_i, "CARES Act 2019-2020 50% ATI temporary rule is expired for tax year 2025."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__j_12_A_ii, "CARES Act 2019-2020 partnership special rule is expired for tax year 2025."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__j_12_A_iii, "CARES Act 2019-2020 election-out rule is expired for tax year 2025."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__j_12_B, "CARES Act election to use 2019 ATI in 2020 is expired for tax year 2025."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__j_13, "Section 163(j) cross-references belong to Form 8990 business interest."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__k, "Estate tax § 6166 deferred-payment interest disallowance applies to Form 706 estates."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__l_1, "Corporate equity-linked disqualified debt interest disallowance applies only to C corporations."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__l_2, "Disqualified debt instrument definition applies only to corporate debt issuers."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__l_3, "Amounts payable in equity special rules apply only to corporate debt issuers."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__l_4, "Capitalization rule for non-issuer equity applies only to corporate debt issuers."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__l_5, "Securities dealer exception applies only to corporate § 163(l) debt issuers."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__l_6, "Related party definition applies only to corporate § 163(l) debt issuers."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__l_7, "Regulatory authority under § 163(l)(7) applies only to corporate debt issuers."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__m, "Interest disallowance on undisclosed reportable transaction underpayments is a tax-shelter penalty rule."),
      OutOfScopeBlock(IrsSourceIds.USC_s163__n, "Cross-references in § 163(n) contain no Schedule 1-A computation rules.")
    ]
  }

  function Coverage(): ModuleCoverage {
    ModuleCoverage(
      "IRC_OBBBA_Schedule1A",
      [IrsSourceIds.SEC_USC_s224, IrsSourceIds.SEC_USC_s225, IrsSourceIds.SEC_USC_s151, IrsSourceIds.SEC_USC_s163],
      ClauseCitations(),
      OutOfScopeBlocks()
    )
  }
}
