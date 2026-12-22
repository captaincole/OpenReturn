/*
 * Runs the §§ 1366, 1367 and 704(d) module on every 2025 scenario with a Schedule K-1 from an S
 * corporation or a partnership.
 *
 * What is checked:
 *   - S corporation: every amount line of each Form 7203, lines 3a to 3m and line 25 included, each loan
 *     column (also one that no loan explains), each line of Part III, the gain on a distribution and the
 *     nondeductible expenses carried, which the form has no line for, and the first of two forms when
 *     part of the stock is sold.
 *   - S corporation with no Form 7203: the K-1 has nothing that the basis limits.
 *   - Partnership: the Partner's Basis Worksheet, lines 1 to 18. No form prints it, so the lines come
 *     from the engine's own computation, figurePartnerBasis in passThrough/partnerBasis.ts.
 *   - Both: what the basis stage (basisLimit in passThrough/limits.ts) sends to the other limits and
 *     carries to next year, item by item: short-term apart from long-term, this year apart from earlier.
 *
 * Every fact comes from the scenario's facts: the K-1 boxes (`k1.s_corporation.*`, `k1.partnership.*`),
 * the owner's answers (`k1.holding.*`), the Form 7203 answers (`stock_basis.*`) and the property that a
 * partnership distributed (`k1.property_distribution.*`). This script has its own table of boxes.
 *
 * Checked with worksheets that this script writes: the order of a partnership's money and property.
 *
 * NOT checked: the header of Form 7203 (name, items A to E, the boxes for the kind of loan); more than
 * three loans; the character and the return line of a gain, which the engine reports as a gap; worksheet
 * lines 3c, 8d and 9c, which the engine does not figure as lines; and lines 3d, 4n, 5, 8b, 9b, 13, 15n,
 * 15q, 15r and 17, for which the engine has no amount; and the day of income, of a contribution or of a new
 * share of debt, which no fact gives (the basis before a distribution is that of the year end).
 *
 * What the engine cannot say: the entity's basis in property that it gave to charity, and a partner's
 * depletion and credit reduction. A scenario with one of these is left out. None has one.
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
import scenariosMod from "../../../../engine/tests/scenarios/index.js";
import { evaluateScenarioForms } from "../../scripts/savedReturns.js";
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
  partialDisposal?: { date: string; basisAtStart: number; distributions: number };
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

/*
 * The holding's losses of earlier years: the line of Form 7203 and of the worksheet, each with the K-1 box
 * that such a loss comes from.
 */
type CarriedFrom = [line: string, box: string];
const CARRIED: Record<string, [form7203: CarriedFrom, worksheet: CarriedFrom]> = {
  ordinaryBusinessLoss: [
    ["35", "1"],
    ["15a", "1"],
  ],
  netRentalRealEstateLoss: [
    ["36", "2"],
    ["15b", "2"],
  ],
  otherNetRentalLoss: [
    ["37", "3"],
    ["15c", "3"],
  ],
  netShortTermCapitalLoss: [
    ["38", "7"],
    ["15e", "8"],
  ],
  netLongTermCapitalLoss: [
    ["38", "8a"],
    ["15f", "9a"],
  ],
  netSection1231Loss: [
    ["39", "9"],
    ["15g", "10"],
  ],
  otherLoss: [
    ["40", "10ZZ"],
    ["15h", "11ZZ"],
  ],
  section179Deduction: [
    ["41", "11"],
    ["15i", "12"],
  ],
  cashCharitableContributions: [
    ["42", "12A"],
    ["15j", "13A"],
  ],
  otherCharitableContributions: [
    ["42", "12"],
    ["15j", "13"],
  ],
  investmentInterestExpense: [
    ["43", "12H"],
    ["15k", "13H"],
  ],
  section59eExpenditures: [
    ["44", "12J"],
    ["15m", "13J"],
  ],
  otherDeductions: [
    ["45", "12ZZ"],
    ["15p", "13ZZ"],
  ],
  foreignTaxes: [
    ["46", "16F"],
    ["15d", "21"],
  ],
};

/* One loss or deduction: an amount of this year, or one carried from an earlier year ("*" after its box). */
interface LossFact {
  line: string;
  key: string;
  thisYear: number;
  carriedIn: number;
  appreciation: number;
}

/* The amounts of one K-1: income by line, each loss, and the named amounts. */
interface Read {
  income: Amounts;
  losses: LossFact[];
  named: Amounts;
}

const add = (to: Amounts, key: string, amount: number): void => {
  to[key] = (to[key] ?? 0) + amount;
};
const total = (amounts: Iterable<number>): number =>
  [...amounts].reduce((sum, amount) => sum + amount, 0);

/*
 * Amounts that the law needs and no fact of the engine holds. A made case states them for the module only:
 * the part of a gift of property above the entity's basis, by box, and a partner's depletion and credit.
 */
interface Unstated {
  appreciation?: Amounts;
  oilGasDepletion?: number;
  creditReduction?: number;
}

function readK1(k1: K1, holding: Holding, column: 0 | 1, unstated: Unstated): Read {
  const table = column === 0 ? S_BOXES : PARTNER_BOXES;
  const income: Amounts = {};
  const byKey = new Map<string, LossFact>();
  const named: Amounts = {};
  const lose = (line: string, key: string, thisYear: number, carriedIn: number): void => {
    const row = byKey.get(key) ?? { line, key, thisYear: 0, carriedIn: 0, appreciation: 0 };
    const appreciation = carriedIn > 0 ? 0 : (unstated.appreciation?.[key] ?? 0);
    const amounts = {
      thisYear: row.thisYear + thisYear,
      carriedIn: row.carriedIn + carriedIn,
      appreciation,
    };
    byKey.set(key, { ...row, ...amounts });
  };
  for (const { box, code = "", amount = 0 } of k1.boxes) {
    const use = table[`${box}${code}`] ?? table[box];
    if (use === undefined || amount === 0) continue;
    if (use.amount !== undefined) add(named, use.amount, amount);
    if (use.income !== undefined && amount > 0) add(income, use.income, amount);
    if (use.loss !== undefined && (DEDUCTION_LINES.has(use.loss) || amount < 0))
      lose(use.loss, `${box}${code}`, Math.abs(amount), 0);
  }
  for (const [name, places] of Object.entries(CARRIED)) {
    const amount = holding.carriedLosses?.basis?.[name] ?? 0;
    const [line, box] = places[column];
    if (amount !== 0) lose(line, `${box}*`, 0, amount);
  }
  /* The order of the form; items of one line keep the order of the K-1, those of earlier years last. */
  const losses = [...byKey.values()].sort((first, second) =>
    first.line.localeCompare(second.line, "en"),
  );
  return { income, losses, named };
}

