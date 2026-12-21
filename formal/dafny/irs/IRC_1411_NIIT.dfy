/*
 * Clause-Atomic Dafny 4.11 Statute-Up Return Checker
 * Statute: IRC § 1411 — Net Investment Income Tax (3.8%, Form 8960)
 * Tax Year: 2025
 *
 * Blind translation from official statutory text in:
 *   formal/dafny/packets/IRC_1411_NIIT.md
 *
 * Scope: Individuals (§ 1411(a)(1), (b), (c)(1)-(2), (c)(5)-(6), (d), (e)(1))
 *        and Form 8960 Parts I–III individual lines (1–17).
 *        Estates and trusts (§ 1411(a)(2), (e)(2), Form 8960 lines 18a–21)
 *        and § 1411(c)(3)/(c)(4) adjustments are noted but outside this
 *        individual return-checker's input model.
 *
 * Ambiguities / packet notes:
 *   1. § 1411(e)(1) (`usc-26-2025::sec::s1411::e`) exempts "a nonresident alien"
 *      without mentioning §§ 6013(g)/(h) elections, whereas the Form 8960 Part I
 *      header (`irs-8960-face-2025::sec::face-part-i::b01`) includes checkboxes
 *      for both Section 6013(g) and Section 6013(h) elections. This module
 *      models both elections as overriding the nonresident exemption.
 *   2. § 1411(c)(1)(B) requires deductions "properly allocable" to investment
 *      gross income/net gain; allocation rules live in regulations not included
 *      in this packet, so `allocableDeductions` is taken as a verified input.
 *   3. § 1411(d) refers to "the excess of (1) over (2)" (modeled as `Pos(x - y)`).
 *   4. § 1411(b) threshold amounts ($250,000 / $125,000 / $200,000) are fixed
 *      by statute and not inflation-indexed for 2025.
 */

include "../shared/TaxCore.dfy"

module IRC_1411_NIIT {
  import opened TaxCore

  // ---------------------------------------------------------------------------
  // Input datatypes
  // ---------------------------------------------------------------------------

  /*
   * Classification of an income/gain item for IRC § 1411(c)(1), (c)(5), (c)(6).
   */
  datatype NiiItemKind =
    // § 1411(c)(1)(A)(i): interest, dividends, annuities, royalties, and rents
    | InterestDividendsAnnuitiesRoyaltiesRents
    // § 1411(c)(1)(A)(ii): other gross income from a trade or business
    | OtherTradeOrBusinessIncome
    // § 1411(c)(1)(A)(iii): net gain from disposition of property
    | PropertyDispositionNetGain
    // § 1411(c)(5): distribution from § 401(a), 403(a), 403(b), 408, 408A, or 457(b)
    | QualifiedPlanDistribution
    // § 1411(c)(6): item taken into account for § 1401(b) self-employment tax
    | SelfEmploymentItem1401b

  datatype NiiItem = NiiItem(
    kind: NiiItemKind,
    amount: Dollars,
    inTradeOrBusiness: bool,
    isPassive469: bool,
    isTrading475e2: bool
  )

  datatype Facts = Facts(
    filingStatus: FilingStatus,
    isNonresidentAlien: bool,
    hasElection6013g: bool,
    hasElection6013h: bool,
    agi: Dollars,
    sec911a1Excluded: Dollars,
    sec911d6Disallowed: Dollars,
    niiItems: seq<NiiItem>,
    allocableDeductions: Dollars
  )

  datatype ReturnSnapshot = ReturnSnapshot(
    grossNii: Dollars,            // Form 8960 Part I, line 8
    allocableDeductions: Dollars, // Form 8960 Part II, line 11
    nii: Dollars,                 // Form 8960 Part III, line 12
    magi: Dollars,                // Form 8960 Part III, line 13
    threshold: Dollars,           // Form 8960 Part III, line 14
    excessMagi: Dollars,          // Form 8960 Part III, line 15
    taxBase: Dollars,             // Form 8960 Part III, line 16
    niitTax: Dollars,             // Form 8960 Part III, line 17
    mustFileForm8960: bool
  )

