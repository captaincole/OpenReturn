/*
 * Blind Statute-Up Return Checker: IRC §§ 1211(b), 1212(b)
 * Capital Loss Limitation & Capital Loss Carryover Worksheet (Schedule D, TY 2025)
 *
 * Source packet:
 *   formal/dafny/packets/IRC_1211_1212_CapitalLossLimit.md
 *
 * Verbatim sources covered:
 *   - usc-26-2025::sec::s1211::b
 *   - usc-26-2025::sec::s1212::b-1
 *   - usc-26-2025::sec::s1212::b-2
 *   - irs-1040sd-face-2025::sec::face-part-i::b01, b02
 *   - irs-1040sd-face-2025::sec::face-part-ii::b01, b02
 *   - irs-1040sd-face-2025::sec::face-part-iii::b01, b02
 *   - irs-1040sd-inst-2025::sec::line-21::b01
 *   - irs-1040sd-inst-2025::sec::capital-loss-carryover-worksheet-lines-6-and-14::b01, b02, b03
 *
 * Sign conventions:
 *   - Schedule D lines 1a–5, 8a–13: signed Dollars (gains positive, losses negative).
 *   - Schedule D lines 6 & 14 (`priorStCarryover`, `priorLtCarryover`): non-negative
 *     loss magnitudes, subtracted when forming lines 7 and 15 (matching worksheet lines 8 & 13).
 *   - Schedule D lines 7, 15, 16, 21 & Form 1040 line 7a: signed Dollars.
 *   - `form1040Line15Signed`: signed taxable income (Form 1040 line 15, NOT clamped at 0)
 *     after deducting Schedule D line 21; negative when deductions exceed gross income.
 *   - Capital Loss Carryover Worksheet lines 2–13: non-negative magnitudes (except
 *     line 3 under the rejected unfloored literal § 1212(b)(2)(A)(ii) reading).
 *
 * Note on TY 2025 upstream facts not modeled in this packet:
 *   - Joint-to-separate carryover attribution (b01): `priorStCarryover` and
 *     `priorLtCarryover` reflect the spouse's share of any prior joint carryover.
 *   - Canceled debt exclusion reduction under Pub. 4681 (b01): reflected upstream.
 *   - IRC § 151(d)(5)(C) senior deduction ($6,000 per qualified individual for
 *     TY 2025–2028 under OBBBA P.L. 119-21): the 2025 Schedule D Capital Loss
 *     Carryover Worksheet computes 2024 -> 2025 carryovers (pre-OBBBA) and has
 *     no § 151 line, whereas for 2025 -> 2026 carryovers under § 1212(b)(2)(B)(ii)
 *     the taxpayer's 2025 § 151(d)(5)(C) senior deduction MUST be added back to
 *     taxable income when computing adjusted taxable income.
 */

include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"

module IRC_1211_1212_CapitalLossLimit {
  import opened TaxCore
  import IrsSourceIds

  // ---------------------------------------------------------------------------
  // Policy & Conflict Annotations (per CONFLICTS.md)
  // ---------------------------------------------------------------------------

  datatype Policy = Policy(
    floorAtiAtZero: bool,
    includeSec151Addback: bool
  )

  const ACTIVE_ATI_FLOOR_RULE: RuleChoice<bool> := RuleChoice(
    id := "1212b-ATI-FLOOR",
    chosen := true,
    rejected := false,
    chosenSource := IrsSourceIds.CORPUS_irs_1040sd_inst_2025__capital_loss_carryover_worksheet_lines_6_and_14__b01,
    rejectedSource := IrsSourceIds.USC_s1212__b_2,
    reason := "IRC § 1212(b)(2)(A)(ii) defines deemed ST gain as min(§1211(b) allowed, ATI) without stating a zero floor, which would produce a negative deemed gain when ATI < 0 and inflate carryovers above actual capital losses. IRS Worksheet line 3 floors (line 1 + line 2) at 0, matching statutory purpose and preventing carryover creation."
  )

  const ACTIVE_SEC151_ADDBACK_RULE: RuleChoice<bool> := RuleChoice(
    id := "1212b-SEC151-2025",
    chosen := true,
    rejected := false,
    chosenSource := IrsSourceIds.USC_s1212__b_2 + "; " + IrsSourceIds.USC_s151__d_5_C_i,
    rejectedSource := IrsSourceIds.CORPUS_irs_1040sd_inst_2025__capital_loss_carryover_worksheet_lines_6_and_14__b01,
    reason := "Under OBBBA (P.L. 119-21), IRC § 151(d)(5)(C) allows a $6,000 Deduction for Seniors for TY 2025-2028. The 2025 IRS Schedule D Capital Loss Carryover Worksheet computes 2024->2025 carryovers (pre-OBBBA) and therefore omits a § 151 add-back line. For 2025->2026 carryovers under § 1212(b)(2)(B)(ii), the taxpayer's 2025 § 151(d)(5)(C) senior deduction IS a deduction allowed under § 151 and MUST be added back to taxable income."
  )

  const DEFAULT_POLICY: Policy := Policy(
    floorAtiAtZero := ACTIVE_ATI_FLOOR_RULE.chosen,
    includeSec151Addback := ACTIVE_SEC151_ADDBACK_RULE.chosen
  )

  function ConflictRecord(): RuleConflictRecord {
    RuleConflictRecord(
      id := ACTIVE_ATI_FLOOR_RULE.id,
      moduleName := "IRC_1211_1212_CapitalLossLimit",
      kind := "choice",
      chosenLabel := "Floor adjusted taxable income (line 1 + line 2 + § 151 add-back) at 0",
      rejectedLabel := "Unfloored adjusted taxable income",
      chosenSource := ACTIVE_ATI_FLOOR_RULE.chosenSource,
      rejectedSource := ACTIVE_ATI_FLOOR_RULE.rejectedSource,
      whenScope := "When Schedule D line 16 < 0 and (form1040Line15Signed + min(limit, -line16) + sec151SeniorDeduction) < 0",
      reason := ACTIVE_ATI_FLOOR_RULE.reason
    )
  }

  function Sec151ConflictRecord(): RuleConflictRecord {
    RuleConflictRecord(
      id := ACTIVE_SEC151_ADDBACK_RULE.id,
      moduleName := "IRC_1211_1212_CapitalLossLimit",
      kind := "effective_date",
      chosenLabel := "Add back 2025 § 151(d)(5)(C) senior deduction per IRC § 1212(b)(2)(B)(ii) for 2025->2026 carryovers",
      rejectedLabel := "Omit § 151 add-back (2024->2025 Schedule D worksheet only; pre-OBBBA)",
      chosenSource := ACTIVE_SEC151_ADDBACK_RULE.chosenSource,
      rejectedSource := ACTIVE_SEC151_ADDBACK_RULE.rejectedSource,
      whenScope := "TY 2025->2026 carryovers when taxpayer claims the OBBBA § 151(d)(5)(C) senior deduction (sec151SeniorDeduction > 0)",
      reason := ACTIVE_SEC151_ADDBACK_RULE.reason
    )
  }

  function AllConflictRecords(): seq<RuleConflictRecord> {
    [ConflictRecord(), Sec151ConflictRecord()]
  }

  // ---------------------------------------------------------------------------
  // Typed Input Facts & Return Snapshot
  // ---------------------------------------------------------------------------

