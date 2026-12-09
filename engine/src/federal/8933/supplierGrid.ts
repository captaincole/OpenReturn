/*
 * The supplier table of Schedule B line 10, Schedule C line 20 and Schedule F
 * line 8, written once: a row for each owner (A to D) and a Total row; for
 * each of three suppliers the metric tons delivered and stored (or utilized),
 * columns (b) to (g); then "(h) ... (add columns (b), (d), and (f))", "(i)
 * ... (add columns (c), (e), and (g))", the nonqualified carbon oxide of all
 * other suppliers in (j) and (k), "(l) ... (add columns (h) and (j))" and
 * "(m) ... (add columns (i) and (k))" (irs-8933-schb-face-2025::sec::face-part-iii-2::b01,
 * irs-8933-schc-face-2025::sec::face-part-iii::b02, irs-8933-schf-face-2025::sec::face-part-i-2::b02).
 * The three schedules differ only in their keys (GridKeys).
 */

import type { CarbonOxideDelivery, CarbonOxideSiteOwner } from "../../facts/index.js";
import { sumOrBlank } from "../../money.js";
import { unsupported } from "../../types.js";
import { gapCells, percentText, tonsText, type Cells } from "./cells.js";

export const OWNER_ROWS = ["a", "b", "c", "d"];
export const SUPPLIER_COLUMNS = ["i", "ii", "iii"];
/* Columns (b), (d), (f) hold the tons delivered; (c), (e), (g) the tons stored or utilized. */
const DELIVERED_COLUMNS = ["b", "d", "f"];
const USED_COLUMNS = ["c", "e", "g"];
const TOTAL_ROW = "total";

export interface GridKeys {
  /* The key before the row: "1.line.10_". */
  prefix: string;
  /* The key of supplier (i), (ii) or (iii)'s name over its columns. */
  supplierName: (column: string) => string;
  /* Column (a)'s word after the row: "disposal_site_owner". */
  owner: string;
  /* The word of the second column of each pair: "stored" or "utilized". */
  used: string;
  /* The word of columns (l) and (m): "all_suppliers" or "all". */
  all: string;
}

const OVERFLOW_GAP = (what: string) =>
  `More than ${what} go on an attached schedule (irs-8933-inst-2025::sec::instructions-for-schedules-a::b01), which the engine does not write, so the table's totals would leave them out.`;

/* One row's numbers: the three pairs, then (h) to (m). */
function rowFigures(
  deliveries: Array<CarbonOxideDelivery | undefined>,
  other?: CarbonOxideDelivery,
) {
  const delivered = sumOrBlank(...deliveries.map((each) => each?.delivered));
  const used = sumOrBlank(...deliveries.map((each) => each?.used));
  return {
    pairs: deliveries,
    h: delivered,
    i: used,
    j: other?.delivered,
    k: other?.used,
    l: sumOrBlank(delivered, other?.delivered),
    m: sumOrBlank(used, other?.used),
  };
}

type RowFigures = ReturnType<typeof rowFigures>;

function rowCells(keys: GridKeys, row: string, figures: RowFigures): Cells {
  const at = (rest: string) => `${keys.prefix}${row}_${rest}`;
  const cells: Cells = {};
  figures.pairs.forEach((pair, index) => {
    const supplier = SUPPLIER_COLUMNS[index]!;
    cells[at(`supplier_${supplier}_delivered_col_${DELIVERED_COLUMNS[index]}`)] = tonsText(
      pair?.delivered,
    );
    cells[at(`supplier_${supplier}_${keys.used}_col_${USED_COLUMNS[index]}`)] = tonsText(
      pair?.used,
    );
  });
  return {
    ...cells,
    [at("qualified_delivered_col_h")]: tonsText(figures.h),
    [at(`qualified_${keys.used}_col_i`)]: tonsText(figures.i),
    [at("nonqualified_delivered_col_j")]: tonsText(figures.j),
    [at(`nonqualified_${keys.used}_col_k`)]: tonsText(figures.k),
    [at(`${keys.all}_delivered_col_l`)]: tonsText(figures.l),
    [at(`${keys.all}_${keys.used}_col_m`)]: tonsText(figures.m),
  };
}

/*
 * Line 1 of Schedules B and C: "Provide information about each owner",
 * rows A to D: (i) the owner, (ii) address, (iii) EIN, (iv) operating
 * interest (%). `nameKey` is the word of column (i).
 */
export function siteOwnerRows(
  prefix: string,
  nameKey: string,
  owners: CarbonOxideSiteOwner[],
): Cells {
  const cells: Cells = {};
  owners.slice(0, OWNER_ROWS.length).forEach((owner, index) => {
    const row = `${prefix}row_${OWNER_ROWS[index]}_`;
    cells[`${row}${nameKey}`] = owner.name;
    cells[`${row}owner_address`] = owner.address;
    cells[`${row}owner_ein`] = owner.ein;
    cells[`${row}operating_interest_pct`] = percentText(owner.operatingInterestPercent);
  });
  return cells;
}

