/*
 * Clause-Atomic Statute-Up Return Checker: IRC § 86 (Social Security Benefits)
 * Tax Year 2025
 *
 * Blind independent formalization from:
 *   formal/dafny/packets/IRC_086_SocialSecurity.md
 *
 * Models IRC § 86(a)-(c) along with § 86(d)(2)(A) repayments and
 * § 86(d)(3) workers' compensation substitution.
 *
 * All dollar amounts are exact unbounded integers (`Dollars = int`).
 * All ratios use IRS whole-dollar half-up rounding via `RoundRatio(n, d)`.
 */

include "../shared/TaxCore.dfy"

module IRC_086_SocialSecurity {
  import opened TaxCore

  // ---------------------------------------------------------------------------
  // Typed Statutory Facts & Return Snapshot
  // ---------------------------------------------------------------------------

  datatype Facts = Facts(
    filingStatus: FilingStatus,
    // Relevant only when filingStatus == MFS (§ 86(c)(1)(C))
    livedWithSpouseDuringYear: bool,
    // § 86(d)(1) Title II monthly benefits + Tier 1 railroad retirement benefits
    grossSocialSecurityBenefits: Dollars,
    // § 86(d)(3) workmen's compensation portion substituted for SS benefits
    workmensCompSubstitution: Dollars,
    // § 86(d)(2)(A) repayments of previously received SS benefits made during year
    repaymentsDuringYear: Dollars,
    // § 86(b)(2)(A) AGI determined without regard to § 86
    agiWithoutSS: Dollars,
    // § 86(b)(2)(A) add-backs for exclusions under §§ 85(c), 135, 137, 221, 911, 931, 933
    excludedItemsAddBack: Dollars,
    // § 86(b)(2)(B) tax-exempt interest received or accrued during taxable year
    taxExemptInterest: Dollars
  )

  predicate ValidFacts(f: Facts) {
    f.grossSocialSecurityBenefits >= 0 &&
    f.workmensCompSubstitution >= 0 &&
    f.repaymentsDuringYear >= 0 &&
    f.excludedItemsAddBack >= 0 &&
    f.taxExemptInterest >= 0
  }

  datatype ReturnSnapshot = ReturnSnapshot(
    netSocialSecurityBenefits: Dollars,
    halfSocialSecurityBenefits: Dollars,
    modifiedAGI: Dollars,
    provisionalIncome: Dollars,
    baseAmount: Dollars,
    adjustedBaseAmount: Dollars,
    tier1Amount: Dollars,
    tier2Amount: Dollars,
    taxableSocialSecurity: Dollars
  )

  // ---------------------------------------------------------------------------
  // Clause-Atomic Statutory Functions (§ 86(d), (c), (b), (a))
  // ---------------------------------------------------------------------------

  // `usc-26-2025::sec::s86::d-1`, `usc-26-2025::sec::s86::d-3`
  // Gross social security benefits including workmen's compensation substitution.
  function Clause_86_d_1_3_GrossBenefits(f: Facts): Dollars {
    f.grossSocialSecurityBenefits + f.workmensCompSubstitution
  }

  // `usc-26-2025::sec::s86::d-2`
  // Social security benefits reduced by repayments made during the taxable year,
  // floored at zero (excess repayments are handled under § 86(d)(2)(B) / § 165).
  function Clause_86_d_2_A_NetBenefits(f: Facts): Dollars {
    Pos(Clause_86_d_1_3_GrossBenefits(f) - f.repaymentsDuringYear)
  }

  // `usc-26-2025::sec::s86::a`, `usc-26-2025::sec::s86::b`
  // One-half of the net social security benefits received during the taxable year.
  function Clause_86_b_1_A_ii_HalfBenefits(f: Facts): Dollars {
    RoundRatio(Clause_86_d_2_A_NetBenefits(f), 2)
  }

