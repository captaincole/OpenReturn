/*
 * Blind Statute-Up Return Checker: IRC §§ 408(d), 408(o), 408A
 * Nondeductible IRA Pro-Rata Basis & Backdoor Roth Conversions
 * (Form 8606 Parts I & II, Tax Year 2025)
 *
 * Blind translation from:
 *   formal/dafny/packets/IRC_408_ProRataIraBasis.md
 *
 * Zero float64: all dollar amounts are exact unbounded `Dollars` (`int`),
 * and the Form 8606 Line 10 pro-rata ratio is an exact scaled integer
 * (`RoundRatio`) using `TaxCore`.
 */

include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"

module IRC_408_ProRataIraBasis {
  import opened TaxCore
  import IrsSourceIds

  // ---------------------------------------------------------------------------
  // Policy & Conflict / Ambiguity Annotation (per CONFLICTS.md)
  // ---------------------------------------------------------------------------

  datatype RatioPrecision =
    | Scale1000   // 3 decimal places (minimum stated on Form 8606 line 10)
    | Scale10000  // 4 decimal places (common tax-software precision)

  function RatioScale(prec: RatioPrecision): int
    ensures RatioScale(prec) > 0
  {
    match prec
    case Scale1000 => 1000
    case Scale10000 => 10000
  }

  /*
   * Form 8606 Line 10 instructs: "Enter the result as a decimal rounded to at
   * least 3 places." This creates a genuine precision choice between 3 decimal
   * places and higher precision (4+ decimal places).
   */
  const ACTIVE_LINE10_RATIO_RULE: RuleChoice<RatioPrecision> := RuleChoice(
    id := "408-LINE10-RATIO-PRECISION",
    chosen := Scale10000,
    rejected := Scale1000,
    chosenSource := IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_i__b03,
    rejectedSource := IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_i__b03,
    reason := "Form 8606 Line 10 requires rounding to 'at least 3 places'. Scale 10000 (4 decimal places) is used as the canonical expected display scale while the checker accepts any ratio rounded to at least 3 decimal places (3, 4, 5+ decimal places, or exact rational)."
  )

  function ConflictRecord(): RuleConflictRecord {
    RuleConflictRecord(
      id := ACTIVE_LINE10_RATIO_RULE.id,
      moduleName := "IRC_408_ProRataIraBasis",
      kind := "choice",
      chosenLabel := "Scale10000 (4 decimal places)",
      rejectedLabel := "Scale1000 (3 decimal places)",
      chosenSource := ACTIVE_LINE10_RATIO_RULE.chosenSource,
      rejectedSource := ACTIVE_LINE10_RATIO_RULE.rejectedSource,
      whenScope := "When line 5 < line 9 and line 5 * 1000 is not evenly divisible by line 9",
      reason := ACTIVE_LINE10_RATIO_RULE.reason
    )
  }

  datatype Policy = Policy(
    line10Precision: RatioPrecision
  )

  const DEFAULT_POLICY: Policy := Policy(
    line10Precision := ACTIVE_LINE10_RATIO_RULE.chosen
  )

  // ---------------------------------------------------------------------------
  // Typed Input Facts & Return Snapshot
  // ---------------------------------------------------------------------------

  // Form 8606 line 14 instructions add prior Line 15c Worksheet line 6 basis
  // directly to line 14, whereas the Total Basis Chart says to add it to next
  // year's line 2 (doing both double-counts basis).
  datatype WorksheetBasisPlacement =
    | AddOnCurrentLine14
    | DeferToNextYearLine2

  const ACTIVE_8606_WORKSHEET_BASIS_RULE: RuleChoice<WorksheetBasisPlacement> := RuleChoice(
    id             := "408D-PRIOR-15C-BASIS",
    chosen         := AddOnCurrentLine14,
    rejected       := DeferToNextYearLine2,
    chosenSource   := IrsSourceIds.CORPUS_irs_8606_inst_2025__line_14__b01,
    rejectedSource := IrsSourceIds.CORPUS_irs_8606_inst_2025__total_basis_chart_line_2__b01,
    reason         := "Follows Line 14 instructions (add earlier Line 15c Worksheet line 6 basis on current Line 14) so next year's Line 2 carries it forward once without double-counting."
  )

  function WorksheetBasisConflictRecord(): RuleConflictRecord {
    RuleConflictRecord(
      id             := ACTIVE_8606_WORKSHEET_BASIS_RULE.id,
      moduleName     := "IRC_408_ProRataIraBasis",
      kind           := "partial_conflict",
      chosenLabel    := "AddOnCurrentLine14",
      rejectedLabel  := "DeferToNextYearLine2",
      chosenSource   := ACTIVE_8606_WORKSHEET_BASIS_RULE.chosenSource,
      rejectedSource := ACTIVE_8606_WORKSHEET_BASIS_RULE.rejectedSource,
      whenScope      := "earlierWorksheetBasis > 0 (repaid qualified birth/adoption/disaster distribution)",
      reason         := ACTIVE_8606_WORKSHEET_BASIS_RULE.reason
    )
  }

  datatype Facts = Facts(
    // § 408(o) — Nondeductible contributions & prior-year basis ledger witness
    nondeductibleContrib: Dollars,      // Line 1: 2025 nondeductible traditional IRA contributions (incl. Jan 1–Apr 15, 2026)
    priorYearBasis: Dollars,            // Line 2: total basis from prior Form 8606 line 14 (adjusted if needed)
    postYearEndContribs: Dollars,       // Line 4: portion of line 1 made Jan 1, 2026 – Apr 15, 2026

    // § 408(d)(2) — Year-end aggregation & distributions
    yearEndIraBalance: Dollars,         // Line 6 base: aggregate Dec 31, 2025 value of ALL traditional, SEP, SIMPLE IRAs
    outstandingRollovers: Dollars,      // Line 6 addition: outstanding rollovers
    repaymentsReducingLine6: Dollars,   // Line 6 subtraction: certain 2025 retirement plan repayments treated as rollovers
    distributions: Dollars,             // Line 7: total 2025 non-conversion distributions
    rothConversions: Dollars,           // Line 8: net amount converted from traditional/SEP/SIMPLE IRAs to Roth IRAs

    // Line 15b / 15c adjustments & Line 15c Worksheet carryforward basis (§ 408(d) prior repayment)
    disasterDistributions: Dollars,     // Line 15b: qualified disaster distributions on line 15a (Form 8915-F)
    repaymentsReducingLine15c: Dollars, // Line 15c subtraction: certain 2025 repayments (non-8915-F)
    earlierWorksheetBasis: Dollars      // Line 14 addition from prior Line 15c Worksheet line 6
  )

  predicate ValidFacts(f: Facts) {
    f.nondeductibleContrib >= 0 &&
    f.priorYearBasis >= 0 &&
    0 <= f.postYearEndContribs <= f.nondeductibleContrib &&
    f.yearEndIraBalance >= 0 &&
    f.outstandingRollovers >= 0 &&
    f.repaymentsReducingLine6 >= 0 &&
    f.distributions >= 0 &&
    f.rothConversions >= 0 &&
    f.disasterDistributions >= 0 &&
    f.repaymentsReducingLine15c >= 0 &&
    f.earlierWorksheetBasis >= 0
  }

  datatype ReturnSnapshot = ReturnSnapshot(
    line1_nondeductibleContrib: Dollars,
    line2_priorYearBasis: Dollars,
    line3_totalBasis: Dollars,
    line4_postYearEndContribs: Dollars,
    line5_basisAvailable: Dollars,
    line6_yearEndIraBalance: Dollars,
    line7_distributions: Dollars,
    line8_rothConversions: Dollars,
    line9_totalValue: Dollars,
    line10_nontaxableRatioScaled: int,
    line11_nontaxableConversions: Dollars,
    line12_nontaxableDistributions: Dollars,
    line13_totalNontaxable: Dollars,
    line14_endingBasis: Dollars,
    line15a_taxableDistributions: Dollars,
    line15b_disasterDistributions: Dollars,
    line15c_taxableAmount: Dollars,
    line16_conversionAmount: Dollars,
    line17_conversionBasis: Dollars,
    line18_taxableConversion: Dollars
  )

  // ---------------------------------------------------------------------------
  // Clause-Atomic Statutory Functions (Form 8606 Parts I & II, TY 2025)
  // ---------------------------------------------------------------------------

  // `usc-26-2025::sec::s408::o-1`, `usc-26-2025::sec::s408::o-2-C`,
  // `irs-8606-face-2025::sec::face-part-i::b02`, `irs-8606-inst-2025::sec::line-1::b01`
  function Clause_408_o_Line1_NondeductibleContrib(f: Facts): Dollars
    requires ValidFacts(f)
    ensures Clause_408_o_Line1_NondeductibleContrib(f) >= 0
  {
    f.nondeductibleContrib
  }

  // `usc-26-2025::sec::s408::o-4-B`,
  // `irs-8606-face-2025::sec::face-part-i::b02`, `irs-8606-inst-2025::sec::line-2::b01`,
  // `irs-8606-inst-2025::sec::total-basis-chart-line-2::b01`
  function Clause_408_o_Line2_PriorYearBasis(f: Facts): Dollars
    requires ValidFacts(f)
    ensures Clause_408_o_Line2_PriorYearBasis(f) >= 0
  {
    f.priorYearBasis
  }

  // `irs-8606-face-2025::sec::face-part-i::b02` (Line 3: Add lines 1 and 2)
  function Clause_408_o_Line3_TotalBasis(f: Facts): Dollars
    requires ValidFacts(f)
    ensures Clause_408_o_Line3_TotalBasis(f) >= 0
  {
    Clause_408_o_Line1_NondeductibleContrib(f) + Clause_408_o_Line2_PriorYearBasis(f)
  }

  // `irs-8606-face-2025::sec::face-part-i::b02`
  // Contribution-only branch: "In 2025, did you take a distribution from a traditional IRA,
  // or make a Roth IRA conversion? No: Enter the amount from line 3 on line 14. Do not
  // complete the rest of Part I."
  predicate Clause_408_IsContributionOnly(f: Facts)
    requires ValidFacts(f)
  {
    f.distributions == 0 && f.rothConversions == 0
  }

