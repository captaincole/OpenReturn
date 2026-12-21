/*
 * Clause-Atomic Statute-Up Return Checker: IRC § 32 — Earned Income Credit
 * Tax Year: 2025
 *
 * Blindly authored from:
 *   - 26 U.S.C. § 32 (usc-26-2025::sec::s32::*)
 *   - 2025 IRS Form 1040 Instructions (irs-1040-inst-2025::sec::*)
 *
 * Exact integer arithmetic via TaxCore (Dollars = int, RoundRatio).
 */

include "../shared/TaxCore.dfy"

module IRC_032_EarnedIncome {
  import opened TaxCore

  // ---------------------------------------------------------------------------
  // 2025 Statutory & Inflation-Adjusted Constants
  // ---------------------------------------------------------------------------

  // irs-1040-inst-2025::sec::line-2a-2::b01 (inflation-adjusted from § 32(i)(1))
  const INVESTMENT_INCOME_LIMIT_2025: Dollars := 11950

  // usc-26-2025::sec::s32::c-1-A
  const MIN_CHILDLESS_AGE: int := 25
  const MAX_CHILDLESS_AGE_EXCL: int := 65

  // usc-26-2025::sec::s32::b (credit percentages in basis points)
  const CREDIT_PCT_BPS_0: BasisPoints := 765
  const CREDIT_PCT_BPS_1: BasisPoints := 3400
  const CREDIT_PCT_BPS_2: BasisPoints := 4000
  const CREDIT_PCT_BPS_3: BasisPoints := 4500

  // usc-26-2025::sec::s32::b (phaseout percentages in basis points)
  const PHASEOUT_PCT_BPS_0: BasisPoints := 765
  const PHASEOUT_PCT_BPS_1: BasisPoints := 1598
  const PHASEOUT_PCT_BPS_2: BasisPoints := 2106
  const PHASEOUT_PCT_BPS_3: BasisPoints := 2106

  // usc-26-2025::sec::s32::b & irs-1040-inst-2025::sec::all-filers::b01
  // 2025 inflation-adjusted earned income amounts (max credit base).
  const EARNED_INCOME_AMOUNT_2025_0: Dollars := 8490
  const EARNED_INCOME_AMOUNT_2025_1: Dollars := 12730
  const EARNED_INCOME_AMOUNT_2025_2: Dollars := 17880
  const EARNED_INCOME_AMOUNT_2025_3: Dollars := 17880

  // irs-1040-inst-2025::sec::line-4::b01 & bworksheet-2025-eic-line-27a::b05
  // 2025 inflation-adjusted phaseout start amounts.
  const PHASEOUT_START_2025_SINGLE_0: Dollars := 10620
  const PHASEOUT_START_2025_SINGLE_1PLUS: Dollars := 23350
  const PHASEOUT_START_2025_MFJ_0: Dollars := 17730
  const PHASEOUT_START_2025_MFJ_1PLUS: Dollars := 30470

  // irs-1040-inst-2025::sec::line-9::b11 (0 kids shown directly) & 2025 max credits
  const MAX_CREDIT_2025_0: Dollars := 649
  const MAX_CREDIT_2025_1: Dollars := 4328
  const MAX_CREDIT_2025_2: Dollars := 7152
  const MAX_CREDIT_2025_3: Dollars := 8046

  // ---------------------------------------------------------------------------
  // Input Facts & Return Snapshot
  // ---------------------------------------------------------------------------

  datatype Facts = Facts(
    filingStatus: FilingStatus,
    qualifyingChildren: nat,
    earnedIncome: Dollars,
    agi: Dollars,
    investmentIncome: Dollars,
    taxpayerAge: int,
    spouseAge: int,
    hasForm2555FEIE: bool,
    isNonresidentAlienDisqualified: bool,
    hasValidTinTaxpayerAndSpouse: bool,
    isDependentOfAnother: bool,
    isQualifyingChildOfAnother: bool,
    livedInUSOverHalfYear: bool,
    isSeparatedSpouseException: bool,
    isFullTaxableYearOrDeath: bool,
    isInDisallowancePeriod: bool
  )

