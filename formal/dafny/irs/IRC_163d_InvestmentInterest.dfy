/*
 * Blind Pass-1 Statute-Up Dafny 4.11 Return Checker
 * Statute: IRC § 163(d) — Investment Interest Expense Deduction (Form 4952, TY 2025)
 *
 * Official sources in packet:
 *   - 26 U.S.C. § 163(d)(1)–(5) (`usc-26-2025::sec::s163::d-*`)
 *   - 2025 IRS Form 4952 & Instructions (`irs-4952-form-2025::sec::*`)
 *
 * All dollar amounts use exact unbounded integers (`Dollars` = `int`).
 * Zero floating-point numbers, zero `assume`, zero `{:verify false}`, zero `expect`.
 *
 * Note on statutory conflicts / missing cross-references:
 *   - No literal statute-vs-form dollar conflict exists inside § 163(d) / Form 4952.
 *   - IRC § 163(d) has no inflation-indexed thresholds for TY 2025.
 *   - Packet notes external cross-references outside verbatim § 163(d): § 1(h)(11)(B)
 *     (qualified dividends), § 67(g) (TCJA suspension of misc itemized deductions for
 *     TY 2018–2025), §§ 163(h)(3)/263A/264/265 (excluded interest), § 469 (passive
 *     activity / material participation / § 469(e)(1) portfolio income), Form 6198
 *     (downstream at-risk limitation), Form 6251 (downstream AMT adjustment), and
 *     Alaska Permanent Fund dividends excluded per Form 4952 line 4a instructions.
 *   - Form 4952 line 4g instructions fill a statutory gap by setting default ordering
 *     (net capital gain line 4e first, then qualified dividends line 4b) with an
 *     optional taxpayer election to shift more to line 4b (e.g., for Form 1116).
 */

include "../shared/TaxCore.dfy"

module IRC_163d_InvestmentInterest {
  import opened TaxCore

  // =========================================================================
  // 1. Typed Input Facts & Prior-Year Carryover Ledger Witness
  // =========================================================================

  /*
   * Prior-year disallowed investment interest carryover ledger witness.
   * Ref: `usc-26-2025::sec::s163::d-2`, `irs-4952-form-2025::sec::face-part-i::b01` (line 2).
   */
  datatype PriorYearCarryoverWitness = PriorYearCarryoverWitness(
    hasPriorYearForm4952: bool,
    priorYearTaxYear: int,
    priorYearLine3Total: Dollars,
    priorYearLine6NII: Dollars,
    priorYearLine7Disallowed: Dollars
  )

  /*
   * Upstream-determined facts for IRC § 163(d) / Form 4952.
   * Legal classifications delegated to §§ 1(h)(11)(B), 67(g), 163(h), 263A, 264, 265,
   * and 469 (passive activity, material participation, oil/gas working interest) are
   * represented as typed fields owned upstream by intake/review/CPA sign-off.
   */
  datatype Facts = Facts(
    taxYear: int,                              // TY 2025
    isNonCorporateTaxpayer: bool,              // usc-26-2025::sec::s163::d-1 (individual, estate, or trust)

    // Part I — Current-year investment interest paid or accrued (§ 163(d)(3), line 1)
    directInvestmentInterest: Dollars,         // debt allocable to property held for investment
    shortSalePersonalPropertyExpense: Dollars, // § 163(d)(3)(C) personal property used in short sale
    k1InvestmentInterest: Dollars,             // Schedule K-1 investment interest (partnership / S corp)

    // Excluded interest amounts (documented separately; MUST NOT enter line 1)
    excludedQualifiedResidenceInterest: Dollars, // § 163(d)(3)(B)(i), § 163(h)(3)
    excludedPassiveActivityInterest: Dollars,    // § 163(d)(3)(B)(ii), § 469
    excludedPersonalInterest: Dollars,           // § 163(h)
    excludedCapitalizedInterest263A: Dollars,    // § 263A
    excludedTaxExemptInterest265: Dollars,       // § 265
    excludedSection264Interest: Dollars,         // § 264 (contracts issued after June 8, 1997)

    // Part I — Prior-year disallowed investment interest carryover (§ 163(d)(2), line 2)
    priorYearCarryover: PriorYearCarryoverWitness,

    // Part II — Gross investment income & qualified dividends (§ 163(d)(4)(B), lines 4a–4c)
    grossInvestmentIncome4a: Dollars,          // incl. interest, ordinary divs, annuities, royalties, K-1, estate/trust NII, PTP net passive, recharacterized passive, Form 8814; excl. disposition net gain
    qualifiedDividends4b: Dollars,             // qualified dividends included on line 4a (§ 1(h)(11)(B))
    excludedAlaskaPermanentFundDiv: Dollars,   // excluded per Form 4952 line 4a instructions
    excludedPassiveActivityIncome: Dollars,    // excluded per § 163(d)(4)(D)

    // Part II — Disposition gains & losses (§ 163(d)(4)(B)(ii)–(iii), lines 4d–4f)
    investmentDispositionGains: Dollars,       // incl. mutual fund capital gain distributions
    investmentDispositionLosses: Dollars,      // incl. capital loss carryovers
    netCapitalGainFromInvestment: Dollars,     // Pos(net LTCG - net STCL) from investment property

    // Part II — Taxpayer election (§ 163(d)(4)(B)(iii) & flush sentence, line 4g)
    electedInvestmentIncome4g: Dollars,        // elected amount from lines 4b and 4e
    electionTimelyOrSection3019100_2: bool,    // timely return (with ext.) or 6-mo amended (§ 301.9100-2)
    useDefault4gOrdering: bool,                // true: default (4e first, then 4b)
    custom4gAttributedToNCG: Dollars,          // "Elec." amount next to line 4e if !useDefault4gOrdering

    // Part II — Investment expenses (§ 163(d)(4)(C)–(D), § 163(d)(5)(B), line 5)
    investmentExpenses5: Dollars,              // allowed non-interest deductions directly connected to investment income
    excludedPassiveActivityExpenses: Dollars,  // excluded per § 163(d)(4)(D)
    excludedMiscItemizedDeductions: Dollars    // disallowed in TY 2018–2025 per Form 4952 line 5 caution
  )

