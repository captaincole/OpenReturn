/*
 * Blind Statute-Up Return Checker: IRC § 164(b)(6)–(7) — 2025 SALT Deduction Cap
 *
 * Strictly derived from:
 *   - 26 U.S.C. § 164 (as amended by Pub. L. 119-21 § 70120 for TY 2025)
 *   - 2025 Schedule A (Form 1040) face and instructions (lines 5a–5e and SALT Worksheet)
 *   - Shared core types: formal/dafny/shared/TaxCore.dfy
 *
 * Tax Year: 2025
 * Schedule A (Form 1040), lines 5a–5e and State and Local Tax Deduction Worksheet.
 *
 * Scope note on § 164(b)(6):
 *   This module checks the Schedule A lines 5d and 5e SALT cap arithmetic under
 *   § 164(b)(6)(B) and (b)(7). Upstream categorization rules — including
 *   § 164(b)(6)(A) (denial of foreign real property taxes) and the § 164(b)(6)
 *   flush-text exception for trade-or-business / § 212 taxes — are assumed to
 *   have already excluded those items from Schedule A lines 5a–5c.
 *
 * Documented textual choices via `Policy`:
 *   1. `mfsPhaseoutRule` (`164-MFS-1`, textual ambiguity — no published text adopts `HalveEachConstant`):
 *      - `HalveAfterFloor` (literal § 164(b)(6)(B) and 2025 Schedule A Worksheet lines 5–10):
 *        compute the phased-down limit using $40,000 base, $250,000 MFS threshold, 30% reduction,
 *        and $10,000 floor, then halve for MFS.
 *      - `HalveEachConstant`: halve base ($20,000), threshold ($250,000), and floor ($5,000) before
 *        applying the 30% reduction.
 *   2. `housingDeductionRule` (`164-B7BIV-HOUSING-DEDUCTION`, OPEN partial conflict):
 *      - `AddNoDeduction` (literal § 164(b)(7)(B)(iv)): add back only amounts "excluded from gross
 *        income under section 911, 931, or 933"; the § 911(c)(4)(A) foreign housing deduction
 *        (Form 2555 line 50) is a deduction, not an exclusion.
 *      - `AddHousingDeduction` (2025 Schedule A SALT Worksheet line 3c): add Form 2555 line 50.
 */

include "../../shared/TaxCore.dfy"
include "SourceIds.dfy"

module IRC_164_SaltCap {
  import opened TaxCore
  import IrsSourceIds

  // ---------------------------------------------------------------------------
  // Policy
  // ---------------------------------------------------------------------------

  datatype MfsPhaseoutRule =
    | HalveAfterFloor
    | HalveEachConstant

  datatype HousingDeductionRule =
    | AddNoDeduction
    | AddHousingDeduction

  datatype Policy = Policy(
    mfsPhaseoutRule: MfsPhaseoutRule,
    housingDeductionRule: HousingDeductionRule
  )

  // Textual reading ambiguity (diverges ONLY for MFS filers with $250,000 < MAGI < $350,000).
  // No published authority adopts HalveEachConstant; recorded to prove the exact divergence zone.
  const ACTIVE_MFS_SALT_RULE: RuleChoice<MfsPhaseoutRule> := RuleChoice(
    id             := "164-MFS-1",
    chosen         := HalveAfterFloor,
    rejected       := HalveEachConstant,
    chosenSource   := IrsSourceIds.USC_s164__b_6 + "; " + IrsSourceIds.CORPUS_irs_1040sa_inst_2025__interest_you_paid__b04 + "; " + IrsSourceIds.CORPUS_irs_1040sa_inst_2025__line_5e__b01,
    rejectedSource := IrsSourceIds.USC_s164__b_6 + "; " + IrsSourceIds.USC_s164__b_7_B_i,
    reason         := "Follows literal IRC 164(b)(6)(B) ('half the applicable limitation amount') and 2025 Schedule A SALT Worksheet lines 5-10. No published text adopts HalveEachConstant."
  )

