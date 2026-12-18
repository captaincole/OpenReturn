/*
 * Form 7205, Energy Efficient Commercial Buildings Deduction (Rev. December
 * 2023, with the December 2025 instructions), for an individual building owner
 * or designer: the header boxes, Part I and Part II for each building row
 * (lines.ts, from the facts in figures.ts), line 3, Part III and Part IV.
 * Line 3 also reaches Schedule C line 27a or Schedule E line 19, and an
 * owner's EECBP basis goes down by it (facts/kinds/activitiesOnReturn.ts).
 */

import { defineForm, type BindingFn, type FormatterFn } from "../../defineForm.js";
import { roundDollars, wholePart } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { SSN } from "../../values.js";
import { printedDate } from "../4797/dates.js";
import { namesOnReturn } from "../returnNames.js";
import { FORM_ROWS, rowGap, type BuildingRow } from "./figures.js";
import type { Form7205FilingInfo } from "./filingInfo.js";
import { line3Of, PER_FOOT_PLACES } from "./lines.js";
import type { Form7205 } from "./types.js";

type Value = string | number | boolean | Unsupported | undefined;
type Cell = (row: BuildingRow) => Value;
type Fn = (form: unknown, info: Form7205FilingInfo) => Value;
type Bindings = Partial<{ [K in keyof Form7205]: BindingFn<Form7205, Form7205FilingInfo, K> }>;
type Formatters = Partial<{ [K in keyof Form7205]: FormatterFn<Form7205[K]> }>;

const ROW_LETTERS = ["a", "b", "c", "d"] as const;
const CENTS = 100;

/* A per-square-foot amount or a percent with two places: 1.1 prints "1.10". */
export function twoPlacesText(value: number): string {
  const hundredths = roundDollars(value * CENTS);
  const whole = wholePart(hundredths / CENTS);
  return `${whole}.${String(hundredths - whole * CENTS).padStart(PER_FOOT_PLACES, "0")}`;
}

const MIXED_BOX_GAP =
  'The building facts claim both as the building owner and as a designer: "Check only one status" (irs-7205-inst-2025::sec::who-is-claiming-the-deduction::b01).';

const copyOf = (info: Form7205FilingInfo) => info.form7205CopyIndex ?? 0;

/* This copy's rows: four to a form, in the order recorded (figures.ts form7205CopyCount). */
const rowsOf = (info: Form7205FilingInfo) =>
  (info.form7205?.rows ?? []).slice(copyOf(info) * FORM_ROWS, (copyOf(info) + 1) * FORM_ROWS);

/* A header box: checked for the status every row claims as; blank with no row. */
function claimantBox(
  info: Form7205FilingInfo,
  box: "owner" | "designer",
): boolean | Unsupported | undefined {
  const rows = rowsOf(info);
  if (rows.length === 0) return undefined;
  const claimant = info.form7205?.claimant;
  return claimant === undefined ? unsupported(MIXED_BOX_GAP) : claimant === box;
}

/* Column 1(a): "the name, street address, city or town, state, and ZIP code" (part-i-building-and-eep-information::b01). */
function addressOf(row: BuildingRow): string {
  const { name, street, city, state, zip } = row.value.building;
  const place = `${street}, ${city}, ${state} ${zip}`;
  return name ? `${name}, ${place}` : place;
}

/*
 * Column 1(c): "Enter the appropriate percentage (rounded to two decimal
 * places)" (part-i-building-and-eep-information::b01). The widget holds five
 * characters, so it takes the number with no percent sign ("41.37").
 */
const percentText = (row: BuildingRow) => twoPlacesText(row.value.savingsPercent);

/* Column 2(k), or the reason the row cannot be claimed on the 2025 form or its increased amount cannot be figured. */
function deductionCell(row: BuildingRow): Value {
  const gap = rowGap(row);
  return gap ? unsupported(gap) : row.figures.deduction;
}

const PART_I: ReadonlyArray<[string, Cell]> = [
  ["address_col_a", addressOf],
  ["date_placed_in_service_col_b", (row) => printedDate(row.value.placedInService)],
  ["energy_savings_pct_col_c", percentText],
  ["increased_amount_met_col_d", (row) => row.value.increasedAmountCriteriaMet],
  ["qualified_retrofit_plan_col_e", (row) => row.value.retrofitPlan],
  ["amount_per_sq_ft_col_f", (row) => row.figures.potentialPerFoot],
  ["square_footage_col_g", (row) => row.figures.squareFootage],
  ["potential_deduction_col_h", (row) => row.figures.potentialDeduction],
];

