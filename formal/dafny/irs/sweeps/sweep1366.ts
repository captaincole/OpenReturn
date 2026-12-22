/*
 * Runs the §§ 1366, 1367 and 704(d) module on every 2025 scenario with a Schedule K-1 from an S
 * corporation or a partnership.
 *
 * What is checked:
 *   - S corporation: every amount line of each Form 7203, each loan column, line 25, each line of Part
 *     III, lines 3a to 3m against the boxes of the K-1, the two results that the form has no line for
 *     (the gain on a distribution and the nondeductible expenses carried), and what leaves the basis
 *     limit for the other limits (basisLimit in passThrough/limits.ts).
 *   - S corporation with no Form 7203: the K-1 has nothing that the basis limits.
 *   - Partnership: the Partner's Basis Worksheet. No form prints it, so the lines come from the engine's
 *     own computation, figurePartnerBasis in passThrough/partnerBasis.ts.
 *
 * Where each fact comes from: the K-1 boxes (`k1.s_corporation.*`, `k1.partnership.*`), the owner's
 * answers (`k1.holding.*`) and the Form 7203 answers (`stock_basis.*`). This script has its own table
 * of boxes. Two amounts are lines of the engine, and NO module checks them:
 *   - line 8c of the partner's worksheet, the basis of property received (§ 732, Form 7217);
 *   - line 15 of the first of two Forms 7203 when part of the stock is sold (the share-days of
 *     § 1377(a)). No scenario has a sale.
 *
 * What the engine cannot say: the K-1 states the corporation's basis in property that it gave to
 * charity, and the engine has no fact for it. A scenario with such a gift is left out. None has one.
 *
 * Known differences between the engine and the law are listed in KNOWN_DIFFERENCES. Each run prints
 * them with both amounts. They do not count as passed. An amount that changes, a difference that goes
 * away, and any other difference fail. The made cases are for rules that no scenario reaches.
 */

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

import engineMod from "../../../../engine/src/engine.js";
import basisMod from "../../../../engine/src/federal/passThrough/basis.js";
import itemsMod from "../../../../engine/src/federal/passThrough/items.js";
import limitsMod from "../../../../engine/src/federal/passThrough/limits.js";
import partnerMod from "../../../../engine/src/federal/passThrough/partnerBasis.js";
import registryMod from "../../../../engine/src/registry.js";
import runScenarioMod from "../../../../engine/tests/golden/runScenario.js";
import scenariosMod from "../../../../engine/tests/scenarios/index.js";
import { hasField, num, str, SweepTracker } from "../../scripts/sweepHelpers.js";

const { evaluateForm } = engineMod as typeof import("../../../../engine/src/engine.js");
const { figureBasis, figureDisposalBasis } =
  basisMod as typeof import("../../../../engine/src/federal/passThrough/basis.js");
const { passThroughEntitiesOnReturn } =
  itemsMod as typeof import("../../../../engine/src/federal/passThrough/items.js");
const { basisLimit } =
  limitsMod as typeof import("../../../../engine/src/federal/passThrough/limits.js");
const { figurePartnerBasis } =
  partnerMod as typeof import("../../../../engine/src/federal/passThrough/partnerBasis.js");
const { getFormSpec } = registryMod as typeof import("../../../../engine/src/registry.js");
const { evaluateScenarioForms } =
  runScenarioMod as typeof import("../../../../engine/tests/golden/runScenario.js");
const { loadScenarios } =
  scenariosMod as typeof import("../../../../engine/tests/scenarios/index.js");

type Scenario = Awaited<ReturnType<typeof loadScenarios>>[number];
/* The declared type of evaluateScenarioForms leaves out the context that it returns. */
type Evaluated = Awaited<ReturnType<typeof evaluateScenarioForms>> & {
  ctx: Parameters<typeof evaluateForm>[1];
};
type EvaluatedForm = ReturnType<typeof evaluateForm>;
type Entity = ReturnType<typeof passThroughEntitiesOnReturn>["entities"][number];
type PartnerFigures = Extract<
  ReturnType<typeof figurePartnerBasis>,
  { kind: "figured" }
>["figures"];
type Fields = Record<string, unknown>;
type Amounts = Record<string, number>;

const TAX_YEAR = 2025;
const FORM = "form-7203";

/* === The compiled module === */

const here = dirname(fileURLToPath(import.meta.url));
const bundle = readFileSync(resolve(here, "../../generated/IrsChecker.js"), "utf8");
const dafny = vm.runInNewContext(
  `${bundle}\n;({ _dafny, BigNumber, IRC__1366__704d__PassThroughBasis })`,
  {
    require: createRequire(resolve(here, "../../../package.json")),
    console,
    process,
    Buffer,
  },
);
const basis = dafny.IRC__1366__704d__PassThroughBasis;
const checks = basis.__default;

function big(value: number): unknown {
  if (!Number.isInteger(value)) throw new Error(`${value} is not a whole dollar`);
  return new dafny.BigNumber(value);
}
const seqOf = (values: unknown[]): unknown => dafny._dafny.Seq.of(...values);
const numbersOf = (names: readonly string[], amounts: Amounts): unknown[] =>
  names.map((name) => big(amounts[name] ?? 0));

/* === The facts, as this script reads them === */

interface Loan {
  kind: "formal_note" | "open_account";
  balanceAtStart: number;
  newLoans?: number;
  principalRepaid?: number;
  debtBasisAtStart: number;
}

interface K1 {
  boxes: Array<{ box: string; code?: string; amount?: number }>;
  sharesAtStart?: number;
  sharesAtEnd?: number;
  liabilitiesAtStart?: Amounts;
  liabilitiesAtEnd?: Amounts;
}

interface Holding extends Record<string, unknown> {
  stockBasisAtStart?: number;
  partnershipBasisAtStart?: number;
  capitalContributions?: number;
  loanBalanceAtStart?: number;
  newLoans?: number;
  debtBasisAtStart?: number;
  carriedLosses?: { basis?: Amounts };
  disposedOfEntirely?: boolean;
  disposedToSpouse?: boolean;
}

interface Answers {
  section1367Election?: boolean;
  carriedNondeductibleExpenses?: number;
  adjustments?: Amounts;
  loans?: Loan[];
}

/* Where one box goes: a line of income, a line of loss, or a named amount. */
interface Use {
  income?: string;
  loss?: string;
  amount?: string;
}

/* Schedule K-1 (Form 1120-S): box, or box and code, and its lines of Form 7203. */
const S_BOXES: Record<string, Use> = {
  "1": { income: "3a", loss: "35" },
  "2": { income: "3b", loss: "36" },
  "3": { income: "3c", loss: "37" },
  "4": { income: "3d" },
  "5a": { income: "3e" },
  "6": { income: "3f" },
  "7": { income: "3g", loss: "38" },
  "8a": { income: "3g", loss: "38" },
  "9": { income: "3h", loss: "39" },
  "10": { income: "3i", loss: "40" },
  "11": { loss: "41" },
  "12H": { loss: "43" },
  "12J": { loss: "44" },
  "12": { loss: "45" },
  "16A": { income: "3k" },
  "16B": { income: "3k" },
  "16C": { amount: "nondeductible" },
  "16D": { amount: "distributions" },
  "16E": { amount: "repaid" },
  "16F": { loss: "46" },
};

/* Schedule K-1 (Form 1065), and the lines of the Partner's Basis Worksheet. */
const PARTNER_BOXES: Record<string, Use> = {
  "1": { income: "4a", loss: "15a" },
  "2": { income: "4b", loss: "15b" },
  "3": { income: "4c", loss: "15c" },
  "5": { income: "4d" },
  "6a": { income: "4e" },
  "6c": { income: "4f" },
  "7": { income: "4g" },
  "8": { income: "4h", loss: "15e" },
  "9a": { income: "4i", loss: "15f" },
  "10": { income: "4j", loss: "15g" },
  "11": { income: "4k", loss: "15h" },
  "12": { loss: "15i" },
  "13H": { loss: "15k" },
  "13I": { loss: "15l" },
  "13J": { loss: "15m" },
  "13L": { loss: "15o" },
  "13AE": { loss: "15o" },
  "13": { loss: "15p" },
  "18A": { income: "4l" },
  "18B": { income: "4l" },
  "18C": { amount: "nondeductible" },
  "19A": { amount: "money" },
  "21": { loss: "15d" },
};
/* Codes A to G of box 12 (S corporation) and box 13 (partnership) are gifts to charity. */
for (const code of ["A", "B", "C", "D", "E", "F", "G"]) {
  S_BOXES[`12${code}`] = { loss: "42" };
  PARTNER_BOXES[`13${code}`] = { loss: "15j" };
}
/* Lines whose boxes print a deduction above 0; the others print a loss below 0. */
const DEDUCTION_LINES = new Set([
  ...["41", "42", "43", "44", "45", "46"],
  ...["15d", "15i", "15j", "15k", "15l", "15m", "15o", "15p"],
]);
const GIFT_AND_TAX_LINES = new Set(["15d", "15j"]);

