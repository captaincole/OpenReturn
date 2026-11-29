/*
 * The amount lines of Form 8873, each catalog field (without its _dollars or
 * _cents suffix) with the part it belongs to and the value it shows. A line of
 * Part II is blank while line 4b waits; Parts III and IV are blank after a
 * "stop here" (lines 20 and 27). Line 52 also carries its placement gap.
 */

import type { Form8873Copy } from "./figures.js";
import type { CostLines } from "./lines.js";

export type Stage = "part2" | "part3" | "part4" | "line52";
type Pick = (copy: Form8873Copy) => number | undefined;

const p2 = (copy: Form8873Copy) => copy.part2;
const p3 = (copy: Form8873Copy) => copy.part3;
const p4 = (copy: Form8873Copy) => copy.part4;

/* Lines 17a–17h of both columns. */
function costRows(): Array<[string, Stage, Pick]> {
  const rows: Array<[string, keyof CostLines]> = [
    ["17a_inventory_beginning", "line17a"],
    ["17b_purchases", "line17b"],
    ["17c_cost_of_labor", "line17c"],
    ["17d_section_263a_costs", "line17d"],
    ["17e_other_costs", "line17e"],
    ["17f_total", "line17f"],
    ["17g_inventory_end", "line17g"],
    ["17h_subtract_17g", "line17h"],
  ];
  return rows.flatMap(([field, line]): Array<[string, Stage, Pick]> => [
    [`0.line.${field}_col_a`, "part2", (copy) => p2(copy)?.costA[line]],
    [`0.line.${field}_col_b`, "part2", (copy) => p2(copy)?.costB[line]],
  ]);
}

/* Part II (irs-8873-face-2025::sec::face-part-ii::b01, b02). */
const PART_II: Array<[string, Stage, Pick]> = [
  ["0.line.6_sale_ftp_col_a", "part2", (copy) => p2(copy)?.line6],
  ["0.line.7_leased_property_sale_col_b", "part2", (copy) => p2(copy)?.line7],
  ["0.line.8_lease_rental_col_a", "part2", (copy) => p2(copy)?.line8],
  ["0.line.8_lease_rental_col_b", "part2", (copy) => p2(copy)?.line8],
  ["0.line.9_related_services_col_a", "part2", (copy) => p2(copy)?.line9],
  ["0.line.10_leased_services_col_b", "part2", (copy) => p2(copy)?.line10],
  ["0.line.11_lease_services_col_a", "part2", (copy) => p2(copy)?.line11],
  ["0.line.11_lease_services_col_b", "part2", (copy) => p2(copy)?.line11],
  ["0.line.12_engineering_services_col_a", "part2", (copy) => p2(copy)?.line12],
  ["0.line.13_managerial_services_col_a", "part2", (copy) => p2(copy)?.line13],
  ["0.line.14_foreign_economic_processes_col_b", "part2", (copy) => p2(copy)?.line14],
  ["0.line.15_foreign_trading_gross_receipts_col_a", "part2", (copy) => p2(copy)?.line15],
  ["0.line.16_add_lines_7_to_14_col_b", "part2", (copy) => p2(copy)?.line16],
  ...costRows(),
  ["0.line.18_gross_income_col_a", "part2", (copy) => p2(copy)?.line18a],
  ["0.line.18_gross_income_col_b", "part2", (copy) => p2(copy)?.line18b],
  ["0.line.19_other_expenses_col_a", "part2", (copy) => p2(copy)?.line19a],
  ["0.line.19_other_expenses_col_b", "part2", (copy) => p2(copy)?.line19b],
  ["0.line.20_foreign_trade_income_col_a", "part2", (copy) => p2(copy)?.line20],
  ["0.line.21_foreign_sale_leasing_income_col_b", "part2", (copy) => p2(copy)?.line21],
];

/* Part III (face-part-iii::b01, b02); line 28 is a decimal (bindings.ts). */
const PART_III: Array<[string, Stage, Pick]> = [
  ["1.line.22_foreign_trading_gross_receipts", "part3", (copy) => p3(copy)?.line22],
  ["1.line.23a_direct_material_cost", "part3", (copy) => p3(copy)?.line23a],
  ["1.line.23b_direct_labor_cost", "part3", (copy) => p3(copy)?.line23b],
  ["1.line.23c_add_23a_23b", "part3", (copy) => p3(copy)?.line23c],
  ["1.line.24_subtract_23c_from_22", "part3", (copy) => p3(copy)?.line24],
  ["1.line.25_worldwide_gross_receipts", "part3", (copy) => p3(copy)?.line25],
  ["1.line.26a_cost_of_goods_sold", "part3", (copy) => p3(copy)?.line26a],
  ["1.line.26b_other_expenses", "part3", (copy) => p3(copy)?.line26b],
  ["1.line.26c_add_26a_26b", "part3", (copy) => p3(copy)?.line26c],
  ["1.line.27_subtract_26c_from_25", "part3", (copy) => p3(copy)?.line27],
  ["1.line.29_profit_percentage_limitation", "part3", (copy) => p3(copy)?.line29],
  ["1.line.30_fti_marginal_costing", "part3", (copy) => p3(copy)?.line30],
  ["1.line.31_line_30_times_15_percent", "part3", (copy) => p3(copy)?.line31],
  ["1.line.32_fti_full_costing", "part3", (copy) => p3(copy)?.line32],
  ["1.line.33_smaller_of_31_or_32", "part3", (copy) => p3(copy)?.line33],
  ["1.line.34_line_22_times_1_2_percent", "part3", (copy) => p3(copy)?.line34],
  ["1.line.35_line_30_times_30_percent", "part3", (copy) => p3(copy)?.line35],
  ["1.line.36_smallest_of_32_34_35", "part3", (copy) => p3(copy)?.line36],
];

/* Part IV (face-part-iv::b01, b02); line 46 is a decimal (bindings.ts). */
const PART_IV: Array<[string, Stage, Pick]> = [
  ["1.line.37_foreign_trade_income", "part4", (copy) => p4(copy)?.line37],
  ["1.line.38_line_37_times_15_percent", "part4", (copy) => p4(copy)?.line38],
  ["1.line.39_foreign_trading_gross_receipts", "part4", (copy) => p4(copy)?.line39],
  ["1.line.40_line_39_times_1_2_percent", "part4", (copy) => p4(copy)?.line40],
  ["1.line.41_line_38_times_2", "part4", (copy) => p4(copy)?.line41],
  ["1.line.42_smaller_of_40_or_41", "part4", (copy) => p4(copy)?.line42],
  ["1.line.43_foreign_sale_leasing_income", "part4", (copy) => p4(copy)?.line43],
  ["1.line.44_line_43_times_30_percent", "part4", (copy) => p4(copy)?.line44],
  ["1.line.45_greatest_of_33_36_38_42_44", "part4", (copy) => p4(copy)?.line45],
  ["1.line.47_amount_from_line_19", "part4", (copy) => p4(copy)?.line47],
  ["1.line.48_line_46_times_47", "part4", (copy) => p4(copy)?.line48],
  ["1.line.49_add_45_and_48", "part4", (copy) => p4(copy)?.line49],
  ["1.line.50_boycott_bribes_reduction", "part4", (copy) => p4(copy)?.line50],
  ["1.line.51_qualifying_foreign_trade_income", "part4", (copy) => p4(copy)?.line51],
  ["1.line.52_extraterritorial_income_exclusion", "line52", (copy) => p4(copy)?.line52],
];

export const AMOUNT_LINES: ReadonlyArray<[string, Stage, Pick]> = [
  ...PART_II,
  ...PART_III,
  ...PART_IV,
];
