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
include "IrsSourceIds.dfy"

module IRC_001h_CapitalGains {
  import opened TaxCore
  import IrsSourceIds

  // ---------------------------------------------------------------------------
  // Input facts and form-observable return snapshot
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

  // Only Form 1040 line 16 (final QDCG tax) is printed on the return; intermediate
  // QDCG Worksheet buckets are computed internally so callers never copy Dafny
  // intermediates into ReturnSnapshot.
  datatype ReturnSnapshot = ReturnSnapshot(
    reportedTax: Dollars                   // Form 1040 line 16 / QDCG Wksht line 25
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
    r.reportedTax == Clause_1h_FinalTax(f)
  }

  function Check_IRC_001h(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    requires ValidFacts(f)
    ensures |Check_IRC_001h(f, r)| == 0 ==> ReturnObeys_IRC_001h(f, r)
    ensures ReturnObeys_IRC_001h(f, r) ==> |Check_IRC_001h(f, r)| == 0
  {
    var expFinal := Clause_1h_FinalTax(f);
    if r.reportedTax != expFinal then
      [ClauseViolation("IRC_001h", "1(h)(1)", "Final QDCG tax (Form 1040 line 16) mismatch", expFinal, r.reportedTax)]
    else
      []
  }

  function Check_IRC_001h_FinalTax(f: Facts, actualTax: Dollars): seq<ClauseViolation>
    requires ValidFacts(f)
    ensures |Check_IRC_001h_FinalTax(f, actualTax)| == 0 ==> actualTax == Clause_1h_FinalTax(f)
  {
    Check_IRC_001h(f, ReturnSnapshot(actualTax))
  }

  // ---------------------------------------------------------------------------
  // Statutory Subdivision Coverage & Compiled Citations
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<ClauseCitation> {
    [
      ClauseCitation("Clause_1h_Threshold0Pct", [
        IrsSourceIds.USC_s1__j_5_A,
        IrsSourceIds.USC_s1__j_5_B,
        IrsSourceIds.USC_s1__j_5_C,
        IrsSourceIds.CORPUS_irs_1040_inst_2025__qualified_dividends_and_capital_gain_tax_worksheet_line_16__b02
      ]),
      ClauseCitation("Clause_1h_Threshold15Pct", [
        IrsSourceIds.USC_s1__j_5_A,
        IrsSourceIds.USC_s1__j_5_B,
        IrsSourceIds.USC_s1__j_5_C,
        IrsSourceIds.CORPUS_irs_1040_inst_2025__qualified_dividends_and_capital_gain_tax_worksheet_line_16__b02
      ]),
      ClauseCitation("Clause_1h_PreferentialIncome", [
        IrsSourceIds.USC_s1__h_2,
        IrsSourceIds.USC_s1__h_3,
        IrsSourceIds.USC_s1__h_11_A
      ]),
      ClauseCitation("Clause_1h_OrdinaryIncome", [
        IrsSourceIds.USC_s1__h_1_A
      ]),
      ClauseCitation("Clause_1h_TaxedPrefIncome", [
        IrsSourceIds.USC_s1__h_1_B,
        IrsSourceIds.CORPUS_irs_1040_inst_2025__qualified_dividends_and_capital_gain_tax_worksheet_line_16__b02
      ]),
      ClauseCitation("Clause_1h_ZeroPctBucket", [
        IrsSourceIds.USC_s1__h_1_B,
        IrsSourceIds.CORPUS_irs_1040_inst_2025__qualified_dividends_and_capital_gain_tax_worksheet_line_16__b02
      ]),
      ClauseCitation("Clause_1h_PrefAfterZeroPct", [
        IrsSourceIds.CORPUS_irs_1040_inst_2025__qualified_dividends_and_capital_gain_tax_worksheet_line_16__b02
      ]),
      ClauseCitation("Clause_1h_FifteenPctBucket", [
        IrsSourceIds.USC_s1__h_1_C,
        IrsSourceIds.CORPUS_irs_1040_inst_2025__qualified_dividends_and_capital_gain_tax_worksheet_line_16__b02
      ]),
      ClauseCitation("Clause_1h_TwentyPctBucket", [
        IrsSourceIds.USC_s1__h_1_D
      ]),
      ClauseCitation("Clause_1h_TaxAt15Pct", [
        IrsSourceIds.USC_s1__h_1_C
      ]),
      ClauseCitation("Clause_1h_TaxAt20Pct", [
        IrsSourceIds.USC_s1__h_1_D
      ]),
      ClauseCitation("Clause_1h_UncappedQdcgTax", [
        IrsSourceIds.USC_s1__h_1
      ]),
      ClauseCitation("Clause_1h_FinalTax", [
        IrsSourceIds.USC_s1__h_1
      ])
    ]
  }

  function Coverage(): ModuleCoverage {
    ModuleCoverage(
      moduleName := "IRC_001h_CapitalGains",
      coveredSections := [IrsSourceIds.SEC_USC_s1],
      clauseCitations := ClauseCitations(),
      outOfScope := [
        OutOfScopeBlock(IrsSourceIds.USC_s1__a, "MFJ/QSS ordinary rate schedule is covered by sibling module IRC_001j_RateSchedule."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__b, "HOH ordinary rate schedule is covered by sibling module IRC_001j_RateSchedule."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__c, "Single ordinary rate schedule is covered by sibling module IRC_001j_RateSchedule."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__d, "MFS ordinary rate schedule is covered by sibling module IRC_001j_RateSchedule."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__e, "Estates and trusts rate schedule is outside individual Form 1040 return scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__f_1, "Annual CPI-U inflation-indexing mechanics; TY 2025 thresholds are pre-indexed by IRS."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__f_2, "Secretarial method for prescribing inflation-adjusted tables; 2025 thresholds are fixed."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__f_3, "Cost-of-living adjustment computation; TY 2025 thresholds are published by IRS."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__f_4, "Calendar-year CPI averaging definition; not computed dynamically at return-check time."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__f_5, "Consumer Price Index statutory definition; not computed dynamically at return-check time."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__f_6, "Chained CPI-U (C-CPI-U) statutory definition; TY 2025 thresholds are pre-indexed."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__f_7, "Statutory inflation rounding rules; already reflected in 2025 IRS worksheet thresholds."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__f_8, "Pre-TCJA 15% bracket marriage penalty phaseout; superseded by § 1(j) for TY 2025."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__g_1, "Kiddie tax computation is covered by sibling module IRC_001g_KiddieTax."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__g_2, "Kiddie tax child applicability is covered by sibling module IRC_001g_KiddieTax."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__g_3, "Kiddie tax allocable parental tax is covered by sibling module IRC_001g_KiddieTax."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__g_4, "Kiddie tax net unearned income heading is covered by sibling module IRC_001g_KiddieTax."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__g_4_A, "Kiddie tax net unearned income formula is covered by sibling module IRC_001g_KiddieTax."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__g_4_B, "Kiddie tax taxable income cap is covered by sibling module IRC_001g_KiddieTax."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__g_4_C, "Kiddie tax qualified disability trust rule is covered by sibling module IRC_001g_KiddieTax."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__g_5, "Kiddie tax parent selection rules are covered by sibling module IRC_001g_KiddieTax."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__g_6, "Kiddie tax parent TIN requirement is covered by sibling module IRC_001g_KiddieTax."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__g_7_A, "Form 8814 parents election eligibility is covered by sibling module IRC_001g_KiddieTax."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__g_7_B, "Form 8814 parents election tax computation is covered by sibling module IRC_001g_KiddieTax."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__g_7_C, "Form 8814 regulatory delegation is covered by sibling module IRC_001g_KiddieTax."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_1_E, "25% unrecaptured § 1250 gain rate requires Schedule D Tax Worksheet (outside 0%/15%/20% QDCG worksheet scope)."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_1_F, "28% collectibles and § 1202 gain rate requires Schedule D Tax Worksheet (outside 0%/15%/20% QDCG worksheet scope)."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_4, "28-percent rate gain definition applies only to Schedule D Tax Worksheet (outside QDCG worksheet scope)."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_5, "Collectibles gain and loss definition applies only to 28% rate gain on Schedule D Tax Worksheet."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_6, "Unrecaptured § 1250 gain definition applies only to 25% rate gain on Schedule D Tax Worksheet."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_7, "Section 1202 gain definition applies only to 28% rate gain (QSBS exclusion verified in IRC_1202_QSBS)."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_8, "Coordination with § 1231(c) net ordinary loss recapture is verified in IRC_1231_1245_1250_BusinessSales."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_9, "Regulatory authority for pass-thru reporting under § 1(h) imposes no direct numeric tax rule."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_10, "Pass-thru entity definition supports upstream Schedule K-1 reporting prior to Form 1040 QDCG computation."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_11_B, "Qualified dividend income definition heading; upstream 1099-DIV box 1b supplies qualified dividends."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_11_B_i, "Domestic/qualified foreign corporation dividend qualification is an upstream 1099-DIV characterization rule."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_11_B_ii, "Excluded dividend categories (tax-exempt corps, ESOPs) are upstream 1099-DIV characterization rules."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_11_B_iii, "Section 246(c) 60-day/90-day holding period requirement is an upstream dividend qualification test."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_11_C_i, "Qualified foreign corporation treaty eligibility is an upstream dividend characterization rule."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_11_C_ii, "Readily tradable U.S. securities market stock rule is an upstream dividend characterization rule."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_11_C_iii, "PFIC exclusion from qualified foreign corporations is an upstream dividend characterization rule."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_11_C_iv, "Foreign tax credit coordination for qualified dividends is verified in IRC_901_904_ForeignTaxCredit."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_11_D, "Special qualified dividend rules (§ 163(d) election, extraordinary dividends) are reflected in upstream inputs."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__i_1_A, "Pre-TCJA 10% bracket suspended for tax years after 2017 by IRC § 1(j)(1)(A)."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__i_1_B, "Pre-TCJA 10% initial bracket amounts suspended after 2017 by IRC § 1(j)(1)(A)."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__i_1_C, "Pre-TCJA 10% inflation adjustment suspended after 2017 by IRC § 1(j)(1)(A)."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__i_2, "Pre-TCJA 25%/28%/33% rate reductions suspended after 2017 by IRC § 1(j)(1)(A)."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__i_3_A, "Pre-TCJA 35%/39.6% high-income brackets suspended after 2017 by IRC § 1(j)(1)(A)."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__i_3_B, "Pre-TCJA high-income applicable thresholds suspended after 2017 by IRC § 1(j)(1)(A)."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__i_3_C, "Pre-TCJA high-income inflation adjustments suspended after 2017 by IRC § 1(j)(1)(A)."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__i_4, "Pre-TCJA table adjustment directive suspended after 2017 by IRC § 1(j)(1)(A)."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__j_1, "TCJA ordinary rate table activation is covered by sibling module IRC_001j_RateSchedule."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__j_2_A, "MFJ/QSS TCJA ordinary rate table is covered by sibling module IRC_001j_RateSchedule."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__j_2_B, "HOH TCJA ordinary rate table is covered by sibling module IRC_001j_RateSchedule."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__j_2_C, "Single TCJA ordinary rate table is covered by sibling module IRC_001j_RateSchedule."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__j_2_D, "MFS TCJA ordinary rate table is covered by sibling module IRC_001j_RateSchedule."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__j_2_E, "Estates and trusts TCJA rate table is outside individual Form 1040 return scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__j_2_F, "Statutory cross-reference directive for § 1(c) is covered by sibling module IRC_001j_RateSchedule."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__j_3, "TCJA ordinary bracket inflation adjustment is covered by sibling module IRC_001j_RateSchedule."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__j_4, "Paragraph (4) was repealed by Pub. L. 116-94 (SECURE Act) and has no operative text in TY 2025."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__j_6, "Section 15 mid-year rate-change proration is inapplicable to calendar-year 2025 returns.")
      ]
    )
  }

  // ---------------------------------------------------------------------------
  // Machine-checked Z3 theorems (lemmas)
  // ---------------------------------------------------------------------------

  // Theorem 1: QDCG final tax is non-negative and never exceeds regular tax on total taxable income.
  lemma Lemma_QdcgTaxCappedByRegularTax(f: Facts, r: ReturnSnapshot)
    requires ValidFacts(f)
    requires ReturnObeys_IRC_001h(f, r)
    ensures 0 <= r.reportedTax <= f.regularTaxOnTotalIncome
  {}

  // Theorem 2: When preferential income is zero, QDCG tax equals ordinary tax (bounded by regular tax).
  lemma Lemma_ZeroPrefIncomeYieldsOrdinaryTax(f: Facts, r: ReturnSnapshot)
    requires ValidFacts(f)
    requires f.qualifiedDividends == 0 && f.netCapitalGain == 0
    requires ReturnObeys_IRC_001h(f, r)
    ensures Clause_1h_ZeroPctBucket(f) == 0
    ensures Clause_1h_FifteenPctBucket(f) == 0
    ensures Clause_1h_TwentyPctBucket(f) == 0
    ensures Clause_1h_TaxAt15Pct(f) == 0 && Clause_1h_TaxAt20Pct(f) == 0
    ensures r.reportedTax == Min(f.ordinaryTaxOnOrdinaryIncome, f.regularTaxOnTotalIncome)
  {}

  // Theorem 3: The 0%, 15%, and 20% preferential buckets partition Min(taxableIncome, prefIncome).
  lemma Lemma_BucketsSumToTaxedPrefIncome(f: Facts)
    requires ValidFacts(f)
    ensures Clause_1h_ZeroPctBucket(f) >= 0 && Clause_1h_FifteenPctBucket(f) >= 0 && Clause_1h_TwentyPctBucket(f) >= 0
    ensures Clause_1h_ZeroPctBucket(f) + Clause_1h_FifteenPctBucket(f) + Clause_1h_TwentyPctBucket(f)
            == Min(f.taxableIncome, Clause_1h_PreferentialIncome(f))
  {}

  // Theorem 4: Uniqueness — any two compliant return snapshots for the same facts are identical.
  lemma Lemma_ReturnUniqueness(f: Facts, r1: ReturnSnapshot, r2: ReturnSnapshot)
    requires ValidFacts(f)
    requires ReturnObeys_IRC_001h(f, r1)
    requires ReturnObeys_IRC_001h(f, r2)
    ensures r1 == r2
  {}

  // Theorem 5: Ordinary income plus the three preferential buckets exactly equal total taxable income.
  lemma Lemma_OrdinaryPlusPrefEqualsTaxableIncome(f: Facts)
    requires ValidFacts(f)
    ensures Clause_1h_OrdinaryIncome(f) + Clause_1h_ZeroPctBucket(f) + Clause_1h_FifteenPctBucket(f) + Clause_1h_TwentyPctBucket(f)
            == f.taxableIncome
  {}
}
