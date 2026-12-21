/*
 * California R&TC § 17041(b), (d), (i) & § 17055 — Nonresident and Part-Year
 * Resident Tax Ratio ("California Method", Form 540NR, TY 2025).
 *
 * Strictly blind Pass-1 formalization derived solely from:
 *   - packets/ca/CA_RTC_17041_NR_NonresidentRatio.md
 *   - shared/TaxCore.dfy
 *   - CONFLICTS.md
 *
 * Exact integer arithmetic only (`Dollars`, `Cents`, `BasisPoints`).
 * Zero floating-point numbers, zero `assume`, zero `{:verify false}`, zero `expect`.
 *
 * Key packet omissions noted for downstream review (exposed as typed Facts where needed):
 *   1. Verbatim § 17041(i) and § 17301.5 text (implemented via Schedule CA Part IV).
 *   2. 2025 California Tax Table (pp. 71-75) for line 19 <= $100,000; Tax Rate Schedules
 *      X, Y, Z are used here as exact statutory schedules.
 *   3. AGI Limitation Worksheet lines a-i and base exemption credit amounts (§ 17054/17054.1);
 *      lines j-o are formalized directly using `agiWorksheetLineE` and `agiWorksheetLineI`.
 *   4. FTB 3800 (kiddie tax) and FTB 3803 (parent's election) calculations.
 *   5. Form 540NR line 36 does not state a decimal rounding precision in the packet;
 *      modeled as `ACTIVE_TAX_RATE_PRECISION_RULE`.
 */

include "../shared/TaxCore.dfy"
include "CaSourceIds.dfy"

module CA_RTC_17041_NR_NonresidentRatio {
  import opened TaxCore
  import CaSourceIds

  // ---------------------------------------------------------------------------
  // Constants — 2025 California Form 540NR
  // ---------------------------------------------------------------------------

  // Source: ca-540nr-booklet-2025::sec::ca-amounts-4::b10
  const CA_STD_DED_SINGLE_MFS: Dollars := 5706
  const CA_STD_DED_MFJ_HOH_QSS: Dollars := 11412

  // Source: ca-540nr-booklet-2025::sec::line-39-ca-prorated-exemption-credits::b01
  const CA_EXEMPT_THRESHOLD_SINGLE_MFS: Dollars := 252203
  const CA_EXEMPT_THRESHOLD_MFJ_QSS: Dollars := 504411
  const CA_EXEMPT_THRESHOLD_HOH: Dollars := 378310

  // Source: ca-540nr-booklet-2025::sec::line-51-credit-for-joint-custody-head-of-household::b02
  const CA_JOINT_CUSTODY_HOH_RATE_PCT: int := 30
  const CA_JOINT_CUSTODY_HOH_MAX: Dollars := 610

  // Source: ca-540nr-booklet-2025::sec::line-72-behavioral-health-services-tax::b01
  const CA_BHST_THRESHOLD: Dollars := 1000000
  const CA_BHST_RATE_PCT: int := 1

  const ONE_HUNDRED_PCT_BPS: BasisPoints := 10000
  const TAX_TABLE_MAX_TAXABLE_INCOME: Dollars := 100000

  // ---------------------------------------------------------------------------
  // Policy & Conflict / Ambiguity Annotations (Single Source of Truth)
  // ---------------------------------------------------------------------------

  datatype TaxRatePrecision =
    | ExactRatio        // § 17041(b)(2)/(d)(2): exact rational totalTax / totalTaxableIncome
    | FourDecimalRate   // 4-decimal rounded rate in bps: RoundRatio(totalTax * 10000, totalTaxableIncome)

  datatype DeductionPctMode =
    | FourDecimalCapped // Schedule CA (540NR) Part IV line 3: 4 decimals, clamped to [0.0000, 1.0000]
    | ExactCapped       // Exact rational caAGI / totalAGI clamped to [0, 1]

  datatype CreditPctCapMode =
    | CappedAtOne       // Form 540NR line 38 & line 54: cap percentage at 1.0000
    | UncappedRatio     // Literal § 17055(a): no explicit 1.0000 cap stated in subdivision text

  datatype CreditPctPrecision =
    | CreditExactRatio  // Literal § 17055(a): exact rational caTaxableIncome / totalTaxableIncome
    | CreditFourDecimal // Line 54 display format `_ . _ _ _ _`: rounded to 4 decimals

  const ACTIVE_TAX_RATE_PRECISION_RULE: RuleChoice<TaxRatePrecision> := RuleChoice(
    id := "CA17041NR-TAX-RATE-PRECISION",
    chosen := ExactRatio,
    rejected := FourDecimalRate,
    chosenSource := CaSourceIds.CA_RTC_s17041__b + "; " + CaSourceIds.CA_RTC_s17041__d,
    rejectedSource := CaSourceIds.CORPUS_ca_540nr_face_2025__face_page_2__b01,
    reason := "Verbatim R&TC § 17041(b)(2) and (d)(2) multiply CA taxable income by the exact ratio (totalTax / totalTaxableIncome). The packet form face for line 36 states 'Divide line 31 by line 19' without a 4-decimal rounding directive. Using FourDecimalRate can drift by up to 0.005% of CA taxable income (even altering full-year resident tax). Statute controls."
  )

  const ACTIVE_DEDUCTION_PCT_RULE: RuleChoice<DeductionPctMode> := RuleChoice(
    id := "CA17041NR-DEDUCTION-PCT-CAP-ROUND",
    chosen := FourDecimalCapped,
    rejected := ExactCapped,
    chosenSource := CaSourceIds.CORPUS_ca_540nr_booklet_2025__ca_amounts_4__b10,
    rejectedSource := CaSourceIds.CA_RTC_s17041__b,
    reason := "Schedule CA (540NR) Part IV line 3 explicitly directs carrying the deduction ratio (caAGI / totalAGI) to four decimal places and clamping to [0, 1.0000]. Verbatim § 17041(i) is absent from this packet; both modes preserve exact full-year resident equivalence (10000 bps)."
  )

  const ACTIVE_CREDIT_PCT_CAP_RULE: RuleChoice<CreditPctCapMode> := RuleChoice(
    id := "CA17055-EXEMPTION-PCT-CAP",
    chosen := CappedAtOne,
    rejected := UncappedRatio,
    chosenSource := CaSourceIds.CORPUS_ca_540nr_booklet_2025__line_38_ca_exemption_credit_percentage__b01 + "; " + CaSourceIds.CORPUS_ca_540nr_booklet_2025__part_i__b01,
    rejectedSource := CaSourceIds.CA_RTC_s17055__a,
    reason := "When non-CA losses reduce total taxable income below CA taxable income, literal § 17055(a) states no explicit 1.0000 ceiling. FTB Form 540NR lines 38 and 54 explicitly cap the ratio at 1.0000 to prevent claiming more than 100% of California credits."
  )

  const ACTIVE_CREDIT_PCT_PRECISION_RULE: RuleChoice<CreditPctPrecision> := RuleChoice(
    id := "CA17055-CREDIT-PCT-PRECISION",
    chosen := CreditExactRatio,
    rejected := CreditFourDecimal,
    chosenSource := CaSourceIds.CA_RTC_s17055__a,
    rejectedSource := CaSourceIds.CORPUS_ca_540nr_booklet_2025__part_i__b01,
    reason := "Literal § 17055(a) allows credits 'in the same proportion' as the taxable income ratio without prescribing 4-decimal rounding. Line 54 prints '_ . _ _ _ _' (4-decimal display). Exact ratio matches statute and agrees with 4-decimal rounding at 0 and 1.0000."
  )

  const LINE39_AGI_THRESHOLD_OVERRIDE: RuleOverride := RuleOverride(
    id := "CA17041NR-LINE39-AGI-THRESHOLD",
    baseSource := CaSourceIds.CORPUS_ca_540nr_face_2025__face_page_2__b02,
    overrideSource := CaSourceIds.CORPUS_ca_540nr_booklet_2025__line_39_ca_prorated_exemption_credits__b01,
    whenDesc := "MFJ, QSS, or HOH filers with federal AGI > $252,203 and <= $504,411 (MFJ/QSS) or <= $378,310 (HOH)",
    reason := "Form 540NR line 39 face text cites only '$252,203' (Single/MFS shorthand) with 'see instructions'. The booklet instructions govern by filing status: $252,203 (Single/MFS), $504,411 (MFJ/QSS), and $378,310 (HOH)."
  )

  const LINE51_EXEMPTION_BASE_OVERRIDE: RuleOverride := RuleOverride(
    id := "CA17041NR-LINE51-EXEMPTION-BASE",
    baseSource := CaSourceIds.CORPUS_ca_540nr_booklet_2025__line_51_credit_for_joint_custody_head_of_household__b02,
    overrideSource := CaSourceIds.CORPUS_ca_540nr_booklet_2025__line_51_credit_for_joint_custody_head_of_household__b01,
    whenDesc := "Single or MFS filers with federal AGI > $252,203 claiming the Credit for Joint Custody Head of Household",
    reason := "Worksheet step 1 says subtract line 11 from line 31, while paragraph b01 instructs subtracting line n of the AGI Limitation Worksheet when federal AGI exceeds $252,203."
  )

