/*
 * Blind Statute-Up Return Checker: IRC § 164(b)(6)–(7) — 2025 SALT Deduction Cap
 *
 * Strictly derived from:
 *   - Blind Statutory Packet: formal/dafny/packets/IRC_164_SaltCap.md
 *   - Shared core types:      formal/dafny/shared/TaxCore.dfy
 *
 * Tax Year: 2025
 * Schedule A (Form 1040), lines 5a–5e and State and Local Tax Deduction Worksheet.
 *
 * Key statutory ambiguity documented via `Policy.mfsPhaseoutRule`:
 *   - `HalveAfterFloor` (literal IRC § 164(b)(6)(B) + (b)(7)(B)(i)/(iii) and the
 *     2025 Schedule A Worksheet lines 1, 5–10): compute the phased-down limit
 *     using $40,000 base, $250,000 MFS threshold, 30% reduction, and $10,000
 *     floor; then halve the resulting limit for MFS.
 *   - `HalveEachConstant`: halve base ($20,000), threshold ($250,000), and floor
 *     ($5,000) independently before applying the 30% reduction for MFS.
 *   These two readings diverge during the phaseout range (e.g., at MFS MAGI of
 *   $300,000: $12,500 vs. $5,000 — see `MfsPoliciesDivergeAt300k`).
 */

include "../shared/TaxCore.dfy"

module IRC_164_SaltCap {
  import opened TaxCore

  // ---------------------------------------------------------------------------
  // Policy (genuine statutory ambiguity between halving after floor vs. each constant)
  // ---------------------------------------------------------------------------

  datatype MfsPhaseoutRule =
    | HalveAfterFloor
    | HalveEachConstant

  datatype Policy = Policy(
    mfsPhaseoutRule: MfsPhaseoutRule
  )

  // Partial conflict (diverges ONLY for MFS filers with $250,000 < MAGI < $350,000).
  const ACTIVE_MFS_SALT_RULE: RuleChoice<MfsPhaseoutRule> := RuleChoice(
    id             := "164-MFS-1",
    chosen         := HalveAfterFloor,
    rejected       := HalveEachConstant,
    chosenSource   := "irs-1040-sa-inst-2025::sec::salt-worksheet",
    rejectedSource := "usc-26-2025::sec::s164::b-7-B",
    reason         := "Follows 2025 Schedule A SALT Worksheet lines 5-10 and literal IRC 164(b)(6)(B) 'half of the amount otherwise determined'."
  )

  const DEFAULT_POLICY: Policy := Policy(ACTIVE_MFS_SALT_RULE.chosen)

  function ConflictRecord(): RuleConflictRecord {
    RuleConflictRecord(
      id             := ACTIVE_MFS_SALT_RULE.id,
      moduleName     := "IRC_164_SaltCap",
      kind           := "partial_conflict",
      chosenLabel    := "HalveAfterFloor",
      rejectedLabel  := "HalveEachConstant",
      chosenSource   := ACTIVE_MFS_SALT_RULE.chosenSource,
      rejectedSource := ACTIVE_MFS_SALT_RULE.rejectedSource,
      whenScope      := "filingStatus == MFS && 250000 < magi < 350000",
      reason         := ACTIVE_MFS_SALT_RULE.reason
    )
  }

  // ---------------------------------------------------------------------------
  // 2025 Statutory Constants
  // ---------------------------------------------------------------------------

  // block_id: usc-26-2025::sec::s164::b-7-A
  // "in the case of any taxable year beginning in calendar year 2025, $40,000"
  const BASE_LIMIT_2025: Dollars := 40000

  // block_id: usc-26-2025::sec::s164::b-7-B-ii
  // "in the case of any taxable year beginning in calendar year 2025, $500,000"
  const THRESHOLD_2025: Dollars := 500000

