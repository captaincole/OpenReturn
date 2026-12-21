/*
 * IRC § 469(a)(1)(B), (d)(2), (i), (j)(5) — Passive Activity Credit Limitations
 * (IRS Form 8582-CR, Tax Year 2025)
 *
 * Strictly blind Statute-Up formalization from:
 *   formal/dafny/packets/IRC_469_PassiveCredits.md
 *
 * Exact integer arithmetic only (no `real`, no `assume`, no `{:verify false}`, no `expect`).
 *
 * Key packet observations & gaps documented inline and in ConflictRecords():
 *   1. `469CR-LIHTC-PRE1990` (RuleChoice): `usc-26-2025::sec::s469::i-3-C` states
 *      unconditionally that § 469(i)(3)(A) phase-out does not apply to any § 42
 *      LIHTC. Form 8582-CR (2025) Parts III & IV split § 42 LIHTC into pre-1990
 *      (phased out at $200k–$250k under the uncodified OBRA 1989 transition rule)
 *      vs post-1989 (unphased). Active rule matches Form 8582-CR 2025; divergence
 *      witness and boundary agreement lemmas are proved below.
 *   2. `469CR-MFS-RULES` (RuleOverride): `usc-26-2025::sec::s469::i-5` (MFS rules)
 *      is omitted from the packet; enforced per Form 8582-CR 2025 face and
 *      instructions (`line-9::b01`, `line-12::b01`, `line-21::b01`, `face-part-i::b02`).
 *   3. Packet truncations noted (non-conflicting):
 *      - `s469::d-2` (statutory definition of passive activity credit) omitted verbatim.
 *      - `face-part-iii::b01` truncates at line 28 (lines 29–30 inferred from lines 19, 22, 32).
 *      - `line-35` instruction worksheet omitted verbatim (modeled from § 469(i)(3)(C)-(D)).
 *      - Part V face (line 37) omitted verbatim (inferred from `line-7::b01`, `face-part-i::b02`,
 *        and `instructions-for-worksheet-8::b01`).
 */

include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"

module IRC_469_PassiveCredits {
  import opened TaxCore
  import IrsSourceIds

  // =========================================================================
  // 1. Constants (TY 2025)
  // =========================================================================

  // `usc-26-2025::sec::s469::i-2`; `irs-8582cr-face-2025::sec::face-part-ii::b01`
  const SPECIAL_ALLOWANCE_MAX: Dollars := 25000
  // `irs-8582cr-inst-2025::sec::line-12::b01`
  const SPECIAL_ALLOWANCE_MAX_MFS_APART: Dollars := 12500

  // `usc-26-2025::sec::s469::i-3-A`; `irs-8582cr-inst-2025::sec::line-21::b01`
  const PART_II_PHASEOUT_START: Dollars := 100000
  const PART_II_PHASEOUT_START_MFS_APART: Dollars := 50000

  // `irs-8582cr-face-2025::sec::face-part-ii::b01`; `irs-8582cr-inst-2025::sec::line-9::b01`
  const PART_II_PHASEOUT_CEILING: Dollars := 150000
  const PART_II_PHASEOUT_CEILING_MFS_APART: Dollars := 75000

  // `usc-26-2025::sec::s469::i-3-B`; `irs-8582cr-inst-2025::sec::line-21::b01`
  const PART_III_PHASEOUT_START: Dollars := 200000
  const PART_III_PHASEOUT_START_MFS_APART: Dollars := 100000

  // `irs-8582cr-face-2025::sec::face-part-iii::b01`; `irs-8582cr-inst-2025::sec::line-21::b01`
  const PART_III_PHASEOUT_CEILING: Dollars := 250000
  const PART_III_PHASEOUT_CEILING_MFS_APART: Dollars := 125000

  // =========================================================================
  // 2. Types, Conflict Declarations, Facts, Policy, ReturnSnapshot
  // =========================================================================

  // `usc-26-2025::sec::s469::a`
  datatype TaxpayerKind =
    | Individual
    | Estate
    | Trust
    | CloselyHeldCCorp
    | PersonalServiceCorp
    | NonSubjectCorp

  // Conflict: pre-1990 § 42 LIHTC placement under Form 8582-CR Part III vs literal § 469(i)(3)(C)
  datatype Pre1990LihtcMode =
    | PartIIIPhasedOut
    | PartIVUnphased

  const ACTIVE_LIHTC_PRE1990_RULE: RuleChoice<Pre1990LihtcMode> := RuleChoice(
    id := "469CR-LIHTC-PRE1990",
    chosen := PartIIIPhasedOut,
    rejected := PartIVUnphased,
    chosenSource := IrsSourceIds.CORPUS_irs_8582cr_face_2025__face_part_iii__b01 + "; " + IrsSourceIds.CORPUS_irs_8582cr_inst_2025__part_iv_special_allowance_for__b01,
    rejectedSource := IrsSourceIds.USC_s469__i_3_C,
    reason := "Form 8582-CR (2025) preserves the uncodified OBRA 1989 transition rule subjecting pre-1990 § 42 LIHTC (and pre-1990 pass-through interests) to the $200k–$250k phase-out in Part III; post-1989 LIHTC receives unphased Part IV treatment."
  )

  const MFS_SPECIAL_ALLOWANCE_OVERRIDE: RuleOverride := RuleOverride(
    id := "469CR-MFS-RULES",
    baseSource := IrsSourceIds.USC_s469__i_2 + "; " + IrsSourceIds.USC_s469__i_3_A + "; " + IrsSourceIds.USC_s469__i_3_B,
    overrideSource := IrsSourceIds.CORPUS_irs_8582cr_face_2025__face_part_i__b02 + "; " + IrsSourceIds.CORPUS_irs_8582cr_inst_2025__line_9__b01 + "; " + IrsSourceIds.CORPUS_irs_8582cr_inst_2025__line_12__b01 + "; " + IrsSourceIds.CORPUS_irs_8582cr_inst_2025__line_21__b01,
    whenDesc := "Filing status is Married Filing Separately (lived apart all year halves thresholds and max allowance; lived with spouse at any time disallows Parts II–IV entirely).",
    reason := "Packet omits § 469(i)(5) verbatim text; 2025 Form 8582-CR instructions supply the halved ($12,500/$50k/$75k/$100k/$125k) and full-disallowance MFS rules."
  )

  function ConflictRecords(): seq<RuleConflictRecord> {
    [
      RuleConflictRecord(
        id := ACTIVE_LIHTC_PRE1990_RULE.id,
        moduleName := "IRC_469_PassiveCredits",
        kind := "effective_date",
        chosenLabel := "PartIIIPhasedOut (pre-1990 LIHTC phased out at $200k-$250k)",
        rejectedLabel := "PartIVUnphased (all § 42 LIHTC exempt from phase-out)",
        chosenSource := ACTIVE_LIHTC_PRE1990_RULE.chosenSource,
        rejectedSource := ACTIVE_LIHTC_PRE1990_RULE.rejectedSource,
        whenScope := "pre-1990 § 42 LIHTC > 0 and MAGI > $200,000 ($100,000 MFS lived apart)",
        reason := ACTIVE_LIHTC_PRE1990_RULE.reason
      ),
      RuleConflictRecord(
        id := MFS_SPECIAL_ALLOWANCE_OVERRIDE.id,
        moduleName := "IRC_469_PassiveCredits",
        kind := "partial_override",
        chosenLabel := "Halve limits if MFS lived apart; $0 special allowance if MFS lived together",
        rejectedLabel := "Apply joint $25,000 / $100,000 / $200,000 limits to MFS",
        chosenSource := MFS_SPECIAL_ALLOWANCE_OVERRIDE.overrideSource,
        rejectedSource := MFS_SPECIAL_ALLOWANCE_OVERRIDE.baseSource,
        whenScope := MFS_SPECIAL_ALLOWANCE_OVERRIDE.whenDesc,
        reason := MFS_SPECIAL_ALLOWANCE_OVERRIDE.reason
      )
    ]
  }

  datatype Policy = Policy(
    pre1990LihtcMode: Pre1990LihtcMode
  )