  // `usc-26-2025::sec::s86::b`
  // § 86(b)(2): Modified adjusted gross income = AGI without § 86 and listed
  // exclusions (§§ 85(c), 135, 137, 221, 911, 931, 933), plus tax-exempt interest.
  function Clause_86_b_2_ModifiedAGI(f: Facts): Dollars {
    f.agiWithoutSS + f.excludedItemsAddBack + f.taxExemptInterest
  }

  // `usc-26-2025::sec::s86::b`
  // § 86(b)(1)(A): Provisional ("combined") income = MAGI + 1/2 SS benefits.
  function Clause_86_b_1_A_ProvisionalIncome(f: Facts): Dollars {
    Clause_86_b_2_ModifiedAGI(f) + Clause_86_b_1_A_ii_HalfBenefits(f)
  }

  // `usc-26-2025::sec::s86::c`
  // § 86(c)(1)(C): Married filing separately who did NOT live apart at all times.
  predicate Clause_86_c_1_C_MFSWithSpouse(f: Facts) {
    f.filingStatus == MFS && f.livedWithSpouseDuringYear
  }

  // `usc-26-2025::sec::s86::c`
  // § 86(c)(1): Base amount ($0 MFS living with spouse, $32,000 MFJ, $25,000 others
  // including MFS who lived apart from spouse for all of the taxable year).
  // Matches `irs-1040-inst-2025::sec::social-security-benefits-worksheet-lines-6a-and-6b::b02`.
  function Clause_86_c_1_BaseAmount(f: Facts): Dollars {
    if Clause_86_c_1_C_MFSWithSpouse(f) then 0
    else if f.filingStatus == MFJ then 32000
    else 25000
  }

  // `usc-26-2025::sec::s86::c`
  // § 86(c)(2): Adjusted base amount ($0 MFS living with spouse, $44,000 MFJ, $34,000 others).
  function Clause_86_c_2_AdjustedBaseAmount(f: Facts): Dollars {
    if Clause_86_c_1_C_MFSWithSpouse(f) then 0
    else if f.filingStatus == MFJ then 44000
    else 34000
  }

  // `usc-26-2025::sec::s86::b`
  // § 86(b)(1): Taxpayer is subject to § 86(a) iff provisional income exceeds base amount.
  predicate Clause_86_b_1_ExceedsBase(f: Facts) {
    Clause_86_b_1_A_ProvisionalIncome(f) > Clause_86_c_1_BaseAmount(f)
  }

  // `usc-26-2025::sec::s86::a`
  // § 86(a)(2) trigger: Provisional income exceeds adjusted base amount.
  predicate Clause_86_a_2_ExceedsAdjustedBase(f: Facts) {
    Clause_86_b_1_A_ProvisionalIncome(f) > Clause_86_c_2_AdjustedBaseAmount(f)
  }

  // `usc-26-2025::sec::s86::a`
  // § 86(a)(1)(B): One-half of the excess of provisional income over base amount.
  function Clause_86_a_1_B_HalfExcessOverBase(f: Facts): Dollars {
    RoundRatio(Pos(Clause_86_b_1_A_ProvisionalIncome(f) - Clause_86_c_1_BaseAmount(f)), 2)
  }

  // `usc-26-2025::sec::s86::a`
  // § 86(a)(1): Tier 1 amount = lesser of 1/2 SS benefits or 1/2 excess over base amount.
  function Clause_86_a_1_Tier1Amount(f: Facts): Dollars {
    Min(Clause_86_b_1_A_ii_HalfBenefits(f), Clause_86_a_1_B_HalfExcessOverBase(f))
  }

  // `usc-26-2025::sec::s86::a`
  // § 86(a)(2)(A)(i): 85% of the excess of provisional income over adjusted base amount.
  function Clause_86_a_2_A_i_Excess85Pct(f: Facts): Dollars {
    RoundRatio(85 * Pos(Clause_86_b_1_A_ProvisionalIncome(f) - Clause_86_c_2_AdjustedBaseAmount(f)), 100)
  }

