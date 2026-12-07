/*
 * Schedule G (Form 8865) arithmetic: the order of the properties, the
 * built-in gain, the remaining built-in gain, line 4a, the Part II totals and
 * the Part V answers. Pure functions of the stated answers, in whole dollars.
 */

import type {
  ForeignPartnershipScheduleGFactValue,
  ScheduleGBookAndTax,
  ScheduleGEvents,
  ScheduleGItem,
  ScheduleGProperty,
  ScheduleGShares,
} from "../../facts/index.js";
import { atLeast, roundDollars, sum, sumOrBlank } from "../../money.js";

export const TAX_YEAR = 2025;
/* Part I prints lines 1 to 4; Parts II to IV print the same four lines (irs-8865-inst-2025::sec::part-i::b01). */
export const FACE_LINES = 4;
/* Part VI has three printed rows. */
export const PART_VI_ROWS = 3;
/* "include the statement 'Additional Section 721(c) Property statement(s) is/are attached'" (part-vi::b01). */
export const ADDITIONAL_STATEMENT_TEXT =
  "Additional Section 721(c) Property statement(s) is/are attached";

export type EventName = keyof ScheduleGEvents;
export const EVENT_NAMES: readonly EventName[] = [
  "acceleration",
  "termination",
  "successor",
  "taxDisposition",
  "section367Transfer",
];

/* One property's printed amounts, in whole dollars. */
export interface PropertyLines {
  contributionYear: string;
  description: string;
  recoveryPeriod?: string;
  section197f9: boolean;
  effectivelyConnected: boolean;
  events: Record<EventName, boolean>;
  fairMarketValue: number;
  basis: number;
  builtInGain: number;
  remainingAtStart: number;
  remainingAtEnd: number;
  remedialIncome: number;
  accelerationGain?: number;
  section367Gain?: number;
  shares: Record<ScheduleGItem, ScheduleGShares>;
  allocated: Record<ScheduleGItem, ScheduleGBookAndTax>;
}

/* Line 4a: the properties of the attached statement, added (part-i-2::b01). */
export interface StatementLine {
  count: number;
  firstLine: number;
  section197f9: boolean;
  effectivelyConnected: boolean;
  events: Record<EventName, boolean>;
  fairMarketValue: number;
  basis: number;
  builtInGain: number;
}

export interface PartIITotals {
  remainingAtStart: number;
  remainingAtEnd: number;
  remedialIncome: number;
  accelerationGain?: number;
  section367Gain?: number;
}

/* Column 6(c): "Built-in gain" on the date of contribution, column 6(a) less 6(b) (cfr-26-2025::sec::s1.721(c)-1::b-2). */
export const builtInGain = (fairMarketValue: number, basis: number): number =>
  fairMarketValue - basis;

/*
 * The year's decrease in the difference between book value and adjusted tax
 * basis from cost recovery: book recovery less tax recovery. An increase
 * reduces nothing: the remaining built-in gain is "reduced by decreases in the
 * difference" (cfr-26-2025::sec::s1.721(c)-1::b-13).
 */
export const differenceDecrease = (recovery: ScheduleGBookAndTax | undefined): number =>
  atLeast(0, sum(recovery?.book) - sum(recovery?.tax));

/*
 * Column (a): "If the property was contributed in the current tax year, enter
 * the property's built-in gain on the date of the contribution (Part I, column
 * 6(c))" (irs-8865-inst-2025::sec::part-ii::b01); else last year's column (b).
 */
export function remainingAtStart(property: ScheduleGProperty, builtIn: number): number {
  return property.contributionYear === TAX_YEAR
    ? builtIn
    : roundDollars(sum(property.remainingGainAtStart));
}

/*
 * DECISION (2026-11-29, by the author, 8865-schedule-g-1): column (b) follows
 * the regulations' definition, not (a) less columns (c) to (e). The
 * instructions say "enter the amount of remaining built-in gain at the end of
 * the tax year, figured under the gain deferral method"
 * (irs-8865-inst-2025::sec::part-ii::b01); the regulations define it as "the
 * built-in gain reduced by decreases in the difference between the property's
 * book value and adjusted tax basis" (cfr-26-2025::sec::s1.721(c)-1::b-13).
 * The engine follows the regulations, because Example 6 shows the remedial
 * income ($16 million) is not the year's decrease ($40 million).
 *
 * Column (b), "figured under the gain deferral method" (part-ii::b01): the
 * remaining built-in gain less the year's decrease in the book-tax difference
 * (cfr-26-2025::sec::s1.721(c)-1::b-13). A gain recognized in an acceleration
 * event or a section 367 transfer raises the partnership's basis by the same
 * amount (cfr-26-2025::sec::s1.721(c)-4::c-2), so it reduces the difference
 * too. When the method stops applying (an acceleration event, a termination
 * event, a section 367 transfer: cfr-26-2025::sec::s1.721(c)-4::c-2,
 * s1.721(c)-7::b-4, s1.721(c)-7::b-5-ii-B), nothing remains. Never below 0.
 */
