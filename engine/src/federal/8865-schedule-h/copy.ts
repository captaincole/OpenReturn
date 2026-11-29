/*
 * One printed Schedule H (Form 8865): one partnership's events, laid out in
 * the rows of Parts I to V, with the rows that do not fit and Part IV's
 * supporting schedule in Part VI. The resolver builds one for each partnership
 * whose Schedule H fact states an event; the bindings read it.
 */

import type {
  AccelerationEvent,
  ForeignPartnershipFactValue,
  ForeignPartnershipScheduleHFact,
  GainDeferralCounterparty,
  PartialInterestDisposition,
  Section367Transfer,
  SuccessorEvent,
  TerminationEvent,
} from "../../facts/index.js";
import { formatDollars } from "../../money.js";
import {
  ROWS_PER_PART,
  accelerationDescription,
  accelerationGain,
  aggregateRetainedBuiltInGain,
  basisAdjustment,
  dispositionDescription,
  inDateOrder,
  isPartialAcceleration,
  printedDate,
  printedPercent,
  retainedBuiltInGain,
  section367Description,
  section367Gain,
  successorDescription,
  terminationDescription,
} from "./lines.js";

export interface AccelerationRow {
  scheduleGLine: string;
  description: string;
  date: string;
  gain: number;
  basisAdjustment: number;
  partial: boolean;
}

export interface TerminationRow {
  scheduleGLine: string;
  description: string;
  date: string;
}

export interface SuccessorRow extends TerminationRow {
  successor: string;
}

export interface DispositionRow {
  description: string;
  date: string;
  disposed: string;
  retained: string;
  retainedGain: number;
}

export interface Section367Row extends TerminationRow {
  gain: number;
  transferee: string;
}

export interface ScheduleHCopy {
  key: string;
  slug: string;
  /* The partnership's own fact; undefined while it is not recorded (the resolver lists it). */
  partnership?: ForeignPartnershipFactValue;
  successorPartnership: boolean;
  treatedAsTransferor?: string;
  /* Every row of each part, in date order; the face prints the first three. */
  partI: AccelerationRow[];
  partII: TerminationRow[];
  partIII: SuccessorRow[];
  partIV: DispositionRow[];
  partV: Section367Row[];
  /* Part VI: every entry, in order; the face prints three rows. */
  supplemental: string[];
}

/* A Schedule H fact that lacks an answer: every field of its copy is unsupported. */
export interface ScheduleHGapCopy {
  key: string;
  gap: string;
}

/* Part III column (d), Part V column (e): "name, address, and U.S. TIN, if any". */
export const counterpartyText = (party: GainDeferralCounterparty): string =>
  [party.name, party.address, party.usTin ? `U.S. TIN ${party.usTin}` : undefined]
    .filter((part) => part !== undefined)
    .join(", ");

const accelerationRow = (event: AccelerationEvent): AccelerationRow => ({
  scheduleGLine: event.scheduleGLine,
  description: accelerationDescription(event),
  date: printedDate(event.date),
  gain: accelerationGain(event),
  basisAdjustment: basisAdjustment(event),
  partial: isPartialAcceleration(event),
});

const terminationRow = (event: TerminationEvent): TerminationRow => ({
  scheduleGLine: event.scheduleGLine,
  description: terminationDescription(event.description, event.paragraph),
  date: printedDate(event.date),
});

const successorRow = (event: SuccessorEvent): SuccessorRow => ({
  scheduleGLine: event.scheduleGLine,
  description: successorDescription(event.description, event.paragraph),
  date: printedDate(event.date),
  successor: counterpartyText(event.successor),
});

const dispositionRow = (row: PartialInterestDisposition): DispositionRow => ({
  description: dispositionDescription(row),
  date: printedDate(row.date),
  disposed: printedPercent(row.disposedPercent),
  retained: printedPercent(row.retainedPercent),
  retainedGain: aggregateRetainedBuiltInGain(row),
});

const section367Row = (row: Section367Transfer): Section367Row => ({
  scheduleGLine: row.scheduleGLine,
  description: section367Description(row),
  date: printedDate(row.date),
  gain: section367Gain(row),
  transferee: counterpartyText(row.transferee),
});

const dollars = (amount: number): string => `$${formatDollars(amount)}`;

/*
 * A row that does not fit, written for Part VI: "indicate the Part, Part
 * column, row, and line for which the information is provided"
 * (irs-8865-inst-2025::sec::part-vi-2::b01).
 */
const COLUMN_LETTERS = ["a", "b", "c", "d", "e", "f"];

