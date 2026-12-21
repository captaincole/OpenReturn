/*
 * California R&TC § 17043 — Mental Health Services Tax
 * (Renamed "Behavioral Health Services Tax" on 2025 Form 540, Line 62)
 *
 * Strictly blind Pass-1 formalization from:
 *   formal/dafny/packets/ca/CA_RTC_17043_MentalHealthTax.md
 *
 * Scope & Packet Notes:
 *   - Models CA Form 540 (resident) Line 62 and its Line 48 / Line 64
 *     interaction from verbatim R&TC § 17043(a)-(c) and 2025 FTB Form 540
 *     face/instructions.
 *   - Fixed $1,000,000 threshold for taxable years >= 2005; NOT indexed
 *     for inflation; applies uniformly to all filing statuses (Single, MFJ,
 *     MFS, HOH, QSS) per § 17043(c)(2)-(3) (neither doubled to $2,000,000
 *     for MFJ nor halved to $500,000 for MFS).
 *   - Credits under § 17039 do NOT reduce this tax per § 17043(c)(1);
 *     Form 540 Line 62 is added after Line 48 (tax after credits) into Line 64.
 *   - Form 540NR (nonresident/part-year resident) face/instructions and the
 *     verbatim text of § 17041(b)/(d), § 17039, § 17045, and § 18401 are NOT
 *     in the packet; no ungrounded Form 540NR proration formula is invented.
 *   - Form 540 Line 61 (AMT, which has an unrelated $1,000,000 business gross
 *     receipts threshold) and voluntary contribution code 439 are distinct
 *     from § 17043 and are not computed here.
 *   - Rename note: R&TC § 17043(a) does not state a short title; the 2025
 *     Form 540 labels Line 62 "Behavioral Health Services Tax" rather than
 *     "Mental Health Services Tax" ($0 tax difference).
 *
 * Exact integer arithmetic only — zero floats (`real`), zero `assume`,
 * zero `{:verify false}`, zero `expect`.
 */

include "../shared/TaxCore.dfy"
include "CaSourceIds.dfy"

module CA_RTC_17043_MentalHealthTax {
  import opened TaxCore
  import CaSourceIds

  const MODULE_NAME: string := "CA_RTC_17043_MentalHealthTax"
  const STATUTE_ID: string := "CA R&TC § 17043"

  // `ca-rtc-2025::sec::s17043::a`
  // "(a) For each taxable year beginning on or after January 1, 2005..."
  const FIRST_EFFECTIVE_TAX_YEAR: int := 2005

  // `ca-rtc-2025::sec::s17043::a`
  // "...in excess of one million dollars ($1,000,000)."
  // `ca-540-inst-2025::sec::line-62-behavioral-health-services-tax::b01`
  // "2. Less: $(1,000,000)"
  const THRESHOLD_DOLLARS: Dollars := 1_000_000

  // `ca-rtc-2025::sec::s17043::a`
  // "...at the rate of 1 percent..."
  // `ca-540-inst-2025::sec::line-62-behavioral-health-services-tax::b01`
  // "4. Tax rate – 1%: .01"
  const TAX_RATE_BPS: BasisPoints := 100
  const TAX_RATE_DENOM: int := 100

  // =========================================================================
  // Policy & Conflict / Ambiguity Annotation (single source of truth)
  // =========================================================================

  datatype RoundingMode =
    | RoundHalfUp
    | TruncateFloor

  /*
   * Scenario 4 (Ambiguous Wording — single text, two plausible readings):
   * Neither R&TC § 17043(a) nor 2025 Form 540 Line 62 instructions specify
   * whether multiplying excess taxable income by 0.01 rounds half-up or
   * truncates down to whole dollars. The instructions say only "compute the
   * Behavioral Health Services Tax using whole dollars only".
   */
  const ACTIVE_ROUNDING_RULE: RuleChoice<RoundingMode> := RuleChoice(
    id := "CA17043-ROUNDING",
    chosen := RoundHalfUp,
    rejected := TruncateFloor,
    chosenSource := CaSourceIds.CORPUS_ca_540_inst_2025__line_62_behavioral_health_services_tax__b01,
    rejectedSource := CaSourceIds.CORPUS_ca_540_inst_2025__line_62_behavioral_health_services_tax__b01,
    reason := "FTB 2025 Form 540 Line 62 instructions require 'whole dollars only' when multiplying excess taxable income by 1% (.01) without specifying half-up vs floor truncation, and R&TC § 17043(a) is silent on rounding. Half-up (RoundRatio) is selected as the standard whole-dollar tax rounding convention; the two readings diverge by exactly $1 when (excess mod 100) >= 50."
  )

