/*
 * Schedule G (Form 8865) page 1: the header, Part I (the section 721(c)
 * properties) and Part II (remaining built-in gain, remedial income, gain
 * recognized). Lines 1 to 4 are the four properties with the highest fair
 * market value; line 4a adds the rest (lines.ts).
 */

import {
  checked,
  filerId,
  filerName,
  fromCopy,
  fromLine,
  fromSchedule,
  yesNoBoxes,
  type Binding,
} from "./access.js";
import { FACE_LINES, type EventName, type StatementLine } from "./lines.js";

/* Part I column 7: (a) to (e). */
const EVENT_COLUMNS: Array<[string, EventName]> = [
  ["7a", "acceleration"],
  ["7b", "termination"],
  ["7c", "successor"],
  ["7d", "taxDisposition"],
  ["7e", "section367Transfer"],
];

const header: Record<string, Binding> = {
  "0.header.name_of_filer": fromCopy(filerName),
  "0.header.filer_identification_number": fromCopy(filerId),
  // The partnership's Form 8865 items G1, G2(a) and G2(b) (item-g2-b::b02: the reference ID number is used on Form 8865 "its schedules").
  "0.header.partnership_name": fromCopy((copy) => copy.partnership.name),
  "0.header.partnership_ein": fromCopy((copy) => copy.partnership.ein),
  "0.header.reference_id_number": fromCopy((copy) => copy.partnership.referenceId),
  "0.header.successor_partnership": fromSchedule((schedule) =>
    checked(schedule.answers.successorPartnership),
  ),
  // "Name of U.S. transferor": a stated name (a partnership treated as the U.S. transferor), else the filer.
  "0.header.us_transferor_name": fromSchedule(
    (schedule, copy, info) => schedule.answers.usTransferorName?.trim() || filerName(copy, info),
  ),
  "0.header.successor_us_transferor": fromSchedule((schedule) =>
    checked(schedule.answers.successorUsTransferor),
  ),
  // filing-year::b01.
  "0.header.filing_year_tax_year_of_contribution": fromSchedule((schedule) =>
    checked(schedule.filingYear.contributionYear),
  ),
  "0.header.filing_year_annual_reporting": fromSchedule((schedule) =>
    checked(schedule.filingYear.annualReporting),
  ),
};

/* Part I, one of lines 1 to 4 (note-schedule-o-transfer-of-property-to-a-foreign::b01, ::b02). */
function partILine(index: number): Record<string, Binding> {
  const prefix = `0.part1.${index + 1}_col_`;
  const events = Object.fromEntries(
    EVENT_COLUMNS.map(([column, name]) => [
      `${prefix}${column}`,
      fromLine(index, (line) => checked(line.events[name])),
    ]),
  );
  return {
    [`${prefix}1`]: fromLine(index, (line) => line.contributionYear),
    [`${prefix}2`]: fromLine(index, (line) => line.description),
    [`${prefix}3`]: fromLine(index, (line) => line.recoveryPeriod),
    [`${prefix}4`]: fromLine(index, (line) => checked(line.section197f9)),
    [`${prefix}5`]: fromLine(index, (line) => checked(line.effectivelyConnected)),
    [`${prefix}6a`]: fromLine(index, (line) => line.fairMarketValue),
    [`${prefix}6b`]: fromLine(index, (line) => line.basis),
    [`${prefix}6c`]: fromLine(index, (line) => line.builtInGain),
    ...events,
  };
}

/* A field of line 4a; blank with four or fewer properties. */
const fromStatementLine = (pick: (line: StatementLine) => string | number | true | undefined) =>
  fromSchedule((schedule) =>
    schedule.statement === undefined ? undefined : pick(schedule.statement),
  );

/* Line 4a: the properties on the attached statement, added (part-i-2::b01). */
function lineFourA(): Record<string, Binding> {
  const prefix = "0.part1.4a_col_";
  const events = Object.fromEntries(
    EVENT_COLUMNS.map(([column, name]) => [
      `${prefix}${column}`,
      fromStatementLine((line) => checked(line.events[name])),
    ]),
  );
  const lastLine = (line: StatementLine) => line.firstLine + line.count - 1;
  return {
    [`${prefix}2`]: fromStatementLine((line) =>
      line.count === 1
        ? `1 property (line ${line.firstLine})`
        : `${line.count} properties (lines ${line.firstLine} to ${lastLine(line)})`,
    ),
    [`${prefix}4`]: fromStatementLine((line) => checked(line.section197f9)),
    [`${prefix}5`]: fromStatementLine((line) => checked(line.effectivelyConnected)),
    [`${prefix}6a`]: fromStatementLine((line) => line.fairMarketValue),
    [`${prefix}6b`]: fromStatementLine((line) => line.basis),
    [`${prefix}6c`]: fromStatementLine((line) => line.builtInGain),
    ...events,
  };
}

/* Part II, one of lines 1 to 4 (part-ii::b01 to ::b03). */
function partIILine(index: number): Record<string, Binding> {
  const prefix = `0.part2.${index + 1}_col_`;
  return {
    [`${prefix}a`]: fromLine(index, (line) => line.remainingAtStart),
    [`${prefix}b`]: fromLine(index, (line) => line.remainingAtEnd),
    [`${prefix}c`]: fromLine(index, (line) => line.remedialIncome),
    [`${prefix}d`]: fromLine(index, (line) => line.accelerationGain),
    [`${prefix}e`]: fromLine(index, (line) => line.section367Gain),
  };
}

/* "Total must include any amounts included on an attached statement" (the form face, Part II). */
const partIITotals: Record<string, Binding> = {
  "0.part2.total_col_a": fromSchedule((schedule) => schedule.totals.remainingAtStart),
  "0.part2.total_col_b": fromSchedule((schedule) => schedule.totals.remainingAtEnd),
  "0.part2.total_col_c": fromSchedule((schedule) => schedule.totals.remedialIncome),
  "0.part2.total_col_d": fromSchedule((schedule) => schedule.totals.accelerationGain),
  "0.part2.total_col_e": fromSchedule((schedule) => schedule.totals.section367Gain),
};

const faceLines = Array.from({ length: FACE_LINES }, (_, index) => index);

export const page1Bindings: Record<string, Binding> = {
  ...header,
  ...Object.assign({}, ...faceLines.map(partILine)),
  ...lineFourA(),
  ...yesNoBoxes(
    "0.part1.tiered_partnership_rules",
    (schedule) => schedule.answers.tieredPartnershipRules,
  ),
  ...Object.assign({}, ...faceLines.map(partIILine)),
  ...partIITotals,
};