  function ConflictRecords(): seq<RuleConflictRecord> {
    [
      RuleConflictRecord(
        id := ACTIVE_TAX_RATE_PRECISION_RULE.id,
        moduleName := "CA_RTC_17041_NR_NonresidentRatio",
        kind := "choice",
        chosenLabel := "ExactRatio",
        rejectedLabel := "FourDecimalRate",
        chosenSource := ACTIVE_TAX_RATE_PRECISION_RULE.chosenSource,
        rejectedSource := ACTIVE_TAX_RATE_PRECISION_RULE.rejectedSource,
        whenScope := "Whenever (totalTax * 10000) % totalTaxableIncome != 0 and caTaxableIncome > 0",
        reason := ACTIVE_TAX_RATE_PRECISION_RULE.reason
      ),
      RuleConflictRecord(
        id := ACTIVE_DEDUCTION_PCT_RULE.id,
        moduleName := "CA_RTC_17041_NR_NonresidentRatio",
        kind := "delegated_table",
        chosenLabel := "FourDecimalCapped",
        rejectedLabel := "ExactCapped",
        chosenSource := ACTIVE_DEDUCTION_PCT_RULE.chosenSource,
        rejectedSource := ACTIVE_DEDUCTION_PCT_RULE.rejectedSource,
        whenScope := "Whenever 0 < caAgi < totalAgi and (caAgi * 10000) % totalAgi != 0",
        reason := ACTIVE_DEDUCTION_PCT_RULE.reason
      ),
      RuleConflictRecord(
        id := ACTIVE_CREDIT_PCT_CAP_RULE.id,
        moduleName := "CA_RTC_17041_NR_NonresidentRatio",
        kind := "partial_override",
        chosenLabel := "CappedAtOne",
        rejectedLabel := "UncappedRatio",
        chosenSource := ACTIVE_CREDIT_PCT_CAP_RULE.chosenSource,
        rejectedSource := ACTIVE_CREDIT_PCT_CAP_RULE.rejectedSource,
        whenScope := "When non-CA losses result in caTaxableIncome > totalTaxableIncome > 0",
        reason := ACTIVE_CREDIT_PCT_CAP_RULE.reason
      ),
      RuleConflictRecord(
        id := ACTIVE_CREDIT_PCT_PRECISION_RULE.id,
        moduleName := "CA_RTC_17041_NR_NonresidentRatio",
        kind := "choice",
        chosenLabel := "CreditExactRatio",
        rejectedLabel := "CreditFourDecimal",
        chosenSource := ACTIVE_CREDIT_PCT_PRECISION_RULE.chosenSource,
        rejectedSource := ACTIVE_CREDIT_PCT_PRECISION_RULE.rejectedSource,
        whenScope := "Whenever 0 < caTaxableIncome < totalTaxableIncome and (caTaxableIncome * 10000) % totalTaxableIncome != 0",
        reason := ACTIVE_CREDIT_PCT_PRECISION_RULE.reason
      ),
      RuleConflictRecord(
        id := LINE39_AGI_THRESHOLD_OVERRIDE.id,
        moduleName := "CA_RTC_17041_NR_NonresidentRatio",
        kind := "scrivener",
        chosenLabel := "StatusSpecificThresholds ($252,203 / $504,411 / $378,310)",
        rejectedLabel := "FaceSingleThreshold ($252,203 for all)",
        chosenSource := LINE39_AGI_THRESHOLD_OVERRIDE.overrideSource,
        rejectedSource := LINE39_AGI_THRESHOLD_OVERRIDE.baseSource,
        whenScope := LINE39_AGI_THRESHOLD_OVERRIDE.whenDesc,
        reason := LINE39_AGI_THRESHOLD_OVERRIDE.reason
      ),
      RuleConflictRecord(
        id := LINE51_EXEMPTION_BASE_OVERRIDE.id,
        moduleName := "CA_RTC_17041_NR_NonresidentRatio",
        kind := "partial_override",
        chosenLabel := "SubtractLineNWhenOverThreshold",
        rejectedLabel := "AlwaysSubtractLine11",
        chosenSource := LINE51_EXEMPTION_BASE_OVERRIDE.overrideSource,
        rejectedSource := LINE51_EXEMPTION_BASE_OVERRIDE.baseSource,
        whenScope := LINE51_EXEMPTION_BASE_OVERRIDE.whenDesc,
        reason := LINE51_EXEMPTION_BASE_OVERRIDE.reason
      )
    ]
  }

  datatype Policy = Policy(
    taxRatePrecision: TaxRatePrecision,
    deductionPctMode: DeductionPctMode,
    creditPctCapMode: CreditPctCapMode,
    creditPctPrecision: CreditPctPrecision
  )

  const DEFAULT_POLICY: Policy := Policy(
    taxRatePrecision := ACTIVE_TAX_RATE_PRECISION_RULE.chosen,
    deductionPctMode := ACTIVE_DEDUCTION_PCT_RULE.chosen,
    creditPctCapMode := ACTIVE_CREDIT_PCT_CAP_RULE.chosen,
    creditPctPrecision := ACTIVE_CREDIT_PCT_PRECISION_RULE.chosen
  )

  // ---------------------------------------------------------------------------
  // Typed Input Facts and Return Snapshot
  // ---------------------------------------------------------------------------

  datatype Facts = Facts(
    filingStatus: FilingStatus,
    federalAgi: Dollars,                // Form 540NR line 13 (may be negative)
    caSubtractions: Dollars,            // Schedule CA Part II line 27 col B / Form 540NR line 14
    caAdditions: Dollars,               // Schedule CA Part II line 27 col C / Form 540NR line 16
    caAgi: Dollars,                     // Schedule CA Part II line 27 col E / Part IV line 1 (may be negative)
    caItemizedDeductions: Dollars,      // Schedule CA Part III line 30
    hasFtb3800Override: bool,           // Form 540NR line 31 FTB 3800 checkbox (kiddie tax)
    ftb3800Tax: Dollars,                // External FTB 3800 computed tax on line 31
    ftb3803Tax: Dollars,                // External FTB 3803 line 9 added to line 31
    line11ExemptionAmount: Dollars,     // Form 540NR line 11 (sum of lines 7-10)
    line10DependentCount: int,          // Form 540NR line 10 box count
    line10DependentDollars: Dollars,    // Form 540NR line 10 dollar amount
    agiWorksheetLineE: Dollars,         // AGI Limitation Worksheet line e (lines a-i absent from packet)
    agiWorksheetLineI: Dollars,         // AGI Limitation Worksheet line i (lines a-i absent from packet)
    line41OtherTax: Dollars,            // Form 540NR line 41 (Schedule G-1 / FTB 5870A)
    proratableSpecialCredits: Dollars,  // Credits subject to § 17055(a) proration (line 54/55)
    whollyCaCredits: Dollars,           // § 17055(b) wholly-in-CA / § 17052.10 / § 17052.11 credits
    excludedFullCredits: Dollars,       // § 17053.5 Renter's / § 18002 OSTC / FTB 3506 (unprorated)
    claimsJointCustodyHoh: bool,        // Non-numeric eligibility tests satisfied (line 51)
    livedApartAllYear: bool,            // MFS living-apart requirement (line 51)
    claimsDependentParentCredit: bool   // Mutually exclusive with line 51
  )

  predicate ValidFacts(f: Facts) {
    f.caItemizedDeductions >= 0 &&
    f.ftb3800Tax >= 0 &&
    f.ftb3803Tax >= 0 &&
    f.line11ExemptionAmount >= 0 &&
    f.line10DependentCount >= 0 &&
    f.line10DependentDollars >= 0 &&
    f.agiWorksheetLineE >= 0 &&
    f.agiWorksheetLineI >= 0 &&
    f.line41OtherTax >= 0 &&
    f.proratableSpecialCredits >= 0 &&
    f.whollyCaCredits >= 0 &&
    f.excludedFullCredits >= 0
  }

  datatype ReturnSnapshot = ReturnSnapshot(
    line15AgiAfterSubtractions: Dollars,
    line17TotalAgi: Dollars,
    line18Deduction: Dollars,
    line19TotalTaxableIncome: Dollars,
    line31TotalTax: Dollars,
    line32CaAgi: Dollars,
    partIvLine3DeductionPctBps: BasisPoints,
    partIvLine4CaDeduction: Dollars,
    line35CaTaxableIncome: Dollars,
    line36TaxRateBps: BasisPoints,
    line37CaTaxBeforeExemptions: Dollars,
    line38ExemptionPctBps: BasisPoints,
    line39CaProratedExemptions: Dollars,
    line40CaRegularTaxBeforeCredits: Dollars,
    line42TaxAfterOtherTax: Dollars,
    line51JointCustodyHohCredit: Dollars,
    line54CreditPctBps: BasisPoints,
    line55ProratedSpecialCredits: Dollars,
    line72BehavioralHealthTax: Dollars,
    netTaxAfterCredits: Dollars,
    totalTaxWithBhst: Dollars
  )

  // ---------------------------------------------------------------------------
  // Clause-Atomic Statutory Functions
  // ---------------------------------------------------------------------------

  // Source: ca-540nr-booklet-2025::sec::ca-amounts-4::b10
  function Clause_17041_StdDeduction(status: FilingStatus): Dollars {
    match status
      case Single => CA_STD_DED_SINGLE_MFS
      case MFS => CA_STD_DED_SINGLE_MFS
      case MFJ => CA_STD_DED_MFJ_HOH_QSS
      case HOH => CA_STD_DED_MFJ_HOH_QSS
      case QSS => CA_STD_DED_MFJ_HOH_QSS
  }

  // Source: ca-540nr-face-2025::sec::face-page-2::b01 (line 15)
  function Clause_17041_Line15_AgiAfterSubtractions(f: Facts): Dollars {
    f.federalAgi - f.caSubtractions
  }

  // Source: ca-540nr-face-2025::sec::face-page-2::b01 (line 17)
  // Source: ca-540nr-booklet-2025::sec::dependent-1-dependent-2-dependent-3::b04
  function Clause_17041_Line17_TotalAgi(f: Facts): Dollars {
    Clause_17041_Line15_AgiAfterSubtractions(f) + f.caAdditions
  }

  // Source: ca-540nr-face-2025::sec::face-page-2::b01 (line 18)
  function Clause_17041_Line18_Deduction(f: Facts): Dollars {
    Max(f.caItemizedDeductions, Clause_17041_StdDeduction(f.filingStatus))
  }

  // Source: ca-540nr-face-2025::sec::face-page-2::b01 (line 19)
  // "Subtract line 18 from line 17. This is your total taxable income. If less than zero, enter -0-"
  function Clause_17041_Line19_TotalTaxableIncome(f: Facts): Dollars {
    Pos(Clause_17041_Line17_TotalAgi(f) - Clause_17041_Line18_Deduction(f))
  }

  // Helper: computes bracket tax in exact cents using step 3 rounding (to two decimals)
  // per `ca-540nr-booklet-2025::sec::example-your-income::b01`.
  function BracketTaxCents(ti: Dollars, floor: Dollars, baseCents: Cents, rateBps: BasisPoints): Cents
    requires ti >= floor && rateBps >= 0
  {
    baseCents + RoundRatio((ti - floor) * rateBps, 100)
  }

  // Source: ca-540nr-booklet-2025::sec::schedule-x::b01 (Schedule X: Single or MFS)
  function Clause_17041_ScheduleX_Cents(ti: Dollars): Cents
    requires ti >= 0
  {
    if ti <= 11079 then BracketTaxCents(ti, 0, 0, 100)
    else if ti <= 26264 then BracketTaxCents(ti, 11079, 11079, 200)
    else if ti <= 41452 then BracketTaxCents(ti, 26264, 41449, 400)
    else if ti <= 57542 then BracketTaxCents(ti, 41452, 102201, 600)
    else if ti <= 72724 then BracketTaxCents(ti, 57542, 198741, 800)
    else if ti <= 371479 then BracketTaxCents(ti, 72724, 320197, 930)
    else if ti <= 445771 then BracketTaxCents(ti, 371479, 3098619, 1030)
    else if ti <= 742953 then BracketTaxCents(ti, 445771, 3863827, 1130)
    else BracketTaxCents(ti, 742953, 7221984, 1230)
  }

  // Source: ca-540nr-booklet-2025::sec::schedule-x::b01 (Schedule Y: MFJ or QSS)
  function Clause_17041_ScheduleY_Cents(ti: Dollars): Cents
    requires ti >= 0
  {
    if ti <= 22158 then BracketTaxCents(ti, 0, 0, 100)
    else if ti <= 52528 then BracketTaxCents(ti, 22158, 22158, 200)
    else if ti <= 82904 then BracketTaxCents(ti, 52528, 82898, 400)
    else if ti <= 115084 then BracketTaxCents(ti, 82904, 204402, 600)
    else if ti <= 145448 then BracketTaxCents(ti, 115084, 397482, 800)
    else if ti <= 742958 then BracketTaxCents(ti, 145448, 640394, 930)
    else if ti <= 891542 then BracketTaxCents(ti, 742958, 6197237, 1030)
    else if ti <= 1485906 then BracketTaxCents(ti, 891542, 7727652, 1130)
    else BracketTaxCents(ti, 1485906, 14443965, 1230)
  }

