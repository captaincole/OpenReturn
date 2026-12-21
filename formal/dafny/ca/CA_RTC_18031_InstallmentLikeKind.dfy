/*
 * Strictly blind Pass-1 Dafny 4.11 formalization of:
 *   California R&TC §§ 17551 (referenced), 18031, 18032
 *   - FTB 3805E (2025): Installment Sale Income (Part I, II, III)
 *   - FTB 3840 (2025): California Like-Kind Exchanges (Out-of-State Clawback)
 *
 * Blindness: Derived solely from:
 *   - formal/dafny/packets/ca/CA_RTC_18031_InstallmentLikeKind.md
 *   - formal/dafny/shared/TaxCore.dfy
 *   - formal/dafny/CONFLICTS.md
 *
 * Missing packet items documented honestly (passed as typed upstream facts,
 * never fabricated from memory):
 *   - Verbatim R&TC § 17551 text is absent from Part 1 of the packet.
 *   - Verbatim R&TC § 18031.5 (AB 91 AGI limitation) text and dollar threshold
 *     are absent from Part 1 (represented as `meetsRtc18031_5AgiException: bool`).
 *   - Verbatim FTB 3805E Line 19 decimal-place rounding instruction is absent
 *     (modeled as 4-decimal BasisPoints with RuleChoice ACTIVE_GPR_ROUNDING_RULE).
 *   - Schedule D-1 Part III/IV recapture computations, FTB Pub. 1001 depreciation
 *     / § 179 / bonus depreciation adjustments, and Schedule R apportionment
 *     formulas are referenced but absent (passed as typed upstream Facts).
 *   - Verbatim R&TC § 24953 (corporate companion) and IRC § 1031(f) are absent.
 */

include "../shared/TaxCore.dfy"
include "CaSourceIds.dfy"

module CA_RTC_18031_InstallmentLikeKind {
  import opened TaxCore
  import CaSourceIds

  const MODULE_NAME: string := "CA_RTC_18031_InstallmentLikeKind"
  const STATUTE_3805E: string := "CA_RTC_18031_FTB3805E"
  const STATUTE_3840: string := "CA_RTC_18032_FTB3840"
  const GPR_SCALE: int := 10000          // 4 decimal places (10000 = 1.0000 = 100%)
  const APPORTION_SCALE: int := 1000000  // Schedule R ___.___% (4 decimal places)

  // ---------------------------------------------------------------------------
  // Policy choices & conflict / ambiguity annotations (CONFLICTS.md)
  // ---------------------------------------------------------------------------

  datatype RecaptureCapRule =
    | PerLineCap      // line25 <= line24 && line36 <= line35
    | CombinedCap     // line25 + line36 <= line24 + line35

  datatype GprRoundingRule =
    | AtLeast4DecimalGpr // FTB 3805E Line 19 ("rounded to at least 4 digits"): accepts 4, 5, 6+ decimals & exact IRC § 453(c) rational via half-ULP bounds
    | RoundHalfUp4Dec    // Strict 4-decimal half-up rounding: RoundRatio(grossProfit * 10000, contractPrice)
    | Truncate4Dec       // Strict 4-decimal truncation toward zero: FloorDiv(grossProfit * 10000, contractPrice)

  const ACTIVE_LINE25_36_CAP_RULE: RuleChoice<RecaptureCapRule> := RuleChoice(
    "CA3805E-LINE25-36-CAP",
    PerLineCap,
    CombinedCap,
    CaSourceIds.CORPUS_ca_3805e_inst_2025__line_25_and_line_36__b01,
    CaSourceIds.CORPUS_ca_3805e_inst_2025__line_25_and_line_36__b01,
    "Instructions state 'The amounts on line 25 and line 36 may not exceed the total of the amounts on line 24 and line 35.' Face lines 25 and 36 each describe 'the part of line 24' / 'the part of line 35' that is ordinary income. PerLineCap prevents negative line 26 or line 37 splits."
  )

  const ACTIVE_GPR_ROUNDING_RULE: RuleChoice<GprRoundingRule> := RuleChoice(
    "CA3805E-GPR-ROUNDING",
    AtLeast4DecimalGpr,
    RoundHalfUp4Dec,
    CaSourceIds.CORPUS_ca_3805e_face_2025__face_part_ii__b01 + "; " + CaSourceIds.CA_RTC_s18031__text,
    CaSourceIds.CORPUS_ca_3805e_face_2025__face_part_ii__b01,
    "form_mechanics: FTB 3805E Line 19 instructions (ca-3805e-inst-2025 Line 19) require entering the gross profit percentage 'as a decimal rounded to at least 4 digits' (4, 5, 6+ decimal places and exact IRC § 453(c) rational via R&TC § 18031 are all valid). AtLeast4DecimalGpr accepts any Line 19 / Line 24 / Line 35 within exact rational half-ULP bounds of >= 4 decimal places (collapsing to exact equality on terminating 4-decimal ratios), avoiding false positives on higher-precision returns."
  )

  const PERSONAL_PROP_1031_OVERRIDE: RuleOverride := RuleOverride(
    "CA3840-PERSONAL-PROP-2025",
    CaSourceIds.CA_RTC_s18031__text,
    CaSourceIds.CORPUS_ca_3840_inst_2025__general_question_a_through_question_c__b03,
    "Personal property involved in a like-kind exchange where taxpayer is not an individual, or exchange occurred on or after January 1, 2025.",
    "Under R&TC § 18031, IRC Subchapter O applies 'except as otherwise provided.' FTB 3840 Question C instructions restrict personal property § 1031 boxes strictly to individuals whose exchange occurred prior to January 1, 2025."
  )

  function ConflictRecords(): seq<RuleConflictRecord> {
    [
      RuleConflictRecord(
        ACTIVE_LINE25_36_CAP_RULE.id,
        MODULE_NAME,
        "choice",
        "PerLineCap (line25 <= line24 && line36 <= line35)",
        "CombinedCap (line25 + line36 <= line24 + line35)",
        ACTIVE_LINE25_36_CAP_RULE.chosenSource,
        ACTIVE_LINE25_36_CAP_RULE.rejectedSource,
        "Part III related-party second disposition applies (line 35 > 0).",
        ACTIVE_LINE25_36_CAP_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_GPR_ROUNDING_RULE.id,
        MODULE_NAME,
        "choice",
        "AtLeast4DecimalGpr (accepts 4, 5, 6+ decimals & exact rational via half-ULP bounds)",
        "RoundHalfUp4Dec (strict 4-decimal half-up equality only)",
        ACTIVE_GPR_ROUNDING_RULE.chosenSource,
        ACTIVE_GPR_ROUNDING_RULE.rejectedSource,
        "Year-of-sale FTB 3805E where contractPrice does not evenly divide grossProfit * 10000.",
        ACTIVE_GPR_ROUNDING_RULE.reason
      ),
      RuleConflictRecord(
        PERSONAL_PROP_1031_OVERRIDE.id,
        MODULE_NAME,
        "partial_override",
        "Disallow personal-property § 1031 for non-individuals and all 2025+ exchanges",
        "Unrestricted IRC § 1031 conformity under R&TC § 18031",
        PERSONAL_PROP_1031_OVERRIDE.overrideSource,
        PERSONAL_PROP_1031_OVERRIDE.baseSource,
        PERSONAL_PROP_1031_OVERRIDE.whenDesc,
        PERSONAL_PROP_1031_OVERRIDE.reason
      )
    ]
  }

  datatype Policy = Policy(
    recaptureCapRule: RecaptureCapRule,
    gprRoundingRule: GprRoundingRule
  )

  const DEFAULT_POLICY: Policy := Policy(
    ACTIVE_LINE25_36_CAP_RULE.chosen,
    ACTIVE_GPR_ROUNDING_RULE.chosen
  )

  // ---------------------------------------------------------------------------
  // Typed input facts & return snapshot structs
  // ---------------------------------------------------------------------------

  datatype Form3840FilingType =
    | NotRequired
    | Initial3840
    | Amended3840
    | Annual3840
    | Final3840

  datatype InstallmentSaleFacts = InstallmentSaleFacts(
    // Eligibility & header (face-header::b01, inst::purpose::b01)
    hasInstallmentSale: bool,
    isYearOfSale: bool,
    isCasualSaleNonInventory: bool,
    receivesPaymentsAfterYearOfSale: bool,
    isPost1986PubliclyTradedStock: bool,
    electsOutOfInstallmentMethod: bool,
    isFinalPaymentYear: bool,
    totalSellingPriceDeterminable: bool,

    // Part I facts (face-part-i::b01) — California amounts
    sellingPrice: Dollars,                    // Line 5
    mortgagesAssumed: Dollars,                // Line 6
    caCostBasis: Dollars,                     // Line 8 (CA basis)
    caDepreciationAllowed: Dollars,           // Line 9 (CA amounts; reflects lower CA § 179 / no bonus depr)
    sellingExpenses: Dollars,                 // Line 11
    recaptureSec453iFromSchD1: Dollars,       // Line 12 (IRC §§ 1245, 1250, 179, 291 immediate recapture)
    isMainHome: bool,                         // Line 15 flag
    caMainHomeExcludedGain: Dollars,          // Line 15 (CA amounts)

    // Prior-year carried parameters (when !isYearOfSale)
    priorYearGprBps: BasisPoints,             // Prior Line 19 (0..10000)
    priorYearContractPrice: Dollars,          // Prior Line 18

    // Part II facts (face-part-ii::b01, b02)
    paymentsReceivedCurrentYear: Dollars,     // Line 21 (excluding interest)
    paymentsReceivedPriorYears: Dollars,      // Line 23 (excluding interest)
    line25Non179Recapture: Dollars,           // Line 25 (IRC §§ 1252, 1254, 1255, pre-1985 §§ 1245/1250)
    line25IncludesSec179: bool,               // Forbidden by inst::line-25-and-line-36::b01

    // Part III related-party facts (face-part-iii::b01, b02)
    soldToRelatedPartyAfter1980: bool,        // Line 3
    relatedPartySecondDisposition: bool,      // Line 28
    exc29aMoreThanTwoYearsNonMktSec: bool,    // Line 29a
    exc29bStockToIssuingCorp: bool,           // Line 29b
    exc29cInvoluntaryConversionAfter: bool,   // Line 29c
    exc29dAfterDeathOfSellerOrBuyer: bool,    // Line 29d
    exc29eNoTaxAvoidanceFtbSatisfied: bool,   // Line 29e
    relatedPartySellingPriceOrFmv: Dollars,   // Line 30 (or FMV if non-sale disposition)
    line36Non179Recapture: Dollars,           // Line 36 (IRC §§ 1252, 1254, 1255, pre-1985 §§ 1245/1250)
    line36IncludesSec179: bool
  )

