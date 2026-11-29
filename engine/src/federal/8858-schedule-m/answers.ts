/*
 * Whether an entity's Schedule M answer holds what the schedule needs. An
 * answer that does not waits: its key goes in missingInputs, so Cade asks for
 * it again, and the schedule's lines stay blank.
 */

import { STATED_LINES } from "./lines.js";
import { COLUMNS_OF_SET, type ColumnSet } from "./scope.js";

const KNOWN_FIELDS: ReadonlySet<string> = new Set(STATED_LINES.map(({ field }) => field));

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/* A transaction total or a balance: a finite amount of 0 or more. */
const isAmount = (value: unknown): boolean =>
  typeof value === "number" && Number.isFinite(value) && value >= 0;

/* A column's amounts: only lines the form has, each an amount; how many are stated. */
function statedCount(column: unknown): number | undefined {
  if (!isRecord(column)) return undefined;
  const entries = Object.entries(column).filter(([, amount]) => amount !== undefined);
  const valid = entries.every(([field, amount]) => KNOWN_FIELDS.has(field) && isAmount(amount));
  return valid ? entries.length : undefined;
}

/*
 * The count of amounts stated across the columns, or undefined when a column
 * is not one of the set's (a U.S. tax owner's column (b), column (f) outside
 * a CFC's set: schedule-m-form::b02, b04) or holds a line the form lacks.
 */
function amountCount(columns: unknown, set: ColumnSet): number | undefined {
  if (columns === undefined) return 0;
  if (!isRecord(columns)) return undefined;
  const allowed: ReadonlyArray<string> = COLUMNS_OF_SET[set];
  let count = 0;
  for (const [column, amounts] of Object.entries(columns)) {
    if (amounts === undefined) continue;
    const stated = allowed.includes(column) ? statedCount(amounts) : undefined;
    if (stated === undefined) return undefined;
    count += stated;
  }
  return count;
}

/* The entity said it had no transaction with the filer or a related entity: no Schedule M. */
export function statesNoTransactions(value: unknown): boolean {
  return isRecord(value) && value.noTransactions === true;
}

/*
 * Complete: at least one amount, every one in a column of the set. A "no
 * transactions" answer with amounts says two things, so it waits too.
 */
export function isScheduleMAnswerComplete(value: unknown, set: ColumnSet): boolean {
  if (!isRecord(value)) return false;
  const count = amountCount(value.columns, set);
  if (count === undefined) return false;
  return value.noTransactions === true ? count === 0 : count > 0;
}
