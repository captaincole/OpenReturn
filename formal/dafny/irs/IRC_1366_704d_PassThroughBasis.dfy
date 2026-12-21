/*
 * IRC §§ 1366(d), 1367, 704(d) — S-Corp Stock & Debt Basis Limitations
 * (Form 7203, TY 2025) & Partnership Outside Basis Loss Limitation.
 *
 * Strictly blind Pass-1 clause-atomic formalization derived solely from:
 *   - 26 U.S.C. §§ 1366(d), 1367, 704(d) (`federal.db`)
 *   - IRS Form 7203 Face & Instructions (Rev. 12-2022, TY 2025 packet)
 *   - Shared exact-integer primitives in `../shared/TaxCore.dfy`
 *
 * All dollar values are unbounded mathematical integers (`Dollars = int`).
 * Zero floating-point numbers (`real`), zero `assume`, zero `{:verify false}`,
 * zero `expect`.
 */

include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"

module IRC_1366_704d_PassThroughBasis {
  import opened TaxCore
  import IrsSourceIds

  // ---------------------------------------------------------------------------
  // 1. Statutory Constants & Active Rule Conflicts (see CONFLICTS.md)
  // ---------------------------------------------------------------------------

  // Treas. Reg. § 1.1367-2(a)(2)(ii); `irs-7203-inst-2025::sec::part-ii::b01`,
  // `irs-7203-inst-2025::sec::line-17::b01`.
  const OPEN_ACCOUNT_FORMAL_NOTE_THRESHOLD: Dollars := 25000

  datatype LossOrderingRule =
    | Form7203Default       // Nondeductibles & depletion (Line 9) reduce stock basis before losses (Line 11) unless § 1.1367-1(g) elected
    | Literal1366d1A        // Literal § 1366(d)(1)(A): basis cap computed with § 1367(a)(1) and (a)(2)(A) only

  const ACTIVE_LOSS_ORDERING_RULE: RuleChoice<LossOrderingRule> := RuleChoice(
    "1366-ORD-1",
    Form7203Default,
    Literal1366d1A,
    IrsSourceIds.CORPUS_irs_7203_face_2025__face_part_i__b02,
    IrsSourceIds.USC_s1366__d_1,
    "Form 7203 Part I Lines 9-11 (implementing Treas. Reg. § 1.1367-1(f)) reduce stock basis by nondeductible expenses and oil/gas depletion before losses unless a § 1.1367-1(g) election is made, whereas literal § 1366(d)(1)(A) references only § 1367(a)(1) and (a)(2)(A)."
  )

  datatype DebtRestorationRule =
    | Form7203NetIncreaseFirst   // Line 23 restores debt basis before Line 26 repayment ratio and Line 31 ending basis
    | LiteralNoInYearRestore     // Literal § 1366(d)(1)(B) ignoring § 1367(b)(2) adjustments during the taxable year

  const ACTIVE_DEBT_RESTORATION_RULE: RuleChoice<DebtRestorationRule> := RuleChoice(
    "1366-DEBT-RESTORE-1",
    Form7203NetIncreaseFirst,
    LiteralNoInYearRestore,
    IrsSourceIds.CORPUS_irs_7203_inst_2025__line_23__b01,
    IrsSourceIds.USC_s1366__d_1,
    "Form 7203 computes net increase after subtracting all losses (line 4 instructions), so under valid non-negative stock facts any positive net increase implies stock basis already absorbs all losses; Line 23 restoration therefore reduces repayment gain (Lines 26/34) and restores ending debt basis (Line 31) without enlarging loss allowance beyond § 1366(d)(1)(B)."
  )

  datatype ElectionGLine28Rule =
    | ExcessOverStockBasis         // Only (g)-election nondeductibles exceeding remaining stock basis reduce debt basis (no double-reduction)
    | FullElectionPortionOfLine13  // Literal instruction wording: min(portion of Line 13 attributable to (g) election, Line 27)

  const ACTIVE_G_LINE28_RULE: RuleChoice<ElectionGLine28Rule> := RuleChoice(
    "1366-G-LINE28-1",
    ExcessOverStockBasis,
    FullElectionPortionOfLine13,
    IrsSourceIds.CORPUS_irs_7203_inst_2025__line_28__b01,
    IrsSourceIds.CORPUS_irs_7203_inst_2025__line_28__b01,
    "Ambiguous single instruction text: subtracting (g)-election nondeductibles already absorbed by remaining stock basis on Line 13 avoids double-counting the same dollar against both stock and debt basis under § 1367(b)(2)(A)."
  )

  function ConflictRecord(): RuleConflictRecord {
    RuleConflictRecord(
      ACTIVE_LOSS_ORDERING_RULE.id,
      "IRC_1366_704d_PassThroughBasis",
      "choice",
      "Form7203Default (nondeductibles before losses unless § 1.1367-1(g) election)",
      "Literal1366d1A (basis cap before § 1367(a)(2)(D)-(E) decreases)",
      ACTIVE_LOSS_ORDERING_RULE.chosenSource,
      ACTIVE_LOSS_ORDERING_RULE.rejectedSource,
      "When !election1367g, nondeductibles > 0, and stock basis after distributions < nondeductibles + totalLosses",
      ACTIVE_LOSS_ORDERING_RULE.reason
    )
  }

  function AllConflictRecords(): seq<RuleConflictRecord> {
    [
      ConflictRecord(),
      RuleConflictRecord(
        ACTIVE_DEBT_RESTORATION_RULE.id,
        "IRC_1366_704d_PassThroughBasis",
        "choice",
        "Form7203NetIncreaseFirst (restore debt basis before repayment ratio)",
        "LiteralNoInYearRestore (ignore § 1367(b)(2) adjustments in year)",
        ACTIVE_DEBT_RESTORATION_RULE.chosenSource,
        ACTIVE_DEBT_RESTORATION_RULE.rejectedSource,
        "When prior debt basis is reduced (begDebtBasis < begLoanBalance) and netIncrease > 0",
        ACTIVE_DEBT_RESTORATION_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_G_LINE28_RULE.id,
        "IRC_1366_704d_PassThroughBasis",
        "choice",
        "ExcessOverStockBasis (no double-reduction of stock and debt basis)",
        "FullElectionPortionOfLine13 (literal line-28 wording)",
        ACTIVE_G_LINE28_RULE.chosenSource,
        ACTIVE_G_LINE28_RULE.rejectedSource,
        "When election1367g == true and stock basis remaining after Lines 11/12/other Line 13 > 0",
        ACTIVE_G_LINE28_RULE.reason
      )
    ]
  }

  // ---------------------------------------------------------------------------
  // 2. Policy, Facts, Validity & ReturnSnapshot
  // ---------------------------------------------------------------------------

  datatype Policy = Policy(
    lossOrdering: LossOrderingRule,
    debtRestoration: DebtRestorationRule,
    gLine28: ElectionGLine28Rule
  )

  const DEFAULT_POLICY: Policy := Policy(
    ACTIVE_LOSS_ORDERING_RULE.chosen,
    ACTIVE_DEBT_RESTORATION_RULE.chosen,
    ACTIVE_G_LINE28_RULE.chosen
  )

  datatype Facts = Facts(
    // Part I — Shareholder Stock Basis inputs
    begStockBasis: Dollars,              // Line 1 (stock basis can't be < 0)
    capitalContributions: Dollars,       // Line 2
    incomeIncreases: Dollars,            // Line 4 (sum of 3a..3m, positive items only)
    nonDividendDistributions: Dollars,   // Line 6 (K-1 Box 16, code D; excludes 1099-DIV dividends)
    nondeductibleExpenses: Dollars,      // Line 8a
    oilGasDepletion: Dollars,            // Line 8b (§ 613A(c)(11)(B) capped share)
    businessCredits50c: Dollars,         // Line 8c (§§ 50(c)(1) and (5))
    otherStockDecreases: Dollars,        // Line 13 (non-(g)-election other stock decreases)
    election1367g: bool,                 // Treas. Reg. § 1.1367-1(g) election to deduct losses before nondeductibles

    // Part II — Shareholder Debt Basis inputs (aggregate / total column summary)
    begLoanBalance: Dollars,             // Line 16
    newLoans: Dollars,                   // Line 17 / Line 22 (net advance for open account)
    debtRepaymentPrincipal: Dollars,     // Line 19 / Line 32 (net repayment for open account)
    begDebtBasis: Dollars,               // Line 21
    isOpenAccountDebt: bool,             // True if open-account debt subject to $25,000 reclassification

    // Part III — Loss & Deduction inputs
    currentLosses: Dollars,              // Line 47(a) (charitable property at adjusted basis per § 1367(a)(2))
    priorCarryoverLosses: Dollars,       // Line 47(b) (prior-year Line 47(e))
    charitableAppreciationExcess: Dollars // § 1366(d)(4) pro rata FMV minus adjusted basis (exempt from basis limit)
  )

