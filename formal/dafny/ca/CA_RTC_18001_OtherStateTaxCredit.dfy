/*
 * Blind Pass-1 Dafny 4.11 Formalization:
 *   California R&TC §§ 18001, 18002 — Other State Tax Credit (Schedule S, TY 2025)
 *
 * Source packet: formal/dafny/packets/ca/CA_RTC_18001_OtherStateTaxCredit.md
 * All dollar amounts are exact unbounded integers (`Dollars` = `int`).
 * All ratios use exact integer arithmetic (`RoundRatio` / `BasisPoints`, 10000 = 1.0000).
 * Zero `real`, zero `assume`, zero `{:verify false}`, zero `expect`.
 */

include "../shared/TaxCore.dfy"
include "CaSourceIds.dfy"

module CA_RTC_18001_OtherStateTaxCredit {
  import opened TaxCore
  import CaSourceIds

  // =========================================================================
  // 1. Domain Datatypes
  // =========================================================================

  datatype CaResidency =
    | CaResident
    | CaNonresident
    | CaDualResidentEstateOrTrust

  /*
   * Tax classification for the other state's tax (R&TC §§ 18001(a), 18001(b),
   * 18002(a), 18002(b); 18 CCR § 18001-1; 2025 Schedule S General Info C & Line 7).
   */
  datatype OtherStateTaxKind =
    | NetIncomeTax
    | DcIncomeTax
    | DcUnincorporatedBusinessTax
    | NhBusinessProfitsTax
    | TnExciseTax
    | ScorpGrossIncomeTax
    | AmtComparableTax
    | LocalFederalOrForeignTax
    | NonNetIncomeSpecialTax

  /*
   * Rule-choice mode for Schedule S Part II Lines 5 & 10 ratio rounding.
   */
  datatype RatioRoundingMode =
    | FourDecimalRatio   // Schedule S face: 4-decimal ratio capped at 1.0000 (basis points)
    | ExactRationalRatio // Literal R&TC §§ 18001(a)(3), 18002(a)(3)-(4): unrounded rational

  /*
   * Rule-choice mode for whether residents must prorate Line 7 (other state tax)
   * by Line 10 (doubleTaxedIncomeOther / otherStateAgi).
   */
  datatype ResidentOtherTaxRatioMode =
    | ApplyOtherStateRatioToResidents // Schedule S Part II Lines 8-11
    | FullOtherStateTaxForResidents   // Literal R&TC § 18001(a)(3) omitting Line 10

  /*
   * Rule-choice mode for the denominator of the double-taxed income ratio.
   */
  datatype RatioDenominatorMode =
    | AdjustedGrossIncome // Schedule S Lines 4 & 9
    | TaxableIncome       // Literal "entire income upon which net tax is imposed"

  datatype Policy = Policy(
    ratioRounding: RatioRoundingMode,
    residentOtherTaxRatio: ResidentOtherTaxRatioMode,
    denominatorBase: RatioDenominatorMode,
    applyPteCreditAddback2022To2025: bool
  )

  /*
   * Input facts for a single state's Schedule S (credit code 187).
   * Note: Part-year residents file separate Schedule S calculations for their
   * resident period (`CaResident`) and nonresident period (`CaNonresident`)
   * per `ca-540-sched-s-inst-2025::sec::e-california-part-year-residents::b01`.
   * Multiple states require a separate Schedule S per state per
   * `ca-540-sched-s-inst-2025::sec::specific-line-instructions::b01`.
   */
  datatype Facts = Facts(
    taxYear: int,
    residency: CaResidency,
    otherState: string,                     // Two-letter abbreviation (e.g., "NY", "AZ", "OR", "VA", "GU")
    taxKind: OtherStateTaxKind,
    isScorpShareholder: bool,               // Eligible for S-corp gross/net income tax (§§ 18001(b), 18002(b))
    isDualResident: bool,                   // CA + other state (e.g., VA or DC) dual resident
    isSec17014bResident: bool,              // Federal elective officials, appointees, Congressional staff (§ 17014(b))
    isOtherStateSourceIncome: bool,         // Income sourced to other state under Ch. 11 (§ 17951) rules
    isOtherStateGroupReturn: bool,          // Resident included in group nonresident return (like R&TC § 18535)
    otherStateAllowsGroupReturnCredit: bool,// Other state grants CA credit on group nonresident return
    isCaGroupNonresidentReturn: bool,       // Filed on a CA group nonresident return
    otherStateAllowsCaResidentsCredit: bool,// § 18001(a)(2): other state credits CA residents for CA net tax
    otherStateDoesNotTaxCaResOrCredits: bool,// § 18002(a)(1): residence state exempts CA res or credits CA tax
    otherStateAllowsOwnResidentsCredit: bool,// § 18002(a)(2): residence state credits its own res for CA net tax
    otherStateTaxRelatesToSameIncome: bool, // Same transaction/income taxed by both CA and other state
    isJointOtherSeparateCa: bool,           // Joint other-state return + separate CA returns
    separateCaIncomeShare: Dollars,         // Taxpayer's income on separate CA return
    totalJointOtherIncomeOnCa: Dollars,     // Total joint income reported across separate CA returns
    caNetTaxWithoutOstcAndPte: Dollars,     // Line 2 base: Form 540 L48 / 540NR L63 / 541 L25 (excl. OSTC & PTE credit)
    caPteElectiveTaxCredit: Dollars,        // Allowed PTE elective tax credit for the year (R&TC § 17052.10)
    caAmtTax: Dollars,                      // CA AMT under R&TC § 17062 (excluded from OSTC offset)
    doubleTaxedIncomeCa: Dollars,           // Part I line 1 col (b) / Part II line 3
    caAgi: Dollars,                         // Part II line 4 (CA AGI + Sch G-1 lump-sum)
    caTaxableIncome: Dollars,               // Alternate denominator for conflict analysis
    otherStateTaxPaid: Dollars,             // Part II line 7 (net of other-state credits, excl. excluded taxes)
    doubleTaxedIncomeOther: Dollars,        // Part I line 1 col (c) / Part II line 8
    otherStateAgi: Dollars,                 // Part II line 9 (AGI taxable by other state)
    otherStateTaxableIncome: Dollars        // Alternate denominator for conflict analysis
  )

  /*
   * Completed Schedule S snapshot being verified against the statute.
   */
  datatype ReturnSnapshot = ReturnSnapshot(
    eligibleForCredit: bool,
    line2CaTaxLiability: Dollars,
    line3DoubleTaxedCa: Dollars,
    line4CaAgi: Dollars,
    line5CaRatioBp: BasisPoints,            // 0..10000 (10000 = 1.0000)
    line6CaTaxProportion: Dollars,
    line7OtherStateTaxPaid: Dollars,
    line8DoubleTaxedOther: Dollars,
    line9OtherStateAgi: Dollars,
    line10OtherRatioBp: BasisPoints,        // 0..10000 (10000 = 1.0000)
    line11OtherTaxProportion: Dollars,
    line12OstcBeforeSplit: Dollars,         // Min(line6, line11)
    ostcAllowed: Dollars,                   // Final credit code 187 allowed on CA return
    amtOffsetAmount: Dollars,               // Must be 0 (§§ 18001(a)(4), 18002(a)(5))
    unusedCreditAmount: Dollars,            // Disallowed excess above allowed credit
    carryforwardAllowed: Dollars            // Must be 0 (no OSTC carryforward)
  )

  // =========================================================================
  // 2. Active Conflict & Ambiguity Declarations (Single Source of Truth)
  // =========================================================================

  const ACTIVE_RATIO_ROUNDING_RULE: RuleChoice<RatioRoundingMode> := RuleChoice(
    "CA-18001-RATIO-ROUNDING",
    FourDecimalRatio,
    ExactRationalRatio,
    CaSourceIds.CORPUS_ca_540_sched_s_face_2025__face_part_ii__b01,
    CaSourceIds.CA_RTC_s18001__a_3,
    "Schedule S Lines 5 and 10 mandate dividing and capping ratios to 4 decimal places (1.0000 = 10000 bp) before multiplying Lines 2 and 7; literal R&TC §§ 18001(a)(3) and 18002(a)(3)-(4) state exact unrounded proportions. Active checker follows the official 2025 Schedule S form mechanics."
  )