  datatype Facts = Facts(
    filingStatus: FilingStatus,
    // Schedule D Part I (Short-Term), column (h), signed Dollars
    line1aSt1099BNoAdj: Dollars,
    line1bSt8949BoxAG: Dollars,
    line2St8949BoxBH: Dollars,
    line3St8949BoxCI: Dollars,
    line4StOtherForms: Dollars,
    line5StK1: Dollars,
    // Prior-year short-term carryover (Schedule D line 6, positive magnitude)
    priorStCarryover: Dollars,
    // Schedule D Part II (Long-Term), column (h), signed Dollars
    line8aLt1099BNoAdj: Dollars,
    line8bLt8949BoxDJ: Dollars,
    line9Lt8949BoxEK: Dollars,
    line10Lt8949BoxFL: Dollars,
    line11LtOtherForms: Dollars,
    line12LtK1: Dollars,
    line13CapGainDistributions: Dollars,
    // Prior-year long-term carryover (Schedule D line 14, positive magnitude)
    priorLtCarryover: Dollars,
    // Form 1040 line 15 (allowing negative value if deductions exceed gross income),
    // computed AFTER Schedule D line 21 flows to Form 1040 line 7a.
    form1040Line15Signed: Dollars,
    // Deduction allowed under IRC § 151(d)(5)(C) (OBBBA Deduction for Seniors, TY 2025-2028)
    // to be added back under § 1212(b)(2)(B)(ii) for 2025->2026 carryovers (>= 0).
    sec151SeniorDeduction: Dollars
  )

  datatype ReturnSnapshot = ReturnSnapshot(
    line7NetSt: Dollars,
    line15NetLt: Dollars,
    line16Combined: Dollars,
    line21LossDeduction: Dollars,
    form1040Line7a: Dollars,
    // Capital Loss Carryover Worksheet lines 1–13 (next-year carryovers)
    clcwLine1TaxableIncome: Dollars,
    clcwLine2AllowedLossPos: Dollars,
    clcwLine3AdjustedTaxableIncome: Dollars,
    clcwLine4DeemedStGain: Dollars,
    clcwLine5StLossPos: Dollars,
    clcwLine6LtGainPos: Dollars,
    clcwLine7StOffset: Dollars,
    clcwLine8NextStCarryover: Dollars,
    clcwLine9LtLossPos: Dollars,
    clcwLine10StGainPos: Dollars,
    clcwLine11RemainingDeemedStGain: Dollars,
    clcwLine12LtOffset: Dollars,
    clcwLine13NextLtCarryover: Dollars
  )

  // ---------------------------------------------------------------------------
  // Statutory Constants
  // ---------------------------------------------------------------------------

  // usc-26-2025::sec::s1211::b
  const CAPITAL_LOSS_LIMIT_DEFAULT: Dollars := 3000
  const CAPITAL_LOSS_LIMIT_MFS: Dollars := 1500

  // ---------------------------------------------------------------------------
  // Clause-Atomic Statutory Functions
  // ---------------------------------------------------------------------------

  // irs-1040sd-face-2025::sec::face-part-i::b02
  predicate Clause_SD_Line6_NonNeg(f: Facts) {
    f.priorStCarryover >= 0
  }

  // irs-1040sd-face-2025::sec::face-part-i::b01, b02
  function Clause_SD_Line7_NetShortTerm(f: Facts): Dollars {
    f.line1aSt1099BNoAdj
    + f.line1bSt8949BoxAG
    + f.line2St8949BoxBH
    + f.line3St8949BoxCI
    + f.line4StOtherForms
    + f.line5StK1
    - f.priorStCarryover
  }

  // irs-1040sd-face-2025::sec::face-part-ii::b02
  predicate Clause_SD_Line14_NonNeg(f: Facts) {
    f.priorLtCarryover >= 0
  }

  // irs-1040sd-face-2025::sec::face-part-ii::b01, b02
  function Clause_SD_Line15_NetLongTerm(f: Facts): Dollars {
    f.line8aLt1099BNoAdj
    + f.line8bLt8949BoxDJ
    + f.line9Lt8949BoxEK
    + f.line10Lt8949BoxFL
    + f.line11LtOtherForms
    + f.line12LtK1
    + f.line13CapGainDistributions
    - f.priorLtCarryover
  }

  // irs-1040sd-face-2025::sec::face-part-iii::b01
  function Clause_SD_Line16_Combined(line7: Dollars, line15: Dollars): Dollars {
    line7 + line15
  }

  // usc-26-2025::sec::s1211::b
  // (1) $3,000 ($1,500 in the case of a married individual filing a separate return)
  function Clause_1211_b_1_AnnualLimitMagnitude(status: FilingStatus): Dollars {
    if status == MFS then CAPITAL_LOSS_LIMIT_MFS else CAPITAL_LOSS_LIMIT_DEFAULT
  }

  // usc-26-2025::sec::s1211::b
  // (2) the excess of capital losses over capital gains (0 when line 16 >= 0)
  function Clause_1211_b_2_ExcessLossOverGain(line16: Dollars): Dollars {
    if line16 < 0 then -line16 else 0
  }

  // usc-26-2025::sec::s1211::b
  // Lower of (1) annual limit or (2) excess of losses over gains
  function Clause_1211_b_AllowableNetLossMagnitude(status: FilingStatus, line16: Dollars): Dollars {
    Min(
      Clause_1211_b_1_AnnualLimitMagnitude(status),
      Clause_1211_b_2_ExcessLossOverGain(line16)
    )
  }

  // irs-1040sd-face-2025::sec::face-part-iii::b02
  // Line 21: signed loss deduction when line 16 < 0; 0 otherwise
  function Clause_SD_Line21_LossDeduction(status: FilingStatus, line16: Dollars): Dollars {
    if line16 < 0 then -Clause_1211_b_AllowableNetLossMagnitude(status, line16) else 0
  }

  // irs-1040sd-face-2025::sec::face-part-iii::b01, b02
  // Form 1040 line 7a: gain/zero from line 16, or limited loss from line 21
  function Clause_1040_Line7a_CapitalGainOrLoss(status: FilingStatus, line16: Dollars): Dollars {
    if line16 >= 0 then line16 else Clause_SD_Line21_LossDeduction(status, line16)
  }

  // irs-1040sd-inst-2025::sec::capital-loss-carryover-worksheet-lines-6-and-14::b01
  // irs-1040sd-inst-2025::sec::line-21::b01
  // Trigger condition for completing the Capital Loss Carryover Worksheet
  predicate Clause_SD_CLCW_Applies(
    status: FilingStatus,
    line16: Dollars,
    form1040Line15Signed: Dollars
  ) {
    var line21 := Clause_SD_Line21_LossDeduction(status, line16);
    line21 < 0 && (line16 < line21 || form1040Line15Signed < 0)
  }

  // irs-1040sd-inst-2025::sec::capital-loss-carryover-worksheet-lines-6-and-14::b01
  // Worksheet line 1: Form 1040 line 15 (allowing negative)
  function Clause_SD_CLCW_Line1_TaxableIncome(f: Facts): Dollars {
    f.form1040Line15Signed
  }

  // irs-1040sd-inst-2025::sec::capital-loss-carryover-worksheet-lines-6-and-14::b01
  // Worksheet line 2: loss from Schedule D line 21 as a positive amount
  function Clause_SD_CLCW_Line2_AllowedLossPos(line21: Dollars): Dollars {
    Pos(-line21)
  }

  // usc-26-2025::sec::s1212::b-2 & usc-26-2025::sec::s151::d-5-C-i
  predicate Clause_1212_b_2_B_Sec151NonNeg(f: Facts) {
    f.sec151SeniorDeduction >= 0
  }

