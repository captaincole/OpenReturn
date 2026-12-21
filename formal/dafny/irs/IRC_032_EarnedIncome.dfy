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
include "IrsSourceIds.dfy"

module IRC_032_EarnedIncome {
  import opened TaxCore
  import IrsSourceIds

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
    chosenSource   := IrsSourceIds.CORPUS_irs_1040_inst_2025__line_9__b11,
    rejectedSource := IrsSourceIds.USC_s32__a,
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
  ): Dollars
    ensures Clause_32_a_2_Limitation(earnedIncome, agi, status, children) >= 0
  {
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

  // Helper: single IRS EIC Table lookup at $50-bracket midpoint.
  function TableLookupCredit(amount: Dollars, status: FilingStatus, children: nat): Dollars {
    var mid := Clause_32_f_TableMidpoint(amount);
    Min(
      Clause_32_a_1_PhaseIn(mid, children),
      Clause_32_a_2_Limitation(mid, mid, status, children)
    )
  }

  // Complete IRC § 32 credit under active default policy (ACTIVE_EIC_TABLE_RULE.chosen == Irs50DollarTable).
  function Clause_32_Credit(f: Facts): Dollars {
    Clause_32_CreditWithPolicy(f, DEFAULT_POLICY_IRS_TABLE)
  }

  // Complete IRC § 32 credit under Policy (active § 32(f) IRS table or continuous § 32(a) formula)
  function Clause_32_CreditWithPolicy(f: Facts, p: Policy): Dollars {
    if !Clause_32_IsEligible(f) then
      0
    else match p.mode {
      case ExactStatutoryFormula =>
        Clause_32_a_RawCredit(f)
      case Irs50DollarTable =>
        var eiCredit := TableLookupCredit(f.earnedIncome, f.filingStatus, f.qualifyingChildren);
        var agiCredit := TableLookupCredit(f.agi, f.filingStatus, f.qualifyingChildren);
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
    ensures ReturnObeys_IRC_032(f, ret) ==> |Check_IRC_032(f, ret)| == 0
  {
    Check_IRC_032_Policy(f, DEFAULT_POLICY_IRS_TABLE, ret)
  }

  function Check_IRC_032_Policy(f: Facts, p: Policy, ret: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_IRC_032_Policy(f, p, ret)| == 0 ==> ReturnObeys_IRC_032_Policy(f, p, ret)
    ensures ReturnObeys_IRC_032_Policy(f, p, ret) ==> |Check_IRC_032_Policy(f, p, ret)| == 0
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
  // Statutory Subdivision Coverage & Compiled Citations
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<ClauseCitation> {
    [
      ClauseCitation("Clause_32_b_1_CreditPctBps", [IrsSourceIds.USC_s32__b]),
      ClauseCitation("Clause_32_b_1_PhaseoutPctBps", [IrsSourceIds.USC_s32__b]),
      ClauseCitation("Clause_32_b_2_EarnedIncomeAmount", [
        IrsSourceIds.USC_s32__b,
        IrsSourceIds.USC_s32__j_1,
        IrsSourceIds.USC_s32__j_2,
        IrsSourceIds.CORPUS_irs_1040_inst_2025__all_filers__b01
      ]),
      ClauseCitation("Clause_32_b_2_PhaseoutStart", [
        IrsSourceIds.USC_s32__b,
        IrsSourceIds.USC_s32__j_1,
        IrsSourceIds.CORPUS_irs_1040_inst_2025__line_4__b01
      ]),
      ClauseCitation("Clause_32_b_MaxCredit", [
        IrsSourceIds.USC_s32__a,
        IrsSourceIds.USC_s32__b,
        IrsSourceIds.CORPUS_irs_1040_inst_2025__line_9__b11
      ]),
      ClauseCitation("Clause_32_d_FilingStatusEligible", [
        IrsSourceIds.USC_s32__d,
        IrsSourceIds.CORPUS_irs_1040_inst_2025__definitions_and_special_rules_2__b08
      ]),
      ClauseCitation("Clause_32_i_InvestmentIncomeExcessive", [
        IrsSourceIds.USC_s32__i_1,
        IrsSourceIds.CORPUS_irs_1040_inst_2025__line_2a_2__b01
      ]),
      ClauseCitation("Clause_32_c_1_A_ii_ChildlessEligible", [
        IrsSourceIds.USC_s32__c,
        IrsSourceIds.USC_s32__c_1_A
      ]),
      ClauseCitation("Clause_32_c_1_B_NotQualifyingChildOfAnother", [IrsSourceIds.USC_s32__c_1_B]),
      ClauseCitation("Clause_32_c_1_C_NoForeignEarnedIncomeExclusion", [IrsSourceIds.USC_s32__c_1_C]),
      ClauseCitation("Clause_32_c_1_D_NonresidentAlienEligible", [IrsSourceIds.USC_s32__c_1_D]),
      ClauseCitation("Clause_32_c_1_E_TinEligible", [
        IrsSourceIds.USC_s32__c_1_E,
        IrsSourceIds.USC_s32__m
      ]),
      ClauseCitation("Clause_32_e_FullYearEligible", [IrsSourceIds.USC_s32__e]),
      ClauseCitation("Clause_32_k_NotDisallowed", [IrsSourceIds.USC_s32__k]),
      ClauseCitation("Clause_32_a_RawCredit", [IrsSourceIds.USC_s32__a]),
      ClauseCitation("Clause_32_f_TableMidpoint", [
        IrsSourceIds.USC_s32__f,
        IrsSourceIds.CORPUS_irs_1040_inst_2025__line_9__b11
      ]),
      ClauseCitation("Clause_32_CreditWithPolicy", [
        IrsSourceIds.USC_s32__a,
        IrsSourceIds.USC_s32__f
      ])
    ]
  }

  function Coverage(): ModuleCoverage {
    ModuleCoverage(
      moduleName := "IRC_032_EarnedIncome",
      coveredSections := [IrsSourceIds.SEC_USC_s32],
      clauseCitations := ClauseCitations(),
      outOfScope := [
        OutOfScopeBlock(IrsSourceIds.USC_s32__c_2_A, "Earned income components (wages, net SE earnings) are aggregated upstream into Facts.earnedIncome."),
        OutOfScopeBlock(IrsSourceIds.USC_s32__c_2_B, "Earned income exclusions and combat pay election are applied upstream when computing Facts.earnedIncome."),
        OutOfScopeBlock(IrsSourceIds.USC_s32__c_3, "Qualifying child relationship/age/residency/TIN tests are verified upstream in IRC_152_DependentEligibility."),
        OutOfScopeBlock(IrsSourceIds.USC_s32__c_4, "Military personnel stationed outside the U.S. residency rule is reflected in upstream livedInUSOverHalfYear."),
        OutOfScopeBlock(IrsSourceIds.USC_s32__g, "Subsection (g) (advance EIC coordination) was repealed by Pub. L. 111-226 and has no operative text."),
        OutOfScopeBlock(IrsSourceIds.USC_s32__h, "Subsection (h) (AMT reduction) was repealed by Pub. L. 107-16 and has no operative text."),
        OutOfScopeBlock(IrsSourceIds.USC_s32__i_2, "Disqualified investment income components are aggregated upstream into Facts.investmentIncome."),
        OutOfScopeBlock(IrsSourceIds.USC_s32__l, "Coordination with federal means-tested benefit programs does not affect Form 1040 EIC dollar calculation."),
        OutOfScopeBlock(IrsSourceIds.USC_s32__n, "Temporary ARPA childless EIC expansion applied only to TY 2021 and is expired for TY 2025."),
        OutOfScopeBlock(IrsSourceIds.USC_s32__n_1_A, "TY 2021 ARPA decreased minimum age for childless EIC is expired and inapplicable to TY 2025."),
        OutOfScopeBlock(IrsSourceIds.USC_s32__n_1_B, "TY 2021 ARPA applicable minimum age tiers are expired and inapplicable to TY 2025."),
        OutOfScopeBlock(IrsSourceIds.USC_s32__n_1_C, "TY 2021 ARPA specified student definition for childless EIC is expired and inapplicable to TY 2025."),
        OutOfScopeBlock(IrsSourceIds.USC_s32__n_1_D, "TY 2021 ARPA qualified former foster youth rule is expired and inapplicable to TY 2025."),
        OutOfScopeBlock(IrsSourceIds.USC_s32__n_1_E, "TY 2021 ARPA qualified homeless youth rule is expired and inapplicable to TY 2025."),
        OutOfScopeBlock(IrsSourceIds.USC_s32__n_2, "TY 2021 ARPA elimination of maximum age 65 cap is expired and inapplicable to TY 2025."),
        OutOfScopeBlock(IrsSourceIds.USC_s32__n_3, "TY 2021 ARPA increased 15.3% childless credit/phaseout rates are expired and inapplicable to TY 2025."),
        OutOfScopeBlock(IrsSourceIds.USC_s32__n_4, "TY 2021 ARPA increased childless earned-income/phaseout thresholds are expired and inapplicable to TY 2025.")
      ]
    )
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

  // Helper: PhaseIn is always bounded in [0, MaxCredit].
  lemma PhaseInWithinBounds(amount: Dollars, children: nat)
    ensures 0 <= Clause_32_a_1_PhaseIn(amount, children) <= Clause_32_b_MaxCredit(children)
  {
    var eiAmount := Clause_32_b_2_EarnedIncomeAmount(children);
    var pct := Clause_32_b_1_CreditPctBps(children);
    var effEi := Clause_32_a_1_EffectiveEarnedIncome(amount);
    var base := Min(effEi, eiAmount);
    assert 0 <= base <= eiAmount;
    RoundRatioNonNeg(base * pct, 10000);
    RoundRatioMonotone(base * pct, eiAmount * pct, 10000);
    MaxCreditMatchesFormula(children);
  }

  // (1) Excessive investment income (> $11,950) strictly denies any credit under BOTH policies.
  lemma ExcessiveInvestmentIncomeZeroCreditPolicy(f: Facts, p: Policy)
    requires f.investmentIncome > INVESTMENT_INCOME_LIMIT_2025
    ensures Clause_32_CreditWithPolicy(f, p) == 0
  {}

  lemma ExcessiveInvestmentIncomeZeroCredit(f: Facts)
    requires f.investmentIncome > INVESTMENT_INCOME_LIMIT_2025
    ensures Clause_32_Credit(f) == 0
  {}

  // Helper: TableLookupCredit is bounded in [0, MaxCredit], and equals 0 when amount <= 0.
  lemma TableLookupCreditBounds(amount: Dollars, status: FilingStatus, children: nat)
    ensures 0 <= TableLookupCredit(amount, status, children) <= Clause_32_b_MaxCredit(children)
  {
    var mid := Clause_32_f_TableMidpoint(amount);
    PhaseInWithinBounds(mid, children);
  }

  lemma TableLookupCreditZero(amount: Dollars, status: FilingStatus, children: nat)
    requires amount <= 0
    ensures TableLookupCredit(amount, status, children) == 0
  {
    assert Clause_32_f_TableMidpoint(amount) == 0;
    assert Clause_32_a_1_PhaseIn(0, children) == 0;
  }

  // (2) Credit is always bounded between $0 and the 2025 statutory maximum under BOTH policies.
  lemma CreditWithinBoundsPolicy(f: Facts, p: Policy)
    ensures 0 <= Clause_32_CreditWithPolicy(f, p) <= Clause_32_b_MaxCredit(f.qualifyingChildren)
  {
    if Clause_32_IsEligible(f) {
      match p.mode {
        case ExactStatutoryFormula =>
          PhaseInWithinBounds(f.earnedIncome, f.qualifyingChildren);
        case Irs50DollarTable =>
          TableLookupCreditBounds(f.earnedIncome, f.filingStatus, f.qualifyingChildren);
          TableLookupCreditBounds(f.agi, f.filingStatus, f.qualifyingChildren);
      }
    }
  }

  lemma CreditWithinBounds(f: Facts)
    ensures 0 <= Clause_32_Credit(f) <= Clause_32_b_MaxCredit(f.qualifyingChildren)
  {
    CreditWithinBoundsPolicy(f, DEFAULT_POLICY_IRS_TABLE);
  }

  // (3) Zero (or negative) earned income produces strictly $0 credit under BOTH policies.
  lemma ZeroEarnedIncomeZeroCreditPolicy(f: Facts, p: Policy)
    requires f.earnedIncome <= 0
    ensures Clause_32_CreditWithPolicy(f, p) == 0
  {
    if Clause_32_IsEligible(f) {
      match p.mode {
        case ExactStatutoryFormula =>
          assert Clause_32_a_1_PhaseIn(f.earnedIncome, f.qualifyingChildren) == 0;
        case Irs50DollarTable =>
          TableLookupCreditZero(f.earnedIncome, f.filingStatus, f.qualifyingChildren);
          TableLookupCreditBounds(f.agi, f.filingStatus, f.qualifyingChildren);
      }
    }
  }

  lemma ZeroEarnedIncomeZeroCredit(f: Facts)
    requires f.earnedIncome <= 0
    ensures Clause_32_Credit(f) == 0
  {
    ZeroEarnedIncomeZeroCreditPolicy(f, DEFAULT_POLICY_IRS_TABLE);
  }

  // Additional statutory exception theorem: MFS without separated-spouse exception yields $0.
  lemma MfsDisqualifiedWithoutExceptionPolicy(f: Facts, p: Policy)
    requires f.filingStatus == MFS && !(f.isSeparatedSpouseException && f.qualifyingChildren > 0)
    ensures Clause_32_CreditWithPolicy(f, p) == 0
  {}

  lemma MfsDisqualifiedWithoutException(f: Facts)
    requires f.filingStatus == MFS && !(f.isSeparatedSpouseException && f.qualifyingChildren > 0)
    ensures Clause_32_Credit(f) == 0
  {}

  // (4) Uniqueness: any two compliant return snapshots agree on the exact EIC amount.
  lemma UniquenessPolicy(f: Facts, p: Policy, r1: ReturnSnapshot, r2: ReturnSnapshot)
    requires ReturnObeys_IRC_032_Policy(f, p, r1) && ReturnObeys_IRC_032_Policy(f, p, r2)
    ensures r1.credit == r2.credit
  {}

  lemma Uniqueness(f: Facts, r1: ReturnSnapshot, r2: ReturnSnapshot)
    requires ReturnObeys_IRC_032(f, r1) && ReturnObeys_IRC_032(f, r2)
    ensures r1.credit == r2.credit
  {}

  // (5) Conflict 32-TABLE-1 divergence witness: on the phase-in slope ($5,000, 1 child),
  // Irs50DollarTable evaluates midpoint $5,025 (34% = $1,709) vs ExactStatutoryFormula ($1,700).
  lemma TableMidpointDivergesFromExactFormula(f: Facts)
    requires Clause_32_IsEligible(f)
    requires f.filingStatus == Single && f.qualifyingChildren == 1
    requires f.earnedIncome == 5000 && f.agi == 5000
    ensures Clause_32_CreditWithPolicy(f, DEFAULT_POLICY_IRS_TABLE) == 1709
    ensures Clause_32_CreditWithPolicy(f, EXACT_FORMULA_POLICY) == 1700
    ensures Clause_32_Credit(f) == 1709
  {}
}
