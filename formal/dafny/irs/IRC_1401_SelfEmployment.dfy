/*
 * Clause-Atomic Dafny 4.11 Statute-Up Return Checker
 * Module: IRC_1401_SelfEmployment (Schedule SE — Self-Employment Tax & 1/2 SE Deduction)
 *
 * Tax Year: 2025
 * Governing Authority: IRC §§ 1401(a), 1401(b)(1), 1402(a)(12), 1402(b)(1)-(2), 164(f)
 * Official Form Face: IRS Schedule SE (Form 1040), 2025, Part I (lines 1-13)
 *
 * Scope Notes:
 * - Covers regular Schedule SE Part I self-employment tax (OASDI 12.4% + Medicare 2.9%)
 *   and the deductible one-half of SE tax (Schedule SE line 13 / Schedule 1 line 15).
 * - Excludes (out of scope for this core checker): § 1401(b)(2) 0.9% Additional Medicare
 *   Tax (Form 8959), § 1401(c) totalization agreements, § 1402(e)/(g) religious exemptions
 *   (Forms 4361/4029), § 1402(j) church employee income, nonresident alien exclusions,
 *   and Part II farm/nonfarm optional methods.
 * - All dollar amounts are unbounded integers (`Dollars = int`). All fractional rates
 *   use exact integer arithmetic via `RoundRatio(n, d)`. Zero floating-point arithmetic.
 */

include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"

module IRC_1401_SelfEmployment {
  import opened TaxCore
  import IrsSourceIds

  // =========================================================================
  // 2025 Statutory Constants
  // =========================================================================

  // block_id: usc-26-2025::sec::s1402::b-1
  // block_id: irs-1040sse-face-2025::sec::face-part-i::b02 (Line 7: $176,100)
  // block_id: irs-1040sse-inst-2025::sec::what-s-new::b01
  const OASDI_WAGE_BASE_2025: Dollars := 176100

  // block_id: usc-26-2025::sec::s1402::b-2
  // block_id: irs-1040sse-face-2025::sec::face-part-i::b02 (Line 4c: $400)
  const SE_THRESHOLD_2025: Dollars := 400

  // block_id: usc-26-2025::sec::s1402::a-12
  // block_id: irs-1040sse-face-2025::sec::face-part-i::b02 (Line 4a: 92.35%)
  // 1 - (12.4% + 2.9%) / 2 = 1 - 7.65% = 92.35% = 9235 / 10000
  const SE_NET_EARNINGS_NUM: int := 9235
  const SE_NET_EARNINGS_DEN: int := 10000

  // block_id: usc-26-2025::sec::s1401::a (12.4% = 124 / 1000)
  const OASDI_RATE_NUM: int := 124
  const OASDI_RATE_DEN: int := 1000

  // block_id: usc-26-2025::sec::s1401::b (2.9% = 29 / 1000)
  const MEDICARE_RATE_NUM: int := 29
  const MEDICARE_RATE_DEN: int := 1000

  // =========================================================================
  // Input Facts & Return Snapshot
  // =========================================================================

  datatype Facts = Facts(
    netProfit: Dollars,   // Schedule SE line 3 (combined net farm + nonfarm SE profit/loss)
    ssWages: Dollars      // Schedule SE line 8d (W-2 boxes 3+7, RRTA tier 1, Forms 4137/8919)
  )

  datatype ReturnSnapshot = ReturnSnapshot(
    netEarnings: Dollars,        // Schedule SE line 4a / 6 (after 92.35% adjustment)
    remainingWageBase: Dollars,  // Schedule SE line 9 (Pos($176,100 - ssWages))
    oasdiBase: Dollars,          // Smaller of line 6 and line 9 (0 if netEarnings < $400)
    oasdiTax: Dollars,           // Schedule SE line 10 (12.4% OASDI tax)
    medicareTax: Dollars,        // Schedule SE line 11 (2.9% Medicare tax)
    totalSeTax: Dollars,         // Schedule SE line 12 (Schedule 2, line 4)
    halfSeDeduction: Dollars     // Schedule SE line 13 (Schedule 1, line 15)
  )

  // =========================================================================
  // Clause-Atomic Statutory Functions
  // =========================================================================