  // usc-26-2025::sec::s1212::b-2 & usc-26-2025::sec::s151::d-5-C-i
  // Literal unfloored adjusted taxable income = taxable income + § 1211(b) allowed + § 151(d)(5)(C) senior deduction
  function Clause_1212_b_2_B_AdjustedTaxableIncome(
    w1: Dollars,
    w2: Dollars,
    sec151SeniorDeduction: Dollars
  ): Dollars {
    w1 + w2 + Pos(sec151SeniorDeduction)
  }

  // irs-1040sd-inst-2025::sec::capital-loss-carryover-worksheet-lines-6-and-14::b01, b02
  // usc-26-2025::sec::s1212::b-2 & usc-26-2025::sec::s151::d-5-C-i
  // Worksheet line 3: combine lines 1, 2, and § 151 senior deduction add-back; floor at 0 under chosen policy
  function Clause_SD_CLCW_Line3_AdjustedTaxableIncome(
    w1: Dollars,
    w2: Dollars,
    sec151SeniorDeduction: Dollars,
    p: Policy
  ): Dollars {
    var sec151Addback := if p.includeSec151Addback then sec151SeniorDeduction else 0;
    var ati := Clause_1212_b_2_B_AdjustedTaxableIncome(w1, w2, sec151Addback);
    if p.floorAtiAtZero then Pos(ati) else ati
  }

  // irs-1040sd-inst-2025::sec::capital-loss-carryover-worksheet-lines-6-and-14::b02
  // usc-26-2025::sec::s1212::b-2
  // Worksheet line 4: smaller of line 2 or line 3 (deemed short-term capital gain)
  function Clause_SD_CLCW_Line4_DeemedStGain(w2: Dollars, w3: Dollars): Dollars {
    Min(w2, w3)
  }

  // irs-1040sd-inst-2025::sec::capital-loss-carryover-worksheet-lines-6-and-14::b02
  // Worksheet line 5: if line 7 is a loss, positive amount; else 0
  function Clause_SD_CLCW_Line5_StLossPos(line7: Dollars): Dollars {
    if line7 < 0 then -line7 else 0
  }

  // irs-1040sd-inst-2025::sec::capital-loss-carryover-worksheet-lines-6-and-14::b02
  // Worksheet line 6: gain from line 15; if a loss, 0 (only used when line 7 is a loss)
  function Clause_SD_CLCW_Line6_LtGainPos(line7: Dollars, line15: Dollars): Dollars {
    if line7 < 0 && line15 > 0 then line15 else 0
  }

  // irs-1040sd-inst-2025::sec::capital-loss-carryover-worksheet-lines-6-and-14::b02
  // Worksheet line 7: add lines 4 and 6 (0 when line 7 >= 0 and lines 5–8 are skipped)
  function Clause_SD_CLCW_Line7_StOffset(line7: Dollars, w4: Dollars, w6: Dollars): Dollars {
    if line7 < 0 then w4 + w6 else 0
  }

  // irs-1040sd-inst-2025::sec::capital-loss-carryover-worksheet-lines-6-and-14::b02
  // usc-26-2025::sec::s1212::b-1
  // Worksheet line 8: short-term capital loss carryover = Pos(line 5 - line 7)
  function Clause_SD_CLCW_Line8_NextStCarryover(
    line7: Dollars,
    w5: Dollars,
    w7: Dollars
  ): Dollars {
    if line7 < 0 then Pos(w5 - w7) else 0
  }

  // irs-1040sd-inst-2025::sec::capital-loss-carryover-worksheet-lines-6-and-14::b02
  // Worksheet line 9: if line 15 is a loss, positive amount; else 0
  function Clause_SD_CLCW_Line9_LtLossPos(line15: Dollars): Dollars {
    if line15 < 0 then -line15 else 0
  }

  // irs-1040sd-inst-2025::sec::capital-loss-carryover-worksheet-lines-6-and-14::b02, b03
  // Worksheet line 10: gain from line 7; if a loss, 0 (only used when line 15 is a loss)
  function Clause_SD_CLCW_Line10_StGainPos(line7: Dollars, line15: Dollars): Dollars {
    if line15 < 0 && line7 > 0 then line7 else 0
  }

  // irs-1040sd-inst-2025::sec::capital-loss-carryover-worksheet-lines-6-and-14::b03
  // Worksheet line 11: Pos(line 4 - line 5) (only used when line 15 is a loss)
  function Clause_SD_CLCW_Line11_RemainingDeemedStGain(
    line15: Dollars,
    w4: Dollars,
    w5: Dollars
  ): Dollars {
    if line15 < 0 then Pos(w4 - w5) else 0
  }

  // irs-1040sd-inst-2025::sec::capital-loss-carryover-worksheet-lines-6-and-14::b03
  // Worksheet line 12: add lines 10 and 11 (only used when line 15 is a loss)
  function Clause_SD_CLCW_Line12_LtOffset(
    line15: Dollars,
    w10: Dollars,
    w11: Dollars
  ): Dollars {
    if line15 < 0 then w10 + w11 else 0
  }

  // irs-1040sd-inst-2025::sec::capital-loss-carryover-worksheet-lines-6-and-14::b03
  // usc-26-2025::sec::s1212::b-1
  // Worksheet line 13: long-term capital loss carryover = Pos(line 9 - line 12)
  function Clause_SD_CLCW_Line13_NextLtCarryover(
    line15: Dollars,
    w9: Dollars,
    w12: Dollars
  ): Dollars {
    if line15 < 0 then Pos(w9 - w12) else 0
  }

  // ---------------------------------------------------------------------------
  // Direct IRC § 1212(b)(1)–(2) Declarative Form (used for equivalence proof)
  // ---------------------------------------------------------------------------

  // usc-26-2025::sec::s1212::b-1, b-2
  // (A) excess of net ST capital loss (after adding deemed ST gain) over net LT capital gain
  function Clause_1212_b_1_A_StCarryover(
    line7: Dollars,
    line15: Dollars,
    deemedStGain: Dollars
  ): Dollars {
    var netStWithDeemed := line7 + deemedStGain;
    var netStLoss := Pos(-netStWithDeemed);
    var netLtGain := Pos(line15);
    if line7 + line15 < 0 then Pos(netStLoss - netLtGain) else 0
  }

  // usc-26-2025::sec::s1212::b-1, b-2
  // (B) excess of net LT capital loss over net ST capital gain (after adding deemed ST gain)
  function Clause_1212_b_1_B_LtCarryover(
    line7: Dollars,
    line15: Dollars,
    deemedStGain: Dollars
  ): Dollars {
    var netLtLoss := Pos(-line15);
    var netStGainWithDeemed := Pos(line7 + deemedStGain);
    if line7 + line15 < 0 then Pos(netLtLoss - netStGainWithDeemed) else 0
  }

  // ---------------------------------------------------------------------------
  // Full Expected Computation
  // ---------------------------------------------------------------------------

