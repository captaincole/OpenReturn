/*
 * The S corporation shareholder's basis limit, figured the way Form 7203 does
 * (irs-7203-inst-2025::sec::basis-limitations::b01 to ::b05). The order is the
 * form's: stock basis at the start, plus contributions and income items, less
 * distributions, less nondeductible expenses (stockBasis.ts); then the losses
 * and deductions, limited to what is left, and past stock basis to debt basis
 * (debtBasis.ts). When the basis is smaller than the losses and deductions,
 * each is allowed in proportion (Part III, ::part-iii::b01, ::b02) and the
 * rest carries to next year with its character.
 *
 * figureBasis returns every Form 7203 line, so the basis stage (limits.ts) and
 * Form 7203's rules (federal/7203/) read one computation. Amounts are whole
 * dollars, the way the form prints them.
 */

import { makeStockBasisFactKey } from "../../facts/kinds/stockBasisAnswers.js";
import { atLeast, prorateDollars, roundDollars, sum } from "../../money.js";
import {
  debtAfterLosses,
  debtBeforeLosses,
  debtTotals,
  loanAnswersOf,
  type DebtBasisLines,
  type DebtColumn,
  type LoanAnswer,
  type LoanAnswers,
} from "./debtBasis.js";
import { isLossOrDeduction, roleOf, type ItemType } from "./itemTypes.js";
import {
  describeItem,
  entityTitle,
  hasCarriedBasisLoss,
  type PassThroughEntity,
  type PassThroughItem,
} from "./items.js";
import {
  INCREASE_LINES,
  stockAfterLosses,
  stockBeforeLosses,
  totalOf,
  type StockBasisLines,
  type StockBeforeLosses,
} from "./stockBasis.js";

export type { DebtBasisLines, DebtColumn } from "./debtBasis.js";
export type { IncreaseLine, StockBasisLines } from "./stockBasis.js";

/* The Part III rows, lines 35 to 46. */
export type PartIIILine =
  "35" | "36" | "37" | "38" | "39" | "40" | "41" | "42" | "43" | "44" | "45" | "46";

/* The Part III line of a loss or deduction; line 44 and line 45 split box 12's other deductions. */
function partIIILineOf(item: PassThroughItem): PartIIILine | undefined {
  if (item.type === "other_deduction") {
    return item.detail === "section_59e_expenditures" ? "44" : "45";
  }
  return PART_III_LINES[item.type];
}

const PART_III_LINES: Partial<Record<ItemType, PartIIILine>> = {
  ordinary_business_income: "35",
  net_rental_real_estate_income: "36",
  other_net_rental_income: "37",
  net_short_term_capital_gain: "38",
  net_long_term_capital_gain: "38",
  net_section_1231_gain: "39",
  other_income: "40",
  other_portfolio_income: "40",
  section_179_deduction: "41",
  charitable_contribution: "42",
  investment_interest_expense: "43",
  portfolio_deduction: "45",
  foreign_tax_paid: "46",
};

/*
 * Items whose effect on stock basis is known without a line of their own:
 * parts of another item, a loan repayment (Part II), and credits, whose
 * effect is the owner's answer for line 8c or 3l (creditAnswersMissing).
 */
const NO_BASIS_EFFECT: ReadonlyArray<ItemType> = ["guaranteed_payments_total", "loan_repayment"];

/* One loss or deduction item in Part III: columns (a) to (e), positive amounts. */
export interface PartIIIRow {
  line: PartIIILine;
  item: PassThroughItem;
  /* Column (a): this year's amount; 0 for an item carried from an earlier year. */
  current: number;
  /* Column (b): carried from an earlier year; 0 for this year's item. */
  carriedIn: number;
  /* Column (c): allowed from stock basis. */
  fromStock: number;
  /* Column (d): allowed from debt basis. */
  fromDebt: number;
  /* Column (e): carried to next year. */
  carriedOut: number;
}

export interface BasisFigures {
  stock: StockBasisLines;
  /* Part II column (d); undefined when the shareholder has no loans to the corporation. */
  debt?: DebtBasisLines;
  /* Part II columns (a), (b), (c) and on, one for each loan; empty with no loans. */
  loans: DebtColumn[];
  rows: PartIIIRow[];
  /* Line 6 above line 5: a capital gain (irs-7203-inst-2025::sec::line-6::b01). */
  distributionOverBasis: number;
  /*
   * Under the section 1.1367-1(g) election, nondeductible expenses above the
   * stock and debt basis, carried to next year's line 13 (::basis-limitations::b03);
   * the form has no line for it. 0 without the election.
   */
  nondeductibleCarryover: number;
}

