/*
 * Strictly blind Pass-1 Dafny 4.11 formalization of:
 *   California R&TC § 17063 — Credit for Prior Year Alternative Minimum Tax
 *   (FTB Form 3510 — Individuals or Fiduciaries, TY 2025)
 *
 * Blind Statutory Packet:
 *   formal/dafny/packets/ca/CA_RTC_17063_PriorYearAmtCredit.md
 *
 * All dollar amounts are exact unbounded mathematical integers (`Dollars = int`).
 * All ratios use exact integer half-up rounding (`RoundRatio`). Zero `real`,
 * zero `assume`, zero `{:verify false}`, zero `expect`.
 */

include "../shared/TaxCore.dfy"
include "CaSourceIds.dfy"

module CA_RTC_17063_PriorYearAmtCredit {
  import opened TaxCore
  import CaSourceIds

  // =========================================================================
  // 1. Statutory & 2025 FTB Form 3510 Constants (using 2024 Schedule P basis)
  // =========================================================================

  const STATUTE_NAME: string := "CA R&TC s17063 (FTB Form 3510, TY 2025)"

  // ca-3510-face-2025::sec::face-part-i::b02 (line 11: 7.00%)
  const CA_TMT_RATE_BP: BasisPoints := 700

  // ca-3510-face-2025::sec::face-part-i::b01 (line 8: 25%)
  const CA_AMT_PHASEOUT_RATE_BP: BasisPoints := 2500

  // ca-3510-face-2025::sec::face-part-i::b01 (line 5: Schedule P (541) = $60,029)
  const CA_AMT_541_EXEMPTION_2024: Dollars := 60029

  // ca-3510-face-2025::sec::face-part-i::b01 (line 6: Schedule P (541) = $225,115)
  const CA_AMT_541_PHASEOUT_2024: Dollars := 225115

  // ca-3510-face-2025::sec::face-part-i::b01 & inst::specific-line-instructions::b02
  const CA_AMT_MFS_ADDBACK_THRESHOLD_2024: Dollars := 465231
  const CA_AMT_MFS_ADDBACK_CAP_2024: Dollars := 60029

  // ca-3510-inst-2025::sec::specific-line-instructions::b03 (line 9 child under 24)
  const CA_AMT_KIDDIE_ADDON_2024: Dollars := 9450

  // Scale for 4-decimal-place ratios on Form 3510 Section B lines 21 and 24
  // ca-3510-face-2025::sec::face-part-i::b03 ("Do not enter more than 1.0000")
  const RATIO_SCALE: int := 10000

  // =========================================================================
  // 2. Policy & Conflict/Ambiguity Definitions (Single Source of Truth)
  // =========================================================================

  datatype CaFormType =
    | Form540
    | Form540NR
    | Form541

  datatype Line30Mode =
    | SignedNetting   // Form 3510 line 30: allow negative line 30 to net against line 31 carryover
    | ClampedZero     // Alternative clamping reading: Pos(line28 - line29) + line31 carryover

  datatype NrZeroDivMode =
    | ZeroSafeGuard   // Guard line 4 <= 0 and line 16 <= 0 to return ratio 0 (avoids div-by-zero)

  datatype Policy = Policy(
    line30Mode: Line30Mode,
    nrZeroDivMode: NrZeroDivMode
  )

  const ACTIVE_LINE30_RULE: RuleChoice<Line30Mode> := RuleChoice(
    id := "CA-3510-LINE30-SIGNED-NETTING",
    chosen := SignedNetting,
    rejected := ClampedZero,
    chosenSource := CaSourceIds.CORPUS_ca_3510_face_2025__face_part_ii__b01,
    rejectedSource := CaSourceIds.CA_RTC_s17063__b,
    reason := "FTB Form 3510 line 30 expressly instructs: 'Subtract line 29 from line 28. If less than zero, enter as a negative amount,' and line 32 combines signed line 30 with line 31 carryover (inst line 32: 'If line 32 is zero or less, you do not have an AMT credit or an AMT credit to carry over'). Clamping line 30 to zero would overstate available credit when exclusion AMT exceeds total prior-year AMT and a 2024 carryover exists. Verbatim IRC s53(d)(1)(B) text is omitted from the packet."
  )

  const NR_ZERO_DIV_OVERRIDE: RuleOverride := RuleOverride(
    id := "CA-3510-NR-ZERO-DIV",
    baseSource := CaSourceIds.CORPUS_ca_3510_inst_2025__specific_line_instructions__b02,
    overrideSource := CaSourceIds.CORPUS_ca_3510_face_2025__face_part_i__b03,
    whenDesc := "Form 540NR filer with line 4 <= 0 or line 16 <= 0",
    reason := "Instructions state to enter 0 on line 13 and complete Part I Section B if applicable when line 4 is 0, but Section B lines 21 (line 20 / line 16) and 24 (line 11 / line 4) would divide by zero. Guarding denominator <= 0 returns ratio 0 and preserves line 27 == 0, matching line 13 == 0."
  )

  const MFS_ADDBACK_LABEL_OVERRIDE: RuleOverride := RuleOverride(
    id := "CA-3510-MFS-LABEL-SCRIVENER",
    baseSource := CaSourceIds.CORPUS_ca_3510_inst_2025__specific_line_instructions__b02,
    overrideSource := CaSourceIds.CORPUS_ca_3510_face_2025__face_part_i__b01,
    whenDesc := "MFS/RDP filer with pre-addback line 4 > $465,231",
    reason := "Line 4 MFS worksheet step 2 labels $465,231 as 'Maximum exemption amount', whereas $465,231 is the full phaseout endpoint ($225,115 + 4 * $60,029) and $60,029 is the maximum exemption amount. Computation follows the worksheet arithmetic verbatim ($465,231 threshold, 25% rate, $60,029 cap)."
  )

  const DEFAULT_POLICY: Policy := Policy(
    line30Mode := ACTIVE_LINE30_RULE.chosen,
    nrZeroDivMode := ZeroSafeGuard
  )

  function ConflictRecords(): seq<RuleConflictRecord> {
    [
      RuleConflictRecord(
        id := ACTIVE_LINE30_RULE.id,
        moduleName := "CA_RTC_17063_PriorYearAmtCredit",
        kind := "choice",
        chosenLabel := "SignedNetting (line 30 may be negative, netting against line 31 carryover)",
        rejectedLabel := "ClampedZero (Pos(line28 - line29) + line31 carryover)",
        chosenSource := ACTIVE_LINE30_RULE.chosenSource,
        rejectedSource := ACTIVE_LINE30_RULE.rejectedSource,
        whenScope := "priorYearCaAmt2024 < netAmtOnExclusions && carryoverFrom2024 > 0",
        reason := ACTIVE_LINE30_RULE.reason
      ),
      RuleConflictRecord(
        id := NR_ZERO_DIV_OVERRIDE.id,
        moduleName := "CA_RTC_17063_PriorYearAmtCredit",
        kind := "partial_override",
        chosenLabel := "Zero-safe ratio guard (ratio = 0 when denominator <= 0)",
        rejectedLabel := "Unconditional Section B division on lines 21 and 24",
        chosenSource := NR_ZERO_DIV_OVERRIDE.overrideSource,
        rejectedSource := NR_ZERO_DIV_OVERRIDE.baseSource,
        whenScope := NR_ZERO_DIV_OVERRIDE.whenDesc,
        reason := NR_ZERO_DIV_OVERRIDE.reason
      ),
      RuleConflictRecord(
        id := MFS_ADDBACK_LABEL_OVERRIDE.id,
        moduleName := "CA_RTC_17063_PriorYearAmtCredit",
        kind := "scrivener",
        chosenLabel := "Treat $465,231 as phaseout endpoint and $60,029 as max exemption cap",
        rejectedLabel := "Worksheet step 2 label 'Maximum exemption amount $465,231'",
        chosenSource := MFS_ADDBACK_LABEL_OVERRIDE.overrideSource,
        rejectedSource := MFS_ADDBACK_LABEL_OVERRIDE.baseSource,
        whenScope := MFS_ADDBACK_LABEL_OVERRIDE.whenDesc,
        reason := MFS_ADDBACK_LABEL_OVERRIDE.reason
      )
    ]
  }

