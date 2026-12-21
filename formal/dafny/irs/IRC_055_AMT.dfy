/*
 * Clause-Atomic Statute-Up Return Checker for IRC § 55 (Form 6251)
 * Alternative Minimum Tax — Tax Year 2025 (including Part III § 55(b)(3)
 * preferential capital-gain AMT rates).
 *
 * Blindly authored strictly from `packets/IRC_055_AMT.md`, `federal.db`
 * (`usc-26-2025::sec::s55::*`), `corpus.db` (2025 Form 6251 Parts II–III),
 * and `shared/TaxCore.dfy`.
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
include "IrsSourceIds.dfy"

module IRC_055_AMT {
  import opened TaxCore
  import IrsSourceIds

  // ---------------------------------------------------------------------------
  // Typed inputs, policy toggle, and return snapshot
  // ---------------------------------------------------------------------------

  datatype Facts = Facts(
    status: FilingStatus,
    // § 55(b)(1)(D) / Form 6251 Part I (Lines 1a–3) -> AMTI before MFS addback
    form1040Line11b: Dollars,                  // Form 1040/1040-SR/1040-NR line 11b (AGI)
    form1040Line14: Dollars,                   // Form 1040/1040-SR/1040-NR line 14 (total deductions)
    schedule1ALine37: Dollars,                 // Schedule 1-A line 37 (enhanced senior deduction)
    line2aTaxesOrStdDed: Dollars,              // Line 2a: Sch A line 7 (excl. GST) or 1040 line 12e std ded
    line2bTaxRefund: Dollars,                  // Line 2b: Sch 1 line 1/8z tax refund (magnitude; subtracted)
    line2cInvestmentInterest: Dollars,         // Line 2c: Investment interest expense difference (signed)
    line2dDepletion: Dollars,                  // Line 2d: Depletion difference (signed)
    line2eNolDeduction: Dollars,               // Line 2e: Regular NOL deduction from Sch 1 line 8a (addback)
    line2fAltTaxNol: Dollars,                  // Line 2f: Alternative tax NOL deduction (magnitude; subtracted)
    line2gPrivateActivityBondInterest: Dollars,// Line 2g: Specified private activity bond interest (§ 57(a)(5))
    line2hSec1202Exclusion: Dollars,           // Line 2h: QSBS § 1202 exclusion preference (§ 57(a)(7))
    line2iIsoSpread: Dollars,                  // Line 2i: Exercise of ISOs (§ 56(b)(3))
    line2jEstatesAndTrusts: Dollars,           // Line 2j: Estates and trusts (Sch K-1 Form 1041 box 12 code A)
    line2kDispositionOfProperty: Dollars,      // Line 2k: Disposition of property AMT vs regular gain/loss
    line2lPost1986Depreciation: Dollars,       // Line 2l: Post-1986 depreciation difference (§ 56(a)(1))
    line2mTo2tOtherAdjustments: Dollars,       // Lines 2m–2t: Passive, loss limits, circulation, LTC, mining, R&E, pre-87 inst., IDC
    line3OtherAdjustments: Dollars,            // Line 3: Other adjustments, including income-based related adjustments
    hasRemicResidualInterest: bool,            // True if taxpayer held a REMIC residual interest in 2025
    remicExcessInclusionFloor: Dollars,        // Schedule E line 38 col (c) REMIC floor when hasRemicResidualInterest
    amtForeignTaxCredit: Dollars,              // Line 8 (AMT foreign tax credit)
    regularTax: Dollars,                       // Line 10 (§ 55(c) regular tax)
    // § 55(b)(3) / Form 6251 Part III (Tax Computation Using Maximum Capital Gains Rates)
    usesPartIII: bool,                         // True when Part III preferential capital-gain rates apply
    partIII_AdjNetCapGain: Dollars,            // Line 13: QDCG Wksht line 4 or Sch D Wksht line 13 (AMT)
    partIII_Unrecap1250Gain: Dollars,          // Line 14: Schedule D line 19 unrecaptured § 1250 gain (AMT)
    partIII_NetCapGainCap: Dollars,            // Line 15 cap: Sch D Wksht line 10 (or Line 13 if no Sch D Wksht)
    partIII_RegOrdIncomeLine20: Dollars,       // Line 20: QDCG line 5 or Sch D Wksht line 14 (or 1040 line 15)
    partIII_RegOrdIncomeLine27: Dollars        // Line 27: QDCG line 5 or Sch D Wksht line 21 (or 1040 line 15)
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
    chosenSource   := IrsSourceIds.CORPUS_irs_6251_inst_2025__exemption_worksheet__b01,
    rejectedSource := IrsSourceIds.USC_s55__d_4_A,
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
    line1a: Dollars,               // Line 1a (Form 1040 line 14 - Schedule 1-A line 37)
    line1b: Dollars,               // Line 1b (Form 1040 line 11b - line 1a; stays negative if < 0)
    effectiveAmti: Dollars,        // Line 4 (after MFS addback and REMIC floor if applicable)
    baseExemption: Dollars,        // Exemption before phaseout
    phaseoutReduction: Dollars,    // Worksheet line 5
    reducedExemption: Dollars,     // Line 5 (floored at 0)
    taxableExcess: Dollars,        // Line 6
    tmtBeforeFtc: Dollars,         // Line 7 (ordinary 26%/28% schedule OR Part III Line 40)
    tmt: Dollars,                  // Line 9 (tentative minimum tax)
    amt: Dollars                   // Line 11 (alternative minimum tax)
  )

  // ---------------------------------------------------------------------------
  // Tax Year 2025 Statutory Constants
  // ---------------------------------------------------------------------------

  // IrsSourceIds.USC_s55__d_1, USC_s55__d_4_A, CORPUS_irs_6251_face_2025__face_part_ii__b01
  const EXEMPTION_SINGLE_HOH_2025: Dollars := 88_100
  const EXEMPTION_MFJ_QSS_2025: Dollars    := 137_000
  const EXEMPTION_MFS_2025: Dollars        := 68_500

  // IrsSourceIds.USC_s55__d_2, USC_s55__d_4_A, CORPUS_irs_6251_inst_2025__exemption_worksheet__b01
  const PHASEOUT_SINGLE_HOH_MFS_2025: Dollars := 626_350
  const PHASEOUT_MFJ_QSS_2025: Dollars        := 1_252_700

  // IrsSourceIds.CORPUS_irs_6251_inst_2025__line_4_alternative_minimum_taxable_income__b01
  // Note: $900,350 = $626,350 + 4 * $68,500 (where MFS exemption hits zero at 25%).
  const MFS_ADDBACK_THRESHOLD_2025: Dollars := 900_350

  // IrsSourceIds.USC_s55__b_1_A, USC_s55__b_1_C, CORPUS_irs_6251_face_2025__face_part_ii__b01
  const BRACKET_BREAKPOINT_STD_2025: Dollars := 239_100
  const BRACKET_BREAKPOINT_MFS_2025: Dollars := 119_550
  const BRACKET_SUBTRACT_STD_2025: Dollars   := 4_782   // (28% - 26%) * $239,100
  const BRACKET_SUBTRACT_MFS_2025: Dollars   := 2_391   // (28% - 26%) * $119,550

  // 2025 Form 6251 Part III capital gains rate thresholds (cross-referencing § 1(h) / § 1(j)(5))
  const CAPGAIN_0PCT_SINGLE_MFS_2025: Dollars := 48_350
  const CAPGAIN_0PCT_HOH_2025: Dollars        := 64_750
  const CAPGAIN_0PCT_MFJ_QSS_2025: Dollars    := 96_700

  const CAPGAIN_15PCT_SINGLE_2025: Dollars    := 533_400
  const CAPGAIN_15PCT_MFS_2025: Dollars       := 300_000
  const CAPGAIN_15PCT_HOH_2025: Dollars       := 566_700
  const CAPGAIN_15PCT_MFJ_QSS_2025: Dollars   := 600_050

  // ---------------------------------------------------------------------------
  // Clause-Atomic Statutory Rules
  // ---------------------------------------------------------------------------

  // IrsSourceIds.USC_s55__d_2, CORPUS_irs_6251_inst_2025__line_4_alternative_minimum_taxable_income__b01
  function Clause_55_d2_MfsZeroExemptionThreshold(p: Policy): Dollars
    requires p.phaseoutRatePct == 25 || p.phaseoutRatePct == 50
  {
    if p.phaseoutRatePct == 25 then
      MFS_ADDBACK_THRESHOLD_2025
    else
      PHASEOUT_SINGLE_HOH_MFS_2025 + CeilDiv(EXEMPTION_MFS_2025 * 100, p.phaseoutRatePct)
  }

  // IrsSourceIds.USC_s55__d_2, CORPUS_irs_6251_inst_2025__line_4_alternative_minimum_taxable_income__b01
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

  // IrsSourceIds.CORPUS_irs_6251_face_2025__face_part_i__b01, CORPUS_irs_6251_inst_2025__line_1a__b01
  // Form 6251 Line 1a: Form 1040 line 14 minus Schedule 1-A line 37 (enhanced senior deduction).
  function Clause_55_b1D_Line1a_DeductionsLessSch1A(f: Facts): Dollars {
    f.form1040Line14 - f.schedule1ALine37
  }

  // IrsSourceIds.USC_s55__b_1_D, CORPUS_irs_6251_face_2025__face_part_i__b01, CORPUS_irs_6251_inst_2025__line_1b__b01
  // Form 6251 Line 1b: Form 1040 line 11b minus Line 1a (stays negative if < 0).
  function Clause_55_b1D_Line1b_TaxableIncomeStart(f: Facts): Dollars {
    f.form1040Line11b - Clause_55_b1D_Line1a_DeductionsLessSch1A(f)
  }

  // IrsSourceIds.USC_s55__b_1_D, CORPUS_irs_6251_face_2025__face_part_i__b01,
  // CORPUS_irs_6251_face_2025__face_part_i__b02
  // Form 6251 Part I: Combine lines 1b through 3 (lines 2b and 2f are subtractions).
  function Clause_55_b1D_AmtiBeforeAddback(f: Facts): Dollars {
    Clause_55_b1D_Line1b_TaxableIncomeStart(f)
    + f.line2aTaxesOrStdDed
    - Pos(f.line2bTaxRefund)
    + f.line2cInvestmentInterest
    + f.line2dDepletion
    + Pos(f.line2eNolDeduction)
    - Pos(f.line2fAltTaxNol)
    + f.line2gPrivateActivityBondInterest
    + Pos(f.line2hSec1202Exclusion)
    + f.line2iIsoSpread
    + f.line2jEstatesAndTrusts
    + f.line2kDispositionOfProperty
    + f.line2lPost1986Depreciation
    + f.line2mTo2tOtherAdjustments
    + f.line3OtherAdjustments
  }

  // IrsSourceIds.USC_s55__b_1_D, USC_s55__d_2,
  // CORPUS_irs_6251_inst_2025__line_4_alternative_minimum_taxable_income__b01,
  // CORPUS_irs_6251_inst_2025__special_rule_for_holders_of_a_residual_interest_in_a__b01
  function Clause_55_b1D_EffectiveAmti(f: Facts, p: Policy): Dollars
    requires p.phaseoutRatePct == 25 || p.phaseoutRatePct == 50
  {
    var preAddback := Clause_55_b1D_AmtiBeforeAddback(f);
    var afterMfs := preAddback + Clause_55_d2_MfsAddback(f.status, preAddback, p);
    if f.hasRemicResidualInterest then
      Max(afterMfs, f.remicExcessInclusionFloor)
    else
      afterMfs
  }

  // IrsSourceIds.USC_s55__d, USC_s55__d_1, USC_s55__d_4_A, CORPUS_irs_6251_face_2025__face_part_ii__b01
  function Clause_55_d1_BaseExemption(status: FilingStatus): Dollars {
    match status
      case Single => EXEMPTION_SINGLE_HOH_2025
      case HOH    => EXEMPTION_SINGLE_HOH_2025
      case MFJ    => EXEMPTION_MFJ_QSS_2025
      case QSS    => EXEMPTION_MFJ_QSS_2025
      case MFS    => EXEMPTION_MFS_2025
  }

  // IrsSourceIds.USC_s55__d_2, USC_s55__d_4_A, CORPUS_irs_6251_inst_2025__exemption_worksheet__b01
  function Clause_55_d2_PhaseoutThreshold(status: FilingStatus): Dollars {
    match status
      case Single => PHASEOUT_SINGLE_HOH_MFS_2025
      case HOH    => PHASEOUT_SINGLE_HOH_MFS_2025
      case MFS    => PHASEOUT_SINGLE_HOH_MFS_2025
      case MFJ    => PHASEOUT_MFJ_QSS_2025
      case QSS    => PHASEOUT_MFJ_QSS_2025
  }

  // IrsSourceIds.USC_s55__d_2, USC_s55__d_4_A, CORPUS_irs_6251_inst_2025__exemption_worksheet__b01
  function Clause_55_d2_PhaseoutReduction(status: FilingStatus, effectiveAmti: Dollars, p: Policy): Dollars
    requires p.phaseoutRatePct == 25 || p.phaseoutRatePct == 50
  {
    var excess := Pos(effectiveAmti - Clause_55_d2_PhaseoutThreshold(status));
    RoundRatio(p.phaseoutRatePct * excess, 100)
  }

  // IrsSourceIds.USC_s55__d_2 ("reduced (but not below zero)")
  function Clause_55_d2_ReducedExemption(baseExemption: Dollars, phaseoutReduction: Dollars): Dollars {
    Pos(baseExemption - Pos(phaseoutReduction))
  }

  // IrsSourceIds.USC_s55__b_1_B, CORPUS_irs_6251_face_2025__face_part_ii__b01 (Line 6)
  function Clause_55_b1B_TaxableExcess(effectiveAmti: Dollars, reducedExemption: Dollars): Dollars {
    Pos(effectiveAmti - reducedExemption)
  }

  // IrsSourceIds.USC_s55__b_1_A, USC_s55__b_1_C, CORPUS_irs_6251_face_2025__face_part_ii__b01 (Line 7)
  function Clause_55_b1A_BracketBreakpoint(status: FilingStatus): Dollars {
    if status == MFS then BRACKET_BREAKPOINT_MFS_2025 else BRACKET_BREAKPOINT_STD_2025
  }

  // IrsSourceIds.CORPUS_irs_6251_face_2025__face_part_ii__b01 (Line 7 subtraction shortcut)
  function Clause_55_b1A_BracketSubtraction(status: FilingStatus): Dollars {
    if status == MFS then BRACKET_SUBTRACT_MFS_2025 else BRACKET_SUBTRACT_STD_2025
  }

  // IrsSourceIds.USC_s55__b, USC_s55__b_1, USC_s55__b_1_A, USC_s55__b_1_C
  // Ordinary 26%/28% AMT schedule (Form 6251 Line 7 / Line 18 / Line 39).
  function Clause_55_b1A_OrdinaryTmt(status: FilingStatus, taxableExcess: Dollars): Dollars
    ensures Clause_55_b1A_OrdinaryTmt(status, taxableExcess) >= 0
  {
    var bp := Clause_55_b1A_BracketBreakpoint(status);
    var excess := Pos(taxableExcess);
    if excess <= bp then
      RoundRatio(26 * excess, 100)
    else
      RoundRatio(28 * excess, 100) - Clause_55_b1A_BracketSubtraction(status)
  }

  // IrsSourceIds.USC_s55__b_3_B, USC_s55__b_3_cont (Form 6251 Line 19)
  function Clause_55_b3_Threshold0Pct(status: FilingStatus): Dollars {
    match status
      case Single => CAPGAIN_0PCT_SINGLE_MFS_2025
      case MFS    => CAPGAIN_0PCT_SINGLE_MFS_2025
      case HOH    => CAPGAIN_0PCT_HOH_2025
      case MFJ    => CAPGAIN_0PCT_MFJ_QSS_2025
      case QSS    => CAPGAIN_0PCT_MFJ_QSS_2025
  }

  // IrsSourceIds.USC_s55__b_3_C, USC_s55__b_3_cont (Form 6251 Line 25)
  function Clause_55_b3_Threshold15Pct(status: FilingStatus): Dollars {
    match status
      case Single => CAPGAIN_15PCT_SINGLE_2025
      case MFS    => CAPGAIN_15PCT_MFS_2025
      case HOH    => CAPGAIN_15PCT_HOH_2025
      case MFJ    => CAPGAIN_15PCT_MFJ_QSS_2025
      case QSS    => CAPGAIN_15PCT_MFJ_QSS_2025
  }

  // IrsSourceIds.USC_s55__b_3, USC_s55__b_3_A, USC_s55__b_3_B, USC_s55__b_3_C,
  // USC_s55__b_3_D, USC_s55__b_3_E, USC_s55__b_3_cont
  // Form 6251 Part III (Lines 12–40): Maximum capital gains rates under AMT
  // (0% / 15% / 20% adjusted net capital gain + 25% unrecaptured § 1250 gain,
  // capped by ordinary 26%/28% TMT on total taxable excess).
  function Clause_55_b3_PartIIITmt(f: Facts, taxableExcess: Dollars): Dollars
    ensures 0 <= Clause_55_b3_PartIIITmt(f, taxableExcess)
              <= Clause_55_b1A_OrdinaryTmt(f.status, taxableExcess)
  {
    var line12 := Pos(taxableExcess);
    var line13 := Pos(f.partIII_AdjNetCapGain);
    var line14 := Pos(f.partIII_Unrecap1250Gain);
    var line15 := Min(line13 + line14, Pos(f.partIII_NetCapGainCap));
    var line16 := Min(line12, line15);
    var line17 := Pos(line12 - line16);
    var line18 := Clause_55_b1A_OrdinaryTmt(f.status, line17);
    var line19 := Clause_55_b3_Threshold0Pct(f.status);
    var line20 := Pos(f.partIII_RegOrdIncomeLine20);
    var line21 := Pos(line19 - line20);
    var line22 := Min(line12, line13);
    var line23 := Min(line21, line22);
    var line24 := line22 - line23;
    var line25 := Clause_55_b3_Threshold15Pct(f.status);
    var line26 := line21;
    var line27 := Pos(f.partIII_RegOrdIncomeLine27);
    var line28 := line26 + line27;
    var line29 := Pos(line25 - line28);
    var line30 := Min(line24, line29);
    var line31 := RoundRatio(15 * line30, 100);
    var line32 := line23 + line30;
    var line33 := Pos(line22 - line32);
    var line34 := RoundRatio(20 * line33, 100);
    var line35 := line17 + line32 + line33;
    var line36 := if line14 == 0 then 0 else Pos(line12 - line35);
    var line37 := RoundRatio(25 * line36, 100);
    var line38 := line18 + line31 + line34 + line37;
    var line39 := Clause_55_b1A_OrdinaryTmt(f.status, line12);
    Min(line38, line39)
  }

  // IrsSourceIds.USC_s55__b_1_A, USC_s55__b_3, CORPUS_irs_6251_face_2025__face_part_ii__b01 (Line 7)
  function Clause_55_b1A_TmtBeforeFtc(f: Facts, taxableExcess: Dollars): Dollars {
    if f.usesPartIII then
      Clause_55_b3_PartIIITmt(f, taxableExcess)
    else
      Clause_55_b1A_OrdinaryTmt(f.status, taxableExcess)
  }

  // IrsSourceIds.USC_s55__b_1_A (final sentence: reduced by AMT foreign tax credit)
  function Clause_55_b1A_TentativeMinimumTax(tmtBeforeFtc: Dollars, amtFtc: Dollars): Dollars {
    Pos(tmtBeforeFtc - Pos(amtFtc))
  }

  // IrsSourceIds.USC_s55__a, USC_s55__c (excess, if any, of TMT over regular tax)
  function Clause_55_a_Amt(tmt: Dollars, regularTax: Dollars): Dollars {
    Pos(tmt - regularTax)
  }

  // ---------------------------------------------------------------------------
  // Canonical Statutory Calculation
  // ---------------------------------------------------------------------------

  function Compute_IRC_055(f: Facts, p: Policy): ReturnSnapshot
    requires p.phaseoutRatePct == 25 || p.phaseoutRatePct == 50
  {
    var l1a     := Clause_55_b1D_Line1a_DeductionsLessSch1A(f);
    var l1b     := Clause_55_b1D_Line1b_TaxableIncomeStart(f);
    var effAmti := Clause_55_b1D_EffectiveAmti(f, p);
    var baseEx  := Clause_55_d1_BaseExemption(f.status);
    var red     := Clause_55_d2_PhaseoutReduction(f.status, effAmti, p);
    var redEx   := Clause_55_d2_ReducedExemption(baseEx, red);
    var txEx    := Clause_55_b1B_TaxableExcess(effAmti, redEx);
    var tmtPre  := Clause_55_b1A_TmtBeforeFtc(f, txEx);
    var tmt     := Clause_55_b1A_TentativeMinimumTax(tmtPre, f.amtForeignTaxCredit);
    var amt     := Clause_55_a_Amt(tmt, f.regularTax);
    ReturnSnapshot(
      line1a := l1a,
      line1b := l1b,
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
    && r.line1a == expected.line1a
    && r.line1b == expected.line1b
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
    ensures ReturnObeys_IRC_055(f, p, r) ==> |Check_IRC_055(f, p, r)| == 0
  {
    var e := Compute_IRC_055(f, p);
    (if r.line1a != e.line1a then
      [ClauseViolation("IRC 55", "6251-L1a", "Form 6251 line 1a mismatch", e.line1a, r.line1a)]
    else []) +
    (if r.line1b != e.line1b then
      [ClauseViolation("IRC 55", "6251-L1b", "Form 6251 line 1b mismatch", e.line1b, r.line1b)]
    else []) +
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
      [ClauseViolation("IRC 55", "55(b)(1)(A)/(b)(3)", "TMT before AMT FTC mismatch", e.tmtBeforeFtc, r.tmtBeforeFtc)]
    else []) +
    (if r.tmt != e.tmt then
      [ClauseViolation("IRC 55", "55(b)(1)(A)", "Tentative minimum tax mismatch", e.tmt, r.tmt)]
    else []) +
    (if r.amt != e.amt then
      [ClauseViolation("IRC 55", "55(a)", "Alternative minimum tax mismatch", e.amt, r.amt)]
    else [])
  }

  // Default TY 2025 checker wiring DefaultPolicy2025() / ACTIVE_AMT_PHASEOUT_RULE into Check_*.
  function Check_IRC_055_Default(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_IRC_055_Default(f, r)| == 0 ==> ReturnObeys_IRC_055(f, DefaultPolicy2025(), r)
    ensures ReturnObeys_IRC_055(f, DefaultPolicy2025(), r) ==> |Check_IRC_055_Default(f, r)| == 0
  {
    Check_IRC_055(f, DefaultPolicy2025(), r)
  }

  // Printed Form 6251 checker (lines 1a, 1b, 4, 5, 6, 7, 9, 11; omits unprinted Exemption Worksheet line 5).
  function Check_IRC_055_Form6251(
    f: Facts,
    p: Policy,
    line1a: Dollars,
    line1b: Dollars,
    effectiveAmti: Dollars,
    reducedExemption: Dollars,
    taxableExcess: Dollars,
    tmtBeforeFtc: Dollars,
    tmt: Dollars,
    amt: Dollars
  ): seq<ClauseViolation>
    requires p.phaseoutRatePct == 25 || p.phaseoutRatePct == 50
    ensures |Check_IRC_055_Form6251(f, p, line1a, line1b, effectiveAmti, reducedExemption, taxableExcess, tmtBeforeFtc, tmt, amt)| == 0 <==>
              var e := Compute_IRC_055(f, p);
              line1a == e.line1a &&
              line1b == e.line1b &&
              effectiveAmti == e.effectiveAmti &&
              reducedExemption == e.reducedExemption &&
              taxableExcess == e.taxableExcess &&
              tmtBeforeFtc == e.tmtBeforeFtc &&
              tmt == e.tmt &&
              amt == e.amt
  {
    var e := Compute_IRC_055(f, p);
    (if line1a != e.line1a then
      [ClauseViolation("IRC 55", "6251-L1a", "Form 6251 line 1a mismatch", e.line1a, line1a)]
    else []) +
    (if line1b != e.line1b then
      [ClauseViolation("IRC 55", "6251-L1b", "Form 6251 line 1b mismatch", e.line1b, line1b)]
    else []) +
    (if effectiveAmti != e.effectiveAmti then
      [ClauseViolation("IRC 55", "55(b)(1)(D)/55(d)(2)", "Effective AMTI mismatch", e.effectiveAmti, effectiveAmti)]
    else []) +
    (if reducedExemption != e.reducedExemption then
      [ClauseViolation("IRC 55", "55(d)(2)", "Reduced exemption mismatch", e.reducedExemption, reducedExemption)]
    else []) +
    (if taxableExcess != e.taxableExcess then
      [ClauseViolation("IRC 55", "55(b)(1)(B)", "Taxable excess mismatch", e.taxableExcess, taxableExcess)]
    else []) +
    (if tmtBeforeFtc != e.tmtBeforeFtc then
      [ClauseViolation("IRC 55", "55(b)(1)(A)/(b)(3)", "TMT before AMT FTC mismatch", e.tmtBeforeFtc, tmtBeforeFtc)]
    else []) +
    (if tmt != e.tmt then
      [ClauseViolation("IRC 55", "55(b)(1)(A)", "Tentative minimum tax mismatch", e.tmt, tmt)]
    else []) +
    (if amt != e.amt then
      [ClauseViolation("IRC 55", "55(a)", "Alternative minimum tax mismatch", e.amt, amt)]
    else [])
  }

  // ---------------------------------------------------------------------------
  // Statutory Subdivision Coverage & Compiled Citations
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<ClauseCitation> {
    [
      ClauseCitation("Clause_55_d2_MfsZeroExemptionThreshold", [
        IrsSourceIds.USC_s55__d_2,
        IrsSourceIds.CORPUS_irs_6251_inst_2025__line_4_alternative_minimum_taxable_income__b01
      ]),
      ClauseCitation("Clause_55_d2_MfsAddback", [
        IrsSourceIds.USC_s55__d_2,
        IrsSourceIds.CORPUS_irs_6251_inst_2025__line_4_alternative_minimum_taxable_income__b01
      ]),
      ClauseCitation("Clause_55_b1D_Line1a_DeductionsLessSch1A", [
        IrsSourceIds.CORPUS_irs_6251_face_2025__face_part_i__b01,
        IrsSourceIds.CORPUS_irs_6251_inst_2025__line_1a__b01
      ]),
      ClauseCitation("Clause_55_b1D_Line1b_TaxableIncomeStart", [
        IrsSourceIds.USC_s55__b_1_D,
        IrsSourceIds.CORPUS_irs_6251_face_2025__face_part_i__b01,
        IrsSourceIds.CORPUS_irs_6251_inst_2025__line_1b__b01
      ]),
      ClauseCitation("Clause_55_b1D_AmtiBeforeAddback", [
        IrsSourceIds.USC_s55__b_1_D,
        IrsSourceIds.CORPUS_irs_6251_face_2025__face_part_i__b01,
        IrsSourceIds.CORPUS_irs_6251_face_2025__face_part_i__b02
      ]),
      ClauseCitation("Clause_55_b1D_EffectiveAmti", [
        IrsSourceIds.USC_s55__b_1_D,
        IrsSourceIds.USC_s55__d_2,
        IrsSourceIds.CORPUS_irs_6251_inst_2025__line_4_alternative_minimum_taxable_income__b01,
        IrsSourceIds.CORPUS_irs_6251_inst_2025__special_rule_for_holders_of_a_residual_interest_in_a__b01
      ]),
      ClauseCitation("Clause_55_d1_BaseExemption", [
        IrsSourceIds.USC_s55__d,
        IrsSourceIds.USC_s55__d_1,
        IrsSourceIds.USC_s55__d_4_A,
        IrsSourceIds.CORPUS_irs_6251_face_2025__face_part_ii__b01,
        IrsSourceIds.CORPUS_irs_6251_inst_2025__what_s_new__b01
      ]),
      ClauseCitation("Clause_55_d2_PhaseoutThreshold", [
        IrsSourceIds.USC_s55__d_2,
        IrsSourceIds.USC_s55__d_4_A,
        IrsSourceIds.CORPUS_irs_6251_inst_2025__exemption_worksheet__b01
      ]),
      ClauseCitation("Clause_55_d2_PhaseoutReduction", [
        IrsSourceIds.USC_s55__d_2,
        IrsSourceIds.USC_s55__d_4_A,
        IrsSourceIds.CORPUS_irs_6251_inst_2025__exemption_worksheet__b01
      ]),
      ClauseCitation("Clause_55_d2_ReducedExemption", [
        IrsSourceIds.USC_s55__d_2
      ]),
      ClauseCitation("Clause_55_b1B_TaxableExcess", [
        IrsSourceIds.USC_s55__b_1_B,
        IrsSourceIds.CORPUS_irs_6251_face_2025__face_part_ii__b01
      ]),
      ClauseCitation("Clause_55_b1A_BracketBreakpoint", [
        IrsSourceIds.USC_s55__b_1_A,
        IrsSourceIds.USC_s55__b_1_C,
        IrsSourceIds.CORPUS_irs_6251_face_2025__face_part_ii__b01,
        IrsSourceIds.CORPUS_irs_6251_inst_2025__what_s_new__b01
      ]),
      ClauseCitation("Clause_55_b1A_BracketSubtraction", [
        IrsSourceIds.CORPUS_irs_6251_face_2025__face_part_ii__b01
      ]),
      ClauseCitation("Clause_55_b1A_OrdinaryTmt", [
        IrsSourceIds.USC_s55__b,
        IrsSourceIds.USC_s55__b_1,
        IrsSourceIds.USC_s55__b_1_A,
        IrsSourceIds.USC_s55__b_1_C,
        IrsSourceIds.CORPUS_irs_6251_face_2025__face_part_ii__b01
      ]),
      ClauseCitation("Clause_55_b3_Threshold0Pct", [
        IrsSourceIds.USC_s55__b_3_B,
        IrsSourceIds.USC_s55__b_3_cont
      ]),
      ClauseCitation("Clause_55_b3_Threshold15Pct", [
        IrsSourceIds.USC_s55__b_3_C,
        IrsSourceIds.USC_s55__b_3_cont
      ]),
      ClauseCitation("Clause_55_b3_PartIIITmt", [
        IrsSourceIds.USC_s55__b_3,
        IrsSourceIds.USC_s55__b_3_A,
        IrsSourceIds.USC_s55__b_3_B,
        IrsSourceIds.USC_s55__b_3_C,
        IrsSourceIds.USC_s55__b_3_D,
        IrsSourceIds.USC_s55__b_3_E,
        IrsSourceIds.USC_s55__b_3_cont
      ]),
      ClauseCitation("Clause_55_b1A_TmtBeforeFtc", [
        IrsSourceIds.USC_s55__b_1_A,
        IrsSourceIds.USC_s55__b_3
      ]),
      ClauseCitation("Clause_55_b1A_TentativeMinimumTax", [
        IrsSourceIds.USC_s55__b_1_A
      ]),
      ClauseCitation("Clause_55_a_Amt", [
        IrsSourceIds.USC_s55__a,
        IrsSourceIds.USC_s55__c
      ])
    ]
  }

  function Coverage(): ModuleCoverage {
    ModuleCoverage(
      moduleName := "IRC_055_AMT",
      coveredSections := [IrsSourceIds.SEC_USC_s55],
      clauseCitations := ClauseCitations(),
      outOfScope := [
        OutOfScopeBlock(IrsSourceIds.USC_s55__b_2, "Corporate Alternative Minimum Tax (CAMT on AFSI) applies only to applicable corporations, not individuals."),
        OutOfScopeBlock(IrsSourceIds.USC_s55__d_3, "Pre-TCJA post-2012 inflation adjustment formula is superseded for TY 2025 by § 55(d)(4)(B)."),
        OutOfScopeBlock(IrsSourceIds.USC_s55__d_4_B_i, "Annual CPI-U inflation indexing formula; TY 2025 indexed exemptions and phaseout thresholds are fixed constants."),
        OutOfScopeBlock(IrsSourceIds.USC_s55__d_4_B_ii, "Enumeration of statutory dollar amounts subject to § 55(d)(4)(B) indexing; TY 2025 values are pre-indexed."),
        OutOfScopeBlock(IrsSourceIds.USC_s55__d_4_B_iii, "Rounding to nearest $100 under § 55(d)(4)(B) is already applied in IRS 2025 Form 6251 thresholds."),
        OutOfScopeBlock(IrsSourceIds.USC_s55__d_4_B_iv, "Coordination disabling § 55(d)(3) during § 55(d)(4) years has no separate numeric computation.")
      ]
    )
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

  // Theorem 6: § 55(b)(3) Part III preferential capital-gain TMT is always non-negative
  // and never exceeds the ordinary 26%/28% TMT on total taxable excess.
  lemma Lemma_PartIIICappedByOrdinaryTmt(f: Facts, taxableExcess: Dollars)
    ensures 0 <= Clause_55_b3_PartIIITmt(f, taxableExcess)
              <= Clause_55_b1A_OrdinaryTmt(f.status, taxableExcess)
  {}

  // Theorem 7: Form 6251 Part I Line 4 MFS addback matches IRS TY 2025 example
  // ($920,350 -> +$5,000 addback -> $925,350) and is capped at $68,500 at $1,174,350+.
  lemma Lemma_PartIMfsAddbackBounds(amti: Dollars)
    ensures Clause_55_d2_MfsAddback(MFS, 920_350, DefaultPolicy2025()) == 5_000
    ensures amti >= 1_174_350 ==>
            Clause_55_d2_MfsAddback(MFS, amti, DefaultPolicy2025()) == EXEMPTION_MFS_2025
    ensures 0 <= Clause_55_d2_MfsAddback(MFS, amti, DefaultPolicy2025()) <= EXEMPTION_MFS_2025
  {
    var excess := Pos(amti - MFS_ADDBACK_THRESHOLD_2025);
    RoundRatioNonNeg(25 * excess, 100);
    if amti >= 1_174_350 {
      assert excess >= 274_000;
      RoundRatioMonotone(25 * 274_000, 25 * excess, 100);
      assert RoundRatio(25 * 274_000, 100) == 68_500;
    }
  }
}
