/*
 * FTB 3568's rules as pure functions: who may use the form (lines 2a and 2b),
 * which answers a filed form needs, and how a line prints a stated answer.
 * The form has no arithmetic.
 */

import type {
  CaNoIdDependentFactValue,
  CaNoIdDocument,
  CaNoIdDocumentType,
  CaNoIdName,
} from "../../../facts/index.js";

/*
 * "Enter the applicable taxable year at the top of the form for the year in
 * which form FTB 3568 is being used to claim the dependent exemption credit"
 * (ca-3568-inst-2025::sec::specific-line-instructions::b01).
 */
export const TAXABLE_YEAR_2025 = "2025";

/* Line 6: "Enter only Mexico or Canada as the foreign country name" (ca-3568-inst-2025::sec::line-6::b01). */
export const FOREIGN_COUNTRIES: ReadonlySet<string> = new Set(["Mexico", "Canada"]);

/* Line 5: "ZIP code, maximum 9 digits" (the form face). */
const ZIP_MAX_DIGITS = 9;

/*
 * Lines 2a and 2b decide who may use the form. 2a "No": "you do not qualify
 * to use this form, and you must use an ITIN or SSN" (ca-3568-inst-2025::sec::line-2a::b01).
 * 2b "Yes": the same (::line-2b::b01). 2a "Yes" and 2b "No": continue to Part II.
 * True: the form identifies the dependent; false: it cannot; undefined while an answer is missing.
 */
export function qualifiesForForm3568(
  answers: Partial<CaNoIdDependentFactValue> | undefined,
): boolean | undefined {
  if (answers?.residentOfMexicoOrCanada === false || answers?.eligibleForItinOrSsn === true) {
    return false;
  }
  if (answers?.residentOfMexicoOrCanada === true && answers.eligibleForItinOrSsn === false) {
    return true;
  }
  return undefined;
}

/* The year of an MM/DD/YYYY date; undefined when the date is missing or not in that shape. */
function yearOf(date: string | undefined): number | undefined {
  const parts = (date ?? "").trim().split("/");
  const year = parts.length === 3 ? Number(parts[2]) : Number.NaN;
  return Number.isInteger(year) ? year : undefined;
}

/*
 * A child born and died in the year with no SSN or ITIN needs no FTB 3568:
 * "write “Died” in the space provided for the SSN and include a copy of the
 * child's birth certificate, death certificate, or hospital records"
 * (ca-540-inst-2025::sec::line-10-dependent-exemptions::b04).
 */
export function bornAndDiedIn(
  dependent: { dob?: string; dateOfDeath?: string },
  taxYear: number,
): boolean {
  return yearOf(dependent.dob) === taxYear && yearOf(dependent.dateOfDeath) === taxYear;
}

/* A radio answer of lines 2a and 2b. */
export const yesNo = (answer: boolean | undefined): "yes" | "no" | undefined =>
  answer === undefined ? undefined : answer ? "yes" : "no";

/* A stated text with its spaces trimmed; undefined when it is missing or empty. */
export function filledText(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() !== "" ? value.trim() : undefined;
}

const sameText = (left: string | undefined, right: string | undefined) =>
  (filledText(left) ?? "").toLowerCase() === (filledText(right) ?? "").toLowerCase();

/*
 * Line 4: "Enter your dependent's name as it appears on your dependent's birth
 * certificate if it is different from the entry on line 3"
 * (ca-3568-inst-2025::sec::line-4::b01). Undefined (a blank line) when it is
 * not stated or is the same name.
 */
export function nameAtBirthLine(
  current: CaNoIdName,
  atBirth: CaNoIdName | undefined,
): CaNoIdName | undefined {
  if (atBirth === undefined) return undefined;
  const same =
    sameText(current.firstName, atBirth.firstName) &&
    sameText(current.middleName, atBirth.middleName) &&
    sameText(current.lastName, atBirth.lastName) &&
    sameText(current.suffix, atBirth.suffix);
  return same ? undefined : atBirth;
}

/*
 * Line 7's boxes: "Check the box(es) indicating the type of document(s) you
 * are submitting" (ca-3568-inst-2025::sec::line-7::b01). Every attached
 * document checks its box.
 */
export function documentBoxChecked(
  documents: ReadonlyArray<CaNoIdDocument>,
  type: CaNoIdDocumentType,
): boolean {
  return documents.some((document) => document.type === type);
}

/*
 * Line 7's issuer, number and expiration date: "If you are submitting more
 * than one document, enter only the information for the first document on
 * this line" (ca-3568-inst-2025::sec::line-7::b01).
 */
export function firstDocument(
  documents: ReadonlyArray<CaNoIdDocument> | undefined,
): CaNoIdDocument | undefined {
  return documents?.[0];
}

/* Line 7: "Enter the country or countries (in the case of dual citizenship)" (::line-7::b01), in the order stated. */
export function citizenshipLine(countries: ReadonlyArray<string> | undefined): string | undefined {
  const named = (countries ?? []).map(filledText).filter((each) => each !== undefined);
  return named.length === 0 ? undefined : named.join(", ");
}

const DIGITS: ReadonlySet<string> = new Set("0123456789");

/* Line 5's ZIP code as digits only, at most 9; undefined when none is stated. */
export function zipCodeDigits(zip: string | undefined): string | undefined {
  const digits = [...(zip ?? "")].filter((character) => DIGITS.has(character)).join("");
  return digits === "" ? undefined : digits.slice(0, ZIP_MAX_DIGITS);
}

/* A document as line 7 needs it: a box and an issuer. */
const documentComplete = (document: Partial<CaNoIdDocument>) =>
  document.type !== undefined && filledText(document.issuedBy) !== undefined;

/*
 * The answers a filed form needs: line 3's sex and country of birth, line 6's
 * street, city and country (Mexico or Canada), line 7's citizenship and at
 * least one document with its box and issuer. Line 3's place of birth is
 * optional on the form; lines 4 and 5, the foreign tax number and the school
 * or company apply only to some dependents, so their absence is an answer.
 */
export function answersComplete(answers: Partial<CaNoIdDependentFactValue>): boolean {
  const address = answers.foreignAddress;
  return (
    answers.sex !== undefined &&
    filledText(answers.countryOfBirth) !== undefined &&
    filledText(address?.street) !== undefined &&
    filledText(address?.city) !== undefined &&
    FOREIGN_COUNTRIES.has(address?.country ?? "") &&
    citizenshipLine(answers.citizenship) !== undefined &&
    (answers.documents ?? []).length > 0 &&
    (answers.documents ?? []).every(documentComplete)
  );
}
