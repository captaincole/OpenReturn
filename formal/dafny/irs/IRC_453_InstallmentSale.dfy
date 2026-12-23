/*
 * Blind Pass-1 Dafny 4.11 Statute-Up Return Checker
 * Statute: IRC § 453 — Installment Sale Income (Form 6252, TY 2025)
 *
 * Blindly authored solely from:
 *   - formal/dafny/packets/IRC_453_InstallmentSale.md
 *   - formal/dafny/shared/TaxCore.dfy
 *   - formal/dafny/CONFLICTS.md
 *
 * Scope: Form 6252 Parts I & II (lines 5–26), eligibility gates under
 * § 453(b), § 453(d), § 453(g), and Form 6252 instructions, plus immediate
 * year-of-sale recapture under § 453(i). Part III (related-party second
 * dispositions, § 453(e)) and § 453A deferred-tax interest/pledge rules are
 * upstream deemed-payment inputs to lines 21/23 and are not recomputed here.
 */

include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"

module IRC_453_InstallmentSale {
  import opened TaxCore
  import IrsSourceIds

  // ---------------------------------------------------------------------------
  // Policy & Conflict Annotations (per CONFLICTS.md)
  // ---------------------------------------------------------------------------

  datatype GprRoundingMode =
    | AtLeast4DecimalGpr  // Form 6252 Line 19 ("rounded to at least 4 digits"): accepts any >= 4-decimal rounding (4, 5, 6+ decimals, or exact rational) within half-ULP of 4 decimal places
    | Rounded4DecimalGpr  // Strict 4-decimal rounding (0.0000..1.0000), then Line 24 = RoundRatio(Line22 * gprScaled, 10000)
    | ExactRationalGpr    // Literal § 453(c): exact ratio Line22 * grossProfit / contractPrice with no intermediate 4-decimal rounding

  /*
   * Narrow conflict zone: Form 6252 Part II instructions mandate rounding Line 19
   * to "at least 4 digits" ("rounded to at least 4 digits"), whereas literal
   * IRC § 453(c) defines installment income as the exact proportion
   * (grossProfit / contractPrice) of payments received.
   */
  const ACTIVE_GPR_ROUNDING_RULE: RuleChoice<GprRoundingMode> := RuleChoice(
    id := "6252-GPR-ROUNDING",
    chosen := AtLeast4DecimalGpr,
    rejected := Rounded4DecimalGpr,
    chosenSource := IrsSourceIds.CORPUS_irs_6252_form_2025__part_ii_installment_sale_income__b01 + "; " + IrsSourceIds.USC_s453__c,
    rejectedSource := IrsSourceIds.CORPUS_irs_6252_form_2025__part_ii_installment_sale_income__b01,
    reason := "form_mechanics: Form 6252 Line 19 instructs taxpayers to express the gross profit percentage rounded to 'at least 4 digits' (4, 5, 6+ decimal places and exact IRC § 453(c) ratio are all valid). AtLeast4DecimalGpr accepts any Line 19 / Line 24 consistent with rounding to >= 4 decimal places (collapsing to exact equality when (grossProfit * 10000) % contractPrice == 0), avoiding false positives on higher-precision returns while catching wrong values."
  )

  /*
   * Scoped regulatory override: § 453(d)(2) allows election out on or before the
   * due date including extensions "Except as otherwise provided by regulations."
   * Form 6252 instructions add a 6-month § 301.9100-2 amended-return window for
   * taxpayers who timely filed without making the election. Modeled upstream via
   * Facts.electedOut; documented here as a delegated/partial override.
   */
  const ELECTION_OUT_AMENDED_WINDOW_OVERRIDE: RuleOverride := RuleOverride(
    id := "6252-ELECTION-OUT-6MO",
    baseSource := IrsSourceIds.USC_s453__d,
    overrideSource := IrsSourceIds.CORPUS_irs_6252_form_2025__purpose_of_form__b02,
    whenDesc := "Original return was filed on time without electing out, and an amended return marked 'Filed pursuant to section 301.9100-2' is filed within 6 months of the original due date (excluding extensions).",
    reason := "partial_override: Authorized by § 453(d)(2) ('Except as otherwise provided by regulations'). Captured upstream in Facts.electedOut."
  )

  function ConflictRecords(): seq<RuleConflictRecord> {
    [
      RuleConflictRecord(
        id := ACTIVE_GPR_ROUNDING_RULE.id,
        moduleName := "IRC_453_InstallmentSale",
        kind := "form_mechanics",
        chosenLabel := "AtLeast4DecimalGpr (accepts 4, 5, 6+ decimals & exact § 453(c) rational)",
        rejectedLabel := "Rounded4DecimalGpr (strict 4-decimal equality only)",
        chosenSource := ACTIVE_GPR_ROUNDING_RULE.chosenSource,
        rejectedSource := ACTIVE_GPR_ROUNDING_RULE.rejectedSource,
        whenScope := "Non-terminating grossProfit / contractPrice ratios (where (grossProfit * 10000) % contractPrice != 0)",
        reason := ACTIVE_GPR_ROUNDING_RULE.reason
      ),
      RuleConflictRecord(
        id := ELECTION_OUT_AMENDED_WINDOW_OVERRIDE.id,
        moduleName := "IRC_453_InstallmentSale",
        kind := "partial_override",
        chosenLabel := "6-month § 301.9100-2 amended-return election window",
        rejectedLabel := "Strict original due date (incl. extensions) only",
        chosenSource := ELECTION_OUT_AMENDED_WINDOW_OVERRIDE.overrideSource,
        rejectedSource := ELECTION_OUT_AMENDED_WINDOW_OVERRIDE.baseSource,
        whenScope := ELECTION_OUT_AMENDED_WINDOW_OVERRIDE.whenDesc,
        reason := ELECTION_OUT_AMENDED_WINDOW_OVERRIDE.reason
      )
    ]
  }

  datatype Policy = Policy(
    gprRoundingMode: GprRoundingMode
  )

  const DEFAULT_POLICY: Policy := Policy(
    gprRoundingMode := ACTIVE_GPR_ROUNDING_RULE.chosen
  )

  // ---------------------------------------------------------------------------
  // Typed Input Facts & Completed Return Snapshot
  // ---------------------------------------------------------------------------

  datatype Facts = Facts(
    // Eligibility facts (§ 453(b), § 453(d), § 453(g), Form 6252 general instructions)
    hasPaymentAfterSaleYear: bool,               // usc-26-2025::sec::s453::b
    isDealerDisposition: bool,                   // usc-26-2025::sec::s453::b (post-§ 453(l) screening)
    isInventoryOfPersonalProperty: bool,         // usc-26-2025::sec::s453::b
    isMarketableSecurities: bool,                // irs-6252-form-2025::sec::purpose-of-form::b02
    isDepreciableRelatedPartySale: bool,         // irs-6252-form-2025::sec::sale-of-depreciable-property-to::b01
    relatedPartyNoTaxAvoidanceEstablished: bool, // irs-6252-form-2025::sec::sale-of-depreciable-property-to::b01
    electedOut: bool,                            // usc-26-2025::sec::s453::d
    isYearOfSale: bool,                          // irs-6252-form-2025::sec::face-part-ii::b01 (line 20) & § 453(i)
    isMainHome: bool,                            // irs-6252-form-2025::sec::line-15::b01

    // Form 6252 Part I inputs (lines 5, 6, 8, 9, 11, 12, 15)
    sellingPrice: Dollars,                       // Line 5 (excl. stated/unstated interest & OID)
    mortgagesAssumed: Dollars,                   // Line 6 (existing debts buyer assumed/took subject to)
    costOrOtherBasis: Dollars,                   // Line 8
    depreciationAllowed: Dollars,                // Line 9
    sellingExpenses: Dollars,                    // Line 11
    recapture1245_1250: Dollars,                 // Line 12 (Form 4797 Part III line 31; § 453(i))
    mainHomeExcludedGain: Dollars,               // Line 15 (§ 121 exclusion if main home)

    // Form 6252 Part II inputs (lines 21, 23, 25 recapture pool)
    currentYearPaymentsReceived: Dollars,        // Line 21 (excl. interest; incl. demand/tradable notes & pledge rule)
    priorYearPaymentsReceived: Dollars,          // Line 23 (incl. prior-year line 20 & deemed payments)
    recapture1252_1254_1255Remaining: Dollars    // Line 25 pool (§§ 1252/1254/1255 or pre-June 7, 1984 §§ 1245/1250)
  )