  // `irs-8606-face-2025::sec::face-part-i::b02`, `irs-8606-inst-2025::sec::line-4::b01`
  // Line 4: Contributions included on line 1 made Jan 1, 2026 – Apr 15, 2026.
  function Clause_408_o_Line4_PostYearEndContribs(f: Facts): Dollars
    requires ValidFacts(f)
    ensures Clause_408_o_Line4_PostYearEndContribs(f) >= 0
  {
    if Clause_408_IsContributionOnly(f) then 0 else f.postYearEndContribs
  }

  // `irs-8606-face-2025::sec::face-part-i::b02` (Line 5: Subtract line 4 from line 3)
  function Clause_408_o_Line5_BasisAvailable(f: Facts): Dollars
    requires ValidFacts(f)
    ensures 0 <= Clause_408_o_Line5_BasisAvailable(f) <= Clause_408_o_Line3_TotalBasis(f)
  {
    if Clause_408_IsContributionOnly(f) then 0
    else Pos(Clause_408_o_Line3_TotalBasis(f) - Clause_408_o_Line4_PostYearEndContribs(f))
  }

  // `usc-26-2025::sec::s408::d-2`, `irs-8606-face-2025::sec::face-part-i::b02`,
  // `irs-8606-inst-2025::sec::line-6::b01`,
  // `irs-8606-inst-2025::sec::repayments-in-2025-of-certain-2025-retirement::b01`
  // Line 6: Dec 31 value of all traditional/SEP/SIMPLE IRAs + outstanding rollovers
  //         - certain 2025 retirement plan distribution repayments treated as rollovers, floored at 0.
  function Clause_408_d2_Line6_YearEndIraBalance(f: Facts): Dollars
    requires ValidFacts(f)
    ensures Clause_408_d2_Line6_YearEndIraBalance(f) >= 0
  {
    if Clause_408_IsContributionOnly(f) then 0
    else Pos(f.yearEndIraBalance + f.outstandingRollovers - f.repaymentsReducingLine6)
  }

  // `usc-26-2025::sec::s408::d-2`, `irs-8606-face-2025::sec::face-part-i::b03`,
  // `irs-8606-inst-2025::sec::line-7::b01`, `irs-8606-inst-2025::sec::line-7::b02`
  function Clause_408_d2_Line7_Distributions(f: Facts): Dollars
    requires ValidFacts(f)
    ensures Clause_408_d2_Line7_Distributions(f) >= 0
  {
    f.distributions
  }

  // `usc-26-2025::sec::s408a::d-3-C`, `irs-8606-face-2025::sec::face-part-i::b03`,
  // `irs-8606-inst-2025::sec::line-8::b01`
  function Clause_408A_d3C_Line8_RothConversions(f: Facts): Dollars
    requires ValidFacts(f)
    ensures Clause_408A_d3C_Line8_RothConversions(f) >= 0
  {
    f.rothConversions
  }

  // `usc-26-2025::sec::s408::d-2`, `irs-8606-face-2025::sec::face-part-i::b03`
  // Line 9: Add lines 6, 7, and 8.
  function Clause_408_d2_Line9_TotalValue(f: Facts): Dollars
    requires ValidFacts(f)
    ensures Clause_408_d2_Line9_TotalValue(f) >= 0
  {
    if Clause_408_IsContributionOnly(f) then 0
    else
      Clause_408_d2_Line6_YearEndIraBalance(f)
      + Clause_408_d2_Line7_Distributions(f)
      + Clause_408A_d3C_Line8_RothConversions(f)
  }

  // `irs-8606-face-2025::sec::face-part-i::b03`
  // Line 10: Divide line 5 by line 9, rounded to at least 3 decimal places, capped at 1.000 (scale).
  function Clause_408_d2_Line10_NontaxableRatioScaled(f: Facts, p: Policy): int
    requires ValidFacts(f)
    ensures 0 <= Clause_408_d2_Line10_NontaxableRatioScaled(f, p) <= RatioScale(p.line10Precision)
  {
    var scale := RatioScale(p.line10Precision);
    var line5 := Clause_408_o_Line5_BasisAvailable(f);
    var line9 := Clause_408_d2_Line9_TotalValue(f);
    if Clause_408_IsContributionOnly(f) || line9 == 0 then 0
    else if line5 >= line9 then scale
    else
      var raw := RoundRatio(line5 * scale, line9);
      Min(scale, raw)
  }

  // Helper lemma: RoundRatio(a * s, s) == a for any s > 0.
  lemma Lemma_RoundRatioSelf(a: int, s: int)
    requires s > 0
    ensures RoundRatio(a * s, s) == a
  {
    var num := 2 * (a * s) + s;
    var k := 2 * s;
    var q := num / k;
    var rem := num % k;
    assert q * k + rem == num;
    assert 0 <= rem < k;
    assert (q - a) * k == s - rem;
    if q > a {
      assert q - a >= 1;
      assert (q - a) * k >= k;
    } else if q < a {
      assert a - q >= 1;
      assert (a - q) * k >= k;
      assert rem - s >= k;
    }
  }

  // Helper lemma: RoundRatio(a * r, s) <= a when 0 <= r <= s and a >= 0.
  lemma Lemma_ScaledMulBounded(a: int, r: int, s: int)
    requires a >= 0 && 0 <= r <= s && s > 0
    ensures 0 <= RoundRatio(a * r, s) <= a
  {
    assert a * r >= 0;
    assert a * (s - r) >= 0;
    assert a * r <= a * s;
    RoundRatioNonNeg(a * r, s);
    RoundRatioMonotone(a * r, a * s, s);
    Lemma_RoundRatioSelf(a, s);
  }

  // `irs-8606-face-2025::sec::face-part-i::b03`
  // Line 11: Multiply line 8 by line 10 (nontaxable portion of Roth conversions).
  function Clause_408_d2_Line11_NontaxableConversions(f: Facts, p: Policy): Dollars
    requires ValidFacts(f)
    ensures 0 <= Clause_408_d2_Line11_NontaxableConversions(f, p) <= Clause_408A_d3C_Line8_RothConversions(f)
  {
    var scale := RatioScale(p.line10Precision);
    var line8 := Clause_408A_d3C_Line8_RothConversions(f);
    var ratio := Clause_408_d2_Line10_NontaxableRatioScaled(f, p);
    Lemma_ScaledMulBounded(line8, ratio, scale);
    if Clause_408_IsContributionOnly(f) then 0
    else RoundRatio(line8 * ratio, scale)
  }

  // `irs-8606-face-2025::sec::face-part-i::b03`
  // Line 12: Multiply line 7 by line 10 (nontaxable portion of non-conversion distributions).
  function Clause_408_d2_Line12_NontaxableDistributions(f: Facts, p: Policy): Dollars
    requires ValidFacts(f)
    ensures 0 <= Clause_408_d2_Line12_NontaxableDistributions(f, p) <= Clause_408_d2_Line7_Distributions(f)
  {
    var scale := RatioScale(p.line10Precision);
    var line7 := Clause_408_d2_Line7_Distributions(f);
    var ratio := Clause_408_d2_Line10_NontaxableRatioScaled(f, p);
    Lemma_ScaledMulBounded(line7, ratio, scale);
    if Clause_408_IsContributionOnly(f) then 0
    else RoundRatio(line7 * ratio, scale)
  }

  // `irs-8606-face-2025::sec::face-part-i::b03`
  // Line 13: Add lines 11 and 12 (capped at line 5 so rounding cannot create negative basis or recover excess basis).
  function Clause_408_d2_Line13_TotalNontaxable(f: Facts, p: Policy): Dollars
    requires ValidFacts(f)
    ensures 0 <= Clause_408_d2_Line13_TotalNontaxable(f, p) <= Clause_408_o_Line5_BasisAvailable(f)
    ensures Clause_408_d2_Line13_TotalNontaxable(f, p) <= Clause_408_o_Line3_TotalBasis(f)
  {
    if Clause_408_IsContributionOnly(f) then 0
    else Min(
      Clause_408_o_Line5_BasisAvailable(f),
      Clause_408_d2_Line11_NontaxableConversions(f, p) + Clause_408_d2_Line12_NontaxableDistributions(f, p)
    )
  }

  // `usc-26-2025::sec::s408::o-4-B`,
  // `irs-8606-face-2025::sec::face-part-i::b02`,
  // `irs-8606-face-2025::sec::face-part-i::b03`,
  // `irs-8606-inst-2025::sec::line-14::b01`
  // Line 14: Ending basis carryforward witness to TY 2026.
  // If contribution-only, line 3 flows directly to line 14; otherwise Pos(line 3 - line 13).
  function Clause_408_o_Line14_EndingBasis(f: Facts, p: Policy): Dollars
    requires ValidFacts(f)
    ensures 0 <= Clause_408_o_Line14_EndingBasis(f, p) <= Clause_408_o_Line3_TotalBasis(f) + f.earlierWorksheetBasis
  {
    if Clause_408_IsContributionOnly(f) then
      Clause_408_o_Line3_TotalBasis(f)
    else
      Pos(Clause_408_o_Line3_TotalBasis(f) - Clause_408_d2_Line13_TotalNontaxable(f, p))
      + (if ACTIVE_8606_WORKSHEET_BASIS_RULE.chosen == AddOnCurrentLine14 then f.earlierWorksheetBasis else 0)
  }

  // `irs-8606-face-2025::sec::face-part-i-2::b01`
  // Line 15a: Subtract line 12 from line 7.
  function Clause_408_d1_Line15a_TaxableDistributions(f: Facts, p: Policy): Dollars
    requires ValidFacts(f)
    ensures 0 <= Clause_408_d1_Line15a_TaxableDistributions(f, p) <= Clause_408_d2_Line7_Distributions(f)
  {
    if Clause_408_IsContributionOnly(f) then 0
    else Pos(Clause_408_d2_Line7_Distributions(f) - Clause_408_d2_Line12_NontaxableDistributions(f, p))
  }