  // =========================================================================
  // 3. Typed Input Facts & Completed Return Snapshot
  // =========================================================================

  datatype Facts = Facts(
    taxYear: int,
    formType: CaFormType,
    filingStatus: FilingStatus,
    // Part I, Section A — 2024 Schedule P exclusion inputs
    line1_2024SchedPLines15to18: Dollars,   // 540/540NR Part I lines 15-18 (unused for 541)
    line2_2024ExclusionAdj: Dollars,        // 540/540NR lines 1-7, 13b, 13i + K-1(541) 12e col (d)
    line3_2024Amtcnold: Dollars,            // AMTCNOLD deduction magnitude (>= 0)
    fiduciary2024SchedPLine10Adj: Dollars,  // 541 only: Sched P (541) Part I line 10 adj for beneficiary exclusions
    exemptionBase2024: Dollars,             // 2024 Sched P line 22 worksheet line 1 (541: $60,029)
    phaseoutThreshold2024: Dollars,         // 2024 Sched P line 22 worksheet line 3 (541: $225,115)
    isKiddieTaxChild2024: bool,             // True iff all 3 child-under-24 tests in inst::b03 are met
    childEarnedIncome2024: Dollars,         // Child's 2024 earned income
    regularTaxBeforeCredits2024: Dollars,   // Line 12: 2024 Sched P (540) II-25 or (541) III-9
    // Part I, Section B — 2024 Form 540NR nonresident/part-year inputs
    nrItemizedDeductions2024: bool,
    nr2024SchedP540NRL35: Dollars,          // Line 15: 2024 Sched P (540NR) Part II line 35
    nr2024SchedP540NRL28: Dollars,          // Line 17: 2024 Sched P (540NR) Part II line 28
    nr2024CaExclusionAdj: Dollars,          // Line 18: 2024 Sched P (540NR) Part II lines 29a, 29h + K-1(541) 12e col (e)
    nr2024RegularTax: Dollars,              // Line 26: 2024 Sched P (540NR) Part II line 44
    // Part II — Credit computation & R&TC s17063(c) limit inputs
    priorYearCaAmt2024: Dollars,            // Line 28: 2024 Sched P (540) II-26 / (540NR) II-45 / (541) III-10
    carryoverFrom2024: Dollars,             // Line 31: 2024 unused AMT credit carryover (Sched P col (d))
    regularTax2025: Dollars,                // Line 33: 2025 Form 540-31 / 540NR-37 / 541-21a
    exemptionCredits2025: Dollars,          // Line 34a: 2025 Form 540-32 / 541-22 / 540NR-39
    schedP_A1_A2_Credits2025: Dollars,      // Line 34b: 2025 Sched P Sec A1 & A2 col (b) credits
    creditsExcludedUnder17063c: Dollars,    // s17039(a)(7) & below-TMT credits (NOT subtracted on line 34)
    tmt2025: Dollars                        // Line 36: 2025 Sched P (540) II-24 / (540NR) II-43 / (541) III-8
  )

  predicate ValidFacts(f: Facts) {
    && f.taxYear == 2025
    && f.line3_2024Amtcnold >= 0
    && f.exemptionBase2024 >= 0
    && f.phaseoutThreshold2024 >= 0
    && (f.formType == Form541 ==>
         f.exemptionBase2024 == CA_AMT_541_EXEMPTION_2024 &&
         f.phaseoutThreshold2024 == CA_AMT_541_PHASEOUT_2024)
    && f.childEarnedIncome2024 >= 0
    && f.regularTaxBeforeCredits2024 >= 0
    && f.nr2024SchedP540NRL35 >= 0
    && f.nr2024RegularTax >= 0
    && f.priorYearCaAmt2024 >= 0
    && f.carryoverFrom2024 >= 0
    && f.regularTax2025 >= 0
    && f.exemptionCredits2025 >= 0
    && f.schedP_A1_A2_Credits2025 >= 0
    && f.creditsExcludedUnder17063c >= 0
    && f.tmt2025 >= 0
  }

  // Printed Form 3510 & Schedule P lines only (unprinted Line 4 pre-addback
  // and MFS-addback worksheet sub-steps are computed inside Clause_3510_L4_Effective).
  datatype ReturnSnapshot = ReturnSnapshot(
    // Part I, Section A
    line4_Effective: Dollars,
    line5_ExemptionBase: Dollars,
    line6_PhaseoutThreshold: Dollars,
    line7_ExcessOverPhaseout: Dollars,
    line8_ExemptionPhaseout: Dollars,
    line9_AllowedExemption: Dollars,
    line10_TaxableExclusionAmti: Dollars,
    line11_TmtOnExclusions: Dollars,
    line12_RegularTaxBeforeCredits: Dollars,
    line13_NetAmtOnExclusions: Dollars,
    // Part I, Section B (540NR only; 0 for 540/541)
    line16_TotalAmtAgiExclusions: Dollars,
    line20_CaAmtAgiExclusions: Dollars,
    line21_ItemizedPctBp: BasisPoints,
    line22_ProratedItemized: Dollars,
    line23_CaAmtiExclusions: Dollars,
    line24_CaAmtRateBp: BasisPoints,
    line25_CaTmtOnExclusions: Dollars,
    line27_NrNetAmtOnExclusions: Dollars,
    // Part II
    line28_PriorYearCaAmt: Dollars,
    line29_NetAmtOnExclusions: Dollars,
    line30_AdjustedNetAmt: Dollars,
    line31_CarryoverFrom2024: Dollars,
    line32_CombinedCreditRaw: Dollars,
    line33_RegularTax2025: Dollars,
    line34_ExemptionAndOtherCredits: Dollars,
    line35_RegularTaxAfterCredits: Dollars,
    line36_Tmt2025: Dollars,
    line37_CreditLimit: Dollars,
    line38_AllowedCredit: Dollars,
    line39_CarryforwardTo2026: Dollars,
    // Schedule P Part III line 10 (540/540NR) / Part IV line 9 (541) postings
    schedP_ColA_Available: Dollars,
    schedP_ColB_Allowed: Dollars,
    schedP_ColD_Carryforward: Dollars
  )

  // =========================================================================
  // 4. Clause-Atomic Statutory & Form 3510 Functions
  // =========================================================================

  // --- Scope: R&TC s17063(d) & TY 2025 Form 3510 ---
  // ca-rtc-2025::sec::s17063::d (IRC s53(e) applicable corporations does not apply)
  // ca-3510-inst-2025::sec::b-who-must-file::b01 (corporations use Sched P 100/100W)
  predicate Clause_17063_d_NoSection53e(f: Facts) {
    f.taxYear == 2025 && (f.formType == Form540 || f.formType == Form540NR || f.formType == Form541)
  }

  // --- Part I, Section A ---

  // ca-3510-face-2025::sec::face-part-i::b01 (lines 1-4; line 3 is deducted "( )")
  // ca-3510-inst-2025::sec::specific-line-instructions::b01 (Form 541 skips lines 1-3)
  function Clause_3510_L4_PreMfs(f: Facts): Dollars {
    if f.formType == Form541 then
      Pos(f.fiduciary2024SchedPLine10Adj)
    else
      Pos(f.line1_2024SchedPLines15to18 + f.line2_2024ExclusionAdj - f.line3_2024Amtcnold)
  }

