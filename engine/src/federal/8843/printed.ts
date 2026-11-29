/*
 * Form 8843: how the stated answers print. Lines 1a and 1b join two or
 * three answers; lines 7 and 11 hold one visa class letter each (the widget
 * takes 1 character); dates print as mm/dd/yyyy.
 */

import type { ExemptIndividualFactValue, PriorVisaYear } from "../../facts/index.js";
import { ISODate, isoDate } from "../../values.js";

type Answers = Partial<ExemptIndividualFactValue>;

/* Line 7: "the type of U.S. visa (J or Q)"; line 11: "(F, J, M, or Q)" (face-part-ii::b01, face-part-iii::b01). */
export const TEACHER_VISA_CLASSES = ["J", "Q"] as const;
export const STUDENT_VISA_CLASSES = ["F", "J", "M", "Q"] as const;

/* A stated YYYY-MM-DD date as mm/dd/yyyy. */
export const printedDate = (date: string | undefined): string | undefined =>
  date === undefined ? undefined : ISODate.usSlash(isoDate(date));

/*
 * Line 1a: "Enter your nonimmigrant visa type (for example, F-1, F-2, J-1,
 * J-2, H1-B, etc.) and the corresponding date of the most recent entry to the
 * United States" (irs-8843-form-2025::sec::line-1a::b01).
 */
export function line1aText(value: Answers): string | undefined {
  const entered = printedDate(value.entryDate);
  return value.visaType && entered ? `${value.visaType}, ${entered}` : undefined;
}

/*
 * Line 1b: the status on the last day of the tax year; "If your status has
 * changed while in the United States ... enter the date of change and previous
 * status" (line-1b::b01).
 */
export function line1bText(value: Answers): string | undefined {
  if (value.currentStatus === undefined) return undefined;
  const change = value.statusChange;
  if (change === undefined) return value.currentStatus;
  return `${value.currentStatus}, changed ${printedDate(change.date)} from ${change.previousStatus}`;
}

/*
 * Lines 7 and 11, one year: the class letter of the visa held that year, when
 * it is one the line names. Another class, or no visa, leaves the box blank
 * (QUESTIONS.md item 3).
 */
export function visaClassFor(
  value: Answers,
  year: PriorVisaYear,
  classes: readonly string[],
): string | undefined {
  const letter = value.visaClassByYear?.[year]?.trim().charAt(0).toUpperCase();
  return letter !== undefined && classes.includes(letter) ? letter : undefined;
}

/* "Your first name and initial" (face-header::b01). */
export const firstAndInitial = (
  first: string | undefined,
  initial: string | undefined,
): string | undefined =>
  first === undefined ? undefined : initial ? `${first} ${initial}` : first;