  predicate ValidFacts(f: Facts) {
    f.sellingPrice >= 0 &&
    f.mortgagesAssumed >= 0 &&
    f.mortgagesAssumed <= f.sellingPrice &&
    f.costOrOtherBasis >= 0 &&
    f.depreciationAllowed >= 0 &&
    f.depreciationAllowed <= f.costOrOtherBasis &&
    f.sellingExpenses >= 0 &&
    f.recapture1245_1250 >= 0 &&
    f.mainHomeExcludedGain >= 0 &&
    f.currentYearPaymentsReceived >= 0 &&
    f.priorYearPaymentsReceived >= 0 &&
    f.recapture1252_1254_1255Remaining >= 0
  }

  datatype ReturnSnapshot = ReturnSnapshot(
    eligibleForForm6252: bool,
    line5SellingPrice: Dollars,
    line6MortgagesAssumed: Dollars,
    line7NetSellingPrice: Dollars,
    line8CostOrOtherBasis: Dollars,
    line9DepreciationAllowed: Dollars,
    line10AdjustedBasis: Dollars,
    line11SellingExpenses: Dollars,
    line12Recapture1245_1250: Dollars,
    line13TotalBasisAndRecapture: Dollars,
    line14GainBeforeExclusion: Dollars,
    line15MainHomeExclusion: Dollars,
    line16GrossProfit: Dollars,
    line17ExcessMortgage: Dollars,
    line18ContractPrice: Dollars,
    line19GrossProfitPctScaled: BasisPoints,
    line20CurrentYearMortgageExcess: Dollars,
    line21CurrentYearPayments: Dollars,
    line22TotalPaymentsReceived: Dollars,
    line23PriorYearPayments: Dollars,
    line24InstallmentSaleIncome: Dollars,
    line25OrdinaryRecapture: Dollars,
    line26CapitalOr1231Gain: Dollars,
    immediateRecapture453i: Dollars
  )

  // ---------------------------------------------------------------------------
  // Clause-Atomic Statutory Eligibility Rules
  // ---------------------------------------------------------------------------

  // usc-26-2025::sec::s453::b — (b)(1) at least 1 payment after close of sale year
  predicate Clause_453_b1_HasDeferredPayment(f: Facts) {
    f.hasPaymentAfterSaleYear
  }

  // usc-26-2025::sec::s453::b — (b)(2)(A) dealer dispositions excluded
  predicate Clause_453_b2A_NotDealerDisposition(f: Facts) {
    !f.isDealerDisposition
  }

  // usc-26-2025::sec::s453::b — (b)(2)(B) personal property inventory excluded
  predicate Clause_453_b2B_NotInventory(f: Facts) {
    !f.isInventoryOfPersonalProperty
  }

  // irs-6252-form-2025::sec::purpose-of-form::b02 — traded stock/securities excluded
  predicate Clause_6252_NotMarketableSecurities(f: Facts) {
    !f.isMarketableSecurities
  }

  // irs-6252-form-2025::sec::sale-of-depreciable-property-to::b01 — § 453(g) related-party depreciable property bar
  predicate Clause_6252_DepreciableRelatedPartyAllowed(f: Facts) {
    !f.isDepreciableRelatedPartySale || f.relatedPartyNoTaxAvoidanceEstablished
  }

  // usc-26-2025::sec::s453::d — (d)(1) taxpayer did not elect out
  predicate Clause_453_d1_NotElectedOut(f: Facts) {
    !f.electedOut
  }

  // irs-6252-form-2025::sec::line-14::b01 & irs-6252-form-2025::sec::line-24::b01 — positive gain required
  predicate Clause_6252_Line14_HasPositiveGain(f: Facts) {
    Clause_6252_Line14_GainBeforeExclusion(f) > 0
  }

  // Statutory installment sale status under § 453(a)/(b)/(d)/(g) (even when § 453(i) recapture absorbs all gain on Line 14)
  predicate Clause_453_IsInstallmentSale(f: Facts) {
    Clause_453_b1_HasDeferredPayment(f) &&
    Clause_453_b2A_NotDealerDisposition(f) &&
    Clause_453_b2B_NotInventory(f) &&
    Clause_6252_NotMarketableSecurities(f) &&
    Clause_6252_DepreciableRelatedPartyAllowed(f) &&
    Clause_453_d1_NotElectedOut(f)
  }

  // Combined eligibility gate for deferred installment gain on Form 6252 under § 453(a)
  predicate Clause_453_EligibleForForm6252(f: Facts) {
    Clause_453_IsInstallmentSale(f) &&
    Clause_6252_Line14_HasPositiveGain(f)
  }

  // ---------------------------------------------------------------------------
  // Clause-Atomic Form 6252 Part I — Gross Profit & Contract Price (lines 5–18)
  // ---------------------------------------------------------------------------

  // irs-6252-form-2025::sec::face-part-i::b01 & irs-6252-form-2025::sec::line-5::b01
  function Clause_6252_Line5_SellingPrice(f: Facts): Dollars {
    Pos(f.sellingPrice)
  }

  // irs-6252-form-2025::sec::face-part-i::b01 & irs-6252-form-2025::sec::line-6::b01
  function Clause_6252_Line6_MortgagesAssumed(f: Facts): Dollars {
    Pos(f.mortgagesAssumed)
  }

  // irs-6252-form-2025::sec::face-part-i::b01 — Line 7: subtract line 6 from line 5
  function Clause_6252_Line7_NetSellingPrice(f: Facts): Dollars {
    Pos(Clause_6252_Line5_SellingPrice(f) - Clause_6252_Line6_MortgagesAssumed(f))
  }

  // irs-6252-form-2025::sec::face-part-i::b01 & irs-6252-form-2025::sec::line-8::b01
  function Clause_6252_Line8_CostOrOtherBasis(f: Facts): Dollars {
    Pos(f.costOrOtherBasis)
  }

  // irs-6252-form-2025::sec::face-part-i::b01 & irs-6252-form-2025::sec::line-9::b01
  function Clause_6252_Line9_DepreciationAllowed(f: Facts): Dollars {
    Pos(f.depreciationAllowed)
  }

  // irs-6252-form-2025::sec::face-part-i::b01 — Line 10: subtract line 9 from line 8
  function Clause_6252_Line10_AdjustedBasis(f: Facts): Dollars {
    Pos(Clause_6252_Line8_CostOrOtherBasis(f) - Clause_6252_Line9_DepreciationAllowed(f))
  }