  function RoundingModeLabel(m: RoundingMode): string {
    match m
    case RoundHalfUp => "RoundHalfUp (RoundRatio(excess, 100))"
    case TruncateFloor => "TruncateFloor (FloorDiv(excess, 100))"
  }

  function ConflictRecord(): RuleConflictRecord {
    RuleConflictRecord(
      id := ACTIVE_ROUNDING_RULE.id,
      moduleName := MODULE_NAME,
      kind := "choice",
      chosenLabel := RoundingModeLabel(ACTIVE_ROUNDING_RULE.chosen),
      rejectedLabel := RoundingModeLabel(ACTIVE_ROUNDING_RULE.rejected),
      chosenSource := ACTIVE_ROUNDING_RULE.chosenSource,
      rejectedSource := ACTIVE_ROUNDING_RULE.rejectedSource,
      whenScope := "taxYear >= 2005 && taxableIncome > $1,000,000 && (taxableIncome - $1,000,000) % 100 >= 50",
      reason := ACTIVE_ROUNDING_RULE.reason
    )
  }

  function ConflictRecords(): seq<RuleConflictRecord> {
    [ConflictRecord()]
  }

  datatype Policy = Policy(
    rounding: RoundingMode
  )

  const DEFAULT_POLICY: Policy := Policy(
    rounding := ACTIVE_ROUNDING_RULE.chosen
  )

  // =========================================================================
  // Inputs (Facts) & Completed Return Snapshot
  // =========================================================================

  datatype Facts = Facts(
    taxYear: int,
    filingStatus: FilingStatus,
    caTaxableIncome: Dollars,        // Form 540 Line 19 (whole dollars)
    line35TaxBeforeCredits: Dollars, // Form 540 Line 35 (total tax before credits)
    line47TotalCredits: Dollars,     // Form 540 Line 47 (§ 17039 credits; barred from § 17043)
    line61Amt: Dollars,              // Form 540 Line 61 (AMT; pass-through for Line 64)
    line63OtherTaxes: Dollars        // Form 540 Line 63 (other taxes & recapture; pass-through for Line 64)
  )

  datatype ReturnSnapshot = ReturnSnapshot(
    line48TaxAfterCredits: Dollars,  // Form 540 Line 48
    line62MentalHealthTax: Dollars,  // Form 540 Line 62 (Behavioral Health Services Tax)
    line64TotalTax: Dollars          // Form 540 Line 64
  )

  // =========================================================================
  // Clause-Atomic Statutory Rules (with verbatim packet block_id citations)
  // =========================================================================

  // `ca-rtc-2025::sec::s17043::a`
  // "(a) For each taxable year beginning on or after January 1, 2005..."
  predicate Clause_17043_a_IsEffectiveTaxYear(taxYear: int) {
    taxYear >= FIRST_EFFECTIVE_TAX_YEAR
  }

  // `ca-rtc-2025::sec::s17043::b`
  // "(b) For purposes of applying Part 10.2 (commencing with Section 18401)
  //  of Division 2, the tax imposed under this section shall be treated as if
  //  imposed under Section 17041."
  predicate Clause_17043_b_AdministeredAs17041() {
    true
  }

  // `ca-rtc-2025::sec::s17043::a`
  // "...in excess of one million dollars ($1,000,000)."
  // `ca-rtc-2025::sec::s17043::c`
  // "(2) The provisions of Section 17041, relating to filing status and
  //  recomputation of the income tax brackets.
  //  (3) The provisions of Section 17045, relating to joint returns."
  // Because § 17041 (filing status / bracket indexing) and § 17045 (joint
  // returns) do not apply, every filing status uses the fixed $1,000,000
  // threshold (no MFJ doubling to $2,000,000, no MFS halving to $500,000,
  // no inflation indexing).
  function Clause_17043_c_ThresholdForStatus(fs: FilingStatus): Dollars {
    match fs
    case Single => THRESHOLD_DOLLARS
    case MFJ => THRESHOLD_DOLLARS
    case MFS => THRESHOLD_DOLLARS
    case HOH => THRESHOLD_DOLLARS
    case QSS => THRESHOLD_DOLLARS
  }