  // ---------------------------------------------------------------------------
  // Clause-atomic statutory rules
  // ---------------------------------------------------------------------------

  /*
   * block_id: usc-26-2025::sec::s1411::e
   *           irs-8960-face-2025::sec::face-part-i::b01
   * § 1411(e)(1): Nonapplication to a nonresident alien (unless treated as a
   * resident via a § 6013(g) or § 6013(h) election shown on Form 8960 Part I).
   */
  predicate Clause_1411_e_1_NonresidentExempt(
    isNonresidentAlien: bool,
    hasElection6013g: bool,
    hasElection6013h: bool
  ) {
    isNonresidentAlien && !hasElection6013g && !hasElection6013h
  }

  /*
   * block_id: usc-26-2025::sec::s1411::b
   * § 1411(b)(1): Joint return (MFJ) or surviving spouse (QSS) threshold.
   */
  function Clause_1411_b_1_JointOrSurvivingSpouseThreshold(): Dollars {
    250000
  }

  /*
   * block_id: usc-26-2025::sec::s1411::b
   * § 1411(b)(2): Married filing separately (MFS) threshold = 1/2 of (b)(1).
   */
  function Clause_1411_b_2_MfsThreshold(): Dollars {
    Clause_1411_b_1_JointOrSurvivingSpouseThreshold() / 2
  }

  /*
   * block_id: usc-26-2025::sec::s1411::b
   * § 1411(b)(3): Any other individual filing status (Single, HOH).
   */
  function Clause_1411_b_3_OtherThreshold(): Dollars {
    200000
  }

  /*
   * block_id: usc-26-2025::sec::s1411::b
   *           irs-8960-face-2025::sec::face-part-iii::b01 (line 14)
   * Combined § 1411(b) threshold amount by filing status.
   */
  function Clause_1411_b_Threshold(status: FilingStatus): Dollars {
    match status
      case MFJ    => Clause_1411_b_1_JointOrSurvivingSpouseThreshold()
      case QSS    => Clause_1411_b_1_JointOrSurvivingSpouseThreshold()
      case MFS    => Clause_1411_b_2_MfsThreshold()
      case Single => Clause_1411_b_3_OtherThreshold()
      case HOH    => Clause_1411_b_3_OtherThreshold()
  }

  /*
   * block_id: usc-26-2025::sec::s1411::d
   * § 1411(d)(1)-(2): Excess of § 911(a)(1) exclusion over disallowed § 911(d)(6)
   * deductions/exclusions.
   */
  function Clause_1411_d_ForeignEarnedIncomeExcess(
    sec911a1Excluded: Dollars,
    sec911d6Disallowed: Dollars
  ): Dollars {
    Pos(sec911a1Excluded - sec911d6Disallowed)
  }

  /*
   * block_id: usc-26-2025::sec::s1411::d
   *           irs-8960-face-2025::sec::face-part-iii::b01 (line 13)
   * § 1411(d): Modified adjusted gross income (MAGI).
   */
  function Clause_1411_d_MAGI(
    agi: Dollars,
    sec911a1Excluded: Dollars,
    sec911d6Disallowed: Dollars
  ): Dollars {
    agi + Clause_1411_d_ForeignEarnedIncomeExcess(sec911a1Excluded, sec911d6Disallowed)
  }

  /*
   * block_id: usc-26-2025::sec::s1411::c-2
   * § 1411(c)(2)(A)-(B): Trade or business described in paragraph (2) —
   * either a passive activity (§ 469) or trading in financial instruments or
   * commodities (§ 475(e)(2)).
   */
  predicate Clause_1411_c_2_IsSection1411TradeOrBusiness(
    isPassive469: bool,
    isTrading475e2: bool
  ) {
    isPassive469 || isTrading475e2
  }