  // Partial conflict (OPEN): literal § 164(b)(7)(B)(iv) adds only amounts excluded from gross
  // income under §§ 911, 931, or 933, whereas Schedule A SALT Worksheet line 3c also adds Form 2555
  // line 50 (the § 911(c)(4)(A) foreign housing deduction). Mirrors 24-B1-HOUSING-DEDUCTION.
  const ACTIVE_HOUSING_DEDUCTION_RULE: RuleChoice<HousingDeductionRule> := RuleChoice(
    id             := "164-B7BIV-HOUSING-DEDUCTION",
    chosen         := AddNoDeduction,
    rejected       := AddHousingDeduction,
    chosenSource   := IrsSourceIds.USC_s164__b_7_B_iv,
    rejectedSource := IrsSourceIds.CORPUS_irs_1040sa_inst_2025__interest_you_paid__b02,
    reason         := "IRC 164(b)(7)(B)(iv) adds back only 'any amount excluded from gross income under section 911, 931, or 933'. The foreign housing deduction (Form 2555 line 50, § 911(c)(4)(A)) is a deduction, not an exclusion, though Schedule A SALT Worksheet line 3c adds it back. Open for a tax professional."
  )

  const DEFAULT_POLICY: Policy := Policy(
    ACTIVE_MFS_SALT_RULE.chosen,
    ACTIVE_HOUSING_DEDUCTION_RULE.chosen
  )

  function MfsConflictRecord(): RuleConflictRecord {
    RuleConflictRecord(
      id             := ACTIVE_MFS_SALT_RULE.id,
      moduleName     := "IRC_164_SaltCap",
      kind           := "ambiguity",
      chosenLabel    := "HalveAfterFloor",
      rejectedLabel  := "HalveEachConstant",
      chosenSource   := ACTIVE_MFS_SALT_RULE.chosenSource,
      rejectedSource := ACTIVE_MFS_SALT_RULE.rejectedSource,
      whenScope      := "filingStatus == MFS && 250000 < magi < 350000",
      reason         := ACTIVE_MFS_SALT_RULE.reason
    )
  }

  function HousingDeductionConflictRecord(): RuleConflictRecord {
    RuleConflictRecord(
      id             := ACTIVE_HOUSING_DEDUCTION_RULE.id,
      moduleName     := "IRC_164_SaltCap",
      kind           := "partial_conflict",
      chosenLabel    := "AddNoDeduction",
      rejectedLabel  := "AddHousingDeduction",
      chosenSource   := ACTIVE_HOUSING_DEDUCTION_RULE.chosenSource,
      rejectedSource := ACTIVE_HOUSING_DEDUCTION_RULE.rejectedSource,
      whenScope      := "foreignHousingDeduction911 > 0 && MAGI crosses or lies in SALT phaseout range",
      reason         := ACTIVE_HOUSING_DEDUCTION_RULE.reason
    )
  }

  function ConflictRecords(): seq<RuleConflictRecord> {
    [MfsConflictRecord(), HousingDeductionConflictRecord()]
  }

  // ---------------------------------------------------------------------------
  // 2025 Statutory Constants (verified against verbatim text by checkNumbers.mjs)
  // ---------------------------------------------------------------------------

  const BASE_LIMIT_2025 := StatuteNumber(40000, "calendar year 2025, $40,000", IrsSourceIds.USC_s164__b_7_A)
  const THRESHOLD_2025 := StatuteNumber(500000, "calendar year 2025, $500,000", IrsSourceIds.USC_s164__b_7_B_ii)
  const FLOOR_2025 := StatuteNumber(10000, "less than $10,000", IrsSourceIds.USC_s164__b_7_B_iii)
  const PHASEOUT_RATE_PCT := StatuteNumber(30, "reduced by 30 percent", IrsSourceIds.USC_s164__b_7_B_i)

  // Statutory "half" divisor (2) for married filing separately.
  const HALF_DIVISOR: int := 1 + 1

  // ---------------------------------------------------------------------------
  // Typed Input Facts & Return Snapshot
  // ---------------------------------------------------------------------------