  datatype ReturnSnapshot = ReturnSnapshot(
    credit: Dollars
  )

  // IRC § 32(a) states the continuous statutory formula, while § 32(f)
  // authorizes the Secretary to prescribe $50-bracket midpoint tables
  // (Form 1040 Instructions EIC Table). Policy selects which mode to check.
  datatype EicTableMode =
    | ExactStatutoryFormula
    | Irs50DollarTable

  datatype Policy = Policy(
    mode: EicTableMode
  )

  // Statutory delegation (§ 32(f)(1)): IRS $50-bracket EIC Table governs filing
  // instead of the continuous § 32(a) formula (diverges by $2-$9 on slopes).
  const ACTIVE_EIC_TABLE_RULE: RuleChoice<EicTableMode> := RuleChoice(
    id             := "32-TABLE-1",
    chosen         := Irs50DollarTable,
    rejected       := ExactStatutoryFormula,
    chosenSource   := "irs-1040-inst-2025::sec::line-9",
    rejectedSource := "usc-26-2025::sec::s32::a",
    reason         := "IRC 32(f)(1) delegates EIC computation to $50-bracket midpoint tables prescribed by the Secretary (Form 1040 Instructions EIC Table)."
  )

  const DEFAULT_POLICY_IRS_TABLE: Policy := Policy(ACTIVE_EIC_TABLE_RULE.chosen)
  const EXACT_FORMULA_POLICY: Policy := Policy(ACTIVE_EIC_TABLE_RULE.rejected)

  function ConflictRecord(): RuleConflictRecord {
    RuleConflictRecord(
      id             := ACTIVE_EIC_TABLE_RULE.id,
      moduleName     := "IRC_032_EarnedIncome",
      kind           := "delegated_table",
      chosenLabel    := "Irs50DollarTable",
      rejectedLabel  := "ExactStatutoryFormula",
      chosenSource   := ACTIVE_EIC_TABLE_RULE.chosenSource,
      rejectedSource := ACTIVE_EIC_TABLE_RULE.rejectedSource,
      whenScope      := "earnedIncome > 0 on phase-in or phaseout slopes",
      reason         := ACTIVE_EIC_TABLE_RULE.reason
    )
  }

  // ---------------------------------------------------------------------------
  // § 32(b) Parameter Lookup Clauses
  // ---------------------------------------------------------------------------

  // usc-26-2025::sec::s32::b
  function Clause_32_b_1_CreditPctBps(children: nat): BasisPoints
    ensures Clause_32_b_1_CreditPctBps(children) > 0
  {
    if children == 0 then CREDIT_PCT_BPS_0
    else if children == 1 then CREDIT_PCT_BPS_1
    else if children == 2 then CREDIT_PCT_BPS_2
    else CREDIT_PCT_BPS_3
  }

  // usc-26-2025::sec::s32::b
  function Clause_32_b_1_PhaseoutPctBps(children: nat): BasisPoints
    ensures Clause_32_b_1_PhaseoutPctBps(children) > 0
  {
    if children == 0 then PHASEOUT_PCT_BPS_0
    else if children == 1 then PHASEOUT_PCT_BPS_1
    else if children == 2 then PHASEOUT_PCT_BPS_2
    else PHASEOUT_PCT_BPS_3
  }

  // usc-26-2025::sec::s32::b, usc-26-2025::sec::s32::j-1
  function Clause_32_b_2_EarnedIncomeAmount(children: nat): Dollars
    ensures Clause_32_b_2_EarnedIncomeAmount(children) > 0
  {
    if children == 0 then EARNED_INCOME_AMOUNT_2025_0
    else if children == 1 then EARNED_INCOME_AMOUNT_2025_1
    else if children == 2 then EARNED_INCOME_AMOUNT_2025_2
    else EARNED_INCOME_AMOUNT_2025_3
  }