  const ACTIVE_RESIDENT_OTHER_TAX_RATIO_RULE: RuleChoice<ResidentOtherTaxRatioMode> := RuleChoice(
    "CA-18001-RESIDENT-OTHER-TAX-RATIO",
    ApplyOtherStateRatioToResidents,
    FullOtherStateTaxForResidents,
    CaSourceIds.CORPUS_ca_540_sched_s_face_2025__face_part_ii__b01,
    CaSourceIds.CA_RTC_s18001__a_3,
    "Schedule S Part II Lines 8-11 multiply other-state tax by (doubleTaxedIncomeOther / otherStateAgi) for residents as well as nonresidents (see also part-ii-figure-your-other-state-tax-credit::b02). Literal § 18001(a)(3) omits this second ratio and states only the CA-tax ratio cap, while § 18002(a)(3) states it explicitly for nonresidents. Active checker follows Schedule S to isolate the tax paid 'on income taxable under this part' per § 18001(a)."
  )

  const ACTIVE_DENOMINATOR_BASE_RULE: RuleChoice<RatioDenominatorMode> := RuleChoice(
    "CA-18001-DENOMINATOR-BASE",
    AdjustedGrossIncome,
    TaxableIncome,
    CaSourceIds.CORPUS_ca_540_sched_s_inst_2025__part_ii_figure_your_other_state_tax_credit__b03,
    CaSourceIds.CA_RTC_s18001__a_3,
    "R&TC § 18001(a)(3) refers to 'entire income upon which the net tax is imposed' and § 18002(a)(3)-(4) similarly refer to entire income taxed; Schedule S Lines 4 and 9 explicitly define both denominators as Adjusted Gross Income (excluding standard/itemized deductions, federal tax deductions, and personal exemptions)."
  )

  const PTE_CREDIT_ADDBACK_OVERRIDE: RuleOverride := RuleOverride(
    "CA-18001-PTE-ADDBACK",
    CaSourceIds.CA_RTC_s18001__a,
    CaSourceIds.CORPUS_ca_540_sched_s_inst_2025__g_pass_through_entities__b02,
    "2022 <= taxYear && taxYear < 2026",
    "Effective-date statutory override (R&TC § 17052.10, summarized in 2025 Schedule S General Info G and Line 2 instructions): for TY 2022-2025, Line 2 (net tax payable base) does NOT subtract the allowed Pass-Through Entity (PTE) elective tax credit. Reverts to standard § 17039 net tax reduction starting TY 2026."
  )

  const DEFAULT_POLICY: Policy := Policy(
    ACTIVE_RATIO_ROUNDING_RULE.chosen,
    ACTIVE_RESIDENT_OTHER_TAX_RATIO_RULE.chosen,
    ACTIVE_DENOMINATOR_BASE_RULE.chosen,
    true
  )

  function ConflictRecords(): seq<RuleConflictRecord> {
    [
      RuleConflictRecord(
        ACTIVE_RATIO_ROUNDING_RULE.id,
        "CA_RTC_18001_OtherStateTaxCredit",
        "choice",
        "FourDecimalRatio (Schedule S Lines 5 & 10: 1.0000 = 10000 bp)",
        "ExactRationalRatio (unrounded R&TC §§ 18001(a)(3), 18002(a)(3)-(4))",
        ACTIVE_RATIO_ROUNDING_RULE.chosenSource,
        ACTIVE_RATIO_ROUNDING_RULE.rejectedSource,
        "Applies when dti * 10000 is not evenly divisible by agi and 0 < dti < agi",
        ACTIVE_RATIO_ROUNDING_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_RESIDENT_OTHER_TAX_RATIO_RULE.id,
        "CA_RTC_18001_OtherStateTaxCredit",
        "choice",
        "ApplyOtherStateRatioToResidents (Schedule S Lines 8-11)",
        "FullOtherStateTaxForResidents (literal R&TC § 18001(a)(3))",
        ACTIVE_RESIDENT_OTHER_TAX_RATIO_RULE.chosenSource,
        ACTIVE_RESIDENT_OTHER_TAX_RATIO_RULE.rejectedSource,
        "Applies only to CA residents when 0 < doubleTaxedIncomeOther < otherStateAgi",
        ACTIVE_RESIDENT_OTHER_TAX_RATIO_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_DENOMINATOR_BASE_RULE.id,
        "CA_RTC_18001_OtherStateTaxCredit",
        "choice",
        "AdjustedGrossIncome (Schedule S Lines 4 & 9)",
        "TaxableIncome (literal 'entire income upon which net tax is imposed')",
        ACTIVE_DENOMINATOR_BASE_RULE.chosenSource,
        ACTIVE_DENOMINATOR_BASE_RULE.rejectedSource,
        "Applies when AGI differs from taxable income",
        ACTIVE_DENOMINATOR_BASE_RULE.reason
      ),
      RuleConflictRecord(
        PTE_CREDIT_ADDBACK_OVERRIDE.id,
        "CA_RTC_18001_OtherStateTaxCredit",
        "effective_date",
        "Exclude PTE elective tax credit from Line 2 reduction (TY 2022-2025)",
        "Subtract PTE elective tax credit under general § 17039 net tax definition",
        PTE_CREDIT_ADDBACK_OVERRIDE.overrideSource,
        PTE_CREDIT_ADDBACK_OVERRIDE.baseSource,
        PTE_CREDIT_ADDBACK_OVERRIDE.whenDesc,
        PTE_CREDIT_ADDBACK_OVERRIDE.reason
      )
    ]
  }

  // =========================================================================
  // 3. Clause-Atomic State Lists & Eligibility Predicates
  // =========================================================================

  // Block: ca-540-sched-s-inst-2025::sec::c-california-residents::b02
  // Block: ca-540-sched-s-inst-2025::sec::general-information::b02 (IN pre-2017)
  predicate Clause_Inst_IsReverseCreditState(st: string, taxYear: int) {
    st == "AZ" || st == "OR" || st == "VA" || (st == "IN" && taxYear < 2017)
  }

  // Block: ca-540-sched-s-inst-2025::sec::c-california-residents::b01
  // Block: ca-540-sched-s-inst-2025::sec::general-information::b02 (IN TY 2017+)
  // Exact 44 jurisdictions listed for CA residents (40 non-reverse states + VA* + DC + AS + PR + VI).
  predicate Clause_Inst_C_IsResidentListedState(st: string, taxYear: int) {
    st in {
      "AL", "AS", "AR", "CO", "CT", "DE", "DC", "GA", "HI", "ID",
      "IL", "IA", "KS", "KY", "LA", "ME", "MD", "MA", "MI", "MN",
      "MS", "MO", "MT", "NE", "NH", "NJ", "NM", "NY", "NC", "ND",
      "OH", "OK", "PA", "PR", "RI", "SC", "TN", "UT", "VT", "VI",
      "VA", "WV", "WI"
    } || (st == "IN" && taxYear >= 2017)
  }

  // Block: ca-540-sched-s-inst-2025::sec::d-california-nonresidents::b01
  // Block: ca-540-sched-s-inst-2025::sec::general-information::b02 (IN no longer reverse credit)
  predicate Clause_Inst_D_IsNonresidentAllowedState(st: string, taxYear: int) {
    st == "AZ" || st == "GU" || st == "OR" || st == "VA" || (st == "IN" && taxYear < 2017)
  }

  // Block: ca-540-sched-s-inst-2025::sec::general-information::b01
  // Block: ca-rtc-2025::sec::s18001::a
  // Block: ca-rtc-2025::sec::s18001::b
  // Block: ca-rtc-2025::sec::s18002::a
  // Block: ca-rtc-2025::sec::s18002::b
  // Block: ca-540-sched-s-inst-2025::sec::g-pass-through-entities::b01
  // Block: ca-540-sched-s-inst-2025::sec::part-ii-figure-your-other-state-tax-credit::b02
  predicate Clause_18001_a_b_IsQualifyingTaxKind(f: Facts) {
    match f.taxKind {
      case AmtComparableTax => false
      case LocalFederalOrForeignTax => false
      case NonNetIncomeSpecialTax => false
      case ScorpGrossIncomeTax => f.isScorpShareholder
      case DcIncomeTax =>
        f.otherState == "DC" &&
        (if f.residency == CaNonresident then false else f.isDualResident)
      case DcUnincorporatedBusinessTax =>
        f.otherState == "DC" && f.residency != CaNonresident
      case NhBusinessProfitsTax =>
        f.otherState == "NH" && f.residency != CaNonresident
      case TnExciseTax =>
        f.otherState == "TN" && f.residency != CaNonresident
      case NetIncomeTax =>
        // For CA residents, DC requires dual residency (DcIncomeTax) or UBT;
        // NH is BPT only; TN is excise tax only (general info C).
        if f.residency != CaNonresident &&
           (f.otherState == "DC" || f.otherState == "NH" || f.otherState == "TN")
        then false
        else true
    }
  }