export function remainingAtEnd(
  start: number,
  decrease: number,
  accelerationGain: number | undefined,
  section367Gain: number | undefined,
  deferralEnds: boolean,
  section734BasisAdjustment?: number,
): number {
  if (deferralEnds) return 0;
  /*
   * Under 26 CFR 1.721(c)-1(b)(13) and 1.721(c)-5(d)(3), a positive section 734
   * basis adjustment reduces the book-tax difference by the full adjustment even
   * when section 731(a) gain reduces the acceleration gain recognized in col (d).
   */
  const accelerationReduction = Math.max(
    sum(accelerationGain),
    roundDollars(atLeast(0, section734BasisAdjustment)),
  );
  return atLeast(0, start - decrease - accelerationReduction - sum(section367Gain));
}

/*
 * The method stops applying to the property. A termination event and a
 * section 367 transfer always end it: "the section 721(c) property will no
 * longer be subject to the gain deferral method"
 * (cfr-26-2025::sec::s1.721(c)-5::b-1), and "then the property will no longer
 * be subject to the gain deferral method" (cfr-26-2025::sec::s1.721(c)-5::e).
 * Column 7(a) covers a partial acceleration event too, which does not end it,
 * so after 7(a) the fact says it (deferralEnds).
 */
export const methodEnds = (property: ScheduleGProperty): boolean =>
  property.deferralEnds === true ||
  property.events?.termination === true ||
  property.events?.section367Transfer === true;

/*
 * After a fully taxable disposition of a portion of the interest (column
 * 7(d)), column (b) is the part of the remaining built-in gain that belongs to
 * the portion kept: "The principles of § 1.704-3(a)(7) will apply to determine
 * the remaining built-in gain in section 721(c) property that is attributable
 * to the portion of the interest in a section 721(c) partnership that is
 * retained" (cfr-26-2025::sec::s1.721(c)-5::f), and the transferee takes "the
 * share of built-in gain or loss proportionate to the interest transferred"
 * (cfr-26-2025::sec::s1.704-3::a-7). `disposedPercent` is the percentage of
 * the U.S. transferor's interest disposed of; without 7(d) nothing changes.
 */
export const retainedPortion = (remaining: number, disposedPercent: number | undefined): number =>
  roundDollars(remaining * (1 - sum(disposedPercent) / 100));

const eventsOf = (events: ScheduleGEvents | undefined): Record<EventName, boolean> =>
  Object.fromEntries(EVENT_NAMES.map((name) => [name, events?.[name] === true])) as Record<
    EventName,
    boolean
  >;

/* One property's lines, from its stated answers. */
export function propertyLines(property: ScheduleGProperty): PropertyLines {
  const fairMarketValue = roundDollars(property.fairMarketValue);
  const basis = roundDollars(property.basis);
  const builtIn = builtInGain(fairMarketValue, basis);
  const start = remainingAtStart(property, builtIn);
  const accelerationGain =
    property.events?.acceleration === true ? roundDollars(property.accelerationGain) : undefined;
  const section734BasisAdjustment =
    property.events?.acceleration === true
      ? roundDollars(atLeast(0, property.section734BasisAdjustment))
      : undefined;
  const section367Gain =
    property.events?.section367Transfer === true
      ? roundDollars(property.section367Gain)
      : undefined;
  const decrease = roundDollars(differenceDecrease(property.costRecovery));
  const wholeInterest = remainingAtEnd(
    start,
    decrease,
    accelerationGain,
    section367Gain,
    methodEnds(property),
    section734BasisAdjustment,
  );
  const disposedPercent =
    property.events?.taxDisposition === true ? property.interestDisposedPercent : undefined;
  return {
    contributionYear: String(property.contributionYear),
    description: property.description.trim(),
    recoveryPeriod: property.recoveryPeriod?.trim(),
    section197f9: property.section197f9,
    effectivelyConnected: property.effectivelyConnected,
    events: eventsOf(property.events),
    fairMarketValue,
    basis,
    builtInGain: builtIn,
    remainingAtStart: start,
    remainingAtEnd: retainedPortion(wholeInterest, disposedPercent),
    remedialIncome: roundDollars(property.remedialIncome),
    accelerationGain,
    section367Gain,
    shares: property.shares,
    allocated: property.allocatedToTransferor,
  };
}

/*
 * "listed in descending order of FMV (measured at the time of contribution)"
 * (irs-8865-inst-2025::sec::general-instructions-2::b01). Equal values keep
 * the order recorded.
 */
