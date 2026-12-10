/*
 * Whether a person's Social Security number counts for the rules that need a
 * number valid for employment and issued by the due date of the return: the
 * child tax credit (section 24(h)(7)), the earned income credit (section
 * 32(m)), the Schedule 1-A deductions for tips, overtime and seniors
 * (sections 224(e), 225(d), 151(d)(5)(C)(iv), which take the meaning of
 * section 24(h)(7)) and the Trump account (section 6434(e)).
 *
 * DECISION (2026-12-10, facts-2): one optional answer for each person, the
 * taxpayer, the spouse and each dependent: "this person's SSN is not valid
 * for employment, or was issued after the due date of the return". "A valid
 * SSN is one that is valid for employment and that is issued by the SSA before
 * the due date of your 2025 return (including extensions)"
 * (irs-1040-inst-2025::sec::definitions-and-special-rules::b13); section
 * 24(h)(7)(B) (usc-26-2025::sec::s24::h-7) asks the same. With no answer the
 * number counts as valid, as it did before the answer existed, so no return
 * changes and Cade asks nothing new. The answer covers "Not Valid for
 * Employment" on the card, an expired "Valid for Work Only With DHS
 * Authorization" (::b13: valid "only as long as the DHS authorization is
 * valid") and a number issued after the due date. The rules that accept any
 * SSN or ITIN still count the number (facts-3, facts/kinds/dependentStatus.ts).
 */

import type { DependentFactValue } from "./dependents.js";

/* Booleans: true when the filer's number in identity.ssn (or the spouse's) does not count. */
export const FILER_SSN_NOT_VALID_KEYS = {
  taxpayer: "identity.ssn_not_valid_for_employment",
  spouse: "identity.spouse.ssn_not_valid_for_employment",
} as const;

/* True only when the answer is stated true; unstated or false keeps the number valid. */
export function ssnStatedNotValid(value: unknown): boolean {
  return value === true;
}

/* The filer's answer from the facts. */
export function filerSsnNotValid(
  factByKey: ReadonlyMap<string, unknown>,
  person: keyof typeof FILER_SSN_NOT_VALID_KEYS,
): boolean {
  return ssnStatedNotValid(factByKey.get(FILER_SSN_NOT_VALID_KEYS[person]));
}

/* The dependent's SSN and the answer about it. */
export type DependentSsn = Pick<DependentFactValue, "ssn" | "ssnNotValidForEmployment">;

/* A dependent with an SSN that counts for the rules above. */
export function hasWorkValidSsn(person: DependentSsn): boolean {
  return person.ssn !== undefined && !ssnStatedNotValid(person.ssnNotValidForEmployment);
}
