/*
 * Schedule R-1, Apportionment Formula. "Part A ... Complete this part only if
 * the corporation uses the single-sales factor formula"; "Part B ... Complete
 * this part only if the corporation uses the three-factor formula" (the form;
 * "corporation" reads "apportioning business activity" for an individual,
 * ca-100-sched-r-inst-2025::sec::b-individuals::b02). The other part is blank.
 */

import type { BindingFn, FormAccessor } from "../../../defineForm.js";
import { unsupported, type Unsupported } from "../../../types.js";
import type { ScheduleRCaBusiness, ScheduleRCaFilingInfo } from "./filingInfo.js";
import {
  averageValue,
  percentBoxes,
  rentedValue,
  type FactorRow,
  type OwnedPropertyRowName,
  type SalesLines,
  type ScheduleRFigures,
} from "./lines.js";
import type { ScheduleRCa } from "./types.js";

type Info = ScheduleRCaFilingInfo;
type Rule = (form: FormAccessor<ScheduleRCa>, info: Info) => unknown;
export type Bindings = Partial<{ [K in keyof ScheduleRCa]: BindingFn<ScheduleRCa, Info, K> }>;
type Column = "everywhere" | "california";
type PercentPart = "whole" | "decimals";

/* The business of the copy being printed. */
export const businessOf = (info: Info): ScheduleRCaBusiness | undefined =>
  info.scheduleRCaBusinesses?.[info.scheduleRCaCopyIndex ?? 0];

/* The figures of the copy, when its formula is `formula`. */
const figuresFor = (info: Info, formula: ScheduleRFigures["formula"]) => {
  const figures = businessOf(info)?.figures;
  return figures?.formula === formula ? figures : undefined;
};

/* A detail amount: blank when none (the stated amount is absent or 0). */
const detail = (amount: number) => (amount === 0 ? undefined : amount);

/* Column (c) of a total row: its two boxes, blank with no amount, the gap of a bad row. */
const percentPart = (row: FactorRow, part: PercentPart): string | Unsupported | undefined => {
  if (row.share.kind === "gap") return unsupported(row.share.reason);
  return row.share.kind === "percent" ? percentBoxes(row.share.percent)[part] : undefined;
};

/* A printed box that the form gives no amount: blank. */
const blank: Rule = () => undefined;

const partA =
  (pick: (figures: ScheduleRFigures) => unknown): Rule =>
  (_, info) => {
    const figures = figuresFor(info, "single_sales");
    return figures === undefined ? undefined : pick(figures);
  };
const salesA = (line: keyof SalesLines): Rule => partA((figures) => detail(figures.sales[line]));
const partATotal = (column: Column): Rule => partA((figures) => figures.partATotal[column]);
const partAPercent = (part: PercentPart): Rule =>
  partA((figures) => percentPart(figures.partATotal, part));

/*
 * Part A. The printed form has one box in column (b) beside heading "a" and
 * item (i), and one beside heading "b" and item (i); the PDF puts two fields in
 * each. The item's field takes the amount and the heading's stays blank, so
 * the box shows one number (QUESTIONS.md).
 */
const PART_A: Record<string, Rule> = {
  "2.r1.part_a_1_sales_gross_receipts_col_a": salesA("tangibleEverywhere"),
  "2.r1.part_a_1a_sales_to_ca_purchasers_col_b": blank,
  "2.r1.part_a_1a_i_shipped_from_outside_ca_col_b": salesA("shippedFromOutsideToCalifornia"),
  "2.r1.part_a_1a_ii_shipped_from_within_ca_col_b": salesA("shippedFromWithinToCalifornia"),
  "2.r1.part_a_1b_sales_shipped_from_ca_col_b": blank,
  "2.r1.part_a_1b_i_us_government_col_b": salesA("shippedFromCaliforniaToUsGovernment"),
  "2.r1.part_a_1b_ii_purchasers_not_taxable_state_col_b": salesA(
    "shippedFromCaliforniaToUntaxedState",
  ),
  "2.r1.part_a_1c_total_other_gross_receipts_col_a": salesA("otherReceiptsEverywhere"),
  "2.r1.part_a_1c_i_sales_from_services_col_b": salesA("servicesCalifornia"),
  "2.r1.part_a_1c_ii_income_from_intangibles_col_b": salesA("intangiblesCalifornia"),
  "2.r1.part_a_1c_iii_rental_leasing_licensing_col_b": salesA("rentalLeasingCalifornia"),
  "2.r1.part_a_1c_iv_other_gross_receipts_col_b": salesA("otherReceiptsCalifornia"),
  "2.r1.part_a_1d_partnership_llc_sales_col_a": salesA("partnershipEverywhere"),
  "2.r1.part_a_1d_partnership_llc_sales_col_b": salesA("partnershipCalifornia"),
  "2.r1.part_a_1_total_sales_col_a": partATotal("everywhere"),
  "2.r1.part_a_1_total_sales_col_b": partATotal("california"),
  "2.r1.part_a_2_apportionment_percentage_col_c_whole": partAPercent("whole"),
  "2.r1.part_a_2_apportionment_percentage_col_c_decimal": partAPercent("decimals"),
};