/* All Total-row keys of a supplier table (columns b through m). */
export function totalRowKeys(keys: GridKeys): string[] {
  const at = (rest: string) => `${keys.prefix}${TOTAL_ROW}_${rest}`;
  const supplierCols = SUPPLIER_COLUMNS.flatMap((supplier, index) => [
    at(`supplier_${supplier}_delivered_col_${DELIVERED_COLUMNS[index]}`),
    at(`supplier_${supplier}_${keys.used}_col_${USED_COLUMNS[index]}`),
  ]);
  return [
    ...supplierCols,
    at("qualified_delivered_col_h"),
    at(`qualified_${keys.used}_col_i`),
    at("nonqualified_delivered_col_j"),
    at(`nonqualified_${keys.used}_col_k`),
    at(`${keys.all}_delivered_col_l`),
    at(`${keys.all}_${keys.used}_col_m`),
  ];
}

/* Total-row stored/utilized keys (columns i and m, plus any supplier column matching `predicate`). */
export function usedTotalKeys(
  keys: GridKeys,
  owners: CarbonOxideSiteOwner[],
  predicate: (delivery: CarbonOxideDelivery) => boolean,
): string[] {
  const at = (rest: string) => `${keys.prefix}${TOTAL_ROW}_${rest}`;
  const out = [at(`qualified_${keys.used}_col_i`), at(`${keys.all}_${keys.used}_col_m`)];
  SUPPLIER_COLUMNS.forEach((supplier, index) => {
    const matches = owners.some((owner) => {
      const delivery = owner.deliveries[index];
      return delivery !== undefined && predicate(delivery);
    });
    if (matches) out.push(at(`supplier_${supplier}_${keys.used}_col_${USED_COLUMNS[index]}`));
  });
  return out;
}

/* Horizontal total keys (h), (i), (l), (m) of one owner row. */
function rowHorizontalTotalKeys(keys: GridKeys, row: string): string[] {
  const at = (rest: string) => `${keys.prefix}${row}_${rest}`;
  return [
    at("qualified_delivered_col_h"),
    at(`qualified_${keys.used}_col_i`),
    at(`${keys.all}_delivered_col_l`),
    at(`${keys.all}_${keys.used}_col_m`),
  ];
}

/* The supplier names over the columns, the owner rows and the Total row. */
export function supplierGridCells(
  keys: GridKeys,
  supplierNames: string[],
  owners: CarbonOxideSiteOwner[],
): Cells {
  const columns = SUPPLIER_COLUMNS.length;
  const supplierOverflow =
    supplierNames.length > columns || owners.some((owner) => owner.deliveries.length > columns);
  const ownerOverflow = owners.length > OWNER_ROWS.length;
  const overflow =
    ownerOverflow || supplierOverflow
      ? unsupported(OVERFLOW_GAP("four owners or three suppliers"))
      : undefined;
  const rows = owners.map((owner) =>
    rowFigures(
      SUPPLIER_COLUMNS.map((_, index) => owner.deliveries[index]),
      owner.nonqualified,
    ),
  );
  const pick = (index: number, side: "delivered" | "used") =>
    sumOrBlank(...rows.map((row) => row.pairs[index]?.[side]));
  const totalPairs = SUPPLIER_COLUMNS.map((_, index) =>
    pick(index, "delivered") === undefined
      ? undefined
      : { delivered: pick(index, "delivered") ?? 0, used: pick(index, "used") ?? 0 },
  );
  const totalOther = sumOrBlank(...rows.map((row) => row.j));
  const total = rowFigures(
    totalPairs,
    totalOther === undefined
      ? undefined
      : { delivered: totalOther, used: sumOrBlank(...rows.map((row) => row.k)) ?? 0 },
  );
  const cells: Cells = {};
  supplierNames.slice(0, columns).forEach((name, index) => {
    cells[keys.supplierName(SUPPLIER_COLUMNS[index]!)] = name;
  });
  owners.slice(0, OWNER_ROWS.length).forEach((owner, index) => {
    const row = `row_${OWNER_ROWS[index]}`;
    cells[`${keys.prefix}${row}_${keys.owner}_col_a`] = owner.name;
    Object.assign(cells, rowCells(keys, row, rows[index]!));
    if (supplierOverflow && overflow !== undefined) {
      Object.assign(cells, gapCells(rowHorizontalTotalKeys(keys, row), overflow));
    }
  });
  const totals = rowCells(keys, TOTAL_ROW, total);
  return { ...cells, ...(overflow ? gapCells(Object.keys(totals), overflow) : totals) };
}