  // `ca-rtc-2025::sec::s17043::a`
  // `ca-540-inst-2025::sec::line-62-behavioral-health-services-tax::b01`
  // "If your taxable income is more than $1,000,000..."
  predicate Clause_17043_a_ExceedsThreshold(taxableIncome: Dollars, fs: FilingStatus) {
    taxableIncome > Clause_17043_c_ThresholdForStatus(fs)
  }

  // `ca-rtc-2025::sec::s17043::a`
  // "...that portion of a taxpayer's taxable income in excess of one million dollars ($1,000,000)."
  // `ca-540-inst-2025::sec::line-62-behavioral-health-services-tax::b01`
  // Steps 1-3: "1. Taxable income from Form 540, line 19. 2. Less: $(1,000,000) 3. Subtotal"
  function Clause_17043_a_ExcessIncome(taxableIncome: Dollars, fs: FilingStatus): Dollars {
    Pos(taxableIncome - Clause_17043_c_ThresholdForStatus(fs))
  }

  // `ca-rtc-2025::sec::s17043::a`
  // "...at the rate of 1 percent..."
  // `ca-540-inst-2025::sec::line-62-behavioral-health-services-tax::b01`
  // Steps 4-5: "4. Tax rate – 1%: .01  5. Behavioral Health Services Tax – Multiply line 3 by line 4."
  function Clause_17043_a_ApplyRateWithMode(excessIncome: Dollars, mode: RoundingMode): Dollars
    requires excessIncome >= 0
  {
    match mode
    case RoundHalfUp => RoundRatio(excessIncome, TAX_RATE_DENOM)
    case TruncateFloor => FloorDiv(excessIncome, TAX_RATE_DENOM)
  }

  // `ca-rtc-2025::sec::s17043::a` & `ca-rtc-2025::sec::s17043::b`
  // Combines effective-year gate, § 17041 administration, fixed threshold, excess income, and 1% rate.
  function Clause_17043_a_SurtaxForMode(f: Facts, mode: RoundingMode): Dollars {
    if !Clause_17043_a_IsEffectiveTaxYear(f.taxYear) || !Clause_17043_b_AdministeredAs17041() then 0
    else if !Clause_17043_a_ExceedsThreshold(f.caTaxableIncome, f.filingStatus) then 0
    else Clause_17043_a_ApplyRateWithMode(
      Clause_17043_a_ExcessIncome(f.caTaxableIncome, f.filingStatus),
      mode
    )
  }

  // `ca-rtc-2025::sec::s17043::c`
  // "(c) The following shall not apply to the tax imposed by this section:
  //  (1) The provisions of Section 17039, relating to the allowance of credits."
  // Line 47 credits are explicitly ignored when determining Line 62.
  function Clause_17043_c1_CreditsDisallowed(f: Facts, mode: RoundingMode): Dollars {
    Clause_17043_a_SurtaxForMode(f, mode)
  }

  // Expected Form 540 Line 62 under a given rounding policy.
  function Clause_17043_ExpectedLine62(f: Facts, p: Policy): Dollars {
    Clause_17043_c1_CreditsDisallowed(f, p.rounding)
  }

  // `ca-540-face-2025::sec::face-page-3::b01`
  // "48 Subtract line 47 from line 35. If less than zero, enter -0-"
  function Clause_540_Line48_TaxAfterCredits(f: Facts): Dollars {
    Pos(f.line35TaxBeforeCredits - f.line47TotalCredits)
  }