  // Source: ca-540nr-booklet-2025::sec::head-of-household-2::b01 (Schedule Z: HOH)
  function Clause_17041_ScheduleZ_Cents(ti: Dollars): Cents
    requires ti >= 0
  {
    if ti <= 22173 then BracketTaxCents(ti, 0, 0, 100)
    else if ti <= 52530 then BracketTaxCents(ti, 22173, 22173, 200)
    else if ti <= 67716 then BracketTaxCents(ti, 52530, 82887, 400)
    else if ti <= 83805 then BracketTaxCents(ti, 67716, 143631, 600)
    else if ti <= 98990 then BracketTaxCents(ti, 83805, 240165, 800)
    else if ti <= 505208 then BracketTaxCents(ti, 98990, 361645, 930)
    else if ti <= 606251 then BracketTaxCents(ti, 505208, 4139472, 1030)
    else if ti <= 1010417 then BracketTaxCents(ti, 606251, 5180215, 1130)
    else BracketTaxCents(ti, 1010417, 9747291, 1230)
  }

  // Source: ca-540nr-booklet-2025::sec::example-your-income::b01 (whole-dollar rounding)
  // Source: ca-rtc-2025::sec::s17041::b (subdivision (a)), ca-rtc-2025::sec::s17041::d (subdivision (c))
  function Clause_17041_ScheduleTaxDollars(status: FilingStatus, ti: Dollars): Dollars
    requires ti >= 0
  {
    var cents := match status
      case Single => Clause_17041_ScheduleX_Cents(ti)
      case MFS => Clause_17041_ScheduleX_Cents(ti)
      case MFJ => Clause_17041_ScheduleY_Cents(ti)
      case QSS => Clause_17041_ScheduleY_Cents(ti)
      case HOH => Clause_17041_ScheduleZ_Cents(ti);
    RoundRatio(cents, 100)
  }

  // Source: ca-540nr-booklet-2025::sec::line-31-tax::b01 & b02
  function Clause_17041_Line31_TotalTax(f: Facts): Dollars
    requires ValidFacts(f)
  {
    var totalTi := Clause_17041_Line19_TotalTaxableIncome(f);
    var baseTax := if f.hasFtb3800Override then f.ftb3800Tax
                   else Clause_17041_ScheduleTaxDollars(f.filingStatus, totalTi);
    baseTax + f.ftb3803Tax
  }

  // Source: ca-540nr-booklet-2025::sec::line-32-ca-adjusted-gross-income::b01
  // Source: ca-540nr-booklet-2025::sec::line-27-total-3::b01
  function Clause_17041_Line32_CaAgi(f: Facts): Dollars {
    f.caAgi
  }

  // Source: ca-540nr-booklet-2025::sec::ca-amounts-4::b10 (Part IV, line 3)
  // "Divide Part II, line 27, column E by Part II, line 27, column D.
  //  Carry the decimal to four places. If the result is greater than 1.0000, enter 1.0000.
  //  If less than zero, enter 0."
  function Clause_17041i_DeductionPctBps(caAgi: Dollars, totalAgi: Dollars): BasisPoints {
    if caAgi <= 0 then 0
    else if totalAgi <= 0 then ONE_HUNDRED_PCT_BPS  // caAgi > 0 and non-CA losses wipe out totalAgi
    else if caAgi >= totalAgi then ONE_HUNDRED_PCT_BPS
    else Min(ONE_HUNDRED_PCT_BPS, Pos(RoundRatio(caAgi * ONE_HUNDRED_PCT_BPS, totalAgi)))
  }

  // Uncapped deduction ratio (bps) — diagnostic helper showing >100% when non-CA losses occur
  function UncappedDeductionPctBps(caAgi: Dollars, totalAgi: Dollars): BasisPoints
    requires totalAgi > 0
  {
    if caAgi <= 0 then 0
    else RoundRatio(caAgi * ONE_HUNDRED_PCT_BPS, totalAgi)
  }

  // Source: ca-540nr-booklet-2025::sec::ca-amounts-4::b10 (Part IV, line 4)
  function Clause_17041i_CaDeduction_Mode(
    totalDeduction: Dollars,
    caAgi: Dollars,
    totalAgi: Dollars,
    mode: DeductionPctMode
  ): Dollars
    requires totalDeduction >= 0
  {
    match mode
      case FourDecimalCapped =>
        RoundRatio(totalDeduction * Clause_17041i_DeductionPctBps(caAgi, totalAgi), ONE_HUNDRED_PCT_BPS)
      case ExactCapped =>
        if caAgi <= 0 then 0
        else if totalAgi <= 0 then totalDeduction
        else if caAgi >= totalAgi then totalDeduction
        else RoundRatio(totalDeduction * caAgi, totalAgi)
  }

  // Source: ca-540nr-booklet-2025::sec::ca-amounts-4::b10 (Part IV, line 5)
  // Source: ca-540nr-booklet-2025::sec::line-5-california-taxable-income::b01
  // "Subtract line 4 from line 1. If less than zero, enter 0."
  function Clause_17041i_Line35_CaTaxableIncome(f: Facts, p: Policy): Dollars
    requires ValidFacts(f)
  {
    var totalAgi := Clause_17041_Line17_TotalAgi(f);
    var totalDed := Clause_17041_Line18_Deduction(f);
    var caDed := Clause_17041i_CaDeduction_Mode(totalDed, f.caAgi, totalAgi, p.deductionPctMode);
    Pos(f.caAgi - caDed)
  }

  // Display / rounded 4-decimal CA tax rate in bps (Form 540NR line 36)
  // Source: ca-540nr-face-2025::sec::face-page-2::b01 (line 36)
  function Clause_17041bd_Line36_TaxRateBps(totalTax: Dollars, totalTi: Dollars): BasisPoints
    requires totalTax >= 0 && totalTi >= 0
  {
    if totalTi == 0 then 0
    else RoundRatio(totalTax * ONE_HUNDRED_PCT_BPS, totalTi)
  }

  // Source: ca-rtc-2025::sec::s17041::b & d; Form 540NR line 37
  // Note: Under ExactRatio (statute), multiplies CA TI by exact ratio totalTax / totalTi.
  // Under FourDecimalRate (rejected), multiplies CA TI by 4-decimal rounded rate in bps.
  function Clause_17041bd_Line37_CaTaxBeforeExemptions_Mode(
    caTi: Dollars,
    totalTax: Dollars,
    totalTi: Dollars,
    mode: TaxRatePrecision
  ): Dollars
    requires caTi >= 0 && totalTax >= 0 && totalTi >= 0
  {
    if caTi == 0 || totalTi == 0 then 0
    else match mode
      case ExactRatio =>
        RoundRatio(caTi * totalTax, totalTi)
      case FourDecimalRate =>
        RoundRatio(caTi * Clause_17041bd_Line36_TaxRateBps(totalTax, totalTi), ONE_HUNDRED_PCT_BPS)
  }

  // Source: ca-540nr-booklet-2025::sec::line-38-ca-exemption-credit-percentage::b01
  // Source: ca-540nr-booklet-2025::sec::part-i::b01
  function Clause_17055_CreditPctBps_Mode(
    caTi: Dollars,
    totalTi: Dollars,
    capMode: CreditPctCapMode
  ): BasisPoints
    requires caTi >= 0 && totalTi >= 0
  {
    if caTi == 0 || totalTi == 0 then 0
    else
      var raw := RoundRatio(caTi * ONE_HUNDRED_PCT_BPS, totalTi);
      match capMode
        case CappedAtOne => Min(ONE_HUNDRED_PCT_BPS, raw)
        case UncappedRatio => raw
  }

  // Generic § 17055(a) proration helper for exemption credits (line 39) and special credits (line 55)
  function Clause_17055_ProrateCredit_Mode(
    creditAmount: Dollars,
    caTi: Dollars,
    totalTi: Dollars,
    capMode: CreditPctCapMode,
    precMode: CreditPctPrecision
  ): Dollars
    requires creditAmount >= 0 && caTi >= 0 && totalTi >= 0
  {
    if creditAmount == 0 || caTi == 0 || totalTi == 0 then 0
    else match precMode
      case CreditExactRatio =>
        var num := match capMode
          case CappedAtOne => Min(caTi, totalTi)
          case UncappedRatio => caTi;
        RoundRatio(creditAmount * num, totalTi)
      case CreditFourDecimal =>
        var bps := Clause_17055_CreditPctBps_Mode(caTi, totalTi, capMode);
        RoundRatio(creditAmount * bps, ONE_HUNDRED_PCT_BPS)
  }

  // Source: ca-rtc-2025::sec::s17048::a & ca-540nr-booklet-2025::sec::line-31-tax::b01
  // Form 540NR Line 31 uses the FTB Tax Table for 0 < Line 19 <= $100,000 (unless FTB 3800 applies).
  // Tax Rate Schedules X/Y/Z govern Line 19 > $100,000 (and agree trivially at Line 19 == 0).
  predicate Clause_17048_NrInRateScheduleScope(f: Facts) {
    var totalTi := Clause_17041_Line19_TotalTaxableIncome(f);
    f.hasFtb3800Override || totalTi <= 0 || totalTi > TAX_TABLE_MAX_TAXABLE_INCOME
  }

  // Source: ca-540nr-booklet-2025::sec::line-39-ca-prorated-exemption-credits::b01
  function Clause_17054_ExemptionPhaseoutThreshold(status: FilingStatus): Dollars {
    if |LINE39_AGI_THRESHOLD_OVERRIDE.id| > 0 then
      match status
        case Single => CA_EXEMPT_THRESHOLD_SINGLE_MFS
        case MFS => CA_EXEMPT_THRESHOLD_SINGLE_MFS
        case MFJ => CA_EXEMPT_THRESHOLD_MFJ_QSS
        case QSS => CA_EXEMPT_THRESHOLD_MFJ_QSS
        case HOH => CA_EXEMPT_THRESHOLD_HOH
    else
      CA_EXEMPT_THRESHOLD_SINGLE_MFS
  }

  // Source: ca-540nr-booklet-2025::sec::agi-limitation-worksheet::b02 (lines j, k, l, m, n)
  function Clause_17054_AgiWorksheetLineN(f: Facts): Dollars
    requires ValidFacts(f)
  {
    var lineK := f.agiWorksheetLineE * f.line10DependentCount;
    var lineM := Pos(f.line10DependentDollars - lineK);
    f.agiWorksheetLineI + lineM
  }

