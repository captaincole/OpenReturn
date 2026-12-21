/*
 * Clause-Atomic Dafny 4.11 Statute-Up Return Checker
 * Module: IRC_001h_CapitalGains (Tax Year 2025)
 *
 * Models the IRC § 1(h) Qualified Dividends and Capital Gain Tax Worksheet
 * (0% / 15% / 20% preferential stacking on top of ordinary taxable income,
 * capped by regular tax on total taxable income).
 *
 * Note: This standalone module takes `ordinaryTaxOnOrdinaryIncome` and
 * `regularTaxOnTotalIncome` as inputs so it does not duplicate § 1(j) rate
 * brackets. Unrecaptured § 1250 gain (25%) and collectibles / § 1202 gain
 * (28%) under § 1(h)(1)(E)-(F) require the Schedule D Tax Worksheet and are
 * outside this 0%/15%/20% worksheet model.
 */

include "../shared/TaxCore.dfy"

module IRC_001h_CapitalGains {
  import opened TaxCore

  // ---------------------------------------------------------------------------
  // Input facts and return snapshot
  // ---------------------------------------------------------------------------

  datatype Facts = Facts(
    filingStatus: FilingStatus,
    taxableIncome: Dollars,                // Form 1040 line 15 / QDCG Wksht line 1
    qualifiedDividends: Dollars,           // Form 1040 line 3a / QDCG Wksht line 2 (net of § 163(d)(4)(B))
    netCapitalGain: Dollars,               // QDCG Wksht line 3 (net of § 163(d)(4)(B)(iii))
    ordinaryTaxOnOrdinaryIncome: Dollars,  // QDCG Wksht line 19 (regular tax on line 5)
    regularTaxOnTotalIncome: Dollars       // QDCG Wksht line 24 (regular tax on line 1)
  )

  predicate ValidFacts(f: Facts) {
    f.taxableIncome >= 0 &&
    f.qualifiedDividends >= 0 &&
    f.netCapitalGain >= 0 &&
    f.ordinaryTaxOnOrdinaryIncome >= 0 &&
    f.regularTaxOnTotalIncome >= 0
  }

  datatype ReturnSnapshot = ReturnSnapshot(
    preferentialIncome: Dollars,  // QDCG Wksht line 4
    ordinaryIncome: Dollars,      // QDCG Wksht line 5
    zeroPctBucket: Dollars,       // QDCG Wksht line 9
    fifteenPctBucket: Dollars,    // QDCG Wksht line 17
    twentyPctBucket: Dollars,     // QDCG Wksht line 20
    taxAt15Pct: Dollars,          // QDCG Wksht line 18
    taxAt20Pct: Dollars,          // QDCG Wksht line 21
    uncappedQdcgTax: Dollars,     // QDCG Wksht line 23
    finalTax: Dollars             // QDCG Wksht line 25 / Form 1040 line 16
  )

  // ---------------------------------------------------------------------------
  // 2025 statutory / worksheet thresholds
  // ---------------------------------------------------------------------------

  // block_id: irs-1040-inst-2025::sec::qualified-dividends-and-capital-gain-tax-worksheet-line-16::b02
  // QDCG Worksheet line 6: 0% rate ceiling (taxable income taxed below 25% pre-TCJA).
  function Clause_1h_Threshold0Pct(fs: FilingStatus): Dollars {
    match fs
    case Single => 48350
    case MFS    => 48350
    case MFJ    => 96700
    case QSS    => 96700
    case HOH    => 64750
  }

  // block_id: irs-1040-inst-2025::sec::qualified-dividends-and-capital-gain-tax-worksheet-line-16::b02
  // QDCG Worksheet line 13: 15% rate ceiling (20% rate begins above this threshold).
  function Clause_1h_Threshold15Pct(fs: FilingStatus): Dollars {
    match fs
    case Single => 533400
    case MFS    => 300000
    case MFJ    => 600050
    case QSS    => 600050
    case HOH    => 566700
  }

  // ---------------------------------------------------------------------------
  // Clause-atomic preferential stacking steps
  // ---------------------------------------------------------------------------