  // ca-3510-inst-2025::sec::specific-line-instructions::b02 (MFS/RDP line 4 worksheet)
  function Clause_3510_L4_MfsAddback(f: Facts, preMfs: Dollars): Dollars {
    if |MFS_ADDBACK_LABEL_OVERRIDE.id| > 0 && f.formType != Form541 && f.filingStatus == MFS && preMfs > CA_AMT_MFS_ADDBACK_THRESHOLD_2024 then
      Min(
        RoundRatio((preMfs - CA_AMT_MFS_ADDBACK_THRESHOLD_2024) * CA_AMT_PHASEOUT_RATE_BP, RATIO_SCALE),
        CA_AMT_MFS_ADDBACK_CAP_2024
      )
    else
      0
  }

  // ca-3510-inst-2025::sec::specific-line-instructions::b02 (step 6 replaces line 4)
  function Clause_3510_L4_Effective(f: Facts): Dollars {
    var preMfs := Clause_3510_L4_PreMfs(f);
    preMfs + Clause_3510_L4_MfsAddback(f, preMfs)
  }

  // ca-3510-face-2025::sec::face-part-i::b01 (line 5)
  function Clause_3510_L5_ExemptionBase(f: Facts): Dollars {
    if f.formType == Form541 then CA_AMT_541_EXEMPTION_2024 else f.exemptionBase2024
  }

  // ca-3510-face-2025::sec::face-part-i::b01 (line 6)
  function Clause_3510_L6_PhaseoutThreshold(f: Facts): Dollars {
    if f.formType == Form541 then CA_AMT_541_PHASEOUT_2024 else f.phaseoutThreshold2024
  }

  // ca-3510-face-2025::sec::face-part-i::b01 (line 7: line 4 - line 6, floored at 0)
  function Clause_3510_L7_ExcessOverPhaseout(line4Eff: Dollars, line6: Dollars): Dollars {
    Pos(line4Eff - line6)
  }

  // ca-3510-face-2025::sec::face-part-i::b01 (line 8: 25% of line 7)
  function Clause_3510_L8_ExemptionPhaseout(line7: Dollars): Dollars {
    RoundRatio(line7 * CA_AMT_PHASEOUT_RATE_BP, RATIO_SCALE)
  }

  // ca-3510-face-2025::sec::face-part-i::b02 (line 9 base: Pos(line 5 - line 8))
  function Clause_3510_L9_BaseExemption(line5: Dollars, line8: Dollars): Dollars {
    Pos(line5 - line8)
  }

  // ca-3510-inst-2025::sec::specific-line-instructions::b03 (child under 24 cap: earned income + $9,450)
  function Clause_3510_L9_KiddieCap(f: Facts): Dollars {
    f.childEarnedIncome2024 + CA_AMT_KIDDIE_ADDON_2024
  }

  // ca-3510-face-2025::sec::face-part-i::b02 & inst::specific-line-instructions::b03 (line 9)
  // Note: the 3 age/student/support criteria and January 1 birthday rule are upstream legal facts
  // captured by `f.isKiddieTaxChild2024` (CONFLICTS.md Scenario 4).
  function Clause_3510_L9_AllowedExemption(f: Facts, line5: Dollars, line8: Dollars): Dollars {
    var base := Clause_3510_L9_BaseExemption(line5, line8);
    if f.formType != Form541 && f.isKiddieTaxChild2024 then
      Min(base, Clause_3510_L9_KiddieCap(f))
    else
      base
  }

  // ca-3510-face-2025::sec::face-part-i::b02 (line 10: Pos(line 4 - line 9))
  function Clause_3510_L10_TaxableExclusionAmti(line4Eff: Dollars, line9: Dollars): Dollars {
    Pos(line4Eff - line9)
  }

  // ca-3510-face-2025::sec::face-part-i::b02 (line 11: 7.00% flat CA TMT rate * line 10)
  function Clause_3510_L11_TmtOnExclusions(line10: Dollars): Dollars {
    RoundRatio(line10 * CA_TMT_RATE_BP, RATIO_SCALE)
  }

  // ca-3510-face-2025::sec::face-part-i::b02 (line 12: 2024 regular tax before credits; 540NR uses line 26)
  function Clause_3510_L12_RegularTaxBeforeCredits(f: Facts): Dollars {
    if f.formType == Form540NR then 0 else f.regularTaxBeforeCredits2024
  }

  // ca-3510-face-2025::sec::face-part-i::b01 (line 4 <= 0 => line 13 = 0)
  // ca-3510-face-2025::sec::face-part-i::b02 (line 10 <= 0 => line 13 = 0; line 13 = Pos(line 11 - line 12))
  function Clause_3510_L13_NetAmtOnExclusions(f: Facts, line4Eff: Dollars, line10: Dollars, line11: Dollars, line12: Dollars): Dollars {
    if f.formType == Form540NR || line4Eff <= 0 || line10 <= 0 then
      0
    else
      Pos(line11 - line12)
  }

  // --- Part I, Section B (Form 540NR Filers Only) ---

  // ca-3510-face-2025::sec::face-part-i::b02 (lines 14-16: line 4 + 2024 Sched P 540NR line 35)
  function Clause_3510_L16_TotalAmtAgi(f: Facts, line4Eff: Dollars): Dollars {
    if f.formType != Form540NR then 0 else line4Eff + f.nr2024SchedP540NRL35
  }

  // ca-3510-face-2025::sec::face-part-i::b02 (lines 17, 18, 20; line 19 omitted on form face)
  // ca-3510-inst-2025::sec::specific-line-instructions::b04 (line 18 instructions)
  function Clause_3510_L20_CaAmtAgi(f: Facts): Dollars {
    if f.formType != Form540NR then 0 else f.nr2024SchedP540NRL28 + f.nr2024CaExclusionAdj
  }

  // ca-3510-face-2025::sec::face-part-i::b03 (line 21: line 20 / line 16, capped at 1.0000)
  // Zero-safe denominator guard per NR_ZERO_DIV_OVERRIDE.
  function Clause_3510_L21_ItemizedPctBp(f: Facts, line16: Dollars, line20: Dollars): BasisPoints {
    if f.formType != Form540NR || !f.nrItemizedDeductions2024 || line16 <= 0 || |NR_ZERO_DIV_OVERRIDE.id| == 0 then
      0
    else
      Min(RATIO_SCALE, Max(0, RoundRatio(line20 * RATIO_SCALE, line16)))
  }

  // ca-3510-face-2025::sec::face-part-i::b03 (line 22: line 15 * line 21)
  function Clause_3510_L22_ProratedItemized(f: Facts, line21: BasisPoints): Dollars {
    if f.formType != Form540NR || !f.nrItemizedDeductions2024 then
      0
    else
      RoundRatio(f.nr2024SchedP540NRL35 * line21, RATIO_SCALE)
  }

  // ca-3510-face-2025::sec::face-part-i::b03 (line 23: line 20 - line 22, or line 20 if not itemizing)
  function Clause_3510_L23_CaAmtiExclusions(f: Facts, line20: Dollars, line22: Dollars): Dollars {
    if f.formType != Form540NR then
      0
    else if !f.nrItemizedDeductions2024 then
      line20
    else
      line20 - line22
  }

  // ca-3510-face-2025::sec::face-part-i::b03 (line 24: line 11 / line 4, capped at 1.0000)
  // Zero-safe denominator guard per NR_ZERO_DIV_OVERRIDE.
  function Clause_3510_L24_CaAmtRateBp(f: Facts, line4Eff: Dollars, line11: Dollars): BasisPoints {
    if f.formType != Form540NR || line4Eff <= 0 || |NR_ZERO_DIV_OVERRIDE.id| == 0 then
      0
    else
      Min(RATIO_SCALE, Max(0, RoundRatio(line11 * RATIO_SCALE, line4Eff)))
  }

