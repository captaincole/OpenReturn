/*
 * IRC § 1(j)(2) & § 3(a) — Tax Year 2025 Regular Federal Income Tax Rate Schedules
 *
 * Blind statute-up formalization from:
 *   - usc-26-2025::sec::s1::{a,b,c,d,j-1,j-2-A..D,j-3}
 *   - usc-26-2025::sec::s3::a (Tax Table imposed "in lieu of" § 1 below $100,000)
 *   - irs-1040-inst-2025::sec::2025-tax-computation-worksheet-line-16::{b02,b03}
 *   - irs-1040-inst-2025::sec::line-16::b03
 *
 * Scope boundary (§ 3(a)): For 0 < taxableIncome < $100,000, IRC § 3(a) imposes
 * the Secretary's $50-bracket IRS Tax Table "in lieu of" the § 1 rate schedule.
 * Accordingly, `Clause_3a_InRateScheduleScope(f)` enforces that `Check_IRC_001j`
 * governs only taxableIncome <= 0 (where both yield $0) or taxableIncome >= $100,000.
 *
 * All calculations use exact integer cents (100 cents = $1) with a single
 * IRS whole-dollar half-up rounding via TaxCore.RoundRatio at the end.
 */

include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"

module IRC_001j_RateSchedule {
  import opened TaxCore
  import IrsSourceIds

  // IRC § 3(a)(2) / 2025 Form 1040 Instructions: IRS Tax Table ceiling amount.
  const TAX_TABLE_CEILING_2025: Dollars := 100_000

  datatype BracketThresholds = BracketThresholds(
    b10: Dollars, // upper bound of 10% bracket
    b12: Dollars, // upper bound of 12% bracket
    b22: Dollars, // upper bound of 22% bracket
    b24: Dollars, // upper bound of 24% bracket
    b32: Dollars, // upper bound of 32% bracket
    b35: Dollars  // upper bound of 35% bracket (above this is 37%)
  )

  predicate ValidThresholds(t: BracketThresholds) {
    0 <= t.b10 <= t.b12 <= t.b22 <= t.b24 <= t.b32 <= t.b35
  }

  // IrsSourceIds.USC_s1__a, IrsSourceIds.USC_s1__j_2_A, IrsSourceIds.USC_s1__j_3
  // IrsSourceIds.CORPUS_irs_1040_inst_2025__2025_tax_computation_worksheet_line_16__b02
  function Clause_1j_2_A_MFJThresholds(): BracketThresholds {
    BracketThresholds(23850, 96950, 206700, 394600, 501050, 751600)
  }

  // IrsSourceIds.USC_s1__a, IrsSourceIds.USC_s1__j_2_A (surviving spouse uses MFJ table)
  // IrsSourceIds.CORPUS_irs_1040_inst_2025__2025_tax_computation_worksheet_line_16__b02
  function Clause_1j_2_A_QSSThresholds(): BracketThresholds {
    Clause_1j_2_A_MFJThresholds()
  }

  // IrsSourceIds.USC_s1__b, IrsSourceIds.USC_s1__j_2_B, IrsSourceIds.USC_s1__j_3
  // IrsSourceIds.CORPUS_irs_1040_inst_2025__2025_tax_computation_worksheet_line_16__b03
  function Clause_1j_2_B_HOHThresholds(): BracketThresholds {
    BracketThresholds(17000, 64850, 103350, 197300, 250500, 626350)
  }

  // IrsSourceIds.USC_s1__c, IrsSourceIds.USC_s1__j_2_C, IrsSourceIds.USC_s1__j_3
  // IrsSourceIds.CORPUS_irs_1040_inst_2025__2025_tax_computation_worksheet_line_16__b02
  function Clause_1j_2_C_SingleThresholds(): BracketThresholds {
    BracketThresholds(11925, 48475, 103350, 197300, 250525, 626350)
  }

  // IrsSourceIds.USC_s1__d, IrsSourceIds.USC_s1__j_2_D, IrsSourceIds.USC_s1__j_3
  // IrsSourceIds.CORPUS_irs_1040_inst_2025__2025_tax_computation_worksheet_line_16__b03
  function Clause_1j_2_D_MFSThresholds(): BracketThresholds {
    BracketThresholds(11925, 48475, 103350, 197300, 250525, 375800)
  }