  // block_id: usc-26-2025::sec::s1::h-3, usc-26-2025::sec::s1::h-11-A, usc-26-2025::sec::s1::h-2
  // QDCG Worksheet line 4: Adjusted net capital gain + qualified dividend income.
  // Assumes inputs are already reduced (not below zero) for § 163(d)(4)(B) elections.
  function Clause_1h_PreferentialIncome(f: Facts): Dollars
    requires ValidFacts(f)
    ensures Clause_1h_PreferentialIncome(f) >= 0
  {
    f.qualifiedDividends + f.netCapitalGain
  }

  // block_id: usc-26-2025::sec::s1::h-1-A
  // QDCG Worksheet line 5: Ordinary taxable income (taxable income less preferential income, floored at 0).
  function Clause_1h_OrdinaryIncome(f: Facts): Dollars
    requires ValidFacts(f)
    ensures 0 <= Clause_1h_OrdinaryIncome(f) <= f.taxableIncome
  {
    Pos(f.taxableIncome - Clause_1h_PreferentialIncome(f))
  }

  // block_id: usc-26-2025::sec::s1::h-1-B, irs-1040-inst-2025::sec::qualified-dividends-and-capital-gain-tax-worksheet-line-16::b02
  // QDCG Worksheet line 10: Smaller of line 1 (taxable income) or line 4 (preferential income).
  function Clause_1h_TaxedPrefIncome(f: Facts): Dollars
    requires ValidFacts(f)
    ensures 0 <= Clause_1h_TaxedPrefIncome(f) <= f.taxableIncome
  {
    Min(f.taxableIncome, Clause_1h_PreferentialIncome(f))
  }

  // block_id: usc-26-2025::sec::s1::h-1-B, irs-1040-inst-2025::sec::qualified-dividends-and-capital-gain-tax-worksheet-line-16::b02
  // QDCG Worksheet lines 6-9: Portion of preferential income taxed at 0%.
  function Clause_1h_ZeroPctBucket(f: Facts): Dollars
    requires ValidFacts(f)
    ensures 0 <= Clause_1h_ZeroPctBucket(f) <= Clause_1h_TaxedPrefIncome(f)
  {
    var line6 := Clause_1h_Threshold0Pct(f.filingStatus);
    var line7 := Min(f.taxableIncome, line6);
    var line8 := Min(Clause_1h_OrdinaryIncome(f), line7);
    line7 - line8
  }

  // block_id: irs-1040-inst-2025::sec::qualified-dividends-and-capital-gain-tax-worksheet-line-16::b02
  // QDCG Worksheet line 12: Preferential income remaining after the 0% bucket (line 10 - line 9).
  function Clause_1h_PrefAfterZeroPct(f: Facts): Dollars
    requires ValidFacts(f)
    ensures 0 <= Clause_1h_PrefAfterZeroPct(f)
  {
    Clause_1h_TaxedPrefIncome(f) - Clause_1h_ZeroPctBucket(f)
  }

  // block_id: usc-26-2025::sec::s1::h-1-C, irs-1040-inst-2025::sec::qualified-dividends-and-capital-gain-tax-worksheet-line-16::b02
  // QDCG Worksheet lines 13-17: Portion of preferential income taxed at 15%.
  function Clause_1h_FifteenPctBucket(f: Facts): Dollars
    requires ValidFacts(f)
    ensures 0 <= Clause_1h_FifteenPctBucket(f) <= Clause_1h_PrefAfterZeroPct(f)
  {
    var line13 := Clause_1h_Threshold15Pct(f.filingStatus);
    var line14 := Min(f.taxableIncome, line13);
    var line15 := Clause_1h_OrdinaryIncome(f) + Clause_1h_ZeroPctBucket(f);
    var line16 := Pos(line14 - line15);
    Min(Clause_1h_PrefAfterZeroPct(f), line16)
  }

  // block_id: usc-26-2025::sec::s1::h-1-D
  // QDCG Worksheet line 20: Portion of preferential income taxed at 20% (excess over 0% and 15% buckets).
  function Clause_1h_TwentyPctBucket(f: Facts): Dollars
    requires ValidFacts(f)
    ensures 0 <= Clause_1h_TwentyPctBucket(f)
  {
    Clause_1h_PrefAfterZeroPct(f) - Clause_1h_FifteenPctBucket(f)
  }

