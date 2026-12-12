/*
 * Form 2106 Part II, Section D: depreciation of an owned vehicle on the actual
 * expense method (irs-2106-inst-2025::sec::section-d-depreciation-of-vehicles::b01).
 * Pure arithmetic; each rule names its block.
 */

import type { Form2106VehicleDepreciation } from "../../facts/index.js";
import { atLeast, roundDollars, roundToPlaces } from "../../money.js";
import { firstYearRate } from "../4562/assets.js";
import { HEAVY_SUV_SECTION_179_LIMIT } from "../4562/vehicleLimits.js";

/*
 * Line 36 for a car placed in service in 2025: $20,200 when the section 168(k)
 * special allowance applies, $12,200 when it does not
 * (irs-2106-inst-2025::sec::rev-proc-2025-16-table-1-depreciation::b01).
 */
export const FIRST_YEAR_LIMIT_WITH_SPECIAL_ALLOWANCE = 20_200;
export const FIRST_YEAR_LIMIT_WITHOUT_SPECIAL_ALLOWANCE = 12_200;

/*
 * Line 36 for a car placed in service before 2025: the 2025 column of the table
 * for cars acquired after September 27, 2017 (irs-pub-463-2025::sec::maximum-depreciation-deduction-for-2::b01;
 * the line 36 instructions send earlier cars to Pub. 463, ::line-36::b01). The
 * second and later years are the same in the table for cars acquired before
 * September 28, 2017 (::maximum-depreciation-deduction-for::b01).
 */
export const LIMIT_IN_2025_BY_YEAR_PLACED: Readonly<Record<number, number>> = {
  2024: 19_800,
  2023: 11_700,
  2022: 6_460,
  2021: 5_860,
  2020: 5_760,
};

/*
 * The special allowance: 100% for property acquired after January 19, 2025,
 * 40% for property acquired before January 20, 2025
 * (irs-2106-inst-2025::sec::worksheet-for-the-special-depreciation-allowance::b01).
 */
export const FULL_SPECIAL_ALLOWANCE_RATE = 1;
export const REDUCED_SPECIAL_ALLOWANCE_RATE = 0.4;
export const FULL_RATE_ACQUIRED_FROM = "2025-01-20";

/* Section 179, the special allowance and the declining balance columns need business use over 50% (line-31::b02, line-33::b01). */
export const MORE_THAN_HALF = 0.5;

const TAX_YEAR = 2025;
const FIRST_MONTH_OF_LAST_QUARTER = 10;
const PERCENT = 100;

type ChartRow = Readonly<Record<Form2106VehicleDepreciation["method"], number>>;

/*
 * The Depreciation Method and Percentage Chart, line 33, in percent
 * (irs-2106-inst-2025::sec::depreciation-method-and-percentage-chart-line-33::b01):
 * a row for Jan. 1–Sept. 30 and one for Oct. 1–Dec. 31 of each year before
 * 2025. A 2025 vehicle takes Form 4562's first-year rate for the convention
 * (firstYearPercent), which gives the chart's 2025 rows (20%, 15%, 10%; 5%,
 * 3.75%, 2.5%) and the mid-quarter rates the chart does not print.
 */
const CHART: Readonly<Record<number, { janToSept: ChartRow; octToDec: ChartRow }>> = {
  2024: {
    octToDec: { "200_db": 38, "150_db": 28.88, straight_line: 20 },
    janToSept: { "200_db": 32, "150_db": 25.5, straight_line: 20 },
  },
  2023: {
    octToDec: { "200_db": 22.8, "150_db": 20.21, straight_line: 20 },
    janToSept: { "200_db": 19.2, "150_db": 17.85, straight_line: 20 },
  },
  2022: {
    octToDec: { "200_db": 13.68, "150_db": 16.4, straight_line: 20 },
    janToSept: { "200_db": 11.52, "150_db": 16.66, straight_line: 20 },
  },
  2021: {
    octToDec: { "200_db": 10.94, "150_db": 16.41, straight_line: 20 },
    janToSept: { "200_db": 11.52, "150_db": 16.66, straight_line: 20 },
  },
  2020: {
    octToDec: { "200_db": 9.58, "150_db": 14.35, straight_line: 17.5 },
    janToSept: { "200_db": 5.76, "150_db": 8.33, straight_line: 10 },
  },
};