/* The holding's losses of earlier years, by line of Form 7203 and of the worksheet. */
const CARRIED: Record<string, [form7203: string, worksheet: string]> = {
  ordinaryBusinessLoss: ["35", "15a"],
  netRentalRealEstateLoss: ["36", "15b"],
  otherNetRentalLoss: ["37", "15c"],
  netShortTermCapitalLoss: ["38", "15e"],
  netLongTermCapitalLoss: ["38", "15f"],
  netSection1231Loss: ["39", "15g"],
  otherLoss: ["40", "15h"],
  section179Deduction: ["41", "15i"],
  cashCharitableContributions: ["42", "15j"],
  otherCharitableContributions: ["42", "15j"],
  investmentInterestExpense: ["43", "15k"],
  section59eExpenditures: ["44", "15m"],
  otherDeductions: ["45", "15p"],
  foreignTaxes: ["46", "15d"],
};

/* The amounts of one K-1: income and losses by line, and the named amounts. */
interface Read {
  income: Amounts;
  losses: Map<string, { thisYear: number; carriedIn: number }>;
  named: Amounts;
}

const add = (to: Amounts, key: string, amount: number): void => {
  to[key] = (to[key] ?? 0) + amount;
};

function readK1(k1: K1, table: Record<string, Use>): Read {
  const income: Amounts = {};
  const losses = new Map<string, { thisYear: number; carriedIn: number }>();
  const named: Amounts = {};
  for (const { box, code, amount = 0 } of k1.boxes) {
    const use = table[`${box}${code ?? ""}`] ?? table[box];
    if (use === undefined || amount === 0) continue;
    if (use.amount !== undefined) add(named, use.amount, amount);
    const isLoss = use.loss !== undefined && (DEDUCTION_LINES.has(use.loss) || amount < 0);
    if (use.income !== undefined && amount > 0) add(income, use.income, amount);
    if (isLoss) {
      const row = losses.get(use.loss as string) ?? { thisYear: 0, carriedIn: 0 };
      losses.set(use.loss as string, { ...row, thisYear: row.thisYear + Math.abs(amount) });
    }
  }
  return { income, losses, named };
}

function addCarried(read: Read, holding: Holding, column: 0 | 1): void {
  for (const [name, amount] of Object.entries(holding.carriedLosses?.basis ?? {})) {
    if (amount === 0) continue;
    const line = CARRIED[name][column];
    const row = read.losses.get(line) ?? { thisYear: 0, carriedIn: 0 };
    read.losses.set(line, { ...row, carriedIn: row.carriedIn + amount });
  }
}

const total = (amounts: Iterable<number>): number =>
  [...amounts].reduce((sum, amount) => sum + amount, 0);

interface LossFact {
  line: string;
  thisYear: number;
  carriedIn: number;
  appreciation: number;
}

/* The losses in the order of the form. `appreciation` is stated by a made case only. */
const lossFacts = (read: Read, appreciation: Amounts): LossFact[] =>
  [...read.losses]
    .map(([line, row]) => ({ line, ...row, appreciation: appreciation[line] ?? 0 }))
    .sort((first, second) => first.line.localeCompare(second.line));

const lossesToDafny = (losses: LossFact[]): unknown =>
  seqOf(
    losses.map(({ line, thisYear, carriedIn, appreciation }) =>
      basis.LossLine.create_LossLine(
        dafny._dafny.Seq.UnicodeFromString(line),
        big(thisYear),
        big(carriedIn),
        big(appreciation),
        GIFT_AND_TAX_LINES.has(line),
      ),
    ),
  );

/* === An S corporation === */

type StockAtYearEnd = "Held" | "GivenToSpouse" | "Gone";

interface SFacts {
  amounts: Amounts;
  election: boolean;
  carriedNondeductible: number;
  loans: Loan[];
  losses: LossFact[];
  sold: number;
  stock: StockAtYearEnd;
  /* Lines 3a to 3m, which the form prints one by one. */
  line3: Amounts;
}

/* The loans of the answers, else the holding's one total. One loan takes the K-1's repayment. */
function loansOf(holding: Holding, answers: Answers, repaid: number): Loan[] {
  const balance = holding.loanBalanceAtStart ?? 0;
  const advanced = holding.newLoans ?? 0;
  const older: Loan[] =
    balance + advanced > 0
      ? [
          {
            kind: "formal_note",
            balanceAtStart: balance,
            newLoans: advanced,
            debtBasisAtStart: holding.debtBasisAtStart ?? 0,
          },
        ]
      : [];
  const loans = answers.loans?.length ? answers.loans : older;
  const stated = loans.some(({ principalRepaid = 0 }) => principalRepaid > 0);
  return stated || loans.length !== 1 ? loans : [{ ...loans[0], principalRepaid: repaid }];
}

function stockAtYearEnd(k1: K1, holding: Holding): StockAtYearEnd {
  const none = k1.sharesAtEnd === 0 && (k1.sharesAtStart ?? 0) > 0;
  if (holding.disposedOfEntirely !== true && !none) return "Held";
  return holding.disposedToSpouse === true ? "GivenToSpouse" : "Gone";
}

function sFactsOf(
  k1: K1,
  holding: Holding,
  answers: Answers,
  sold: number,
  appreciation: Amounts,
): SFacts {
  const read = readK1(k1, S_BOXES);
  addCarried(read, holding, 0);
  const stated = answers.adjustments ?? {};
  const inclusions = stated.cfcInclusions ?? 0;
  const election = answers.section1367Election === true;
  return {
    amounts: {
      stockBasisAtStart: holding.stockBasisAtStart ?? 0,
      contributed: holding.capitalContributions ?? 0,
      income: total(Object.values(read.income)),
      excessDepletion: stated.excessDepletion ?? 0,
      increasesOfOtherSections:
        inclusions + (stated.creditRecapture ?? 0) + (stated.otherIncreases ?? 0),
      distributions: read.named.distributions ?? 0,
      nondeductible: read.named.nondeductible ?? 0,
      oilGasDepletion: stated.oilAndGasDepletion ?? 0,
      creditReduction: stated.businessCreditReduction ?? 0,
      otherDecreases: stated.otherDecreases ?? 0,
    },
    election,
    carriedNondeductible: election ? (answers.carriedNondeductibleExpenses ?? 0) : 0,
    loans: loansOf(holding, answers, read.named.repaid ?? 0),
    losses: lossFacts(read, appreciation),
    sold,
    stock: stockAtYearEnd(k1, holding),
    line3: {
      ...read.income,
      "3i": (read.income["3i"] ?? 0) + inclusions,
      "3j": stated.excessDepletion ?? 0,
      "3l": stated.creditRecapture ?? 0,
      "3m": stated.otherIncreases ?? 0,
    },
  };
}

const S_AMOUNTS = [
  ...["stockBasisAtStart", "contributed", "income", "excessDepletion", "increasesOfOtherSections"],
  ...["distributions", "nondeductible", "oilGasDepletion", "creditReduction", "otherDecreases"],
];

const loanToDafny = (loan: Loan): unknown =>
  basis.Loan.create_Loan(
    loan.kind === "open_account"
      ? basis.LoanKind.create_OpenAccount()
      : basis.LoanKind.create_FormalNote(),
    big(loan.balanceAtStart),
    big(loan.newLoans ?? 0),
    big(loan.principalRepaid ?? 0),
    big(loan.debtBasisAtStart),
  );

const sToDafny = (facts: SFacts): unknown =>
  basis.Facts.create_Facts(
    ...numbersOf(S_AMOUNTS, facts.amounts),
    facts.election,
    big(facts.carriedNondeductible),
    seqOf(facts.loans.map(loanToDafny)),
    lossesToDafny(facts.losses),
    big(facts.sold),
    basis.StockAtYearEnd[`create_${facts.stock}`](),
  );

/* === Form 7203 as a snapshot === */

