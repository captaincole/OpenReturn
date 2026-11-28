/*
 * Schedule A (Form 8911) Part I, the property's details as printed
 * (irs-8911-scha-face-2025::sec::face-part-i::b01): the dates as MM/DD/YYYY,
 * and each coordinate in three comb fields, a sign, the whole degrees and six
 * digits after the decimal point.
 */

import type { DecimalDegrees } from "../../facts/index.js";
import { ISODate, isoDate } from "../../values.js";

/* Line 3b: the boxes the form prints. */
export const LATITUDE_DEGREE_BOXES = 2;
export const LONGITUDE_DEGREE_BOXES = 3;
export const DECIMAL_BOXES = 6;

const MINUS = "-";
const PLUS = "+";
const DECIMAL_POINT = ".";

export interface CoordinateBoxes {
  sign: string;
  degrees: string;
  decimal: string;
}

/*
 * Line 3b: "Enter a '+' (plus) or '-' (minus) sign in the first box". The
 * degrees fill their boxes from the right with leading zeros, and the decimal
 * digits from the left with trailing zeros; a seventh digit and after are cut
 * (QUESTIONS.md item 5).
 */
export function coordinateBoxes(
  value: DecimalDegrees | undefined,
  degreeBoxes: number,
): CoordinateBoxes | undefined {
  if (value === undefined) return undefined;
  const negative = value.startsWith(MINUS);
  const unsigned = negative || value.startsWith(PLUS) ? value.slice(1) : value;
  const [degrees = "", decimal = ""] = unsigned.split(DECIMAL_POINT);
  return {
    sign: negative ? MINUS : PLUS,
    degrees: degrees.padStart(degreeBoxes, "0"),
    decimal: decimal.padEnd(DECIMAL_BOXES, "0").slice(0, DECIMAL_BOXES),
  };
}

/* Lines 4 and 5: "(MM/DD/YYYY)" from the fact's YYYY-MM-DD. */
export const formDate = (date: string | undefined): string | undefined =>
  date === undefined ? undefined : ISODate.usSlash(isoDate(date));