  // block_id: usc-26-2025::sec::s164::b-7-B-iii
  // "The reduction under clause (i) shall not result in the applicable limitation amount being less than $10,000."
  const FLOOR_2025: Dollars := 10000

  // block_id: usc-26-2025::sec::s164::b-7-B-i
  // "reduced by 30 percent of the excess (if any) of the taxpayer's modified adjusted gross income over the threshold amount"
  const PHASEOUT_RATE_PCT: int := 30

  // ---------------------------------------------------------------------------
  // Typed Input Facts & Return Snapshot
  // ---------------------------------------------------------------------------

  datatype Facts = Facts(
    filingStatus: FilingStatus,
    // Form 1040 or 1040-SR, line 11b (AGI); may be negative
    agi: Dollars,
    // IRC § 911 exclusion (Form 2555, lines 45 and 50)
    excludedForeignEarnedIncome911: Dollars,
    // IRC § 931 exclusion (Form 4563, line 15)
    excludedAmericanSamoaIncome931: Dollars,
    // IRC § 933 exclusion (Puerto Rico income excluded)
    excludedPuertoRicoIncome933: Dollars,
    // Schedule A line 5a: state/local income tax or elected general sales tax
    saltIncomeOrSalesTax5a: Dollars,
    // Schedule A line 5b: state/local real estate tax (excludes foreign real property tax per § 164(b)(6)(A))
    saltRealEstateTax5b: Dollars,
    // Schedule A line 5c: state/local personal property tax
    saltPersonalPropertyTax5c: Dollars
  )

  predicate FactsValid(f: Facts) {
    f.excludedForeignEarnedIncome911 >= 0 &&
    f.excludedAmericanSamoaIncome931 >= 0 &&
    f.excludedPuertoRicoIncome933 >= 0 &&
    f.saltIncomeOrSalesTax5a >= 0 &&
    f.saltRealEstateTax5b >= 0 &&
    f.saltPersonalPropertyTax5c >= 0
  }

  datatype ReturnSnapshot = ReturnSnapshot(
    magi: Dollars,             // Worksheet line 4
    saltPaid5d: Dollars,       // Schedule A line 5d
    saltCap: Dollars,          // Applicable limitation amount after phaseout, floor, and MFS rule
    saltDeduction5e: Dollars   // Schedule A line 5e
  )

  // ---------------------------------------------------------------------------
  // Clause-Atomic Statutory Functions
  // ---------------------------------------------------------------------------

  // block_id: usc-26-2025::sec::s164::b-7-A
  // block_id: irs-1040sa-inst-2025::sec::interest-you-paid::b02 (Worksheet line 1)
  function Clause_164_b7A_BaseLimit2025(): Dollars {
    BASE_LIMIT_2025
  }

  // block_id: usc-26-2025::sec::s164::b-6
  // Effective pre-phaseout base amount under the selected MFS policy.
  function Clause_164_b6B_EffectiveBaseLimit(status: FilingStatus, p: Policy): Dollars {
    if status.MFS? && p.mfsPhaseoutRule.HalveEachConstant? then
      RoundRatio(Clause_164_b7A_BaseLimit2025(), 2)
    else
      Clause_164_b7A_BaseLimit2025()
  }

  // block_id: usc-26-2025::sec::s164::b-7-B-ii
  function Clause_164_b7Bii_Threshold2025(): Dollars {
    THRESHOLD_2025
  }

  // block_id: usc-26-2025::sec::s164::b-7-B-i
  // block_id: irs-1040sa-inst-2025::sec::interest-you-paid::b03 (Worksheet line 5)
  // "over the threshold amount (half the threshold amount in the case of a married individual filing a separate return)"
  function Clause_164_b7Bi_EffectiveThreshold(status: FilingStatus): Dollars {
    if status.MFS? then
      RoundRatio(Clause_164_b7Bii_Threshold2025(), 2)
    else
      Clause_164_b7Bii_Threshold2025()
  }

