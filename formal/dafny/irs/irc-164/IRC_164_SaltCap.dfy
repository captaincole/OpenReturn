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
 *   This module checks only the statutory SALT deduction cap on Schedule A line 5e
 *   under § 164(b)(6)(B) and (b)(7). The aggregate taxes paid under § 164(a)(1)–(3)
 *   and (b)(5) (Schedule A line 5d) are taken as an upstream input; upstream
 *   categorization rules — including § 164(b)(6)(A) (denial of foreign real property
 *   taxes) and the § 164(b)(6) flush-text exception for trade-or-business / § 212
 *   taxes — are outside the cap arithmetic and not checked here.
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
  // 1. Setup — Policy choices, typed input facts, and return snapshot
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
    // Aggregate taxes taken into account under § 164(a)(1)–(3) and (b)(5) (Schedule A line 5d).
    // Treated as an upstream input; excludes foreign real property (§ 164(b)(6)(A)) and trade/business taxes.
    saltPaid5d: Dollars
  )

  predicate FactsValid(f: Facts) {
    f.excludedForeignEarnedIncome911 >= 0 &&
    f.foreignHousingDeduction911 >= 0 &&
    f.excludedAmericanSamoaIncome931 >= 0 &&
    f.excludedPuertoRicoIncome933 >= 0 &&
    f.saltPaid5d >= 0
  }

  // Schedule A line 5e (the capped SALT deduction).
  datatype ReturnSnapshot = ReturnSnapshot(
    saltDeduction5e: Dollars
  )

  // ---------------------------------------------------------------------------
  // 2. Constants — Verbatim StatuteNumber anchors & rule choices
  // ---------------------------------------------------------------------------

  const BASE_LIMIT_2025 := StatuteNumber(40000, "calendar year 2025, $40,000", IrsSourceIds.USC_s164__b_7_A)
  const THRESHOLD_2025 := StatuteNumber(500000, "calendar year 2025, $500,000", IrsSourceIds.USC_s164__b_7_B_ii)
  const FLOOR_2025 := StatuteNumber(10000, "less than $10,000", IrsSourceIds.USC_s164__b_7_B_iii)
  const PHASEOUT_RATE_PCT := StatuteNumber(30, "reduced by 30 percent", IrsSourceIds.USC_s164__b_7_B_i)

  // Statutory "half" divisor (2) for married filing separately.
  const HALF_DIVISOR: int := 1 + 1

  // Textual reading ambiguity (diverges ONLY for MFS filers with $250,000 < MAGI < $350,000).
  // No published authority adopts HalveEachConstant; recorded to prove the exact divergence zone.
  const ACTIVE_MFS_SALT_RULE: RuleChoice<MfsPhaseoutRule> := RuleChoice(
    id             := "164-MFS-1",
    chosen         := HalveAfterFloor,
    rejected       := HalveEachConstant,
    chosenSource   := IrsSourceIds.USC_s164__b_6 + "; " + IrsSourceIds.CORPUS_irs_1040sa_inst_2025__interest_you_paid__b04 + "; " + IrsSourceIds.CORPUS_irs_1040sa_inst_2025__line_5e__b01,
    rejectedSource := IrsSourceIds.USC_s164__b_6 + "; " + IrsSourceIds.USC_s164__b_7_B_i,
    reason         := "Matches literal § 164(b)(6)(B) ('half the applicable limitation amount') and 2025 Schedule A SALT Worksheet lines 5–10; no published IRS guidance halves each constant beforehand."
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
    reason         := "Statute controls over instructions: § 911(c)(4)(A) makes foreign housing a deduction, not an exclusion from gross income. Open for a tax professional."
  )

  const DEFAULT_POLICY: Policy := Policy(
    ACTIVE_MFS_SALT_RULE.chosen,
    ACTIVE_HOUSING_DEDUCTION_RULE.chosen
  )

  function MfsConflictRecord(): RuleConflictRecord {
    RuleConflictRecord(
      id                := ACTIVE_MFS_SALT_RULE.id,
      moduleName        := "IRC_164_SaltCap",
      kind              := "ambiguity",
      summary           := "When to divide the 2025 SALT cap in half for married filing separately",
      chosenLabel       := "HalveAfterFloor",
      rejectedLabel     := "HalveEachConstant",
      chosenStatement   := "Compute the $40,000 cap, 30% phasedown, and $10,000 floor first, then divide the final limit in half.",
      rejectedStatement := "Halve the $40,000 cap ($20,000), $500,000 threshold ($250,000), and $10,000 floor ($5,000) before applying the 30% phasedown.",
      chosenSource      := ACTIVE_MFS_SALT_RULE.chosenSource,
      rejectedSource    := ACTIVE_MFS_SALT_RULE.rejectedSource,
      whenScope         := "Married filing separately with modified AGI between $250,000 and $350,000.",
      reason            := ACTIVE_MFS_SALT_RULE.reason
    )
  }

  function HousingDeductionConflictRecord(): RuleConflictRecord {
    RuleConflictRecord(
      id                := ACTIVE_HOUSING_DEDUCTION_RULE.id,
      moduleName        := "IRC_164_SaltCap",
      kind              := "partial_conflict",
      summary           := "Whether the foreign housing deduction counts in modified AGI for the SALT cap",
      chosenLabel       := "AddNoDeduction",
      rejectedLabel     := "AddHousingDeduction",
      chosenStatement   := "Adds back only foreign income excluded from gross income under §§ 911, 931, or 933 — not the foreign housing deduction.",
      rejectedStatement := "Schedule A SALT Worksheet line 3c also adds back Form 2555 line 50 (the § 911(c)(4)(A) foreign housing deduction).",
      chosenSource      := ACTIVE_HOUSING_DEDUCTION_RULE.chosenSource,
      rejectedSource    := ACTIVE_HOUSING_DEDUCTION_RULE.rejectedSource,
      whenScope         := "Taxpayers claiming the Form 2555 foreign housing deduction whose modified AGI falls in or near the SALT phaseout range.",
      reason            := ACTIVE_HOUSING_DEDUCTION_RULE.reason
    )
  }

  function ConflictRecords(): seq<RuleConflictRecord> {
    [MfsConflictRecord(), HousingDeductionConflictRecord()]
  }

  // ---------------------------------------------------------------------------
  // 3. Cross-Form & Direct References (1st-order rules, no internal calls)
  // ---------------------------------------------------------------------------

  // Modified AGI is AGI plus gross income excluded under §§ 911, 931, and 933.
  function Clause_164_b7Biv_ModifiedAgi(f: Facts, p: Policy): Dollars {
    f.agi
      + f.excludedForeignEarnedIncome911
      + (if p.housingDeductionRule.AddHousingDeduction? then f.foreignHousingDeduction911 else 0)
      + f.excludedAmericanSamoaIncome931
      + f.excludedPuertoRicoIncome933
  }

  // 2025 MAGI phaseout threshold is $500,000 ($250,000 if married filing separately).
  function Clause_164_b7Bii_Threshold(status: FilingStatus): Dollars {
    if status.MFS? then RoundRatio(THRESHOLD_2025.value, HALF_DIVISOR)
    else THRESHOLD_2025.value
  }

  // Phasedown cannot reduce the SALT cap below $10,000 ($5,000 under MFS HalveEachConstant).
  function Clause_164_b7Biii_ApplyFloor(reducedCap: Dollars, status: FilingStatus, p: Policy): Dollars {
    var floor :=
      if status.MFS? && p.mfsPhaseoutRule.HalveEachConstant? then
        RoundRatio(FLOOR_2025.value, HALF_DIVISOR)
      else
        FLOOR_2025.value;
    Max(floor, reducedCap)
  }

  // ---------------------------------------------------------------------------
  // 4. Derived Rules (multi-line compositions in increasing derivation order)
  // ---------------------------------------------------------------------------

  // Reduces the SALT cap by 30% of modified AGI above the threshold amount.
  function Clause_164_b7Bi_PhasedownReduction(magi: Dollars, status: FilingStatus): Dollars {
    var excess := Pos(magi - Clause_164_b7Bii_Threshold(status));
    RoundRatio(PHASEOUT_RATE_PCT.value * excess, PERCENT)
  }

  // 2025 SALT cap starts at $40,000, subtracts the 30% phasedown, and stops at the $10,000 floor.
  function Clause_164_b7A_ApplicableLimit(magi: Dollars, status: FilingStatus, p: Policy): Dollars {
    var base :=
      if status.MFS? && p.mfsPhaseoutRule.HalveEachConstant? then
        RoundRatio(BASE_LIMIT_2025.value, HALF_DIVISOR)
      else
        BASE_LIMIT_2025.value;
    var reduction := Clause_164_b7Bi_PhasedownReduction(magi, status);
    Clause_164_b7Biii_ApplyFloor(base - reduction, status, p)
  }

  // Caps Schedule A line 5e at the applicable SALT limit (halved after the floor if married filing separately).
  function Clause_164_b6B_CappedSaltDeduction(f: Facts, p: Policy): Dollars {
    var magi := Clause_164_b7Biv_ModifiedAgi(f, p);
    var limit := Clause_164_b7A_ApplicableLimit(magi, f.filingStatus, p);
    var cap :=
      if f.filingStatus.MFS? && p.mfsPhaseoutRule.HalveAfterFloor? then
        RoundRatio(limit, HALF_DIVISOR)
      else
        limit;
    Min(f.saltPaid5d, cap)
  }

  // Internal cap helper used by Z3 theorems (matches the cap applied in Clause_164_b6B_CappedSaltDeduction).
  function SaltCap(magi: Dollars, status: FilingStatus, p: Policy): Dollars {
    var limit := Clause_164_b7A_ApplicableLimit(magi, status, p);
    if status.MFS? && p.mfsPhaseoutRule.HalveAfterFloor? then
      RoundRatio(limit, HALF_DIVISOR)
    else
      limit
  }

  function CapMax(status: FilingStatus): Dollars {
    if status.MFS? then RoundRatio(BASE_LIMIT_2025.value, HALF_DIVISOR)
    else BASE_LIMIT_2025.value
  }

  function CapMin(status: FilingStatus): Dollars {
    if status.MFS? then RoundRatio(FLOOR_2025.value, HALF_DIVISOR)
    else FLOOR_2025.value
  }

  // ---------------------------------------------------------------------------
  // Declarative Compliance Specification
  // ---------------------------------------------------------------------------

  predicate ReturnObeys_IRC_164(f: Facts, p: Policy, r: ReturnSnapshot) {
    r.saltDeduction5e == Clause_164_b6B_CappedSaltDeduction(f, p)
  }

  // ---------------------------------------------------------------------------
  // Runtime Checker with Verified Soundness
  // ---------------------------------------------------------------------------

  function Check_IRC_164(f: Facts, r: ReturnSnapshot, p: Policy := DEFAULT_POLICY): seq<ClauseViolation>
    ensures |Check_IRC_164(f, r, p)| == 0 ==> ReturnObeys_IRC_164(f, p, r)
  {
    var expectedDeduction5e := Clause_164_b6B_CappedSaltDeduction(f, p);
    if r.saltDeduction5e != expectedDeduction5e then
      [ClauseViolation("IRC 164", "164(b)(6)-(7)", "Schedule A line 5e must equal Min(line 5d, SALT cap)", expectedDeduction5e, r.saltDeduction5e)]
    else []
  }

  // ---------------------------------------------------------------------------
  // Statutory Subdivision Coverage & Citation Manifest
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<TaxCore.ClauseCitation> {
    [
      TaxCore.ClauseCitation("Clause_164_b6B_CappedSaltDeduction", [
        IrsSourceIds.USC_s164__b_6,
        IrsSourceIds.CORPUS_irs_1040sa_face_2025__face_page_1__b02,
        IrsSourceIds.CORPUS_irs_1040sa_inst_2025__interest_you_paid__b04,
        IrsSourceIds.CORPUS_irs_1040sa_inst_2025__line_5e__b01
      ]),
      TaxCore.ClauseCitation("Clause_164_b7A_ApplicableLimit", [
        IrsSourceIds.USC_s164__b_7_A,
        IrsSourceIds.CORPUS_irs_1040sa_inst_2025__interest_you_paid__b02
      ]),
      TaxCore.ClauseCitation("Clause_164_b7Bi_PhasedownReduction", [
        IrsSourceIds.USC_s164__b_7_B_i,
        IrsSourceIds.CORPUS_irs_1040sa_inst_2025__interest_you_paid__b03
      ]),
      TaxCore.ClauseCitation("Clause_164_b7Bii_Threshold", [
        IrsSourceIds.USC_s164__b_7_B_ii
      ]),
      TaxCore.ClauseCitation("Clause_164_b7Biii_ApplyFloor", [
        IrsSourceIds.USC_s164__b_7_B_iii,
        IrsSourceIds.CORPUS_irs_1040sa_inst_2025__what_s_new__b01
      ]),
      TaxCore.ClauseCitation("Clause_164_b7Biv_ModifiedAgi", [
        IrsSourceIds.USC_s164__b_7_B_iv,
        IrsSourceIds.CORPUS_irs_1040sa_inst_2025__interest_you_paid__b02
      ])
    ]
  }

  function OutOfScopeSubdivisions(): seq<TaxCore.OutOfScopeBlock> {
    [
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s164__a, "Which taxes qualify for deduction is determined during intake before computing Schedule A lines 5a–5c.", TaxCore.Intake),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s164__b, "Section heading for § 164(b) definitions and special rules; the active cap rules are verified in the paragraphs below.", TaxCore.NotFor2025),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s164__b_1, "Whether a personal property tax qualifies as ad valorem is determined during intake before Schedule A line 5c.", TaxCore.Intake),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s164__b_2, "Whether a taxing body counts as a state, local, or U.S. possession authority is determined during intake before Schedule A line 5.", TaxCore.Intake),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s164__b_3, "Foreign income taxes are handled on Form 1116 or Schedule A line 6 rather than under the SALT cap.", TaxCore.OtherForm),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s164__b_4, "Generation-skipping transfer (GST) tax on income distributions goes on Schedule A line 6, outside the SALT cap.", TaxCore.OtherForm),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s164__b_5, "Introductory heading for the state and local general sales tax election.", TaxCore.NotFor2025),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s164__b_5_A, "Choosing to deduct state and local sales tax instead of income tax on Schedule A line 5a is not verified here yet.", TaxCore.Deferred),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s164__b_5_B, "Rules defining what counts as a general sales tax rate are not verified here yet; line 5a is taken as an input.", TaxCore.Deferred),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s164__b_5_C, "Special sales tax rules for food, clothing, medical supplies, and vehicles are not verified here yet.", TaxCore.Deferred),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s164__b_5_D, "Special sales tax rules for items taxed at different rates are not verified here yet.", TaxCore.Deferred),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s164__b_5_E, "Rules treating compensating use taxes as general sales taxes are not verified here yet.", TaxCore.Deferred),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s164__b_5_F, "Special sales tax rate caps for motor vehicles are not verified here yet.", TaxCore.Deferred),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s164__b_5_G, "Rules for separately stated general sales taxes are not verified here yet.", TaxCore.Deferred),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s164__b_5_H, "Computing sales tax from the IRS Optional State Sales Tax Tables is not verified here yet.", TaxCore.Deferred),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s164__c, "Exclusions for special local assessments and real property transfer taxes are handled during intake before Schedule A line 5b.", TaxCore.Intake),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s164__d_1, "Splitting real property taxes between buyer and seller when a home is sold is not verified here yet.", TaxCore.Deferred),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s164__d_2_A, "Special timing rules for accrual-method taxpayers buying or selling real property are not verified here yet.", TaxCore.Deferred),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s164__d_2_B, "Special timing rules when property taxes were already deducted in a prior year are not verified here yet.", TaxCore.Deferred),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s164__e, "Applies only to corporations paying shareholder-level taxes, not individual 2025 returns.", TaxCore.NotFor2025),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s164__f, "The deduction for half of self-employment tax belongs on Schedule 1 and Schedule SE, outside the SALT cap.", TaxCore.OtherForm),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s164__g, "Cross-references to §§ 275, 1012, and 6050E; contains no calculation rules of its own.", TaxCore.NotFor2025)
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
    ensures CapMin(status) <= SaltCap(magi, status, p)
    ensures SaltCap(magi, status, p) <= CapMax(status)
  {
    var excess := Pos(magi - Clause_164_b7Bii_Threshold(status));
    RoundRatioNonNeg(PHASEOUT_RATE_PCT.value * excess, PERCENT);
    var reduction := Clause_164_b7Bi_PhasedownReduction(magi, status);
    assert reduction >= 0;

    var limit := Clause_164_b7A_ApplicableLimit(magi, status, p);
    if status.MFS? && p.mfsPhaseoutRule.HalveAfterFloor? {
      RoundRatioMonotone(FLOOR_2025.value, limit, HALF_DIVISOR);
      RoundRatioMonotone(limit, BASE_LIMIT_2025.value, HALF_DIVISOR);
    }
  }

  // Theorem 2: Monotonicity — higher MAGI never raises the SALT cap.
  lemma SaltCapMonotoneInMagi(magi1: Dollars, magi2: Dollars, status: FilingStatus, p: Policy)
    requires magi1 <= magi2
    ensures SaltCap(magi1, status, p) >= SaltCap(magi2, status, p)
  {
    var excess1 := Pos(magi1 - Clause_164_b7Bii_Threshold(status));
    var excess2 := Pos(magi2 - Clause_164_b7Bii_Threshold(status));
    RoundRatioMonotone(PHASEOUT_RATE_PCT.value * excess1, PHASEOUT_RATE_PCT.value * excess2, PERCENT);
    var limit1 := Clause_164_b7A_ApplicableLimit(magi1, status, p);
    var limit2 := Clause_164_b7A_ApplicableLimit(magi2, status, p);
    assert limit1 >= limit2;

    if status.MFS? && p.mfsPhaseoutRule.HalveAfterFloor? {
      RoundRatioMonotone(limit2, limit1, HALF_DIVISOR);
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
    ensures 0 <= r.saltDeduction5e <= f.saltPaid5d
    ensures r.saltDeduction5e <= CapMax(f.filingStatus)
  {
    SaltCapWithinBounds(Clause_164_b7Biv_ModifiedAgi(f, p), f.filingStatus, p);
  }

  // Theorem 5: Taxpayers at or below the threshold receive the full statutory cap.
  lemma BelowThresholdGetsFullCap(magi: Dollars, status: FilingStatus, p: Policy)
    requires magi <= Clause_164_b7Bii_Threshold(status)
    ensures SaltCap(magi, status, p) == CapMax(status)
  {
    assert Clause_164_b7Bi_PhasedownReduction(magi, status) == 0;
  }

  // Theorem 6: Exact divergence between the two MFS phaseout interpretations at the midpoint
  // of the MFS phaseout range ($300,000 = $250,000 + $50,000):
  //   HalveAfterFloor:   Max(10000, 40000 - 30% * 50000) / 2 = 25000 / 2 = $12,500
  //   HalveEachConstant: Max(5000,  20000 - 30% * 50000)     = Max(5000, 5000) = $5,000
  lemma MfsPoliciesDivergeAtMidpoint(h: HousingDeductionRule)
    ensures var mfsThreshold := Clause_164_b7Bii_Threshold(MFS);
            var phaseoutSpan := RoundRatio((BASE_LIMIT_2025.value - FLOOR_2025.value) * PERCENT, PHASEOUT_RATE_PCT.value);
            var midpoint := mfsThreshold + RoundRatio(phaseoutSpan, HALF_DIVISOR);
            SaltCap(midpoint, MFS, Policy(HalveAfterFloor, h))
              > SaltCap(midpoint, MFS, Policy(HalveEachConstant, h))
  {}

  // Theorem 7: Exact conflict-zone boundary proof — outside MFS ($250k, $350k),
  // both MFS readings are mathematically identical (zero divergence).
  lemma SaltReadingsAgreeOutsideMfsPhaseout(magi: Dollars, status: FilingStatus, h: HousingDeductionRule)
    requires var mfsThreshold := Clause_164_b7Bii_Threshold(MFS);
             var phaseoutSpan := RoundRatio((BASE_LIMIT_2025.value - FLOOR_2025.value) * PERCENT, PHASEOUT_RATE_PCT.value);
             status != MFS || magi <= mfsThreshold || magi >= mfsThreshold + phaseoutSpan
    ensures SaltCap(magi, status, Policy(HalveAfterFloor, h))
         == SaltCap(magi, status, Policy(HalveEachConstant, h))
  {
    var mfsThreshold := Clause_164_b7Bii_Threshold(MFS);
    var phaseoutSpan := RoundRatio((BASE_LIMIT_2025.value - FLOOR_2025.value) * PERCENT, PHASEOUT_RATE_PCT.value);
    if status == MFS && magi >= mfsThreshold + phaseoutSpan {
      var excess := Pos(magi - mfsThreshold);
      assert excess >= phaseoutSpan;
      RoundRatioMonotone(
        PHASEOUT_RATE_PCT.value * phaseoutSpan,
        PHASEOUT_RATE_PCT.value * excess,
        PERCENT
      );
      assert Clause_164_b7Bi_PhasedownReduction(magi, MFS) >= BASE_LIMIT_2025.value - FLOOR_2025.value;
    }
  }

  // Theorem 8: Foreign housing deduction policy never raises the SALT cap (and agrees when deduction == 0).
  lemma HousingDeductionNeverRaisesCap(f: Facts, m: MfsPhaseoutRule)
    requires FactsValid(f)
    ensures var pStatute := Policy(m, AddNoDeduction);
            var pWorksheet := Policy(m, AddHousingDeduction);
            SaltCap(Clause_164_b7Biv_ModifiedAgi(f, pStatute), f.filingStatus, pStatute)
              >= SaltCap(Clause_164_b7Biv_ModifiedAgi(f, pWorksheet), f.filingStatus, pWorksheet)
    ensures f.foreignHousingDeduction911 == 0 ==>
            Clause_164_b7Biv_ModifiedAgi(f, Policy(m, AddNoDeduction))
              == Clause_164_b7Biv_ModifiedAgi(f, Policy(m, AddHousingDeduction))
  {
    var pStatute := Policy(m, AddNoDeduction);
    var pWorksheet := Policy(m, AddHousingDeduction);
    assert Clause_164_b7Biv_ModifiedAgi(f, pStatute) <= Clause_164_b7Biv_ModifiedAgi(f, pWorksheet);
    SaltCapMonotoneInMagi(
      Clause_164_b7Biv_ModifiedAgi(f, pStatute),
      Clause_164_b7Biv_ModifiedAgi(f, pWorksheet),
      f.filingStatus,
      pStatute
    );
  }
}
