/*
 * Blind Pass-1 Dafny 4.11 formalization of:
 *   IRC § 53 — Credit for Prior Year Minimum Tax (Form 8801, TY 2025)
 *
 * Source packet:
 *   formal/dafny/packets/IRC_053_PriorYearAmtCredit.md
 *
 * Arithmetic:
 *   Exact unbounded integers (`Dollars` = `int`), half-up integer rounding
 *   via `TaxCore.RoundRatio`. Zero floating-point (`real`), zero `assume`,
 *   zero `{:verify false}`, zero `expect`.
 */

include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"

module IRC_053_PriorYearAmtCredit {
  import opened TaxCore
  import IrsSourceIds

  // =========================================================================
  // 1. Policy, Conflict & Override Declarations (CONFLICTS.md)
  // =========================================================================

  /*
   * Narrow conflict / ambiguity zone on Form 8801 Line 18 vs. IRC § 53(d)(1)(B)(i):
   * When prior-year actual AMT (Line 16) is LESS than exclusion-only AMT (Line 17)
   * — typically from a negative deferral reversal such as an ISO sale (§ 56(b)(3)) —
   * Form 8801 Line 18 explicitly instructs: "If less than zero, enter as a negative
   * amount." Consistent with that, § 53(d)(1)(B)(i) omits "(if any)" (unlike
   * § 53(b) and § 53(c)), so negative annual deferral tax reduces prior unused
   * carryforward on Line 21.
   *
   * Both readings agree identically whenever `priorYearAmt2024 >= exclusionTax2024`.
   */
  datatype Line18NegativeMode =
    | SignedAllowNegative
    | ClampedAtZero

  const ACTIVE_LINE18_RULE: RuleChoice<Line18NegativeMode> := RuleChoice(
    "53-L18-NEGATIVE-SIGN",
    SignedAllowNegative,
    ClampedAtZero,
    IrsSourceIds.CORPUS_irs_8801_face_2025__face_part_ii__b01,
    IrsSourceIds.USC_s53__d,
    "Form 8801 line 18 explicitly requires entering a negative amount when line 16 < line 17, matching s53(d)(1)(B)(i) which omits '(if any)' unlike s53(b) and s53(c). Negative deferral reversals reduce carryforward on line 21."
  )

  /*
   * Partial statutory override for corporations:
   * Form 8801 covers individuals, estates, and trusts only. Under § 53(d)(1)(B)(iii),
   * corporations are exempt from the exclusion-preference reduction; adjusted net
   * minimum tax equals full net minimum tax.
   */
  const CORP_EXCLUSION_OVERRIDE: RuleOverride := RuleOverride(
    "53-CORP-EXCLUSION-OVERRIDE",
    IrsSourceIds.CORPUS_irs_8801_face_2025__face_part_i__b01,
    IrsSourceIds.USC_s53__d,
    "isCorporation == true",
    "Under s53(d)(1)(B)(iii), the exclusion-preference subtraction does not apply to corporations; adjusted net minimum tax equals the full net minimum tax."
  )

  datatype Policy = Policy(
    line18Mode: Line18NegativeMode
  )

  const DEFAULT_POLICY: Policy := Policy(
    line18Mode := ACTIVE_LINE18_RULE.chosen
  )

  function ConflictRecords(): seq<RuleConflictRecord> {
    [
      RuleConflictRecord(
        ACTIVE_LINE18_RULE.id,
        "IRC_053_PriorYearAmtCredit",
        "choice",
        "SignedAllowNegative (line 16 - line 17, negative reduces carryforward)",
        "ClampedAtZero (Pos(line 16 - line 17))",
        ACTIVE_LINE18_RULE.chosenSource,
        ACTIVE_LINE18_RULE.rejectedSource,
        "line 16 < line 17 (negative deferral reversal, e.g. ISO sale) with positive carryforward/QEV",
        ACTIVE_LINE18_RULE.reason
      ),
      RuleConflictRecord(
        CORP_EXCLUSION_OVERRIDE.id,
        "IRC_053_PriorYearAmtCredit",
        "partial_override",
        "Corporation: adjusted net minimum tax == full net minimum tax (exclusion tax = 0)",
        "Non-corporation: subtract exclusion-only net minimum tax (Form 8801 Part I)",
        CORP_EXCLUSION_OVERRIDE.overrideSource,
        CORP_EXCLUSION_OVERRIDE.baseSource,
        CORP_EXCLUSION_OVERRIDE.whenDesc,
        CORP_EXCLUSION_OVERRIDE.reason
      )
    ]
  }

  // =========================================================================
  // 2. Statutory Constants (2024 Prior-Year AMT Parameters on 2025 Form 8801)
  // =========================================================================

  // irs-8801-face-2025::sec::face-part-i::b01 & irs-8801-inst-2025::sec::line-4::b01
  // (line 4 MFS special add-back: 25% of excess over $875,950, capped at $66,650 at $1,142,550+)
  const MFS_2024_EXTRA_PHASEOUT_THRESHOLD: Dollars := 875_950
  const MFS_2024_EXTRA_PHASEOUT_CAP_START: Dollars := 1_142_550

  // irs-8801-face-2025::sec::face-part-i::b01 (line 5)
  const EXEMPTION_2024_MFJ_QSS: Dollars := 133_300
  const EXEMPTION_2024_SINGLE_HOH: Dollars := 85_700
  const EXEMPTION_2024_MFS: Dollars := 66_650

  // irs-8801-face-2025::sec::face-part-i::b01 (line 6)
  const PHASEOUT_2024_MFJ_QSS: Dollars := 1_218_700
  const PHASEOUT_2024_SINGLE_HOH_MFS: Dollars := 609_350
  const PHASEOUT_2024_ESTATE_TRUST: Dollars := 99_700

  // irs-8801-face-2025::sec::face-part-i::b01 (line 8)
  const PHASEOUT_RATE_BP: BasisPoints := 2500  // 25%

  // irs-8801-face-2025::sec::face-part-i::b02 (line 11),
  // irs-8801-face-2025::sec::face-part-iii::b02 (line 33),
  // irs-8801-face-2025::sec::face-part-iii-2::b01 (line 54)
  const AMT_28_THRESHOLD_2024_OTHER: Dollars := 232_600
  const AMT_28_THRESHOLD_2024_MFS: Dollars := 116_300
  const AMT_28_SUBTRACT_2024_OTHER: Dollars := 4_652
  const AMT_28_SUBTRACT_2024_MFS: Dollars := 2_326
  const AMT_LOW_RATE_PCT: int := 26
  const AMT_HIGH_RATE_PCT: int := 28

  // irs-8801-face-2025::sec::face-part-iii::b02 (line 34: 0% cap-gains bracket top)
  const CG_0_TOP_2024_MFJ_QSS: Dollars := 94_050
  const CG_0_TOP_2024_SINGLE_MFS: Dollars := 47_025
  const CG_0_TOP_2024_HOH: Dollars := 63_000
  const CG_0_TOP_2024_ESTATE_TRUST: Dollars := 3_150

