/*
 * California R&TC § 17041 — California Personal Income Tax Brackets
 * (Form 540, TY 2025) — Blind Pass-1 Clause-Atomic Dafny 4.11 Formalization.
 *
 * Sources strictly from blind packet:
 *   formal/dafny/packets/ca/CA_RTC_17041_TaxBrackets.md
 *
 * Packet omissions explicitly flagged (NOT fabricated from memory):
 *   1. The 2025 FTB inflation-adjusted dollar bracket thresholds (Schedules X,
 *      Y, Z) mandated by § 17041(h) are absent from the packet; they are passed
 *      as typed, validated `Facts` fields (and § 17041(h)'s CPI indexing formula
 *      is formalized verbatim).
 *   2. The 2025 California Tax Table (for taxable income <= $100,000) is absent
 *      from the packet; Tax Table tax is modeled as a typed `Facts` field.
 *   3. Statutory text for the 10.3%, 11.3%, and 12.3% upper brackets is absent
 *      from the `ca-rtc-2025::sec::s17041::a` / `c-1` excerpts; `CaNineTierRatesBps()`
 *      encodes the 9-tier progressive rate vector [1%, 2%, 4%, 6%, 8%, 9.3%,
 *      10.3%, 11.3%, 12.3%] while `CaStatutorySixRatesBps()` encodes the verbatim
 *      6-tier excerpt [1%, 2%, 4%, 6%, 8%, 9.3%].
 *   4. R&TC § 17045 (MFJ/QSS 2x split-income rule) is absent verbatim from the
 *      packet; it is formalized via doubled thresholds and proven equivalent to
 *      2x Single tax (exact in raw basis-point-dollars; within $1 after rounding).
 *   5. R&TC § 17043 (1% Mental Health Services Tax over $1M) is absent from the
 *      packet and outside Form 540 Line 31.
 */

include "../shared/TaxCore.dfy"
include "CaSourceIds.dfy"

module CA_RTC_17041_TaxBrackets {
  import opened TaxCore
  import CaSourceIds

  // =========================================================================
  // Statutory Constants (verbatim from packet)
  // =========================================================================

  // Tax units: 10,000 raw units = $1.00 (i.e., dollars * basis points).
  // Exact integer arithmetic throughout; zero floating-point (`real`).
  const BPS_DENOM: int := 10000

  // ca-540-inst-2025::sec::line-31-tax::b01 — Tax Table vs Tax Rate Schedule cutoff.
  const TAX_TABLE_MAX_TAXABLE_INCOME: Dollars := 100000

  // ca-540-face-2025::sec::face-page-2::b02 — Line 32 exemption credit phaseout trigger.
  const EXEMPTION_CREDIT_AGI_THRESHOLD: Dollars := 252203

  // ca-540-inst-2025::sec::line-31-tax::b01 — FTB 3800 kiddie tax threshold.
  const FTB_3800_UNEARNED_INCOME_THRESHOLD: Dollars := 2700

  // ca-540-inst-2025::sec::line-31-tax::b01 — FTB 3803 parent election bounds.
  const FTB_3803_MIN_EXCLUSIVE: Dollars := 1350
  const FTB_3803_MAX_EXCLUSIVE: Dollars := 13500

  // ca-rtc-2025::sec::s17041::a (para. (2)) & ca-rtc-2025::sec::s17041::c-2.
  const TEMP_SURCHARGE_START_YEAR: int := 2009
  const TEMP_SURCHARGE_END_YEAR: int := 2010
  const TEMP_SURCHARGE_BPS: BasisPoints := 25  // +0.25%

  // California 6-tier verbatim excerpt rates: 1%, 2%, 4%, 6%, 8%, 9.3%.
  // Source: ca-rtc-2025::sec::s17041::a & ca-rtc-2025::sec::s17041::c-1
  function CaStatutorySixRatesBps(): seq<BasisPoints> {
    [100, 200, 400, 600, 800, 930]
  }

  // California full 9-tier progressive rates:
  // 1%, 2%, 4%, 6%, 8%, 9.3%, 10.3%, 11.3%, 12.3%.
  // Note: upper 3 rates (10.3%, 11.3%, 12.3%) are omitted from the packet's
  // verbatim s17041 excerpt; no dollar thresholds for them are fabricated here.
  function CaNineTierRatesBps(): seq<BasisPoints> {
    [100, 200, 400, 600, 800, 930, 1030, 1130, 1230]
  }

  // Verbatim unindexed base thresholds for Single/MFS (and MFJ/QSS pre-split).
  // Source: ca-rtc-2025::sec::s17041::a
  function StatutoryBaseSingleThresholds(): seq<Dollars> {
    [0, 3650, 8650, 13650, 18950, 23950]
  }

  // Verbatim unindexed base thresholds for Head of Household.
  // Source: ca-rtc-2025::sec::s17041::c-1
  function StatutoryBaseHohThresholds(): seq<Dollars> {
    [0, 7300, 17300, 22300, 27600, 32600]
  }

  // =========================================================================
  // Conflict & Ambiguity Types (per formal/dafny/CONFLICTS.md)
  // =========================================================================

  datatype IndexingRule =
    | UseFtbIndexedBrackets
    | UseLiteralUnindexedBrackets

  datatype TableMethodRule =
    | UseExactRateSchedule
    | UseTaxTableWhenAtMost100k

  datatype SurchargeMode =
    | ApplySurchargeOnly2009To2010
    | ApplySurchargeAlways

  datatype MfjRoundingMode =
    | TaxOnDoubledThresholds
    | DoubleTaxOnHalfIncome

  const ACTIVE_INDEXING_RULE: RuleChoice<IndexingRule> := RuleChoice(
    "CA17041-INDEXING",
    UseFtbIndexedBrackets,
    UseLiteralUnindexedBrackets,
    CaSourceIds.CA_RTC_s17041__h,
    CaSourceIds.CA_RTC_s17041__a,
    "R&TC § 17041(h) explicitly delegates annual bracket recomputation to FTB using the CA CPI inflation adjustment factor rounded to the nearest $1; literal 1987-base brackets in (a)/(c-1) are superseded for TY 2025."
  )

  const ACTIVE_TABLE_VS_SCHEDULE_RULE: RuleChoice<TableMethodRule> := RuleChoice(
    "CA17041-TABLE-VS-SCHEDULE",
    UseExactRateSchedule,
    UseTaxTableWhenAtMost100k,
    CaSourceIds.CA_RTC_s17041__a,
    CaSourceIds.CORPUS_ca_540_inst_2025__line_31_tax__b01,
    "R&TC § 17048(a) and Form 540 instructions require the FTB Tax Table for 0 < taxable income <= $100,000, but the 2025 Tax Table is omitted from the blind packet. Exact statutory rate-schedule math is chosen as default and strictly enforces Clause_17048_InRateScheduleScope (taxableIncome <= 0 || taxableIncome > $100,000); UseTaxTableWhenAtMost100k is available when taxTableTax is supplied."
  )

  const ACTIVE_SURCHARGE_RULE: RuleChoice<SurchargeMode> := RuleChoice(
    "CA17041-2009-SURCHARGE",
    ApplySurchargeOnly2009To2010,
    ApplySurchargeAlways,
    CaSourceIds.CA_RTC_s17041__a,
    CaSourceIds.CA_RTC_s17041__c_2,
    "The +0.25% rate surcharge in § 17041(a)(2) and (c)(2) applies only to taxable years beginning on or after Jan 1, 2009 and before Jan 1, 2011; it is inactive for TY 2025."
  )

  const ACTIVE_MFJ_ROUNDING_RULE: RuleChoice<MfjRoundingMode> := RuleChoice(
    "CA17041-MFJ-ROUNDING",
    TaxOnDoubledThresholds,
    DoubleTaxOnHalfIncome,
    CaSourceIds.CA_RTC_s17041__a,
    CaSourceIds.CA_RTC_s17041__a,
    "R&TC § 17045 (absent verbatim from packet) provides MFJ/QSS 2x income splitting. Evaluating directly on doubled thresholds (Schedule Y convention) vs rounding tax on half income then doubling can differ by up to $1."
  )

  const HOH_SCHEDULE_OVERRIDE: RuleOverride := RuleOverride(
    "CA17041-HOH-OVERRIDE",
    CaSourceIds.CA_RTC_s17041__a,
    CaSourceIds.CA_RTC_s17041__c_1,
    "filingStatus == HOH",
    "§ 17041(a)(1) applies to every resident except head of household as defined in § 17042; § 17041(c)(1) supplies the separate HOH bracket schedule."
  )

