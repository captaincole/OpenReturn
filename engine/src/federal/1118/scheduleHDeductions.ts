/*
 * Schedule H, Parts II and III: deductions apportioned on assets, and other
 * deductions (irs-1118-inst-2025::sec::part-ii-deductions-allocated-and-apportioned::b01,
 * ::part-iii-other-deductions::b01). Cells keyed by short field id, catalog pages 10 and 11.
 */

import type {
  Form1118AssetApportionment,
  Form1118AssetRow,
  Form1118DividendSplit,
  Form1118Grouping,
  Form1118OtherDeductionRow,
  Form1118OtherDeductions,
  Form1118ScheduleHValue,
} from "../../facts/index.js";
import { roundDollars, sum, sumOrBlank } from "../../money.js";
import { dollars, totalOf, type Cell } from "./lines.js";
import { groupingText } from "./scheduleHResearch.js";

type Cells = Record<string, Cell>;

/* Lines 3a to 3e (Part II) and 2a to 2e (Part III) are the groupings; 3f and 2f the residual U.S. source grouping. */
const LETTERS = ["a", "b", "c", "d", "e"] as const;
const RESIDUAL = "f";

const assetId = (line: string, column: string) => `10.sched_h_part2.${line}_col_${column}`;
const otherId = (line: string, column: string) => `11.sched_h_part3.${line}_col_${column}`;

/* Line 2: "subtract the sum of lines 1b, 1c, and 1d from line 1a"; columns (c) to (e) report line 1a again (::line-1a-3::b01). */
function lineOneAndTwo(cells: Cells, assets: Form1118AssetApportionment) {
  const { totals } = assets;
  const specific = [assets.excessRelatedParty ?? {}, assets.otherSpecific ?? {}];
  const excluded = assets.excluded ?? {};
  const pairs = [
    [
      "a_i",
      totals.nonfinancialAssets,
      specific.map((row) => row.nonfinancialAssets),
      excluded.nonfinancialAssets,
    ],
    [
      "a_ii",
      totals.financialAssets,
      specific.map((row) => row.financialAssets),
      excluded.financialAssets,
    ],
    [
      "b_iii",
      totals.nonfinancialInterest,
      specific.map((row) => row.nonfinancialInterest),
      undefined,
    ],
    ["b_iv", totals.financialInterest, specific.map((row) => row.financialInterest), undefined],
  ] as const;
  const lineTwo: Record<string, number> = {};
  for (const [column, total, [lineB, lineC], lineD] of pairs) {
    cells[assetId("1a", column)] = dollars(total);
    cells[assetId("1b", column)] = dollars(lineB);
    cells[assetId("1c", column)] = dollars(lineC);
    if (column.startsWith("a_")) cells[assetId("1d", column)] = dollars(lineD);
    lineTwo[column] = roundDollars(total) - sum(dollars(lineB), dollars(lineC), dollars(lineD));
    cells[assetId("2", column)] = lineTwo[column];
  }
  for (const [column, total] of [
    ["c", totals.stewardship],
    ["d", totals.damages],
    ["e", totals.other],
  ] as const) {
    cells[assetId("1a", column)] = dollars(total);
    cells[assetId("2", column)] = dollars(total);
  }
  return lineTwo;
}

/* The interest of one line 3 row: its assets over line 2's, times line 2's interest (::lines-3a-through-3f-2::b01). */
const interestShare = (assets: number | undefined, line2Assets: number, line2Interest: number) =>
  assets === undefined || line2Assets <= 0
    ? undefined
    : roundDollars((roundDollars(assets) * line2Interest) / line2Assets);

/* One line 3 row, (1) or (2): stated assets and amounts, figured interest, and column (f) (Step 1, ::lines-3a-through-3f-3::b02). */
function assetRow(
  cells: Cells,
  line: string,
  row: Form1118AssetRow,
  lineTwo: Record<string, number>,
) {
  const values: Record<string, number | undefined> = {
    a_i: dollars(row.nonfinancialAssets),
    a_ii: dollars(row.financialAssets),
    b_iii: interestShare(row.nonfinancialAssets, lineTwo.a_i, lineTwo.b_iii),
    b_iv: interestShare(row.financialAssets, lineTwo.a_ii, lineTwo.b_iv),
    c: dollars(row.stewardship),
    d: dollars(row.damages),
    e: dollars(row.other),
  };
  values.f = sumOrBlank(values.b_iii, values.b_iv, values.c, values.d, values.e);
  for (const [column, value] of Object.entries(values)) cells[assetId(line, column)] = value;
  return values;
}

/* Lines (1), (2) and (3), the total, of one grouping. */
function assetGrouping(
  cells: Cells,
  letter: string,
  split: Form1118DividendSplit<Form1118AssetRow>,
  lineTwo: Record<string, number>,
) {
  const dividends = assetRow(cells, `3${letter}1`, split.section245A, lineTwo);
  const other = assetRow(cells, `3${letter}2`, split.other, lineTwo);
  for (const column of Object.keys(dividends)) {
    cells[assetId(`3${letter}3`, column)] = sumOrBlank(dividends[column], other[column]);
  }
  return { dividends: dividends.f, other: other.f };
}

export interface DeductionShares {
  cells: Cells;
  /* Part II line 3x(2) column (f) and Part III line 2x(2) column (g), for each grouping: parts of Schedule A column 14. */
  byGrouping: (number | undefined)[];
  /* Part II line 4 and Part III line 3: "as a negative amount on Schedule B, Part II, line 8b". */
  section245AExpenses: number | undefined;
}