  datatype Facts = Facts(
    filingStatus: FilingStatus,
    // Form 1040 or 1040-SR, line 11b (AGI); may be negative
    agi: Dollars,
    // IRC § 911 exclusion (Form 2555, line 45)
    excludedForeignEarnedIncome911: Dollars,
    // IRC § 911(c)(4)(A) foreign housing deduction (Form 2555, line 50; governed by housingDeductionRule)
    foreignHousingDeduction911: Dollars,
    // IRC § 931 exclusion (Form 4563, line 15)
    excludedAmericanSamoaIncome931: Dollars,
    // IRC § 933 exclusion (Puerto Rico income excluded)
    excludedPuertoRicoIncome933: Dollars,
    // Schedule A line 5a: state/local income tax or elected general sales tax
    // (upstream intake excludes trade/business and § 212 taxes per § 164(b)(6) flush text)
    saltIncomeOrSalesTax5a: Dollars,
    // Schedule A line 5b: state/local real estate tax
    // (upstream intake excludes foreign real property taxes per § 164(b)(6)(A) and trade/business taxes)
    saltRealEstateTax5b: Dollars,
    // Schedule A line 5c: state/local personal property tax
    saltPersonalPropertyTax5c: Dollars
  )

  predicate FactsValid(f: Facts) {
    f.excludedForeignEarnedIncome911 >= 0 &&
    f.foreignHousingDeduction911 >= 0 &&
    f.excludedAmericanSamoaIncome931 >= 0 &&
    f.excludedPuertoRicoIncome933 >= 0 &&
    f.saltIncomeOrSalesTax5a >= 0 &&
    f.saltRealEstateTax5b >= 0 &&
    f.saltPersonalPropertyTax5c >= 0
  }

  // Only real Schedule A printed lines (5d and 5e); MAGI and the SALT cap are
  // internal worksheet steps not printed on Schedule A.
  datatype ReturnSnapshot = ReturnSnapshot(
    saltPaid5d: Dollars,       // Schedule A line 5d
    saltDeduction5e: Dollars   // Schedule A line 5e
  )

  // ---------------------------------------------------------------------------
  // Clause-Atomic Statutory Functions
  // ---------------------------------------------------------------------------

  function Clause_164_b7A_BaseLimit2025(): Dollars {
    BASE_LIMIT_2025.value
  }

  // Maximum possible SALT cap: $40,000 ($20,000 MFS).
  function Clause_164_b6B_EffectiveCapMax(status: FilingStatus): Dollars {
    if status.MFS? then RoundRatio(Clause_164_b7A_BaseLimit2025(), HALF_DIVISOR)
    else Clause_164_b7A_BaseLimit2025()
  }

  // Effective pre-phaseout base amount under the selected MFS policy.
  function Clause_164_b6B_EffectiveBaseLimit(status: FilingStatus, p: Policy): Dollars {
    if p.mfsPhaseoutRule.HalveEachConstant? then
      Clause_164_b6B_EffectiveCapMax(status)
    else
      Clause_164_b7A_BaseLimit2025()
  }

  function Clause_164_b7Bii_Threshold2025(): Dollars {
    THRESHOLD_2025.value
  }

  // "over the threshold amount (half the threshold amount in the case of a married individual filing a separate return)"
  function Clause_164_b7Bi_EffectiveThreshold(status: FilingStatus): Dollars {
    if status.MFS? then
      RoundRatio(Clause_164_b7Bii_Threshold2025(), HALF_DIVISOR)
    else
      Clause_164_b7Bii_Threshold2025()
  }

  function Clause_164_b7Biii_Floor2025(): Dollars {
    FLOOR_2025.value
  }

  // Minimum possible SALT cap: $10,000 ($5,000 MFS).
  function Clause_164_b6B_EffectiveCapMin(status: FilingStatus): Dollars {
    if status.MFS? then RoundRatio(Clause_164_b7Biii_Floor2025(), HALF_DIVISOR)
    else Clause_164_b7Biii_Floor2025()
  }

  // Effective floor applied prior to optional post-floor MFS halving.
  function Clause_164_b6B_EffectiveFloor(status: FilingStatus, p: Policy): Dollars {
    if p.mfsPhaseoutRule.HalveEachConstant? then
      Clause_164_b6B_EffectiveCapMin(status)
    else
      Clause_164_b7Biii_Floor2025()
  }