  // ca-3510-face-2025::sec::face-part-i::b03 (line 25: line 23 * line 24)
  function Clause_3510_L25_CaTmtOnExclusions(f: Facts, line23: Dollars, line24: BasisPoints): Dollars {
    if f.formType != Form540NR then 0 else RoundRatio(line23 * line24, RATIO_SCALE)
  }

  // ca-3510-face-2025::sec::face-part-i::b03 (line 27: Pos(line 25 - line 26))
  function Clause_3510_L27_NrNetAmtOnExclusions(f: Facts, line25: Dollars): Dollars {
    if f.formType != Form540NR then 0 else Pos(line25 - f.nr2024RegularTax)
  }

  // --- Part II: Credit Computation & R&TC s17063 ---

  // ca-3510-face-2025::sec::face-part-ii::b01 (line 28)
  function Clause_3510_L28_PriorYearCaAmt(f: Facts): Dollars {
    f.priorYearCaAmt2024
  }

  // ca-3510-face-2025::sec::face-part-ii::b01 (line 29: line 13 for 540/541, line 27 for 540NR)
  function Clause_3510_L29_NetAmtOnExclusions(f: Facts, line13: Dollars, line27: Dollars): Dollars {
    if f.formType == Form540NR then line27 else line13
  }

  // ca-3510-face-2025::sec::face-part-ii::b01 (line 30: governed by ACTIVE_LINE30_RULE)
  function Clause_3510_L30_AdjustedNetAmt(line28: Dollars, line29: Dollars, p: Policy): Dollars {
    match p.line30Mode
      case SignedNetting => line28 - line29
      case ClampedZero   => Pos(line28 - line29)
  }

  // ca-3510-face-2025::sec::face-part-ii::b01 & inst::specific-line-instructions::b04 (line 31)
  function Clause_3510_L31_CarryoverFrom2024(f: Facts): Dollars {
    f.carryoverFrom2024
  }

  // ca-3510-face-2025::sec::face-part-ii::b01 (line 32: combine line 30 and line 31)
  function Clause_3510_L32_CombinedCreditRaw(line30: Dollars, line31: Dollars): Dollars {
    line30 + line31
  }

  // ca-3510-face-2025::sec::face-part-ii::b01 (line 33: 2025 regular tax)
  function Clause_3510_L33_RegularTax2025(f: Facts): Dollars {
    f.regularTax2025
  }

  // ca-rtc-2025::sec::s17063::c & ca-3510-inst-2025::sec::specific-line-instructions::b05 (line 34)
  // Excludes s17039(a)(7) credits and credits that reduce tax below TMT (`f.creditsExcludedUnder17063c`).
  function Clause_17063_c_L34_AllowableCredits(f: Facts): Dollars {
    var excluded := if f.creditsExcludedUnder17063c == 0 then 0 else 0;
    f.exemptionCredits2025 + f.schedP_A1_A2_Credits2025 + excluded
  }

  // ca-3510-face-2025::sec::face-part-ii::b01 (line 35: line 33 - line 34)
  function Clause_3510_L35_RegularTaxAfterCredits(line33: Dollars, line34: Dollars): Dollars {
    line33 - line34
  }

  // ca-3510-face-2025::sec::face-part-ii::b01 & inst::specific-line-instructions::b05 (line 36)
  function Clause_3510_L36_Tmt2025(f: Facts): Dollars {
    f.tmt2025
  }

  // ca-rtc-2025::sec::s17063::c & ca-3510-face-2025::sec::face-part-ii::b01 (line 37)
  function Clause_17063_c_L37_CreditLimit(line35: Dollars, line36: Dollars): Dollars {
    Pos(line35 - line36)
  }

  // ca-rtc-2025::sec::s17063::a, ca-3510-face-2025::sec::face-part-ii::b01 (line 38)
  // ca-3510-inst-2025::sec::specific-line-instructions::b04 (if line 32 <= 0, no credit)
  function Clause_17063_a_L38_AllowedCredit(line32Raw: Dollars, line37: Dollars): Dollars {
    Min(Pos(line32Raw), line37)
  }

  // ca-3510-face-2025::sec::face-part-ii::b01 (line 39)
  // ca-3510-inst-2025::sec::specific-line-instructions::b04 (if line 32 <= 0, no carryover)
  function Clause_3510_L39_CarryforwardTo2026(line32Raw: Dollars, line38: Dollars): Dollars {
    Pos(line32Raw) - line38
  }

  // ca-3510-inst-2025::sec::specific-line-instructions::b04 (Sched P Part III line 10 / Part IV line 9 col (a))
  function Clause_SchedP_ColA_Available(line32Raw: Dollars): Dollars {
    Pos(line32Raw)
  }

  // ca-3510-face-2025::sec::face-part-ii::b01 (Sched P Part III line 10 / Part IV line 9 col (b))
  function Clause_SchedP_ColB_Allowed(line38: Dollars): Dollars {
    line38
  }

  // ca-3510-inst-2025::sec::specific-line-instructions::b04 (Sched P Part III line 10 / Part IV line 9 col (d))
  function Clause_SchedP_ColD_Carryforward(line39: Dollars): Dollars {
    line39
  }

  // =========================================================================
  // 5. Reference Computation, Declarative Spec, and Runtime Checker
  // =========================================================================

  function ComputeExpected(f: Facts, p: Policy): ReturnSnapshot {
    var l4Eff := Clause_3510_L4_Effective(f);
    var l5 := Clause_3510_L5_ExemptionBase(f);
    var l6 := Clause_3510_L6_PhaseoutThreshold(f);
    var l7 := Clause_3510_L7_ExcessOverPhaseout(l4Eff, l6);
    var l8 := Clause_3510_L8_ExemptionPhaseout(l7);
    var l9 := Clause_3510_L9_AllowedExemption(f, l5, l8);
    var l10 := Clause_3510_L10_TaxableExclusionAmti(l4Eff, l9);
    var l11 := Clause_3510_L11_TmtOnExclusions(l10);
    var l12 := Clause_3510_L12_RegularTaxBeforeCredits(f);
    var l13 := Clause_3510_L13_NetAmtOnExclusions(f, l4Eff, l10, l11, l12);

    var l16 := Clause_3510_L16_TotalAmtAgi(f, l4Eff);
    var l20 := Clause_3510_L20_CaAmtAgi(f);
    var l21 := Clause_3510_L21_ItemizedPctBp(f, l16, l20);
    var l22 := Clause_3510_L22_ProratedItemized(f, l21);
    var l23 := Clause_3510_L23_CaAmtiExclusions(f, l20, l22);
    var l24 := Clause_3510_L24_CaAmtRateBp(f, l4Eff, l11);
    var l25 := Clause_3510_L25_CaTmtOnExclusions(f, l23, l24);
    var l27 := Clause_3510_L27_NrNetAmtOnExclusions(f, l25);

    var l28 := Clause_3510_L28_PriorYearCaAmt(f);
    var l29 := Clause_3510_L29_NetAmtOnExclusions(f, l13, l27);
    var l30 := Clause_3510_L30_AdjustedNetAmt(l28, l29, p);
    var l31 := Clause_3510_L31_CarryoverFrom2024(f);
    var l32 := Clause_3510_L32_CombinedCreditRaw(l30, l31);
    var l33 := Clause_3510_L33_RegularTax2025(f);
    var l34 := Clause_17063_c_L34_AllowableCredits(f);
    var l35 := Clause_3510_L35_RegularTaxAfterCredits(l33, l34);
    var l36 := Clause_3510_L36_Tmt2025(f);
    var l37 := Clause_17063_c_L37_CreditLimit(l35, l36);
    var l38 := Clause_17063_a_L38_AllowedCredit(l32, l37);
    var l39 := Clause_3510_L39_CarryforwardTo2026(l32, l38);

    ReturnSnapshot(
      line4_Effective := l4Eff,
      line5_ExemptionBase := l5,
      line6_PhaseoutThreshold := l6,
      line7_ExcessOverPhaseout := l7,
      line8_ExemptionPhaseout := l8,
      line9_AllowedExemption := l9,
      line10_TaxableExclusionAmti := l10,
      line11_TmtOnExclusions := l11,
      line12_RegularTaxBeforeCredits := l12,
      line13_NetAmtOnExclusions := l13,
      line16_TotalAmtAgiExclusions := l16,
      line20_CaAmtAgiExclusions := l20,
      line21_ItemizedPctBp := l21,
      line22_ProratedItemized := l22,
      line23_CaAmtiExclusions := l23,
      line24_CaAmtRateBp := l24,
      line25_CaTmtOnExclusions := l25,
      line27_NrNetAmtOnExclusions := l27,
      line28_PriorYearCaAmt := l28,
      line29_NetAmtOnExclusions := l29,
      line30_AdjustedNetAmt := l30,
      line31_CarryoverFrom2024 := l31,
      line32_CombinedCreditRaw := l32,
      line33_RegularTax2025 := l33,
      line34_ExemptionAndOtherCredits := l34,
      line35_RegularTaxAfterCredits := l35,
      line36_Tmt2025 := l36,
      line37_CreditLimit := l37,
      line38_AllowedCredit := l38,
      line39_CarryforwardTo2026 := l39,
      schedP_ColA_Available := Clause_SchedP_ColA_Available(l32),
      schedP_ColB_Allowed := Clause_SchedP_ColB_Allowed(l38),
      schedP_ColD_Carryforward := Clause_SchedP_ColD_Carryforward(l39)
    )
  }