const overflowText = (part: string, index: number, columns: string[]): string =>
  `Part ${part}, row ${index + 1}: ${columns.map((text, column) => `(${COLUMN_LETTERS[column]}) ${text}`).join("; ")}`;

function overflowEntries<Row>(
  part: string,
  rows: Row[],
  columns: (row: Row) => string[],
): string[] {
  return rows
    .map((row, index) => ({ row, index }))
    .filter(({ index }) => index >= ROWS_PER_PART)
    .map(({ row, index }) => overflowText(part, index, columns(row)));
}

/*
 * Part IV: "Attach a detailed supporting schedule to Schedule H that separately
 * states each remaining section 721(c) property and its respective remaining
 * built-in gain ... included in the aggregate amount reported in column (e)"
 * (part-iv-2::b02). The engine writes it in Part VI. Each property prints
 * rounded; column (e) rounds the total once.
 */
const supportingSchedule = (row: PartialInterestDisposition, index: number): string =>
  `Part IV, row ${index + 1}, column (e) by property: ` +
  row.properties
    .map(
      (each) =>
        `Schedule G, Part I, line ${each.scheduleGLine} ${dollars(retainedBuiltInGain(row, each.remainingBuiltInGain))}`,
    )
    .join("; ");

interface PartRows {
  partI: AccelerationRow[];
  partII: TerminationRow[];
  partIII: SuccessorRow[];
  partIV: DispositionRow[];
  partV: Section367Row[];
}

function supplementalEntries(
  rows: PartRows,
  dispositions: PartialInterestDisposition[],
  stated: string[] | undefined,
): string[] {
  const partI = overflowEntries("I", rows.partI, (row) => [
    row.scheduleGLine,
    row.description,
    row.date,
    dollars(row.gain),
    dollars(row.basisAdjustment),
    row.partial ? "partial acceleration event" : "not a partial acceleration event",
  ]);
  const partII = overflowEntries("II", rows.partII, (row) => [
    row.scheduleGLine,
    row.description,
    row.date,
  ]);
  const partIII = overflowEntries("III", rows.partIII, (row) => [
    row.scheduleGLine,
    row.description,
    row.date,
    row.successor,
  ]);
  const partIV = overflowEntries("IV", rows.partIV, (row) => [
    row.description,
    row.date,
    row.disposed,
    row.retained,
    dollars(row.retainedGain),
  ]);
  const schedules = dispositions.map(supportingSchedule);
  const partV = overflowEntries("V", rows.partV, (row) => [
    row.scheduleGLine,
    row.description,
    row.date,
    dollars(row.gain),
    row.transferee,
  ]);
  return [...partI, ...partII, ...partIII, ...partIV, ...schedules, ...partV, ...(stated ?? [])];
}

/*
 * The copy of one partnership's Schedule H.
 *
 * DECISION (2026-11-29, by the author, 8865-schedule-h-2): successor events go
 * in Part III and section 367 transfers in Part V, each part in date order.
 * The instructions say "If more than one successor event occurs in the tax
 * year, provide the required information for each event separately in Part IV
 * in chronological date order" (irs-8865-inst-2025::sec::part-iii-2::b01) and
 * the same of section 367 transfers (part-v-2::b03), while the form prints
 * Part III "Successor Event" and Part V "Section 367 Transfer Event" with their
 * own columns, and the general instructions say to "Complete all Parts of
 * Schedule H that correspond to the box or boxes checked in Schedule G"
 * (schedule-h-form-8865-acceleration::b01). Part IV has no column for a
 * successor or a transferee, so "Part IV" reads as a copy of Part IV's own sentence.
 */
export function scheduleHCopyOf(
  fact: ForeignPartnershipScheduleHFact,
  partnership: ForeignPartnershipFactValue | undefined,
): ScheduleHCopy {
  const value = fact.value;
  const dispositions = inDateOrder(value.partialInterestDispositions);
  const rows: PartRows = {
    partI: inDateOrder(value.accelerationEvents).map(accelerationRow),
    partII: inDateOrder(value.terminationEvents).map(terminationRow),
    partIII: inDateOrder(value.successorEvents).map(successorRow),
    partIV: dispositions.map(dispositionRow),
    partV: inDateOrder(value.section367Transfers).map(section367Row),
  };
  return {
    key: fact.key,
    slug: fact.slug,
    partnership,
    successorPartnership: value.successorPartnership === true,
    treatedAsTransferor: value.treatedAsTransferor,
    ...rows,
    supplemental: supplementalEntries(rows, dispositions, value.supplementalInformation),
  };
}
