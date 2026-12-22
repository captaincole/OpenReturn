/*
 * OpenReturn Statute-Up Return Checker — Tax Year 2025
 * IRC § 3101(b)(2) & § 1401(b)(2) — 0.9% Additional Medicare Tax (Form 8959)
 *
 * Blind translation from:
 *   formal/dafny/packets/IRC_3101_AdditionalMedicare.md
 * All dollar amounts are exact integers (`Dollars`); rates use `RoundRatio`.
 */

include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"

module IRC_3101_AdditionalMedicare {
  import opened TaxCore
  import IrsSourceIds

  const STATUTE_ID: string := "IRC-3101-1401-Form8959-2025"

  // ---------------------------------------------------------------------------
  // Typed inputs and completed return snapshot
  // ---------------------------------------------------------------------------

  datatype Facts = Facts(
    filingStatus: FilingStatus,
    w2Box5MedicareWages: Dollars,       // Form 8959 line 1 (W-2 box 5)
    form4137UnreportedTips: Dollars,    // Form 8959 line 2 (Form 4137 line 6)
    form8919Wages: Dollars,             // Form 8959 line 3 (Form 8919 line 6)
    scheduleSeIncome: Dollars,          // Form 8959 line 8 (Sch SE Part I line 6; may be < 0)
    rrtaCompensation: Dollars,          // Form 8959 line 14 (W-2 box 14 RRTA)
    w2Box6MedicareTaxWithheld: Dollars, // Form 8959 line 19 (W-2 box 6)
    rrtaAddlMedicareWithheld: Dollars   // Form 8959 line 23 (W-2 box 14 withheld)
  )

  datatype ReturnSnapshot = ReturnSnapshot(
    line4TotalMedicareWages: Dollars,
    line5Threshold: Dollars,
    line6ExcessMedicareWages: Dollars,
    line7MedicareWageAddlTax: Dollars,
    line8NonNegSeIncome: Dollars,
    line11RemainingSeThreshold: Dollars,
    line12TaxableSeIncome: Dollars,
    line13SeAddlTax: Dollars,
    line16ExcessRrtaComp: Dollars,
    line17RrtaAddlTax: Dollars,
    line18TotalAddlMedicareTax: Dollars,
    line21RegularMedicareWithheld: Dollars,
    line22WageAddlWithholding: Dollars,
    line24TotalAddlWithholding: Dollars
  )

  // ---------------------------------------------------------------------------
  // Shared statutory thresholds & 0.9% rate
  // ---------------------------------------------------------------------------

  // Threshold amount under IRC § 3101(b)(2)(A)–(C). Not indexed for inflation.
  // Source: usc-26-2025::sec::s3101::b
  //         irs-8959-inst-2025::sec::threshold-amounts-for-additional-medicare-tax::b01
  //         irs-8959-face-2025::sec::face-part-i::b01
  function Clause_3101b2_Threshold(fs: FilingStatus): Dollars {
    match fs
    case MFJ => 250000
    case MFS => 125000 // ½ of $250,000 joint threshold
    case Single => 200000
    case HOH => 200000
    case QSS => 200000
  }

  // Threshold amount under IRC § 1401(b)(2)(A)(i)–(iii). Identical schedule.
  // Source: usc-26-2025::sec::s1401::b
  //         irs-8959-face-2025::sec::face-part-ii::b01
  function Clause_1401b2A_Threshold(fs: FilingStatus): Dollars {
    Clause_3101b2_Threshold(fs)
  }

  // 0.9% Additional Medicare Tax rate applied to excess base.
  // Source: usc-26-2025::sec::s3101::b, usc-26-2025::sec::s1401::b
  //         irs-8959-inst-2025::sec::line-7::b01, irs-8959-inst-2025::sec::line-13::b01
  function Clause_3101b2_AdditionalRate(excess: Dollars): Dollars {
    RoundRatio(9 * excess, 1000)
  }