  function ConflictRecords(): seq<RuleConflictRecord> {
    [
      RuleConflictRecord(
        ACTIVE_INDEXING_RULE.id,
        "CA_RTC_17041_TaxBrackets",
        "delegated_table",
        "UseFtbIndexedBrackets",
        "UseLiteralUnindexedBrackets",
        ACTIVE_INDEXING_RULE.chosenSource,
        ACTIVE_INDEXING_RULE.rejectedSource,
        "All tax years beginning on or after Jan 1, 1988",
        ACTIVE_INDEXING_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_TABLE_VS_SCHEDULE_RULE.id,
        "CA_RTC_17041_TaxBrackets",
        "delegated_table",
        "UseExactRateSchedule",
        "UseTaxTableWhenAtMost100k",
        ACTIVE_TABLE_VS_SCHEDULE_RULE.chosenSource,
        ACTIVE_TABLE_VS_SCHEDULE_RULE.rejectedSource,
        "taxableIncome <= 100000",
        ACTIVE_TABLE_VS_SCHEDULE_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_SURCHARGE_RULE.id,
        "CA_RTC_17041_TaxBrackets",
        "effective_date",
        "ApplySurchargeOnly2009To2010",
        "ApplySurchargeAlways",
        ACTIVE_SURCHARGE_RULE.chosenSource,
        ACTIVE_SURCHARGE_RULE.rejectedSource,
        "2009 <= taxYear <= 2010 vs TY 2025",
        ACTIVE_SURCHARGE_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_MFJ_ROUNDING_RULE.id,
        "CA_RTC_17041_TaxBrackets",
        "choice",
        "TaxOnDoubledThresholds",
        "DoubleTaxOnHalfIncome",
        ACTIVE_MFJ_ROUNDING_RULE.chosenSource,
        ACTIVE_MFJ_ROUNDING_RULE.rejectedSource,
        "filingStatus in {MFJ, QSS}",
        ACTIVE_MFJ_ROUNDING_RULE.reason
      ),
      RuleConflictRecord(
        HOH_SCHEDULE_OVERRIDE.id,
        "CA_RTC_17041_TaxBrackets",
        "partial_override",
        "ApplyHohSchedule",
        "ApplySingleSchedule",
        HOH_SCHEDULE_OVERRIDE.overrideSource,
        HOH_SCHEDULE_OVERRIDE.baseSource,
        HOH_SCHEDULE_OVERRIDE.whenDesc,
        HOH_SCHEDULE_OVERRIDE.reason
      )
    ]
  }

  // =========================================================================
  // Policy, Facts, and ReturnSnapshot
  // =========================================================================

  datatype Policy = Policy(
    indexingRule: IndexingRule,
    tableMethodRule: TableMethodRule,
    surchargeMode: SurchargeMode,
    mfjRoundingMode: MfjRoundingMode
  )

  function DEFAULT_POLICY(): Policy {
    Policy(
      ACTIVE_INDEXING_RULE.chosen,
      ACTIVE_TABLE_VS_SCHEDULE_RULE.chosen,
      ACTIVE_SURCHARGE_RULE.chosen,
      ACTIVE_MFJ_ROUNDING_RULE.chosen
    )
  }

  // Typed taxpayer & return input facts.
  // Note: California taxes capital gains and qualified dividends as ordinary
  // income (NO preferential rate under R&TC § 17041).
  datatype Facts = Facts(
    taxYear: int,
    filingStatus: FilingStatus,
    federalAgi: Dollars,
    line17CaAgi: Dollars,
    line18Deduction: Dollars,
    indexedSingleThresholds: seq<Dollars>,
    indexedSingleRates: seq<BasisPoints>,
    indexedHohThresholds: seq<Dollars>,
    indexedHohRates: seq<BasisPoints>,
    taxTableTax: Dollars,
    usesFtb3800: bool,
    childAgeOnJan1NextYear: int,
    childIsFullTimeStudent: bool,
    childUnearnedIncome: Dollars,
    ftb3800ComputedTax: Dollars,
    childInterestAndDividends: Dollars,
    ftb3803Line9Tax: Dollars,
    line32ExemptionCredits: Dollars,
    line34OtherTax: Dollars
  )

  datatype ReturnSnapshot = ReturnSnapshot(
    line19TaxableIncome: Dollars,
    usesTaxTable: bool,
    usesTaxRateSchedule: bool,
    line31BaseBracketTax: Dollars,
    line31TotalTax: Dollars,
    line32PhaseoutTriggered: bool,
    line33TaxAfterExemptions: Dollars,
    line35TotalTax: Dollars
  )

  // =========================================================================
  // Clause-Atomic Bracket Infrastructure
  // =========================================================================

  predicate ValidBracketTable(thresholds: seq<Dollars>, rates: seq<BasisPoints>) {
    && |thresholds| >= 1
    && |thresholds| == |rates|
    && thresholds[0] == 0
    && (forall i :: 0 <= i < |thresholds| - 1 ==> thresholds[i] < thresholds[i + 1])
    && (forall i :: 0 <= i < |rates| ==> rates[i] >= 0)
  }

  predicate IsNonDecreasingRates(rates: seq<BasisPoints>) {
    forall i :: 0 <= i < |rates| - 1 ==> rates[i] <= rates[i + 1]
  }

  predicate ValidCaNineTierTable(thresholds: seq<Dollars>, rates: seq<BasisPoints>) {
    ValidBracketTable(thresholds, rates) && rates == CaNineTierRatesBps()
  }

  predicate ValidFacts(f: Facts) {
    && ValidBracketTable(f.indexedSingleThresholds, f.indexedSingleRates)
    && ValidBracketTable(f.indexedHohThresholds, f.indexedHohRates)
    && f.line18Deduction >= 0
    && f.taxTableTax >= 0
    && f.ftb3800ComputedTax >= 0
    && f.ftb3803Line9Tax >= 0
    && f.line32ExemptionCredits >= 0
    && f.line34OtherTax >= 0
  }

  // Exact slice tax in raw basis-point-dollars (divide by 10,000 for dollars).
  function BracketSliceTaxRaw(
    income: Dollars,
    lo: Dollars,
    hasHi: bool,
    hi: Dollars,
    rateBps: BasisPoints
  ): int {
    if income <= lo then 0
    else
      var upper := if hasHi && income > hi then hi else income;
      (upper - lo) * rateBps
  }

  function ProgressiveTaxRawFrom(
    income: Dollars,
    thresholds: seq<Dollars>,
    rates: seq<BasisPoints>,
    idx: nat
  ): int
    requires ValidBracketTable(thresholds, rates)
    requires idx <= |thresholds|
    decreases |thresholds| - idx
  {
    if idx == |thresholds| then 0
    else
      var lo := thresholds[idx];
      var hasHi := idx + 1 < |thresholds|;
      var hi := if hasHi then thresholds[idx + 1] else 0;
      BracketSliceTaxRaw(income, lo, hasHi, hi, rates[idx]) +
      ProgressiveTaxRawFrom(income, thresholds, rates, idx + 1)
  }

  function ProgressiveTaxRaw(
    income: Dollars,
    thresholds: seq<Dollars>,
    rates: seq<BasisPoints>
  ): int
    requires ValidBracketTable(thresholds, rates)
  {
    ProgressiveTaxRawFrom(Pos(income), thresholds, rates, 0)
  }

  function ProgressiveTaxDollars(
    income: Dollars,
    thresholds: seq<Dollars>,
    rates: seq<BasisPoints>
  ): Dollars
    requires ValidBracketTable(thresholds, rates)
  {
    RoundRatio(ProgressiveTaxRaw(income, thresholds, rates), BPS_DENOM)
  }

  // =========================================================================
  // Clause-Atomic Statutory Functions
  // =========================================================================

  // ca-rtc-2025::sec::s17041::a (para. (2)) & ca-rtc-2025::sec::s17041::c-2
  function Clause_17041_a2_c2_SurchargeBps(taxYear: int, mode: SurchargeMode): BasisPoints
    ensures Clause_17041_a2_c2_SurchargeBps(taxYear, mode) >= 0
  {
    match mode
    case ApplySurchargeOnly2009To2010 =>
      if TEMP_SURCHARGE_START_YEAR <= taxYear && taxYear <= TEMP_SURCHARGE_END_YEAR
      then TEMP_SURCHARGE_BPS
      else 0
    case ApplySurchargeAlways =>
      TEMP_SURCHARGE_BPS
  }

