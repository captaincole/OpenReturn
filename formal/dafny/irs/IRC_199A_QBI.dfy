/*
 * Clause-Atomic Dafny 4.11 Statute-Up Return Checker
 * Statute: IRC § 199A — Qualified Business Income Deduction (Tax Year 2025)
 * Forms:   Form 8995 (Simplified) & Form 8995-A (Single-Business W-2/UBIA + Sch A SSTB)
 *
 * Blind translation from packet: formal/dafny/packets/IRC_199A_QBI.md
 * Exact integer arithmetic via TaxCore (no floating-point `real`).
 *
 * NOTE ON PACKET TEXT CONFLICT (2025 Phase-In Range):
 *   Part 1 (`usc-26-2025::sec::s199a::b-3-B-i`, `b-3-B-ii`, `d-3-A`, `d-3-B`) prints
 *   a phase-in range of $75,000 ($150,000 MFJ), whereas Part 2 (2025 Form 8995-A Part III
 *   line 23 & Schedule A header/line 8) prints $50,000 ($100,000 MFJ) for TY 2025.
 *   This TY 2025 checker uses the 2025 IRS Form face values ($50,000 / $100,000).
 */

include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"

module IRC_199A_QBI {
  import opened TaxCore
  import IrsSourceIds

  // ---------------------------------------------------------------------------
  // Typed Input Facts & Completed Return Snapshot
  // ---------------------------------------------------------------------------

  datatype Facts = Facts(
    filingStatus: FilingStatus,
    taxableIncomeBeforeQbi: Dollars,     // § 199A(e)(1), Form 8995 line 11 / 8995-A line 20 & 33
    netCapitalGainPlusQualDiv: Dollars,  // § 199A(a)(2)(B), Form 8995 line 12 / 8995-A line 34
    isSSTB: bool,                        // § 199A(d)(2), Form 8995-A line 1(b)
    qbi: Dollars,                        // § 199A(c)(1), Form 8995 line 2 / 8995-A line 2
    priorQbiLossCarryforward: Dollars,   // § 199A(c)(2), signed <= 0 (Form 8995 line 3)
    w2Wages: Dollars,                    // § 199A(b)(4), Form 8995-A line 4
    ubia: Dollars,                       // § 199A(b)(6), Form 8995-A line 7
    reitPtpIncome: Dollars,              // § 199A(b)(1)(B), Form 8995 line 6 / 8995-A line 28
    priorReitPtpCarryforward: Dollars    // signed <= 0 (Form 8995 line 7 / 8995-A line 29)
  )

  predicate ValidFacts(f: Facts) {
    && f.taxableIncomeBeforeQbi >= 0
    && f.netCapitalGainPlusQualDiv >= 0
    && f.priorQbiLossCarryforward <= 0
    && f.w2Wages >= 0
    && f.ubia >= 0
    && f.priorReitPtpCarryforward <= 0
  }

  datatype ReturnSnapshot = ReturnSnapshot(
    usedSimplifiedForm8995: bool,        // true = Form 8995, false = Form 8995-A
    businessComponent: Dollars,          // Form 8995 line 5 / 8995-A line 16
    reitPtpComponent: Dollars,           // Form 8995 line 9 / 8995-A line 31
    combinedComponent: Dollars,          // Form 8995 line 10 / 8995-A line 32
    incomeLimitation: Dollars,           // Form 8995 line 14 / 8995-A line 36
    qbiDeduction: Dollars,               // Form 8995 line 15 / 8995-A line 37
    qbiLossCarryforwardOut: Dollars,     // Form 8995 line 16 (signed <= 0)
    reitPtpLossCarryforwardOut: Dollars  // Form 8995 line 17 / 8995-A line 40 (signed <= 0)
  )

  // ---------------------------------------------------------------------------
  // Clause-Atomic Statutory Functions (with packet block_id citations)
  // ---------------------------------------------------------------------------

  // Threshold amount for TY 2025: $394,600 MFJ, $197,300 all others.
  // block_id: usc-26-2025::sec::s199a::e-2
  // block_id: irs-8995-face-2025::sec::face-page-1::b01
  // block_id: irs-8995a-face-2025::sec::face-header::b01
  function Clause_199A_e2_Threshold(fs: FilingStatus): Dollars {
    if fs == MFJ then 394600 else 197300
  }

  // Phase-in range for TY 2025: $100,000 MFJ, $50,000 all others (per 2025 Form 8995-A face).
  // Conflict noted: federal.db USC blocks s199a::b-3-B-i & d-3-A state $75,000 / $150,000.
  // block_id: irs-8995a-face-2025::sec::face-part-iii::b01
  // block_id: irs-8995a-scha-face-2025::sec::face-part-i::b01
  // block_id: usc-26-2025::sec::s199a::b-3-B-i
  function Clause_199A_b3_PhaseInRange(fs: FilingStatus): Dollars
    ensures Clause_199A_b3_PhaseInRange(fs) > 0
  {
    if fs == MFJ then 100000 else 50000
  }

  // Simplified Form 8995 eligibility: taxable income <= threshold.
  // block_id: usc-26-2025::sec::s199a::b-3-A
  // block_id: irs-8995-face-2025::sec::face-page-1::b01
  predicate Clause_199A_b3A_IsBelowOrAtThreshold(ti: Dollars, threshold: Dollars) {
    ti <= threshold
  }

  // 20% multiplier with IRS whole-dollar half-up rounding.
  // block_id: usc-26-2025::sec::s199a::b-2
  // block_id: usc-26-2025::sec::s199a::a
  function Clause_199A_b2A_TwentyPct(amount: Dollars): Dollars {
    RoundRatio(20 * amount, 100)
  }

