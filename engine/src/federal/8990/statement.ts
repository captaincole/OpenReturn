/*
 * A K-1 that prints a section 163(j) box as STMT (law audit 8990-F19): the
 * amount is on a statement the K-1 fact does not hold, so each Schedule A or
 * B column that reads it, and each Part I line that adds the column, is a
 * named gap instead of a sum that counts it as zero.
 */

import { unsupported, type Unsupported } from "../../types.js";
import type { BusinessInterestFigures, ScheduleEntry } from "./figures.js";
import { treatedAsPaidUnknown, type StatementColumn } from "./lines.js";

type Row = { statementColumns?: StatementColumn[] };

export const statementReason = (keys: string[]) =>
  `A K-1 prints a section 163(j) amount as STMT (${keys.join(", ")}): the amount is not known.`;

/* The gap when any of these entries prints the column as STMT, else undefined. */
export function columnGap(
  entries: ReadonlyArray<ScheduleEntry<Row>>,
  column: StatementColumn,
): Unsupported | undefined {
  const keys = entries
    .filter(({ row }) => row.statementColumns?.includes(column))
    .map(({ key }) => key);
  return keys.length === 0 ? undefined : unsupported(statementReason(keys));
}

/* Schedule A column (h), and line 3 or line 30 that take its total. */
export function treatedAsPaidGap(
  figures: BusinessInterestFigures | undefined,
): Unsupported | undefined {
  const rows = figures?.scheduleA ?? [];
  const basis = rows.map(({ row }) => row.basisHold).find((hold) => hold?.kind === "gap");
  if (basis?.kind === "gap") return unsupported(basis.reason);
  const keys = rows.filter(({ row }) => treatedAsPaidUnknown(row)).map(({ key }) => key);
  return keys.length === 0 ? undefined : unsupported(statementReason(keys));
}

/* Column (h) waits on whether a partnership is exempt this year (8990-F7): its total and lines 3, 5 and 30 wait too. */
export const treatedAsPaidOpen = (figures: BusinessInterestFigures | undefined): boolean =>
  (figures?.scheduleA ?? []).some(
    ({ row }) => row.exemptUnknown === true || row.basisHold?.kind === "waits",
  );

/* Line 24 and the lines that add it: Schedule A column (g) and Schedule B column (d). */
export const excessInterestIncomeGap = (figures: BusinessInterestFigures | undefined) =>
  figures === undefined
    ? undefined
    : columnGap([...figures.scheduleA, ...figures.scheduleB], "excessInterestIncome");