/* Line 33's method names, as the instructions' example writes them ("200 DB 20%", line-33::b01). */
const METHOD_TEXT: Readonly<Record<Form2106VehicleDepreciation["method"], string>> = {
  "200_db": "200 DB",
  "150_db": "150 DB",
  straight_line: "SL",
};

/*
 * Line 34, a vehicle placed in service October–December and sold in 2025: the
 * percentage for the quarter of disposal (Jan.–March 12.5%, April–June 37.5%,
 * July–Sept. 62.5%, Oct.–Dec. 87.5%; irs-2106-inst-2025 "Month of Disposal
 * Percentage", after ::line-34::b01).
 */
const DISPOSAL_QUARTER_RATE = [0.125, 0.375, 0.625, 0.875] as const;
/* The quarter (0–3) of each month, January first. */
const QUARTER_OF_MONTH = [0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3] as const;
/* Line 34, a vehicle placed in service January–September after 2019 and sold: 50% (line-34::b01). */
const HALF_YEAR_DISPOSAL_RATE = 0.5;

export interface SectionDInputs {
  depreciation: Form2106VehicleDepreciation;
  /* Line 11, YYYY-MM-DD. */
  placedInService: string;
  /* Line 14 as a ratio. */
  businessUse: number;
  /*
   * A 2025 vehicle: the convention of the mid-quarter test on every 2025
   * vehicle (midQuarter.ts). Absent: the test on this vehicle alone.
   */
  convention?: Convention;
  /* The taxpayer elected out of the special allowance for 2025 5-year property (electionOut.ts). */
  classElectedOut?: boolean;
  /*
   * The section 179 deduction after the taxpayer's limits (section179.ts: the
   * dollar limit, the $4,000,000 phase-out and the income limit, line-31::b02).
   * Absent: the vehicle's own election (tentativeSection179).
   */
  section179?: number;
  /* A Form 4797 Part IV recapture fact names this vehicle (federal/2106/recapture.ts). */
  recaptureStated?: boolean;
}

export interface SectionDLines {
  line30: number;
  line31: number;
  line32: number;
  line33: string;
  line34: number;
  line35: number;
  line36?: number;
  line37?: number;
  line38: number;
}

const yearOf = (date: string) => Number(date.slice(0, 4));
const monthOf = (date: string) => Number(date.slice(5, 7));

/* The special allowance applies: a 2025 car over 50% business use that claims it (line-31::b04). */
function specialAllowanceRate(inputs: SectionDInputs): number | string | undefined {
  const { depreciation, businessUse } = inputs;
  // "The special depreciation allowance applies only for the first year a vehicle is placed in service" (line-31::b04).
  if (yearOf(inputs.placedInService) !== TAX_YEAR || businessUse <= MORE_THAN_HALF)
    return undefined;
  // The election out covers the class: every 2025 vehicle (k-7; electionOut.ts).
  if (inputs.classElectedOut) return undefined;
  const choice = depreciation.specialAllowance;
  if (choice === undefined) {
    return "A 2025 vehicle does not say whether it takes the special depreciation allowance.";
  }
  if (choice === "elected_out" || choice === "not_qualified") return undefined;
  if (choice === "elected_40_percent") return REDUCED_SPECIAL_ALLOWANCE_RATE;
  if (!depreciation.acquiredDate) {
    return "A 2025 vehicle that takes the special allowance does not state its acquisition date (100% or 40%).";
  }
  return depreciation.acquiredDate >= FULL_RATE_ACQUIRED_FROM
    ? FULL_SPECIAL_ALLOWANCE_RATE
    : REDUCED_SPECIAL_ALLOWANCE_RATE;
}