  const DEFAULT_POLICY: Policy := Policy(
    pre1990LihtcMode := ACTIVE_LIHTC_PRE1990_RULE.chosen
  )

  /*
   * Typed input facts for Form 8582-CR (non-PTP passive activity credits).
   * Note: Regular-tax deltas for lines 6, 15, 27, and 35 are provided as
   * exact integer (taxBefore, taxAfter) pairs from the return's § 1 tax
   * computation (Form 1040/1041), keeping this module independent of IRC_1.
   */
  datatype Facts = Facts(
    taxpayerKind: TaxpayerKind,
    filingStatus: FilingStatus,
    livedWithSpouseAtAnyTime: bool,
    // Modified AGI per § 469(i)(3)(E) (may be negative; clamped at 0 on lines 10 & 22)
    modifiedAgi: Dollars,
    // Line 1a & 1b: Active-participation rental real estate credits (non-rehab, non-LIHTC)
    // Prior-year credits qualify here only if active participation existed in both prior & current year.
    line1aCurrent: Dollars,
    line1bPriorActiveBothYears: Dollars,
    // Line 2a & 2b split: § 47 rehabilitation credits & pre-1990 § 42 LIHTC
    rehabCurrent: Dollars,
    rehabPrior: Dollars,
    lihtcPre1990Current: Dollars,
    lihtcPre1990Prior: Dollars,
    // Line 3a & 3b: post-1989 § 42 LIHTC
    lihtcPost1989Current: Dollars,
    lihtcPost1989Prior: Dollars,
    // Line 4a & 4b: all other passive activity credits
    line4aOtherCurrent: Dollars,
    line4bOtherPrior: Dollars,
    // Line 6 inputs: Form 8582 line 3 net passive income & overall disposition loss
    netPassiveIncome: Dollars,
    entireDispositionLoss: Dollars,
    taxOnTIWithNetPassive: Dollars,
    taxOnTIWithoutNetPassive: Dollars,
    // Form 8582 line 9: $25,000 special allowance already consumed by passive losses (§ 469(i)(3)(D)(i))
    form8582Line9LossAllowance: Dollars,
    // Line 15 oracle: tax on taxable income vs tax on (TI - line 14)
    partIITaxBefore: Dollars,
    partIITaxAfter: Dollars,
    // Line 27 oracle: tax on taxable income vs tax on (TI - line 26)
    partIIITaxBefore: Dollars,
    partIIITaxAfter: Dollars,
    // Part IV (line 35) oracle: tax on TI vs tax on (TI - Pos(maxAllowance - form8582Line9))
    partIVTaxBefore: Dollars,
    partIVTaxAfter: Dollars
  )

  predicate ValidFacts(f: Facts) {
    f.line1aCurrent >= 0 &&
    f.line1bPriorActiveBothYears >= 0 &&
    f.rehabCurrent >= 0 &&
    f.rehabPrior >= 0 &&
    f.lihtcPre1990Current >= 0 &&
    f.lihtcPre1990Prior >= 0 &&
    f.lihtcPost1989Current >= 0 &&
    f.lihtcPost1989Prior >= 0 &&
    f.line4aOtherCurrent >= 0 &&
    f.line4bOtherPrior >= 0 &&
    f.entireDispositionLoss >= 0 &&
    f.taxOnTIWithNetPassive >= 0 &&
    f.taxOnTIWithoutNetPassive >= 0 &&
    f.form8582Line9LossAllowance >= 0 &&
    f.partIITaxBefore >= 0 &&
    f.partIITaxAfter >= 0 &&
    f.partIIITaxBefore >= 0 &&
    f.partIIITaxAfter >= 0 &&
    f.partIVTaxBefore >= 0 &&
    f.partIVTaxAfter >= 0
  }

  datatype ReturnSnapshot = ReturnSnapshot(
    line1c: Dollars,
    line2c: Dollars,
    line3c: Dollars,
    line4c: Dollars,
    line5TotalPassiveCredits: Dollars,
    line6TaxOnNetPassiveIncome: Dollars,
    line7ExcessPassiveCredits: Dollars,
    line12PartIIAllowanceAfterPhaseout: Dollars,
    line14PartIIRemainingAllowance: Dollars,
    line15PartIITaxAttributable: Dollars,
    line16PartIIAllowedCredit: Dollars,
    line19RemainingExcessAfterPartII: Dollars,
    line24PartIIIAllowanceAfterPhaseout: Dollars,
    line26PartIIIRemainingAllowance: Dollars,
    line27PartIIITaxAttributable: Dollars,
    line30PartIIIAllowedCredit: Dollars,
    line33RemainingExcessAfterPartIII: Dollars,
    line35PartIVTaxAttributable: Dollars,
    line36PartIVAllowedCredit: Dollars,
    specialAllowanceCreditsTotal: Dollars,
    line37AllowedCredits: Dollars,
    suspendedCreditsCarryforwardOut: Dollars
  )

  // =========================================================================
  // 3. Clause-Atomic Statutory Rules
  // =========================================================================

  // `usc-26-2025::sec::s469::a` — paragraph (2) persons described
  predicate Clause_469_a_2_IsSubjectTo469(k: TaxpayerKind) {
    k != NonSubjectCorp
  }

  // `usc-26-2025::sec::s469::i-1` & `irs-8582cr-face-2025::sec::face-part-i::b02`
  predicate Clause_469_i_1_EligibleForSpecialAllowance(f: Facts) {
    f.taxpayerKind == Individual &&
    !(f.filingStatus == MFS && f.livedWithSpouseAtAnyTime)
  }

  // `irs-8582cr-inst-2025::sec::line-12::b01` & `usc-26-2025::sec::s469::i-2`
  function Clause_469_i_2_MaxSpecialAllowance(f: Facts): Dollars {
    if !Clause_469_i_1_EligibleForSpecialAllowance(f) then 0
    else if f.filingStatus == MFS then SPECIAL_ALLOWANCE_MAX_MFS_APART
    else SPECIAL_ALLOWANCE_MAX
  }

  // `usc-26-2025::sec::s469::i-3-A` & `irs-8582cr-inst-2025::sec::line-21::b01`
  function Clause_469_i_3_A_PartIIPhaseoutStart(f: Facts): Dollars {
    if !Clause_469_i_1_EligibleForSpecialAllowance(f) then 0
    else if f.filingStatus == MFS then PART_II_PHASEOUT_START_MFS_APART
    else PART_II_PHASEOUT_START
  }

  // `irs-8582cr-face-2025::sec::face-part-ii::b01` & `irs-8582cr-inst-2025::sec::line-9::b01`
  function Clause_8582CR_Line9_PartIICeiling(f: Facts): Dollars {
    if !Clause_469_i_1_EligibleForSpecialAllowance(f) then 0
    else if f.filingStatus == MFS then PART_II_PHASEOUT_CEILING_MFS_APART
    else PART_II_PHASEOUT_CEILING
  }

  // `usc-26-2025::sec::s469::i-3-B` & `irs-8582cr-inst-2025::sec::line-21::b01`
  function Clause_469_i_3_B_PartIIIPhaseoutStart(f: Facts): Dollars {
    if !Clause_469_i_1_EligibleForSpecialAllowance(f) then 0
    else if f.filingStatus == MFS then PART_III_PHASEOUT_START_MFS_APART
    else PART_III_PHASEOUT_START
  }

  // `irs-8582cr-face-2025::sec::face-part-iii::b01` & `irs-8582cr-inst-2025::sec::line-21::b01`
  function Clause_8582CR_Line21_PartIIICeiling(f: Facts): Dollars {
    if !Clause_469_i_1_EligibleForSpecialAllowance(f) then 0
    else if f.filingStatus == MFS then PART_III_PHASEOUT_CEILING_MFS_APART
    else PART_III_PHASEOUT_CEILING
  }

  // --- Part I: Passive Activity Credits ---