  // block_id: usc-26-2025::sec::s164::b-7-B-iii
  function Clause_164_b7Biii_Floor2025(): Dollars {
    FLOOR_2025
  }

  // block_id: usc-26-2025::sec::s164::b-6
  // block_id: usc-26-2025::sec::s164::b-7-B-iii
  // Effective floor applied prior to optional post-floor MFS halving.
  function Clause_164_b6B_EffectiveFloor(status: FilingStatus, p: Policy): Dollars {
    if status.MFS? && p.mfsPhaseoutRule.HalveEachConstant? then
      RoundRatio(Clause_164_b7Biii_Floor2025(), 2)
    else
      Clause_164_b7Biii_Floor2025()
  }

  // block_id: usc-26-2025::sec::s164::b-6
  // block_id: irs-1040sa-face-2025::sec::face-page-1::b02
  // Maximum possible SALT cap: $40,000 ($20,000 MFS).
  function Clause_164_b6B_EffectiveCapMax(status: FilingStatus): Dollars {
    if status.MFS? then 20000 else 40000
  }

  // block_id: usc-26-2025::sec::s164::b-7-B-iii
  // block_id: irs-1040sa-inst-2025::sec::what-s-new::b01
  // Minimum possible SALT cap: $10,000 ($5,000 MFS).
  function Clause_164_b6B_EffectiveCapMin(status: FilingStatus): Dollars {
    if status.MFS? then 5000 else 10000
  }

  // block_id: usc-26-2025::sec::s164::b-7-B-iv
  // block_id: irs-1040sa-inst-2025::sec::interest-you-paid::b02 (Worksheet lines 2–4)
  // "adjusted gross income increased by any amount excluded from gross income under section 911, 931, or 933."
  function Clause_164_b7Biv_MAGI(f: Facts): Dollars {
    f.agi
      + f.excludedForeignEarnedIncome911
      + f.excludedAmericanSamoaIncome931
      + f.excludedPuertoRicoIncome933
  }

  // block_id: usc-26-2025::sec::s164::b-7-B-i
  // block_id: irs-1040sa-inst-2025::sec::interest-you-paid::b03 (Worksheet line 6)
  // Excess (if any) of MAGI over the effective threshold amount.
  function Clause_164_b7Bi_MagiExcess(magi: Dollars, status: FilingStatus): Dollars {
    Pos(magi - Clause_164_b7Bi_EffectiveThreshold(status))
  }

  // block_id: usc-26-2025::sec::s164::b-7-B-i
  // block_id: irs-1040sa-inst-2025::sec::interest-you-paid::b03 (Worksheet line 7)
  // "30 percent of the excess (if any)" using exact half-up integer rounding.
  function Clause_164_b7Bi_Reduction(excess: Dollars): Dollars {
    RoundRatio(PHASEOUT_RATE_PCT * excess, 100)
  }

  // block_id: usc-26-2025::sec::s164::b-7-B-iii
  // block_id: irs-1040sa-inst-2025::sec::interest-you-paid::b03 (Worksheet lines 8–9)
  // Apply reduction without falling below the floor.
  function Clause_164_b7Biii_FlooredLimit(base: Dollars, reduction: Dollars, floor: Dollars): Dollars {
    Max(floor, base - reduction)
  }

  // block_id: usc-26-2025::sec::s164::b-6
  // block_id: irs-1040sa-inst-2025::sec::interest-you-paid::b04 (Worksheet line 10)
  // "half the amount on line 9 if married filing separately"
  function Clause_164_b6B_ApplyMfsHalving(status: FilingStatus, amount: Dollars, p: Policy): Dollars {
    if status.MFS? && p.mfsPhaseoutRule.HalveAfterFloor? then
      RoundRatio(amount, 2)
    else
      amount
  }