  // usc-26-2025::sec::s32::b, irs-1040-inst-2025::sec::line-4::b01
  function Clause_32_b_2_PhaseoutStart(status: FilingStatus, children: nat): Dollars
    ensures Clause_32_b_2_PhaseoutStart(status, children) > 0
  {
    if status == MFJ then
      if children == 0 then PHASEOUT_START_2025_MFJ_0
      else PHASEOUT_START_2025_MFJ_1PLUS
    else
      if children == 0 then PHASEOUT_START_2025_SINGLE_0
      else PHASEOUT_START_2025_SINGLE_1PLUS
  }

  // usc-26-2025::sec::s32::a, usc-26-2025::sec::s32::b, irs-1040-inst-2025::sec::line-9::b11
  function Clause_32_b_MaxCredit(children: nat): Dollars
    ensures Clause_32_b_MaxCredit(children) > 0
  {
    if children == 0 then MAX_CREDIT_2025_0
    else if children == 1 then MAX_CREDIT_2025_1
    else if children == 2 then MAX_CREDIT_2025_2
    else MAX_CREDIT_2025_3
  }

  // ---------------------------------------------------------------------------
  // §§ 32(c), 32(d), 32(e), 32(i), 32(k) Eligibility & Disqualification Clauses
  // ---------------------------------------------------------------------------

  // usc-26-2025::sec::s32::d, irs-1040-inst-2025::sec::definitions-and-special-rules-2::b08
  // Married taxpayers must file MFJ unless the § 32(d)(2)(B) separated-spouse
  // exception applies (which requires residing with a qualifying child).
  predicate Clause_32_d_FilingStatusEligible(f: Facts) {
    f.filingStatus != MFS || (f.isSeparatedSpouseException && f.qualifyingChildren > 0)
  }

  // usc-26-2025::sec::s32::i-1, irs-1040-inst-2025::sec::line-2a-2::b01
  predicate Clause_32_i_InvestmentIncomeExcessive(investmentIncome: Dollars) {
    investmentIncome > INVESTMENT_INCOME_LIMIT_2025
  }

  // usc-26-2025::sec::s32::c-1-A
  // Childless age requirement: attained age 25 but not attained age 65 before close of year.
  // For joint returns, either the taxpayer or the spouse satisfies this test.
  predicate Clause_32_c_1_A_ii_AgeEligible(status: FilingStatus, tpAge: int, spAge: int) {
    (MIN_CHILDLESS_AGE <= tpAge && tpAge < MAX_CHILDLESS_AGE_EXCL) ||
    (status == MFJ && MIN_CHILDLESS_AGE <= spAge && spAge < MAX_CHILDLESS_AGE_EXCL)
  }

  // usc-26-2025::sec::s32::c-1-A
  predicate Clause_32_c_1_A_ii_ChildlessEligible(f: Facts) {
    f.qualifyingChildren > 0 || (
      f.livedInUSOverHalfYear &&
      Clause_32_c_1_A_ii_AgeEligible(f.filingStatus, f.taxpayerAge, f.spouseAge) &&
      !f.isDependentOfAnother
    )
  }

  // usc-26-2025::sec::s32::c-1-B
  predicate Clause_32_c_1_B_NotQualifyingChildOfAnother(f: Facts) {
    !f.isQualifyingChildOfAnother
  }

  // usc-26-2025::sec::s32::c-1-C
  // Claiming foreign earned income exclusion under § 911 (Form 2555) disqualifies.
  predicate Clause_32_c_1_C_NoForeignEarnedIncomeExclusion(f: Facts) {
    !f.hasForm2555FEIE
  }

  // usc-26-2025::sec::s32::c-1-D
  predicate Clause_32_c_1_D_NonresidentAlienEligible(f: Facts) {
    !f.isNonresidentAlienDisqualified
  }