  // irs-6252-form-2025::sec::face-part-i::b01 & irs-6252-form-2025::sec::line-11::b01
  function Clause_6252_Line11_SellingExpenses(f: Facts): Dollars {
    Pos(f.sellingExpenses)
  }

  // usc-26-2025::sec::s453::i & irs-6252-form-2025::sec::line-12::b01
  function Clause_6252_Line12_Recapture1245_1250(f: Facts): Dollars {
    Pos(f.recapture1245_1250)
  }

  // usc-26-2025::sec::s453::i — § 453(i)(1)(A): recapture income recognized in full in year of disposition
  function Clause_453_i_ImmediateRecapture(f: Facts): Dollars {
    if f.isYearOfSale then Clause_6252_Line12_Recapture1245_1250(f) else 0
  }

  // irs-6252-form-2025::sec::face-part-i::b01 — Line 13: add lines 10, 11, and 12
  function Clause_6252_Line13_TotalDeductions(f: Facts): Dollars {
    Clause_6252_Line10_AdjustedBasis(f) +
    Clause_6252_Line11_SellingExpenses(f) +
    Clause_6252_Line12_Recapture1245_1250(f)
  }

  // irs-6252-form-2025::sec::face-part-i::b01 — Line 14: subtract line 13 from line 5 (signed)
  function Clause_6252_Line14_GainBeforeExclusion(f: Facts): Dollars {
    Clause_6252_Line5_SellingPrice(f) - Clause_6252_Line13_TotalDeductions(f)
  }

  // irs-6252-form-2025::sec::face-part-i::b01 & irs-6252-form-2025::sec::line-15::b01
  function Clause_6252_Line15_MainHomeExclusion(f: Facts): Dollars {
    if f.isMainHome then
      Min(Pos(Clause_6252_Line14_GainBeforeExclusion(f)), Pos(f.mainHomeExcludedGain))
    else
      0
  }

  // irs-6252-form-2025::sec::face-part-i::b01 — Line 16: Gross profit = Pos(line14 - line15)
  // Equals Pos(line5 - line13) whenever line15 == 0.
  function Clause_6252_Line16_GrossProfit(f: Facts): Dollars {
    Pos(Clause_6252_Line14_GainBeforeExclusion(f) - Clause_6252_Line15_MainHomeExclusion(f))
  }

  // irs-6252-form-2025::sec::face-part-i::b01 — Line 17: subtract line 13 from line 6; floor at 0
  function Clause_6252_Line17_ExcessMortgage(f: Facts): Dollars {
    Pos(Clause_6252_Line6_MortgagesAssumed(f) - Clause_6252_Line13_TotalDeductions(f))
  }

  // irs-6252-form-2025::sec::face-part-i::b01 — Line 18: Contract price = line 7 + line 17
  function Clause_6252_Line18_ContractPrice(f: Facts): Dollars {
    Clause_6252_Line7_NetSellingPrice(f) + Clause_6252_Line17_ExcessMortgage(f)
  }

  // ---------------------------------------------------------------------------
  // Clause-Atomic Form 6252 Part II — Installment Sale Income (lines 19–26)
  // ---------------------------------------------------------------------------

  // Helper: 4-decimal scaled gross profit percentage (10000 = 1.0000 = 100%)
  function GprScaled4Decimal(grossProfit: Dollars, contractPrice: Dollars): BasisPoints {
    if grossProfit <= 0 || contractPrice <= 0 then
      0
    else
      Min(10000, RoundRatio(grossProfit * 10000, contractPrice))
  }

  // irs-6252-form-2025::sec::face-part-ii::b01 & irs-6252-form-2025::sec::part-ii-installment-sale-income::b01
  function Clause_6252_Line19_GrossProfitPctScaled(f: Facts): BasisPoints {
    GprScaled4Decimal(Clause_6252_Line16_GrossProfit(f), Clause_6252_Line18_ContractPrice(f))
  }

  // Exact rational half-ULP check for Line 19 when rounded to at least 4 decimal places:
  // |reported / 10000 - min(gp, cp) / cp| <= 1 / 20000 (accepts both half-up and half-even ties;
  // collapses to exact equality when (min(gp, cp) * 10000) % cp == 0).
  predicate Clause_6252_Line19_ValidAtLeast4Decimals(
    grossProfit: Dollars,
    contractPrice: Dollars,
    reportedGprScaled: BasisPoints
  ) {
    if grossProfit <= 0 || contractPrice <= 0 then
      reportedGprScaled == 0
    else
      var num := Min(grossProfit, contractPrice);
      0 <= reportedGprScaled <= 10000 &&
      20000 * num - contractPrice <= 2 * contractPrice * reportedGprScaled &&
      2 * contractPrice * reportedGprScaled <= 20000 * num + contractPrice
  }

  // Exact integer lower bound on Line 24 consistent with ANY k >= 4 decimal GPR rounding
  // (4, 5, 6+ decimal places or exact rational § 453(c)).
  function Clause_6252_Line24_MinAtLeast4Decimals(
    payments: Dollars,
    grossProfit: Dollars,
    contractPrice: Dollars
  ): Dollars {
    if payments <= 0 || grossProfit <= 0 || contractPrice <= 0 then 0
    else
      var num := Min(grossProfit, contractPrice);
      var gprFloor := FloorDiv(num * 10000, contractPrice);
      var fromFloor := Pos(RoundRatio(payments * gprFloor, 10000));
      var fromHalfUlp := Pos(RoundRatio(20000 * payments * num - payments * contractPrice, 20000 * contractPrice));
      Max(fromFloor, fromHalfUlp)
  }

  // Exact integer upper bound on Line 24 consistent with ANY k >= 4 decimal GPR rounding.
  function Clause_6252_Line24_MaxAtLeast4Decimals(
    payments: Dollars,
    grossProfit: Dollars,
    contractPrice: Dollars
  ): Dollars {
    if payments <= 0 || grossProfit <= 0 || contractPrice <= 0 then 0
    else
      var num := Min(grossProfit, contractPrice);
      var gprCeil := Min(10000, CeilDiv(num * 10000, contractPrice));
      var fromCeil := Pos(RoundRatio(payments * gprCeil, 10000));
      var fromHalfUlp := Min(payments, Pos(RoundRatio(20000 * payments * num + payments * contractPrice, 20000 * contractPrice)));
      Min(fromCeil, fromHalfUlp)
  }

  // Line 24 acceptance predicate for AtLeast4DecimalGpr: accepts any whole-dollar
  // Line 24 consistent with rounding Line 19 to at least 4 decimal places (including
  // 4-decimal, 5-decimal, 6-decimal, and exact rational § 453(c)).
  predicate Clause_6252_Line24_ValidAtLeast4Decimals(
    payments: Dollars,
    grossProfit: Dollars,
    contractPrice: Dollars,
    reportedLine24: Dollars
  ) {
    Clause_6252_Line24_MinAtLeast4Decimals(payments, grossProfit, contractPrice)
      <= reportedLine24
      <= Clause_6252_Line24_MaxAtLeast4Decimals(payments, grossProfit, contractPrice)
  }

  // irs-6252-form-2025::sec::face-part-ii::b01 — Line 20: line 17 in year of sale, else 0
  function Clause_6252_Line20_CurrentYearMortgageExcess(f: Facts): Dollars {
    if f.isYearOfSale then Clause_6252_Line17_ExcessMortgage(f) else 0
  }