export function propertiesInLineOrder(
  properties: readonly ScheduleGProperty[],
): ScheduleGProperty[] {
  return properties
    .map((property, index) => ({ property, value: roundDollars(property.fairMarketValue), index }))
    .sort((first, second) => second.value - first.value || first.index - second.index)
    .map((entry) => entry.property);
}

export const inLineOrder = (properties: readonly ScheduleGProperty[]): PropertyLines[] =>
  propertiesInLineOrder(properties).map(propertyLines);

/*
 * The line of the property whose id is `id`, counted from 1 in the order of
 * Part I; lines 5 and later are the lines of the attached statement, in the
 * same order (irs-8865-inst-2025::sec::schedule-h-form-8865-acceleration::b01:
 * "enter the line number from the attached statement on which that property
 * was identified"). Undefined when no property, or more than one, has the id.
 */
export function lineOfProperty(
  properties: readonly ScheduleGProperty[],
  id: string,
): number | undefined {
  const lines = propertiesInLineOrder(properties)
    .map((property, index) => ({ id: property.id, line: index + 1 }))
    .filter((entry) => entry.id === id);
  return lines.length === 1 ? lines[0]?.line : undefined;
}

/*
 * Line 4a, only with more than four properties: "the aggregate FMV, basis, and
 * built-in gain", and each box "if applicable to any of the properties"
 * (irs-8865-inst-2025::sec::part-i-2::b01). "Don't complete line 4a if there
 * are four or fewer" (same block).
 */
export function statementLine(lines: readonly PropertyLines[]): StatementLine | undefined {
  const rest = lines.slice(FACE_LINES);
  if (rest.length === 0) return undefined;
  const anyOf = (pick: (line: PropertyLines) => boolean) => rest.some(pick);
  return {
    count: rest.length,
    firstLine: FACE_LINES + 1,
    section197f9: anyOf((line) => line.section197f9),
    effectivelyConnected: anyOf((line) => line.effectivelyConnected),
    events: Object.fromEntries(
      EVENT_NAMES.map((name) => [name, anyOf((line) => line.events[name])]),
    ) as Record<EventName, boolean>,
    fairMarketValue: sum(...rest.map((line) => line.fairMarketValue)),
    basis: sum(...rest.map((line) => line.basis)),
    builtInGain: sum(...rest.map((line) => line.builtInGain)),
  };
}

/* Part II "Total": "Total must include any amounts included on an attached statement" (the form face, Part II). */
export function partIITotals(lines: readonly PropertyLines[]): PartIITotals {
  return {
    remainingAtStart: sum(...lines.map((line) => line.remainingAtStart)),
    remainingAtEnd: sum(...lines.map((line) => line.remainingAtEnd)),
    remedialIncome: sum(...lines.map((line) => line.remedialIncome)),
    accelerationGain: sumOrBlank(...lines.map((line) => line.accelerationGain)),
    section367Gain: sumOrBlank(...lines.map((line) => line.section367Gain)),
  };
}

/*
 * The filing year boxes: "Tax year of gain deferral contribution" for a
 * contribution in this year, "Annual reporting" for one in a prior year;
 * "both boxes should be checked" when both (irs-8865-inst-2025::sec::filing-year::b01).
 */
export function filingYearBoxes(properties: readonly ScheduleGProperty[]): {
  contributionYear: boolean;
  annualReporting: boolean;
} {
  return {
    contributionYear: properties.some((property) => property.contributionYear === TAX_YEAR),
    annualReporting: properties.some((property) => property.contributionYear < TAX_YEAR),
  };
}

/*
 * Part V lines 1 to 5: "If a box is checked for any reportable section 721(c)
 * property listed, check 'Yes' on the corresponding line in Part V"
 * (irs-8865-inst-2025::sec::note-schedule-o-transfer-of-property-to-a-foreign::b02).
 */
export const eventOccurred = (lines: readonly PropertyLines[], name: EventName): boolean =>
  lines.some((line) => line.events[name]);

/*
 * Part VI: the stated lines, one per row; the last row takes the rest, joined
 * by "; ". With an attached statement its sentence comes first (part-vi::b01).
 */
export function partVIRows(
  value: Pick<ForeignPartnershipScheduleGFactValue, "supplementalInformation">,
  hasStatement: boolean,
): string[] {
  const stated = (value.supplementalInformation ?? [])
    .map((line) => line.trim())
    .filter((line) => line !== "");
  const all = hasStatement ? [ADDITIONAL_STATEMENT_TEXT, ...stated] : stated;
  if (all.length <= PART_VI_ROWS) return all;
  const lastRow = PART_VI_ROWS - 1;
  return [...all.slice(0, lastRow), all.slice(lastRow).join("; ")];
}

/* Part III prints a percentage as stated, without the "%" the form prints. */
export const percentText = (share: number): string => String(share);