  predicate ValidFacts(f: Facts) {
    f.begStockBasis >= 0 &&
    f.capitalContributions >= 0 &&
    f.incomeIncreases >= 0 &&
    f.nonDividendDistributions >= 0 &&
    f.nondeductibleExpenses >= 0 &&
    f.oilGasDepletion >= 0 &&
    f.businessCredits50c >= 0 &&
    f.otherStockDecreases >= 0 &&
    f.begLoanBalance >= 0 &&
    f.newLoans >= 0 &&
    f.debtRepaymentPrincipal >= 0 &&
    f.begDebtBasis >= 0 &&
    f.begDebtBasis <= f.begLoanBalance &&
    f.debtRepaymentPrincipal <= f.begLoanBalance + f.newLoans &&
    f.currentLosses >= 0 &&
    f.priorCarryoverLosses >= 0 &&
    f.charitableAppreciationExcess >= 0
  }

  datatype ReturnSnapshot = ReturnSnapshot(
    // Part I
    line4IncomeIncreases: Dollars,
    line5StockBeforeDist: Dollars,
    excessDistCapitalGain: Dollars,      // § 1368(b)(2) capital gain (Form 8949 / Schedule D)
    line7StockAfterDist: Dollars,
    line9Nondeductibles: Dollars,
    line10StockBeforeLosses: Dollars,
    line11AllowedFromStock: Dollars,     // Line 47(c)
    line12DebtRestoration: Dollars,      // Equal to Line 23
    line13OtherStockDecreases: Dollars,
    line14TotalStockDecreasesAfter10: Dollars,
    line15EndingStockBasis: Dollars,

    // Part II
    line18LoanBalanceBeforeRepayment: Dollars,
    line20EndingLoanBalance: Dollars,
    line23DebtRestoration: Dollars,
    line24DebtBasisBeforeRepayment: Dollars,
    line26NontaxableRepayment: Dollars,
    line27DebtBasisBeforeNondeductibles: Dollars,
    line28DebtNondeductibles: Dollars,
    line29DebtBasisBeforeLosses: Dollars,
    line30AllowedFromDebt: Dollars,      // Line 47(d)
    line31EndingDebtBasis: Dollars,
    line34RepaymentGain: Dollars,
    openAccountReclassifiedAsFormalNote: bool,

    // Part III & Special Statutory Rules
    totalLosses: Dollars,                // Line 47(a) + Line 47(b)
    suspendedLossCarryforward: Dollars,  // Line 47(e) (§ 1366(d)(2))
    nondeductibleCarryforward: Dollars,  // Non-zero only under § 1.1367-1(g) election
    charitableExcessAllowed: Dollars     // § 1366(d)(4)
  )

  // ---------------------------------------------------------------------------
  // 3. Clause-Atomic Statutory Functions — Part I (Stock Basis, §§ 1367(a), 1368(b))
  // ---------------------------------------------------------------------------

  // `irs-7203-face-2025::sec::face-part-i::b01`, `usc-26-2025::sec::s1367::a-1`
  function Clause_1367_a1_Line4IncomeIncreases(f: Facts): Dollars {
    f.incomeIncreases
  }

  // `irs-7203-face-2025::sec::face-part-i::b01`, `usc-26-2025::sec::s1367::a-1`
  function Clause_1367_a1_Line5StockBeforeDist(f: Facts): Dollars {
    f.begStockBasis + f.capitalContributions + Clause_1367_a1_Line4IncomeIncreases(f)
  }

  // `irs-7203-face-2025::sec::face-part-i::b01`, `irs-7203-inst-2025::sec::line-6::b01`
  // Non-dividend distributions exceeding stock basis before distributions are capital gain (§ 1368(b)(2)).
  function Clause_1368_b2_ExcessDistributionGain(f: Facts): Dollars {
    Pos(f.nonDividendDistributions - Clause_1367_a1_Line5StockBeforeDist(f))
  }

  // `irs-7203-face-2025::sec::face-part-i::b01`, `usc-26-2025::sec::s1367::a-2`
  function Clause_1367_a2A_Line7StockAfterDist(f: Facts): Dollars {
    Pos(Clause_1367_a1_Line5StockBeforeDist(f) - f.nonDividendDistributions)
  }

  // `irs-7203-face-2025::sec::face-part-i::b01`, `irs-7203-face-2025::sec::face-part-i::b02`,
  // `usc-26-2025::sec::s1367::a-2` (subparagraphs (D) and (E), plus § 50(c)(1),(5) credits on Line 8c).
  function Clause_1367_a2DE_RawNondeductibles(f: Facts): Dollars {
    f.nondeductibleExpenses + f.oilGasDepletion + f.businessCredits50c
  }

  // `irs-7203-face-2025::sec::face-part-i::b02`, `irs-7203-inst-2025::sec::line-6::b01`
  // Lines 8a-8c are left blank when a Treas. Reg. § 1.1367-1(g) election is made.
  function Clause_7203_Line9Nondeductibles(f: Facts): Dollars {
    if f.election1367g then 0 else Clause_1367_a2DE_RawNondeductibles(f)
  }

  // `irs-7203-face-2025::sec::face-part-i::b02`, `usc-26-2025::sec::s1367::a-2`,
  // `usc-26-2025::sec::s1366::d-1` (parameterized by LossOrderingRule for divergence proof).
  function Clause_1367_a2_Line10StockBeforeLossesWithPolicy(f: Facts, rule: LossOrderingRule): Dollars {
    var line7 := Clause_1367_a2A_Line7StockAfterDist(f);
    match rule
      case Form7203Default => Pos(line7 - Clause_7203_Line9Nondeductibles(f))
      case Literal1366d1A => line7
  }

  function Clause_1367_a2_Line10StockBeforeLosses(f: Facts): Dollars {
    Clause_1367_a2_Line10StockBeforeLossesWithPolicy(f, ACTIVE_LOSS_ORDERING_RULE.chosen)
  }

  // `irs-7203-inst-2025::sec::part-iii::b01`, `usc-26-2025::sec::s1366::d-1`
  function Clause_1366_d1_TotalLosses(f: Facts): Dollars {
    f.currentLosses + f.priorCarryoverLosses
  }

  // `irs-7203-face-2025::sec::face-part-i::b02`, `irs-7203-inst-2025::sec::line-11::b01`,
  // `irs-7203-inst-2025::sec::part-iii::b01`, `irs-7203-inst-2025::sec::part-iii::b02`,
  // `usc-26-2025::sec::s1366::d-1`.
  function Clause_1366_d1A_Line11AllowedFromStockWithPolicy(f: Facts, rule: LossOrderingRule): Dollars {
    Min(Clause_1366_d1_TotalLosses(f), Clause_1367_a2_Line10StockBeforeLossesWithPolicy(f, rule))
  }

  function Clause_1366_d1A_Line11AllowedFromStock(f: Facts): Dollars {
    Clause_1366_d1A_Line11AllowedFromStockWithPolicy(f, ACTIVE_LOSS_ORDERING_RULE.chosen)
  }

  // `irs-7203-inst-2025::sec::line-23::b01`, `irs-7203-inst-2025::sec::line-4::b01`,
  // `usc-26-2025::sec::s1367::b-2`.
  // Net increase = Pos(Line 4 - Line 6 - Line 9 - Line 13 - Line 47(a) - Line 47(b)).
  // Note: Line 9 + Line 13 == RawNondeductibles + otherStockDecreases under both g-election branches.
  function Clause_1367_b2B_NetIncrease(f: Facts): Dollars {
    Pos(
      Clause_1367_a1_Line4IncomeIncreases(f)
      - f.nonDividendDistributions
      - Clause_1367_a2DE_RawNondeductibles(f)
      - f.otherStockDecreases
      - Clause_1366_d1_TotalLosses(f)
    )
  }