  // ---------------------------------------------------------------------------
  // Part I — Additional Medicare Tax on Medicare Wages (IRC § 3101(b)(2))
  // ---------------------------------------------------------------------------

  // Form 8959 line 4: sum of W-2 box 5 wages, Form 4137 tips, and Form 8919 wages.
  // Source: irs-8959-face-2025::sec::face-part-i::b01
  //         irs-8959-inst-2025::sec::who-must-file::b01
  function Clause_3101b2_Line4TotalMedicareWages(f: Facts): Dollars {
    f.w2Box5MedicareWages + f.form4137UnreportedTips + f.form8919Wages
  }

  // Form 8959 line 6: Medicare wages in excess of filing-status threshold, floored at 0.
  // Source: usc-26-2025::sec::s3101::b
  //         irs-8959-face-2025::sec::face-part-i::b01
  function Clause_3101b2_Line6ExcessWages(f: Facts): Dollars {
    Pos(Clause_3101b2_Line4TotalMedicareWages(f) - Clause_3101b2_Threshold(f.filingStatus))
  }

  // Form 8959 line 7: 0.9% of line 6 excess Medicare wages.
  // Source: usc-26-2025::sec::s3101::b
  //         irs-8959-face-2025::sec::face-part-i::b01
  //         irs-8959-inst-2025::sec::line-7::b01
  function Clause_3101b2_Line7Part1Tax(f: Facts): Dollars {
    Clause_3101b2_AdditionalRate(Clause_3101b2_Line6ExcessWages(f))
  }

  // ---------------------------------------------------------------------------
  // Part II — Additional Medicare Tax on Self-Employment Income (IRC § 1401(b)(2))
  // ---------------------------------------------------------------------------

  // Form 8959 line 8: Schedule SE Part I line 6; self-employment losses are treated as 0.
  // Source: irs-8959-face-2025::sec::face-part-ii::b01
  //         irs-8959-inst-2025::sec::additional-medicare-tax-a-0-9-additional-medicare::b01
  //         irs-8959-inst-2025::sec::who-must-file::b01
  function Clause_1401b2_Line8NonNegSeIncome(f: Facts): Dollars {
    Pos(f.scheduleSeIncome)
  }

  // Scrivener's error override:
  // Verbatim IRC § 1401(b)(2)(B) cites "section 3121(b)(2)" (domestic service definition)
  // where Congress meant "section 3101(b)(2)" (Medicare wages).
  const SCRIVENER_1401B2B_OVERRIDE: RuleOverride := RuleOverride(
    id             := "1401B2B-SCRIVENER-3101",
    baseSource     := IrsSourceIds.USC_s1401__b,
    overrideSource := IrsSourceIds.CORPUS_irs_8959_inst_2025__amounts_subject_to_additional__b02,
    whenDesc       := "always (reducing SE Additional Medicare threshold by Medicare wages)",
    reason         := "Drafting typo in IRC 1401(b)(2)(B) cites 3121(b)(2) instead of 3101(b)(2); Treas. Reg. 1.1401-1(d)(2)(i) and Form 8959 line 10 use total Medicare wages (line 4)."
  )

  function ConflictRecord(): RuleConflictRecord {
    RuleConflictRecord(
      id             := SCRIVENER_1401B2B_OVERRIDE.id,
      moduleName     := "IRC_3101_AdditionalMedicare",
      kind           := "scrivener",
      chosenLabel    := "Use § 3101(b)(2) Medicare wages (Form 8959 L10)",
      rejectedLabel  := "Literal § 1401(b)(2)(B) cross-ref to § 3121(b)(2)",
      chosenSource   := SCRIVENER_1401B2B_OVERRIDE.overrideSource,
      rejectedSource := SCRIVENER_1401B2B_OVERRIDE.baseSource,
      whenScope      := SCRIVENER_1401B2B_OVERRIDE.whenDesc,
      reason         := SCRIVENER_1401B2B_OVERRIDE.reason
    )
  }

