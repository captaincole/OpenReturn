/*
 * The Form 7203 computation itself (basis.ts says when it runs): Part I's
 * stock basis (stockBasis.ts), Part III's losses allowed from it in
 * proportion, Part II's loans (debtBasis.ts) for the rest, and what carries.
 * A disposal of part of the stock (disposal.ts) takes the basis of the shares
 * disposed of off line 13 and out of the losses' stock basis.
 */

import { atLeast, prorateDollars, roundDollars, sum } from "../../money.js";
import {
  debtAfterLosses,
  debtBeforeLosses,
  debtTotals,
  type DebtBasisLines,
  type DebtColumn,
  type LoanAnswer,
} from "./debtBasis.js";
import { isLossOrDeduction, type ItemType } from "./itemTypes.js";
import type { PassThroughEntity, PassThroughItem } from "./items.js";
import {
  stockAfterLosses,
  stockBeforeLosses,
  type StockBasisLines,
  type StockBeforeLosses,
} from "./stockBasis.js";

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

const positive = (item: PassThroughItem) => Math.abs(item.amount ?? 0);
const lossTotal = (row: PartIIIRow) => row.current + row.carriedIn;

/* A loss or deduction that Part III limits: a loss, a deduction, or foreign taxes. */
export function isPartIIIItem(item: PassThroughItem): boolean {
  if (partIIILineOf(item) === undefined) return false;
  return item.type === "foreign_tax_paid"
    ? (item.amount ?? 0) > 0
    : isLossOrDeduction(item.type, item.amount);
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
function figureDebt(
  stock: StockBeforeLosses,
  stockLimit: number,
  rows: PartIIIRow[],
  loans: LoanAnswer[],
) {
  const netIncrease =
    stock.line4 - stock.line6 - stock.line9 - stock.line13 - sum(...rows.map(lossTotal));
  const before = debtBeforeLosses(loans, netIncrease);
  const line27 = sum(...before.map((loan) => loan.line27));
  const usualLine28 = stock.election ? 0 : Math.min(atLeast(0, stock.line9 - stock.line7), line27);
  const remaining = rows.map((row) => lossTotal(row) - row.fromStock);
  const line11 = sum(...rows.map((row) => row.fromStock));
  const fromDebt =
    line11 >= stockLimit ? allocate(line27 - usualLine28, remaining) : remaining.map(() => 0);
  const line30 = sum(...fromDebt);
  const excess = electionExcess(stock, line11, sum(...before.map((loan) => loan.line23)));
  const line28 = stock.election ? Math.min(excess, line27 - line30) : usualLine28;
  const columns = debtAfterLosses(before, line28, line30, stock.election);
  return { columns, fromDebt, carryover: stock.election ? excess - line28 : 0 };
}

/*
 * Every line of one Form 7203 from its owner's answers and items, with the
 * loans of Part II (none on the first form of a disposal). `disposed` is the
 * stock basis of the shares disposed of during the year (the first form's
 * line 15), which line 13 includes (irs-7203-inst-2025::sec::line-13::b01).
 *
 * DECISION (2026-12-02, by the author, 7203-2): the losses on the year-end
 * form are allowed from line 10 less the basis of the shares disposed of, not
 * from all of line 10. The form reads "Line 11 ... Enter the amount from line
 * 47, column (c)" with column (c) up to line 10, and takes line 13 after line
 * 11. The regulations make the adjustments for the shares disposed of
 * "effective immediately prior to the disposition"
 * (cfr-26-2025::sec::s1.1367-1::d-1), and a share's excess decrease reduces
 * only "all other shares of stock ... owned by the shareholder"
 * (cfr-26-2025::sec::s1.1367-1::c-3): a loss of the shares kept at year end
 * cannot use the basis of shares already sold, which also leaves the sale
 * (Form 8949) with that basis.
 */
export function figureLines(
  entity: PassThroughEntity,
  loans: LoanAnswer[] | undefined,
  disposed = 0,
): BasisFigures {
  const start = roundDollars(entity.holding?.stockBasisAtStart ?? 0);
  const before = stockBeforeLosses(entity, start, entity.items);
  const stock = { ...before, line13: before.line13 + disposed };
  const stockLimit = atLeast(0, before.line10 - disposed);
  const base = partIIIRows(entity);
  const fromStock = allocate(stockLimit, base.map(lossTotal));
  const rows = base.map((row, index) => ({ ...row, fromStock: fromStock[index] }));
  const debt = loans && figureDebt(stock, stockLimit, rows, loans);
  const figured = rows.map((row, index) => {
    const fromDebt = debt?.fromDebt[index] ?? 0;
    return { ...row, fromDebt, carriedOut: lossTotal(row) - row.fromStock - fromDebt };
  });
  const columns = debt?.columns ?? [];
  const line11 = sum(...fromStock);
  const line12 = sum(...columns.map((loan) => loan.line23));
  return {
    stock: stockAfterLosses(stock, line11, line12),
    debt: debt ? debtTotals(columns) : undefined,
    loans: columns,
    rows: figured,
    distributionOverBasis: atLeast(0, stock.line6 - stock.line5),
    nondeductibleCarryover: debt ? debt.carryover : electionExcess(stock, line11, 0),
  };
}