  // usc-26-2025::sec::s32::c-1-E, usc-26-2025::sec::s32::m
  predicate Clause_32_c_1_E_TinEligible(f: Facts) {
    f.hasValidTinTaxpayerAndSpouse
  }

  // usc-26-2025::sec::s32::e
  predicate Clause_32_e_FullYearEligible(f: Facts) {
    f.isFullTaxableYearOrDeath
  }

  // usc-26-2025::sec::s32::k
  predicate Clause_32_k_NotDisallowed(f: Facts) {
    !f.isInDisallowancePeriod
  }

  // Combined eligibility gate across §§ 32(c), (d), (e), (i), and (k)
  predicate Clause_32_IsEligible(f: Facts) {
    Clause_32_d_FilingStatusEligible(f) &&
    !Clause_32_i_InvestmentIncomeExcessive(f.investmentIncome) &&
    Clause_32_c_1_A_ii_ChildlessEligible(f) &&
    Clause_32_c_1_B_NotQualifyingChildOfAnother(f) &&
    Clause_32_c_1_C_NoForeignEarnedIncomeExclusion(f) &&
    Clause_32_c_1_D_NonresidentAlienEligible(f) &&
    Clause_32_c_1_E_TinEligible(f) &&
    Clause_32_e_FullYearEligible(f) &&
    Clause_32_k_NotDisallowed(f)
  }

  // ---------------------------------------------------------------------------
  // § 32(a) Credit Computation Clauses
  // ---------------------------------------------------------------------------

  // usc-26-2025::sec::s32::a
  function Clause_32_a_1_EffectiveEarnedIncome(earnedIncome: Dollars): Dollars {
    Pos(earnedIncome)
  }

  // usc-26-2025::sec::s32::a
  function Clause_32_a_1_PhaseIn(earnedIncome: Dollars, children: nat): Dollars {
    var base := Min(Clause_32_a_1_EffectiveEarnedIncome(earnedIncome), Clause_32_b_2_EarnedIncomeAmount(children));
    RoundRatio(base * Clause_32_b_1_CreditPctBps(children), 10000)
  }

  // usc-26-2025::sec::s32::a
  function Clause_32_a_2_PhaseoutBase(earnedIncome: Dollars, agi: Dollars): Dollars {
    Max(Pos(earnedIncome), Pos(agi))
  }

  // usc-26-2025::sec::s32::a
  function Clause_32_a_2_PhaseoutExcess(
    earnedIncome: Dollars,
    agi: Dollars,
    status: FilingStatus,
    children: nat
  ): Dollars {
    Pos(Clause_32_a_2_PhaseoutBase(earnedIncome, agi) - Clause_32_b_2_PhaseoutStart(status, children))
  }

  // usc-26-2025::sec::s32::a
  function Clause_32_a_2_PhaseoutReduction(
    earnedIncome: Dollars,
    agi: Dollars,
    status: FilingStatus,
    children: nat
  ): Dollars {
    var excess := Clause_32_a_2_PhaseoutExcess(earnedIncome, agi, status, children);
    RoundRatio(excess * Clause_32_b_1_PhaseoutPctBps(children), 10000)
  }

  // usc-26-2025::sec::s32::a
  function Clause_32_a_2_Limitation(
    earnedIncome: Dollars,
    agi: Dollars,
    status: FilingStatus,
    children: nat
  ): Dollars {
    var maxCredit := Clause_32_b_MaxCredit(children);
    var reduction := Clause_32_a_2_PhaseoutReduction(earnedIncome, agi, status, children);
    Pos(maxCredit - reduction)
  }

  // usc-26-2025::sec::s32::a
  function Clause_32_a_RawCredit(f: Facts): Dollars {
    Min(
      Clause_32_a_1_PhaseIn(f.earnedIncome, f.qualifyingChildren),
      Clause_32_a_2_Limitation(f.earnedIncome, f.agi, f.filingStatus, f.qualifyingChildren)
    )
  }