  // block_id: usc-26-2025::sec::s164::b-6
  // block_id: usc-26-2025::sec::s164::b-7-A
  // block_id: usc-26-2025::sec::s164::b-7-B-i
  // block_id: usc-26-2025::sec::s164::b-7-B-iii
  // Full 2025 SALT cap computation.
  function Clause_164_SaltCap(magi: Dollars, status: FilingStatus, p: Policy): Dollars {
    var base := Clause_164_b6B_EffectiveBaseLimit(status, p);
    var floor := Clause_164_b6B_EffectiveFloor(status, p);
    var excess := Clause_164_b7Bi_MagiExcess(magi, status);
    var reduction := Clause_164_b7Bi_Reduction(excess);
    var floored := Clause_164_b7Biii_FlooredLimit(base, reduction, floor);
    Clause_164_b6B_ApplyMfsHalving(status, floored, p)
  }

  // block_id: irs-1040sa-face-2025::sec::face-page-1::b01 (Schedule A line 5d)
  // Sum of lines 5a, 5b, and 5c.
  function Clause_164_b6B_TotalSaltPaid5d(f: Facts): Dollars {
    f.saltIncomeOrSalesTax5a + f.saltRealEstateTax5b + f.saltPersonalPropertyTax5c
  }

  // block_id: usc-26-2025::sec::s164::b-6
  // block_id: irs-1040sa-face-2025::sec::face-page-1::b02 (Schedule A line 5e)
  // Allowable deduction = smaller of Schedule A line 5d or applicable SALT cap.
  function Clause_164_b6B_AllowableSaltDeduction5e(saltPaid5d: Dollars, saltCap: Dollars): Dollars {
    Min(saltPaid5d, saltCap)
  }

  // ---------------------------------------------------------------------------
  // Declarative Compliance Specification
  // ---------------------------------------------------------------------------

  predicate ReturnObeys_IRC_164(f: Facts, p: Policy, r: ReturnSnapshot) {
    r.magi == Clause_164_b7Biv_MAGI(f) &&
    r.saltPaid5d == Clause_164_b6B_TotalSaltPaid5d(f) &&
    r.saltCap == Clause_164_SaltCap(r.magi, f.filingStatus, p) &&
    r.saltDeduction5e == Clause_164_b6B_AllowableSaltDeduction5e(r.saltPaid5d, r.saltCap)
  }

  // ---------------------------------------------------------------------------
  // Runtime Checker with Verified Soundness
  // ---------------------------------------------------------------------------