  // "adjusted gross income increased by any amount excluded from gross income under section 911, 931, or 933."
  function Clause_164_b7Biv_MAGI(f: Facts, p: Policy): Dollars {
    f.agi
      + f.excludedForeignEarnedIncome911
      + (if p.housingDeductionRule.AddHousingDeduction? then f.foreignHousingDeduction911 else 0)
      + f.excludedAmericanSamoaIncome931
      + f.excludedPuertoRicoIncome933
  }

  // Excess (if any) of MAGI over the effective threshold amount.
  function Clause_164_b7Bi_MagiExcess(magi: Dollars, status: FilingStatus): Dollars {
    Pos(magi - Clause_164_b7Bi_EffectiveThreshold(status))
  }

  // "30 percent of the excess (if any)" using exact half-up integer rounding.
  function Clause_164_b7Bi_Reduction(excess: Dollars): Dollars {
    RoundRatio(PHASEOUT_RATE_PCT.value * excess, PERCENT)
  }

  // Apply reduction without falling below the floor.
  function Clause_164_b7Biii_FlooredLimit(base: Dollars, reduction: Dollars, floor: Dollars): Dollars {
    Max(floor, base - reduction)
  }

  // "half the amount on line 9 if married filing separately"
  function Clause_164_b6B_ApplyMfsHalving(status: FilingStatus, amount: Dollars, p: Policy): Dollars {
    if status.MFS? && p.mfsPhaseoutRule.HalveAfterFloor? then
      RoundRatio(amount, HALF_DIVISOR)
    else
      amount
  }

  // Full 2025 SALT cap computation.
  function Clause_164_SaltCap(magi: Dollars, status: FilingStatus, p: Policy): Dollars {
    var base := Clause_164_b6B_EffectiveBaseLimit(status, p);
    var floor := Clause_164_b6B_EffectiveFloor(status, p);
    var excess := Clause_164_b7Bi_MagiExcess(magi, status);
    var reduction := Clause_164_b7Bi_Reduction(excess);
    var floored := Clause_164_b7Biii_FlooredLimit(base, reduction, floor);
    Clause_164_b6B_ApplyMfsHalving(status, floored, p)
  }

  // Schedule A line 5d: sum of lines 5a, 5b, and 5c.
  function Clause_164_b6B_TotalSaltPaid5d(f: Facts): Dollars {
    f.saltIncomeOrSalesTax5a + f.saltRealEstateTax5b + f.saltPersonalPropertyTax5c
  }

  // Schedule A line 5e: smaller of line 5d or applicable SALT cap.
  function Clause_164_b6B_AllowableSaltDeduction5e(saltPaid5d: Dollars, saltCap: Dollars): Dollars {
    Min(saltPaid5d, saltCap)
  }

  // ---------------------------------------------------------------------------
  // Declarative Compliance Specification
  // ---------------------------------------------------------------------------

  predicate ReturnObeys_IRC_164(f: Facts, p: Policy, r: ReturnSnapshot) {
    var expectedMagi := Clause_164_b7Biv_MAGI(f, p);
    var expectedCap := Clause_164_SaltCap(expectedMagi, f.filingStatus, p);
    r.saltPaid5d == Clause_164_b6B_TotalSaltPaid5d(f) &&
    r.saltDeduction5e == Clause_164_b6B_AllowableSaltDeduction5e(r.saltPaid5d, expectedCap)
  }

  // ---------------------------------------------------------------------------
  // Runtime Checker with Verified Soundness
  // ---------------------------------------------------------------------------

  function Check_IRC_164(f: Facts, r: ReturnSnapshot, p: Policy := DEFAULT_POLICY): seq<ClauseViolation>
    ensures |Check_IRC_164(f, r, p)| == 0 ==> ReturnObeys_IRC_164(f, p, r)
  {
    var expectedMagi := Clause_164_b7Biv_MAGI(f, p);
    var expectedPaid5d := Clause_164_b6B_TotalSaltPaid5d(f);
    var expectedCap := Clause_164_SaltCap(expectedMagi, f.filingStatus, p);
    var expectedDeduction5e := Clause_164_b6B_AllowableSaltDeduction5e(expectedPaid5d, expectedCap);

    var v1 :=
      if r.saltPaid5d != expectedPaid5d then
        [ClauseViolation("IRC 164", "164(b)(6)(B)", "Schedule A line 5d must equal lines 5a + 5b + 5c", expectedPaid5d, r.saltPaid5d)]
      else [];
    var v2 :=
      if r.saltDeduction5e != expectedDeduction5e then
        [ClauseViolation("IRC 164", "164(b)(6)-(7)", "Schedule A line 5e must equal Min(line 5d, SALT cap)", expectedDeduction5e, r.saltDeduction5e)]
      else [];
    v1 + v2
  }