const PART_I: ReadonlyArray<[line: string, suffix: string]> = [
  ["1", "0.line.1_stock_basis_beginning"],
  ["2", "0.line.2_capital_contributions_additional_stock"],
  ["4", "0.line.4_total_basis_increases"],
  ["5", "0.line.5_stock_basis_before_distributions"],
  ["6", "0.line.6_distributions"],
  ["7", "0.line.7_stock_basis_after_distributions"],
  ["8a", "0.line.8a_nondeductible_expenses"],
  ["8b", "0.line.8b_depletion_oil_gas"],
  ["8c", "0.line.8c_business_credits"],
  ["9", "0.line.9_total_basis_decreases"],
  ["10", "0.line.10_stock_basis_before_loss_items"],
  ["11", "0.line.11_allowable_loss_deduction_items"],
  ["12", "0.line.12_debt_basis_restoration"],
  ["13", "0.line.13_other_items_decrease_basis"],
  ["14", "0.line.14_total_loss_restoration_other"],
  ["15", "0.line.15_stock_basis_end"],
];
const LINE_3: ReadonlyArray<[line: string, suffix: string]> = [
  ["3a", "0.line.3a_ordinary_business_income"],
  ["3b", "0.line.3b_net_rental_real_estate_income"],
  ["3c", "0.line.3c_other_net_rental_income"],
  ["3d", "0.line.3d_interest_income"],
  ["3e", "0.line.3e_ordinary_dividends"],
  ["3f", "0.line.3f_royalties"],
  ["3g", "0.line.3g_net_capital_gains"],
  ["3h", "0.line.3h_net_section_1231_gain"],
  ["3i", "0.line.3i_other_income"],
  ["3j", "0.line.3j_excess_depletion_adjustment"],
  ["3k", "0.line.3k_tax_exempt_income"],
  ["3l", "0.line.3l_recapture_business_credits"],
  ["3m", "0.line.3m_other_items_increase_basis"],
];
const PART_II: ReadonlyArray<[line: string, stem: string]> = [
  ["16", "0.line.16_loan_balance_beginning"],
  ["17", "0.line.17_additional_loans"],
  ["18", "0.line.18_loan_balance_before_repayment"],
  ["19", "0.line.19_principal_debt_repayment"],
  ["20", "0.line.20_loan_balance_end"],
  ["21", "1.line.21_debt_basis_beginning"],
  ["22", "1.line.22_amount_from_line_17"],
  ["23", "1.line.23_debt_basis_restoration"],
  ["24", "1.line.24_debt_basis_before_repayment"],
  ["26", "1.line.26_nontaxable_debt_repayment"],
  ["27", "1.line.27_debt_basis_before_nondeductible"],
  ["28", "1.line.28_nondeductible_expenses_excess"],
  ["29", "1.line.29_debt_basis_before_losses"],
  ["30", "1.line.30_allowable_losses_excess"],
  ["31", "1.line.31_debt_basis_end"],
  ["32", "1.line.32_repayment"],
  ["33", "1.line.33_nontaxable_repayments"],
  ["34", "1.line.34_reportable_gain"],
];
const RATIO = "1.line.25_repayment_basis_ratio";
const PART_III: Record<string, string> = {
  "35": "1.line.35_ordinary_business_loss",
  "36": "1.line.36_net_rental_real_estate_loss",
  "37": "1.line.37_other_net_rental_loss",
  "38": "1.line.38_net_capital_loss",
  "39": "1.line.39_net_section_1231_loss",
  "40": "1.line.40_other_loss",
  "41": "1.line.41_section_179_deductions",
  "42": "1.line.42_charitable_contributions",
  "43": "1.line.43_investment_interest_expense",
  "44": "1.line.44_section_59e2_expenditures",
  "45": "1.line.45_other_deductions",
  "46": "1.line.46_foreign_taxes_paid",
};
const LINE_47 = "1.line.47_total_loss";
const ROW_COLUMNS = ["a", "b", "c", "d", "e"];
const LOAN_COLUMNS = ["a", "b", "c"];

/*
 * Lines that must hold an amount. The others may be blank for 0: the form enters them "if any"
 * (2, 6, 8, 12, 13, 17, 22, 23, 28, 30), or they belong to a repayment (19, 26, 32 to 34), and
 * column (a), (b) or (e) of Part III has nothing to enter.
 */
const PRINTED_PART_I = new Set(["1", "4", "5", "7", "10", "15"]);
const PRINTED_PART_II = new Set(["16", "18", "20", "21", "24", "27", "29", "31"]);

interface Form {
  partI: Amounts;
  loans: Amounts[];
  allLoans: Amounts;
  ratios: string[];
  rows: Array<{ line: string; amounts: Amounts }>;
  line47: Amounts;
  gain: number;
  carriedOut: number;
  /* Lines 3a to 3m, compared with the K-1 by this script. */
  line3: Amounts;
  blank: string[];
}

const id = (suffix: string): string => `${FORM}.${suffix}`;
const rowOf = (fields: Fields, stem: string): Amounts =>
  Object.fromEntries(
    ROW_COLUMNS.map((column) => [column, num(fields, id(`${stem}_col_${column}`))]),
  );

function readForm(fields: Fields, facts: SFacts, results: Pick<Form, "gain" | "carriedOut">): Form {
  const read = (list: ReadonlyArray<[string, string]>, end = ""): Amounts =>
    Object.fromEntries(list.map(([line, stem]) => [line, num(fields, id(`${stem}${end}`))]));
  const partI = read(PART_I);
  const columns = LOAN_COLUMNS.slice(0, facts.loans.length);
  const rows = Object.entries(PART_III)
    .map(([line, stem]) => ({ line, amounts: rowOf(fields, stem) }))
    .filter(
      ({ line, amounts }) =>
        facts.losses.some((loss) => loss.line === line) ||
        Object.values(amounts).some((amount) => amount !== 0),
    );
  const missing = (
    list: ReadonlyArray<[string, string]>,
    needed: Set<string>,
    end = "",
  ): string[] =>
    list
      .filter(([line, stem]) => needed.has(line) && !hasField(fields, id(`${stem}${end}`)))
      .map(([line]) => `line ${line}${end}`);
  const partIRequired = new Set(PRINTED_PART_I);
  if (partI["7"] > 0) partIRequired.add("9");
  if (partI["10"] > 0) for (const line of ["11", "14"]) partIRequired.add(line);
  const loanColumns = facts.loans.length > 0 ? [...columns, "d"] : [];
  return {
    partI,
    loans: columns.map((column) => read(PART_II, `_col_${column}`)),
    allLoans: read(PART_II, "_col_d"),
    ratios: columns.map((column) => str(fields, id(`${RATIO}_col_${column}`))),
    rows,
    line47: rowOf(fields, LINE_47),
    ...results,
    line3: read(LINE_3),
    blank: [
      ...missing(PART_I, partIRequired),
      ...loanColumns.flatMap((column) => missing(PART_II, PRINTED_PART_II, `_col_${column}`)),
    ],
  };
}

const columnToDafny = (amounts: Amounts): unknown =>
  basis.Column.create_Column(
    ...numbersOf(
      PART_II.map(([line]) => line),
      amounts,
    ),
  );
const rowToDafny = (amounts: Amounts): unknown =>
  basis.LossRow.create_LossRow(...numbersOf(ROW_COLUMNS, amounts));

/* "0.6250" as the digits 6250 over 10000. */
function ratioToDafny(printed: string): unknown {
  if (printed === "") return basis.Ratio.create_NoRatio();
  const [whole, decimals = ""] = printed.split(".");
  return basis.Ratio.create_Ratio(big(Number(whole + decimals)), big(10 ** decimals.length));
}

const formToDafny = (form: Form): unknown =>
  basis.ReturnSnapshot.create_ReturnSnapshot(
    basis.PartI.create_PartI(
      ...numbersOf(
        PART_I.map(([line]) => line),
        form.partI,
      ),
    ),
    seqOf(form.loans.map(columnToDafny)),
    columnToDafny(form.allLoans),
    seqOf(form.ratios.map(ratioToDafny)),
    seqOf(form.rows.map(({ amounts }) => rowToDafny(amounts))),
    rowToDafny(form.line47),
    big(form.gain),
    big(form.carriedOut),
  );

/* === Violations === */

interface Violation {
  clause: string;
  law: number;
  engine: number;
}

const textOf = (found: Violation[]): string =>
  found.map(({ clause, law, engine }) => `${clause}: law ${law}, engine ${engine}`).join("; ");

const violationsOf = (found: { length: number; [index: number]: any }): Violation[] =>
  Array.from({ length: found.length }, (_unused, index) => {
    const each = found[index];
    return {
      clause: each.dtor_clause.toVerbatimString(false),
      law: each.dtor_expected.toNumber(),
      engine: each.dtor_actual.toNumber(),
    };
  });

/* === A partnership === */

interface PartnerFacts {
  amounts: Amounts;
  losses: LossFact[];
}

const PARTNER_AMOUNTS = [
  ...["basisAtStart", "contributed", "liabilitiesAtStart", "liabilitiesAtEnd", "income"],
  ...["excessDepletion", "money", "propertyBasis", "nondeductible", "oilGasDepletion"],
];

function partnerFactsOf(
  k1: K1,
  holding: Holding,
  propertyBasis: number,
  appreciation: Amounts,
): PartnerFacts {
  const read = readK1(k1, PARTNER_BOXES);
  addCarried(read, holding, 1);
  return {
    amounts: {
      basisAtStart: holding.partnershipBasisAtStart ?? 0,
      contributed: holding.capitalContributions ?? 0,
      liabilitiesAtStart: total(Object.values(k1.liabilitiesAtStart ?? {})),
      liabilitiesAtEnd: total(Object.values(k1.liabilitiesAtEnd ?? {})),
      income: total(Object.values(read.income)),
      money: read.named.money ?? 0,
      propertyBasis,
      nondeductible: read.named.nondeductible ?? 0,
    },
    losses: lossFacts(read, appreciation),
  };
}

