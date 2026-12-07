/*
 * Schedule H, Part I: research and experimental (R&E) deductions apportioned
 * by the gross receipts method (irs-1118-inst-2025::sec::part-i-research-and-experimental-deductions::b01).
 * The cells are keyed by their short field id; pages 7 to 9 of the catalog.
 */

import type {
  Form1118Grouping,
  Form1118IncomeAndReceipts,
  Form1118ProductLine,
  Form1118ReceiptsByParty,
} from "../../facts/index.js";
import { roundDollars, sum, sumOrBlank } from "../../money.js";
import { unsupported } from "../../types.js";
import { EXCLUSIVE_APPORTIONMENT, dollars, totalOf, type Cell } from "./lines.js";

type Cells = Record<string, Cell>;

/* Columns (a)(i) to (a)(iii) for the first product line, (a)(iv) to (a)(vi) for the second. */
const PRODUCT_COLUMNS = [
  { income: "a_i", receipts: "a_ii", deductions: "a_iii" },
  { income: "a_iv", receipts: "a_v", deductions: "a_vi" },
] as const;
type Columns = (typeof PRODUCT_COLUMNS)[number];

/* Lines 6a to 6b print on catalog page 8, 6c to 6e and line 7 on page 9. */
const GROUPING_LETTERS = ["a", "b", "c", "d", "e"] as const;
const pageOfGrouping = (index: number) => (index < 2 ? 8 : 9);
const PAGE_ONE = 7;

const id = (page: number, line: string, column: string) =>
  `${page}.sched_h_part1.${line}_col_${column}`;

/* "the code for the applicable separate category ... If code '901j' or one of the 'RBT' codes applies, also enter the applicable country" (irs-1118-inst-2025::sec::lines-6a-through-6e::b01). */
export const groupingText = (grouping: Form1118Grouping): string =>
  grouping.country === undefined ? grouping.code : `${grouping.code} ${grouping.country}`;

const addPairs = (pairs: readonly Form1118IncomeAndReceipts[]): Form1118IncomeAndReceipts => ({
  grossIntangibleIncome: sum(...pairs.map((pair) => pair.grossIntangibleIncome)),
  grossReceipts: sum(...pairs.map((pair) => pair.grossReceipts)),
});

const partiesOf = (byParty: Form1118ReceiptsByParty) => [
  byParty.taxpayer,
  byParty.controlled,
  byParty.uncontrolled,
];

/* Lines (1) to (4) of one block: three stated pairs and their sum (::line-4d::b01, ::lines-6a-4-6b-4-6c-4-6d-4-and-6e-4::b01). */
function partyLines(
  cells: Cells,
  page: number,
  lines: string[],
  byParty: Form1118ReceiptsByParty,
  columns: Columns,
) {
  const pairs = [...partiesOf(byParty), addPairs(partiesOf(byParty))];
  pairs.forEach((pair, index) => {
    cells[id(page, lines[index], columns.income)] = dollars(pair.grossIntangibleIncome);
    cells[id(page, lines[index], columns.receipts)] = dollars(pair.grossReceipts);
  });
  return pairs[3];
}

/* The share of `amount` that `receipts` bear to the product line's worldwide gross receipts (::line-4d-3::b01). */
function shareOf(amount: number, receipts: number, worldwide: number): number | undefined {
  return worldwide > 0
    ? roundDollars((amount * roundDollars(receipts)) / roundDollars(worldwide))
    : undefined;
}

/* Aggregate foreign source lines 5a to 5c: the sum of lines 6x(1) to 6x(3) over the groupings (QUESTIONS.md). */
function foreignTotal(product: Form1118ProductLine): Form1118ReceiptsByParty {
  const of = (pick: (each: Form1118ReceiptsByParty) => Form1118IncomeAndReceipts) =>
    addPairs(product.byGrouping.map(pick));
  return {
    taxpayer: of((each) => each.taxpayer),
    controlled: of((each) => each.controlled),
    uncontrolled: of((each) => each.uncontrolled),
  };
}