  /*
   * block_id: usc-26-2025::sec::s1411::c-5
   * § 1411(c)(5): Exception for distributions from qualified plans (§§ 401(a),
   * 403(a), 403(b), 408, 408A, or 457(b)).
   */
  predicate Clause_1411_c_5_IsQualifiedPlanExcluded(kind: NiiItemKind) {
    kind == QualifiedPlanDistribution
  }

  /*
   * block_id: usc-26-2025::sec::s1411::c-6
   * § 1411(c)(6): Special rule excluding items taken into account for § 1401(b)
   * self-employment tax.
   */
  predicate Clause_1411_c_6_IsSelfEmploymentExcluded(kind: NiiItemKind) {
    kind == SelfEmploymentItem1401b
  }

  /*
   * block_id: usc-26-2025::sec::s1411::c-1
   *           usc-26-2025::sec::s1411::c-2
   * § 1411(c)(1)(A)(i): Interest, dividends, annuities, royalties, and rents,
   * other than income derived in the ordinary course of a non-§ 1411(c)(2)
   * trade or business.
   */
  predicate Clause_1411_c_1_A_i_Included(item: NiiItem) {
    item.kind == InterestDividendsAnnuitiesRoyaltiesRents &&
    (!item.inTradeOrBusiness ||
      Clause_1411_c_2_IsSection1411TradeOrBusiness(item.isPassive469, item.isTrading475e2))
  }

  /*
   * block_id: usc-26-2025::sec::s1411::c-1
   *           usc-26-2025::sec::s1411::c-2
   * § 1411(c)(1)(A)(ii): Other gross income derived from a § 1411(c)(2)
   * trade or business.
   */
  predicate Clause_1411_c_1_A_ii_Included(item: NiiItem) {
    item.kind == OtherTradeOrBusinessIncome &&
    item.inTradeOrBusiness &&
    Clause_1411_c_2_IsSection1411TradeOrBusiness(item.isPassive469, item.isTrading475e2)
  }

  /*
   * block_id: usc-26-2025::sec::s1411::c-1
   *           usc-26-2025::sec::s1411::c-2
   * § 1411(c)(1)(A)(iii): Net gain attributable to the disposition of property
   * other than property held in a non-§ 1411(c)(2) trade or business.
   */
  predicate Clause_1411_c_1_A_iii_Included(item: NiiItem) {
    item.kind == PropertyDispositionNetGain &&
    (!item.inTradeOrBusiness ||
      Clause_1411_c_2_IsSection1411TradeOrBusiness(item.isPassive469, item.isTrading475e2))
  }

  /*
   * block_id: usc-26-2025::sec::s1411::c-1
   *           usc-26-2025::sec::s1411::c-2
   *           usc-26-2025::sec::s1411::c-5
   *           usc-26-2025::sec::s1411::c-6
   * Single-item contribution to § 1411(c)(1)(A) gross net investment income.
   */
  function Clause_1411_c_1_ItemContribution(item: NiiItem): Dollars {
    if Clause_1411_c_5_IsQualifiedPlanExcluded(item.kind) ||
       Clause_1411_c_6_IsSelfEmploymentExcluded(item.kind) then
      0
    else if Clause_1411_c_1_A_i_Included(item) ||
            Clause_1411_c_1_A_ii_Included(item) ||
            Clause_1411_c_1_A_iii_Included(item) then
      item.amount
    else
      0
  }

  /*
   * block_id: usc-26-2025::sec::s1411::c-1
   *           irs-8960-face-2025::sec::face-part-i::b01 (line 8)
   * Sum of § 1411(c)(1)(A) gross investment income / net gain items.
   */
  function Clause_1411_c_1_A_GrossNiiSum(items: seq<NiiItem>): Dollars {
    if |items| == 0 then
      0
    else
      Clause_1411_c_1_A_GrossNiiSum(items[..|items|-1]) +
      Clause_1411_c_1_ItemContribution(items[|items|-1])
  }