  // irs-8801-face-2025::sec::face-part-iii::b03 (line 40: 15% cap-gains bracket top)
  const CG_15_TOP_2024_SINGLE: Dollars := 518_900
  const CG_15_TOP_2024_MFS: Dollars := 291_850
  const CG_15_TOP_2024_MFJ_QSS: Dollars := 583_750
  const CG_15_TOP_2024_HOH: Dollars := 551_350
  const CG_15_TOP_2024_ESTATE_TRUST: Dollars := 15_450

  // irs-8801-face-2025::sec::face-part-iii-2::b01 (lines 46, 49, 52)
  const CG_RATE_15_PCT: int := 15
  const CG_RATE_20_PCT: int := 20
  const CG_RATE_25_PCT: int := 25

  // =========================================================================
  // 3. Input Facts, Intermediate Results & Return Snapshot
  // =========================================================================

  datatype Facts = Facts(
    // Taxpayer classification (2024 filing status for Part I/III)
    priorStatus2024: FilingStatus,
    isEstateOrTrust: bool,
    isCorporation: bool,
    // Packet note: Line 5 OCR truncates the 2024 estate/trust exemption dollar
    // amount ("Estates and trusts, enter "). Supplied upstream when applicable.
    estateOrTrustExemption2024: Dollars,

    // Form 8801 Part I inputs (2024 figures; exclusion items only — NO deferral
    // items such as § 56(b)(3) ISO exercise adjustments)
    // Line 1: Form 6251 lines 1 + 2e (or estate/trust Schedule I worksheet base)
    line1_form6251_1_plus_2e: Dollars,
    // Line 2: Exclusion adjustments & preferences (§ 56(b)(1), § 57(a)(1),(5),(7))
    line2_exclusionAdjustments: Dollars,
    // Line 3: Minimum tax credit NOL deduction (signed; negative reduces line 4)
    line3_mtcnold: Dollars,
    // Estates/trusts override for line 4 (irs-8801-inst-2025::sec::part-i-net-minimum-tax-on-exclusion::b01)
    estateOrTrustLine4Override: Dollars,

    // Form 8801 Line 11 worksheet flags & inputs
    filedForm2555_2024: bool,
    usePartIII_2024: bool,
    // Foreign Earned Income Tax Worksheet (Form 2555) line 3 & line 2c (lines 1-2b missing from packet)
    feitwLine3_2024: Dollars,
    feitwLine2c_2024: Dollars,

    // Part III inputs (2024 maximum capital gains rate computation)
    usedQdCgWorksheet2024: bool,
    part3_line28_qdCgAmt: Dollars,          // QD&CG line 4 / Sch D Tax WS line 13 / 1041 Sch D line 26
    part3_line29_unrecap1250: Dollars,      // 2024 Sch D line 19 (or 1041 Sch D line 18b col 2)
    part3_schDTaxWsLine10: Dollars,         // 2024 Sch D Tax WS line 10 (used when !usedQdCgWorksheet2024)
    part3_line35_ordinaryTaxable: Dollars,  // QD&CG line 5 / Sch D Tax WS line 14 / 1041 Sch D line 27 (floored >= 0)
    part3_line42_ordinaryFor15: Dollars,    // QD&CG line 5 / Sch D Tax WS line 21 / 1041 equiv

    // Line 12 & Line 14 (2024 MTFTCE & 2024 regular tax for AMT comparison)
    line12_mtftce2024: Dollars,             // Minimum tax foreign tax credit on exclusion items
    line14_priorYearRegTax2024: Dollars,    // 2024 Form 6251 line 10 / Schedule I line 53

    // Form 8801 Part II inputs
    line16_priorYearAmt2024: Dollars,       // 2024 Form 6251 line 11 / Schedule I line 54
    line19_priorCarryforward2024: Dollars,  // 2024 Form 8801 line 26
    line20_unallowedQevCredit2024: Dollars, // 2024 unallowed qualified electric vehicle credit

    // 2025 current-year tax limit inputs (Line 22 & Line 23)
    regularTax1040Line16_2025: Dollars,     // 2025 Form 1040 line 16 (or 1041 Sch G lines 1a+1b+1d+1e)
    sch2Line1z_2025: Dollars,               // 2025 Schedule 2 line 1z
    form1040Line19_2025: Dollars,           // 2025 Form 1040 line 19 (or 1041 Sch G 2a)
    sch3CreditsExcl6b6k_2025: Dollars,      // 2025 Schedule 3 lines 1-6z excl. line 6b (MTC) & 6k (Form 8912)
    line23_tentativeMinTax2025: Dollars     // 2025 Form 6251 line 9 / Schedule I line 52
  )

  predicate WellFormedFacts(f: Facts) {
    f.estateOrTrustExemption2024 >= 0 &&
    f.estateOrTrustLine4Override >= 0 &&
    f.feitwLine3_2024 >= 0 &&
    f.feitwLine2c_2024 >= 0 &&
    f.part3_line28_qdCgAmt >= 0 &&
    f.part3_line29_unrecap1250 >= 0 &&
    f.part3_schDTaxWsLine10 >= 0 &&
    f.part3_line35_ordinaryTaxable >= 0 &&
    f.part3_line42_ordinaryFor15 >= 0 &&
    f.line12_mtftce2024 >= 0 &&
    f.line14_priorYearRegTax2024 >= 0 &&
    f.line16_priorYearAmt2024 >= 0 &&
    f.line19_priorCarryforward2024 >= 0 &&
    f.line20_unallowedQevCredit2024 >= 0 &&
    f.regularTax1040Line16_2025 >= 0 &&
    f.sch2Line1z_2025 >= 0 &&
    f.form1040Line19_2025 >= 0 &&
    f.sch3CreditsExcl6b6k_2025 >= 0 &&
    f.line23_tentativeMinTax2025 >= 0
  }

  datatype PartIIIResult = PartIIIResult(
    line27: Dollars,
    line28: Dollars,
    line29: Dollars,
    line30: Dollars,
    line31: Dollars,
    line32: Dollars,
    line33: Dollars,
    line34: Dollars,
    line35: Dollars,
    line36: Dollars,
    line37: Dollars,
    line38: Dollars,
    line39: Dollars,
    line40: Dollars,
    line41: Dollars,
    line42: Dollars,
    line43: Dollars,
    line44: Dollars,
    line45: Dollars,
    line46: Dollars,
    line47: Dollars,
    line48: Dollars,
    line49: Dollars,
    line50: Dollars,
    line51: Dollars,
    line52: Dollars,
    line53: Dollars,
    line54: Dollars,
    line55: Dollars
  )

  datatype PartIResult = PartIResult(
    line4: Dollars,
    line5: Dollars,
    line6: Dollars,
    line7: Dollars,
    line8: Dollars,
    line9: Dollars,
    line10: Dollars,
    line11: Dollars,
    line12: Dollars,
    line13: Dollars,
    line14: Dollars,
    line15: Dollars
  )

