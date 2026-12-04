/*
 * Form 4562 Part V for one activity: the rows of lines 26 and 27, the totals
 * of lines 25, 28 and 29, the vehicles of Section B and the answers of
 * Sections A and C. Lines 28 and 29 go to lines 21 and 7.
 */

import type {
  ActivityDepreciation,
  DepreciableAsset,
  ScopedDepreciation,
  VehicleOnOtherForm,
} from "../../facts/index.js";
import { roundDollars, roundToPlaces, sum, sumOrBlank } from "../../money.js";
import { withAllowedSection179 } from "./eligibility.js";
import { isVehicle, listedFigures, type ListedFigures } from "./listed.js";

/* The form prints three rows on line 26, three on line 27 and six vehicle columns in Section B. */
export const LISTED_ROWS = 3;
export const VEHICLE_COLUMNS = 6;

export interface PartVFigures {
  rows26: ListedFigures[];
  rows27: ListedFigures[];
  /* Section B, in the order of Section A: the vehicles not excused by a Section C "Yes". */
  vehicles: ListedFigures[];
  /* Line 25: blank with no special allowance. */
  line25: number | undefined;
  /* Line 28: blank with no listed property; undefined while a row waits. */
  line28: number | undefined;
  /* Line 29: blank with no section 179 cost on line 26. */
  line29: number | undefined;
  /* The first row's gap: line 28 cannot be figured. */
  gap?: string;
  /* A row, or an answer of Sections A to C, waits. */
  waits: boolean;
  /* The answers of Sections A to C that the form needs and the activity does not state. */
  missingAnswers: string[];
}

/* irs-4562-inst-2025::sec::lines-26-and-27::b03: "Automobiles and other vehicles" first, then other listed property. */
const vehiclesFirst = (rows: ListedFigures[]) => [
  ...rows.filter((row) => isVehicle(row.asset)),
  ...rows.filter((row) => !isVehicle(row.asset)),
];

/*
 * irs-4562-inst-2025::sec::section-b-2::b01: lines 30–36 for each vehicle of
 * Section A, except a vehicle used by employees for which a line 37–41
 * question is answered "Yes".
 */
function excusedBySectionC(asset: DepreciableAsset, depreciation: ActivityDepreciation): boolean {
  const answers = depreciation.employerVehicleAnswers;
  if (!asset.providedToEmployees || answers === undefined) return false;
  return Object.values(answers).some((answer) => answer === true);
}

const PERCENT = 100;
const PERCENT_PLACES = 2;
const MORE_THAN_HALF = 50;

/*
 * A vehicle deducted on another form (a farm's): "For any vehicle for which
 * you are using the standard mileage rate or deducting lease expense, complete
 * only 24a, 24b, columns (a) through (c) of Section A, all of Section B, and
 * Section C if applicable" (irs-4562-face-2025, Part V). Column (c) is the
 * business miles over the total miles of Section B.
 */
function otherFormRow(vehicle: VehicleOnOtherForm): ListedFigures {
  const use = vehicle.use;
  const total = use ? sum(use.businessMiles, use.commutingMiles, use.personalMiles) : 0;
  const usePercent =
    use && total > 0 ? roundToPlaces((use.businessMiles / total) * PERCENT, PERCENT_PLACES) : 0;
  const asset: DepreciableAsset = {
    description: vehicle.description ?? "",
    placedInService: vehicle.placedInService ?? "",
    cost: 0,
    recoveryClass: "5_year",
    method: "SL",
    convention: "HY",
    listedProperty: true,
    listedPropertyType: "other_vehicle",
    vehicleUse: use,
  };
  return {
    asset,
    line: usePercent > MORE_THAN_HALF ? "26" : "27",
    usePercent,
    cost: 0,
    basis: undefined,
    years: undefined,
    methodConvention: "",
    specialAllowance: undefined,
    depreciation: undefined,
    section179: 0,
    waits: false,
    columnsAToCOnly: true,
  };
}

/* The Section A, B and C answers the activity's listed property needs and lacks. */
function missingAnswersOf(
  depreciation: ScopedDepreciation,
  listed: DepreciableAsset[],
  vehicles: ListedFigures[],
): string[] {
  const missing: string[] = [];
  const other = depreciation.vehiclesOnOtherForm;
  // A vehicle deduction with no vehicle listed, or a vehicle without its columns (a) and (b).
  if (other !== undefined && other.length === 0) missing.push("lines 30–36");
  if ((other ?? []).some((vehicle) => !vehicle.description || !vehicle.placedInService))
    missing.push("columns (a) and (b)");
  if (depreciation.listedPropertyEvidence === undefined) missing.push("line 24a");
  if (
    depreciation.listedPropertyEvidence &&
    depreciation.listedPropertyEvidenceWritten === undefined
  )
    missing.push("line 24b");
  const employer = listed.some((asset) => asset.providedToEmployees && isVehicle(asset));
  if (employer && depreciation.employerVehicleAnswers === undefined) missing.push("lines 37–41");
  if (vehicles.some((row) => row.asset.vehicleUse === undefined)) missing.push("lines 30–36");
  return missing;
}

/* Part V for one activity's depreciation answers; undefined rows and totals with no listed property. */
export function partVFigures(stated: ScopedDepreciation | undefined): PartVFigures {
  // Column (i) takes only an election the law allows (a rental's, eligibility.ts).
  const depreciation = stated && withAllowedSection179(stated);
  const listed = (depreciation?.assets ?? []).filter((asset) => asset.listedProperty);
  const otherForm = (depreciation?.vehiclesOnOtherForm ?? []).map(otherFormRow);
  const rows = vehiclesFirst([...listed.map(listedFigures), ...otherForm]);
  const rows26 = rows.filter((row) => row.line === "26");
  const rows27 = rows.filter((row) => row.line === "27");
  const vehicles = [...rows26, ...rows27].filter(
    (row) => isVehicle(row.asset) && !excusedBySectionC(row.asset, depreciation ?? {}),
  );
  const asked = listed.length > 0 || depreciation?.vehiclesOnOtherForm !== undefined;
  const missingAnswers = asked ? missingAnswersOf(depreciation ?? {}, listed, vehicles) : [];
  const gap = rows.find((row) => row.gap !== undefined)?.gap;
  const rowsWait = rows.some((row) => row.waits);
  const allowances = rows26.map((row) => row.specialAllowance);
  const line25 = allowances.some((amount) => (amount ?? 0) > 0)
    ? roundDollars(sum(...allowances))
    : undefined;
  const line28 =
    gap !== undefined || rowsWait
      ? undefined
      : sumOrBlank(line25, ...rows.map((row) => row.depreciation));
  const elected = rows26.map((row) => row.section179).filter((amount) => amount > 0);
  const line29 = elected.length > 0 ? roundDollars(sum(...elected)) : undefined;
  return {
    rows26,
    rows27,
    vehicles,
    line25,
    line28,
    line29,
    gap,
    waits: rowsWait || missingAnswers.length > 0,
    missingAnswers,
  };
}
