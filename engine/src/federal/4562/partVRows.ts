/*
 * Form 4562 Part V bindings (lines 24a–41): listed property, the use of each
 * vehicle and the employer's questions. MANUAL EDIT: hand-written, spread into
 * bindings.ts. The figures are partV.ts.
 */

import type { BindingFn } from "../../defineForm.js";
import type { ActivityDepreciation, VehicleUse } from "../../facts/index.js";
import { sum } from "../../money.js";
import { unsupported } from "../../types.js";
import { ISODate, isoDate } from "../../values.js";
import type { Form4562FilingInfo } from "./filingInfo.js";
import type { ListedFigures } from "./listed.js";
import { LISTED_ROWS, partVFigures, VEHICLE_COLUMNS, type PartVFigures } from "./partV.js";
import { activityOf } from "./rows.js";
import type { Form4562 } from "./types.js";

type Bindings = Partial<{ [K in keyof Form4562]: BindingFn<Form4562, Form4562FilingInfo, K> }>;
type AnyBinding = BindingFn<Form4562, Form4562FilingInfo, keyof Form4562>;

const MORE_ROWS =
  "The activity has more than three listed properties on this line; the form has three rows, and the engine writes no attached statement.";
const MORE_VEHICLES =
  "The activity has more than six vehicles for Section B; the form has six columns, and the engine writes no attached statement.";

const depreciationOf = (info: Form4562FilingInfo) => activityOf(info)?.depreciation;
const figuresOf = (info: Form4562FilingInfo): PartVFigures | undefined => {
  const depreciation = depreciationOf(info);
  return depreciation ? partVFigures(depreciation) : undefined;
};
const hasListed = (figures: PartVFigures | undefined) =>
  (figures?.rows26.length ?? 0) + (figures?.rows27.length ?? 0) > 0;

/* A checkbox: checked when the answer is the box's side. */
const box = (answer: boolean | undefined, side: boolean) => (answer === side ? true : undefined);

/* Lines 24a–24c (irs-4562-inst-2025::sec::section-a-2::b01, ::line-24c::b01), filled when the activity has listed property. */
function sectionAAnswers(): Bindings {
  const answer =
    (
      read: (depreciation: ActivityDepreciation) => boolean | undefined,
      side: boolean,
    ): AnyBinding =>
    (_, info) => {
      const depreciation = depreciationOf(info);
      if (!depreciation || !hasListed(figuresOf(info))) return undefined;
      return box(read(depreciation), side) as never;
    };
  const evidence = (depreciation: ActivityDepreciation) => depreciation.listedPropertyEvidence;
  // Line 24b: "If 'Yes,' is the evidence written?"
  const written = (depreciation: ActivityDepreciation) =>
    depreciation.listedPropertyEvidence ? depreciation.listedPropertyEvidenceWritten : undefined;
  return {
    "1.line.24a_evidence_business_use_yes": answer(evidence, true),
    "1.line.24a_evidence_business_use_no": answer(evidence, false),
    "1.line.24b_evidence_written_yes": answer(written, true),
    "1.line.24b_evidence_written_no": answer(written, false),
    "1.line.24c_own": answer((depreciation) => depreciation.aircraft?.own, true),
    "1.line.24c_lease": answer((depreciation) => depreciation.aircraft?.lease, true),
    "1.line.24c_charter": answer((depreciation) => depreciation.aircraft?.charter, true),
  } as Bindings;
}

/* The columns of a line 26 or 27 row; a row's gap is its basis and deduction's. */
const LISTED_CELLS: Record<string, (row: ListedFigures) => unknown> = {
  type: (row) => row.asset.description,
  date_placed_in_service: (row) => ISODate.usSlash(isoDate(row.asset.placedInService)),
  business_use_percent: (row) => `${row.usePercent}`,
  cost: (row) => row.cost,
  basis: (row) => (row.gap ? unsupported(row.gap) : row.basis),
  recovery_period: (row) => (row.years === undefined ? undefined : `${row.years} yrs.`),
  method_convention: (row) => row.methodConvention,
  depreciation: (row) => (row.gap ? unsupported(row.gap) : row.depreciation),
};

/* The columns a vehicle deducted on another form fills (partV.ts). */
const COLUMNS_A_TO_C = ["type", "date_placed_in_service", "business_use_percent"];

function listedRows(line: "26" | "27"): Bindings {
  const all: Record<string, (row: ListedFigures) => unknown> =
    line === "26"
      ? {
          ...LISTED_CELLS,
          elected_section_179: (row: ListedFigures) =>
            row.section179 > 0 ? row.section179 : undefined,
        }
      : LISTED_CELLS;
  const cells = Object.fromEntries(
    Object.entries(all).map(([column, read]) => [
      column,
      (row: ListedFigures) =>
        row.columnsAToCOnly && !COLUMNS_A_TO_C.includes(column) ? undefined : read(row),
    ]),
  );
  const out: Record<string, AnyBinding> = {};
  for (let index = 0; index < LISTED_ROWS; index++) {
    for (const [column, read] of Object.entries(cells)) {
      out[`1.line.${line}_row${index + 1}_${column}`] = (_, info) => {
        const figures = figuresOf(info);
        const rows = line === "26" ? figures?.rows26 : figures?.rows27;
        if (!rows) return undefined;
        if (rows.length > LISTED_ROWS) return unsupported(MORE_ROWS) as never;
        const row = rows[index];
        return (row === undefined ? undefined : read(row)) as never;
      };
    }
  }
  return out as Bindings;
}