  datatype PartIIResult = PartIIResult(
    line16: Dollars,
    line17: Dollars,
    line18: Dollars,      // Signed deferral minimum tax (may be negative per Line 18)
    line19: Dollars,
    line20: Dollars,
    line21: Dollars,      // Signed combined pool (if <= 0, no credit or carryforward)
    available: Dollars,   // Pos(line21)
    line22: Dollars,      // 2025 regular tax minus allowable credits (floored >= 0)
    line23: Dollars,      // 2025 tentative minimum tax
    line24: Dollars,      // Pos(line22 - line23)
    line25: Dollars,      // Allowed minimum tax credit = Min(available, line24)
    line26: Dollars       // Carryforward to 2026 = available - line25
  )

  datatype ReturnSnapshot = ReturnSnapshot(
    // Part I key lines reported on Form 8801
    line4: Dollars,
    line5: Dollars,
    line6: Dollars,
    line7: Dollars,
    line8: Dollars,
    line9: Dollars,
    line10: Dollars,
    line11: Dollars,
    line12: Dollars,
    line13: Dollars,
    line14: Dollars,
    line15: Dollars,
    // Part II lines reported on Form 8801
    line16: Dollars,
    line17: Dollars,
    line18: Dollars,
    line19: Dollars,
    line20: Dollars,
    line21: Dollars,
    line22: Dollars,
    line23: Dollars,
    line24: Dollars,
    line25: Dollars,
    line26: Dollars
  )

  // =========================================================================
  // 4. Clause-Atomic Statutory Functions — Common AMT Bracket Tax (2024)
  // =========================================================================

  // irs-8801-face-2025::sec::face-part-i::b02 (line 11),
  // irs-8801-face-2025::sec::face-part-iii::b02 (line 33),
  // irs-8801-face-2025::sec::face-part-iii-2::b01 (line 54)
  function Clause_53_Amt28Threshold2024(status: FilingStatus, isEstateOrTrust: bool): Dollars {
    if !isEstateOrTrust && status == MFS then AMT_28_THRESHOLD_2024_MFS
    else AMT_28_THRESHOLD_2024_OTHER
  }

  // irs-8801-face-2025::sec::face-part-i::b02 (line 11),
  // irs-8801-face-2025::sec::face-part-iii::b02 (line 33),
  // irs-8801-face-2025::sec::face-part-iii-2::b01 (line 54)
  function Clause_53_Amt28Subtract2024(status: FilingStatus, isEstateOrTrust: bool): Dollars {
    if !isEstateOrTrust && status == MFS then AMT_28_SUBTRACT_2024_MFS
    else AMT_28_SUBTRACT_2024_OTHER
  }

  // irs-8801-face-2025::sec::face-part-i::b02 (line 11 "All others" 26%/28% formula)
  function Clause_53_OrdinaryAmtTax2024(
    amount: Dollars,
    status: FilingStatus,
    isEstateOrTrust: bool
  ): Dollars {
    var thresh := Clause_53_Amt28Threshold2024(status, isEstateOrTrust);
    var sub := Clause_53_Amt28Subtract2024(status, isEstateOrTrust);
    if amount <= 0 then 0
    else if amount <= thresh then RoundRatio(amount * AMT_LOW_RATE_PCT, 100)
    else RoundRatio(amount * AMT_HIGH_RATE_PCT, 100) - sub
  }

  // =========================================================================
  // 5. Clause-Atomic Statutory Functions — Form 8801 Part III (Cap Gains Rates)
  // =========================================================================

  // irs-8801-face-2025::sec::face-part-iii::b02 (line 34)
  function Clause_53_Line34_Cg0Top2024(status: FilingStatus, isEstateOrTrust: bool): Dollars {
    if isEstateOrTrust then CG_0_TOP_2024_ESTATE_TRUST
    else match status {
      case MFJ => CG_0_TOP_2024_MFJ_QSS
      case QSS => CG_0_TOP_2024_MFJ_QSS
      case Single => CG_0_TOP_2024_SINGLE_MFS
      case MFS => CG_0_TOP_2024_SINGLE_MFS
      case HOH => CG_0_TOP_2024_HOH
    }
  }

  // irs-8801-face-2025::sec::face-part-iii::b03 (line 40)
  function Clause_53_Line40_Cg15Top2024(status: FilingStatus, isEstateOrTrust: bool): Dollars {
    if isEstateOrTrust then CG_15_TOP_2024_ESTATE_TRUST
    else match status {
      case Single => CG_15_TOP_2024_SINGLE
      case MFS => CG_15_TOP_2024_MFS
      case MFJ => CG_15_TOP_2024_MFJ_QSS
      case QSS => CG_15_TOP_2024_MFJ_QSS
      case HOH => CG_15_TOP_2024_HOH
    }
  }

  // irs-8801-face-2025::sec::face-part-iii::b01 (lines 27-28),
  // irs-8801-face-2025::sec::face-part-iii::b02 (lines 29-34),
  // irs-8801-face-2025::sec::face-part-iii::b03 (lines 35-41),
  // irs-8801-face-2025::sec::face-part-iii::b04 (line 42),
  // irs-8801-face-2025::sec::face-part-iii-2::b01 (lines 43-55)
  function ComputePartIII(f: Facts, line27Input: Dollars): PartIIIResult {
    var l27 := Pos(line27Input);
    var l28 := Pos(f.part3_line28_qdCgAmt);
    var l29 := if f.usedQdCgWorksheet2024 then 0 else Pos(f.part3_line29_unrecap1250);
    var l30 := if f.usedQdCgWorksheet2024 then l28
               else Min(l28 + l29, Pos(f.part3_schDTaxWsLine10));
    var l31 := Min(l27, l30);
    var l32 := l27 - l31;
    var l33 := Clause_53_OrdinaryAmtTax2024(l32, f.priorStatus2024, f.isEstateOrTrust);
    var l34 := Clause_53_Line34_Cg0Top2024(f.priorStatus2024, f.isEstateOrTrust);
    var l35 := Pos(f.part3_line35_ordinaryTaxable);
    var l36 := Pos(l34 - l35);
    var l37 := Min(l27, l28);
    var l38 := Min(l36, l37);
    var l39 := l37 - l38;
    var l40 := Clause_53_Line40_Cg15Top2024(f.priorStatus2024, f.isEstateOrTrust);
    var l41 := l36;
    var l42 := Pos(f.part3_line42_ordinaryFor15);
    var l43 := l41 + l42;
    var l44 := Pos(l40 - l43);
    var l45 := Min(l39, l44);
    var l46 := RoundRatio(l45 * CG_RATE_15_PCT, 100);
    var l47 := l38 + l45;
    var l48 := if l47 == l27 then 0 else Pos(l37 - l47);
    var l49 := if l47 == l27 then 0 else RoundRatio(l48 * CG_RATE_20_PCT, 100);
    var l50 := if l47 == l27 || l29 == 0 then 0 else l32 + l47 + l48;
    var l51 := if l47 == l27 || l29 == 0 then 0 else Pos(l27 - l50);
    var l52 := if l47 == l27 || l29 == 0 then 0 else RoundRatio(l51 * CG_RATE_25_PCT, 100);
    var l53 := l33 + l46 + l49 + l52;
    var l54 := Clause_53_OrdinaryAmtTax2024(l27, f.priorStatus2024, f.isEstateOrTrust);
    var l55 := Min(l53, l54);
    PartIIIResult(
      l27, l28, l29, l30, l31, l32, l33, l34, l35, l36, l37, l38, l39,
      l40, l41, l42, l43, l44, l45, l46, l47, l48, l49, l50, l51, l52,
      l53, l54, l55
    )
  }