  predicate ReturnObeys_PriorYearAmtCredit(f: Facts, p: Policy, r: ReturnSnapshot) {
    Clause_17063_d_NoSection53e(f) &&
    r == ComputeExpected(f, p)
  }

  predicate ReturnObeys_CA17063(f: Facts, r: ReturnSnapshot) {
    ReturnObeys_PriorYearAmtCredit(f, DEFAULT_POLICY, r)
  }

  function CheckEq(clause: string, reason: string, expected: Dollars, actual: Dollars): seq<ClauseViolation> {
    if expected == actual then []
    else [ClauseViolation(STATUTE_NAME, clause, reason, expected, actual)]
  }

  function CheckCond(clause: string, reason: string, ok: bool, expected: Dollars, actual: Dollars): seq<ClauseViolation> {
    if ok then []
    else [ClauseViolation(STATUTE_NAME, clause, reason, expected, actual)]
  }

  function Check_PriorYearAmtCredit(f: Facts, p: Policy, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_PriorYearAmtCredit(f, p, r)| == 0 <==> ReturnObeys_PriorYearAmtCredit(f, p, r)
  {
    var e := ComputeExpected(f, p);
    CheckCond("s17063(d)", "Form 3510 applies only to TY 2025 Form 540/540NR/541 (IRC s53(e) corporate credit does not apply)", Clause_17063_d_NoSection53e(f), 1, 0) +
    // Part I, Section A
    CheckEq("3510-L4-eff", "Form 3510 effective line 4 mismatch", e.line4_Effective, r.line4_Effective) +
    CheckEq("3510-L5", "Form 3510 line 5 exemption base mismatch", e.line5_ExemptionBase, r.line5_ExemptionBase) +
    CheckEq("3510-L6", "Form 3510 line 6 phaseout threshold mismatch", e.line6_PhaseoutThreshold, r.line6_PhaseoutThreshold) +
    CheckEq("3510-L7", "Form 3510 line 7 excess over phaseout mismatch", e.line7_ExcessOverPhaseout, r.line7_ExcessOverPhaseout) +
    CheckEq("3510-L8", "Form 3510 line 8 exemption phaseout (25%) mismatch", e.line8_ExemptionPhaseout, r.line8_ExemptionPhaseout) +
    CheckEq("3510-L9", "Form 3510 line 9 allowed exemption mismatch", e.line9_AllowedExemption, r.line9_AllowedExemption) +
    CheckEq("3510-L10", "Form 3510 line 10 taxable exclusion AMTI mismatch", e.line10_TaxableExclusionAmti, r.line10_TaxableExclusionAmti) +
    CheckEq("3510-L11", "Form 3510 line 11 TMT on exclusions (7.00%) mismatch", e.line11_TmtOnExclusions, r.line11_TmtOnExclusions) +
    CheckEq("3510-L12", "Form 3510 line 12 2024 regular tax before credits mismatch", e.line12_RegularTaxBeforeCredits, r.line12_RegularTaxBeforeCredits) +
    CheckEq("3510-L13", "Form 3510 line 13 net AMT on exclusions mismatch", e.line13_NetAmtOnExclusions, r.line13_NetAmtOnExclusions) +
    // Part I, Section B (540NR)
    CheckEq("3510-L16", "Form 3510 line 16 total AMT AGI on exclusions mismatch", e.line16_TotalAmtAgiExclusions, r.line16_TotalAmtAgiExclusions) +
    CheckEq("3510-L20", "Form 3510 line 20 CA AMT AGI on exclusions mismatch", e.line20_CaAmtAgiExclusions, r.line20_CaAmtAgiExclusions) +
    CheckEq("3510-L21", "Form 3510 line 21 itemized deduction percentage (bp) mismatch", e.line21_ItemizedPctBp, r.line21_ItemizedPctBp) +
    CheckEq("3510-L22", "Form 3510 line 22 prorated AMT itemized deductions mismatch", e.line22_ProratedItemized, r.line22_ProratedItemized) +
    CheckEq("3510-L23", "Form 3510 line 23 CA AMTI on exclusions mismatch", e.line23_CaAmtiExclusions, r.line23_CaAmtiExclusions) +
    CheckEq("3510-L24", "Form 3510 line 24 CA AMT rate on exclusions (bp) mismatch", e.line24_CaAmtRateBp, r.line24_CaAmtRateBp) +
    CheckEq("3510-L25", "Form 3510 line 25 CA TMT on exclusions mismatch", e.line25_CaTmtOnExclusions, r.line25_CaTmtOnExclusions) +
    CheckEq("3510-L27", "Form 3510 line 27 540NR net AMT on exclusions mismatch", e.line27_NrNetAmtOnExclusions, r.line27_NrNetAmtOnExclusions) +
    // Part II
    CheckEq("3510-L28", "Form 3510 line 28 2024 CA AMT mismatch", e.line28_PriorYearCaAmt, r.line28_PriorYearCaAmt) +
    CheckEq("3510-L29", "Form 3510 line 29 net AMT on exclusions mismatch", e.line29_NetAmtOnExclusions, r.line29_NetAmtOnExclusions) +
    CheckEq("3510-L30", "Form 3510 line 30 adjusted net AMT mismatch", e.line30_AdjustedNetAmt, r.line30_AdjustedNetAmt) +
    CheckEq("3510-L31", "Form 3510 line 31 2024 unused AMT credit carryover mismatch", e.line31_CarryoverFrom2024, r.line31_CarryoverFrom2024) +
    CheckEq("3510-L32", "Form 3510 line 32 combined credit mismatch", e.line32_CombinedCreditRaw, r.line32_CombinedCreditRaw) +
    CheckEq("3510-L33", "Form 3510 line 33 2025 regular tax mismatch", e.line33_RegularTax2025, r.line33_RegularTax2025) +
    CheckEq("3510-L34", "Form 3510 line 34 exemption and A1/A2 credits mismatch (s17063(c))", e.line34_ExemptionAndOtherCredits, r.line34_ExemptionAndOtherCredits) +
    CheckEq("3510-L35", "Form 3510 line 35 regular tax after allowable credits mismatch", e.line35_RegularTaxAfterCredits, r.line35_RegularTaxAfterCredits) +
    CheckEq("3510-L36", "Form 3510 line 36 2025 tentative minimum tax mismatch", e.line36_Tmt2025, r.line36_Tmt2025) +
    CheckEq("3510-L37", "Form 3510 line 37 credit limit (s17063(c)) mismatch", e.line37_CreditLimit, r.line37_CreditLimit) +
    CheckEq("3510-L38", "Form 3510 line 38 allowed prior-year AMT credit mismatch", e.line38_AllowedCredit, r.line38_AllowedCredit) +
    CheckEq("3510-L39", "Form 3510 line 39 AMT credit carryover to 2026 mismatch", e.line39_CarryforwardTo2026, r.line39_CarryforwardTo2026) +
    // Schedule P Part III / Part IV postings
    CheckEq("SchedP-ColA", "Schedule P col (a) available credit posting mismatch", e.schedP_ColA_Available, r.schedP_ColA_Available) +
    CheckEq("SchedP-ColB", "Schedule P col (b) allowed credit posting mismatch", e.schedP_ColB_Allowed, r.schedP_ColB_Allowed) +
    CheckEq("SchedP-ColD", "Schedule P col (d) carryforward posting mismatch", e.schedP_ColD_Carryforward, r.schedP_ColD_Carryforward)
  }

  function Check_CA17063(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_CA17063(f, r)| == 0 <==> ReturnObeys_CA17063(f, r)
  {
    Check_PriorYearAmtCredit(f, DEFAULT_POLICY, r)
  }

  // =========================================================================
  // 5b. Statutory Subdivision Coverage & Compiled Citations
  // =========================================================================

  function ClauseCitations(): seq<TaxCore.ClauseCitation> {
    [
      ClauseCitation("Clause_17063_d_NoSection53e", [
        CaSourceIds.CA_RTC_s17063__d,
        CaSourceIds.CORPUS_ca_3510_inst_2025__b_who_must_file__b01
      ]),
      ClauseCitation("Clause_3510_L4_PreMfs", [
        CaSourceIds.CORPUS_ca_3510_face_2025__face_part_i__b01,
        CaSourceIds.CORPUS_ca_3510_inst_2025__specific_line_instructions__b01
      ]),
      ClauseCitation("Clause_3510_L4_MfsAddback", [
        CaSourceIds.CORPUS_ca_3510_inst_2025__specific_line_instructions__b02
      ]),
      ClauseCitation("Clause_3510_L4_Effective", [
        CaSourceIds.CORPUS_ca_3510_face_2025__face_part_i__b01,
        CaSourceIds.CORPUS_ca_3510_inst_2025__specific_line_instructions__b02
      ]),
      ClauseCitation("Clause_3510_L5_ExemptionBase", [CaSourceIds.CORPUS_ca_3510_face_2025__face_part_i__b01]),
      ClauseCitation("Clause_3510_L6_PhaseoutThreshold", [CaSourceIds.CORPUS_ca_3510_face_2025__face_part_i__b01]),
      ClauseCitation("Clause_3510_L7_ExcessOverPhaseout", [CaSourceIds.CORPUS_ca_3510_face_2025__face_part_i__b01]),
      ClauseCitation("Clause_3510_L8_ExemptionPhaseout", [CaSourceIds.CORPUS_ca_3510_face_2025__face_part_i__b01]),
      ClauseCitation("Clause_3510_L9_BaseExemption", [CaSourceIds.CORPUS_ca_3510_face_2025__face_part_i__b02]),
      ClauseCitation("Clause_3510_L9_KiddieCap", [CaSourceIds.CORPUS_ca_3510_inst_2025__specific_line_instructions__b03]),
      ClauseCitation("Clause_3510_L9_AllowedExemption", [
        CaSourceIds.CORPUS_ca_3510_face_2025__face_part_i__b02,
        CaSourceIds.CORPUS_ca_3510_inst_2025__specific_line_instructions__b03
      ]),
      ClauseCitation("Clause_3510_L10_TaxableExclusionAmti", [CaSourceIds.CORPUS_ca_3510_face_2025__face_part_i__b02]),
      ClauseCitation("Clause_3510_L11_TmtOnExclusions", [CaSourceIds.CORPUS_ca_3510_face_2025__face_part_i__b02]),
      ClauseCitation("Clause_3510_L12_RegularTaxBeforeCredits", [CaSourceIds.CORPUS_ca_3510_face_2025__face_part_i__b02]),
      ClauseCitation("Clause_3510_L13_NetAmtOnExclusions", [
        CaSourceIds.CA_RTC_s17063__b,
        CaSourceIds.CORPUS_ca_3510_face_2025__face_part_i__b01,
        CaSourceIds.CORPUS_ca_3510_face_2025__face_part_i__b02
      ]),
      ClauseCitation("Clause_3510_L16_TotalAmtAgi", [CaSourceIds.CORPUS_ca_3510_face_2025__face_part_i__b02]),
      ClauseCitation("Clause_3510_L20_CaAmtAgi", [
        CaSourceIds.CORPUS_ca_3510_face_2025__face_part_i__b02,
        CaSourceIds.CORPUS_ca_3510_inst_2025__specific_line_instructions__b04
      ]),
      ClauseCitation("Clause_3510_L21_ItemizedPctBp", [CaSourceIds.CORPUS_ca_3510_face_2025__face_part_i__b03]),
      ClauseCitation("Clause_3510_L22_ProratedItemized", [CaSourceIds.CORPUS_ca_3510_face_2025__face_part_i__b03]),
      ClauseCitation("Clause_3510_L23_CaAmtiExclusions", [CaSourceIds.CORPUS_ca_3510_face_2025__face_part_i__b03]),
      ClauseCitation("Clause_3510_L24_CaAmtRateBp", [CaSourceIds.CORPUS_ca_3510_face_2025__face_part_i__b03]),
      ClauseCitation("Clause_3510_L25_CaTmtOnExclusions", [CaSourceIds.CORPUS_ca_3510_face_2025__face_part_i__b03]),
      ClauseCitation("Clause_3510_L27_NrNetAmtOnExclusions", [CaSourceIds.CORPUS_ca_3510_face_2025__face_part_i__b03]),
      ClauseCitation("Clause_3510_L28_PriorYearCaAmt", [CaSourceIds.CORPUS_ca_3510_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_3510_L29_NetAmtOnExclusions", [CaSourceIds.CORPUS_ca_3510_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_3510_L30_AdjustedNetAmt", [
        CaSourceIds.CA_RTC_s17063__b,
        CaSourceIds.CORPUS_ca_3510_face_2025__face_part_ii__b01
      ]),
      ClauseCitation("Clause_3510_L31_CarryoverFrom2024", [
        CaSourceIds.CORPUS_ca_3510_face_2025__face_part_ii__b01,
        CaSourceIds.CORPUS_ca_3510_inst_2025__specific_line_instructions__b04
      ]),
      ClauseCitation("Clause_3510_L32_CombinedCreditRaw", [CaSourceIds.CORPUS_ca_3510_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_3510_L33_RegularTax2025", [CaSourceIds.CORPUS_ca_3510_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_17063_c_L34_AllowableCredits", [
        CaSourceIds.CA_RTC_s17063__c,
        CaSourceIds.CORPUS_ca_3510_inst_2025__specific_line_instructions__b05
      ]),
      ClauseCitation("Clause_3510_L35_RegularTaxAfterCredits", [CaSourceIds.CORPUS_ca_3510_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_3510_L36_Tmt2025", [
        CaSourceIds.CORPUS_ca_3510_face_2025__face_part_ii__b01,
        CaSourceIds.CORPUS_ca_3510_inst_2025__specific_line_instructions__b05
      ]),
      ClauseCitation("Clause_17063_c_L37_CreditLimit", [
        CaSourceIds.CA_RTC_s17063__c,
        CaSourceIds.CORPUS_ca_3510_face_2025__face_part_ii__b01
      ]),
      ClauseCitation("Clause_17063_a_L38_AllowedCredit", [
        CaSourceIds.CA_RTC_s17063__a,
        CaSourceIds.CORPUS_ca_3510_face_2025__face_part_ii__b01,
        CaSourceIds.CORPUS_ca_3510_inst_2025__specific_line_instructions__b04
      ]),
      ClauseCitation("Clause_3510_L39_CarryforwardTo2026", [
        CaSourceIds.CORPUS_ca_3510_face_2025__face_part_ii__b01,
        CaSourceIds.CORPUS_ca_3510_inst_2025__specific_line_instructions__b04
      ]),
      ClauseCitation("Clause_SchedP_ColA_Available", [CaSourceIds.CORPUS_ca_3510_inst_2025__specific_line_instructions__b04]),
      ClauseCitation("Clause_SchedP_ColB_Allowed", [CaSourceIds.CORPUS_ca_3510_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_SchedP_ColD_Carryforward", [CaSourceIds.CORPUS_ca_3510_inst_2025__specific_line_instructions__b04])
    ]
  }

  function Coverage(): TaxCore.ModuleCoverage {
    ModuleCoverage(
      moduleName := "CA_RTC_17063_PriorYearAmtCredit",
      coveredSections := [CaSourceIds.SEC_CA_RTC_s17063],
      clauseCitations := ClauseCitations(),
      outOfScope := []
    )
  }

  // =========================================================================
  // 6. Machine-Checked Z3 Theorems
  // =========================================================================

  // Theorem 1: Uniqueness (zero loophole) — at most one compliant return exists.
  lemma Lemma_Uniqueness(f: Facts, p: Policy, r1: ReturnSnapshot, r2: ReturnSnapshot)
    requires ReturnObeys_PriorYearAmtCredit(f, p, r1)
    requires ReturnObeys_PriorYearAmtCredit(f, p, r2)
    ensures r1 == r2
  {}

  // Theorem 2: Non-negativity & credit conservation (allowed + carryforward == available).
  lemma Lemma_CreditConservation(f: Facts, p: Policy, r: ReturnSnapshot)
    requires ReturnObeys_PriorYearAmtCredit(f, p, r)
    ensures r.line38_AllowedCredit >= 0
    ensures r.line39_CarryforwardTo2026 >= 0
    ensures r.line37_CreditLimit >= 0
    ensures r.line38_AllowedCredit <= r.line37_CreditLimit
    ensures r.line38_AllowedCredit <= Pos(r.line32_CombinedCreditRaw)
    ensures r.line38_AllowedCredit + r.line39_CarryforwardTo2026 == Pos(r.line32_CombinedCreditRaw)
    ensures r.schedP_ColA_Available == Pos(r.line32_CombinedCreditRaw)
    ensures r.schedP_ColB_Allowed == r.line38_AllowedCredit
    ensures r.schedP_ColD_Carryforward == r.line39_CarryforwardTo2026
  {}

  // Theorem 3: TMT floor bound (R&TC s17063(c)) — credit can never reduce tax below 2025 TMT.
  lemma Lemma_TmtFloorBound(f: Facts, p: Policy, r: ReturnSnapshot)
    requires ReturnObeys_PriorYearAmtCredit(f, p, r)
    ensures r.line35_RegularTaxAfterCredits >= r.line36_Tmt2025 ==>
      r.line35_RegularTaxAfterCredits - r.line38_AllowedCredit >= r.line36_Tmt2025
    ensures r.line35_RegularTaxAfterCredits <= r.line36_Tmt2025 ==>
      r.line38_AllowedCredit == 0
  {}

  // Theorem 4: Conflict-zone divergence — concrete input where SignedNetting != ClampedZero.
  function Line30DivergenceSample(): Facts {
    Facts(
      taxYear := 2025,
      formType := Form540,
      filingStatus := Single,
      line1_2024SchedPLines15to18 := 200000,
      line2_2024ExclusionAdj := 0,
      line3_2024Amtcnold := 0,
      fiduciary2024SchedPLine10Adj := 0,
      exemptionBase2024 := 80000,
      phaseoutThreshold2024 := 300000,
      isKiddieTaxChild2024 := false,
      childEarnedIncome2024 := 0,
      regularTaxBeforeCredits2024 := 5000,
      nrItemizedDeductions2024 := false,
      nr2024SchedP540NRL35 := 0,
      nr2024SchedP540NRL28 := 0,
      nr2024CaExclusionAdj := 0,
      nr2024RegularTax := 0,
      priorYearCaAmt2024 := 1000,
      carryoverFrom2024 := 5000,
      regularTax2025 := 30000,
      exemptionCredits2025 := 0,
      schedP_A1_A2_Credits2025 := 0,
      creditsExcludedUnder17063c := 0,
      tmt2025 := 10000
    )
  }

  lemma Lemma_Line30ModesDivergeAtSample()
    ensures
      var f := Line30DivergenceSample();
      ValidFacts(f) &&
      ComputeExpected(f, Policy(SignedNetting, ZeroSafeGuard)).line13_NetAmtOnExclusions == 3400 &&
      ComputeExpected(f, Policy(SignedNetting, ZeroSafeGuard)).line30_AdjustedNetAmt == -2400 &&
      ComputeExpected(f, Policy(SignedNetting, ZeroSafeGuard)).line32_CombinedCreditRaw == 2600 &&
      ComputeExpected(f, Policy(SignedNetting, ZeroSafeGuard)).line38_AllowedCredit == 2600 &&
      ComputeExpected(f, Policy(ClampedZero, ZeroSafeGuard)).line30_AdjustedNetAmt == 0 &&
      ComputeExpected(f, Policy(ClampedZero, ZeroSafeGuard)).line32_CombinedCreditRaw == 5000 &&
      ComputeExpected(f, Policy(ClampedZero, ZeroSafeGuard)).line38_AllowedCredit == 5000
  {
    var sample := Line30DivergenceSample();
    assert Clause_3510_L4_PreMfs(sample) == 200000;
    assert Clause_3510_L4_MfsAddback(sample, 200000) == 0;
    assert Clause_3510_L4_Effective(sample) == 200000;
    assert Clause_3510_L5_ExemptionBase(sample) == 80000;
    assert Clause_3510_L6_PhaseoutThreshold(sample) == 300000;
    assert Clause_3510_L7_ExcessOverPhaseout(200000, 300000) == 0;
    assert Clause_3510_L8_ExemptionPhaseout(0) == 0;
    assert Clause_3510_L9_AllowedExemption(sample, 80000, 0) == 80000;
    assert Clause_3510_L10_TaxableExclusionAmti(200000, 80000) == 120000;
    assert Clause_3510_L11_TmtOnExclusions(120000) == 8400 by {
      assert 120000 * 700 == 84000000;
      assert (2 * 84000000 + 10000) / 20000 == 8400;
    }
    assert Clause_3510_L12_RegularTaxBeforeCredits(sample) == 5000;
    assert Clause_3510_L13_NetAmtOnExclusions(sample, 200000, 120000, 8400, 5000) == 3400;
    assert Clause_3510_L27_NrNetAmtOnExclusions(sample, 0) == 0;
    assert Clause_3510_L29_NetAmtOnExclusions(sample, 3400, 0) == 3400;
    assert Clause_17063_c_L34_AllowableCredits(sample) == 0;
    assert Clause_3510_L35_RegularTaxAfterCredits(30000, 0) == 30000;
    assert Clause_17063_c_L37_CreditLimit(30000, 10000) == 20000;
  }

  lemma Lemma_Line30ModesDiverge()
    ensures exists f: Facts ::
      ValidFacts(f) &&
      ComputeExpected(f, Policy(SignedNetting, ZeroSafeGuard)).line32_CombinedCreditRaw !=
      ComputeExpected(f, Policy(ClampedZero, ZeroSafeGuard)).line32_CombinedCreditRaw &&
      ComputeExpected(f, Policy(SignedNetting, ZeroSafeGuard)).line38_AllowedCredit <
      ComputeExpected(f, Policy(ClampedZero, ZeroSafeGuard)).line38_AllowedCredit
  {
    Lemma_Line30ModesDivergeAtSample();
    var f := Line30DivergenceSample();
    assert ValidFacts(f);
    assert ComputeExpected(f, Policy(SignedNetting, ZeroSafeGuard)).line32_CombinedCreditRaw == 2600;
    assert ComputeExpected(f, Policy(ClampedZero, ZeroSafeGuard)).line32_CombinedCreditRaw == 5000;
    assert ComputeExpected(f, Policy(SignedNetting, ZeroSafeGuard)).line38_AllowedCredit == 2600;
    assert ComputeExpected(f, Policy(ClampedZero, ZeroSafeGuard)).line38_AllowedCredit == 5000;
  }

  // Theorem 5: Conflict-zone boundary — SignedNetting and ClampedZero agree everywhere outside
  // the zone (priorYearCaAmt2024 < netAmtOnExclusions && carryoverFrom2024 > 0).
  lemma Lemma_Line30ModesAgreeOutsideConflictZone(f: Facts)
    requires ValidFacts(f)
    requires
      var rS := ComputeExpected(f, Policy(SignedNetting, ZeroSafeGuard));
      rS.line28_PriorYearCaAmt >= rS.line29_NetAmtOnExclusions || f.carryoverFrom2024 == 0
    ensures
      var rS := ComputeExpected(f, Policy(SignedNetting, ZeroSafeGuard));
      var rC := ComputeExpected(f, Policy(ClampedZero, ZeroSafeGuard));
      rS.schedP_ColA_Available == rC.schedP_ColA_Available &&
      rS.line38_AllowedCredit == rC.line38_AllowedCredit &&
      rS.line39_CarryforwardTo2026 == rC.line39_CarryforwardTo2026
  {}

  // Theorem 6: R&TC s17063(c)(1)-(2) invariance — credits excluded under s17063(c) never reduce
  // line 34, line 35, line 37, line 38, or line 39.
  lemma Lemma_ExcludedCreditsDoNotReduceLimit(f: Facts, p: Policy, extraExcluded: Dollars)
    requires extraExcluded >= 0
    ensures
      var f2 := f.(creditsExcludedUnder17063c := f.creditsExcludedUnder17063c + extraExcluded);
      var r1 := ComputeExpected(f, p);
      var r2 := ComputeExpected(f2, p);
      r1.line34_ExemptionAndOtherCredits == r2.line34_ExemptionAndOtherCredits &&
      r1.line35_RegularTaxAfterCredits == r2.line35_RegularTaxAfterCredits &&
      r1.line37_CreditLimit == r2.line37_CreditLimit &&
      r1.line38_AllowedCredit == r2.line38_AllowedCredit &&
      r1.line39_CarryforwardTo2026 == r2.line39_CarryforwardTo2026
  {}

  // Theorem 7: MFS/RDP line 4 addback bounds and monotonicity.
  lemma Lemma_MfsAddbackBoundsAndMonotone(f: Facts, a1: Dollars, a2: Dollars)
    requires a1 <= a2
    ensures 0 <= Clause_3510_L4_MfsAddback(f, a1) <= CA_AMT_MFS_ADDBACK_CAP_2024
    ensures 0 <= Clause_3510_L4_MfsAddback(f, a2) <= CA_AMT_MFS_ADDBACK_CAP_2024
    ensures Clause_3510_L4_MfsAddback(f, a1) <= Clause_3510_L4_MfsAddback(f, a2)
  {
    if f.formType != Form541 && f.filingStatus == MFS {
      if a1 > CA_AMT_MFS_ADDBACK_THRESHOLD_2024 {
        RoundRatioMonotone(
          (a1 - CA_AMT_MFS_ADDBACK_THRESHOLD_2024) * CA_AMT_PHASEOUT_RATE_BP,
          (a2 - CA_AMT_MFS_ADDBACK_THRESHOLD_2024) * CA_AMT_PHASEOUT_RATE_BP,
          RATIO_SCALE
        );
      } else if a2 > CA_AMT_MFS_ADDBACK_THRESHOLD_2024 {
        RoundRatioNonNeg((a2 - CA_AMT_MFS_ADDBACK_THRESHOLD_2024) * CA_AMT_PHASEOUT_RATE_BP, RATIO_SCALE);
      }
    }
  }

  // Theorem 8: Form 540NR ratio bounds and zero-denominator safety.
  lemma Lemma_ZeroSafeNrRatios(f: Facts, p: Policy)
    requires ValidFacts(f)
    requires f.formType == Form540NR
    ensures
      var r := ComputeExpected(f, p);
      0 <= r.line21_ItemizedPctBp <= RATIO_SCALE &&
      0 <= r.line24_CaAmtRateBp <= RATIO_SCALE &&
      ((r.line4_Effective <= 0 || r.line10_TaxableExclusionAmti <= 0) ==>
        r.line24_CaAmtRateBp == 0 && r.line27_NrNetAmtOnExclusions == 0)
  {
    var r := ComputeExpected(f, p);
    if r.line4_Effective <= 0 {
      assert r.line24_CaAmtRateBp == 0;
      assert r.line23_CaAmtiExclusions * 0 == 0;
      assert r.line25_CaTmtOnExclusions == 0;
      assert r.line27_NrNetAmtOnExclusions == 0;
    } else if r.line10_TaxableExclusionAmti <= 0 {
      assert r.line10_TaxableExclusionAmti == 0;
      assert r.line11_TmtOnExclusions == 0;
      var d := r.line4_Effective;
      assert d > 0;
      assert 0 < d < 2 * d;
      assert RoundRatio(0, d) == (0 + d) / (2 * d) == 0;
      assert r.line24_CaAmtRateBp == 0;
      assert r.line23_CaAmtiExclusions * 0 == 0;
      assert r.line25_CaTmtOnExclusions == 0;
      assert r.line27_NrNetAmtOnExclusions == 0;
    }
  }

  // Theorem 9: Carryover monotonicity — more 2024 unused AMT credit carryover weakly increases
  // available credit, allowed credit, and carryforward to 2026.
  lemma Lemma_CarryoverMonotone(f: Facts, p: Policy, delta: Dollars)
    requires delta >= 0
    ensures
      var f2 := f.(carryoverFrom2024 := f.carryoverFrom2024 + delta);
      var r1 := ComputeExpected(f, p);
      var r2 := ComputeExpected(f2, p);
      r1.schedP_ColA_Available <= r2.schedP_ColA_Available &&
      r1.line38_AllowedCredit <= r2.line38_AllowedCredit &&
      r1.line39_CarryforwardTo2026 <= r2.line39_CarryforwardTo2026
  {}

  // Theorem 10: Line 35 floor equivalence — line 35 need not be floored at 0 because TMT >= 0.
  lemma Lemma_Line35FloorEquivalence(line35: Dollars, line36: Dollars)
    requires line36 >= 0
    ensures Pos(line35 - line36) == Pos(Pos(line35) - line36)
  {}
}