  // irs-6252-form-2025::sec::face-part-ii::b01 & irs-6252-form-2025::sec::line-21::b01
  function Clause_6252_Line21_CurrentYearPayments(f: Facts): Dollars {
    Pos(f.currentYearPaymentsReceived)
  }

  // irs-6252-form-2025::sec::face-part-ii::b01 — Line 22: add lines 20 and 21
  function Clause_6252_Line22_TotalPayments(f: Facts): Dollars {
    Clause_6252_Line20_CurrentYearMortgageExcess(f) + Clause_6252_Line21_CurrentYearPayments(f)
  }

  // irs-6252-form-2025::sec::face-part-ii::b01 & irs-6252-form-2025::sec::line-23::b01
  function Clause_6252_Line23_PriorYearPayments(f: Facts): Dollars {
    Pos(f.priorYearPaymentsReceived)
  }

  // Mode-dispatched Line 24 helper (used by both Line 24 clause and conflict-zone lemmas)
  function InstallmentIncomeFor(
    payments: Dollars,
    grossProfit: Dollars,
    contractPrice: Dollars,
    mode: GprRoundingMode
  ): Dollars {
    if payments <= 0 || grossProfit <= 0 || contractPrice <= 0 then
      0
    else
      match mode
        case AtLeast4DecimalGpr =>
          Pos(RoundRatio(payments * Min(grossProfit, contractPrice), contractPrice))
        case Rounded4DecimalGpr =>
          Pos(RoundRatio(payments * GprScaled4Decimal(grossProfit, contractPrice), 10000))
        case ExactRationalGpr =>
          Pos(RoundRatio(payments * Min(grossProfit, contractPrice), contractPrice))
  }

  // usc-26-2025::sec::s453::c, irs-6252-form-2025::sec::face-part-ii::b01 & irs-6252-form-2025::sec::line-24::b01
  function Clause_6252_Line24_InstallmentIncome(f: Facts, p: Policy): Dollars {
    InstallmentIncomeFor(
      Clause_6252_Line22_TotalPayments(f),
      Clause_6252_Line16_GrossProfit(f),
      Clause_6252_Line18_ContractPrice(f),
      p.gprRoundingMode
    )
  }

  // irs-6252-form-2025::sec::face-part-ii::b01 & irs-6252-form-2025::sec::line-25::b01
  // Capped at line 24; any excess carries forward to future years.
  function Clause_6252_Line25_OrdinaryRecapture(f: Facts, p: Policy): Dollars {
    Min(Clause_6252_Line24_InstallmentIncome(f, p), Pos(f.recapture1252_1254_1255Remaining))
  }

  // irs-6252-form-2025::sec::face-part-ii::b01 & irs-6252-form-2025::sec::line-26::b01
  function Clause_6252_Line26_CapitalOr1231Gain(f: Facts, p: Policy): Dollars {
    Pos(Clause_6252_Line24_InstallmentIncome(f, p) - Clause_6252_Line25_OrdinaryRecapture(f, p))
  }

  // ---------------------------------------------------------------------------
  // Expected Form Outputs (gated on eligibility per line-14::b01 / purpose-of-form::b02)
  // ---------------------------------------------------------------------------

  function Expected_Line15(f: Facts): Dollars {
    if Clause_453_EligibleForForm6252(f) then Clause_6252_Line15_MainHomeExclusion(f) else 0
  }

  function Expected_Line16(f: Facts): Dollars {
    if Clause_453_EligibleForForm6252(f) then Clause_6252_Line16_GrossProfit(f) else 0
  }

  function Expected_Line17(f: Facts): Dollars {
    if Clause_453_EligibleForForm6252(f) then Clause_6252_Line17_ExcessMortgage(f) else 0
  }

  function Expected_Line18(f: Facts): Dollars {
    if Clause_453_EligibleForForm6252(f) then Clause_6252_Line18_ContractPrice(f) else 0
  }

  function Expected_Line19(f: Facts): BasisPoints {
    if Clause_453_EligibleForForm6252(f) then Clause_6252_Line19_GrossProfitPctScaled(f) else 0
  }

  function Expected_Line20(f: Facts): Dollars {
    if Clause_453_EligibleForForm6252(f) then Clause_6252_Line20_CurrentYearMortgageExcess(f) else 0
  }

  function Expected_Line21(f: Facts): Dollars {
    if Clause_453_EligibleForForm6252(f) then Clause_6252_Line21_CurrentYearPayments(f) else 0
  }

  function Expected_Line22(f: Facts): Dollars {
    if Clause_453_EligibleForForm6252(f) then Clause_6252_Line22_TotalPayments(f) else 0
  }

  function Expected_Line23(f: Facts): Dollars {
    if Clause_453_EligibleForForm6252(f) then Clause_6252_Line23_PriorYearPayments(f) else 0
  }

  function Expected_Line24(f: Facts, p: Policy): Dollars {
    if Clause_453_EligibleForForm6252(f) then Clause_6252_Line24_InstallmentIncome(f, p) else 0
  }

  function Expected_Line25(f: Facts, p: Policy): Dollars {
    if Clause_453_EligibleForForm6252(f) then Clause_6252_Line25_OrdinaryRecapture(f, p) else 0
  }

  function Expected_Line26(f: Facts, p: Policy): Dollars {
    if Clause_453_EligibleForForm6252(f) then Clause_6252_Line26_CapitalOr1231Gain(f, p) else 0
  }

  function Expected_ImmediateRecapture453i(f: Facts): Dollars {
    if Clause_453_IsInstallmentSale(f) then Clause_453_i_ImmediateRecapture(f) else 0
  }

  // ---------------------------------------------------------------------------
  // Declarative Compliance Predicate
  // ---------------------------------------------------------------------------

  predicate Line19Obeys(f: Facts, r: ReturnSnapshot, p: Policy) {
    if !Clause_453_EligibleForForm6252(f) then
      r.line19GrossProfitPctScaled == 0
    else
      match p.gprRoundingMode
        case AtLeast4DecimalGpr =>
          Clause_6252_Line19_ValidAtLeast4Decimals(
            Clause_6252_Line16_GrossProfit(f),
            Clause_6252_Line18_ContractPrice(f),
            r.line19GrossProfitPctScaled
          )
        case Rounded4DecimalGpr =>
          r.line19GrossProfitPctScaled == Expected_Line19(f)
        case ExactRationalGpr =>
          r.line19GrossProfitPctScaled == Expected_Line19(f)
  }

  predicate Line24Obeys(f: Facts, r: ReturnSnapshot, p: Policy) {
    if !Clause_453_EligibleForForm6252(f) then
      r.line24InstallmentSaleIncome == 0
    else
      match p.gprRoundingMode
        case AtLeast4DecimalGpr =>
          Clause_6252_Line24_ValidAtLeast4Decimals(
            Clause_6252_Line22_TotalPayments(f),
            Clause_6252_Line16_GrossProfit(f),
            Clause_6252_Line18_ContractPrice(f),
            r.line24InstallmentSaleIncome
          )
        case Rounded4DecimalGpr =>
          r.line24InstallmentSaleIncome == Expected_Line24(f, p)
        case ExactRationalGpr =>
          r.line24InstallmentSaleIncome == Expected_Line24(f, p)
  }