const partnerToDafny = ({ amounts, losses }: PartnerFacts): unknown =>
  basis.PartnerFacts.create_PartnerFacts(
    ...numbersOf(PARTNER_AMOUNTS, amounts),
    lossesToDafny(losses),
  );

const WORKSHEET = ["line7", "line10", "line11a", "line11b", "line12", "line14", "line16", "line18"];
const WORKSHEET_ROW = ["currentYear", "carriedIn", "allowed", "carriedOut"];

interface Worksheet {
  lines: Amounts;
  rows: Array<{ line: string; amounts: Amounts }>;
}

/* The engine's rows are one for each item; the worksheet has one for each line. */
function worksheetOf({ lines, rows }: PartnerFigures): Worksheet {
  const byLine = new Map<string, Amounts>();
  for (const { line, current, carriedIn, allowed, carriedOut } of rows) {
    const row = byLine.get(line) ?? {};
    add(row, "currentYear", current);
    add(row, "carriedIn", carriedIn);
    add(row, "allowed", allowed);
    add(row, "carriedOut", carriedOut);
    byLine.set(line, row);
  }
  const figured = lines as unknown as Amounts;
  return {
    lines: Object.fromEntries(WORKSHEET.map((name) => [name, figured[name]])),
    rows: [...byLine]
      .map(([line, amounts]) => ({ line, amounts }))
      .sort((first, second) => first.line.localeCompare(second.line)),
  };
}

const worksheetToDafny = ({ lines, rows }: Worksheet): unknown =>
  basis.PartnerSnapshot.create_PartnerSnapshot(
    ...numbersOf(WORKSHEET.slice(0, 6), lines),
    seqOf(
      rows.map(({ amounts }) =>
        basis.PartnerRow.create_PartnerRow(...numbersOf(WORKSHEET_ROW, amounts)),
      ),
    ),
    ...numbersOf(WORKSHEET.slice(6), lines),
  );

/* === Checks === */

const checkForm = (facts: SFacts, form: Form): Violation[] =>
  violationsOf(checks.Check__IRC__1366(sToDafny(facts), formToDafny(form)));

const checkWorksheet = (facts: PartnerFacts, worksheet: Worksheet): Violation[] =>
  violationsOf(checks.Check__IRC__704d(partnerToDafny(facts), worksheetToDafny(worksheet)));

/* Lines 3a to 3m, which the module takes as one amount. */
const checkLine3 = (facts: SFacts, form: Form): Violation[] =>
  LINE_3.map(([line]) => ({
    clause: `7203 line ${line}`,
    law: facts.line3[line] ?? 0,
    engine: form.line3[line] ?? 0,
  })).filter(({ law, engine }) => law !== engine);

/* What leaves the basis limit for each line, from the engine's basis stage. */
function deductedByEngine(entity: Entity, losses: LossFact[], column: 0 | 1): number[] | string {
  const outcome = basisLimit([{ entity, items: entity.items }], {}).get(entity.key);
  if (outcome?.kind !== "applied") {
    return outcome?.kind === "unsupported" ? outcome.reason : "the basis stage waits";
  }
  const table = column === 0 ? S_BOXES : PARTNER_BOXES;
  const byLine: Amounts = {};
  for (const { box, code, amount = 0 } of outcome.allowed) {
    const line = (table[`${box}${code ?? ""}`] ?? table[box])?.loss;
    if (line === undefined) continue;
    if (DEDUCTION_LINES.has(line) || amount < 0) add(byLine, line, Math.abs(amount));
  }
  /* A carried gift of another kind has no code: it is on the line of every gift. */
  const gifts = column === 0 ? "42" : "15j";
  for (const { type, code, amount = 0 } of outcome.allowed) {
    if (type === "charitable_contribution" && code === undefined) {
      add(byLine, gifts, Math.abs(amount));
      add(byLine, column === 0 ? "45" : "15p", -Math.abs(amount));
    }
  }
  return losses.map(({ line }) => byLine[line] ?? 0);
}

/* === Readers of a scenario and of its figured return === */

const factValue = (scenario: Scenario, key: string): unknown =>
  scenario.facts.find((fact) => fact.key === key)?.value;

const isJoint = (scenario: Scenario): boolean =>
  scenario.decisions.some(
    ({ decisionKey, decision }) =>
      decisionKey === "decisions.scope.filing_status" && decision === "married_filing_jointly",
  );

const filedOn = (result: Evaluated, formId: string): boolean => {
  const mustFile = result.forms.get(formId)?.mustFile;
  return mustFile?.ok === true && mustFile.value === true;
};

const fieldsOf = (form: EvaluatedForm): Fields =>
  Object.fromEntries(
    form.fields.flatMap((each) => (each.result?.ok ? [[each.fieldId, each.result.value]] : [])),
  );

/* The reason of the first gap on a form; undefined when it has none. */
function engineGap(form: EvaluatedForm): string | undefined {
  for (const { result } of form.fields) {
    if (result === undefined || result.ok) continue;
    const gap = result as { unsupported?: boolean; behindGap?: unknown; reason?: string };
    if (gap.unsupported === true || gap.behindGap !== undefined) return gap.reason ?? "no reason";
  }
  return undefined;
}

interface Copy {
  entity: Entity;
  period: "year" | "to_disposal";
}

/* Each Form 7203. The first is on the return; the others are made as renderCopies does. */
function formsOf(result: Evaluated): Array<{ copy: Copy; form: EvaluatedForm }> {
  const { form7203Copies = [] } = result.ctx.filingInfo as { form7203Copies?: Copy[] };
  const first = result.forms.get(FORM);
  if (first === undefined || !filedOn(result, FORM)) return [];
  const spec = getFormSpec(FORM);
  const shared = {
    fieldResults: new Map(
      [...result.forms].flatMap(([formId, form]) =>
        formId === FORM ? [] : form.fields.map((each) => [each.fieldId, each.result] as const),
      ),
    ),
    formMustFiles: new Map([...result.forms].map(([formId, form]) => [formId, form.mustFile])),
    settling: true,
  };
  return form7203Copies.map((copy, index) => {
    if (index === 0) return { copy, form: first };
    const filingInfo = spec.copies?.select(result.ctx.filingInfo, index);
    const form = evaluateForm(FORM, { ...result.ctx, filingInfo }, result.catalog, shared);
    return { copy, form };
  });
}

/* === Known differences between the engine and the law === */

interface KnownDifference {
  why: string;
  /* Each line that differs: what the law gives, and what the engine gives. */
  lines: Record<string, [law: number, engine: number]>;
}

type Differences = KnownDifference["lines"];

/* The same amounts in column (a), the one loan, and column (d), the total. */
const oneLoan = (lines: Differences): Differences =>
  Object.fromEntries(
    Object.entries(lines).flatMap(([line, amounts]) =>
      ["(a)", "(d)"].map((column) => [`7203 line ${line} ${column}`, amounts]),
    ),
  );

const PROPERTY_GIFT =
  "the engine takes the whole K-1 amount of a gift of property against basis. The K-1 instructions say to use the corporation's or partnership's basis in it, from the statement; the engine has no fact for that basis (basisComputation.ts partIIIRows, partnerBasis.ts lossRows)";
const HALF_CENT_WHY =
  "$10,000 x 9,000 / 20,300 is $4,433.4975. The engine rounds to $4,433.50 first and then up (money.ts roundDollars)";
const EXPENSES_FIRST =
  "1366-D1B-NONDEDUCTIBLES: § 1366(d)(1)(B) and 26 CFR 1.1366-2(a)(4)(ii) find the debt basis before the $8,000 of nondeductible expenses. The engine follows line 29 of the form (basisComputation.ts figureDebt)";