const partB =
  (pick: (figures: ScheduleRFigures, business: ScheduleRCaBusiness) => unknown): Rule =>
  (_, info) => {
    const figures = figuresFor(info, "three_factor");
    const business = businessOf(info);
    return figures === undefined || business === undefined ? undefined : pick(figures, business);
  };

/* Part B line 1: one owned row, the average of the year's two values (::e-property-factor::b02). */
const ownedRow = (name: OwnedPropertyRowName, column: Column): Rule =>
  partB((_, business) => detail(averageValue(business.value.property?.[name])[column]));

/* The rented row: eight times the net annual rent (::e-property-factor::b02). */
const rentedRow = (column: Column): Rule =>
  partB((_, business) => detail(rentedValue(business.value.property)[column]));

const PROPERTY_ROWS: Array<[string, OwnedPropertyRowName]> = [
  ["inventory", "inventory"],
  ["buildings", "buildings"],
  ["machinery_equipment", "machineryAndEquipment"],
  ["furniture_fixtures", "furnitureAndFixtures"],
  ["land", "land"],
  ["other_tangible_assets", "otherTangible"],
];

function propertyRules(): Record<string, Rule> {
  const rules: Record<string, Rule> = {};
  for (const [field, name] of PROPERTY_ROWS) {
    rules[`2.r1.part_b_1_property_${field}_col_a`] = ownedRow(name, "everywhere");
    rules[`2.r1.part_b_1_property_${field}_col_b`] = ownedRow(name, "california");
  }
  rules["2.r1.part_b_1_property_rented_col_a"] = rentedRow("everywhere");
  rules["2.r1.part_b_1_property_rented_col_b"] = rentedRow("california");
  return rules;
}

type TotalRow = "property" | "payroll" | "partBSales";

/* A total row of Part B: columns (a), (b) and the two boxes of (c). */
function totalRules(prefix: string, row: TotalRow): Record<string, Rule> {
  return {
    [`${prefix}_col_a`]: partB((figures) => figures[row].everywhere),
    [`${prefix}_col_b`]: partB((figures) => figures[row].california),
    [`${prefix}_col_c_whole`]: partB((figures) => percentPart(figures[row], "whole")),
    [`${prefix}_col_c_decimal`]: partB((figures) => percentPart(figures[row], "decimals")),
  };
}

const salesB = (line: keyof SalesLines): Rule => partB((figures) => detail(figures.sales[line]));

/* Lines 4 and 5: the boxes of the total percent and of the average, or the gap of a factor. */
const averagePart = (value: "totalPercent" | "percent", part: PercentPart): Rule =>
  partB((figures) =>
    figures.partB.kind === "gap"
      ? unsupported(figures.partB.reason)
      : percentBoxes(figures.partB[value])[part],
  );

const PART_B: Record<string, Rule> = {
  ...propertyRules(),
  ...totalRules("2.r1.part_b_1_total_property", "property"),
  ...totalRules("2.r1.part_b_2_total_payroll", "payroll"),
  "2.r1.part_b_3_sales_gross_receipts_col_a": salesB("tangibleEverywhere"),
  "2.r1.part_b_3a_i_shipped_from_outside_ca_col_b": salesB("shippedFromOutsideToCalifornia"),
  "2.r1.part_b_3a_ii_shipped_from_within_ca_col_b": salesB("shippedFromWithinToCalifornia"),
  "2.r1.part_b_3b_i_us_government_col_b": salesB("shippedFromCaliforniaToUsGovernment"),
  "2.r1.part_b_3b_ii_purchasers_not_taxable_state_col_b": salesB(
    "shippedFromCaliforniaToUntaxedState",
  ),
  "2.r1.part_b_3c_total_other_gross_receipts_col_a": salesB("otherReceiptsEverywhere"),
  "2.r1.part_b_3c_total_other_gross_receipts_col_b": salesB("otherReceiptsCaliforniaTotal"),
  ...totalRules("2.r1.part_b_3_total_sales", "partBSales"),
  "2.r1.part_b_4_total_percent_col_c_whole": averagePart("totalPercent", "whole"),
  "2.r1.part_b_4_total_percent_col_c_decimal": averagePart("totalPercent", "decimals"),
  "2.r1.part_b_5_apportionment_percentage_col_c_whole": averagePart("percent", "whole"),
  "2.r1.part_b_5_apportionment_percentage_col_c_decimal": averagePart("percent", "decimals"),
};

export const SCHEDULE_R1 = { ...PART_A, ...PART_B } as Bindings;