/* Line 36: the limit for the year, or undefined for a vehicle the limits do not cover. */
export function applicableLimit(
  placedYear: number,
  takesSpecialAllowance: boolean,
  subjectToLimits: boolean,
): number | undefined {
  if (!subjectToLimits) return undefined;
  if (placedYear === TAX_YEAR) {
    return takesSpecialAllowance
      ? FIRST_YEAR_LIMIT_WITH_SPECIAL_ALLOWANCE
      : FIRST_YEAR_LIMIT_WITHOUT_SPECIAL_ALLOWANCE;
  }
  return LIMIT_IN_2025_BY_YEAR_PLACED[placedYear];
}

/*
 * Section 179 (irs-2106-inst-2025::sec::line-31::b02, b03): "multiply the part of
 * the cost of the vehicle that you choose to expense by the percentage on line
 * 14", held to the line 36 limit times line 14 (the published example: the
 * smaller of $25,000 and $20,200, × 0.75 = $15,150). For a heavy SUV, "the
 * portion of the vehicle's cost taken into account" is at most $31,300 (Form
 * 4562's limit), and the limits of section 179(b) "are applied to the portion
 * of the cost attributable to the trade or business use"
 * (cfr-26-2025::sec::s1.179-1::d-1): the business-use cost, then $31,300. Only
 * a 2025 car over 50% business use.
 */
export function section179Deduction(
  depreciation: Form2106VehicleDepreciation,
  businessUse: number,
  limit: number | undefined,
): number {
  if (businessUse <= MORE_THAN_HALF) return 0;
  const chosen = Math.min(atLeast(0, depreciation.section179Cost), depreciation.basis);
  const businessCost = chosen * businessUse;
  const suvCap = depreciation.heavySportUtilityVehicle
    ? HEAVY_SUV_SECTION_179_LIMIT
    : Number.POSITIVE_INFINITY;
  const limitCap = limit === undefined ? Number.POSITIVE_INFINITY : limit * businessUse;
  return roundDollars(Math.min(businessCost, suvCap, limitCap));
}

/*
 * The Worksheet for the Special Depreciation Allowance
 * (irs-2106-inst-2025::sec::worksheet-for-the-special-depreciation-allowance::b01):
 * line 7 is the smaller of the basis left (line 4) and the limit left (line 6),
 * plus section 179: Form 2106 line 31. At the 40% rate the basis left is taken
 * at 40% (QUESTIONS.md).
 */
export function specialAllowanceWorksheet(opts: {
  basis: number;
  businessUse: number;
  section179: number;
  limit: number | undefined;
  rate: number;
}): number {
  const line2 = roundDollars(opts.basis * opts.businessUse);
  const line4 = line2 - opts.section179;
  const line5 =
    opts.limit === undefined
      ? Number.POSITIVE_INFINITY
      : roundDollars(opts.limit * opts.businessUse);
  const line6 = line5 - opts.section179;
  const line7 = atLeast(0, Math.min(roundDollars(line4 * opts.rate), line6));
  return line7 + opts.section179;
}

export type Convention = "HY" | "MQ";

/* Form 4562's 5-year methods for the chart's columns. */
const ASSET_METHOD = { "200_db": "200DB", "150_db": "150DB", straight_line: "SL" } as const;
const PERCENT_PLACES = 2;

/*
 * A 2025 vehicle's line 33 percentage: Form 4562's first-year rate for 5-year
 * property (Pub. 946's half-year and mid-quarter tables), in percent.
 */