  // Block: ca-rtc-2025::sec::s18001::a-1
  // Block: ca-rtc-2025::sec::s18001::c
  // Block: ca-540-sched-s-inst-2025::sec::a-purpose::b01
  // Block: ca-540-sched-s-inst-2025::sec::f-dual-resident-estates-and-trusts::b01
  // Block: ca-540-sched-s-inst-2025::sec::h-income-from-sources-within-the-other-state::b01
  // Block: ca-540-sched-s-inst-2025::sec::h-income-from-sources-within-the-other-state::b02
  predicate Clause_18001_a1_ResidentSourceRequirement(f: Facts) {
    f.isOtherStateSourceIncome ||
    f.isSec17014bResident ||
    f.residency == CaDualResidentEstateOrTrust
  }

  // Block: ca-540-sched-s-inst-2025::sec::c-california-residents::b02
  predicate Clause_Inst_C_b02_QualifyingGroupReturn(f: Facts) {
    f.isOtherStateGroupReturn &&
    !f.otherStateAllowsGroupReturnCredit &&
    (Clause_Inst_C_IsResidentListedState(f.otherState, f.taxYear) ||
     f.otherState == "AZ" || f.otherState == "OR" || f.otherState == "VA")
  }

  // Block: ca-rtc-2025::sec::s18001::a-2
  // Block: ca-540-sched-s-inst-2025::sec::c-california-residents::b01
  // Block: ca-540-sched-s-inst-2025::sec::c-california-residents::b02
  predicate Clause_18001_a2_ResidentStateAndReciprocityEligible(f: Facts) {
    if Clause_Inst_C_b02_QualifyingGroupReturn(f) then
      true
    else if f.otherState == "VA" then
      // VA is a reverse-credit state; CA residents may only claim as dual residents
      // (or on a qualifying group nonresident return handled above).
      f.isDualResident
    else if Clause_Inst_IsReverseCreditState(f.otherState, f.taxYear) then
      // AZ, OR (and IN pre-2017): reverse-credit states deny CA resident credit
      false
    else
      Clause_Inst_C_IsResidentListedState(f.otherState, f.taxYear) &&
      !f.otherStateAllowsCaResidentsCredit
  }

  // Block: ca-rtc-2025::sec::s18001::a
  // Block: ca-rtc-2025::sec::s18001::a-1
  // Block: ca-rtc-2025::sec::s18001::a-2
  predicate Clause_18001_ResidentEligible(f: Facts) {
    f.residency != CaNonresident &&
    f.otherStateTaxRelatesToSameIncome &&
    Clause_18001_a_b_IsQualifyingTaxKind(f) &&
    Clause_18001_a1_ResidentSourceRequirement(f) &&
    Clause_18001_a2_ResidentStateAndReciprocityEligible(f)
  }

  // Block: ca-rtc-2025::sec::s18002::a-1
  predicate Clause_18002_a1_ResStateExemptsOrCreditsCaRes(f: Facts) {
    f.otherStateDoesNotTaxCaResOrCredits
  }

  // Block: ca-rtc-2025::sec::s18002::a-2
  predicate Clause_18002_a2_ResStateDoesNotCreditOwnRes(f: Facts) {
    !f.otherStateAllowsOwnResidentsCredit
  }

  // Block: ca-540-sched-s-inst-2025::sec::d-california-nonresidents::b01
  predicate Clause_Inst_D_NotCaGroupNonresidentReturn(f: Facts) {
    !f.isCaGroupNonresidentReturn
  }

  // Block: ca-rtc-2025::sec::s18002::a
  // Block: ca-rtc-2025::sec::s18002::a-1
  // Block: ca-rtc-2025::sec::s18002::a-2
  // Block: ca-540-sched-s-inst-2025::sec::d-california-nonresidents::b01
  predicate Clause_18002_NonresidentEligible(f: Facts) {
    f.residency == CaNonresident &&
    f.otherStateTaxRelatesToSameIncome &&
    Clause_18001_a_b_IsQualifyingTaxKind(f) &&
    Clause_Inst_D_NotCaGroupNonresidentReturn(f) &&
    Clause_Inst_D_IsNonresidentAllowedState(f.otherState, f.taxYear) &&
    Clause_18002_a1_ResStateExemptsOrCreditsCaRes(f) &&
    Clause_18002_a2_ResStateDoesNotCreditOwnRes(f)
  }

  // Combined statutory eligibility gate (§ 18001 for residents / dual-resident trusts; § 18002 for nonresidents).
  predicate Clause_IsEligible(f: Facts) {
    if f.residency == CaNonresident then
      Clause_18002_NonresidentEligible(f)
    else
      Clause_18001_ResidentEligible(f)
  }

  // =========================================================================
  // 4. Clause-Atomic Schedule S Part II Computation Functions
  // =========================================================================

  // Block: ca-540-sched-s-inst-2025::sec::g-pass-through-entities::b02
  predicate Clause_Inst_G_IsPteAddbackWindow(taxYear: int) {
    2022 <= taxYear && taxYear < 2026
  }

  // Block: ca-540-sched-s-face-2025::sec::face-part-ii::b01 (Line 2)
  // Block: ca-540-sched-s-inst-2025::sec::part-ii-figure-your-other-state-tax-credit::b01
  // Block: ca-540-sched-s-inst-2025::sec::b-application-of-the-credit::b01
  // Block: ca-rtc-2025::sec::s18001::a-4
  // Block: ca-rtc-2025::sec::s18002::a-5
  // Note: Line 2 excludes CA AMT (§ 17062) and OSTC; for TY 2022-2025 it also excludes PTE elective tax credit.
  function Clause_SchedS_Line2_CaTaxLiability(f: Facts, p: Policy): Dollars {
    if p.applyPteCreditAddback2022To2025 && Clause_Inst_G_IsPteAddbackWindow(f.taxYear) then
      Pos(f.caNetTaxWithoutOstcAndPte)
    else
      Pos(f.caNetTaxWithoutOstcAndPte - Pos(f.caPteElectiveTaxCredit))
  }

  // Block: ca-540-sched-s-face-2025::sec::face-part-i::b01
  // Block: ca-540-sched-s-face-2025::sec::face-part-ii::b01 (Line 3)
  // Block: ca-540-sched-s-inst-2025::sec::part-i-double-taxed-income::b01
  function Clause_SchedS_Line3_DoubleTaxedCa(f: Facts): Dollars {
    Pos(f.doubleTaxedIncomeCa)
  }

  // Block: ca-540-sched-s-face-2025::sec::face-part-ii::b01 (Line 4)
  // Block: ca-540-sched-s-inst-2025::sec::part-ii-figure-your-other-state-tax-credit::b01
  // Block: ca-540-sched-s-inst-2025::sec::part-ii-figure-your-other-state-tax-credit::b03
  function Clause_SchedS_Line4_CaDenominator(f: Facts, p: Policy): Dollars {
    match p.denominatorBase {
      case AdjustedGrossIncome => Pos(f.caAgi)
      case TaxableIncome => Pos(f.caTaxableIncome)
    }
  }

  // Helper: 4-decimal ratio in BasisPoints (0..10000), rounded half-up.
  // Block: ca-540-sched-s-face-2025::sec::face-part-ii::b01 (Lines 5 & 10)
  function RatioBpCapped(num: Dollars, denom: Dollars): BasisPoints {
    if denom <= 0 || num <= 0 then 0
    else if num >= denom then 10000
    else Min(10000, RoundRatio(num * 10000, denom))
  }