  // Source: ca-540nr-booklet-2025::sec::line-39-ca-prorated-exemption-credits::b01
  function Clause_17054_UnreducedExemptionCredits(f: Facts): Dollars
    requires ValidFacts(f)
  {
    if f.federalAgi > Clause_17054_ExemptionPhaseoutThreshold(f.filingStatus) then
      Clause_17054_AgiWorksheetLineN(f)
    else
      f.line11ExemptionAmount
  }

  // Source: ca-540nr-booklet-2025::sec::line-39-ca-prorated-exemption-credits::b01
  // Source: ca-540nr-booklet-2025::sec::agi-limitation-worksheet::b02 (line o)
  function Clause_17055_Line39_CaProratedExemptions(f: Facts, p: Policy): Dollars
    requires ValidFacts(f)
  {
    var totalTi := Clause_17041_Line19_TotalTaxableIncome(f);
    var caTi := Clause_17041i_Line35_CaTaxableIncome(f, p);
    var unreduced := Clause_17054_UnreducedExemptionCredits(f);
    Clause_17055_ProrateCredit_Mode(unreduced, caTi, totalTi, p.creditPctCapMode, p.creditPctPrecision)
  }

  // Source: ca-540nr-face-2025::sec::face-page-2::b02 (line 40)
  // "Subtract line 39 from line 37. If less than zero, enter -0-."
  function Clause_17041_Line40_CaRegularTaxBeforeCredits(f: Facts, p: Policy): Dollars
    requires ValidFacts(f)
  {
    var totalTi := Clause_17041_Line19_TotalTaxableIncome(f);
    var totalTax := Clause_17041_Line31_TotalTax(f);
    var caTi := Clause_17041i_Line35_CaTaxableIncome(f, p);
    var line37 := Clause_17041bd_Line37_CaTaxBeforeExemptions_Mode(caTi, totalTax, totalTi, p.taxRatePrecision);
    var line39 := Clause_17055_Line39_CaProratedExemptions(f, p);
    Pos(line37 - line39)
  }

  // Source: ca-540nr-face-2025::sec::face-page-2::b02 (line 42)
  function Clause_17041_Line42_TaxAfterOtherTax(f: Facts, p: Policy): Dollars
    requires ValidFacts(f)
  {
    Clause_17041_Line40_CaRegularTaxBeforeCredits(f, p) + f.line41OtherTax
  }

  // Source: ca-540nr-booklet-2025::sec::line-51-credit-for-joint-custody-head-of-household::b01 & b02
  function Clause_17054_Line51_JointCustodyHohCredit(f: Facts): Dollars
    requires ValidFacts(f)
  {
    var statusEligible := (f.filingStatus == Single) || (f.filingStatus == MFS && f.livedApartAllYear);
    if !f.claimsJointCustodyHoh || !statusEligible || f.claimsDependentParentCredit then 0
    else
      var line31 := Clause_17041_Line31_TotalTax(f);
      // Per LINE51_EXEMPTION_BASE_OVERRIDE: subtract line n when federal AGI > $252,203
      var exemptionSub := if |LINE51_EXEMPTION_BASE_OVERRIDE.id| > 0 && f.federalAgi > CA_EXEMPT_THRESHOLD_SINGLE_MFS then
                            Clause_17054_AgiWorksheetLineN(f)
                          else
                            f.line11ExemptionAmount;
      var line3 := Pos((line31 - exemptionSub) + f.line41OtherTax);
      var rawCredit := RoundRatio(line3 * CA_JOINT_CUSTODY_HOH_RATE_PCT, 100);
      Min(CA_JOINT_CUSTODY_HOH_MAX, rawCredit)
  }

  // Source: ca-540nr-booklet-2025::sec::part-i::b01 (line 54)
  // Source: ca-rtc-2025::sec::s17055::a & b (line 55)
  function Clause_17055_Line55_ProratedSpecialCredits(f: Facts, p: Policy): Dollars
    requires ValidFacts(f)
  {
    var totalTi := Clause_17041_Line19_TotalTaxableIncome(f);
    var caTi := Clause_17041i_Line35_CaTaxableIncome(f, p);
    Clause_17055_ProrateCredit_Mode(f.proratableSpecialCredits, caTi, totalTi, p.creditPctCapMode, p.creditPctPrecision)
  }

  // Source: ca-540nr-booklet-2025::sec::line-72-behavioral-health-services-tax::b01
  function Clause_17043_Line72_BehavioralHealthTax(caTi: Dollars): Dollars
    requires caTi >= 0
  {
    RoundRatio(Pos(caTi - CA_BHST_THRESHOLD) * CA_BHST_RATE_PCT, 100)
  }

  // Canonical expected ReturnSnapshot
  function ExpectedReturn(f: Facts, p: Policy): ReturnSnapshot
    requires ValidFacts(f)
  {
    var line15 := Clause_17041_Line15_AgiAfterSubtractions(f);
    var line17 := Clause_17041_Line17_TotalAgi(f);
    var line18 := Clause_17041_Line18_Deduction(f);
    var line19 := Clause_17041_Line19_TotalTaxableIncome(f);
    var line31 := Clause_17041_Line31_TotalTax(f);
    var line32 := Clause_17041_Line32_CaAgi(f);
    var partIvLine3 := Clause_17041i_DeductionPctBps(f.caAgi, line17);
    var partIvLine4 := Clause_17041i_CaDeduction_Mode(line18, f.caAgi, line17, p.deductionPctMode);
    var line35 := Clause_17041i_Line35_CaTaxableIncome(f, p);
    var line36 := Clause_17041bd_Line36_TaxRateBps(line31, line19);
    var line37 := Clause_17041bd_Line37_CaTaxBeforeExemptions_Mode(line35, line31, line19, p.taxRatePrecision);
    var line38 := Clause_17055_CreditPctBps_Mode(line35, line19, p.creditPctCapMode);
    var line39 := Clause_17055_Line39_CaProratedExemptions(f, p);
    var line40 := Clause_17041_Line40_CaRegularTaxBeforeCredits(f, p);
    var line42 := Clause_17041_Line42_TaxAfterOtherTax(f, p);
    var line51 := Clause_17054_Line51_JointCustodyHohCredit(f);
    var line54 := line38;
    var line55 := Clause_17055_Line55_ProratedSpecialCredits(f, p);
    var line72 := Clause_17043_Line72_BehavioralHealthTax(line35);
    var totalNonExemptionCredits := line51 + line55 + f.whollyCaCredits + f.excludedFullCredits;
    var netTax := Pos(line42 - totalNonExemptionCredits);
    var totalTax := netTax + line72;
    ReturnSnapshot(
      line15AgiAfterSubtractions := line15,
      line17TotalAgi := line17,
      line18Deduction := line18,
      line19TotalTaxableIncome := line19,
      line31TotalTax := line31,
      line32CaAgi := line32,
      partIvLine3DeductionPctBps := partIvLine3,
      partIvLine4CaDeduction := partIvLine4,
      line35CaTaxableIncome := line35,
      line36TaxRateBps := line36,
      line37CaTaxBeforeExemptions := line37,
      line38ExemptionPctBps := line38,
      line39CaProratedExemptions := line39,
      line40CaRegularTaxBeforeCredits := line40,
      line42TaxAfterOtherTax := line42,
      line51JointCustodyHohCredit := line51,
      line54CreditPctBps := line54,
      line55ProratedSpecialCredits := line55,
      line72BehavioralHealthTax := line72,
      netTaxAfterCredits := netTax,
      totalTaxWithBhst := totalTax
    )
  }

  // ---------------------------------------------------------------------------
  // Declarative Compliance Predicate & Runtime Checker
  // ---------------------------------------------------------------------------

  predicate ReturnObeys_CA_RTC_17041_NR(f: Facts, p: Policy, r: ReturnSnapshot)
    requires ValidFacts(f)
  {
    Clause_17048_NrInRateScheduleScope(f) &&
    var e := ExpectedReturn(f, p);
    r.line15AgiAfterSubtractions == e.line15AgiAfterSubtractions &&
    r.line17TotalAgi == e.line17TotalAgi &&
    r.line18Deduction == e.line18Deduction &&
    r.line19TotalTaxableIncome == e.line19TotalTaxableIncome &&
    r.line31TotalTax == e.line31TotalTax &&
    r.line32CaAgi == e.line32CaAgi &&
    r.partIvLine3DeductionPctBps == e.partIvLine3DeductionPctBps &&
    r.partIvLine4CaDeduction == e.partIvLine4CaDeduction &&
    r.line35CaTaxableIncome == e.line35CaTaxableIncome &&
    r.line36TaxRateBps == e.line36TaxRateBps &&
    r.line37CaTaxBeforeExemptions == e.line37CaTaxBeforeExemptions &&
    r.line38ExemptionPctBps == e.line38ExemptionPctBps &&
    r.line39CaProratedExemptions == e.line39CaProratedExemptions &&
    r.line40CaRegularTaxBeforeCredits == e.line40CaRegularTaxBeforeCredits &&
    r.line42TaxAfterOtherTax == e.line42TaxAfterOtherTax &&
    r.line51JointCustodyHohCredit == e.line51JointCustodyHohCredit &&
    r.line54CreditPctBps == e.line54CreditPctBps &&
    r.line55ProratedSpecialCredits == e.line55ProratedSpecialCredits &&
    r.line72BehavioralHealthTax == e.line72BehavioralHealthTax &&
    r.netTaxAfterCredits == e.netTaxAfterCredits &&
    r.totalTaxWithBhst == e.totalTaxWithBhst
  }

  function CheckEq(
    statute: string,
    clause: string,
    reason: string,
    expected: Dollars,
    actual: Dollars
  ): seq<ClauseViolation>
    ensures |CheckEq(statute, clause, reason, expected, actual)| == 0 <==> actual == expected
  {
    if actual == expected then []
    else [ClauseViolation(statute, clause, reason, expected, actual)]
  }