  // 50% of W-2 wages.
  // block_id: usc-26-2025::sec::s199a::b-2
  // block_id: irs-8995a-face-2025::sec::face-part-ii::b01
  function Clause_199A_b2B_i_FiftyPctWages(w2: Dollars): Dollars {
    RoundRatio(50 * w2, 100)
  }

  // 25% of W-2 wages + 2.5% of UBIA of qualified property.
  // block_id: usc-26-2025::sec::s199a::b-2
  // block_id: irs-8995a-face-2025::sec::face-part-ii::b01
  function Clause_199A_b2B_ii_TwentyFiveWagesPlusUbia(w2: Dollars, ubia: Dollars): Dollars {
    RoundRatio(25 * w2, 100) + RoundRatio(25 * ubia, 1000)
  }

  // W-2 / UBIA wage limit: greater of 50% W-2 or (25% W-2 + 2.5% UBIA).
  // block_id: usc-26-2025::sec::s199a::b-2
  // block_id: irs-8995a-face-2025::sec::face-part-ii::b01
  function Clause_199A_b2B_WageUbiaLimit(w2: Dollars, ubia: Dollars): Dollars {
    Max(
      Clause_199A_b2B_i_FiftyPctWages(w2),
      Clause_199A_b2B_ii_TwentyFiveWagesPlusUbia(w2, ubia)
    )
  }

  // Helper: RoundRatio(x * d, d) == x for d > 0 (avoids Z3 nonlinear division timeout).
  lemma RoundRatioExactMultiple(x: int, d: int)
    requires d > 0
    ensures RoundRatio(x * d, d) == x
  {
    var k := 2 * d;
    var a := 2 * (x * d) + d;
    assert a == x * k + d;
    assert 0 <= d < k;
    var q := a / k;
    assert q * k + a % k == a;
    assert 0 <= a % k < k;
    if q > x {
      assert q - x >= 1;
      assert (q - x) * k >= k;
    } else if q < x {
      assert x - q >= 1;
      assert (x - q) * k >= k;
    }
  }

  // Helper: RoundRatio(x * r, d) is bounded between 0 and x when x >= 0 and 0 <= r <= d.
  lemma RoundRatioScaledBounds(x: int, r: int, d: int)
    requires x >= 0 && 0 <= r <= d && d > 0
    ensures 0 <= RoundRatio(x * r, d) <= x
  {
    assert 0 <= x * r <= x * d;
    RoundRatioNonNeg(x * r, d);
    RoundRatioMonotone(x * r, x * d, d);
    RoundRatioExactMultiple(x, d);
  }

  // Phase-in ratio scaled to 5 decimal places (100000 = 100%), Form 8995-A line 24 / Sch A line 9.
  // block_id: usc-26-2025::sec::s199a::b-3-B-ii
  // block_id: irs-8995a-face-2025::sec::face-part-iii::b01
  // block_id: irs-8995a-scha-face-2025::sec::face-part-i::b01
  function Clause_199A_b3_PhaseInRatioScaled(ti: Dollars, threshold: Dollars, range: Dollars): int
    requires range > 0
    ensures 0 <= Clause_199A_b3_PhaseInRatioScaled(ti, threshold, range) <= 100000
  {
    if ti <= threshold then
      0
    else if ti >= threshold + range then
      100000
    else
      assert 0 <= RoundRatio((ti - threshold) * 100000, range) <= 100000 by {
        RoundRatioScaledBounds(100000, ti - threshold, range);
      }
      RoundRatio((ti - threshold) * 100000, range)
  }

  // SSTB applicable percentage scaled to 5 decimal places (100000 = 100%).
  // Non-SSTB always gets 100%; SSTB gets 100% at/below threshold, 0% at/above threshold + range.
  // block_id: usc-26-2025::sec::s199a::d-3-A
  // block_id: usc-26-2025::sec::s199a::d-3-B
  // block_id: irs-8995a-scha-face-2025::sec::face-part-i::b01
  function Clause_199A_d3_ApplicablePctScaled(
    isSSTB: bool,
    ti: Dollars,
    threshold: Dollars,
    range: Dollars
  ): int
    requires range > 0
    ensures 0 <= Clause_199A_d3_ApplicablePctScaled(isSSTB, ti, threshold, range) <= 100000
  {
    if !isSSTB || ti <= threshold then
      100000
    else if ti >= threshold + range then
      0
    else
      Pos(100000 - Clause_199A_b3_PhaseInRatioScaled(ti, threshold, range))
  }

  // Scale QBI, W-2 wages, or UBIA by the applicable percentage (rounded half-up).
  // block_id: usc-26-2025::sec::s199a::d-3-A
  // block_id: irs-8995a-scha-face-2025::sec::face-part-i::b01
  // block_id: irs-8995a-scha-face-2025::sec::face-part-i::b02
  function Clause_199A_d3_ScaledAmount(amount: Dollars, pctScaled: int): Dollars {
    RoundRatio(amount * pctScaled, 100000)
  }

  // Excess amount for W-2/UBIA phase-in reduction: Pos(qbi20 - wageLimit).
  // block_id: usc-26-2025::sec::s199a::b-3-B-iii
  // block_id: irs-8995a-face-2025::sec::face-part-iii::b01
  function Clause_199A_b3B_ExcessAmount(qbi20: Dollars, wageLimit: Dollars): Dollars {
    Pos(qbi20 - wageLimit)
  }