  datatype LikeKindPropertyGivenUp = LikeKindPropertyGivenUp(
    isInCalifornia: bool,
    consideration: Dollars,                   // Schedule A Part I Line 3
    sellingExpenses: Dollars,                 // Schedule A Part I Line 4
    caAdjustedBasis: Dollars,                 // Schedule A Part I Line 6
    allocatedFedDeferredGainLoss: Dollars     // Per-property deferred gain/loss (mixed-location rule)
  )

  datatype LikeKindExchangeFacts = LikeKindExchangeFacts(
    hasLikeKindExchange: bool,
    isAmended3840: bool,
    currentTaxYear: int,
    exchangeTaxYear: int,
    isCaResident: bool,                       // Does NOT exempt § 18032 filing!
    hasOtherCaReturnRequirement: bool,        // Used only for § 18032(b) FTB estimate rule
    isIndividual: bool,                       // Question A / Question C personal property rule
    meetsRtc18031_5AgiException: bool,        // Upstream fact (exact threshold absent from packet)
    isRealProperty: bool,                     // Question C
    isPersonalProperty: bool,                 // Question C
    isRelatedPartyExchange: bool,             // Question C
    relinquishedInCa: bool,
    replacementOutOfState: bool,

    // Part II federal Form 8824 amounts (face-part-ii::b01)
    fmvOtherPropertyGivenUp: Dollars,         // Line 7
    adjBasisOtherPropertyGivenUp: Dollars,    // Line 8
    netBootReceived: Dollars,                 // Line 10 (already floored at 0 after exchange expenses)
    fmvLikeKindReceived: Dollars,             // Line 11
    adjBasisLikeKindGivenUpPlusPaid: Dollars, // Line 13
    ordinaryRecapture1031: Dollars,           // Line 16

    // Schedule A Part I (face-part-i-2::b01, b02)
    allGivenUpInCa: bool,
    fedToCaDeferredGainAdjustment: Dollars,   // Adjustment to Side 1 line 19 when allGivenUpInCa
    givenUpProperties: seq<LikeKindPropertyGivenUp>,

    // Schedule A Part III (face-part-iii::b01)
    allocatedCaGainPerReplacement: seq<Dollars>, // Line 10 allocations across D, E, F, ...
    apportionmentPctScaled: int,                 // Line 11 (0..1000000 for 0.0000%..100.0000%)

    // Multi-year § 18032 clawback tracking facts
    priorDeferredCaGain: Dollars,                // Carried in from prior year FTB 3840
    hasFullTaxableDisposition: bool,             // All replacement properties disposed in taxable txn
    hasPartialTaxableDisposition: bool,          // Partial taxable disposition occurred this year
    partialDispositionRecognizedCaGain: Dollars, // Gain recognized from partial disposition
    taxpayerFiled3840: bool,                     // For § 18032(b) failure-to-file authority
    taxpayerFiledPart10_2Return: bool            // For § 18032(b) failure-to-file authority
  )

  datatype Facts = Facts(
    sale: InstallmentSaleFacts,
    exchange: LikeKindExchangeFacts
  )

  datatype ReturnSnapshot3805E = ReturnSnapshot3805E(
    ftb3805EFiled: bool,
    line7: Dollars,
    line10CaAdjustedBasis: Dollars,
    line13TotalBasis: Dollars,
    line14PrelimGrossProfit: Dollars,
    line15MainHomeExclusion: Dollars,
    line16GrossProfit: Dollars,
    line17DebtExcess: Dollars,
    line18ContractPrice: Dollars,
    line19GprBps: BasisPoints,
    line20YearOfSaleDebtExcess: Dollars,
    line22TotalCurrentPayments: Dollars,
    line24InstallmentIncome: Dollars,
    line25OrdinaryRecapture: Dollars,
    line26CapitalOr1231Income: Dollars,
    partIIIRequired: bool,
    line32SmallerPrice: Dollars,
    line33TotalPaymentsThrough2025: Dollars,
    line34DeemedPayment: Dollars,
    line35RelatedPartyIncome: Dollars,
    line36RelatedPartyRecapture: Dollars,
    line37RelatedPartyCapitalIncome: Dollars
  )

  datatype ReturnSnapshot3840 = ReturnSnapshot3840(
    ftb3840Filed: bool,
    ftb3840FilingType: Form3840FilingType,
    line9OtherPropertyGainLoss: Dollars,
    line12TotalReceived: Dollars,
    line14RealizedGainLoss: Dollars,
    line15BootOrGainCap: Dollars,
    line17CapitalRecognizedGain: Dollars,
    line18RecognizedGain: Dollars,
    line19DeferredGainLoss: Dollars,
    line20BasisReceived: Dollars,
    schALine8CaSourcedDeferredGain: Dollars,
    schALine10AllocatedSum: Dollars,
    schALine11ApportionmentPctScaled: int,
    newDeferredCaGain: Dollars,
    recognizedNow: Dollars,
    remainingDeferredCaGain: Dollars,
    ftbMayEstimateAndAssess: bool
  )

  datatype ReturnSnapshot = ReturnSnapshot(
    f3805E: ReturnSnapshot3805E,
    f3840: ReturnSnapshot3840
  )

  // ---------------------------------------------------------------------------
  // Typed conditional check helpers (exact iff postconditions)
  // ---------------------------------------------------------------------------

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

  function CheckCond(
    statute: string,
    clause: string,
    reason: string,
    ok: bool,
    expected: Dollars,
    actual: Dollars
  ): seq<ClauseViolation>
    ensures |CheckCond(statute, clause, reason, ok, expected, actual)| == 0 <==> ok
  {
    if ok then []
    else [ClauseViolation(statute, clause, reason, expected, actual)]
  }

  // ---------------------------------------------------------------------------
  // FTB 3805E Clause-Atomic Functions & Predicates
  // ---------------------------------------------------------------------------

  // `ca-3805e-face-2025::sec::face-part-i::b01` — Line 7: line 5 - line 6
  function Clause_3805E_Line7(s: InstallmentSaleFacts): Dollars {
    s.sellingPrice - s.mortgagesAssumed
  }

  // `ca-3805e-face-2025::sec::face-part-i::b01` — Line 10: CA adjusted basis (line 8 - line 9)
  // Note: California depreciation reflects lower CA § 179 / no bonus depreciation.
  function Clause_3805E_Line10_CaAdjustedBasis(s: InstallmentSaleFacts): Dollars {
    s.caCostBasis - s.caDepreciationAllowed
  }

  // `ca-3805e-face-2025::sec::face-part-i::b01`, `ca-3805e-inst-2025::sec::line-12::b01`,
  // `ca-3805e-inst-2025::sec::purpose::b01` — Line 13: line 10 + line 11 + line 12 (§ 453(i) recapture)
  function Clause_3805E_Line13_TotalBasis(s: InstallmentSaleFacts): Dollars {
    Clause_3805E_Line10_CaAdjustedBasis(s) + s.sellingExpenses + s.recaptureSec453iFromSchD1
  }

  // `ca-3805e-face-2025::sec::face-part-i::b01` — Line 14: line 5 - line 13
  function Clause_3805E_Line14_PrelimGrossProfit(s: InstallmentSaleFacts): Dollars {
    s.sellingPrice - Clause_3805E_Line13_TotalBasis(s)
  }

  // `ca-3805e-face-2025::sec::face-part-i::b01` — Line 15: main home exclusion (CA amounts) or 0
  function Clause_3805E_Line15_MainHomeExclusion(s: InstallmentSaleFacts): Dollars {
    if s.isMainHome then s.caMainHomeExcludedGain else 0
  }

  // `ca-3805e-face-2025::sec::face-part-i::b01` — Line 16: gross profit (line 14 - line 15, floored at 0)
  function Clause_3805E_Line16_GrossProfit(s: InstallmentSaleFacts): Dollars {
    Pos(Clause_3805E_Line14_PrelimGrossProfit(s) - Clause_3805E_Line15_MainHomeExclusion(s))
  }

  // `ca-3805e-face-2025::sec::face-part-i::b01` — Line 17: debt in excess of basis (Pos(line 6 - line 13))
  function Clause_3805E_Line17_DebtExcess(s: InstallmentSaleFacts): Dollars {
    Pos(s.mortgagesAssumed - Clause_3805E_Line13_TotalBasis(s))
  }

  // `ca-3805e-face-2025::sec::face-part-i::b01` — Line 18: contract price (line 7 + line 17)
  function Clause_3805E_Line18_ContractPrice(s: InstallmentSaleFacts): Dollars {
    Clause_3805E_Line7(s) + Clause_3805E_Line17_DebtExcess(s)
  }