function assetLines(
  cells: Cells,
  assets: Form1118AssetApportionment,
  groupings: readonly Form1118Grouping[],
) {
  cells["10.sched_h_part2.average_assets_tax_book_value"] = assets.method === "tax_book_value";
  cells["10.sched_h_part2.average_assets_alt_tax_book_value"] =
    assets.method === "alternative_tax_book_value";
  const lineTwo = lineOneAndTwo(cells, assets);
  const shares = groupings.map((grouping, index) => {
    cells[`10.sched_h_part2.3${LETTERS[index]}_code`] = groupingText(grouping);
    const split = assets.byGrouping[index] ?? { section245A: {}, other: {} };
    return assetGrouping(cells, LETTERS[index], split, lineTwo);
  });
  const residual = assetGrouping(cells, RESIDUAL, assets.residual, lineTwo);
  // Line 4: "the sum of amounts in column (f) of lines 3a(1), 3b(1), 3c(1), 3d(1), 3e(1), and 3f(1)" (irs-1118-face-2025::sec::face-part-ii-5::b01).
  const line4 = totalOf([...shares.map((share) => share.dividends), residual.dividends]);
  cells["10.sched_h_part2.4_expenses_245a_dividends"] = line4;
  return { byGrouping: shares.map((share) => share.other), line4: line4 as number | undefined };
}

const OTHER_COLUMNS: ReadonlyArray<[string, keyof Form1118OtherDeductionRow]> = [
  ["a", "officersCompensation"],
  ["b", "amortization"],
  ["c", "depletion"],
  ["d", "productLiability"],
  ["e", "other"],
];

/* Part III: line 2x(1) adds into column (f), line 2x(2) into column (g), line 2x(3) adds (1) and (2) (::part-iii-other-deductions::b02). */
function otherGrouping(
  cells: Cells,
  letter: string,
  split: Form1118DividendSplit<Form1118OtherDeductionRow>,
) {
  const rowCells = (line: string, row: Form1118OtherDeductionRow) =>
    OTHER_COLUMNS.map(([column, key]) => {
      const value = dollars(row[key]);
      cells[otherId(line, column)] = value;
      return value;
    });
  const dividends = rowCells(`2${letter}1`, split.section245A);
  const other = rowCells(`2${letter}2`, split.other);
  OTHER_COLUMNS.forEach(([column], index) => {
    cells[otherId(`2${letter}3`, column)] = sumOrBlank(dividends[index], other[index]);
  });
  const columnF = sumOrBlank(...dividends);
  const columnG = sumOrBlank(...other);
  cells[otherId(`2${letter}1`, "f")] = columnF;
  cells[otherId(`2${letter}2`, "g")] = columnG;
  return { dividends: columnF, other: columnG };
}

function otherLines(
  cells: Cells,
  part: Form1118OtherDeductions,
  groupings: readonly Form1118Grouping[],
) {
  for (const [column, key] of OTHER_COLUMNS)
    cells[otherId("1", column)] = dollars(part.totals[key]);
  const shares = groupings.map((grouping, index) => {
    cells[`11.sched_h_part3.2${LETTERS[index]}_code`] = groupingText(grouping);
    const split = part.byGrouping[index] ?? { section245A: {}, other: {} };
    return otherGrouping(cells, LETTERS[index], split);
  });
  const residual = otherGrouping(cells, RESIDUAL, part.residual);
  const line3 = totalOf([...shares.map((share) => share.dividends), residual.dividends]);
  cells[otherId("3", "f")] = line3;
  return { byGrouping: shares.map((share) => share.other), line3: line3 as number | undefined };
}

/*
 * Categories that cannot hold section 245A dividend assets or deductions
 * (irs-1118-inst-2025::sec::lines-3a-through-3f::b01; 26 CFR sections
 * 1.904-4(f)(1)(iv), 1.861-13(a)(5)(v)): FB, 951A, 901j, and RBT* codes.
 */
const forbidsSection245A = (code: string) =>
  code === "FB" || code === "951A" || code === "901j" || code.startsWith("RBT");

const hasNonZeroEntry = (row: Form1118AssetRow | Form1118OtherDeductionRow | undefined): boolean =>
  row !== undefined && Object.values(row).some((value) => typeof value === "number" && value !== 0);

export function section245AGap(schedule: Form1118ScheduleHValue): string | undefined {
  for (let index = 0; index < schedule.groupings.length; index++) {
    const grouping = schedule.groupings[index];
    if (!forbidsSection245A(grouping.code)) continue;
    const hasAssets = hasNonZeroEntry(schedule.assets?.byGrouping[index]?.section245A);
    const hasOther = hasNonZeroEntry(schedule.otherDeductions?.byGrouping[index]?.section245A);
    if (hasAssets || hasOther) {
      return `Schedule H section 245A dividend entries are not permitted in the ${grouping.code} category (irs-1118-inst-2025::sec::lines-3a-through-3f::b01; 26 CFR sections 1.904-4(f)(1)(iv), 1.861-13(a)(5)(v)).`;
    }
  }
  return undefined;
}

/* Parts II and III together: each grouping's share for Schedule A column 14, and the section 245A expenses for line 8b. */
export function deductionShares(
  assets: Form1118AssetApportionment | undefined,
  other: Form1118OtherDeductions | undefined,
  groupings: readonly Form1118Grouping[],
): DeductionShares {
  const cells: Cells = {};
  const partII = assets === undefined ? undefined : assetLines(cells, assets, groupings);
  const partIII = other === undefined ? undefined : otherLines(cells, other, groupings);
  return {
    cells,
    byGrouping: groupings.map((_, index) =>
      sumOrBlank(partII?.byGrouping[index], partIII?.byGrouping[index]),
    ),
    section245AExpenses: sumOrBlank(partII?.line4, partIII?.line3),
  };
}