  function ApplyRateSurcharge(rates: seq<BasisPoints>, surchargeBps: BasisPoints): seq<BasisPoints>
    requires surchargeBps >= 0
    ensures |ApplyRateSurcharge(rates, surchargeBps)| == |rates|
    ensures forall i :: 0 <= i < |rates| ==>
      ApplyRateSurcharge(rates, surchargeBps)[i] == rates[i] + surchargeBps
    ensures (forall i :: 0 <= i < |rates| ==> rates[i] >= 0) ==>
      (forall i :: 0 <= i < |rates| ==> ApplyRateSurcharge(rates, surchargeBps)[i] >= 0)
    decreases |rates|
  {
    if |rates| == 0 then []
    else [rates[0] + surchargeBps] + ApplyRateSurcharge(rates[1..], surchargeBps)
  }

  // Reference helper for verbatim 6-tier 1987 base tax formula (in raw bps-dollars).
  function StatutoryBaseSingleRawTax(income: Dollars): int {
    var ti := Pos(income);
    if ti <= 3650 then ti * 100
    else if ti <= 8650 then 365000 + (ti - 3650) * 200
    else if ti <= 13650 then 1365000 + (ti - 8650) * 400
    else if ti <= 18950 then 3365000 + (ti - 13650) * 600
    else if ti <= 23950 then 6545000 + (ti - 18950) * 800
    else 10545000 + (ti - 23950) * 930
  }

  // Reference helper for verbatim 6-tier 1987 HOH base tax formula (in raw bps-dollars).
  function StatutoryBaseHohRawTax(income: Dollars): int {
    var ti := Pos(income);
    if ti <= 7300 then ti * 100
    else if ti <= 17300 then 730000 + (ti - 7300) * 200
    else if ti <= 22300 then 2730000 + (ti - 17300) * 400
    else if ti <= 27600 then 4730000 + (ti - 22300) * 600
    else if ti <= 32600 then 7910000 + (ti - 27600) * 800
    else 11910000 + (ti - 32600) * 930
  }

  // Reference helpers for ca-rtc-2025::sec::s17041::h(2)(A)-(B) annual CPI indexing formula.
  function InflationFactorNumerator_17041h(cpiPctChangeBps: BasisPoints): int {
    BPS_DENOM + cpiPctChangeBps
  }

  function IndexBracket_17041h(prevBracket: Dollars, cpiPctChangeBps: BasisPoints): Dollars {
    RoundRatio(prevBracket * InflationFactorNumerator_17041h(cpiPctChangeBps), BPS_DENOM)
  }

  function IndexThresholds_17041h(
    thresholds: seq<Dollars>,
    cpiPctChangeBps: BasisPoints
  ): seq<Dollars>
    ensures |IndexThresholds_17041h(thresholds, cpiPctChangeBps)| == |thresholds|
    ensures forall i :: 0 <= i < |thresholds| ==>
      IndexThresholds_17041h(thresholds, cpiPctChangeBps)[i] ==
        IndexBracket_17041h(thresholds[i], cpiPctChangeBps)
    decreases |thresholds|
  {
    if |thresholds| == 0 then []
    else [IndexBracket_17041h(thresholds[0], cpiPctChangeBps)] +
         IndexThresholds_17041h(thresholds[1..], cpiPctChangeBps)
  }

  // MFJ / QSS 2x split-income threshold doubling (R&TC § 17045; absent verbatim from packet).
  function DoubleThresholds(thresholds: seq<Dollars>): seq<Dollars>
    ensures |DoubleThresholds(thresholds)| == |thresholds|
    ensures forall i :: 0 <= i < |thresholds| ==> DoubleThresholds(thresholds)[i] == 2 * thresholds[i]
    decreases |thresholds|
  {
    if |thresholds| == 0 then []
    else [2 * thresholds[0]] + DoubleThresholds(thresholds[1..])
  }

  lemma DoubleThresholdsPreservesValid(thresholds: seq<Dollars>, rates: seq<BasisPoints>)
    requires ValidBracketTable(thresholds, rates)
    ensures ValidBracketTable(DoubleThresholds(thresholds), rates)
  {}

  function Clause_17045_MfjSplitTax(
    income: Dollars,
    singleThresholds: seq<Dollars>,
    singleRates: seq<BasisPoints>,
    mode: MfjRoundingMode
  ): Dollars
    requires ValidBracketTable(singleThresholds, singleRates)
  {
    var ti := Pos(income);
    match mode
    case TaxOnDoubledThresholds =>
      DoubleThresholdsPreservesValid(singleThresholds, singleRates);
      ProgressiveTaxDollars(ti, DoubleThresholds(singleThresholds), singleRates)
    case DoubleTaxOnHalfIncome =>
      2 * ProgressiveTaxDollars(RoundRatio(ti, 2), singleThresholds, singleRates)
  }

  // Active schedule selector combining § 17041(a)/(c-1), § 17041(h), and § 17041(a)(2)/(c)(2).
  function Clause_17041_h_ActiveSingleThresholds(f: Facts, p: Policy): seq<Dollars> {
    match p.indexingRule
    case UseFtbIndexedBrackets => f.indexedSingleThresholds
    case UseLiteralUnindexedBrackets => StatutoryBaseSingleThresholds()
  }

  function ActiveSingleRates(f: Facts, p: Policy): seq<BasisPoints> {
    var base := match p.indexingRule
      case UseFtbIndexedBrackets => f.indexedSingleRates
      case UseLiteralUnindexedBrackets => CaStatutorySixRatesBps();
    var sur := Clause_17041_a2_c2_SurchargeBps(f.taxYear, p.surchargeMode);
    ApplyRateSurcharge(base, sur)
  }

  function Clause_17041_h_ActiveHohThresholds(f: Facts, p: Policy): seq<Dollars> {
    match p.indexingRule
    case UseFtbIndexedBrackets => f.indexedHohThresholds
    case UseLiteralUnindexedBrackets => StatutoryBaseHohThresholds()
  }

  function ActiveHohRates(f: Facts, p: Policy): seq<BasisPoints> {
    var base := match p.indexingRule
      case UseFtbIndexedBrackets => f.indexedHohRates
      case UseLiteralUnindexedBrackets => CaStatutorySixRatesBps();
    var sur := Clause_17041_a2_c2_SurchargeBps(f.taxYear, p.surchargeMode);
    ApplyRateSurcharge(base, sur)
  }

  // ca-rtc-2025::sec::s17041::a & c-1 & (§ 17045) — Tax Rate Schedule calculation
  // across all 5 filing statuses. Note: Single == MFS; MFJ == QSS; HOH uses (c-1) per HOH_SCHEDULE_OVERRIDE.
  function Clause_17041_RateScheduleTax(
    ti: Dollars,
    status: FilingStatus,
    singleThresholds: seq<Dollars>,
    singleRates: seq<BasisPoints>,
    hohThresholds: seq<Dollars>,
    hohRates: seq<BasisPoints>,
    mfjRoundingMode: MfjRoundingMode
  ): Dollars
    requires ValidBracketTable(singleThresholds, singleRates)
    requires ValidBracketTable(hohThresholds, hohRates)
  {
    match status
    case Single => ProgressiveTaxDollars(ti, singleThresholds, singleRates)
    case MFS => ProgressiveTaxDollars(ti, singleThresholds, singleRates)
    case HOH =>
      if |HOH_SCHEDULE_OVERRIDE.id| > 0 then
        ProgressiveTaxDollars(ti, hohThresholds, hohRates)
      else
        ProgressiveTaxDollars(ti, singleThresholds, singleRates)
    case MFJ => Clause_17045_MfjSplitTax(ti, singleThresholds, singleRates, mfjRoundingMode)
    case QSS => Clause_17045_MfjSplitTax(ti, singleThresholds, singleRates, mfjRoundingMode)
  }

  // ca-540-face-2025::sec::face-page-2::b02 — Line 19: taxable income floor at 0.
  function Clause_540_Face_Line19_TaxableIncome(line17CaAgi: Dollars, line18Deduction: Dollars): Dollars {
    Pos(line17CaAgi - line18Deduction)
  }

  // ca-rtc-2025::sec::s17048::a & ca-540-inst-2025::sec::line-31-tax::b01
  // R&TC § 17048(a) imposes the FTB Tax Table "in lieu of" § 17041 for individuals with
  // 0 < taxableIncome <= $100,000. The § 17041 Tax Rate Schedules govern taxableIncome > $100,000
  // (and agree trivially at taxableIncome <= 0, where both yield $0).
  predicate Clause_17048_InRateScheduleScope(ti: Dollars) {
    ti <= 0 || ti > TAX_TABLE_MAX_TAXABLE_INCOME
  }

  // ca-540-inst-2025::sec::line-31-tax::b01 — Tax Table vs Tax Rate Schedule threshold.
  predicate Clause_540_Inst_Line31_UsesTaxTable(ti: Dollars) {
    ti <= TAX_TABLE_MAX_TAXABLE_INCOME
  }

