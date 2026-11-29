/*
 * The boxes of the basis tables: Part I line 9 and Part III line 7. Each row
 * group is data (its field names and how many rows the paper has) plus one
 * function, rowBindings, that fills a row.
 */

import type { BasisRow, BasisRows } from "./basisRows.js";
import { each, lineAt, rowBindings, type Binding, type Bindings, type UnitsAs } from "./cells.js";

/* One basis table's field names on the paper. */
export interface BasisTableNames {
  forestedLand: string;
  otherLand: string;
  improvedLand: string;
  /* The two description boxes of the improved land row. */
  improvedLandDescription: [string, string];
  merchantable: (row: number) => string;
  merchantableRows: number;
  premerchantable: (row: number) => string;
  premerchantableRows: number;
  improvement: (row: number) => string;
  improvementRows: number;
  mineralRights: string;
  total: string;
  /* "cost_per_unit" (Part I) or "basis_per_unit" (Part III). */
  perUnit: string;
  unitsAs: UnitsAs;
}

const landNames = (prefix: string, perUnit: string) => ({
  units: `${prefix}_units`,
  perUnit: `${prefix}_${perUnit}`,
  total: `${prefix}_total_basis`,
});

const unitNames = (prefix: string, perUnit: string) => ({
  unit: `${prefix}_unit`,
  ...landNames(prefix, perUnit),
});

/* Every box of one basis table, read from the copy's item through `rowsOf`. */
export function basisTableBindings(
  names: BasisTableNames,
  rowsOf: (read: (rows: BasisRows) => unknown) => Binding,
): Bindings {
  const row = (
    prefix: string,
    pick: (rows: BasisRows) => BasisRow | undefined,
    withUnit: boolean,
  ) =>
    rowBindings(
      withUnit ? unitNames(prefix, names.perUnit) : landNames(prefix, names.perUnit),
      pick,
      rowsOf,
      names.unitsAs,
    );
  const listRow = (prefix: string, pick: (rows: BasisRows) => BasisRow | undefined) =>
    row(prefix, pick, true);
  return {
    ...row(names.forestedLand, (rows) => rows.forestedLand, false),
    ...row(names.otherLand, (rows) => rows.otherLand, false),
    ...row(names.improvedLand, (rows) => rows.improvedLand, false),
    [names.improvedLandDescription[0]]: rowsOf((rows) => lineAt(rows.improvedLandDescription, 0)),
    [names.improvedLandDescription[1]]: rowsOf((rows) => lineAt(rows.improvedLandDescription, 1)),
    ...each(names.merchantableRows, (index) =>
      listRow(names.merchantable(index), (rows) => rows.merchantable[index]),
    ),
    ...each(names.premerchantableRows, (index) =>
      listRow(names.premerchantable(index), (rows) => rows.premerchantable[index]),
    ),
    ...each(names.improvementRows, (index) => ({
      ...listRow(names.improvement(index), (rows) => rows.improvements[index]),
      [`${names.improvement(index)}_description`]: rowsOf(
        (rows) => rows.improvements[index]?.description,
      ),
    })),
    ...row(names.mineralRights, (rows) => rows.mineralRights, true),
    [names.total]: rowsOf((rows) => rows.total),
  };
}

/* Part I line 9 (irs-t-timber-face-2025::sec::face-part-i::b01, b02). */
export const PART_I_TABLE: BasisTableNames = {
  forestedLand: "0.part1.9a_forested_land",
  otherLand: "0.part1.9b_other_unimproved_land",
  improvedLand: "0.part1.9c_improved_land",
  improvedLandDescription: [
    "0.part1.9c_improved_land_description_1",
    "0.part1.9c_improved_land_description_2",
  ],
  merchantable: (row) => `0.part1.9d_merchantable_timber_${row + 1}`,
  merchantableRows: 6,
  premerchantable: (row) => `0.part1.9e_premerchantable_timber_${row + 1}`,
  premerchantableRows: 4,
  improvement: (row) => `0.part1.9f_improvement_${row + 1}`,
  improvementRows: 6,
  mineralRights: "0.part1.9g_mineral_rights",
  total: "0.part1.9h_total_cost_or_basis",
  perUnit: "cost_per_unit",
  unitsAs: "number",
};

/* Part III line 7 (irs-t-timber-face-2025::sec::face-part-iii::b01, b02). */
export const PART_III_TABLE: BasisTableNames = {
  forestedLand: "2.part3.7a_forested_land",
  otherLand: "2.part3.7b_nonforested_land",
  improvedLand: "2.part3.7c_improved_land",
  improvedLandDescription: [
    "2.part3.7c_improved_land_description_1",
    "2.part3.7c_improved_land_description_2",
  ],
  merchantable: (row) => `2.part3.7d_row${row + 1}_merchantable_timber`,
  merchantableRows: 12,
  premerchantable: (row) => `2.part3.7e_row${row + 1}_premerchantable_timber`,
  premerchantableRows: 5,
  improvement: (row) => `2.part3.7f_row${row + 1}_improvement`,
  improvementRows: 5,
  mineralRights: "2.part3.7g_mineral_rights",
  total: "2.part3.7h_total_cost_or_basis",
  perUnit: "basis_per_unit",
  unitsAs: "text",
};
