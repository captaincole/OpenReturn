/*
 * Form 4684 Section B, Part I: lines 20–28 for one casualty or theft of
 * business or income-producing property, and the Part II rows it sends (line 29
 * for property held 1 year or less, line 34 for more). Pure functions of the
 * facts; Part II's totals are in partII.ts.
 */

import type {
  BusinessCasualtyEventFactValue,
  BusinessCasualtyPropertyValue,
  PonziTheftFactValue,
} from "../../facts/index.js";
import { atLeast, roundDollars, sum, sumOrBlank } from "../../money.js";
import { COLUMNS } from "./lines.js";
import { sectionCLines } from "./sectionC.js";

/* "If more than four items were lost or damaged, use additional sheets" (section-b-business-and-income-producing::b01). */
export const PART_I_SHEETS_GAP =
  "A Section B casualty with more than four properties needs Form 4684's additional sheets, which the engine does not prepare.";

/* Line 27 of a home used for business or rented out (irs-4684-inst-2025::sec::home-used-for-business-or-rented-out::b01). */
export const HOME_GAP =
  "Line 27 of a home used for business or rented out is the deductible loss from Form 8829 line 35 or a section 280A(c)(5) statement, which the engine does not figure.";

/* Line 33 (irs-4684-inst-2025::sec::line-33::b01): the gain goes through Form 4797 Part III. */
export const RECAPTURE_GAP =
  "A casualty gain on property held more than 1 year that is subject to recapture goes through Form 4797 Part III to line 33, which the engine does not figure for a casualty.";

export interface BusinessPropertyLines {
  line20: number;
  /* Blank when no reimbursement. */
  line21: number | undefined;
  /* Only when line 21 is more than line 20; waits for the amount received in 2025. */
  line22: number | undefined;
  /* Lines 23 through 27 are skipped when line 22 has a gain (the note under line 21). */
  line23: number | undefined;
  line24: number | undefined;
  line25: number | undefined;
  line26: number | undefined;
  line27: number | undefined;
}

/* Line 21 is more than line 20: a gain (the form's note under line 21). */
export function hasBusinessGain(property: BusinessCasualtyPropertyValue): boolean {
  return roundDollars(property.reimbursement) > roundDollars(property.costBasis);
}

/*
 * Lines 20–27 of one property. Line 22 is the 2025 receipts less line 20, not
 * less than zero (line-22::b01, "See the instructions for line 4": line-4::b01).
 */
/*
 * DECISION (2026-11-29, by the author, 4684-1): a property totally destroyed or
 * stolen takes line 20 on line 26, as the form's note says ("If the property was
 * totally destroyed by casualty or lost from theft, enter on line 26 the amount
 * from line 20", irs-4684-face-2025::sec::face-part-i::b02), with no salvage
 * value taken off. Pub. 547 figures the loss as "Your adjusted basis in the
 * property MINUS Any salvage value MINUS Any insurance or other reimbursement"
 * (irs-pub-547-2025::sec::figuring-a-loss::b02). The engine follows the form:
 * a form's own text decides how the form is filled.
 */
export function businessPropertyLines(
  property: BusinessCasualtyPropertyValue,
): BusinessPropertyLines {
  const line20 = roundDollars(property.costBasis);
  const reimbursement = roundDollars(property.reimbursement);
  const line21 = reimbursement > 0 ? reimbursement : undefined;
  const skipped = { line23: undefined, line24: undefined, line25: undefined, line26: undefined };
  if (hasBusinessGain(property)) {
    const received = property.reimbursementReceived;
    const line22 = received === undefined ? undefined : atLeast(0, roundDollars(received) - line20);
    return { line20, line21, line22, ...skipped, line27: undefined };
  }
  const line23 = roundDollars(property.fairMarketValueBefore);
  const line24 = roundDollars(property.fairMarketValueAfter);
  const line25 = line23 - line24;
  const line26 = property.totallyDestroyed === true ? line20 : Math.min(line20, line25);
  const line27 = atLeast(0, line26 - reimbursement);
  return { line20, line21, line22: undefined, line23, line24, line25, line26, line27 };
}

/* One row of line 29 or 34: columns (a), (b)(i), (b)(ii) and (c). Losses are positive amounts: the form prints the parentheses. */
export interface PartIIRow {
  description: string;
  businessLoss: number | undefined;
  incomeProducingLoss: number | undefined;
  gain: number | undefined;
}

/* A Part I and its Part II rows; a gap or a wait in it holds Part II. */
export interface PartI {
  /* Lines 20–27 by column; empty for a Section C loss, which skips them (line-51::b01). */
  columns: BusinessPropertyLines[];
  /* Line 19, one line per property. */
  descriptions: string[];
  line28: number | undefined;
  shortTerm: PartIIRow | undefined;
  longTerm: PartIIRow | undefined;
  gap: string | undefined;
  /* A line 22 waits for the reimbursement received, or line 33's recapture answer is missing. */
  waits: boolean;
}