  /*
   * Completed 2025 Form 4952 snapshot (Parts I–III, lines 1–8).
   */
  datatype ReturnSnapshot = ReturnSnapshot(
    // Part I — Total Investment Interest Expense
    line1: Dollars,  // Investment interest expense paid or accrued in 2025
    line2: Dollars,  // Disallowed investment interest expense from 2024 Form 4952, line 7
    line3: Dollars,  // Total investment interest expense (line 1 + line 2)

    // Part II — Net Investment Income
    line4a: Dollars, // Gross income from property held for investment (excl. disposition net gain)
    line4b: Dollars, // Qualified dividends included on line 4a
    line4c: Dollars, // line 4a - line 4b
    line4d: Dollars, // Net gain from disposition of property held for investment
    line4e: Dollars, // Smaller of line 4d or net capital gain from disposition of investment property
    line4f: Dollars, // line 4d - line 4e
    line4g: Dollars, // Elected amount from lines 4b and 4e
    line4h: Dollars, // Investment income (line 4c + line 4f + line 4g)
    line5: Dollars,  // Investment expenses
    line6: Dollars,  // Net investment income (Pos(line 4h - line 5))

    // Part III — Investment Interest Expense Deduction
    line7: Dollars,  // Disallowed investment interest expense carryforward to 2026 (Pos(line 3 - line 6))
    line8: Dollars   // Investment interest expense deduction (Min(line 3, line 6))
  )

  // =========================================================================
  // 2. Clause-Atomic Statutory Functions & Predicates
  // =========================================================================

  // --- Applicability & Who-Must-File Exception ---

  // Ref: `usc-26-2025::sec::s163::d-1`, `irs-4952-form-2025::sec::who-must-file::b01`
  predicate Clause_163d1_AppliesToTaxpayer(f: Facts) {
    f.isNonCorporateTaxpayer
  }

  // --- Input & Witness Validity ---

  // Ref: `usc-26-2025::sec::s163::d-2`, `irs-4952-form-2025::sec::face-part-i::b01` (line 2)
  predicate Clause_163d2_ValidPriorYearWitness(f: Facts) {
    var w := f.priorYearCarryover;
    if !w.hasPriorYearForm4952 then
      w.priorYearLine7Disallowed == 0
    else
      w.priorYearTaxYear == f.taxYear - 1 &&
      w.priorYearLine3Total >= 0 &&
      w.priorYearLine6NII >= 0 &&
      w.priorYearLine7Disallowed == Pos(w.priorYearLine3Total - w.priorYearLine6NII)
  }