  // Form 8959 line 11: threshold reduced (not below zero) by Medicare wages (line 4).
  // Governed by SCRIVENER_1401B2B_OVERRIDE.
  function Clause_1401b2B_Line11RemainingThreshold(f: Facts): Dollars {
    var _ := SCRIVENER_1401B2B_OVERRIDE;
    Pos(Clause_1401b2A_Threshold(f.filingStatus) - Clause_3101b2_Line4TotalMedicareWages(f))
  }

  // Form 8959 line 12: self-employment income above the remaining threshold, floored at 0.
  // Source: usc-26-2025::sec::s1401::b
  //         irs-8959-face-2025::sec::face-part-ii::b01
  function Clause_1401b2A_Line12TaxableSeIncome(f: Facts): Dollars {
    Pos(Clause_1401b2_Line8NonNegSeIncome(f) - Clause_1401b2B_Line11RemainingThreshold(f))
  }

  // Form 8959 line 13: 0.9% of line 12 taxable self-employment income.
  // Source: usc-26-2025::sec::s1401::b
  //         irs-8959-face-2025::sec::face-part-ii::b01
  //         irs-8959-inst-2025::sec::line-13::b01
  function Clause_1401b2A_Line13Part2Tax(f: Facts): Dollars {
    Clause_3101b2_AdditionalRate(Clause_1401b2A_Line12TaxableSeIncome(f))
  }

  // ---------------------------------------------------------------------------
  // Part III — Railroad Retirement Tax Act (RRTA) Compensation
  // ---------------------------------------------------------------------------

  // Form 8959 line 16: RRTA compensation separately compared to filing-status threshold
  // (no coordination with Medicare wages or SE income).
  // Source: irs-8959-face-2025::sec::face-part-iii::b01
  //         irs-8959-inst-2025::sec::amounts-subject-to-additional::b02
  //         irs-8959-inst-2025::sec::amounts-subject-to-additional::b05
  //         irs-8959-inst-2025::sec::amounts-subject-to-additional::b06
  function Clause_3101_RRTA_Line16ExcessComp(f: Facts): Dollars {
    Pos(f.rrtaCompensation - Clause_3101b2_Threshold(f.filingStatus))
  }

  // Form 8959 line 17: 0.9% of line 16 excess RRTA compensation.
  // Source: irs-8959-face-2025::sec::face-part-iii::b01
  function Clause_3101_RRTA_Line17Part3Tax(f: Facts): Dollars {
    Clause_3101b2_AdditionalRate(Clause_3101_RRTA_Line16ExcessComp(f))
  }

  // ---------------------------------------------------------------------------
  // Part IV — Total Additional Medicare Tax (Form 8959 line 18)
  // ---------------------------------------------------------------------------

  // Form 8959 line 18: sum of Part I (line 7), Part II (line 13), and Part III (line 17).
  // Source: irs-8959-face-2025::sec::face-part-iv::b01
  function Clause_3101_Line18TotalTax(f: Facts): Dollars {
    Clause_3101b2_Line7Part1Tax(f)
      + Clause_1401b2A_Line13Part2Tax(f)
      + Clause_3101_RRTA_Line17Part3Tax(f)
  }

  // ---------------------------------------------------------------------------
  // Part V — Withholding Reconciliation (Form 8959 lines 19–24)
  // ---------------------------------------------------------------------------

  // Form 8959 line 21: regular 1.45% Medicare tax on line 20 (W-2 box 5, line 1 only).
  // Source: usc-26-2025::sec::s3101::b (paragraph (1): 1.45 percent)
  //         irs-8959-face-2025::sec::face-part-v::b01
  function Clause_3101b1_Line21RegularMedicareTax(f: Facts): Dollars {
    RoundRatio(145 * f.w2Box5MedicareWages, 10000)
  }

