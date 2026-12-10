/*
 * How a Schedule K-1 (Form 8865) binding reaches its copy: the form's gap, and
 * a copy whose K-1 fact waits (its lines are blank, and the resolver lists the
 * fact as missing).
 */

import type { PartnerK1Share } from "../../facts/index.js";
import { unsupported, type Unsupported } from "../../types.js";
import type { Form8865ScheduleK1FilingInfo, ScheduleK1Copy } from "./filingInfo.js";

export type Value = string | number | boolean | Unsupported | undefined;
export type Binding = (form: unknown, info: Form8865ScheduleK1FilingInfo) => Value;

/* This copy's K-1: the first copy is the first partnership's filer's own. */
const copyOf = (info: Form8865ScheduleK1FilingInfo): ScheduleK1Copy | undefined =>
  info.form8865ScheduleK1Copies?.[info.form8865ScheduleK1CopyIndex ?? 0];

/* A field from the partnership or the partner; only the form's gap blocks it. */
export function fromCopy(
  pick: (copy: ScheduleK1Copy, info: Form8865ScheduleK1FilingInfo) => Value,
): Binding {
  return (_, info) => {
    if (info.form8865ScheduleK1Gap) return unsupported(info.form8865ScheduleK1Gap);
    const copy = copyOf(info);
    return copy === undefined ? undefined : pick(copy, info);
  };
}

/* A field from the K-1's items and boxes: blank while its fact waits. */
export function fromK1(pick: (k1: PartnerK1Share, copy: ScheduleK1Copy) => Value): Binding {
  return fromCopy((copy) => (copy.k1 === undefined ? undefined : pick(copy.k1, copy)));
}

/* A checked box prints; an unchecked one is blank. */
export const checked = (answer: boolean | undefined): true | undefined =>
  answer === true ? true : undefined;