/*
 * - figured: every line; gaps lists what the engine figures but cannot report
 *   (the gain of a distribution above basis or of a loan repayment), so the
 *   stage stops the K-1;
 * - waiting: a holding answer is missing;
 * - unsupported: a case the form's computation here does not handle.
 */
export type BasisOutcome =
  | { kind: "figured"; figures: BasisFigures; gaps: string[] }
  | { kind: "waiting"; factKeys: string[] }
  | { kind: "unsupported"; reason: string };

const positive = (item: PassThroughItem) => Math.abs(item.amount ?? 0);
const lossTotal = (row: PartIIIRow) => row.current + row.carriedIn;

/* A loss or deduction that Part III limits: a loss, a deduction, or foreign taxes. */
export function isPartIIIItem(item: PassThroughItem): boolean {
  if (partIIILineOf(item) === undefined) return false;
  return item.type === "foreign_tax_paid"
    ? (item.amount ?? 0) > 0
    : isLossOrDeduction(item.type, item.amount);
}

const BASIS_DECREASES: ReadonlyArray<ItemType> = ["distribution", "loan_repayment"];

/* The items the basis limit acts on: a loss, a deduction, foreign taxes, a distribution, a loan repayment. */
export const basisItems = (items: PassThroughItem[]) =>
  items.filter(
    (item) =>
      isLossOrDeduction(item.type, item.amount) ||
      isPartIIIItem(item) ||
      BASIS_DECREASES.includes(item.type),
  );

/*
 * A shareholder who disposed of stock checks column (e) and attaches the basis
 * computation (irs-1040se-inst-2025::sec::line-28::b03). Fewer shares at the
 * end of the year than at the start (Part II item H) is such a disposal.
 */
export function soldSomeShares(entity: PassThroughEntity): boolean {
  const k1 = entity.k1;
  if (k1.form !== "1120-S") return false;
  const { sharesAtStart, sharesAtEnd } = k1;
  return sharesAtStart !== undefined && sharesAtEnd !== undefined && sharesAtEnd < sharesAtStart;
}

/*
 * Who files Form 7203 (irs-7203-inst-2025::sec::who-must-file::b01): a
 * shareholder "claiming a deduction for their share of an aggregate loss ...
 * (including an aggregate loss not allowed last year because of basis
 * limitations)", or who received a non-dividend distribution, disposed of
 * stock, or received a loan repayment. Any loss or deduction item counts
 * (federal/7203/QUESTIONS.md).
 */
export function needsForm7203(entity: PassThroughEntity): boolean {
  if (entity.form !== "1120-S") return false;
  return (
    basisItems(entity.items).length > 0 ||
    hasCarriedBasisLoss(entity.holding) ||
    soldSomeShares(entity) ||
    entity.holding?.disposedOfEntirely === true ||
    entity.k1.finalK1 === true
  );
}

/* An item whose effect on stock basis the computation knows: Part I, Part II, Part III, or none. */
function basisEffectKnown(item: PassThroughItem): boolean {
  if (isPartIIIItem(item) || NO_BASIS_EFFECT.includes(item.type)) return true;
  if (item.type === "distribution" || item.type === "nondeductible_expenses") return true;
  if ((item.amount ?? 0) > 0 && INCREASE_LINES[item.type] !== undefined) return true;
  const role = roleOf(item.type);
  return role === "subset" || role === "information" || role === "payment" || role === "credit";
}

/*
 * "Certain credits require the reduction of both an S corporation's assets as
 * well as the shareholder's stock basis" (::line-8c::b01), and a recapture of
 * the investment credit restores it (line 3l). The owner gives the amount
 * (0 for a credit that needs none); a K-1 with a credit waits for it. Code H,
 * the undistributed capital gains credit, is one: "Reduce the basis of your
 * stock by this tax" (irs-1120sk1-inst-2025::sec::box-13-credits::b05).
 */
function creditAnswersMissing(entity: PassThroughEntity): boolean {
  const stated = entity.stockBasis?.adjustments;
  const credit = entity.items.some(
    (item) =>
      item.type === "business_credit" ||
      item.type === "credit" ||
      item.type === "undistributed_capital_gains_credit",
  );
  const recapture = entity.items.some(
    (item) => item.type === "credit_recapture" && item.detail === "investment_credit",
  );
  return (
    (credit && stated?.businessCreditReduction === undefined) ||
    (recapture && stated?.creditRecapture === undefined)
  );
}