  // `irs-8606-face-2025::sec::face-part-i-2::b01`
  // Line 15b: Qualified disaster distributions attributable to line 15a (Form 8915-F).
  function Clause_408_d1_Line15b_DisasterDistributions(f: Facts, p: Policy): Dollars
    requires ValidFacts(f)
    ensures 0 <= Clause_408_d1_Line15b_DisasterDistributions(f, p) <= Clause_408_d1_Line15a_TaxableDistributions(f, p)
  {
    if Clause_408_IsContributionOnly(f) then 0
    else Min(f.disasterDistributions, Clause_408_d1_Line15a_TaxableDistributions(f, p))
  }

  // `irs-8606-face-2025::sec::face-part-i-2::b01`
  // Line 15c: Taxable amount = line 15a - line 15b - certain 2025 repayments, floored at 0.
  function Clause_408_d1_Line15c_TaxableAmount(f: Facts, p: Policy): Dollars
    requires ValidFacts(f)
    ensures 0 <= Clause_408_d1_Line15c_TaxableAmount(f, p) <= Clause_408_d1_Line15a_TaxableDistributions(f, p)
  {
    if Clause_408_IsContributionOnly(f) then 0
    else Pos(
      Clause_408_d1_Line15a_TaxableDistributions(f, p)
      - Clause_408_d1_Line15b_DisasterDistributions(f, p)
      - f.repaymentsReducingLine15c
    )
  }

  // `usc-26-2025::sec::s408a::d-3-C`,
  // `irs-8606-face-2025::sec::face-part-i-2::b01`
  // Line 16: Net amount converted from traditional IRAs to Roth IRAs.
  function Clause_408A_d3_Line16_ConversionAmount(f: Facts): Dollars
    requires ValidFacts(f)
    ensures Clause_408A_d3_Line16_ConversionAmount(f) == Clause_408A_d3C_Line8_RothConversions(f)
  {
    Clause_408A_d3C_Line8_RothConversions(f)
  }

  // `irs-8606-face-2025::sec::face-part-i-2::b02`
  // Line 17: Basis in conversion (from line 11).
  function Clause_408A_d3_Line17_ConversionBasis(f: Facts, p: Policy): Dollars
    requires ValidFacts(f)
    ensures 0 <= Clause_408A_d3_Line17_ConversionBasis(f, p) <= Clause_408A_d3_Line16_ConversionAmount(f)
  {
    if Clause_408_IsContributionOnly(f) then 0
    else Clause_408_d2_Line11_NontaxableConversions(f, p)
  }

  // `usc-26-2025::sec::s408a::d-3-A`,
  // `irs-8606-face-2025::sec::face-part-i-2::b02`
  // Line 18: Taxable conversion amount = Pos(line 16 - line 17).
  function Clause_408A_d3A_Line18_TaxableConversion(f: Facts, p: Policy): Dollars
    requires ValidFacts(f)
    ensures 0 <= Clause_408A_d3A_Line18_TaxableConversion(f, p) <= Clause_408A_d3_Line16_ConversionAmount(f)
  {
    Pos(Clause_408A_d3_Line16_ConversionAmount(f) - Clause_408A_d3_Line17_ConversionBasis(f, p))
  }

  // Line 10 precision acceptance ("rounded to at least 3 places"):
  // Any ratio r (represented at scale 10000) rounded to 3, 4, 5+ decimal places or
  // exact rational lies within half-ULP of 3 decimal places (0.0005 = 5 / 10000) of
  // the exact rational line5 / line9: |r * line9 - 10000 * line5| <= 5 * line9.
  // Boundary cases (contribution-only, line5 == 0, or line5 >= line9) remain exact.
  predicate Clause_408_d2_Line10_RatioWithinAtLeast3Places(f: Facts, reportedRatioScaled: int)
    requires ValidFacts(f)
  {
    var line5 := Clause_408_o_Line5_BasisAvailable(f);
    var line9 := Clause_408_d2_Line9_TotalValue(f);
    if Clause_408_IsContributionOnly(f) || line9 == 0 || line5 == 0 then
      reportedRatioScaled == 0
    else if line5 >= line9 then
      reportedRatioScaled == 10000
    else
      0 <= reportedRatioScaled <= 10000 &&
      reportedRatioScaled * line9 >= 10000 * line5 - 5 * line9 &&
      reportedRatioScaled * line9 <= 10000 * line5 + 5 * line9
  }

  // Lines 11 & 12 precision acceptance:
  // For any valid "at least 3 decimal places" ratio r in [line5/line9 - 0.0005, line5/line9 + 0.0005]
  // that rounds to `reportedRatioScaled` at scale 10000, `RoundRatio(amount * r)` lies within both:
  //   (1) the exact-rational ± 0.0005 band around (amount * line5 / line9), and
  //   (2) the ± 0.00005 band around (amount * reportedRatioScaled / 10000).
  // Boundary cases (contribution-only, line5 == 0, line5 >= line9) remain exact.
  predicate Clause_408_d2_ProRataProductValid(
    f: Facts,
    amount: Dollars,
    reportedRatioScaled: int,
    reportedProduct: Dollars
  )
    requires ValidFacts(f) && amount >= 0
  {
    var line5 := Clause_408_o_Line5_BasisAvailable(f);
    var line9 := Clause_408_d2_Line9_TotalValue(f);
    if Clause_408_IsContributionOnly(f) || line9 == 0 || line5 == 0 then
      reportedProduct == 0
    else if line5 >= line9 then
      reportedProduct == amount
    else
      var exactLo := RoundRatio(amount * Pos(2000 * line5 - line9), 2000 * line9);
      var exactHi := RoundRatio(amount * Min(2000 * line9, 2000 * line5 + line9), 2000 * line9);
      var repLo := RoundRatio(amount * Pos(2 * reportedRatioScaled - 1), 20000);
      var repHi := RoundRatio(amount * Min(20000, 2 * reportedRatioScaled + 1), 20000);
      0 <= reportedProduct <= amount &&
      exactLo <= reportedProduct <= exactHi &&
      repLo <= reportedProduct <= repHi
  }

  // ---------------------------------------------------------------------------
  // Declarative Compliance Predicate
  // ---------------------------------------------------------------------------

  predicate ReturnObeys_IRC_408_WithPolicy(f: Facts, r: ReturnSnapshot, p: Policy)
    requires ValidFacts(f)
  {
    var worksheetBasisAdd :=
      if Clause_408_IsContributionOnly(f) then 0
      else if ACTIVE_8606_WORKSHEET_BASIS_RULE.chosen == AddOnCurrentLine14 then f.earlierWorksheetBasis
      else 0;
    var expLine13 :=
      if Clause_408_IsContributionOnly(f) then 0
      else Min(Clause_408_o_Line5_BasisAvailable(f), r.line11_nontaxableConversions + r.line12_nontaxableDistributions);
    var expLine14 :=
      if Clause_408_IsContributionOnly(f) then Clause_408_o_Line3_TotalBasis(f)
      else Pos(Clause_408_o_Line3_TotalBasis(f) - r.line13_totalNontaxable) + worksheetBasisAdd;
    var expLine15a :=
      if Clause_408_IsContributionOnly(f) then 0
      else Pos(Clause_408_d2_Line7_Distributions(f) - r.line12_nontaxableDistributions);
    var expLine15b :=
      if Clause_408_IsContributionOnly(f) then 0
      else Min(f.disasterDistributions, r.line15a_taxableDistributions);
    var expLine15c :=
      if Clause_408_IsContributionOnly(f) then 0
      else Pos(r.line15a_taxableDistributions - r.line15b_disasterDistributions - f.repaymentsReducingLine15c);
    var expLine17 :=
      if Clause_408_IsContributionOnly(f) then 0
      else r.line11_nontaxableConversions;
    var expLine18 :=
      Pos(Clause_408A_d3_Line16_ConversionAmount(f) - r.line17_conversionBasis);
    var canonicalRatio := Clause_408_d2_Line10_NontaxableRatioScaled(f, p);
    canonicalRatio >= 0 &&
    r.line1_nondeductibleContrib == Clause_408_o_Line1_NondeductibleContrib(f) &&
    r.line2_priorYearBasis == Clause_408_o_Line2_PriorYearBasis(f) &&
    r.line3_totalBasis == Clause_408_o_Line3_TotalBasis(f) &&
    r.line4_postYearEndContribs == Clause_408_o_Line4_PostYearEndContribs(f) &&
    r.line5_basisAvailable == Clause_408_o_Line5_BasisAvailable(f) &&
    r.line6_yearEndIraBalance == Clause_408_d2_Line6_YearEndIraBalance(f) &&
    r.line7_distributions == Clause_408_d2_Line7_Distributions(f) &&
    r.line8_rothConversions == Clause_408A_d3C_Line8_RothConversions(f) &&
    r.line9_totalValue == Clause_408_d2_Line9_TotalValue(f) &&
    Clause_408_d2_Line10_RatioWithinAtLeast3Places(f, r.line10_nontaxableRatioScaled) &&
    Clause_408_d2_ProRataProductValid(f, Clause_408A_d3C_Line8_RothConversions(f), r.line10_nontaxableRatioScaled, r.line11_nontaxableConversions) &&
    Clause_408_d2_ProRataProductValid(f, Clause_408_d2_Line7_Distributions(f), r.line10_nontaxableRatioScaled, r.line12_nontaxableDistributions) &&
    r.line13_totalNontaxable == expLine13 &&
    r.line14_endingBasis == expLine14 &&
    r.line15a_taxableDistributions == expLine15a &&
    r.line15b_disasterDistributions == expLine15b &&
    r.line15c_taxableAmount == expLine15c &&
    r.line16_conversionAmount == Clause_408A_d3_Line16_ConversionAmount(f) &&
    r.line17_conversionBasis == expLine17 &&
    r.line18_taxableConversion == expLine18
  }