  // `ca-3805e-inst-2025::sec::purpose::b01`, `ca-3805e-face-2025::sec::face-part-i::b01` (line 14 stop),
  // `ca-3805e-inst-2025::sec::line-24::b01` (no loss on installment method)
  predicate Clause_3805E_EligibleForForm(s: InstallmentSaleFacts) {
    s.hasInstallmentSale
    && s.isCasualSaleNonInventory
    && s.receivesPaymentsAfterYearOfSale
    && !s.isPost1986PubliclyTradedStock
    && !s.electsOutOfInstallmentMethod
    && (if s.isYearOfSale then Clause_3805E_Line14_PrelimGrossProfit(s) > 0
        else s.priorYearGprBps >= 0 && s.priorYearContractPrice > 0)
  }

  // `ca-3805e-face-2025::sec::face-part-ii::b01` — Line 19 under explicit GprRoundingRule
  function Clause_3805E_ComputeGprWithRule(
    grossProfit: Dollars,
    contractPrice: Dollars,
    rule: GprRoundingRule
  ): BasisPoints
    requires contractPrice > 0
  {
    match rule {
      case AtLeast4DecimalGpr => RoundRatio(grossProfit * GPR_SCALE, contractPrice)
      case RoundHalfUp4Dec    => RoundRatio(grossProfit * GPR_SCALE, contractPrice)
      case Truncate4Dec       => FloorDiv(grossProfit * GPR_SCALE, contractPrice)
    }
  }

  // Exact rational half-ULP check for FTB 3805E Line 19 ("rounded to at least 4 digits"):
  // |reported / 10000 - min(gp, cp) / cp| <= 1 / 20000 (accepts 4-decimal half-up/half-even;
  // collapses to exact equality when (min(gp, cp) * 10000) % cp == 0).
  predicate Clause_3805E_Line19_ValidAtLeast4Decimals(
    grossProfit: Dollars,
    contractPrice: Dollars,
    reportedGprBps: BasisPoints
  ) {
    if grossProfit <= 0 || contractPrice <= 0 then
      reportedGprBps == 0
    else
      var num := Min(grossProfit, contractPrice);
      0 <= reportedGprBps <= GPR_SCALE &&
      20000 * num - contractPrice <= 2 * contractPrice * reportedGprBps &&
      2 * contractPrice * reportedGprBps <= 20000 * num + contractPrice
  }

  // Exact integer lower bound on Line 24 / Line 35 consistent with ANY k >= 4 decimal GPR
  // rounding (4, 5, 6+ decimal places or exact IRC § 453(c) rational).
  function Clause_3805E_InstallmentIncome_MinAtLeast4Decimals(
    payments: Dollars,
    grossProfit: Dollars,
    contractPrice: Dollars
  ): Dollars {
    if payments <= 0 || grossProfit <= 0 || contractPrice <= 0 then 0
    else
      var num := Min(grossProfit, contractPrice);
      var gprFloor := FloorDiv(num * GPR_SCALE, contractPrice);
      var fromFloor := Pos(RoundRatio(payments * gprFloor, GPR_SCALE));
      var fromHalfUlp := Pos(RoundRatio(20000 * payments * num - payments * contractPrice, 20000 * contractPrice));
      Max(fromFloor, fromHalfUlp)
  }

  // Exact integer upper bound on Line 24 / Line 35 consistent with ANY k >= 4 decimal GPR
  // rounding (4, 5, 6+ decimal places or exact IRC § 453(c) rational).
  function Clause_3805E_InstallmentIncome_MaxAtLeast4Decimals(
    payments: Dollars,
    grossProfit: Dollars,
    contractPrice: Dollars
  ): Dollars {
    if payments <= 0 || grossProfit <= 0 || contractPrice <= 0 then 0
    else
      var num := Min(grossProfit, contractPrice);
      var gprCeil := Min(GPR_SCALE, CeilDiv(num * GPR_SCALE, contractPrice));
      var fromCeil := Pos(RoundRatio(payments * gprCeil, GPR_SCALE));
      var fromHalfUlp := Min(payments, Pos(RoundRatio(20000 * payments * num + payments * contractPrice, 20000 * contractPrice)));
      Min(fromCeil, fromHalfUlp)
  }

  // Acceptance predicate for FTB 3805E Line 24 / Line 35 under AtLeast4DecimalGpr:
  // accepts any whole-dollar income consistent with rounding Line 19 to >= 4 decimal places.
  predicate Clause_3805E_InstallmentIncome_ValidAtLeast4Decimals(
    payments: Dollars,
    grossProfit: Dollars,
    contractPrice: Dollars,
    reportedIncome: Dollars
  ) {
    Clause_3805E_InstallmentIncome_MinAtLeast4Decimals(payments, grossProfit, contractPrice)
      <= reportedIncome
      <= Clause_3805E_InstallmentIncome_MaxAtLeast4Decimals(payments, grossProfit, contractPrice)
  }

  // `ca-3805e-face-2025::sec::face-part-ii::b01` — Line 19: Gross profit ratio (4-decimal BasisPoints)
  function Clause_3805E_Line19_GprBps(s: InstallmentSaleFacts, p: Policy): BasisPoints {
    if !s.isYearOfSale then s.priorYearGprBps
    else
      var cp := Clause_3805E_Line18_ContractPrice(s);
      if cp > 0 then
        Clause_3805E_ComputeGprWithRule(Clause_3805E_Line16_GrossProfit(s), cp, p.gprRoundingRule)
      else 0
  }

  // `ca-3805e-face-2025::sec::face-part-ii::b01` — Line 20: debt excess in year of sale only
  function Clause_3805E_Line20_YearOfSaleDebtExcess(s: InstallmentSaleFacts): Dollars {
    if s.isYearOfSale then Clause_3805E_Line17_DebtExcess(s) else 0
  }

  // `ca-3805e-face-2025::sec::face-part-ii::b01` — Line 22: line 20 + line 21
  function Clause_3805E_Line22_TotalCurrentPayments(s: InstallmentSaleFacts): Dollars {
    Clause_3805E_Line20_YearOfSaleDebtExcess(s) + s.paymentsReceivedCurrentYear
  }

  // `ca-3805e-face-2025::sec::face-part-ii::b02` — Line 24: Pos(RoundRatio(line 22 * gprBps, 10000))
  function Clause_3805E_Line24_InstallmentIncome(
    totalCurrentPayments: Dollars,
    gprBps: BasisPoints
  ): Dollars {
    Pos(RoundRatio(totalCurrentPayments * gprBps, GPR_SCALE))
  }

  // `ca-3805e-face-2025::sec::face-part-ii::b02` — Line 26: line 24 - line 25
  function Clause_3805E_Line26_CapitalOr1231Income(line24: Dollars, line25: Dollars): Dollars {
    line24 - line25
  }

  // `ca-3805e-face-2025::sec::face-part-iii::b01` — Line 29(a)-(e) statutory exceptions
  predicate Clause_3805E_Line29_AnyExceptionMet(s: InstallmentSaleFacts) {
    s.exc29aMoreThanTwoYearsNonMktSec
    || s.exc29bStockToIssuingCorp
    || s.exc29cInvoluntaryConversionAfter
    || s.exc29dAfterDeathOfSellerOrBuyer
    || s.exc29eNoTaxAvoidanceFtbSatisfied
  }

  // `ca-3805e-face-2025::sec::face-part-iii::b01` & `ca-3805e-face-2025::sec::face-header::b01`
  predicate Clause_3805E_PartIII_Required(s: InstallmentSaleFacts) {
    s.soldToRelatedPartyAfter1980
    && !s.isFinalPaymentYear
    && s.relatedPartySecondDisposition
    && !Clause_3805E_Line29_AnyExceptionMet(s)
  }

  // `ca-3805e-face-2025::sec::face-part-iii::b02` — Line 31: contract price from year of first sale
  function Clause_3805E_Line31_FirstSaleContractPrice(s: InstallmentSaleFacts): Dollars {
    if s.isYearOfSale then Clause_3805E_Line18_ContractPrice(s) else s.priorYearContractPrice
  }

  // `ca-3805e-face-2025::sec::face-part-iii::b02` — Line 32: Min(line 30, line 31)
  function Clause_3805E_Line32_SmallerPrice(s: InstallmentSaleFacts): Dollars {
    Min(s.relatedPartySellingPriceOrFmv, Clause_3805E_Line31_FirstSaleContractPrice(s))
  }

  // `ca-3805e-face-2025::sec::face-part-iii::b02` — Line 33: line 22 + line 23
  function Clause_3805E_Line33_TotalPaymentsThrough2025(s: InstallmentSaleFacts): Dollars {
    Clause_3805E_Line22_TotalCurrentPayments(s) + s.paymentsReceivedPriorYears
  }

  // `ca-3805e-face-2025::sec::face-part-iii::b02` — Line 34: Pos(line 32 - line 33)
  function Clause_3805E_Line34_DeemedPayment(s: InstallmentSaleFacts): Dollars {
    Pos(Clause_3805E_Line32_SmallerPrice(s) - Clause_3805E_Line33_TotalPaymentsThrough2025(s))
  }

  // `ca-3805e-face-2025::sec::face-part-iii::b02` — Line 35: RoundRatio(line 34 * gprBps, 10000)
  function Clause_3805E_Line35_RelatedPartyIncome(
    deemedPayment: Dollars,
    gprBps: BasisPoints
  ): Dollars {
    Pos(RoundRatio(deemedPayment * gprBps, GPR_SCALE))
  }

  // `ca-3805e-face-2025::sec::face-part-iii::b02` — Line 37: line 35 - line 36
  function Clause_3805E_Line37_RelatedPartyCapitalIncome(line35: Dollars, line36: Dollars): Dollars {
    line35 - line36
  }

