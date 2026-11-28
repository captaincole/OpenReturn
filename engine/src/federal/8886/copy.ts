/*
 * The transaction a copy of Form 8886 prints, and the helpers every line of
 * the copy uses. Each content line is a stated answer of that transaction.
 */

import type { ParsedReportableTransaction, ReportableTransactionFact } from "../../facts/index.js";
import { unsupported, type Unsupported } from "../../types.js";
import type { Form8886FilingInfo } from "./filingInfo.js";
import { descriptionRows } from "./lines.js";

export type Answer<T> = (form: unknown, info: Form8886FilingInfo) => T | Unsupported | undefined;

/* The transaction this copy prints; undefined on a copy with none. */
export const transactionOf = (info: Form8886FilingInfo): ReportableTransactionFact | undefined =>
  info.form8886Transactions?.[info.form8886CopyIndex ?? 0];

/* The form files on this return: a transaction to print, or the decision with none. */
export const files = (info: Form8886FilingInfo): boolean =>
  info.form8886Transactions !== undefined || info.form8886Gap !== undefined;

/* A line of this copy's transaction: a gap when the decision files the form with no transaction. */
export function answer<T>(
  pick: (
    value: ParsedReportableTransaction,
    info: Form8886FilingInfo,
  ) => T | Unsupported | undefined,
): Answer<T> {
  return (_, info) => {
    if (info.form8886Gap) return unsupported(info.form8886Gap);
    const transaction = transactionOf(info);
    return transaction === undefined ? undefined : pick(transaction.value, info);
  };
}

/* A checkbox: checked (true) or blank. */
export const checked = (on: boolean | undefined): true | undefined =>
  on === true ? true : undefined;

/*
 * Row `row` (1 to rowCount) of a description laid over the paper's rows. Text
 * that needs more rows than the paper has makes every row a gap: the engine
 * writes no additional sheet (QUESTIONS.md item 7).
 */
export function descriptionRow(
  text: string | undefined,
  row: number,
  layout: { width: number; rowCount: number; line: string },
): string | Unsupported | undefined {
  if (text === undefined) return undefined;
  const laid = descriptionRows(text, layout.width, layout.rowCount);
  if (laid.kind === "overflow") {
    return unsupported(
      `The line ${layout.line} description needs ${laid.rowsNeeded} rows and the form has ${layout.rowCount}; the engine writes no additional sheet.`,
    );
  }
  return laid.rows[row - 1];
}

/* A gap for a line with more entries than the paper has room for. */
export const tooManyEntries = (
  line: string,
  count: number,
  room: number,
  what: string,
): Unsupported =>
  unsupported(
    `Line ${line} lists ${count} ${what} and the form has room for ${room}; the engine writes no additional sheet.`,
  );