  function ComputeExpectedWithPolicy(f: Facts, p: Policy): ReturnSnapshot {
    var line7 := Clause_SD_Line7_NetShortTerm(f);
    var line15 := Clause_SD_Line15_NetLongTerm(f);
    var line16 := Clause_SD_Line16_Combined(line7, line15);
    var line21 := Clause_SD_Line21_LossDeduction(f.filingStatus, line16);
    var line7a := Clause_1040_Line7a_CapitalGainOrLoss(f.filingStatus, line16);

    var applies := Clause_SD_CLCW_Applies(f.filingStatus, line16, f.form1040Line15Signed);
    var w1 := if applies then Clause_SD_CLCW_Line1_TaxableIncome(f) else 0;
    var w2 := if applies then Clause_SD_CLCW_Line2_AllowedLossPos(line21) else 0;
    var w3 := if applies then Clause_SD_CLCW_Line3_AdjustedTaxableIncome(w1, w2, f.sec151SeniorDeduction, p) else 0;
    var w4 := if applies then Clause_SD_CLCW_Line4_DeemedStGain(w2, w3) else 0;
    var w5 := if applies then Clause_SD_CLCW_Line5_StLossPos(line7) else 0;
    var w6 := if applies then Clause_SD_CLCW_Line6_LtGainPos(line7, line15) else 0;
    var w7 := if applies then Clause_SD_CLCW_Line7_StOffset(line7, w4, w6) else 0;
    var w8 := if applies then Clause_SD_CLCW_Line8_NextStCarryover(line7, w5, w7) else 0;
    var w9 := if applies then Clause_SD_CLCW_Line9_LtLossPos(line15) else 0;
    var w10 := if applies then Clause_SD_CLCW_Line10_StGainPos(line7, line15) else 0;
    var w11 := if applies then Clause_SD_CLCW_Line11_RemainingDeemedStGain(line15, w4, w5) else 0;
    var w12 := if applies then Clause_SD_CLCW_Line12_LtOffset(line15, w10, w11) else 0;
    var w13 := if applies then Clause_SD_CLCW_Line13_NextLtCarryover(line15, w9, w12) else 0;

    ReturnSnapshot(
      line7NetSt := line7,
      line15NetLt := line15,
      line16Combined := line16,
      line21LossDeduction := line21,
      form1040Line7a := line7a,
      clcwLine1TaxableIncome := w1,
      clcwLine2AllowedLossPos := w2,
      clcwLine3AdjustedTaxableIncome := w3,
      clcwLine4DeemedStGain := w4,
      clcwLine5StLossPos := w5,
      clcwLine6LtGainPos := w6,
      clcwLine7StOffset := w7,
      clcwLine8NextStCarryover := w8,
      clcwLine9LtLossPos := w9,
      clcwLine10StGainPos := w10,
      clcwLine11RemainingDeemedStGain := w11,
      clcwLine12LtOffset := w12,
      clcwLine13NextLtCarryover := w13
    )
  }

  function ComputeExpected(f: Facts): ReturnSnapshot {
    ComputeExpectedWithPolicy(f, DEFAULT_POLICY)
  }

  // ---------------------------------------------------------------------------
  // Declarative Compliance Predicate
  // ---------------------------------------------------------------------------

  predicate ReturnObeys_IRC_1211_1212_WithPolicy(f: Facts, p: Policy, r: ReturnSnapshot) {
    var e := ComputeExpectedWithPolicy(f, p);
    Clause_SD_Line6_NonNeg(f)
    && Clause_SD_Line14_NonNeg(f)
    && Clause_1212_b_2_B_Sec151NonNeg(f)
    && r.line7NetSt == e.line7NetSt
    && r.line15NetLt == e.line15NetLt
    && r.line16Combined == e.line16Combined
    && r.line21LossDeduction == e.line21LossDeduction
    && r.form1040Line7a == e.form1040Line7a
    && r.clcwLine1TaxableIncome == e.clcwLine1TaxableIncome
    && r.clcwLine2AllowedLossPos == e.clcwLine2AllowedLossPos
    && r.clcwLine3AdjustedTaxableIncome == e.clcwLine3AdjustedTaxableIncome
    && r.clcwLine4DeemedStGain == e.clcwLine4DeemedStGain
    && r.clcwLine5StLossPos == e.clcwLine5StLossPos
    && r.clcwLine6LtGainPos == e.clcwLine6LtGainPos
    && r.clcwLine7StOffset == e.clcwLine7StOffset
    && r.clcwLine8NextStCarryover == e.clcwLine8NextStCarryover
    && r.clcwLine9LtLossPos == e.clcwLine9LtLossPos
    && r.clcwLine10StGainPos == e.clcwLine10StGainPos
    && r.clcwLine11RemainingDeemedStGain == e.clcwLine11RemainingDeemedStGain
    && r.clcwLine12LtOffset == e.clcwLine12LtOffset
    && r.clcwLine13NextLtCarryover == e.clcwLine13NextLtCarryover
  }

  predicate ReturnObeys_IRC_1211_1212(f: Facts, r: ReturnSnapshot) {
    ReturnObeys_IRC_1211_1212_WithPolicy(f, DEFAULT_POLICY, r)
  }

  // ---------------------------------------------------------------------------
  // Runtime Checker with Proven Soundness
  // ---------------------------------------------------------------------------

  function CheckLine(
    statute: string,
    clause: string,
    reason: string,
    expected: Dollars,
    actual: Dollars
  ): seq<ClauseViolation> {
    if expected == actual then []
    else [ClauseViolation(statute, clause, reason, expected, actual)]
  }

  function CheckCond(
    statute: string,
    clause: string,
    reason: string,
    ok: bool,
    expected: Dollars,
    actual: Dollars
  ): seq<ClauseViolation> {
    if ok then []
    else [ClauseViolation(statute, clause, reason, expected, actual)]
  }