const KNOWN_DIFFERENCES: Record<string, KnownDifference> = {
  "case nondeductible expenses above stock basis": {
    why: EXPENSES_FIRST,
    lines: {
      ...oneLoan({ "30": [10_000, 2_000] }),
      "7203 line 35 (d)": [10_000, 2_000],
      "7203 line 35 (e)": [0, 8_000],
      "7203 line 47 (d)": [10_000, 2_000],
      "7203 line 47 (e)": [0, 8_000],
    },
  },
  "case nondeductible expenses above stock basis, deducted": {
    why: EXPENSES_FIRST,
    lines: { "1366(d) line 35": [10_000, 2_000] },
  },
  "case land given to charity: Rev. Rul. 2008-16": {
    why: PROPERTY_GIFT,
    lines: {
      "7203 line 38 (c)": [16_000, 9_302],
      "7203 line 38 (e)": [9_000, 15_698],
      "7203 line 42 (a)": [100_000, 190_000],
      "7203 line 42 (c)": [64_000, 70_698],
      "7203 line 42 (e)": [36_000, 119_302],
      "7203 line 47 (a)": [125_000, 215_000],
      "7203 line 47 (e)": [45_000, 135_000],
    },
  },
  "case land given to charity: Rev. Rul. 2008-16, deducted": {
    why: PROPERTY_GIFT,
    lines: { "1366(d) line 38": [16_000, 9_302], "1366(d) line 42": [154_000, 70_698] },
  },
  "case a partner's land given to charity": {
    why: PROPERTY_GIFT,
    lines: {
      "worksheet line 15a D": [6_667, 2_500],
      "worksheet line 15a E": [3_333, 7_500],
      "worksheet line 15j A": [5_000, 30_000],
      "worksheet line 15j D": [3_333, 7_500],
      "worksheet line 15j E": [1_667, 22_500],
    },
  },
  "case a partner's land given to charity, deducted": {
    why: PROPERTY_GIFT,
    lines: { "704(d) line 15a": [6_667, 2_500], "704(d) line 15j": [28_333, 7_500] },
  },
  "case credit above stock basis": {
    why: "1367-B2-OTHER-SECTIONS: a credit reduces the basis of the stock (§ 50(c)(5)), not of a loan. The engine takes line 9 less line 7, and line 9 holds the credit",
    lines: oneLoan({ "28": [0, 3_000], "29": [10_000, 7_000], "31": [9_000, 6_000] }),
  },
  "case credit in the net increase": {
    why: "1367-B2-OTHER-SECTIONS: income of $10,000 is the net increase of § 1367(b)(2)(B). The engine subtracts the $4,000 on line 8c, restores $2,000 less, and finds a gain of $500",
    lines: {
      "7203 line 12": [8_000, 6_000],
      "7203 line 14": [8_000, 6_000],
      "7203 line 25 (a)": [1, 0],
      ...oneLoan({
        ...{ "23": [8_000, 6_000], "24": [20_000, 18_000], "26": [5_000, 4_500] },
        ...{ "27": [15_000, 13_500], "29": [15_000, 13_500], "31": [15_000, 13_500] },
        ...{ "33": [5_000, 4_500], "34": [0, 500] },
      }),
    },
  },
  "case credit under the election": {
    why: "1367-B2-OTHER-SECTIONS: the election moves nondeductible expenses and depletion after the losses, not a credit. The engine moves the $4,000 of line 8c too, allows $4,000 more loss and carries the credit to next year",
    lines: {
      "7203 line 11": [6_000, 10_000],
      "7203 line 14": [10_000, 14_000],
      "7203 line 35 (c)": [6_000, 10_000],
      "7203 line 35 (e)": [4_000, 0],
      "7203 line 47 (c)": [6_000, 10_000],
      "7203 line 47 (e)": [4_000, 0],
      "1.1367-1(g)": [0, 4_000],
    },
  },
  "case credit under the election, deducted": {
    why: "1367-B2-OTHER-SECTIONS: the same $4,000",
    lines: { "1366(d) line 35": [6_000, 10_000] },
  },
  "case half of the stock sold, a loan restored": {
    why: "1367-B2-OTHER-SECTIONS: income of $10,000 is the net increase. The engine subtracts line 13, which holds the $8,327 of basis that the shares sold took with them",
    lines: {
      "7203 line 12": [10_000, 1_673],
      "7203 line 14": [18_327, 10_000],
      "7203 line 15": [1_673, 10_000],
      ...oneLoan({
        ...{ "23": [10_000, 1_673], "24": [15_000, 6_673], "27": [15_000, 6_673] },
        ...{ "29": [15_000, 6_673], "31": [15_000, 6_673] },
      }),
    },
  },
  "case four places on line 25": {
    why: "the engine multiplies line 19 by a ratio of 4 places, 0.3333. The basis of $1,000,000 is recovered in full when the loan is repaid in full (debtBasis.ts REPAYMENT_RATIO_PLACES)",
    lines: oneLoan({
      ...{ "26": [1_000_000, 999_900], "27": [0, 100], "29": [0, 100], "31": [0, 100] },
      ...{ "33": [1_000_000, 999_900], "34": [2_000_000, 2_000_100] },
    }),
  },
  "case half a cent": {
    why: HALF_CENT_WHY,
    lines: {
      "7203 line 35 (c)": [4_433, 4_434],
      "7203 line 35 (e)": [4_567, 4_566],
      "7203 line 39 (c)": [5_567, 5_566],
      "7203 line 39 (e)": [5_733, 5_734],
    },
  },
  "case half a cent, deducted": {
    why: HALF_CENT_WHY,
    lines: { "1366(d) line 35": [4_433, 4_434], "1366(d) line 39": [5_567, 5_566] },
  },
};

/* === The sweep === */

const tracker = new SweepTracker();
const leftOut: string[] = [];
const counts = {
  scenarios: 0,
  noK1: 0,
  forms: 0,
  noForm: 0,
  worksheets: 0,
  noWorksheet: 0,
  deductions: 0,
};
const forms = new Map<string, { facts: SFacts; form: Form }>();
const worksheets = new Map<string, { facts: PartnerFacts; worksheet: Worksheet }>();
const met = new Set<string>();
/* While the made cases run: what is right there does not count as a passed return. */
const made: { running: boolean; appreciation: Amounts } = { running: false, appreciation: {} };

function settleKnown(name: string, known: KnownDifference, found: Violation[]): void {
  met.add(name);
  console.log(`KNOWN DIFFERENCE ${name}: ${textOf(found)}. ${known.why}.`);
  const isListed = ({ clause, law, engine }: Violation): boolean =>
    known.lines[clause]?.[0] === law && known.lines[clause]?.[1] === engine;
  const others = found.filter((each) => !isListed(each));
  const gone = Object.keys(known.lines).filter(
    (clause) => !found.some((each) => each.clause === clause),
  );
  if (others.length > 0) tracker.recordFail(`${name}: not a known difference: ${textOf(others)}`);
  if (gone.length > 0)
    tracker.recordFail(`${name}: the difference is gone, remove it: ${gone.join(", ")}`);
}

function record(name: string, found: Violation[]): boolean {
  const known = KNOWN_DIFFERENCES[name];
  if (known !== undefined) settleKnown(name, known, found);
  else if (found.length > 0) tracker.recordFail(`${name}: ${textOf(found)}`);
  else if (made.running) console.log(`AS THE LAW SAYS ${name}`);
  else tracker.recordPass();
  return known === undefined && found.length === 0;
}

/* Which rules the checked K-1s reach. A rule with 0 is checked by theorems, made cases and tests only. */
const S_RULES: ReadonlyArray<[rule: string, reached: (facts: SFacts, form: Form) => boolean]> = [
  ["line 6: a distribution", (_facts, form) => form.partI["6"] > 0],
  ["line 6 above line 5: a gain", (_facts, form) => form.gain > 0],
  ["line 9: nondeductible expenses", (_facts, form) => form.partI["9"] > 0],
  [
    "1366-ORD-1: nondeductible expenses, and losses above stock basis",
    (_facts, form) =>
      form.partI["9"] > 0 && form.line47.a + form.line47.b > form.line47.c && !_facts.election,
  ],
  [
    "§ 1366(d)(1)(A): the stock limit binds",
    (_facts, form) => form.line47.a + form.line47.b > form.line47.c,
  ],
  ["§ 1366(d)(1)(B): losses allowed from a loan", (_facts, form) => form.line47.d > 0],
  [
    "§ 1366(d)(1)(B): the debt limit binds with a loan",
    (facts, form) => facts.loans.length > 0 && form.line47.e > 0,
  ],
  ["§ 1366(d)(2): losses carried to next year", (_facts, form) => form.line47.e > 0],
  ["§ 1366(d)(2): losses of an earlier year", (_facts, form) => form.line47.b > 0],
  [
    "26 CFR § 1.1366-2(a)(5): a limit shared by two or more lines",
    (_facts, form) => form.line47.e > 0 && form.rows.length > 1,
  ],
  ["two or more loans", (facts) => facts.loans.length > 1],
  ["line 19: a repayment", (_facts, form) => form.allLoans["19"] > 0],
  ["line 34: a gain on a repayment", (_facts, form) => form.allLoans["34"] > 0],
  ["line 23: basis restored", (_facts, form) => form.allLoans["23"] > 0],
  ["line 28: nondeductible expenses above stock basis", (_facts, form) => form.allLoans["28"] > 0],
  ["an open account that is netted", (facts) => facts.loans.some(isNetted)],
  ["an open account above $25,000", (facts) => facts.loans.some(isOldAccount)],
  ["1366-G-LINE28-1: an election", (facts) => facts.election],
  [
    "1367-B2-OTHER-SECTIONS: an amount on line 3l, 3m, 8c or 13",
    ({ amounts }) =>
      amounts.increasesOfOtherSections + amounts.creditReduction + amounts.otherDecreases > 0,
  ],
  ["1367-D1-SOLD-SHARES: part of the stock sold", (facts) => facts.sold > 0],
  ["all of the stock gone", (facts) => facts.stock !== "Held"],
];
const isNetted = ({ kind, balanceAtStart, newLoans, principalRepaid }: Loan): boolean =>
  kind === "open_account" &&
  balanceAtStart <= 25_000 &&
  (newLoans ?? 0) > 0 &&
  (principalRepaid ?? 0) > 0;