  // ---------------------------------------------------------------------------
  // Statutory Subdivision Coverage & Citation Manifest
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<TaxCore.ClauseCitation> {
    [
      TaxCore.ClauseCitation("Clause_164_b7A_BaseLimit2025", [
        IrsSourceIds.USC_s164__b_7_A,
        IrsSourceIds.CORPUS_irs_1040sa_inst_2025__interest_you_paid__b02
      ]),
      TaxCore.ClauseCitation("Clause_164_b6B_EffectiveCapMax", [
        IrsSourceIds.USC_s164__b_6,
        IrsSourceIds.CORPUS_irs_1040sa_face_2025__face_page_1__b02
      ]),
      TaxCore.ClauseCitation("Clause_164_b6B_EffectiveBaseLimit", [
        IrsSourceIds.USC_s164__b_6
      ]),
      TaxCore.ClauseCitation("Clause_164_b7Bii_Threshold2025", [
        IrsSourceIds.USC_s164__b_7_B_ii
      ]),
      TaxCore.ClauseCitation("Clause_164_b7Bi_EffectiveThreshold", [
        IrsSourceIds.USC_s164__b_7_B_i,
        IrsSourceIds.CORPUS_irs_1040sa_inst_2025__interest_you_paid__b03
      ]),
      TaxCore.ClauseCitation("Clause_164_b7Biii_Floor2025", [
        IrsSourceIds.USC_s164__b_7_B_iii
      ]),
      TaxCore.ClauseCitation("Clause_164_b6B_EffectiveCapMin", [
        IrsSourceIds.USC_s164__b_7_B_iii,
        IrsSourceIds.CORPUS_irs_1040sa_inst_2025__what_s_new__b01
      ]),
      TaxCore.ClauseCitation("Clause_164_b6B_EffectiveFloor", [
        IrsSourceIds.USC_s164__b_6,
        IrsSourceIds.USC_s164__b_7_B_iii
      ]),
      TaxCore.ClauseCitation("Clause_164_b7Biv_MAGI", [
        IrsSourceIds.USC_s164__b_7_B_iv,
        IrsSourceIds.CORPUS_irs_1040sa_inst_2025__interest_you_paid__b02
      ]),
      TaxCore.ClauseCitation("Clause_164_b7Bi_MagiExcess", [
        IrsSourceIds.USC_s164__b_7_B_i,
        IrsSourceIds.CORPUS_irs_1040sa_inst_2025__interest_you_paid__b03
      ]),
      TaxCore.ClauseCitation("Clause_164_b7Bi_Reduction", [
        IrsSourceIds.USC_s164__b_7_B_i,
        IrsSourceIds.CORPUS_irs_1040sa_inst_2025__interest_you_paid__b03
      ]),
      TaxCore.ClauseCitation("Clause_164_b7Biii_FlooredLimit", [
        IrsSourceIds.USC_s164__b_7_B_iii,
        IrsSourceIds.CORPUS_irs_1040sa_inst_2025__interest_you_paid__b03
      ]),
      TaxCore.ClauseCitation("Clause_164_b6B_ApplyMfsHalving", [
        IrsSourceIds.USC_s164__b_6,
        IrsSourceIds.CORPUS_irs_1040sa_inst_2025__interest_you_paid__b04
      ]),
      TaxCore.ClauseCitation("Clause_164_SaltCap", [
        IrsSourceIds.USC_s164__b_6,
        IrsSourceIds.USC_s164__b_7_A,
        IrsSourceIds.USC_s164__b_7_B_i,
        IrsSourceIds.USC_s164__b_7_B_iii,
        IrsSourceIds.CORPUS_irs_1040sa_inst_2025__line_5e__b01
      ]),
      TaxCore.ClauseCitation("Clause_164_b6B_TotalSaltPaid5d", [
        IrsSourceIds.CORPUS_irs_1040sa_face_2025__face_page_1__b01,
        IrsSourceIds.CORPUS_irs_1040sa_inst_2025__line_5__b01
      ]),
      TaxCore.ClauseCitation("Clause_164_b6B_AllowableSaltDeduction5e", [
        IrsSourceIds.USC_s164__b_6,
        IrsSourceIds.CORPUS_irs_1040sa_face_2025__face_page_1__b02,
        IrsSourceIds.CORPUS_irs_1040sa_inst_2025__line_5e__b01
      ])
    ]
  }