  // =========================================================================
  // 6. Clause-Atomic Statutory Functions — Form 8801 Part I (Exclusion Items)
  // =========================================================================

  // irs-8801-inst-2025::sec::line-4::b01 & irs-8801-face-2025::sec::face-part-i::b01
  // If 2024 status was MFS and line 4 > $875,950: add $66,650 if >= $1,142,550,
  // otherwise add 25% of (line 4 - $875,950).
  function Clause_53_Line4_MfsAddback2024(status: FilingStatus, rawCombined: Dollars): Dollars {
    if status == MFS && rawCombined > MFS_2024_EXTRA_PHASEOUT_THRESHOLD then
      Min(
        RoundRatio((rawCombined - MFS_2024_EXTRA_PHASEOUT_THRESHOLD) * PHASEOUT_RATE_BP, 10000),
        EXEMPTION_2024_MFS
      )
    else
      0
  }

  // irs-8801-face-2025::sec::face-part-i::b01 (line 4) &
  // irs-8801-inst-2025::sec::line-4::b01 &
  // irs-8801-inst-2025::sec::part-i-net-minimum-tax-on-exclusion::b01
  function Clause_53_Line4_ExclusionAmti2024(f: Facts): Dollars {
    if f.isEstateOrTrust then Pos(f.estateOrTrustLine4Override)
    else
      var raw := f.line1_form6251_1_plus_2e + f.line2_exclusionAdjustments + f.line3_mtcnold;
      Pos(raw + Clause_53_Line4_MfsAddback2024(f.priorStatus2024, raw))
  }

  // irs-8801-face-2025::sec::face-part-i::b01 (line 5)
  function Clause_53_Line5_Exemption2024(f: Facts): Dollars {
    if f.isEstateOrTrust then Pos(f.estateOrTrustExemption2024)
    else match f.priorStatus2024 {
      case MFJ => EXEMPTION_2024_MFJ_QSS
      case QSS => EXEMPTION_2024_MFJ_QSS
      case Single => EXEMPTION_2024_SINGLE_HOH
      case HOH => EXEMPTION_2024_SINGLE_HOH
      case MFS => EXEMPTION_2024_MFS
    }
  }

  // irs-8801-face-2025::sec::face-part-i::b01 (line 6)
  function Clause_53_Line6_PhaseoutThreshold2024(f: Facts): Dollars {
    if f.isEstateOrTrust then PHASEOUT_2024_ESTATE_TRUST
    else match f.priorStatus2024 {
      case MFJ => PHASEOUT_2024_MFJ_QSS
      case QSS => PHASEOUT_2024_MFJ_QSS
      case Single => PHASEOUT_2024_SINGLE_HOH_MFS
      case HOH => PHASEOUT_2024_SINGLE_HOH_MFS
      case MFS => PHASEOUT_2024_SINGLE_HOH_MFS
    }
  }

  // irs-8801-face-2025::sec::face-part-i::b01 (line 7)
  function Clause_53_Line7_ExcessOverPhaseout(line4: Dollars, line6: Dollars): Dollars {
    Pos(line4 - line6)
  }

  // irs-8801-face-2025::sec::face-part-i::b01 (line 8: 25% of line 7)
  function Clause_53_Line8_PhaseoutReduction(line7: Dollars): Dollars {
    RoundRatio(Pos(line7) * PHASEOUT_RATE_BP, 10000)
  }

  lemma Line8NonNeg(line7: Dollars)
    ensures Clause_53_Line8_PhaseoutReduction(line7) >= 0
  {
    RoundRatioNonNeg(Pos(line7) * PHASEOUT_RATE_BP, 10000);
  }

  // irs-8801-face-2025::sec::face-part-i::b01 (line 9)
  function Clause_53_Line9_ReducedExemption(line5: Dollars, line8: Dollars): Dollars {
    Pos(line5 - line8)
  }

  // irs-8801-face-2025::sec::face-part-i::b01 (line 10)
  function Clause_53_Line10_TaxableExcess(line4: Dollars, line9: Dollars): Dollars {
    Pos(line4 - line9)
  }

  // irs-8801-face-2025::sec::face-part-i::b02 (line 11),
  // irs-8801-inst-2025::sec::line-11::b01,
  // irs-8801-inst-2025::sec::foreign-earned-income-tax-worksheet-line-11::b02
  function Clause_53_Line11_TaxOnExclusion(f: Facts, line10: Dollars): Dollars {
    if line10 <= 0 then 0
    else if f.filedForm2555_2024 then
      var taxOnFeitw3 :=
        if f.usePartIII_2024 then ComputePartIII(f, f.feitwLine3_2024).line55
        else Clause_53_OrdinaryAmtTax2024(f.feitwLine3_2024, f.priorStatus2024, f.isEstateOrTrust);
      var taxOnFeitw2c :=
        Clause_53_OrdinaryAmtTax2024(f.feitwLine2c_2024, f.priorStatus2024, f.isEstateOrTrust);
      Pos(taxOnFeitw3 - taxOnFeitw2c)
    else if f.usePartIII_2024 then
      ComputePartIII(f, line10).line55
    else
      Clause_53_OrdinaryAmtTax2024(line10, f.priorStatus2024, f.isEstateOrTrust)
  }

  // irs-8801-face-2025::sec::face-part-i::b02 (line 13: subtract line 12 from line 11)
  function Clause_53_Line13_ExclusionTmt(line11: Dollars, line12: Dollars): Dollars {
    line11 - line12
  }

  // irs-8801-face-2025::sec::face-part-i::b02 (line 15: Pos(line 13 - line 14),
  // zero if line 4 <= 0 or line 10 <= 0),
  // usc-26-2025::sec::s53::d (s53(d)(1)(B)(iii) corporate override => 0)
  function Clause_53_Line15_ExclusionNetMinTax(
    isCorp: bool,
    line4: Dollars,
    line10: Dollars,
    line13: Dollars,
    line14: Dollars
  ): Dollars {
    if isCorp && |CORP_EXCLUSION_OVERRIDE.id| > 0 then 0
    else if line4 <= 0 || line10 <= 0 then 0
    else Pos(line13 - line14)
  }

