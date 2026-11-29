/*
 * How a field of Form 8858 reads its copy (copies.ts): blank with no copy, the
 * whole-form gap when there is one, and a figured line's own gap as
 * unsupported.
 */

import type { BindingFn } from "../../defineForm.js";
import { unsupported, type Unsupported } from "../../types.js";
import type { Form8858Copy } from "./copies.js";
import type { Form8858FilingInfo } from "./filingInfo.js";
import type { Gap } from "./schedules.js";
import type { Form8858 } from "./types.js";

export type Bindings = Partial<{
  [K in keyof Form8858]: BindingFn<Form8858, Form8858FilingInfo, K>;
}>;
export type Value = string | number | boolean | undefined;
export type LineFn = (form: unknown, info: Form8858FilingInfo) => Value | Unsupported;

/* The copy this print shows, or the whole-form gap. */
export function copyOf(info: Form8858FilingInfo): Form8858Copy | Unsupported | undefined {
  if (info.form8858Gap !== undefined) return unsupported(info.form8858Gap);
  return info.form8858Copies?.[info.form8858CopyIndex ?? 0];
}

/* A field of this copy: blank with no copy, unsupported with a whole-form gap. */
export function onCopy(pick: (copy: Form8858Copy) => Value | Unsupported): LineFn {
  return (_, info) => {
    const copy = copyOf(info);
    if (copy === undefined || "reason" in copy) return copy;
    return pick(copy);
  };
}

/* A figured amount: its gap as unsupported. */
export function figured(value: number | Gap | undefined): number | Unsupported | undefined {
  if (typeof value === "object") return unsupported(value.gap);
  return value;
}

/* The Yes box of a Yes/No question: checked on Yes. */
export const yesBox = (answer: boolean | undefined): true | undefined =>
  answer === true ? true : undefined;

/* The No box: checked on No. */
export const noBox = (answer: boolean | undefined): true | undefined =>
  answer === false ? true : undefined;

/* A field that an individual filer never completes, with the instruction that says so above it. */
export const neverForAnIndividual: LineFn = () => undefined;

/* "YYYY-MM-DD" as "MM/DD/YYYY". */
export function printedDate(isoDay: string | undefined): string | undefined {
  if (isoDay === undefined) return undefined;
  const [year, month, day] = isoDay.split("-");
  return `${month}/${day}/${year}`;
}
