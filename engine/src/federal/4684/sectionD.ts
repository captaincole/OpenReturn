/*
 * Form 4684 Section D: the election under section 165(i) to deduct, on this
 * 2025 return, a federally declared disaster loss sustained in 2026 (Part I,
 * irs-4684-inst-2025::sec::part-i-election-statement::b01). Part II, the
 * revocation of a prior election, is attached "to your amended return for the
 * tax year immediately preceding the tax year the loss was sustained"
 * (part-ii-revocation-of-prior-election::b01): it never goes on the original
 * return the engine prepares, so lines 55–57 stay blank.
 */

import type { PrecedingYearElection } from "../../facts/index.js";

/* What Part I reads from a Section A or Section B event that makes the election. */
export interface ElectingEvent {
  factKey: string;
  description: string;
  date: string | undefined;
  federallyDeclaredDisaster: boolean;
  femaDeclarationNumber: string | undefined;
  election: PrecedingYearElection;
}

export const NOT_DECLARED_GAP =
  "The election to deduct a loss in the preceding year is only for a loss attributable to a federally declared disaster (section 165(i)); an event that makes it is not marked as one.";

/* Each line of Part I: the first event on the line, the others on its second line. */
export interface SectionDLines {
  line52: [string, string | undefined];
  line53: [string, string | undefined];
  line54: [string, string | undefined];
}

/* Line 52: the event's name, with its FEMA declaration number when it has one. */
const disasterName = (event: ElectingEvent): string =>
  event.femaDeclarationNumber
    ? `${event.description} (${event.femaDeclarationNumber})`
    : event.description;

function firstAndRest(texts: string[]): [string, string | undefined] {
  const rest = texts.slice(1);
  return [texts[0] ?? "", rest.length > 0 ? rest.join("; ") : undefined];
}

/* Part I, a gap, or undefined while a date is missing. */
export function sectionDLines(
  events: readonly ElectingEvent[],
): SectionDLines | string | undefined {
  if (events.length === 0) return undefined;
  if (events.some((event) => !event.federallyDeclaredDisaster)) return NOT_DECLARED_GAP;
  const dates = events.map((event) => event.date);
  if (dates.includes(undefined) || dates.includes("")) return undefined;
  return {
    line52: firstAndRest(events.map(disasterName)),
    line53: firstAndRest(dates as string[]),
    line54: firstAndRest(events.map((event) => event.election.damagedPropertyAddress)),
  };
}

/* The facts that make the election and lack the date of the loss (line 53). */
export function electionMissingDates(events: readonly ElectingEvent[]): string[] {
  return events.filter((event) => !event.date).map((event) => event.factKey);
}
