/*
 * IRC § 1(j)(2) — Tax Year 2025 Regular Federal Income Tax Rate Schedules
 *
 * Blind statute-up formalization from:
 *   - usc-26-2025::sec::s1::{a,b,c,d,i}
 *   - irs-1040-inst-2025::sec::2025-tax-computation-worksheet-line-16::{b02,b03}
 *   - irs-1040-inst-2025::sec::assemble-your::b70
 *
 * Note on packet completeness: usc-26-2025::sec::s1::j was truncated in the
 * packet and the Tax Computation Worksheet begins at $100,000. The 10%/12%
 * thresholds below ($11,925/$48,475 Single & MFS; $23,850/$96,950 MFJ & QSS;
 * $17,000/$64,850 HOH) are uniquely implied by the official 2025 worksheet
 * subtraction amounts in b02/b03 and corroborated by Tax Table rows in b70.
 *
 * All calculations use exact integer cents (100 cents = $1) with a single
 * IRS whole-dollar half-up rounding via TaxCore.RoundRatio at the end.
 */

include "../shared/TaxCore.dfy"

module IRC_001j_RateSchedule {
  import opened TaxCore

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

  // block_id: usc-26-2025::sec::s1::a
  // block_id: irs-1040-inst-2025::sec::2025-tax-computation-worksheet-line-16::b02
  function Clause_1j_2_A_MFJThresholds(): BracketThresholds {
    BracketThresholds(23850, 96950, 206700, 394600, 501050, 751600)
  }

  // block_id: usc-26-2025::sec::s1::a (surviving spouse uses MFJ table)
  // block_id: irs-1040-inst-2025::sec::2025-tax-computation-worksheet-line-16::b02
  function Clause_1j_2_A_QSSThresholds(): BracketThresholds {
    Clause_1j_2_A_MFJThresholds()
  }

  // block_id: usc-26-2025::sec::s1::b
  // block_id: irs-1040-inst-2025::sec::2025-tax-computation-worksheet-line-16::b03
  function Clause_1j_2_B_HOHThresholds(): BracketThresholds {
    BracketThresholds(17000, 64850, 103350, 197300, 250500, 626350)
  }

  // block_id: usc-26-2025::sec::s1::c
  // block_id: irs-1040-inst-2025::sec::2025-tax-computation-worksheet-line-16::b02
  function Clause_1j_2_C_SingleThresholds(): BracketThresholds {
    BracketThresholds(11925, 48475, 103350, 197300, 250525, 626350)
  }

  // block_id: usc-26-2025::sec::s1::d
  // block_id: irs-1040-inst-2025::sec::2025-tax-computation-worksheet-line-16::b03
  function Clause_1j_2_D_MFSThresholds(): BracketThresholds {
    BracketThresholds(11925, 48475, 103350, 197300, 250525, 375800)
  }

  // block_id: usc-26-2025::sec::s1::{a,b,c,d}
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

  // block_id: usc-26-2025::sec::s1::i-1-A (10% initial bracket)
  function Clause_1j_2_Bracket10Cents(ti: Dollars, t: BracketThresholds): Cents
    requires ValidThresholds(t)
  {
    10 * Clause_1j_2_SliceWidth(ti, 0, t.b10)
  }

  // block_id: irs-1040-inst-2025::sec::2025-tax-computation-worksheet-line-16::b02 (12% bracket)
  function Clause_1j_2_Bracket12Cents(ti: Dollars, t: BracketThresholds): Cents
    requires ValidThresholds(t)
  {
    12 * Clause_1j_2_SliceWidth(ti, t.b10, t.b12)
  }

  // block_id: irs-1040-inst-2025::sec::2025-tax-computation-worksheet-line-16::{b02,b03} (22% bracket)
  function Clause_1j_2_Bracket22Cents(ti: Dollars, t: BracketThresholds): Cents
    requires ValidThresholds(t)
  {
    22 * Clause_1j_2_SliceWidth(ti, t.b12, t.b22)
  }

  // block_id: irs-1040-inst-2025::sec::2025-tax-computation-worksheet-line-16::{b02,b03} (24% bracket)
  function Clause_1j_2_Bracket24Cents(ti: Dollars, t: BracketThresholds): Cents
    requires ValidThresholds(t)
  {
    24 * Clause_1j_2_SliceWidth(ti, t.b22, t.b24)
  }

  // block_id: irs-1040-inst-2025::sec::2025-tax-computation-worksheet-line-16::{b02,b03} (32% bracket)
  function Clause_1j_2_Bracket32Cents(ti: Dollars, t: BracketThresholds): Cents
    requires ValidThresholds(t)
  {
    32 * Clause_1j_2_SliceWidth(ti, t.b24, t.b32)
  }

  // block_id: irs-1040-inst-2025::sec::2025-tax-computation-worksheet-line-16::{b02,b03} (35% bracket)
  function Clause_1j_2_Bracket35Cents(ti: Dollars, t: BracketThresholds): Cents
    requires ValidThresholds(t)
  {
    35 * Clause_1j_2_SliceWidth(ti, t.b32, t.b35)
  }

  // block_id: irs-1040-inst-2025::sec::2025-tax-computation-worksheet-line-16::{b02,b03} (37% bracket)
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
  // block_id: irs-1040-inst-2025::sec::2025-tax-computation-worksheet-line-16::{b02,b03}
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

  function ExpectedRegularTax(f: Facts): Dollars {
    Clause_1j_2_RegularTax(f.taxableIncome, f.filingStatus)
  }

  // Declarative statutory compliance predicate.
  predicate ReturnObeys_IRC_001j(f: Facts, r: ReturnSnapshot) {
    r.reportedTax == ExpectedRegularTax(f)
  }

  // Runtime checker with proven soundness and completeness.
  function Check_IRC_001j(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_IRC_001j(f, r)| == 0 ==> ReturnObeys_IRC_001j(f, r)
    ensures ReturnObeys_IRC_001j(f, r) ==> |Check_IRC_001j(f, r)| == 0
  {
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

  // Theorem 1: Zero or negative taxable income produces $0 tax.
  lemma Lemma_ZeroOrNegativeIncomeZeroTax(f: Facts)
    requires f.taxableIncome <= 0
    ensures ExpectedRegularTax(f) == 0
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