  // usc-26-2025::sec::s32::f, irs-1040-inst-2025::sec::line-9
  // IRS EIC Table evaluates each $50 bracket [50k, 50k+50) at its midpoint 50k+25
  // (and $0 at $0).
  function Clause_32_f_TableMidpoint(amount: Dollars): Dollars
    ensures Clause_32_f_TableMidpoint(amount) >= 0
  {
    if amount <= 0 then 0 else FloorDiv(amount, 50) * 50 + 25
  }

  // Complete statutory IRC § 32 credit under continuous § 32(a) formula
  function Clause_32_Credit(f: Facts): Dollars {
    if Clause_32_IsEligible(f) then Clause_32_a_RawCredit(f) else 0
  }

  // Complete IRC § 32 credit under Policy (continuous § 32(a) or § 32(f) IRS table)
  function Clause_32_CreditWithPolicy(f: Facts, p: Policy): Dollars {
    if !Clause_32_IsEligible(f) then
      0
    else match p.mode {
      case ExactStatutoryFormula =>
        Clause_32_a_RawCredit(f)
      case Irs50DollarTable =>
        var eiMid := Clause_32_f_TableMidpoint(f.earnedIncome);
        var agiMid := Clause_32_f_TableMidpoint(f.agi);
        var eiCredit := Min(
          Clause_32_a_1_PhaseIn(eiMid, f.qualifyingChildren),
          Clause_32_a_2_Limitation(eiMid, eiMid, f.filingStatus, f.qualifyingChildren)
        );
        var agiCredit := Min(
          Clause_32_a_1_PhaseIn(agiMid, f.qualifyingChildren),
          Clause_32_a_2_Limitation(agiMid, agiMid, f.filingStatus, f.qualifyingChildren)
        );
        if f.agi >= Clause_32_b_2_PhaseoutStart(f.filingStatus, f.qualifyingChildren) then
          Min(eiCredit, agiCredit)
        else
          eiCredit
    }
  }

  // ---------------------------------------------------------------------------
  // Declarative Compliance Specification & Runtime Checker
  // ---------------------------------------------------------------------------

  predicate ReturnObeys_IRC_032(f: Facts, ret: ReturnSnapshot) {
    ret.credit == Clause_32_Credit(f)
  }

  predicate ReturnObeys_IRC_032_Policy(f: Facts, p: Policy, ret: ReturnSnapshot) {
    ret.credit == Clause_32_CreditWithPolicy(f, p)
  }