  // block_id: usc-26-2025::sec::s1402::a-12
  // block_id: irs-1040sse-face-2025::sec::face-part-i::b02
  // "If line 3 is more than zero, multiply line 3 by 92.35% (0.9235).
  //  Otherwise, enter amount from line 3."
  function Clause_1402_a12_NetEarnings(netProfit: Dollars): Dollars {
    if netProfit > 0 then
      RoundRatio(SE_NET_EARNINGS_NUM * netProfit, SE_NET_EARNINGS_DEN)
    else
      netProfit
  }

  // block_id: usc-26-2025::sec::s1402::b-2
  // block_id: irs-1040sse-face-2025::sec::face-part-i::b02
  // "such term shall not include ... the net earnings from self-employment,
  //  if such net earnings for the taxable year are less than $400."
  predicate Clause_1402_b2_MeetsThreshold(netEarnings: Dollars) {
    netEarnings >= SE_THRESHOLD_2025
  }

  // block_id: usc-26-2025::sec::s1402::b-1
  // block_id: irs-1040sse-face-2025::sec::face-part-i::b02 (Line 7)
  // block_id: irs-1040sse-face-2025::sec::face-part-i::b03 (Line 9)
  // Contribution and benefit base for 2025 ($176,100) minus wages paid; floored at 0.
  function Clause_1402_b1_RemainingWageBase(ssWages: Dollars): Dollars {
    Pos(OASDI_WAGE_BASE_2025 - Pos(ssWages))
  }

  // block_id: usc-26-2025::sec::s1402::b-1
  // block_id: usc-26-2025::sec::s1402::b-2
  // block_id: irs-1040sse-face-2025::sec::face-part-i::b03 (Line 10 base)
  // OASDI self-employment income is capped at the remaining wage base; $0 if below threshold.
  function Clause_1402_b1_OasdiBase(netEarnings: Dollars, remainingWageBase: Dollars): Dollars {
    if Clause_1402_b2_MeetsThreshold(netEarnings) then
      Min(netEarnings, remainingWageBase)
    else
      0
  }

  // block_id: usc-26-2025::sec::s1401::a
  // block_id: irs-1040sse-face-2025::sec::face-part-i::b03 (Line 10)
  // "a tax equal to 12.4 percent of the amount of the self-employment income"
  function Clause_1401_a_OasdiTax(netEarnings: Dollars, remainingWageBase: Dollars): Dollars {
    var base := Clause_1402_b1_OasdiBase(netEarnings, remainingWageBase);
    if base > 0 then
      RoundRatio(OASDI_RATE_NUM * base, OASDI_RATE_DEN)
    else
      0
  }

  // block_id: usc-26-2025::sec::s1401::b
  // block_id: irs-1040sse-face-2025::sec::face-part-i::b03 (Line 11)
  // "a tax equal to 2.9 percent of the amount of the self-employment income" (no wage cap)
  function Clause_1401_b1_MedicareTax(netEarnings: Dollars): Dollars {
    if Clause_1402_b2_MeetsThreshold(netEarnings) then
      RoundRatio(MEDICARE_RATE_NUM * netEarnings, MEDICARE_RATE_DEN)
    else
      0
  }

  // block_id: usc-26-2025::sec::s1401::a
  // block_id: usc-26-2025::sec::s1401::b
  // block_id: irs-1040sse-face-2025::sec::face-part-i::b03 (Line 12)
  // Total self-employment tax = OASDI tax + Medicare tax.
  function Clause_1401_TotalSeTax(oasdiTax: Dollars, medicareTax: Dollars): Dollars {
    oasdiTax + medicareTax
  }

  // Source: IrsSourceIds.USC_s164__f
  // Source: IrsSourceIds.CORPUS_irs_1040sse_face_2025__face_part_i__b03 (Line 13)
  // "In the case of an individual ... there shall be allowed as a deduction for the
  //  taxable year an amount equal to one-half of the taxes imposed by section 1401
  //  (other than the taxes imposed by section 1401(b)(2))."
  // "Deduction for one-half of self-employment tax. Multiply line 12 by 50% (0.50)."
  function Clause_164_f_HalfSeDeduction(totalSeTax: Dollars): Dollars {
    if totalSeTax > 0 then
      RoundRatio(totalSeTax, 2)
    else
      0
  }