  // `ca-540-face-2025::sec::face-page-3::b01`
  // "64 Add line 48, line 61, line 62, and line 63. This is your total tax."
  // Note: Line 62 is added AFTER Line 48 (after credits), reinforcing § 17043(c)(1).
  function Clause_540_Line64_TotalTax(f: Facts, p: Policy): Dollars {
    Clause_540_Line48_TaxAfterCredits(f)
      + f.line61Amt
      + Clause_17043_ExpectedLine62(f, p)
      + f.line63OtherTaxes
  }

  function ExpectedReturn(f: Facts, p: Policy): ReturnSnapshot {
    ReturnSnapshot(
      line48TaxAfterCredits := Clause_540_Line48_TaxAfterCredits(f),
      line62MentalHealthTax := Clause_17043_ExpectedLine62(f, p),
      line64TotalTax := Clause_540_Line64_TotalTax(f, p)
    )
  }

  // =========================================================================
  // Declarative Compliance Predicate & Runtime Checker
  // =========================================================================

  predicate ReturnObeys_CA17043(f: Facts, r: ReturnSnapshot, p: Policy) {
    && r.line48TaxAfterCredits == Clause_540_Line48_TaxAfterCredits(f)
    && r.line62MentalHealthTax == Clause_17043_ExpectedLine62(f, p)
    && r.line64TotalTax == Clause_540_Line64_TotalTax(f, p)
  }

  predicate ReturnObeys_CA17043_Default(f: Facts, r: ReturnSnapshot) {
    ReturnObeys_CA17043(f, r, DEFAULT_POLICY)
  }

  function CheckEq(
    clause: string,
    reason: string,
    expected: Dollars,
    actual: Dollars
  ): seq<ClauseViolation> {
    if expected == actual then []
    else [ClauseViolation(STATUTE_ID, clause, reason, expected, actual)]
  }

  function CheckCond(
    ok: bool,
    clause: string,
    reason: string,
    expected: Dollars,
    actual: Dollars
  ): seq<ClauseViolation> {
    if ok then []
    else [ClauseViolation(STATUTE_ID, clause, reason, expected, actual)]
  }

  function Check_CA17043(f: Facts, r: ReturnSnapshot, p: Policy): seq<ClauseViolation> {
    var exp48 := Clause_540_Line48_TaxAfterCredits(f);
    var exp62 := Clause_17043_ExpectedLine62(f, p);
    var exp64 := Clause_540_Line64_TotalTax(f, p);
    CheckEq(
      "540-Line48",
      "Line 48 must equal Max(0, Line 35 - Line 47) per Form 540 face",
      exp48,
      r.line48TaxAfterCredits
    )
    + CheckEq(
      "17043(a)-Line62",
      "Line 62 Behavioral Health Services Tax must equal 1% of CA taxable income in excess of $1,000,000 (for tax years >= 2005, unreduced by § 17039 credits)",
      exp62,
      r.line62MentalHealthTax
    )
    + CheckEq(
      "540-Line64",
      "Line 64 total tax must equal Line 48 + Line 61 + Line 62 + Line 63 per Form 540 face",
      exp64,
      r.line64TotalTax
    )
  }

  function Check_CA17043_Default(f: Facts, r: ReturnSnapshot): seq<ClauseViolation> {
    Check_CA17043(f, r, DEFAULT_POLICY)
  }

  // =========================================================================
  // Statutory Subdivision Coverage & Compiled Citations
  // =========================================================================

