/*
 * Form 8865 Schedule M-1 (reconciliation of income per books with income per
 * return) and Schedule M-2 (analysis of partners' capital accounts): pure
 * functions of amounts in dollars (translate.ts), on the face's arithmetic
 * (irs-8865-face-2025::sec::face-page-5::b01, ::b02).
 */

import type { BookReconciliation, CapitalAccounts, ItemizedAmount } from "../../facts/index.js";
import { formatDollars, roundDollars, sumOrBlank } from "../../money.js";
import { differenceOrBlank } from "./lines.js";

/* An "(itemize)" line: its total, and the text of its dotted rows. */
export interface ItemizedLine {
  /* The line's amount in the right column: the items added. */
  total: number | undefined;
  /* The amount in the "$" box after "(itemize):", when the line has one: the first item's. */
  firstAmount?: number;
  /* The dotted rows, in order. */
  rows: string[];
}

const roundedItems = (items: ItemizedAmount[] | undefined): ItemizedAmount[] =>
  (items ?? []).map((item) => ({
    description: item.description,
    amount: roundDollars(item.amount),
  }));

const itemText = (item: ItemizedAmount): string =>
  `${item.description} ${formatDollars(item.amount)}`;

/* The texts in rowCount rows; the last row takes every item left, joined by "; ". */
function rowsOf(texts: string[], rowCount: number): string[] {
  if (texts.length <= rowCount) return texts;
  const lastRow = texts.slice(rowCount - 1).join("; ");
  return [...texts.slice(0, rowCount - 1), lastRow];
}

/* Items whose text rows each hold "<description> <amount>". */
export function itemizedRows(items: ItemizedAmount[] | undefined, rowCount: number): ItemizedLine {
  const rounded = roundedItems(items);
  return {
    total: sumOrBlank(...rounded.map((item) => item.amount)),
    rows: rowsOf(rounded.map(itemText), rowCount),
  };
}

/*
 * Items after "(itemize): $": the "$" box holds the first item's amount and
 * the first dotted row its description; each later row holds one later item,
 * "<description> <amount>" (QUESTIONS.md, "itemize").
 */
export function itemizedAfterDollarBox(
  items: ItemizedAmount[] | undefined,
  rowCount: number,
): ItemizedLine {
  const rounded = roundedItems(items);
  const [first, ...later] = rounded;
  const texts = first === undefined ? [] : [first.description, ...later.map(itemText)];
  return {
    total: sumOrBlank(...rounded.map((item) => item.amount)),
    firstAmount: first?.amount,
    rows: rowsOf(texts, rowCount),
  };
}

export interface ScheduleM1Lines {
  line1: number | undefined;
  line2: ItemizedLine;
  line3: number | undefined;
  line4a: number | undefined;
  line4b: number | undefined;
  line4Other: ItemizedLine;
  line4: number | undefined;
  line5: number | undefined;
  line6a: number | undefined;
  line6Other: ItemizedLine;
  line6: number | undefined;
  line7a: number | undefined;
  line7Other: ItemizedLine;
  line7: number | undefined;
  line8: number | undefined;
  line9: number | undefined;
}

/* The face's dotted rows: one on line 2 and line 4, two on line 6, three on line 7. */
const M1_ROWS = { line2: 1, line4: 1, line6: 2, line7: 3 } as const;

export function scheduleM1Lines(
  netIncomePerBooks: number | undefined,
  stated: BookReconciliation,
): ScheduleM1Lines {
  const line1 = roundDollars(netIncomePerBooks);
  const line2 = itemizedRows(stated.incomeNotOnBooks, M1_ROWS.line2);
  const line3 = roundDollars(stated.guaranteedPayments);
  const line4a = roundDollars(stated.bookDepreciation);
  const line4b = roundDollars(stated.travelAndEntertainment);
  const line4Other = itemizedRows(stated.otherBookExpenses, M1_ROWS.line4);
  const line4 = sumOrBlank(line4a, line4b, line4Other.total);
  // 5: "Add lines 1 through 4".
  const line5 = sumOrBlank(line1, line2.total, line3, line4);
  const line6a = roundDollars(stated.taxExemptInterest);
  const line6Other = itemizedRows(stated.otherBookIncome, M1_ROWS.line6);
  const line6 = sumOrBlank(line6a, line6Other.total);
  const line7a = roundDollars(stated.taxDepreciation);
  const line7Other = itemizedRows(stated.otherReturnDeductions, M1_ROWS.line7);
  const line7 = sumOrBlank(line7a, line7Other.total);
  // 8: "Add lines 6 and 7". 9: "Income (loss). Subtract line 8 from line 5".
  const line8 = sumOrBlank(line6, line7);
  const line9 = differenceOrBlank(line5, line8);
  return {
    ...{ line1, line2, line3, line4a, line4b, line4Other, line4, line5 },
    ...{ line6a, line6Other, line6, line7a, line7Other, line7, line8, line9 },
  };
}

export interface ScheduleM2Lines {
  line1: number;
  line2a: number | undefined;
  line2b: number | undefined;
  line3: number | undefined;
  line4: ItemizedLine;
  line5: number | undefined;
  line6a: number | undefined;
  line6b: number | undefined;
  line7: ItemizedLine;
  line8: number | undefined;
  line9: number | undefined;
}

/* The face's dotted rows: one on line 4, three on line 7. */
const M2_ROWS = { line4: 1, line7: 3 } as const;

export function scheduleM2Lines(
  netIncomePerBooks: number | undefined,
  stated: CapitalAccounts,
): ScheduleM2Lines {
  const line1 = roundDollars(stated.beginning);
  const line2a = roundDollars(stated.contributedCash);
  const line2b = roundDollars(stated.contributedProperty);
  // 3: "Net income (loss) per books", the amount of Schedule M-1 line 1 (QUESTIONS.md).
  const line3 = roundDollars(netIncomePerBooks);
  const line4 = itemizedAfterDollarBox(stated.otherIncreases, M2_ROWS.line4);
  // 5: "Add lines 1 through 4".
  const line5 = sumOrBlank(line1, line2a, line2b, line3, line4.total);
  const line6a = roundDollars(stated.distributedCash);
  const line6b = roundDollars(stated.distributedProperty);
  const line7 = itemizedAfterDollarBox(stated.otherDecreases, M2_ROWS.line7);
  // 8: "Add lines 6 and 7". 9: "Balance at end of tax year. Subtract line 8 from line 5".
  const line8 = sumOrBlank(line6a, line6b, line7.total);
  const line9 = differenceOrBlank(line5, line8);
  return { line1, line2a, line2b, line3, line4, line5, line6a, line6b, line7, line8, line9 };
}