  // Helper: multiply tax by ratio using either 4-decimal BP rounding or exact rational rounding.
  function ApplyLimitationRatio(tax: Dollars, num: Dollars, denom: Dollars, mode: RatioRoundingMode): Dollars {
    if tax <= 0 || denom <= 0 || num <= 0 then 0
    else if num >= denom then tax
    else
      match mode {
        case FourDecimalRatio =>
          RoundRatio(tax * RatioBpCapped(num, denom), 10000)
        case ExactRationalRatio =>
          RoundRatio(tax * num, denom)
      }
  }

  // Block: ca-540-sched-s-face-2025::sec::face-part-ii::b01 (Line 5)
  function Clause_SchedS_Line5_CaRatioBp(f: Facts, p: Policy): BasisPoints {
    RatioBpCapped(Clause_SchedS_Line3_DoubleTaxedCa(f), Clause_SchedS_Line4_CaDenominator(f, p))
  }

  // Block: ca-rtc-2025::sec::s18001::a-3
  // Block: ca-rtc-2025::sec::s18002::a-4
  // Block: ca-540-sched-s-face-2025::sec::face-part-ii::b01 (Line 6)
  function Clause_SchedS_Line6_CaTaxProportion(f: Facts, p: Policy): Dollars {
    ApplyLimitationRatio(
      Clause_SchedS_Line2_CaTaxLiability(f, p),
      Clause_SchedS_Line3_DoubleTaxedCa(f),
      Clause_SchedS_Line4_CaDenominator(f, p),
      p.ratioRounding
    )
  }

  // Block: ca-540-sched-s-face-2025::sec::face-part-ii::b01 (Line 7)
  // Block: ca-540-sched-s-inst-2025::sec::part-ii-figure-your-other-state-tax-credit::b02
  function Clause_SchedS_Line7_OtherStateTaxPaid(f: Facts): Dollars {
    Pos(f.otherStateTaxPaid)
  }

  // Block: ca-540-sched-s-face-2025::sec::face-part-ii::b01 (Line 8)
  function Clause_SchedS_Line8_DoubleTaxedOther(f: Facts): Dollars {
    Pos(f.doubleTaxedIncomeOther)
  }

  // Block: ca-540-sched-s-face-2025::sec::face-part-ii::b01 (Line 9)
  // Block: ca-540-sched-s-inst-2025::sec::part-ii-figure-your-other-state-tax-credit::b02
  // Block: ca-540-sched-s-inst-2025::sec::part-ii-figure-your-other-state-tax-credit::b03
  function Clause_SchedS_Line9_OtherDenominator(f: Facts, p: Policy): Dollars {
    match p.denominatorBase {
      case AdjustedGrossIncome => Pos(f.otherStateAgi)
      case TaxableIncome => Pos(f.otherStateTaxableIncome)
    }
  }

  // Block: ca-540-sched-s-face-2025::sec::face-part-ii::b01 (Line 10)
  function Clause_SchedS_Line10_OtherRatioBp(f: Facts, p: Policy): BasisPoints {
    if f.residency != CaNonresident && p.residentOtherTaxRatio == FullOtherStateTaxForResidents then
      10000
    else
      RatioBpCapped(Clause_SchedS_Line8_DoubleTaxedOther(f), Clause_SchedS_Line9_OtherDenominator(f, p))
  }

  // Block: ca-rtc-2025::sec::s18002::a-3
  // Block: ca-540-sched-s-face-2025::sec::face-part-ii::b01 (Line 11)
  // Block: ca-540-sched-s-inst-2025::sec::part-ii-figure-your-other-state-tax-credit::b02
  function Clause_SchedS_Line11_OtherTaxProportion(f: Facts, p: Policy): Dollars {
    if f.residency != CaNonresident && p.residentOtherTaxRatio == FullOtherStateTaxForResidents then
      // Literal § 18001(a)(3): when income is double-taxed, omit Line 10 ratio for residents.
      if Clause_SchedS_Line8_DoubleTaxedOther(f) <= 0 || Clause_SchedS_Line9_OtherDenominator(f, p) <= 0 then 0
      else Clause_SchedS_Line7_OtherStateTaxPaid(f)
    else
      ApplyLimitationRatio(
        Clause_SchedS_Line7_OtherStateTaxPaid(f),
        Clause_SchedS_Line8_DoubleTaxedOther(f),
        Clause_SchedS_Line9_OtherDenominator(f, p),
        p.ratioRounding
      )
  }

  // Block: ca-540-sched-s-face-2025::sec::face-part-ii::b01 (Line 12)
  function Clause_SchedS_Line12_MinLimitation(f: Facts, p: Policy): Dollars {
    if !Clause_IsEligible(f) then 0
    else Min(Clause_SchedS_Line6_CaTaxProportion(f, p), Clause_SchedS_Line11_OtherTaxProportion(f, p))
  }

  // Block: ca-540-sched-s-inst-2025::sec::b-application-of-the-credit::b01
  // Joint other-state return + separate CA returns: credit allowed in proportion
  // to the income reported on each California tax return.
  function Clause_Inst_B_JointOtherSeparateCaCredit(f: Facts, p: Policy, creditBeforeSplit: Dollars): Dollars {
    if !f.isJointOtherSeparateCa then
      creditBeforeSplit
    else
      ApplyLimitationRatio(
        creditBeforeSplit,
        Pos(f.separateCaIncomeShare),
        Pos(f.totalJointOtherIncomeOnCa),
        p.ratioRounding
      )
  }

  // Block: ca-rtc-2025::sec::s18001::a
  // Block: ca-rtc-2025::sec::s18001::a-4
  // Block: ca-rtc-2025::sec::s18002::a
  // Block: ca-rtc-2025::sec::s18002::a-5
  // Block: ca-540-sched-s-inst-2025::sec::b-application-of-the-credit::b01
  // Non-refundable: credit cannot exceed CA net tax payable (Line 2) and cannot offset CA AMT (§ 17062).
  function Clause_NonRefundableCap(rawCredit: Dollars, caTaxLiability: Dollars): Dollars {
    Min(Pos(rawCredit), Pos(caTaxLiability))
  }

  // Block: ca-rtc-2025::sec::s18001::a-4, ca-rtc-2025::sec::s18002::a-5
  // OSTC cannot offset California AMT (§ 17062), regardless of caAmtTax > 0.
  function Clause_18001_a4_AmtOffsetAllowed(f: Facts): Dollars {
    if f.caAmtTax > 0 then 0 else 0
  }

  function ExpectedOstcAllowed(f: Facts, p: Policy): Dollars {
    var line12 := Clause_SchedS_Line12_MinLimitation(f, p);
    var afterSplit := Clause_Inst_B_JointOtherSeparateCaCredit(f, p, line12);
    Clause_NonRefundableCap(afterSplit, Clause_SchedS_Line2_CaTaxLiability(f, p))
  }

  function ExpectedUnusedCredit(f: Facts, p: Policy): Dollars {
    var otherPaid := Clause_SchedS_Line7_OtherStateTaxPaid(f);
    var allowed := ExpectedOstcAllowed(f, p);
    Pos(otherPaid - allowed)
  }

  // =========================================================================
  // 5. Declarative Return Compliance Predicate
  // =========================================================================

  predicate ReturnObeys_CA_OSTC(f: Facts, p: Policy, r: ReturnSnapshot) {
    r.eligibleForCredit == Clause_IsEligible(f) &&
    r.line2CaTaxLiability == Clause_SchedS_Line2_CaTaxLiability(f, p) &&
    r.line3DoubleTaxedCa == Clause_SchedS_Line3_DoubleTaxedCa(f) &&
    r.line4CaAgi == Clause_SchedS_Line4_CaDenominator(f, p) &&
    r.line5CaRatioBp == Clause_SchedS_Line5_CaRatioBp(f, p) &&
    r.line6CaTaxProportion == Clause_SchedS_Line6_CaTaxProportion(f, p) &&
    r.line7OtherStateTaxPaid == Clause_SchedS_Line7_OtherStateTaxPaid(f) &&
    r.line8DoubleTaxedOther == Clause_SchedS_Line8_DoubleTaxedOther(f) &&
    r.line9OtherStateAgi == Clause_SchedS_Line9_OtherDenominator(f, p) &&
    r.line10OtherRatioBp == Clause_SchedS_Line10_OtherRatioBp(f, p) &&
    r.line11OtherTaxProportion == Clause_SchedS_Line11_OtherTaxProportion(f, p) &&
    r.line12OstcBeforeSplit == Clause_SchedS_Line12_MinLimitation(f, p) &&
    r.ostcAllowed == ExpectedOstcAllowed(f, p) &&
    r.amtOffsetAmount == Clause_18001_a4_AmtOffsetAllowed(f) &&
    r.unusedCreditAmount == ExpectedUnusedCredit(f, p) &&
    r.carryforwardAllowed == 0
  }