  function ClauseCitations(): seq<TaxCore.ClauseCitation> {
    [
      ClauseCitation("Clause_17043_a_IsEffectiveTaxYear", [
        CaSourceIds.CA_RTC_s17043__a
      ]),
      ClauseCitation("Clause_17043_b_AdministeredAs17041", [
        CaSourceIds.CA_RTC_s17043__b
      ]),
      ClauseCitation("Clause_17043_c_ThresholdForStatus", [
        CaSourceIds.CA_RTC_s17043__a,
        CaSourceIds.CA_RTC_s17043__c
      ]),
      ClauseCitation("Clause_17043_a_ExceedsThreshold", [
        CaSourceIds.CA_RTC_s17043__a,
        CaSourceIds.CORPUS_ca_540_inst_2025__line_62_behavioral_health_services_tax__b01
      ]),
      ClauseCitation("Clause_17043_a_ExcessIncome", [
        CaSourceIds.CA_RTC_s17043__a,
        CaSourceIds.CORPUS_ca_540_inst_2025__line_62_behavioral_health_services_tax__b01
      ]),
      ClauseCitation("Clause_17043_a_ApplyRateWithMode", [
        CaSourceIds.CA_RTC_s17043__a,
        CaSourceIds.CORPUS_ca_540_inst_2025__line_62_behavioral_health_services_tax__b01
      ]),
      ClauseCitation("Clause_17043_a_SurtaxForMode", [
        CaSourceIds.CA_RTC_s17043__a,
        CaSourceIds.CA_RTC_s17043__b
      ]),
      ClauseCitation("Clause_17043_c1_CreditsDisallowed", [
        CaSourceIds.CA_RTC_s17043__c
      ]),
      ClauseCitation("Clause_17043_ExpectedLine62", [
        CaSourceIds.CA_RTC_s17043__a,
        CaSourceIds.CA_RTC_s17043__c,
        CaSourceIds.CORPUS_ca_540_inst_2025__line_62_behavioral_health_services_tax__b01
      ]),
      ClauseCitation("Clause_540_Line48_TaxAfterCredits", [
        CaSourceIds.CORPUS_ca_540_face_2025__face_page_3__b01
      ]),
      ClauseCitation("Clause_540_Line64_TotalTax", [
        CaSourceIds.CORPUS_ca_540_face_2025__face_page_3__b01,
        CaSourceIds.CA_RTC_s17043__c
      ])
    ]
  }

  function Coverage(): TaxCore.ModuleCoverage {
    ModuleCoverage(
      moduleName := MODULE_NAME,
      coveredSections := [CaSourceIds.SEC_CA_RTC_s17043],
      clauseCitations := ClauseCitations(),
      outOfScope := []
    )
  }

  // =========================================================================
  // Machine-Checked Z3 Theorems (Lemmas)
  // =========================================================================

  // 1. Soundness & completeness of the runtime checker.
  lemma CA17043_CheckerSound(f: Facts, r: ReturnSnapshot, p: Policy)
    ensures |Check_CA17043(f, r, p)| == 0 <==> ReturnObeys_CA17043(f, r, p)
  {}

  lemma CA17043_DefaultCheckerSound(f: Facts, r: ReturnSnapshot)
    ensures |Check_CA17043_Default(f, r)| == 0 ==> ReturnObeys_CA17043_Default(f, r)
  {
    CA17043_CheckerSound(f, r, DEFAULT_POLICY);
  }

  // 2. Uniqueness (zero loophole): a valid return snapshot is uniquely determined.
  lemma CA17043_Unique(f: Facts, r1: ReturnSnapshot, r2: ReturnSnapshot, p: Policy)
    requires ReturnObeys_CA17043(f, r1, p)
    requires ReturnObeys_CA17043(f, r2, p)
    ensures r1 == r2
    ensures r1 == ExpectedReturn(f, p)
  {}

  // 3. Non-negativity / statutory lower bound.
  lemma CA17043_NonNegative(f: Facts, p: Policy)
    ensures Clause_17043_ExpectedLine62(f, p) >= 0
    ensures Clause_540_Line48_TaxAfterCredits(f) >= 0
  {
    if Clause_17043_a_IsEffectiveTaxYear(f.taxYear)
      && Clause_17043_a_ExceedsThreshold(f.caTaxableIncome, f.filingStatus)
    {
      var excess := Clause_17043_a_ExcessIncome(f.caTaxableIncome, f.filingStatus);
      match p.rounding {
        case RoundHalfUp => RoundRatioNonNeg(excess, TAX_RATE_DENOM);
        case TruncateFloor => assert FloorDiv(excess, TAX_RATE_DENOM) >= 0;
      }
    }
  }

  // 4. Zero at or below $1,000,000 (for all filing statuses & rounding modes).
  lemma CA17043_ZeroAtOrBelowMillion(f: Facts, p: Policy)
    requires f.caTaxableIncome <= 1_000_000
    ensures Clause_17043_ExpectedLine62(f, p) == 0
  {}

  // 5. Zero for taxable years before 2005.
  lemma CA17043_ZeroBefore2005(f: Facts, p: Policy)
    requires f.taxYear < 2005
    ensures Clause_17043_ExpectedLine62(f, p) == 0
  {}

