/*
 * How a Schedule G binding reaches its copy: the form's gap, a copy whose
 * answers make every line unsupported, and a copy that waits for its fact.
 */

import { unsupported, type Unsupported } from "../../types.js";
import { namesOnReturn } from "../returnNames.js";
import type { Form8865ScheduleGFilingInfo, ScheduleGCopy, ScheduleGLines } from "./filingInfo.js";
import type { PropertyLines } from "./lines.js";

export type Value = string | number | boolean | Unsupported | undefined;
export type Binding = (form: unknown, info: Form8865ScheduleGFilingInfo) => Value;

/* This copy's partnership: the first copy is the first partnership's. */
const copyOf = (info: Form8865ScheduleGFilingInfo): ScheduleGCopy | undefined =>
  info.form8865ScheduleGCopies?.[info.form8865ScheduleGCopyIndex ?? 0];

/* A header field from the partnership's Form 8865 fact; only the form's gap blocks it. */
export function fromCopy(
  pick: (copy: ScheduleGCopy, info: Form8865ScheduleGFilingInfo) => Value,
): Binding {
  return (_, info) => {
    if (info.form8865ScheduleGGap) return unsupported(info.form8865ScheduleGGap);
    const copy = copyOf(info);
    return copy === undefined ? undefined : pick(copy, info);
  };
}

/* A field from the Schedule G answers: blank while they wait, a gap when they cannot fill the form. */
export function fromSchedule(
  pick: (schedule: ScheduleGLines, copy: ScheduleGCopy, info: Form8865ScheduleGFilingInfo) => Value,
): Binding {
  return fromCopy((copy, info) => {
    if (copy.gap) return unsupported(copy.gap);
    return copy.schedule === undefined ? undefined : pick(copy.schedule, copy, info);
  });
}

/* A field of the property on face line `index + 1`; blank when there is none. */
export function fromLine(index: number, pick: (line: PropertyLines) => Value): Binding {
  return fromSchedule((schedule) => {
    const line = schedule.lines[index];
    return line === undefined ? undefined : pick(line);
  });
}

/* A checked box prints; an unchecked one is blank. */
export const checked = (answer: boolean | undefined): true | undefined =>
  answer === true ? true : undefined;

/* The "Yes" and "No" boxes of one answer; an answer not asked leaves both blank. */
export function yesNoBoxes(
  prefix: string,
  answer: (schedule: ScheduleGLines) => boolean | undefined,
): Record<string, Binding> {
  return {
    [`${prefix}_yes`]: fromSchedule((schedule) => checked(answer(schedule) === true)),
    [`${prefix}_no`]: fromSchedule((schedule) => checked(answer(schedule) === false)),
  };
}

/* "Name of person filing Form 8865": the owner of the interest; on a joint return with no owner, both spouses. */
export function filerName(
  copy: ScheduleGCopy,
  info: Form8865ScheduleGFilingInfo,
): string | undefined {
  const owner = copy.partnership.owner;
  const first = owner === "spouse" ? info.spouseFirstName : info.taxpayerFirstName;
  const last = owner === "spouse" ? info.spouseLastName : info.taxpayerLastName;
  if (owner === undefined) return namesOnReturn(info);
  return first && last ? `${first} ${last}` : undefined;
}

/* "For individuals, use a social security number" (irs-8865-inst-2025::sec::identifying-numbers-and-addresses::b01). */
export const filerId = (copy: ScheduleGCopy, info: Form8865ScheduleGFilingInfo) =>
  copy.partnership.owner === "spouse" ? info.spouseSSN : info.taxpayerSSN;