  function OutOfScopeSubdivisions(): seq<TaxCore.OutOfScopeBlock> {
    [
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s164__a, "General deduction categorization for taxes paid is an upstream intake fact on lines 5a-5c."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s164__b, "Introductory heading for § 164(b) definitions and special rules; operative cap paragraphs are cited directly."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s164__b_1, "Ad valorem personal property tax qualification is determined upstream before Schedule A line 5c."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s164__b_2, "State/local/possession taxing authority classification is determined upstream before Schedule A line 5."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s164__b_3, "Foreign tax definition is outside Schedule A SALT cap; foreign income taxes flow to Form 1116 or line 6."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s164__b_4, "Generation-skipping transfer (GST) tax on income distributions is outside individual SALT cap scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s164__b_5, "General sales tax election introductory heading; income vs. sales tax choice is an upstream line 5a input."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s164__b_5_A, "Election to deduct state and local general sales taxes in lieu of income taxes is an upstream line 5a choice."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s164__b_5_B, "Definition of general sales tax rate structure is outside SALT cap calculation (upstream line 5a input)."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s164__b_5_C, "Special sales tax rules for food, clothing, medical supplies, and motor vehicles are upstream line 5a inputs."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s164__b_5_D, "Special sales tax rules for items taxed at different rates are upstream line 5a worksheet calculations."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s164__b_5_E, "Compensating use tax equivalence rules are upstream line 5a sales tax qualification rules."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s164__b_5_F, "Special motor vehicle sales tax rate cap rules are upstream line 5a sales tax worksheet inputs."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s164__b_5_G, "Separately stated general sales tax treatment is an upstream line 5a qualification rule."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s164__b_5_H, "IRS Optional State Sales Tax Tables computation is an upstream Schedule A line 5a worksheet."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s164__c, "Deduction denial for special assessments and real property transfer taxes is upstream of Schedule A line 5b."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s164__d_1, "Real property tax apportionment between buyer and seller on sale is an upstream closing-statement input."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s164__d_2_A, "Special accrual-method buyer/seller real property tax timing rules are upstream of Schedule A line 5b."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s164__d_2_B, "Special real property tax deduction timing rules for prior-year deductions are upstream of line 5b."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s164__e, "Corporate payment of shareholder-level taxes is a corporate tax rule outside individual Schedule A SALT."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s164__f, "Deduction for one-half of self-employment tax belongs to Schedule 1 / Schedule SE, outside the Schedule A SALT cap."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s164__g, "Statutory cross-references to §§ 275, 1012, and 6050E contain no independent computational rules.")
    ]
  }

  function Coverage(): TaxCore.ModuleCoverage {
    TaxCore.ModuleCoverage(
      moduleName := "IRC_164_SaltCap",
      coveredSections := [IrsSourceIds.SEC_USC_s164],
      clauseCitations := ClauseCitations(),
      outOfScope := OutOfScopeSubdivisions()
    )
  }

  // ---------------------------------------------------------------------------
  // Machine-Checked Z3 Theorems (Lemmas)
  // ---------------------------------------------------------------------------