  // Ref: `usc-26-2025::sec::s163::d-3`, `d-4`, `irs-4952-form-2025::sec::specific-instructions::b01`–`b02`
  predicate Clause_FactsNonNegative(f: Facts) {
    f.directInvestmentInterest >= 0 &&
    f.shortSalePersonalPropertyExpense >= 0 &&
    f.k1InvestmentInterest >= 0 &&
    f.excludedQualifiedResidenceInterest >= 0 &&
    f.excludedPassiveActivityInterest >= 0 &&
    f.excludedPersonalInterest >= 0 &&
    f.excludedCapitalizedInterest263A >= 0 &&
    f.excludedTaxExemptInterest265 >= 0 &&
    f.excludedSection264Interest >= 0 &&
    f.grossInvestmentIncome4a >= 0 &&
    f.qualifiedDividends4b >= 0 &&
    f.excludedAlaskaPermanentFundDiv >= 0 &&
    f.excludedPassiveActivityIncome >= 0 &&
    f.investmentDispositionGains >= 0 &&
    f.investmentDispositionLosses >= 0 &&
    f.netCapitalGainFromInvestment >= 0 &&
    f.electedInvestmentIncome4g >= 0 &&
    f.custom4gAttributedToNCG >= 0 &&
    f.investmentExpenses5 >= 0 &&
    f.excludedPassiveActivityExpenses >= 0 &&
    f.excludedMiscItemizedDeductions >= 0
  }

  // Ref: `irs-4952-form-2025::sec::line-4b::b01`
  // Qualified dividends on line 4b are a subset of ordinary dividends included on line 4a.
  predicate Clause_163d4B_QualifiedDividendsSubsetOf4a(f: Facts) {
    0 <= f.qualifiedDividends4b <= f.grossInvestmentIncome4a
  }

  // --- Part I: Total Investment Interest Expense (Lines 1–3) ---

  // Ref: `usc-26-2025::sec::s163::d-3` (A) & (C), `irs-4952-form-2025::sec::specific-instructions::b01`
  // Excludes qualified residence (§ 163(d)(3)(B)(i)), passive activity (§ 163(d)(3)(B)(ii)),
  // personal (§ 163(h)), capitalized (§ 263A), tax-exempt related (§ 265), and § 264 interest.
  function Clause_163d3_Line1(f: Facts): Dollars {
    f.directInvestmentInterest + f.shortSalePersonalPropertyExpense + f.k1InvestmentInterest
  }

  // Ref: `usc-26-2025::sec::s163::d-2`, `irs-4952-form-2025::sec::face-part-i::b01` (line 2)
  function Clause_163d2_Line2(f: Facts): Dollars {
    if f.priorYearCarryover.hasPriorYearForm4952 then
      f.priorYearCarryover.priorYearLine7Disallowed
    else
      0
  }

  // Ref: `usc-26-2025::sec::s163::d-2`, `irs-4952-form-2025::sec::face-part-i::b01` (line 3)
  function Clause_Form4952_Line3(f: Facts): Dollars {
    Clause_163d3_Line1(f) + Clause_163d2_Line2(f)
  }

  // --- Part II: Net Investment Income (Lines 4a–6) ---

  // Ref: `usc-26-2025::sec::s163::d-4-B`, `d-4-D`, `irs-4952-form-2025::sec::part-ii-net-investment-income::b01`–`b02`
  // Gross income from property held for investment (excluding disposition net gains,
  // passive activity income under § 469, and Alaska Permanent Fund dividends).
  function Clause_163d4B_Line4a(f: Facts): Dollars {
    f.grossInvestmentIncome4a
  }

  // Ref: `usc-26-2025::sec::s163::d-4-B` (flush sentence), `irs-4952-form-2025::sec::line-4b::b01`
  function Clause_163d4B_Line4b(f: Facts): Dollars {
    f.qualifiedDividends4b
  }

  // Ref: `usc-26-2025::sec::s163::d-4-B`, `irs-4952-form-2025::sec::face-part-ii::b01` (line 4c)
  function Clause_163d4B_Line4c(f: Facts): Dollars {
    Pos(Clause_163d4B_Line4a(f) - Clause_163d4B_Line4b(f))
  }

  // Ref: `usc-26-2025::sec::s163::d-4-B` (ii)(I), `irs-4952-form-2025::sec::line-4d::b01`
  // Excess, if any, of total investment disposition gains over total losses (incl. cap gain distribs & loss carryovers).
  function Clause_163d4B_Line4d(f: Facts): Dollars {
    Pos(f.investmentDispositionGains - f.investmentDispositionLosses)
  }

