/*
 * Clause-Atomic Statute-Up Return Checker for IRC § 55 (Form 6251)
 * Alternative Minimum Tax — Tax Year 2025.
 *
 * Blindly authored strictly from `packets/IRC_055_AMT.md` and `shared/TaxCore.dfy`.
 *
 * Key statutory ambiguity noted in packet:
 *   - `usc-26-2025::sec::s55::d-4-A`(ii)(IV) reflects a post-2025 amendment substituting
 *     a 50% exemption phaseout rate (and $1,000,000 MFJ threshold indexed after 2026).
 *   - Official 2025 Form 6251 (`irs-6251-inst-2025::sec::exemption-worksheet::b01`)
 *     uses the 25% phaseout rate and $626,350 / $1,252,700 thresholds for Tax Year 2025.
 *   `Policy.phaseoutRatePct` lets callers select 25 (default TY 2025) or 50.
 *
 * All dollar amounts are exact unbounded integers (`Dollars = int`).
 */

include "../shared/TaxCore.dfy"

module IRC_055_AMT {
  import opened TaxCore

  // ---------------------------------------------------------------------------
  // Typed inputs, policy toggle, and return snapshot
  // ---------------------------------------------------------------------------

  datatype Facts = Facts(
    status: FilingStatus,
    amti: Dollars,                 // Line 4 before MFS addback
    amtForeignTaxCredit: Dollars,  // Line 8 (AMT foreign tax credit)
    regularTax: Dollars            // Line 10 (§ 55(c) regular tax)
  )

  datatype Policy = Policy(
    phaseoutRatePct: int,          // 25 for TY 2025 Form 6251; 50 for § 55(d)(4)(A)(ii)(IV)
    applyMfsAddback: bool          // § 55(d)(2) final sentence / Form 6251 Line 4 addback
  )

  // Effective-date lag: federal.db already prints OBBBA's post-2025 50% phaseout,
  // while TY 2025 effective law & Form 6251 use 25%.
  const ACTIVE_AMT_PHASEOUT_RULE: RuleChoice<int> := RuleChoice(
    id             := "55-EFFDATE-2025",
    chosen         := 25,
    rejected       := 50,
    chosenSource   := "irs-6251-inst-2025::sec::exemption-worksheet::b01",
    rejectedSource := "usc-26-2025::sec::s55::d-4-A",
    reason         := "Pub. L. 119-21 50% AMT exemption phaseout is effective for tax years beginning after Dec 31, 2025; TY 2025 remains 25%."
  )

  function DefaultPolicy2025(): Policy {
    Policy(phaseoutRatePct := ACTIVE_AMT_PHASEOUT_RULE.chosen, applyMfsAddback := true)
  }

  function ConflictRecord(): RuleConflictRecord {
    RuleConflictRecord(
      id             := ACTIVE_AMT_PHASEOUT_RULE.id,
      moduleName     := "IRC_055_AMT",
      kind           := "effective_date",
      chosenLabel    := "25% (TY 2025)",
      rejectedLabel  := "50% (TY 2026+)",
      chosenSource   := ACTIVE_AMT_PHASEOUT_RULE.chosenSource,
      rejectedSource := ACTIVE_AMT_PHASEOUT_RULE.rejectedSource,
      whenScope      := "taxYear == 2025 && amti > phaseoutThreshold",
      reason         := ACTIVE_AMT_PHASEOUT_RULE.reason
    )
  }

  datatype ReturnSnapshot = ReturnSnapshot(
    effectiveAmti: Dollars,        // Line 4 (after MFS addback if applicable)
    baseExemption: Dollars,        // Exemption before phaseout
    phaseoutReduction: Dollars,    // Worksheet line 5
    reducedExemption: Dollars,     // Line 5 (floored at 0)
    taxableExcess: Dollars,        // Line 6
    tmtBeforeFtc: Dollars,         // Line 7 (ordinary 26%/28% schedule)
    tmt: Dollars,                  // Line 9 (tentative minimum tax)
    amt: Dollars                   // Line 11 (alternative minimum tax)
  )

  // ---------------------------------------------------------------------------
  // Tax Year 2025 Statutory Constants
  // ---------------------------------------------------------------------------

  // `usc-26-2025::sec::s55::d-1`, `d-4`, `irs-6251-face-2025::sec::face-part-ii::b01`,
  // `irs-6251-inst-2025::sec::what-s-new::b01`
  const EXEMPTION_SINGLE_HOH_2025: Dollars := 88_100
  const EXEMPTION_MFJ_QSS_2025: Dollars    := 137_000
  const EXEMPTION_MFS_2025: Dollars        := 68_500