  // Theorem 1: Floor & Ceiling Bounds for ALL filing statuses, MAGIs, and policies.
  lemma SaltCapWithinBounds(magi: Dollars, status: FilingStatus, p: Policy)
    ensures Clause_164_b6B_EffectiveCapMin(status) <= Clause_164_SaltCap(magi, status, p)
    ensures Clause_164_SaltCap(magi, status, p) <= Clause_164_b6B_EffectiveCapMax(status)
  {
    var excess := Clause_164_b7Bi_MagiExcess(magi, status);
    assert excess >= 0;
    RoundRatioNonNeg(PHASEOUT_RATE_PCT.value * excess, PERCENT);
    var reduction := Clause_164_b7Bi_Reduction(excess);
    assert reduction >= 0;

    var base := Clause_164_b6B_EffectiveBaseLimit(status, p);
    var floor := Clause_164_b6B_EffectiveFloor(status, p);
    var floored := Clause_164_b7Biii_FlooredLimit(base, reduction, floor);
    assert floor <= floored <= base;

    if status.MFS? && p.mfsPhaseoutRule.HalveAfterFloor? {
      RoundRatioMonotone(FLOOR_2025.value, floored, HALF_DIVISOR);
      RoundRatioMonotone(floored, BASE_LIMIT_2025.value, HALF_DIVISOR);
    }
  }

  // Theorem 2: Monotonicity — higher MAGI never raises the SALT cap.
  lemma SaltCapMonotoneInMagi(magi1: Dollars, magi2: Dollars, status: FilingStatus, p: Policy)
    requires magi1 <= magi2
    ensures Clause_164_SaltCap(magi1, status, p) >= Clause_164_SaltCap(magi2, status, p)
  {
    var excess1 := Clause_164_b7Bi_MagiExcess(magi1, status);
    var excess2 := Clause_164_b7Bi_MagiExcess(magi2, status);
    assert excess1 <= excess2;

    RoundRatioMonotone(PHASEOUT_RATE_PCT.value * excess1, PHASEOUT_RATE_PCT.value * excess2, PERCENT);
    var red1 := Clause_164_b7Bi_Reduction(excess1);
    var red2 := Clause_164_b7Bi_Reduction(excess2);
    assert red1 <= red2;

    var base := Clause_164_b6B_EffectiveBaseLimit(status, p);
    var floor := Clause_164_b6B_EffectiveFloor(status, p);
    var floored1 := Clause_164_b7Biii_FlooredLimit(base, red1, floor);
    var floored2 := Clause_164_b7Biii_FlooredLimit(base, red2, floor);
    assert floored1 >= floored2;

    if status.MFS? && p.mfsPhaseoutRule.HalveAfterFloor? {
      RoundRatioMonotone(floored2, floored1, HALF_DIVISOR);
    }
  }

  // Theorem 3: Uniqueness (no loophole) — any two compliant snapshots are identical.
  lemma SaltDeductionUnique(f: Facts, p: Policy, r1: ReturnSnapshot, r2: ReturnSnapshot)
    requires ReturnObeys_IRC_164(f, p, r1)
    requires ReturnObeys_IRC_164(f, p, r2)
    ensures r1 == r2
  {}

  // Theorem 4: Statutory non-negativity & bounds on Schedule A line 5e.
  lemma SaltDeductionBoundedAndNonNeg(f: Facts, p: Policy, r: ReturnSnapshot)
    requires FactsValid(f)
    requires ReturnObeys_IRC_164(f, p, r)
    ensures 0 <= r.saltDeduction5e <= r.saltPaid5d
    ensures r.saltDeduction5e <= Clause_164_b6B_EffectiveCapMax(f.filingStatus)
  {
    SaltCapWithinBounds(Clause_164_b7Biv_MAGI(f, p), f.filingStatus, p);
  }

  // Theorem 5: Taxpayers at or below the threshold receive the full statutory cap.
  lemma BelowThresholdGetsFullCap(magi: Dollars, status: FilingStatus, p: Policy)
    requires magi <= Clause_164_b7Bi_EffectiveThreshold(status)
    ensures Clause_164_SaltCap(magi, status, p) == Clause_164_b6B_EffectiveCapMax(status)
  {
    assert Clause_164_b7Bi_MagiExcess(magi, status) == 0;
    assert Clause_164_b7Bi_Reduction(0) == 0;
  }