  // `irs-7203-inst-2025::sec::line-23::b01`, `irs-7203-inst-2025::sec::line-4::b01`,
  // `usc-26-2025::sec::s1367::b-2`.
  function Clause_1367_b2B_DebtRestorationWithPolicy(f: Facts, rule: DebtRestorationRule): Dollars {
    match rule
      case Form7203NetIncreaseFirst =>
        Min(Clause_1367_b2B_NetIncrease(f), Pos(f.begLoanBalance - f.begDebtBasis))
      case LiteralNoInYearRestore =>
        0
  }

  function Clause_1367_b2B_Line23DebtRestoration(f: Facts): Dollars {
    Clause_1367_b2B_DebtRestorationWithPolicy(f, ACTIVE_DEBT_RESTORATION_RULE.chosen)
  }

  // `irs-7203-face-2025::sec::face-part-i::b02`, `irs-7203-inst-2025::sec::line-12::b01`
  function Clause_7203_Line12DebtRestoration(f: Facts): Dollars {
    Clause_1367_b2B_Line23DebtRestoration(f)
  }

  // `irs-7203-face-2025::sec::face-part-i::b02`, `irs-7203-inst-2025::sec::line-6::b01`
  // Under a § 1.1367-1(g) election, nondeductible expenses & depletion move from Line 9 to Line 13.
  function Clause_7203_Line13OtherDecreases(f: Facts): Dollars {
    if f.election1367g
    then f.otherStockDecreases + Clause_1367_a2DE_RawNondeductibles(f)
    else f.otherStockDecreases
  }

  // `irs-7203-face-2025::sec::face-part-i::b02`
  function Clause_7203_Line14TotalDecreasesAfter10(f: Facts): Dollars {
    Clause_1366_d1A_Line11AllowedFromStock(f) +
    Clause_7203_Line12DebtRestoration(f) +
    Clause_7203_Line13OtherDecreases(f)
  }

  // `irs-7203-face-2025::sec::face-part-i::b02`, `usc-26-2025::sec::s1367::a-2`
  // Ending stock basis cannot be less than zero.
  function Clause_1367_a2_Line15EndingStockBasis(f: Facts): Dollars {
    Pos(Clause_1367_a2_Line10StockBeforeLosses(f) - Clause_7203_Line14TotalDecreasesAfter10(f))
  }

  // ---------------------------------------------------------------------------
  // 4. Clause-Atomic Statutory Functions — Part II (Debt Basis, § 1367(b)(2))
  // ---------------------------------------------------------------------------

  // `irs-7203-face-2025::sec::face-part-ii::b01`
  function Clause_7203_Line18LoanBalanceBeforeRepayment(f: Facts): Dollars {
    f.begLoanBalance + f.newLoans
  }

  // `irs-7203-face-2025::sec::face-part-ii::b01`
  function Clause_7203_Line20EndingLoanBalance(f: Facts): Dollars {
    Pos(Clause_7203_Line18LoanBalanceBeforeRepayment(f) - f.debtRepaymentPrincipal)
  }

  // `irs-7203-face-2025::sec::face-part-ii-2::b01`, `irs-7203-inst-2025::sec::line-22::b01`
  function Clause_7203_Line24DebtBasisBeforeRepayment(f: Facts): Dollars {
    f.begDebtBasis + f.newLoans + Clause_1367_b2B_Line23DebtRestoration(f)
  }

  // `irs-7203-face-2025::sec::face-part-ii-2::b01` (Lines 25 and 26, exact integer ratio)
  function Clause_7203_Line26NontaxableRepayment(f: Facts): Dollars {
    var line18 := Clause_7203_Line18LoanBalanceBeforeRepayment(f);
    var line24 := Clause_7203_Line24DebtBasisBeforeRepayment(f);
    if line18 > 0 && f.debtRepaymentPrincipal > 0
    then RoundRatio(line24 * f.debtRepaymentPrincipal, line18)
    else 0
  }

  // `irs-7203-face-2025::sec::face-part-ii-2::b01` (Line 27)
  function Clause_7203_Line27DebtBasisBeforeNondeductibles(f: Facts): Dollars {
    Pos(Clause_7203_Line24DebtBasisBeforeRepayment(f) - Clause_7203_Line26NontaxableRepayment(f))
  }

  // `irs-7203-inst-2025::sec::line-28::b01`, `usc-26-2025::sec::s1367::b-2`
  // Excess of nondeductible expenses & oil/gas depletion over stock basis applied to debt basis.
  function Clause_1367_b2A_NondeductiblesExcessOverStockWithPolicy(
    f: Facts,
    gRule: ElectionGLine28Rule
  ): Dollars {
    var raw := Clause_1367_a2DE_RawNondeductibles(f);
    if !f.election1367g then
      Pos(raw - Clause_1367_a2A_Line7StockAfterDist(f))
    else
      match gRule
        case FullElectionPortionOfLine13 => raw
        case ExcessOverStockBasis =>
          var remBefore13 := Pos(
            Clause_1367_a2_Line10StockBeforeLosses(f)
            - Clause_1366_d1A_Line11AllowedFromStock(f)
            - Clause_7203_Line12DebtRestoration(f)
          );
          var remForNonded := Pos(remBefore13 - f.otherStockDecreases);
          Pos(raw - remForNonded)
  }

  // `irs-7203-face-2025::sec::face-part-ii-2::b01` (Line 28), `irs-7203-inst-2025::sec::line-28::b01`
  function Clause_1367_b2A_Line28DebtNondeductibles(f: Facts): Dollars {
    Min(
      Clause_1367_b2A_NondeductiblesExcessOverStockWithPolicy(f, ACTIVE_G_LINE28_RULE.chosen),
      Clause_7203_Line27DebtBasisBeforeNondeductibles(f)
    )
  }

  // `irs-7203-face-2025::sec::face-part-ii-2::b01` (Line 29)
  function Clause_7203_Line29DebtBasisBeforeLosses(f: Facts): Dollars {
    Pos(Clause_7203_Line27DebtBasisBeforeNondeductibles(f) - Clause_1367_b2A_Line28DebtNondeductibles(f))
  }

  // `irs-7203-face-2025::sec::face-part-ii-2::b01` (Line 30), `irs-7203-inst-2025::sec::part-iii::b02`,
  // `irs-7203-inst-2025::sec::line-30::b01`, `usc-26-2025::sec::s1366::d-1`.
  function Clause_1366_d1B_Line30AllowedFromDebt(f: Facts): Dollars {
    var remainingLosses := Pos(Clause_1366_d1_TotalLosses(f) - Clause_1366_d1A_Line11AllowedFromStock(f));
    Min(remainingLosses, Clause_7203_Line29DebtBasisBeforeLosses(f))
  }

  // `irs-7203-face-2025::sec::face-part-ii-2::b01` (Line 31), `usc-26-2025::sec::s1367::b-2`
  // Ending debt basis cannot be less than zero.
  function Clause_1367_b2A_Line31EndingDebtBasis(f: Facts): Dollars {
    Pos(Clause_7203_Line29DebtBasisBeforeLosses(f) - Clause_1366_d1B_Line30AllowedFromDebt(f))
  }

  // `irs-7203-face-2025::sec::face-part-ii-2::b01` (Section C, Lines 32-34)
  function Clause_7203_Line34RepaymentGain(f: Facts): Dollars {
    Pos(f.debtRepaymentPrincipal - Clause_7203_Line26NontaxableRepayment(f))
  }

  // `irs-7203-inst-2025::sec::part-ii::b01`, `irs-7203-inst-2025::sec::line-17::b01`
  // Open account debt with year-end balance > $25,000 is reclassified as a formal note next year.
  function Clause_1367_2a2ii_OpenAccountReclassified(f: Facts): bool {
    f.isOpenAccountDebt && Clause_7203_Line20EndingLoanBalance(f) > OPEN_ACCOUNT_FORMAL_NOTE_THRESHOLD
  }

  // ---------------------------------------------------------------------------
  // 5. Clause-Atomic Statutory Functions — Part III & Special Rules
  // ---------------------------------------------------------------------------