  function ComputePartI(f: Facts): PartIResult {
    var l4 := Clause_53_Line4_ExclusionAmti2024(f);
    var l5 := Clause_53_Line5_Exemption2024(f);
    var l6 := Clause_53_Line6_PhaseoutThreshold2024(f);
    var l7 := Clause_53_Line7_ExcessOverPhaseout(l4, l6);
    var l8 := Clause_53_Line8_PhaseoutReduction(l7);
    var l9 := Clause_53_Line9_ReducedExemption(l5, l8);
    var l10 := Clause_53_Line10_TaxableExcess(l4, l9);
    var l11 := if l4 <= 0 || l10 <= 0 then 0 else Clause_53_Line11_TaxOnExclusion(f, l10);
    var l12 := f.line12_mtftce2024;
    var l13 := if l4 <= 0 || l10 <= 0 then 0 else Clause_53_Line13_ExclusionTmt(l11, l12);
    var l14 := f.line14_priorYearRegTax2024;
    var l15 := Clause_53_Line15_ExclusionNetMinTax(f.isCorporation, l4, l10, l13, l14);
    PartIResult(l4, l5, l6, l7, l8, l9, l10, l11, l12, l13, l14, l15)
  }

  // =========================================================================
  // 7. Clause-Atomic Statutory Functions — Form 8801 Part II (Credit & CF)
  // =========================================================================

  // irs-8801-face-2025::sec::face-part-ii::b01 (line 18) &
  // usc-26-2025::sec::s53::d (s53(d)(1)(B)(i))
  function Clause_53_Line18_DeferralNetMinTax(
    line16: Dollars,
    line17: Dollars,
    mode: Line18NegativeMode
  ): Dollars {
    match mode {
      case SignedAllowNegative => line16 - line17
      case ClampedAtZero => Pos(line16 - line17)
    }
  }

  // irs-8801-face-2025::sec::face-part-ii::b01 (line 21) &
  // usc-26-2025::sec::s53::b
  function Clause_53_Line21_CombinedPool(
    line18: Dollars,
    line19: Dollars,
    line20: Dollars
  ): Dollars {
    line18 + line19 + line20
  }

  // irs-8801-inst-2025::sec::line-21::b01 & usc-26-2025::sec::s53::b ("excess (if any)")
  function Clause_53_AvailableCredit(line21: Dollars): Dollars {
    Pos(line21)
  }

  // irs-8801-inst-2025::sec::line-22::b01 &
  // usc-26-2025::sec::s53::c (s53(c)(1): regular tax reduced by subparts A,B,D,E,F)
  function Clause_53_Line22_RegularTaxAfterCredits(f: Facts): Dollars {
    Pos(
      f.regularTax1040Line16_2025 +
      f.sch2Line1z_2025 -
      f.form1040Line19_2025 -
      f.sch3CreditsExcl6b6k_2025
    )
  }

  // irs-8801-face-2025::sec::face-part-ii::b01 (line 24) &
  // usc-26-2025::sec::s53::c (s53(c): excess of line 22 over tentative min tax)
  function Clause_53_Line24_CreditLimit(line22: Dollars, line23: Dollars): Dollars {
    Pos(line22 - line23)
  }

  // irs-8801-face-2025::sec::face-part-ii::b01 (line 25) &
  // usc-26-2025::sec::s53::a & usc-26-2025::sec::s53::c
  function Clause_53_Line25_AllowedCredit(available: Dollars, line24: Dollars): Dollars {
    Min(available, line24)
  }

  // irs-8801-face-2025::sec::face-part-ii::b01 (line 26)
  function Clause_53_Line26_CarryforwardTo2026(available: Dollars, line25: Dollars): Dollars {
    available - line25
  }

  function ComputePartII(f: Facts, p: Policy, exclusionNetMinTax: Dollars): PartIIResult {
    var l16 := f.line16_priorYearAmt2024;
    var l17 := exclusionNetMinTax;
    var l18 := Clause_53_Line18_DeferralNetMinTax(l16, l17, p.line18Mode);
    var l19 := f.line19_priorCarryforward2024;
    var l20 := f.line20_unallowedQevCredit2024;
    var l21 := Clause_53_Line21_CombinedPool(l18, l19, l20);
    var avail := Clause_53_AvailableCredit(l21);
    var l22 := Clause_53_Line22_RegularTaxAfterCredits(f);
    var l23 := f.line23_tentativeMinTax2025;
    var l24 := Clause_53_Line24_CreditLimit(l22, l23);
    var l25 := Clause_53_Line25_AllowedCredit(avail, l24);
    var l26 := Clause_53_Line26_CarryforwardTo2026(avail, l25);
    PartIIResult(l16, l17, l18, l19, l20, l21, avail, l22, l23, l24, l25, l26)
  }

  // Convenience entry point returning the canonical expected Form 8801 snapshot.
  function ExpectedReturn(f: Facts, p: Policy := DEFAULT_POLICY): ReturnSnapshot {
    var p1 := ComputePartI(f);
    var p2 := ComputePartII(f, p, p1.line15);
    ReturnSnapshot(
      p1.line4, p1.line5, p1.line6, p1.line7, p1.line8, p1.line9,
      p1.line10, p1.line11, p1.line12, p1.line13, p1.line14, p1.line15,
      p2.line16, p2.line17, p2.line18, p2.line19, p2.line20, p2.line21,
      p2.line22, p2.line23, p2.line24, p2.line25, p2.line26
    )
  }

  // =========================================================================
  // 8. Declarative Return-Compliance Predicate & Runtime Checker
  // =========================================================================

  predicate ReturnObeys_IRC_053(
    f: Facts,
    r: ReturnSnapshot,
    p: Policy := DEFAULT_POLICY
  ) {
    var exp := ExpectedReturn(f, p);
    var avail := Clause_53_AvailableCredit(exp.line21);
    r == exp &&
    // Conservation & statutory bounds explicitly restated
    r.line25 + r.line26 == avail &&
    r.line25 >= 0 &&
    r.line26 >= 0 &&
    r.line22 - r.line25 >= r.line23 - Pos(r.line23 - r.line22)
  }

  function CheckEq(
    clause: string,
    reason: string,
    expected: Dollars,
    actual: Dollars
  ): seq<ClauseViolation>
    ensures |CheckEq(clause, reason, expected, actual)| == 0 <==> actual == expected
  {
    if actual == expected then []
    else [ClauseViolation("IRC § 53 (Form 8801)", clause, reason, expected, actual)]
  }

  function CheckCond(
    clause: string,
    reason: string,
    ok: bool,
    expected: Dollars,
    actual: Dollars
  ): seq<ClauseViolation>
    ensures |CheckCond(clause, reason, ok, expected, actual)| == 0 <==> ok
  {
    if ok then []
    else [ClauseViolation("IRC § 53 (Form 8801)", clause, reason, expected, actual)]
  }

