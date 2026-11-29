/*
 * The copy being printed and the small helpers its bindings share. A part of
 * the form prints only when the filer's categories complete it and its
 * answers are stated; while an answer is missing, its lines are blank and the
 * fact key is in the form's missingInputs (resolveInfo.ts).
 */

import type { BindingFn } from "../../defineForm.js";
import { roundDollars } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import type { Form5471Copy, Form5471Need } from "./corporations.js";
import type { Form5471FilingInfo } from "./filingInfo.js";
import type { InsideSchedule } from "./lines.js";
import type { Form5471 } from "./types.js";

export type Fn = BindingFn<Form5471, Form5471FilingInfo, keyof Form5471>;
/* A part's bindings by field key; bindings.ts types the whole set once for defineForm. */
export type Bindings = Record<string, Fn>;
export type FormBindings = Partial<{
  [K in keyof Form5471]: BindingFn<Form5471, Form5471FilingInfo, K>;
}>;

export function copyOf(info: Form5471FilingInfo): Form5471Copy | undefined {
  return info.form5471?.copies[info.form5471CopyIndex ?? 0];
}

/* The copy, when its categories complete the schedule and none of the given answers is missing. */
export function completedCopy(
  info: Form5471FilingInfo,
  schedule: InsideSchedule,
  needs: readonly Form5471Need[],
): Form5471Copy | undefined {
  const copy = copyOf(info);
  if (copy === undefined || !copy.required[schedule]) return undefined;
  return copy.needs.some((need) => needs.includes(need)) ? undefined : copy;
}

/* A Yes box and its No box for one answer: Yes when true, No when false, both blank when unanswered. */
export const yesBox = (answer: boolean | undefined) => (answer === true ? true : undefined);
export const noBox = (answer: boolean | undefined) => (answer === false ? true : undefined);

/* A stated amount, rounded to whole units; blank when absent. */
export const amountOf = (value: number | undefined) => roundDollars(value);

/* A stated amount that the form asks only after a "Yes". */
export const amountAfterYes = (answer: boolean | undefined, value: number | undefined) =>
  answer === true ? roundDollars(value) : undefined;

/*
 * A table with more rows than the form prints. The instructions say "complete
 * all entry spaces in the section and attach the remaining information on
 * additional sheets" (irs-5471-inst-2025::sec::specific-instructions::b01);
 * the engine attaches no sheets, so the last row of the table names the gap.
 */
export function overflowGap(what: string, count: number, printed: number): Unsupported {
  return unsupported(
    `${count} ${what} do not fit the ${printed} rows the form prints; the rest go on an attached sheet, which the engine does not write.`,
  );
}

/* A percentage as entered on the form: "100", "62.5". */
export const percentText = (value: number | undefined) =>
  value === undefined ? undefined : String(value);

/* The digits of an identifying number, with no regex: "400-00-8880" → "400008880". */
export const digitsOf = (value: string) =>
  [...value].filter((character) => character >= "0" && character <= "9").join("");