  predicate ReturnObeys_IRC_408(f: Facts, r: ReturnSnapshot)
    requires ValidFacts(f)
  {
    ReturnObeys_IRC_408_WithPolicy(f, r, DEFAULT_POLICY)
  }

  // ---------------------------------------------------------------------------
  // Runtime Checker with Soundness Proof
  // ---------------------------------------------------------------------------

  function CheckField(
    clause: string,
    reason: string,
    expected: Dollars,
    actual: Dollars
  ): seq<ClauseViolation>
    ensures |CheckField(clause, reason, expected, actual)| == 0 <==> actual == expected
  {
    if actual == expected then []
    else [ClauseViolation("IRC_408", clause, reason, expected, actual)]
  }

  function Check_IRC_408_WithPolicy(f: Facts, r: ReturnSnapshot, p: Policy): seq<ClauseViolation>
    requires ValidFacts(f)
    ensures |Check_IRC_408_WithPolicy(f, r, p)| == 0 ==> ReturnObeys_IRC_408_WithPolicy(f, r, p)
  {
    // Reference canonical values under `p` for diagnostic reporting and full clause traceability.
    var canLine10 := Clause_408_d2_Line10_NontaxableRatioScaled(f, p);
    var canLine11 := Clause_408_d2_Line11_NontaxableConversions(f, p);
    var canLine12 := Clause_408_d2_Line12_NontaxableDistributions(f, p);
    var _ := Clause_408_d2_Line13_TotalNontaxable(f, p);
    var _ := Clause_408_o_Line14_EndingBasis(f, p);
    var _ := Clause_408_d1_Line15a_TaxableDistributions(f, p);
    var _ := Clause_408_d1_Line15b_DisasterDistributions(f, p);
    var _ := Clause_408_d1_Line15c_TaxableAmount(f, p);
    var _ := Clause_408A_d3_Line17_ConversionBasis(f, p);
    var _ := Clause_408A_d3A_Line18_TaxableConversion(f, p);

    var worksheetBasisAdd :=
      if Clause_408_IsContributionOnly(f) then 0
      else if ACTIVE_8606_WORKSHEET_BASIS_RULE.chosen == AddOnCurrentLine14 then f.earlierWorksheetBasis
      else 0;
    var expLine13 :=
      if Clause_408_IsContributionOnly(f) then 0
      else Min(Clause_408_o_Line5_BasisAvailable(f), r.line11_nontaxableConversions + r.line12_nontaxableDistributions);
    var expLine14 :=
      if Clause_408_IsContributionOnly(f) then Clause_408_o_Line3_TotalBasis(f)
      else Pos(Clause_408_o_Line3_TotalBasis(f) - r.line13_totalNontaxable) + worksheetBasisAdd;
    var expLine15a :=
      if Clause_408_IsContributionOnly(f) then 0
      else Pos(Clause_408_d2_Line7_Distributions(f) - r.line12_nontaxableDistributions);
    var expLine15b :=
      if Clause_408_IsContributionOnly(f) then 0
      else Min(f.disasterDistributions, r.line15a_taxableDistributions);
    var expLine15c :=
      if Clause_408_IsContributionOnly(f) then 0
      else Pos(r.line15a_taxableDistributions - r.line15b_disasterDistributions - f.repaymentsReducingLine15c);
    var expLine17 :=
      if Clause_408_IsContributionOnly(f) then 0
      else r.line11_nontaxableConversions;
    var expLine18 :=
      Pos(Clause_408A_d3_Line16_ConversionAmount(f) - r.line17_conversionBasis);

    CheckField("line1", "Line 1 must equal 2025 nondeductible traditional IRA contributions",
      Clause_408_o_Line1_NondeductibleContrib(f), r.line1_nondeductibleContrib) +
    CheckField("line2", "Line 2 must equal prior-year IRA basis witness",
      Clause_408_o_Line2_PriorYearBasis(f), r.line2_priorYearBasis) +
    CheckField("line3", "Line 3 must equal line 1 + line 2",
      Clause_408_o_Line3_TotalBasis(f), r.line3_totalBasis) +
    CheckField("line4", "Line 4 must equal Jan 1–Apr 15 2026 contributions (0 if contribution-only)",
      Clause_408_o_Line4_PostYearEndContribs(f), r.line4_postYearEndContribs) +
    CheckField("line5", "Line 5 must equal Pos(line 3 - line 4) (0 if contribution-only)",
      Clause_408_o_Line5_BasisAvailable(f), r.line5_basisAvailable) +
    CheckField("line6", "Line 6 must equal aggregate Dec 31 IRA balance + rollovers - repayments (floored at 0)",
      Clause_408_d2_Line6_YearEndIraBalance(f), r.line6_yearEndIraBalance) +
    CheckField("line7", "Line 7 must equal total 2025 non-conversion distributions",
      Clause_408_d2_Line7_Distributions(f), r.line7_distributions) +
    CheckField("line8", "Line 8 must equal net 2025 Roth conversions",
      Clause_408A_d3C_Line8_RothConversions(f), r.line8_rothConversions) +
    CheckField("line9", "Line 9 must equal line 6 + line 7 + line 8",
      Clause_408_d2_Line9_TotalValue(f), r.line9_totalValue) +
    (if Clause_408_d2_Line10_RatioWithinAtLeast3Places(f, r.line10_nontaxableRatioScaled) then []
     else [ClauseViolation("IRC_408", "line10",
       "Line 10 must equal min(1, line 5 / line 9) rounded to at least 3 decimal places",
       canLine10, r.line10_nontaxableRatioScaled)]) +
    (if Clause_408_d2_ProRataProductValid(f, Clause_408A_d3C_Line8_RothConversions(f), r.line10_nontaxableRatioScaled, r.line11_nontaxableConversions) then []
     else [ClauseViolation("IRC_408", "line11",
       "Line 11 must equal line 8 * line 10 consistent with rounding to at least 3 decimal places",
       canLine11, r.line11_nontaxableConversions)]) +
    (if Clause_408_d2_ProRataProductValid(f, Clause_408_d2_Line7_Distributions(f), r.line10_nontaxableRatioScaled, r.line12_nontaxableDistributions) then []
     else [ClauseViolation("IRC_408", "line12",
       "Line 12 must equal line 7 * line 10 consistent with rounding to at least 3 decimal places",
       canLine12, r.line12_nontaxableDistributions)]) +
    CheckField("line13", "Line 13 must equal min(line 5, line 11 + line 12)",
      expLine13, r.line13_totalNontaxable) +
    CheckField("line14", "Line 14 must equal ending basis carryforward to TY 2026",
      expLine14, r.line14_endingBasis) +
    CheckField("line15a", "Line 15a must equal Pos(line 7 - line 12)",
      expLine15a, r.line15a_taxableDistributions) +
    CheckField("line15b", "Line 15b must equal qualified disaster distributions capped at line 15a",
      expLine15b, r.line15b_disasterDistributions) +
    CheckField("line15c", "Line 15c must equal Pos(line 15a - line 15b - repayments)",
      expLine15c, r.line15c_taxableAmount) +
    CheckField("line16", "Line 16 must equal line 8 Roth conversion amount",
      Clause_408A_d3_Line16_ConversionAmount(f), r.line16_conversionAmount) +
    CheckField("line17", "Line 17 must equal line 11 conversion basis",
      expLine17, r.line17_conversionBasis) +
    CheckField("line18", "Line 18 must equal Pos(line 16 - line 17)",
      expLine18, r.line18_taxableConversion)
  }