  // `irs-8582cr-face-2025::sec::face-part-i::b01` & `irs-8582cr-inst-2025::sec::lines-1a-through-1c::b02`
  // Caution: MFS living with spouse moves active-participation rental credits to Worksheet 4 (line 4c).
  function Clause_8582CR_Line1c(f: Facts): Dollars {
    if f.filingStatus == MFS && f.livedWithSpouseAtAnyTime then 0
    else f.line1aCurrent + f.line1bPriorActiveBothYears
  }

  // `irs-8582cr-face-2025::sec::face-part-i::b01` & `ACTIVE_LIHTC_PRE1990_RULE`
  function Clause_8582CR_Line2c(f: Facts, p: Policy): Dollars {
    var rehab := f.rehabCurrent + f.rehabPrior;
    var pre1990 := f.lihtcPre1990Current + f.lihtcPre1990Prior;
    match p.pre1990LihtcMode
      case PartIIIPhasedOut => rehab + pre1990
      case PartIVUnphased => rehab
  }

  // `irs-8582cr-face-2025::sec::face-part-i::b01` & `usc-26-2025::sec::s469::i-3-C`
  function Clause_8582CR_Line3c(f: Facts, p: Policy): Dollars {
    var post1989 := f.lihtcPost1989Current + f.lihtcPost1989Prior;
    var pre1990 := f.lihtcPre1990Current + f.lihtcPre1990Prior;
    match p.pre1990LihtcMode
      case PartIIIPhasedOut => post1989
      case PartIVUnphased => post1989 + pre1990
  }

  // `irs-8582cr-face-2025::sec::face-part-i::b02` & `irs-8582cr-inst-2025::sec::lines-1a-through-1c::b02`
  function Clause_8582CR_Line4c(f: Facts): Dollars {
    var base := f.line4aOtherCurrent + f.line4bOtherPrior;
    if f.filingStatus == MFS && f.livedWithSpouseAtAnyTime then
      base + f.line1aCurrent + f.line1bPriorActiveBothYears
    else
      base
  }

  // `irs-8582cr-face-2025::sec::face-part-i::b02`
  function Clause_8582CR_Line5_TotalPassiveCredits(f: Facts, p: Policy): Dollars {
    Clause_8582CR_Line1c(f) +
    Clause_8582CR_Line2c(f, p) +
    Clause_8582CR_Line3c(f, p) +
    Clause_8582CR_Line4c(f)
  }

  // `irs-8582cr-inst-2025::sec::line-6::b01`
  function Clause_8582CR_AdjustedNetPassiveIncome(f: Facts): Dollars {
    Pos(f.netPassiveIncome - Pos(f.entireDispositionLoss))
  }

  // `irs-8582cr-face-2025::sec::face-part-i::b02` & `irs-8582cr-inst-2025::sec::line-6::b01`
  function Clause_8582CR_Line6_TaxOnNetPassiveIncome(f: Facts): Dollars {
    if Clause_8582CR_AdjustedNetPassiveIncome(f) == 0 then 0
    else Pos(f.taxOnTIWithNetPassive - f.taxOnTIWithoutNetPassive)
  }

  // `irs-8582cr-face-2025::sec::face-part-i::b02` & `irs-8582cr-inst-2025::sec::line-7::b01`
  function Clause_8582CR_Line7_ExcessPassiveCredits(f: Facts, p: Policy): Dollars {
    Pos(Clause_8582CR_Line5_TotalPassiveCredits(f, p) - Clause_8582CR_Line6_TaxOnNetPassiveIncome(f))
  }

  // --- Part II: Active Participation Rental Real Estate Special Allowance ---

  // `irs-8582cr-face-2025::sec::face-part-ii::b01` (line 10: MAGI, not less than zero)
  function Clause_8582CR_Line10_ClampedMagi(f: Facts): Dollars {
    Pos(f.modifiedAgi)
  }

  // `irs-8582cr-face-2025::sec::face-part-ii::b01` (lines 8, 9, 10, 11, 12)
  // Note: Uses IRS whole-dollar half-up rounding via `RoundRatio(line11, 2)`.
  function Clause_8582CR_Line12_PartIIAllowance(f: Facts): Dollars {
    var line9 := Clause_8582CR_Line9_PartIICeiling(f);
    var line10 := Clause_8582CR_Line10_ClampedMagi(f);
    if !Clause_469_i_1_EligibleForSpecialAllowance(f) || line10 >= line9 then 0
    else
      var line11 := line9 - line10;
      Min(Clause_469_i_2_MaxSpecialAllowance(f), RoundRatio(line11, 2))
  }

  // `irs-8582cr-face-2025::sec::face-part-ii::b01` (lines 13–14) & `usc-26-2025::sec::s469::i-3-D`
  function Clause_8582CR_Line14_PartIIRemainingAllowance(f: Facts): Dollars {
    Pos(Clause_8582CR_Line12_PartIIAllowance(f) - f.form8582Line9LossAllowance)
  }

  // `usc-26-2025::sec::s469::j-5` & `irs-8582cr-inst-2025::sec::line-15::b02`
  function Clause_8582CR_Line15_PartIITaxAttributable(f: Facts): Dollars {
    if Clause_8582CR_Line14_PartIIRemainingAllowance(f) == 0 then 0
    else Pos(f.partIITaxBefore - f.partIITaxAfter)
  }

  // `irs-8582cr-face-2025::sec::face-part-ii::b01` (lines 8 & 16)
  function Clause_8582CR_Line16_PartIIAllowedCredit(f: Facts, p: Policy): Dollars {
    var line1c := Clause_8582CR_Line1c(f);
    var line7 := Clause_8582CR_Line7_ExcessPassiveCredits(f, p);
    var line8 := Min(line1c, line7);
    if !Clause_469_i_1_EligibleForSpecialAllowance(f) || line1c == 0 || line7 == 0 then 0
    else Min(line8, Clause_8582CR_Line15_PartIITaxAttributable(f))
  }

  // --- Part III: Rehabilitation Credits & Pre-1990 LIHTC ---

  // `irs-8582cr-face-2025::sec::face-part-iii::b01` (lines 17–19)
  function Clause_8582CR_Line19_RemainingAfterPartII(f: Facts, p: Policy): Dollars {
    Pos(Clause_8582CR_Line7_ExcessPassiveCredits(f, p) - Clause_8582CR_Line16_PartIIAllowedCredit(f, p))
  }

  // `irs-8582cr-face-2025::sec::face-part-iii::b01` (lines 21–24)
  function Clause_8582CR_Line24_PartIIIAllowance(f: Facts): Dollars {
    var line21 := Clause_8582CR_Line21_PartIIICeiling(f);
    var line22 := Clause_8582CR_Line10_ClampedMagi(f);
    if !Clause_469_i_1_EligibleForSpecialAllowance(f) || line22 >= line21 then 0
    else if line22 <= Clause_469_i_3_B_PartIIIPhaseoutStart(f) then Clause_469_i_2_MaxSpecialAllowance(f)
    else
      var line23 := line21 - line22;
      Min(Clause_469_i_2_MaxSpecialAllowance(f), RoundRatio(line23, 2))
  }

  // `irs-8582cr-face-2025::sec::face-part-iii::b01` (lines 25–26) & `usc-26-2025::sec::s469::i-3-D`
  function Clause_8582CR_Line26_PartIIIRemainingAllowance(f: Facts): Dollars {
    Pos(Clause_8582CR_Line24_PartIIIAllowance(f) - f.form8582Line9LossAllowance)
  }

  // `irs-8582cr-inst-2025::sec::line-21::b01` & `usc-26-2025::sec::s469::j-5`
  // If Part II was completed (line 1c > 0) and MAGI <= Part II phase-out start
  // ($100k, or $50k MFS lived apart), skip lines 21–26 and reuse line 15.
  function Clause_8582CR_Line27_PartIIITaxAttributable(f: Facts): Dollars {
    var line10 := Clause_8582CR_Line10_ClampedMagi(f);
    var skipToLine15 := Clause_8582CR_Line1c(f) > 0 && line10 <= Clause_469_i_3_A_PartIIPhaseoutStart(f);
    if !Clause_469_i_1_EligibleForSpecialAllowance(f) then 0
    else if skipToLine15 then Clause_8582CR_Line15_PartIITaxAttributable(f)
    else if Clause_8582CR_Line26_PartIIIRemainingAllowance(f) == 0 then 0
    else Pos(f.partIIITaxBefore - f.partIIITaxAfter)
  }