const dafnyString = (text: string): unknown => dafny._dafny.Seq.UnicodeFromString(text);

const lossesToDafny = (losses: LossFact[]): unknown =>
  seqOf(
    losses.map(({ line, thisYear, carriedIn, appreciation }) =>
      basis.LossLine.create_LossLine(
        dafnyString(line),
        big(thisYear),
        big(carriedIn),
        big(appreciation),
        GIFT_AND_TAX_LINES.has(line),
      ),
    ),
  );

interface Increase {
  line: string;
  item: number;
  other: number;
}

const increasesToDafny = (increases: Increase[]): unknown =>
  seqOf(
    increases.map(({ line, item, other }) =>
      basis.IncreaseLine.create_IncreaseLine(dafnyString(line), big(item), big(other)),
    ),
  );

/* === An S corporation === */

type StockAtYearEnd = "Held" | "GivenToSpouse" | "Gone";

interface Sale {
  basisAtStart: number;
  distributions: number;
  sharesAtStart: number;
  sharesAtEnd: number;
  dayOfSale: number;
}

interface SFacts {
  amounts: Amounts;
  increases: Increase[];
  election: boolean;
  carriedNondeductible: number;
  loans: Loan[];
  losses: LossFact[];
  sale?: Sale;
  stock: StockAtYearEnd;
}

const DAY = 24 * 60 * 60 * 1000;
const DAYS_IN_2025 = 365;