  // Phase-in reduction amount: excess * phaseInRatio (Form 8995-A line 25).
  // block_id: usc-26-2025::sec::s199a::b-3-B-ii
  // block_id: irs-8995a-face-2025::sec::face-part-iii::b01
  function Clause_199A_b3B_PhaseInReduction(
    qbi20: Dollars,
    wageLimit: Dollars,
    ratioScaled: int
  ): Dollars
    requires 0 <= ratioScaled <= 100000
  {
    RoundRatio(Clause_199A_b3B_ExcessAmount(qbi20, wageLimit) * ratioScaled, 100000)
  }

  // Nonlinear W-2/UBIA phase-in component given already-SSTB-adjusted qbi20 & wageLimit.
  // block_id: usc-26-2025::sec::s199a::b-3-B-i
  // block_id: usc-26-2025::sec::s199a::b-3-B-cont
  // block_id: irs-8995a-face-2025::sec::face-part-iii::b01
  function Clause_199A_b3B_PhasedInQbiComponent(
    qbi20: Dollars,
    wageLimit: Dollars,
    ti: Dollars,
    threshold: Dollars,
    range: Dollars
  ): Dollars
    requires range > 0
  {
    if ti <= threshold then
      qbi20
    else if ti >= threshold + range then
      Min(qbi20, wageLimit)
    else if wageLimit >= qbi20 then
      qbi20
    else
      var ratio := Clause_199A_b3_PhaseInRatioScaled(ti, threshold, range);
      qbi20 - Clause_199A_b3B_PhaseInReduction(qbi20, wageLimit, ratio)
  }

  // Prior-year QBI loss carryforward netting: Form 8995 lines 2–4 & 16.
  // block_id: usc-26-2025::sec::s199a::c-2
  // block_id: irs-8995-face-2025::sec::face-page-1::b02
  function Clause_199A_c2_NetQbi(qbi: Dollars, priorQbiLossCarryforward: Dollars): Dollars {
    Pos(qbi + priorQbiLossCarryforward)
  }

  // block_id: usc-26-2025::sec::s199a::c-2
  // block_id: irs-8995-face-2025::sec::face-page-1::b02
  function Clause_199A_c2_QbiLossCarryforwardOut(
    qbi: Dollars,
    priorQbiLossCarryforward: Dollars
  ): Dollars
    ensures Clause_199A_c2_QbiLossCarryforwardOut(qbi, priorQbiLossCarryforward) <= 0
  {
    Min(0, qbi + priorQbiLossCarryforward)
  }

  // Single-business QBI component (handles both Simplified Form 8995 and Form 8995-A + Sch A).
  // block_id: usc-26-2025::sec::s199a::b-2
  // block_id: usc-26-2025::sec::s199a::b-3-A
  // block_id: usc-26-2025::sec::s199a::b-3-B-i
  // block_id: usc-26-2025::sec::s199a::d-3-A
  function Clause_199A_b2_BusinessComponent(f: Facts): Dollars {
    var threshold := Clause_199A_e2_Threshold(f.filingStatus);
    var range := Clause_199A_b3_PhaseInRange(f.filingStatus);
    var netQbi := Clause_199A_c2_NetQbi(f.qbi, f.priorQbiLossCarryforward);
    if Clause_199A_b3A_IsBelowOrAtThreshold(f.taxableIncomeBeforeQbi, threshold) then
      Clause_199A_b2A_TwentyPct(netQbi)
    else
      var pct := Clause_199A_d3_ApplicablePctScaled(f.isSSTB, f.taxableIncomeBeforeQbi, threshold, range);
      var adjQbi := Pos(Clause_199A_d3_ScaledAmount(netQbi, pct));
      var adjW2 := Pos(Clause_199A_d3_ScaledAmount(f.w2Wages, pct));
      var adjUbia := Pos(Clause_199A_d3_ScaledAmount(f.ubia, pct));
      var qbi20 := Clause_199A_b2A_TwentyPct(adjQbi);
      var wageLimit := Clause_199A_b2B_WageUbiaLimit(adjW2, adjUbia);
      Clause_199A_b3B_PhasedInQbiComponent(qbi20, wageLimit, f.taxableIncomeBeforeQbi, threshold, range)
  }

  // REIT dividends and PTP income netting + carryforward: Form 8995 lines 6–9 & 17, 8995-A lines 28–31 & 40.
  // block_id: usc-26-2025::sec::s199a::b-1
  // block_id: irs-8995-face-2025::sec::face-page-1::b02
  // block_id: irs-8995-face-2025::sec::face-page-1::b03
  // block_id: irs-8995a-face-2025::sec::face-part-iv::b01
  // block_id: irs-8995a-face-2025::sec::face-part-iv::b02
  function Clause_199A_b1B_TotalReitPtp(
    reitPtpIncome: Dollars,
    priorReitPtpCarryforward: Dollars
  ): Dollars {
    Pos(reitPtpIncome + priorReitPtpCarryforward)
  }

  function Clause_199A_b1B_ReitPtpComponent(
    reitPtpIncome: Dollars,
    priorReitPtpCarryforward: Dollars
  ): Dollars {
    Clause_199A_b2A_TwentyPct(Clause_199A_b1B_TotalReitPtp(reitPtpIncome, priorReitPtpCarryforward))
  }

  function Clause_199A_b1B_ReitPtpCarryforwardOut(
    reitPtpIncome: Dollars,
    priorReitPtpCarryforward: Dollars
  ): Dollars
    ensures Clause_199A_b1B_ReitPtpCarryforwardOut(reitPtpIncome, priorReitPtpCarryforward) <= 0
  {
    Min(0, reitPtpIncome + priorReitPtpCarryforward)
  }