  // `ca-3805e-inst-2025::sec::line-25-and-line-36::b01` — Recapture cap rule (RuleChoice)
  predicate Clause_3805E_RecaptureCapValid(
    line24: Dollars,
    line25: Dollars,
    line35: Dollars,
    line36: Dollars,
    rule: RecaptureCapRule
  ) {
    line25 >= 0 && line36 >= 0 &&
    match rule {
      case PerLineCap  => line25 <= line24 && line36 <= line35
      case CombinedCap => line25 + line36 <= line24 + line35
    }
  }

  function Compute_3805E(s: InstallmentSaleFacts, p: Policy): ReturnSnapshot3805E {
    if !Clause_3805E_EligibleForForm(s) then
      ReturnSnapshot3805E(false, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, false, 0, 0, 0, 0, 0, 0)
    else
      var l7 := if s.isYearOfSale then Clause_3805E_Line7(s) else 0;
      var l10 := if s.isYearOfSale then Clause_3805E_Line10_CaAdjustedBasis(s) else 0;
      var l13 := if s.isYearOfSale then Clause_3805E_Line13_TotalBasis(s) else 0;
      var l14 := if s.isYearOfSale then Clause_3805E_Line14_PrelimGrossProfit(s) else 0;
      var l15 := if s.isYearOfSale then Clause_3805E_Line15_MainHomeExclusion(s) else 0;
      var l16 := if s.isYearOfSale then Clause_3805E_Line16_GrossProfit(s) else 0;
      var l17 := if s.isYearOfSale then Clause_3805E_Line17_DebtExcess(s) else 0;
      var l18 := if s.isYearOfSale then Clause_3805E_Line18_ContractPrice(s) else 0;
      var l19 := Clause_3805E_Line19_GprBps(s, p);
      var l20 := Clause_3805E_Line20_YearOfSaleDebtExcess(s);
      var l22 := Clause_3805E_Line22_TotalCurrentPayments(s);
      var l24 := Clause_3805E_Line24_InstallmentIncome(l22, l19);
      var l25 := s.line25Non179Recapture;
      var l26 := Clause_3805E_Line26_CapitalOr1231Income(l24, l25);
      var p3 := Clause_3805E_PartIII_Required(s);
      var l32 := if p3 then Clause_3805E_Line32_SmallerPrice(s) else 0;
      var l33 := if p3 then Clause_3805E_Line33_TotalPaymentsThrough2025(s) else 0;
      var l34 := if p3 then Clause_3805E_Line34_DeemedPayment(s) else 0;
      var l35 := if p3 then Clause_3805E_Line35_RelatedPartyIncome(l34, l19) else 0;
      var l36 := if p3 then s.line36Non179Recapture else 0;
      var l37 := if p3 then Clause_3805E_Line37_RelatedPartyCapitalIncome(l35, l36) else 0;
      ReturnSnapshot3805E(
        true, l7, l10, l13, l14, l15, l16, l17, l18, l19,
        l20, l22, l24, l25, l26,
        p3, l32, l33, l34, l35, l36, l37
      )
  }

  // ---------------------------------------------------------------------------
  // FTB 3840 (R&TC § 18032) Clause-Atomic Functions & Predicates
  // ---------------------------------------------------------------------------

  // `ca-rtc-2025::sec::s18032::d` — Effective for exchanges beginning on or after Jan 1, 2014
  predicate Clause_18032_EffectiveExchangeYear(e: LikeKindExchangeFacts) {
    e.exchangeTaxYear >= 2014
  }

  // `ca-3840-inst-2025::sec::general-question-a-through-question-c::b03`
  // Enforces PERSONAL_PROP_1031_OVERRIDE: personal property only for individuals pre-2025.
  predicate Clause_3840_PersonalPropertyAllowed(e: LikeKindExchangeFacts) {
    !e.isPersonalProperty || (e.isIndividual && e.exchangeTaxYear < 2025)
  }

  // `ca-rtc-2025::sec::s18032::a` — Non-residency does NOT exempt taxpayer from filing FTB 3840!
  predicate Clause_18032_a_IsCaOutOfStateExchange(e: LikeKindExchangeFacts) {
    e.hasLikeKindExchange
    && Clause_18032_EffectiveExchangeYear(e)
    && e.relinquishedInCa
    && e.replacementOutOfState
  }

  // `ca-3840-face-2025::sec::face-part-ii::b01` — Line 9: line 7 - line 8
  function Clause_3840_Line9_OtherPropertyGainLoss(e: LikeKindExchangeFacts): Dollars {
    e.fmvOtherPropertyGivenUp - e.adjBasisOtherPropertyGivenUp
  }

  // `ca-3840-face-2025::sec::face-part-ii::b01` — Line 12: line 10 + line 11
  function Clause_3840_Line12_TotalReceived(e: LikeKindExchangeFacts): Dollars {
    e.netBootReceived + e.fmvLikeKindReceived
  }

  // `ca-3840-face-2025::sec::face-part-ii::b01` — Line 14: line 12 - line 13
  function Clause_3840_Line14_RealizedGainLoss(e: LikeKindExchangeFacts): Dollars {
    Clause_3840_Line12_TotalReceived(e) - e.adjBasisLikeKindGivenUpPlusPaid
  }

  // `ca-3840-face-2025::sec::face-part-ii::b01` — Line 15: Pos(Min(line 10, line 14))
  function Clause_3840_Line15_BootOrGainCap(e: LikeKindExchangeFacts): Dollars {
    Pos(Min(e.netBootReceived, Clause_3840_Line14_RealizedGainLoss(e)))
  }

  // `ca-3840-face-2025::sec::face-part-ii::b01` — Line 17: Pos(line 15 - line 16)
  function Clause_3840_Line17_CapitalRecognizedGain(e: LikeKindExchangeFacts): Dollars {
    Pos(Clause_3840_Line15_BootOrGainCap(e) - e.ordinaryRecapture1031)
  }

  // `ca-3840-face-2025::sec::face-part-ii::b01` — Line 18: line 16 + line 17
  function Clause_3840_Line18_RecognizedGain(e: LikeKindExchangeFacts): Dollars {
    e.ordinaryRecapture1031 + Clause_3840_Line17_CapitalRecognizedGain(e)
  }

  // `ca-3840-face-2025::sec::face-part-ii::b01` — Line 19: line 14 - line 18
  function Clause_3840_Line19_DeferredGainLoss(e: LikeKindExchangeFacts): Dollars {
    Clause_3840_Line14_RealizedGainLoss(e) - Clause_3840_Line18_RecognizedGain(e)
  }

  // `ca-3840-face-2025::sec::face-part-ii::b01` — Line 20: line 13 + line 18 - line 10
  function Clause_3840_Line20_BasisReceived(e: LikeKindExchangeFacts): Dollars {
    e.adjBasisLikeKindGivenUpPlusPaid + Clause_3840_Line18_RecognizedGain(e) - e.netBootReceived
  }

  // `ca-3840-face-2025::sec::face-part-i-2::b01` — Per-property Line 5 & Line 7
  function Clause_3840_SchA_Line5_AmountRealized(prop: LikeKindPropertyGivenUp): Dollars {
    prop.consideration - prop.sellingExpenses
  }

  function Clause_3840_SchA_Line7_CaRealizedGainLoss(prop: LikeKindPropertyGivenUp): Dollars {
    Clause_3840_SchA_Line5_AmountRealized(prop) - prop.caAdjustedBasis
  }

  // `ca-3840-inst-2025::sec::part-i-properties-given-up::b03` — Sum deferred gains of CA properties only
  function Clause_3840_SumCaOnlyDeferredGain(props: seq<LikeKindPropertyGivenUp>): Dollars {
    if |props| == 0 then 0
    else
      var head := if props[0].isInCalifornia then props[0].allocatedFedDeferredGainLoss else 0;
      head + Clause_3840_SumCaOnlyDeferredGain(props[1..])
  }

  // `ca-3840-face-2025::sec::face-part-i-2::b02` & `inst::part-i-properties-given-up::b02/b03`
  function Clause_3840_SchA_Line8_CaSourcedDeferredGain(e: LikeKindExchangeFacts): Dollars {
    if e.allGivenUpInCa then
      Clause_3840_Line19_DeferredGainLoss(e) + e.fedToCaDeferredGainAdjustment
    else
      Clause_3840_SumCaOnlyDeferredGain(e.givenUpProperties)
  }

  // Initial-year newly created CA-sourced deferred gain
  function Clause_3840_NewDeferredCaGain(e: LikeKindExchangeFacts): Dollars {
    if Clause_18032_a_IsCaOutOfStateExchange(e) && e.exchangeTaxYear == e.currentTaxYear then
      Pos(Clause_3840_SchA_Line8_CaSourcedDeferredGain(e))
    else 0
  }

  // Total CA-sourced deferred gain available to track / recognize in current year
  function Clause_3840_TotalTrackedDeferredGain(e: LikeKindExchangeFacts): Dollars {
    Pos(e.priorDeferredCaGain) + Clause_3840_NewDeferredCaGain(e)
  }

  // CA-sourced deferred gain recognized this year (clawback on taxable disposition)
  function Clause_3840_RecognizedNow(e: LikeKindExchangeFacts): Dollars {
    var avail := Clause_3840_TotalTrackedDeferredGain(e);
    if !Clause_18032_a_IsCaOutOfStateExchange(e) then 0
    else if e.hasFullTaxableDisposition then avail
    else if e.hasPartialTaxableDisposition then Min(avail, Pos(e.partialDispositionRecognizedCaGain))
    else 0
  }