  // block_id: usc-26-2025::sec::s1::h-1-C
  // QDCG Worksheet line 18: 15% tax on the 15% bucket (whole-dollar half-up rounding).
  function Clause_1h_TaxAt15Pct(f: Facts): Dollars
    requires ValidFacts(f)
    ensures Clause_1h_TaxAt15Pct(f) >= 0
  {
    RoundRatio(Clause_1h_FifteenPctBucket(f) * 15, 100)
  }

  // block_id: usc-26-2025::sec::s1::h-1-D
  // QDCG Worksheet line 21: 20% tax on the 20% bucket (whole-dollar half-up rounding).
  function Clause_1h_TaxAt20Pct(f: Facts): Dollars
    requires ValidFacts(f)
    ensures Clause_1h_TaxAt20Pct(f) >= 0
  {
    RoundRatio(Clause_1h_TwentyPctBucket(f) * 20, 100)
  }

  // block_id: usc-26-2025::sec::s1::h-1
  // QDCG Worksheet line 23: Sum of ordinary tax, 15% bucket tax, and 20% bucket tax.
  function Clause_1h_UncappedQdcgTax(f: Facts): Dollars
    requires ValidFacts(f)
    ensures Clause_1h_UncappedQdcgTax(f) >= f.ordinaryTaxOnOrdinaryIncome
  {
    f.ordinaryTaxOnOrdinaryIncome + Clause_1h_TaxAt15Pct(f) + Clause_1h_TaxAt20Pct(f)
  }

  // block_id: usc-26-2025::sec::s1::h-1
  // QDCG Worksheet line 25: "the tax imposed by this section ... shall not exceed"
  // the smaller of the preferential computation and regular tax on total taxable income.
  function Clause_1h_FinalTax(f: Facts): Dollars
    requires ValidFacts(f)
    ensures 0 <= Clause_1h_FinalTax(f) <= f.regularTaxOnTotalIncome
  {
    Min(Clause_1h_UncappedQdcgTax(f), f.regularTaxOnTotalIncome)
  }

  // ---------------------------------------------------------------------------
  // Declarative specification and sound runtime checker
  // ---------------------------------------------------------------------------

  predicate ReturnObeys_IRC_001h(f: Facts, r: ReturnSnapshot)
    requires ValidFacts(f)
  {
    r.preferentialIncome == Clause_1h_PreferentialIncome(f) &&
    r.ordinaryIncome     == Clause_1h_OrdinaryIncome(f) &&
    r.zeroPctBucket      == Clause_1h_ZeroPctBucket(f) &&
    r.fifteenPctBucket   == Clause_1h_FifteenPctBucket(f) &&
    r.twentyPctBucket    == Clause_1h_TwentyPctBucket(f) &&
    r.taxAt15Pct         == Clause_1h_TaxAt15Pct(f) &&
    r.taxAt20Pct         == Clause_1h_TaxAt20Pct(f) &&
    r.uncappedQdcgTax    == Clause_1h_UncappedQdcgTax(f) &&
    r.finalTax           == Clause_1h_FinalTax(f)
  }