  // Canonical statutory computation producing the unique compliant ReturnSnapshot.
  function ComputeScheduleSE(f: Facts): ReturnSnapshot {
    var netEarnings := Clause_1402_a12_NetEarnings(f.netProfit);
    var remainingWageBase := Clause_1402_b1_RemainingWageBase(f.ssWages);
    var oasdiBase := Clause_1402_b1_OasdiBase(netEarnings, remainingWageBase);
    var oasdiTax := Clause_1401_a_OasdiTax(netEarnings, remainingWageBase);
    var medicareTax := Clause_1401_b1_MedicareTax(netEarnings);
    var totalSeTax := Clause_1401_TotalSeTax(oasdiTax, medicareTax);
    var halfSeDeduction := Clause_164_f_HalfSeDeduction(totalSeTax);
    ReturnSnapshot(
      netEarnings,
      remainingWageBase,
      oasdiBase,
      oasdiTax,
      medicareTax,
      totalSeTax,
      halfSeDeduction
    )
  }

  // =========================================================================
  // Declarative Compliance Specification & Runtime Checker
  // =========================================================================

  predicate ReturnObeys_IRC_1401(f: Facts, r: ReturnSnapshot) {
    var exp := ComputeScheduleSE(f);
    && r.netEarnings == exp.netEarnings
    && r.remainingWageBase == exp.remainingWageBase
    && r.oasdiBase == exp.oasdiBase
    && r.oasdiTax == exp.oasdiTax
    && r.medicareTax == exp.medicareTax
    && r.totalSeTax == exp.totalSeTax
    && r.halfSeDeduction == exp.halfSeDeduction
  }