/* A sale of part of the stock, for the form of the shares sold. */
function saleOf(k1: K1, { partialDisposal }: Holding): Sale | undefined {
  const { sharesAtStart = 0, sharesAtEnd = 0 } = k1;
  if (partialDisposal === undefined || sharesAtEnd === 0 || sharesAtEnd >= sharesAtStart)
    return undefined;
  const { date, basisAtStart, distributions } = partialDisposal;
  const dayOfSale = (Date.parse(date) - Date.UTC(TAX_YEAR, 0, 1)) / DAY + 1;
  return { basisAtStart, distributions, sharesAtStart, sharesAtEnd, dayOfSale };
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

const LINES_3 = ["3a", "3b", "3c", "3d", "3e", "3f", "3g", "3h", "3i", "3j", "3k", "3l", "3m"];

function sFactsOf(k1: K1, holding: Holding, answers: Answers, unstated: Unstated): SFacts {
  const read = readK1(k1, holding, 0, unstated);
  const stated = answers.adjustments ?? {};
  const items: Amounts = { ...read.income, "3j": stated.excessDepletion ?? 0 };
  const others: Amounts = {
    "3i": stated.cfcInclusions ?? 0,
    "3l": stated.creditRecapture ?? 0,
    "3m": stated.otherIncreases ?? 0,
  };
  const election = answers.section1367Election === true;
  return {
    amounts: {
      stockBasisAtStart: holding.stockBasisAtStart ?? 0,
      contributed: holding.capitalContributions ?? 0,
      distributions: read.named.distributions ?? 0,
      nondeductible: read.named.nondeductible ?? 0,
      oilGasDepletion: stated.oilAndGasDepletion ?? 0,
      creditReduction: stated.businessCreditReduction ?? 0,
      otherDecreases: stated.otherDecreases ?? 0,
    },
    increases: LINES_3.map((line) => ({ line, item: items[line] ?? 0, other: others[line] ?? 0 })),
    election,
    carriedNondeductible: election ? (answers.carriedNondeductibleExpenses ?? 0) : 0,
    loans: loansOf(holding, answers, read.named.repaid ?? 0),
    losses: read.losses,
    sale: saleOf(k1, holding),
    stock: stockAtYearEnd(k1, holding),
  };
}

const S_AMOUNTS = [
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

const saleToDafny = (sale: Sale | undefined): unknown =>
  sale === undefined
    ? basis.Sale.create_NoSale()
    : basis.Sale.create_Sale(
        big(sale.basisAtStart),
        big(sale.distributions),
        big(sale.sharesAtStart),
        big(sale.sharesAtEnd),
        big(sale.dayOfSale),
        big(DAYS_IN_2025),
      );

const sToDafny = (facts: SFacts): unknown =>
  basis.Facts.create_Facts(
    ...numbersOf(["stockBasisAtStart", "contributed"], facts.amounts),
    increasesToDafny(facts.increases),
    ...numbersOf(S_AMOUNTS, facts.amounts),
    facts.election,
    big(facts.carriedNondeductible),
    seqOf(facts.loans.map(loanToDafny)),
    lossesToDafny(facts.losses),
    saleToDafny(facts.sale),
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
  /* Every stated loan, and any other column that holds an amount. */
  const columns = LOAN_COLUMNS.filter(
    (column, index) =>
      index < facts.loans.length ||
      Object.values(read(PART_II, `_col_${column}`)).some((amount) => amount !== 0),
  );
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

const line3ToDafny = ({ line3 }: Form): unknown => seqOf(numbersOf(LINES_3, line3));
const partIToDafny = ({ partI }: Form): unknown =>
  basis.PartI.create_PartI(
    ...numbersOf(
      PART_I.map(([line]) => line),
      partI,
    ),
  );
const rowsToDafny = ({ rows }: Form): unknown =>
  seqOf(rows.map(({ amounts }) => rowToDafny(amounts)));

const formToDafny = (form: Form): unknown =>
  basis.ReturnSnapshot.create_ReturnSnapshot(
    line3ToDafny(form),
    partIToDafny(form),
    seqOf(form.loans.map(columnToDafny)),
    columnToDafny(form.allLoans),
    seqOf(form.ratios.map(ratioToDafny)),
    rowsToDafny(form),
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

/* The property of one day, with the money of that transaction and the money paid ahead of it. */
interface Property {
  moneyBefore: number;
  money: number;
  partnershipBasis: number;
  inLiquidation: boolean;
}

interface PartnerFacts {
  amounts: Amounts;
  increases: Increase[];
  properties: Property[];
  losses: LossFact[];
}

const LINES_4 = ["4a", "4b", "4c", "4d", "4e", "4f", "4g", "4h", "4i", "4j", "4k", "4l"];

function partnerFactsOf(
  k1: K1,
  holding: Holding,
  properties: Property[],
  unstated: Unstated,
): PartnerFacts {
  const read = readK1(k1, holding, 1, unstated);
  return {
    amounts: {
      basisAtStart: holding.partnershipBasisAtStart ?? 0,
      contributed: holding.capitalContributions ?? 0,
      liabilitiesAtStart: total(Object.values(k1.liabilitiesAtStart ?? {})),
      liabilitiesAtEnd: total(Object.values(k1.liabilitiesAtEnd ?? {})),
      money: read.named.money ?? 0,
      nondeductible: read.named.nondeductible ?? 0,
      oilGasDepletion: unstated.oilGasDepletion ?? 0,
      creditReduction: unstated.creditReduction ?? 0,
    },
    increases: LINES_4.map((line) => ({ line, item: read.income[line] ?? 0, other: 0 })),
    properties,
    losses: read.losses,
  };
}

interface PropertyFact {
  k1Key: string;
  date: string;
  completeLiquidation: boolean;
  money?: number;
  moneyBefore?: number;
  properties: Array<{ partnershipBasis: number }>;
}

/* The property that one partnership distributed in the year, day by day. */
const propertiesOf = (scenario: Scenario, key: string): Property[] =>
  scenario.facts
    .filter((fact) => fact.key.startsWith("k1.property_distribution."))
    .map(({ value }) => value as PropertyFact)
    .filter(({ k1Key }) => k1Key === key)
    .sort((first, second) => first.date.localeCompare(second.date))
    .map(({ moneyBefore = 0, money = 0, properties, completeLiquidation }) => ({
      moneyBefore,
      money,
      partnershipBasis: total(properties.map((each) => each.partnershipBasis)),
      inLiquidation: completeLiquidation,
    }));

const propertyToDafny = (each: Property): unknown =>
  basis.PropertyDistribution.create_PropertyDistribution(
    big(each.moneyBefore),
    big(each.money),
    big(each.partnershipBasis),
    each.inLiquidation,
  );

const partnerToDafny = ({ amounts, increases, properties, losses }: PartnerFacts): unknown =>
  basis.PartnerFacts.create_PartnerFacts(
    ...numbersOf(
      ["basisAtStart", "contributed", "liabilitiesAtStart", "liabilitiesAtEnd"],
      amounts,
    ),
    increasesToDafny(increases),
    big(0),
    big(amounts.money),
    seqOf(properties.map(propertyToDafny)),
    ...numbersOf(["nondeductible", "oilGasDepletion", "creditReduction"], amounts),
    lossesToDafny(losses),
  );

/* The lines of the worksheet, in the order of the Dafny datatype: before and after 4a to 4l, and after 15. */
const WORKSHEET_TOP = ["line1", "line2", "line3a", "line3b", "line3e"];
const WORKSHEET_MIDDLE = [
  ...["line4o", "line7", "line8a", "line8c", "line9a", "line10", "line11a", "line11b", "line12"],
  "line14",
];
const WORKSHEET_END = ["line16", "line18"];
const WORKSHEET = [...WORKSHEET_TOP, ...WORKSHEET_MIDDLE, ...WORKSHEET_END];
const WORKSHEET_ROW = ["currentYear", "carriedIn", "allowed", "carriedOut"];

interface Worksheet {
  lines: Amounts;
  increases: Amounts;
  rows: Array<{ line: string; amounts: Amounts }>;
}

/* One row for each item, as the engine figures them. */
function worksheetOf({ lines, rows }: PartnerFigures): Worksheet {
  const figured = lines as unknown as Amounts;
  return {
    lines: Object.fromEntries(WORKSHEET.map((name) => [name, figured[name]])),
    increases: { ...lines.increases },
    rows: rows.map(({ line, current, carriedIn, allowed, carriedOut }) => ({
      line,
      amounts: { currentYear: current, carriedIn, allowed, carriedOut },
    })),
  };
}

const worksheetToDafny = ({ lines, increases, rows }: Worksheet): unknown =>
  basis.PartnerSnapshot.create_PartnerSnapshot(
    ...numbersOf(WORKSHEET_TOP, lines),
    seqOf(numbersOf(LINES_4, increases)),
    ...numbersOf(WORKSHEET_MIDDLE, lines),
    seqOf(
      rows.map(({ amounts }) =>
        basis.PartnerRow.create_PartnerRow(...numbersOf(WORKSHEET_ROW, amounts)),
      ),
    ),
    ...numbersOf(WORKSHEET_END, lines),
  );

/* === Checks === */

const checkForm = (facts: SFacts, form: Form): Violation[] =>
  violationsOf(checks.Check__IRC__1366(sToDafny(facts), formToDafny(form)));

/* The first of two forms: Part I and Part III of the shares sold. It has no Part II. */
const checkSharesSold = (facts: SFacts, form: Form): Violation[] =>
  violationsOf(
    checks.Check__IRC__1366__SharesSold(
      sToDafny(facts),
      line3ToDafny(form),
      partIToDafny(form),
      rowsToDafny(form),
    ),
  );

const checkWorksheet = (facts: PartnerFacts, worksheet: Worksheet): Violation[] =>
  violationsOf(checks.Check__IRC__704d(partnerToDafny(facts), worksheetToDafny(worksheet)));

interface Items {
  deducted: number[];
  carried: number[];
}

const checkItems = (facts: SFacts | PartnerFacts, { deducted, carried }: Items): Violation[] => {
  const amounts = [seqOf(deducted.map(big)), seqOf(carried.map(big))];
  return violationsOf(
    "loans" in facts
      ? checks.Check__IRC__1366__Items(sToDafny(facts), ...amounts)
      : checks.Check__IRC__704d__Items(partnerToDafny(facts), ...amounts),
  );
};

/*
 * What the engine's basis stage sends on, item by item: the amounts for the other limits and the return,
 * and the amounts carried to next year. A text when the stage stops the K-1.
 */
function itemsByEngine(entity: Entity, losses: LossFact[]): Items | string {
  const outcome = basisLimit([{ entity, items: entity.items }], {}).get(entity.key);
  if (outcome?.kind !== "applied")
    return outcome?.kind === "unsupported" ? outcome.reason : "the basis stage waits";
  const byKey = (items: typeof outcome.allowed): number[] => {
    const amounts: Amounts = {};
    for (const { box, code = "", fromPriorYear, amount = 0 } of items)
      add(amounts, `${box}${code}${fromPriorYear === true ? "*" : ""}`, Math.abs(amount));
    return losses.map(({ key }) => amounts[key] ?? 0);
  };
  return { deducted: byKey(outcome.allowed), carried: byKey(outcome.carried) };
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
  "ENGINE ERROR: a gift of property counts against basis at the entity's basis in it (§§ 1367(a)(2) and 704(d)(3)(B)), which the statement of the K-1 gives. The engine has no fact for it and takes the whole K-1 amount (basisComputation.ts partIIIRows, partnerBasis.ts lossRows)";
const NO_DEPLETION =
  "ENGINE ERROR: oil and gas depletion lowers a partner's basis (§ 705(a)(3), worksheet line 13). A K-1 with box 20 code T, or box 17 code C for line 6, passes with no question and no gap (partnerBasis.ts unknownEffect)";
const NO_CREDIT =
  "ENGINE ERROR: a credit that reduced the basis of the partnership's property lowers the partner's basis (§ 50(c)(5)(A)). The engine asks an S corporation shareholder for the amount, and a partner never (partnerBasis.ts)";
const SOLD_SHARES =
  "ENGINE ERROR: income of $10,000 is the net increase, and it restores the loan before it raises the basis of any share (26 CFR 1.1367-2(c)(1)). The shares sold and the shares kept each stay at $5,000. The engine subtracts the basis of the shares sold from the net increase, and leaves $3,327 of the income in that basis (basisComputation.ts figureDebt, disposal.ts)";
const FOUR_PLACES =
  "ENGINE ERROR: the form sets no places for line 25. The engine's own four, 0.3333, leave $100 of basis in a loan that is repaid in full, and overstate the gain by $100 (debtBasis.ts REPAYMENT_RATIO_PLACES)";
const CREDIT_FIRST =
  "50C-CREDIT-BEFORE-LOSSES (OPEN, for a tax professional): 26 CFR 1.1366-2(a)(4)(i) counts only the items of § 1367(a) in the limit. So the credit comes after the losses, on line 13. The engine takes it first, on line 8c, as the form does";
const LIQUIDATION =
  "ENGINE ERROR: the interest ended, so the $3,000 drawn and the $4,000 share of debt that fell away came before the land or with it (26 CFR 1.761-1(d)), and the land takes $13,000 (§ 732(b)). The engine puts money that Form 7217 line 5a does not state after the land: Form 7217 line 10 gives the land $20,000, and the worksheet shows a gain of $7,000, which the engine reports as a gap (7217/lines.ts, partnerBasis.ts)";
const HALF_CENT_WHY =
  "$10,000 x 9,000 / 20,300 is $4,433.4975. The engine rounds to $4,433.50 first and then up (money.ts roundDollars)";

const KNOWN_DIFFERENCES: Record<string, KnownDifference> = {
  "case half of the stock sold, a loan restored, shares sold": {
    why: SOLD_SHARES,
    lines: {
      "7203 line 12": [3_327, 0],
      "7203 line 14": [3_327, 0],
      "7203 line 15": [5_000, 8_327],
    },
  },
  "case half of the stock sold, a loan restored": {
    why: SOLD_SHARES,
    lines: {
      "7203 line 12": [10_000, 1_673],
      "7203 line 13": [5_000, 8_327],
      "7203 line 14": [15_000, 10_000],
      "7203 line 15": [5_000, 10_000],
      ...oneLoan({
        "23": [10_000, 1_673],
        "24": [15_000, 6_673],
        "27": [15_000, 6_673],
        "29": [15_000, 6_673],
        "31": [15_000, 6_673],
      }),
    },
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
  "case land given to charity: Rev. Rul. 2008-16, items": {
    why: PROPERTY_GIFT,
    lines: {
      "1366(d) allowed 38": [16_000, 9_302],
      "1366(d) allowed 42": [154_000, 70_698],
      "1366(d) carried 38": [9_000, 15_698],
      "1366(d) carried 42": [36_000, 119_302],
    },
  },
  "case credit above stock basis": {
    why: "1367-B2-OTHER-SECTIONS (the form's formula): a credit reduces the basis of the stock (§ 50(c)(5)), not of a loan. The engine takes line 9 less line 7, as the line 28 instructions say, and line 9 holds the credit",
    lines: {
      ...oneLoan({ "28": [0, 3_000], "29": [10_000, 7_000], "31": [9_000, 6_000] }),
    },
  },
  "case credit in the net increase": {
    why: "1367-B2-OTHER-SECTIONS (the form's formula): income of $10,000 is the net increase of § 1367(b)(2)(B). The engine subtracts the $4,000 on line 8c, as the line 23 instructions say, restores $2,000 less, and finds a gain of $500. The loan needs $8,000 of the basis on line 10, so the credit goes on line 13",
    lines: {
      "7203 line 8c": [0, 4_000],
      "7203 line 9": [0, 4_000],
      "7203 line 10": [10_000, 6_000],
      "7203 line 12": [8_000, 6_000],
      "7203 line 13": [4_000, 0],
      "7203 line 14": [12_000, 6_000],
      "7203 line 25 (a)": [1, 0],
      ...oneLoan({
        "23": [8_000, 6_000],
        "24": [20_000, 18_000],
        "26": [5_000, 4_500],
        "27": [15_000, 13_500],
        "29": [15_000, 13_500],
        "31": [15_000, 13_500],
        "33": [5_000, 4_500],
        "34": [0, 500],
      }),
    },
  },
  "case credit before the losses": {
    why: CREDIT_FIRST,
    lines: {
      "7203 line 8c": [0, 4_000],
      "7203 line 9": [0, 4_000],
      "7203 line 10": [10_000, 6_000],
      "7203 line 11": [10_000, 6_000],
      "7203 line 13": [4_000, 0],
      "7203 line 14": [14_000, 6_000],
      "7203 line 35 (c)": [10_000, 6_000],
      "7203 line 35 (e)": [0, 4_000],
      "7203 line 47 (c)": [10_000, 6_000],
      "7203 line 47 (e)": [0, 4_000],
    },
  },
  "case credit before the losses, items": {
    why: CREDIT_FIRST,
    lines: {
      "1366(d) allowed 35": [10_000, 6_000],
      "1366(d) carried 35": [0, 4_000],
    },
  },
  "case credit of the whole stock basis": {
    why: CREDIT_FIRST,
    lines: {
      "7203 line 8c": [0, 10_000],
      "7203 line 9": [0, 10_000],
      "7203 line 10": [10_000, 0],
      "7203 line 11": [6_000, 0],
      "7203 line 13": [10_000, 0],
      "7203 line 14": [16_000, 0],
      "7203 line 35 (c)": [6_000, 0],
      "7203 line 35 (e)": [0, 6_000],
      "7203 line 47 (c)": [6_000, 0],
      "7203 line 47 (e)": [0, 6_000],
    },
  },
  "case credit of the whole stock basis, items": {
    why: CREDIT_FIRST,
    lines: {
      "1366(d) allowed 35": [6_000, 0],
      "1366(d) carried 35": [0, 6_000],
    },
  },
  "case land in liquidation, with money that is not stated for it": {
    why: LIQUIDATION,
    lines: {
      "worksheet line 8c": [13_000, 20_000],
      "worksheet line 10": [20_000, 27_000],
      "worksheet line 11b": [0, 7_000],
    },
  },
  "case credit under the election": {
    why: "1367-B2-OTHER-SECTIONS (the form's formula): the election carries nondeductible expenses and depletion to next year, not a credit",
    lines: {
      "1.1367-1(g)": [0, 4_000],
    },
  },
  "case four places on line 25": {
    why: FOUR_PLACES,
    lines: {
      ...oneLoan({
        "26": [1_000_000, 999_900],
        "27": [0, 100],
        "29": [0, 100],
        "31": [0, 100],
        "33": [1_000_000, 999_900],
        "34": [2_000_000, 2_000_100],
      }),
    },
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
  "case half a cent, items": {
    why: HALF_CENT_WHY,
    lines: {
      "1366(d) allowed 35": [4_433, 4_434],
      "1366(d) allowed 39": [5_567, 5_566],
      "1366(d) carried 35": [4_567, 4_566],
      "1366(d) carried 39": [5_733, 5_734],
    },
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
  "case a partner's land given to charity, items": {
    why: PROPERTY_GIFT,
    lines: {
      "704(d) allowed 15a": [6_667, 2_500],
      "704(d) allowed 15j": [28_333, 7_500],
      "704(d) carried 15a": [3_333, 7_500],
      "704(d) carried 15j": [1_667, 22_500],
    },
  },
  "case a partner's oil depletion": {
    why: NO_DEPLETION,
    lines: {
      "worksheet lines 12 and 13": [4_000, 0],
      "worksheet line 14": [6_000, 10_000],
      "worksheet line 15a D": [6_000, 10_000],
      "worksheet line 15a E": [4_000, 0],
      "worksheet line 16": [6_000, 10_000],
    },
  },
  "case a partner's oil depletion, items": {
    why: NO_DEPLETION,
    lines: {
      "704(d) allowed 15a": [6_000, 10_000],
      "704(d) carried 15a": [4_000, 0],
    },
  },
  "case a partner's investment credit": {
    why: NO_CREDIT,
    lines: {
      "worksheet line 14": [6_000, 10_000],
      "worksheet line 15a D": [6_000, 10_000],
      "worksheet line 15a E": [4_000, 0],
      "worksheet line 16": [6_000, 10_000],
    },
  },
  "case a partner's investment credit, items": {
    why: NO_CREDIT,
    lines: {
      "704(d) allowed 15a": [6_000, 10_000],
      "704(d) carried 15a": [4_000, 0],
    },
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
  items: 0,
  sharesSold: 0,
};
const forms = new Map<string, { facts: SFacts; form: Form }>();
const sharesSold = new Map<string, { facts: SFacts; form: Form }>();
const worksheets = new Map<string, { facts: PartnerFacts; worksheet: Worksheet }>();
const passedItems = new Map<string, Items>();
const met = new Set<string>();
/* While the made cases run: what is right there does not count as a passed return. */
const made: { running: boolean; unstated: Unstated } = { running: false, unstated: {} };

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
  [
    "50C-CREDIT-BEFORE-LOSSES: a credit on line 8c, and losses above line 10",
    ({ amounts }, form) => amounts.creditReduction > 0 && form.line47.e > 0,
  ],
  ["1366-G-LINE28-1: an election", (facts) => facts.election],
  [
    "1367-B2-OTHER-SECTIONS: an amount on line 3l, 3m, 8c or 13",
    ({ amounts, increases }) =>
      total(increases.map(({ other }) => other)) +
        amounts.creditReduction +
        amounts.otherDecreases >
      0,
  ],
  ["1367-D1-SOLD-SHARES: part of the stock sold", (facts) => facts.sale !== undefined],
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
  ["§ 733: property distributed", ({ properties }) => properties.length > 0],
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

/*
 * What moves a partner's basis and has no fact in the engine: depletion (box 20 code T, box 17 code C) and
 * the credits of § 50(c) (box 15 codes E and P to U, box 20 codes D, E and AS to AV).
 */
const NO_FACT_BOXES = new Set([
  ...["20T", "17C", "15E", "15P", "15Q", "15R", "15S", "15T", "15U"],
  ...["20D", "20E", "20AS", "20AT", "20AU", "20AV"],
]);
const hasUnstated = (k1: K1): boolean =>
  k1.boxes.some(({ box, code = "" }) => NO_FACT_BOXES.has(`${box}${code}`)) && !made.running;

const LEFT_OUT_GIFT = "a gift of property: the engine has no fact for its basis";

function sweepItems(name: string, entity: Entity, facts: SFacts | PartnerFacts): void {
  const items = itemsByEngine(entity, facts.losses);
  if (typeof items === "string") {
    leftOut.push(`${name}, what leaves the basis limit: engine gap: ${items.slice(0, 160)}`);
    return;
  }
  if (!made.running) counts.items += 1;
  if (record(`${name}, items`, checkItems(facts, items))) passedItems.set(name, items);
}

/* The first of two forms: the shares sold, to the day of the sale. */
function sweepSharesSold(name: string, facts: SFacts, evaluated: EvaluatedForm): void {
  const results = { gain: 0, carriedOut: 0 };
  const form = readForm(fieldsOf(evaluated), { ...facts, loans: [] }, results);
  if (form.blank.length > 0) tracker.recordFail(`${name}: blank: ${form.blank.join(", ")}`);
  if (!made.running) counts.sharesSold += 1;
  if (record(`${name}, shares sold`, checkSharesSold(facts, form)))
    sharesSold.set(name, { facts, form });
}

function sweepForm(scenario: Scenario, copy: Copy, evaluated: EvaluatedForm): void {
  const { entity } = copy;
  const name = made.running ? scenario.name : `${scenario.name} (${entity.name})`;
  const [k1, holding, answers] = answersOf(scenario, entity);
  if (hasPropertyGift(k1, "12")) {
    leftOut.push(`${name}: ${LEFT_OUT_GIFT}`);
    return;
  }
  const facts = sFactsOf(k1, holding, answers, made.unstated);
  if (copy.period === "to_disposal") {
    sweepSharesSold(name, facts, evaluated);
    return;
  }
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
  if (record(name, checkForm(facts, form))) forms.set(name, { facts, form });
  sweepItems(name, entity, facts);
}

/* An S corporation K-1 with no Form 7203: nothing on it may meet the limit. */
function sweepNoForm(scenario: Scenario, entity: Entity): void {
  const name = made.running ? scenario.name : `${scenario.name} (${entity.name})`;
  const facts = sFactsOf(...answersOf(scenario, entity), {});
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
  if (hasUnstated(k1)) {
    leftOut.push(
      `${name}: depletion or an investment credit: the engine has no fact for the amount`,
    );
    return;
  }
  const facts = partnerFactsOf(k1, holding, propertiesOf(scenario, entity.key), made.unstated);
  const outcome = figurePartnerBasis(entity);
  if (outcome.kind === "waiting") {
    const { amounts, losses } = facts;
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
  if (!checks.ValidPartnerFacts(partnerToDafny(facts))) {
    tracker.recordFail(`${name}: the facts are not valid (ValidPartnerFacts)`);
    return;
  }
  if (!made.running) {
    counts.worksheets += 1;
    for (const [rule, isReached] of PARTNER_RULES) if (isReached(facts, worksheet)) reach(rule);
  }
  if (record(name, checkWorksheet(facts, worksheet))) worksheets.set(name, { facts, worksheet });
  sweepItems(name, entity, facts);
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
  unstated?: Unstated;
  distributions?: Array<Omit<PropertyFact, "k1Key" | "properties"> & { basis: number }>;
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
    // Problem 8b of the California S Corporation Manual: $50,000 of expenses take both bases of $10,000.
    name: "expenses above both bases",
    boxes: [
      ...[box("1", -50_000), box("4", 10_000), box("8a", -100_000), box("12", 10_000, "A")],
      ...[box("16", 50_000, "C"), box("16", 10_000, "D")],
    ],
    holding: { stockBasisAtStart: 10_000 },
    answers: { loans: [note(10_000, 10_000)] },
  },
  {
    // University of Illinois Tax School, 2016 workbook, chapter 2, example 10.
    name: "losses from a new loan",
    boxes: [box("1", -15_000), box("16", 1_500, "C")],
    holding: { stockBasisAtStart: 0, capitalContributions: 10_000 },
    answers: { loans: [{ ...note(0, 0), newLoans: 20_000 }] },
  },
  {
    // Short-term and long-term losses of two years share line 38, each with its own part.
    name: "four items on line 38",
    boxes: [box("7", -3_000), box("8a", -5_000)],
    holding: {
      stockBasisAtStart: 6_000,
      carriedLosses: { basis: { netShortTermCapitalLoss: 1_000, netLongTermCapitalLoss: 7_000 } },
    },
  },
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
    unstated: { appreciation: { "12C": 90_000 } },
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
    name: "credit before the losses",
    boxes: [box("1", -10_000), box("13", 4_000, "J")],
    holding: { stockBasisAtStart: 10_000 },
    answers: { adjustments: { businessCreditReduction: 4_000 } },
  },
  {
    name: "credit of the whole stock basis",
    boxes: [box("1", -6_000), box("13", 10_000, "J")],
    holding: { stockBasisAtStart: 10_000 },
    answers: { adjustments: { businessCreditReduction: 10_000 } },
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
    unstated: { appreciation: { "13C": 25_000 } },
  },
  {
    name: "a partner's oil depletion",
    boxes: [box("1", -10_000), box("20", 4_000, "T")],
    holding: { partnershipBasisAtStart: 10_000 },
    unstated: { oilGasDepletion: 4_000 },
  },
  {
    name: "a partner's investment credit",
    boxes: [box("1", -10_000), box("15", 4_000, "T")],
    holding: { partnershipBasisAtStart: 10_000 },
    unstated: { creditReduction: 4_000 },
  },
  {
    // The land is distributed in June. A draw counts on the last day (26 CFR 1.731-1(a)(1)(ii)).
    name: "land in June, and $7,000 drawn",
    boxes: [box("19", 7_000, "A"), box("19", 5_000, "C")],
    holding: { partnershipBasisAtStart: 10_000 },
    distributions: [{ date: "2025-06-02", completeLiquidation: false, basis: 5_000 }],
  },
  {
    name: "$7,000 paid ahead of the land",
    boxes: [box("19", 7_000, "A"), box("19", 5_000, "C")],
    holding: { partnershipBasisAtStart: 10_000 },
    distributions: [
      { date: "2025-06-02", completeLiquidation: false, moneyBefore: 7_000, basis: 5_000 },
    ],
  },
  {
    name: "$7,000 paid with the land",
    boxes: [box("19", 7_000, "A"), box("19", 5_000, "C")],
    holding: { partnershipBasisAtStart: 10_000 },
    distributions: [{ date: "2025-06-02", completeLiquidation: false, money: 7_000, basis: 5_000 }],
  },
  {
    name: "land in March, and land with $7,000 in June",
    boxes: [box("19", 7_000, "A"), box("19", 12_000, "C")],
    holding: { partnershipBasisAtStart: 10_000 },
    distributions: [
      { date: "2025-06-02", completeLiquidation: false, money: 7_000, basis: 4_000 },
      { date: "2025-03-03", completeLiquidation: false, basis: 8_000 },
    ],
  },
  {
    name: "land in liquidation, with money that is not stated for it",
    boxes: [box("19", 3_000, "A"), box("19", 5_000, "C")],
    k1: { liabilitiesAtStart: { recourse: 4_000 }, liabilitiesAtEnd: { recourse: 0 } },
    holding: { partnershipBasisAtStart: 20_000 },
    distributions: [{ date: "2025-06-02", completeLiquidation: true, basis: 5_000 }],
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
  each.distributions?.forEach(({ basis: partnershipBasis, ...stated }, index) => {
    const land = { description: "Land", kind: "other", partnershipBasis, fairMarketValue: 30_000 };
    added[`k1.property_distribution.made-case-${index}`] = {
      ...{ k1Key: `k1.${kind}.made-case`, section751bSale: false },
      ...{ ...stated, properties: [land] },
    };
  });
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
    made.unstated = each.unstated ?? {};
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
  [key]: (amounts[key] ?? 0) + change,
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
    ...LINES_3.map((line) => ({
      clause: `7203 line ${line}`,
      wrong: (change: number) => ({ ...form, line3: plus(form.line3, line, change) }),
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

/* A form with no loan: an amount in any loan column, or in column (d), is a violation. */
function changeUnusedColumns(): void {
  const sample = forms.get("elaida (White Tower Glassworks, Inc.)");
  if (sample === undefined) {
    tracker.recordNeg(false, "elaida did not pass, so it is no sample");
    return;
  }
  const { facts, form } = sample;
  const loan = { ...form.allLoans, "34": 1 };
  const extra = { ...form, loans: [loan], ratios: [""] };
  expectClause("a loan that is not stated", checkForm(facts, extra), "7203 Part II");
  for (const line of Object.keys(form.allLoans))
    expectClause(
      "column (d) with no loan",
      checkForm(facts, { ...form, allLoans: plus(form.allLoans, line, 1) }),
      `7203 line ${line} (d)`,
    );
}

/* The first of two forms: each line of Part I, lines 3a to 3m, and Part III columns (a) and (c). */
function changeSharesSold(): void {
  const sample = sharesSold.get("case half of the stock sold, a loss");
  if (sample === undefined) {
    tracker.recordNeg(false, "the case of a sale did not pass, so it is no sample");
    return;
  }
  const { facts, form } = sample;
  const inPartIOr3 = slotsOf(form).filter(
    ({ clause }) => !/\(|47/.test(clause) || /line 35 \([ac]\)/.test(clause),
  );
  for (const { clause, wrong } of inPartIOr3.filter(({ clause }) => clause.startsWith("7203")))
    expectClause("the shares sold", checkSharesSold(facts, wrong(1)), clause);
}

/* Each item that leaves the basis limit, allowed and carried. */
function changeItems(): void {
  const { facts } = forms.get("case four items on line 38") ?? {};
  const amounts = passedItems.get("case four items on line 38");
  if (facts === undefined || amounts === undefined) {
    tracker.recordNeg(false, "the case of line 38 did not pass, so it is no sample");
    return;
  }
  const change = (list: number[], index: number, by: number): number[] =>
    list.map((each, position) => (position === index ? each + by : each));
  // A dollar moved from the short-term loss to the long-term loss leaves line 38 as it is.
  const moved = { ...amounts, deducted: change(change(amounts.deducted, 0, 1), 1, -1) };
  expectClause("short and long", checkItems(facts, moved), "1366(d) allowed 38");
  facts.losses.forEach((_loss, index) => {
    const carried = { ...amounts, carried: change(amounts.carried, index, 1) };
    expectClause("carried", checkItems(facts, carried), "1366(d) carried 38");
  });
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
        const clause =
          line === "line12"
            ? "worksheet lines 12 and 13"
            : `worksheet line ${line.slice("line".length)}`;
        expectClause(`${name} + ${change}`, checkWorksheet(facts, wrong), clause);
      }
      for (const line of LINES_4) {
        const wrong = { ...worksheet, increases: plus(worksheet.increases, line, change) };
        expectClause(`${name} + ${change}`, checkWorksheet(facts, wrong), `worksheet line ${line}`);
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

const sheet = (lines: Amounts): Worksheet => ({ lines, increases: {}, rows: [] });

/* The order of a partnership's distributions, on worksheets that this script writes. */
function distributionTests(): void {
  const ofCase = (name: string): PartnerFacts | undefined => worksheets.get(name)?.facts;
  const june = worksheets.get("case land in June, and $7,000 drawn");
  const twice = worksheets.get("case land in March, and land with $7,000 in June");
  if (june === undefined || twice === undefined) {
    tracker.recordNeg(false, "a case of land did not pass, so it is no sample");
    return;
  }
  const lineOf = (worksheet: Worksheet, ...names: string[]): string =>
    names.map((name) => worksheet.lines[name]).join(" ");
  // $10,000 of basis: the land takes $5,000, and $2,000 of the later $7,000 is gain.
  tracker.recordNeg(lineOf(june.worksheet, "line8c", "line11b") === "5000 2000", "land in June");
  // The land of March takes $8,000. In June $5,000 of the money is gain, and the land takes nothing.
  tracker.recordNeg(lineOf(twice.worksheet, "line8c", "line11b") === "8000 5000", "land twice");
  const moneyFirst = {
    ...june.worksheet,
    lines: { ...june.worksheet.lines, line8c: 3_000, line10: 10_000, line11b: 0 },
  };
  for (const clause of ["worksheet line 8c", "worksheet line 11b"])
    expectClause("later money first", checkWorksheet(june.facts, moneyFirst), clause);
  for (const name of ["case $7,000 paid ahead of the land", "case $7,000 paid with the land"]) {
    const facts = ofCase(name);
    tracker.recordNeg(
      facts !== undefined && checkWorksheet(facts, moneyFirst).length === 0,
      `${name}: the land takes $3,000 and there is no gain`,
    );
  }
  // The land of a liquidation takes what the draw and the share of debt leave of $20,000.
  const ended: PartnerFacts = {
    ...june.facts,
    amounts: {
      ...june.facts.amounts,
      ...{ basisAtStart: 20_000, liabilitiesAtStart: 4_000, money: 3_000 },
    },
    properties: [{ moneyBefore: 0, money: 0, partnershipBasis: 5_000, inLiquidation: true }],
  };
  const right = sheet({
    ...{ line1: 20_000, line3b: 4_000, line7: 20_000, line8a: 3_000, line8c: 13_000 },
    ...{ line9a: 4_000, line10: 20_000 },
  });
  tracker.recordNeg(checkWorksheet(ended, right).length === 0, "a liquidation: land of $13,000");
  const gain = sheet({ ...right.lines, line8c: 20_000, line10: 27_000, line11b: 7_000 });
  expectClause("a liquidation, money last", checkWorksheet(ended, gain), "worksheet line 8c");
}

/* Facts that cannot be true, on forms that agree with them line by line. */
function invalidFactTests(): void {
  const sample = forms.get("case four items on line 38");
  const partner = worksheets.get("case a partner's cash gift");
  if (sample === undefined || partner === undefined) {
    tracker.recordNeg(false, "no sample for the facts that are not valid");
    return;
  }
  // $1,000 of basis moved from line 2, which goes below 0, to line 1.
  const moved = (amounts: Amounts, one: string, two: string): Amounts =>
    plus(plus(amounts, one, 1_000), two, -1_000);
  const facts = {
    ...sample.facts,
    amounts: moved(sample.facts.amounts, "stockBasisAtStart", "contributed"),
  };
  const form = { ...sample.form, partI: moved(sample.form.partI, "1", "2") };
  expectClause("a contribution below 0", checkForm(facts, form), "facts");
  const items = passedItems.get("case four items on line 38");
  if (items !== undefined) expectClause("items", checkItems(facts, items), "facts");
  const owner = {
    ...partner.facts,
    amounts: moved(partner.facts.amounts, "basisAtStart", "contributed"),
  };
  const worksheet = {
    ...partner.worksheet,
    lines: moved(partner.worksheet.lines, "line1", "line2"),
  };
  expectClause("a partner's contribution below 0", checkWorksheet(owner, worksheet), "facts");
  // Money stated with property that is on no K-1 line.
  const land = { moneyBefore: 0, money: 500, partnershipBasis: 0, inLiquidation: false };
  const unpaid = { ...partner.facts, properties: [land] };
  expectClause("money that was not paid", checkWorksheet(unpaid, partner.worksheet), "facts");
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
  console.log(`K-1s with each item allowed and carried checked: ${counts.items}`);
  console.log(`First forms of a sale of shares: ${counts.sharesSold}`);
  console.log("Checked K-1s that reach each rule:");
  for (const [rule, count] of reached) console.log(`  ${String(count).padStart(4)}  ${rule}`);
  console.log(`Left out (${leftOut.length}):`);
  for (const each of leftOut) console.log(`  - ${each}`);
  await runMadeCases(scenarios);
  changeForms();
  changeFormFacts();
  changeUnusedColumns();
  changeSharesSold();
  changeItems();
  changeWorksheets();
  distributionTests();
  invalidFactTests();
  console.log(`Known differences, not counted as passed: ${met.size}`);
  tracker.finish("IRC-1366-704d");
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