  // 6. Monotonicity in CA taxable income (across any filing statuses).
  lemma CA17043_Monotone(f1: Facts, f2: Facts, p: Policy)
    requires f1.taxYear == f2.taxYear
    requires f1.caTaxableIncome <= f2.caTaxableIncome
    ensures Clause_17043_ExpectedLine62(f1, p) <= Clause_17043_ExpectedLine62(f2, p)
  {
    if Clause_17043_a_IsEffectiveTaxYear(f1.taxYear) {
      var e1 := Clause_17043_a_ExcessIncome(f1.caTaxableIncome, f1.filingStatus);
      var e2 := Clause_17043_a_ExcessIncome(f2.caTaxableIncome, f2.filingStatus);
      assert e1 <= e2;
      match p.rounding {
        case RoundHalfUp => RoundRatioMonotone(e1, e2, TAX_RATE_DENOM);
        case TruncateFloor => assert e1 / TAX_RATE_DENOM <= e2 / TAX_RATE_DENOM;
      }
      CA17043_NonNegative(f2, p);
    }
  }

  // 7. Exact 1% marginal slope above $1,000,000 (exact $k per $100*k excess increment).
  lemma CA17043_ExactMarginalSlopeAboveMillion(
    f: Facts,
    p: Policy,
    hundredDollarSteps: int
  )
    requires f.taxYear >= 2005
    requires f.caTaxableIncome >= 1_000_000
    requires hundredDollarSteps >= 0
    ensures Clause_17043_ExpectedLine62(
      f.(caTaxableIncome := f.caTaxableIncome + 100 * hundredDollarSteps),
      p
    ) == Clause_17043_ExpectedLine62(f, p) + hundredDollarSteps
  {
    var f2 := f.(caTaxableIncome := f.caTaxableIncome + 100 * hundredDollarSteps);
    var e1 := f.caTaxableIncome - 1_000_000;
    var e2 := e1 + 100 * hundredDollarSteps;
    assert e1 >= 0 && e2 >= 0;
    match p.rounding {
      case RoundHalfUp => {
        var n1 := 2 * e1 + 100;
        var n2 := 2 * e2 + 100;
        assert n2 == n1 + 200 * hundredDollarSteps;
        assert n2 / 200 == n1 / 200 + hundredDollarSteps;
      }
      case TruncateFloor => {
        assert e2 / 100 == e1 / 100 + hundredDollarSteps;
      }
    }
  }

  // 8. Smooth $1-increment bound above $1,000,000 (tax rises by 0 or 1 dollar, no cliff).
  lemma CA17043_DollarStepBound(f: Facts, p: Policy)
    requires f.taxYear >= 2005
    requires f.caTaxableIncome >= 1_000_000
    ensures
      var t1 := Clause_17043_ExpectedLine62(f, p);
      var t2 := Clause_17043_ExpectedLine62(f.(caTaxableIncome := f.caTaxableIncome + 1), p);
      t1 <= t2 <= t1 + 1
  {
    var f2 := f.(caTaxableIncome := f.caTaxableIncome + 1);
    CA17043_Monotone(f, f2, p);
    var e1 := f.caTaxableIncome - 1_000_000;
    var e2 := e1 + 1;
    match p.rounding {
      case RoundHalfUp => {
        var n1 := 2 * e1 + 100;
        var n2 := 2 * e2 + 100;
        assert n2 == n1 + 2;
        assert n2 / 200 <= n1 / 200 + 1;
      }
      case TruncateFloor => {
        assert e2 / 100 <= e1 / 100 + 1;
      }
    }
  }

  // 9. Uniform threshold across all filing statuses (§ 17043(c)(2)-(3)).
  lemma CA17043_ThresholdUniformAcrossStatuses(
    fs1: FilingStatus,
    fs2: FilingStatus,
    f: Facts,
    p: Policy
  )
    ensures Clause_17043_c_ThresholdForStatus(fs1) == 1_000_000
    ensures Clause_17043_c_ThresholdForStatus(fs1) == Clause_17043_c_ThresholdForStatus(fs2)
    ensures Clause_17043_ExpectedLine62(f.(filingStatus := fs1), p)
         == Clause_17043_ExpectedLine62(f.(filingStatus := fs2), p)
  {}