  function Check_IRC_1211_1212_WithPolicy(
    f: Facts,
    p: Policy,
    r: ReturnSnapshot
  ): seq<ClauseViolation>
    ensures |Check_IRC_1211_1212_WithPolicy(f, p, r)| == 0 ==>
              ReturnObeys_IRC_1211_1212_WithPolicy(f, p, r)
  {
    var e := ComputeExpectedWithPolicy(f, p);
    var applies := Clause_SD_CLCW_Applies(f.filingStatus, e.line16Combined, f.form1040Line15Signed);
    var v1: seq<ClauseViolation> :=
      CheckCond("Schedule D Part I Line 6", IrsSourceIds.CORPUS_irs_1040sd_face_2025__face_part_i__b02,
        "Prior-year short-term capital loss carryover must be a non-negative magnitude",
        Clause_SD_Line6_NonNeg(f), 0, f.priorStCarryover)
      + CheckCond("Schedule D Part II Line 14", IrsSourceIds.CORPUS_irs_1040sd_face_2025__face_part_ii__b02,
        "Prior-year long-term capital loss carryover must be a non-negative magnitude",
        Clause_SD_Line14_NonNeg(f), 0, f.priorLtCarryover)
      + CheckCond("IRC § 1212(b)(2)(B)(ii) / § 151(d)(5)(C)", IrsSourceIds.USC_s151__d_5_C_i,
        "IRC § 151(d)(5)(C) senior deduction add-back must be non-negative",
        Clause_1212_b_2_B_Sec151NonNeg(f), 0, f.sec151SeniorDeduction);
    var v2: seq<ClauseViolation> :=
      CheckLine("Schedule D Line 7", IrsSourceIds.CORPUS_irs_1040sd_face_2025__face_part_i__b02,
        "Net short-term capital gain or (loss) mismatch", e.line7NetSt, r.line7NetSt)
      + CheckLine("Schedule D Line 15", IrsSourceIds.CORPUS_irs_1040sd_face_2025__face_part_ii__b02,
        "Net long-term capital gain or (loss) mismatch", e.line15NetLt, r.line15NetLt)
      + CheckLine("Schedule D Line 16", IrsSourceIds.CORPUS_irs_1040sd_face_2025__face_part_iii__b01,
        "Combined net capital gain or (loss) mismatch", e.line16Combined, r.line16Combined)
      + CheckLine("IRC § 1211(b) / Schedule D Line 21", IrsSourceIds.USC_s1211__b,
        "Allowable capital loss deduction mismatch", e.line21LossDeduction, r.line21LossDeduction)
      + CheckLine("Form 1040 Line 7a", IrsSourceIds.CORPUS_irs_1040sd_face_2025__face_part_iii__b01,
        "Capital gain or (loss) carried to Form 1040 line 7a mismatch", e.form1040Line7a, r.form1040Line7a);
    var v3: seq<ClauseViolation> :=
      CheckLine("CLCW Line 1", IrsSourceIds.CORPUS_irs_1040sd_inst_2025__capital_loss_carryover_worksheet_lines_6_and_14__b01,
        "Worksheet line 1 (Form 1040 line 15, signed) mismatch", e.clcwLine1TaxableIncome, r.clcwLine1TaxableIncome)
      + CheckLine("CLCW Line 2", IrsSourceIds.CORPUS_irs_1040sd_inst_2025__capital_loss_carryover_worksheet_lines_6_and_14__b01,
        "Worksheet line 2 (positive loss from Schedule D line 21) mismatch", e.clcwLine2AllowedLossPos, r.clcwLine2AllowedLossPos)
      + CheckLine("CLCW Line 3 / IRC § 1212(b)(2)(B)", IrsSourceIds.USC_s1212__b_2,
        "Worksheet line 3 (adjusted taxable income incl. § 151 add-back) mismatch", e.clcwLine3AdjustedTaxableIncome, r.clcwLine3AdjustedTaxableIncome)
      + CheckLine("CLCW Line 4 / IRC § 1212(b)(2)(A)", IrsSourceIds.USC_s1212__b_2,
        "Worksheet line 4 (deemed short-term capital gain) mismatch", e.clcwLine4DeemedStGain, r.clcwLine4DeemedStGain)
      + CheckLine("CLCW Line 5", IrsSourceIds.CORPUS_irs_1040sd_inst_2025__capital_loss_carryover_worksheet_lines_6_and_14__b02,
        "Worksheet line 5 (positive ST loss from line 7) mismatch", e.clcwLine5StLossPos, r.clcwLine5StLossPos)
      + CheckLine("CLCW Line 6", IrsSourceIds.CORPUS_irs_1040sd_inst_2025__capital_loss_carryover_worksheet_lines_6_and_14__b02,
        "Worksheet line 6 (positive LT gain from line 15) mismatch", e.clcwLine6LtGainPos, r.clcwLine6LtGainPos)
      + CheckLine("CLCW Line 7", IrsSourceIds.CORPUS_irs_1040sd_inst_2025__capital_loss_carryover_worksheet_lines_6_and_14__b02,
        "Worksheet line 7 (sum of lines 4 and 6) mismatch", e.clcwLine7StOffset, r.clcwLine7StOffset);
    var v4: seq<ClauseViolation> :=
      CheckLine("CLCW Line 8 / IRC § 1212(b)(1)(A)", IrsSourceIds.USC_s1212__b_1,
        "Next-year short-term capital loss carryover mismatch", e.clcwLine8NextStCarryover, r.clcwLine8NextStCarryover)
      + CheckLine("CLCW Line 9", IrsSourceIds.CORPUS_irs_1040sd_inst_2025__capital_loss_carryover_worksheet_lines_6_and_14__b02,
        "Worksheet line 9 (positive LT loss from line 15) mismatch", e.clcwLine9LtLossPos, r.clcwLine9LtLossPos)
      + CheckLine("CLCW Line 10", IrsSourceIds.CORPUS_irs_1040sd_inst_2025__capital_loss_carryover_worksheet_lines_6_and_14__b02,
        "Worksheet line 10 (positive ST gain from line 7) mismatch", e.clcwLine10StGainPos, r.clcwLine10StGainPos)
      + CheckLine("CLCW Line 11", IrsSourceIds.CORPUS_irs_1040sd_inst_2025__capital_loss_carryover_worksheet_lines_6_and_14__b03,
        "Worksheet line 11 (Pos(line 4 - line 5)) mismatch", e.clcwLine11RemainingDeemedStGain, r.clcwLine11RemainingDeemedStGain)
      + CheckLine("CLCW Line 12", IrsSourceIds.CORPUS_irs_1040sd_inst_2025__capital_loss_carryover_worksheet_lines_6_and_14__b03,
        "Worksheet line 12 (sum of lines 10 and 11) mismatch", e.clcwLine12LtOffset, r.clcwLine12LtOffset)
      + CheckLine("CLCW Line 13 / IRC § 1212(b)(1)(B)", IrsSourceIds.USC_s1212__b_1,
        "Next-year long-term capital loss carryover mismatch", e.clcwLine13NextLtCarryover, r.clcwLine13NextLtCarryover);
    // Direct statutory § 1212(b)(1)(A)-(B) cross-check (proven equivalent to worksheet lines 8 & 13 when ATI floored)
    var v5: seq<ClauseViolation> :=
      if p.floorAtiAtZero && applies then
        CheckLine("IRC § 1212(b)(1)(A)", IrsSourceIds.USC_s1212__b_1,
          "Statutory short-term capital loss carryover mismatch",
          Clause_1212_b_1_A_StCarryover(e.line7NetSt, e.line15NetLt, e.clcwLine4DeemedStGain),
          r.clcwLine8NextStCarryover)
        + CheckLine("IRC § 1212(b)(1)(B)", IrsSourceIds.USC_s1212__b_1,
          "Statutory long-term capital loss carryover mismatch",
          Clause_1212_b_1_B_LtCarryover(e.line7NetSt, e.line15NetLt, e.clcwLine4DeemedStGain),
          r.clcwLine13NextLtCarryover)
      else [];
    v1 + v2 + v3 + v4 + v5
  }