  // Ref: `usc-26-2025::sec::s163::d-4-B` (ii)(II) & (iii), `irs-4952-form-2025::sec::line-4e::b01`
  // Smaller of line 4d or net capital gain from disposition of property held for investment.
  function Clause_163d4B_Line4e(f: Facts): Dollars {
    Min(Clause_163d4B_Line4d(f), Pos(f.netCapitalGainFromInvestment))
  }

  // Ref: `usc-26-2025::sec::s163::d-4-B` (ii), `irs-4952-form-2025::sec::face-part-ii::b01` (line 4f)
  function Clause_163d4B_Line4f(f: Facts): Dollars {
    Clause_163d4B_Line4d(f) - Clause_163d4B_Line4e(f)
  }

  // Ref: `usc-26-2025::sec::s163::d-4-B` (iii) & flush sentence, `irs-4952-form-2025::sec::line-4g::b01`–`b02`
  function Clause_163d4B_Line4g(f: Facts): Dollars {
    f.electedInvestmentIncome4g
  }

  // Ref: `usc-26-2025::sec::s163::d-4-B` (iii) & flush sentence, `irs-4952-form-2025::sec::line-4g::b02`
  // Elected amount cannot exceed the sum of qualified dividends (4b) and eligible net capital gain (4e).
  predicate Clause_163d4B_ElectionWithinCap(f: Facts) {
    0 <= Clause_163d4B_Line4g(f) <= Clause_163d4B_Line4b(f) + Clause_163d4B_Line4e(f)
  }

  // Ref: `irs-4952-form-2025::sec::line-4g::b03`–`b04`
  // Election must be made on a timely return (with extensions) or amended return within 6 months under § 301.9100-2.
  predicate Clause_Form4952_ElectionTimely(f: Facts) {
    Clause_163d4B_Line4g(f) == 0 || f.electionTimelyOrSection3019100_2
  }

  // Ref: `irs-4952-form-2025::sec::line-4g::b03`
  // Default ordering attributes line 4g first to net capital gain (line 4e), then to qualified dividends (line 4b).
  function Clause_Form4952_Default4gToNCG(f: Facts): Dollars {
    Min(Clause_163d4B_Line4g(f), Clause_163d4B_Line4e(f))
  }

  function Clause_Form4952_Line4gAttributedToNCG(f: Facts): Dollars {
    if f.useDefault4gOrdering then Clause_Form4952_Default4gToNCG(f)
    else f.custom4gAttributedToNCG
  }

  function Clause_Form4952_Line4gAttributedToQD(f: Facts): Dollars {
    Clause_163d4B_Line4g(f) - Clause_Form4952_Line4gAttributedToNCG(f)
  }

  // Ref: `irs-4952-form-2025::sec::line-4g::b03`
  // If taxpayer overrides default ordering, NCG attribution must be in [Pos(line 4g - line 4b), Min(line 4g, line 4e)].
  predicate Clause_Form4952_Valid4gAttribution(f: Facts) {
    var g := Clause_163d4B_Line4g(f);
    var b := Clause_163d4B_Line4b(f);
    var e := Clause_163d4B_Line4e(f);
    f.useDefault4gOrdering ||
    (Pos(g - b) <= f.custom4gAttributedToNCG <= Min(g, e))
  }

  // Ref: `usc-26-2025::sec::s163::d-4-B`, `irs-4952-form-2025::sec::face-part-ii::b01` (line 4h)
  function Clause_163d4B_Line4h(f: Facts): Dollars {
    Clause_163d4B_Line4c(f) + Clause_163d4B_Line4f(f) + Clause_163d4B_Line4g(f)
  }

  // Ref: `usc-26-2025::sec::s163::d-4-C`, `d-4-D`, `d-5-B`, `irs-4952-form-2025::sec::line-5::b01`
  // Allowed deductions (other than interest) directly connected with production of investment income.
  // Excludes passive activity deductions (§ 469) and TY 2018–2025 disallowed misc itemized deductions.
  function Clause_163d4C_Line5(f: Facts): Dollars {
    f.investmentExpenses5
  }

  // Ref: `usc-26-2025::sec::s163::d-4-A`, `irs-4952-form-2025::sec::face-part-ii::b01` (line 6)
  // Net investment income = excess of investment income over investment expenses, floored at 0.
  function Clause_163d4A_Line6(f: Facts): Dollars {
    Pos(Clause_163d4B_Line4h(f) - Clause_163d4C_Line5(f))
  }

  // --- Part III: Investment Interest Expense Deduction (Lines 7–8) ---

