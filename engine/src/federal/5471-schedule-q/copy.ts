/* The Schedule Q copy being printed and the binding types its parts share. */

import type { BindingFn } from "../../defineForm.js";
import type { ScheduleQCopy } from "./copies.js";
import type { Form5471ScheduleQFilingInfo } from "./filingInfo.js";
import type { ScheduleQComputed } from "./lines.js";
import type { Form5471ScheduleQ } from "./types.js";

export type Fn = BindingFn<Form5471ScheduleQ, Form5471ScheduleQFilingInfo, keyof Form5471ScheduleQ>;
/* A part's bindings by field key; bindings.ts types the whole set once for defineForm. */
export type Bindings = Record<string, Fn>;
export type FormBindings = Partial<{
  [K in keyof Form5471ScheduleQ]: BindingFn<Form5471ScheduleQ, Form5471ScheduleQFilingInfo, K>;
}>;

export function copyOf(info: Form5471ScheduleQFilingInfo): ScheduleQCopy | undefined {
  return info.form5471ScheduleQ?.copies[info.form5471ScheduleQCopyIndex ?? 0];
}

/* A field read from the copy's computed schedule: blank with no copy or no stated Schedule Q. */
export const fromSchedule =
  (pick: (schedule: ScheduleQComputed) => unknown): Fn =>
  (_, info) => {
    const schedule = copyOf(info)?.schedule;
    return schedule === undefined ? undefined : (pick(schedule) as never);
  };

/* A checkbox: checked when true, blank otherwise. */
export const checked = (value: boolean | undefined) => (value === true ? true : undefined);