  function Check_IRC_1211_1212(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_IRC_1211_1212(f, r)| == 0 ==> ReturnObeys_IRC_1211_1212(f, r)
  {
    Check_IRC_1211_1212_WithPolicy(f, DEFAULT_POLICY, r)
  }

  // Narrow printed Schedule D / Form 1040 line 7a checker (omits unprinted CLCW lines 1–13).
  function Check_IRC_1211_ScheduleD(
    f: Facts,
    line7NetSt: Dollars,
    line15NetLt: Dollars,
    line16Combined: Dollars,
    line21LossDeduction: Dollars,
    form1040Line7a: Dollars
  ): seq<ClauseViolation>
    ensures |Check_IRC_1211_ScheduleD(f, line7NetSt, line15NetLt, line16Combined, line21LossDeduction, form1040Line7a)| == 0 ==>
              var e := ComputeExpectedWithPolicy(f, DEFAULT_POLICY);
              Clause_SD_Line6_NonNeg(f)
              && Clause_SD_Line14_NonNeg(f)
              && Clause_1212_b_2_B_Sec151NonNeg(f)
              && line7NetSt == e.line7NetSt
              && line15NetLt == e.line15NetLt
              && line16Combined == e.line16Combined
              && line21LossDeduction == e.line21LossDeduction
              && form1040Line7a == e.form1040Line7a
  {
    var e := ComputeExpectedWithPolicy(f, DEFAULT_POLICY);
    CheckCond("Schedule D Part I Line 6", IrsSourceIds.CORPUS_irs_1040sd_face_2025__face_part_i__b02,
      "Prior-year short-term capital loss carryover must be a non-negative magnitude",
      Clause_SD_Line6_NonNeg(f), 0, f.priorStCarryover)
    + CheckCond("Schedule D Part II Line 14", IrsSourceIds.CORPUS_irs_1040sd_face_2025__face_part_ii__b02,
      "Prior-year long-term capital loss carryover must be a non-negative magnitude",
      Clause_SD_Line14_NonNeg(f), 0, f.priorLtCarryover)
    + CheckCond("IRC § 1212(b)(2)(B)(ii) / § 151(d)(5)(C)", IrsSourceIds.USC_s151__d_5_C_i,
      "IRC § 151(d)(5)(C) senior deduction add-back must be non-negative",
      Clause_1212_b_2_B_Sec151NonNeg(f), 0, f.sec151SeniorDeduction)
    + CheckLine("Schedule D Line 7", IrsSourceIds.CORPUS_irs_1040sd_face_2025__face_part_i__b02,
      "Net short-term capital gain or (loss) mismatch", e.line7NetSt, line7NetSt)
    + CheckLine("Schedule D Line 15", IrsSourceIds.CORPUS_irs_1040sd_face_2025__face_part_ii__b02,
      "Net long-term capital gain or (loss) mismatch", e.line15NetLt, line15NetLt)
    + CheckLine("Schedule D Line 16", IrsSourceIds.CORPUS_irs_1040sd_face_2025__face_part_iii__b01,
      "Combined net capital gain or (loss) mismatch", e.line16Combined, line16Combined)
    + CheckLine("IRC § 1211(b) / Schedule D Line 21", IrsSourceIds.USC_s1211__b,
      "Allowable capital loss deduction mismatch", e.line21LossDeduction, line21LossDeduction)
    + CheckLine("Form 1040 Line 7a", IrsSourceIds.CORPUS_irs_1040sd_face_2025__face_part_iii__b01,
      "Capital gain or (loss) carried to Form 1040 line 7a mismatch", e.form1040Line7a, form1040Line7a)
  }

  // ---------------------------------------------------------------------------
  // Machine-Checked Z3 Theorems
  // ---------------------------------------------------------------------------

  // 1. Uniqueness (no loophole): any two compliant returns for the same facts and
  //    policy are identical across every Schedule D, Form 1040, and CLCW line.
  lemma Lemma_Uniqueness(f: Facts, p: Policy, r1: ReturnSnapshot, r2: ReturnSnapshot)
    requires ReturnObeys_IRC_1211_1212_WithPolicy(f, p, r1)
    requires ReturnObeys_IRC_1211_1212_WithPolicy(f, p, r2)
    ensures r1 == r2
  {}

  // 2. Statutory cap under § 1211(b)(1): line 21 is bounded between -$3,000 (-$1,500 MFS)
  //    and $0, and equals $0 whenever line 16 >= 0.
  lemma Lemma_Line21_Capped(status: FilingStatus, line16: Dollars)
    ensures var line21 := Clause_SD_Line21_LossDeduction(status, line16);
            var cap := Clause_1211_b_1_AnnualLimitMagnitude(status);
            -cap <= line21 <= 0
            && (status == MFS ==> -1500 <= line21 <= 0)
            && (status != MFS ==> -3000 <= line21 <= 0)
            && (line16 >= 0 ==> line21 == 0)
            && (line16 < 0 ==> line21 == Max(line16, -cap))
  {}

  // 3. Gain or zero net capital position yields zero ST and LT carryovers.
  lemma Lemma_GainOrZeroHasNoCarryover(f: Facts, p: Policy)
    requires Clause_SD_Line16_Combined(
               Clause_SD_Line7_NetShortTerm(f),
               Clause_SD_Line15_NetLongTerm(f)
             ) >= 0
    ensures var e := ComputeExpectedWithPolicy(f, p);
            e.line21LossDeduction == 0
            && e.form1040Line7a == e.line16Combined
            && e.clcwLine8NextStCarryover == 0
            && e.clcwLine13NextLtCarryover == 0
  {}

  // 4. Both next-year ST and LT carryovers are always non-negative.
  lemma Lemma_CarryoversNonNegative(f: Facts, p: Policy)
    ensures var e := ComputeExpectedWithPolicy(f, p);
            e.clcwLine8NextStCarryover >= 0
            && e.clcwLine13NextLtCarryover >= 0
  {}

  // 5. Worksheet trigger equivalence: when the worksheet applicability gate is false
  //    (under the floored ATI policy), evaluating the worksheet formulas directly still
  //    yields zero ST and LT carryovers.
  lemma Lemma_CarryoverZeroWhenWorksheetInapplicable(f: Facts, p: Policy)
    requires p.floorAtiAtZero
    requires !Clause_SD_CLCW_Applies(
                f.filingStatus,
                Clause_SD_Line16_Combined(
                  Clause_SD_Line7_NetShortTerm(f),
                  Clause_SD_Line15_NetLongTerm(f)
                ),
                f.form1040Line15Signed
              )
    ensures var line7 := Clause_SD_Line7_NetShortTerm(f);
            var line15 := Clause_SD_Line15_NetLongTerm(f);
            var line16 := Clause_SD_Line16_Combined(line7, line15);
            var line21 := Clause_SD_Line21_LossDeduction(f.filingStatus, line16);
            var w1 := Clause_SD_CLCW_Line1_TaxableIncome(f);
            var w2 := Clause_SD_CLCW_Line2_AllowedLossPos(line21);
            var w3 := Clause_SD_CLCW_Line3_AdjustedTaxableIncome(w1, w2, f.sec151SeniorDeduction, p);
            var w4 := Clause_SD_CLCW_Line4_DeemedStGain(w2, w3);
            var w5 := Clause_SD_CLCW_Line5_StLossPos(line7);
            var w6 := Clause_SD_CLCW_Line6_LtGainPos(line7, line15);
            var w7 := Clause_SD_CLCW_Line7_StOffset(line7, w4, w6);
            var w8 := Clause_SD_CLCW_Line8_NextStCarryover(line7, w5, w7);
            var w9 := Clause_SD_CLCW_Line9_LtLossPos(line15);
            var w10 := Clause_SD_CLCW_Line10_StGainPos(line7, line15);
            var w11 := Clause_SD_CLCW_Line11_RemainingDeemedStGain(line15, w4, w5);
            var w12 := Clause_SD_CLCW_Line12_LtOffset(line15, w10, w11);
            var w13 := Clause_SD_CLCW_Line13_NextLtCarryover(line15, w9, w12);
            w8 == 0 && w13 == 0
  {}

  // 6. Exact conservation of capital losses under the chosen (floored ATI) policy:
  //    every dollar of net capital loss is either absorbed in the current year
  //    (`clcwLine4DeemedStGain` when worksheet applies, or `-line21` when skipped)
  //    or carried forward (ST + LT), never created or lost.
  lemma Lemma_LossConservationExact(f: Facts)
    requires Clause_SD_Line16_Combined(
               Clause_SD_Line7_NetShortTerm(f),
               Clause_SD_Line15_NetLongTerm(f)
             ) < 0
    ensures var e := ComputeExpected(f);
            var absorbed :=
              if Clause_SD_CLCW_Applies(f.filingStatus, e.line16Combined, f.form1040Line15Signed)
              then e.clcwLine4DeemedStGain
              else -e.line21LossDeduction;
            0 <= absorbed <= -e.line21LossDeduction
            && e.clcwLine8NextStCarryover + e.clcwLine13NextLtCarryover
               == (-e.line16Combined) - absorbed
            && e.clcwLine8NextStCarryover <= Pos(-e.line7NetSt)
            && e.clcwLine13NextLtCarryover <= Pos(-e.line15NetLt)
  {}

  // 7. When taxable income (Form 1040 line 15, signed) is non-negative and line 16 < 0,
  //    the full allowed loss is absorbed and total carryover is exactly Pos(-line16 - limit).
  lemma Lemma_PositiveTaxableIncomeCarryoverExact(f: Facts)
    requires Clause_SD_Line16_Combined(
               Clause_SD_Line7_NetShortTerm(f),
               Clause_SD_Line15_NetLongTerm(f)
             ) < 0
    requires f.form1040Line15Signed >= 0
    ensures var e := ComputeExpected(f);
            var cap := Clause_1211_b_1_AnnualLimitMagnitude(f.filingStatus);
            e.clcwLine8NextStCarryover + e.clcwLine13NextLtCarryover
            == Pos((-e.line16Combined) - cap)
  {}

  // 7. Algebraic equivalence between the IRS Capital Loss Carryover Worksheet
  //    (lines 5–13) and the direct statutory formula of IRC § 1212(b)(1)–(2).
  lemma Lemma_WorksheetMatchesStatute(
    line7: Dollars,
    line15: Dollars,
    deemedStGain: Dollars
  )
    requires deemedStGain >= 0
    ensures var w5 := Clause_SD_CLCW_Line5_StLossPos(line7);
            var w6 := Clause_SD_CLCW_Line6_LtGainPos(line7, line15);
            var w7 := Clause_SD_CLCW_Line7_StOffset(line7, deemedStGain, w6);
            var w8 := Clause_SD_CLCW_Line8_NextStCarryover(line7, w5, w7);
            var w9 := Clause_SD_CLCW_Line9_LtLossPos(line15);
            var w10 := Clause_SD_CLCW_Line10_StGainPos(line7, line15);
            var w11 := Clause_SD_CLCW_Line11_RemainingDeemedStGain(line15, deemedStGain, w5);
            var w12 := Clause_SD_CLCW_Line12_LtOffset(line15, w10, w11);
            var w13 := Clause_SD_CLCW_Line13_NextLtCarryover(line15, w9, w12);
            (line7 + line15 < 0 ==>
              w8 == Clause_1212_b_1_A_StCarryover(line7, line15, deemedStGain)
              && w13 == Clause_1212_b_1_B_LtCarryover(line7, line15, deemedStGain))
  {}

  // 8. Monotonicity: holding all Schedule D lines fixed, higher taxable income
  //    never increases next-year ST or LT capital loss carryovers.
  lemma Lemma_HigherTaxableIncomeNonIncreasingCarryover(f1: Facts, f2: Facts)
    requires f1.filingStatus == f2.filingStatus
    requires f1.line1aSt1099BNoAdj == f2.line1aSt1099BNoAdj
    requires f1.line1bSt8949BoxAG == f2.line1bSt8949BoxAG
    requires f1.line2St8949BoxBH == f2.line2St8949BoxBH
    requires f1.line3St8949BoxCI == f2.line3St8949BoxCI
    requires f1.line4StOtherForms == f2.line4StOtherForms
    requires f1.line5StK1 == f2.line5StK1
    requires f1.priorStCarryover == f2.priorStCarryover
    requires f1.line8aLt1099BNoAdj == f2.line8aLt1099BNoAdj
    requires f1.line8bLt8949BoxDJ == f2.line8bLt8949BoxDJ
    requires f1.line9Lt8949BoxEK == f2.line9Lt8949BoxEK
    requires f1.line10Lt8949BoxFL == f2.line10Lt8949BoxFL
    requires f1.line11LtOtherForms == f2.line11LtOtherForms
    requires f1.line12LtK1 == f2.line12LtK1
    requires f1.line13CapGainDistributions == f2.line13CapGainDistributions
    requires f1.priorLtCarryover == f2.priorLtCarryover
    requires f1.sec151SeniorDeduction == f2.sec151SeniorDeduction
    requires f1.form1040Line15Signed <= f2.form1040Line15Signed
    ensures var e1 := ComputeExpected(f1);
            var e2 := ComputeExpected(f2);
            e2.clcwLine8NextStCarryover <= e1.clcwLine8NextStCarryover
            && e2.clcwLine13NextLtCarryover <= e1.clcwLine13NextLtCarryover
  {}

  // 9. Conflict-zone divergence witness (CONFLICTS.md Scenario 2):
  //    when (line 1 + line 2 + § 151) < 0, the floored IRS Worksheet reading and the unfloored
  //    literal § 1212(b)(2)(A)(ii) reading diverge (unfloored creates $6,000 carryover
  //    from a $5,000 loss).
  lemma Lemma_AtiFloorDivergenceWitness()
    ensures var f := Facts(
              Single,
              -5000, 0, 0, 0, 0, 0, 0,
              0, 0, 0, 0, 0, 0, 0, 0,
              -4000, 0
            );
            var floored := ComputeExpectedWithPolicy(f, Policy(true, true));
            var unfloored := ComputeExpectedWithPolicy(f, Policy(false, true));
            floored.clcwLine8NextStCarryover == 5000
            && unfloored.clcwLine8NextStCarryover == 6000
            && floored.clcwLine8NextStCarryover != unfloored.clcwLine8NextStCarryover
  {}

  // 10. Conflict-zone boundary proof (CONFLICTS.md Scenario 2):
  //     outside the negative-ATI zone, both floor readings produce identical results.
  lemma Lemma_AtiFloorAgreesWhenNonNeg(f: Facts)
    requires var line7 := Clause_SD_Line7_NetShortTerm(f);
             var line15 := Clause_SD_Line15_NetLongTerm(f);
             var line16 := Clause_SD_Line16_Combined(line7, line15);
             var line21 := Clause_SD_Line21_LossDeduction(f.filingStatus, line16);
             f.form1040Line15Signed + Pos(-line21) + Pos(f.sec151SeniorDeduction) >= 0
    ensures ComputeExpectedWithPolicy(f, Policy(true, true))
            == ComputeExpectedWithPolicy(f, Policy(false, true))
  {}

  // 11. OBBBA § 151(d)(5)(C) senior deduction add-back witness (TY 2025->2026 carryover):
  //     A senior with -$4,000 signed taxable income, -$5,000 ST loss, and $6,000 senior deduction
  //     has ATI = -4000 + 3000 + 6000 = 5000 >= 3000, absorbing $3,000 and carrying over $2,000
  //     (vs $5,000 if § 151(d)(5)(C) were erroneously omitted).
  lemma Lemma_Sec151SeniorDeductionAddbackWitness()
    ensures var f := Facts(
              Single,
              -5000, 0, 0, 0, 0, 0, 0,
              0, 0, 0, 0, 0, 0, 0, 0,
              -4000, 6000
            );
            var withSec151 := ComputeExpectedWithPolicy(f, Policy(true, true));
            var withoutSec151 := ComputeExpectedWithPolicy(f, Policy(true, false));
            withSec151.clcwLine3AdjustedTaxableIncome == 5000
            && withSec151.clcwLine4DeemedStGain == 3000
            && withSec151.clcwLine8NextStCarryover == 2000
            && withoutSec151.clcwLine8NextStCarryover == 5000
            && withSec151.clcwLine8NextStCarryover != withoutSec151.clcwLine8NextStCarryover
  {}

  // ---------------------------------------------------------------------------
  // Statutory Subdivision Coverage & Citation Traceability
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<ClauseCitation> {
    [
      ClauseCitation("Clause_1211_b_1_AnnualLimitMagnitude", [IrsSourceIds.USC_s1211__b]),
      ClauseCitation("Clause_1211_b_2_ExcessLossOverGain", [IrsSourceIds.USC_s1211__b]),
      ClauseCitation("Clause_1211_b_AllowableNetLossMagnitude", [IrsSourceIds.USC_s1211__b]),
      ClauseCitation("Clause_SD_Line6_NonNeg", [IrsSourceIds.CORPUS_irs_1040sd_face_2025__face_part_i__b02]),
      ClauseCitation("Clause_SD_Line7_NetShortTerm", [IrsSourceIds.CORPUS_irs_1040sd_face_2025__face_part_i__b01, IrsSourceIds.CORPUS_irs_1040sd_face_2025__face_part_i__b02]),
      ClauseCitation("Clause_SD_Line14_NonNeg", [IrsSourceIds.CORPUS_irs_1040sd_face_2025__face_part_ii__b02]),
      ClauseCitation("Clause_SD_Line15_NetLongTerm", [IrsSourceIds.CORPUS_irs_1040sd_face_2025__face_part_ii__b01, IrsSourceIds.CORPUS_irs_1040sd_face_2025__face_part_ii__b02]),
      ClauseCitation("Clause_SD_Line16_Combined", [IrsSourceIds.CORPUS_irs_1040sd_face_2025__face_part_iii__b01]),
      ClauseCitation("Clause_SD_Line21_LossDeduction", [IrsSourceIds.USC_s1211__b, IrsSourceIds.CORPUS_irs_1040sd_face_2025__face_part_iii__b02]),
      ClauseCitation("Clause_1040_Line7a_CapitalGainOrLoss", [IrsSourceIds.CORPUS_irs_1040sd_face_2025__face_part_iii__b01, IrsSourceIds.CORPUS_irs_1040sd_face_2025__face_part_iii__b02]),
      ClauseCitation("Clause_SD_CLCW_Applies", [IrsSourceIds.CORPUS_irs_1040sd_inst_2025__capital_loss_carryover_worksheet_lines_6_and_14__b01, IrsSourceIds.CORPUS_irs_1040sd_inst_2025__line_21__b01]),
      ClauseCitation("Clause_1212_b_2_B_Sec151NonNeg", [IrsSourceIds.USC_s1212__b_2, IrsSourceIds.USC_s151__d_5_C_i]),
      ClauseCitation("Clause_1212_b_2_B_AdjustedTaxableIncome", [IrsSourceIds.USC_s1212__b_2, IrsSourceIds.USC_s151__d_5_C_i]),
      ClauseCitation("Clause_SD_CLCW_Line3_AdjustedTaxableIncome", [IrsSourceIds.USC_s1212__b_2, IrsSourceIds.CORPUS_irs_1040sd_inst_2025__capital_loss_carryover_worksheet_lines_6_and_14__b01, IrsSourceIds.CORPUS_irs_1040sd_inst_2025__capital_loss_carryover_worksheet_lines_6_and_14__b02]),
      ClauseCitation("Clause_SD_CLCW_Line4_DeemedStGain", [IrsSourceIds.USC_s1212__b_2, IrsSourceIds.CORPUS_irs_1040sd_inst_2025__capital_loss_carryover_worksheet_lines_6_and_14__b02]),
      ClauseCitation("Clause_SD_CLCW_Line8_NextStCarryover", [IrsSourceIds.USC_s1212__b_1, IrsSourceIds.CORPUS_irs_1040sd_inst_2025__capital_loss_carryover_worksheet_lines_6_and_14__b02]),
      ClauseCitation("Clause_SD_CLCW_Line13_NextLtCarryover", [IrsSourceIds.USC_s1212__b_1, IrsSourceIds.CORPUS_irs_1040sd_inst_2025__capital_loss_carryover_worksheet_lines_6_and_14__b03]),
      ClauseCitation("Clause_1212_b_1_A_StCarryover", [IrsSourceIds.USC_s1212__b_1, IrsSourceIds.USC_s1212__b_2]),
      ClauseCitation("Clause_1212_b_1_B_LtCarryover", [IrsSourceIds.USC_s1212__b_1, IrsSourceIds.USC_s1212__b_2])
    ]
  }

  function Coverage(): ModuleCoverage {
    ModuleCoverage(
      moduleName := "IRC_1211_1212_CapitalLossLimit",
      coveredSections := [IrsSourceIds.SEC_USC_s1211, IrsSourceIds.SEC_USC_s1212],
      clauseCitations := ClauseCitations(),
      outOfScope := [
        OutOfScopeBlock(IrsSourceIds.USC_s1211__a, "Corporate capital loss limitation (Form 1120); this module models individual Form 1040 Schedule D returns."),
        OutOfScopeBlock(IrsSourceIds.USC_s1212__a_1, "Corporate capital loss carryback and carryover rules (Form 1120); out of scope for individual returns."),
        OutOfScopeBlock(IrsSourceIds.USC_s1212__a_1_A, "Corporate 3-year capital loss carryback rule; out of scope for individual returns."),
        OutOfScopeBlock(IrsSourceIds.USC_s1212__a_1_B, "Corporate 5-year capital loss carryover rule; out of scope for individual returns."),
        OutOfScopeBlock(IrsSourceIds.USC_s1212__a_1_C, "Corporate 10-year foreign expropriation capital loss carryover; out of scope for individual returns."),
        OutOfScopeBlock(IrsSourceIds.USC_s1212__a_1_cont, "Corporate short-term carryback/carryover ordering continuation; out of scope for individual returns."),
        OutOfScopeBlock(IrsSourceIds.USC_s1212__a_2_A, "Corporate foreign expropriation capital loss definition; out of scope for individual returns."),
        OutOfScopeBlock(IrsSourceIds.USC_s1212__a_2_B, "Corporate foreign expropriation loss allocation rule; out of scope for individual returns."),
        OutOfScopeBlock(IrsSourceIds.USC_s1212__a_2_C, "Corporate foreign expropriation loss priority of application; out of scope for individual returns."),
        OutOfScopeBlock(IrsSourceIds.USC_s1212__a_3_A, "Regulated investment company (RIC) capital loss carryover rule; out of scope for individual returns."),
        OutOfScopeBlock(IrsSourceIds.USC_s1212__a_3_B, "Regulated investment company (RIC) coordination rule; out of scope for individual returns."),
        OutOfScopeBlock(IrsSourceIds.USC_s1212__a_4, "Corporate carryback disallowance to foreign expropriation/RIC/REIT years; out of scope for individuals."),
        OutOfScopeBlock(IrsSourceIds.USC_s1212__c_1, "Section 1256 contract loss 3-year carryback election; modeled in IRC_1256_MarkToMarket (Form 6781 Box D)."),
        OutOfScopeBlock(IrsSourceIds.USC_s1212__c_2, "Section 1256 carryback year ordering (3-year carryback); modeled in IRC_1256_MarkToMarket (Form 6781)."),
        OutOfScopeBlock(IrsSourceIds.USC_s1212__c_3, "Section 1256 carryback limitation per prior year; modeled in IRC_1256_MarkToMarket (Form 6781)."),
        OutOfScopeBlock(IrsSourceIds.USC_s1212__c_4, "Net section 1256 contracts loss definition; modeled in IRC_1256_MarkToMarket (Form 6781 Box D)."),
        OutOfScopeBlock(IrsSourceIds.USC_s1212__c_5, "Net section 1256 contract gain definition for prior years; modeled in IRC_1256_MarkToMarket (Form 6781)."),
        OutOfScopeBlock(IrsSourceIds.USC_s1212__c_6, "Coordination of § 1256 carryback with § 1212(b)(1) carryforward; modeled via Form 6781 line 6 upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1212__c_7, "Section 1256 carryback definitions and special rules; modeled in IRC_1256_MarkToMarket.")
      ]
    )
  }
}