const PART_II: ReadonlyArray<[string, Cell]> = [
  ["prior_years_claimed_col_a", (row) => row.figures.priorPerFoot],
  ["max_less_prior_col_b", (row) => row.figures.maximumLessPrior],
  ["greater_or_equal_col_c", (row) => row.figures.atLeastPotential],
  ["amount_from_1h_col_d", (row) => row.figures.fromColumnH],
  ["less_than_col_e", (row) => row.figures.lessThanPotential],
  ["2b_times_1g_col_f", (row) => row.figures.remainingTimesFootage],
  ["eep_cost_col_g", (row) => row.figures.cost],
  ["greater_of_d_or_f_col_h", (row) => row.figures.greaterOfDOrF],
  ["lesser_of_g_or_h_col_i", (row) => row.figures.lesserOfGOrH],
  ["designer_allocation_col_j", (row) => row.figures.designerAllocation],
  ["section_179d_deduction_col_k", deductionCell],
];

const PART_III: ReadonlyArray<[string, Cell]> = [
  ["certifier_name_col_a", (row) => row.value.certifier.name],
  ["certification_date_col_b", (row) => printedDate(row.value.certifier.date)],
  ["certifier_employer_col_c", (row) => row.value.certifier.employer],
  ["certifier_address_col_d", (row) => row.value.certifier.address],
];

/* Part IV: "Complete this section only if you checked the Designer box" (part-iv-designer-allocation::b01). */
const PART_IV: ReadonlyArray<[string, Cell]> = [
  ["identified_owner_col_a", (row) => row.value.allocation?.identifiedOwner],
  [
    "allocation_date_col_b",
    (row) => row.value.allocation && printedDate(row.value.allocation.date),
  ],
  ["owner_rep_name_col_c", (row) => row.value.allocation?.representativeName],
  ["owner_rep_address_col_d", (row) => row.value.allocation?.representativeAddress],
];

const TABLES: ReadonlyArray<[string, ReadonlyArray<[string, Cell]>]> = [
  ["1", PART_I],
  ["2", PART_II],
  ["4", PART_III],
  ["5", PART_IV],
];

/* Rows A to D of each table: the claimed rows, in the order recorded. */
function rowBindings(): Record<string, Fn> {
  const out: Record<string, Fn> = {};
  for (const [line, cells] of TABLES) {
    ROW_LETTERS.forEach((letter, index) => {
      for (const [column, cell] of cells) {
        out[`0.line.${line}_row_${letter}_${column}`] = (_, info) => {
          const row = rowsOf(info)[index];
          return row === undefined ? undefined : cell(row);
        };
      }
    });
  }
  return out;
}

/*
 * Line 3: column 2(k) of every row; blank with none; the gap of a form the
 * engine cannot fill. With more than one form, "complete line 3 on only one
 * form. That line 3 amount should include the combined total of all
 * properties reported on all Forms 7205" (irs-7205-inst-2025::sec::line-3::b01):
 * the first copy holds it, the others leave it blank. A row that waits for
 * its Form 7220 or its installation date is not listed yet, so the total
 * waits with it.
 */
function line3(info: Form7205FilingInfo): number | Unsupported | undefined {
  const figures = info.form7205;
  if (figures === undefined || figures.rows.length === 0 || copyOf(info) > 0) return undefined;
  if (figures.gap !== undefined) return unsupported(figures.gap);
  if (figures.waits) return undefined;
  return line3Of(figures.rows.map((row) => row.figures));
}

const twoPlaces: FormatterFn<number> = (value) => twoPlacesText(value);
const PER_FOOT_COLUMNS = [
  "1_row_%_amount_per_sq_ft_col_f",
  "2_row_%_prior_years_claimed_col_a",
  "2_row_%_max_less_prior_col_b",
];

/* Columns 1(f), 2(a) and 2(b) keep their cents ("$1.03"); the default formatter prints whole dollars. */
const perFootFormatters = Object.fromEntries(
  PER_FOOT_COLUMNS.flatMap((pattern) =>
    ROW_LETTERS.map((letter) => [`0.line.${pattern.replace("%", letter)}`, twoPlaces]),
  ),
);

export function register(): void {
  defineForm<Form7205, Form7205FilingInfo>("form-7205", {
    bindings: {
      "0.header.taxpayer_name": (_, info) => namesOnReturn(info),
      // A joint return shows the SSN listed first on Form 1040, the taxpayer's.
      "0.header.identifying_number": (_, info) => info.taxpayerSSN,
      "0.header.claiming_as_building_owner": (_, info) => claimantBox(info, "owner"),
      "0.header.claiming_as_designer": (_, info) => claimantBox(info, "designer"),
      ...(rowBindings() as Bindings),
      "0.line.3_total_section_179d_deduction": (_, info) => line3(info),
    },
    formatters: {
      // The SSN widget keeps the dashes.
      "0.header.identifying_number": (value) =>
        SSN.format(value as Parameters<typeof SSN.format>[0]),
      ...(perFootFormatters as Formatters),
    },
  });
}