  // Combined QBI amount: § 199A(b)(1)(A) + (B).
  // block_id: usc-26-2025::sec::s199a::b-1
  function Clause_199A_b1_CombinedComponent(
    businessComponent: Dollars,
    reitPtpComponent: Dollars
  ): Dollars {
    businessComponent + reitPtpComponent
  }

  // Overall taxable income cap base: Pos(taxableIncome - netCapitalGain).
  // block_id: usc-26-2025::sec::s199a::a
  // block_id: irs-8995-face-2025::sec::face-page-1::b02
  // block_id: irs-8995a-face-2025::sec::face-part-iv::b01
  function Clause_199A_a2_IncomeLimitBase(ti: Dollars, netCapGain: Dollars): Dollars {
    Pos(ti - netCapGain)
  }

  // Overall taxable income limitation: 20% of Pos(ti - netCapGain).
  // block_id: usc-26-2025::sec::s199a::a
  function Clause_199A_a2_IncomeLimitation(ti: Dollars, netCapGain: Dollars): Dollars {
    Clause_199A_b2A_TwentyPct(Clause_199A_a2_IncomeLimitBase(ti, netCapGain))
  }

  // Final § 199A deduction: lesser of combined component or income limitation.
  // block_id: usc-26-2025::sec::s199a::a
  // block_id: irs-8995-face-2025::sec::face-page-1::b02
  // block_id: irs-8995a-face-2025::sec::face-part-iv::b01
  function Clause_199A_a_Deduction(
    combinedComponent: Dollars,
    incomeLimitation: Dollars
  ): Dollars {
    Min(combinedComponent, incomeLimitation)
  }

  // ---------------------------------------------------------------------------
  // Declarative Compliance Specification
  // ---------------------------------------------------------------------------

  predicate ReturnObeys_IRC_199A(f: Facts, r: ReturnSnapshot)
    requires ValidFacts(f)
  {
    var threshold := Clause_199A_e2_Threshold(f.filingStatus);
    var expSimplified := Clause_199A_b3A_IsBelowOrAtThreshold(f.taxableIncomeBeforeQbi, threshold);
    var expBiz := Clause_199A_b2_BusinessComponent(f);
    var expReit := Clause_199A_b1B_ReitPtpComponent(f.reitPtpIncome, f.priorReitPtpCarryforward);
    var expComb := Clause_199A_b1_CombinedComponent(expBiz, expReit);
    var expCap := Clause_199A_a2_IncomeLimitation(f.taxableIncomeBeforeQbi, f.netCapitalGainPlusQualDiv);
    var expDed := Clause_199A_a_Deduction(expComb, expCap);
    var expQbiCf := Clause_199A_c2_QbiLossCarryforwardOut(f.qbi, f.priorQbiLossCarryforward);
    var expReitCf := Clause_199A_b1B_ReitPtpCarryforwardOut(f.reitPtpIncome, f.priorReitPtpCarryforward);
    // Simplified Form 8995 is permitted only at/below threshold; Form 8995-A is
    // always legally valid and yields the exact same statutory deduction below threshold.
    && (r.usedSimplifiedForm8995 ==> expSimplified)
    && r.businessComponent == expBiz
    && r.reitPtpComponent == expReit
    && r.combinedComponent == expComb
    && r.incomeLimitation == expCap
    && r.qbiDeduction == expDed
    && r.qbiLossCarryforwardOut == expQbiCf
    && r.reitPtpLossCarryforwardOut == expReitCf
  }

  // ---------------------------------------------------------------------------
  // Runtime Return Checker (Proven Sound)
  // ---------------------------------------------------------------------------