  // Remaining CA-sourced deferred gain carried forward to next taxable year
  function Clause_3840_RemainingDeferredCaGain(e: LikeKindExchangeFacts): Dollars {
    Clause_3840_TotalTrackedDeferredGain(e) - Clause_3840_RecognizedNow(e)
  }

  // `ca-3840-inst-2025::sec::general-question-a-through-question-c::b01/b02`,
  // `ca-rtc-2025::sec::s18032::a` — Filing classification (independent of CA residency!)
  function Clause_3840_RequiredFilingType(e: LikeKindExchangeFacts): Form3840FilingType {
    var total := Clause_3840_TotalTrackedDeferredGain(e);
    var rec := Clause_3840_RecognizedNow(e);
    var rem := total - rec;
    if !Clause_18032_a_IsCaOutOfStateExchange(e) || (total == 0 && e.priorDeferredCaGain == 0) then
      NotRequired
    else if e.isAmended3840 then
      Amended3840
    else if e.exchangeTaxYear == e.currentTaxYear && rec < total then
      Initial3840
    else if rem == 0 && rec > 0 then
      Final3840
    else if rem > 0 then
      Annual3840
    else
      NotRequired
  }

  // `ca-rtc-2025::sec::s18032::b` — FTB estimation & proposed assessment authority
  predicate Clause_18032_b_FtbMayEstimateAndAssess(e: LikeKindExchangeFacts) {
    Clause_3840_RequiredFilingType(e) != NotRequired
    && !e.taxpayerFiled3840
    && !e.taxpayerFiledPart10_2Return
  }

  // `ca-3840-face-2025::sec::face-part-iii::b01` — Line 11 apportionment range check
  predicate Clause_3840_ApportionmentValid(e: LikeKindExchangeFacts) {
    0 <= e.apportionmentPctScaled && e.apportionmentPctScaled <= APPORTION_SCALE
  }

  function Compute_3840(e: LikeKindExchangeFacts): ReturnSnapshot3840 {
    var ft := Clause_3840_RequiredFilingType(e);
    if ft == NotRequired then
      ReturnSnapshot3840(false, NotRequired, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, false)
    else
      var l9 := Clause_3840_Line9_OtherPropertyGainLoss(e);
      var l12 := Clause_3840_Line12_TotalReceived(e);
      var l14 := Clause_3840_Line14_RealizedGainLoss(e);
      var l15 := Clause_3840_Line15_BootOrGainCap(e);
      var l17 := Clause_3840_Line17_CapitalRecognizedGain(e);
      var l18 := Clause_3840_Line18_RecognizedGain(e);
      var l19 := Clause_3840_Line19_DeferredGainLoss(e);
      var l20 := Clause_3840_Line20_BasisReceived(e);
      var l8 := Clause_3840_SchA_Line8_CaSourcedDeferredGain(e);
      var l10Sum := SumSeq(e.allocatedCaGainPerReplacement);
      var newDef := Clause_3840_NewDeferredCaGain(e);
      var recNow := Clause_3840_RecognizedNow(e);
      var remDef := Clause_3840_RemainingDeferredCaGain(e);
      var mayAssess := Clause_18032_b_FtbMayEstimateAndAssess(e);
      ReturnSnapshot3840(
        true, ft, l9, l12, l14, l15, l17, l18, l19, l20,
        l8, l10Sum, e.apportionmentPctScaled,
        newDef, recNow, remDef, mayAssess
      )
  }

  // ---------------------------------------------------------------------------
  // Declarative ReturnObeys predicate & Runtime Checker
  // ---------------------------------------------------------------------------

  predicate Line19Obeys_3805E(s: InstallmentSaleFacts, p: Policy, r: ReturnSnapshot3805E) {
    var exp := Compute_3805E(s, p);
    if exp.ftb3805EFiled && s.isYearOfSale && p.gprRoundingRule == AtLeast4DecimalGpr then
      Clause_3805E_Line19_ValidAtLeast4Decimals(exp.line16GrossProfit, exp.line18ContractPrice, r.line19GprBps)
    else
      r.line19GprBps == exp.line19GprBps
  }

  predicate Line24Obeys_3805E(s: InstallmentSaleFacts, p: Policy, r: ReturnSnapshot3805E) {
    var exp := Compute_3805E(s, p);
    if exp.ftb3805EFiled && s.isYearOfSale && p.gprRoundingRule == AtLeast4DecimalGpr then
      Clause_3805E_InstallmentIncome_ValidAtLeast4Decimals(exp.line22TotalCurrentPayments, exp.line16GrossProfit, exp.line18ContractPrice, r.line24InstallmentIncome)
    else
      r.line24InstallmentIncome == exp.line24InstallmentIncome
  }

  predicate Line35Obeys_3805E(s: InstallmentSaleFacts, p: Policy, r: ReturnSnapshot3805E) {
    var exp := Compute_3805E(s, p);
    if exp.ftb3805EFiled && exp.partIIIRequired && s.isYearOfSale && p.gprRoundingRule == AtLeast4DecimalGpr then
      Clause_3805E_InstallmentIncome_ValidAtLeast4Decimals(exp.line34DeemedPayment, exp.line16GrossProfit, exp.line18ContractPrice, r.line35RelatedPartyIncome)
    else
      r.line35RelatedPartyIncome == exp.line35RelatedPartyIncome
  }

  predicate ReturnObeys_3805E(s: InstallmentSaleFacts, p: Policy, r: ReturnSnapshot3805E) {
    var exp := Compute_3805E(s, p);
    r.ftb3805EFiled == exp.ftb3805EFiled
    && r.line7 == exp.line7
    && r.line10CaAdjustedBasis == exp.line10CaAdjustedBasis
    && r.line13TotalBasis == exp.line13TotalBasis
    && r.line14PrelimGrossProfit == exp.line14PrelimGrossProfit
    && r.line15MainHomeExclusion == exp.line15MainHomeExclusion
    && r.line16GrossProfit == exp.line16GrossProfit
    && r.line17DebtExcess == exp.line17DebtExcess
    && r.line18ContractPrice == exp.line18ContractPrice
    && Line19Obeys_3805E(s, p, r)
    && r.line20YearOfSaleDebtExcess == exp.line20YearOfSaleDebtExcess
    && r.line22TotalCurrentPayments == exp.line22TotalCurrentPayments
    && Line24Obeys_3805E(s, p, r)
    && r.line25OrdinaryRecapture == exp.line25OrdinaryRecapture
    && r.line26CapitalOr1231Income == (if exp.ftb3805EFiled then Clause_3805E_Line26_CapitalOr1231Income(r.line24InstallmentIncome, r.line25OrdinaryRecapture) else 0)
    && r.partIIIRequired == exp.partIIIRequired
    && r.line32SmallerPrice == exp.line32SmallerPrice
    && r.line33TotalPaymentsThrough2025 == exp.line33TotalPaymentsThrough2025
    && r.line34DeemedPayment == exp.line34DeemedPayment
    && Line35Obeys_3805E(s, p, r)
    && r.line36RelatedPartyRecapture == exp.line36RelatedPartyRecapture
    && r.line37RelatedPartyCapitalIncome == (if exp.ftb3805EFiled && exp.partIIIRequired then Clause_3805E_Line37_RelatedPartyCapitalIncome(r.line35RelatedPartyIncome, r.line36RelatedPartyRecapture) else 0)
    && (exp.ftb3805EFiled ==>
          !s.line25IncludesSec179
          && (!exp.partIIIRequired || !s.line36IncludesSec179)
          && Clause_3805E_RecaptureCapValid(
               r.line24InstallmentIncome,
               r.line25OrdinaryRecapture,
               r.line35RelatedPartyIncome,
               r.line36RelatedPartyRecapture,
               p.recaptureCapRule
             ))
  }

  predicate ReturnObeys_3840(e: LikeKindExchangeFacts, r: ReturnSnapshot3840) {
    var exp := Compute_3840(e);
    r == exp
    && (exp.ftb3840Filed ==>
          Clause_3840_PersonalPropertyAllowed(e)
          && Clause_3840_ApportionmentValid(e)
          && (|e.allocatedCaGainPerReplacement| == 0 || exp.schALine10AllocatedSum == exp.schALine8CaSourcedDeferredGain))
  }

  predicate ReturnObeys_CA_RTC_18031(f: Facts, p: Policy, r: ReturnSnapshot) {
    ReturnObeys_3805E(f.sale, p, r.f3805E)
    && ReturnObeys_3840(f.exchange, r.f3840)
  }