  function Check_IRC_053(
    f: Facts,
    r: ReturnSnapshot,
    p: Policy := DEFAULT_POLICY
  ): seq<ClauseViolation>
    ensures |Check_IRC_053(f, r, p)| == 0 ==> ReturnObeys_IRC_053(f, r, p)
  {
    var exp := ExpectedReturn(f, p);
    var avail := Clause_53_AvailableCredit(exp.line21);
    // Part I checks
    CheckEq("8801-L4", "Line 4 exclusion AMTI mismatch", exp.line4, r.line4) +
    CheckEq("8801-L5", "Line 5 2024 AMT exemption mismatch", exp.line5, r.line5) +
    CheckEq("8801-L6", "Line 6 2024 AMT phaseout threshold mismatch", exp.line6, r.line6) +
    CheckEq("8801-L7", "Line 7 excess over phaseout mismatch", exp.line7, r.line7) +
    CheckEq("8801-L8", "Line 8 25% phaseout reduction mismatch", exp.line8, r.line8) +
    CheckEq("8801-L9", "Line 9 reduced exemption mismatch", exp.line9, r.line9) +
    CheckEq("8801-L10", "Line 10 exclusion taxable excess mismatch", exp.line10, r.line10) +
    CheckEq("8801-L11", "Line 11 tax on exclusion taxable excess mismatch", exp.line11, r.line11) +
    CheckEq("8801-L12", "Line 12 MTFTCE mismatch", exp.line12, r.line12) +
    CheckEq("8801-L13", "Line 13 tentative minimum tax on exclusion items mismatch", exp.line13, r.line13) +
    CheckEq("8801-L14", "Line 14 prior-year regular tax mismatch", exp.line14, r.line14) +
    CheckEq("8801-L15", "Line 15 net minimum tax on exclusion items mismatch", exp.line15, r.line15) +
    // Part II checks
    CheckEq("8801-L16", "Line 16 prior-year net minimum tax mismatch", exp.line16, r.line16) +
    CheckEq("8801-L17", "Line 17 exclusion net minimum tax transfer mismatch", exp.line17, r.line17) +
    CheckEq("8801-L18", "Line 18 adjusted net minimum tax (deferral) mismatch", exp.line18, r.line18) +
    CheckEq("8801-L19", "Line 19 prior-year credit carryforward mismatch", exp.line19, r.line19) +
    CheckEq("8801-L20", "Line 20 unallowed QEV credit mismatch", exp.line20, r.line20) +
    CheckEq("8801-L21", "Line 21 combined minimum tax credit pool mismatch", exp.line21, r.line21) +
    CheckEq("8801-L22", "Line 22 2025 regular tax minus allowable credits mismatch", exp.line22, r.line22) +
    CheckEq("8801-L23", "Line 23 2025 tentative minimum tax mismatch", exp.line23, r.line23) +
    CheckEq("8801-L24", "Line 24 current-year credit limit mismatch", exp.line24, r.line24) +
    CheckEq("8801-L25", "Line 25 allowed minimum tax credit mismatch", exp.line25, r.line25) +
    CheckEq("8801-L26", "Line 26 credit carryforward to 2026 mismatch", exp.line26, r.line26) +
    // Explicit conservation check
    CheckCond(
      "8801-CONSERVATION",
      "Allowed credit (line 25) + carryforward (line 26) must equal available credit (Pos(line 21))",
      r.line25 + r.line26 == avail,
      avail,
      r.line25 + r.line26
    )
  }

  // =========================================================================
  // 9. Machine-Checked Z3 Theorems (Soundness, Uniqueness, Bounds, Conflicts)
  // =========================================================================

  // Theorem 1 — Soundness of Check_IRC_053 (also verified via postcondition)
  lemma CheckSoundness(f: Facts, r: ReturnSnapshot, p: Policy)
    ensures |Check_IRC_053(f, r, p)| == 0 ==> ReturnObeys_IRC_053(f, r, p)
  {}

  // Theorem 2 — Uniqueness (no loophole: at most one valid ReturnSnapshot)
  lemma ReturnUniqueness(f: Facts, r1: ReturnSnapshot, r2: ReturnSnapshot, p: Policy)
    requires ReturnObeys_IRC_053(f, r1, p) && ReturnObeys_IRC_053(f, r2, p)
    ensures r1 == r2
  {}

  // Theorem 3 — Exact Conservation Invariant (allowed + carryforward == available)
  lemma CreditConservation(f: Facts, p: Policy)
    ensures
      var r := ExpectedReturn(f, p);
      var avail := Clause_53_AvailableCredit(r.line21);
      r.line25 + r.line26 == avail &&
      0 <= r.line25 <= avail &&
      0 <= r.line26 <= avail
  {}

  // Helper bounds for Part I and Part II so Z3 checks each part cleanly
  lemma {:isolate_assertions} PartINonNegBounds(f: Facts)
    requires WellFormedFacts(f)
    ensures
      var p1 := ComputePartI(f);
      p1.line4 >= 0 && p1.line5 >= 0 && p1.line6 >= 0 &&
      p1.line7 >= 0 && p1.line8 >= 0 && p1.line9 >= 0 &&
      p1.line10 >= 0 && p1.line15 >= 0
  {
    var p1 := ComputePartI(f);
    Line8NonNeg(p1.line7);
  }

  lemma PartIINonNegBounds(f: Facts, p: Policy, exclTax: Dollars)
    requires WellFormedFacts(f)
    ensures
      var p2 := ComputePartII(f, p, exclTax);
      p2.line22 >= 0 && p2.line24 >= 0 &&
      p2.line25 >= 0 && p2.line26 >= 0 &&
      p2.line25 <= p2.line24 &&
      p2.line25 <= p2.line22 &&
      (p2.line21 <= 0 ==> p2.line25 == 0 && p2.line26 == 0)
  {}

  // Theorem 4 — Non-negativity and Statutory Bounds across Part I & Part II
  lemma StatutoryBounds(f: Facts, p: Policy)
    requires WellFormedFacts(f)
    ensures
      var r := ExpectedReturn(f, p);
      r.line4 >= 0 && r.line5 >= 0 && r.line6 >= 0 &&
      r.line7 >= 0 && r.line8 >= 0 && r.line9 >= 0 &&
      r.line10 >= 0 && r.line15 >= 0 &&
      r.line22 >= 0 && r.line24 >= 0 &&
      r.line25 >= 0 && r.line26 >= 0 &&
      r.line25 <= r.line24 &&
      r.line25 <= r.line22 &&
      (r.line21 <= 0 ==> r.line25 == 0 && r.line26 == 0)
  {
    PartINonNegBounds(f);
    var p1 := ComputePartI(f);
    PartIINonNegBounds(f, p, p1.line15);
  }

  // Theorem 5 — Tentative Minimum Tax Floor (§ 53(c)):
  // Whenever regular tax after credits (line 22) is at or above tentative minimum
  // tax (line 23), applying the credit NEVER reduces net regular tax below TMT.
  // And whenever line 22 <= line 23, the allowed credit is strictly 0.
  lemma TmtFloor(f: Facts, p: Policy)
    requires WellFormedFacts(f)
    ensures
      var r := ExpectedReturn(f, p);
      (r.line22 >= r.line23 ==> r.line22 - r.line25 >= r.line23) &&
      (r.line22 <= r.line23 ==> r.line25 == 0 && r.line26 == Clause_53_AvailableCredit(r.line21))
  {}

  // Theorem 6 — Double-Floor Identity for Line 22 / Line 24:
  // For any non-negative TMT, Pos(Pos(x) - tmt) == Pos(x - tmt).
  lemma DoubleFloorIdentity(x: Dollars, tmt: Dollars)
    requires tmt >= 0
    ensures Pos(Pos(x) - tmt) == Pos(x - tmt)
  {}