function firstYearPercent(
  method: Form2106VehicleDepreciation["method"],
  placedInService: string,
  convention: Convention,
): number {
  const rate = firstYearRate({
    description: "Form 2106 vehicle",
    placedInService,
    cost: 0,
    recoveryClass: "5_year",
    method: ASSET_METHOD[method],
    convention,
  });
  return roundToPlaces((rate ?? 0) * PERCENT, PERCENT_PLACES);
}

/* The test on one vehicle alone: the mid-quarter convention when it is placed in service October–December. */
const ownConvention = (placedInService: string): Convention =>
  monthOf(placedInService) >= FIRST_MONTH_OF_LAST_QUARTER ? "MQ" : "HY";

/*
 * Business use over 50% in an earlier year and 50% or less now: "part of the
 * depreciation, section 179 deduction, and special depreciation allowance
 * previously claimed may have to be added back to your income ... in Form
 * 4797, Part IV" (line-33::b02; usc-26-2025::sec::s280f::b-2). A declining
 * balance method, or a section 179 deduction or special allowance in an
 * earlier year (section 168(k)(2)(F)(ii)), means excess depreciation. Only a
 * vehicle the chart covers (placed in service 2020 to 2024, not on the
 * standard mileage rate in its first year): chartRate names the others' gaps.
 */
export function excessDepreciationRecaptured(
  depreciation: Form2106VehicleDepreciation,
  placedInService: string,
  businessUse: number,
): boolean {
  const year = yearOf(placedInService);
  if (depreciation.standardMileageInFirstYear || !CHART[year] || year === TAX_YEAR) return false;
  const claimedMore =
    depreciation.method !== "straight_line" ||
    atLeast(0, depreciation.priorSection179AndSpecialAllowance) > 0;
  return businessUse <= MORE_THAN_HALF && claimedMore;
}

/*
 * Line 33: the chart's method and rate for the placed-in-service date, or why
 * it cannot be read. A vehicle with excess depreciation takes column (c) once
 * its Form 4797 Part IV recapture is stated (recaptureStated; employeeVehicle.ts
 * in federal/4797); the resolver waits for it before (federal/2106/recapture.ts).
 */
export function chartRate(
  depreciation: Form2106VehicleDepreciation,
  placedInService: string,
  businessUse: number,
  convention: Convention = ownConvention(placedInService),
  recaptureStated = false,
): { method: Form2106VehicleDepreciation["method"]; percent: number } | string {
  const year = yearOf(placedInService);
  const row = CHART[year];
  if (depreciation.standardMileageInFirstYear) {
    return "The vehicle used the standard mileage rate in its first year: straight line over its estimated useful life (irs-2106-inst-2025::sec::line-33::b01), which the chart does not give.";
  }
  if (!row && year !== TAX_YEAR) {
    return "A vehicle placed in service before 2020 is past the chart (irs-2106-inst-2025::sec::depreciation-method-and-percentage-chart-line-33::b01); its unrecovered basis rules are in Pub. 463.";
  }
  if (
    excessDepreciationRecaptured(depreciation, placedInService, businessUse) &&
    !recaptureStated
  ) {
    return "Business use fell to 50% or less on a vehicle depreciated by declining balance or with an earlier section 179 deduction or special allowance: the excess depreciation is recaptured on Form 4797 Part IV (irs-2106-inst-2025::sec::line-33::b02), and no recapture fact names this vehicle.";
  }
  // "You must use column (c) if the business use percentage on line 14 is 50% or less" (line-33::b02).
  const method = businessUse <= MORE_THAN_HALF ? "straight_line" : depreciation.method;
  if (!row) return { method, percent: firstYearPercent(method, placedInService, convention) };
  const half =
    monthOf(placedInService) >= FIRST_MONTH_OF_LAST_QUARTER ? row.octToDec : row.janToSept;
  return { method, percent: half[method] };
}

/* Line 33 as printed: "200 DB 20%". */
export function line33Text(method: Form2106VehicleDepreciation["method"], percent: number): string {
  return `${METHOD_TEXT[method]} ${percent}%`;
}