const isOldAccount = ({ kind, balanceAtStart }: Loan): boolean =>
  kind === "open_account" && balanceAtStart > 25_000;

const PARTNER_RULES: ReadonlyArray<
  [rule: string, reached: (facts: PartnerFacts, worksheet: Worksheet) => boolean]
> = [
  ["§ 733: money distributed", ({ amounts }) => amounts.money > 0],
  ["§ 733: property distributed", ({ amounts }) => amounts.propertyBasis > 0],
  [
    "§ 752: a change in the share of liabilities",
    ({ amounts }) => amounts.liabilitiesAtStart !== amounts.liabilitiesAtEnd,
  ],
  ["§ 731(a)(1): a gain", (_facts, { lines }) => lines.line11b > 0],
  ["§ 705(a)(2)(B): nondeductible expenses", ({ amounts }) => amounts.nondeductible > 0],
  ["§ 704(d)(1): a loss", ({ losses }) => losses.length > 0],
  [
    "§ 704(d)(1): the limit binds",
    (_facts, { rows }) => rows.some(({ amounts }) => amounts.carriedOut > 0),
  ],
  [
    "§ 704(d)(2): a loss of an earlier year",
    ({ losses }) => losses.some(({ carriedIn }) => carriedIn > 0),
  ],
  [
    "§ 704(d)(3)(A): a gift or a foreign tax",
    ({ losses }) => losses.some(({ line }) => GIFT_AND_TAX_LINES.has(line)),
  ],
];
const reached = new Map<string, number>([...S_RULES, ...PARTNER_RULES].map(([rule]) => [rule, 0]));
const reach = (rule: string): void => void reached.set(rule, (reached.get(rule) ?? 0) + 1);

const answersOf = (scenario: Scenario, entity: Entity): [K1, Holding, Answers] => [
  factValue(scenario, entity.key) as K1,
  (factValue(scenario, entity.holdingKey) ?? {}) as Holding,
  (factValue(scenario, `stock_basis.${entity.key}`) ?? {}) as Answers,
];

/* A gift of property needs the corporation's basis in it, which no fact of the engine holds. */
const hasPropertyGift = (k1: K1, box: string): boolean =>
  k1.boxes.some((each) => each.box === box && /^[C-F]$/.test(each.code ?? "")) && !made.running;

/* Depletion moves a partner's basis (§ 705(a)(1)(C) and (3)), and the engine asks a partner for no amount. */
const hasDepletion = (k1: K1): boolean =>
  k1.boxes.some(
    ({ box: where, code }) => `${where}${code ?? ""}` === "20T" || where + code === "17C",
  );

const LEFT_OUT_GIFT = "a gift of property: the engine has no fact for its basis";

function sweepDeductions(
  name: string,
  entity: Entity,
  facts: SFacts | PartnerFacts,
  column: 0 | 1,
): void {
  const amounts = deductedByEngine(entity, facts.losses, column);
  if (typeof amounts === "string") {
    leftOut.push(`${name}, what is deducted: engine gap: ${amounts.slice(0, 160)}`);
    return;
  }
  const deducted = seqOf(amounts.map(big));
  const found =
    column === 0
      ? checks.Check__IRC__1366__Deductions(sToDafny(facts as SFacts), deducted)
      : checks.Check__IRC__704d__Deductions(partnerToDafny(facts as PartnerFacts), deducted);
  if (!made.running) counts.deductions += 1;
  record(`${name}, deducted`, violationsOf(found));
}

function sweepForm(scenario: Scenario, copy: Copy, evaluated: EvaluatedForm): void {
  const { entity } = copy;
  const name = made.running ? scenario.name : `${scenario.name} (${entity.name})`;
  const [k1, holding, answers] = answersOf(scenario, entity);
  if (copy.period === "to_disposal") {
    leftOut.push(`${name}, the shares sold: no module checks their days of each item (§ 1377(a))`);
    return;
  }
  if (hasPropertyGift(k1, "12")) {
    leftOut.push(`${name}: ${LEFT_OUT_GIFT}`);
    return;
  }
  const first = figureDisposalBasis(entity);
  const sold = first.kind === "figured" ? first.figures.stock.line15 : 0;
  const facts = sFactsOf(k1, holding, answers, sold, made.appreciation);
  const outcome = figureBasis(entity);
  const gap = engineGap(evaluated);
  if (outcome.kind !== "figured" || gap !== undefined) {
    const reason = outcome.kind === "waiting" ? "waits for an answer" : (gap ?? "unsupported");
    leftOut.push(`${name}: engine gap: ${reason.slice(0, 160)}`);
    return;
  }
  const form = readForm(fieldsOf(evaluated), facts, {
    gain: outcome.figures.distributionOverBasis,
    carriedOut: outcome.figures.nondeductibleCarryover,
  });
  if (form.blank.length > 0) tracker.recordFail(`${name}: blank: ${form.blank.join(", ")}`);
  if (!checks.ValidFacts(sToDafny(facts))) {
    tracker.recordFail(`${name}: the facts are not valid (ValidFacts)`);
    return;
  }
  if (!made.running) {
    counts.forms += 1;
    for (const [rule, isReached] of S_RULES) if (isReached(facts, form)) reach(rule);
  }
  const right = record(name, [...checkForm(facts, form), ...checkLine3(facts, form)]);
  if (right) forms.set(name, { facts, form });
  sweepDeductions(name, entity, facts, 0);
}

/* An S corporation K-1 with no Form 7203: nothing on it may meet the limit. */
function sweepNoForm(scenario: Scenario, entity: Entity): void {
  const name = made.running ? scenario.name : `${scenario.name} (${entity.name})`;
  const facts = sFactsOf(...answersOf(scenario, entity), 0, {});
  const repaid = facts.loans.some(({ principalRepaid = 0 }) => principalRepaid > 0);
  if (facts.losses.length > 0 || facts.amounts.distributions > 0 || repaid)
    tracker.recordFail(`${name}: a loss, a distribution or a repayment, and no Form 7203`);
  else if (facts.stock !== "Held") tracker.recordFail(`${name}: stock sold, and no Form 7203`);
  else counts.noForm += 1;
}

function sweepPartnership(scenario: Scenario, entity: Entity): void {
  const name = made.running ? scenario.name : `${scenario.name} (${entity.name})`;
  const [k1, holding] = answersOf(scenario, entity);
  if (hasPropertyGift(k1, "13")) {
    leftOut.push(`${name}: ${LEFT_OUT_GIFT}`);
    return;
  }
  if (hasDepletion(k1)) {
    leftOut.push(`${name}: depletion: the engine has no fact for a partner's amount`);
    return;
  }
  const outcome = figurePartnerBasis(entity);
  if (outcome.kind === "waiting") {
    const { amounts, losses } = partnerFactsOf(k1, holding, 0, {});
    const decrease = amounts.liabilitiesAtEnd < amounts.liabilitiesAtStart;
    if (losses.length > 0 || amounts.money > 0 || decrease)
      tracker.recordFail(`${name}: a loss or a distribution, and no basis to limit it`);
    else counts.noWorksheet += 1;
    return;
  }
  if (outcome.kind === "unsupported") {
    leftOut.push(`${name}: engine gap: ${outcome.reason.slice(0, 160)}`);
    return;
  }
  const worksheet = worksheetOf(outcome.figures);
  const facts = partnerFactsOf(k1, holding, outcome.figures.lines.line8c, made.appreciation);
  if (!checks.ValidPartnerFacts(partnerToDafny(facts))) {
    tracker.recordFail(`${name}: the facts are not valid (ValidPartnerFacts)`);
    return;
  }
  if (!made.running) {
    counts.worksheets += 1;
    for (const [rule, isReached] of PARTNER_RULES) if (isReached(facts, worksheet)) reach(rule);
  }
  if (record(name, checkWorksheet(facts, worksheet))) worksheets.set(name, { facts, worksheet });
  sweepDeductions(name, entity, facts, 1);
}