  // Theorem 7 — Corporate Override (§ 53(d)(1)(B)(iii)):
  // For a corporation, exclusion items never reduce the prior-year AMT credit;
  // line 15 is 0 and line 18 equals the full prior-year net minimum tax (line 16).
  lemma CorporateGetsFullPriorAmt(f: Facts, p: Policy)
    requires f.isCorporation && f.line16_priorYearAmt2024 >= 0
    ensures
      var r := ExpectedReturn(f, p);
      r.line15 == 0 &&
      r.line17 == 0 &&
      r.line18 == f.line16_priorYearAmt2024
  {}

  // Theorem 8 — Continuous Kink at 2024 26%/28% AMT Bracket Threshold:
  // At exactly $232,600 (non-MFS) and $116,300 (MFS), the 26% and 28%-minus-offset
  // branches produce the exact same dollar amount.
  lemma Amt28BracketKinkContinuous()
    ensures
      RoundRatio(AMT_28_THRESHOLD_2024_OTHER * AMT_LOW_RATE_PCT, 100) ==
        RoundRatio(AMT_28_THRESHOLD_2024_OTHER * AMT_HIGH_RATE_PCT, 100) - AMT_28_SUBTRACT_2024_OTHER &&
      RoundRatio(AMT_28_THRESHOLD_2024_MFS * AMT_LOW_RATE_PCT, 100) ==
        RoundRatio(AMT_28_THRESHOLD_2024_MFS * AMT_HIGH_RATE_PCT, 100) - AMT_28_SUBTRACT_2024_MFS
  {}

  // Theorem 9 — Part III Never Exceeds Ordinary AMT Tax (Line 55 <= Line 54)
  lemma PartIIICappedByOrdinaryTax(f: Facts, line27Input: Dollars)
    ensures
      var p3 := ComputePartIII(f, line27Input);
      p3.line55 <= p3.line54 &&
      p3.line55 <= p3.line53
  {}

  // Theorem 10 — Line 18 RuleChoice Boundary Proof (CONFLICTS.md Scenario 2):
  // Whenever prior-year actual AMT >= exclusion net minimum tax (no negative
  // deferral reversal), SignedAllowNegative and ClampedAtZero agree identically.
  lemma Line18PoliciesAgreeWhenDeferralNonNeg(f: Facts)
    requires ComputePartI(f).line15 <= f.line16_priorYearAmt2024
    ensures
      ExpectedReturn(f, Policy(SignedAllowNegative)) ==
      ExpectedReturn(f, Policy(ClampedAtZero))
  {}

  // Theorem 11 — Line 18 RuleChoice Divergence Proof (CONFLICTS.md Scenario 2):
  // Concrete negative-deferral-reversal case (line 16 < line 17 with carryforward > 0)
  // where SignedAllowNegative and ClampedAtZero produce strictly different line 18,
  // line 21, line 25, and line 26 values.
  lemma Line18PoliciesDivergeOnNegativeDeferral()
    ensures
      exists f: Facts ::
        WellFormedFacts(f) &&
        var rSigned := ExpectedReturn(f, Policy(SignedAllowNegative));
        var rClamped := ExpectedReturn(f, Policy(ClampedAtZero));
        rSigned.line18 < 0 &&
        rClamped.line18 == 0 &&
        rSigned.line21 < rClamped.line21 &&
        rSigned.line25 < rClamped.line25
  {
    // Single taxpayer in 2024 with exclusion AMTI = $200,000 (exemption $85,700 ->
    // line 10 = $114,300 -> 26% tax = $29,718; regular tax = $20,000 -> line 15 = $9,718).
    // Actual 2024 AMT (line 16) = $4,718 (e.g., $5,000 negative ISO deferral reversal).
    // Prior carryforward (line 19) = $10,000; 2025 credit limit (line 24) = $20,000.
    //   SignedAllowNegative: line 18 = -$5,000, line 21 = $5,000, line 25 = $5,000.
    //   ClampedAtZero:       line 18 = $0,      line 21 = $10,000, line 25 = $10,000.
    var negDeferralCase := Facts(
      priorStatus2024 := Single,
      isEstateOrTrust := false,
      isCorporation := false,
      estateOrTrustExemption2024 := 0,
      line1_form6251_1_plus_2e := 170_000,
      line2_exclusionAdjustments := 30_000,
      line3_mtcnold := 0,
      estateOrTrustLine4Override := 0,
      filedForm2555_2024 := false,
      usePartIII_2024 := false,
      feitwLine3_2024 := 0,
      feitwLine2c_2024 := 0,
      usedQdCgWorksheet2024 := false,
      part3_line28_qdCgAmt := 0,
      part3_line29_unrecap1250 := 0,
      part3_schDTaxWsLine10 := 0,
      part3_line35_ordinaryTaxable := 0,
      part3_line42_ordinaryFor15 := 0,
      line12_mtftce2024 := 0,
      line14_priorYearRegTax2024 := 20_000,
      line16_priorYearAmt2024 := 4_718,
      line19_priorCarryforward2024 := 10_000,
      line20_unallowedQevCredit2024 := 0,
      regularTax1040Line16_2025 := 40_000,
      sch2Line1z_2025 := 0,
      form1040Line19_2025 := 0,
      sch3CreditsExcl6b6k_2025 := 0,
      line23_tentativeMinTax2025 := 20_000
    );
    var rSigned := ExpectedReturn(negDeferralCase, Policy(SignedAllowNegative));
    var rClamped := ExpectedReturn(negDeferralCase, Policy(ClampedAtZero));
    assert WellFormedFacts(negDeferralCase);
    assert rSigned.line15 == 9_718;
    assert rSigned.line18 == -5_000;
    assert rClamped.line18 == 0;
    assert rSigned.line21 == 5_000;
    assert rClamped.line21 == 10_000;
    assert rSigned.line25 == 5_000;
    assert rClamped.line25 == 10_000;
  }

  // Theorem 12 — Monotonicity in Prior Carryforward:
  // Increasing prior unused carryforward (line 19) never decreases either the
  // allowed credit (line 25) or the carryforward to next year (line 26).
  lemma MonotoneInCarryforward(f1: Facts, f2: Facts, p: Policy)
    requires f2 == f1.(line19_priorCarryforward2024 := f2.line19_priorCarryforward2024)
    requires f1.line19_priorCarryforward2024 <= f2.line19_priorCarryforward2024
    ensures
      var r1 := ExpectedReturn(f1, p);
      var r2 := ExpectedReturn(f2, p);
      r1.line25 <= r2.line25 &&
      r1.line26 <= r2.line26
  {}