/* Line 34's share for a vehicle sold in 2025 (irs-2106-inst-2025::sec::line-34::b01), or a gap. */
function disposalShare(
  depreciation: Form2106VehicleDepreciation,
  placedInService: string,
): number | string {
  const month = depreciation.disposedMonth;
  if (month === undefined) return 1;
  if (yearOf(placedInService) === TAX_YEAR) {
    return "A vehicle placed in service and sold in 2025 has no depreciation (irs-pub-463-2025::sec::depreciation-deduction::b02); the engine does not figure the section 179 and allowance recapture.";
  }
  if (monthOf(placedInService) < FIRST_MONTH_OF_LAST_QUARTER) return HALF_YEAR_DISPOSAL_RATE;
  const quarter = QUARTER_OF_MONTH[month - 1];
  return quarter === undefined ? 1 : DISPOSAL_QUARTER_RATE[quarter];
}

/*
 * The vehicle's own section 179 election before the taxpayer's limits: 0 for a
 * car placed in service before 2025, or why it cannot be figured.
 */
export function tentativeSection179(inputs: SectionDInputs): number | string {
  if (yearOf(inputs.placedInService) !== TAX_YEAR) return 0;
  const rate = specialAllowanceRate(inputs);
  if (typeof rate === "string") return rate;
  const subject = inputs.depreciation.subjectToPassengerAutomobileLimits;
  const limit = applicableLimit(TAX_YEAR, rate !== undefined, subject);
  return section179Deduction(inputs.depreciation, inputs.businessUse, limit);
}

/* Line 31: the 2025 section 179 deduction and special allowance. A car placed in service earlier claims neither. */
function firstYearDeductions(inputs: SectionDInputs, limit: number | undefined, rate?: number) {
  const { depreciation, businessUse } = inputs;
  if (yearOf(inputs.placedInService) !== TAX_YEAR) return 0;
  const section179 = inputs.section179 ?? section179Deduction(depreciation, businessUse, limit);
  if (rate === undefined) return section179;
  return specialAllowanceWorksheet({
    basis: depreciation.basis,
    businessUse,
    section179,
    limit,
    rate,
  });
}

/*
 * Lines 30–38 for one vehicle. Line 32: line 30 × line 14, less the section 179
 * deduction and special allowance of this year and earlier years (line-32::b01).
 * Line 38: the smaller of lines 35 and 37; line 35 when the limits do not apply
 * (line-36::b01).
 */
export function sectionDLines(inputs: SectionDInputs): SectionDLines | string {
  const { depreciation, businessUse, placedInService } = inputs;
  const rate = specialAllowanceRate(inputs);
  if (typeof rate === "string") return rate;
  const subject = depreciation.subjectToPassengerAutomobileLimits;
  const limit = applicableLimit(yearOf(placedInService), rate !== undefined, subject);
  const line31 = firstYearDeductions(inputs, limit, rate);
  const chart = chartRate(
    depreciation,
    placedInService,
    businessUse,
    inputs.convention,
    inputs.recaptureStated,
  );
  if (typeof chart === "string") return chart;
  const share = disposalShare(depreciation, placedInService);
  if (typeof share === "string") return share;
  const line32 = atLeast(
    0,
    roundDollars(depreciation.basis * businessUse) -
      line31 -
      atLeast(0, depreciation.priorSection179AndSpecialAllowance),
  );
  const line34 = roundDollars(((line32 * chart.percent) / PERCENT) * share);
  const line35 = line31 + line34;
  const line37 = limit === undefined ? undefined : roundDollars(limit * businessUse);
  return {
    line30: roundDollars(depreciation.basis),
    line31,
    line32,
    line33: line33Text(chart.method, chart.percent),
    line34,
    line35,
    line36: limit,
    line37,
    line38: line37 === undefined ? line35 : Math.min(line35, line37),
  };
}
