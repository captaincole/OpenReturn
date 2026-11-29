/*
 * How Form T prints a quantity and a rate. Part II column (a), the acres of
 * Parts III to V and the line 8 unit rate are text boxes; the per-unit and
 * per-acre boxes are money boxes that hold cents. Whole dollars go through
 * formatDollars like every money line.
 */

import { formatDollars, roundToPlaces, wholePart } from "../../money.js";

/* Line 8 of Part II, the unit rate: four decimal places (QUESTIONS.md, question 2). */
export const UNIT_RATE_PLACES = 4;
/* The per-unit and per-acre boxes of Parts I, III and V: dollars and cents. */
export const PER_UNIT_PLACES = 2;
/* A quantity (MBF, cords, acres) keeps up to two decimal places. */
export const QUANTITY_PLACES = 2;

/* The fraction's digits, `places` long, of a value already rounded to `places`. */
function fractionDigits(magnitude: number, places: number): string {
  const scaled = roundToPlaces((magnitude - wholePart(magnitude)) * 10 ** places, 0);
  return String(scaled).padStart(places, "0");
}

/* A number with thousands separators and exactly `places` decimal places: 1,234.50. */
export function decimalText(value: number, places: number): string {
  const rounded = roundToPlaces(value, places);
  const magnitude = Math.abs(rounded);
  const sign = rounded < 0 ? "-" : "";
  return `${sign}${formatDollars(wholePart(magnitude))}.${fractionDigits(magnitude, places)}`;
}

/* A quantity: whole when it is whole (300,000), else two places (12.50). */
export function quantityText(value: number): string {
  const rounded = roundToPlaces(value, QUANTITY_PLACES);
  if (rounded === wholePart(rounded)) return formatDollars(rounded);
  return decimalText(rounded, QUANTITY_PLACES);
}

/* A per-unit or per-acre amount: dollars and cents. */
export const perUnitText = (value: number): string => decimalText(value, PER_UNIT_PLACES);

/* The Part II line 8 unit rate. */
export const unitRateText = (value: number): string => decimalText(value, UNIT_RATE_PLACES);