  function Check_IRC_199A(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    requires ValidFacts(f)
    ensures |Check_IRC_199A(f, r)| == 0 ==> ReturnObeys_IRC_199A(f, r)
  {
    var threshold := Clause_199A_e2_Threshold(f.filingStatus);
    var expSimplified := Clause_199A_b3A_IsBelowOrAtThreshold(f.taxableIncomeBeforeQbi, threshold);
    var expBiz := Clause_199A_b2_BusinessComponent(f);
    var expReit := Clause_199A_b1B_ReitPtpComponent(f.reitPtpIncome, f.priorReitPtpCarryforward);
    var expComb := Clause_199A_b1_CombinedComponent(expBiz, expReit);
    var expCap := Clause_199A_a2_IncomeLimitation(f.taxableIncomeBeforeQbi, f.netCapitalGainPlusQualDiv);
    var expDed := Clause_199A_a_Deduction(expComb, expCap);
    var expQbiCf := Clause_199A_c2_QbiLossCarryforwardOut(f.qbi, f.priorQbiLossCarryforward);
    var expReitCf := Clause_199A_b1B_ReitPtpCarryforwardOut(f.reitPtpIncome, f.priorReitPtpCarryforward);
    (if r.usedSimplifiedForm8995 && !expSimplified then
      [ClauseViolation("IRC 199A", "199A(b)(3)(A)", "Simplified Form 8995 used above threshold (must use Form 8995-A)",
        0, 1)]
     else [])
    + (if r.businessComponent != expBiz then
      [ClauseViolation("IRC 199A", "199A(b)(2)", "QBI business component mismatch", expBiz, r.businessComponent)]
     else [])
    + (if r.reitPtpComponent != expReit then
      [ClauseViolation("IRC 199A", "199A(b)(1)(B)", "REIT/PTP component mismatch", expReit, r.reitPtpComponent)]
     else [])
    + (if r.combinedComponent != expComb then
      [ClauseViolation("IRC 199A", "199A(b)(1)", "Combined QBI component mismatch", expComb, r.combinedComponent)]
     else [])
    + (if r.incomeLimitation != expCap then
      [ClauseViolation("IRC 199A", "199A(a)(2)", "Taxable income limitation mismatch", expCap, r.incomeLimitation)]
     else [])
    + (if r.qbiDeduction != expDed then
      [ClauseViolation("IRC 199A", "199A(a)", "Final QBI deduction mismatch", expDed, r.qbiDeduction)]
     else [])
    + (if r.qbiLossCarryforwardOut != expQbiCf then
      [ClauseViolation("IRC 199A", "199A(c)(2)", "QBI loss carryforward mismatch", expQbiCf, r.qbiLossCarryforwardOut)]
     else [])
    + (if r.reitPtpLossCarryforwardOut != expReitCf then
      [ClauseViolation("IRC 199A", "199A(b)(1)(B)", "REIT/PTP loss carryforward mismatch", expReitCf, r.reitPtpLossCarryforwardOut)]
     else [])
  }

  // ---------------------------------------------------------------------------
  // Statutory Subdivision Coverage & Citation Manifest
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<TaxCore.ClauseCitation> {
    [
      TaxCore.ClauseCitation("Clause_199A_e2_Threshold", [
        IrsSourceIds.USC_s199a__e_2,
        IrsSourceIds.CORPUS_irs_8995_face_2025__face_page_1__b01,
        IrsSourceIds.CORPUS_irs_8995a_face_2025__face_header__b01
      ]),
      TaxCore.ClauseCitation("Clause_199A_b3_PhaseInRange", [
        IrsSourceIds.USC_s199a__b_3_B_i,
        IrsSourceIds.CORPUS_irs_8995a_face_2025__face_part_iii__b01,
        IrsSourceIds.CORPUS_irs_8995a_scha_face_2025__face_part_i__b01
      ]),
      TaxCore.ClauseCitation("Clause_199A_b3A_IsBelowOrAtThreshold", [
        IrsSourceIds.USC_s199a__b_3_A,
        IrsSourceIds.CORPUS_irs_8995_face_2025__face_page_1__b01
      ]),
      TaxCore.ClauseCitation("Clause_199A_b2A_TwentyPct", [
        IrsSourceIds.USC_s199a__a,
        IrsSourceIds.USC_s199a__b_2
      ]),
      TaxCore.ClauseCitation("Clause_199A_b2B_i_FiftyPctWages", [
        IrsSourceIds.USC_s199a__b_2,
        IrsSourceIds.USC_s199a__b_4,
        IrsSourceIds.CORPUS_irs_8995a_face_2025__face_part_ii__b01
      ]),
      TaxCore.ClauseCitation("Clause_199A_b2B_ii_TwentyFiveWagesPlusUbia", [
        IrsSourceIds.USC_s199a__b_2,
        IrsSourceIds.USC_s199a__b_4,
        IrsSourceIds.USC_s199a__b_6,
        IrsSourceIds.CORPUS_irs_8995a_face_2025__face_part_ii__b01
      ]),
      TaxCore.ClauseCitation("Clause_199A_b2B_WageUbiaLimit", [
        IrsSourceIds.USC_s199a__b_2,
        IrsSourceIds.CORPUS_irs_8995a_face_2025__face_part_ii__b01
      ]),
      TaxCore.ClauseCitation("Clause_199A_b3_PhaseInRatioScaled", [
        IrsSourceIds.USC_s199a__b_3_B_ii,
        IrsSourceIds.CORPUS_irs_8995a_face_2025__face_part_iii__b01,
        IrsSourceIds.CORPUS_irs_8995a_scha_face_2025__face_part_i__b01
      ]),
      TaxCore.ClauseCitation("Clause_199A_d3_ApplicablePctScaled", [
        IrsSourceIds.USC_s199a__d_2,
        IrsSourceIds.USC_s199a__d_3_A,
        IrsSourceIds.USC_s199a__d_3_B,
        IrsSourceIds.CORPUS_irs_8995a_scha_face_2025__face_part_i__b01
      ]),
      TaxCore.ClauseCitation("Clause_199A_d3_ScaledAmount", [
        IrsSourceIds.USC_s199a__d_3_A,
        IrsSourceIds.CORPUS_irs_8995a_scha_face_2025__face_part_i__b01,
        IrsSourceIds.CORPUS_irs_8995a_scha_face_2025__face_part_i__b02
      ]),
      TaxCore.ClauseCitation("Clause_199A_b3B_ExcessAmount", [
        IrsSourceIds.USC_s199a__b_3_B_iii,
        IrsSourceIds.CORPUS_irs_8995a_face_2025__face_part_iii__b01
      ]),
      TaxCore.ClauseCitation("Clause_199A_b3B_PhaseInReduction", [
        IrsSourceIds.USC_s199a__b_3_B_ii,
        IrsSourceIds.CORPUS_irs_8995a_face_2025__face_part_iii__b01
      ]),
      TaxCore.ClauseCitation("Clause_199A_b3B_PhasedInQbiComponent", [
        IrsSourceIds.USC_s199a__b_3_B_i,
        IrsSourceIds.USC_s199a__b_3_B_cont,
        IrsSourceIds.CORPUS_irs_8995a_face_2025__face_part_iii__b01
      ]),
      TaxCore.ClauseCitation("Clause_199A_c2_NetQbi", [
        IrsSourceIds.USC_s199a__c_1,
        IrsSourceIds.USC_s199a__c_2,
        IrsSourceIds.CORPUS_irs_8995_face_2025__face_page_1__b02
      ]),
      TaxCore.ClauseCitation("Clause_199A_c2_QbiLossCarryforwardOut", [
        IrsSourceIds.USC_s199a__c_2,
        IrsSourceIds.CORPUS_irs_8995_face_2025__face_page_1__b02
      ]),
      TaxCore.ClauseCitation("Clause_199A_b2_BusinessComponent", [
        IrsSourceIds.USC_s199a__b_2,
        IrsSourceIds.USC_s199a__b_3_A,
        IrsSourceIds.USC_s199a__b_3_B_i,
        IrsSourceIds.USC_s199a__d_3_A
      ]),
      TaxCore.ClauseCitation("Clause_199A_b1B_TotalReitPtp", [
        IrsSourceIds.USC_s199a__b_1,
        IrsSourceIds.CORPUS_irs_8995_face_2025__face_page_1__b02,
        IrsSourceIds.CORPUS_irs_8995a_face_2025__face_part_iv__b01
      ]),
      TaxCore.ClauseCitation("Clause_199A_b1B_ReitPtpComponent", [
        IrsSourceIds.USC_s199a__b_1,
        IrsSourceIds.CORPUS_irs_8995_face_2025__face_page_1__b02,
        IrsSourceIds.CORPUS_irs_8995a_face_2025__face_part_iv__b01
      ]),
      TaxCore.ClauseCitation("Clause_199A_b1B_ReitPtpCarryforwardOut", [
        IrsSourceIds.USC_s199a__b_1,
        IrsSourceIds.CORPUS_irs_8995_face_2025__face_page_1__b03,
        IrsSourceIds.CORPUS_irs_8995a_face_2025__face_part_iv__b02
      ]),
      TaxCore.ClauseCitation("Clause_199A_b1_CombinedComponent", [
        IrsSourceIds.USC_s199a__b_1
      ]),
      TaxCore.ClauseCitation("Clause_199A_a2_IncomeLimitBase", [
        IrsSourceIds.USC_s199a__a,
        IrsSourceIds.USC_s199a__e_1,
        IrsSourceIds.CORPUS_irs_8995_face_2025__face_page_1__b02,
        IrsSourceIds.CORPUS_irs_8995a_face_2025__face_part_iv__b01
      ]),
      TaxCore.ClauseCitation("Clause_199A_a2_IncomeLimitation", [
        IrsSourceIds.USC_s199a__a
      ]),
      TaxCore.ClauseCitation("Clause_199A_a_Deduction", [
        IrsSourceIds.USC_s199a__a,
        IrsSourceIds.CORPUS_irs_8995_face_2025__face_page_1__b02,
        IrsSourceIds.CORPUS_irs_8995a_face_2025__face_part_iv__b01
      ])
    ]
  }

  function OutOfScopeSubdivisions(): seq<TaxCore.OutOfScopeBlock> {
    [
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s199a__b, "Introductory heading for § 199A(b) combined QBI amount; operative paragraphs (b)(1)-(b)(6) are cited directly."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s199a__b_5, "Acquisition/disposition W-2 wage allocation and agricultural/horticultural cooperative patron reduction (§ 199A(b)(5),(7)) are out of scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s199a__b_7, "Acquisition/disposition W-2 wage allocation and agricultural/horticultural cooperative patron reduction (§ 199A(b)(5),(7)) are out of scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s199a__c, "Detailed QBI inclusion/exclusion rules (ECI, investment items, reasonable comp, guaranteed payments) under § 199A(c)(3)-(4) are upstream."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s199a__c_3, "Detailed QBI inclusion/exclusion rules (ECI, investment items, reasonable comp, guaranteed payments) under § 199A(c)(3)-(4) are upstream."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s199a__c_3_A, "Detailed QBI inclusion/exclusion rules (ECI, investment items, reasonable comp, guaranteed payments) under § 199A(c)(3)-(4) are upstream."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s199a__c_3_B, "Detailed QBI inclusion/exclusion rules (ECI, investment items, reasonable comp, guaranteed payments) under § 199A(c)(3)-(4) are upstream."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s199a__c_3_B_i, "Detailed QBI inclusion/exclusion rules (ECI, investment items, reasonable comp, guaranteed payments) under § 199A(c)(3)-(4) are upstream."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s199a__c_3_B_ii, "Detailed QBI inclusion/exclusion rules (ECI, investment items, reasonable comp, guaranteed payments) under § 199A(c)(3)-(4) are upstream."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s199a__c_3_B_iii, "Detailed QBI inclusion/exclusion rules (ECI, investment items, reasonable comp, guaranteed payments) under § 199A(c)(3)-(4) are upstream."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s199a__c_3_B_iv, "Detailed QBI inclusion/exclusion rules (ECI, investment items, reasonable comp, guaranteed payments) under § 199A(c)(3)-(4) are upstream."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s199a__c_3_B_v, "Detailed QBI inclusion/exclusion rules (ECI, investment items, reasonable comp, guaranteed payments) under § 199A(c)(3)-(4) are upstream."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s199a__c_3_B_vi, "Detailed QBI inclusion/exclusion rules (ECI, investment items, reasonable comp, guaranteed payments) under § 199A(c)(3)-(4) are upstream."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s199a__c_3_B_vii, "Detailed QBI inclusion/exclusion rules (ECI, investment items, reasonable comp, guaranteed payments) under § 199A(c)(3)-(4) are upstream."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s199a__c_4, "Detailed QBI inclusion/exclusion rules (ECI, investment items, reasonable comp, guaranteed payments) under § 199A(c)(3)-(4) are upstream."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s199a__d, "Qualified trade or business vs. employee service classification under § 199A(d)(1) is an upstream intake fact."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s199a__d_1, "Qualified trade or business vs. employee service classification under § 199A(d)(1) is an upstream intake fact."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s199a__e, "Qualified REIT dividend and PTP income definitions under § 199A(e)(3)-(4) are upstream Form 1099-DIV/K-1 facts."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s199a__e_3, "Qualified REIT dividend and PTP income definitions under § 199A(e)(3)-(4) are upstream Form 1099-DIV/K-1 facts."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s199a__e_4, "Qualified REIT dividend and PTP income definitions under § 199A(e)(3)-(4) are upstream Form 1099-DIV/K-1 facts."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s199a__f_1_A, "Special rules for partnerships, S-corps, trusts/estates, Puerto Rico, and regulations under § 199A(f) are outside single-business scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s199a__f_1_A_cont, "Special rules for partnerships, S-corps, trusts/estates, Puerto Rico, and regulations under § 199A(f) are outside single-business scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s199a__f_1_A_i, "Special rules for partnerships, S-corps, trusts/estates, Puerto Rico, and regulations under § 199A(f) are outside single-business scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s199a__f_1_A_ii, "Special rules for partnerships, S-corps, trusts/estates, Puerto Rico, and regulations under § 199A(f) are outside single-business scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s199a__f_1_A_iii, "Special rules for partnerships, S-corps, trusts/estates, Puerto Rico, and regulations under § 199A(f) are outside single-business scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s199a__f_1_B, "Special rules for partnerships, S-corps, trusts/estates, Puerto Rico, and regulations under § 199A(f) are outside single-business scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s199a__f_1_C, "Special rules for partnerships, S-corps, trusts/estates, Puerto Rico, and regulations under § 199A(f) are outside single-business scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s199a__f_2, "Special rules for partnerships, S-corps, trusts/estates, Puerto Rico, and regulations under § 199A(f) are outside single-business scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s199a__f_3, "Special rules for partnerships, S-corps, trusts/estates, Puerto Rico, and regulations under § 199A(f) are outside single-business scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s199a__f_4, "Special rules for partnerships, S-corps, trusts/estates, Puerto Rico, and regulations under § 199A(f) are outside single-business scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s199a__g_1_A, "Specified agricultural or horticultural cooperative DPAD deduction under § 199A(g) is outside individual Form 8995/8995-A scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s199a__g_1_B, "Specified agricultural or horticultural cooperative DPAD deduction under § 199A(g) is outside individual Form 8995/8995-A scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s199a__g_1_C, "Specified agricultural or horticultural cooperative DPAD deduction under § 199A(g) is outside individual Form 8995/8995-A scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s199a__g_2_A, "Specified agricultural or horticultural cooperative DPAD deduction under § 199A(g) is outside individual Form 8995/8995-A scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s199a__g_2_B, "Specified agricultural or horticultural cooperative DPAD deduction under § 199A(g) is outside individual Form 8995/8995-A scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s199a__g_2_C, "Specified agricultural or horticultural cooperative DPAD deduction under § 199A(g) is outside individual Form 8995/8995-A scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s199a__g_2_D, "Specified agricultural or horticultural cooperative DPAD deduction under § 199A(g) is outside individual Form 8995/8995-A scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s199a__g_2_E, "Specified agricultural or horticultural cooperative DPAD deduction under § 199A(g) is outside individual Form 8995/8995-A scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s199a__g_3, "Specified agricultural or horticultural cooperative DPAD deduction under § 199A(g) is outside individual Form 8995/8995-A scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s199a__g_3_A, "Specified agricultural or horticultural cooperative DPAD deduction under § 199A(g) is outside individual Form 8995/8995-A scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s199a__g_3_B, "Specified agricultural or horticultural cooperative DPAD deduction under § 199A(g) is outside individual Form 8995/8995-A scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s199a__g_3_C, "Specified agricultural or horticultural cooperative DPAD deduction under § 199A(g) is outside individual Form 8995/8995-A scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s199a__g_3_D_i, "Specified agricultural or horticultural cooperative DPAD deduction under § 199A(g) is outside individual Form 8995/8995-A scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s199a__g_3_D_ii, "Specified agricultural or horticultural cooperative DPAD deduction under § 199A(g) is outside individual Form 8995/8995-A scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s199a__g_4, "Specified agricultural or horticultural cooperative DPAD deduction under § 199A(g) is outside individual Form 8995/8995-A scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s199a__g_5_A, "Specified agricultural or horticultural cooperative DPAD deduction under § 199A(g) is outside individual Form 8995/8995-A scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s199a__g_5_B, "Specified agricultural or horticultural cooperative DPAD deduction under § 199A(g) is outside individual Form 8995/8995-A scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s199a__g_5_C, "Specified agricultural or horticultural cooperative DPAD deduction under § 199A(g) is outside individual Form 8995/8995-A scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s199a__g_5_D, "Specified agricultural or horticultural cooperative DPAD deduction under § 199A(g) is outside individual Form 8995/8995-A scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s199a__g_5_E, "Specified agricultural or horticultural cooperative DPAD deduction under § 199A(g) is outside individual Form 8995/8995-A scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s199a__g_6, "Specified agricultural or horticultural cooperative DPAD deduction under § 199A(g) is outside individual Form 8995/8995-A scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s199a__h, "Anti-abuse regulatory delegation under § 199A(h) is enforced upstream during entity/UBIA classification."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s199a__i_1, "Post-2025 active QBI minimum deduction (§ 199A(i), effective after TY 2025) does not apply to Tax Year 2025 returns."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s199a__i_2, "Post-2025 active QBI minimum deduction (§ 199A(i), effective after TY 2025) does not apply to Tax Year 2025 returns."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s199a__i_3, "Post-2025 active QBI minimum deduction (§ 199A(i), effective after TY 2025) does not apply to Tax Year 2025 returns.")
    ]
  }

  function Coverage(): TaxCore.ModuleCoverage {
    TaxCore.ModuleCoverage(
      moduleName := "IRC_199A_QBI",
      coveredSections := [IrsSourceIds.SEC_USC_s199a],
      clauseCitations := ClauseCitations(),
      outOfScope := OutOfScopeSubdivisions()
    )
  }

  // ---------------------------------------------------------------------------
  // Machine-Checked Statutory Theorems (Z3 Lemmas)
  // ---------------------------------------------------------------------------

  // Theorem 1: SSTB at or above threshold + range gets $0 business component.
  lemma SSTBAbovePhaseInGetsZero(f: Facts)
    requires ValidFacts(f)
    requires f.isSSTB
    requires f.taxableIncomeBeforeQbi >=
      Clause_199A_e2_Threshold(f.filingStatus) + Clause_199A_b3_PhaseInRange(f.filingStatus)
    ensures Clause_199A_b2_BusinessComponent(f) == 0
  {
    var threshold := Clause_199A_e2_Threshold(f.filingStatus);
    var range := Clause_199A_b3_PhaseInRange(f.filingStatus);
    assert Clause_199A_d3_ApplicablePctScaled(true, f.taxableIncomeBeforeQbi, threshold, range) == 0;
  }

  // Theorem 2: Nonlinear W-2/UBIA phase-in component is bounded between Min(qbi20, wageLimit) and qbi20.
  lemma PhaseInComponentBounded(
    qbi20: Dollars,
    wageLimit: Dollars,
    ti: Dollars,
    threshold: Dollars,
    range: Dollars
  )
    requires range > 0
    ensures Min(qbi20, wageLimit) <= Clause_199A_b3B_PhasedInQbiComponent(qbi20, wageLimit, ti, threshold, range) <= qbi20
  {
    if ti > threshold && ti < threshold + range && wageLimit < qbi20 {
      var ratio := Clause_199A_b3_PhaseInRatioScaled(ti, threshold, range);
      var excess := Clause_199A_b3B_ExcessAmount(qbi20, wageLimit);
      assert excess == qbi20 - wageLimit && excess > 0;
      RoundRatioScaledBounds(excess, ratio, 100000);
    }
  }

  // Theorem 3: Final § 199A deduction is non-negative and <= 20% of Pos(ti - netCapGain).
  lemma DeductionBounds(f: Facts, r: ReturnSnapshot)
    requires ValidFacts(f) && ReturnObeys_IRC_199A(f, r)
    ensures 0 <= r.qbiDeduction <= Clause_199A_a2_IncomeLimitation(f.taxableIncomeBeforeQbi, f.netCapitalGainPlusQualDiv)
  {
    var threshold := Clause_199A_e2_Threshold(f.filingStatus);
    var range := Clause_199A_b3_PhaseInRange(f.filingStatus);
    var netQbi := Clause_199A_c2_NetQbi(f.qbi, f.priorQbiLossCarryforward);
    if Clause_199A_b3A_IsBelowOrAtThreshold(f.taxableIncomeBeforeQbi, threshold) {
      RoundRatioNonNeg(20 * netQbi, 100);
    } else {
      var pct := Clause_199A_d3_ApplicablePctScaled(f.isSSTB, f.taxableIncomeBeforeQbi, threshold, range);
      var adjQbi := Pos(Clause_199A_d3_ScaledAmount(netQbi, pct));
      var adjW2 := Pos(Clause_199A_d3_ScaledAmount(f.w2Wages, pct));
      var adjUbia := Pos(Clause_199A_d3_ScaledAmount(f.ubia, pct));
      var qbi20 := Clause_199A_b2A_TwentyPct(adjQbi);
      var wageLimit := Clause_199A_b2B_WageUbiaLimit(adjW2, adjUbia);
      RoundRatioNonNeg(20 * adjQbi, 100);
      RoundRatioNonNeg(50 * adjW2, 100);
      PhaseInComponentBounded(qbi20, wageLimit, f.taxableIncomeBeforeQbi, threshold, range);
    }
    var totalReit := Clause_199A_b1B_TotalReitPtp(f.reitPtpIncome, f.priorReitPtpCarryforward);
    RoundRatioNonNeg(20 * totalReit, 100);
    var base := Clause_199A_a2_IncomeLimitBase(f.taxableIncomeBeforeQbi, f.netCapitalGainPlusQualDiv);
    RoundRatioNonNeg(20 * base, 100);
  }

  // Theorem 4: Uniqueness (no loophole) — all seven dollar outputs are uniquely determined.
  lemma ReturnUniqueness(f: Facts, r1: ReturnSnapshot, r2: ReturnSnapshot)
    requires ValidFacts(f)
    requires ReturnObeys_IRC_199A(f, r1) && ReturnObeys_IRC_199A(f, r2)
    ensures r1.businessComponent == r2.businessComponent
    ensures r1.reitPtpComponent == r2.reitPtpComponent
    ensures r1.combinedComponent == r2.combinedComponent
    ensures r1.incomeLimitation == r2.incomeLimitation
    ensures r1.qbiDeduction == r2.qbiDeduction
    ensures r1.qbiLossCarryforwardOut == r2.qbiLossCarryforwardOut
    ensures r1.reitPtpLossCarryforwardOut == r2.reitPtpLossCarryforwardOut
  {}
}