  // =========================================================================
  // 6. Runtime Checker with Proven Soundness (and Completeness)
  // =========================================================================

  function CheckEq(
    clause: string,
    reason: string,
    expected: Dollars,
    actual: Dollars
  ): seq<ClauseViolation>
    ensures |CheckEq(clause, reason, expected, actual)| == 0 <==> actual == expected
  {
    if actual == expected then []
    else [ClauseViolation("CA RTC §§ 18001, 18002", clause, reason, expected, actual)]
  }

  function CheckCond(
    clause: string,
    reason: string,
    ok: bool,
    expected: Dollars,
    actual: Dollars
  ): seq<ClauseViolation>
    ensures |CheckCond(clause, reason, ok, expected, actual)| == 0 <==> ok
  {
    if ok then []
    else [ClauseViolation("CA RTC §§ 18001, 18002", clause, reason, expected, actual)]
  }

  function Check_CA_OSTC(f: Facts, p: Policy, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_CA_OSTC(f, p, r)| == 0 ==> ReturnObeys_CA_OSTC(f, p, r)
    ensures ReturnObeys_CA_OSTC(f, p, r) ==> |Check_CA_OSTC(f, p, r)| == 0
  {
    var elig := Clause_IsEligible(f);
    var l2 := Clause_SchedS_Line2_CaTaxLiability(f, p);
    var l3 := Clause_SchedS_Line3_DoubleTaxedCa(f);
    var l4 := Clause_SchedS_Line4_CaDenominator(f, p);
    var l5 := Clause_SchedS_Line5_CaRatioBp(f, p);
    var l6 := Clause_SchedS_Line6_CaTaxProportion(f, p);
    var l7 := Clause_SchedS_Line7_OtherStateTaxPaid(f);
    var l8 := Clause_SchedS_Line8_DoubleTaxedOther(f);
    var l9 := Clause_SchedS_Line9_OtherDenominator(f, p);
    var l10 := Clause_SchedS_Line10_OtherRatioBp(f, p);
    var l11 := Clause_SchedS_Line11_OtherTaxProportion(f, p);
    var l12 := Clause_SchedS_Line12_MinLimitation(f, p);
    var ostc := ExpectedOstcAllowed(f, p);
    var unused := ExpectedUnusedCredit(f, p);

    CheckCond(
      "§§ 18001(a)-(a)(2), 18002(a)-(a)(2); Sch S Gen Info C & D",
      "Eligibility mismatch (residency, reverse-credit state, reciprocity, sourcing, or qualifying net income tax)",
      r.eligibleForCredit == elig,
      if elig then 1 else 0,
      if r.eligibleForCredit then 1 else 0
    ) +
    CheckEq(CaSourceIds.CORPUS_ca_540_sched_s_face_2025__face_part_ii__b01 + ";" + PTE_CREDIT_ADDBACK_OVERRIDE.id,
      "CA net tax liability base mismatch", l2, r.line2CaTaxLiability) +
    CheckEq("Sch S Line 3; Part I col (b)", "Double-taxed income taxable by CA mismatch", l3, r.line3DoubleTaxedCa) +
    CheckEq("Sch S Line 4", "CA denominator (AGI / taxable income) mismatch", l4, r.line4CaAgi) +
    CheckEq("Sch S Line 5", "CA ratio (basis points, max 10000) mismatch", l5, r.line5CaRatioBp) +
    CheckEq("§ 18001(a)(3) / § 18002(a)(4); Sch S Line 6", "CA tax proportion mismatch", l6, r.line6CaTaxProportion) +
    CheckEq("Sch S Line 7", "Other state net income tax paid mismatch", l7, r.line7OtherStateTaxPaid) +
    CheckEq("Sch S Line 8; Part I col (c)", "Double-taxed income taxable by other state mismatch", l8, r.line8DoubleTaxedOther) +
    CheckEq("Sch S Line 9", "Other state denominator (AGI / taxable income) mismatch", l9, r.line9OtherStateAgi) +
    CheckEq("Sch S Line 10", "Other state ratio (basis points, max 10000) mismatch", l10, r.line10OtherRatioBp) +
    CheckEq("§ 18002(a)(3); Sch S Line 11", "Other state tax proportion mismatch", l11, r.line11OtherTaxProportion) +
    CheckEq("Sch S Line 12", "Smaller of Line 6 or Line 11 (0 if ineligible) mismatch", l12, r.line12OstcBeforeSplit) +
    CheckEq("§§ 18001, 18002; Code 187", "Final allowed Other State Tax Credit mismatch", ostc, r.ostcAllowed) +
    CheckEq(CaSourceIds.CA_RTC_s18001__a_4 + "; " + CaSourceIds.CA_RTC_s18002__a_5, "OSTC cannot be applied against CA AMT (§ 17062)", Clause_18001_a4_AmtOffsetAllowed(f), r.amtOffsetAmount) +
    CheckEq("§§ 18001, 18002", "Unused credit amount mismatch", unused, r.unusedCreditAmount) +
    CheckEq("§§ 18001, 18002 (no carryforward)", "No carryforward of unused OSTC is permitted", 0, r.carryforwardAllowed)
  }

  function Check_CA_OSTC_Default(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_CA_OSTC_Default(f, r)| == 0 ==> ReturnObeys_CA_OSTC(f, DEFAULT_POLICY, r)
    ensures ReturnObeys_CA_OSTC(f, DEFAULT_POLICY, r) ==> |Check_CA_OSTC_Default(f, r)| == 0
  {
    Check_CA_OSTC(f, DEFAULT_POLICY, r)
  }

  // =========================================================================
  // 7. Helper Arithmetic Lemmas
  // =========================================================================

  lemma DivUnique(a: int, k: int, q: int, r: int)
    requires k > 0 && 0 <= r < k && a == q * k + r
    ensures a / k == q && a % k == r
  {
    var q0 := a / k;
    var r0 := a % k;
    assert a == q0 * k + r0 && 0 <= r0 < k;
    if q0 > q {
      var m := q0 - q - 1;
      assert q0 * k == q * k + k + m * k;
      assert m * k >= 0;
      assert false;
    } else if q0 < q {
      var m := q - q0 - 1;
      assert q * k == q0 * k + k + m * k;
      assert m * k >= 0;
      assert false;
    }
  }

  lemma RoundRatioSelf(x: int, d: int)
    requires d > 0
    ensures RoundRatio(x * d, d) == x
  {
    var k := 2 * d;
    assert 2 * (x * d) + d == x * k + d;
    DivUnique(x * k + d, k, x, d);
  }

  lemma RatioBpCappedBounds(num: Dollars, denom: Dollars)
    ensures 0 <= RatioBpCapped(num, denom) <= 10000
  {
    if denom <= 0 || num <= 0 {
    } else if num >= denom {
    } else {
      RoundRatioNonNeg(num * 10000, denom);
    }
  }

  lemma ApplyLimitationRatioBounds(tax: Dollars, num: Dollars, denom: Dollars, mode: RatioRoundingMode)
    ensures 0 <= ApplyLimitationRatio(tax, num, denom, mode) <= Pos(tax)
  {
    if tax <= 0 || denom <= 0 || num <= 0 {
    } else if num >= denom {
    } else {
      match mode {
        case FourDecimalRatio =>
          var r := RatioBpCapped(num, denom);
          RatioBpCappedBounds(num, denom);
          assert tax * r >= 0;
          assert tax * (10000 - r) >= 0;
          assert tax * r <= tax * 10000;
          RoundRatioNonNeg(tax * r, 10000);
          RoundRatioMonotone(tax * r, tax * 10000, 10000);
          RoundRatioSelf(tax, 10000);
        case ExactRationalRatio =>
          assert tax * num >= 0;
          assert tax * (denom - num) >= 0;
          assert tax * num <= tax * denom;
          RoundRatioNonNeg(tax * num, denom);
          RoundRatioMonotone(tax * num, tax * denom, denom);
          RoundRatioSelf(tax, denom);
      }
    }
  }

  lemma ApplyLimitationRatioMonotoneInTax(t1: Dollars, t2: Dollars, num: Dollars, denom: Dollars, mode: RatioRoundingMode)
    requires t1 <= t2
    ensures ApplyLimitationRatio(t1, num, denom, mode) <= ApplyLimitationRatio(t2, num, denom, mode)
  {
    if t1 <= 0 || denom <= 0 || num <= 0 {
      ApplyLimitationRatioBounds(t2, num, denom, mode);
    } else if num >= denom {
    } else {
      match mode {
        case FourDecimalRatio =>
          var r := RatioBpCapped(num, denom);
          RatioBpCappedBounds(num, denom);
          assert (t2 - t1) * r >= 0;
          assert t1 * r <= t2 * r;
          RoundRatioMonotone(t1 * r, t2 * r, 10000);
        case ExactRationalRatio =>
          assert (t2 - t1) * num >= 0;
          assert t1 * num <= t2 * num;
          RoundRatioMonotone(t1 * num, t2 * num, denom);
      }
    }
  }

  lemma ApplyLimitationRatioMonotoneInNum(tax: Dollars, n1: Dollars, n2: Dollars, denom: Dollars, mode: RatioRoundingMode)
    requires n1 <= n2
    ensures ApplyLimitationRatio(tax, n1, denom, mode) <= ApplyLimitationRatio(tax, n2, denom, mode)
  {
    if tax <= 0 || denom <= 0 || n1 <= 0 {
      ApplyLimitationRatioBounds(tax, n2, denom, mode);
    } else if n1 >= denom {
      assert n2 >= denom;
    } else if n2 >= denom {
      ApplyLimitationRatioBounds(tax, n1, denom, mode);
    } else {
      match mode {
        case FourDecimalRatio =>
          assert (n2 - n1) * 10000 >= 0;
          assert n1 * 10000 <= n2 * 10000;
          RoundRatioMonotone(n1 * 10000, n2 * 10000, denom);
          var r1 := RatioBpCapped(n1, denom);
          var r2 := RatioBpCapped(n2, denom);
          assert r1 <= r2;
          assert tax * (r2 - r1) >= 0;
          assert tax * r1 <= tax * r2;
          RoundRatioMonotone(tax * r1, tax * r2, 10000);
        case ExactRationalRatio =>
          assert tax * (n2 - n1) >= 0;
          assert tax * n1 <= tax * n2;
          RoundRatioMonotone(tax * n1, tax * n2, denom);
      }
    }
  }

  // =========================================================================
  // 8. Machine-Checked Statutory Theorems (Z3)
  // =========================================================================

  // Theorem 1: Uniqueness (no loophole — every Schedule S field is uniquely determined).
  lemma Lemma_OstcUniqueness(f: Facts, p: Policy, r1: ReturnSnapshot, r2: ReturnSnapshot)
    requires ReturnObeys_CA_OSTC(f, p, r1)
    requires ReturnObeys_CA_OSTC(f, p, r2)
    ensures r1 == r2
  {}

  // Theorem 2: Non-negativity, statutory bounds, AMT bar, and no carryforward.
  lemma Lemma_OstcBounds(f: Facts, p: Policy, r: ReturnSnapshot)
    requires ReturnObeys_CA_OSTC(f, p, r)
    ensures 0 <= r.ostcAllowed
    ensures r.ostcAllowed <= Min(r.line2CaTaxLiability, r.line7OtherStateTaxPaid)
    ensures r.ostcAllowed <= r.line12OstcBeforeSplit
    ensures 0 <= r.line5CaRatioBp <= 10000
    ensures 0 <= r.line10OtherRatioBp <= 10000
    ensures r.amtOffsetAmount == 0
    ensures r.carryforwardAllowed == 0
  {
    var l2 := Clause_SchedS_Line2_CaTaxLiability(f, p);
    var l3 := Clause_SchedS_Line3_DoubleTaxedCa(f);
    var l4 := Clause_SchedS_Line4_CaDenominator(f, p);
    var l6 := Clause_SchedS_Line6_CaTaxProportion(f, p);
    var l7 := Clause_SchedS_Line7_OtherStateTaxPaid(f);
    var l8 := Clause_SchedS_Line8_DoubleTaxedOther(f);
    var l9 := Clause_SchedS_Line9_OtherDenominator(f, p);
    var l11 := Clause_SchedS_Line11_OtherTaxProportion(f, p);
    var l12 := Clause_SchedS_Line12_MinLimitation(f, p);

    RatioBpCappedBounds(l3, l4);
    RatioBpCappedBounds(l8, l9);
    ApplyLimitationRatioBounds(l2, l3, l4, p.ratioRounding);
    ApplyLimitationRatioBounds(l7, l8, l9, p.ratioRounding);
    assert 0 <= l6 <= l2;
    assert 0 <= l11 <= l7;
    assert 0 <= l12 <= Min(l2, l7);
    if f.isJointOtherSeparateCa {
      ApplyLimitationRatioBounds(l12, Pos(f.separateCaIncomeShare), Pos(f.totalJointOtherIncomeOnCa), p.ratioRounding);
    }
    assert 0 <= r.ostcAllowed <= l12;
  }

  // Theorem 3: Reverse-credit state zero-credit theorem for CA residents (TY 2025: AZ, OR, VA).
  lemma Lemma_ReverseCreditStateZeroCredit(f: Facts, p: Policy, r: ReturnSnapshot)
    requires ReturnObeys_CA_OSTC(f, p, r)
    requires f.taxYear == 2025
    requires f.residency != CaNonresident
    requires f.otherState == "AZ" || f.otherState == "OR" || f.otherState == "VA"
    requires !f.isOtherStateGroupReturn
    requires f.otherState != "VA" || !f.isDualResident
    ensures !r.eligibleForCredit
    ensures r.ostcAllowed == 0
  {}

  // Theorem 4: Nonresidents from non-reverse-credit states (e.g., NY, IL, IN TY 2017+) get zero credit.
  lemma Lemma_NonresidentNonReverseStateZeroCredit(f: Facts, p: Policy, r: ReturnSnapshot)
    requires ReturnObeys_CA_OSTC(f, p, r)
    requires f.residency == CaNonresident
    requires f.taxYear >= 2017
    requires f.otherState != "AZ" && f.otherState != "GU" && f.otherState != "OR" && f.otherState != "VA"
    ensures !r.eligibleForCredit
    ensures r.ostcAllowed == 0
  {}

  // Theorem 5: Nonresidents on a CA group nonresident return get zero credit.
  lemma Lemma_CaGroupNonresidentReturnZeroCredit(f: Facts, p: Policy, r: ReturnSnapshot)
    requires ReturnObeys_CA_OSTC(f, p, r)
    requires f.residency == CaNonresident
    requires f.isCaGroupNonresidentReturn
    ensures !r.eligibleForCredit
    ensures r.ostcAllowed == 0
  {}

  // Theorem 6: Zero double-taxed income (in either CA or other-state column) => zero credit.
  lemma Lemma_ZeroDoubleTaxedIncomeZeroCredit(f: Facts, p: Policy, r: ReturnSnapshot)
    requires ReturnObeys_CA_OSTC(f, p, r)
    requires f.doubleTaxedIncomeCa <= 0 || f.doubleTaxedIncomeOther <= 0
    ensures r.ostcAllowed == 0
  {}

  // Theorem 7: Monotonicity — increasing CA double-taxed income never decreases allowed OSTC.
  lemma Lemma_OstcMonotoneInDoubleTaxedCa(f1: Facts, f2: Facts, p: Policy)
    requires f2 == f1.(doubleTaxedIncomeCa := f2.doubleTaxedIncomeCa)
    requires f1.doubleTaxedIncomeCa <= f2.doubleTaxedIncomeCa
    ensures ExpectedOstcAllowed(f1, p) <= ExpectedOstcAllowed(f2, p)
  {
    assert Clause_IsEligible(f1) == Clause_IsEligible(f2);
    assert Clause_SchedS_Line2_CaTaxLiability(f1, p) == Clause_SchedS_Line2_CaTaxLiability(f2, p);
    assert Clause_SchedS_Line4_CaDenominator(f1, p) == Clause_SchedS_Line4_CaDenominator(f2, p);
    assert Clause_SchedS_Line11_OtherTaxProportion(f1, p) == Clause_SchedS_Line11_OtherTaxProportion(f2, p);
    ApplyLimitationRatioMonotoneInNum(
      Clause_SchedS_Line2_CaTaxLiability(f1, p),
      Clause_SchedS_Line3_DoubleTaxedCa(f1),
      Clause_SchedS_Line3_DoubleTaxedCa(f2),
      Clause_SchedS_Line4_CaDenominator(f1, p),
      p.ratioRounding
    );
    assert Clause_SchedS_Line12_MinLimitation(f1, p) <= Clause_SchedS_Line12_MinLimitation(f2, p);
    if f1.isJointOtherSeparateCa {
      ApplyLimitationRatioMonotoneInTax(
        Clause_SchedS_Line12_MinLimitation(f1, p),
        Clause_SchedS_Line12_MinLimitation(f2, p),
        Pos(f1.separateCaIncomeShare),
        Pos(f1.totalJointOtherIncomeOnCa),
        p.ratioRounding
      );
    }
  }

  // Theorem 8: Indiana TY 2017+ transition (no longer a reverse-credit state).
  lemma Lemma_IndianaPost2017NotReverseCredit(taxYear: int)
    requires taxYear >= 2017
    ensures !Clause_Inst_IsReverseCreditState("IN", taxYear)
    ensures Clause_Inst_C_IsResidentListedState("IN", taxYear)
    ensures !Clause_Inst_D_IsNonresidentAllowedState("IN", taxYear)
  {}

  // Theorem 9: Qualifying AMT tax is strictly disallowed (§§ 18001(a)(4), 18002(a)(5)).
  lemma Lemma_AmtComparableTaxDisallowed(f: Facts, p: Policy, r: ReturnSnapshot)
    requires ReturnObeys_CA_OSTC(f, p, r)
    requires f.taxKind == AmtComparableTax
    ensures !r.eligibleForCredit
    ensures r.ostcAllowed == 0
  {}

  // =========================================================================
  // 9. Conflict Divergence Witnesses & Boundary Proofs
  // =========================================================================

  // Helper sample baseline fact (CA resident working in NY, TY 2025).
  function SampleResidentNyFacts(): Facts {
    Facts(
      taxYear := 2025,
      residency := CaResident,
      otherState := "NY",
      taxKind := NetIncomeTax,
      isScorpShareholder := false,
      isDualResident := false,
      isSec17014bResident := false,
      isOtherStateSourceIncome := true,
      isOtherStateGroupReturn := false,
      otherStateAllowsGroupReturnCredit := false,
      isCaGroupNonresidentReturn := false,
      otherStateAllowsCaResidentsCredit := false,
      otherStateDoesNotTaxCaResOrCredits := false,
      otherStateAllowsOwnResidentsCredit := true,
      otherStateTaxRelatesToSameIncome := true,
      isJointOtherSeparateCa := false,
      separateCaIncomeShare := 0,
      totalJointOtherIncomeOnCa := 0,
      caNetTaxWithoutOstcAndPte := 100000,
      caPteElectiveTaxCredit := 0,
      caAmtTax := 0,
      doubleTaxedIncomeCa := 1,
      caAgi := 3,
      caTaxableIncome := 2,
      otherStateTaxPaid := 50000,
      doubleTaxedIncomeOther := 100000,
      otherStateAgi := 100000,
      otherStateTaxableIncome := 80000
    )
  }

  // Conflict 1 — Divergence witness: 4-decimal ratio ($33,330) vs exact rational ($33,333).
  lemma Lemma_RatioRoundingDiverges()
    ensures ApplyLimitationRatio(100000, 1, 3, FourDecimalRatio) == 33330
    ensures ApplyLimitationRatio(100000, 1, 3, ExactRationalRatio) == 33333
    ensures ApplyLimitationRatio(100000, 1, 3, FourDecimalRatio) !=
            ApplyLimitationRatio(100000, 1, 3, ExactRationalRatio)
  {}

  // Conflict 1 — Boundary proof: exact agreement whenever dti <= 0, denom <= 0, or dti >= denom.
  lemma Lemma_RatioRoundingAgreesAtBounds(tax: Dollars, num: Dollars, denom: Dollars)
    requires num <= 0 || denom <= 0 || num >= denom
    ensures ApplyLimitationRatio(tax, num, denom, FourDecimalRatio) ==
            ApplyLimitationRatio(tax, num, denom, ExactRationalRatio)
  {}

  // Conflict 2 — Divergence witness: resident with 0 < dtiOther < otherAgi.
  lemma Lemma_ResidentOtherTaxRatioDiverges()
    ensures
      var f := SampleResidentNyFacts().(
        caNetTaxWithoutOstcAndPte := 100000,
        doubleTaxedIncomeCa := 100000,
        caAgi := 100000,
        otherStateTaxPaid := 20000,
        doubleTaxedIncomeOther := 50000,
        otherStateAgi := 100000
      );
      var pChosen := DEFAULT_POLICY.(residentOtherTaxRatio := ApplyOtherStateRatioToResidents);
      var pRejected := DEFAULT_POLICY.(residentOtherTaxRatio := FullOtherStateTaxForResidents);
      ExpectedOstcAllowed(f, pChosen) == 10000 &&
      ExpectedOstcAllowed(f, pRejected) == 20000 &&
      ExpectedOstcAllowed(f, pChosen) != ExpectedOstcAllowed(f, pRejected)
  {}

  // Conflict 2 — Boundary proof: agrees for ALL nonresidents, and for residents when dtiOther <= 0 or dtiOther >= otherAgi.
  lemma Lemma_ResidentOtherTaxRatioAgreesOutsideZone(f: Facts)
    requires f.residency == CaNonresident ||
             f.doubleTaxedIncomeOther <= 0 ||
             f.otherStateAgi <= 0 ||
             f.doubleTaxedIncomeOther >= f.otherStateAgi
    ensures
      var pChosen := DEFAULT_POLICY.(residentOtherTaxRatio := ApplyOtherStateRatioToResidents);
      var pRejected := DEFAULT_POLICY.(residentOtherTaxRatio := FullOtherStateTaxForResidents);
      ExpectedOstcAllowed(f, pChosen) == ExpectedOstcAllowed(f, pRejected)
  {}

  // Conflict 3 — Divergence witness: AGI vs Taxable Income denominator.
  lemma Lemma_DenominatorBaseDiverges()
    ensures
      var f := SampleResidentNyFacts().(
        caNetTaxWithoutOstcAndPte := 10000,
        doubleTaxedIncomeCa := 50000,
        caAgi := 100000,
        caTaxableIncome := 80000,
        otherStateTaxPaid := 20000,
        doubleTaxedIncomeOther := 50000,
        otherStateAgi := 50000,
        otherStateTaxableIncome := 50000
      );
      var pChosen := DEFAULT_POLICY.(denominatorBase := AdjustedGrossIncome);
      var pRejected := DEFAULT_POLICY.(denominatorBase := TaxableIncome);
      ExpectedOstcAllowed(f, pChosen) == 5000 &&
      ExpectedOstcAllowed(f, pRejected) == 6250 &&
      ExpectedOstcAllowed(f, pChosen) != ExpectedOstcAllowed(f, pRejected)
  {}

  // Conflict 3 — Boundary proof: agrees whenever AGI == Taxable Income in both states.
  lemma Lemma_DenominatorBaseAgreesWhenEqual(f: Facts, pBase: Policy)
    requires f.caAgi == f.caTaxableIncome
    requires f.otherStateAgi == f.otherStateTaxableIncome
    ensures ExpectedOstcAllowed(f, pBase.(denominatorBase := AdjustedGrossIncome)) ==
            ExpectedOstcAllowed(f, pBase.(denominatorBase := TaxableIncome))
  {}

  // Conflict 4 — Effective-date override: PTE credit add-back applies in TY 2022-2025, sunsets TY 2026.
  lemma Lemma_PteAddbackEffectiveDateOverride()
    ensures
      var f2025 := SampleResidentNyFacts().(
        taxYear := 2025,
        caNetTaxWithoutOstcAndPte := 20000,
        caPteElectiveTaxCredit := 15000,
        doubleTaxedIncomeCa := 100000,
        caAgi := 100000,
        otherStateTaxPaid := 12000,
        doubleTaxedIncomeOther := 100000,
        otherStateAgi := 100000
      );
      var f2026 := f2025.(taxYear := 2026);
      Clause_SchedS_Line2_CaTaxLiability(f2025, DEFAULT_POLICY) == 20000 &&
      ExpectedOstcAllowed(f2025, DEFAULT_POLICY) == 12000 &&
      Clause_SchedS_Line2_CaTaxLiability(f2026, DEFAULT_POLICY) == 5000 &&
      ExpectedOstcAllowed(f2026, DEFAULT_POLICY) == 5000
  {}

  // Positive scenario witness: AZ nonresident with CA-source income gets positive OSTC on CA Form 540NR.
  lemma Lemma_NonresidentAzAllowedExample()
    ensures
      var f := SampleResidentNyFacts().(
        residency := CaNonresident,
        otherState := "AZ",
        otherStateAllowsCaResidentsCredit := true,
        otherStateDoesNotTaxCaResOrCredits := true,
        otherStateAllowsOwnResidentsCredit := false,
        caNetTaxWithoutOstcAndPte := 10000,
        doubleTaxedIncomeCa := 50000,
        caAgi := 100000,
        otherStateTaxPaid := 4000,
        doubleTaxedIncomeOther := 50000,
        otherStateAgi := 100000
      );
      Clause_IsEligible(f) && ExpectedOstcAllowed(f, DEFAULT_POLICY) == 2000
  {}

  // Positive scenario witness: CA-VA dual resident and § 17014(b) federal official exceptions.
  lemma Lemma_DualResidentVaAndSec17014bAllowed()
    ensures
      var fDual := SampleResidentNyFacts().(
        otherState := "VA",
        isDualResident := true,
        isOtherStateSourceIncome := true,
        caNetTaxWithoutOstcAndPte := 10000,
        doubleTaxedIncomeCa := 50000,
        caAgi := 100000,
        otherStateTaxPaid := 6000,
        doubleTaxedIncomeOther := 50000,
        otherStateAgi := 100000
      );
      var fOfficial := fDual.(isSec17014bResident := true, isOtherStateSourceIncome := false);
      Clause_IsEligible(fDual) &&
      ExpectedOstcAllowed(fDual, DEFAULT_POLICY) == 3000 &&
      Clause_IsEligible(fOfficial) &&
      ExpectedOstcAllowed(fOfficial, DEFAULT_POLICY) == 3000
  {}

  // =========================================================================
  // 10. Statutory Subdivision Coverage & Citation Traceability
  // =========================================================================

  function ClauseCitations(): seq<TaxCore.ClauseCitation> {
    [
      ClauseCitation("Clause_Inst_IsReverseCreditState", [
        CaSourceIds.CORPUS_ca_540_sched_s_inst_2025__c_california_residents__b02,
        CaSourceIds.CORPUS_ca_540_sched_s_inst_2025__general_information__b02
      ]),
      ClauseCitation("Clause_Inst_C_IsResidentListedState", [
        CaSourceIds.CORPUS_ca_540_sched_s_inst_2025__c_california_residents__b01,
        CaSourceIds.CORPUS_ca_540_sched_s_inst_2025__general_information__b02
      ]),
      ClauseCitation("Clause_Inst_D_IsNonresidentAllowedState", [
        CaSourceIds.CORPUS_ca_540_sched_s_inst_2025__d_california_nonresidents__b01,
        CaSourceIds.CORPUS_ca_540_sched_s_inst_2025__general_information__b02
      ]),
      ClauseCitation("Clause_18001_a_b_IsQualifyingTaxKind", [
        CaSourceIds.CA_RTC_s18001__a,
        CaSourceIds.CA_RTC_s18001__b,
        CaSourceIds.CA_RTC_s18002__a,
        CaSourceIds.CA_RTC_s18002__b,
        CaSourceIds.CORPUS_ca_540_sched_s_inst_2025__general_information__b01,
        CaSourceIds.CORPUS_ca_540_sched_s_inst_2025__g_pass_through_entities__b01
      ]),
      ClauseCitation("Clause_18001_a1_ResidentSourceRequirement", [
        CaSourceIds.CA_RTC_s18001__a_1,
        CaSourceIds.CA_RTC_s18001__c,
        CaSourceIds.CORPUS_ca_540_sched_s_inst_2025__a_purpose__b01,
        CaSourceIds.CORPUS_ca_540_sched_s_inst_2025__f_dual_resident_estates_and_trusts__b01,
        CaSourceIds.CORPUS_ca_540_sched_s_inst_2025__h_income_from_sources_within_the_other_state__b01,
        CaSourceIds.CORPUS_ca_540_sched_s_inst_2025__h_income_from_sources_within_the_other_state__b02
      ]),
      ClauseCitation("Clause_18001_a2_ResidentStateAndReciprocityEligible", [
        CaSourceIds.CA_RTC_s18001__a_2,
        CaSourceIds.CORPUS_ca_540_sched_s_inst_2025__c_california_residents__b01,
        CaSourceIds.CORPUS_ca_540_sched_s_inst_2025__c_california_residents__b02
      ]),
      ClauseCitation("Clause_18002_a1_ResStateExemptsOrCreditsCaRes", [CaSourceIds.CA_RTC_s18002__a_1]),
      ClauseCitation("Clause_18002_a2_ResStateDoesNotCreditOwnRes", [CaSourceIds.CA_RTC_s18002__a_2]),
      ClauseCitation("Clause_Inst_G_IsPteAddbackWindow", [CaSourceIds.CORPUS_ca_540_sched_s_inst_2025__g_pass_through_entities__b02]),
      ClauseCitation("Clause_SchedS_Line2_CaTaxLiability", [
        CaSourceIds.CA_RTC_s18001__a_4,
        CaSourceIds.CA_RTC_s18002__a_5,
        CaSourceIds.CORPUS_ca_540_sched_s_face_2025__face_part_ii__b01,
        CaSourceIds.CORPUS_ca_540_sched_s_inst_2025__part_ii_figure_your_other_state_tax_credit__b01
      ]),
      ClauseCitation("Clause_SchedS_Line3_DoubleTaxedCa", [
        CaSourceIds.CORPUS_ca_540_sched_s_face_2025__face_part_i__b01,
        CaSourceIds.CORPUS_ca_540_sched_s_inst_2025__part_i_double_taxed_income__b01
      ]),
      ClauseCitation("Clause_SchedS_Line4_CaDenominator", [CaSourceIds.CORPUS_ca_540_sched_s_inst_2025__part_ii_figure_your_other_state_tax_credit__b03]),
      ClauseCitation("Clause_SchedS_Line6_CaTaxProportion", [
        CaSourceIds.CA_RTC_s18001__a_3,
        CaSourceIds.CA_RTC_s18002__a_4,
        CaSourceIds.CORPUS_ca_540_sched_s_face_2025__face_part_ii__b01
      ]),
      ClauseCitation("Clause_SchedS_Line11_OtherTaxProportion", [
        CaSourceIds.CA_RTC_s18002__a_3,
        CaSourceIds.CORPUS_ca_540_sched_s_face_2025__face_part_ii__b01,
        CaSourceIds.CORPUS_ca_540_sched_s_inst_2025__part_ii_figure_your_other_state_tax_credit__b02
      ]),
      ClauseCitation("Clause_Inst_B_JointOtherSeparateCaCredit", [CaSourceIds.CORPUS_ca_540_sched_s_inst_2025__b_application_of_the_credit__b01]),
      ClauseCitation("Clause_18001_a4_AmtOffsetAllowed", [CaSourceIds.CA_RTC_s18001__a_4, CaSourceIds.CA_RTC_s18002__a_5])
    ]
  }

  function Coverage(): TaxCore.ModuleCoverage {
    ModuleCoverage(
      moduleName := "CA_RTC_18001_OtherStateTaxCredit",
      coveredSections := [CaSourceIds.SEC_CA_RTC_s18001, CaSourceIds.SEC_CA_RTC_s18002],
      clauseCitations := ClauseCitations(),
      outOfScope := []
    )
  }
}
