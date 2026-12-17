/*
 * One copy of Form 8933 or of one of its schedules as cells: a field's short
 * key in catalog.json ("3.part3.4_credit_before_reduction") → the value it
 * prints. Each form's bindings.ts reads every field from these keys
 * (copyBindings.ts); a key with no cell is blank. The text helpers print the
 * form's text fields: metric tons, dates, percents and rates.
 */

import { formatDollars, roundToPlaces, wholePart } from "../../money.js";
import type { Unsupported } from "../../types.js";

export type CellValue = number | string | boolean | Unsupported | undefined;
export type Cells = Record<string, CellValue>;

export interface FormCopy {
  /* The fact the copy prints, or a fixed key for a copy of the return's own (copies.ts). */
  key: string;
  cells: Cells;
  /* An answer inside the fact is missing: the fact is listed again. */
  waiting: boolean;
  /* The Form 7220 fact the facility's increased credit waits for (form7220.ts); absent: none. */
  form7220Wait?: string;
}

/* The cells with the prefix added to each key, blank ones dropped. */
export function withPrefix(prefix: string, cells: Cells): Cells {
  const out: Cells = {};
  for (const [key, value] of Object.entries(cells)) {
    if (value !== undefined) out[`${prefix}${key}`] = value;
  }
  return out;
}

/* A Yes/No pair: the `<key>_yes` or `<key>_no` box, or neither for an answer not asked. */
export function yesNo(key: string, answer: boolean | undefined): Cells {
  if (answer === undefined) return {};
  return { [`${key}_${answer ? "yes" : "no"}`]: true };
}

/* Metric tons keep up to this many decimals ("1,250.5"). */
const TON_PLACES = 3;

/* Metric tons as a text field prints them: whole tons with commas, then any decimals. */
export function tonsText(tons: number | undefined): string | undefined {
  if (tons === undefined) return undefined;
  const rounded = roundToPlaces(tons, TON_PLACES);
  const whole = wholePart(rounded);
  const [, decimals] = String(rounded).split(".");
  const sign = rounded < 0 && whole === 0 ? "-" : "";
  return decimals === undefined
    ? `${sign}${formatDollars(whole)}`
    : `${sign}${formatDollars(whole)}.${decimals}`;
}

/* Rates and ratios keep this many decimals. */
const RATE_PLACES = 2;
export const RATIO_PLACES = 4;

/* A dollar rate per metric ton in a text field ("28.43", "17"). */
export const rateText = (rate: number): string => String(roundToPlaces(rate, RATE_PLACES));

/* A ratio in a text field ("0.1"). */
export const ratioText = (ratio: number): string => String(roundToPlaces(ratio, RATIO_PLACES));

/* A percent in a text field headed "(%)": 40 prints "40". */
export const percentText = (percent: number): string => String(roundToPlaces(percent, RATE_PLACES));

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const ISO_MONTH_OR_DATE = /^(\d{4})-(\d{2})(?:-\d{2})?$/;

/* YYYY-MM-DD as MM/DD/YYYY; undefined when blank or malformed. */
export function usDate(date: string | undefined): string | undefined {
  if (date === undefined) return undefined;
  const match = ISO_DATE.exec(date.trim());
  if (!match) return undefined;
  return `${match[2]}/${match[3]}/${match[1]}`;
}

/* YYYY-MM (or YYYY-MM-DD) as MM/YYYY; undefined when blank or malformed. */
export function monthYear(date: string | undefined): string | undefined {
  if (date === undefined) return undefined;
  const match = ISO_MONTH_OR_DATE.exec(date.trim());
  if (!match) return undefined;
  return `${match[2]}/${match[1]}`;
}

/* Strip hyphens and non-digits from a TIN/EIN for comparison. */
export const normalizeTin = (tin: string | undefined): string => (tin ?? "").replace(/\D/g, "");

/* Two TINs/EINs refer to the same entity when both have digits and match after normalization. */
export function sameTin(first: string | undefined, second: string | undefined): boolean {
  const left = normalizeTin(first);
  return left !== "" && left === normalizeTin(second);
}

/* A narrow column's first line holds about this many characters; the rest goes on its second. */
const NARROW_LINE_CHARACTERS = 18;

/* A text in two lines: whole words on the first up to its width, the rest on the second. */
export function splitText(text: string): [string, string | undefined] {
  const words = text.split(" ");
  let first = "";
  let index = 0;
  for (; index < words.length; index += 1) {
    const next = first === "" ? words[index]! : `${first} ${words[index]}`;
    if (next.length > NARROW_LINE_CHARACTERS && first !== "") break;
    first = next;
  }
  const rest = words.slice(index).join(" ");
  return [first, rest === "" ? undefined : rest];
}

/* Every key of the list as the same gap, so no line that reads them drops it. */
export function gapCells(keys: ReadonlyArray<string>, gap: Unsupported): Cells {
  return Object.fromEntries(keys.map((key) => [key, gap]));
}