  function Check_IRC_1401(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_IRC_1401(f, r)| == 0 ==> ReturnObeys_IRC_1401(f, r)
  {
    var exp := ComputeScheduleSE(f);
    var v1 := if r.netEarnings != exp.netEarnings then
      [ClauseViolation("IRC 1401/1402", "1402(a)(12)", "Net earnings from self-employment mismatch (92.35% rule)", exp.netEarnings, r.netEarnings)]
    else [];
    var v2 := if r.remainingWageBase != exp.remainingWageBase then
      [ClauseViolation("IRC 1401/1402", "1402(b)(1)", "Remaining 2025 OASDI wage base mismatch ($176,100 cap)", exp.remainingWageBase, r.remainingWageBase)]
    else [];
    var v3 := if r.oasdiBase != exp.oasdiBase then
      [ClauseViolation("IRC 1401/1402", "1402(b)(1)-(2)", "OASDI self-employment tax base mismatch", exp.oasdiBase, r.oasdiBase)]
    else [];
    var v4 := if r.oasdiTax != exp.oasdiTax then
      [ClauseViolation("IRC 1401/1402", "1401(a)", "OASDI tax (12.4%) mismatch", exp.oasdiTax, r.oasdiTax)]
    else [];
    var v5 := if r.medicareTax != exp.medicareTax then
      [ClauseViolation("IRC 1401/1402", "1401(b)(1)", "Medicare tax (2.9%) mismatch", exp.medicareTax, r.medicareTax)]
    else [];
    var v6 := if r.totalSeTax != exp.totalSeTax then
      [ClauseViolation("IRC 1401/1402", "1401(a)+(b)(1)", "Total self-employment tax (line 12) mismatch", exp.totalSeTax, r.totalSeTax)]
    else [];
    var v7 := if r.halfSeDeduction != exp.halfSeDeduction then
      [ClauseViolation("IRC 1401/1402", "164(f)", "Deductible half of SE tax (line 13) mismatch", exp.halfSeDeduction, r.halfSeDeduction)]
    else [];
    v1 + v2 + v3 + v4 + v5 + v6 + v7
  }

  // =========================================================================
  // Statutory Subdivision Coverage & Citation Manifest
  // =========================================================================

  function ClauseCitations(): seq<TaxCore.ClauseCitation> {
    [
      TaxCore.ClauseCitation("Clause_1402_a12_NetEarnings", [
        IrsSourceIds.USC_s1402__a_12,
        IrsSourceIds.CORPUS_irs_1040sse_face_2025__face_part_i__b02
      ]),
      TaxCore.ClauseCitation("Clause_1402_b2_MeetsThreshold", [
        IrsSourceIds.USC_s1402__b,
        IrsSourceIds.USC_s1402__b_2,
        IrsSourceIds.CORPUS_irs_1040sse_face_2025__face_part_i__b02
      ]),
      TaxCore.ClauseCitation("Clause_1402_b1_RemainingWageBase", [
        IrsSourceIds.USC_s1402__b_1,
        IrsSourceIds.CORPUS_irs_1040sse_face_2025__face_part_i__b02,
        IrsSourceIds.CORPUS_irs_1040sse_face_2025__face_part_i__b03,
        IrsSourceIds.CORPUS_irs_1040sse_inst_2025__what_s_new__b01
      ]),
      TaxCore.ClauseCitation("Clause_1402_b1_OasdiBase", [
        IrsSourceIds.USC_s1402__b_1,
        IrsSourceIds.USC_s1402__b_2,
        IrsSourceIds.CORPUS_irs_1040sse_face_2025__face_part_i__b03
      ]),
      TaxCore.ClauseCitation("Clause_1401_a_OasdiTax", [
        IrsSourceIds.USC_s1401__a,
        IrsSourceIds.CORPUS_irs_1040sse_face_2025__face_part_i__b03
      ]),
      TaxCore.ClauseCitation("Clause_1401_b1_MedicareTax", [
        IrsSourceIds.USC_s1401__b,
        IrsSourceIds.CORPUS_irs_1040sse_face_2025__face_part_i__b03
      ]),
      TaxCore.ClauseCitation("Clause_1401_TotalSeTax", [
        IrsSourceIds.USC_s1401__a,
        IrsSourceIds.USC_s1401__b,
        IrsSourceIds.CORPUS_irs_1040sse_face_2025__face_part_i__b03
      ]),
      TaxCore.ClauseCitation("Clause_164_f_HalfSeDeduction", [
        IrsSourceIds.USC_s164__f,
        IrsSourceIds.CORPUS_irs_1040sse_face_2025__face_part_i__b03
      ])
    ]
  }

  function OutOfScopeSubdivisions(): seq<TaxCore.OutOfScopeBlock> {
    [
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1401__c, "International social security totalization agreement exemptions under § 1401(c) are outside Schedule SE Part I scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__a, "Schedule SE Part II farm/nonfarm optional methods and partner fiscal-year rules under § 1402(a) are outside Part I core scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__a_1, "Real estate rental exclusion and farm-material-participation rules under § 1402(a)(1) are determined upstream of Schedule SE line 3."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__a_1_p2, "Real estate rental exclusion and farm-material-participation rules under § 1402(a)(1) are determined upstream of Schedule SE line 3."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__a_10, "Retired partner payments and limited partner distributive share exclusions under § 1402(a)(10)/(13) are determined upstream."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__a_11, "Puerto Rico, U.S. possession, and § 911 foreign earned income adjustments under § 1402(a) are determined upstream of line 3."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__a_13, "Retired partner payments and limited partner distributive share exclusions under § 1402(a)(10)/(13) are determined upstream."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__a_14, "Minister housing allowance and church employee income rules under § 1402(a)(8)/(14) are outside core Schedule SE Part I scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__a_15, "Indian tribe fishing rights income rules under § 1402(a)(15) and § 7873 are outside core Schedule SE Part I scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__a_16, "Disallowance of NOL, personal exemption, and repealed § 199 deductions under § 1402(a) is determined upstream of Schedule SE line 3."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__a_17, "Community property and qualified joint venture spousal allocation rules under § 1402(a)(5)/(17) are determined upstream of line 3."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__a_2, "Investment dividends, interest, and capital gain exclusions under § 1402(a)(2)-(3) are determined upstream of Schedule SE line 3."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__a_3, "Investment dividends, interest, and capital gain exclusions under § 1402(a)(2)-(3) are determined upstream of Schedule SE line 3."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__a_4, "Disallowance of NOL, personal exemption, and repealed § 199 deductions under § 1402(a) is determined upstream of Schedule SE line 3."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__a_5, "Community property and qualified joint venture spousal allocation rules under § 1402(a)(5)/(17) are determined upstream of line 3."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__a_6, "Puerto Rico, U.S. possession, and § 911 foreign earned income adjustments under § 1402(a) are determined upstream of line 3."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__a_7, "Disallowance of NOL, personal exemption, and repealed § 199 deductions under § 1402(a) is determined upstream of Schedule SE line 3."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__a_8, "Minister housing allowance and church employee income rules under § 1402(a)(8)/(14) are outside core Schedule SE Part I scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__a_9, "Puerto Rico, U.S. possession, and § 911 foreign earned income adjustments under § 1402(a) are determined upstream of line 3."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__a_cont, "Schedule SE Part II farm/nonfarm optional methods and partner fiscal-year rules under § 1402(a) are outside Part I core scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__a_cont2, "Schedule SE Part II farm/nonfarm optional methods and partner fiscal-year rules under § 1402(a) are outside Part I core scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__a_cont3, "Schedule SE Part II farm/nonfarm optional methods and partner fiscal-year rules under § 1402(a) are outside Part I core scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__a_cont4, "Schedule SE Part II farm/nonfarm optional methods and partner fiscal-year rules under § 1402(a) are outside Part I core scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__a_cont4_p2, "Schedule SE Part II farm/nonfarm optional methods and partner fiscal-year rules under § 1402(a) are outside Part I core scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__a_i, "Schedule SE Part II farm/nonfarm optional methods and partner fiscal-year rules under § 1402(a) are outside Part I core scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__a_ii, "Schedule SE Part II farm/nonfarm optional methods and partner fiscal-year rules under § 1402(a) are outside Part I core scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__a_iii, "Schedule SE Part II farm/nonfarm optional methods and partner fiscal-year rules under § 1402(a) are outside Part I core scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__a_iv, "Schedule SE Part II farm/nonfarm optional methods and partner fiscal-year rules under § 1402(a) are outside Part I core scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__a_v, "Schedule SE Part II farm/nonfarm optional methods and partner fiscal-year rules under § 1402(a) are outside Part I core scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__a_vi, "Schedule SE Part II farm/nonfarm optional methods and partner fiscal-year rules under § 1402(a) are outside Part I core scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__b_cont, "Special definition of wages (RRTA, federal/possessions employees) under § 1402(b) is reflected in upstream Schedule SE line 8d."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__c, "Trade or business exclusions (public office, employees, RRTA, ministers, Christian Science) under § 1402(c) are determined upstream."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__c_1, "Trade or business exclusions (public office, employees, RRTA, ministers, Christian Science) under § 1402(c) are determined upstream."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__c_2, "Trade or business exclusions (public office, employees, RRTA, ministers, Christian Science) under § 1402(c) are determined upstream."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__c_3, "Trade or business exclusions (public office, employees, RRTA, ministers, Christian Science) under § 1402(c) are determined upstream."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__c_4, "Trade or business exclusions (public office, employees, RRTA, ministers, Christian Science) under § 1402(c) are determined upstream."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__c_5, "Trade or business exclusions (public office, employees, RRTA, ministers, Christian Science) under § 1402(c) are determined upstream."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__c_6, "Trade or business exclusions (public office, employees, RRTA, ministers, Christian Science) under § 1402(c) are determined upstream."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__c_cont, "Trade or business exclusions (public office, employees, RRTA, ministers, Christian Science) under § 1402(c) are determined upstream."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__d, "Cross-reference adopting FICA employee and wages definitions under § 1402(d) is handled upstream of Schedule SE line 8d."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__e_1, "Minister, religious order, and Christian Science practitioner exemption elections (Form 4361) under § 1402(e) are out of scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__e_1_p2, "Minister, religious order, and Christian Science practitioner exemption elections (Form 4361) under § 1402(e) are out of scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__e_2, "Minister, religious order, and Christian Science practitioner exemption elections (Form 4361) under § 1402(e) are out of scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__e_3, "Minister, religious order, and Christian Science practitioner exemption elections (Form 4361) under § 1402(e) are out of scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__e_4, "Minister, religious order, and Christian Science practitioner exemption elections (Form 4361) under § 1402(e) are out of scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__f, "Deceased partner taxable year computation rule under § 1402(f) is outside standard individual Schedule SE Part I scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__g_1, "Conscientious religious sect exemption applications (Form 4029) under § 1402(g) are outside Schedule SE Part I scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__g_1_A, "Conscientious religious sect exemption applications (Form 4029) under § 1402(g) are outside Schedule SE Part I scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__g_1_B, "Conscientious religious sect exemption applications (Form 4029) under § 1402(g) are outside Schedule SE Part I scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__g_1_C, "Conscientious religious sect exemption applications (Form 4029) under § 1402(g) are outside Schedule SE Part I scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__g_1_D, "Conscientious religious sect exemption applications (Form 4029) under § 1402(g) are outside Schedule SE Part I scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__g_1_E, "Conscientious religious sect exemption applications (Form 4029) under § 1402(g) are outside Schedule SE Part I scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__g_1_cont, "Conscientious religious sect exemption applications (Form 4029) under § 1402(g) are outside Schedule SE Part I scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__g_1_cont2, "Conscientious religious sect exemption applications (Form 4029) under § 1402(g) are outside Schedule SE Part I scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__g_2, "Conscientious religious sect exemption applications (Form 4029) under § 1402(g) are outside Schedule SE Part I scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__g_3, "Conscientious religious sect exemption applications (Form 4029) under § 1402(g) are outside Schedule SE Part I scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__h, "Regular basis test for optional method eligibility under § 1402(h) applies only to Schedule SE Part II (out of scope)."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__i, "Special rules for § 1256 options and commodities dealers under § 1402(i) are determined upstream of Schedule SE line 3."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__j, "Special rules for church employee income (Schedule SE lines 5a-5b) under § 1402(j) are outside core Part I scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__k, "Former insurance salesman termination payment exclusion under § 1402(k) is determined upstream of Schedule SE line 3."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__k_1, "Former insurance salesman termination payment exclusion under § 1402(k) is determined upstream of Schedule SE line 3."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__k_2, "Former insurance salesman termination payment exclusion under § 1402(k) is determined upstream of Schedule SE line 3."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__k_3, "Former insurance salesman termination payment exclusion under § 1402(k) is determined upstream of Schedule SE line 3."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__k_4, "Former insurance salesman termination payment exclusion under § 1402(k) is determined upstream of Schedule SE line 3."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1402__l, "Upper and lower gross-income limits for Part II optional methods under § 1402(l) are outside Schedule SE Part I scope.")
    ]
  }

  function Coverage(): TaxCore.ModuleCoverage {
    TaxCore.ModuleCoverage(
      moduleName := "IRC_1401_SelfEmployment",
      coveredSections := [IrsSourceIds.SEC_USC_s1401, IrsSourceIds.SEC_USC_s1402],
      clauseCitations := ClauseCitations(),
      outOfScope := OutOfScopeSubdivisions()
    )
  }

  // =========================================================================
  // Machine-Checked Statutory Theorems (Z3 Lemmas)
  // =========================================================================

  // Theorem 1: Threshold rule (§ 1402(b)(2)).
  // If net earnings from self-employment are below $400, SE tax and deduction are $0.
  lemma Lemma_BelowThresholdZeroTax(f: Facts, r: ReturnSnapshot)
    requires ReturnObeys_IRC_1401(f, r)
    requires r.netEarnings < SE_THRESHOLD_2025
    ensures r.oasdiBase == 0
    ensures r.oasdiTax == 0
    ensures r.medicareTax == 0
    ensures r.totalSeTax == 0
    ensures r.halfSeDeduction == 0
  {}

  // Theorem 2: Wage base exhaustion (§ 1402(b)(1)).
  // If Social Security wages/tips are at least $176,100 in 2025, OASDI tax is $0.
  lemma Lemma_WageBaseExhaustedZeroOasdi(f: Facts, r: ReturnSnapshot)
    requires ReturnObeys_IRC_1401(f, r)
    requires f.ssWages >= OASDI_WAGE_BASE_2025
    ensures r.remainingWageBase == 0
    ensures r.oasdiBase == 0
    ensures r.oasdiTax == 0
    ensures r.totalSeTax == r.medicareTax
  {}

  // Theorem 3: Non-negativity and statutory bounds.
  // Total SE tax is always non-negative, and the § 164(f) deduction satisfies 0 <= deduction <= seTax.
  lemma Lemma_SeTaxAndDeductionBounds(f: Facts, r: ReturnSnapshot)
    requires ReturnObeys_IRC_1401(f, r)
    ensures r.remainingWageBase >= 0
    ensures r.oasdiBase >= 0
    ensures r.oasdiTax >= 0
    ensures r.medicareTax >= 0
    ensures r.totalSeTax >= 0
    ensures 0 <= r.halfSeDeduction <= r.totalSeTax
  {
    if r.oasdiBase > 0 {
      RoundRatioNonNeg(OASDI_RATE_NUM * r.oasdiBase, OASDI_RATE_DEN);
    }
    if Clause_1402_b2_MeetsThreshold(r.netEarnings) {
      RoundRatioNonNeg(MEDICARE_RATE_NUM * r.netEarnings, MEDICARE_RATE_DEN);
    }
    if r.totalSeTax > 0 {
      var n := r.totalSeTax;
      // RoundRatio(n, 2) = (2 * n + 2) / 4; since n >= 1, 2*n + 2 <= 4*n.
      assert 2 * n + 2 <= 4 * n;
      RoundRatioNonNeg(n, 2);
      assert r.halfSeDeduction == (2 * n + 2) / 4;
      assert r.halfSeDeduction <= n;
    }
  }

  // Theorem 4: Uniqueness (no loophole).
  // Any two ReturnSnapshots obeying IRC §§ 1401/1402/164(f) for the same Facts are identical.
  lemma Lemma_UniqueCompliantReturn(f: Facts, r1: ReturnSnapshot, r2: ReturnSnapshot)
    requires ReturnObeys_IRC_1401(f, r1)
    requires ReturnObeys_IRC_1401(f, r2)
    ensures r1 == r2
  {}

  // Theorem 5: Monotonicity of total SE tax with respect to net profit.
  lemma Lemma_SeTaxMonotoneInProfit(f1: Facts, f2: Facts)
    requires f1.ssWages == f2.ssWages
    requires f1.netProfit <= f2.netProfit
    ensures ComputeScheduleSE(f1).netEarnings <= ComputeScheduleSE(f2).netEarnings
    ensures ComputeScheduleSE(f1).oasdiTax <= ComputeScheduleSE(f2).oasdiTax
    ensures ComputeScheduleSE(f1).medicareTax <= ComputeScheduleSE(f2).medicareTax
    ensures ComputeScheduleSE(f1).totalSeTax <= ComputeScheduleSE(f2).totalSeTax
  {
    var e1 := ComputeScheduleSE(f1);
    var e2 := ComputeScheduleSE(f2);
    if f1.netProfit > 0 {
      RoundRatioMonotone(SE_NET_EARNINGS_NUM * f1.netProfit, SE_NET_EARNINGS_NUM * f2.netProfit, SE_NET_EARNINGS_DEN);
    } else if f2.netProfit > 0 {
      RoundRatioNonNeg(SE_NET_EARNINGS_NUM * f2.netProfit, SE_NET_EARNINGS_DEN);
    }
    assert e1.netEarnings <= e2.netEarnings;
    assert e1.remainingWageBase == e2.remainingWageBase;
    assert e1.oasdiBase <= e2.oasdiBase;
    if e1.oasdiBase > 0 {
      RoundRatioMonotone(OASDI_RATE_NUM * e1.oasdiBase, OASDI_RATE_NUM * e2.oasdiBase, OASDI_RATE_DEN);
    } else if e2.oasdiBase > 0 {
      RoundRatioNonNeg(OASDI_RATE_NUM * e2.oasdiBase, OASDI_RATE_DEN);
    }
    if Clause_1402_b2_MeetsThreshold(e1.netEarnings) {
      RoundRatioMonotone(MEDICARE_RATE_NUM * e1.netEarnings, MEDICARE_RATE_NUM * e2.netEarnings, MEDICARE_RATE_DEN);
    } else if Clause_1402_b2_MeetsThreshold(e2.netEarnings) {
      RoundRatioNonNeg(MEDICARE_RATE_NUM * e2.netEarnings, MEDICARE_RATE_DEN);
    }
  }
}