  // `usc-26-2025::sec::s55::d-2`, `d-4`, `irs-6251-inst-2025::sec::exemption-worksheet::b01`
  const PHASEOUT_SINGLE_HOH_MFS_2025: Dollars := 626_350
  const PHASEOUT_MFJ_QSS_2025: Dollars        := 1_252_700

  // `irs-6251-inst-2025::sec::line-4-alternative-minimum-taxable-income::b01`
  // Note: $900,350 = $626,350 + 4 * $68,500 (where MFS exemption hits zero at 25%).
  const MFS_ADDBACK_THRESHOLD_2025: Dollars := 900_350

  // `usc-26-2025::sec::s55::b-1-A`, `b-1-C`, `irs-6251-face-2025::sec::face-part-ii::b01`,
  // `irs-6251-inst-2025::sec::what-s-new::b01`
  const BRACKET_BREAKPOINT_STD_2025: Dollars := 239_100
  const BRACKET_BREAKPOINT_MFS_2025: Dollars := 119_550
  const BRACKET_SUBTRACT_STD_2025: Dollars   := 4_782   // (28% - 26%) * $239,100
  const BRACKET_SUBTRACT_MFS_2025: Dollars   := 2_391   // (28% - 26%) * $119,550

  // ---------------------------------------------------------------------------
  // Clause-Atomic Statutory Rules
  // ---------------------------------------------------------------------------

  // `usc-26-2025::sec::s55::d-2` (final sentence),
  // `irs-6251-inst-2025::sec::line-4-alternative-minimum-taxable-income::b01`
  function Clause_55_d2_MfsZeroExemptionThreshold(p: Policy): Dollars
    requires p.phaseoutRatePct == 25 || p.phaseoutRatePct == 50
  {
    if p.phaseoutRatePct == 25 then
      MFS_ADDBACK_THRESHOLD_2025
    else
      PHASEOUT_SINGLE_HOH_MFS_2025 + CeilDiv(EXEMPTION_MFS_2025 * 100, p.phaseoutRatePct)
  }

  // `usc-26-2025::sec::s55::d-2` (final sentence),
  // `irs-6251-inst-2025::sec::line-4-alternative-minimum-taxable-income::b01`
  function Clause_55_d2_MfsAddback(status: FilingStatus, amti: Dollars, p: Policy): Dollars
    requires p.phaseoutRatePct == 25 || p.phaseoutRatePct == 50
  {
    if status == MFS && p.applyMfsAddback then
      var threshold := Clause_55_d2_MfsZeroExemptionThreshold(p);
      var excess := Pos(amti - threshold);
      Min(RoundRatio(p.phaseoutRatePct * excess, 100), EXEMPTION_MFS_2025)
    else
      0
  }

  // `usc-26-2025::sec::s55::b-1-D`, `usc-26-2025::sec::s55::d-2`
  function Clause_55_b1D_EffectiveAmti(f: Facts, p: Policy): Dollars
    requires p.phaseoutRatePct == 25 || p.phaseoutRatePct == 50
  {
    f.amti + Clause_55_d2_MfsAddback(f.status, f.amti, p)
  }

  // `usc-26-2025::sec::s55::d-1`, `usc-26-2025::sec::s55::d-4-A`,
  // `irs-6251-face-2025::sec::face-part-ii::b01`
  function Clause_55_d1_BaseExemption(status: FilingStatus): Dollars {
    match status
      case Single => EXEMPTION_SINGLE_HOH_2025
      case HOH    => EXEMPTION_SINGLE_HOH_2025
      case MFJ    => EXEMPTION_MFJ_QSS_2025
      case QSS    => EXEMPTION_MFJ_QSS_2025
      case MFS    => EXEMPTION_MFS_2025
  }

  // `usc-26-2025::sec::s55::d-2`, `usc-26-2025::sec::s55::d-4-A`,
  // `irs-6251-inst-2025::sec::exemption-worksheet::b01`
  function Clause_55_d2_PhaseoutThreshold(status: FilingStatus): Dollars {
    match status
      case Single => PHASEOUT_SINGLE_HOH_MFS_2025
      case HOH    => PHASEOUT_SINGLE_HOH_MFS_2025
      case MFS    => PHASEOUT_SINGLE_HOH_MFS_2025
      case MFJ    => PHASEOUT_MFJ_QSS_2025
      case QSS    => PHASEOUT_MFJ_QSS_2025
  }

  // `usc-26-2025::sec::s55::d-2`, `usc-26-2025::sec::s55::d-4-A`,
  // `irs-6251-inst-2025::sec::exemption-worksheet::b01`
  function Clause_55_d2_PhaseoutReduction(status: FilingStatus, effectiveAmti: Dollars, p: Policy): Dollars
    requires p.phaseoutRatePct == 25 || p.phaseoutRatePct == 50
  {
    var excess := Pos(effectiveAmti - Clause_55_d2_PhaseoutThreshold(status));
    RoundRatio(p.phaseoutRatePct * excess, 100)
  }