  // `usc-26-2025::sec::s1366::d-2`, `irs-7203-face-2025::sec::face-part-iii::b01` (col (e))
  function Clause_1366_d2_SuspendedCarryforward(f: Facts): Dollars {
    Pos(
      Clause_1366_d1_TotalLosses(f)
      - Clause_1366_d1A_Line11AllowedFromStock(f)
      - Clause_1366_d1B_Line30AllowedFromDebt(f)
    )
  }

  // `irs-7203-inst-2025::sec::line-28::b01`
  // Nondeductible expenses in excess of stock & debt basis do not carry forward unless § 1.1367-1(g) elected.
  function Clause_1367_1g_NondeductibleCarryforward(f: Facts): Dollars {
    if !f.election1367g then 0
    else Pos(
      Clause_1367_b2A_NondeductiblesExcessOverStockWithPolicy(f, ACTIVE_G_LINE28_RULE.chosen)
      - Clause_1367_b2A_Line28DebtNondeductibles(f)
    )
  }

  // `usc-26-2025::sec::s1366::d-4`, `usc-26-2025::sec::s1367::a-2`
  // Charitable contribution appreciation (FMV minus adjusted basis) is exempt from § 1366(d)(1) basis limitation.
  function Clause_1366_d4_CharitableExcessAllowed(f: Facts): Dollars {
    f.charitableAppreciationExcess
  }

  // `usc-26-2025::sec::s1366::d-2` (subparagraph (B))
  // Suspended loss carryforward transfers to spouse/former spouse under § 1041(a).
  function Clause_1366_d2B_CarryoverToTransferee(isSection1041Transfer: bool, carryover: Dollars): Dollars {
    if isSection1041Transfer then Pos(carryover) else 0
  }

  // `usc-26-2025::sec::s1366::d-3-A`, `usc-26-2025::sec::s1366::d-3-B`
  // Post-termination transition period (PTTP) loss limited to ending stock basis (not debt basis).
  function Clause_1366_d3B_PttpAllowedLoss(suspendedLoss: Dollars, pttpEndingStockBasis: Dollars): Dollars {
    Min(Pos(suspendedLoss), Pos(pttpEndingStockBasis))
  }

  // `usc-26-2025::sec::s1366::d-3-C`
  function Clause_1366_d3C_PttpEndingStockBasis(suspendedLoss: Dollars, pttpEndingStockBasis: Dollars): Dollars {
    Pos(Pos(pttpEndingStockBasis) - Clause_1366_d3B_PttpAllowedLoss(suspendedLoss, pttpEndingStockBasis))
  }

  // `usc-26-2025::sec::s704::d` (paragraph (1)) — Partnership outside basis loss limitation
  function Clause_704_d1_PartnershipAllowedLoss(outsideBasis: Dollars, distributiveLoss: Dollars): Dollars {
    Min(Pos(distributiveLoss), Pos(outsideBasis))
  }

  // `usc-26-2025::sec::s704::d` (paragraph (2)) — Partnership suspended loss carryover
  function Clause_704_d2_PartnershipCarryover(outsideBasis: Dollars, distributiveLoss: Dollars): Dollars {
    Pos(Pos(distributiveLoss) - Clause_704_d1_PartnershipAllowedLoss(outsideBasis, distributiveLoss))
  }

  // `usc-26-2025::sec::s704::d` (paragraph (3)(B)) — Partnership charitable contribution FMV excess
  function Clause_704_d3B_PartnershipCharitableExcess(fmvShare: Dollars, adjBasisShare: Dollars): Dollars {
    Pos(fmvShare - adjBasisShare)
  }

  // ---------------------------------------------------------------------------
  // 6. Expected Return, Declarative Specification & Sound Runtime Checker
  // ---------------------------------------------------------------------------

  function ExpectedReturn(f: Facts): ReturnSnapshot {
    ReturnSnapshot(
      Clause_1367_a1_Line4IncomeIncreases(f),
      Clause_1367_a1_Line5StockBeforeDist(f),
      Clause_1368_b2_ExcessDistributionGain(f),
      Clause_1367_a2A_Line7StockAfterDist(f),
      Clause_7203_Line9Nondeductibles(f),
      Clause_1367_a2_Line10StockBeforeLosses(f),
      Clause_1366_d1A_Line11AllowedFromStock(f),
      Clause_7203_Line12DebtRestoration(f),
      Clause_7203_Line13OtherDecreases(f),
      Clause_7203_Line14TotalDecreasesAfter10(f),
      Clause_1367_a2_Line15EndingStockBasis(f),
      Clause_7203_Line18LoanBalanceBeforeRepayment(f),
      Clause_7203_Line20EndingLoanBalance(f),
      Clause_1367_b2B_Line23DebtRestoration(f),
      Clause_7203_Line24DebtBasisBeforeRepayment(f),
      Clause_7203_Line26NontaxableRepayment(f),
      Clause_7203_Line27DebtBasisBeforeNondeductibles(f),
      Clause_1367_b2A_Line28DebtNondeductibles(f),
      Clause_7203_Line29DebtBasisBeforeLosses(f),
      Clause_1366_d1B_Line30AllowedFromDebt(f),
      Clause_1367_b2A_Line31EndingDebtBasis(f),
      Clause_7203_Line34RepaymentGain(f),
      Clause_1367_2a2ii_OpenAccountReclassified(f),
      Clause_1366_d1_TotalLosses(f),
      Clause_1366_d2_SuspendedCarryforward(f),
      Clause_1367_1g_NondeductibleCarryforward(f),
      Clause_1366_d4_CharitableExcessAllowed(f)
    )
  }

  predicate ReturnObeys_IRC_1366(f: Facts, r: ReturnSnapshot) {
    r == ExpectedReturn(f)
  }

  function CheckField(
    clause: string,
    reason: string,
    expected: Dollars,
    actual: Dollars
  ): seq<ClauseViolation> {
    if expected == actual then []
    else [ClauseViolation("IRC §§ 1366(d)/1367", clause, reason, expected, actual)]
  }

  function CheckBoolField(
    clause: string,
    reason: string,
    expected: bool,
    actual: bool
  ): seq<ClauseViolation> {
    if expected == actual then []
    else [ClauseViolation(
      "IRC §§ 1366(d)/1367",
      clause,
      reason,
      if expected then 1 else 0,
      if actual then 1 else 0
    )]
  }