  function Check_IRC_408(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    requires ValidFacts(f)
    ensures |Check_IRC_408(f, r)| == 0 ==> ReturnObeys_IRC_408(f, r)
  {
    Check_IRC_408_WithPolicy(f, r, DEFAULT_POLICY)
  }

  // ---------------------------------------------------------------------------
  // Statutory Subdivision Coverage & Citation Manifest
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<TaxCore.ClauseCitation> {
    [
      TaxCore.ClauseCitation("Clause_408_o_Line1_NondeductibleContrib", [
        IrsSourceIds.USC_s408__o_1,
        IrsSourceIds.USC_s408__o_2_C,
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_i__b02,
        IrsSourceIds.CORPUS_irs_8606_inst_2025__line_1__b01
      ]),
      TaxCore.ClauseCitation("Clause_408_o_Line2_PriorYearBasis", [
        IrsSourceIds.USC_s408__o_4_B,
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_i__b02,
        IrsSourceIds.CORPUS_irs_8606_inst_2025__line_2__b01,
        IrsSourceIds.CORPUS_irs_8606_inst_2025__total_basis_chart_line_2__b01
      ]),
      TaxCore.ClauseCitation("Clause_408_o_Line3_TotalBasis", [
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_i__b02
      ]),
      TaxCore.ClauseCitation("Clause_408_IsContributionOnly", [
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_i__b02
      ]),
      TaxCore.ClauseCitation("Clause_408_o_Line4_PostYearEndContribs", [
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_i__b02,
        IrsSourceIds.CORPUS_irs_8606_inst_2025__line_4__b01
      ]),
      TaxCore.ClauseCitation("Clause_408_o_Line5_BasisAvailable", [
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_i__b02
      ]),
      TaxCore.ClauseCitation("Clause_408_d2_Line6_YearEndIraBalance", [
        IrsSourceIds.USC_s408__d_2,
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_i__b02,
        IrsSourceIds.CORPUS_irs_8606_inst_2025__line_6__b01,
        IrsSourceIds.CORPUS_irs_8606_inst_2025__repayments_in_2025_of_certain_2025_retirement__b01
      ]),
      TaxCore.ClauseCitation("Clause_408_d2_Line7_Distributions", [
        IrsSourceIds.USC_s408__d_2,
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_i__b03,
        IrsSourceIds.CORPUS_irs_8606_inst_2025__line_7__b01,
        IrsSourceIds.CORPUS_irs_8606_inst_2025__line_7__b02
      ]),
      TaxCore.ClauseCitation("Clause_408A_d3C_Line8_RothConversions", [
        IrsSourceIds.USC_s408a__d_3_C,
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_i__b03,
        IrsSourceIds.CORPUS_irs_8606_inst_2025__line_8__b01
      ]),
      TaxCore.ClauseCitation("Clause_408_d2_Line9_TotalValue", [
        IrsSourceIds.USC_s408__d_2,
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_i__b03
      ]),
      TaxCore.ClauseCitation("Clause_408_d2_Line10_NontaxableRatioScaled", [
        IrsSourceIds.USC_s408__d_2,
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_i__b03
      ]),
      TaxCore.ClauseCitation("Clause_408_d2_Line10_RatioWithinAtLeast3Places", [
        IrsSourceIds.USC_s408__d_2,
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_i__b03
      ]),
      TaxCore.ClauseCitation("Clause_408_d2_ProRataProductValid", [
        IrsSourceIds.USC_s408__d_2,
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_i__b03
      ]),
      TaxCore.ClauseCitation("Clause_408_d2_Line11_NontaxableConversions", [
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_i__b03
      ]),
      TaxCore.ClauseCitation("Clause_408_d2_Line12_NontaxableDistributions", [
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_i__b03
      ]),
      TaxCore.ClauseCitation("Clause_408_d2_Line13_TotalNontaxable", [
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_i__b03
      ]),
      TaxCore.ClauseCitation("Clause_408_o_Line14_EndingBasis", [
        IrsSourceIds.USC_s408__o_4_B,
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_i__b02,
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_i__b03,
        IrsSourceIds.CORPUS_irs_8606_inst_2025__line_14__b01
      ]),
      TaxCore.ClauseCitation("Clause_408_d1_Line15a_TaxableDistributions", [
        IrsSourceIds.USC_s408__d_1,
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_i_2__b01
      ]),
      TaxCore.ClauseCitation("Clause_408_d1_Line15b_DisasterDistributions", [
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_i_2__b01
      ]),
      TaxCore.ClauseCitation("Clause_408_d1_Line15c_TaxableAmount", [
        IrsSourceIds.USC_s408__d_1,
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_i_2__b01
      ]),
      TaxCore.ClauseCitation("Clause_408A_d3_Line16_ConversionAmount", [
        IrsSourceIds.USC_s408a__d_3_C,
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_i_2__b01
      ]),
      TaxCore.ClauseCitation("Clause_408A_d3_Line17_ConversionBasis", [
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_i_2__b02
      ]),
      TaxCore.ClauseCitation("Clause_408A_d3A_Line18_TaxableConversion", [
        IrsSourceIds.USC_s408a__d_3_A,
        IrsSourceIds.CORPUS_irs_8606_face_2025__face_part_i_2__b02
      ])
    ]
  }

  function OutOfScopeSubdivisions(): seq<TaxCore.OutOfScopeBlock> {
    [
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__a, "Traditional IRA trust/custodian qualification and RMD requirements under § 408(a) are outside Form 8606 pro-rata basis math."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__a_1, "Traditional IRA trust/custodian qualification and RMD requirements under § 408(a) are outside Form 8606 pro-rata basis math."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__a_2, "Traditional IRA trust/custodian qualification and RMD requirements under § 408(a) are outside Form 8606 pro-rata basis math."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__a_3, "Traditional IRA trust/custodian qualification and RMD requirements under § 408(a) are outside Form 8606 pro-rata basis math."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__a_4, "Traditional IRA trust/custodian qualification and RMD requirements under § 408(a) are outside Form 8606 pro-rata basis math."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__a_5, "Traditional IRA trust/custodian qualification and RMD requirements under § 408(a) are outside Form 8606 pro-rata basis math."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__a_6, "Traditional IRA trust/custodian qualification and RMD requirements under § 408(a) are outside Form 8606 pro-rata basis math."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__b, "Individual retirement annuity contract requirements under § 408(b) are outside Form 8606 pro-rata basis math."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__b_1, "Individual retirement annuity contract requirements under § 408(b) are outside Form 8606 pro-rata basis math."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__b_2, "Individual retirement annuity contract requirements under § 408(b) are outside Form 8606 pro-rata basis math."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__b_3, "Individual retirement annuity contract requirements under § 408(b) are outside Form 8606 pro-rata basis math."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__b_4, "Individual retirement annuity contract requirements under § 408(b) are outside Form 8606 pro-rata basis math."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__b_cont, "Individual retirement annuity contract requirements under § 408(b) are outside Form 8606 pro-rata basis math."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__c, "Employer/employee-association IRA trust rules under § 408(c) are outside Form 8606 Parts I-II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__d_3, "Special IRA distribution exclusions (rollovers, excess returns, divorce transfers, QCDs, HSA funding) under § 408(d)(3)-(9) are upstream of lines 6-7."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__d_3_A, "Special IRA distribution exclusions (rollovers, excess returns, divorce transfers, QCDs, HSA funding) under § 408(d)(3)-(9) are upstream of lines 6-7."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__d_3_B, "Special IRA distribution exclusions (rollovers, excess returns, divorce transfers, QCDs, HSA funding) under § 408(d)(3)-(9) are upstream of lines 6-7."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__d_3_C, "Special IRA distribution exclusions (rollovers, excess returns, divorce transfers, QCDs, HSA funding) under § 408(d)(3)-(9) are upstream of lines 6-7."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__d_3_D, "Special IRA distribution exclusions (rollovers, excess returns, divorce transfers, QCDs, HSA funding) under § 408(d)(3)-(9) are upstream of lines 6-7."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__d_3_E, "Special IRA distribution exclusions (rollovers, excess returns, divorce transfers, QCDs, HSA funding) under § 408(d)(3)-(9) are upstream of lines 6-7."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__d_3_F, "Special IRA distribution exclusions (rollovers, excess returns, divorce transfers, QCDs, HSA funding) under § 408(d)(3)-(9) are upstream of lines 6-7."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__d_3_G, "Special IRA distribution exclusions (rollovers, excess returns, divorce transfers, QCDs, HSA funding) under § 408(d)(3)-(9) are upstream of lines 6-7."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__d_3_H, "Special IRA distribution exclusions (rollovers, excess returns, divorce transfers, QCDs, HSA funding) under § 408(d)(3)-(9) are upstream of lines 6-7."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__d_3_I, "Special IRA distribution exclusions (rollovers, excess returns, divorce transfers, QCDs, HSA funding) under § 408(d)(3)-(9) are upstream of lines 6-7."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__d_4, "Special IRA distribution exclusions (rollovers, excess returns, divorce transfers, QCDs, HSA funding) under § 408(d)(3)-(9) are upstream of lines 6-7."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__d_5_A, "Special IRA distribution exclusions (rollovers, excess returns, divorce transfers, QCDs, HSA funding) under § 408(d)(3)-(9) are upstream of lines 6-7."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__d_5_B, "Special IRA distribution exclusions (rollovers, excess returns, divorce transfers, QCDs, HSA funding) under § 408(d)(3)-(9) are upstream of lines 6-7."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__d_5_cont, "Special IRA distribution exclusions (rollovers, excess returns, divorce transfers, QCDs, HSA funding) under § 408(d)(3)-(9) are upstream of lines 6-7."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__d_6, "Special IRA distribution exclusions (rollovers, excess returns, divorce transfers, QCDs, HSA funding) under § 408(d)(3)-(9) are upstream of lines 6-7."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__d_7, "Special IRA distribution exclusions (rollovers, excess returns, divorce transfers, QCDs, HSA funding) under § 408(d)(3)-(9) are upstream of lines 6-7."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__d_8_A, "Special IRA distribution exclusions (rollovers, excess returns, divorce transfers, QCDs, HSA funding) under § 408(d)(3)-(9) are upstream of lines 6-7."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__d_8_B, "Special IRA distribution exclusions (rollovers, excess returns, divorce transfers, QCDs, HSA funding) under § 408(d)(3)-(9) are upstream of lines 6-7."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__d_8_C, "Special IRA distribution exclusions (rollovers, excess returns, divorce transfers, QCDs, HSA funding) under § 408(d)(3)-(9) are upstream of lines 6-7."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__d_8_D, "Special IRA distribution exclusions (rollovers, excess returns, divorce transfers, QCDs, HSA funding) under § 408(d)(3)-(9) are upstream of lines 6-7."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__d_8_E, "Special IRA distribution exclusions (rollovers, excess returns, divorce transfers, QCDs, HSA funding) under § 408(d)(3)-(9) are upstream of lines 6-7."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__d_8_F_i, "Special IRA distribution exclusions (rollovers, excess returns, divorce transfers, QCDs, HSA funding) under § 408(d)(3)-(9) are upstream of lines 6-7."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__d_8_F_ii, "Special IRA distribution exclusions (rollovers, excess returns, divorce transfers, QCDs, HSA funding) under § 408(d)(3)-(9) are upstream of lines 6-7."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__d_8_F_iii, "Special IRA distribution exclusions (rollovers, excess returns, divorce transfers, QCDs, HSA funding) under § 408(d)(3)-(9) are upstream of lines 6-7."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__d_8_F_iv, "Special IRA distribution exclusions (rollovers, excess returns, divorce transfers, QCDs, HSA funding) under § 408(d)(3)-(9) are upstream of lines 6-7."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__d_8_F_v, "Special IRA distribution exclusions (rollovers, excess returns, divorce transfers, QCDs, HSA funding) under § 408(d)(3)-(9) are upstream of lines 6-7."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__d_8_G, "Special IRA distribution exclusions (rollovers, excess returns, divorce transfers, QCDs, HSA funding) under § 408(d)(3)-(9) are upstream of lines 6-7."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__d_9_A, "Special IRA distribution exclusions (rollovers, excess returns, divorce transfers, QCDs, HSA funding) under § 408(d)(3)-(9) are upstream of lines 6-7."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__d_9_B, "Special IRA distribution exclusions (rollovers, excess returns, divorce transfers, QCDs, HSA funding) under § 408(d)(3)-(9) are upstream of lines 6-7."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__d_9_C_i, "Special IRA distribution exclusions (rollovers, excess returns, divorce transfers, QCDs, HSA funding) under § 408(d)(3)-(9) are upstream of lines 6-7."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__d_9_C_ii, "Special IRA distribution exclusions (rollovers, excess returns, divorce transfers, QCDs, HSA funding) under § 408(d)(3)-(9) are upstream of lines 6-7."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__d_9_D, "Special IRA distribution exclusions (rollovers, excess returns, divorce transfers, QCDs, HSA funding) under § 408(d)(3)-(9) are upstream of lines 6-7."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__d_9_E, "Special IRA distribution exclusions (rollovers, excess returns, divorce transfers, QCDs, HSA funding) under § 408(d)(3)-(9) are upstream of lines 6-7."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__e_1, "IRA tax-exemption, prohibited transactions, and borrowing disqualification rules under § 408(e) are outside Form 8606 scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__e_2_A, "IRA tax-exemption, prohibited transactions, and borrowing disqualification rules under § 408(e) are outside Form 8606 scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__e_2_B, "IRA tax-exemption, prohibited transactions, and borrowing disqualification rules under § 408(e) are outside Form 8606 scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__e_3, "IRA tax-exemption, prohibited transactions, and borrowing disqualification rules under § 408(e) are outside Form 8606 scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__e_4, "IRA tax-exemption, prohibited transactions, and borrowing disqualification rules under § 408(e) are outside Form 8606 scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__e_5, "IRA tax-exemption, prohibited transactions, and borrowing disqualification rules under § 408(e) are outside Form 8606 scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__e_6, "IRA tax-exemption, prohibited transactions, and borrowing disqualification rules under § 408(e) are outside Form 8606 scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__f, "Repealed § 408(f) (former early distribution tax, moved to § 72(t)) has no operative TY 2025 statutory text."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__g, "Disregard of community property laws under § 408(g) is enforced upstream by per-spouse Form 8606 separation."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__h, "Custodial account equivalence to IRA trusts under § 408(h) is an upstream account-qualification rule."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__i, "IRA trustee information reporting rules (Forms 5498/1099-R) under § 408(i) are outside Form 8606 computation."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__i_1, "IRA trustee information reporting rules (Forms 5498/1099-R) under § 408(i) are outside Form 8606 computation."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__i_2, "IRA trustee information reporting rules (Forms 5498/1099-R) under § 408(i) are outside Form 8606 computation."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__i_cont, "IRA trustee information reporting rules (Forms 5498/1099-R) under § 408(i) are outside Form 8606 computation."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__j, "SEP-IRA establishment, contribution limits, and employer reporting under § 408(j)-(l) are outside Form 8606 Parts I-II."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__k_1, "SEP-IRA establishment, contribution limits, and employer reporting under § 408(j)-(l) are outside Form 8606 Parts I-II."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__k_10, "SEP-IRA establishment, contribution limits, and employer reporting under § 408(j)-(l) are outside Form 8606 Parts I-II."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__k_2, "SEP-IRA establishment, contribution limits, and employer reporting under § 408(j)-(l) are outside Form 8606 Parts I-II."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__k_3_A, "SEP-IRA establishment, contribution limits, and employer reporting under § 408(j)-(l) are outside Form 8606 Parts I-II."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__k_3_B, "SEP-IRA establishment, contribution limits, and employer reporting under § 408(j)-(l) are outside Form 8606 Parts I-II."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__k_3_C, "SEP-IRA establishment, contribution limits, and employer reporting under § 408(j)-(l) are outside Form 8606 Parts I-II."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__k_3_D, "SEP-IRA establishment, contribution limits, and employer reporting under § 408(j)-(l) are outside Form 8606 Parts I-II."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__k_4, "SEP-IRA establishment, contribution limits, and employer reporting under § 408(j)-(l) are outside Form 8606 Parts I-II."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__k_5, "SEP-IRA establishment, contribution limits, and employer reporting under § 408(j)-(l) are outside Form 8606 Parts I-II."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__k_6_A_i, "SEP-IRA establishment, contribution limits, and employer reporting under § 408(j)-(l) are outside Form 8606 Parts I-II."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__k_6_A_ii, "SEP-IRA establishment, contribution limits, and employer reporting under § 408(j)-(l) are outside Form 8606 Parts I-II."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__k_6_A_iii, "SEP-IRA establishment, contribution limits, and employer reporting under § 408(j)-(l) are outside Form 8606 Parts I-II."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__k_6_A_iv, "SEP-IRA establishment, contribution limits, and employer reporting under § 408(j)-(l) are outside Form 8606 Parts I-II."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__k_6_B, "SEP-IRA establishment, contribution limits, and employer reporting under § 408(j)-(l) are outside Form 8606 Parts I-II."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__k_6_C, "SEP-IRA establishment, contribution limits, and employer reporting under § 408(j)-(l) are outside Form 8606 Parts I-II."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__k_6_D, "SEP-IRA establishment, contribution limits, and employer reporting under § 408(j)-(l) are outside Form 8606 Parts I-II."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__k_6_E, "SEP-IRA establishment, contribution limits, and employer reporting under § 408(j)-(l) are outside Form 8606 Parts I-II."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__k_6_F, "SEP-IRA establishment, contribution limits, and employer reporting under § 408(j)-(l) are outside Form 8606 Parts I-II."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__k_6_G, "SEP-IRA establishment, contribution limits, and employer reporting under § 408(j)-(l) are outside Form 8606 Parts I-II."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__k_6_H, "SEP-IRA establishment, contribution limits, and employer reporting under § 408(j)-(l) are outside Form 8606 Parts I-II."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__k_7, "SEP-IRA establishment, contribution limits, and employer reporting under § 408(j)-(l) are outside Form 8606 Parts I-II."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__k_8, "SEP-IRA establishment, contribution limits, and employer reporting under § 408(j)-(l) are outside Form 8606 Parts I-II."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__k_9, "SEP-IRA establishment, contribution limits, and employer reporting under § 408(j)-(l) are outside Form 8606 Parts I-II."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__l_1, "SEP-IRA establishment, contribution limits, and employer reporting under § 408(j)-(l) are outside Form 8606 Parts I-II."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__l_2_A, "SEP-IRA establishment, contribution limits, and employer reporting under § 408(j)-(l) are outside Form 8606 Parts I-II."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__l_2_B, "SEP-IRA establishment, contribution limits, and employer reporting under § 408(j)-(l) are outside Form 8606 Parts I-II."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__l_2_C, "SEP-IRA establishment, contribution limits, and employer reporting under § 408(j)-(l) are outside Form 8606 Parts I-II."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__m_1, "Collectibles acquisition treated as an IRA distribution under § 408(m) is an upstream distribution input on line 7."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__m_2, "Collectibles acquisition treated as an IRA distribution under § 408(m) is an upstream distribution input on line 7."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__m_3, "Collectibles acquisition treated as an IRA distribution under § 408(m) is an upstream distribution input on line 7."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__n, "Definition of bank trustee under § 408(n) is an institutional qualification rule outside Form 8606 scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__o_2_A, "Procedural nondeductible contribution limits and designation rules under § 408(o) not directly cited are upstream of line 1."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__o_2_B, "Procedural nondeductible contribution limits and designation rules under § 408(o) not directly cited are upstream of line 1."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__o_3, "Procedural nondeductible contribution limits and designation rules under § 408(o) not directly cited are upstream of line 1."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__o_4_A, "Procedural nondeductible contribution limits and designation rules under § 408(o) not directly cited are upstream of line 1."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__o_4_C, "Procedural nondeductible contribution limits and designation rules under § 408(o) not directly cited are upstream of line 1."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__o_5, "Procedural nondeductible contribution limits and designation rules under § 408(o) not directly cited are upstream of line 1."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__p_1, "SIMPLE IRA plan establishment, salary-reduction limits, and employer matching under § 408(p) are outside Form 8606 scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__p_10_A, "SIMPLE IRA plan establishment, salary-reduction limits, and employer matching under § 408(p) are outside Form 8606 scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__p_10_B, "SIMPLE IRA plan establishment, salary-reduction limits, and employer matching under § 408(p) are outside Form 8606 scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__p_10_C, "SIMPLE IRA plan establishment, salary-reduction limits, and employer matching under § 408(p) are outside Form 8606 scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__p_11_A, "SIMPLE IRA plan establishment, salary-reduction limits, and employer matching under § 408(p) are outside Form 8606 scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__p_11_B, "SIMPLE IRA plan establishment, salary-reduction limits, and employer matching under § 408(p) are outside Form 8606 scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__p_11_C, "SIMPLE IRA plan establishment, salary-reduction limits, and employer matching under § 408(p) are outside Form 8606 scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__p_11_D, "SIMPLE IRA plan establishment, salary-reduction limits, and employer matching under § 408(p) are outside Form 8606 scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__p_12, "SIMPLE IRA plan establishment, salary-reduction limits, and employer matching under § 408(p) are outside Form 8606 scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__p_2_A, "SIMPLE IRA plan establishment, salary-reduction limits, and employer matching under § 408(p) are outside Form 8606 scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__p_2_A_cont, "SIMPLE IRA plan establishment, salary-reduction limits, and employer matching under § 408(p) are outside Form 8606 scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__p_2_A_i, "SIMPLE IRA plan establishment, salary-reduction limits, and employer matching under § 408(p) are outside Form 8606 scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__p_2_A_ii, "SIMPLE IRA plan establishment, salary-reduction limits, and employer matching under § 408(p) are outside Form 8606 scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__p_2_A_iii, "SIMPLE IRA plan establishment, salary-reduction limits, and employer matching under § 408(p) are outside Form 8606 scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__p_2_A_iv, "SIMPLE IRA plan establishment, salary-reduction limits, and employer matching under § 408(p) are outside Form 8606 scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__p_2_A_v, "SIMPLE IRA plan establishment, salary-reduction limits, and employer matching under § 408(p) are outside Form 8606 scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__p_2_B_i, "SIMPLE IRA plan establishment, salary-reduction limits, and employer matching under § 408(p) are outside Form 8606 scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__p_2_B_ii, "SIMPLE IRA plan establishment, salary-reduction limits, and employer matching under § 408(p) are outside Form 8606 scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__p_2_B_iii, "SIMPLE IRA plan establishment, salary-reduction limits, and employer matching under § 408(p) are outside Form 8606 scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__p_2_C, "SIMPLE IRA plan establishment, salary-reduction limits, and employer matching under § 408(p) are outside Form 8606 scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__p_2_C_i, "SIMPLE IRA plan establishment, salary-reduction limits, and employer matching under § 408(p) are outside Form 8606 scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__p_2_C_ii_I, "SIMPLE IRA plan establishment, salary-reduction limits, and employer matching under § 408(p) are outside Form 8606 scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__p_2_C_ii_II, "SIMPLE IRA plan establishment, salary-reduction limits, and employer matching under § 408(p) are outside Form 8606 scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__p_2_C_ii_III, "SIMPLE IRA plan establishment, salary-reduction limits, and employer matching under § 408(p) are outside Form 8606 scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__p_2_C_ii_IV, "SIMPLE IRA plan establishment, salary-reduction limits, and employer matching under § 408(p) are outside Form 8606 scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__p_2_D, "SIMPLE IRA plan establishment, salary-reduction limits, and employer matching under § 408(p) are outside Form 8606 scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__p_2_E_i, "SIMPLE IRA plan establishment, salary-reduction limits, and employer matching under § 408(p) are outside Form 8606 scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__p_2_E_ii, "SIMPLE IRA plan establishment, salary-reduction limits, and employer matching under § 408(p) are outside Form 8606 scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__p_2_E_iii, "SIMPLE IRA plan establishment, salary-reduction limits, and employer matching under § 408(p) are outside Form 8606 scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__p_2_E_iv, "SIMPLE IRA plan establishment, salary-reduction limits, and employer matching under § 408(p) are outside Form 8606 scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__p_2_F_i, "SIMPLE IRA plan establishment, salary-reduction limits, and employer matching under § 408(p) are outside Form 8606 scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__p_2_F_ii, "SIMPLE IRA plan establishment, salary-reduction limits, and employer matching under § 408(p) are outside Form 8606 scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__p_2_F_iii, "SIMPLE IRA plan establishment, salary-reduction limits, and employer matching under § 408(p) are outside Form 8606 scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__p_2_G, "SIMPLE IRA plan establishment, salary-reduction limits, and employer matching under § 408(p) are outside Form 8606 scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__p_2_H, "SIMPLE IRA plan establishment, salary-reduction limits, and employer matching under § 408(p) are outside Form 8606 scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__p_3, "SIMPLE IRA plan establishment, salary-reduction limits, and employer matching under § 408(p) are outside Form 8606 scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__p_4, "SIMPLE IRA plan establishment, salary-reduction limits, and employer matching under § 408(p) are outside Form 8606 scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__p_5, "SIMPLE IRA plan establishment, salary-reduction limits, and employer matching under § 408(p) are outside Form 8606 scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__p_6, "SIMPLE IRA plan establishment, salary-reduction limits, and employer matching under § 408(p) are outside Form 8606 scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__p_7, "SIMPLE IRA plan establishment, salary-reduction limits, and employer matching under § 408(p) are outside Form 8606 scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__p_8, "SIMPLE IRA plan establishment, salary-reduction limits, and employer matching under § 408(p) are outside Form 8606 scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__p_9, "SIMPLE IRA plan establishment, salary-reduction limits, and employer matching under § 408(p) are outside Form 8606 scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__q_1, "Deemed IRAs inside qualified employer plans under § 408(q) are outside Form 8606 pro-rata basis math."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__q_2, "Deemed IRAs inside qualified employer plans under § 408(q) are outside Form 8606 pro-rata basis math."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__q_3, "Deemed IRAs inside qualified employer plans under § 408(q) are outside Form 8606 pro-rata basis math."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408__r, "Statutory cross-references under § 408(r) contain no independent Form 8606 computational rules."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408a__a, "General Roth IRA treatment and definition under § 408A(a)-(b) are upstream account classifications."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408a__b, "General Roth IRA treatment and definition under § 408A(a)-(b) are upstream account classifications."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408a__c_1, "Direct Roth IRA contribution MAGI phaseout, limits, and 529 rollover rules under § 408A(c) are outside Form 8606 Parts I-II."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408a__c_2, "Direct Roth IRA contribution MAGI phaseout, limits, and 529 rollover rules under § 408A(c) are outside Form 8606 Parts I-II."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408a__c_3_A, "Direct Roth IRA contribution MAGI phaseout, limits, and 529 rollover rules under § 408A(c) are outside Form 8606 Parts I-II."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408a__c_3_B, "Direct Roth IRA contribution MAGI phaseout, limits, and 529 rollover rules under § 408A(c) are outside Form 8606 Parts I-II."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408a__c_3_C, "Direct Roth IRA contribution MAGI phaseout, limits, and 529 rollover rules under § 408A(c) are outside Form 8606 Parts I-II."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408a__c_3_D, "Direct Roth IRA contribution MAGI phaseout, limits, and 529 rollover rules under § 408A(c) are outside Form 8606 Parts I-II."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408a__c_3_E, "Direct Roth IRA contribution MAGI phaseout, limits, and 529 rollover rules under § 408A(c) are outside Form 8606 Parts I-II."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408a__c_4, "Direct Roth IRA contribution MAGI phaseout, limits, and 529 rollover rules under § 408A(c) are outside Form 8606 Parts I-II."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408a__c_5, "Direct Roth IRA contribution MAGI phaseout, limits, and 529 rollover rules under § 408A(c) are outside Form 8606 Parts I-II."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408a__c_6, "Direct Roth IRA contribution MAGI phaseout, limits, and 529 rollover rules under § 408A(c) are outside Form 8606 Parts I-II."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408a__d, "Roth IRA qualified/nonqualified distribution ordering rules (Form 8606 Part III) under § 408A(d) are outside Parts I-II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408a__d_1, "Roth IRA qualified/nonqualified distribution ordering rules (Form 8606 Part III) under § 408A(d) are outside Parts I-II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408a__d_2, "Roth IRA qualified/nonqualified distribution ordering rules (Form 8606 Part III) under § 408A(d) are outside Parts I-II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408a__d_2_A, "Roth IRA qualified/nonqualified distribution ordering rules (Form 8606 Part III) under § 408A(d) are outside Parts I-II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408a__d_2_B, "Roth IRA qualified/nonqualified distribution ordering rules (Form 8606 Part III) under § 408A(d) are outside Parts I-II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408a__d_2_C, "Roth IRA qualified/nonqualified distribution ordering rules (Form 8606 Part III) under § 408A(d) are outside Parts I-II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408a__d_3_B, "Historical 2-year averaging, 5-year recapture (§ 72(t)), and trustee reporting under § 408A(d)(3) are outside Form 8606 Parts I-II."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408a__d_3_D, "Historical 2-year averaging, 5-year recapture (§ 72(t)), and trustee reporting under § 408A(d)(3) are outside Form 8606 Parts I-II."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408a__d_3_E, "Historical 2-year averaging, 5-year recapture (§ 72(t)), and trustee reporting under § 408A(d)(3) are outside Form 8606 Parts I-II."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408a__d_3_E_i, "Historical 2-year averaging, 5-year recapture (§ 72(t)), and trustee reporting under § 408A(d)(3) are outside Form 8606 Parts I-II."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408a__d_3_E_ii, "Historical 2-year averaging, 5-year recapture (§ 72(t)), and trustee reporting under § 408A(d)(3) are outside Form 8606 Parts I-II."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408a__d_3_F, "Historical 2-year averaging, 5-year recapture (§ 72(t)), and trustee reporting under § 408A(d)(3) are outside Form 8606 Parts I-II."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408a__d_4, "Roth IRA qualified/nonqualified distribution ordering rules (Form 8606 Part III) under § 408A(d) are outside Parts I-II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408a__d_5, "Roth IRA qualified/nonqualified distribution ordering rules (Form 8606 Part III) under § 408A(d) are outside Parts I-II scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408a__d_6, "Contribution recharacterization rules and due dates under § 408A(d)(6)-(7) are applied upstream before Form 8606."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408a__d_7, "Contribution recharacterization rules and due dates under § 408A(d)(6)-(7) are applied upstream before Form 8606."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408a__e, "Qualified rollover contribution and military death gratuity definitions under § 408A(e) are upstream of line 8."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408a__e_1, "Qualified rollover contribution and military death gratuity definitions under § 408A(e) are upstream of line 8."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408a__e_2, "Qualified rollover contribution and military death gratuity definitions under § 408A(e) are upstream of line 8."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s408a__e_3, "Qualified rollover contribution and military death gratuity definitions under § 408A(e) are upstream of line 8.")
    ]
  }

  function Coverage(): TaxCore.ModuleCoverage {
    TaxCore.ModuleCoverage(
      moduleName := "IRC_408_ProRataIraBasis",
      coveredSections := [IrsSourceIds.SEC_USC_s408, IrsSourceIds.SEC_USC_s408a],
      clauseCitations := ClauseCitations(),
      outOfScope := OutOfScopeSubdivisions()
    )
  }

  // ---------------------------------------------------------------------------
  // Machine-Checked Z3 Theorems
  // ---------------------------------------------------------------------------

  // Theorem 1: Clean Backdoor Roth Theorem
  // When year-end traditional IRA balance is $0, no rollovers, no non-conversion
  // distributions, no post-year-end contributions, and the full basis is converted
  // to Roth, taxable conversion (line 18) is $0 and ending basis (line 14) is $0.
  lemma Lemma_CleanBackdoorRoth(f: Facts, p: Policy)
    requires ValidFacts(f)
    requires Clause_408_d2_Line6_YearEndIraBalance(f) == 0
    requires f.distributions == 0
    requires f.postYearEndContribs == 0
    requires f.earlierWorksheetBasis == 0
    requires f.rothConversions == Clause_408_o_Line3_TotalBasis(f)
    requires Clause_408_o_Line3_TotalBasis(f) > 0
    ensures Clause_408A_d3A_Line18_TaxableConversion(f, p) == 0
    ensures Clause_408_o_Line14_EndingBasis(f, p) == 0
  {
    var scale := RatioScale(p.line10Precision);
    var line3 := Clause_408_o_Line3_TotalBasis(f);
    assert !Clause_408_IsContributionOnly(f);
    assert Clause_408_o_Line5_BasisAvailable(f) == line3;
    assert Clause_408_d2_Line9_TotalValue(f) == line3;
    assert Clause_408_d2_Line10_NontaxableRatioScaled(f, p) == scale;
    assert Clause_408_d2_Line11_NontaxableConversions(f, p) == RoundRatio(line3 * scale, scale);
    assert RoundRatio(line3 * scale, scale) == line3;
    assert Clause_408_d2_Line12_NontaxableDistributions(f, p) == 0;
    assert Clause_408_d2_Line13_TotalNontaxable(f, p) == line3;
    assert Clause_408_o_Line14_EndingBasis(f, p) == 0;
    assert Clause_408A_d3_Line17_ConversionBasis(f, p) == line3;
    assert Clause_408A_d3A_Line18_TaxableConversion(f, p) == 0;
  }

  // Theorem 2: Exact Basis Conservation
  // Total nontaxable basis recovered (line 13) plus ending basis carryforward (line 14)
  // always equals total basis (line 3) — no basis is ever created or destroyed.
  lemma Lemma_BasisConservation(f: Facts, p: Policy)
    requires ValidFacts(f)
    ensures Clause_408_d2_Line13_TotalNontaxable(f, p) + Clause_408_o_Line14_EndingBasis(f, p)
         == Clause_408_o_Line3_TotalBasis(f) + (if Clause_408_IsContributionOnly(f) then 0 else f.earlierWorksheetBasis)
  {}

  // Theorem 3: Non-Negativity & Statutory Bounds
  lemma Lemma_NonNegativityAndBounds(f: Facts, p: Policy)
    requires ValidFacts(f)
    ensures 0 <= Clause_408_d2_Line10_NontaxableRatioScaled(f, p) <= RatioScale(p.line10Precision)
    ensures 0 <= Clause_408_d2_Line11_NontaxableConversions(f, p) <= Clause_408A_d3C_Line8_RothConversions(f)
    ensures 0 <= Clause_408_d2_Line12_NontaxableDistributions(f, p) <= Clause_408_d2_Line7_Distributions(f)
    ensures 0 <= Clause_408_d2_Line13_TotalNontaxable(f, p) <= Clause_408_o_Line5_BasisAvailable(f)
    ensures 0 <= Clause_408_o_Line14_EndingBasis(f, p) <= Clause_408_o_Line3_TotalBasis(f) + f.earlierWorksheetBasis
    ensures 0 <= Clause_408_d1_Line15c_TaxableAmount(f, p) <= Clause_408_d1_Line15a_TaxableDistributions(f, p)
    ensures 0 <= Clause_408A_d3A_Line18_TaxableConversion(f, p) <= Clause_408A_d3_Line16_ConversionAmount(f)
  {}

  // Theorem 4: Boundary Uniqueness & Universal Basis Conservation
  // Lines 1-9 and 16 are always uniquely determined; all 20 lines are uniquely determined
  // when contribution-only, zero basis, or basis >= total value; and every compliant return
  // obeys exact basis conservation regardless of Line 10 decimal precision (>= 3 places).
  lemma Lemma_UniquenessAndConservation(f: Facts, p: Policy, r1: ReturnSnapshot, r2: ReturnSnapshot)
    requires ValidFacts(f)
    requires ReturnObeys_IRC_408_WithPolicy(f, r1, p)
    requires ReturnObeys_IRC_408_WithPolicy(f, r2, p)
    ensures r1.line1_nondeductibleContrib == r2.line1_nondeductibleContrib
    ensures r1.line5_basisAvailable == r2.line5_basisAvailable
    ensures r1.line9_totalValue == r2.line9_totalValue
    ensures r1.line16_conversionAmount == r2.line16_conversionAmount
    ensures r1.line13_totalNontaxable + r1.line14_endingBasis
         == r1.line3_totalBasis + (if Clause_408_IsContributionOnly(f) then 0 else f.earlierWorksheetBasis)
    ensures (Clause_408_IsContributionOnly(f)
             || Clause_408_o_Line5_BasisAvailable(f) == 0
             || Clause_408_o_Line5_BasisAvailable(f) >= Clause_408_d2_Line9_TotalValue(f))
            ==> r1 == r2
  {}

  // Theorem 8: All valid "at least 3 decimal places" precisions (3-dec, 4-dec, 5-dec, exact)
  // are accepted on the canonical 7000/110000 conversion while wrong ratios are rejected.
  lemma Lemma_AtLeast3DecimalPlacesAcceptsValidPrecisions()
    ensures var f := Facts(7000, 0, 0, 100000, 0, 0, 0, 10000, 0, 0, 0);
            ValidFacts(f) &&
            // 3-decimal (0.064 -> 640, line11 = 640) accepted:
            Clause_408_d2_Line10_RatioWithinAtLeast3Places(f, 640) &&
            Clause_408_d2_ProRataProductValid(f, 10000, 640, 640) &&
            // 4-decimal (0.0636 -> 636, line11 = 636) accepted:
            Clause_408_d2_Line10_RatioWithinAtLeast3Places(f, 636) &&
            Clause_408_d2_ProRataProductValid(f, 10000, 636, 636) &&
            // 5-decimal / exact rational (0.06364 -> 636 at scale 10000, line11 = 636) accepted:
            // And on $100,000 conversion: 5-dec (6364) and 4-dec (6360) and 3-dec (6400) all accepted:
            var fLarge := Facts(7000, 0, 0, 10000, 0, 0, 0, 100000, 0, 0, 0);
            Clause_408_d2_ProRataProductValid(fLarge, 100000, 636, 6364) &&
            Clause_408_d2_ProRataProductValid(fLarge, 100000, 636, 6360) &&
            Clause_408_d2_ProRataProductValid(fLarge, 100000, 640, 6400) &&
            // Genuinely wrong ratio (0.070 -> 700) rejected:
            !Clause_408_d2_Line10_RatioWithinAtLeast3Places(f, 700)
  {}

  // Theorem 5: Contribution-Only Skips Pro-Rata
  lemma Lemma_ContributionOnlySkipsProRata(f: Facts, p: Policy)
    requires ValidFacts(f)
    requires Clause_408_IsContributionOnly(f)
    ensures Clause_408_o_Line14_EndingBasis(f, p) == Clause_408_o_Line3_TotalBasis(f)
    ensures Clause_408_d1_Line15a_TaxableDistributions(f, p) == 0
    ensures Clause_408_d1_Line15c_TaxableAmount(f, p) == 0
    ensures Clause_408A_d3A_Line18_TaxableConversion(f, p) == 0
  {}

  // Theorem 6: Zero Basis Makes All Distributions & Conversions Taxable
  lemma Lemma_ZeroBasisFullyTaxable(f: Facts, p: Policy)
    requires ValidFacts(f)
    requires Clause_408_o_Line3_TotalBasis(f) == 0 && f.earlierWorksheetBasis == 0
    ensures Clause_408_d2_Line10_NontaxableRatioScaled(f, p) == 0
    ensures Clause_408_d2_Line11_NontaxableConversions(f, p) == 0
    ensures Clause_408_d2_Line12_NontaxableDistributions(f, p) == 0
    ensures Clause_408_d2_Line13_TotalNontaxable(f, p) == 0
    ensures Clause_408_o_Line14_EndingBasis(f, p) == 0
    ensures Clause_408_d1_Line15a_TaxableDistributions(f, p) == f.distributions
    ensures Clause_408A_d3A_Line18_TaxableConversion(f, p) == f.rothConversions
  {}

  // Theorem 7: Rounding Precision Divergence Witness (per CONFLICTS.md)
  // Demonstrates an exact input where Scale10000 (chosen) and Scale1000 (rejected) diverge.
  lemma Lemma_RatioPrecisionDiverges()
    ensures exists f: Facts ::
      ValidFacts(f) &&
      Clause_408_d2_Line11_NontaxableConversions(f, Policy(Scale10000)) !=
      Clause_408_d2_Line11_NontaxableConversions(f, Policy(Scale1000))
  {
    var f := Facts(
      nondeductibleContrib := 7000,
      priorYearBasis := 0,
      postYearEndContribs := 0,
      yearEndIraBalance := 100000,
      outstandingRollovers := 0,
      repaymentsReducingLine6 := 0,
      distributions := 0,
      rothConversions := 10000,
      disasterDistributions := 0,
      repaymentsReducingLine15c := 0,
      earlierWorksheetBasis := 0
    );
    // line5 = 7000, line9 = 110000 -> 7000/110000 = 0.063636...
    // Scale10000: ratio = 636  -> RoundRatio(10000 * 636, 10000) = 636
    // Scale1000:  ratio = 64   -> RoundRatio(10000 * 64, 1000)   = 640
    assert ValidFacts(f);
    assert !Clause_408_IsContributionOnly(f);
    assert Clause_408_o_Line5_BasisAvailable(f) == 7000;
    assert Clause_408_d2_Line9_TotalValue(f) == 110000;
    assert RoundRatio(7000 * 10000, 110000) == 636;
    assert Clause_408_d2_Line10_NontaxableRatioScaled(f, Policy(Scale10000)) == 636;
    assert Clause_408_d2_Line11_NontaxableConversions(f, Policy(Scale10000)) == 636;
    assert RoundRatio(7000 * 1000, 110000) == 64;
    assert Clause_408_d2_Line10_NontaxableRatioScaled(f, Policy(Scale1000)) == 64;
    assert Clause_408_d2_Line11_NontaxableConversions(f, Policy(Scale1000)) == 640;
  }
}