  function Check_CA_RTC_17041_NR(f: Facts, p: Policy, r: ReturnSnapshot): seq<ClauseViolation>
    requires ValidFacts(f)
    ensures |Check_CA_RTC_17041_NR(f, p, r)| == 0 ==> ReturnObeys_CA_RTC_17041_NR(f, p, r)
    ensures ReturnObeys_CA_RTC_17041_NR(f, p, r) ==> |Check_CA_RTC_17041_NR(f, p, r)| == 0
  {
    if !Clause_17048_NrInRateScheduleScope(f) then
      [ClauseViolation(
        "CA R&TC § 17048(a)",
        "Clause_17048_NrInRateScheduleScope",
        "Form 540NR Line 19 taxable income in (0, $100,000] is governed by R&TC § 17048(a) FTB Tax Table in lieu of Tax Rate Schedules",
        TAX_TABLE_MAX_TAXABLE_INCOME,
        Clause_17041_Line19_TotalTaxableIncome(f)
      )]
    else
      var e := ExpectedReturn(f, p);
      var s := "CA R&TC § 17041(b),(d),(i) & § 17055";
      CheckEq(s, "Line 15", "AGI after CA subtractions must equal line 13 minus line 14", e.line15AgiAfterSubtractions, r.line15AgiAfterSubtractions) +
      CheckEq(s, "Line 17", "Total AGI from all sources must equal line 15 plus line 16", e.line17TotalAgi, r.line17TotalAgi) +
      CheckEq(s, "Line 18", "Deduction must be larger of CA itemized or CA standard deduction", e.line18Deduction, r.line18Deduction) +
      CheckEq(s, "Line 19", "Total taxable income must be max(0, line 17 - line 18)", e.line19TotalTaxableIncome, r.line19TotalTaxableIncome) +
      CheckEq(s, "Line 31", "Total tax must match CA schedule tax (or FTB 3800) plus FTB 3803", e.line31TotalTax, r.line31TotalTax) +
      CheckEq(s, "Line 32", "CA AGI must match Schedule CA Part IV line 1", e.line32CaAgi, r.line32CaAgi) +
      CheckEq(s, "Sch CA Pt IV L3", "Deduction percentage (bps) must match clamped 4-decimal caAGI/totalAGI", e.partIvLine3DeductionPctBps, r.partIvLine3DeductionPctBps) +
      CheckEq(s, "Sch CA Pt IV L4", "Prorated CA deduction must match line 2 times Part IV line 3", e.partIvLine4CaDeduction, r.partIvLine4CaDeduction) +
      CheckEq(s, "Line 35", "CA taxable income must be max(0, line 32 - Part IV line 4)", e.line35CaTaxableIncome, r.line35CaTaxableIncome) +
      CheckEq(s, "Line 36", "CA tax rate (bps) must equal rounded line 31 / line 19", e.line36TaxRateBps, r.line36TaxRateBps) +
      CheckEq(s, "Line 37", "CA tax before exemption credits must match California Method formula", e.line37CaTaxBeforeExemptions, r.line37CaTaxBeforeExemptions) +
      CheckEq(s, "Line 38", "CA exemption credit percentage must match line 35 / line 19 policy", e.line38ExemptionPctBps, r.line38ExemptionPctBps) +
      CheckEq(s, "Line 39", "CA prorated exemption credits must match § 17055(a) proration", e.line39CaProratedExemptions, r.line39CaProratedExemptions) +
      CheckEq(s, "Line 40", "CA regular tax before credits must be max(0, line 37 - line 39)", e.line40CaRegularTaxBeforeCredits, r.line40CaRegularTaxBeforeCredits) +
      CheckEq(s, "Line 42", "Tax after other tax must equal line 40 plus line 41", e.line42TaxAfterOtherTax, r.line42TaxAfterOtherTax) +
      CheckEq(s, "Line 51", "Joint Custody HOH credit must satisfy eligibility, 30%, and $610 cap", e.line51JointCustodyHohCredit, r.line51JointCustodyHohCredit) +
      CheckEq(s, "Line 54", "Credit percentage must equal Form 540NR line 38", e.line54CreditPctBps, r.line54CreditPctBps) +
      CheckEq(s, "Line 55", "Prorated special credits must match § 17055(a) proration", e.line55ProratedSpecialCredits, r.line55ProratedSpecialCredits) +
      CheckEq(s, "Line 72", "Behavioral Health Services Tax must be 1% of max(0, line 35 - $1,000,000)", e.line72BehavioralHealthTax, r.line72BehavioralHealthTax) +
      CheckEq(s, "Net Tax", "Net tax after credits must be max(0, line 42 - all credits)", e.netTaxAfterCredits, r.netTaxAfterCredits) +
      CheckEq(s, "Total Tax", "Total tax must equal net tax after credits plus line 72 BHST", e.totalTaxWithBhst, r.totalTaxWithBhst)
  }

  function Check_CA_RTC_17041_NR_Default(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    requires ValidFacts(f)
    ensures |Check_CA_RTC_17041_NR_Default(f, r)| == 0 <==> ReturnObeys_CA_RTC_17041_NR(f, DEFAULT_POLICY, r)
  {
    Check_CA_RTC_17041_NR(f, DEFAULT_POLICY, r)
  }

  // ---------------------------------------------------------------------------
  // Statutory Subdivision Coverage & Compiled Citations
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<TaxCore.ClauseCitation> {
    [
      ClauseCitation("Clause_17041_StdDeduction", [CaSourceIds.CORPUS_ca_540nr_booklet_2025__ca_amounts_4__b10]),
      ClauseCitation("Clause_17041_Line15_AgiAfterSubtractions", [CaSourceIds.CORPUS_ca_540nr_face_2025__face_page_2__b01]),
      ClauseCitation("Clause_17041_Line17_TotalAgi", [
        CaSourceIds.CORPUS_ca_540nr_face_2025__face_page_2__b01,
        CaSourceIds.CORPUS_ca_540nr_booklet_2025__dependent_1_dependent_2_dependent_3__b04
      ]),
      ClauseCitation("Clause_17041_Line18_Deduction", [CaSourceIds.CORPUS_ca_540nr_face_2025__face_page_2__b01]),
      ClauseCitation("Clause_17041_Line19_TotalTaxableIncome", [CaSourceIds.CORPUS_ca_540nr_face_2025__face_page_2__b01]),
      ClauseCitation("Clause_17041_ScheduleX_Cents", [CaSourceIds.CORPUS_ca_540nr_booklet_2025__schedule_x__b01]),
      ClauseCitation("Clause_17041_ScheduleY_Cents", [CaSourceIds.CORPUS_ca_540nr_booklet_2025__schedule_x__b01]),
      ClauseCitation("Clause_17041_ScheduleZ_Cents", [CaSourceIds.CORPUS_ca_540nr_booklet_2025__head_of_household_2__b01]),
      ClauseCitation("Clause_17041_ScheduleTaxDollars", [
        CaSourceIds.CA_RTC_s17041__b,
        CaSourceIds.CA_RTC_s17041__d,
        CaSourceIds.CORPUS_ca_540nr_booklet_2025__example_your_income__b01
      ]),
      ClauseCitation("Clause_17041_Line31_TotalTax", [CaSourceIds.CORPUS_ca_540nr_booklet_2025__line_31_tax__b01]),
      ClauseCitation("Clause_17041_Line32_CaAgi", [
        CaSourceIds.CORPUS_ca_540nr_booklet_2025__line_32_ca_adjusted_gross_income__b01,
        CaSourceIds.CORPUS_ca_540nr_booklet_2025__line_27_total_3__b01
      ]),
      ClauseCitation("Clause_17041i_DeductionPctBps", [
        CaSourceIds.CA_RTC_s17041__i_1,
        CaSourceIds.CORPUS_ca_540nr_booklet_2025__ca_amounts_4__b10
      ]),
      ClauseCitation("Clause_17041i_CaDeduction_Mode", [
        CaSourceIds.CA_RTC_s17041__i_1,
        CaSourceIds.CORPUS_ca_540nr_booklet_2025__ca_amounts_4__b10
      ]),
      ClauseCitation("Clause_17041i_Line35_CaTaxableIncome", [
        CaSourceIds.CA_RTC_s17041__i_1,
        CaSourceIds.CORPUS_ca_540nr_booklet_2025__ca_amounts_4__b10,
        CaSourceIds.CORPUS_ca_540nr_booklet_2025__line_5_california_taxable_income__b01
      ]),
      ClauseCitation("Clause_17041bd_Line36_TaxRateBps", [CaSourceIds.CORPUS_ca_540nr_face_2025__face_page_2__b01]),
      ClauseCitation("Clause_17041bd_Line37_CaTaxBeforeExemptions_Mode", [
        CaSourceIds.CA_RTC_s17041__b,
        CaSourceIds.CA_RTC_s17041__d,
        CaSourceIds.CORPUS_ca_540nr_face_2025__face_page_2__b01
      ]),
      ClauseCitation("Clause_17055_CreditPctBps_Mode", [
        CaSourceIds.CA_RTC_s17055__a,
        CaSourceIds.CORPUS_ca_540nr_booklet_2025__line_38_ca_exemption_credit_percentage__b01,
        CaSourceIds.CORPUS_ca_540nr_booklet_2025__part_i__b01
      ]),
      ClauseCitation("Clause_17055_ProrateCredit_Mode", [CaSourceIds.CA_RTC_s17055__a]),
      ClauseCitation("Clause_17048_NrInRateScheduleScope", [
        CaSourceIds.CA_RTC_s17048__a,
        CaSourceIds.CORPUS_ca_540nr_booklet_2025__line_31_tax__b01
      ]),
      ClauseCitation("Clause_17054_ExemptionPhaseoutThreshold", [
        CaSourceIds.CORPUS_ca_540nr_booklet_2025__line_39_ca_prorated_exemption_credits__b01
      ]),
      ClauseCitation("Clause_17054_AgiWorksheetLineN", [
        CaSourceIds.CORPUS_ca_540nr_booklet_2025__agi_limitation_worksheet__b02
      ]),
      ClauseCitation("Clause_17054_UnreducedExemptionCredits", [
        CaSourceIds.CORPUS_ca_540nr_booklet_2025__line_39_ca_prorated_exemption_credits__b01
      ]),
      ClauseCitation("Clause_17055_Line39_CaProratedExemptions", [
        CaSourceIds.CA_RTC_s17055__a,
        CaSourceIds.CORPUS_ca_540nr_booklet_2025__line_39_ca_prorated_exemption_credits__b01,
        CaSourceIds.CORPUS_ca_540nr_booklet_2025__agi_limitation_worksheet__b02
      ]),
      ClauseCitation("Clause_17041_Line40_CaRegularTaxBeforeCredits", [CaSourceIds.CORPUS_ca_540nr_face_2025__face_page_2__b02]),
      ClauseCitation("Clause_17041_Line42_TaxAfterOtherTax", [CaSourceIds.CORPUS_ca_540nr_face_2025__face_page_2__b02]),
      ClauseCitation("Clause_17054_Line51_JointCustodyHohCredit", [
        CaSourceIds.CORPUS_ca_540nr_booklet_2025__line_51_credit_for_joint_custody_head_of_household__b01,
        CaSourceIds.CORPUS_ca_540nr_booklet_2025__line_51_credit_for_joint_custody_head_of_household__b02
      ]),
      ClauseCitation("Clause_17055_Line55_ProratedSpecialCredits", [
        CaSourceIds.CA_RTC_s17055__a,
        CaSourceIds.CA_RTC_s17055__b,
        CaSourceIds.CORPUS_ca_540nr_booklet_2025__part_i__b01
      ]),
      ClauseCitation("Clause_17043_Line72_BehavioralHealthTax", [
        CaSourceIds.CORPUS_ca_540nr_booklet_2025__line_72_behavioral_health_services_tax__b01
      ])
    ]
  }

  function Coverage(): TaxCore.ModuleCoverage {
    ModuleCoverage(
      moduleName := "CA_RTC_17041_NR_NonresidentRatio",
      coveredSections := [CaSourceIds.SEC_CA_RTC_s17041, CaSourceIds.SEC_CA_RTC_s17055],
      clauseCitations := ClauseCitations(),
      outOfScope := [
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17041__a, "Full-year resident non-HOH bracket schedule is covered by sibling module CA_RTC_17041_TaxBrackets."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17041__c_1, "Full-year resident Head of Household bracket schedule is covered by sibling module CA_RTC_17041_TaxBrackets."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17041__c_2, "Expired 2009-2010 resident HOH +0.25% surcharge is covered by sibling module CA_RTC_17041_TaxBrackets."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17041__e, "Estates, trusts, and common trust funds file Form 541 outside individual Form 540NR scope."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17041__f, "Legal characterization declaring that Personal Income Tax is not a surtax has no numeric calculation."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17041__g, "Kiddie tax under IRC § 1(g) (FTB 3800/3803) is covered by sibling module CA_RTC_19136_17041g_EstTaxKiddie."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17041__h, "Annual CCPI bracket indexing formula is covered by sibling module CA_RTC_17041_TaxBrackets; TY 2025 Schedules X/Y/Z are pre-indexed."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17041__i_2, "Prior-year nonresident NOL carryover sourcing restriction is computed upstream on Schedule CA (540NR) Part II / FTB 3805V."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17041__i_3, "Suspended losses, carryovers, and deferred income sourcing rules are computed upstream on Schedule CA (540NR) Part II.")
      ]
    )
  }