  function Check_3805E(s: InstallmentSaleFacts, p: Policy, r: ReturnSnapshot3805E): seq<ClauseViolation>
    ensures |Check_3805E(s, p, r)| == 0 ==> ReturnObeys_3805E(s, p, r)
  {
    var exp := Compute_3805E(s, p);
    var expLine26 := if exp.ftb3805EFiled then Clause_3805E_Line26_CapitalOr1231Income(r.line24InstallmentIncome, r.line25OrdinaryRecapture) else 0;
    var expLine37 := if exp.ftb3805EFiled && exp.partIIIRequired then Clause_3805E_Line37_RelatedPartyCapitalIncome(r.line35RelatedPartyIncome, r.line36RelatedPartyRecapture) else 0;
    CheckCond(STATUTE_3805E, "ftb3805EFiled", "Filing flag must match eligibility", r.ftb3805EFiled == exp.ftb3805EFiled, if exp.ftb3805EFiled then 1 else 0, if r.ftb3805EFiled then 1 else 0)
    + CheckEq(STATUTE_3805E, "line7", "Line 7 must equal line 5 minus line 6", exp.line7, r.line7)
    + CheckEq(STATUTE_3805E, "line10", "Line 10 CA adjusted basis must equal line 8 minus line 9", exp.line10CaAdjustedBasis, r.line10CaAdjustedBasis)
    + CheckEq(STATUTE_3805E, "line13", "Line 13 must equal line 10 + line 11 + line 12", exp.line13TotalBasis, r.line13TotalBasis)
    + CheckEq(STATUTE_3805E, "line14", "Line 14 must equal line 5 minus line 13", exp.line14PrelimGrossProfit, r.line14PrelimGrossProfit)
    + CheckEq(STATUTE_3805E, "line15", "Line 15 main home exclusion mismatch", exp.line15MainHomeExclusion, r.line15MainHomeExclusion)
    + CheckEq(STATUTE_3805E, "line16", "Line 16 gross profit mismatch", exp.line16GrossProfit, r.line16GrossProfit)
    + CheckEq(STATUTE_3805E, "line17", "Line 17 debt excess mismatch", exp.line17DebtExcess, r.line17DebtExcess)
    + CheckEq(STATUTE_3805E, "line18", "Line 18 contract price mismatch", exp.line18ContractPrice, r.line18ContractPrice)
    + CheckCond(STATUTE_3805E, CaSourceIds.CORPUS_ca_3805e_face_2025__face_part_ii__b01 + "#line19", "Line 19 gross profit ratio outside valid >= 4-decimal rounding bounds", Line19Obeys_3805E(s, p, r), exp.line19GprBps, r.line19GprBps)
    + CheckEq(STATUTE_3805E, "line20", "Line 20 debt excess (year of sale only) mismatch", exp.line20YearOfSaleDebtExcess, r.line20YearOfSaleDebtExcess)
    + CheckEq(STATUTE_3805E, "line22", "Line 22 total current-year payments mismatch", exp.line22TotalCurrentPayments, r.line22TotalCurrentPayments)
    + CheckCond(STATUTE_3805E, CaSourceIds.CORPUS_ca_3805e_face_2025__face_part_ii__b02 + "#line24", "Line 24 installment sale income outside valid >= 4-decimal GPR bounds", Line24Obeys_3805E(s, p, r), exp.line24InstallmentIncome, r.line24InstallmentIncome)
    + CheckEq(STATUTE_3805E, "line25", "Line 25 ordinary recapture mismatch", exp.line25OrdinaryRecapture, r.line25OrdinaryRecapture)
    + CheckEq(STATUTE_3805E, "line26", "Line 26 capital/1231 income mismatch", expLine26, r.line26CapitalOr1231Income)
    + CheckCond(STATUTE_3805E, "partIIIRequired", "Part III applicability mismatch", r.partIIIRequired == exp.partIIIRequired, if exp.partIIIRequired then 1 else 0, if r.partIIIRequired then 1 else 0)
    + CheckEq(STATUTE_3805E, "line32", "Line 32 Min(line 30, line 31) mismatch", exp.line32SmallerPrice, r.line32SmallerPrice)
    + CheckEq(STATUTE_3805E, "line33", "Line 33 total payments through 2025 mismatch", exp.line33TotalPaymentsThrough2025, r.line33TotalPaymentsThrough2025)
    + CheckEq(STATUTE_3805E, "line34", "Line 34 deemed payment mismatch", exp.line34DeemedPayment, r.line34DeemedPayment)
    + CheckCond(STATUTE_3805E, CaSourceIds.CORPUS_ca_3805e_face_2025__face_part_iii__b02 + "#line35", "Line 35 related-party installment income outside valid >= 4-decimal GPR bounds", Line35Obeys_3805E(s, p, r), exp.line35RelatedPartyIncome, r.line35RelatedPartyIncome)
    + CheckEq(STATUTE_3805E, "line36", "Line 36 related-party ordinary recapture mismatch", exp.line36RelatedPartyRecapture, r.line36RelatedPartyRecapture)
    + CheckEq(STATUTE_3805E, "line37", "Line 37 related-party capital/1231 income mismatch", expLine37, r.line37RelatedPartyCapitalIncome)
    + (if exp.ftb3805EFiled then
         CheckCond(STATUTE_3805E, "line25-no-179", "Do not enter IRC § 179 ordinary income on line 25", !s.line25IncludesSec179, 0, 1)
         + CheckCond(STATUTE_3805E, "line36-no-179", "Do not enter IRC § 179 ordinary income on line 36", !exp.partIIIRequired || !s.line36IncludesSec179, 0, 1)
         + CheckCond(STATUTE_3805E, "line25-36-cap", "Recapture lines 25/36 exceed statutory cap",
             Clause_3805E_RecaptureCapValid(r.line24InstallmentIncome, r.line25OrdinaryRecapture, r.line35RelatedPartyIncome, r.line36RelatedPartyRecapture, p.recaptureCapRule),
             r.line24InstallmentIncome + r.line35RelatedPartyIncome,
             r.line25OrdinaryRecapture + r.line36RelatedPartyRecapture)
       else [])
  }

  function Check_3840(e: LikeKindExchangeFacts, r: ReturnSnapshot3840): seq<ClauseViolation>
    ensures |Check_3840(e, r)| == 0 ==> ReturnObeys_3840(e, r)
  {
    var exp := Compute_3840(e);
    CheckCond(STATUTE_3840, "ftb3840Filed", "FTB 3840 filing requirement mismatch", r.ftb3840Filed == exp.ftb3840Filed, if exp.ftb3840Filed then 1 else 0, if r.ftb3840Filed then 1 else 0)
    + CheckCond(STATUTE_3840, "ftb3840FilingType", "Question B filing type mismatch", r.ftb3840FilingType == exp.ftb3840FilingType, 0, 1)
    + CheckEq(STATUTE_3840, "line9", "Line 9 other property gain/loss mismatch", exp.line9OtherPropertyGainLoss, r.line9OtherPropertyGainLoss)
    + CheckEq(STATUTE_3840, "line12", "Line 12 total consideration received mismatch", exp.line12TotalReceived, r.line12TotalReceived)
    + CheckEq(STATUTE_3840, "line14", "Line 14 realized gain/loss mismatch", exp.line14RealizedGainLoss, r.line14RealizedGainLoss)
    + CheckEq(STATUTE_3840, "line15", "Line 15 boot/gain cap mismatch", exp.line15BootOrGainCap, r.line15BootOrGainCap)
    + CheckEq(STATUTE_3840, "line17", "Line 17 capital recognized gain mismatch", exp.line17CapitalRecognizedGain, r.line17CapitalRecognizedGain)
    + CheckEq(STATUTE_3840, "line18", "Line 18 recognized gain mismatch", exp.line18RecognizedGain, r.line18RecognizedGain)
    + CheckEq(STATUTE_3840, "line19", "Line 19 deferred gain/loss mismatch", exp.line19DeferredGainLoss, r.line19DeferredGainLoss)
    + CheckEq(STATUTE_3840, "line20", "Line 20 basis of replacement property mismatch", exp.line20BasisReceived, r.line20BasisReceived)
    + CheckEq(STATUTE_3840, "schA-line8", "Schedule A line 8 CA-sourced deferred gain mismatch", exp.schALine8CaSourcedDeferredGain, r.schALine8CaSourcedDeferredGain)
    + CheckEq(STATUTE_3840, "schA-line10", "Schedule A line 10 allocated CA gain sum mismatch", exp.schALine10AllocatedSum, r.schALine10AllocatedSum)
    + CheckEq(STATUTE_3840, "schA-line11", "Schedule A line 11 apportionment percentage mismatch", exp.schALine11ApportionmentPctScaled, r.schALine11ApportionmentPctScaled)
    + CheckEq(STATUTE_3840, "newDeferredCaGain", "New CA deferred gain mismatch", exp.newDeferredCaGain, r.newDeferredCaGain)
    + CheckEq(STATUTE_3840, "recognizedNow", "Recognized CA deferred gain mismatch", exp.recognizedNow, r.recognizedNow)
    + CheckEq(STATUTE_3840, "remainingDeferredCaGain", "Remaining CA deferred gain mismatch", exp.remainingDeferredCaGain, r.remainingDeferredCaGain)
    + CheckCond(STATUTE_3840, "ftbMayEstimateAndAssess", "R&TC § 18032(b) estimation authority flag mismatch", r.ftbMayEstimateAndAssess == exp.ftbMayEstimateAndAssess, if exp.ftbMayEstimateAndAssess then 1 else 0, if r.ftbMayEstimateAndAssess then 1 else 0)
    + (if exp.ftb3840Filed then
         CheckCond(STATUTE_3840, CaSourceIds.CORPUS_ca_3840_inst_2025__general_question_a_through_question_c__b03 + ";" + PERSONAL_PROP_1031_OVERRIDE.id, "Personal property § 1031 only for individuals before Jan 1, 2025", Clause_3840_PersonalPropertyAllowed(e), 0, 1)
         + CheckCond(STATUTE_3840, "schA-line11-bounds", "Apportionment percentage must be within [0, 100%]", Clause_3840_ApportionmentValid(e), APPORTION_SCALE, e.apportionmentPctScaled)
         + CheckCond(STATUTE_3840, "schA-line10-sum", "Allocated CA deferred gain must sum to Schedule A line 8",
             |e.allocatedCaGainPerReplacement| == 0 || exp.schALine10AllocatedSum == exp.schALine8CaSourcedDeferredGain,
             exp.schALine8CaSourcedDeferredGain,
             exp.schALine10AllocatedSum)
       else [])
  }