  // Theorem 13 — Form 8801 Line 4 MFS Add-Back Exactness & Cap (irs-8801-inst-2025::sec::line-4::b01):
  // Verifies the verbatim IRS example ($895,950 -> +$5,000 -> $900,950), the $66,650 cap
  // at $1,142,550+, and the [0, $66,650] bounds for all combined amounts.
  lemma Line4MfsAddbackBounds(status: FilingStatus, rawCombined: Dollars)
    ensures Clause_53_Line4_MfsAddback2024(MFS, 895_950) == 5_000
    ensures rawCombined >= MFS_2024_EXTRA_PHASEOUT_CAP_START ==>
            Clause_53_Line4_MfsAddback2024(MFS, rawCombined) == EXEMPTION_2024_MFS
    ensures 0 <= Clause_53_Line4_MfsAddback2024(status, rawCombined) <= EXEMPTION_2024_MFS
  {
    if status == MFS && rawCombined > MFS_2024_EXTRA_PHASEOUT_THRESHOLD {
      RoundRatioNonNeg((rawCombined - MFS_2024_EXTRA_PHASEOUT_THRESHOLD) * PHASEOUT_RATE_BP, 10000);
    }
    if rawCombined >= MFS_2024_EXTRA_PHASEOUT_CAP_START {
      RoundRatioMonotone(
        (MFS_2024_EXTRA_PHASEOUT_CAP_START - MFS_2024_EXTRA_PHASEOUT_THRESHOLD) * PHASEOUT_RATE_BP,
        (rawCombined - MFS_2024_EXTRA_PHASEOUT_THRESHOLD) * PHASEOUT_RATE_BP,
        10000
      );
      assert RoundRatio(266_600 * PHASEOUT_RATE_BP, 10000) == EXEMPTION_2024_MFS;
    }
  }

  // =========================================================================
  // 10. Statutory Subdivision Coverage & Citation Traceability
  // =========================================================================

  function ClauseCitations(): seq<TaxCore.ClauseCitation> {
    [
      ClauseCitation("Clause_53_Amt28Threshold2024", [IrsSourceIds.CORPUS_irs_8801_face_2025__face_part_i__b02, IrsSourceIds.CORPUS_irs_8801_face_2025__face_part_iii__b02, IrsSourceIds.CORPUS_irs_8801_face_2025__face_part_iii_2__b01]),
      ClauseCitation("Clause_53_Amt28Subtract2024", [IrsSourceIds.CORPUS_irs_8801_face_2025__face_part_i__b02, IrsSourceIds.CORPUS_irs_8801_face_2025__face_part_iii__b02, IrsSourceIds.CORPUS_irs_8801_face_2025__face_part_iii_2__b01]),
      ClauseCitation("Clause_53_OrdinaryAmtTax2024", [IrsSourceIds.CORPUS_irs_8801_face_2025__face_part_i__b02]),
      ClauseCitation("Clause_53_Line34_Cg0Top2024", [IrsSourceIds.CORPUS_irs_8801_face_2025__face_part_iii__b02]),
      ClauseCitation("Clause_53_Line40_Cg15Top2024", [IrsSourceIds.CORPUS_irs_8801_face_2025__face_part_iii__b03]),
      ClauseCitation("Clause_53_Line4_MfsAddback2024", [IrsSourceIds.USC_s53__d, IrsSourceIds.CORPUS_irs_8801_face_2025__face_part_i__b01, IrsSourceIds.CORPUS_irs_8801_inst_2025__line_4__b01]),
      ClauseCitation("Clause_53_Line4_ExclusionAmti2024", [IrsSourceIds.USC_s53__d, IrsSourceIds.CORPUS_irs_8801_face_2025__face_part_i__b01, IrsSourceIds.CORPUS_irs_8801_inst_2025__line_4__b01, IrsSourceIds.CORPUS_irs_8801_inst_2025__part_i_net_minimum_tax_on_exclusion__b01]),
      ClauseCitation("Clause_53_Line5_Exemption2024", [IrsSourceIds.CORPUS_irs_8801_face_2025__face_part_i__b01]),
      ClauseCitation("Clause_53_Line6_PhaseoutThreshold2024", [IrsSourceIds.CORPUS_irs_8801_face_2025__face_part_i__b01]),
      ClauseCitation("Clause_53_Line7_ExcessOverPhaseout", [IrsSourceIds.CORPUS_irs_8801_face_2025__face_part_i__b01]),
      ClauseCitation("Clause_53_Line8_PhaseoutReduction", [IrsSourceIds.CORPUS_irs_8801_face_2025__face_part_i__b01]),
      ClauseCitation("Clause_53_Line9_ReducedExemption", [IrsSourceIds.CORPUS_irs_8801_face_2025__face_part_i__b01]),
      ClauseCitation("Clause_53_Line10_TaxableExcess", [IrsSourceIds.CORPUS_irs_8801_face_2025__face_part_i__b01]),
      ClauseCitation("Clause_53_Line11_TaxOnExclusion", [IrsSourceIds.CORPUS_irs_8801_face_2025__face_part_i__b02, IrsSourceIds.CORPUS_irs_8801_inst_2025__line_11__b01, IrsSourceIds.CORPUS_irs_8801_inst_2025__foreign_earned_income_tax_worksheet_line_11__b02]),
      ClauseCitation("Clause_53_Line13_ExclusionTmt", [IrsSourceIds.CORPUS_irs_8801_face_2025__face_part_i__b02]),
      ClauseCitation("Clause_53_Line15_ExclusionNetMinTax", [IrsSourceIds.USC_s53__d, IrsSourceIds.CORPUS_irs_8801_face_2025__face_part_i__b02]),
      ClauseCitation("Clause_53_Line18_DeferralNetMinTax", [IrsSourceIds.USC_s53__d, IrsSourceIds.CORPUS_irs_8801_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_53_Line21_CombinedPool", [IrsSourceIds.USC_s53__b, IrsSourceIds.CORPUS_irs_8801_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_53_AvailableCredit", [IrsSourceIds.USC_s53__b, IrsSourceIds.CORPUS_irs_8801_inst_2025__line_21__b01]),
      ClauseCitation("Clause_53_Line22_RegularTaxAfterCredits", [IrsSourceIds.USC_s53__c, IrsSourceIds.CORPUS_irs_8801_inst_2025__line_22__b01]),
      ClauseCitation("Clause_53_Line24_CreditLimit", [IrsSourceIds.USC_s53__c, IrsSourceIds.CORPUS_irs_8801_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_53_Line25_AllowedCredit", [IrsSourceIds.USC_s53__a, IrsSourceIds.USC_s53__c, IrsSourceIds.CORPUS_irs_8801_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_53_Line26_CarryforwardTo2026", [IrsSourceIds.USC_s53__b, IrsSourceIds.CORPUS_irs_8801_face_2025__face_part_ii__b01])
    ]
  }

  function Coverage(): TaxCore.ModuleCoverage {
    ModuleCoverage(
      "IRC_053_PriorYearAmtCredit",
      [IrsSourceIds.SEC_USC_s53],
      ClauseCitations(),
      [
        OutOfScopeBlock(IrsSourceIds.USC_s53__e, "Corporate alternative minimum tax (CAMT) credit rules for applicable corporations (Form 8827) are outside individual Form 8801 scope.")
      ]
    )
  }
}