  // ---------------------------------------------------------------------------
  // Machine-Checked Z3 Theorems / Lemmas
  // ---------------------------------------------------------------------------

  // 1. Soundness (explicit standalone theorem matching Check_CA_RTC_17041_NR postcondition)
  lemma Soundness(f: Facts, p: Policy, r: ReturnSnapshot)
    requires ValidFacts(f)
    requires |Check_CA_RTC_17041_NR(f, p, r)| == 0
    ensures ReturnObeys_CA_RTC_17041_NR(f, p, r)
  {}

  // 2. Uniqueness (no loophole: at most one valid ReturnSnapshot per (Facts, Policy))
  lemma Uniqueness_NoLoophole(f: Facts, p: Policy, r1: ReturnSnapshot, r2: ReturnSnapshot)
    requires ValidFacts(f)
    requires ReturnObeys_CA_RTC_17041_NR(f, p, r1)
    requires ReturnObeys_CA_RTC_17041_NR(f, p, r2)
    ensures r1 == r2
  {}

  // 3. Schedule tax non-negativity and zero-at-zero
  lemma ScheduleTaxNonNeg(status: FilingStatus, ti: Dollars)
    requires ti >= 0
    ensures Clause_17041_ScheduleTaxDollars(status, ti) >= 0
    ensures ti == 0 ==> Clause_17041_ScheduleTaxDollars(status, ti) == 0
  {
    match status {
      case Single => assert Clause_17041_ScheduleX_Cents(ti) >= 0;
      case MFS => assert Clause_17041_ScheduleX_Cents(ti) >= 0;
      case MFJ => assert Clause_17041_ScheduleY_Cents(ti) >= 0;
      case QSS => assert Clause_17041_ScheduleY_Cents(ti) >= 0;
      case HOH => assert Clause_17041_ScheduleZ_Cents(ti) >= 0;
    }
    RoundRatioNonNeg(match status {
      case Single => Clause_17041_ScheduleX_Cents(ti)
      case MFS => Clause_17041_ScheduleX_Cents(ti)
      case MFJ => Clause_17041_ScheduleY_Cents(ti)
      case QSS => Clause_17041_ScheduleY_Cents(ti)
      case HOH => Clause_17041_ScheduleZ_Cents(ti)
    }, 100);
  }

  // Helper lemma for BracketTaxCents monotonicity within a single bracket
  lemma BracketTaxCentsMonotone(ti1: Dollars, ti2: Dollars, floor: Dollars, baseCents: Cents, rateBps: BasisPoints)
    requires floor <= ti1 <= ti2 && rateBps >= 0
    ensures BracketTaxCents(ti1, floor, baseCents, rateBps) <= BracketTaxCents(ti2, floor, baseCents, rateBps)
  {
    RoundRatioMonotone((ti1 - floor) * rateBps, (ti2 - floor) * rateBps, 100);
  }

  // 4. Schedule tax monotonicity across all brackets and filing statuses
  lemma ScheduleTaxMonotone(status: FilingStatus, ti1: Dollars, ti2: Dollars)
    requires 0 <= ti1 <= ti2
    ensures Clause_17041_ScheduleTaxDollars(status, ti1) <= Clause_17041_ScheduleTaxDollars(status, ti2)
  {
    var c1 := match status {
      case Single => Clause_17041_ScheduleX_Cents(ti1)
      case MFS => Clause_17041_ScheduleX_Cents(ti1)
      case MFJ => Clause_17041_ScheduleY_Cents(ti1)
      case QSS => Clause_17041_ScheduleY_Cents(ti1)
      case HOH => Clause_17041_ScheduleZ_Cents(ti1)
    };
    var c2 := match status {
      case Single => Clause_17041_ScheduleX_Cents(ti2)
      case MFS => Clause_17041_ScheduleX_Cents(ti2)
      case MFJ => Clause_17041_ScheduleY_Cents(ti2)
      case QSS => Clause_17041_ScheduleY_Cents(ti2)
      case HOH => Clause_17041_ScheduleZ_Cents(ti2)
    };
    assert c1 <= c2 by {
      match status {
        case Single => ScheduleXCentsMonotone(ti1, ti2);
        case MFS => ScheduleXCentsMonotone(ti1, ti2);
        case MFJ => ScheduleYCentsMonotone(ti1, ti2);
        case QSS => ScheduleYCentsMonotone(ti1, ti2);
        case HOH => ScheduleZCentsMonotone(ti1, ti2);
      }
    }
    RoundRatioMonotone(c1, c2, 100);
  }

  lemma ScheduleXCentsMonotone(ti1: Dollars, ti2: Dollars)
    requires 0 <= ti1 <= ti2
    ensures Clause_17041_ScheduleX_Cents(ti1) <= Clause_17041_ScheduleX_Cents(ti2)
    decreases ti2 - ti1
  {
    if ti1 < 11079 && ti2 > 11079 {
      ScheduleXCentsMonotone(ti1, 11079);
      ScheduleXCentsMonotone(11079, ti2);
    } else if ti1 < 26264 && ti2 > 26264 {
      ScheduleXCentsMonotone(ti1, 26264);
      ScheduleXCentsMonotone(26264, ti2);
    } else if ti1 < 41452 && ti2 > 41452 {
      ScheduleXCentsMonotone(ti1, 41452);
      ScheduleXCentsMonotone(41452, ti2);
    } else if ti1 < 57542 && ti2 > 57542 {
      ScheduleXCentsMonotone(ti1, 57542);
      ScheduleXCentsMonotone(57542, ti2);
    } else if ti1 < 72724 && ti2 > 72724 {
      ScheduleXCentsMonotone(ti1, 72724);
      ScheduleXCentsMonotone(72724, ti2);
    } else if ti1 < 371479 && ti2 > 371479 {
      ScheduleXCentsMonotone(ti1, 371479);
      ScheduleXCentsMonotone(371479, ti2);
    } else if ti1 < 445771 && ti2 > 445771 {
      ScheduleXCentsMonotone(ti1, 445771);
      ScheduleXCentsMonotone(445771, ti2);
    } else if ti1 < 742953 && ti2 > 742953 {
      ScheduleXCentsMonotone(ti1, 742953);
      ScheduleXCentsMonotone(742953, ti2);
    }
  }

  lemma ScheduleYCentsMonotone(ti1: Dollars, ti2: Dollars)
    requires 0 <= ti1 <= ti2
    ensures Clause_17041_ScheduleY_Cents(ti1) <= Clause_17041_ScheduleY_Cents(ti2)
    decreases ti2 - ti1
  {
    if ti1 < 22158 && ti2 > 22158 {
      ScheduleYCentsMonotone(ti1, 22158);
      ScheduleYCentsMonotone(22158, ti2);
    } else if ti1 < 52528 && ti2 > 52528 {
      ScheduleYCentsMonotone(ti1, 52528);
      ScheduleYCentsMonotone(52528, ti2);
    } else if ti1 < 82904 && ti2 > 82904 {
      ScheduleYCentsMonotone(ti1, 82904);
      ScheduleYCentsMonotone(82904, ti2);
    } else if ti1 < 115084 && ti2 > 115084 {
      ScheduleYCentsMonotone(ti1, 115084);
      ScheduleYCentsMonotone(115084, ti2);
    } else if ti1 < 145448 && ti2 > 145448 {
      ScheduleYCentsMonotone(ti1, 145448);
      ScheduleYCentsMonotone(145448, ti2);
    } else if ti1 < 742958 && ti2 > 742958 {
      ScheduleYCentsMonotone(ti1, 742958);
      ScheduleYCentsMonotone(742958, ti2);
    } else if ti1 < 891542 && ti2 > 891542 {
      ScheduleYCentsMonotone(ti1, 891542);
      ScheduleYCentsMonotone(891542, ti2);
    } else if ti1 < 1485906 && ti2 > 1485906 {
      ScheduleYCentsMonotone(ti1, 1485906);
      ScheduleYCentsMonotone(1485906, ti2);
    }
  }

  lemma ScheduleZCentsMonotone(ti1: Dollars, ti2: Dollars)
    requires 0 <= ti1 <= ti2
    ensures Clause_17041_ScheduleZ_Cents(ti1) <= Clause_17041_ScheduleZ_Cents(ti2)
    decreases ti2 - ti1
  {
    if ti1 < 22173 && ti2 > 22173 {
      ScheduleZCentsMonotone(ti1, 22173);
      ScheduleZCentsMonotone(22173, ti2);
    } else if ti1 < 52530 && ti2 > 52530 {
      ScheduleZCentsMonotone(ti1, 52530);
      ScheduleZCentsMonotone(52530, ti2);
    } else if ti1 < 67716 && ti2 > 67716 {
      ScheduleZCentsMonotone(ti1, 67716);
      ScheduleZCentsMonotone(67716, ti2);
    } else if ti1 < 83805 && ti2 > 83805 {
      ScheduleZCentsMonotone(ti1, 83805);
      ScheduleZCentsMonotone(83805, ti2);
    } else if ti1 < 98990 && ti2 > 98990 {
      ScheduleZCentsMonotone(ti1, 98990);
      ScheduleZCentsMonotone(98990, ti2);
    } else if ti1 < 505208 && ti2 > 505208 {
      ScheduleZCentsMonotone(ti1, 505208);
      ScheduleZCentsMonotone(505208, ti2);
    } else if ti1 < 606251 && ti2 > 606251 {
      ScheduleZCentsMonotone(ti1, 606251);
      ScheduleZCentsMonotone(606251, ti2);
    } else if ti1 < 1010417 && ti2 > 1010417 {
      ScheduleZCentsMonotone(ti1, 1010417);
      ScheduleZCentsMonotone(1010417, ti2);
    }
  }