  // IrsSourceIds.USC_s1__j_1, USC_s1__j_2_A..D
  function Clause_1j_2_ThresholdsFor(fs: FilingStatus): BracketThresholds
    ensures ValidThresholds(Clause_1j_2_ThresholdsFor(fs))
  {
    match fs
    case Single => Clause_1j_2_C_SingleThresholds()
    case MFJ    => Clause_1j_2_A_MFJThresholds()
    case QSS    => Clause_1j_2_A_QSSThresholds()
    case HOH    => Clause_1j_2_B_HOHThresholds()
    case MFS    => Clause_1j_2_D_MFSThresholds()
  }

  // Portion of taxable income falling strictly inside (lower, upper].
  function Clause_1j_2_SliceWidth(ti: Dollars, lower: Dollars, upper: Dollars): Dollars
    requires 0 <= lower <= upper
  {
    Pos(Min(ti, upper) - lower)
  }

  // IrsSourceIds.USC_s1__j_2_A..D (10% initial bracket)
  function Clause_1j_2_Bracket10Cents(ti: Dollars, t: BracketThresholds): Cents
    requires ValidThresholds(t)
  {
    10 * Clause_1j_2_SliceWidth(ti, 0, t.b10)
  }

  // IrsSourceIds.USC_s1__j_2_A..D (12% bracket)
  function Clause_1j_2_Bracket12Cents(ti: Dollars, t: BracketThresholds): Cents
    requires ValidThresholds(t)
  {
    12 * Clause_1j_2_SliceWidth(ti, t.b10, t.b12)
  }

  // IrsSourceIds.USC_s1__j_2_A..D (22% bracket)
  function Clause_1j_2_Bracket22Cents(ti: Dollars, t: BracketThresholds): Cents
    requires ValidThresholds(t)
  {
    22 * Clause_1j_2_SliceWidth(ti, t.b12, t.b22)
  }

  // IrsSourceIds.USC_s1__j_2_A..D (24% bracket)
  function Clause_1j_2_Bracket24Cents(ti: Dollars, t: BracketThresholds): Cents
    requires ValidThresholds(t)
  {
    24 * Clause_1j_2_SliceWidth(ti, t.b22, t.b24)
  }

  // IrsSourceIds.USC_s1__j_2_A..D (32% bracket)
  function Clause_1j_2_Bracket32Cents(ti: Dollars, t: BracketThresholds): Cents
    requires ValidThresholds(t)
  {
    32 * Clause_1j_2_SliceWidth(ti, t.b24, t.b32)
  }

  // IrsSourceIds.USC_s1__j_2_A..D (35% bracket)
  function Clause_1j_2_Bracket35Cents(ti: Dollars, t: BracketThresholds): Cents
    requires ValidThresholds(t)
  {
    35 * Clause_1j_2_SliceWidth(ti, t.b32, t.b35)
  }

  // IrsSourceIds.USC_s1__j_2_A..D (37% bracket)
  function Clause_1j_2_Bracket37Cents(ti: Dollars, t: BracketThresholds): Cents
    requires ValidThresholds(t)
  {
    37 * Pos(ti - t.b35)
  }

  // Exact unrounded regular tax in integer cents across all 7 brackets.
  function Clause_1j_2_TotalTaxCents(ti: Dollars, fs: FilingStatus): Cents {
    var t := Clause_1j_2_ThresholdsFor(fs);
    Clause_1j_2_Bracket10Cents(ti, t)
    + Clause_1j_2_Bracket12Cents(ti, t)
    + Clause_1j_2_Bracket22Cents(ti, t)
    + Clause_1j_2_Bracket24Cents(ti, t)
    + Clause_1j_2_Bracket32Cents(ti, t)
    + Clause_1j_2_Bracket35Cents(ti, t)
    + Clause_1j_2_Bracket37Cents(ti, t)
  }