interface ProductResult {
  line2a: number | undefined;
  line2b: number | undefined;
  /* Line 6x(7), column (iii) or (vi), for each grouping. */
  byGrouping: (number | undefined)[];
  line4d: number | undefined;
  gap?: string;
}

const ZERO_FOREIGN_RECEIPTS_GAP =
  "Schedule H, Part I, line 2b exclusive foreign R&E apportionment has $0 foreign-source gross receipts and cannot be allocated ratably when multiple (or zero) separate categories have foreign-source gross intangible income (26 CFR section 1.861-17(c)).";

/* Whether any product line has a line 2b > 0 with $0 foreign gross receipts and != 1 foreign GII grouping. */
export function researchLine2bGap(products: readonly Form1118ProductLine[]): string | undefined {
  for (const product of products) {
    if (product.performedMostly !== "abroad") continue;
    const line2b = roundDollars(
      roundDollars(product.worldwide.researchDeductions) * EXCLUSIVE_APPORTIONMENT,
    );
    if (line2b <= 0) continue;
    const foreign = addPairs(partiesOf(foreignTotal(product)));
    if (foreign.grossReceipts > 0) continue;
    const giiGroupings = product.byGrouping.filter(
      (byParty) => addPairs(partiesOf(byParty)).grossIntangibleIncome > 0,
    ).length;
    if (giiGroupings !== 1) return ZERO_FOREIGN_RECEIPTS_GAP;
  }
  return undefined;
}

/* Lines 1 to 3 of one product line (::line-1-3::b01). */
function headLines(cells: Cells, product: Form1118ProductLine, columns: Columns) {
  const deductions = roundDollars(product.worldwide.researchDeductions);
  cells[id(PAGE_ONE, "1", columns.income)] = dollars(product.worldwide.grossIntangibleIncome);
  cells[id(PAGE_ONE, "1", columns.receipts)] = dollars(product.worldwide.grossReceipts);
  cells[id(PAGE_ONE, "1", columns.deductions)] = deductions;
  const exclusive = roundDollars(deductions * EXCLUSIVE_APPORTIONMENT);
  const line2a = product.performedMostly === "united_states" ? exclusive : undefined;
  const line2b = product.performedMostly === "abroad" ? exclusive : undefined;
  cells[id(PAGE_ONE, "2a", columns.deductions)] = line2a;
  cells[id(PAGE_ONE, "2b", columns.deductions)] = line2b;
  const line3 = deductions - sum(line2a, line2b);
  cells[id(PAGE_ONE, "3", columns.deductions)] = line3;
  return { line2a, line2b, line3 };
}

function productLines(cells: Cells, product: Form1118ProductLine, columns: Columns): ProductResult {
  const { line2a, line2b, line3 } = headLines(cells, product, columns);
  const worldwide = product.worldwide.grossReceipts;
  const us = partyLines(cells, PAGE_ONE, ["4a", "4b", "4c", "4d"], product.usSource, columns);
  const line4d = shareOf(line3, us.grossReceipts, worldwide);
  cells[id(PAGE_ONE, "4d", columns.deductions)] = line4d;
  const foreign = partyLines(
    cells,
    PAGE_ONE,
    ["5a", "5b", "5c", "5d"],
    foreignTotal(product),
    columns,
  );
  cells[id(PAGE_ONE, "5d", columns.deductions)] = shareOf(line3, foreign.grossReceipts, worldwide);
  const groupingTotals = product.byGrouping.map((byParty, index) => {
    const page = pageOfGrouping(index);
    const letter = GROUPING_LETTERS[index];
    const lines = [1, 2, 3, 4].map((line) => `6${letter}${line}`);
    return partyLines(cells, page, lines, byParty, columns);
  });
  const zeroForeignReceipts = line2b !== undefined && line2b > 0 && foreign.grossReceipts <= 0;
  const foreignGiiIndexes = groupingTotals.flatMap((total, index) =>
    total.grossIntangibleIncome > 0 ? [index] : [],
  );
  const gap =
    zeroForeignReceipts && foreignGiiIndexes.length !== 1 ? ZERO_FOREIGN_RECEIPTS_GAP : undefined;
  const byGrouping = groupingTotals.map((total, index) => {
    const page = pageOfGrouping(index);
    const letter = GROUPING_LETTERS[index];
    const line5 = shareOf(line3, total.grossReceipts, worldwide);
    /*
     * "the line 2b amount is apportioned ratably based on the relative amounts of gross receipts" (::lines-6a-6-6b-6-6c-6-6d-6-and-6e-6::b01).
     * When foreign gross receipts are $0, 26 CFR § 1.861-17(c) apportions 100% of line 2b to the sole grouping with foreign GII.
     */
    const line6: Cell =
      line2b === undefined
        ? undefined
        : zeroForeignReceipts
          ? gap !== undefined
            ? unsupported(gap)
            : index === foreignGiiIndexes[0]
              ? line2b
              : undefined
          : shareOf(line2b, total.grossReceipts, foreign.grossReceipts);
    const line7: Cell = gap !== undefined ? unsupported(gap) : sumOrBlank(line5, line6);
    cells[id(page, `6${letter}5`, columns.deductions)] = line5;
    cells[id(page, `6${letter}6`, columns.deductions)] = line6;
    cells[id(page, `6${letter}7`, columns.deductions)] = line7;
    return typeof line7 === "number" ? line7 : undefined;
  });
  return { line2a, line2b, byGrouping, line4d, gap };
}