  // 10. MFJ boundary proof: threshold is NOT doubled to $2,000,000.
  lemma CA17043_MfjNotDoubledAt1_5M(p: Policy)
    ensures Clause_17043_ExpectedLine62(
      Facts(2025, MFJ, 1_500_000, 0, 0, 0, 0),
      p
    ) == 5_000
  {}

  // 11. MFS boundary proof: threshold is NOT halved to $500,000.
  lemma CA17043_MfsNotHalvedAt750k(p: Policy)
    ensures Clause_17043_ExpectedLine62(
      Facts(2025, MFS, 750_000, 0, 0, 0, 0),
      p
    ) == 0
  {}

  // 12. § 17043(c)(1): credits do not reduce Line 62 (even if credits > Line 35).
  lemma CA17043_CreditsDoNotReduceSurtax(f: Facts, altCredits: Dollars, p: Policy)
    ensures Clause_17043_ExpectedLine62(f.(line47TotalCredits := altCredits), p)
         == Clause_17043_ExpectedLine62(f, p)
  {}

  // 13. Line 64 ordering: even full credits wipe out Line 48 only, never Line 62.
  lemma CA17043_CreditsCannotOffsetLine62InTotalTax(f: Facts, p: Policy)
    requires f.line61Amt >= 0 && f.line63OtherTaxes >= 0
    ensures Clause_540_Line64_TotalTax(f, p) >= Clause_17043_ExpectedLine62(f, p)
  {}

  // 14. RuleChoice divergence proof: RoundHalfUp vs TruncateFloor diverge at $1,000,050.
  lemma CA17043_RoundingDivergesAt1_000_050()
    ensures
      var f := Facts(2025, Single, 1_000_050, 0, 0, 0, 0);
      var chosenTax := Clause_17043_ExpectedLine62(f, Policy(ACTIVE_ROUNDING_RULE.chosen));
      var rejectedTax := Clause_17043_ExpectedLine62(f, Policy(ACTIVE_ROUNDING_RULE.rejected));
      chosenTax == 1 && rejectedTax == 0 && chosenTax != rejectedTax
  {}

  // 15. RuleChoice conflict-zone boundary proof: both readings agree outside
  //     (excess mod 100 >= 50), including <= $1,000,000 and exact $100 multiples.
  lemma CA17043_RoundingAgreesOutsideHalfDollarZone(f: Facts)
    requires f.taxYear < 2005
          || f.caTaxableIncome <= 1_000_000
          || (f.caTaxableIncome - 1_000_000) % 100 < 50
    ensures Clause_17043_ExpectedLine62(f, Policy(ACTIVE_ROUNDING_RULE.chosen))
         == Clause_17043_ExpectedLine62(f, Policy(ACTIVE_ROUNDING_RULE.rejected))
  {
    if f.taxYear >= 2005 && f.caTaxableIncome > 1_000_000 {
      var e := f.caTaxableIncome - 1_000_000;
      var q := e / 100;
      var rem := e % 100;
      assert e == 100 * q + rem;
      assert 0 <= rem < 50;
      assert (2 * e + 100) / 200 == q;
    }
  }

  // 16. RuleChoice global bound: RoundHalfUp and TruncateFloor differ by 0 or $1.
  lemma CA17043_RoundingDiffAtMostOneDollar(f: Facts)
    ensures
      var hi := Clause_17043_ExpectedLine62(f, Policy(RoundHalfUp));
      var lo := Clause_17043_ExpectedLine62(f, Policy(TruncateFloor));
      0 <= hi - lo <= 1
  {
    if f.taxYear >= 2005 && f.caTaxableIncome > 1_000_000 {
      var e := f.caTaxableIncome - 1_000_000;
      var q := e / 100;
      var rem := e % 100;
      assert e == 100 * q + rem;
      assert 0 <= rem < 100;
      if rem < 50 {
        assert (2 * e + 100) / 200 == q;
      } else {
        assert (2 * e + 100) / 200 == q + 1;
      }
    }
  }
}