  // Form 8959 line 22: Additional Medicare Tax withheld on Medicare wages, floored at 0.
  // Source: irs-8959-face-2025::sec::face-part-v::b01
  function Clause_3101_Line22WageAddlWithheld(f: Facts): Dollars {
    Pos(f.w2Box6MedicareTaxWithheld - Clause_3101b1_Line21RegularMedicareTax(f))
  }

  // Form 8959 line 24: total Additional Medicare Tax withholding (lines 22 + 23).
  // Source: irs-8959-face-2025::sec::face-part-v::b01
  function Clause_3101_Line24TotalAddlWithheld(f: Facts): Dollars {
    Clause_3101_Line22WageAddlWithheld(f) + f.rrtaAddlMedicareWithheld
  }

  // ---------------------------------------------------------------------------
  // Declarative compliance predicate & runtime checker with soundness proof
  // ---------------------------------------------------------------------------

  predicate ReturnObeys_IRC_3101(f: Facts, r: ReturnSnapshot) {
    && r.line4TotalMedicareWages == Clause_3101b2_Line4TotalMedicareWages(f)
    && r.line5Threshold == Clause_3101b2_Threshold(f.filingStatus)
    && r.line6ExcessMedicareWages == Clause_3101b2_Line6ExcessWages(f)
    && r.line7MedicareWageAddlTax == Clause_3101b2_Line7Part1Tax(f)
    && r.line8NonNegSeIncome == Clause_1401b2_Line8NonNegSeIncome(f)
    && r.line11RemainingSeThreshold == Clause_1401b2B_Line11RemainingThreshold(f)
    && r.line12TaxableSeIncome == Clause_1401b2A_Line12TaxableSeIncome(f)
    && r.line13SeAddlTax == Clause_1401b2A_Line13Part2Tax(f)
    && r.line16ExcessRrtaComp == Clause_3101_RRTA_Line16ExcessComp(f)
    && r.line17RrtaAddlTax == Clause_3101_RRTA_Line17Part3Tax(f)
    && r.line18TotalAddlMedicareTax == Clause_3101_Line18TotalTax(f)
    && r.line21RegularMedicareWithheld == Clause_3101b1_Line21RegularMedicareTax(f)
    && r.line22WageAddlWithholding == Clause_3101_Line22WageAddlWithheld(f)
    && r.line24TotalAddlWithholding == Clause_3101_Line24TotalAddlWithheld(f)
  }

  function CheckEq(
    clause: string,
    reason: string,
    expected: Dollars,
    actual: Dollars
  ): seq<ClauseViolation>
    ensures |CheckEq(clause, reason, expected, actual)| == 0 <==> expected == actual
  {
    if expected == actual then []
    else [ClauseViolation(STATUTE_ID, clause, reason, expected, actual)]
  }