  // Whole-dollar regular federal income tax using IRS half-up rounding.
  // IrsSourceIds.USC_s1__j_2_A..D, CORPUS_irs_1040_inst_2025__2025_tax_computation_worksheet_line_16::{b02,b03}
  function Clause_1j_2_RegularTax(ti: Dollars, fs: FilingStatus): Dollars {
    RoundRatio(Clause_1j_2_TotalTaxCents(ti, fs), 100)
  }

  // Typed inputs and completed return snapshot.
  datatype Facts = Facts(
    filingStatus: FilingStatus,
    taxableIncome: Dollars
  )

  datatype ReturnSnapshot = ReturnSnapshot(
    reportedTax: Dollars
  )

  // IrsSourceIds.USC_s3__a, CORPUS_irs_1040_inst_2025__line_16__b03
  // IRC § 3(a) imposes the IRS Tax Table "in lieu of" § 1 when 0 < taxableIncome < $100,000.
  // The § 1(j)(2) continuous rate schedule / Tax Computation Worksheet governs only
  // taxableIncome >= $100,000 (and agrees trivially at taxableIncome <= 0, where tax is $0).
  predicate Clause_3a_InRateScheduleScope(f: Facts) {
    f.taxableIncome <= 0 || f.taxableIncome >= TAX_TABLE_CEILING_2025
  }

  function ExpectedRegularTax(f: Facts): Dollars {
    Clause_1j_2_RegularTax(f.taxableIncome, f.filingStatus)
  }

  // Declarative statutory compliance predicate (enforcing § 3(a) scope boundary).
  predicate ReturnObeys_IRC_001j(f: Facts, r: ReturnSnapshot) {
    Clause_3a_InRateScheduleScope(f) &&
    r.reportedTax == ExpectedRegularTax(f)
  }