  // `usc-26-2025::sec::s86::a`
  // § 86(a)(2)(A)(ii): One-half of the difference between adjusted base and base amount.
  // ($6,000 MFJ, $4,500 Single/HOH/QSS/MFS-apart, $0 MFS living with spouse.)
  function Clause_86_a_2_A_ii_HalfSpread(f: Facts): Dollars {
    RoundRatio(Clause_86_c_2_AdjustedBaseAmount(f) - Clause_86_c_1_BaseAmount(f), 2)
  }

  // `usc-26-2025::sec::s86::a`
  // § 86(a)(2)(A)(ii): Lesser of Tier 1 amount or one-half of (adjustedBase - base).
  function Clause_86_a_2_A_ii_CappedTier1(f: Facts): Dollars {
    Min(Clause_86_a_1_Tier1Amount(f), Clause_86_a_2_A_ii_HalfSpread(f))
  }

  // `usc-26-2025::sec::s86::a`
  // § 86(a)(2)(A): Sum of (i) 85% of excess over adjusted base and (ii) capped Tier 1.
  function Clause_86_a_2_A_Sum(f: Facts): Dollars {
    Clause_86_a_2_A_i_Excess85Pct(f) + Clause_86_a_2_A_ii_CappedTier1(f)
  }

  // `usc-26-2025::sec::s86::a`
  // § 86(a)(2)(B): 85% of net social security benefits received during the taxable year.
  function Clause_86_a_2_B_Benefits85Pct(f: Facts): Dollars {
    RoundRatio(85 * Clause_86_d_2_A_NetBenefits(f), 100)
  }

  // `usc-26-2025::sec::s86::a`
  // § 86(a)(2): Tier 2 amount = Min(§ 86(a)(2)(A), § 86(a)(2)(B)).
  // Note: For MFS living with spouse (base = adjustedBase = 0), halfSpread = 0 so
  // cappedTier1 = 0, reducing this directly to Min(85% of Pos(provisional), 85% of benefits).
  function Clause_86_a_2_Tier2Amount(f: Facts): Dollars {
    Min(Clause_86_a_2_A_Sum(f), Clause_86_a_2_B_Benefits85Pct(f))
  }

  // `usc-26-2025::sec::s86::a`, `usc-26-2025::sec::s86::b`
  // Total taxable social security benefits included in gross income under § 86(a).
  function Clause_86_a_TaxableSocialSecurity(f: Facts): Dollars {
    if !Clause_86_b_1_ExceedsBase(f) then 0
    else if Clause_86_a_2_ExceedsAdjustedBase(f) then Clause_86_a_2_Tier2Amount(f)
    else Clause_86_a_1_Tier1Amount(f)
  }

  // ---------------------------------------------------------------------------
  // Declarative Compliance Predicate
  // ---------------------------------------------------------------------------

  predicate ReturnObeys_IRC_086(f: Facts, r: ReturnSnapshot) {
    r.netSocialSecurityBenefits == Clause_86_d_2_A_NetBenefits(f) &&
    r.halfSocialSecurityBenefits == Clause_86_b_1_A_ii_HalfBenefits(f) &&
    r.modifiedAGI == Clause_86_b_2_ModifiedAGI(f) &&
    r.provisionalIncome == Clause_86_b_1_A_ProvisionalIncome(f) &&
    r.baseAmount == Clause_86_c_1_BaseAmount(f) &&
    r.adjustedBaseAmount == Clause_86_c_2_AdjustedBaseAmount(f) &&
    r.tier1Amount == Clause_86_a_1_Tier1Amount(f) &&
    r.tier2Amount == Clause_86_a_2_Tier2Amount(f) &&
    r.taxableSocialSecurity == Clause_86_a_TaxableSocialSecurity(f)
  }

  // ---------------------------------------------------------------------------
  // Runtime Return Checker (Soundness-Proved)
  // ---------------------------------------------------------------------------