  function Check_IRC_001h(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    requires ValidFacts(f)
    ensures |Check_IRC_001h(f, r)| == 0 ==> ReturnObeys_IRC_001h(f, r)
  {
    var expPref     := Clause_1h_PreferentialIncome(f);
    var expOrd      := Clause_1h_OrdinaryIncome(f);
    var expZero     := Clause_1h_ZeroPctBucket(f);
    var expFifteen  := Clause_1h_FifteenPctBucket(f);
    var expTwenty   := Clause_1h_TwentyPctBucket(f);
    var expTax15    := Clause_1h_TaxAt15Pct(f);
    var expTax20    := Clause_1h_TaxAt20Pct(f);
    var expUncapped := Clause_1h_UncappedQdcgTax(f);
    var expFinal    := Clause_1h_FinalTax(f);

    (if r.preferentialIncome != expPref then
       [ClauseViolation("IRC_001h", "1(h)(3)/(11)(A)", "Preferential income mismatch", expPref, r.preferentialIncome)]
     else []) +
    (if r.ordinaryIncome != expOrd then
       [ClauseViolation("IRC_001h", "1(h)(1)(A)", "Ordinary taxable income mismatch", expOrd, r.ordinaryIncome)]
     else []) +
    (if r.zeroPctBucket != expZero then
       [ClauseViolation("IRC_001h", "1(h)(1)(B)", "0% capital gain bucket mismatch", expZero, r.zeroPctBucket)]
     else []) +
    (if r.fifteenPctBucket != expFifteen then
       [ClauseViolation("IRC_001h", "1(h)(1)(C)", "15% capital gain bucket mismatch", expFifteen, r.fifteenPctBucket)]
     else []) +
    (if r.twentyPctBucket != expTwenty then
       [ClauseViolation("IRC_001h", "1(h)(1)(D)", "20% capital gain bucket mismatch", expTwenty, r.twentyPctBucket)]
     else []) +
    (if r.taxAt15Pct != expTax15 then
       [ClauseViolation("IRC_001h", "1(h)(1)(C)", "15% bucket tax mismatch", expTax15, r.taxAt15Pct)]
     else []) +
    (if r.taxAt20Pct != expTax20 then
       [ClauseViolation("IRC_001h", "1(h)(1)(D)", "20% bucket tax mismatch", expTax20, r.taxAt20Pct)]
     else []) +
    (if r.uncappedQdcgTax != expUncapped then
       [ClauseViolation("IRC_001h", "1(h)(1)", "Uncapped QDCG tax mismatch", expUncapped, r.uncappedQdcgTax)]
     else []) +
    (if r.finalTax != expFinal then
       [ClauseViolation("IRC_001h", "1(h)(1)", "Final tax (capped by regular tax) mismatch", expFinal, r.finalTax)]
     else [])
  }

  // ---------------------------------------------------------------------------
  // Machine-checked Z3 theorems (lemmas)
  // ---------------------------------------------------------------------------

  // Theorem 1: QDCG final tax is non-negative and never exceeds regular tax on total taxable income.
  lemma Lemma_QdcgTaxCappedByRegularTax(f: Facts, r: ReturnSnapshot)
    requires ValidFacts(f)
    requires ReturnObeys_IRC_001h(f, r)
    ensures 0 <= r.finalTax <= f.regularTaxOnTotalIncome
  {}

  // Theorem 2: When preferential income is zero, QDCG tax equals ordinary tax (bounded by regular tax).
  lemma Lemma_ZeroPrefIncomeYieldsOrdinaryTax(f: Facts, r: ReturnSnapshot)
    requires ValidFacts(f)
    requires f.qualifiedDividends == 0 && f.netCapitalGain == 0
    requires ReturnObeys_IRC_001h(f, r)
    ensures r.zeroPctBucket == 0
    ensures r.fifteenPctBucket == 0
    ensures r.twentyPctBucket == 0
    ensures r.taxAt15Pct == 0 && r.taxAt20Pct == 0
    ensures r.finalTax == Min(f.ordinaryTaxOnOrdinaryIncome, f.regularTaxOnTotalIncome)
  {}

  // Theorem 3: The 0%, 15%, and 20% preferential buckets partition Min(taxableIncome, prefIncome).
  lemma Lemma_BucketsSumToTaxedPrefIncome(f: Facts, r: ReturnSnapshot)
    requires ValidFacts(f)
    requires ReturnObeys_IRC_001h(f, r)
    ensures r.zeroPctBucket >= 0 && r.fifteenPctBucket >= 0 && r.twentyPctBucket >= 0
    ensures r.zeroPctBucket + r.fifteenPctBucket + r.twentyPctBucket == Min(f.taxableIncome, r.preferentialIncome)
  {}

  // Theorem 4: Uniqueness — any two compliant return snapshots for the same facts are identical.
  lemma Lemma_ReturnUniqueness(f: Facts, r1: ReturnSnapshot, r2: ReturnSnapshot)
    requires ValidFacts(f)
    requires ReturnObeys_IRC_001h(f, r1)
    requires ReturnObeys_IRC_001h(f, r2)
    ensures r1 == r2
  {}

  // Theorem 5: Ordinary income plus the three preferential buckets exactly equal total taxable income.
  lemma Lemma_OrdinaryPlusPrefEqualsTaxableIncome(f: Facts, r: ReturnSnapshot)
    requires ValidFacts(f)
    requires ReturnObeys_IRC_001h(f, r)
    ensures r.ordinaryIncome + r.zeroPctBucket + r.fifteenPctBucket + r.twentyPctBucket == f.taxableIncome
  {}
}