  // Runtime checker with proven soundness and completeness.
  function Check_IRC_001j(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_IRC_001j(f, r)| == 0 ==> ReturnObeys_IRC_001j(f, r)
    ensures ReturnObeys_IRC_001j(f, r) ==> |Check_IRC_001j(f, r)| == 0
  {
    if !Clause_3a_InRateScheduleScope(f) then
      [ClauseViolation(
        "IRC § 3(a)",
        "Clause_3a_InRateScheduleScope",
        "Taxable income in (0, $100,000) is governed by IRC § 3(a) IRS Tax Table in lieu of § 1(j)(2) rate schedule",
        TAX_TABLE_CEILING_2025,
        f.taxableIncome
      )]
    else
      var expected := ExpectedRegularTax(f);
      if r.reportedTax != expected then
        [ClauseViolation(
          "IRC § 1(j)(2)",
          "Clause_1j_2_RegularTax",
          "Reported regular federal income tax does not match 2025 rate schedule",
          expected,
          r.reportedTax
        )]
      else
        []
  }

  // ---------------------------------------------------------------------------
  // Statutory Subdivision Coverage & Compiled Citations
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<ClauseCitation> {
    [
      ClauseCitation("Clause_1j_2_A_MFJThresholds", [
        IrsSourceIds.USC_s1__a,
        IrsSourceIds.USC_s1__j_2_A,
        IrsSourceIds.USC_s1__j_3,
        IrsSourceIds.CORPUS_irs_1040_inst_2025__2025_tax_computation_worksheet_line_16__b02
      ]),
      ClauseCitation("Clause_1j_2_A_QSSThresholds", [
        IrsSourceIds.USC_s1__a,
        IrsSourceIds.USC_s1__j_2_A
      ]),
      ClauseCitation("Clause_1j_2_B_HOHThresholds", [
        IrsSourceIds.USC_s1__b,
        IrsSourceIds.USC_s1__j_2_B,
        IrsSourceIds.USC_s1__j_3,
        IrsSourceIds.CORPUS_irs_1040_inst_2025__2025_tax_computation_worksheet_line_16__b03
      ]),
      ClauseCitation("Clause_1j_2_C_SingleThresholds", [
        IrsSourceIds.USC_s1__c,
        IrsSourceIds.USC_s1__j_2_C,
        IrsSourceIds.USC_s1__j_3,
        IrsSourceIds.CORPUS_irs_1040_inst_2025__2025_tax_computation_worksheet_line_16__b02
      ]),
      ClauseCitation("Clause_1j_2_D_MFSThresholds", [
        IrsSourceIds.USC_s1__d,
        IrsSourceIds.USC_s1__j_2_D,
        IrsSourceIds.USC_s1__j_3,
        IrsSourceIds.CORPUS_irs_1040_inst_2025__2025_tax_computation_worksheet_line_16__b03
      ]),
      ClauseCitation("Clause_1j_2_ThresholdsFor", [
        IrsSourceIds.USC_s1__j_1
      ]),
      ClauseCitation("Clause_1j_2_RegularTax", [
        IrsSourceIds.USC_s1__j_2_A,
        IrsSourceIds.USC_s1__j_2_B,
        IrsSourceIds.USC_s1__j_2_C,
        IrsSourceIds.USC_s1__j_2_D,
        IrsSourceIds.CORPUS_irs_1040_inst_2025__2025_tax_computation_worksheet_line_16__b02,
        IrsSourceIds.CORPUS_irs_1040_inst_2025__2025_tax_computation_worksheet_line_16__b03
      ]),
      ClauseCitation("Clause_3a_InRateScheduleScope", [
        IrsSourceIds.USC_s3__a,
        IrsSourceIds.CORPUS_irs_1040_inst_2025__line_16__b03
      ])
    ]
  }

  function Coverage(): ModuleCoverage {
    ModuleCoverage(
      moduleName := "IRC_001j_RateSchedule",
      coveredSections := [IrsSourceIds.SEC_USC_s1, IrsSourceIds.SEC_USC_s3],
      clauseCitations := ClauseCitations(),
      outOfScope := [
        OutOfScopeBlock(IrsSourceIds.USC_s1__e, "Estates and trusts rate schedule is outside individual Form 1040 return scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__f_1, "Annual CPI-U inflation-indexing mechanics; TY 2025 IRS indexed brackets are embedded directly."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__f_2, "Secretarial method for prescribing inflation-adjusted tables; 2025 table values are fixed constants."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__f_3, "Cost-of-living adjustment computation; TY 2025 indexed thresholds are published by IRS."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__f_4, "Calendar-year CPI averaging definition; not computed dynamically at return-check time."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__f_5, "Consumer Price Index statutory definition; not computed dynamically at return-check time."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__f_6, "Chained CPI-U (C-CPI-U) statutory definition; TY 2025 thresholds are pre-indexed."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__f_7, "Statutory $50/$25 inflation rounding rules; already reflected in 2025 IRS worksheet thresholds."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__f_8, "Pre-TCJA 15% bracket marriage penalty phaseout; superseded by § 1(j)(2) brackets for 2025."),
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
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_1, "Capital gains maximum rate is covered by sibling module IRC_001h_CapitalGains."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_1_A, "Ordinary income tax base under § 1(h) is covered by sibling module IRC_001h_CapitalGains."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_1_B, "0% capital gains bracket is covered by sibling module IRC_001h_CapitalGains."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_1_C, "15% capital gains bracket is covered by sibling module IRC_001h_CapitalGains."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_1_D, "20% capital gains bracket is covered by sibling module IRC_001h_CapitalGains."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_1_E, "25% unrecaptured § 1250 gain rate is outside regular rate schedule scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_1_F, "28% collectibles/§ 1202 gain rate is outside regular rate schedule scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_2, "Investment income election under § 1(h)(2) is covered by sibling module IRC_001h_CapitalGains."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_3, "Adjusted net capital gain definition is covered by sibling module IRC_001h_CapitalGains."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_4, "28-percent rate gain definition is outside regular rate schedule scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_5, "Collectibles gain and loss definition is outside regular rate schedule scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_6, "Unrecaptured § 1250 gain definition is outside regular rate schedule scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_7, "Section 1202 gain definition is outside regular rate schedule scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_8, "Coordination with § 1231 loss recapture is covered by IRC_1231_1245_1250_BusinessSales."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_9, "Regulatory authority for § 1(h) capital gains is outside regular rate schedule scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_10, "Pass-thru entity definition for § 1(h) is outside regular rate schedule scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_11_A, "Qualified dividends taxed as net capital gain is covered by sibling module IRC_001h_CapitalGains."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_11_B, "Qualified dividend income definition heading is outside regular rate schedule scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_11_B_i, "Domestic/qualified foreign dividend inclusion is an upstream characterization rule."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_11_B_ii, "Excluded dividend categories are upstream dividend characterization rules."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_11_B_iii, "Section 246(c) holding-period coordination is an upstream dividend characterization rule."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_11_C_i, "Qualified foreign corporation treaty definition is an upstream characterization rule."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_11_C_ii, "Readily tradable foreign stock dividend rule is an upstream characterization rule."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_11_C_iii, "PFIC exclusion from qualified foreign corporations is an upstream characterization rule."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_11_C_iv, "Foreign tax credit coordination for qualified dividends is covered by IRC_901_904_ForeignTaxCredit."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_11_D, "Special qualified dividend rules (§ 163(d), extraordinary dividends) are upstream adjustments."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__i_1_A, "Pre-TCJA 10% rate bracket suspended for tax years after 2017 by IRC § 1(j)(1)(A)."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__i_1_B, "Pre-TCJA 10% initial bracket amounts suspended for tax years after 2017 by IRC § 1(j)(1)(A)."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__i_1_C, "Pre-TCJA 10% inflation adjustment suspended for tax years after 2017 by IRC § 1(j)(1)(A)."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__i_2, "Pre-TCJA 25%/28%/33% rate reductions suspended for tax years after 2017 by IRC § 1(j)(1)(A)."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__i_3_A, "Pre-TCJA 35%/39.6% high-income bracket rules suspended after 2017 by IRC § 1(j)(1)(A)."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__i_3_B, "Pre-TCJA high-income applicable thresholds suspended after 2017 by IRC § 1(j)(1)(A)."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__i_3_C, "Pre-TCJA high-income inflation adjustments suspended after 2017 by IRC § 1(j)(1)(A)."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__i_4, "Pre-TCJA table adjustment directive suspended after 2017 by IRC § 1(j)(1)(A)."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__j_2_E, "Estates and trusts § 1(j)(2)(E) rate table is outside individual Form 1040 return scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__j_2_F, "Statutory cross-reference directive mapping § 1(c) references to § 1(j)(2)(C) elsewhere in Title 26."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__j_4, "Paragraph (4) was repealed by Pub. L. 116-94 (SECURE Act) and has no operative text in TY 2025."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__j_5_A, "Capital gains bracket mapping under § 1(j)(5) is covered by sibling module IRC_001h_CapitalGains."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__j_5_B, "Capital gains 0%/15% statutory base amounts are covered by sibling module IRC_001h_CapitalGains."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__j_5_C, "Capital gains bracket inflation indexing is covered by sibling module IRC_001h_CapitalGains."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__j_6, "Section 15 mid-year rate-change proration is inapplicable to calendar-year 2025 individual returns."),
        OutOfScopeBlock(IrsSourceIds.USC_s3__b, "Short-year § 443(a)(1) returns and estates/trusts are outside calendar-year individual Form 1040 scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s3__c, "Legal characterization rule treating § 3 tax as imposed by § 1 for other Title 26 cross-references."),
        OutOfScopeBlock(IrsSourceIds.USC_s3__d, "Cross-reference defining taxable income under § 63 (verified in IRC_063_StandardDeduction)."),
        OutOfScopeBlock(IrsSourceIds.USC_s3__e, "Cross-reference to IRS computation of tax under § 6014; not applicable to self-computed returns.")
      ]
    )
  }

  // Theorem 1: Zero or negative taxable income produces $0 tax and is in scope.
  lemma Lemma_ZeroOrNegativeIncomeZeroTax(f: Facts)
    requires f.taxableIncome <= 0
    ensures Clause_3a_InRateScheduleScope(f)
    ensures ExpectedRegularTax(f) == 0
  {}

  // Theorem 1b: Strictly positive taxable income below $100,000 is enforced as
  // outside § 1(j)(2) rate-schedule scope because § 3(a) mandates the IRS Tax Table.
  lemma Lemma_Under100kOutOfRateScheduleScope(f: Facts, r: ReturnSnapshot)
    requires 0 < f.taxableIncome < TAX_TABLE_CEILING_2025
    ensures !Clause_3a_InRateScheduleScope(f)
    ensures !ReturnObeys_IRC_001j(f, r)
    ensures |Check_IRC_001j(f, r)| > 0
  {}

  // Helper: slice widths sum to Pos(ti).
  lemma Lemma_SlicesSumToPos(ti: Dollars, t: BracketThresholds)
    requires ValidThresholds(t)
    ensures Clause_1j_2_SliceWidth(ti, 0, t.b10)
            + Clause_1j_2_SliceWidth(ti, t.b10, t.b12)
            + Clause_1j_2_SliceWidth(ti, t.b12, t.b22)
            + Clause_1j_2_SliceWidth(ti, t.b22, t.b24)
            + Clause_1j_2_SliceWidth(ti, t.b24, t.b32)
            + Clause_1j_2_SliceWidth(ti, t.b32, t.b35)
            + Pos(ti - t.b35) == Pos(ti)
  {}

  // Theorem 2: Regular tax is always non-negative and bounded by 37% of Pos(ti) (hence <= Pos(ti)).
  lemma Lemma_TaxBounds(f: Facts)
    ensures 0 <= ExpectedRegularTax(f)
    ensures ExpectedRegularTax(f) <= RoundRatio(37 * Pos(f.taxableIncome), 100)
    ensures ExpectedRegularTax(f) <= Pos(f.taxableIncome)
  {
    var ti := f.taxableIncome;
    var fs := f.filingStatus;
    var t := Clause_1j_2_ThresholdsFor(fs);
    var cents := Clause_1j_2_TotalTaxCents(ti, fs);
    Lemma_SlicesSumToPos(ti, t);
    assert cents >= 0;
    assert cents <= 37 * Pos(ti);
    RoundRatioNonNeg(cents, 100);
    RoundRatioMonotone(cents, 37 * Pos(ti), 100);
    RoundRatioMonotone(37 * Pos(ti), 100 * Pos(ti), 100);
    assert RoundRatio(100 * Pos(ti), 100) == Pos(ti);
  }

  // Theorem 3: Monotonicity — earning more taxable income never lowers regular tax.
  lemma Lemma_TaxMonotone(ti1: Dollars, ti2: Dollars, fs: FilingStatus)
    requires ti1 <= ti2
    ensures Clause_1j_2_RegularTax(ti1, fs) <= Clause_1j_2_RegularTax(ti2, fs)
  {
    var c1 := Clause_1j_2_TotalTaxCents(ti1, fs);
    var c2 := Clause_1j_2_TotalTaxCents(ti2, fs);
    assert c1 <= c2;
    RoundRatioMonotone(c1, c2, 100);
  }

  // Theorem 4: Uniqueness — no loophole allows two distinct valid reported tax amounts.
  lemma Lemma_Uniqueness(f: Facts, r1: ReturnSnapshot, r2: ReturnSnapshot)
    requires ReturnObeys_IRC_001j(f, r1) && ReturnObeys_IRC_001j(f, r2)
    ensures r1.reportedTax == r2.reportedTax
  {}

  // Theorem 5: Statutory parity between MFJ and QSS filing statuses.
  lemma Lemma_MFJMatchesQSS(ti: Dollars)
    ensures Clause_1j_2_RegularTax(ti, MFJ) == Clause_1j_2_RegularTax(ti, QSS)
  {}

  // Theorem 6: Exact equivalence between 7-bracket sum and IRS 2025 Tax Computation Worksheet
  // subtraction amounts (irs-1040-inst-2025::sec::2025-tax-computation-worksheet-line-16::b02).
  lemma Lemma_SingleMatchesWorksheet(ti: Dollars)
    requires ti >= 100000
    ensures Clause_1j_2_TotalTaxCents(ti, Single) ==
      (if ti <= 103350 then 22 * ti - 508600
       else if ti <= 197300 then 24 * ti - 715300
       else if ti <= 250525 then 32 * ti - 2293700
       else if ti <= 626350 then 35 * ti - 3045275
       else 37 * ti - 4297975)
  {}
}