  // `usc-26-2025::sec::s55::d-2` ("reduced (but not below zero)")
  function Clause_55_d2_ReducedExemption(baseExemption: Dollars, phaseoutReduction: Dollars): Dollars {
    Pos(baseExemption - Pos(phaseoutReduction))
  }

  // `usc-26-2025::sec::s55::b-1-B`, `irs-6251-face-2025::sec::face-part-ii::b01` (Line 6)
  function Clause_55_b1B_TaxableExcess(effectiveAmti: Dollars, reducedExemption: Dollars): Dollars {
    Pos(effectiveAmti - reducedExemption)
  }

  // `usc-26-2025::sec::s55::b-1-A`, `usc-26-2025::sec::s55::b-1-C`,
  // `irs-6251-face-2025::sec::face-part-ii::b01` (Line 7)
  function Clause_55_b1A_BracketBreakpoint(status: FilingStatus): Dollars {
    if status == MFS then BRACKET_BREAKPOINT_MFS_2025 else BRACKET_BREAKPOINT_STD_2025
  }

  // `irs-6251-face-2025::sec::face-part-ii::b01` (Line 7 subtraction shortcut)
  function Clause_55_b1A_BracketSubtraction(status: FilingStatus): Dollars {
    if status == MFS then BRACKET_SUBTRACT_MFS_2025 else BRACKET_SUBTRACT_STD_2025
  }

  // `usc-26-2025::sec::s55::b-1-A`, `usc-26-2025::sec::s55::b-1-C`,
  // `irs-6251-face-2025::sec::face-part-ii::b01` (Line 7)
  function Clause_55_b1A_TmtBeforeFtc(status: FilingStatus, taxableExcess: Dollars): Dollars {
    var bp := Clause_55_b1A_BracketBreakpoint(status);
    var excess := Pos(taxableExcess);
    if excess <= bp then
      RoundRatio(26 * excess, 100)
    else
      RoundRatio(28 * excess, 100) - Clause_55_b1A_BracketSubtraction(status)
  }

  // `usc-26-2025::sec::s55::b-1-A` (final sentence: reduced by AMT foreign tax credit)
  function Clause_55_b1A_TentativeMinimumTax(tmtBeforeFtc: Dollars, amtFtc: Dollars): Dollars {
    Pos(tmtBeforeFtc - Pos(amtFtc))
  }

  // `usc-26-2025::sec::s55::a` (excess, if any, of TMT over regular tax)
  function Clause_55_a_Amt(tmt: Dollars, regularTax: Dollars): Dollars {
    Pos(tmt - regularTax)
  }

  // ---------------------------------------------------------------------------
  // Canonical Statutory Calculation
  // ---------------------------------------------------------------------------

  function Compute_IRC_055(f: Facts, p: Policy): ReturnSnapshot
    requires p.phaseoutRatePct == 25 || p.phaseoutRatePct == 50
  {
    var effAmti := Clause_55_b1D_EffectiveAmti(f, p);
    var baseEx  := Clause_55_d1_BaseExemption(f.status);
    var red     := Clause_55_d2_PhaseoutReduction(f.status, effAmti, p);
    var redEx   := Clause_55_d2_ReducedExemption(baseEx, red);
    var txEx    := Clause_55_b1B_TaxableExcess(effAmti, redEx);
    var tmtPre  := Clause_55_b1A_TmtBeforeFtc(f.status, txEx);
    var tmt     := Clause_55_b1A_TentativeMinimumTax(tmtPre, f.amtForeignTaxCredit);
    var amt     := Clause_55_a_Amt(tmt, f.regularTax);
    ReturnSnapshot(
      effectiveAmti := effAmti,
      baseExemption := baseEx,
      phaseoutReduction := red,
      reducedExemption := redEx,
      taxableExcess := txEx,
      tmtBeforeFtc := tmtPre,
      tmt := tmt,
      amt := amt
    )
  }

  // ---------------------------------------------------------------------------
  // Declarative Compliance Predicate
  // ---------------------------------------------------------------------------

  predicate ReturnObeys_IRC_055(f: Facts, p: Policy, r: ReturnSnapshot)
    requires p.phaseoutRatePct == 25 || p.phaseoutRatePct == 50
  {
    var expected := Compute_IRC_055(f, p);
    && r.effectiveAmti == expected.effectiveAmti
    && r.baseExemption == expected.baseExemption
    && r.phaseoutReduction == expected.phaseoutReduction
    && r.reducedExemption == expected.reducedExemption
    && r.taxableExcess == expected.taxableExcess
    && r.tmtBeforeFtc == expected.tmtBeforeFtc
    && r.tmt == expected.tmt
    && r.amt == expected.amt
  }