async function sweepScenario(scenario: Scenario): Promise<void> {
  const { entities } = passThroughEntitiesOnReturn(scenario.facts, isJoint(scenario));
  const checked = entities.filter(({ form }) => form !== "1041");
  if (checked.length === 0) {
    counts.noK1 += 1;
    return;
  }
  const formIds = [...new Set([...scenario.forms.map(({ formId }) => formId), FORM])];
  const result = (await evaluateScenarioForms(scenario, formIds)) as Evaluated;
  const filed = formsOf(result);
  for (const { copy, form } of filed) sweepForm(scenario, copy, form);
  for (const entity of checked) {
    if (entity.form !== "1120-S") sweepPartnership(scenario, entity);
    else if (!filed.some(({ copy }) => copy.entity.key === entity.key))
      sweepNoForm(scenario, entity);
  }
}

/* === Made cases, through the engine === */

interface MadeCase {
  name: string;
  boxes: K1["boxes"];
  k1?: Record<string, unknown>;
  holding: Holding;
  answers?: Answers;
  appreciation?: Amounts;
}

/* $10,000 of basis: 9,000 of 20,300 is $4,433.4975. The engine rounds to cents first (money.ts roundDollars). */
const HALF_CENT = { basis: 10_000, ordinary: 9_000, section1231: 11_300 };

const note = (balanceAtStart: number, debtBasisAtStart: number, principalRepaid = 0): Loan => ({
  kind: "formal_note",
  balanceAtStart,
  debtBasisAtStart,
  principalRepaid,
});
const box = (where: string, amount: number, code?: string): K1["boxes"][number] => ({
  box: where,
  code,
  amount,
});

const S_CASES: MadeCase[] = [
  {
    name: "two notes, the one with basis repaid",
    boxes: [box("16", 100_000, "E")],
    holding: { stockBasisAtStart: 0 },
    answers: { loans: [note(100_000, 0), note(100_000, 100_000, 100_000)] },
  },
  {
    name: "two notes, the one without basis repaid",
    boxes: [box("16", 100_000, "E")],
    holding: { stockBasisAtStart: 0 },
    answers: { loans: [note(100_000, 0, 100_000), note(100_000, 100_000)] },
  },
  {
    name: "restored: 26 CFR 1.1367-2(e) example 2",
    boxes: [box("1", 4_500), box("16", 4_000, "E")],
    holding: { stockBasisAtStart: 0 },
    answers: { loans: [note(1_000, 0), note(5_000, 200), note(4_000, 800, 4_000)] },
  },
  {
    name: "open account: 26 CFR 1.1367-2(e) example 7",
    boxes: [box("16", 4_000, "E")],
    holding: { stockBasisAtStart: 0 },
    answers: {
      loans: [
        {
          ...{ kind: "open_account", balanceAtStart: 16_000, debtBasisAtStart: 8_000 },
          ...{ newLoans: 1_000, principalRepaid: 4_000 },
        },
      ],
    },
  },
  {
    name: "distribution above basis",
    boxes: [box("1", 2_000), box("16", 9_000, "D")],
    holding: { stockBasisAtStart: 5_000 },
  },
  {
    name: "election, losses first",
    boxes: [box("1", -1_000), box("16", 800, "C")],
    holding: { stockBasisAtStart: 300 },
    answers: {
      ...{ section1367Election: true, carriedNondeductibleExpenses: 50 },
      loans: [note(1_000, 1_000)],
    },
  },
  {
    name: "all of the stock sold",
    boxes: [box("1", -9_000)],
    holding: { stockBasisAtStart: 4_000, disposedOfEntirely: true, disposedToSpouse: false },
  },
  {
    name: "all of the stock to a spouse",
    boxes: [box("1", -9_000)],
    holding: { stockBasisAtStart: 4_000, disposedOfEntirely: true, disposedToSpouse: true },
  },
  {
    name: "half of the stock sold, a loss",
    boxes: [box("1", -12_000)],
    k1: { sharesAtStart: 200, sharesAtEnd: 100 },
    holding: {
      stockBasisAtStart: 10_000,
      partialDisposal: { date: "2025-07-01", basisAtStart: 10_000, distributions: 0 },
    },
  },
  {
    name: "half of the stock sold, a loan restored",
    boxes: [box("1", 10_000)],
    k1: { sharesAtStart: 200, sharesAtEnd: 100 },
    holding: {
      stockBasisAtStart: 10_000,
      partialDisposal: { date: "2025-07-01", basisAtStart: 5_000, distributions: 0 },
    },
    answers: { loans: [note(20_000, 5_000)] },
  },
  {
    name: "nondeductible expenses above stock basis",
    boxes: [box("1", -10_000), box("16", 8_000, "C")],
    holding: { stockBasisAtStart: 0 },
    answers: { loans: [note(10_000, 10_000)] },
  },
  {
    // Rev. Rul. 2008-16, in thousands: basis 50, income 30, a loss of 25, land worth 190 with a basis of 100.
    name: "land given to charity: Rev. Rul. 2008-16",
    boxes: [box("1", 30_000), box("8a", -25_000), box("12", 190_000, "C")],
    holding: { stockBasisAtStart: 50_000 },
    appreciation: { "42": 90_000 },
  },
  {
    name: "credit above stock basis",
    boxes: [box("1", -1_000), box("13", 3_000, "J")],
    holding: { stockBasisAtStart: 0 },
    answers: { adjustments: { businessCreditReduction: 3_000 }, loans: [note(10_000, 10_000)] },
  },
  {
    name: "credit in the net increase",
    boxes: [box("1", 10_000), box("13", 4_000, "J"), box("16", 5_000, "E")],
    holding: { stockBasisAtStart: 0 },
    answers: {
      adjustments: { businessCreditReduction: 4_000 },
      loans: [note(20_000, 12_000, 5_000)],
    },
  },
  {
    name: "credit under the election",
    boxes: [box("1", -10_000), box("13", 4_000, "J")],
    holding: { stockBasisAtStart: 10_000 },
    answers: { section1367Election: true, adjustments: { businessCreditReduction: 4_000 } },
  },
  {
    name: "four places on line 25",
    boxes: [box("16", 3_000_000, "E")],
    holding: { stockBasisAtStart: 0 },
    answers: { loans: [note(3_000_000, 1_000_000, 3_000_000)] },
  },
  {
    name: "half a cent",
    boxes: [box("1", -HALF_CENT.ordinary), box("9", -HALF_CENT.section1231)],
    holding: { stockBasisAtStart: HALF_CENT.basis },
  },
];

const PARTNER_CASES: MadeCase[] = [
  {
    name: "a partner's cash gift",
    boxes: [box("1", -10_000), box("13", 5_000, "A")],
    holding: { partnershipBasisAtStart: 10_000 },
  },
  {
    name: "a partner's foreign tax and carried loss",
    boxes: [box("1", 6_000), box("21", 2_000), box("18", 1_000, "C")],
    holding: {
      partnershipBasisAtStart: 0,
      carriedLosses: { basis: { ordinaryBusinessLoss: 8_000 } },
    },
  },
  {
    name: "a partner's share of debt falls below basis",
    boxes: [box("1", 1_000), box("19", 4_000, "A")],
    k1: { liabilitiesAtStart: { recourse: 9_000 }, liabilitiesAtEnd: { recourse: 2_000 } },
    holding: { partnershipBasisAtStart: 9_500 },
  },
  {
    name: "a partner's land given to charity",
    boxes: [box("1", -10_000), box("13", 30_000, "C")],
    holding: { partnershipBasisAtStart: 10_000 },
    appreciation: { "15j": 25_000 },
  },
];

/* The K-1 of the case takes the place of every K-1 fact of a scenario. */
function madeScenario(each: MadeCase, form: "1120-S" | "1065", scenarios: Scenario[]): Scenario {
  const from = scenarios.find(({ name }) => name === "elaida");
  if (from === undefined) throw new Error("No scenario elaida");
  const kind = form === "1120-S" ? "s_corporation" : "partnership";
  const owner = { owner: "taxpayer", materiallyParticipated: true, allInvestmentAtRisk: true };
  const head = { form, entityName: "Made Case", entityEin: "00-0009999", finalK1: false };
  const shares = form === "1120-S" ? { sharesAtStart: 100, sharesAtEnd: 100 } : {};
  const sold = each.holding.disposedOfEntirely === true ? { sharesAtEnd: 0, finalK1: true } : {};
  const added: Record<string, unknown> = {
    [`k1.${kind}.made-case`]: { ...head, ...shares, ...sold, ...each.k1, boxes: each.boxes },
    "k1.holding.made-case": { ...owner, ...each.holding },
    [`stock_basis.k1.${kind}.made-case`]: each.answers ?? {},
  };
  const kept = from.facts.filter(({ key }) => !/^(k1|stock_basis)\./.test(key));
  const facts = Object.entries(added).map(([key, value]) => ({
    ...from.facts[0],
    ...{ id: key, category: "k1", key, value },
  }));
  return { ...from, name: `case ${each.name}`, facts: [...kept, ...facts] };
}