  // Helper: RoundRatio(a * d, d) == a for d > 0
  lemma RoundRatioExactMultiple(a: int, d: int)
    requires d > 0
    ensures RoundRatio(a * d, d) == a
  {
    var k := 2 * d;
    var num := 2 * (a * d) + d;
    var q := num / k;
    var r := num % k;
    assert num == a * k + d;
    assert q * k + r == num;
    assert 0 <= r < k;
    if q > a {
      assert (q - a) >= 1;
      assert (q - a) * k >= k;
      assert q * k + r > a * k + d;
    } else if q < a {
      assert (a - q) >= 1;
      assert (a - q) * k >= k;
      assert q * k + r < a * k + d;
    }
  }

  lemma CaDeductionBounds(totalDed: Dollars, caAgi: Dollars, totalAgi: Dollars, mode: DeductionPctMode)
    requires totalDed >= 0
    ensures 0 <= Clause_17041i_CaDeduction_Mode(totalDed, caAgi, totalAgi, mode) <= totalDed
  {
    match mode {
      case FourDecimalCapped =>
        var bps := Clause_17041i_DeductionPctBps(caAgi, totalAgi);
        assert 0 <= bps <= ONE_HUNDRED_PCT_BPS;
        RoundRatioNonNeg(totalDed * bps, ONE_HUNDRED_PCT_BPS);
        RoundRatioMonotone(totalDed * bps, totalDed * ONE_HUNDRED_PCT_BPS, ONE_HUNDRED_PCT_BPS);
        RoundRatioExactMultiple(totalDed, ONE_HUNDRED_PCT_BPS);
      case ExactCapped =>
        if caAgi > 0 && totalAgi > 0 && caAgi < totalAgi {
          RoundRatioNonNeg(totalDed * caAgi, totalAgi);
          RoundRatioMonotone(totalDed * caAgi, totalDed * totalAgi, totalAgi);
          RoundRatioExactMultiple(totalDed, totalAgi);
        }
    }
  }

  lemma ProrateCreditBounds(
    creditAmount: Dollars,
    caTi: Dollars,
    totalTi: Dollars,
    capMode: CreditPctCapMode,
    precMode: CreditPctPrecision
  )
    requires creditAmount >= 0 && caTi >= 0 && totalTi >= 0
    ensures Clause_17055_ProrateCredit_Mode(creditAmount, caTi, totalTi, capMode, precMode) >= 0
    ensures capMode == CappedAtOne ==>
            Clause_17055_ProrateCredit_Mode(creditAmount, caTi, totalTi, capMode, precMode) <= creditAmount
  {
    if creditAmount > 0 && caTi > 0 && totalTi > 0 {
      match precMode {
        case CreditExactRatio =>
          var num := match capMode {
            case CappedAtOne => Min(caTi, totalTi)
            case UncappedRatio => caTi
          };
          RoundRatioNonNeg(creditAmount * num, totalTi);
          if capMode == CappedAtOne {
            RoundRatioMonotone(creditAmount * num, creditAmount * totalTi, totalTi);
            RoundRatioExactMultiple(creditAmount, totalTi);
          }
        case CreditFourDecimal =>
          var bps := Clause_17055_CreditPctBps_Mode(caTi, totalTi, capMode);
          RoundRatioNonNeg(caTi * ONE_HUNDRED_PCT_BPS, totalTi);
          assert bps >= 0;
          RoundRatioNonNeg(creditAmount * bps, ONE_HUNDRED_PCT_BPS);
          if capMode == CappedAtOne {
            assert bps <= ONE_HUNDRED_PCT_BPS;
            RoundRatioMonotone(creditAmount * bps, creditAmount * ONE_HUNDRED_PCT_BPS, ONE_HUNDRED_PCT_BPS);
            RoundRatioExactMultiple(creditAmount, ONE_HUNDRED_PCT_BPS);
          }
      }
    }
  }

  // 5. Statutory non-negativity and upper bounds
  lemma StatutoryBounds(f: Facts, p: Policy)
    requires ValidFacts(f)
    ensures var e := ExpectedReturn(f, p);
      e.line18Deduction >= CA_STD_DED_SINGLE_MFS &&
      e.line19TotalTaxableIncome >= 0 &&
      e.line31TotalTax >= 0 &&
      0 <= e.partIvLine3DeductionPctBps <= ONE_HUNDRED_PCT_BPS &&
      0 <= e.partIvLine4CaDeduction <= e.line18Deduction &&
      e.line35CaTaxableIncome >= 0 &&
      e.line36TaxRateBps >= 0 &&
      e.line37CaTaxBeforeExemptions >= 0 &&
      e.line38ExemptionPctBps >= 0 &&
      e.line39CaProratedExemptions >= 0 &&
      0 <= e.line40CaRegularTaxBeforeCredits <= e.line37CaTaxBeforeExemptions &&
      e.line42TaxAfterOtherTax >= 0 &&
      0 <= e.line51JointCustodyHohCredit <= CA_JOINT_CUSTODY_HOH_MAX &&
      e.line54CreditPctBps == e.line38ExemptionPctBps &&
      e.line55ProratedSpecialCredits >= 0 &&
      e.line72BehavioralHealthTax >= 0 &&
      e.netTaxAfterCredits >= 0 &&
      e.totalTaxWithBhst >= 0 &&
      (p.creditPctCapMode == CappedAtOne ==>
        e.line38ExemptionPctBps <= ONE_HUNDRED_PCT_BPS &&
        e.line39CaProratedExemptions <= Clause_17054_UnreducedExemptionCredits(f) &&
        e.line55ProratedSpecialCredits <= f.proratableSpecialCredits)
  {
    var e := ExpectedReturn(f, p);
    var totalAgi := Clause_17041_Line17_TotalAgi(f);
    var totalTi := Clause_17041_Line19_TotalTaxableIncome(f);
    var totalTax := Clause_17041_Line31_TotalTax(f);
    var unreduced := Clause_17054_UnreducedExemptionCredits(f);
    if !f.hasFtb3800Override {
      ScheduleTaxNonNeg(f.filingStatus, totalTi);
    }
    assert totalTax >= 0;
    CaDeductionBounds(e.line18Deduction, f.caAgi, totalAgi, p.deductionPctMode);
    if totalTi > 0 {
      RoundRatioNonNeg(totalTax * ONE_HUNDRED_PCT_BPS, totalTi);
      RoundRatioNonNeg(e.line35CaTaxableIncome * totalTax, totalTi);
      RoundRatioNonNeg(e.line35CaTaxableIncome * e.line36TaxRateBps, ONE_HUNDRED_PCT_BPS);
      RoundRatioNonNeg(e.line35CaTaxableIncome * ONE_HUNDRED_PCT_BPS, totalTi);
    }
    ProrateCreditBounds(unreduced, e.line35CaTaxableIncome, totalTi, p.creditPctCapMode, p.creditPctPrecision);
    ProrateCreditBounds(f.proratableSpecialCredits, e.line35CaTaxableIncome, totalTi, p.creditPctCapMode, p.creditPctPrecision);
    RoundRatioNonNeg(Pos(e.line35CaTaxableIncome - CA_BHST_THRESHOLD) * CA_BHST_RATE_PCT, 100);
  }

  // 6. Full-year resident equivalence: when caAGI == totalAGI > 0, 540NR equals Form 540!
  lemma FullYearResidentEquivalence(f: Facts, p: Policy)
    requires ValidFacts(f)
    requires f.caAgi == Clause_17041_Line17_TotalAgi(f) && f.caAgi > 0
    requires Clause_17041_Line19_TotalTaxableIncome(f) > 0
    requires p.taxRatePrecision == ExactRatio
    ensures var e := ExpectedReturn(f, p);
      e.partIvLine3DeductionPctBps == ONE_HUNDRED_PCT_BPS &&
      e.partIvLine4CaDeduction == e.line18Deduction &&
      e.line35CaTaxableIncome == e.line19TotalTaxableIncome &&
      e.line37CaTaxBeforeExemptions == e.line31TotalTax &&
      e.line38ExemptionPctBps == ONE_HUNDRED_PCT_BPS &&
      e.line39CaProratedExemptions == Clause_17054_UnreducedExemptionCredits(f) &&
      e.line55ProratedSpecialCredits == f.proratableSpecialCredits &&
      e.line40CaRegularTaxBeforeCredits == Pos(e.line31TotalTax - Clause_17054_UnreducedExemptionCredits(f))
  {
    var totalTi := Clause_17041_Line19_TotalTaxableIncome(f);
    var totalDed := Clause_17041_Line18_Deduction(f);
    var totalTax := Clause_17041_Line31_TotalTax(f);
    var unreduced := Clause_17054_UnreducedExemptionCredits(f);
    RoundRatioExactMultiple(totalDed, ONE_HUNDRED_PCT_BPS);
    RoundRatioExactMultiple(totalTax, totalTi);
    RoundRatioExactMultiple(ONE_HUNDRED_PCT_BPS, totalTi);
    RoundRatioExactMultiple(unreduced, totalTi);
    RoundRatioExactMultiple(unreduced, ONE_HUNDRED_PCT_BPS);
    RoundRatioExactMultiple(f.proratableSpecialCredits, totalTi);
    RoundRatioExactMultiple(f.proratableSpecialCredits, ONE_HUNDRED_PCT_BPS);
  }

  // 7. Zero CA income => zero CA tax (and zero prorated deductions/credits/BHST)
  lemma ZeroCaIncomeZeroCaTax(f: Facts, p: Policy)
    requires ValidFacts(f)
    requires f.caAgi <= 0 && f.line41OtherTax == 0
    ensures var e := ExpectedReturn(f, p);
      e.partIvLine3DeductionPctBps == 0 &&
      e.partIvLine4CaDeduction == 0 &&
      e.line35CaTaxableIncome == 0 &&
      e.line37CaTaxBeforeExemptions == 0 &&
      e.line38ExemptionPctBps == 0 &&
      e.line39CaProratedExemptions == 0 &&
      e.line40CaRegularTaxBeforeCredits == 0 &&
      e.line42TaxAfterOtherTax == 0 &&
      e.line55ProratedSpecialCredits == 0 &&
      e.line72BehavioralHealthTax == 0 &&
      e.netTaxAfterCredits == 0 &&
      e.totalTaxWithBhst == 0
  {}

  // 8. Zero total taxable income => zero regular CA tax (assuming no FTB 3800/3803 override)
  lemma ZeroTotalTaxableIncomeZeroTax(f: Facts, p: Policy)
    requires ValidFacts(f)
    requires Clause_17041_Line19_TotalTaxableIncome(f) == 0
    requires !f.hasFtb3800Override && f.ftb3803Tax == 0
    ensures var e := ExpectedReturn(f, p);
      e.line31TotalTax == 0 &&
      e.line36TaxRateBps == 0 &&
      e.line37CaTaxBeforeExemptions == 0 &&
      e.line38ExemptionPctBps == 0 &&
      e.line39CaProratedExemptions == 0 &&
      e.line40CaRegularTaxBeforeCredits == 0
  {}