type Period = "short" | "long";

const inPeriod = (property: BusinessCasualtyPropertyValue, period: Period) =>
  property.heldMoreThanOneYear === (period === "long");

/* Column (b)(i) or (b)(ii): line 27 of the loss properties of that use; blank with none (part-ii-column-a::b01). */
function lossColumn(
  properties: readonly BusinessCasualtyPropertyValue[],
  use: BusinessCasualtyPropertyValue["use"],
): number | undefined {
  const losses = properties.filter((each) => each.use === use && !hasBusinessGain(each));
  return losses.length === 0
    ? undefined
    : sum(...losses.map((each) => businessPropertyLines(each).line27));
}

/* Column (c): line 22 of the gain properties (part-ii-column-a::b02); undefined while one waits. */
function gainColumn(properties: readonly BusinessCasualtyPropertyValue[]): number | undefined {
  const gains = properties
    .filter(hasBusinessGain)
    .map((each) => businessPropertyLines(each).line22);
  return gains.length === 0 || gains.includes(undefined) ? undefined : sum(...gains);
}

function eventRow(event: BusinessCasualtyEventFactValue, period: Period): PartIIRow | undefined {
  const properties = event.properties.filter((each) => inPeriod(each, period));
  if (properties.length === 0) return undefined;
  return {
    description: event.description,
    businessLoss: lossColumn(properties, "trade_or_business"),
    incomeProducingLoss: lossColumn(properties, "income_producing"),
    gain: gainColumn(properties),
  };
}

/* The gap of a Part I: additional sheets, a home's line 27, a recapture gain. */
function eventGap(event: BusinessCasualtyEventFactValue): string | undefined {
  if (event.properties.length > COLUMNS) return PART_I_SHEETS_GAP;
  const losses = event.properties.filter((each) => !hasBusinessGain(each));
  if (losses.some((each) => each.homeUsedForBusinessOrRented === true)) return HOME_GAP;
  const longGains = event.properties.filter(
    (each) => hasBusinessGain(each) && each.heldMoreThanOneYear,
  );
  return longGains.some((each) => each.subjectToRecapture === true) ? RECAPTURE_GAP : undefined;
}

/* A long-term gain needs the recapture answer (line-33::b01); a gain needs the amount received (line-4::b01). */
export function businessEventWaits(event: BusinessCasualtyEventFactValue): boolean {
  return event.properties.some(
    (each) =>
      hasBusinessGain(each) &&
      (each.reimbursementReceived === undefined ||
        (each.heldMoreThanOneYear && each.subjectToRecapture === undefined)),
  );
}

/*
 * Line 19 of a fraud loss claimed without Section C names the individual or
 * entity, its TIN and address (line-19::b01). The form has no line of its own
 * for them, so they follow Property A's description (QUESTIONS.md).
 */
function lineNineteen(event: BusinessCasualtyEventFactValue): string[] {
  const descriptions = event.properties.map((each) => each.description);
  const fraud = event.fraudulentArrangement;
  if (fraud === undefined || descriptions.length === 0) return descriptions;
  const parts = [fraud.name, fraud.tin && `TIN ${fraud.tin}`, fraud.address].filter(Boolean);
  return [
    `${descriptions[0]}; arrangement conducted by ${parts.join(", ")}`,
    ...descriptions.slice(1),
  ];
}

export function businessPartI(event: BusinessCasualtyEventFactValue): PartI {
  const columns = event.properties.map(businessPropertyLines);
  return {
    columns,
    descriptions: lineNineteen(event),
    line28: sumOrBlank(...columns.map((each) => each.line27)),
    shortTerm: eventRow(event, "short"),
    longTerm: eventRow(event, "long"),
    gap: eventGap(event),
    waits: businessEventWaits(event),
  };
}

/*
 * A Section C loss: line 28 is line 51, lines 19–27 are skipped (line-28::b01,
 * line-51::b01), and column (a) names the arrangement's conductor
 * (part-ii-column-a::b01, Tip). Investment property is column (b)(ii).
 */
export function ponziPartI(scheme: PonziTheftFactValue): PartI {
  const line28 = sectionCLines(scheme).line51;
  const row: PartIIRow = {
    description: scheme.arrangement.name,
    businessLoss: undefined,
    incomeProducingLoss: line28,
    gain: undefined,
  };
  return {
    columns: [],
    descriptions: [],
    line28,
    shortTerm: scheme.heldMoreThanOneYear ? undefined : row,
    longTerm: scheme.heldMoreThanOneYear ? row : undefined,
    gap: undefined,
    waits: false,
  };
}