  predicate Clause_540_Inst_Line31_UsesTaxRateSchedule(ti: Dollars) {
    ti > TAX_TABLE_MAX_TAXABLE_INCOME
  }

  // ca-540-inst-2025::sec::line-31-tax::b01 — FTB 3800 kiddie tax applicability indicator.
  predicate Clause_540_Inst_Line31_Ftb3800Applies(
    childAgeOnJan1NextYear: int,
    isFullTimeStudent: bool,
    childUnearnedIncome: Dollars
  ) {
    ((childAgeOnJan1NextYear <= 18) || (isFullTimeStudent && childAgeOnJan1NextYear < 24)) &&
    childUnearnedIncome > FTB_3800_UNEARNED_INCOME_THRESHOLD
  }

  // ca-540-inst-2025::sec::line-31-tax::b01 — FTB 3803 parent election income bounds.
  predicate Clause_540_Inst_Line31_Ftb3803Eligible(childInterestAndDividends: Dollars) {
    childInterestAndDividends > FTB_3803_MIN_EXCLUSIVE &&
    childInterestAndDividends < FTB_3803_MAX_EXCLUSIVE
  }

  // ca-540-face-2025::sec::face-page-2::b02 — Line 32 exemption credit phaseout trigger.
  predicate Clause_540_Face_Line32_PhaseoutTriggered(federalAgi: Dollars) {
    federalAgi > EXEMPTION_CREDIT_AGI_THRESHOLD
  }

  // ca-540-inst-2025::sec::line-31-tax::b01 & b02 — Base bracket/table/FTB-3800 tax.
  function ExpectedBaseTax(f: Facts, p: Policy): Dollars
    requires ValidFacts(f)
  {
    var ti := Clause_540_Face_Line19_TaxableIncome(f.line17CaAgi, f.line18Deduction);
    if f.usesFtb3800 then
      f.ftb3800ComputedTax
    else if p.tableMethodRule == UseTaxTableWhenAtMost100k && Clause_540_Inst_Line31_UsesTaxTable(ti) then
      f.taxTableTax
    else
      var sT := Clause_17041_h_ActiveSingleThresholds(f, p);
      var sR := ActiveSingleRates(f, p);
      var hT := Clause_17041_h_ActiveHohThresholds(f, p);
      var hR := ActiveHohRates(f, p);
      assert ValidBracketTable(sT, sR) by {
        if p.indexingRule == UseLiteralUnindexedBrackets {
          assert sT == StatutoryBaseSingleThresholds();
        }
      }
      assert ValidBracketTable(hT, hR) by {
        if p.indexingRule == UseLiteralUnindexedBrackets {
          assert hT == StatutoryBaseHohThresholds();
        }
      }
      Clause_17041_RateScheduleTax(ti, f.filingStatus, sT, sR, hT, hR, p.mfjRoundingMode)
  }

  // ca-540-inst-2025::sec::line-31-tax::b02 — Line 31 = base tax + FTB 3803 line 9 tax.
  function Clause_540_Inst_Line31_TotalTax(baseTax: Dollars, ftb3803Line9Tax: Dollars): Dollars {
    baseTax + ftb3803Line9Tax
  }

  // ca-540-face-2025::sec::face-page-2::b02 — Line 33: max(0, line 31 - line 32).
  function Clause_540_Face_Line33_TaxAfterExemptions(line31Tax: Dollars, line32Credits: Dollars): Dollars {
    Pos(line31Tax - line32Credits)
  }

  // ca-540-face-2025::sec::face-page-2::b02 — Line 35: line 33 + line 34.
  function Clause_540_Face_Line35_TotalTax(line33Tax: Dollars, line34OtherTax: Dollars): Dollars {
    line33Tax + line34OtherTax
  }

  // =========================================================================
  // Declarative Return Specification & Executable Checker
  // =========================================================================

  predicate ReturnObeys_CA_RTC_17041(f: Facts, p: Policy, r: ReturnSnapshot) {
    && ValidFacts(f)
    && var ti := Clause_540_Face_Line19_TaxableIncome(f.line17CaAgi, f.line18Deduction);
    && ((!f.usesFtb3800 && p.tableMethodRule == UseExactRateSchedule) ==> Clause_17048_InRateScheduleScope(ti))
    && var expectedBase := ExpectedBaseTax(f, p);
    && var expectedLine31 := Clause_540_Inst_Line31_TotalTax(expectedBase, f.ftb3803Line9Tax);
    && var expectedLine33 := Clause_540_Face_Line33_TaxAfterExemptions(expectedLine31, f.line32ExemptionCredits);
    && var expectedLine35 := Clause_540_Face_Line35_TotalTax(expectedLine33, f.line34OtherTax);
    && r.line19TaxableIncome == ti
    && r.usesTaxTable == Clause_540_Inst_Line31_UsesTaxTable(ti)
    && r.usesTaxRateSchedule == Clause_540_Inst_Line31_UsesTaxRateSchedule(ti)
    && r.line31BaseBracketTax == expectedBase
    && r.line31TotalTax == expectedLine31
    && r.line32PhaseoutTriggered == Clause_540_Face_Line32_PhaseoutTriggered(f.federalAgi)
    && r.line33TaxAfterExemptions == expectedLine33
    && r.line35TotalTax == expectedLine35
    && (f.usesFtb3800 ==> Clause_540_Inst_Line31_Ftb3800Applies(f.childAgeOnJan1NextYear, f.childIsFullTimeStudent, f.childUnearnedIncome))
    && (f.ftb3803Line9Tax > 0 ==> Clause_540_Inst_Line31_Ftb3803Eligible(f.childInterestAndDividends))
  }

  function CheckEq(
    clause: string,
    reason: string,
    expected: Dollars,
    actual: Dollars
  ): seq<ClauseViolation> {
    if expected == actual then []
    else [ClauseViolation("CA RTC 17041", clause, reason, expected, actual)]
  }

  function CheckCond(
    ok: bool,
    clause: string,
    reason: string,
    expected: Dollars,
    actual: Dollars
  ): seq<ClauseViolation> {
    if ok then []
    else [ClauseViolation("CA RTC 17041", clause, reason, expected, actual)]
  }