/* Part III columns (a) and (b): this year's items, then the carried ones, in line order. */
function partIIIRows(entity: PassThroughEntity): PartIIIRow[] {
  const row = (item: PassThroughItem): PartIIIRow => {
    const amount = roundDollars(positive(item));
    const carried = item.fromPriorYear === true;
    return {
      line: partIIILineOf(item) ?? "45",
      item,
      current: carried ? 0 : amount,
      carriedIn: carried ? amount : 0,
      fromStock: 0,
      fromDebt: 0,
      carriedOut: 0,
    };
  };
  const rows = [...entity.items.filter(isPartIIIItem), ...entity.priorYearItems].map(row);
  return rows.sort((first, second) => Number(first.line) - Number(second.line));
}

/*
 * Columns (c) and (d) take every row's (a) plus (b) when the basis covers the
 * total, else each row's share in proportion; the shares add up to the basis.
 */
function allocate(basis: number, amounts: number[]): number[] {
  const whole = sum(...amounts);
  if (basis <= 0) return amounts.map(() => 0);
  return basis >= whole ? amounts : prorateDollars(basis, amounts);
}

/*
 * Under the election, the nondeductible expenses on line 13 that the stock
 * basis left after losses (line 10 less lines 11, 12 and the rest of line 13)
 * does not cover; 0 without it.
 */
function electionExcess(stock: StockBeforeLosses, line11: number, line12: number): number {
  if (!stock.election) return 0;
  const otherDecreases = stock.line13 - stock.electionAmount;
  const stockLeft = atLeast(0, stock.line10 - line11 - line12 - otherDecreases);
  return stock.electionAmount - Math.min(stock.electionAmount, stockLeft);
}

/*
 * Part II for the loans, and the debt's share of each Part III row. The net
 * increase is line 4 less lines 6, 9 and 13 and line 47 columns (a) and (b)
 * (irs-7203-inst-2025::sec::line-4::b01). Line 28 is "the smaller of the
 * nondeductible expenses ... in excess of stock basis (line 9 minus line 7)
 * or line 27" (::line-28::b01).
 *
 * DECISION (2026-11-29, by the author, 7203-1): with the section 1.1367-1(g)
 * election, line 28 reads "the smaller of the portion of line 13 that is
 * attributable to the Regulations section 1.1367-1(g) election or line 27"
 * (irs-7203-inst-2025::sec::line-28::b01), ahead of line 30; the election is
 * to "decrease your basis under (4) prior to decreasing your basis under (3)",
 * the excess over "the basis of your stock and debt" carried
 * (::basis-limitations::b02, ::b03). The engine follows the election: the
 * losses take line 27 first and line 28 is what the stock left after losses
 * does not cover, because read the other way the election changes nothing.
 */
function figureDebt(stock: StockBeforeLosses, rows: PartIIIRow[], loans: LoanAnswer[]) {
  const netIncrease =
    stock.line4 - stock.line6 - stock.line9 - stock.line13 - sum(...rows.map(lossTotal));
  const before = debtBeforeLosses(loans, netIncrease);
  const line27 = sum(...before.map((loan) => loan.line27));
  const usualLine28 = stock.election ? 0 : Math.min(atLeast(0, stock.line9 - stock.line7), line27);
  const remaining = rows.map((row) => lossTotal(row) - row.fromStock);
  const line11 = sum(...rows.map((row) => row.fromStock));
  const fromDebt =
    line11 >= stock.line10 ? allocate(line27 - usualLine28, remaining) : remaining.map(() => 0);
  const line30 = sum(...fromDebt);
  const excess = electionExcess(stock, line11, sum(...before.map((loan) => loan.line23)));
  const line28 = stock.election ? Math.min(excess, line27 - line30) : usualLine28;
  const columns = debtAfterLosses(before, line28, line30, stock.election);
  return { columns, fromDebt, carryover: stock.election ? excess - line28 : 0 };
}

/*
 * The facts a missing answer belongs to: the holding (the stock basis at the
 * start, the older one-total loan answers) or the Form 7203 answers (the
 * loans, the split of a repayment, a credit's basis effect).
 */