  predicate Line25Obeys(f: Facts, r: ReturnSnapshot, p: Policy) {
    if !Clause_453_EligibleForForm6252(f) then
      r.line25OrdinaryRecapture == 0
    else
      match p.gprRoundingMode
        case AtLeast4DecimalGpr =>
          r.line25OrdinaryRecapture == Min(r.line24InstallmentSaleIncome, Pos(f.recapture1252_1254_1255Remaining))
        case Rounded4DecimalGpr =>
          r.line25OrdinaryRecapture == Expected_Line25(f, p)
        case ExactRationalGpr =>
          r.line25OrdinaryRecapture == Expected_Line25(f, p)
  }

  predicate Line26Obeys(f: Facts, r: ReturnSnapshot, p: Policy) {
    if !Clause_453_EligibleForForm6252(f) then
      r.line26CapitalOr1231Gain == 0
    else
      match p.gprRoundingMode
        case AtLeast4DecimalGpr =>
          r.line26CapitalOr1231Gain == Pos(r.line24InstallmentSaleIncome - r.line25OrdinaryRecapture)
        case Rounded4DecimalGpr =>
          r.line26CapitalOr1231Gain == Expected_Line26(f, p)
        case ExactRationalGpr =>
          r.line26CapitalOr1231Gain == Expected_Line26(f, p)
  }

  predicate ReturnObeys_IRC_453(f: Facts, r: ReturnSnapshot, p: Policy := DEFAULT_POLICY) {
    r.eligibleForForm6252 == Clause_453_EligibleForForm6252(f) &&
    r.line5SellingPrice == Clause_6252_Line5_SellingPrice(f) &&
    r.line6MortgagesAssumed == Clause_6252_Line6_MortgagesAssumed(f) &&
    r.line7NetSellingPrice == Clause_6252_Line7_NetSellingPrice(f) &&
    r.line8CostOrOtherBasis == Clause_6252_Line8_CostOrOtherBasis(f) &&
    r.line9DepreciationAllowed == Clause_6252_Line9_DepreciationAllowed(f) &&
    r.line10AdjustedBasis == Clause_6252_Line10_AdjustedBasis(f) &&
    r.line11SellingExpenses == Clause_6252_Line11_SellingExpenses(f) &&
    r.line12Recapture1245_1250 == Clause_6252_Line12_Recapture1245_1250(f) &&
    r.line13TotalBasisAndRecapture == Clause_6252_Line13_TotalDeductions(f) &&
    r.line14GainBeforeExclusion == Clause_6252_Line14_GainBeforeExclusion(f) &&
    r.line15MainHomeExclusion == Expected_Line15(f) &&
    r.line16GrossProfit == Expected_Line16(f) &&
    r.line17ExcessMortgage == Expected_Line17(f) &&
    r.line18ContractPrice == Expected_Line18(f) &&
    Line19Obeys(f, r, p) &&
    r.line20CurrentYearMortgageExcess == Expected_Line20(f) &&
    r.line21CurrentYearPayments == Expected_Line21(f) &&
    r.line22TotalPaymentsReceived == Expected_Line22(f) &&
    r.line23PriorYearPayments == Expected_Line23(f) &&
    Line24Obeys(f, r, p) &&
    Line25Obeys(f, r, p) &&
    Line26Obeys(f, r, p) &&
    r.immediateRecapture453i == Expected_ImmediateRecapture453i(f)
  }

  // ---------------------------------------------------------------------------
  // Runtime Checker with Proven Soundness
  // ---------------------------------------------------------------------------

  function CheckField(
    clause: string,
    reason: string,
    expected: Dollars,
    actual: Dollars
  ): seq<ClauseViolation> {
    if expected == actual then []
    else [ClauseViolation("IRC § 453", clause, reason, expected, actual)]
  }

  function CheckBoolField(
    clause: string,
    reason: string,
    expected: bool,
    actual: bool
  ): seq<ClauseViolation> {
    if expected == actual then []
    else [ClauseViolation("IRC § 453", clause, reason, if expected then 1 else 0, if actual then 1 else 0)]
  }

  function Check_IRC_453(f: Facts, r: ReturnSnapshot, p: Policy := DEFAULT_POLICY): seq<ClauseViolation>
    ensures |Check_IRC_453(f, r, p)| == 0 ==> ReturnObeys_IRC_453(f, r, p)
  {
    var eligClause := IrsSourceIds.USC_s453__b + ";" + ELECTION_OUT_AMENDED_WINDOW_OVERRIDE.id;
    var v19 :=
      if Line19Obeys(f, r, p) then []
      else [ClauseViolation("IRC § 453", IrsSourceIds.CORPUS_irs_6252_form_2025__part_ii_installment_sale_income__b01,
        "Gross profit percentage outside valid >= 4-decimal rounding bounds", Expected_Line19(f), r.line19GrossProfitPctScaled)];
    var v24 :=
      if Line24Obeys(f, r, p) then []
      else [ClauseViolation("IRC § 453", IrsSourceIds.USC_s453__c,
        "Installment sale income outside valid >= 4-decimal rounding bounds", Expected_Line24(f, p), r.line24InstallmentSaleIncome)];
    var exp25 :=
      if !Clause_453_EligibleForForm6252(f) then 0
      else if p.gprRoundingMode == AtLeast4DecimalGpr then Min(r.line24InstallmentSaleIncome, Pos(f.recapture1252_1254_1255Remaining))
      else Expected_Line25(f, p);
    var exp26 :=
      if !Clause_453_EligibleForForm6252(f) then 0
      else if p.gprRoundingMode == AtLeast4DecimalGpr then Pos(r.line24InstallmentSaleIncome - r.line25OrdinaryRecapture)
      else Expected_Line26(f, p);
    CheckBoolField(eligClause, "Form 6252 installment method eligibility mismatch", Clause_453_EligibleForForm6252(f), r.eligibleForForm6252) +
    CheckField("Form6252.L5", "Selling price mismatch", Clause_6252_Line5_SellingPrice(f), r.line5SellingPrice) +
    CheckField("Form6252.L6", "Mortgages assumed mismatch", Clause_6252_Line6_MortgagesAssumed(f), r.line6MortgagesAssumed) +
    CheckField("Form6252.L7", "Net selling price (L5 - L6) mismatch", Clause_6252_Line7_NetSellingPrice(f), r.line7NetSellingPrice) +
    CheckField("Form6252.L8", "Cost or other basis mismatch", Clause_6252_Line8_CostOrOtherBasis(f), r.line8CostOrOtherBasis) +
    CheckField("Form6252.L9", "Depreciation allowed or allowable mismatch", Clause_6252_Line9_DepreciationAllowed(f), r.line9DepreciationAllowed) +
    CheckField("Form6252.L10", "Adjusted basis (L8 - L9) mismatch", Clause_6252_Line10_AdjustedBasis(f), r.line10AdjustedBasis) +
    CheckField("Form6252.L11", "Selling expenses mismatch", Clause_6252_Line11_SellingExpenses(f), r.line11SellingExpenses) +
    CheckField("Form6252.L12", "§ 1245/1250 recapture income mismatch", Clause_6252_Line12_Recapture1245_1250(f), r.line12Recapture1245_1250) +
    CheckField("Form6252.L13", "Total basis, expenses, and recapture (L10 + L11 + L12) mismatch", Clause_6252_Line13_TotalDeductions(f), r.line13TotalBasisAndRecapture) +
    CheckField("Form6252.L14", "Gain before exclusion (L5 - L13) mismatch", Clause_6252_Line14_GainBeforeExclusion(f), r.line14GainBeforeExclusion) +
    CheckField("Form6252.L15", "Main home excluded gain mismatch", Expected_Line15(f), r.line15MainHomeExclusion) +
    CheckField("Form6252.L16", "Gross profit mismatch", Expected_Line16(f), r.line16GrossProfit) +
    CheckField("Form6252.L17", "Excess mortgage over basis (Pos(L6 - L13)) mismatch", Expected_Line17(f), r.line17ExcessMortgage) +
    CheckField("Form6252.L18", "Contract price (L7 + L17) mismatch", Expected_Line18(f), r.line18ContractPrice) +
    v19 +
    CheckField("Form6252.L20", "Year-of-sale excess mortgage mismatch", Expected_Line20(f), r.line20CurrentYearMortgageExcess) +
    CheckField("Form6252.L21", "Current-year payments received mismatch", Expected_Line21(f), r.line21CurrentYearPayments) +
    CheckField("Form6252.L22", "Total current-year payments (L20 + L21) mismatch", Expected_Line22(f), r.line22TotalPaymentsReceived) +
    CheckField("Form6252.L23", "Prior-year payments received mismatch", Expected_Line23(f), r.line23PriorYearPayments) +
    v24 +
    CheckField("Form6252.L25", "Ordinary income recapture (capped at L24) mismatch", exp25, r.line25OrdinaryRecapture) +
    CheckField("Form6252.L26", "Capital or § 1231 gain (L24 - L25) mismatch", exp26, r.line26CapitalOr1231Gain) +
    CheckField(IrsSourceIds.USC_s453__i, "Immediate year-of-sale § 1245/1250 recapture mismatch", Expected_ImmediateRecapture453i(f), r.immediateRecapture453i)
  }