  function Check_IRC_032(f: Facts, ret: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_IRC_032(f, ret)| == 0 ==> ReturnObeys_IRC_032(f, ret)
  {
    Check_IRC_032_Policy(f, EXACT_FORMULA_POLICY, ret)
  }

  function Check_IRC_032_Policy(f: Facts, p: Policy, ret: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_IRC_032_Policy(f, p, ret)| == 0 ==> ReturnObeys_IRC_032_Policy(f, p, ret)
  {
    var expected := Clause_32_CreditWithPolicy(f, p);
    if ret.credit == expected then
      []
    else if !Clause_32_d_FilingStatusEligible(f) then
      [ClauseViolation("IRC 32", "32(d)", "MFS without separated-spouse exception is ineligible for EIC", expected, ret.credit)]
    else if Clause_32_i_InvestmentIncomeExcessive(f.investmentIncome) then
      [ClauseViolation("IRC 32", "32(i)", "Investment income exceeds $11,950 limit for 2025", expected, ret.credit)]
    else if !Clause_32_c_1_C_NoForeignEarnedIncomeExclusion(f) then
      [ClauseViolation("IRC 32", "32(c)(1)(C)", "Foreign earned income exclusion (Form 2555) disqualifies EIC", expected, ret.credit)]
    else if !Clause_32_c_1_A_ii_ChildlessEligible(f) then
      [ClauseViolation("IRC 32", "32(c)(1)(A)(ii)", "Childless filer does not meet residency, age 25-64, or non-dependent test", expected, ret.credit)]
    else if !Clause_32_IsEligible(f) then
      [ClauseViolation("IRC 32", "32(c)/(e)/(k)", "Taxpayer fails statutory EIC eligibility requirement", expected, ret.credit)]
    else
      [ClauseViolation("IRC 32", "32(a)/(f)", "EIC amount does not match statutory/table computation", expected, ret.credit)]
  }

  // ---------------------------------------------------------------------------
  // Machine-Checked Z3 Lemmas
  // ---------------------------------------------------------------------------

  // Confirm that the published 2025 max credits match RoundRatio(earnedIncomeAmount * creditPct).
  lemma MaxCreditMatchesFormula(children: nat)
    ensures RoundRatio(
      Clause_32_b_2_EarnedIncomeAmount(children) * Clause_32_b_1_CreditPctBps(children),
      10000
    ) == Clause_32_b_MaxCredit(children)
  {}

  // (1) Excessive investment income (> $11,950) strictly denies any credit.
  lemma ExcessiveInvestmentIncomeZeroCredit(f: Facts)
    requires f.investmentIncome > INVESTMENT_INCOME_LIMIT_2025
    ensures Clause_32_Credit(f) == 0
  {}

  // (2) Credit is always bounded between $0 and the 2025 statutory maximum for qualifyingChildren.
  lemma CreditWithinBounds(f: Facts)
    ensures 0 <= Clause_32_Credit(f) <= Clause_32_b_MaxCredit(f.qualifyingChildren)
  {
    if Clause_32_IsEligible(f) {
      var eiAmount := Clause_32_b_2_EarnedIncomeAmount(f.qualifyingChildren);
      var pct := Clause_32_b_1_CreditPctBps(f.qualifyingChildren);
      var effEi := Clause_32_a_1_EffectiveEarnedIncome(f.earnedIncome);
      var base := Min(effEi, eiAmount);
      assert 0 <= base <= eiAmount;
      RoundRatioNonNeg(base * pct, 10000);
      RoundRatioMonotone(base * pct, eiAmount * pct, 10000);
      MaxCreditMatchesFormula(f.qualifyingChildren);
      assert 0 <= Clause_32_a_1_PhaseIn(f.earnedIncome, f.qualifyingChildren) <= Clause_32_b_MaxCredit(f.qualifyingChildren);
      assert 0 <= Clause_32_a_2_Limitation(f.earnedIncome, f.agi, f.filingStatus, f.qualifyingChildren);
    }
  }

  // (3) Zero (or negative) earned income produces strictly $0 credit.
  lemma ZeroEarnedIncomeZeroCredit(f: Facts)
    requires f.earnedIncome <= 0
    ensures Clause_32_Credit(f) == 0
  {
    if Clause_32_IsEligible(f) {
      assert Clause_32_a_1_PhaseIn(f.earnedIncome, f.qualifyingChildren) == 0;
      assert Clause_32_a_2_Limitation(f.earnedIncome, f.agi, f.filingStatus, f.qualifyingChildren) >= 0;
    }
  }

  // Additional statutory exception theorem: MFS without separated-spouse exception yields $0.
  lemma MfsDisqualifiedWithoutException(f: Facts)
    requires f.filingStatus == MFS && !(f.isSeparatedSpouseException && f.qualifyingChildren > 0)
    ensures Clause_32_Credit(f) == 0
  {}

  // (4) Uniqueness: any two compliant return snapshots agree on the exact EIC amount.
  lemma Uniqueness(f: Facts, r1: ReturnSnapshot, r2: ReturnSnapshot)
    requires ReturnObeys_IRC_032(f, r1) && ReturnObeys_IRC_032(f, r2)
    ensures r1.credit == r2.credit
  {}
}
