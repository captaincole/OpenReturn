/*
 * The basis table of Part I line 9 (the allocation of what was paid) and of
 * Part III line 7 (the basis of what was sold): one row per land kind,
 * timber row, improvement and mineral right, each with its unit, number of
 * units, cost per unit and total. The total is whole dollars; the cost per
 * unit is the total divided by the number of units, in dollars and cents.
 */

import type {
  TimberLandRow,
  TimberMerchantableRow,
  TimberPropertyBasis,
  TimberUnitRow,
} from "../../facts/index.js";
import { roundDollars, roundToPlaces, sum } from "../../money.js";
import { PER_UNIT_PLACES } from "./format.js";

export interface BasisRow {
  /* The unit column (blank on the land rows, which print "Acre"). */
  unit?: string;
  /* The improvement's own name (line 9f, line 7f). */
  description?: string;
  quantity: number;
  /* Total ÷ quantity; undefined with no quantity. */
  perUnit?: number;
  total: number;
}

export interface BasisRows {
  forestedLand?: BasisRow;
  otherLand?: BasisRow;
  improvedLand?: BasisRow;
  improvedLandDescription: string[];
  merchantable: BasisRow[];
  premerchantable: BasisRow[];
  improvements: BasisRow[];
  mineralRights?: BasisRow;
  /* Line 9h, line 7h: "Add lines 9a through 9g". */
  total: number;
  /* Rows a to c, the land a Part V land account holds. */
  landAcres: number;
  landBasis: number;
}

/* How many rows each list has on the paper form. */
export interface RowCapacity {
  part: string;
  merchantable: number;
  premerchantable: number;
  improvements: number;
}

export const PART_I_CAPACITY: RowCapacity = {
  part: "Part I line 9",
  merchantable: 6,
  premerchantable: 4,
  improvements: 6,
};
export const PART_III_CAPACITY: RowCapacity = {
  part: "Part III line 7",
  merchantable: 12,
  premerchantable: 5,
  improvements: 5,
};

/* The unit rate of a timber account (Part II line 8), or why it has none. */
export type RateOf = (accountSlug: string) => number | { gap: string };

export function basisRow(quantity: number, basis: number, unit?: string): BasisRow {
  const total = roundDollars(basis);
  const perUnit = quantity > 0 ? roundToPlaces(total / quantity, PER_UNIT_PLACES) : undefined;
  return { unit, quantity, total, perUnit };
}

const landRow = (row: TimberLandRow | undefined) =>
  row === undefined ? undefined : basisRow(row.acres, row.basis);

const unitRow = (row: TimberUnitRow) => basisRow(row.quantity, row.basis, row.unit);

/*
 * A merchantable row: its stated basis (every acquisition row, a sale row that
 * names no account), or its account's unit rate times its quantity.
 */
function merchantableRow(row: TimberMerchantableRow, rateOf: RateOf): BasisRow | { gap: string } {
  if (row.basis !== undefined || row.timberAccount === undefined) {
    return basisRow(row.quantity, row.basis ?? 0, row.unit);
  }
  const rate = rateOf(row.timberAccount);
  if (typeof rate !== "number") return rate;
  return basisRow(row.quantity, rate * row.quantity, row.unit);
}

/* A list longer than the paper holds needs an additional sheet, which the engine does not write. */
function overflow(basis: TimberPropertyBasis, capacity: RowCapacity): string | undefined {
  const lists: Array<[string, number, number]> = [
    ["merchantable timber", basis.merchantableTimber?.length ?? 0, capacity.merchantable],
    ["premerchantable timber", basis.premerchantableTimber?.length ?? 0, capacity.premerchantable],
    ["improvement", basis.improvements?.length ?? 0, capacity.improvements],
  ];
  const over = lists.find(([, count, room]) => count > room);
  if (over === undefined) return undefined;
  return `${capacity.part} has ${over[2]} ${over[0]} rows and the item has ${over[1]}; the rest belong on an additional sheet in the format of the form (irs-t-timber-inst-2025::sec::how-to-report-acquisitions::b01), which the engine does not write.`;
}

/* The table of one acquisition or sale, or why it cannot be figured. */
export function basisRows(
  basis: TimberPropertyBasis,
  capacity: RowCapacity,
  rateOf: RateOf,
): BasisRows | { gap: string } {
  const tooMany = overflow(basis, capacity);
  if (tooMany !== undefined) return { gap: tooMany };
  const merchantable = (basis.merchantableTimber ?? []).map((row) => merchantableRow(row, rateOf));
  const gap = merchantable.find((row): row is { gap: string } => "gap" in row);
  if (gap !== undefined) return gap;
  const rows = {
    forestedLand: landRow(basis.forestedLand),
    otherLand: landRow(basis.otherLand),
    improvedLand: landRow(basis.improvedLand),
    improvedLandDescription: basis.improvedLand?.description ?? [],
    merchantable: merchantable as BasisRow[],
    premerchantable: (basis.premerchantableTimber ?? []).map(unitRow),
    improvements: (basis.improvements ?? []).map((row) => ({
      ...unitRow(row),
      description: row.description,
    })),
    mineralRights: basis.mineralRights === undefined ? undefined : unitRow(basis.mineralRights),
  };
  const land = [rows.forestedLand, rows.otherLand, rows.improvedLand];
  const every = [...land, ...rows.merchantable, ...rows.premerchantable, ...rows.improvements];
  return {
    ...rows,
    total: sum(...[...every, rows.mineralRights].map((row) => row?.total)),
    landAcres: sum(...land.map((row) => row?.quantity)),
    landBasis: sum(...land.map((row) => row?.total)),
  };
}

/* The stated basis of every row, cents kept: line 9 must add to line 8 before rounding. */
export function statedBasis(basis: TimberPropertyBasis): number {
  return sum(
    basis.forestedLand?.basis,
    basis.otherLand?.basis,
    basis.improvedLand?.basis,
    ...(basis.merchantableTimber ?? []).map((row) => row.basis),
    ...(basis.premerchantableTimber ?? []).map((row) => row.basis),
    ...(basis.improvements ?? []).map((row) => row.basis),
    basis.mineralRights?.basis,
  );
}