  // 9a. Conflict 1 divergence witness: ExactRatio vs FourDecimalRate diverges by $5
  //     even for a full-year resident at (totalTI = caTI = 100,000, totalTax = 5,745).
  lemma TaxRatePrecisionDivergenceWitness()
    ensures Clause_17041bd_Line37_CaTaxBeforeExemptions_Mode(100000, 5745, 100000, ExactRatio) == 5745
    ensures Clause_17041bd_Line37_CaTaxBeforeExemptions_Mode(100000, 5745, 100000, FourDecimalRate) == 5750
    ensures Clause_17041bd_Line37_CaTaxBeforeExemptions_Mode(100000, 5745, 100000, ExactRatio) !=
            Clause_17041bd_Line37_CaTaxBeforeExemptions_Mode(100000, 5745, 100000, FourDecimalRate)
  {}

  lemma MulLtPos(x: int, y: int, z: int)
    requires x < y && z > 0
    ensures x * z < y * z
  {
    assert (y - x) * z > 0;
  }

  lemma DivCrossEq(a: int, b: int, c: int, d: int)
    requires b > 0 && d > 0 && a * d == c * b
    ensures a / b == c / d
  {
    var q1 := a / b;
    var r1 := a % b;
    var q2 := c / d;
    var r2 := c % d;
    assert q1 * b + r1 == a && 0 <= r1 < b;
    assert q2 * d + r2 == c && 0 <= r2 < d;
    assert q1 * (b * d) + r1 * d == q2 * (b * d) + r2 * b by {
      calc {
        q1 * (b * d) + r1 * d;
        == (q1 * b + r1) * d;
        == a * d;
        == c * b;
        == (q2 * d + r2) * b;
        == q2 * (b * d) + r2 * b;
      }
    }
    var bd := b * d;
    assert bd > 0;
    MulLtPos(r2, d, b);
    MulLtPos(r1, b, d);
    assert 0 <= r2 * b < bd;
    assert 0 <= r1 * d < bd;
    assert (q1 - q2) * bd == r2 * b - r1 * d;
    if q1 > q2 {
      assert (q1 - q2) >= 1;
      MulLtPos(0, q1 - q2, bd);
      assert (q1 - q2) * bd >= bd;
    } else if q1 < q2 {
      assert (q2 - q1) >= 1;
      MulLtPos(0, q2 - q1, bd);
      assert (q2 - q1) * bd >= bd;
    }
  }

  // 9b. Conflict 1 boundary: agree whenever totalTax / totalTi is an exact 4-decimal rate
  lemma TaxRatePrecisionAgreeWhenExactBps(caTi: Dollars, totalTax: Dollars, totalTi: Dollars)
    requires caTi >= 0 && totalTax >= 0 && totalTi > 0
    requires (totalTax * ONE_HUNDRED_PCT_BPS) % totalTi == 0
    ensures Clause_17041bd_Line37_CaTaxBeforeExemptions_Mode(caTi, totalTax, totalTi, ExactRatio) ==
            Clause_17041bd_Line37_CaTaxBeforeExemptions_Mode(caTi, totalTax, totalTi, FourDecimalRate)
  {
    var bps := (totalTax * ONE_HUNDRED_PCT_BPS) / totalTi;
    assert bps * totalTi == totalTax * ONE_HUNDRED_PCT_BPS;
    RoundRatioExactMultiple(bps, totalTi);
    assert RoundRatio(totalTax * ONE_HUNDRED_PCT_BPS, totalTi) == bps;
    var a := 2 * (caTi * totalTax) + totalTi;
    var b := 2 * totalTi;
    var c := 2 * (caTi * bps) + ONE_HUNDRED_PCT_BPS;
    var d := 2 * ONE_HUNDRED_PCT_BPS;
    calc {
      a * d;
      == (2 * (caTi * totalTax) + totalTi) * (2 * ONE_HUNDRED_PCT_BPS);
      == 4 * caTi * (totalTax * ONE_HUNDRED_PCT_BPS) + 2 * totalTi * ONE_HUNDRED_PCT_BPS;
      == 4 * caTi * (bps * totalTi) + 2 * totalTi * ONE_HUNDRED_PCT_BPS;
      == (2 * (caTi * bps) + ONE_HUNDRED_PCT_BPS) * (2 * totalTi);
      == c * b;
    }
    DivCrossEq(a, b, c, d);
  }

  // 10a. Non-CA loss can push uncapped CA percentage above 100% (1.0000); Part IV line 3 caps it
  lemma NonCaLossDeductionPctExceeds100()
    ensures UncappedDeductionPctBps(120000, 100000) == 12000
    ensures UncappedDeductionPctBps(120000, 100000) > ONE_HUNDRED_PCT_BPS
    ensures Clause_17041i_DeductionPctBps(120000, 100000) == ONE_HUNDRED_PCT_BPS
  {}

  // 10b. Conflict 2 divergence witness: FourDecimalCapped vs ExactCapped
  lemma DeductionPctModesDiverge()
    ensures Clause_17041i_CaDeduction_Mode(10000, 1, 3, FourDecimalCapped) == 3333
    ensures Clause_17041i_CaDeduction_Mode(10000, 1, 3, ExactCapped) == 3333
    ensures Clause_17041i_CaDeduction_Mode(100000, 1, 3, FourDecimalCapped) == 33330
    ensures Clause_17041i_CaDeduction_Mode(100000, 1, 3, ExactCapped) == 33333
    ensures Clause_17041i_CaDeduction_Mode(100000, 1, 3, FourDecimalCapped) !=
            Clause_17041i_CaDeduction_Mode(100000, 1, 3, ExactCapped)
  {}

  // 10c. Conflict 2 boundary proof: agree when caAgi <= 0 or caAgi >= totalAgi
  lemma DeductionPctModesAgreeAtBoundaries(totalDeduction: Dollars, caAgi: Dollars, totalAgi: Dollars)
    requires totalDeduction >= 0
    requires caAgi <= 0 || totalAgi <= 0 || caAgi >= totalAgi
    ensures Clause_17041i_CaDeduction_Mode(totalDeduction, caAgi, totalAgi, FourDecimalCapped) ==
            Clause_17041i_CaDeduction_Mode(totalDeduction, caAgi, totalAgi, ExactCapped)
  {
    if caAgi > 0 {
      RoundRatioExactMultiple(totalDeduction, ONE_HUNDRED_PCT_BPS);
    }
  }

  // 11a. Conflict 3 divergence witness: non-CA loss makes caTi > totalTi -> credit > 100% if uncapped
  lemma CreditPctCapDivergenceWitness()
    ensures Clause_17055_ProrateCredit_Mode(300, 120000, 100000, CappedAtOne, CreditExactRatio) == 300
    ensures Clause_17055_ProrateCredit_Mode(300, 120000, 100000, UncappedRatio, CreditExactRatio) == 360
    ensures Clause_17055_CreditPctBps_Mode(120000, 100000, CappedAtOne) == ONE_HUNDRED_PCT_BPS
    ensures Clause_17055_CreditPctBps_Mode(120000, 100000, UncappedRatio) == 12000
  {}

  // 11b. Conflict 3 boundary proof: agree everywhere in the normal zone 0 <= caTi <= totalTi
  lemma CreditPctCapAgreeInNormalZone(
    creditAmount: Dollars,
    caTi: Dollars,
    totalTi: Dollars,
    precMode: CreditPctPrecision
  )
    requires creditAmount >= 0 && 0 <= caTi <= totalTi
    ensures Clause_17055_ProrateCredit_Mode(creditAmount, caTi, totalTi, CappedAtOne, precMode) ==
            Clause_17055_ProrateCredit_Mode(creditAmount, caTi, totalTi, UncappedRatio, precMode)
    ensures Clause_17055_CreditPctBps_Mode(caTi, totalTi, CappedAtOne) ==
            Clause_17055_CreditPctBps_Mode(caTi, totalTi, UncappedRatio)
  {
    if caTi > 0 && totalTi > 0 {
      assert caTi * ONE_HUNDRED_PCT_BPS <= totalTi * ONE_HUNDRED_PCT_BPS;
      RoundRatioMonotone(caTi * ONE_HUNDRED_PCT_BPS, totalTi * ONE_HUNDRED_PCT_BPS, totalTi);
      RoundRatioExactMultiple(ONE_HUNDRED_PCT_BPS, totalTi);
    }
  }

  // 12. Conflict 4 lemma: line 39 threshold differs for MFJ at $400k, matches for Single/MFS
  lemma ExemptionThresholdDivergesForMfj400k()
    ensures 400000 > CA_EXEMPT_THRESHOLD_SINGLE_MFS
    ensures !(400000 > Clause_17054_ExemptionPhaseoutThreshold(MFJ))
    ensures Clause_17054_ExemptionPhaseoutThreshold(Single) == CA_EXEMPT_THRESHOLD_SINGLE_MFS
    ensures Clause_17054_ExemptionPhaseoutThreshold(MFS) == CA_EXEMPT_THRESHOLD_SINGLE_MFS
  {}

  // 13. Joint Custody HOH credit eligibility & mutual exclusion with Dependent Parent credit
  lemma JointCustodyHohMutuallyExclusive(f: Facts)
    requires ValidFacts(f)
    ensures (f.filingStatus == HOH || f.filingStatus == MFJ || f.filingStatus == QSS ||
             f.claimsDependentParentCredit || (f.filingStatus == MFS && !f.livedApartAllYear)) ==>
            Clause_17054_Line51_JointCustodyHohCredit(f) == 0
    ensures Clause_17054_Line51_JointCustodyHohCredit(f) <= CA_JOINT_CUSTODY_HOH_MAX
  {}

  // 14. Behavioral Health Services Tax threshold property (1% over $1,000,000)
  lemma BehavioralHealthTaxThreshold(caTi: Dollars)
    requires caTi >= 0
    ensures caTi <= CA_BHST_THRESHOLD ==> Clause_17043_Line72_BehavioralHealthTax(caTi) == 0
    ensures caTi >= CA_BHST_THRESHOLD + 50 ==> Clause_17043_Line72_BehavioralHealthTax(caTi) >= 1
  {}

  // 15. Worked example from 2025 FTB 540NR Booklet (Chris & Pat Smith, MFJ, line 19 = $125,000 -> $4,768)
  lemma BookletExample_ChrisAndPatSmith()
    ensures Clause_17041_ScheduleY_Cents(125000) == 476810
    ensures Clause_17041_ScheduleTaxDollars(MFJ, 125000) == 4768
  {}

  // 16. R&TC § 17048(a) in-module Tax Table scope boundary proof for Form 540NR
  lemma NrAtMost100kOutOfRateScheduleScope(f: Facts, p: Policy, r: ReturnSnapshot)
    requires ValidFacts(f)
    requires !f.hasFtb3800Override
    requires 0 < Clause_17041_Line19_TotalTaxableIncome(f) <= TAX_TABLE_MAX_TAXABLE_INCOME
    ensures !Clause_17048_NrInRateScheduleScope(f)
    ensures !ReturnObeys_CA_RTC_17041_NR(f, p, r)
    ensures |Check_CA_RTC_17041_NR(f, p, r)| > 0
  {}
}
