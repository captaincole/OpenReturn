/*
 * Form 8865 page 6: Schedule N. "All Category 1 filers must complete Schedule
 * N"; "Category 2 filers are required to complete columns (a), (b), and (c)"
 * (irs-8865-inst-2025::sec::schedule-n-transactions-between::b01). The lines
 * are transactions.ts.
 */

import { SCHEDULE_N_COLUMNS } from "../../facts/index.js";
import { fromStatements, type Binding } from "./access.js";
import type { ScheduleNLine } from "./transactions.js";

const SCHEDULE_N_LINES: ScheduleNLine[] = [
  "1",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "10",
  "11",
  "12",
  "13",
  "14",
  "15",
  "16",
  "17",
  "18",
  "19",
  "20",
  "21",
];

export const transactionBindings: Record<string, Binding> = Object.fromEntries(
  SCHEDULE_N_LINES.flatMap((line) =>
    SCHEDULE_N_COLUMNS.map((column): [string, Binding] => [
      `5.sched_n.${line}_col_${column}`,
      fromStatements(
        (completes) => completes.scheduleN,
        (statements) => statements.scheduleN[column][line],
        true,
      ),
    ]),
  ),
);