  // ---------------------------------------------------------------------------
  // Runtime Checker with Proven Soundness
  // ---------------------------------------------------------------------------

  function Check_IRC_055(f: Facts, p: Policy, r: ReturnSnapshot): seq<ClauseViolation>
    requires p.phaseoutRatePct == 25 || p.phaseoutRatePct == 50
    ensures |Check_IRC_055(f, p, r)| == 0 ==> ReturnObeys_IRC_055(f, p, r)
  {
    var e := Compute_IRC_055(f, p);
    (if r.effectiveAmti != e.effectiveAmti then
      [ClauseViolation("IRC 55", "55(b)(1)(D)/55(d)(2)", "Effective AMTI mismatch", e.effectiveAmti, r.effectiveAmti)]
    else []) +
    (if r.baseExemption != e.baseExemption then
      [ClauseViolation("IRC 55", "55(d)(1)", "Base AMT exemption mismatch", e.baseExemption, r.baseExemption)]
    else []) +
    (if r.phaseoutReduction != e.phaseoutReduction then
      [ClauseViolation("IRC 55", "55(d)(2)", "Exemption phaseout reduction mismatch", e.phaseoutReduction, r.phaseoutReduction)]
    else []) +
    (if r.reducedExemption != e.reducedExemption then
      [ClauseViolation("IRC 55", "55(d)(2)", "Reduced exemption mismatch", e.reducedExemption, r.reducedExemption)]
    else []) +
    (if r.taxableExcess != e.taxableExcess then
      [ClauseViolation("IRC 55", "55(b)(1)(B)", "Taxable excess mismatch", e.taxableExcess, r.taxableExcess)]
    else []) +
    (if r.tmtBeforeFtc != e.tmtBeforeFtc then
      [ClauseViolation("IRC 55", "55(b)(1)(A)", "TMT before AMT FTC mismatch", e.tmtBeforeFtc, r.tmtBeforeFtc)]
    else []) +
    (if r.tmt != e.tmt then
      [ClauseViolation("IRC 55", "55(b)(1)(A)", "Tentative minimum tax mismatch", e.tmt, r.tmt)]
    else []) +
    (if r.amt != e.amt then
      [ClauseViolation("IRC 55", "55(a)", "Alternative minimum tax mismatch", e.amt, r.amt)]
    else [])
  }

  // ---------------------------------------------------------------------------
  // Machine-Checked Z3 Theorems
  // ---------------------------------------------------------------------------

  // Theorem 1: Reduced exemption is always bounded in [0, baseExemption].
  lemma Lemma_ReducedExemptionInBounds(f: Facts, p: Policy, r: ReturnSnapshot)
    requires p.phaseoutRatePct == 25 || p.phaseoutRatePct == 50
    requires ReturnObeys_IRC_055(f, p, r)
    ensures 0 <= r.reducedExemption <= r.baseExemption
  {
    var effAmti := Clause_55_b1D_EffectiveAmti(f, p);
    var excess := Pos(effAmti - Clause_55_d2_PhaseoutThreshold(f.status));
    RoundRatioNonNeg(p.phaseoutRatePct * excess, 100);
  }

  // Theorem 2: AMT is always non-negative.
  lemma Lemma_AmtNonNeg(f: Facts, p: Policy, r: ReturnSnapshot)
    requires p.phaseoutRatePct == 25 || p.phaseoutRatePct == 50
    requires ReturnObeys_IRC_055(f, p, r)
    ensures r.amt >= 0
  {}

  // Theorem 3: When TMT does not exceed regular tax, AMT is identically zero.
  lemma Lemma_AmtZeroWhenTmtLeRegular(f: Facts, p: Policy, r: ReturnSnapshot)
    requires p.phaseoutRatePct == 25 || p.phaseoutRatePct == 50
    requires ReturnObeys_IRC_055(f, p, r)
    requires r.tmt <= f.regularTax
    ensures r.amt == 0
  {}

  // Theorem 4: Uniqueness (no loophole — at most one compliant return exists).
  lemma Lemma_IRC_055_Unique(f: Facts, p: Policy, r1: ReturnSnapshot, r2: ReturnSnapshot)
    requires p.phaseoutRatePct == 25 || p.phaseoutRatePct == 50
    requires ReturnObeys_IRC_055(f, p, r1)
    requires ReturnObeys_IRC_055(f, p, r2)
    ensures r1 == r2
  {}

  // Theorem 5: Continuity at the 26%/28% TMT bracket breakpoint (no rate cliff).
  lemma Lemma_TmtBracketContinuous(status: FilingStatus)
    ensures
      var bp := Clause_55_b1A_BracketBreakpoint(status);
      RoundRatio(26 * bp, 100) == RoundRatio(28 * bp, 100) - Clause_55_b1A_BracketSubtraction(status)
  {}
}