  function Check_IRC_3101(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_IRC_3101(f, r)| == 0 ==> ReturnObeys_IRC_3101(f, r)
  {
    CheckEq(
      "Clause_3101b2_Line4TotalMedicareWages",
      "Form 8959 line 4 must equal W-2 box 5 + Form 4137 line 6 + Form 8919 line 6",
      Clause_3101b2_Line4TotalMedicareWages(f),
      r.line4TotalMedicareWages
    )
    + CheckEq(
      "Clause_3101b2_Threshold",
      "Form 8959 threshold must match filing status ($250k MFJ / $125k MFS / $200k other)",
      Clause_3101b2_Threshold(f.filingStatus),
      r.line5Threshold
    )
    + CheckEq(
      "Clause_3101b2_Line6ExcessWages",
      "Form 8959 line 6 must equal max(0, line 4 - threshold)",
      Clause_3101b2_Line6ExcessWages(f),
      r.line6ExcessMedicareWages
    )
    + CheckEq(
      "Clause_3101b2_Line7Part1Tax",
      "Form 8959 line 7 must equal 0.9% of line 6 (half-up rounded)",
      Clause_3101b2_Line7Part1Tax(f),
      r.line7MedicareWageAddlTax
    )
    + CheckEq(
      "Clause_1401b2_Line8NonNegSeIncome",
      "Form 8959 line 8 must floor Schedule SE loss at 0",
      Clause_1401b2_Line8NonNegSeIncome(f),
      r.line8NonNegSeIncome
    )
    + CheckEq(
      "Clause_1401b2B_Line11RemainingThreshold",
      "Form 8959 line 11 must equal max(0, threshold - line 4)",
      Clause_1401b2B_Line11RemainingThreshold(f),
      r.line11RemainingSeThreshold
    )
    + CheckEq(
      "Clause_1401b2A_Line12TaxableSeIncome",
      "Form 8959 line 12 must equal max(0, line 8 - line 11)",
      Clause_1401b2A_Line12TaxableSeIncome(f),
      r.line12TaxableSeIncome
    )
    + CheckEq(
      "Clause_1401b2A_Line13Part2Tax",
      "Form 8959 line 13 must equal 0.9% of line 12 (half-up rounded)",
      Clause_1401b2A_Line13Part2Tax(f),
      r.line13SeAddlTax
    )
    + CheckEq(
      "Clause_3101_RRTA_Line16ExcessComp",
      "Form 8959 line 16 must equal max(0, RRTA compensation - threshold)",
      Clause_3101_RRTA_Line16ExcessComp(f),
      r.line16ExcessRrtaComp
    )
    + CheckEq(
      "Clause_3101_RRTA_Line17Part3Tax",
      "Form 8959 line 17 must equal 0.9% of line 16 (half-up rounded)",
      Clause_3101_RRTA_Line17Part3Tax(f),
      r.line17RrtaAddlTax
    )
    + CheckEq(
      "Clause_3101_Line18TotalTax",
      "Form 8959 line 18 must equal lines 7 + 13 + 17",
      Clause_3101_Line18TotalTax(f),
      r.line18TotalAddlMedicareTax
    )
    + CheckEq(
      "Clause_3101b1_Line21RegularMedicareTax",
      "Form 8959 line 21 must equal 1.45% of W-2 box 5 wages (line 1 only)",
      Clause_3101b1_Line21RegularMedicareTax(f),
      r.line21RegularMedicareWithheld
    )
    + CheckEq(
      "Clause_3101_Line22WageAddlWithheld",
      "Form 8959 line 22 must equal max(0, W-2 box 6 - line 21)",
      Clause_3101_Line22WageAddlWithheld(f),
      r.line22WageAddlWithholding
    )
    + CheckEq(
      "Clause_3101_Line24TotalAddlWithheld",
      "Form 8959 line 24 must equal lines 22 + 23",
      Clause_3101_Line24TotalAddlWithheld(f),
      r.line24TotalAddlWithholding
    )
  }

  // ---------------------------------------------------------------------------
  // Statutory subdivision coverage & citation manifest
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<TaxCore.ClauseCitation> {
    [
      TaxCore.ClauseCitation("Clause_3101b2_Threshold", [
        IrsSourceIds.USC_s3101__b,
        IrsSourceIds.CORPUS_irs_8959_inst_2025__threshold_amounts_for_additional_medicare_tax__b01,
        IrsSourceIds.CORPUS_irs_8959_face_2025__face_part_i__b01
      ]),
      TaxCore.ClauseCitation("Clause_1401b2A_Threshold", [
        IrsSourceIds.USC_s1401__b,
        IrsSourceIds.CORPUS_irs_8959_face_2025__face_part_ii__b01
      ]),
      TaxCore.ClauseCitation("Clause_3101b2_AdditionalRate", [
        IrsSourceIds.USC_s3101__b,
        IrsSourceIds.USC_s1401__b,
        IrsSourceIds.CORPUS_irs_8959_inst_2025__line_7__b01,
        IrsSourceIds.CORPUS_irs_8959_inst_2025__line_13__b01
      ]),
      TaxCore.ClauseCitation("Clause_3101b2_Line4TotalMedicareWages", [
        IrsSourceIds.CORPUS_irs_8959_face_2025__face_part_i__b01,
        IrsSourceIds.CORPUS_irs_8959_inst_2025__who_must_file__b01
      ]),
      TaxCore.ClauseCitation("Clause_3101b2_Line6ExcessWages", [
        IrsSourceIds.USC_s3101__b,
        IrsSourceIds.CORPUS_irs_8959_face_2025__face_part_i__b01
      ]),
      TaxCore.ClauseCitation("Clause_3101b2_Line7Part1Tax", [
        IrsSourceIds.USC_s3101__b,
        IrsSourceIds.CORPUS_irs_8959_face_2025__face_part_i__b01,
        IrsSourceIds.CORPUS_irs_8959_inst_2025__line_7__b01
      ]),
      TaxCore.ClauseCitation("Clause_1401b2_Line8NonNegSeIncome", [
        IrsSourceIds.CORPUS_irs_8959_face_2025__face_part_ii__b01,
        IrsSourceIds.CORPUS_irs_8959_inst_2025__additional_medicare_tax_a_0_9_additional_medicare__b01,
        IrsSourceIds.CORPUS_irs_8959_inst_2025__who_must_file__b01
      ]),
      TaxCore.ClauseCitation("Clause_1401b2B_Line11RemainingThreshold", [
        IrsSourceIds.USC_s1401__b,
        IrsSourceIds.CORPUS_irs_8959_inst_2025__amounts_subject_to_additional__b02
      ]),
      TaxCore.ClauseCitation("Clause_1401b2A_Line12TaxableSeIncome", [
        IrsSourceIds.USC_s1401__b,
        IrsSourceIds.CORPUS_irs_8959_face_2025__face_part_ii__b01
      ]),
      TaxCore.ClauseCitation("Clause_1401b2A_Line13Part2Tax", [
        IrsSourceIds.USC_s1401__b,
        IrsSourceIds.CORPUS_irs_8959_face_2025__face_part_ii__b01,
        IrsSourceIds.CORPUS_irs_8959_inst_2025__line_13__b01
      ]),
      TaxCore.ClauseCitation("Clause_3101_RRTA_Line16ExcessComp", [
        IrsSourceIds.CORPUS_irs_8959_face_2025__face_part_iii__b01,
        IrsSourceIds.CORPUS_irs_8959_inst_2025__amounts_subject_to_additional__b02,
        IrsSourceIds.CORPUS_irs_8959_inst_2025__amounts_subject_to_additional__b05,
        IrsSourceIds.CORPUS_irs_8959_inst_2025__amounts_subject_to_additional__b06
      ]),
      TaxCore.ClauseCitation("Clause_3101_RRTA_Line17Part3Tax", [
        IrsSourceIds.CORPUS_irs_8959_face_2025__face_part_iii__b01
      ]),
      TaxCore.ClauseCitation("Clause_3101_Line18TotalTax", [
        IrsSourceIds.CORPUS_irs_8959_face_2025__face_part_iv__b01
      ]),
      TaxCore.ClauseCitation("Clause_3101b1_Line21RegularMedicareTax", [
        IrsSourceIds.USC_s3101__b,
        IrsSourceIds.CORPUS_irs_8959_face_2025__face_part_v__b01
      ]),
      TaxCore.ClauseCitation("Clause_3101_Line22WageAddlWithheld", [
        IrsSourceIds.CORPUS_irs_8959_face_2025__face_part_v__b01
      ]),
      TaxCore.ClauseCitation("Clause_3101_Line24TotalAddlWithheld", [
        IrsSourceIds.CORPUS_irs_8959_face_2025__face_part_v__b01
      ])
    ]
  }

  function OutOfScopeSubdivisions(): seq<TaxCore.OutOfScopeBlock> {
    [
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s3101__a, "Regular employee OASDI Social Security FICA tax (6.2%) under § 3101(a) is outside Form 8959 Additional Medicare Tax scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s3101__c, "International social security totalization agreement relief under § 3101(c) is outside Form 8959 scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1401__a, "Self-employment OASDI tax (12.4%) under § 1401(a) is formally modeled in IRC_1401_SelfEmployment."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s1401__c, "International social security totalization agreement relief under § 1401(c) is outside Form 8959 scope.")
    ]
  }

