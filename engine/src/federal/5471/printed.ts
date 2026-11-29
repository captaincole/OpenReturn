/* How Form 5471 prints dates, names and lists (irs-5471-face-2025, page 1). */

import { isIsoDate } from "../../facts/index.js";
import type { BaseFilingInfo } from "../../filingInfo.js";
import { SSN } from "../../values.js";
import type { Form5471Copy } from "./corporations.js";

/*
 * The filer's tax year: an individual's 2025 calendar year, the year whose
 * return this form is attached to ("Attach Form 5471 to your income tax
 * return", irs-5471-inst-2025::sec::who-must-file::b03).
 */
export const FILER_TAX_YEAR_BEGINNING = "2025-01-01";
export const FILER_TAX_YEAR_ENDING = "2025-12-31";

/* "beginning ____ , 20__": the month and day of a YYYY-MM-DD date, "01/31". */
export function monthAndDay(date: string | undefined): string | undefined {
  if (!isIsoDate(date)) return undefined;
  const [, month, day] = date.split("-");
  return `${month}/${day}`;
}

/* The two digits after the printed "20": "25". */
export function yearDigits(date: string | undefined): string | undefined {
  if (!isIsoDate(date)) return undefined;
  return date.slice(2, 4);
}

/* Line 1d: a date as MM/DD/YYYY. */
export function usDate(date: string | undefined): string | undefined {
  if (!isIsoDate(date)) return undefined;
  const [year, month, day] = date.split("-");
  return `${month}/${day}/${year}`;
}

/* The filer named at the top of page 1 and on Schedule I: the taxpayer, or the spouse who owns the stock. */
export function filerName(copy: Form5471Copy, info: BaseFilingInfo): string | undefined {
  const spouse = copy.fact.owner === "spouse";
  const first = spouse ? info.spouseFirstName : info.taxpayerFirstName;
  const last = spouse ? info.spouseLastName : info.taxpayerLastName;
  return first && last ? `${first} ${last}` : undefined;
}

/* Item A: "The identifying number of an individual is his or her social security number" (::item-a-identifying-number::b01). */
export function filerSsn(copy: Form5471Copy, info: BaseFilingInfo): string | undefined {
  const ssn = copy.fact.owner === "spouse" ? info.spouseSSN : info.taxpayerSSN;
  return ssn === undefined ? undefined : SSN.format(ssn);
}

/* Line 1a: the corporation's name and address in one entry. */
export function nameAndAddress(copy: Form5471Copy): string {
  return `${copy.fact.name}, ${copy.fact.address}`;
}

/*
 * Line 1b(3): "If there is more than one old reference ID number, you must
 * enter a space between each such number" (::item-h-person-s-on-whose-behalf-this::b07).
 */
export function spaceSeparated(values: readonly string[] | undefined): string | undefined {
  return values === undefined || values.length === 0 ? undefined : values.join(" ");
}