function missingFacts(entity: PassThroughEntity, loans: LoanAnswers): string[] {
  const waitingOn = loans !== undefined && "waitingOn" in loans ? loans.waitingOn : undefined;
  const holding = entity.holding?.stockBasisAtStart === undefined || waitingOn === "holding";
  const answers = waitingOn === "stockBasis" || creditAnswersMissing(entity);
  return [
    ...(holding ? [entity.holdingKey] : []),
    ...(answers ? [makeStockBasisFactKey(entity.key)] : []),
  ];
}

/* Why the computation here cannot figure this K-1's basis, or undefined. */
function basisGap(entity: PassThroughEntity): string | undefined {
  const unknown = entity.items.filter((item) => !basisEffectKnown(item));
  if (unknown.length > 0) {
    return `${entityTitle(entity)}: ${unknown.map(describeItem).join(", ")}: its effect on stock basis (Form 7203) is not modeled.`;
  }
  return undefined;
}

/* Form 7203 for one S corporation K-1: every line, or why it waits or cannot be figured. */
export function figureBasis(entity: PassThroughEntity): BasisOutcome {
  const gap = basisGap(entity);
  if (gap) return { kind: "unsupported", reason: gap };
  const loans = loanAnswersOf(entity, totalOf(entity.items, "loan_repayment"));
  const missing = missingFacts(entity, loans);
  if (missing.length > 0) return { kind: "waiting", factKeys: missing };
  if (loans !== undefined && "gap" in loans) {
    return { kind: "unsupported", reason: `${entityTitle(entity)}: ${loans.gap}` };
  }
  const listed = Array.isArray(loans) ? loans : undefined;
  const start = roundDollars(entity.holding?.stockBasisAtStart ?? 0);
  const stock = stockBeforeLosses(entity, start, entity.items);
  const base = partIIIRows(entity);
  const fromStock = allocate(stock.line10, base.map(lossTotal));
  const rows = base.map((row, index) => ({ ...row, fromStock: fromStock[index] }));
  const debt = listed && figureDebt(stock, rows, listed);
  const figured = rows.map((row, index) => {
    const fromDebt = debt?.fromDebt[index] ?? 0;
    return { ...row, fromDebt, carriedOut: lossTotal(row) - row.fromStock - fromDebt };
  });
  const columns = debt?.columns ?? [];
  const line11 = sum(...fromStock);
  const line12 = sum(...columns.map((loan) => loan.line23));
  const figures: BasisFigures = {
    stock: stockAfterLosses(stock, line11, line12),
    debt: debt ? debtTotals(columns) : undefined,
    loans: columns,
    rows: figured,
    distributionOverBasis: atLeast(0, stock.line6 - stock.line5),
    nondeductibleCarryover: debt ? debt.carryover : electionExcess(stock, line11, 0),
  };
  return { kind: "figured", figures, gaps: reportingGaps(entity, figures) };
}

/*
 * What the engine figures but does not add to the return from a K-1:
 * - a distribution above stock basis is a capital gain on Form 8949 and
 *   Schedule D (irs-7203-inst-2025::sec::line-6::b01; box C or F, by holding
 *   period, irs-8949-inst-2025::sec::part-ii::b14);
 * - the gain on a loan repayment (line 34) is a capital gain on Form 8949 for
 *   a formal note and ordinary income on Form 4797 for an open account
 *   (::line-34::b01).
 */
function reportingGaps(entity: PassThroughEntity, figures: BasisFigures): string[] {
  const gaps: string[] = [];
  const title = entityTitle(entity);
  if (figures.distributionOverBasis > 0) {
    gaps.push(
      `${title}: distributions of $${figures.stock.line6} are more than the stock basis of $${figures.stock.line5}; the $${figures.distributionOverBasis} above basis is a capital gain on Form 8949 and Schedule D, which the engine does not add from a K-1.`,
    );
  }
  const gain = figures.debt?.line34 ?? 0;
  if (gain > 0) {
    gaps.push(
      `${title}: the repayment of loans with a reduced basis gives a $${gain} gain (Form 7203 line 34), a capital gain on Form 8949 for a formal note and ordinary income on Form 4797 for an open account, which the engine does not add from a K-1.`,
    );
  }
  return gaps;
}

/* An item with its amount replaced, signed the way the K-1 prints it (a loss negative). */
export function withAmount(item: PassThroughItem, amount: number): PassThroughItem {
  const sign = roleOf(item.type) === "income" ? -1 : 1;
  return { ...item, amount: sign * amount };
}
