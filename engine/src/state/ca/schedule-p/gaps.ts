/*
 * Reading a gap on Schedule P (540). The form accessor reads a gap as
 * undefined, like a blank line, so a total or a balance read that way would
 * count an unknown amount as 0 (law audit schedule-p-F5 and F6). These
 * helpers read each line's result through valueOrGap: a line that reads a gap
 * is that gap, with its reason.
 */

import { valueOrGap } from "../../../defineForm.js";
import { numberOrBlank } from "../../../money.js";
import type { Unsupported } from "../../../types.js";

export const isGap = (value: unknown): value is Unsupported =>
  typeof value === "object" && value !== null && "unsupported" in value;

/* The first gap among the lines read, else undefined. */
export function gapIn(form: unknown, ...fieldIds: string[]): Unsupported | undefined {
  for (const fieldId of fieldIds) {
    const value = valueOrGap(form, fieldId);
    if (isGap(value)) return value;
  }
  return undefined;
}

/*
 * The first filled column (c) among the rows, listed from the bottom up: the
 * balance the next row starts from. A gap on a row stops the read: the rows
 * after it cannot know their balance. Undefined when no row is filled.
 */
export function lastBalance(
  form: unknown,
  fieldIds: readonly string[],
): number | Unsupported | undefined {
  for (const fieldId of fieldIds) {
    const value = valueOrGap(form, fieldId);
    if (isGap(value)) return value;
    const balance = numberOrBlank(value);
    if (balance !== undefined) return balance;
  }
  return undefined;
}