  // `irs-8582cr-face-2025::sec::face-part-iii::b01` (lines 20, 28, inferred 29–30)
  function Clause_8582CR_Line30_PartIIIAllowedCredit(f: Facts, p: Policy): Dollars {
    var line2c := Clause_8582CR_Line2c(f, p);
    var line19 := Clause_8582CR_Line19_RemainingAfterPartII(f, p);
    var line20 := Min(line2c, line19);
    var line28 := Clause_8582CR_Line16_PartIIAllowedCredit(f, p);
    var line29 := Pos(Clause_8582CR_Line27_PartIIITaxAttributable(f) - line28);
    if !Clause_469_i_1_EligibleForSpecialAllowance(f) || line2c == 0 || line19 == 0 then 0
    else Min(line20, line29)
  }

  // --- Part IV: Post-1989 Low-Income Housing Credits (Unphased) ---

  // `irs-8582cr-face-2025::sec::face-part-iv::b01` (lines 31–33)
  function Clause_8582CR_Line33_RemainingAfterPartIII(f: Facts, p: Policy): Dollars {
    Pos(Clause_8582CR_Line19_RemainingAfterPartII(f, p) - Clause_8582CR_Line30_PartIIIAllowedCredit(f, p))
  }

  // `usc-26-2025::sec::s469::i-3-C` & `usc-26-2025::sec::s469::i-3-D`
  // Unphased allowance remaining after Form 8582 passive losses.
  function Clause_8582CR_PartIVUnphasedAllowance(f: Facts): Dollars {
    Pos(Clause_469_i_2_MaxSpecialAllowance(f) - f.form8582Line9LossAllowance)
  }

  // `irs-8582cr-face-2025::sec::face-part-iv::b01` (line 35) & `usc-26-2025::sec::s469::i-3-C`
  // Tax attributable to the unphased remaining allowance, reduced by Part II & Part III credits allowed.
  function Clause_8582CR_Line35_PartIVTaxAttributable(f: Facts, p: Policy): Dollars {
    var remAllow := Clause_8582CR_PartIVUnphasedAllowance(f);
    if !Clause_469_i_1_EligibleForSpecialAllowance(f) || remAllow == 0 then 0
    else
      var grossTax := Pos(f.partIVTaxBefore - f.partIVTaxAfter);
      var usedByPriorParts :=
        Clause_8582CR_Line16_PartIIAllowedCredit(f, p) +
        Clause_8582CR_Line30_PartIIIAllowedCredit(f, p);
      Pos(grossTax - usedByPriorParts)
  }

  // `irs-8582cr-face-2025::sec::face-part-iv::b01` (lines 34 & 36)
  function Clause_8582CR_Line36_PartIVAllowedCredit(f: Facts, p: Policy): Dollars {
    var line3c := Clause_8582CR_Line3c(f, p);
    var line33 := Clause_8582CR_Line33_RemainingAfterPartIII(f, p);
    var line34 := Min(line3c, line33);
    if !Clause_469_i_1_EligibleForSpecialAllowance(f) || line3c == 0 || line33 == 0 then 0
    else Min(line34, Clause_8582CR_Line35_PartIVTaxAttributable(f, p))
  }

  // --- Part V: Total Passive Credits Allowed & Suspended Carryforward ---

  // `usc-26-2025::sec::s469::i-1` & `usc-26-2025::sec::s469::i-3-D`
  function Clause_8582CR_SpecialAllowanceTotal(f: Facts, p: Policy): Dollars {
    Clause_8582CR_Line16_PartIIAllowedCredit(f, p) +
    Clause_8582CR_Line30_PartIIIAllowedCredit(f, p) +
    Clause_8582CR_Line36_PartIVAllowedCredit(f, p)
  }

  // `usc-26-2025::sec::s469::a` & `irs-8582cr-inst-2025::sec::line-7::b01`
  function Clause_8582CR_Line37_AllowedCredits(f: Facts, p: Policy): Dollars {
    var line5 := Clause_8582CR_Line5_TotalPassiveCredits(f, p);
    if !Clause_469_a_2_IsSubjectTo469(f.taxpayerKind) then line5
    else
      var line6 := Clause_8582CR_Line6_TaxOnNetPassiveIncome(f);
      var special := Clause_8582CR_SpecialAllowanceTotal(f, p);
      Min(line5, line6 + special)
  }

  // `usc-26-2025::sec::s469::b`
  function Clause_469_b_SuspendedCreditsCarryforward(f: Facts, p: Policy): Dollars {
    Clause_8582CR_Line5_TotalPassiveCredits(f, p) - Clause_8582CR_Line37_AllowedCredits(f, p)
  }

  function ComputeExpectedReturn(f: Facts, p: Policy): ReturnSnapshot {
    ReturnSnapshot(
      line1c := Clause_8582CR_Line1c(f),
      line2c := Clause_8582CR_Line2c(f, p),
      line3c := Clause_8582CR_Line3c(f, p),
      line4c := Clause_8582CR_Line4c(f),
      line5TotalPassiveCredits := Clause_8582CR_Line5_TotalPassiveCredits(f, p),
      line6TaxOnNetPassiveIncome := Clause_8582CR_Line6_TaxOnNetPassiveIncome(f),
      line7ExcessPassiveCredits := Clause_8582CR_Line7_ExcessPassiveCredits(f, p),
      line12PartIIAllowanceAfterPhaseout := Clause_8582CR_Line12_PartIIAllowance(f),
      line14PartIIRemainingAllowance := Clause_8582CR_Line14_PartIIRemainingAllowance(f),
      line15PartIITaxAttributable := Clause_8582CR_Line15_PartIITaxAttributable(f),
      line16PartIIAllowedCredit := Clause_8582CR_Line16_PartIIAllowedCredit(f, p),
      line19RemainingExcessAfterPartII := Clause_8582CR_Line19_RemainingAfterPartII(f, p),
      line24PartIIIAllowanceAfterPhaseout := Clause_8582CR_Line24_PartIIIAllowance(f),
      line26PartIIIRemainingAllowance := Clause_8582CR_Line26_PartIIIRemainingAllowance(f),
      line27PartIIITaxAttributable := Clause_8582CR_Line27_PartIIITaxAttributable(f),
      line30PartIIIAllowedCredit := Clause_8582CR_Line30_PartIIIAllowedCredit(f, p),
      line33RemainingExcessAfterPartIII := Clause_8582CR_Line33_RemainingAfterPartIII(f, p),
      line35PartIVTaxAttributable := Clause_8582CR_Line35_PartIVTaxAttributable(f, p),
      line36PartIVAllowedCredit := Clause_8582CR_Line36_PartIVAllowedCredit(f, p),
      specialAllowanceCreditsTotal := Clause_8582CR_SpecialAllowanceTotal(f, p),
      line37AllowedCredits := Clause_8582CR_Line37_AllowedCredits(f, p),
      suspendedCreditsCarryforwardOut := Clause_469_b_SuspendedCreditsCarryforward(f, p)
    )
  }

  // =========================================================================
  // 4. Declarative Return Predicate & Sound Runtime Checker
  // =========================================================================

  predicate ReturnObeys_IRC_469_Credits(f: Facts, p: Policy, r: ReturnSnapshot) {
    var e := ComputeExpectedReturn(f, p);
    r == e
  }

  function CheckField(clause: string, reason: string, expected: Dollars, actual: Dollars): seq<ClauseViolation> {
    if actual == expected then []
    else [ClauseViolation("IRC § 469 / Form 8582-CR", clause, reason, expected, actual)]
  }