  // Theorem 6: Exact divergence between the two MFS phaseout interpretations at the midpoint
  // of the MFS phaseout range ($300,000 = $250,000 + $50,000):
  //   HalveAfterFloor:   Max(10000, 40000 - 30% * 50000) / 2 = 25000 / 2 = $12,500
  //   HalveEachConstant: Max(5000,  20000 - 30% * 50000)     = Max(5000, 5000) = $5,000
  lemma MfsPoliciesDivergeAtMidpoint(h: HousingDeductionRule)
    ensures var mfsThreshold := Clause_164_b7Bi_EffectiveThreshold(MFS);
            var phaseoutSpan := RoundRatio((BASE_LIMIT_2025.value - FLOOR_2025.value) * PERCENT, PHASEOUT_RATE_PCT.value);
            var midpoint := mfsThreshold + RoundRatio(phaseoutSpan, HALF_DIVISOR);
            Clause_164_SaltCap(midpoint, MFS, Policy(HalveAfterFloor, h))
              > Clause_164_SaltCap(midpoint, MFS, Policy(HalveEachConstant, h))
  {}

  // Theorem 7: Exact conflict-zone boundary proof — outside MFS ($250k, $350k),
  // both MFS readings are mathematically identical (zero divergence).
  lemma SaltReadingsAgreeOutsideMfsPhaseout(magi: Dollars, status: FilingStatus, h: HousingDeductionRule)
    requires var mfsThreshold := Clause_164_b7Bi_EffectiveThreshold(MFS);
             var phaseoutSpan := RoundRatio((BASE_LIMIT_2025.value - FLOOR_2025.value) * PERCENT, PHASEOUT_RATE_PCT.value);
             status != MFS || magi <= mfsThreshold || magi >= mfsThreshold + phaseoutSpan
    ensures Clause_164_SaltCap(magi, status, Policy(HalveAfterFloor, h))
         == Clause_164_SaltCap(magi, status, Policy(HalveEachConstant, h))
  {
    var mfsThreshold := Clause_164_b7Bi_EffectiveThreshold(MFS);
    var phaseoutSpan := RoundRatio((BASE_LIMIT_2025.value - FLOOR_2025.value) * PERCENT, PHASEOUT_RATE_PCT.value);
    if status == MFS && magi >= mfsThreshold + phaseoutSpan {
      assert Clause_164_b7Bi_MagiExcess(magi, MFS) >= phaseoutSpan;
      RoundRatioMonotone(
        PHASEOUT_RATE_PCT.value * phaseoutSpan,
        PHASEOUT_RATE_PCT.value * Clause_164_b7Bi_MagiExcess(magi, MFS),
        PERCENT
      );
      assert Clause_164_b7Bi_Reduction(Clause_164_b7Bi_MagiExcess(magi, MFS)) >= BASE_LIMIT_2025.value - FLOOR_2025.value;
    }
  }

  // Theorem 8: Foreign housing deduction policy never raises the SALT cap (and agrees when deduction == 0).
  lemma HousingDeductionNeverRaisesCap(f: Facts, m: MfsPhaseoutRule)
    requires FactsValid(f)
    ensures var pStatute := Policy(m, AddNoDeduction);
            var pWorksheet := Policy(m, AddHousingDeduction);
            Clause_164_SaltCap(Clause_164_b7Biv_MAGI(f, pStatute), f.filingStatus, pStatute)
              >= Clause_164_SaltCap(Clause_164_b7Biv_MAGI(f, pWorksheet), f.filingStatus, pWorksheet)
    ensures f.foreignHousingDeduction911 == 0 ==>
            Clause_164_b7Biv_MAGI(f, Policy(m, AddNoDeduction))
              == Clause_164_b7Biv_MAGI(f, Policy(m, AddHousingDeduction))
  {
    var pStatute := Policy(m, AddNoDeduction);
    var pWorksheet := Policy(m, AddHousingDeduction);
    assert Clause_164_b7Biv_MAGI(f, pStatute) <= Clause_164_b7Biv_MAGI(f, pWorksheet);
    SaltCapMonotoneInMagi(
      Clause_164_b7Biv_MAGI(f, pStatute),
      Clause_164_b7Biv_MAGI(f, pWorksheet),
      f.filingStatus,
      pStatute
    );
  }
}
