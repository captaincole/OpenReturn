/*
 * FTB 3872 rules as pure functions. The form computes no tax: each line is a
 * stated answer or the return's identity, so the rules here decide who files
 * and how a line prints. Dates are YYYY-MM-DD strings, compared as text.
 */

import {
  CA_DISASTER_DOCUMENTATION,
  type CaDisasterDocumentation,
  type CaDisasterLocation,
  type CaDisasterReliefFactValue,
} from "../../../facts/index.js";
import { printedDate } from "../../../federal/4797/dates.js";

/*
 * "Beginning on or after June 27, 2024, the Director of Finance shall
 * determine when IRC Section 7508A ... applies for California purposes ...
 * Impacted taxpayers can request an additional relief period if the state
 * postponement period expires before the federal postponement period by
 * filing form FTB 3872" (ca-3872-inst-2025::sec::general-information::b02).
 * A disaster that began before that day has no additional relief period.
 */
export const RELIEF_REQUEST_LAW_BEGINS = "2024-06-27";

const DATE_PART_LENGTHS = [4, 2, 2] as const;
const MONTHS_IN_YEAR = 12;
const MAX_DAY = 31;

/* A YYYY-MM-DD calendar date, checked part by part (no inline pattern). */
export function isIsoDate(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const parts = value.split("-");
  if (parts.length !== DATE_PART_LENGTHS.length) return false;
  if (parts.some((part, index) => part.length !== DATE_PART_LENGTHS[index])) return false;
  const [year, month, day] = parts.map(Number) as [number, number, number];
  if (![year, month, day].every(Number.isInteger)) return false;
  if (month < 1 || month > MONTHS_IN_YEAR || day < 1 || day > MAX_DAY) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

/*
 * "Impacted taxpayers must request an additional relief period if the state
 * postponement period expires before federal postponement period.
 * 'Additional relief period' means the period beginning on the date the state
 * postponement period expires, if any, and ending on the date the federal
 * postponement period expires" (ca-3872-inst-2025::sec::b-who-must-file::b01).
 * No federal postponement: no period. No state postponement: the period is the
 * whole federal one. Both: only when the state one ends first.
 */
export function hasAdditionalReliefPeriod(
  federalEnds: string | null,
  stateEnds: string | null,
): boolean {
  if (federalEnds === null) return false;
  if (stateEnds === null) return true;
  return stateEnds < federalEnds;
}

/* The disaster began on or after the day the request law took effect. */
export const reliefLawApplies = (dateBegan: string): boolean =>
  dateBegan >= RELIEF_REQUEST_LAW_BEGINS;

const filled = (value: unknown): string | undefined =>
  typeof value === "string" && value.trim() !== "" ? value.trim() : undefined;

/*
 * Part I line 1: "Enter the name of the disaster or the FEMA number"
 * (ca-3872-inst-2025::sec::line-1-disaster-name-and-or-federal-emergency-management-agency-fema-number::b01);
 * the face says "and/or", so both print when both are stated.
 */
export function disasterLine(name: unknown, femaNumber: unknown): string | undefined {
  const parts = [filled(name), filled(femaNumber)].filter((part) => part !== undefined);
  return parts.length === 0 ? undefined : parts.join(", ");
}

/* Part I line 2: "Enter the date the disaster began (mm/dd/yyyy)" (::line-2-date-of-disaster::b01). */
export const dateBeganLine = (dateBegan: unknown): string | undefined =>
  isIsoDate(dateBegan) ? printedDate(dateBegan) : undefined;

/*
 * Part I line 3: "(address, city, county, state, and zip code)"
 * (ca-3872-inst-2025::sec::line-3-location-of-the-disaster::b01), in that
 * order; undefined while a part is missing.
 */
export function locationLine(
  location: Partial<CaDisasterLocation> | undefined,
): string | undefined {
  if (location === undefined || typeof location !== "object" || location === null) return undefined;
  const street = filled(location.street);
  const city = filled(location.city);
  const county = filled(location.county);
  const state = filled(location.state);
  const zip = filled(location.zip);
  if (!street || !city || !county || !state || !zip) return undefined;
  return `${street}, ${city}, ${county}, ${state} ${zip}`;
}

/*
 * Part II line 1: the stated kinds that the form knows; undefined while none
 * is stated. Box g is checked only "if you are entitled to relief under R&TC
 * Section 18572 and the relief is not due to one of the check boxes listed
 * above" (ca-3872-inst-2025::sec::g-other::b01), so a stated "other" next to
 * a kind of boxes a to f leaves box g unchecked.
 */
export function documentationOf(
  documentation: unknown,
): ReadonlySet<CaDisasterDocumentation> | undefined {
  if (!Array.isArray(documentation)) return undefined;
  const known = documentation.filter((each): each is CaDisasterDocumentation =>
    (CA_DISASTER_DOCUMENTATION as readonly string[]).includes(each as string),
  );
  const listed = known.filter((each) => each !== "other");
  const boxes = listed.length === 0 ? known : listed;
  return boxes.length === 0 ? undefined : new Set(boxes);
}

/*
 * Part II line 2: "If this box is checked you must complete Part II, Line 2"
 * (ca-3872-inst-2025::sec::g-other::b01). The explanation prints whenever it
 * is stated; it waits only with box g.
 */
export const explanationLine = (explanation: unknown): string | undefined => filled(explanation);

const postponementStated = (value: unknown): boolean => value === null || isIsoDate(value);

/* The request still waits on an answer inside it: the form lists the fact again. */
export function requestWaits(request: Partial<CaDisasterReliefFactValue>): boolean {
  const documentation = documentationOf(request.documentation);
  return (
    disasterLine(request.disasterName, request.femaNumber) === undefined ||
    !isIsoDate(request.dateBegan) ||
    locationLine(request.location) === undefined ||
    !postponementStated(request.federalPostponementEnds) ||
    !postponementStated(request.statePostponementEnds) ||
    documentation === undefined ||
    (documentation.has("other") && explanationLine(request.explanation) === undefined)
  );
}

/*
 * Who files, from the stated request: the form files unless an answer shows
 * there is no additional relief period (a disaster before June 27, 2024, or
 * both periods stated and the state one not ending first). An answer that is
 * not stated yet keeps the request on the return, so it is asked.
 */
export function requestFiles(request: Partial<CaDisasterReliefFactValue>): boolean {
  if (isIsoDate(request.dateBegan) && !reliefLawApplies(request.dateBegan)) return false;
  const federal = request.federalPostponementEnds;
  const state = request.statePostponementEnds;
  if (federal === null) return false;
  if (!postponementStated(federal) || !postponementStated(state)) return true;
  return hasAdditionalReliefPeriod(federal as string | null, state as string | null);
}