/* A Part V total: unsupported with a row's gap. */
const total =
  (read: (figures: PartVFigures) => number | undefined): AnyBinding =>
  (_, info) => {
    const figures = figuresOf(info);
    if (!figures || !hasListed(figures)) return undefined;
    return (figures.gap ? unsupported(figures.gap) : read(figures)) as never;
  };

/* Lines 30–36 for the index-th vehicle of Section B (irs-4562-inst-2025::sec::section-b-2::b01). */
function vehicleColumn(index: number): Bindings {
  const cell =
    (read: (use: VehicleUse) => unknown): AnyBinding =>
    (_, info) => {
      const vehicles = figuresOf(info)?.vehicles ?? [];
      if (vehicles.length > VEHICLE_COLUMNS) return unsupported(MORE_VEHICLES) as never;
      const use = vehicles[index]?.asset.vehicleUse;
      return (use === undefined ? undefined : read(use)) as never;
    };
  const column = index + 1;
  return {
    [`1.line.30_vehicle${column}_business_miles`]: cell((use) => use.businessMiles),
    [`1.line.31_vehicle${column}_commuting_miles`]: cell((use) => use.commutingMiles),
    [`1.line.32_vehicle${column}_personal_miles`]: cell((use) => use.personalMiles),
    // Line 33: "Add lines 30 through 32."
    [`1.line.33_vehicle${column}_total_miles`]: cell((use) =>
      sum(use.businessMiles, use.commutingMiles, use.personalMiles),
    ),
    [`1.line.34_vehicle${column}_yes`]: cell((use) => box(use.availableOffDuty, true)),
    [`1.line.34_vehicle${column}_no`]: cell((use) => box(use.availableOffDuty, false)),
    [`1.line.35_vehicle${column}_yes`]: cell((use) => box(use.usedByOwnerOrRelated, true)),
    [`1.line.35_vehicle${column}_no`]: cell((use) => box(use.usedByOwnerOrRelated, false)),
    [`1.line.36_vehicle${column}_yes`]: cell((use) => box(use.anotherVehicleAvailable, true)),
    [`1.line.36_vehicle${column}_no`]: cell((use) => box(use.anotherVehicleAvailable, false)),
  } as Bindings;
}

/*
 * Lines 37–41: "Questions for Employers Who Provide Vehicles for Use by Their
 * Employees", answered when a vehicle of the activity is provided to employees.
 */
function sectionC(): Bindings {
  const question =
    (
      key: keyof NonNullable<ActivityDepreciation["employerVehicleAnswers"]>,
      side: boolean,
    ): AnyBinding =>
    (_, info) => {
      const depreciation = depreciationOf(info);
      const employer = (depreciation?.assets ?? []).some(
        (asset) => asset.listedProperty && asset.providedToEmployees,
      );
      if (!employer) return undefined;
      return box(depreciation?.employerVehicleAnswers?.[key], side) as never;
    };
  const pair = (line: number, key: Parameters<typeof question>[0]) => ({
    [`2.line.${line}_yes`]: question(key, true),
    [`2.line.${line}_no`]: question(key, false),
  });
  return {
    ...pair(37, "writtenPolicyNoPersonalUse"),
    ...pair(38, "writtenPolicyCommutingOnly"),
    ...pair(39, "allUseTreatedAsPersonal"),
    ...pair(40, "moreThanFiveVehiclesWithRecords"),
    ...pair(41, "qualifiedDemonstrationUse"),
  } as Bindings;
}

export function partVBindings(): Bindings {
  const vehicles = Object.assign(
    {},
    ...Array.from({ length: VEHICLE_COLUMNS }, (_, index) => vehicleColumn(index)),
  ) as Bindings;
  return {
    ...sectionAAnswers(),
    // Line 25 (irs-4562-inst-2025::sec::line-25::b02): "your total special depreciation allowance for all qualified listed property".
    "1.line.25_special_depreciation_allowance": total((figures) => figures.line25),
    ...listedRows("26"),
    ...listedRows("27"),
    // Line 28: "Add amounts in column (h), lines 25 through 27."
    "1.line.28_total_listed_depreciation": total((figures) => figures.line28),
    // Line 29: "Add amounts in column (i), line 26."
    "1.line.29_total_section_179_listed": total((figures) => figures.line29),
    ...vehicles,
    ...sectionC(),
  } as Bindings;
}