  function Coverage(): TaxCore.ModuleCoverage {
    TaxCore.ModuleCoverage(
      moduleName := "IRC_3101_AdditionalMedicare",
      coveredSections := [IrsSourceIds.SEC_USC_s3101, IrsSourceIds.SEC_USC_s1401],
      clauseCitations := ClauseCitations(),
      outOfScope := OutOfScopeSubdivisions()
    )
  }

  // ---------------------------------------------------------------------------
  // Machine-checked Z3 proofs
  // ---------------------------------------------------------------------------

  // (1) Total Additional Medicare Tax is always non-negative.
  lemma Lemma_TotalTaxNonNeg(f: Facts)
    ensures Clause_3101_Line18TotalTax(f) >= 0
  {
    RoundRatioNonNeg(9 * Clause_3101b2_Line6ExcessWages(f), 1000);
    RoundRatioNonNeg(9 * Clause_1401b2A_Line12TaxableSeIncome(f), 1000);
    RoundRatioNonNeg(9 * Clause_3101_RRTA_Line16ExcessComp(f), 1000);
  }

  // (2) When combined Medicare wages + non-negative SE income do not exceed the
  //     threshold and RRTA compensation does not exceed the threshold, total tax is $0.
  lemma Lemma_BelowThresholdZeroTax(f: Facts)
    requires Clause_3101b2_Line4TotalMedicareWages(f) + Pos(f.scheduleSeIncome)
      <= Clause_3101b2_Threshold(f.filingStatus)
    requires f.rrtaCompensation <= Clause_3101b2_Threshold(f.filingStatus)
    ensures Clause_3101_Line18TotalTax(f) == 0
  {
    var wages := Clause_3101b2_Line4TotalMedicareWages(f);
    var se := Pos(f.scheduleSeIncome);
    var threshold := Clause_3101b2_Threshold(f.filingStatus);
    assert wages <= threshold;
    assert Clause_3101b2_Line6ExcessWages(f) == 0;
    assert Clause_1401b2B_Line11RemainingThreshold(f) == threshold - wages;
    assert se <= threshold - wages;
    assert Clause_1401b2A_Line12TaxableSeIncome(f) == 0;
    assert Clause_3101_RRTA_Line16ExcessComp(f) == 0;
    assert RoundRatio(0, 1000) == 0;
  }

  // (3) Under IRC § 1401(b)(2)(B), once Medicare wages meet or exceed the threshold,
  //     the remaining SE income threshold is reduced to $0 (never negative).
  lemma Lemma_WagesAboveThresholdZeroRemainingSeThreshold(f: Facts)
    requires Clause_3101b2_Line4TotalMedicareWages(f) >= Clause_3101b2_Threshold(f.filingStatus)
    ensures Clause_1401b2B_Line11RemainingThreshold(f) == 0
  {}

  // (4) Uniqueness: for any Facts, at most one ReturnSnapshot satisfies the statute.
  lemma Lemma_ReturnObeysUnique(f: Facts, r1: ReturnSnapshot, r2: ReturnSnapshot)
    requires ReturnObeys_IRC_3101(f, r1)
    requires ReturnObeys_IRC_3101(f, r2)
    ensures r1 == r2
  {}
}