  // Ref: `usc-26-2025::sec::s163::d-2`, `irs-4952-form-2025::sec::face-part-iii::b01` (line 7)
  // Disallowed investment interest expense carried forward to 2026, floored at 0.
  function Clause_163d2_Line7(f: Facts): Dollars {
    Pos(Clause_Form4952_Line3(f) - Clause_163d4A_Line6(f))
  }

  // Ref: `usc-26-2025::sec::s163::d-1`, `irs-4952-form-2025::sec::face-part-iii::b01` (line 8)
  // Allowed investment interest expense deduction = smaller of line 3 or line 6.
  // Downstream note: Form 6198 (at-risk) and Form 6251 (AMT) apply after Form 4952 line 8.
  function Clause_163d1_Line8(f: Facts): Dollars {
    Min(Clause_Form4952_Line3(f), Clause_163d4A_Line6(f))
  }

  // --- Who Must File Exception ---

  // Ref: `irs-4952-form-2025::sec::who-must-file::b01`
  // Filing exception applies when non-qualified investment income (interest + ordinary dividends - qualified dividends)
  // strictly exceeds current-year investment interest, with zero investment expenses and zero prior-year carryover.
  predicate Clause_Form4952_WhoMustFileException(f: Facts) {
    Clause_163d4B_Line4a(f) - Clause_163d4B_Line4b(f) > Clause_163d3_Line1(f) &&
    Clause_163d4C_Line5(f) == 0 &&
    Clause_163d2_Line2(f) == 0
  }

  // --- Constructive Computation Helper ---

  function ComputeForm4952(f: Facts): ReturnSnapshot {
    ReturnSnapshot(
      line1 := Clause_163d3_Line1(f),
      line2 := Clause_163d2_Line2(f),
      line3 := Clause_Form4952_Line3(f),
      line4a := Clause_163d4B_Line4a(f),
      line4b := Clause_163d4B_Line4b(f),
      line4c := Clause_163d4B_Line4c(f),
      line4d := Clause_163d4B_Line4d(f),
      line4e := Clause_163d4B_Line4e(f),
      line4f := Clause_163d4B_Line4f(f),
      line4g := Clause_163d4B_Line4g(f),
      line4h := Clause_163d4B_Line4h(f),
      line5 := Clause_163d4C_Line5(f),
      line6 := Clause_163d4A_Line6(f),
      line7 := Clause_163d2_Line7(f),
      line8 := Clause_163d1_Line8(f)
    )
  }

  // =========================================================================
  // 3. Declarative Compliance Specification
  // =========================================================================

  predicate ReturnObeys_IRC_163d(f: Facts, r: ReturnSnapshot) {
    !Clause_163d1_AppliesToTaxpayer(f) ||
    (
      Clause_FactsNonNegative(f) &&
      Clause_163d2_ValidPriorYearWitness(f) &&
      Clause_163d4B_QualifiedDividendsSubsetOf4a(f) &&
      Clause_163d4B_ElectionWithinCap(f) &&
      Clause_Form4952_ElectionTimely(f) &&
      Clause_Form4952_Valid4gAttribution(f) &&
      r.line1 == Clause_163d3_Line1(f) &&
      r.line2 == Clause_163d2_Line2(f) &&
      r.line3 == Clause_Form4952_Line3(f) &&
      r.line4a == Clause_163d4B_Line4a(f) &&
      r.line4b == Clause_163d4B_Line4b(f) &&
      r.line4c == Clause_163d4B_Line4c(f) &&
      r.line4d == Clause_163d4B_Line4d(f) &&
      r.line4e == Clause_163d4B_Line4e(f) &&
      r.line4f == Clause_163d4B_Line4f(f) &&
      r.line4g == Clause_163d4B_Line4g(f) &&
      r.line4h == Clause_163d4B_Line4h(f) &&
      r.line5 == Clause_163d4C_Line5(f) &&
      r.line6 == Clause_163d4A_Line6(f) &&
      r.line7 == Clause_163d2_Line7(f) &&
      r.line8 == Clause_163d1_Line8(f)
    )
  }

  // =========================================================================
  // 4. Runtime Checker with Machine-Checked Soundness Proof
  // =========================================================================

  function CheckEq(clause: string, reason: string, expected: Dollars, actual: Dollars): seq<ClauseViolation> {
    if actual == expected then []
    else [ClauseViolation("IRC § 163(d)", clause, reason, expected, actual)]
  }