export interface ResearchLines {
  cells: Cells;
  /* Line 6x(7), column (b), for each grouping: the part of Schedule A column 14 (::lines-6a-7-6b-7-6c-7-6d-7-and-6e-7::b01). */
  byGrouping: (number | undefined)[];
  gap?: string;
}

/* Column (b): the sum of the "R&E Deductions" columns (::line-1-4::b01, ::lines-2a-and-4d::b01). */
function columnB(cells: Cells, groupings: readonly Form1118Grouping[]) {
  const deductionsOf = (page: number, line: string) =>
    totalOf(PRODUCT_COLUMNS.map((columns) => cells[id(page, line, columns.deductions)]));
  cells[id(PAGE_ONE, "1", "b")] = deductionsOf(PAGE_ONE, "1");
  cells[id(PAGE_ONE, "2a", "b")] = deductionsOf(PAGE_ONE, "2a");
  cells[id(PAGE_ONE, "4d", "b")] = deductionsOf(PAGE_ONE, "4d");
  return groupings.map((_, index) => {
    const line = `6${GROUPING_LETTERS[index]}7`;
    const total = deductionsOf(pageOfGrouping(index), line);
    cells[id(pageOfGrouping(index), line, "b")] = total;
    return typeof total === "number" ? total : undefined;
  });
}

/* Part I; the products and groupings fit the printed columns and lines (resolveInfo.ts checks). */
export function researchLines(
  products: readonly Form1118ProductLine[],
  groupings: readonly Form1118Grouping[],
): ResearchLines {
  const cells: Cells = {};
  const results = products.map((product, index) => {
    const columns = PRODUCT_COLUMNS[index];
    const codeIds = [
      `${PAGE_ONE}.sched_h_part1.product_line_${index + 1}_sic_code`,
      `8.sched_h_part1.6_product_line_${index + 1}_sic_code`,
      `9.sched_h_part1.6_product_line_${index + 1}_sic_code`,
    ];
    for (const codeId of codeIds) cells[codeId] = product.sicCode;
    return productLines(cells, product, columns);
  });
  groupings.forEach((grouping, index) => {
    cells[`${pageOfGrouping(index)}.sched_h_part1.6${GROUPING_LETTERS[index]}_code`] =
      groupingText(grouping);
  });
  // Line 7: "add lines 6a(7), 6b(7), 6c(7), 6d(7), and 6e(7)" (irs-1118-face-2025::sec::face-part-i-7::b01).
  PRODUCT_COLUMNS.slice(0, products.length).forEach((columns, index) => {
    cells[id(9, "7", columns.deductions)] = totalOf(results[index].byGrouping);
  });
  const gap = results.find((result) => result.gap !== undefined)?.gap;
  return { cells, byGrouping: columnB(cells, groupings), ...(gap !== undefined && { gap }) };
}
