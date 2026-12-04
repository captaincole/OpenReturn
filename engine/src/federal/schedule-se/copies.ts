/*
 * The Schedules SE of a return: one for each person whose facts make them
 * file (spec.ts copies), the taxpayer's first. The engine evaluates only the
 * first copy, so a form that adds both spouses' Schedules SE reads the first
 * copy's field and adds each later copy's line, figured by the resolver from
 * the same arithmetic (printedLines.ts). "Enter the combined SE tax on
 * Schedule 2 (Form 1040), line 4" (irs-1040sse-inst-2025::sec::joint-returns::b01).
 */

import { isUnsupported, type LineAmount } from "../../lineAmount.js";
import { sumOrBlank } from "../../money.js";
import type { ScheduleSEFilingInfo, SelfEmployedPerson } from "./filingInfo.js";
import type { ScheduleSELines } from "./printedLines.js";

type Info = Pick<ScheduleSEFilingInfo, "mustFile" | "scheduleSEPeople" | "scheduleSECopyIndex">;

export const filesScheduleSE = (info: Pick<ScheduleSEFilingInfo, "mustFile">): boolean =>
  info.mustFile?.["schedule-se"]?.value === true;

/*
 * The people whose Schedule SE files, in copy order; none when the form does
 * not file. A form that files by decision alone is the first person's.
 */
export function filersOf(info: Info): SelfEmployedPerson[] {
  if (!filesScheduleSE(info)) return [];
  const people = info.scheduleSEPeople ?? [];
  const filing = people.filter((person) => person.files === true);
  return filing.length > 0 ? filing : people.slice(0, 1);
}

/* The person of the copy being evaluated: copy 0 is the first filer. */
export function personOfCopy(info: Info): SelfEmployedPerson | undefined {
  return filersOf(info)[info.scheduleSECopyIndex ?? 0];
}

/* The lines of the copy being evaluated; empty when no person files. */
export function linesOfCopy(info: Info): ScheduleSELines {
  return personOfCopy(info)?.lines ?? {};
}

/*
 * A line added over every Schedule SE: the first copy's evaluated field plus
 * each later copy's line. A later copy's gap is the line's gap; blank when
 * every copy's line is blank.
 */
export function withLaterCopies(
  first: unknown,
  info: Info,
  field: keyof ScheduleSELines,
): LineAmount {
  const later = filersOf(info)
    .slice(1)
    .map((person) => person.lines[field]);
  const gap = later.find(isUnsupported);
  if (gap) return gap;
  return sumOrBlank(first, ...later);
}

/*
 * One person's line: the first copy's evaluated field when the person's copy
 * is the first, else the line the resolver figured. Undefined when the person
 * files no Schedule SE. With no people in the slots, the first copy is the
 * taxpayer's.
 */
export function lineOfPerson(
  form: { readonly [fieldId: string]: unknown },
  info: Info,
  owner: SelfEmployedPerson["owner"],
  field: keyof ScheduleSELines,
): LineAmount {
  const filers = filersOf(info);
  const index =
    filers.length === 0
      ? owner === "taxpayer"
        ? 0
        : -1
      : filers.findIndex((person) => person.owner === owner);
  if (index < 0) return undefined;
  if (index === 0) {
    const value = form[`schedule-se.${field}`];
    return typeof value === "number" ? value : undefined;
  }
  const value = filers[index].lines[field];
  return typeof value === "number" || isUnsupported(value) ? value : undefined;
}

/*
 * Line 6 from facts, added over every person who files, for Form 8959's Who
 * Must File and Form 4563: line 4c (0 under $400 without church employee
 * income) plus line 5b. 0 when Schedule SE is not filed, undefined while its
 * must-file answer or a part of line 3 is open.
 */
export function selfEmploymentIncome(info: Info): number | undefined {
  const filed = info.mustFile?.["schedule-se"]?.value;
  if (filed === false) return 0;
  if (filed === undefined) return undefined;
  const amounts = filersOf(info).map((person) => person.line6);
  if (amounts.length === 0 || amounts.some((amount) => amount === undefined)) return undefined;
  return sumOrBlank(...amounts);
}

/*
 * Line 3 from facts, added over every person with self-employment, whether
 * or not the person's Schedule SE files: the return's net profit for self-
 * employment. Undefined with none, or while a person's line 3 waits.
 */
export function returnLine3(
  info: Pick<ScheduleSEFilingInfo, "scheduleSEPeople">,
): number | undefined {
  const people = info.scheduleSEPeople ?? [];
  const waits = people.some(
    (person) =>
      person.line3 === undefined &&
      (person.scheduleCNetProfitWaits || person.farmNetProfitWaits || person.farmNetProfitGap),
  );
  return waits ? undefined : sumOrBlank(...people.map((person) => person.line3));
}
