/*
 * Form 8865 Schedule N: transactions between the controlled foreign
 * partnership and the filer or related persons, in four columns
 * (irs-8865-face-2025::sec::face-page-6::b01, ::b02). Pure functions of amounts
 * in dollars (translate.ts).
 */

import type {
  ForeignPartnershipStatementsFactValue,
  ScheduleNColumn,
  ScheduleNStatedLine,
} from "../../facts/index.js";
import type { UnitsPerDollar } from "../../money.js";
import { roundDollars, sumOrBlank } from "../../money.js";
import { inDollars } from "./translate.js";

export type ScheduleNLine = ScheduleNStatedLine | "9" | "19";
export type ScheduleNColumnLines = Partial<Record<ScheduleNLine, number>>;
export type ScheduleNLines = Record<ScheduleNColumn, ScheduleNColumnLines>;

/* Lines 1 to 8, added on line 9: what the partnership sold, received or was paid. */
const RECEIVED_LINES = ["1", "2", "3", "4", "5", "6", "7", "8"] as const;
/* Lines 10 to 18, added on line 19: what it bought or paid. */
const PAID_LINES = ["10", "11", "12", "13", "14", "15", "16", "17", "18"] as const;

/* One column: each stated line rounded, line 9 "Add lines 1 through 8", line 19 "Add lines 10 through 18". */
export function scheduleNColumn(
  stated: Partial<Record<ScheduleNStatedLine, number>>,
): ScheduleNColumnLines {
  const entries = Object.entries(stated) as Array<[ScheduleNStatedLine, number | undefined]>;
  const line = Object.fromEntries(
    entries.map(([key, amount]) => [key, roundDollars(amount)]),
  ) as Partial<Record<ScheduleNStatedLine, number>>;
  const line9 = sumOrBlank(...RECEIVED_LINES.map((key) => line[key]));
  const line19 = sumOrBlank(...PAID_LINES.map((key) => line[key]));
  return { ...line, "9": line9, "19": line19 };
}

/*
 * Every column, in dollars. "Category 2 filers don't have to complete column
 * (d)" (irs-8865-inst-2025::sec::schedule-n-transactions-between::b01): with
 * withColumnD false, column (d) is blank.
 */
export function scheduleNLines(
  stated: ForeignPartnershipStatementsFactValue["relatedTransactions"],
  rate: UnitsPerDollar | undefined,
  withColumnD: boolean,
): ScheduleNLines {
  const lineEntries = Object.entries(stated ?? {}) as Array<
    [ScheduleNStatedLine, Partial<Record<ScheduleNColumn, number>>]
  >;
  const columnOf = (column: ScheduleNColumn): ScheduleNColumnLines => {
    if (column === "d" && !withColumnD) return {};
    const amounts = lineEntries.map(([key, columns]) => [key, inDollars(columns[column], rate)]);
    return scheduleNColumn(Object.fromEntries(amounts));
  };
  return { a: columnOf("a"), b: columnOf("b"), c: columnOf("c"), d: columnOf("d") };
}