  // ---------------------------------------------------------------------------
  // Helper Arithmetic Lemmas (keep nonlinear div/mod instant in Z3)
  // ---------------------------------------------------------------------------

  lemma DivModUnique(a: int, m: int, q: int, r: int)
    requires m > 0 && 0 <= r < m && a == q * m + r
    ensures a / m == q && a % m == r
  {
    var q' := a / m;
    var r' := a % m;
    assert q' * m + r' == a;
    assert 0 <= r' < m;
    assert (q' - q) * m == r - r';
    if q' > q {
      assert (q' - q - 1) * m >= 0;
      assert (q' - q) * m == (q' - q - 1) * m + m >= m;
      assert false;
    }
    if q' < q {
      assert (q - q' - 1) * m >= 0;
      assert (q - q') * m == (q - q' - 1) * m + m >= m;
      assert false;
    }
  }

  lemma RoundRatioExactMultiple(k: int, d: int)
    requires d > 0
    ensures RoundRatio(k * d, d) == k
  {
    DivModUnique(2 * (k * d) + d, 2 * d, k, d);
  }

  lemma EqualRatiosEqualRound(n1: int, d1: int, n2: int, d2: int)
    requires d1 > 0 && d2 > 0
    requires n1 * d2 == n2 * d1
    ensures RoundRatio(n1, d1) == RoundRatio(n2, d2)
  {
    var m1 := 2 * d1;
    var m2 := 2 * d2;
    var a1 := 2 * n1 + d1;
    var a2 := 2 * n2 + d2;
    var q1 := a1 / m1;
    var r1 := a1 % m1;
    var q2 := a2 / m2;
    var r2 := a2 % m2;
    var m := 2 * d1 * d2;
    assert 0 <= r1 < m1;
    assert 0 <= r2 < m2;
    assert r1 * d2 < m1 * d2 == m;
    assert r2 * d1 < m2 * d1 == m;
    calc {
      a1 * d2;
      2 * (n1 * d2) + d1 * d2;
      2 * (n2 * d1) + d2 * d1;
      a2 * d1;
    }
    calc {
      q1 * m + r1 * d2;
      (q1 * m1 + r1) * d2;
      a1 * d2;
    }
    calc {
      q2 * m + r2 * d1;
      (q2 * m2 + r2) * d1;
      a2 * d1;
      a1 * d2;
    }
    DivModUnique(a1 * d2, m, q1, r1 * d2);
    DivModUnique(a1 * d2, m, q2, r2 * d1);
  }

  // ---------------------------------------------------------------------------
  // Machine-Checked Z3 Theorems
  // ---------------------------------------------------------------------------

  // 1. Gross profit percentage (Line 19) is strictly bounded in [0, 10000].
  lemma Lemma_453_Line19_GprBounded(f: Facts)
    ensures 0 <= Clause_6252_Line19_GrossProfitPctScaled(f) <= 10000
  {
    var gp := Clause_6252_Line16_GrossProfit(f);
    var cp := Clause_6252_Line18_ContractPrice(f);
    if gp > 0 && cp > 0 {
      RoundRatioNonNeg(gp * 10000, cp);
    }
  }

  // 2. Installment sale income (Line 24) is bounded in [0, Line 22 payments]
  //    under BOTH Rounded4DecimalGpr and ExactRationalGpr.
  lemma Lemma_453_Line24_InstallmentIncomeBounded(f: Facts, p: Policy)
    ensures 0 <= Clause_6252_Line24_InstallmentIncome(f, p) <= Clause_6252_Line22_TotalPayments(f)
  {
    var pay := Clause_6252_Line22_TotalPayments(f);
    var gp := Clause_6252_Line16_GrossProfit(f);
    var cp := Clause_6252_Line18_ContractPrice(f);
    if pay > 0 && gp > 0 && cp > 0 {
      match p.gprRoundingMode
        case AtLeast4DecimalGpr =>
          var num := Min(gp, cp);
          assert 0 <= num <= cp;
          assert 0 <= pay * num <= pay * cp;
          RoundRatioNonNeg(pay * num, cp);
          RoundRatioMonotone(pay * num, pay * cp, cp);
          RoundRatioExactMultiple(pay, cp);
        case Rounded4DecimalGpr =>
          var gpr := GprScaled4Decimal(gp, cp);
          RoundRatioNonNeg(gp * 10000, cp);
          assert 0 <= gpr <= 10000;
          assert 0 <= pay * gpr <= pay * 10000;
          RoundRatioNonNeg(pay * gpr, 10000);
          RoundRatioMonotone(pay * gpr, pay * 10000, 10000);
          RoundRatioExactMultiple(pay, 10000);
        case ExactRationalGpr =>
          var num := Min(gp, cp);
          assert 0 <= num <= cp;
          assert 0 <= pay * num <= pay * cp;
          RoundRatioNonNeg(pay * num, cp);
          RoundRatioMonotone(pay * num, pay * cp, cp);
          RoundRatioExactMultiple(pay, cp);
    }
  }

  // 3. Zero gross profit implies zero GPR, zero installment income, zero recapture split, and zero capital gain.
  lemma Lemma_453_ZeroGrossProfit_ZeroIncome(f: Facts, p: Policy)
    requires Clause_6252_Line16_GrossProfit(f) == 0
    ensures Clause_6252_Line19_GrossProfitPctScaled(f) == 0
    ensures Clause_6252_Line24_InstallmentIncome(f, p) == 0
    ensures Clause_6252_Line25_OrdinaryRecapture(f, p) == 0
    ensures Clause_6252_Line26_CapitalOr1231Gain(f, p) == 0
  {}

  // 4. Uniqueness (no loophole): any two compliant ReturnSnapshots for identical (f, p) are equal
  //    under exact single-mode policies (Rounded4DecimalGpr / ExactRationalGpr).
  lemma Lemma_453_Uniqueness(f: Facts, r1: ReturnSnapshot, r2: ReturnSnapshot, p: Policy)
    requires p.gprRoundingMode != AtLeast4DecimalGpr
    requires ReturnObeys_IRC_453(f, r1, p)
    requires ReturnObeys_IRC_453(f, r2, p)
    ensures r1 == r2
  {}

  // 5. Ordinary recapture (Line 25) and capital/§ 1231 gain (Line 26) form an exact non-negative partition of Line 24.
  lemma Lemma_453_RecaptureSplitConservation(f: Facts, p: Policy)
    ensures 0 <= Clause_6252_Line25_OrdinaryRecapture(f, p) <= Clause_6252_Line24_InstallmentIncome(f, p)
    ensures Clause_6252_Line26_CapitalOr1231Gain(f, p) >= 0
    ensures Clause_6252_Line25_OrdinaryRecapture(f, p) + Clause_6252_Line26_CapitalOr1231Gain(f, p) ==
            Clause_6252_Line24_InstallmentIncome(f, p)
  {
    Lemma_453_Line24_InstallmentIncomeBounded(f, p);
  }

  // 6. Contract price algebraic identity & Part I bounds under valid facts.
  lemma Lemma_453_Line18_ContractPriceAlgebra(f: Facts)
    requires ValidFacts(f)
    ensures Clause_6252_Line18_ContractPrice(f) ==
            f.sellingPrice - f.mortgagesAssumed + Pos(f.mortgagesAssumed - Clause_6252_Line13_TotalDeductions(f))
    ensures Clause_6252_Line14_GainBeforeExclusion(f) > 0 ==>
            Clause_6252_Line18_ContractPrice(f) > 0 &&
            0 <= Clause_6252_Line16_GrossProfit(f) <= Clause_6252_Line18_ContractPrice(f)
  {}

  // 7. IRC § 453(i): recapture income is recognized in full in year of sale (even with zero cash payments), and zero thereafter.
  lemma Lemma_453_ImmediateRecapture453i(f: Facts)
    requires ValidFacts(f)
    ensures f.isYearOfSale ==> Clause_453_i_ImmediateRecapture(f) == f.recapture1245_1250
    ensures !f.isYearOfSale ==> Clause_453_i_ImmediateRecapture(f) == 0
  {}

  // 8. Monotonicity: Line 24 installment income is non-decreasing in Line 22 total payments.
  lemma Lemma_453_Line24_MonotoneInPayments(
    pay1: Dollars,
    pay2: Dollars,
    grossProfit: Dollars,
    contractPrice: Dollars,
    mode: GprRoundingMode
  )
    requires pay1 <= pay2
    ensures InstallmentIncomeFor(pay1, grossProfit, contractPrice, mode) <=
            InstallmentIncomeFor(pay2, grossProfit, contractPrice, mode)
  {
    if grossProfit > 0 && contractPrice > 0 && pay2 > 0 {
      match mode
        case AtLeast4DecimalGpr =>
          var num := Min(grossProfit, contractPrice);
          if pay1 <= 0 {
            RoundRatioNonNeg(pay2 * num, contractPrice);
          } else {
            assert pay1 * num <= pay2 * num;
            RoundRatioMonotone(pay1 * num, pay2 * num, contractPrice);
          }
        case Rounded4DecimalGpr =>
          var gpr := GprScaled4Decimal(grossProfit, contractPrice);
          RoundRatioNonNeg(grossProfit * 10000, contractPrice);
          if pay1 <= 0 {
            RoundRatioNonNeg(pay2 * gpr, 10000);
          } else {
            assert pay1 * gpr <= pay2 * gpr;
            RoundRatioMonotone(pay1 * gpr, pay2 * gpr, 10000);
          }
        case ExactRationalGpr =>
          var num := Min(grossProfit, contractPrice);
          if pay1 <= 0 {
            RoundRatioNonNeg(pay2 * num, contractPrice);
          } else {
            assert pay1 * num <= pay2 * num;
            RoundRatioMonotone(pay1 * num, pay2 * num, contractPrice);
          }
    }
  }

  // 9. Conflict-zone divergence witness: Rounded4DecimalGpr (9999) != ExactRationalGpr (10000).
  lemma Lemma_453_GprReadingsDivergeWitness()
    ensures InstallmentIncomeFor(30000, 10000, 30000, Rounded4DecimalGpr) == 9999
    ensures InstallmentIncomeFor(30000, 10000, 30000, ExactRationalGpr) == 10000
    ensures InstallmentIncomeFor(30000, 10000, 30000, Rounded4DecimalGpr) !=
            InstallmentIncomeFor(30000, 10000, 30000, ExactRationalGpr)
  {
    assert GprScaled4Decimal(10000, 30000) == 3333;
    assert RoundRatio(30000 * 3333, 10000) == 9999;
    assert RoundRatio(30000 * 10000, 30000) == 10000;
  }

  // 10. Conflict-zone boundary proof: both GPR rounding modes agree identically whenever
  //     (grossProfit * 10000) is an exact multiple of contractPrice.
  lemma Lemma_453_GprReadingsAgreeWhenExact4Decimal(
    payments: Dollars,
    grossProfit: Dollars,
    contractPrice: Dollars
  )
    requires contractPrice > 0
    requires 0 <= grossProfit <= contractPrice
    requires (grossProfit * 10000) % contractPrice == 0
    ensures InstallmentIncomeFor(payments, grossProfit, contractPrice, Rounded4DecimalGpr) ==
            InstallmentIncomeFor(payments, grossProfit, contractPrice, ExactRationalGpr)
  {
    if payments > 0 && grossProfit > 0 {
      var k := (grossProfit * 10000) / contractPrice;
      assert k * contractPrice == grossProfit * 10000;
      if k > 10000 {
        assert (k - 10000) * contractPrice > 0;
        assert grossProfit * 10000 > contractPrice * 10000;
        assert false;
      }
      assert 0 <= k <= 10000;
      RoundRatioExactMultiple(k, contractPrice);
      assert GprScaled4Decimal(grossProfit, contractPrice) == k;
      calc {
        (payments * k) * contractPrice;
        payments * (k * contractPrice);
        payments * (grossProfit * 10000);
        (payments * grossProfit) * 10000;
      }
      EqualRatiosEqualRound(payments * k, 10000, payments * grossProfit, contractPrice);
    }
  }

  // 11. Election out under § 453(d) disables Form 6252.
  lemma Lemma_453_ElectionOutDisablesForm6252(f: Facts)
    requires f.electedOut
    ensures !Clause_453_EligibleForForm6252(f)
  {}

  // 12. Zero or negative gain (Line 14 <= 0) disables Form 6252 (no installment loss reporting).
  lemma Lemma_453_LossSaleDisablesForm6252(f: Facts)
    requires Clause_6252_Line14_GainBeforeExclusion(f) <= 0
    ensures !Clause_453_EligibleForForm6252(f)
  {}

  // 13. AtLeast4DecimalGpr accepts 4-decimal (9999), 5/6-decimal (10000), and exact (10000)
  //     on 1/3 ratio ($30,000 payment, $10,000 GP, $30,000 CP), while rejecting wrong values.
  lemma Lemma_453_AtLeast4DecimalAccepts4_5_6_AndExact()
    ensures Clause_6252_Line19_ValidAtLeast4Decimals(10000, 30000, 3333)
    ensures !Clause_6252_Line19_ValidAtLeast4Decimals(10000, 30000, 3334)
    ensures Clause_6252_Line24_ValidAtLeast4Decimals(30000, 10000, 30000, 9999)
    ensures Clause_6252_Line24_ValidAtLeast4Decimals(30000, 10000, 30000, 10000)
    ensures !Clause_6252_Line24_ValidAtLeast4Decimals(30000, 10000, 30000, 9998)
    ensures !Clause_6252_Line24_ValidAtLeast4Decimals(30000, 10000, 30000, 12500)
    // Terminating 40% ratio collapses to exact equality (10000 only):
    ensures Clause_6252_Line24_ValidAtLeast4Decimals(25000, 40000, 100000, 10000)
    ensures !Clause_6252_Line24_ValidAtLeast4Decimals(25000, 40000, 100000, 10001)
    ensures !Clause_6252_Line24_ValidAtLeast4Decimals(25000, 40000, 100000, 9999)
  {}

  // ---------------------------------------------------------------------------
  // Statutory Subdivision Coverage & Citation Traceability
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<ClauseCitation> {
    [
      ClauseCitation("Clause_453_IsInstallmentSale", [IrsSourceIds.USC_s453__a, IrsSourceIds.USC_s453__b]),
      ClauseCitation("Clause_453_EligibleForForm6252", [IrsSourceIds.USC_s453__a]),
      ClauseCitation("Clause_453_b1_HasDeferredPayment", [IrsSourceIds.USC_s453__b]),
      ClauseCitation("Clause_453_b2A_NotDealerDisposition", [IrsSourceIds.USC_s453__b, IrsSourceIds.USC_s453__l, IrsSourceIds.USC_s453__l_1]),
      ClauseCitation("Clause_453_b2B_NotInventory", [IrsSourceIds.USC_s453__b]),
      ClauseCitation("Clause_6252_NotMarketableSecurities", [IrsSourceIds.USC_s453__k, IrsSourceIds.USC_s453__f_2, IrsSourceIds.CORPUS_irs_6252_form_2025__purpose_of_form__b02]),
      ClauseCitation("Clause_6252_DepreciableRelatedPartyAllowed", [IrsSourceIds.USC_s453__g_1, IrsSourceIds.USC_s453__g_2, IrsSourceIds.USC_s453__f_7]),
      ClauseCitation("Clause_453_d1_NotElectedOut", [IrsSourceIds.USC_s453__d]),
      ClauseCitation("Clause_453_i_ImmediateRecapture", [IrsSourceIds.USC_s453__i]),
      ClauseCitation("Clause_6252_Line19_GrossProfitPctScaled", [IrsSourceIds.USC_s453__c, IrsSourceIds.CORPUS_irs_6252_form_2025__part_ii_installment_sale_income__b01]),
      ClauseCitation("Clause_6252_Line19_ValidAtLeast4Decimals", [IrsSourceIds.USC_s453__c, IrsSourceIds.CORPUS_irs_6252_form_2025__part_ii_installment_sale_income__b01]),
      ClauseCitation("Clause_6252_Line24_InstallmentIncome", [IrsSourceIds.USC_s453__c]),
      ClauseCitation("Clause_6252_Line24_ValidAtLeast4Decimals", [IrsSourceIds.USC_s453__c, IrsSourceIds.CORPUS_irs_6252_form_2025__part_ii_installment_sale_income__b01])
    ]
  }

  function Coverage(): ModuleCoverage {
    ModuleCoverage(
      moduleName := "IRC_453_InstallmentSale",
      coveredSections := [IrsSourceIds.SEC_USC_s453],
      clauseCitations := ClauseCitations(),
      outOfScope := [
        OutOfScopeBlock(IrsSourceIds.USC_s453__e_1, "Form 6252 Part III related-party second disposition deemed payments; supplied upstream in lines 21/23."),
        OutOfScopeBlock(IrsSourceIds.USC_s453__e_2, "Related-party 2-year second-disposition cutoff (Part III); evaluated upstream before Part II payments."),
        OutOfScopeBlock(IrsSourceIds.USC_s453__e_3, "Related-party second-disposition amount-received ceiling (Part III); evaluated upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s453__e_4, "Related-party non-sale FMV substitution rule (Part III); evaluated upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s453__e_5, "Related-party later payments treated as tax-paid (Part III); evaluated upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s453__e_6, "Related-party exceptions for stock redemptions, involuntary conversions, and post-death transfers."),
        OutOfScopeBlock(IrsSourceIds.USC_s453__e_7, "Related-party second-disposition no-tax-avoidance exception; non-algorithmic legal determination."),
        OutOfScopeBlock(IrsSourceIds.USC_s453__e_8, "Extension of statute of limitations for related-party second dispositions; procedural assessment rule."),
        OutOfScopeBlock(IrsSourceIds.USC_s453__f, "Subsection (f) introductory definitions heading for section 453 special rules."),
        OutOfScopeBlock(IrsSourceIds.USC_s453__f_1, "Related-person attribution definition (§§ 318/267(b)); legal relationship classification owned upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s453__f_3, "General definition excluding purchaser evidences of indebtedness from payment; upstream payment classification."),
        OutOfScopeBlock(IrsSourceIds.USC_s453__f_4, "Demand or readily tradable purchaser indebtedness treated as payment; included upstream in line 21."),
        OutOfScopeBlock(IrsSourceIds.USC_s453__f_5, "Definition of readily tradable corporate/government bond or debt; upstream instrument classification."),
        OutOfScopeBlock(IrsSourceIds.USC_s453__f_6, "Coordination with § 1031(b) like-kind exchanges (boot installment sales); out of scope of standalone Form 6252."),
        OutOfScopeBlock(IrsSourceIds.USC_s453__f_8, "Contingent-payment sales 'payments to be received' definition; contingent payment schedules handled upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s453__g_3, "Section 1239(b) related-person cross-reference for depreciable property sales; determined upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s453__h_1_A, "Corporate liquidation § 331 shareholder receipt of installment obligations; corporate distribution rule out of scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s453__h_1_B, "Bulk inventory sale requirement in corporate § 331 liquidations; corporate liquidation rule out of scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s453__h_1_C, "Related-party depreciable property bar in corporate § 331 liquidations; corporate rule out of scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s453__h_1_D, "Coordination of corporate liquidation distributions with § 453(e) second dispositions; out of scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s453__h_1_E, "Sales by liquidating subsidiaries under § 453(h); corporate liquidation rule out of scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s453__h_2, "Multi-year corporate liquidation distributions basis reallocation; corporate rule out of scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s453__j, "Regulatory authority for contingent payment sales and ratable basis recovery; rulemaking delegation."),
        OutOfScopeBlock(IrsSourceIds.USC_s453__l_2, "Dealer disposition exceptions heading for farm property and timeshares/residential lots."),
        OutOfScopeBlock(IrsSourceIds.USC_s453__l_2_A, "Farm property dealer-disposition exception; screened upstream into Facts.isDealerDisposition."),
        OutOfScopeBlock(IrsSourceIds.USC_s453__l_2_B, "Timeshares and residential lots dealer-disposition election exception; screened upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s453__l_2_C, "Carrying charges or interest on farm/timeshare/residential lot sales; upstream interest treatment."),
        OutOfScopeBlock(IrsSourceIds.USC_s453__l_3_A, "Interest charge requirement on timeshare/residential lot installment obligations; out of scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s453__l_3_B, "Computation of interest on timeshare/residential lot deferred tax; out of scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s453__l_3_C, "Treatment of § 453(l)(3) interest as deductible interest; out of scope.")
      ]
    )
  }
}