  function Check_IRC_1366(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_IRC_1366(f, r)| == 0 ==> ReturnObeys_IRC_1366(f, r)
    ensures ReturnObeys_IRC_1366(f, r) ==> |Check_IRC_1366(f, r)| == 0
  {
    var e := ExpectedReturn(f);
    CheckField("Form7203.Line4", "Income basis increases mismatch (§ 1367(a)(1))", e.line4IncomeIncreases, r.line4IncomeIncreases) +
    CheckField("Form7203.Line5", "Stock basis before distributions mismatch (§ 1367(a)(1))", e.line5StockBeforeDist, r.line5StockBeforeDist) +
    CheckField("IRC.1368.b2", "Excess non-dividend distribution capital gain mismatch (§ 1368(b)(2))", e.excessDistCapitalGain, r.excessDistCapitalGain) +
    CheckField("Form7203.Line7", "Stock basis after distributions mismatch (§ 1367(a)(2)(A))", e.line7StockAfterDist, r.line7StockAfterDist) +
    CheckField("Form7203.Line9", "Nondeductible expenses & depletion mismatch (§ 1367(a)(2)(D)-(E))", e.line9Nondeductibles, r.line9Nondeductibles) +
    CheckField("Form7203.Line10", "Stock basis before losses mismatch (§ 1367(a)(2))", e.line10StockBeforeLosses, r.line10StockBeforeLosses) +
    CheckField("Form7203.Line11", "Allowable losses from stock basis mismatch (§ 1366(d)(1)(A))", e.line11AllowedFromStock, r.line11AllowedFromStock) +
    CheckField("Form7203.Line12", "Debt basis restoration stock decrease mismatch (§ 1367(b)(2)(B))", e.line12DebtRestoration, r.line12DebtRestoration) +
    CheckField("Form7203.Line13", "Other stock basis decreases mismatch (Line 13 / § 1.1367-1(g))", e.line13OtherStockDecreases, r.line13OtherStockDecreases) +
    CheckField("Form7203.Line14", "Total stock basis decreases after Line 10 mismatch", e.line14TotalStockDecreasesAfter10, r.line14TotalStockDecreasesAfter10) +
    CheckField("Form7203.Line15", "Ending stock basis mismatch (§ 1367(a)(2))", e.line15EndingStockBasis, r.line15EndingStockBasis) +
    CheckField("Form7203.Line18", "Loan balance before repayment mismatch", e.line18LoanBalanceBeforeRepayment, r.line18LoanBalanceBeforeRepayment) +
    CheckField("Form7203.Line20", "Ending loan balance mismatch", e.line20EndingLoanBalance, r.line20EndingLoanBalance) +
    CheckField("Form7203.Line23", "Debt basis restoration mismatch (§ 1367(b)(2)(B))", e.line23DebtRestoration, r.line23DebtRestoration) +
    CheckField("Form7203.Line24", "Debt basis before repayment mismatch", e.line24DebtBasisBeforeRepayment, r.line24DebtBasisBeforeRepayment) +
    CheckField("Form7203.Line26", "Nontaxable debt repayment mismatch (exact ratio)", e.line26NontaxableRepayment, r.line26NontaxableRepayment) +
    CheckField("Form7203.Line27", "Debt basis before nondeductibles mismatch", e.line27DebtBasisBeforeNondeductibles, r.line27DebtBasisBeforeNondeductibles) +
    CheckField("Form7203.Line28", "Debt basis nondeductible reduction mismatch (§ 1367(b)(2)(A))", e.line28DebtNondeductibles, r.line28DebtNondeductibles) +
    CheckField("Form7203.Line29", "Debt basis before losses mismatch", e.line29DebtBasisBeforeLosses, r.line29DebtBasisBeforeLosses) +
    CheckField("Form7203.Line30", "Allowable losses from debt basis mismatch (§ 1366(d)(1)(B))", e.line30AllowedFromDebt, r.line30AllowedFromDebt) +
    CheckField("Form7203.Line31", "Ending debt basis mismatch (§ 1367(b)(2)(A))", e.line31EndingDebtBasis, r.line31EndingDebtBasis) +
    CheckField("Form7203.Line34", "Reportable gain on loan repayment mismatch", e.line34RepaymentGain, r.line34RepaymentGain) +
    CheckBoolField("Reg.1.1367-2.a2ii", "Open-account debt $25,000 reclassification flag mismatch", e.openAccountReclassifiedAsFormalNote, r.openAccountReclassifiedAsFormalNote) +
    CheckField("Form7203.Line47ab", "Total basis-limited losses mismatch", e.totalLosses, r.totalLosses) +
    CheckField("IRC.1366.d2", "Suspended loss carryforward mismatch (§ 1366(d)(2))", e.suspendedLossCarryforward, r.suspendedLossCarryforward) +
    CheckField("Reg.1.1367-1.g", "Nondeductible carryforward mismatch (§ 1.1367-1(g))", e.nondeductibleCarryforward, r.nondeductibleCarryforward) +
    CheckField("IRC.1366.d4", "Charitable appreciation excess mismatch (§ 1366(d)(4))", e.charitableExcessAllowed, r.charitableExcessAllowed)
  }

  // Printed Form 7203 checker (checks all printed Part I, Part II, and Part III lines;
  // omits off-form Schedule D § 1368(b)(2) gain and off-form § 1.1367-1(g) nondeductible carryforward).
  function Check_IRC_1366_Form7203(f: Facts, r: ReturnSnapshot): seq<ClauseViolation> {
    var e := ExpectedReturn(f);
    CheckField("Form7203.Line4", "Income basis increases mismatch (§ 1367(a)(1))", e.line4IncomeIncreases, r.line4IncomeIncreases) +
    CheckField("Form7203.Line5", "Stock basis before distributions mismatch (§ 1367(a)(1))", e.line5StockBeforeDist, r.line5StockBeforeDist) +
    CheckField("Form7203.Line7", "Stock basis after distributions mismatch (§ 1367(a)(2)(A))", e.line7StockAfterDist, r.line7StockAfterDist) +
    CheckField("Form7203.Line9", "Nondeductible expenses & depletion mismatch (§ 1367(a)(2)(D)-(E))", e.line9Nondeductibles, r.line9Nondeductibles) +
    CheckField("Form7203.Line10", "Stock basis before losses mismatch (§ 1367(a)(2))", e.line10StockBeforeLosses, r.line10StockBeforeLosses) +
    CheckField("Form7203.Line11", "Allowable losses from stock basis mismatch (§ 1366(d)(1)(A))", e.line11AllowedFromStock, r.line11AllowedFromStock) +
    CheckField("Form7203.Line12", "Debt basis restoration stock decrease mismatch (§ 1367(b)(2)(B))", e.line12DebtRestoration, r.line12DebtRestoration) +
    CheckField("Form7203.Line13", "Other stock basis decreases mismatch (Line 13 / § 1.1367-1(g))", e.line13OtherStockDecreases, r.line13OtherStockDecreases) +
    CheckField("Form7203.Line14", "Total stock basis decreases after Line 10 mismatch", e.line14TotalStockDecreasesAfter10, r.line14TotalStockDecreasesAfter10) +
    CheckField("Form7203.Line15", "Ending stock basis mismatch (§ 1367(a)(2))", e.line15EndingStockBasis, r.line15EndingStockBasis) +
    CheckField("Form7203.Line18", "Loan balance before repayment mismatch", e.line18LoanBalanceBeforeRepayment, r.line18LoanBalanceBeforeRepayment) +
    CheckField("Form7203.Line20", "Ending loan balance mismatch", e.line20EndingLoanBalance, r.line20EndingLoanBalance) +
    CheckField("Form7203.Line23", "Debt basis restoration mismatch (§ 1367(b)(2)(B))", e.line23DebtRestoration, r.line23DebtRestoration) +
    CheckField("Form7203.Line24", "Debt basis before repayment mismatch", e.line24DebtBasisBeforeRepayment, r.line24DebtBasisBeforeRepayment) +
    CheckField("Form7203.Line26", "Nontaxable debt repayment mismatch (exact ratio)", e.line26NontaxableRepayment, r.line26NontaxableRepayment) +
    CheckField("Form7203.Line27", "Debt basis before nondeductibles mismatch", e.line27DebtBasisBeforeNondeductibles, r.line27DebtBasisBeforeNondeductibles) +
    CheckField("Form7203.Line28", "Debt basis nondeductible reduction mismatch (§ 1367(b)(2)(A))", e.line28DebtNondeductibles, r.line28DebtNondeductibles) +
    CheckField("Form7203.Line29", "Debt basis before losses mismatch", e.line29DebtBasisBeforeLosses, r.line29DebtBasisBeforeLosses) +
    CheckField("Form7203.Line30", "Allowable losses from debt basis mismatch (§ 1366(d)(1)(B))", e.line30AllowedFromDebt, r.line30AllowedFromDebt) +
    CheckField("Form7203.Line31", "Ending debt basis mismatch (§ 1367(b)(2)(A))", e.line31EndingDebtBasis, r.line31EndingDebtBasis) +
    CheckField("Form7203.Line34", "Reportable gain on loan repayment mismatch", e.line34RepaymentGain, r.line34RepaymentGain) +
    CheckBoolField("Reg.1.1367-2.a2ii", "Open-account debt $25,000 reclassification flag mismatch", e.openAccountReclassifiedAsFormalNote, r.openAccountReclassifiedAsFormalNote) +
    CheckField("Form7203.Line47ab", "Total basis-limited losses mismatch", e.totalLosses, r.totalLosses) +
    CheckField("IRC.1366.d2", "Suspended loss carryforward mismatch (§ 1366(d)(2))", e.suspendedLossCarryforward, r.suspendedLossCarryforward) +
    CheckField("IRC.1366.d4", "Charitable appreciation excess mismatch (§ 1366(d)(4))", e.charitableExcessAllowed, r.charitableExcessAllowed)
  }

  // ---------------------------------------------------------------------------
  // 6b. S-Corp Special Events (§ 1366(d)(2)(B) § 1041 transfer, § 1366(d)(3) PTTP)
  //     and Partnership Outside Basis (§ 704(d)) Checkers + Unified Entity Checker
  // ---------------------------------------------------------------------------

  datatype SCorpSpecialEventFacts = SCorpSpecialEventFacts(
    isSection1041Transfer: bool,
    suspendedCarryover: Dollars,
    pttpSuspendedLoss: Dollars,
    pttpEndingStockBasis: Dollars
  )

  datatype SCorpSpecialEventSnapshot = SCorpSpecialEventSnapshot(
    carryoverToTransferee: Dollars,
    pttpAllowedLoss: Dollars,
    pttpEndingStockBasisAfterLoss: Dollars
  )

  predicate ReturnObeys_IRC_1366_SpecialEvents(
    f: SCorpSpecialEventFacts,
    r: SCorpSpecialEventSnapshot
  ) {
    r.carryoverToTransferee == Clause_1366_d2B_CarryoverToTransferee(f.isSection1041Transfer, f.suspendedCarryover) &&
    r.pttpAllowedLoss == Clause_1366_d3B_PttpAllowedLoss(f.pttpSuspendedLoss, f.pttpEndingStockBasis) &&
    r.pttpEndingStockBasisAfterLoss == Clause_1366_d3C_PttpEndingStockBasis(f.pttpSuspendedLoss, f.pttpEndingStockBasis)
  }

  function Check_IRC_1366_SpecialEvents(
    f: SCorpSpecialEventFacts,
    r: SCorpSpecialEventSnapshot
  ): seq<ClauseViolation>
    ensures |Check_IRC_1366_SpecialEvents(f, r)| == 0 <==> ReturnObeys_IRC_1366_SpecialEvents(f, r)
  {
    CheckField(IrsSourceIds.USC_s1366__d_2, "Suspended loss carryover to § 1041(a) transferee mismatch (§ 1366(d)(2)(B))",
      Clause_1366_d2B_CarryoverToTransferee(f.isSection1041Transfer, f.suspendedCarryover), r.carryoverToTransferee) +
    CheckField(IrsSourceIds.USC_s1366__d_3_B, "PTTP allowed loss mismatch (§ 1366(d)(3)(B))",
      Clause_1366_d3B_PttpAllowedLoss(f.pttpSuspendedLoss, f.pttpEndingStockBasis), r.pttpAllowedLoss) +
    CheckField(IrsSourceIds.USC_s1366__d_3_C, "PTTP ending stock basis adjustment mismatch (§ 1366(d)(3)(C))",
      Clause_1366_d3C_PttpEndingStockBasis(f.pttpSuspendedLoss, f.pttpEndingStockBasis), r.pttpEndingStockBasisAfterLoss)
  }

  datatype PartnershipFacts = PartnershipFacts(
    outsideBasis: Dollars,
    distributiveLoss: Dollars,
    charitableFmvShare: Dollars,
    charitableAdjBasisShare: Dollars
  )

  datatype PartnershipReturnSnapshot = PartnershipReturnSnapshot(
    allowedLoss: Dollars,
    suspendedCarryover: Dollars,
    charitableAppreciationExcess: Dollars
  )

  predicate ReturnObeys_IRC_704_d(
    f: PartnershipFacts,
    r: PartnershipReturnSnapshot
  ) {
    r.allowedLoss == Clause_704_d1_PartnershipAllowedLoss(f.outsideBasis, f.distributiveLoss) &&
    r.suspendedCarryover == Clause_704_d2_PartnershipCarryover(f.outsideBasis, f.distributiveLoss) &&
    r.charitableAppreciationExcess == Clause_704_d3B_PartnershipCharitableExcess(f.charitableFmvShare, f.charitableAdjBasisShare)
  }

  function Check_IRC_704_d_Partnership(
    f: PartnershipFacts,
    r: PartnershipReturnSnapshot
  ): seq<ClauseViolation>
    ensures |Check_IRC_704_d_Partnership(f, r)| == 0 <==> ReturnObeys_IRC_704_d(f, r)
  {
    CheckField(IrsSourceIds.USC_s704__d, "Partnership outside-basis allowed loss mismatch (§ 704(d)(1))",
      Clause_704_d1_PartnershipAllowedLoss(f.outsideBasis, f.distributiveLoss), r.allowedLoss) +
    CheckField(IrsSourceIds.USC_s704__d, "Partnership suspended loss carryover mismatch (§ 704(d)(2))",
      Clause_704_d2_PartnershipCarryover(f.outsideBasis, f.distributiveLoss), r.suspendedCarryover) +
    CheckField(IrsSourceIds.USC_s704__d, "Partnership charitable contribution appreciation excess mismatch (§ 704(d)(3)(B))",
      Clause_704_d3B_PartnershipCharitableExcess(f.charitableFmvShare, f.charitableAdjBasisShare), r.charitableAppreciationExcess)
  }

  datatype PassThroughEntityCase =
    | SCorpCase(facts: Facts, snap: ReturnSnapshot, special: SCorpSpecialEventFacts, specialSnap: SCorpSpecialEventSnapshot)
    | PartnershipCase(pFacts: PartnershipFacts, pSnap: PartnershipReturnSnapshot)

  predicate ReturnObeys_IRC_1366_704d(c: PassThroughEntityCase) {
    match c
      case SCorpCase(f, r, sf, sr) => ReturnObeys_IRC_1366(f, r) && ReturnObeys_IRC_1366_SpecialEvents(sf, sr)
      case PartnershipCase(pf, pr) => ReturnObeys_IRC_704_d(pf, pr)
  }

  function Check_IRC_1366_704d(c: PassThroughEntityCase): seq<ClauseViolation>
    ensures |Check_IRC_1366_704d(c)| == 0 <==> ReturnObeys_IRC_1366_704d(c)
  {
    match c
      case SCorpCase(f, r, sf, sr) => Check_IRC_1366(f, r) + Check_IRC_1366_SpecialEvents(sf, sr)
      case PartnershipCase(pf, pr) => Check_IRC_704_d_Partnership(pf, pr)
  }

  // ---------------------------------------------------------------------------
  // 7. Machine-Checked Z3 Theorems (Lemmas)
  // ---------------------------------------------------------------------------

  // Helper arithmetic bound for exact whole-dollar ratio.
  lemma MulNonNeg(x: int, y: int)
    requires x >= 0 && y >= 0
    ensures x * y >= 0
  {
    if x > 0 {
      MulNonNeg(x - 1, y);
    }
  }

  lemma DivUnique(k: int, r: int, d: int)
    requires d > 0 && 0 <= r < d
    ensures (k * d + r) / d == k
  {
    var n := k * d + r;
    var q := n / d;
    var rem := n % d;
    assert q * d + rem == n;
    assert 0 <= rem < d;
    if q > k {
      MulNonNeg(q - k - 1, d);
      assert (q - k) * d == r - rem;
      assert false;
    } else if q < k {
      MulNonNeg(k - q - 1, d);
      assert (k - q) * d == rem - r;
      assert false;
    }
  }

  lemma RoundRatioExact(k: int, b: int)
    requires b > 0
    ensures RoundRatio(k * b, b) == k
  {
    assert 2 * (k * b) + b == k * (2 * b) + b;
    DivUnique(k, b, 2 * b);
  }

  lemma RoundRatioProductBounds(a: int, c: int, b: int)
    requires 0 <= a <= b && 0 <= c <= b && b > 0
    ensures 0 <= RoundRatio(a * c, b) <= c
    ensures RoundRatio(a * c, b) <= a
  {
    MulNonNeg(a, c);
    RoundRatioNonNeg(a * c, b);

    MulNonNeg(b - a, c);
    RoundRatioMonotone(a * c, c * b, b);
    RoundRatioExact(c, b);

    MulNonNeg(a, b - c);
    RoundRatioMonotone(a * c, a * b, b);
    RoundRatioExact(a, b);
  }

  // Lemma 1: Ending stock basis is always non-negative (§ 1367(a)(2)).
  lemma EndingStockBasisNonNeg(f: Facts)
    ensures ExpectedReturn(f).line15EndingStockBasis >= 0
  {}

  // Lemma 2: Ending debt basis is always non-negative (§ 1367(b)(2)(A)).
  lemma EndingDebtBasisNonNeg(f: Facts)
    ensures ExpectedReturn(f).line31EndingDebtBasis >= 0
  {}

  // Lemma 3: Exact loss conservation: allowedFromStock + allowedFromDebt + suspended == totalLosses (§ 1366(d)(1)-(2)).
  lemma LossConservation(f: Facts)
    requires ValidFacts(f)
    ensures
      var r := ExpectedReturn(f);
      r.line11AllowedFromStock >= 0 &&
      r.line30AllowedFromDebt >= 0 &&
      r.suspendedLossCarryforward >= 0 &&
      r.line11AllowedFromStock + r.line30AllowedFromDebt + r.suspendedLossCarryforward == r.totalLosses
  {}

  // Lemma 4: Allowed losses never exceed the sum of stock basis and debt basis before losses (§ 1366(d)(1)).
  lemma TotalLossAllowedWithinBasis(f: Facts)
    requires ValidFacts(f)
    ensures
      var r := ExpectedReturn(f);
      r.line11AllowedFromStock <= r.line10StockBeforeLosses &&
      r.line30AllowedFromDebt <= r.line29DebtBasisBeforeLosses &&
      r.line11AllowedFromStock + r.line30AllowedFromDebt <= r.line10StockBeforeLosses + r.line29DebtBasisBeforeLosses
  {}

  // Lemma 5: Uniqueness — any two compliant returns for the same facts are identical (no loophole).
  lemma Uniqueness_IRC_1366(f: Facts, r1: ReturnSnapshot, r2: ReturnSnapshot)
    requires ReturnObeys_IRC_1366(f, r1)
    requires ReturnObeys_IRC_1366(f, r2)
    ensures r1 == r2
  {}

  // Lemma 6: Soundness and completeness of the runtime checker.
  lemma CheckSoundAndComplete(f: Facts, r: ReturnSnapshot)
    ensures |Check_IRC_1366(f, r)| == 0 <==> ReturnObeys_IRC_1366(f, r)
  {}

  // Lemma 7: Debt basis restoration is bounded by the prior debt basis reduction (§ 1367(b)(2)(B)).
  lemma DebtRestorationCappedAtPriorReduction(f: Facts)
    requires ValidFacts(f)
    ensures
      var r := ExpectedReturn(f);
      0 <= r.line23DebtRestoration <= f.begLoanBalance - f.begDebtBasis &&
      r.line24DebtBasisBeforeRepayment <= r.line18LoanBalanceBeforeRepayment
  {}

  // Lemma 8: Key statutory ordering theorem for conflict `1366-DEBT-RESTORE-1`!
  // Whenever Form 7203 computes a positive net increase (Line 23 > 0), under valid non-negative
  // stock facts, stock basis ALREADY absorbs ALL losses, leaving remaining stock basis >= Line 12
  // and making Line 30 (debt basis loss allowance) strictly zero.
  lemma NetIncreaseImpliesFullStockLossCoverage(f: Facts)
    requires ValidFacts(f)
    requires Clause_1367_b2B_NetIncrease(f) > 0
    ensures
      var r := ExpectedReturn(f);
      r.line11AllowedFromStock == r.totalLosses &&
      r.line30AllowedFromDebt == 0 &&
      r.suspendedLossCarryforward == 0 &&
      r.line10StockBeforeLosses - r.line11AllowedFromStock - r.line13OtherStockDecreases >= r.line12DebtRestoration
  {
    var r := ExpectedReturn(f);
    var netInc := Clause_1367_b2B_NetIncrease(f);
    var raw := Clause_1367_a2DE_RawNondeductibles(f);
    var totalL := Clause_1366_d1_TotalLosses(f);
    assert netInc == f.incomeIncreases - f.nonDividendDistributions - raw - f.otherStockDecreases - totalL;
    assert r.line5StockBeforeDist - f.nonDividendDistributions == f.begStockBasis + f.capitalContributions + netInc + raw + f.otherStockDecreases + totalL;
    assert r.line7StockAfterDist == r.line5StockBeforeDist - f.nonDividendDistributions;
    if f.election1367g {
      assert r.line10StockBeforeLosses == r.line7StockAfterDist;
      assert r.line10StockBeforeLosses >= totalL;
      assert r.line11AllowedFromStock == totalL;
      assert r.line13OtherStockDecreases == f.otherStockDecreases + raw;
      assert r.line10StockBeforeLosses - r.line11AllowedFromStock - r.line13OtherStockDecreases == f.begStockBasis + f.capitalContributions + netInc;
    } else {
      assert r.line9Nondeductibles == raw;
      assert r.line7StockAfterDist - r.line9Nondeductibles == f.begStockBasis + f.capitalContributions + netInc + f.otherStockDecreases + totalL;
      assert r.line10StockBeforeLosses == r.line7StockAfterDist - r.line9Nondeductibles;
      assert r.line10StockBeforeLosses >= totalL;
      assert r.line11AllowedFromStock == totalL;
      assert r.line13OtherStockDecreases == f.otherStockDecreases;
      assert r.line10StockBeforeLosses - r.line11AllowedFromStock - r.line13OtherStockDecreases == f.begStockBasis + f.capitalContributions + netInc;
    }
    assert r.line12DebtRestoration <= netInc;
  }

  // Lemma 9: Exact repayment conservation and non-negativity (Part II Sections B & C).
  lemma RepaymentNontaxableAndGainConserved(f: Facts)
    requires ValidFacts(f)
    ensures
      var r := ExpectedReturn(f);
      0 <= r.line26NontaxableRepayment <= f.debtRepaymentPrincipal &&
      r.line26NontaxableRepayment <= r.line24DebtBasisBeforeRepayment &&
      r.line34RepaymentGain >= 0 &&
      r.line26NontaxableRepayment + r.line34RepaymentGain == f.debtRepaymentPrincipal &&
      r.line27DebtBasisBeforeNondeductibles == r.line24DebtBasisBeforeRepayment - r.line26NontaxableRepayment &&
      r.line27DebtBasisBeforeNondeductibles >= 0
  {
    var r := ExpectedReturn(f);
    var line18 := Clause_7203_Line18LoanBalanceBeforeRepayment(f);
    var line24 := Clause_7203_Line24DebtBasisBeforeRepayment(f);
    if line18 > 0 && f.debtRepaymentPrincipal > 0 {
      assert line24 <= line18;
      assert f.debtRepaymentPrincipal <= line18;
      RoundRatioProductBounds(line24, f.debtRepaymentPrincipal, line18);
    }
  }

  // Lemma 10: Excess non-dividend distribution gain conservation (§ 1368(b)(2)).
  lemma ExcessDistributionGainConserved(f: Facts)
    ensures
      var r := ExpectedReturn(f);
      r.line7StockAfterDist >= 0 &&
      r.excessDistCapitalGain >= 0 &&
      r.line7StockAfterDist - r.excessDistCapitalGain == r.line5StockBeforeDist - f.nonDividendDistributions
  {}

  // Lemma 11: § 1.1367-1(g) election weakly increases allowable losses from stock basis.
  lemma Election1367gWeaklyIncreasesStockLossAllowance(f: Facts)
    requires ValidFacts(f)
    ensures
      Clause_1366_d1A_Line11AllowedFromStock(f.(election1367g := true)) >=
      Clause_1366_d1A_Line11AllowedFromStock(f.(election1367g := false))
  {}

  // Lemma 12: Divergence witness for conflict `1366-ORD-1`.
  lemma OrderingPoliciesDiverge()
    ensures exists f: Facts ::
      ValidFacts(f) &&
      Clause_1366_d1A_Line11AllowedFromStockWithPolicy(f, Form7203Default) !=
      Clause_1366_d1A_Line11AllowedFromStockWithPolicy(f, Literal1366d1A)
  {
    var w := Facts(
      begStockBasis := 10000,
      capitalContributions := 0,
      incomeIncreases := 0,
      nonDividendDistributions := 0,
      nondeductibleExpenses := 6000,
      oilGasDepletion := 0,
      businessCredits50c := 0,
      otherStockDecreases := 0,
      election1367g := false,
      begLoanBalance := 0,
      newLoans := 0,
      debtRepaymentPrincipal := 0,
      begDebtBasis := 0,
      isOpenAccountDebt := false,
      currentLosses := 8000,
      priorCarryoverLosses := 0,
      charitableAppreciationExcess := 0
    );
    assert ValidFacts(w);
    assert Clause_1366_d1A_Line11AllowedFromStockWithPolicy(w, Form7203Default) == 4000;
    assert Clause_1366_d1A_Line11AllowedFromStockWithPolicy(w, Literal1366d1A) == 8000;
  }

  // Lemma 13: Conflict-zone boundary proof for `1366-ORD-1`.
  lemma OrderingPoliciesAgreeOutsideConflictZone(f: Facts)
    requires ValidFacts(f)
    requires
      f.election1367g ||
      Clause_1367_a2DE_RawNondeductibles(f) == 0 ||
      Clause_1367_a2A_Line7StockAfterDist(f) >=
        Clause_1367_a2DE_RawNondeductibles(f) + Clause_1366_d1_TotalLosses(f)
    ensures
      Clause_1366_d1A_Line11AllowedFromStockWithPolicy(f, Form7203Default) ==
      Clause_1366_d1A_Line11AllowedFromStockWithPolicy(f, Literal1366d1A)
  {}

  // Lemma 14: Partnership § 704(d) loss conservation & non-negativity.
  lemma Partnership704dLossConservation(outsideBasis: Dollars, distributiveLoss: Dollars)
    requires outsideBasis >= 0 && distributiveLoss >= 0
    ensures
      var allowed := Clause_704_d1_PartnershipAllowedLoss(outsideBasis, distributiveLoss);
      var carryover := Clause_704_d2_PartnershipCarryover(outsideBasis, distributiveLoss);
      allowed >= 0 && carryover >= 0 &&
      allowed <= outsideBasis &&
      allowed + carryover == distributiveLoss
  {}

  // ---------------------------------------------------------------------------
  // 8. Statutory Subdivision Coverage & Citation Traceability
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<ClauseCitation> {
    [
      ClauseCitation("Clause_1366_d1_TotalLosses", [IrsSourceIds.USC_s1366__d_1]),
      ClauseCitation("Clause_1366_d1A_Line11AllowedFromStock", [IrsSourceIds.USC_s1366__d_1]),
      ClauseCitation("Clause_1366_d1B_Line30AllowedFromDebt", [IrsSourceIds.USC_s1366__d_1]),
      ClauseCitation("Clause_1366_d2_SuspendedCarryforward", [IrsSourceIds.USC_s1366__d_2]),
      ClauseCitation("Clause_1366_d2B_CarryoverToTransferee", [IrsSourceIds.USC_s1366__d_2]),
      ClauseCitation("Clause_1366_d3B_PttpAllowedLoss", [IrsSourceIds.USC_s1366__d_3_A, IrsSourceIds.USC_s1366__d_3_B]),
      ClauseCitation("Clause_1366_d3C_PttpEndingStockBasis", [IrsSourceIds.USC_s1366__d_3_C]),
      ClauseCitation("Clause_1366_d4_CharitableExcessAllowed", [IrsSourceIds.USC_s1366__d_4]),
      ClauseCitation("Clause_1367_a1_Line4IncomeIncreases", [IrsSourceIds.USC_s1367__a_1]),
      ClauseCitation("Clause_1367_a1_Line5StockBeforeDist", [IrsSourceIds.USC_s1367__a_1]),
      ClauseCitation("Clause_1367_a2A_Line7StockAfterDist", [IrsSourceIds.USC_s1367__a_2]),
      ClauseCitation("Clause_1367_a2DE_RawNondeductibles", [IrsSourceIds.USC_s1367__a_2]),
      ClauseCitation("Clause_1367_a2_Line15EndingStockBasis", [IrsSourceIds.USC_s1367__a_2]),
      ClauseCitation("Clause_1367_b2B_NetIncrease", [IrsSourceIds.USC_s1367__b_2]),
      ClauseCitation("Clause_1367_b2B_Line23DebtRestoration", [IrsSourceIds.USC_s1367__b_2]),
      ClauseCitation("Clause_1367_b2A_Line28DebtNondeductibles", [IrsSourceIds.USC_s1367__b_2]),
      ClauseCitation("Clause_1367_b2A_Line31EndingDebtBasis", [IrsSourceIds.USC_s1367__b_2]),
      ClauseCitation("Clause_704_d1_PartnershipAllowedLoss", [IrsSourceIds.USC_s704__d]),
      ClauseCitation("Clause_704_d2_PartnershipCarryover", [IrsSourceIds.USC_s704__d]),
      ClauseCitation("Clause_704_d3B_PartnershipCharitableExcess", [IrsSourceIds.USC_s704__d])
    ]
  }

  function Coverage(): ModuleCoverage {
    ModuleCoverage(
      moduleName := "IRC_1366_704d_PassThroughBasis",
      coveredSections := [IrsSourceIds.SEC_USC_s1366, IrsSourceIds.SEC_USC_s1367, IrsSourceIds.SEC_USC_s704],
      clauseCitations := ClauseCitations(),
      outOfScope := [
        OutOfScopeBlock(IrsSourceIds.USC_s1366__a, "Pro rata pass-through determination of S-corp income/deduction items from Schedule K-1; supplied upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1366__b, "Character pass-through of S-corp items as if realized directly by shareholder; upstream K-1 characterization."),
        OutOfScopeBlock(IrsSourceIds.USC_s1366__c, "Shareholder gross income definition including pro rata share of S-corp gross income; upstream computation."),
        OutOfScopeBlock(IrsSourceIds.USC_s1366__d_3_D, "Coordination of PTTP stock basis increase with § 465 at-risk limitation; modeled in IRC_465_AtRisk."),
        OutOfScopeBlock(IrsSourceIds.USC_s1366__e, "IRS reallocation authority for inadequate compensation in family S-corporation groups; audit/legal rule."),
        OutOfScopeBlock(IrsSourceIds.USC_s1366__f, "Special rules for § 34 fuel credits and reduction for S-corp § 1374/§ 1375 corporate-level taxes; upstream K-1."),
        OutOfScopeBlock(IrsSourceIds.USC_s1367__b_1, "Condition that income items increase basis only to the extent shown on return or adjusted; compliance/audit rule."),
        OutOfScopeBlock(IrsSourceIds.USC_s1367__b_3, "Ordering of §§ 1366/1367 before §§ 165(g) worthless stock and 166(d) nonbusiness bad debt; upstream loss ordering."),
        OutOfScopeBlock(IrsSourceIds.USC_s1367__b_4, "IRD basis adjustment for inherited S-corp stock under § 691; reflected upstream in beginning stock basis."),
        OutOfScopeBlock(IrsSourceIds.USC_s704__a, "Effect of partnership agreement on distributive shares; entity-level Schedule K-1 allocation out of scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s704__b, "Substantial economic effect test for partnership special allocations; entity-level Form 1065 determination."),
        OutOfScopeBlock(IrsSourceIds.USC_s704__c_1, "Contributed property allocation rules heading under § 704(c)(1); entity-level Form 1065 calculation."),
        OutOfScopeBlock(IrsSourceIds.USC_s704__c_1_A, "Built-in gain/loss allocation on contributed partnership property; entity-level Form 1065 calculation."),
        OutOfScopeBlock(IrsSourceIds.USC_s704__c_1_B, "7-year distribution recognition rule for contributed § 704(c) property; entity-level partnership rule."),
        OutOfScopeBlock(IrsSourceIds.USC_s704__c_1_C, "Built-in loss property restriction to contributing partner; entity-level partnership rule."),
        OutOfScopeBlock(IrsSourceIds.USC_s704__c_1_cont, "Definition of built-in loss for § 704(c)(1)(C) contributed property; entity-level partnership rule."),
        OutOfScopeBlock(IrsSourceIds.USC_s704__c_2, "Like-kind distribution exception to § 704(c)(1)(B) recognition; entity-level partnership rule."),
        OutOfScopeBlock(IrsSourceIds.USC_s704__c_3, "Cash-method partnership accounts payable/receivable contribution rules; entity-level Form 1065 rule."),
        OutOfScopeBlock(IrsSourceIds.USC_s704__e, "Family partnership interests created by gift and reasonable compensation allocation; entity-level rule."),
        OutOfScopeBlock(IrsSourceIds.USC_s704__f, "Cross-reference to § 706(c)(2) varying interest rules on sale, exchange, or liquidation of partnership interest.")
      ]
    )
  }
}
