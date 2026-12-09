/*
 * Schedule A (Form 5713): the schedules of the factor fact, joined to the
 * operations of the boycott report by id. Pure functions; the arithmetic is
 * in lines.ts.
 */

import type {
  BoycottOperation,
  InternationalBoycottReportValue,
} from "../../facts/kinds/internationalBoycott.js";
import {
  isBoycottOfIsrael,
  type BoycottFactorSchedule,
  type BoycottOperationAmounts,
  type InternationalBoycottFactorValue,
} from "../../facts/kinds/internationalBoycottFactor.js";
import { scheduleALines, scheduleRow, type ScheduleALines, type ScheduleARow } from "./lines.js";

/* One printed Schedule A: one boycott. */
export interface ScheduleACopy {
  boycottedCountry: string;
  israel: boolean;
  rows: ScheduleARow[];
  lines: ScheduleALines;
}

/* Every schedule, a gap that holds them all back, or the operations whose amounts are still missing. */
export type ScheduleAOutcome =
  { copies: ScheduleACopy[] } | { gap: string } | { waitingFor: string[] };

/* Lines 8 and 9 of Form 5713 are the boycott of Israel; line 10 is any other boycott (facts/kinds/internationalBoycott.ts). */
const inIsraelTables = (operation: BoycottOperation) => operation.table !== "other_boycott";

/*
 * The contradictions that make every schedule a gap: an operation the report
 * does not list, an operation on two schedules, an operation on the schedule
 * of another boycott than its Form 5713 table, and two schedules for one
 * boycott ("use a separate Schedule A for each boycott",
 * irs-5713-scha-form-2025::sec::face-page-1::b01).
 */
function contradiction(
  report: InternationalBoycottReportValue,
  schedules: readonly BoycottFactorSchedule[],
): string | undefined {
  const byId = new Map(report.operations.map((operation) => [operation.id, operation]));
  const countries = schedules.map((schedule) => schedule.boycottedCountry.trim().toLowerCase());
  if (new Set(countries).size < countries.length) {
    return "The factor fact has two schedules for one boycotted country: a boycott has one Schedule A (irs-5713-scha-form-2025::sec::specific-instructions::b01).";
  }
  const seen = new Set<string>();
  for (const schedule of schedules) {
    for (const { operationId } of schedule.operations) {
      const operation = byId.get(operationId);
      if (operation === undefined) {
        return `The factor fact names operation "${operationId}", which the boycott report does not list.`;
      }
      if (seen.has(operationId)) {
        return `The factor fact puts operation "${operationId}" on two schedules: an operation is on one line of one schedule (irs-5713-scha-form-2025::sec::columns-1-through-4::b01).`;
      }
      seen.add(operationId);
      if (inIsraelTables(operation) !== isBoycottOfIsrael(schedule.boycottedCountry)) {
        return `Operation "${operationId}" is on the schedule for the boycott of ${schedule.boycottedCountry}, but Form 5713 lists it on line ${inIsraelTables(operation) ? "8 or 9 (the boycott of Israel)" : "10 (another boycott)"}.`;
      }
    }
  }
  return undefined;
}

/*
 * The operations still without amounts. "All your operations in a boycotting
 * country are considered to be boycott operations, unless you rebut the
 * presumption" (irs-5713-scha-form-2025::sec::boycott-operations::b01; IRC § 999(b)(1)),
 * so an Israel schedule requires every Form 5713 line 8/9 operation and a
 * non-Israel schedule requires every Form 5713 line 10 operation, except
 * operations marked outsideBoycottingCountry (boycott-operations::b02); any
 * entered operation that is not rebutted needs its three amounts.
 */
function missingAmounts(
  report: InternationalBoycottReportValue,
  schedules: readonly BoycottFactorSchedule[],
): string[] {
  const entries = schedules.flatMap((schedule) => schedule.operations);
  const entered = new Set(entries.map((entry) => entry.operationId));
  const israel = schedules.some((schedule) => isBoycottOfIsrael(schedule.boycottedCountry));
  const other = schedules.some((schedule) => !isBoycottOfIsrael(schedule.boycottedCountry));
  const presumedBoycott = (operation: BoycottOperation) =>
    operation.outsideBoycottingCountry !== true && (inIsraelTables(operation) ? israel : other);
  const unlisted = report.operations
    .filter(presumedBoycott)
    .filter((operation) => !entered.has(operation.id));
  const incomplete = entries.filter(
    (entry) =>
      entry.rebutted !== true &&
      (entry.purchases === undefined || entry.sales === undefined || entry.payroll === undefined),
  );
  return [
    ...unlisted.map((operation) => operation.id),
    ...incomplete.map((entry) => entry.operationId),
  ];
}

/*
 * The rows of one schedule, in the order recorded. A rebutted operation has no
 * row: line 1 does "not include amounts attributable to operations for which
 * you rebutted the presumption" (irs-5713-scha-form-2025::sec::line-1::b01).
 */
function rowsOf(
  entries: readonly BoycottOperationAmounts[],
  byId: ReadonlyMap<string, BoycottOperation>,
): ScheduleARow[] {
  return entries
    .filter((entry) => entry.rebutted !== true)
    .map((entry) =>
      scheduleRow(entry.operationId, byId.get(entry.operationId)?.country ?? "", {
        purchases: entry.purchases ?? 0,
        sales: entry.sales ?? 0,
        payroll: entry.payroll ?? 0,
      }),
    );
}

/*
 * Column (1): "Enter the name of the country that requires participation in
 * or cooperation with an international boycott as a condition of doing
 * business in that country" (irs-5713-scha-form-2025::sec::columns-1-through-4::b01):
 * the operation's country on Form 5713, which lines 8 to 10 name the same way.
 */
export function scheduleACopies(
  report: InternationalBoycottReportValue,
  factor: InternationalBoycottFactorValue,
): ScheduleAOutcome {
  const gap = contradiction(report, factor.schedules);
  if (gap !== undefined) return { gap };
  const waitingFor = missingAmounts(report, factor.schedules);
  if (waitingFor.length > 0) return { waitingFor };
  const byId = new Map(report.operations.map((operation) => [operation.id, operation]));
  return {
    copies: factor.schedules.map((schedule) => {
      const rows = rowsOf(schedule.operations, byId);
      return {
        boycottedCountry: schedule.boycottedCountry.trim(),
        israel: isBoycottOfIsrael(schedule.boycottedCountry),
        rows,
        lines: scheduleALines(rows, factor),
      };
    }),
  };
}