async function runMadeCases(scenarios: Scenario[]): Promise<void> {
  made.running = true;
  const before = leftOut.length;
  const cases = [
    ...S_CASES.map((each) => ({ each, scenario: madeScenario(each, "1120-S", scenarios) })),
    ...PARTNER_CASES.map((each) => ({ each, scenario: madeScenario(each, "1065", scenarios) })),
  ];
  for (const { each, scenario } of cases) {
    made.appreciation = each.appreciation ?? {};
    await sweepScenario(scenario);
  }
  for (const each of leftOut.slice(before)) console.log(`NOT CHECKED ${each}`);
  for (const name of Object.keys(KNOWN_DIFFERENCES))
    if (!met.has(name)) tracker.recordFail(`${name}: a known difference that no check reached`);
}

/* === Negative tests === */

function expectClause(name: string, found: Violation[], clause: string): void {
  tracker.recordNeg(
    found.some((each) => each.clause === clause),
    `${name}: no violation from ${clause}`,
  );
}

const plus = (amounts: Amounts, key: string, change: number): Amounts => ({
  ...amounts,
  [key]: amounts[key] + change,
});

/* Each amount of one part of a form, by the clause that must reject it. */
interface Slot {
  clause: string;
  wrong: (change: number) => Form;
}

function slotsOf(form: Form): Slot[] {
  const at = <T>(list: T[], index: number, value: T): T[] =>
    list.map((each, position) => (position === index ? value : each));
  return [
    ...Object.keys(form.partI).map((line) => ({
      clause: `7203 line ${line}`,
      wrong: (change: number) => ({ ...form, partI: plus(form.partI, line, change) }),
    })),
    ...form.loans.flatMap((loan, index) =>
      Object.keys(loan).map((line) => ({
        clause: `7203 line ${line} (${LOAN_COLUMNS[index]})`,
        wrong: (change: number) => ({
          ...form,
          loans: at(form.loans, index, plus(loan, line, change)),
        }),
      })),
    ),
    ...Object.keys(form.allLoans).map((line) => ({
      clause: `7203 line ${line} (d)`,
      wrong: (change: number) => ({ ...form, allLoans: plus(form.allLoans, line, change) }),
    })),
    ...form.rows.flatMap(({ line, amounts }, index) =>
      ROW_COLUMNS.map((column) => ({
        clause: `7203 line ${line} (${column})`,
        wrong: (change: number) => ({
          ...form,
          rows: at(form.rows, index, { line, amounts: plus(amounts, column, change) }),
        }),
      })),
    ),
    ...ROW_COLUMNS.map((column) => ({
      clause: `7203 line 47 (${column})`,
      wrong: (change: number) => ({ ...form, line47: plus(form.line47, column, change) }),
    })),
    {
      clause: "1368(b)(2)",
      wrong: (change) => ({ ...form, gain: form.gain + change }),
    },
    {
      clause: "1.1367-1(g)",
      wrong: (change) => ({ ...form, carriedOut: form.carriedOut + change }),
    },
  ];
}

function changeForms(): void {
  for (const name of ["coiren (Shadar Bindery, Inc.)", "case election, losses first"]) {
    const sample = forms.get(name);
    if (sample === undefined) {
      tracker.recordNeg(false, `${name} did not pass, so it is no sample`);
      continue;
    }
    const { facts, form } = sample;
    for (const { clause, wrong } of slotsOf(form))
      for (const change of [1_000, 1])
        expectClause(`${name} + ${change}`, checkForm(facts, wrong(change)), clause);
    const ratios = ["0.9000", ...form.ratios.slice(1)];
    expectClause(`${name}, ratio`, checkForm(facts, { ...form, ratios }), "7203 line 25 (a)");
    const fewer = { ...form, loans: form.loans.slice(1), ratios: form.ratios.slice(1) };
    expectClause(`${name}, a loan left out`, checkForm(facts, fewer), "7203 Part II");
    const noRow = { ...form, rows: form.rows.slice(1) };
    expectClause(`${name}, a loss left out`, checkForm(facts, noRow), "7203 Part III");
    const line3 = plus(form.line3, "3a", 1);
    expectClause(`${name}, line 3a`, checkLine3(facts, { ...form, line3 }), "7203 line 3a");
  }
}

function changeFormFacts(): void {
  const sample = forms.get("coiren (Shadar Bindery, Inc.)");
  if (sample === undefined) return;
  const { facts, form } = sample;
  const { loans, losses } = facts;
  const changed: Array<[clause: string, change: Partial<SFacts>]> = [
    ["7203 line 1", { amounts: plus(facts.amounts, "stockBasisAtStart", -10_000) }],
    ["7203 line 9", { amounts: plus(facts.amounts, "nondeductible", 1_000) }],
    ["7203 line 21 (b)", { loans: [loans[0], { ...loans[1], debtBasisAtStart: 0 }, loans[2]] }],
    ["7203 line 26 (a)", { loans: [{ ...loans[0], principalRepaid: 0 }, ...loans.slice(1)] }],
    ["7203 line 35 (b)", { losses: losses.map((loss) => ({ ...loss, carriedIn: 0 })) }],
    ["7203 line 47 (e)", { stock: "Gone" }],
  ];
  for (const [clause, change] of changed)
    expectClause(`coiren, facts changed`, checkForm({ ...facts, ...change }, form), clause);
  // One total for all loans is not one column for each: the finding that this module had one column.
  const joined = { ...note(33_000, 27_000, 6_000), newLoans: 2_000 };
  expectClause("one column", checkForm({ ...facts, loans: [joined] }, form), "7203 Part II");
}

function changeWorksheets(): void {
  for (const name of ["ituralde (Kandor Ridge Cattle LLC)", "case a partner's cash gift"]) {
    const sample = worksheets.get(name);
    if (sample === undefined) {
      tracker.recordNeg(false, `${name} did not pass, so it is no sample`);
      continue;
    }
    const { facts, worksheet } = sample;
    for (const change of [1_000, 1]) {
      for (const line of WORKSHEET) {
        const wrong = { ...worksheet, lines: plus(worksheet.lines, line, change) };
        const clause = `worksheet line ${line.slice("line".length)}`;
        expectClause(`${name} + ${change}`, checkWorksheet(facts, wrong), clause);
      }
      WORKSHEET_ROW.forEach((column, index) => {
        const [first, ...others] = worksheet.rows;
        const row = { ...first, amounts: plus(first.amounts, column, change) };
        const clause = `worksheet line ${first.line} ${["A", "B", "D", "E"][index]}`;
        const wrong = { ...worksheet, rows: [row, ...others] };
        expectClause(`${name} + ${change}`, checkWorksheet(facts, wrong), clause);
      });
    }
  }
  const gift = worksheets.get("case a partner's cash gift");
  if (gift === undefined) return;
  /* § 704(d)(3)(A): the loss in full, as if the gift took no basis. */
  const [loss, given] = gift.worksheet.rows;
  const alone = { ...loss, amounts: { ...loss.amounts, allowed: 10_000, carriedOut: 0 } };
  const wrong = { ...gift.worksheet, rows: [alone, given] };
  expectClause(
    "the gift takes no basis",
    checkWorksheet(gift.facts, wrong),
    "worksheet line 15a D",
  );
  const more = { ...gift.facts, amounts: plus(gift.facts.amounts, "basisAtStart", 500) };
  expectClause("partner's facts", checkWorksheet(more, gift.worksheet), "worksheet line 7");
}

async function main(): Promise<void> {
  const scenarios = (await loadScenarios()).filter(({ taxYear }) => taxYear === TAX_YEAR);
  counts.scenarios = scenarios.length;
  for (const scenario of scenarios) {
    if (scenario.skip) leftOut.push(`${scenario.name}: the scenario is marked skip`);
    else await sweepScenario(scenario);
  }
  console.log(`2025 scenarios: ${counts.scenarios}`);
  console.log(`With no K-1 of an S corporation or a partnership: ${counts.noK1}`);
  console.log(`Forms 7203, every line checked: ${counts.forms}`);
  console.log(`S corporation K-1s that rightly file no Form 7203: ${counts.noForm}`);
  console.log(`Partner's Basis Worksheets, every line checked: ${counts.worksheets}`);
  console.log(`Partnership K-1s with nothing to limit and no basis stated: ${counts.noWorksheet}`);
  console.log(`K-1s with the deducted amounts checked: ${counts.deductions}`);
  console.log("Checked K-1s that reach each rule:");
  for (const [rule, count] of reached) console.log(`  ${String(count).padStart(4)}  ${rule}`);
  console.log(`Left out (${leftOut.length}):`);
  for (const each of leftOut) console.log(`  - ${each}`);
  await runMadeCases(scenarios);
  changeForms();
  changeFormFacts();
  changeWorksheets();
  console.log(`Known differences, not counted as passed: ${met.size}`);
  tracker.finish("IRC-1366-704d");
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