  function Check_CA_RTC_17041(f: Facts, p: Policy, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_CA_RTC_17041(f, p, r)| == 0 ==> ReturnObeys_CA_RTC_17041(f, p, r)
    ensures ReturnObeys_CA_RTC_17041(f, p, r) ==> |Check_CA_RTC_17041(f, p, r)| == 0
  {
    if !ValidFacts(f) then
      [ClauseViolation(
        "CA RTC 17041",
        "ValidFacts",
        "Invalid bracket table or negative required input fact",
        1,
        0
      )]
    else
      var ti := Clause_540_Face_Line19_TaxableIncome(f.line17CaAgi, f.line18Deduction);
      if !f.usesFtb3800 && p.tableMethodRule == UseExactRateSchedule && !Clause_17048_InRateScheduleScope(ti) then
        [ClauseViolation(
          "CA R&TC § 17048(a)",
          "Clause_17048_InRateScheduleScope",
          "Taxable income in (0, $100,000] is governed by R&TC § 17048(a) FTB Tax Table in lieu of § 17041 Tax Rate Schedules",
          TAX_TABLE_MAX_TAXABLE_INCOME,
          ti
        )]
      else
        var expectedBase := ExpectedBaseTax(f, p);
        var expectedLine31 := Clause_540_Inst_Line31_TotalTax(expectedBase, f.ftb3803Line9Tax);
        var expectedLine33 := Clause_540_Face_Line33_TaxAfterExemptions(expectedLine31, f.line32ExemptionCredits);
        var expectedLine35 := Clause_540_Face_Line35_TotalTax(expectedLine33, f.line34OtherTax);
        var expTable := Clause_540_Inst_Line31_UsesTaxTable(ti);
        var expSched := Clause_540_Inst_Line31_UsesTaxRateSchedule(ti);
        var expPhaseout := Clause_540_Face_Line32_PhaseoutTriggered(f.federalAgi);
        var ftb3800Ok := f.usesFtb3800 ==> Clause_540_Inst_Line31_Ftb3800Applies(f.childAgeOnJan1NextYear, f.childIsFullTimeStudent, f.childUnearnedIncome);
        var ftb3803Ok := f.ftb3803Line9Tax > 0 ==> Clause_540_Inst_Line31_Ftb3803Eligible(f.childInterestAndDividends);
        CheckEq("face-page-2::b02:line19", "Line 19 taxable income must equal max(0, line 17 - line 18)", ti, r.line19TaxableIncome) +
        CheckCond(r.usesTaxTable == expTable, "line-31-tax::b01:taxTable", "Tax Table flag must be true iff line 19 <= $100,000", if expTable then 1 else 0, if r.usesTaxTable then 1 else 0) +
        CheckCond(r.usesTaxRateSchedule == expSched, "line-31-tax::b01:rateSchedule", "Tax Rate Schedule flag must be true iff line 19 > $100,000", if expSched then 1 else 0, if r.usesTaxRateSchedule then 1 else 0) +
        CheckEq("s17041:line31Base", "Line 31 base bracket/table tax mismatch", expectedBase, r.line31BaseBracketTax) +
        CheckEq("line-31-tax::b02:line31", "Line 31 total tax must equal base tax + FTB 3803 line 9 tax", expectedLine31, r.line31TotalTax) +
        CheckCond(r.line32PhaseoutTriggered == expPhaseout, "face-page-2::b02:line32Phaseout", "Line 32 exemption credit phaseout flag must match federal AGI > $252,203", if expPhaseout then 1 else 0, if r.line32PhaseoutTriggered then 1 else 0) +
        CheckEq("face-page-2::b02:line33", "Line 33 must equal max(0, line 31 - line 32)", expectedLine33, r.line33TaxAfterExemptions) +
        CheckEq("face-page-2::b02:line35", "Line 35 must equal line 33 + line 34", expectedLine35, r.line35TotalTax) +
        CheckCond(ftb3800Ok, "line-31-tax::b01:ftb3800", "FTB 3800 kiddie tax requires child age <= 18 (or student < 24) and unearned income > $2,700", 1, 0) +
        CheckCond(ftb3803Ok, "line-31-tax::b01:ftb3803", "FTB 3803 parent election requires child interest & dividends > $1,350 and < $13,500", 1, 0)
  }

  function Check_CA_RTC_17041_Default(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_CA_RTC_17041_Default(f, r)| == 0 <==> ReturnObeys_CA_RTC_17041(f, DEFAULT_POLICY(), r)
  {
    Check_CA_RTC_17041(f, DEFAULT_POLICY(), r)
  }

  // =========================================================================
  // Statutory Subdivision Coverage & Compiled Citations
  // =========================================================================

  function ClauseCitations(): seq<TaxCore.ClauseCitation> {
    [
      ClauseCitation("Clause_17041_a2_c2_SurchargeBps", [
        CaSourceIds.CA_RTC_s17041__a,
        CaSourceIds.CA_RTC_s17041__c_2
      ]),
      ClauseCitation("Clause_17045_MfjSplitTax", [
        CaSourceIds.CA_RTC_s17041__a
      ]),
      ClauseCitation("Clause_17041_h_ActiveSingleThresholds", [
        CaSourceIds.CA_RTC_s17041__a,
        CaSourceIds.CA_RTC_s17041__h
      ]),
      ClauseCitation("Clause_17041_h_ActiveHohThresholds", [
        CaSourceIds.CA_RTC_s17041__c_1,
        CaSourceIds.CA_RTC_s17041__h
      ]),
      ClauseCitation("Clause_17041_RateScheduleTax", [
        CaSourceIds.CA_RTC_s17041__a,
        CaSourceIds.CA_RTC_s17041__c_1,
        CaSourceIds.CA_RTC_s17041__h
      ]),
      ClauseCitation("Clause_540_Face_Line19_TaxableIncome", [
        CaSourceIds.CORPUS_ca_540_face_2025__face_page_2__b02
      ]),
      ClauseCitation("Clause_17048_InRateScheduleScope", [
        CaSourceIds.CA_RTC_s17048__a,
        CaSourceIds.CORPUS_ca_540_inst_2025__line_31_tax__b01
      ]),
      ClauseCitation("Clause_540_Inst_Line31_UsesTaxTable", [
        CaSourceIds.CA_RTC_s17048__a,
        CaSourceIds.CORPUS_ca_540_inst_2025__line_31_tax__b01
      ]),
      ClauseCitation("Clause_540_Inst_Line31_UsesTaxRateSchedule", [
        CaSourceIds.CA_RTC_s17048__a,
        CaSourceIds.CORPUS_ca_540_inst_2025__line_31_tax__b01
      ]),
      ClauseCitation("Clause_540_Inst_Line31_Ftb3800Applies", [
        CaSourceIds.CA_RTC_s17041__g,
        CaSourceIds.CORPUS_ca_540_inst_2025__line_31_tax__b01
      ]),
      ClauseCitation("Clause_540_Inst_Line31_Ftb3803Eligible", [
        CaSourceIds.CA_RTC_s17041__g,
        CaSourceIds.CORPUS_ca_540_inst_2025__line_31_tax__b01
      ]),
      ClauseCitation("Clause_540_Face_Line32_PhaseoutTriggered", [
        CaSourceIds.CORPUS_ca_540_face_2025__face_page_2__b02
      ]),
      ClauseCitation("Clause_540_Inst_Line31_TotalTax", [
        CaSourceIds.CORPUS_ca_540_inst_2025__line_31_tax__b02
      ]),
      ClauseCitation("Clause_540_Face_Line33_TaxAfterExemptions", [
        CaSourceIds.CORPUS_ca_540_face_2025__face_page_2__b02
      ]),
      ClauseCitation("Clause_540_Face_Line35_TotalTax", [
        CaSourceIds.CORPUS_ca_540_face_2025__face_page_2__b02
      ])
    ]
  }

  function Coverage(): TaxCore.ModuleCoverage {
    ModuleCoverage(
      moduleName := "CA_RTC_17041_TaxBrackets",
      coveredSections := [CaSourceIds.SEC_CA_RTC_s17041, CaSourceIds.SEC_CA_RTC_s17048],
      clauseCitations := ClauseCitations(),
      outOfScope := [
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17041__b, "Nonresident and part-year resident non-HOH California Method tax is covered by sibling module CA_RTC_17041_NR_NonresidentRatio."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17041__d, "Nonresident and part-year resident Head of Household tax is covered by sibling module CA_RTC_17041_NR_NonresidentRatio."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17041__e, "Estates, trusts, and common trust funds file Form 541 outside individual Form 540 scope."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17041__f, "Legal characterization declaring that Personal Income Tax is not a surtax has no numeric calculation."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17041__i_1, "Nonresident and part-year resident California-source taxable income definition is covered by sibling module CA_RTC_17041_NR_NonresidentRatio."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17041__i_2, "Nonresident prior-year NOL sourcing restriction is outside resident Form 540 rate-schedule computation."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17041__i_3, "Nonresident carryover and suspended-loss sourcing rule is outside resident Form 540 rate-schedule computation."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17048__b, "Tax Table exceptions for § 17504(b) lump-sum distributions, short-year IRC § 443(a)(1) returns, and estates/trusts are outside calendar-year individual Form 540 scope.")
      ]
    )
  }

  // =========================================================================
  // Machine-Checked Z3 Theorems (Lemmas)
  // =========================================================================

  // 1. Uniqueness (no loophole)
  lemma ReturnUniqueness(f: Facts, p: Policy, r1: ReturnSnapshot, r2: ReturnSnapshot)
    requires ReturnObeys_CA_RTC_17041(f, p, r1)
    requires ReturnObeys_CA_RTC_17041(f, p, r2)
    ensures r1 == r2
  {}

  // 2. Non-negativity
  lemma BracketSliceTaxRawNonNeg(
    income: Dollars,
    lo: Dollars,
    hasHi: bool,
    hi: Dollars,
    rateBps: BasisPoints
  )
    requires (!hasHi || lo < hi) && rateBps >= 0
    ensures BracketSliceTaxRaw(income, lo, hasHi, hi, rateBps) >= 0
  {}

  lemma ProgressiveTaxRawFromNonNeg(
    income: Dollars,
    thresholds: seq<Dollars>,
    rates: seq<BasisPoints>,
    idx: nat
  )
    requires ValidBracketTable(thresholds, rates)
    requires idx <= |thresholds|
    ensures ProgressiveTaxRawFrom(income, thresholds, rates, idx) >= 0
    decreases |thresholds| - idx
  {
    if idx < |thresholds| {
      ProgressiveTaxRawFromNonNeg(income, thresholds, rates, idx + 1);
    }
  }

  lemma ProgressiveTaxDollarsNonNeg(
    income: Dollars,
    thresholds: seq<Dollars>,
    rates: seq<BasisPoints>
  )
    requires ValidBracketTable(thresholds, rates)
    ensures ProgressiveTaxDollars(income, thresholds, rates) >= 0
  {
    ProgressiveTaxRawFromNonNeg(Pos(income), thresholds, rates, 0);
    RoundRatioNonNeg(ProgressiveTaxRaw(income, thresholds, rates), BPS_DENOM);
  }

  lemma ReturnLinesNonNeg(f: Facts, p: Policy, r: ReturnSnapshot)
    requires ReturnObeys_CA_RTC_17041(f, p, r)
    ensures r.line19TaxableIncome >= 0
    ensures r.line31BaseBracketTax >= 0
    ensures r.line31TotalTax >= 0
    ensures r.line33TaxAfterExemptions >= 0
    ensures r.line35TotalTax >= 0
  {
    var sT := Clause_17041_h_ActiveSingleThresholds(f, p);
    var sR := ActiveSingleRates(f, p);
    var hT := Clause_17041_h_ActiveHohThresholds(f, p);
    var hR := ActiveHohRates(f, p);
    if p.indexingRule == UseLiteralUnindexedBrackets {
      assert sT == StatutoryBaseSingleThresholds();
      assert hT == StatutoryBaseHohThresholds();
    }
    var ti := Clause_540_Face_Line19_TaxableIncome(f.line17CaAgi, f.line18Deduction);
    ProgressiveTaxDollarsNonNeg(ti, sT, sR);
    ProgressiveTaxDollarsNonNeg(ti, hT, hR);
    DoubleThresholdsPreservesValid(sT, sR);
    ProgressiveTaxDollarsNonNeg(ti, DoubleThresholds(sT), sR);
    ProgressiveTaxDollarsNonNeg(RoundRatio(ti, 2), sT, sR);
  }

  // 3. Statutory Upper Bound (tax <= income * topRate for non-decreasing rates)
  lemma ProgressiveTaxRawFromUpperBound(
    income: Dollars,
    thresholds: seq<Dollars>,
    rates: seq<BasisPoints>,
    idx: nat,
    maxRate: BasisPoints
  )
    requires ValidBracketTable(thresholds, rates)
    requires idx <= |thresholds|
    requires maxRate >= 0
    requires forall i :: idx <= i < |rates| ==> rates[i] <= maxRate
    ensures ProgressiveTaxRawFrom(income, thresholds, rates, idx) <=
      (if idx < |thresholds| && income > thresholds[idx] then (income - thresholds[idx]) * maxRate else 0)
    decreases |thresholds| - idx
  {
    if idx < |thresholds| {
      ProgressiveTaxRawFromUpperBound(income, thresholds, rates, idx + 1, maxRate);
      var lo := thresholds[idx];
      var hasHi := idx + 1 < |thresholds|;
      var hi := if hasHi then thresholds[idx + 1] else 0;
      if income <= lo {
        if hasHi {
          assert lo < hi;
          assert income <= hi;
        }
      } else {
        var upper := if hasHi && income > hi then hi else income;
        assert upper >= lo;
        assert (upper - lo) * rates[idx] <= (upper - lo) * maxRate;
        if hasHi && income > hi {
          assert upper == hi;
          assert (upper - lo) * maxRate + (income - hi) * maxRate == (income - lo) * maxRate;
        } else {
          assert upper == income;
        }
      }
    }
  }

  lemma NonDecreasingRatesBoundedByLast(rates: seq<BasisPoints>, i: nat)
    requires |rates| >= 1 && IsNonDecreasingRates(rates) && i < |rates|
    ensures rates[i] <= rates[|rates| - 1]
    decreases |rates| - 1 - i
  {
    if i < |rates| - 1 {
      NonDecreasingRatesBoundedByLast(rates, i + 1);
    }
  }

  lemma ProgressiveTaxDollarsUpperBound(
    income: Dollars,
    thresholds: seq<Dollars>,
    rates: seq<BasisPoints>
  )
    requires ValidBracketTable(thresholds, rates)
    requires IsNonDecreasingRates(rates)
    ensures ProgressiveTaxDollars(income, thresholds, rates) <=
      RoundRatio(Pos(income) * rates[|rates| - 1], BPS_DENOM)
  {
    var maxRate := rates[|rates| - 1];
    forall i | 0 <= i < |rates|
      ensures rates[i] <= maxRate
    {
      NonDecreasingRatesBoundedByLast(rates, i);
    }
    ProgressiveTaxRawFromUpperBound(Pos(income), thresholds, rates, 0, maxRate);
    RoundRatioMonotone(ProgressiveTaxRaw(income, thresholds, rates), Pos(income) * maxRate, BPS_DENOM);
  }

  // 4. Monotonicity in taxable income
  lemma BracketSliceTaxRawMonotone(
    inc1: Dollars,
    inc2: Dollars,
    lo: Dollars,
    hasHi: bool,
    hi: Dollars,
    rateBps: BasisPoints
  )
    requires inc1 <= inc2 && (!hasHi || lo < hi) && rateBps >= 0
    ensures BracketSliceTaxRaw(inc1, lo, hasHi, hi, rateBps) <=
            BracketSliceTaxRaw(inc2, lo, hasHi, hi, rateBps)
  {}

  lemma ProgressiveTaxRawFromMonotone(
    inc1: Dollars,
    inc2: Dollars,
    thresholds: seq<Dollars>,
    rates: seq<BasisPoints>,
    idx: nat
  )
    requires ValidBracketTable(thresholds, rates)
    requires inc1 <= inc2 && idx <= |thresholds|
    ensures ProgressiveTaxRawFrom(inc1, thresholds, rates, idx) <=
            ProgressiveTaxRawFrom(inc2, thresholds, rates, idx)
    decreases |thresholds| - idx
  {
    if idx < |thresholds| {
      BracketSliceTaxRawMonotone(inc1, inc2, thresholds[idx], idx + 1 < |thresholds|, if idx + 1 < |thresholds| then thresholds[idx + 1] else 0, rates[idx]);
      ProgressiveTaxRawFromMonotone(inc1, inc2, thresholds, rates, idx + 1);
    }
  }

  lemma ProgressiveTaxDollarsMonotone(
    inc1: Dollars,
    inc2: Dollars,
    thresholds: seq<Dollars>,
    rates: seq<BasisPoints>
  )
    requires ValidBracketTable(thresholds, rates)
    requires inc1 <= inc2
    ensures ProgressiveTaxDollars(inc1, thresholds, rates) <=
            ProgressiveTaxDollars(inc2, thresholds, rates)
  {
    ProgressiveTaxRawFromMonotone(Pos(inc1), Pos(inc2), thresholds, rates, 0);
    RoundRatioMonotone(
      ProgressiveTaxRaw(inc1, thresholds, rates),
      ProgressiveTaxRaw(inc2, thresholds, rates),
      BPS_DENOM
    );
  }

  lemma RateScheduleTaxMonotone(
    ti1: Dollars,
    ti2: Dollars,
    status: FilingStatus,
    singleThresholds: seq<Dollars>,
    singleRates: seq<BasisPoints>,
    hohThresholds: seq<Dollars>,
    hohRates: seq<BasisPoints>,
    mfjRoundingMode: MfjRoundingMode
  )
    requires ValidBracketTable(singleThresholds, singleRates)
    requires ValidBracketTable(hohThresholds, hohRates)
    requires ti1 <= ti2
    ensures Clause_17041_RateScheduleTax(ti1, status, singleThresholds, singleRates, hohThresholds, hohRates, mfjRoundingMode) <=
            Clause_17041_RateScheduleTax(ti2, status, singleThresholds, singleRates, hohThresholds, hohRates, mfjRoundingMode)
  {
    match status
    case Single => ProgressiveTaxDollarsMonotone(ti1, ti2, singleThresholds, singleRates);
    case MFS => ProgressiveTaxDollarsMonotone(ti1, ti2, singleThresholds, singleRates);
    case HOH => ProgressiveTaxDollarsMonotone(ti1, ti2, hohThresholds, hohRates);
    case MFJ =>
      DoubleThresholdsPreservesValid(singleThresholds, singleRates);
      ProgressiveTaxDollarsMonotone(Pos(ti1), Pos(ti2), DoubleThresholds(singleThresholds), singleRates);
      RoundRatioMonotone(Pos(ti1), Pos(ti2), 2);
      ProgressiveTaxDollarsMonotone(RoundRatio(Pos(ti1), 2), RoundRatio(Pos(ti2), 2), singleThresholds, singleRates);
    case QSS =>
      DoubleThresholdsPreservesValid(singleThresholds, singleRates);
      ProgressiveTaxDollarsMonotone(Pos(ti1), Pos(ti2), DoubleThresholds(singleThresholds), singleRates);
      RoundRatioMonotone(Pos(ti1), Pos(ti2), 2);
      ProgressiveTaxDollarsMonotone(RoundRatio(Pos(ti1), 2), RoundRatio(Pos(ti2), 2), singleThresholds, singleRates);
  }

  // 5. Indexing (§ 17041(h)) preserves strict monotonicity for non-negative CPI change
  lemma IndexBracketStrictlyIncreasing(a: Dollars, b: Dollars, cpiPctChangeBps: BasisPoints)
    requires a < b && cpiPctChangeBps >= 0
    ensures IndexBracket_17041h(a, cpiPctChangeBps) <
            IndexBracket_17041h(b, cpiPctChangeBps)
  {
    var fac := InflationFactorNumerator_17041h(cpiPctChangeBps);
    assert fac >= BPS_DENOM;
    assert (b - a) >= 1;
    assert b * fac - a * fac == (b - a) * fac;
    assert b * fac - a * fac >= BPS_DENOM;
    var na := 2 * (a * fac) + BPS_DENOM;
    var nb := 2 * (b * fac) + BPS_DENOM;
    var k := 2 * BPS_DENOM;
    assert nb - na >= k;
    var qa := na / k;
    var qb := nb / k;
    assert qa * k + na % k == na;
    assert qb * k + nb % k == nb;
    assert 0 <= na % k < k && 0 <= nb % k < k;
    if qb <= qa {
      assert (qa - qb) * k >= 0;
      assert na - nb == (qa - qb) * k + (na % k - nb % k) > -k;
      assert false;
    }
  }

  lemma IndexThresholdsPreservesValid(
    thresholds: seq<Dollars>,
    rates: seq<BasisPoints>,
    cpiPctChangeBps: BasisPoints
  )
    requires ValidBracketTable(thresholds, rates)
    requires cpiPctChangeBps >= 0
    ensures ValidBracketTable(IndexThresholds_17041h(thresholds, cpiPctChangeBps), rates)
  {
    var idxT := IndexThresholds_17041h(thresholds, cpiPctChangeBps);
    assert idxT[0] == IndexBracket_17041h(0, cpiPctChangeBps) == 0;
    forall i | 0 <= i < |thresholds| - 1
      ensures idxT[i] < idxT[i + 1]
    {
      IndexBracketStrictlyIncreasing(thresholds[i], thresholds[i + 1], cpiPctChangeBps);
    }
  }

  // 6. Exact equivalence between ProgressiveTaxRaw and verbatim packet tables
  lemma ProgressiveMatchesStatutorySingle(income: Dollars)
    ensures ProgressiveTaxRaw(income, StatutoryBaseSingleThresholds(), CaStatutorySixRatesBps()) ==
            StatutoryBaseSingleRawTax(income)
  {}

  lemma ProgressiveMatchesStatutoryHoh(income: Dollars)
    ensures ProgressiveTaxRaw(income, StatutoryBaseHohThresholds(), CaStatutorySixRatesBps()) ==
            StatutoryBaseHohRawTax(income)
  {}

  // 7. MFJ / QSS 2x split-income scaling (§ 17045) & filing-status symmetries
  lemma DoubleSliceTaxRaw(
    x: Dollars,
    lo: Dollars,
    hasHi: bool,
    hi: Dollars,
    rateBps: BasisPoints
  )
    ensures BracketSliceTaxRaw(2 * x, 2 * lo, hasHi, 2 * hi, rateBps) ==
            2 * BracketSliceTaxRaw(x, lo, hasHi, hi, rateBps)
  {}

  lemma ProgressiveTaxRawFromDouble(
    x: Dollars,
    thresholds: seq<Dollars>,
    rates: seq<BasisPoints>,
    idx: nat
  )
    requires ValidBracketTable(thresholds, rates)
    requires idx <= |thresholds|
    ensures ProgressiveTaxRawFrom(2 * x, DoubleThresholds(thresholds), rates, idx) ==
            2 * ProgressiveTaxRawFrom(x, thresholds, rates, idx)
    decreases |thresholds| - idx
  {
    DoubleThresholdsPreservesValid(thresholds, rates);
    if idx < |thresholds| {
      var lo := thresholds[idx];
      var hasHi := idx + 1 < |thresholds|;
      var hi := if hasHi then thresholds[idx + 1] else 0;
      DoubleSliceTaxRaw(x, lo, hasHi, hi, rates[idx]);
      ProgressiveTaxRawFromDouble(x, thresholds, rates, idx + 1);
    }
  }

  lemma MfjIncomeSplittingExactRaw(
    x: Dollars,
    singleThresholds: seq<Dollars>,
    singleRates: seq<BasisPoints>
  )
    requires ValidBracketTable(singleThresholds, singleRates)
    requires x >= 0
    ensures ProgressiveTaxRaw(2 * x, DoubleThresholds(singleThresholds), singleRates) ==
            2 * ProgressiveTaxRaw(x, singleThresholds, singleRates)
  {
    DoubleThresholdsPreservesValid(singleThresholds, singleRates);
    ProgressiveTaxRawFromDouble(x, singleThresholds, singleRates, 0);
  }

  lemma MfjIncomeSplittingRoundedBound(
    x: Dollars,
    singleThresholds: seq<Dollars>,
    singleRates: seq<BasisPoints>
  )
    requires ValidBracketTable(singleThresholds, singleRates)
    requires x >= 0
    ensures -1 <=
      Clause_17045_MfjSplitTax(2 * x, singleThresholds, singleRates, TaxOnDoubledThresholds) -
      2 * ProgressiveTaxDollars(x, singleThresholds, singleRates) <= 1
  {
    DoubleThresholdsPreservesValid(singleThresholds, singleRates);
    MfjIncomeSplittingExactRaw(x, singleThresholds, singleRates);
    var raw := ProgressiveTaxRaw(x, singleThresholds, singleRates);
    var q := raw / BPS_DENOM;
    var rem := raw % BPS_DENOM;
    assert raw == q * BPS_DENOM + rem;
    assert 0 <= rem < BPS_DENOM;
    var singleRound := RoundRatio(raw, BPS_DENOM);
    var doubleRound := RoundRatio(2 * raw, BPS_DENOM);
    assert singleRound == (2 * raw + BPS_DENOM) / (2 * BPS_DENOM);
    assert doubleRound == (4 * raw + BPS_DENOM) / (2 * BPS_DENOM);
    if rem < 2500 {
      assert singleRound == q && doubleRound == 2 * q;
    } else if rem < 5000 {
      assert singleRound == q && doubleRound == 2 * q + 1;
    } else if rem < 7500 {
      assert singleRound == q + 1 && doubleRound == 2 * q + 1;
    } else {
      assert singleRound == q + 1 && doubleRound == 2 * q + 2;
    }
  }

  lemma MfjSameAsQss(
    ti: Dollars,
    singleThresholds: seq<Dollars>,
    singleRates: seq<BasisPoints>,
    hohThresholds: seq<Dollars>,
    hohRates: seq<BasisPoints>,
    mode: MfjRoundingMode
  )
    requires ValidBracketTable(singleThresholds, singleRates)
    requires ValidBracketTable(hohThresholds, hohRates)
    ensures Clause_17041_RateScheduleTax(ti, MFJ, singleThresholds, singleRates, hohThresholds, hohRates, mode) ==
            Clause_17041_RateScheduleTax(ti, QSS, singleThresholds, singleRates, hohThresholds, hohRates, mode)
  {}

  lemma MfsSameAsSingle(
    ti: Dollars,
    singleThresholds: seq<Dollars>,
    singleRates: seq<BasisPoints>,
    hohThresholds: seq<Dollars>,
    hohRates: seq<BasisPoints>,
    mode: MfjRoundingMode
  )
    requires ValidBracketTable(singleThresholds, singleRates)
    requires ValidBracketTable(hohThresholds, hohRates)
    ensures Clause_17041_RateScheduleTax(ti, MFS, singleThresholds, singleRates, hohThresholds, hohRates, mode) ==
            Clause_17041_RateScheduleTax(ti, Single, singleThresholds, singleRates, hohThresholds, hohRates, mode)
  {}

  // 8. R&TC § 17048(a) in-module Tax Table scope boundary proofs:
  //    Strictly positive taxable income <= $100,000 is rejected by Check_CA_RTC_17041
  //    under UseExactRateSchedule (unless FTB 3800 applies); taxable income <= 0 is in scope.
  lemma Lemma_ZeroTaxableIncomeInRateScheduleScope(ti: Dollars)
    requires ti <= 0
    ensures Clause_17048_InRateScheduleScope(ti)
  {}

  lemma Lemma_AtMost100kOutOfRateScheduleScope(f: Facts, p: Policy, r: ReturnSnapshot)
    requires ValidFacts(f)
    requires !f.usesFtb3800
    requires p.tableMethodRule == UseExactRateSchedule
    requires 0 < Clause_540_Face_Line19_TaxableIncome(f.line17CaAgi, f.line18Deduction) <= TAX_TABLE_MAX_TAXABLE_INCOME
    ensures !Clause_17048_InRateScheduleScope(Clause_540_Face_Line19_TaxableIncome(f.line17CaAgi, f.line18Deduction))
    ensures !ReturnObeys_CA_RTC_17041(f, p, r)
    ensures |Check_CA_RTC_17041(f, p, r)| > 0
  {}

  // =========================================================================
  // Divergence & Boundary Lemmas for Every RuleChoice
  // =========================================================================

  // CA17041-INDEXING: divergence at $10,000 when indexed first bracket is $10,000 vs unindexed $3,650
  lemma IndexingPoliciesDiverge(f: Facts, pBase: Policy)
    requires ValidFacts(f)
    requires !f.usesFtb3800
    requires f.taxYear == 2025
    requires f.filingStatus == Single
    requires f.line17CaAgi == 10000 && f.line18Deduction == 0
    requires f.indexedSingleThresholds == [0, 10000, 20000, 30000, 40000, 50000]
    requires f.indexedSingleRates == CaStatutorySixRatesBps()
    requires pBase.tableMethodRule == UseExactRateSchedule
    requires pBase.surchargeMode == ApplySurchargeOnly2009To2010
    ensures ExpectedBaseTax(f, pBase.(indexingRule := UseFtbIndexedBrackets)) !=
            ExpectedBaseTax(f, pBase.(indexingRule := UseLiteralUnindexedBrackets))
  {
    var sur := Clause_17041_a2_c2_SurchargeBps(2025, ApplySurchargeOnly2009To2010);
    assert sur == 0;
    var rIdx := ApplyRateSurcharge(f.indexedSingleRates, 0);
    assert rIdx == f.indexedSingleRates;
    ZeroTailRawTax(10000, f.indexedSingleThresholds, rIdx, 1);
    assert ProgressiveTaxRaw(10000, f.indexedSingleThresholds, rIdx) == 1000000;
    var taxIdx := ExpectedBaseTax(f, pBase.(indexingRule := UseFtbIndexedBrackets));
    assert taxIdx == 100;
    var rBase := ApplyRateSurcharge(CaStatutorySixRatesBps(), 0);
    assert rBase == CaStatutorySixRatesBps();
    ProgressiveMatchesStatutorySingle(10000);
    var taxBase := ExpectedBaseTax(f, pBase.(indexingRule := UseLiteralUnindexedBrackets));
    assert taxBase == 191;
  }

  // CA17041-INDEXING: boundary — below both first thresholds (when rates match), both yield 1%
  lemma IndexingPoliciesAgreeBelowFirstThreshold(
    f: Facts,
    pBase: Policy
  )
    requires ValidFacts(f)
    requires !f.usesFtb3800
    requires f.filingStatus == Single
    requires pBase.tableMethodRule == UseExactRateSchedule
    requires Clause_540_Face_Line19_TaxableIncome(f.line17CaAgi, f.line18Deduction) <= 3650
    requires |f.indexedSingleThresholds| >= 2 && f.indexedSingleThresholds[1] >= 3650
    requires f.indexedSingleRates[0] == 100
    ensures ExpectedBaseTax(f, pBase.(indexingRule := UseFtbIndexedBrackets)) ==
            ExpectedBaseTax(f, pBase.(indexingRule := UseLiteralUnindexedBrackets))
  {
    var ti := Clause_540_Face_Line19_TaxableIncome(f.line17CaAgi, f.line18Deduction);
    var sur := Clause_17041_a2_c2_SurchargeBps(f.taxYear, pBase.surchargeMode);
    var rIdx := ApplyRateSurcharge(f.indexedSingleRates, sur);
    var rBase := ApplyRateSurcharge(CaStatutorySixRatesBps(), sur);
    assert rIdx[0] == 100 + sur == rBase[0];
    assert ti <= f.indexedSingleThresholds[1];
    assert ti <= 3650;
    ZeroTailRawTax(ti, f.indexedSingleThresholds, rIdx, 1);
    ZeroTailRawTax(ti, StatutoryBaseSingleThresholds(), rBase, 1);
  }

  lemma ZeroTailRawTax(
    income: Dollars,
    thresholds: seq<Dollars>,
    rates: seq<BasisPoints>,
    idx: nat
  )
    requires ValidBracketTable(thresholds, rates)
    requires idx <= |thresholds|
    requires idx < |thresholds| ==> income <= thresholds[idx]
    ensures ProgressiveTaxRawFrom(income, thresholds, rates, idx) == 0
    decreases |thresholds| - idx
  {
    if idx < |thresholds| {
      ZeroTailRawTax(income, thresholds, rates, idx + 1);
    }
  }

  // CA17041-TABLE-VS-SCHEDULE: divergence at $50,000 when Tax Table value differs from exact schedule
  lemma TableVsScheduleDivergeAt50k(f: Facts, pBase: Policy)
    requires ValidFacts(f)
    requires !f.usesFtb3800
    requires f.taxYear == 2025
    requires f.filingStatus == Single
    requires f.line17CaAgi == 50000 && f.line18Deduction == 0
    requires pBase.indexingRule == UseLiteralUnindexedBrackets
    requires pBase.surchargeMode == ApplySurchargeOnly2009To2010
    requires f.taxTableTax == 3480
    ensures ExpectedBaseTax(f, pBase.(tableMethodRule := UseExactRateSchedule)) !=
            ExpectedBaseTax(f, pBase.(tableMethodRule := UseTaxTableWhenAtMost100k))
  {
    assert ExpectedBaseTax(f, pBase.(tableMethodRule := UseExactRateSchedule)) == 3477;
    assert ExpectedBaseTax(f, pBase.(tableMethodRule := UseTaxTableWhenAtMost100k)) == 3480;
  }

  // CA17041-TABLE-VS-SCHEDULE: boundary — strictly identical above $100,000
  lemma TableVsScheduleAgreeAbove100k(f: Facts, pBase: Policy)
    requires ValidFacts(f)
    requires Clause_540_Face_Line19_TaxableIncome(f.line17CaAgi, f.line18Deduction) > TAX_TABLE_MAX_TAXABLE_INCOME
    ensures ExpectedBaseTax(f, pBase.(tableMethodRule := UseExactRateSchedule)) ==
            ExpectedBaseTax(f, pBase.(tableMethodRule := UseTaxTableWhenAtMost100k))
  {}

  // CA17041-2009-SURCHARGE: boundary — surcharge is 0 for TY 2025 (and outside 2009–2010)
  lemma SurchargeInactiveForTy2025()
    ensures Clause_17041_a2_c2_SurchargeBps(2025, ApplySurchargeOnly2009To2010) == 0
  {}

  // CA17041-2009-SURCHARGE: divergence — active in 2009 (adds +$25 on $10,000 taxable income)
  lemma SurchargeActiveIn2009AndDiverges()
    ensures Clause_17041_a2_c2_SurchargeBps(2009, ApplySurchargeOnly2009To2010) == 25
    ensures Clause_17041_a2_c2_SurchargeBps(2025, ApplySurchargeOnly2009To2010) !=
            Clause_17041_a2_c2_SurchargeBps(2025, ApplySurchargeAlways)
    ensures ProgressiveTaxDollars(
              10000,
              StatutoryBaseSingleThresholds(),
              ApplyRateSurcharge(CaStatutorySixRatesBps(), 25)
            ) ==
            ProgressiveTaxDollars(
              10000,
              StatutoryBaseSingleThresholds(),
              ApplyRateSurcharge(CaStatutorySixRatesBps(), 0)
            ) + 25
  {}

  // CA17041-MFJ-ROUNDING: divergence witness at x = $25 (2x = $50) where
  // TaxOnDoubledThresholds yields $1 while DoubleTaxOnHalfIncome yields $0.
  lemma MfjRoundingDivergesAt25()
    ensures Clause_17045_MfjSplitTax(50, StatutoryBaseSingleThresholds(), CaStatutorySixRatesBps(), TaxOnDoubledThresholds) == 1
    ensures Clause_17045_MfjSplitTax(50, StatutoryBaseSingleThresholds(), CaStatutorySixRatesBps(), DoubleTaxOnHalfIncome) == 0
    ensures Clause_17045_MfjSplitTax(50, StatutoryBaseSingleThresholds(), CaStatutorySixRatesBps(), TaxOnDoubledThresholds) !=
            Clause_17045_MfjSplitTax(50, StatutoryBaseSingleThresholds(), CaStatutorySixRatesBps(), DoubleTaxOnHalfIncome)
  {
    DoubleThresholdsPreservesValid(StatutoryBaseSingleThresholds(), CaStatutorySixRatesBps());
  }
}