  function CheckCond(ok: bool, clause: string, reason: string, expected: Dollars, actual: Dollars): seq<ClauseViolation> {
    if ok then []
    else [ClauseViolation("IRC § 163(d)", clause, reason, expected, actual)]
  }

  function Check_IRC_163d(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_IRC_163d(f, r)| == 0 ==> ReturnObeys_IRC_163d(f, r)
  {
    if !Clause_163d1_AppliesToTaxpayer(f) then
      []
    else
      var w := f.priorYearCarryover;
      var line4gCap := Clause_163d4B_Line4b(f) + Clause_163d4B_Line4e(f);
      var minAttrNCG := Pos(Clause_163d4B_Line4g(f) - Clause_163d4B_Line4b(f));
      var maxAttrNCG := Min(Clause_163d4B_Line4g(f), Clause_163d4B_Line4e(f));
      CheckCond(
        Clause_FactsNonNegative(f),
        "facts-non-negative",
        "All Form 4952 input amounts and excluded witness amounts must be non-negative",
        0,
        -1
      ) +
      CheckCond(
        Clause_163d2_ValidPriorYearWitness(f),
        "163(d)(2)-prior-year-witness",
        "Prior-year Form 4952 carryover witness must be consistent with prior-year line 3 minus line 6 floored at 0 (or 0 if no prior Form 4952)",
        if w.hasPriorYearForm4952 then Pos(w.priorYearLine3Total - w.priorYearLine6NII) else 0,
        w.priorYearLine7Disallowed
      ) +
      CheckCond(
        Clause_163d4B_QualifiedDividendsSubsetOf4a(f),
        "4952-line4b-subset-4a",
        "Qualified dividends (line 4b) must be between 0 and gross investment income (line 4a)",
        Clause_163d4B_Line4a(f),
        Clause_163d4B_Line4b(f)
      ) +
      CheckCond(
        Clause_163d4B_ElectionWithinCap(f),
        "163(d)(4)(B)-election-cap",
        "Elected investment income (line 4g) must be between 0 and line 4b + line 4e",
        line4gCap,
        Clause_163d4B_Line4g(f)
      ) +
      CheckCond(
        Clause_Form4952_ElectionTimely(f),
        "4952-line4g-timely",
        "Line 4g election requires timely return (incl. extensions) or 6-month amended return under § 301.9100-2",
        0,
        Clause_163d4B_Line4g(f)
      ) +
      CheckCond(
        Clause_Form4952_Valid4gAttribution(f),
        "4952-line4g-attribution",
        "Custom line 4g attribution to net capital gain (line 4e) must lie within [Pos(4g - 4b), Min(4g, 4e)]",
        if f.custom4gAttributedToNCG < minAttrNCG then minAttrNCG else maxAttrNCG,
        f.custom4gAttributedToNCG
      ) +
      CheckEq("4952-line1", "Line 1 must equal § 163(d)(3) investment interest paid or accrued (excl. §§ 163(h), 469, 263A, 264, 265)", Clause_163d3_Line1(f), r.line1) +
      CheckEq("4952-line2", "Line 2 must equal prior-year Form 4952 line 7 disallowed investment interest carryover", Clause_163d2_Line2(f), r.line2) +
      CheckEq("4952-line3", "Line 3 must equal line 1 + line 2", Clause_Form4952_Line3(f), r.line3) +
      CheckEq("4952-line4a", "Line 4a must equal gross investment income excluding disposition net gains, passive income, and Alaska PFD", Clause_163d4B_Line4a(f), r.line4a) +
      CheckEq("4952-line4b", "Line 4b must equal qualified dividends included on line 4a", Clause_163d4B_Line4b(f), r.line4b) +
      CheckEq("4952-line4c", "Line 4c must equal line 4a - line 4b", Clause_163d4B_Line4c(f), r.line4c) +
      CheckEq("4952-line4d", "Line 4d must equal Pos(disposition gains - disposition losses)", Clause_163d4B_Line4d(f), r.line4d) +
      CheckEq("4952-line4e", "Line 4e must equal Min(line 4d, net capital gain from investment property)", Clause_163d4B_Line4e(f), r.line4e) +
      CheckEq("4952-line4f", "Line 4f must equal line 4d - line 4e", Clause_163d4B_Line4f(f), r.line4f) +
      CheckEq("4952-line4g", "Line 4g must equal elected amount from lines 4b and 4e", Clause_163d4B_Line4g(f), r.line4g) +
      CheckEq("4952-line4h", "Line 4h must equal line 4c + line 4f + line 4g", Clause_163d4B_Line4h(f), r.line4h) +
      CheckEq("4952-line5", "Line 5 must equal allowed non-interest investment expenses (excl. passive and misc itemized deductions)", Clause_163d4C_Line5(f), r.line5) +
      CheckEq("4952-line6", "Line 6 must equal Pos(line 4h - line 5)", Clause_163d4A_Line6(f), r.line6) +
      CheckEq("4952-line7", "Line 7 must equal Pos(line 3 - line 6)", Clause_163d2_Line7(f), r.line7) +
      CheckEq("4952-line8", "Line 8 must equal Min(line 3, line 6)", Clause_163d1_Line8(f), r.line8)
  }

  // =========================================================================
  // 5. Machine-Checked Z3 Theorems (Lemmas)
  // =========================================================================

  // Theorem 1: Completeness (paired with Check_IRC_163d's ensures clause gives full <==>).
  lemma Check_IRC_163d_Complete(f: Facts, r: ReturnSnapshot)
    ensures ReturnObeys_IRC_163d(f, r) ==> |Check_IRC_163d(f, r)| == 0
  {}

  // Theorem 2: Satisfiability — ComputeForm4952 satisfies ReturnObeys_IRC_163d for valid facts.
  lemma ComputeForm4952_Obeys(f: Facts)
    requires Clause_FactsNonNegative(f)
    requires Clause_163d2_ValidPriorYearWitness(f)
    requires Clause_163d4B_QualifiedDividendsSubsetOf4a(f)
    requires Clause_163d4B_ElectionWithinCap(f)
    requires Clause_Form4952_ElectionTimely(f)
    requires Clause_Form4952_Valid4gAttribution(f)
    ensures ReturnObeys_IRC_163d(f, ComputeForm4952(f))
  {}

  // Theorem 3: Conservation — deductible (line 8) + carryforward (line 7) == total interest (line 3).
  lemma Conservation_DeductiblePlusCarryforward(f: Facts, r: ReturnSnapshot)
    requires Clause_163d1_AppliesToTaxpayer(f)
    requires ReturnObeys_IRC_163d(f, r)
    ensures r.line8 + r.line7 == r.line3
  {}

  // Theorem 4: Non-negativity & Statutory Bounds across all computed lines.
  lemma StatutoryBounds_IRC_163d(f: Facts, r: ReturnSnapshot)
    requires Clause_163d1_AppliesToTaxpayer(f)
    requires ReturnObeys_IRC_163d(f, r)
    ensures 0 <= r.line1 && 0 <= r.line2 && 0 <= r.line3
    ensures 0 <= r.line4c && 0 <= r.line4d && 0 <= r.line4e && 0 <= r.line4f && 0 <= r.line4h
    ensures 0 <= r.line6
    ensures 0 <= r.line7 <= r.line3
    ensures 0 <= r.line8 <= r.line6
    ensures 0 <= r.line8 <= r.line3
  {}

  // Theorem 5: Zero total investment interest implies zero deduction and zero carryforward.
  lemma ZeroInterest_ImpliesZeroDeductionAndCarryforward(f: Facts, r: ReturnSnapshot)
    requires Clause_163d1_AppliesToTaxpayer(f)
    requires ReturnObeys_IRC_163d(f, r)
    requires r.line3 == 0
    ensures r.line8 == 0 && r.line7 == 0
  {}

  // Theorem 6: Zero net investment income implies zero deduction and full carryforward.
  lemma ZeroNII_ImpliesFullCarryforward(f: Facts, r: ReturnSnapshot)
    requires Clause_163d1_AppliesToTaxpayer(f)
    requires ReturnObeys_IRC_163d(f, r)
    requires r.line6 == 0
    ensures r.line8 == 0 && r.line7 == r.line3
  {}

  // Theorem 7: Uniqueness (no loophole) — any two compliant Form 4952 snapshots are identical.
  lemma Uniqueness_IRC_163d(f: Facts, r1: ReturnSnapshot, r2: ReturnSnapshot)
    requires Clause_163d1_AppliesToTaxpayer(f)
    requires ReturnObeys_IRC_163d(f, r1)
    requires ReturnObeys_IRC_163d(f, r2)
    ensures r1 == r2
  {}

  // Theorem 8: Algebraic equivalence of Form 4952 lines 4d–4f with IRC § 163(d)(4)(B)(ii).
  lemma Form4952_Line4f_MatchesStatute(d: Dollars, c: Dollars)
    requires d >= 0 && c >= 0
    ensures d - Min(d, c) == Pos(d - c)
  {}

  // Theorem 9: Default line 4g attribution satisfies all bounds and stays within [0, 4e] and [0, 4b].
  lemma Default4gAttribution_Valid(f: Facts)
    requires Clause_FactsNonNegative(f)
    requires Clause_163d4B_ElectionWithinCap(f)
    ensures 0 <= Clause_Form4952_Default4gToNCG(f) <= Clause_163d4B_Line4e(f)
    ensures 0 <= Clause_163d4B_Line4g(f) - Clause_Form4952_Default4gToNCG(f) <= Clause_163d4B_Line4b(f)
    ensures Pos(Clause_163d4B_Line4g(f) - Clause_163d4B_Line4b(f)) <= Clause_Form4952_Default4gToNCG(f)
  {}

  // Theorem 10: Who-Must-File exception guarantees full deduction of current-year interest and zero carryforward.
  lemma FilingException_ImpliesFullDeduction(f: Facts, r: ReturnSnapshot)
    requires Clause_163d1_AppliesToTaxpayer(f)
    requires ReturnObeys_IRC_163d(f, r)
    requires Clause_Form4952_WhoMustFileException(f)
    ensures r.line8 == r.line1 && r.line7 == 0
  {}

  // Theorem 11: Monotonicity in line 4g election — electing more never reduces NII or deduction, nor increases carryforward.
  lemma ElectionMonotone_IRC_163d(f1: Facts, f2: Facts)
    requires f1.directInvestmentInterest == f2.directInvestmentInterest
    requires f1.shortSalePersonalPropertyExpense == f2.shortSalePersonalPropertyExpense
    requires f1.k1InvestmentInterest == f2.k1InvestmentInterest
    requires f1.priorYearCarryover == f2.priorYearCarryover
    requires f1.grossInvestmentIncome4a == f2.grossInvestmentIncome4a
    requires f1.qualifiedDividends4b == f2.qualifiedDividends4b
    requires f1.investmentDispositionGains == f2.investmentDispositionGains
    requires f1.investmentDispositionLosses == f2.investmentDispositionLosses
    requires f1.netCapitalGainFromInvestment == f2.netCapitalGainFromInvestment
    requires f1.investmentExpenses5 == f2.investmentExpenses5
    requires f1.electedInvestmentIncome4g <= f2.electedInvestmentIncome4g
    ensures Clause_163d4B_Line4h(f1) <= Clause_163d4B_Line4h(f2)
    ensures Clause_163d4A_Line6(f1) <= Clause_163d4A_Line6(f2)
    ensures Clause_163d1_Line8(f1) <= Clause_163d1_Line8(f2)
    ensures Clause_163d2_Line7(f1) >= Clause_163d2_Line7(f2)
  {}

  // Theorem 12: Non-inclusion of excluded interest categories (§ 163(d)(3)(B), §§ 263A/264/265).
  lemma ExcludedInterest_HasNoEffect(f1: Facts, f2: Facts)
    requires f1.directInvestmentInterest == f2.directInvestmentInterest
    requires f1.shortSalePersonalPropertyExpense == f2.shortSalePersonalPropertyExpense
    requires f1.k1InvestmentInterest == f2.k1InvestmentInterest
    requires f1.priorYearCarryover == f2.priorYearCarryover
    ensures Clause_163d3_Line1(f1) == Clause_163d3_Line1(f2)
    ensures Clause_Form4952_Line3(f1) == Clause_Form4952_Line3(f2)
  {}

  // Theorem 13: Non-inclusion of excluded income/expenses (§ 163(d)(4)(D), Alaska PFD, TCJA misc itemized deductions).
  lemma ExcludedIncomeAndExpenses_HaveNoEffect(f1: Facts, f2: Facts)
    requires f1.grossInvestmentIncome4a == f2.grossInvestmentIncome4a
    requires f1.qualifiedDividends4b == f2.qualifiedDividends4b
    requires f1.investmentDispositionGains == f2.investmentDispositionGains
    requires f1.investmentDispositionLosses == f2.investmentDispositionLosses
    requires f1.netCapitalGainFromInvestment == f2.netCapitalGainFromInvestment
    requires f1.electedInvestmentIncome4g == f2.electedInvestmentIncome4g
    requires f1.investmentExpenses5 == f2.investmentExpenses5
    ensures Clause_163d4A_Line6(f1) == Clause_163d4A_Line6(f2)
  {}
}