  function Check_IRC_164(f: Facts, p: Policy, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_IRC_164(f, p, r)| == 0 ==> ReturnObeys_IRC_164(f, p, r)
  {
    var expectedMagi := Clause_164_b7Biv_MAGI(f);
    var expectedPaid5d := Clause_164_b6B_TotalSaltPaid5d(f);
    var expectedCap := Clause_164_SaltCap(expectedMagi, f.filingStatus, p);
    var expectedDeduction5e := Clause_164_b6B_AllowableSaltDeduction5e(expectedPaid5d, expectedCap);

    var v1 :=
      if r.magi != expectedMagi then
        [ClauseViolation("IRC 164", "164(b)(7)(B)(iv)", "MAGI must equal AGI plus §911, §931, and §933 exclusions", expectedMagi, r.magi)]
      else [];
    var v2 :=
      if r.saltPaid5d != expectedPaid5d then
        [ClauseViolation("IRC 164", "164(b)(6)(B)", "Schedule A line 5d must equal lines 5a + 5b + 5c", expectedPaid5d, r.saltPaid5d)]
      else [];
    var v3 :=
      if r.saltCap != expectedCap then
        [ClauseViolation("IRC 164", "164(b)(6)-(7)", "SALT cap must equal phased-down applicable limitation amount", expectedCap, r.saltCap)]
      else [];
    var v4 :=
      if r.saltDeduction5e != expectedDeduction5e then
        [ClauseViolation("IRC 164", "164(b)(6)(B)", "Schedule A line 5e must equal Min(line 5d, SALT cap)", expectedDeduction5e, r.saltDeduction5e)]
      else [];
    v1 + v2 + v3 + v4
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
    RoundRatioNonNeg(PHASEOUT_RATE_PCT * excess, 100);
    var reduction := Clause_164_b7Bi_Reduction(excess);
    assert reduction >= 0;

    var base := Clause_164_b6B_EffectiveBaseLimit(status, p);
    var floor := Clause_164_b6B_EffectiveFloor(status, p);
    var floored := Clause_164_b7Biii_FlooredLimit(base, reduction, floor);
    assert floor <= floored <= base;

    if status.MFS? && p.mfsPhaseoutRule.HalveAfterFloor? {
      RoundRatioMonotone(10000, floored, 2);
      RoundRatioMonotone(floored, 40000, 2);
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

    RoundRatioMonotone(PHASEOUT_RATE_PCT * excess1, PHASEOUT_RATE_PCT * excess2, 100);
    var red1 := Clause_164_b7Bi_Reduction(excess1);
    var red2 := Clause_164_b7Bi_Reduction(excess2);
    assert red1 <= red2;

    var base := Clause_164_b6B_EffectiveBaseLimit(status, p);
    var floor := Clause_164_b6B_EffectiveFloor(status, p);
    var floored1 := Clause_164_b7Biii_FlooredLimit(base, red1, floor);
    var floored2 := Clause_164_b7Biii_FlooredLimit(base, red2, floor);
    assert floored1 >= floored2;

    if status.MFS? && p.mfsPhaseoutRule.HalveAfterFloor? {
      RoundRatioMonotone(floored2, floored1, 2);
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
    SaltCapWithinBounds(r.magi, f.filingStatus, p);
  }

  // Theorem 5: Taxpayers at or below the threshold receive the full statutory cap.
  lemma BelowThresholdGetsFullCap(magi: Dollars, status: FilingStatus, p: Policy)
    requires magi <= Clause_164_b7Bi_EffectiveThreshold(status)
    ensures Clause_164_SaltCap(magi, status, p) == Clause_164_b6B_EffectiveCapMax(status)
  {
    assert Clause_164_b7Bi_MagiExcess(magi, status) == 0;
    assert Clause_164_b7Bi_Reduction(0) == 0;
  }

  // Theorem 6: Exact divergence between the two MFS phaseout interpretations.
  // At MFS MAGI = $300,000:
  //   HalveAfterFloor:   Max(10000, 40000 - 30% * 50000) / 2 = 25000 / 2 = $12,500
  //   HalveEachConstant: Max(5000,  20000 - 30% * 50000)     = Max(5000, 5000) = $5,000
  //   Difference = $7,500.
  lemma MfsPoliciesDivergeAt300k()
    ensures Clause_164_SaltCap(300000, MFS, Policy(HalveAfterFloor)) == 12500
    ensures Clause_164_SaltCap(300000, MFS, Policy(HalveEachConstant)) == 5000
  {}

  // Theorem 7: Exact conflict-zone boundary proof — outside MFS $250k..$350k,
  // both statutory readings are mathematically identical (zero conflict).
  lemma SaltReadingsAgreeOutsideMfsPhaseout(magi: Dollars, status: FilingStatus)
    requires status != MFS || magi <= 250000 || magi >= 350000
    ensures Clause_164_SaltCap(magi, status, Policy(HalveAfterFloor))
         == Clause_164_SaltCap(magi, status, Policy(HalveEachConstant))
  {
    if status == MFS && magi >= 350000 {
      assert Clause_164_b7Bi_MagiExcess(magi, MFS) >= 100000;
      RoundRatioMonotone(30 * 100000, 30 * Clause_164_b7Bi_MagiExcess(magi, MFS), 100);
      assert Clause_164_b7Bi_Reduction(Clause_164_b7Bi_MagiExcess(magi, MFS)) >= 30000;
    }
  }
}