  function Check_IRC_086(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_IRC_086(f, r)| == 0 ==> ReturnObeys_IRC_086(f, r)
  {
    var v1 := if r.netSocialSecurityBenefits != Clause_86_d_2_A_NetBenefits(f)
              then [ClauseViolation("IRC 86", "86(d)(2)(A)", "Net social security benefits mismatch",
                                    Clause_86_d_2_A_NetBenefits(f), r.netSocialSecurityBenefits)]
              else [];
    var v2 := if r.halfSocialSecurityBenefits != Clause_86_b_1_A_ii_HalfBenefits(f)
              then [ClauseViolation("IRC 86", "86(b)(1)(A)(ii)", "One-half of net SS benefits mismatch",
                                    Clause_86_b_1_A_ii_HalfBenefits(f), r.halfSocialSecurityBenefits)]
              else [];
    var v3 := if r.modifiedAGI != Clause_86_b_2_ModifiedAGI(f)
              then [ClauseViolation("IRC 86", "86(b)(2)", "Modified AGI mismatch",
                                    Clause_86_b_2_ModifiedAGI(f), r.modifiedAGI)]
              else [];
    var v4 := if r.provisionalIncome != Clause_86_b_1_A_ProvisionalIncome(f)
              then [ClauseViolation("IRC 86", "86(b)(1)(A)", "Provisional (combined) income mismatch",
                                    Clause_86_b_1_A_ProvisionalIncome(f), r.provisionalIncome)]
              else [];
    var v5 := if r.baseAmount != Clause_86_c_1_BaseAmount(f)
              then [ClauseViolation("IRC 86", "86(c)(1)", "Base amount mismatch",
                                    Clause_86_c_1_BaseAmount(f), r.baseAmount)]
              else [];
    var v6 := if r.adjustedBaseAmount != Clause_86_c_2_AdjustedBaseAmount(f)
              then [ClauseViolation("IRC 86", "86(c)(2)", "Adjusted base amount mismatch",
                                    Clause_86_c_2_AdjustedBaseAmount(f), r.adjustedBaseAmount)]
              else [];
    var v7 := if r.tier1Amount != Clause_86_a_1_Tier1Amount(f)
              then [ClauseViolation("IRC 86", "86(a)(1)", "Tier 1 amount mismatch",
                                    Clause_86_a_1_Tier1Amount(f), r.tier1Amount)]
              else [];
    var v8 := if r.tier2Amount != Clause_86_a_2_Tier2Amount(f)
              then [ClauseViolation("IRC 86", "86(a)(2)", "Tier 2 amount mismatch",
                                    Clause_86_a_2_Tier2Amount(f), r.tier2Amount)]
              else [];
    var v9 := if r.taxableSocialSecurity != Clause_86_a_TaxableSocialSecurity(f)
              then [ClauseViolation("IRC 86", "86(a)", "Taxable social security benefits mismatch",
                                    Clause_86_a_TaxableSocialSecurity(f), r.taxableSocialSecurity)]
              else [];
    v1 + v2 + v3 + v4 + v5 + v6 + v7 + v8 + v9
  }

  // ---------------------------------------------------------------------------
  // Machine-Checked Z3 Theorems
  // ---------------------------------------------------------------------------

  // Helper: 50% rounded half-up never exceeds 85% rounded half-up for non-negative dollars.
  lemma Lemma_HalfLe85Pct(b: Dollars)
    requires b >= 0
    ensures RoundRatio(b, 2) <= RoundRatio(85 * b, 100)
  {
    assert RoundRatio(b, 2) == (2 * b + 2) / 4;
    assert RoundRatio(85 * b, 100) == (170 * b + 100) / 200;
    assert (2 * b + 2) / 4 == (100 * b + 100) / 200;
    assert 100 * b + 100 <= 170 * b + 100;
  }

  // Theorem 1: Non-negativity and 85% statutory cap.
  // For every valid return, 0 <= taxable SS <= RoundRatio(85 * netBenefits, 100).
  lemma Lemma_TaxableSS_Bounds(f: Facts)
    ensures 0 <= Clause_86_a_TaxableSocialSecurity(f)
    ensures Clause_86_a_TaxableSocialSecurity(f) <= Clause_86_a_2_B_Benefits85Pct(f)
  {
    var net := Clause_86_d_2_A_NetBenefits(f);
    assert net >= 0;
    RoundRatioNonNeg(net, 2);
    RoundRatioNonNeg(85 * net, 100);
    RoundRatioNonNeg(Pos(Clause_86_b_1_A_ProvisionalIncome(f) - Clause_86_c_1_BaseAmount(f)), 2);
    RoundRatioNonNeg(85 * Pos(Clause_86_b_1_A_ProvisionalIncome(f) - Clause_86_c_2_AdjustedBaseAmount(f)), 100);
    assert Clause_86_c_2_AdjustedBaseAmount(f) - Clause_86_c_1_BaseAmount(f) >= 0;
    RoundRatioNonNeg(Clause_86_c_2_AdjustedBaseAmount(f) - Clause_86_c_1_BaseAmount(f), 2);
    Lemma_HalfLe85Pct(net);
  }

  // Theorem 2: Zero net benefits implies $0 taxable social security.
  lemma Lemma_ZeroBenefits_ZeroTaxable(f: Facts)
    requires Clause_86_d_2_A_NetBenefits(f) == 0
    ensures Clause_86_a_TaxableSocialSecurity(f) == 0
  {
    Lemma_TaxableSS_Bounds(f);
    assert Clause_86_a_2_B_Benefits85Pct(f) == 0;
  }

  // Theorem 3: Provisional income at or below base amount implies $0 taxable social security.
  lemma Lemma_ProvisionalLeBase_ZeroTaxable(f: Facts)
    requires Clause_86_b_1_A_ProvisionalIncome(f) <= Clause_86_c_1_BaseAmount(f)
    ensures Clause_86_a_TaxableSocialSecurity(f) == 0
  {}

  // Theorem 4: Uniqueness (no loophole).
  // Any two compliant snapshots for the same facts must be identical on every line.
  lemma Lemma_Uniqueness(f: Facts, r1: ReturnSnapshot, r2: ReturnSnapshot)
    requires ReturnObeys_IRC_086(f, r1)
    requires ReturnObeys_IRC_086(f, r2)
    ensures r1 == r2
  {}

  // Theorem 5: Special MFS-living-with-spouse shortcut (§ 86(c)(1)(C) & 2025 worksheet).
  // When MFS and living with spouse during the year, taxable SS equals
  // Min(85% of Pos(provisionalIncome), 85% of netBenefits).
  lemma Lemma_MFS_LivedWithSpouse_Tier2Shortcut(f: Facts)
    requires Clause_86_c_1_C_MFSWithSpouse(f)
    ensures Clause_86_a_TaxableSocialSecurity(f) ==
            Min(RoundRatio(85 * Pos(Clause_86_b_1_A_ProvisionalIncome(f)), 100),
                Clause_86_a_2_B_Benefits85Pct(f))
  {
    var net := Clause_86_d_2_A_NetBenefits(f);
    assert Clause_86_c_1_BaseAmount(f) == 0;
    assert Clause_86_c_2_AdjustedBaseAmount(f) == 0;
    assert Clause_86_a_2_A_ii_HalfSpread(f) == 0;
    RoundRatioNonNeg(net, 2);
    RoundRatioNonNeg(Pos(Clause_86_b_1_A_ProvisionalIncome(f)), 2);
    assert Clause_86_a_1_Tier1Amount(f) >= 0;
    assert Clause_86_a_2_A_ii_CappedTier1(f) == 0;
    if Clause_86_b_1_A_ProvisionalIncome(f) <= 0 {
      assert Pos(Clause_86_b_1_A_ProvisionalIncome(f)) == 0;
      RoundRatioNonNeg(85 * net, 100);
    }
  }

  // Theorem 6: MFS who lived apart from spouse all year uses the $25,000 / $34,000 thresholds.
  lemma Lemma_MFS_LivedApart_UsesDefaultThresholds(f: Facts)
    requires f.filingStatus == MFS && !f.livedWithSpouseDuringYear
    ensures Clause_86_c_1_BaseAmount(f) == 25000
    ensures Clause_86_c_2_AdjustedBaseAmount(f) == 34000
  {}
}