  function Check_3840_SchA_Property(
    prop: LikeKindPropertyGivenUp,
    reportedLine5: Dollars,
    reportedLine7: Dollars
  ): seq<ClauseViolation> {
    CheckEq(STATUTE_3840, CaSourceIds.CORPUS_ca_3840_face_2025__face_part_i_2__b01 + "#line5",
      "Schedule A Part I Line 5 amount realized (consideration - selling expenses) mismatch",
      Clause_3840_SchA_Line5_AmountRealized(prop), reportedLine5)
    + CheckEq(STATUTE_3840, CaSourceIds.CORPUS_ca_3840_face_2025__face_part_i_2__b01 + "#line7",
      "Schedule A Part I Line 7 CA realized gain/loss (Line 5 - CA adjusted basis) mismatch",
      Clause_3840_SchA_Line7_CaRealizedGainLoss(prop), reportedLine7)
  }

  function Check_CA_RTC_18031(f: Facts, p: Policy, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_CA_RTC_18031(f, p, r)| == 0 ==> ReturnObeys_CA_RTC_18031(f, p, r)
  {
    Check_3805E(f.sale, p, r.f3805E) + Check_3840(f.exchange, r.f3840)
  }

  function Check_CA_RTC_18031_Default(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_CA_RTC_18031_Default(f, r)| == 0 ==> ReturnObeys_CA_RTC_18031(f, DEFAULT_POLICY, r)
  {
    Check_CA_RTC_18031(f, DEFAULT_POLICY, r)
  }

  // ---------------------------------------------------------------------------
  // Machine-checked Z3 Theorems & Conflict Boundary Proofs
  // ---------------------------------------------------------------------------

  // 1. Soundness
  lemma Check_CA_RTC_18031_Sound(f: Facts, p: Policy, r: ReturnSnapshot)
    requires |Check_CA_RTC_18031(f, p, r)| == 0
    ensures ReturnObeys_CA_RTC_18031(f, p, r)
  {}

  // 2. Uniqueness (no loophole under fixed-precision GPR modes)
  lemma ReturnObeys_CA_RTC_18031_Unique(
    f: Facts,
    p: Policy,
    r1: ReturnSnapshot,
    r2: ReturnSnapshot
  )
    requires p.gprRoundingRule != AtLeast4DecimalGpr
    requires ReturnObeys_CA_RTC_18031(f, p, r1)
    requires ReturnObeys_CA_RTC_18031(f, p, r2)
    ensures r1 == r2
  {}

  // Helper Euclidean division lemmas for exact integer bounds without nonlinear Z3 timeouts
  lemma RoundRatioExactMultiple(k: int, d: int)
    requires d > 0
    ensures RoundRatio(k * d, d) == k
  {
    var num := 2 * (k * d) + d;
    var den := 2 * d;
    var q := num / den;
    assert num == k * den + d;
    assert q * den + num % den == num;
    assert 0 <= num % den < den;
    assert (q - k) * den == d - num % den;
    if q > k {
      assert q - k >= 1;
      assert (q - k - 1) * den >= 0;
      assert (q - k) * den == den + (q - k - 1) * den >= den;
      assert d - num % den < den;
      assert false;
    } else if q < k {
      assert k - q >= 1;
      assert (k - q - 1) * den >= 0;
      assert (k - q) * den == den + (k - q - 1) * den >= den;
      assert num % den - d < den;
      assert false;
    }
  }

  lemma FloorDivExactMultiple(k: int, d: int)
    requires d > 0
    ensures FloorDiv(k * d, d) == k
  {
    var num := k * d;
    var q := num / d;
    assert q * d + num % d == num;
    assert 0 <= num % d < d;
    assert (q - k) * d == -(num % d);
    if q > k {
      assert q - k >= 1;
      assert (q - k - 1) * d >= 0;
      assert (q - k) * d == d + (q - k - 1) * d >= d;
      assert false;
    } else if q < k {
      assert k - q >= 1;
      assert (k - q - 1) * d >= 0;
      assert (k - q) * d == d + (k - q - 1) * d >= d;
      assert false;
    }
  }

  lemma FloorDivMonotone(n1: int, n2: int, d: int)
    requires n1 <= n2 && d > 0
    ensures FloorDiv(n1, d) <= FloorDiv(n2, d)
  {
    var q1 := n1 / d;
    var q2 := n2 / d;
    assert q1 * d + n1 % d == n1;
    assert q2 * d + n2 % d == n2;
    assert 0 <= n1 % d < d && 0 <= n2 % d < d;
    if q1 > q2 {
      assert q1 - q2 >= 1;
      assert (q1 - q2 - 1) * d >= 0;
      assert (q1 - q2) * d == d + (q1 - q2 - 1) * d >= d;
      assert n1 - n2 == (q1 - q2) * d + (n1 % d - n2 % d) > 0;
      assert false;
    }
  }

  // 3. FTB 3805E Gross Profit Ratio bounds: 0 <= GPR <= 10000 (0.00%..100.00%)
  lemma Ftb3805E_GprBounds(s: InstallmentSaleFacts, p: Policy)
    requires s.isYearOfSale
    requires Clause_3805E_Line14_PrelimGrossProfit(s) > 0
    requires s.mortgagesAssumed <= s.sellingPrice
    requires !s.isMainHome || s.caMainHomeExcludedGain >= 0
    ensures Clause_3805E_Line18_ContractPrice(s) > 0
    ensures 0 <= Clause_3805E_Line19_GprBps(s, p) <= GPR_SCALE
  {
    var l14 := Clause_3805E_Line14_PrelimGrossProfit(s);
    var l16 := Clause_3805E_Line16_GrossProfit(s);
    var cp := Clause_3805E_Line18_ContractPrice(s);
    assert cp >= l14 > 0;
    assert 0 <= l16 <= l14 <= cp;
    assert 0 <= l16 * GPR_SCALE <= GPR_SCALE * cp;
    match p.gprRoundingRule {
      case AtLeast4DecimalGpr =>
        RoundRatioNonNeg(l16 * GPR_SCALE, cp);
        RoundRatioMonotone(l16 * GPR_SCALE, GPR_SCALE * cp, cp);
        RoundRatioExactMultiple(GPR_SCALE, cp);
      case RoundHalfUp4Dec =>
        RoundRatioNonNeg(l16 * GPR_SCALE, cp);
        RoundRatioMonotone(l16 * GPR_SCALE, GPR_SCALE * cp, cp);
        RoundRatioExactMultiple(GPR_SCALE, cp);
      case Truncate4Dec =>
        FloorDivMonotone(0, l16 * GPR_SCALE, cp);
        FloorDivExactMultiple(0, cp);
        FloorDivMonotone(l16 * GPR_SCALE, GPR_SCALE * cp, cp);
        FloorDivExactMultiple(GPR_SCALE, cp);
    }
  }

  // 4. FTB 3805E Installment income non-negativity & payment bound
  lemma Ftb3805E_IncomeNonNegAndBound(totalPayments: Dollars, gprBps: BasisPoints)
    requires totalPayments >= 0
    requires 0 <= gprBps <= GPR_SCALE
    ensures 0 <= Clause_3805E_Line24_InstallmentIncome(totalPayments, gprBps) <= totalPayments
  {
    assert 0 <= totalPayments * gprBps <= totalPayments * GPR_SCALE;
    RoundRatioNonNeg(totalPayments * gprBps, GPR_SCALE);
    RoundRatioMonotone(totalPayments * gprBps, totalPayments * GPR_SCALE, GPR_SCALE);
    assert RoundRatio(totalPayments * GPR_SCALE, GPR_SCALE) == totalPayments;
  }

  // 5. FTB 3805E Installment income monotonicity in payments received
  lemma Ftb3805E_IncomeMonotoneInPayments(
    pay1: Dollars,
    pay2: Dollars,
    gprBps: BasisPoints
  )
    requires pay1 <= pay2
    requires gprBps >= 0
    ensures Clause_3805E_Line24_InstallmentIncome(pay1, gprBps) <= Clause_3805E_Line24_InstallmentIncome(pay2, gprBps)
  {
    assert pay1 * gprBps <= pay2 * gprBps;
    RoundRatioMonotone(pay1 * gprBps, pay2 * gprBps, GPR_SCALE);
  }

  // 6. FTB 3805E Related-party line 29 exception suppresses Part III completely
  lemma Ftb3805E_RelatedPartyExceptionExcludesPartIII(s: InstallmentSaleFacts, p: Policy)
    requires Clause_3805E_Line29_AnyExceptionMet(s)
    ensures !Compute_3805E(s, p).partIIIRequired
    ensures Compute_3805E(s, p).line35RelatedPartyIncome == 0
  {}

  // 7. FTB 3805E § 453(i) immediate recapture reduces gross profit dollar-for-dollar
  lemma Ftb3805E_Sec453iRecaptureReducesGrossProfit(
    sLow: InstallmentSaleFacts,
    sHigh: InstallmentSaleFacts
  )
    requires sHigh == sLow.(recaptureSec453iFromSchD1 := sLow.recaptureSec453iFromSchD1 + (sHigh.recaptureSec453iFromSchD1 - sLow.recaptureSec453iFromSchD1))
    requires sHigh.recaptureSec453iFromSchD1 >= sLow.recaptureSec453iFromSchD1
    ensures Clause_3805E_Line14_PrelimGrossProfit(sLow) - Clause_3805E_Line14_PrelimGrossProfit(sHigh)
            == sHigh.recaptureSec453iFromSchD1 - sLow.recaptureSec453iFromSchD1
  {}

  // 8. FTB 3840 Part II gain conservation & replacement-basis built-in gain identity
  lemma Ftb3840_PartIIConservation(e: LikeKindExchangeFacts)
    ensures Clause_3840_Line18_RecognizedGain(e) + Clause_3840_Line19_DeferredGainLoss(e)
            == Clause_3840_Line14_RealizedGainLoss(e)
    ensures e.fmvLikeKindReceived - Clause_3840_Line20_BasisReceived(e)
            == Clause_3840_Line19_DeferredGainLoss(e)
  {}

  // 9. FTB 3840 Deferred-gain tracking conservation & non-negativity bounds
  lemma Ftb3840_DeferredGainTrackingConservation(e: LikeKindExchangeFacts)
    ensures Clause_3840_RecognizedNow(e) + Clause_3840_RemainingDeferredCaGain(e)
            == Pos(e.priorDeferredCaGain) + Clause_3840_NewDeferredCaGain(e)
    ensures 0 <= Clause_3840_RecognizedNow(e) <= Pos(e.priorDeferredCaGain) + Clause_3840_NewDeferredCaGain(e)
    ensures 0 <= Clause_3840_RemainingDeferredCaGain(e) <= Pos(e.priorDeferredCaGain) + Clause_3840_NewDeferredCaGain(e)
  {}

  // 10. FTB 3840 R&TC § 18032 non-resident clawback tracking requirement
  lemma Ftb3840_NonResidentStillMustFile(e: LikeKindExchangeFacts)
    requires !e.isCaResident
    requires Clause_18032_a_IsCaOutOfStateExchange(e)
    requires e.exchangeTaxYear < e.currentTaxYear
    requires e.priorDeferredCaGain > 0
    requires !e.hasFullTaxableDisposition
    requires !e.hasPartialTaxableDisposition
    requires !e.isAmended3840
    ensures Clause_3840_RequiredFilingType(e) == Annual3840
    ensures Compute_3840(e).ftb3840Filed
  {}

  // 11. FTB 3840 Personal-property § 1031 disallowed for all 2025+ exchanges
  lemma Ftb3840_PersonalPropertyPost2024Disallowed(e: LikeKindExchangeFacts)
    requires e.isPersonalProperty
    requires e.exchangeTaxYear >= 2025
    ensures !Clause_3840_PersonalPropertyAllowed(e)
  {}

  // 12. Conflict divergence witness & boundary proof for CA3805E-LINE25-36-CAP
  lemma Line25_36_CapPoliciesDiverge()
    ensures !Clause_3805E_RecaptureCapValid(10000, 12000, 20000, 5000, PerLineCap)
    ensures Clause_3805E_RecaptureCapValid(10000, 12000, 20000, 5000, CombinedCap)
  {}

  lemma Line25_36_CapPoliciesAgreeWithoutPartIII(line24: Dollars, line25: Dollars)
    ensures Clause_3805E_RecaptureCapValid(line24, line25, 0, 0, PerLineCap)
            == Clause_3805E_RecaptureCapValid(line24, line25, 0, 0, CombinedCap)
  {}

  // 13. Conflict divergence witness & boundary proof for CA3805E-GPR-ROUNDING
  lemma GprRoundingPoliciesDiverge()
    ensures Clause_3805E_ComputeGprWithRule(2, 3, RoundHalfUp4Dec) == 6667
    ensures Clause_3805E_ComputeGprWithRule(2, 3, Truncate4Dec) == 6666
  {}

  lemma GprRoundingPoliciesAgreeWhenExact(q: int, cp: Dollars)
    requires cp > 0
    ensures Clause_3805E_ComputeGprWithRule(q * cp, cp, RoundHalfUp4Dec)
            == Clause_3805E_ComputeGprWithRule(q * cp, cp, Truncate4Dec)
  {
    assert (q * cp) * GPR_SCALE == (q * GPR_SCALE) * cp;
    RoundRatioExactMultiple(q * GPR_SCALE, cp);
    FloorDivExactMultiple(q * GPR_SCALE, cp);
  }

  // 14. AtLeast4DecimalGpr accepts 4-decimal (9999), 5/6-decimal (10000), and exact (10000)
  //     on 1/3 ratio ($30,000 payment, $10,000 GP, $30,000 CP), while rejecting wrong values,
  //     and collapses to exact equality on terminating 4-decimal ratios (40%).
  lemma Ftb3805E_AtLeast4DecimalAccepts4_5_6_AndExact()
    ensures Clause_3805E_Line19_ValidAtLeast4Decimals(10000, 30000, 3333)
    ensures !Clause_3805E_Line19_ValidAtLeast4Decimals(10000, 30000, 3334)
    ensures Clause_3805E_InstallmentIncome_ValidAtLeast4Decimals(30000, 10000, 30000, 9999)
    ensures Clause_3805E_InstallmentIncome_ValidAtLeast4Decimals(30000, 10000, 30000, 10000)
    ensures !Clause_3805E_InstallmentIncome_ValidAtLeast4Decimals(30000, 10000, 30000, 9998)
    ensures !Clause_3805E_InstallmentIncome_ValidAtLeast4Decimals(30000, 10000, 30000, 12500)
    ensures Clause_3805E_InstallmentIncome_ValidAtLeast4Decimals(25000, 40000, 100000, 10000)
    ensures !Clause_3805E_InstallmentIncome_ValidAtLeast4Decimals(25000, 40000, 100000, 10001)
    ensures !Clause_3805E_InstallmentIncome_ValidAtLeast4Decimals(25000, 40000, 100000, 9999)
  {}

  // ---------------------------------------------------------------------------
  // Statutory Subdivision Coverage & Citation Traceability
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<TaxCore.ClauseCitation> {
    [
      ClauseCitation("Clause_3805E_EligibleForForm", [
        CaSourceIds.CA_RTC_s18031__text,
        CaSourceIds.CORPUS_ca_3805e_inst_2025__purpose__b01,
        CaSourceIds.CORPUS_ca_3805e_face_2025__face_part_i__b01,
        CaSourceIds.CORPUS_ca_3805e_inst_2025__line_24__b01
      ]),
      ClauseCitation("Clause_3805E_Line13_TotalBasis", [
        CaSourceIds.CORPUS_ca_3805e_face_2025__face_part_i__b01,
        CaSourceIds.CORPUS_ca_3805e_inst_2025__line_12__b01
      ]),
      ClauseCitation("Clause_3805E_Line19_GprBps", [CaSourceIds.CORPUS_ca_3805e_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_3805E_Line19_ValidAtLeast4Decimals", [
        CaSourceIds.CA_RTC_s18031__text,
        CaSourceIds.CORPUS_ca_3805e_face_2025__face_part_ii__b01
      ]),
      ClauseCitation("Clause_3805E_Line24_InstallmentIncome", [CaSourceIds.CORPUS_ca_3805e_face_2025__face_part_ii__b02]),
      ClauseCitation("Clause_3805E_InstallmentIncome_ValidAtLeast4Decimals", [
        CaSourceIds.CA_RTC_s18031__text,
        CaSourceIds.CORPUS_ca_3805e_face_2025__face_part_ii__b02
      ]),
      ClauseCitation("Clause_3805E_PartIII_Required", [
        CaSourceIds.CORPUS_ca_3805e_face_2025__face_header__b01,
        CaSourceIds.CORPUS_ca_3805e_face_2025__face_part_iii__b01
      ]),
      ClauseCitation("Clause_3805E_Line35_RelatedPartyIncome", [CaSourceIds.CORPUS_ca_3805e_face_2025__face_part_iii__b02]),
      ClauseCitation("Clause_3805E_RecaptureCapValid", [CaSourceIds.CORPUS_ca_3805e_inst_2025__line_25_and_line_36__b01]),
      ClauseCitation("Clause_18032_EffectiveExchangeYear", [CaSourceIds.CA_RTC_s18032__d]),
      ClauseCitation("Clause_3840_PersonalPropertyAllowed", [
        CaSourceIds.CA_RTC_s18031__text,
        CaSourceIds.CORPUS_ca_3840_inst_2025__general_question_a_through_question_c__b03
      ]),
      ClauseCitation("Clause_18032_a_IsCaOutOfStateExchange", [CaSourceIds.CA_RTC_s18032__a]),
      ClauseCitation("Clause_3840_Line19_DeferredGainLoss", [CaSourceIds.CORPUS_ca_3840_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_3840_SchA_Line5_AmountRealized", [CaSourceIds.CORPUS_ca_3840_face_2025__face_part_i_2__b01]),
      ClauseCitation("Clause_3840_SchA_Line7_CaRealizedGainLoss", [CaSourceIds.CORPUS_ca_3840_face_2025__face_part_i_2__b01]),
      ClauseCitation("Clause_3840_SchA_Line8_CaSourcedDeferredGain", [
        CaSourceIds.CORPUS_ca_3840_face_2025__face_part_i_2__b02,
        CaSourceIds.CORPUS_ca_3840_inst_2025__part_i_properties_given_up__b03
      ]),
      ClauseCitation("Clause_3840_RequiredFilingType", [
        CaSourceIds.CA_RTC_s18032__a,
        CaSourceIds.CORPUS_ca_3840_inst_2025__general_question_a_through_question_c__b01
      ]),
      ClauseCitation("Clause_18032_b_FtbMayEstimateAndAssess", [CaSourceIds.CA_RTC_s18032__b]),
      ClauseCitation("Clause_3840_ApportionmentValid", [CaSourceIds.CORPUS_ca_3840_face_2025__face_part_iii__b01])
    ]
  }

  function Coverage(): TaxCore.ModuleCoverage {
    ModuleCoverage(
      moduleName := "CA_RTC_18031_InstallmentLikeKind",
      coveredSections := [CaSourceIds.SEC_CA_RTC_s18031, CaSourceIds.SEC_CA_RTC_s18032],
      clauseCitations := ClauseCitations(),
      outOfScope := [
        OutOfScopeBlock(
          CaSourceIds.CA_RTC_s18032__c,
          "Exempts FTB § 18032 guidelines, standards, and forms from California Administrative Procedure Act rulemaking; procedural agency authority."
        )
      ]
    )
  }
}