  function Check_IRC_469_Credits(f: Facts, p: Policy, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_IRC_469_Credits(f, p, r)| == 0 <==> ReturnObeys_IRC_469_Credits(f, p, r)
  {
    var e := ComputeExpectedReturn(f, p);
    CheckField("line1c", "Active-participation rental real estate credits mismatch", e.line1c, r.line1c) +
    CheckField("line2c", "Rehabilitation / pre-1990 LIHTC credits mismatch", e.line2c, r.line2c) +
    CheckField("line3c", "Post-1989 LIHTC credits mismatch", e.line3c, r.line3c) +
    CheckField("line4c", "All other passive activity credits mismatch", e.line4c, r.line4c) +
    CheckField("line5", "Total passive activity credits mismatch", e.line5TotalPassiveCredits, r.line5TotalPassiveCredits) +
    CheckField("line6", "Tax attributable to net passive income mismatch", e.line6TaxOnNetPassiveIncome, r.line6TaxOnNetPassiveIncome) +
    CheckField("line7", "Excess passive activity credits mismatch", e.line7ExcessPassiveCredits, r.line7ExcessPassiveCredits) +
    CheckField("line12 [" + MFS_SPECIAL_ALLOWANCE_OVERRIDE.id + "]", "Part II phased-out special allowance mismatch", e.line12PartIIAllowanceAfterPhaseout, r.line12PartIIAllowanceAfterPhaseout) +
    CheckField("line14", "Part II remaining special allowance mismatch", e.line14PartIIRemainingAllowance, r.line14PartIIRemainingAllowance) +
    CheckField("line15", "Part II tax attributable to remaining allowance mismatch", e.line15PartIITaxAttributable, r.line15PartIITaxAttributable) +
    CheckField("line16", "Part II allowed special allowance credit mismatch", e.line16PartIIAllowedCredit, r.line16PartIIAllowedCredit) +
    CheckField("line19", "Remaining excess passive credits after Part II mismatch", e.line19RemainingExcessAfterPartII, r.line19RemainingExcessAfterPartII) +
    CheckField("line24", "Part III phased-out special allowance mismatch", e.line24PartIIIAllowanceAfterPhaseout, r.line24PartIIIAllowanceAfterPhaseout) +
    CheckField("line26", "Part III remaining special allowance mismatch", e.line26PartIIIRemainingAllowance, r.line26PartIIIRemainingAllowance) +
    CheckField("line27", "Part III tax attributable to remaining allowance mismatch", e.line27PartIIITaxAttributable, r.line27PartIIITaxAttributable) +
    CheckField("line30", "Part III allowed special allowance credit mismatch", e.line30PartIIIAllowedCredit, r.line30PartIIIAllowedCredit) +
    CheckField("line33", "Remaining excess passive credits after Part III mismatch", e.line33RemainingExcessAfterPartIII, r.line33RemainingExcessAfterPartIII) +
    CheckField("line35", "Part IV tax attributable to unphased allowance mismatch", e.line35PartIVTaxAttributable, r.line35PartIVTaxAttributable) +
    CheckField("line36", "Part IV allowed special allowance credit mismatch", e.line36PartIVAllowedCredit, r.line36PartIVAllowedCredit) +
    CheckField("specialAllowanceTotal", "Total special allowance credits mismatch", e.specialAllowanceCreditsTotal, r.specialAllowanceCreditsTotal) +
    CheckField("line37", "Total passive activity credits allowed mismatch", e.line37AllowedCredits, r.line37AllowedCredits) +
    CheckField("suspendedCredits", "Suspended passive credit carryforward (§ 469(b)) mismatch", e.suspendedCreditsCarryforwardOut, r.suspendedCreditsCarryforwardOut)
  }

  function Check_IRC_469_Credits_Default(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_IRC_469_Credits_Default(f, r)| == 0 <==> ReturnObeys_IRC_469_Credits(f, DEFAULT_POLICY, r)
  {
    Check_IRC_469_Credits(f, DEFAULT_POLICY, r)
  }

  // Printed Form 8582-CR checker: allows skipped Part II / Part III intermediate lines to be blank (0)
  // per Form 8582-CR instructions ("If line 1c is zero, skip Part II"; "If line 2c is zero, skip Part III").
  function Check_IRC_469_Credits_Form8582CR(f: Facts, p: Policy, r: ReturnSnapshot): seq<ClauseViolation> {
    var e := ComputeExpectedReturn(f, p);
    var skipPartII := e.line1c == 0;
    var skipPartIII := e.line2c == 0;
    var skipLine19 := skipPartII && skipPartIII;
    CheckField("line1c", "Active-participation rental real estate credits mismatch", e.line1c, r.line1c) +
    CheckField("line2c", "Rehabilitation / pre-1990 LIHTC credits mismatch", e.line2c, r.line2c) +
    CheckField("line3c", "Post-1989 LIHTC credits mismatch", e.line3c, r.line3c) +
    CheckField("line4c", "All other passive activity credits mismatch", e.line4c, r.line4c) +
    CheckField("line5", "Total passive activity credits mismatch", e.line5TotalPassiveCredits, r.line5TotalPassiveCredits) +
    CheckField("line6", "Tax attributable to net passive income mismatch", e.line6TaxOnNetPassiveIncome, r.line6TaxOnNetPassiveIncome) +
    CheckField("line7", "Excess passive activity credits mismatch", e.line7ExcessPassiveCredits, r.line7ExcessPassiveCredits) +
    (if skipPartII && r.line12PartIIAllowanceAfterPhaseout == 0 then []
     else CheckField("line12 [" + MFS_SPECIAL_ALLOWANCE_OVERRIDE.id + "]", "Part II phased-out special allowance mismatch", e.line12PartIIAllowanceAfterPhaseout, r.line12PartIIAllowanceAfterPhaseout)) +
    (if skipPartII && r.line14PartIIRemainingAllowance == 0 then []
     else CheckField("line14", "Part II remaining special allowance mismatch", e.line14PartIIRemainingAllowance, r.line14PartIIRemainingAllowance)) +
    CheckField("line15", "Part II tax attributable to remaining allowance mismatch", e.line15PartIITaxAttributable, r.line15PartIITaxAttributable) +
    CheckField("line16", "Part II allowed special allowance credit mismatch", e.line16PartIIAllowedCredit, r.line16PartIIAllowedCredit) +
    (if skipLine19 && r.line19RemainingExcessAfterPartII == 0 then []
     else CheckField("line19", "Remaining excess passive credits after Part II mismatch", e.line19RemainingExcessAfterPartII, r.line19RemainingExcessAfterPartII)) +
    (if skipPartIII && r.line24PartIIIAllowanceAfterPhaseout == 0 then []
     else CheckField("line24", "Part III phased-out special allowance mismatch", e.line24PartIIIAllowanceAfterPhaseout, r.line24PartIIIAllowanceAfterPhaseout)) +
    (if skipPartIII && r.line26PartIIIRemainingAllowance == 0 then []
     else CheckField("line26", "Part III remaining special allowance mismatch", e.line26PartIIIRemainingAllowance, r.line26PartIIIRemainingAllowance)) +
    CheckField("line27", "Part III tax attributable to remaining allowance mismatch", e.line27PartIIITaxAttributable, r.line27PartIIITaxAttributable) +
    CheckField("line30", "Part III allowed special allowance credit mismatch", e.line30PartIIIAllowedCredit, r.line30PartIIIAllowedCredit) +
    CheckField("line33", "Remaining excess passive credits after Part III mismatch", e.line33RemainingExcessAfterPartIII, r.line33RemainingExcessAfterPartIII) +
    CheckField("line35", "Part IV tax attributable to unphased allowance mismatch", e.line35PartIVTaxAttributable, r.line35PartIVTaxAttributable) +
    CheckField("line36", "Part IV allowed special allowance credit mismatch", e.line36PartIVAllowedCredit, r.line36PartIVAllowedCredit) +
    CheckField("specialAllowanceTotal", "Total special allowance credits mismatch", e.specialAllowanceCreditsTotal, r.specialAllowanceCreditsTotal) +
    CheckField("line37", "Total passive activity credits allowed mismatch", e.line37AllowedCredits, r.line37AllowedCredits) +
    CheckField("suspendedCredits", "Suspended passive credit carryforward (§ 469(b)) mismatch", e.suspendedCreditsCarryforwardOut, r.suspendedCreditsCarryforwardOut)
  }

  // =========================================================================
  // 5. Machine-Checked Z3 Lemmas
  // =========================================================================

  // Theorem 1: Conservation — allowed + suspended == total passive credits (§ 469(a)(1)(B), (b))
  lemma Lemma_469_Credits_Conservation(f: Facts, p: Policy)
    requires ValidFacts(f)
    ensures
      var r := ComputeExpectedReturn(f, p);
      r.line37AllowedCredits + r.suspendedCreditsCarryforwardOut == r.line5TotalPassiveCredits
  {}

  // Theorem 2: Non-negativity of all credit lines, allowances, allowed, and carryforward
  lemma Lemma_469_Credits_NonNegativity(f: Facts, p: Policy)
    requires ValidFacts(f)
    ensures
      var r := ComputeExpectedReturn(f, p);
      r.line1c >= 0 && r.line2c >= 0 && r.line3c >= 0 && r.line4c >= 0 &&
      r.line5TotalPassiveCredits >= 0 &&
      r.line6TaxOnNetPassiveIncome >= 0 &&
      r.line7ExcessPassiveCredits >= 0 &&
      r.line12PartIIAllowanceAfterPhaseout >= 0 &&
      r.line14PartIIRemainingAllowance >= 0 &&
      r.line15PartIITaxAttributable >= 0 &&
      r.line16PartIIAllowedCredit >= 0 &&
      r.line19RemainingExcessAfterPartII >= 0 &&
      r.line24PartIIIAllowanceAfterPhaseout >= 0 &&
      r.line26PartIIIRemainingAllowance >= 0 &&
      r.line27PartIIITaxAttributable >= 0 &&
      r.line30PartIIIAllowedCredit >= 0 &&
      r.line33RemainingExcessAfterPartIII >= 0 &&
      r.line35PartIVTaxAttributable >= 0 &&
      r.line36PartIVAllowedCredit >= 0 &&
      r.specialAllowanceCreditsTotal >= 0 &&
      r.line37AllowedCredits >= 0 &&
      r.suspendedCreditsCarryforwardOut >= 0
  {
    var line9 := Clause_8582CR_Line9_PartIICeiling(f);
    var line10 := Clause_8582CR_Line10_ClampedMagi(f);
    if Clause_469_i_1_EligibleForSpecialAllowance(f) && line10 < line9 {
      RoundRatioNonNeg(line9 - line10, 2);
    }
    var line21 := Clause_8582CR_Line21_PartIIICeiling(f);
    if Clause_469_i_1_EligibleForSpecialAllowance(f) && line10 < line21 {
      RoundRatioNonNeg(line21 - line10, 2);
    }
  }

  // Theorem 3: Statutory bounds — special allowance never exceeds excess credits (line 7),
  // allowed and suspended are bounded by total passive credits, and allowances <= $25,000.
  lemma Lemma_469_Credits_Bounds(f: Facts, p: Policy)
    requires ValidFacts(f)
    ensures
      var r := ComputeExpectedReturn(f, p);
      r.line12PartIIAllowanceAfterPhaseout <= SPECIAL_ALLOWANCE_MAX &&
      r.line24PartIIIAllowanceAfterPhaseout <= SPECIAL_ALLOWANCE_MAX &&
      r.specialAllowanceCreditsTotal <= r.line7ExcessPassiveCredits &&
      r.line37AllowedCredits <= r.line5TotalPassiveCredits &&
      r.suspendedCreditsCarryforwardOut <= r.line5TotalPassiveCredits
  {
    Lemma_469_Credits_NonNegativity(f, p);
  }

  // Theorem 4: Zero-loophole uniqueness — any two compliant returns are identical on every line.
  lemma Lemma_469_Credits_Uniqueness(f: Facts, p: Policy, r1: ReturnSnapshot, r2: ReturnSnapshot)
    requires ReturnObeys_IRC_469_Credits(f, p, r1)
    requires ReturnObeys_IRC_469_Credits(f, p, r2)
    ensures r1 == r2
  {}

  // Theorem 5: MFS living with spouse gets $0 special allowance across Parts II, III, and IV.
  lemma Lemma_469_Credits_MfsLivedWithZeroAllowance(f: Facts, p: Policy)
    requires ValidFacts(f)
    requires f.filingStatus == MFS && f.livedWithSpouseAtAnyTime
    requires Clause_469_a_2_IsSubjectTo469(f.taxpayerKind)
    ensures
      var r := ComputeExpectedReturn(f, p);
      r.line1c == 0 &&
      r.line16PartIIAllowedCredit == 0 &&
      r.line30PartIIIAllowedCredit == 0 &&
      r.line36PartIVAllowedCredit == 0 &&
      r.specialAllowanceCreditsTotal == 0 &&
      r.line37AllowedCredits == Min(r.line5TotalPassiveCredits, r.line6TaxOnNetPassiveIncome)
  {}

  // Theorem 6: When tax on net passive income covers all credits (line 6 >= line 5),
  // all passive credits are allowed and carryforward out is zero.
  lemma Lemma_469_Credits_FullAllowanceWhenTaxCoversCredits(f: Facts, p: Policy)
    requires ValidFacts(f)
    requires Clause_8582CR_Line6_TaxOnNetPassiveIncome(f) >= Clause_8582CR_Line5_TotalPassiveCredits(f, p)
    ensures
      var r := ComputeExpectedReturn(f, p);
      r.line7ExcessPassiveCredits == 0 &&
      r.specialAllowanceCreditsTotal == 0 &&
      r.line37AllowedCredits == r.line5TotalPassiveCredits &&
      r.suspendedCreditsCarryforwardOut == 0
  {}

  // Theorem 7: § 469(i)(3)(D)(i) ordering — passive activity losses on Form 8582 line 9
  // consume the $25,000 ($12,500 MFS apart) allowance before any credits.
  lemma Lemma_469_Credits_Form8582LossConsumesAllowance(f: Facts, p: Policy)
    requires ValidFacts(f)
    requires f.form8582Line9LossAllowance >= Clause_469_i_2_MaxSpecialAllowance(f)
    ensures
      var r := ComputeExpectedReturn(f, p);
      r.line14PartIIRemainingAllowance == 0 &&
      r.line15PartIITaxAttributable == 0 &&
      r.line16PartIIAllowedCredit == 0 &&
      r.line26PartIIIRemainingAllowance == 0 &&
      r.line30PartIIIAllowedCredit == 0 &&
      r.line35PartIVTaxAttributable == 0 &&
      r.line36PartIVAllowedCredit == 0 &&
      r.specialAllowanceCreditsTotal == 0
  {}

  // Theorem 8: Phase-out monotonicity — higher MAGI never increases Part II or Part III allowance.
  lemma Lemma_469_Credits_PhaseoutMonotone(f1: Facts, f2: Facts)
    requires f1.taxpayerKind == f2.taxpayerKind
    requires f1.filingStatus == f2.filingStatus
    requires f1.livedWithSpouseAtAnyTime == f2.livedWithSpouseAtAnyTime
    requires f1.modifiedAgi <= f2.modifiedAgi
    ensures
      Clause_8582CR_Line12_PartIIAllowance(f1) >= Clause_8582CR_Line12_PartIIAllowance(f2) &&
      Clause_8582CR_Line24_PartIIIAllowance(f1) >= Clause_8582CR_Line24_PartIIIAllowance(f2)
  {
    var line9 := Clause_8582CR_Line9_PartIICeiling(f1);
    var m1 := Clause_8582CR_Line10_ClampedMagi(f1);
    var m2 := Clause_8582CR_Line10_ClampedMagi(f2);
    if Clause_469_i_1_EligibleForSpecialAllowance(f1) && m2 < line9 {
      RoundRatioMonotone(line9 - m2, line9 - m1, 2);
    }
    var line21 := Clause_8582CR_Line21_PartIIICeiling(f1);
    if Clause_469_i_1_EligibleForSpecialAllowance(f1) && m2 < line21 {
      RoundRatioMonotone(line21 - m2, line21 - m1, 2);
    }
  }

  // Theorem 9a (Conflict divergence): For any individual at MAGI >= $250,000 ($125,000 MFS apart)
  // with pre-1990 LIHTC > 0, no other credits/income/losses, and sufficient Part IV tax delta,
  // `PartIIIPhasedOut` allows $0 while `PartIVUnphased` allows the pre-1990 LIHTC credit.
  lemma Lemma_469_Credits_Pre1990LihtcDivergence(f: Facts)
    requires ValidFacts(f)
    requires Clause_469_i_1_EligibleForSpecialAllowance(f)
    requires Clause_8582CR_Line10_ClampedMagi(f) >= Clause_8582CR_Line21_PartIIICeiling(f)
    requires f.line1aCurrent == 0 && f.line1bPriorActiveBothYears == 0
    requires f.rehabCurrent == 0 && f.rehabPrior == 0
    requires f.lihtcPre1990Current > 0 && f.lihtcPre1990Prior == 0
    requires f.lihtcPost1989Current == 0 && f.lihtcPost1989Prior == 0
    requires f.line4aOtherCurrent == 0 && f.line4bOtherPrior == 0
    requires f.netPassiveIncome <= f.entireDispositionLoss
    requires f.form8582Line9LossAllowance == 0
    requires f.partIVTaxBefore - f.partIVTaxAfter >= f.lihtcPre1990Current
    ensures
      var rPhased := ComputeExpectedReturn(f, Policy(PartIIIPhasedOut));
      var rUnphased := ComputeExpectedReturn(f, Policy(PartIVUnphased));
      rPhased.line37AllowedCredits == 0 &&
      rUnphased.line37AllowedCredits == f.lihtcPre1990Current &&
      rPhased.line37AllowedCredits != rUnphased.line37AllowedCredits
  {}

  // Concrete witness instantiating `Lemma_469_Credits_Pre1990LihtcDivergence` at MAGI = $250,000.
  const LIHTC_PRE1990_DIVERGENCE_WITNESS: Facts := Facts(
    taxpayerKind := Individual,
    filingStatus := Single,
    livedWithSpouseAtAnyTime := false,
    modifiedAgi := 250000,
    line1aCurrent := 0,
    line1bPriorActiveBothYears := 0,
    rehabCurrent := 0,
    rehabPrior := 0,
    lihtcPre1990Current := 5000,
    lihtcPre1990Prior := 0,
    lihtcPost1989Current := 0,
    lihtcPost1989Prior := 0,
    line4aOtherCurrent := 0,
    line4bOtherPrior := 0,
    netPassiveIncome := 0,
    entireDispositionLoss := 0,
    taxOnTIWithNetPassive := 0,
    taxOnTIWithoutNetPassive := 0,
    form8582Line9LossAllowance := 0,
    partIITaxBefore := 0,
    partIITaxAfter := 0,
    partIIITaxBefore := 0,
    partIIITaxAfter := 0,
    partIVTaxBefore := 6000,
    partIVTaxAfter := 0
  )

  lemma Lemma_469_Credits_Pre1990LihtcDivergenceWitness()
    ensures
      var rPhased := ComputeExpectedReturn(LIHTC_PRE1990_DIVERGENCE_WITNESS, Policy(PartIIIPhasedOut));
      var rUnphased := ComputeExpectedReturn(LIHTC_PRE1990_DIVERGENCE_WITNESS, Policy(PartIVUnphased));
      rPhased.line37AllowedCredits == 0 &&
      rUnphased.line37AllowedCredits == 5000
  {
    Lemma_469_Credits_Pre1990LihtcDivergence(LIHTC_PRE1990_DIVERGENCE_WITNESS);
  }

  // Theorem 9b (Conflict boundary proof): When there are no pre-1990 LIHTC credits,
  // both readings agree identically on every single return line.
  lemma Lemma_469_Credits_Pre1990LihtcBoundaryAgreement(f: Facts)
    requires f.lihtcPre1990Current == 0 && f.lihtcPre1990Prior == 0
    ensures
      ComputeExpectedReturn(f, Policy(PartIIIPhasedOut)) ==
      ComputeExpectedReturn(f, Policy(PartIVUnphased))
  {}

  // =========================================================================
  // 6. Statutory Subdivision Coverage Manifest (IRC § 469 — Credits Scope)
  // =========================================================================

  function ClauseCitations(): seq<ClauseCitation> {
    [
      ClauseCitation("Clause_469_a_2_IsSubjectTo469", [IrsSourceIds.USC_s469__a]),
      ClauseCitation("Clause_469_i_1_EligibleForSpecialAllowance", [IrsSourceIds.USC_s469__i_1, IrsSourceIds.USC_s469__i_5, IrsSourceIds.CORPUS_irs_8582cr_face_2025__face_part_i__b02]),
      ClauseCitation("Clause_469_i_2_MaxSpecialAllowance", [IrsSourceIds.USC_s469__i_2, IrsSourceIds.USC_s469__i_5, IrsSourceIds.CORPUS_irs_8582cr_inst_2025__line_12__b01]),
      ClauseCitation("Clause_469_i_3_A_PartIIPhaseoutStart", [IrsSourceIds.USC_s469__i_3_A, IrsSourceIds.USC_s469__i_5, IrsSourceIds.CORPUS_irs_8582cr_inst_2025__line_21__b01]),
      ClauseCitation("Clause_8582CR_Line9_PartIICeiling", [IrsSourceIds.CORPUS_irs_8582cr_face_2025__face_part_ii__b01, IrsSourceIds.CORPUS_irs_8582cr_inst_2025__line_9__b01]),
      ClauseCitation("Clause_469_i_3_B_PartIIIPhaseoutStart", [IrsSourceIds.USC_s469__i_3_B, IrsSourceIds.USC_s469__i_5, IrsSourceIds.CORPUS_irs_8582cr_inst_2025__line_21__b01]),
      ClauseCitation("Clause_8582CR_Line21_PartIIICeiling", [IrsSourceIds.CORPUS_irs_8582cr_face_2025__face_part_iii__b01, IrsSourceIds.CORPUS_irs_8582cr_inst_2025__line_21__b01]),
      ClauseCitation("Clause_8582CR_Line1c", [IrsSourceIds.CORPUS_irs_8582cr_face_2025__face_part_i__b01, IrsSourceIds.CORPUS_irs_8582cr_inst_2025__lines_1a_through_1c__b02]),
      ClauseCitation("Clause_8582CR_Line2c", [IrsSourceIds.CORPUS_irs_8582cr_face_2025__face_part_i__b01]),
      ClauseCitation("Clause_8582CR_Line3c", [IrsSourceIds.USC_s469__i_3_C, IrsSourceIds.CORPUS_irs_8582cr_face_2025__face_part_i__b01]),
      ClauseCitation("Clause_8582CR_Line4c", [IrsSourceIds.CORPUS_irs_8582cr_face_2025__face_part_i__b02, IrsSourceIds.CORPUS_irs_8582cr_inst_2025__lines_1a_through_1c__b02]),
      ClauseCitation("Clause_8582CR_Line5_TotalPassiveCredits", [IrsSourceIds.USC_s469__d, IrsSourceIds.CORPUS_irs_8582cr_face_2025__face_part_i__b02]),
      ClauseCitation("Clause_8582CR_AdjustedNetPassiveIncome", [IrsSourceIds.CORPUS_irs_8582cr_inst_2025__line_6__b01]),
      ClauseCitation("Clause_8582CR_Line6_TaxOnNetPassiveIncome", [IrsSourceIds.USC_s469__d, IrsSourceIds.CORPUS_irs_8582cr_face_2025__face_part_i__b02, IrsSourceIds.CORPUS_irs_8582cr_inst_2025__line_6__b01]),
      ClauseCitation("Clause_8582CR_Line7_ExcessPassiveCredits", [IrsSourceIds.CORPUS_irs_8582cr_face_2025__face_part_i__b02, IrsSourceIds.CORPUS_irs_8582cr_inst_2025__line_7__b01]),
      ClauseCitation("Clause_8582CR_Line10_ClampedMagi", [IrsSourceIds.USC_s469__i_3_E, IrsSourceIds.CORPUS_irs_8582cr_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_8582CR_Line12_PartIIAllowance", [IrsSourceIds.CORPUS_irs_8582cr_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_8582CR_Line14_PartIIRemainingAllowance", [IrsSourceIds.USC_s469__i_3_D, IrsSourceIds.CORPUS_irs_8582cr_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_8582CR_Line15_PartIITaxAttributable", [IrsSourceIds.USC_s469__j_5, IrsSourceIds.CORPUS_irs_8582cr_inst_2025__line_15__b02]),
      ClauseCitation("Clause_8582CR_Line16_PartIIAllowedCredit", [IrsSourceIds.CORPUS_irs_8582cr_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_8582CR_Line19_RemainingAfterPartII", [IrsSourceIds.CORPUS_irs_8582cr_face_2025__face_part_iii__b01]),
      ClauseCitation("Clause_8582CR_Line24_PartIIIAllowance", [IrsSourceIds.CORPUS_irs_8582cr_face_2025__face_part_iii__b01]),
      ClauseCitation("Clause_8582CR_Line26_PartIIIRemainingAllowance", [IrsSourceIds.USC_s469__i_3_D, IrsSourceIds.CORPUS_irs_8582cr_face_2025__face_part_iii__b01]),
      ClauseCitation("Clause_8582CR_Line27_PartIIITaxAttributable", [IrsSourceIds.USC_s469__j_5, IrsSourceIds.CORPUS_irs_8582cr_inst_2025__line_21__b01]),
      ClauseCitation("Clause_8582CR_Line30_PartIIIAllowedCredit", [IrsSourceIds.CORPUS_irs_8582cr_face_2025__face_part_iii__b01]),
      ClauseCitation("Clause_8582CR_Line33_RemainingAfterPartIII", [IrsSourceIds.CORPUS_irs_8582cr_face_2025__face_part_iv__b01]),
      ClauseCitation("Clause_8582CR_PartIVUnphasedAllowance", [IrsSourceIds.USC_s469__i_3_C, IrsSourceIds.USC_s469__i_3_D]),
      ClauseCitation("Clause_8582CR_Line35_PartIVTaxAttributable", [IrsSourceIds.USC_s469__i_3_C, IrsSourceIds.CORPUS_irs_8582cr_face_2025__face_part_iv__b01]),
      ClauseCitation("Clause_8582CR_Line36_PartIVAllowedCredit", [IrsSourceIds.CORPUS_irs_8582cr_face_2025__face_part_iv__b01]),
      ClauseCitation("Clause_8582CR_SpecialAllowanceTotal", [IrsSourceIds.USC_s469__i_1, IrsSourceIds.USC_s469__i_3_D]),
      ClauseCitation("Clause_8582CR_Line37_AllowedCredits", [IrsSourceIds.USC_s469__a, IrsSourceIds.CORPUS_irs_8582cr_inst_2025__line_7__b01]),
      ClauseCitation("Clause_469_b_SuspendedCreditsCarryforward", [IrsSourceIds.USC_s469__b])
    ]
  }

  function OutOfScopeBlocks(): seq<OutOfScopeBlock> {
    [
      OutOfScopeBlock(IrsSourceIds.USC_s469__c, "Passive activity definition heading is an activity-classification rule determined upstream of Form 8582-CR."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__c_1, "Trade or business without material participation test is classified upstream before Form 8582-CR."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__c_2, "Per se rental activity passive classification is determined upstream before Form 8582-CR."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__c_3_A, "Oil and gas working-interest non-passive exception is classified upstream of Form 8582-CR."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__c_3_B, "Subsequent-year oil and gas working-interest income rule is classified upstream of Form 8582-CR."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__c_4, "Material participation irrelevance for paragraphs (2) and (3) is an upstream classification rule."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__c_5, "Research and experimentation trade-or-business inclusion is an upstream classification rule."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__c_6, "Regulatory trade-or-business extension under § 469(c)(6) is an upstream classification rule."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__c_7_A, "Real estate professional rental exception is formalized in IRC_469_PassiveLoss, not Form 8582-CR."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__c_7_B, "Real estate professional 750-hour / >50% test is formalized in IRC_469_PassiveLoss."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__c_7_C, "Real property trade or business definition is an upstream classification rule."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__c_7_D, "Closely-held C corporation and 5%-owner employee rules for § 469(c)(7) are upstream classification rules."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__e, "Special passive income/loss rules heading is applied upstream when computing netPassiveIncome."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__e_1, "Portfolio income exclusion (interest, dividends, royalties) is applied upstream on Form 8582."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__e_2, "Closely-held C corporation net active income offset applies to Form 8810 corporate returns."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__e_3, "Earned income personal-services exclusion is applied upstream before passive activity netting."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__e_4, "Dividends-received deduction adjustment applies only to C corporations under § 469(e)(2)."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__f, "Former passive activities heading is handled at the activity-level carryover schedule upstream."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__f_1, "Former passive activity prior-year credit allowance against same-activity tax is tracked upstream."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__f_2, "Change in status of closely-held C corp or PSC applies only to corporate returns."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__f_3, "Former passive activity definition applies only within § 469(f)."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__g, "Entire-interest disposition heading applies to passive losses (Form 8582), not passive credits."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__g_1, "Fully taxable disposition loss trigger applies to Form 8582; disposition loss enters Form 8582-CR Line 6."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__g_2, "Disposition by death loss rule applies to passive losses on Form 8582, not passive credits."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__g_3, "Installment sale proportionate loss release applies to passive losses on Form 8582."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__h, "Material participation definition heading is evaluated upstream during activity classification."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__h_1, "Regular, continuous, and substantial material participation test is determined upstream."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__h_2, "Limited partner material participation restriction is determined upstream during activity intake."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__h_3, "Retired farmer/surviving spouse material participation rule is determined upstream."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__h_4, "Closely-held C corporation and PSC material participation tests apply to corporate returns."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__h_5, "Spousal material participation attribution is evaluated upstream during activity classification."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__i_4, "Estate 2-year active-participation special allowance rule applies to Form 1041 estates, not individual returns."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__i_6, "Active participation 10%-ownership and limited-partner test is determined upstream when populating Line 1."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__j, "Other definitions heading contains no standalone Form 8582-CR computation formula."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__j_1, "Closely-held C corporation definition is classified upstream via TaxpayerKind.CloselyHeldCCorp."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__j_2, "Personal service corporation definition is classified upstream via TaxpayerKind.PersonalServiceCorp."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__j_3, "Regular tax liability cross-reference to § 26(b) is supplied via tax-before/tax-after inputs."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__j_4, "Per-activity passive loss/credit pro-rata allocation is formalized in IRC_469_PassiveLoss."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__j_6, "Gift disposition basis increase applies to suspended passive losses, not Form 8582-CR credits."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__j_7, "Qualified residence interest exclusion applies to passive loss computation on Form 8582."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__j_8, "Rental activity definition is evaluated upstream when classifying activities."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__j_9, "Election to increase property basis by disallowed credit upon disposition is an election outside Form 8582-CR."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__j_10, "Section 280A dwelling-unit coordination is formalized in IRC_280A_HomeOfficeRental."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__j_11, "Affiliated corporate group aggregation applies only to consolidated C corporation returns."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__j_12, "Estate/trust distribution basis adjustment applies to Form 1041 fiduciary returns."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__k_1, "Publicly traded partnership (PTP) separate basket rule is computed on separate PTP worksheets outside Form 8582-CR."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__k_2, "Publicly traded partnership definition applies only to § 469(k) separate PTP worksheets."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__k_3, "PTP disposition coordination with § 469(g) applies only to separate PTP worksheets."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__k_4, "Regulated investment company application of § 469(k) applies only to corporate/RIC returns."),
      OutOfScopeBlock(IrsSourceIds.USC_s469__l, "Treasury regulatory authority under § 469(l) contains no self-executing Form 8582-CR formula.")
    ]
  }

  function Coverage(): ModuleCoverage {
    ModuleCoverage(
      "IRC_469_PassiveCredits",
      [IrsSourceIds.SEC_USC_s469],
      ClauseCitations(),
      OutOfScopeBlocks()
    )
  }
}