  /*
   * block_id: usc-26-2025::sec::s1411::c-1
   *           irs-8960-face-2025::sec::face-part-ii::b01 (line 11)
   *           irs-8960-face-2025::sec::face-part-iii::b01 (line 12)
   * § 1411(c)(1): Net investment income = excess (if any) of (A) over (B).
   */
  function Clause_1411_c_1_NetInvestmentIncome(
    grossNii: Dollars,
    allocableDeductions: Dollars
  ): Dollars {
    Pos(grossNii - Pos(allocableDeductions))
  }

  /*
   * block_id: usc-26-2025::sec::s1411::a
   *           irs-8960-face-2025::sec::face-part-iii::b01 (line 15)
   * § 1411(a)(1)(B): Excess (if any) of MAGI over the threshold amount.
   */
  function Clause_1411_a_1_B_ExcessMagiOverThreshold(
    magi: Dollars,
    threshold: Dollars
  ): Dollars {
    Pos(magi - threshold)
  }

  /*
   * block_id: usc-26-2025::sec::s1411::a
   *           irs-8960-face-2025::sec::face-part-iii::b01 (line 16)
   * § 1411(a)(1): Lesser of (A) net investment income or (B) excess MAGI.
   */
  function Clause_1411_a_1_TaxBase(
    nii: Dollars,
    excessMagi: Dollars
  ): Dollars {
    Min(Pos(nii), Pos(excessMagi))
  }

  /*
   * block_id: usc-26-2025::sec::s1411::a
   *           irs-8960-face-2025::sec::face-part-iii::b01 (line 17)
   * § 1411(a)(1): 3.8% of the tax base using exact integer ratio rounding.
   */
  function Clause_1411_a_1_Tax(taxBase: Dollars): Dollars {
    RoundRatio(38 * Pos(taxBase), 1000)
  }

  /*
   * block_id: usc-26-2025::sec::s1411::a
   *           usc-26-2025::sec::s1411::e
   * Derived expected Form 8960 Part III tax for an individual given `Facts`.
   */
  function ExpectedTax(facts: Facts): Dollars {
    if Clause_1411_e_1_NonresidentExempt(
         facts.isNonresidentAlien,
         facts.hasElection6013g,
         facts.hasElection6013h
       ) then
      0
    else
      var grossNii := Clause_1411_c_1_A_GrossNiiSum(facts.niiItems);
      var nii := Clause_1411_c_1_NetInvestmentIncome(grossNii, facts.allocableDeductions);
      var magi := Clause_1411_d_MAGI(facts.agi, facts.sec911a1Excluded, facts.sec911d6Disallowed);
      var threshold := Clause_1411_b_Threshold(facts.filingStatus);
      var excessMagi := Clause_1411_a_1_B_ExcessMagiOverThreshold(magi, threshold);
      var taxBase := Clause_1411_a_1_TaxBase(nii, excessMagi);
      Clause_1411_a_1_Tax(taxBase)
  }

  // ---------------------------------------------------------------------------
  // Declarative return compliance predicate
  // ---------------------------------------------------------------------------

  predicate ReturnObeys_IRC_1411(facts: Facts, ret: ReturnSnapshot) {
    if Clause_1411_e_1_NonresidentExempt(
         facts.isNonresidentAlien,
         facts.hasElection6013g,
         facts.hasElection6013h
       ) then
      ret.niitTax == 0 && !ret.mustFileForm8960
    else
      var expectedGrossNii := Clause_1411_c_1_A_GrossNiiSum(facts.niiItems);
      var expectedDeductions := Pos(facts.allocableDeductions);
      var expectedNii := Clause_1411_c_1_NetInvestmentIncome(expectedGrossNii, facts.allocableDeductions);
      var expectedMagi := Clause_1411_d_MAGI(facts.agi, facts.sec911a1Excluded, facts.sec911d6Disallowed);
      var expectedThreshold := Clause_1411_b_Threshold(facts.filingStatus);
      var expectedExcess := Clause_1411_a_1_B_ExcessMagiOverThreshold(expectedMagi, expectedThreshold);
      var expectedBase := Clause_1411_a_1_TaxBase(expectedNii, expectedExcess);
      var expectedTax := Clause_1411_a_1_Tax(expectedBase);
      ret.grossNii == expectedGrossNii &&
      ret.allocableDeductions == expectedDeductions &&
      ret.nii == expectedNii &&
      ret.magi == expectedMagi &&
      ret.threshold == expectedThreshold &&
      ret.excessMagi == expectedExcess &&
      ret.taxBase == expectedBase &&
      ret.niitTax == expectedTax &&
      // Filing Form 8960 is mandatory whenever NIIT > 0; filing an informational
      // $0-tax Form 8960 when MAGI exceeds threshold (e.g. capital losses) is permitted.
      (expectedTax > 0 ==> ret.mustFileForm8960) &&
      (expectedExcess == 0 ==> !ret.mustFileForm8960)
  }

  // ---------------------------------------------------------------------------
  // Runtime return checker with machine-checked soundness
  // ---------------------------------------------------------------------------

  function Check_IRC_1411(facts: Facts, ret: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_IRC_1411(facts, ret)| == 0 ==> ReturnObeys_IRC_1411(facts, ret)
  {
    if Clause_1411_e_1_NonresidentExempt(
         facts.isNonresidentAlien,
         facts.hasElection6013g,
         facts.hasElection6013h
       ) then
      (if ret.niitTax != 0 then
         [ClauseViolation(
           "IRC 1411",
           "1411(e)(1)",
           "Nonresident alien without 6013(g)/(h) election owes $0 NIIT",
           0,
           ret.niitTax
         )]
       else []) +
      (if ret.mustFileForm8960 then
         [ClauseViolation(
           "IRC 1411",
           "1411(e)(1)",
           "Nonresident alien without 6013(g)/(h) election need not file Form 8960",
           0,
           1
         )]
       else [])
    else
      var expectedGrossNii := Clause_1411_c_1_A_GrossNiiSum(facts.niiItems);
      var expectedDeductions := Pos(facts.allocableDeductions);
      var expectedNii := Clause_1411_c_1_NetInvestmentIncome(expectedGrossNii, facts.allocableDeductions);
      var expectedMagi := Clause_1411_d_MAGI(facts.agi, facts.sec911a1Excluded, facts.sec911d6Disallowed);
      var expectedThreshold := Clause_1411_b_Threshold(facts.filingStatus);
      var expectedExcess := Clause_1411_a_1_B_ExcessMagiOverThreshold(expectedMagi, expectedThreshold);
      var expectedBase := Clause_1411_a_1_TaxBase(expectedNii, expectedExcess);
      var expectedTax := Clause_1411_a_1_Tax(expectedBase);
      var expectedFile := expectedTax > 0;
      (if ret.grossNii != expectedGrossNii then
         [ClauseViolation("IRC 1411", "1411(c)(1)(A)", "Form 8960 line 8 gross NII mismatch", expectedGrossNii, ret.grossNii)]
       else []) +
      (if ret.allocableDeductions != expectedDeductions then
         [ClauseViolation("IRC 1411", "1411(c)(1)(B)", "Form 8960 line 11 allocable deductions mismatch", expectedDeductions, ret.allocableDeductions)]
       else []) +
      (if ret.nii != expectedNii then
         [ClauseViolation("IRC 1411", "1411(c)(1)", "Form 8960 line 12 net investment income mismatch", expectedNii, ret.nii)]
       else []) +
      (if ret.magi != expectedMagi then
         [ClauseViolation("IRC 1411", "1411(d)", "Form 8960 line 13 MAGI mismatch", expectedMagi, ret.magi)]
       else []) +
      (if ret.threshold != expectedThreshold then
         [ClauseViolation("IRC 1411", "1411(b)", "Form 8960 line 14 threshold mismatch", expectedThreshold, ret.threshold)]
       else []) +
      (if ret.excessMagi != expectedExcess then
         [ClauseViolation("IRC 1411", "1411(a)(1)(B)", "Form 8960 line 15 excess MAGI mismatch", expectedExcess, ret.excessMagi)]
       else []) +
      (if ret.taxBase != expectedBase then
         [ClauseViolation("IRC 1411", "1411(a)(1)", "Form 8960 line 16 tax base mismatch", expectedBase, ret.taxBase)]
       else []) +
      (if ret.niitTax != expectedTax then
         [ClauseViolation("IRC 1411", "1411(a)(1)", "Form 8960 line 17 NIIT (3.8%) mismatch", expectedTax, ret.niitTax)]
       else []) +
      (if expectedTax > 0 && !ret.mustFileForm8960 then
         [ClauseViolation(
           "IRC 1411",
           "1411(a)(1)",
           "Form 8960 must be filed whenever NIIT > 0",
           1,
           0
         )]
       else if expectedExcess == 0 && ret.mustFileForm8960 then
         [ClauseViolation(
           "IRC 1411",
           "1411(b)",
           "Form 8960 need not be filed when MAGI is at or below threshold",
           0,
           1
         )]
       else [])
  }

  // ---------------------------------------------------------------------------
  // Machine-checked Z3 proofs
  // ---------------------------------------------------------------------------

  /*
   * Theorem 1: Nonresident alien without § 6013(g) or § 6013(h) election owes $0
   * and is not required to file Form 8960.
   */
  lemma Lemma_NonresidentWithoutElectionOwesZero(facts: Facts, ret: ReturnSnapshot)
    requires facts.isNonresidentAlien
    requires !facts.hasElection6013g && !facts.hasElection6013h
    requires ReturnObeys_IRC_1411(facts, ret)
    ensures ret.niitTax == 0
    ensures !ret.mustFileForm8960
  {}

  /*
   * Helper: appending a single item whose contribution is 0 leaves GrossNiiSum unchanged.
   */
  lemma Lemma_GrossNiiSumConcat(a: seq<NiiItem>, b: seq<NiiItem>)
    ensures Clause_1411_c_1_A_GrossNiiSum(a + b) ==
            Clause_1411_c_1_A_GrossNiiSum(a) + Clause_1411_c_1_A_GrossNiiSum(b)
    decreases |b|
  {
    if |b| == 0 {
      assert a + b == a;
    } else {
      assert (a + b)[..|a + b| - 1] == a + b[..|b| - 1];
      assert (a + b)[|a + b| - 1] == b[|b| - 1];
      Lemma_GrossNiiSumConcat(a, b[..|b| - 1]);
    }
  }

  /*
   * Theorem 2: Qualified plan distributions (§ 1411(c)(5)) and § 1401(b)
   * self-employment items (§ 1411(c)(6)) never change gross NII or NII,
   * no matter where they appear in the taxpayer's item sequence or what amount
   * / trade-or-business flags they carry.
   */
  lemma Lemma_ExcludedItemsNeverChangeNii(
    prefix: seq<NiiItem>,
    item: NiiItem,
    suffix: seq<NiiItem>,
    allocableDeductions: Dollars
  )
    requires Clause_1411_c_5_IsQualifiedPlanExcluded(item.kind) ||
             Clause_1411_c_6_IsSelfEmploymentExcluded(item.kind)
    ensures Clause_1411_c_1_A_GrossNiiSum(prefix + [item] + suffix) ==
            Clause_1411_c_1_A_GrossNiiSum(prefix + suffix)
    ensures Clause_1411_c_1_NetInvestmentIncome(
              Clause_1411_c_1_A_GrossNiiSum(prefix + [item] + suffix),
              allocableDeductions
            ) ==
            Clause_1411_c_1_NetInvestmentIncome(
              Clause_1411_c_1_A_GrossNiiSum(prefix + suffix),
              allocableDeductions
            )
  {
    assert Clause_1411_c_1_ItemContribution(item) == 0;
    Lemma_GrossNiiSumConcat(prefix + [item], suffix);
    Lemma_GrossNiiSumConcat(prefix, [item]);
    Lemma_GrossNiiSumConcat(prefix, suffix);
    assert (prefix + [item])[..|prefix + [item]| - 1] == prefix;
    assert (prefix + [item])[|prefix + [item]| - 1] == item;
    assert Clause_1411_c_1_A_GrossNiiSum([item]) == 0;
  }

  /*
   * Theorem 3: At or below the filing-status threshold, excess MAGI, tax base,
   * and NIIT are all exactly $0 (and Form 8960 is not required).
   */
  lemma Lemma_ZeroTaxAtOrBelowThreshold(facts: Facts, ret: ReturnSnapshot)
    requires ReturnObeys_IRC_1411(facts, ret)
    requires Clause_1411_d_MAGI(facts.agi, facts.sec911a1Excluded, facts.sec911d6Disallowed)
             <= Clause_1411_b_Threshold(facts.filingStatus)
    ensures ret.niitTax == 0
    ensures !ret.mustFileForm8960
  {
    if !Clause_1411_e_1_NonresidentExempt(
          facts.isNonresidentAlien,
          facts.hasElection6013g,
          facts.hasElection6013h
        ) {
      var magi := Clause_1411_d_MAGI(facts.agi, facts.sec911a1Excluded, facts.sec911d6Disallowed);
      var threshold := Clause_1411_b_Threshold(facts.filingStatus);
      assert Clause_1411_a_1_B_ExcessMagiOverThreshold(magi, threshold) == 0;
      assert ret.taxBase == 0;
      assert RoundRatio(0, 1000) == 0;
    }
  }

  /*
   * Theorem 4: Uniqueness (no loophole) — any two compliant returns for the
   * same facts must report identical NIIT and identical filing requirement;
   * when § 1411 applies, every Form 8960 line is uniquely determined.
   */
  lemma Lemma_UniquenessNoLoophole(
    facts: Facts,
    r1: ReturnSnapshot,
    r2: ReturnSnapshot
  )
    requires ReturnObeys_IRC_1411(facts, r1)
    requires ReturnObeys_IRC_1411(facts, r2)
    ensures r1.niitTax == r2.niitTax
    ensures (!Clause_1411_e_1_NonresidentExempt(
               facts.isNonresidentAlien,
               facts.hasElection6013g,
               facts.hasElection6013h
             )) ==> (
               r1.grossNii == r2.grossNii &&
               r1.allocableDeductions == r2.allocableDeductions &&
               r1.nii == r2.nii &&
               r1.magi == r2.magi &&
               r1.threshold == r2.threshold &&
               r1.excessMagi == r2.excessMagi &&
               r1.taxBase == r2.taxBase &&
               r1.niitTax == r2.niitTax
             )
  {}

  /*
   * Theorem 5: Non-negativity and statutory upper bounds on NIIT.
   */
  lemma Lemma_TaxNonNegAndBounded(facts: Facts, ret: ReturnSnapshot)
    requires ReturnObeys_IRC_1411(facts, ret)
    ensures ret.niitTax >= 0
    ensures (!Clause_1411_e_1_NonresidentExempt(
               facts.isNonresidentAlien,
               facts.hasElection6013g,
               facts.hasElection6013h
             )) ==>
              ret.niitTax <= Clause_1411_a_1_Tax(ret.nii) &&
              ret.niitTax <= Clause_1411_a_1_Tax(ret.excessMagi)
  {
    if !Clause_1411_e_1_NonresidentExempt(
          facts.isNonresidentAlien,
          facts.hasElection6013g,
          facts.hasElection6013h
        ) {
      RoundRatioNonNeg(38 * Pos(ret.taxBase), 1000);
      RoundRatioMonotone(38 * Pos(ret.taxBase), 38 * Pos(ret.nii), 1000);
      RoundRatioMonotone(38 * Pos(ret.taxBase), 38 * Pos(ret.excessMagi), 1000);
    }
  }
}
