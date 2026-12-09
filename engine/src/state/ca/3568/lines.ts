/*
 * FTB 3568's rules as pure functions: who may use the form (lines 2a and 2b),
 * which answers a filed form needs, and how a line prints a stated answer.
 * The form has no arithmetic.
 */

import {
  ageAtYearEnd,
  type CaNoIdDependentFactValue,
  type CaNoIdDocument,
  type CaNoIdDocumentType,
  type CaNoIdName,
  type DependentFactValue,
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

/* A strict MM/DD/YYYY calendar date; undefined when missing or invalid. */
function parseCalendarDate(
  raw: string | undefined,
): { year: number; month: number; day: number } | undefined {
  if (raw === undefined) return undefined;
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(raw.trim());
  if (!match) return undefined;
  const month = Number(match[1]);
  const day = Number(match[2]);
  const year = Number(match[3]);
  const utc = new Date(Date.UTC(year, month - 1, day));
  if (
    utc.getUTCFullYear() !== year ||
    utc.getUTCMonth() !== month - 1 ||
    utc.getUTCDate() !== day
  ) {
    return undefined;
  }
  return { year, month, day };
}

/* The year of an MM/DD/YYYY date; undefined when the date is missing or not in that shape. */
function yearOf(date: string | undefined): number | undefined {
  return parseCalendarDate(date)?.year;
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
 * Supporting documentation eligibility rules (ca-3568-inst-2025::sec::
 * c-supporting-documentation-requirements::b01, ::supporting-documentation::b01,
 * ::b02). Returns a descriptive reason when any checkable rule fails, or
 * undefined when the documents pass (or are not yet complete enough to check).
 */
export function documentEligibilityError(
  dependent: Pick<DependentFactValue, "dob" | "fullTimeStudent">,
  documents: ReadonlyArray<Partial<CaNoIdDocument>> | undefined,
  taxYear = 2025,
): string | undefined {
  if (!documents || documents.length === 0 || !documents.every(documentComplete)) {
    return undefined;
  }
  const filingYear = taxYear + 1;
  // 1. Expiration date: documents must not be expired when filed (a 2025 return is filed in 2026+).
  for (const doc of documents) {
    const expYear = yearOf(filledText(doc.expirationDate));
    if (expYear !== undefined && expYear < filingYear) {
      return `FTB 3568 supporting documentation: a listed document expired before ${filingYear} (documents must be valid and not expired when filed; ca-3568-inst-2025::sec::c-supporting-documentation-requirements::b01).`;
    }
  }
  const age = ageAtYearEnd(dependent.dob, taxYear);
  // 2. Age and student limits on medical records (< 6) and school records (< 24, student).
  for (const doc of documents) {
    if (doc.subtype === "medical_records" && age !== undefined && age >= 6) {
      return "FTB 3568 supporting documentation: medical records are valid only for dependents under age 6 (ca-3568-inst-2025::sec::supporting-documentation::b01).";
    }
    if (doc.subtype === "school_records") {
      if (age !== undefined && age >= 24) {
        return "FTB 3568 supporting documentation: school records are valid only for dependents under age 24 (ca-3568-inst-2025::sec::supporting-documentation::b01).";
      }
      if (dependent.fullTimeStudent !== true) {
        return "FTB 3568 supporting documentation: school records are valid only for a dependent who is a student under age 24 (ca-3568-inst-2025::sec::supporting-documentation::b01).";
      }
    }
  }
  // 3. Foreign status: driver's licenses and state IDs establish identity only, never foreign status.
  const hasForeignStatus = documents.some(
    (doc) => doc.type !== undefined && doc.type !== "drivers_license",
  );
  if (!hasForeignStatus) {
    return "FTB 3568 supporting documentation: at least one document must establish foreign status; driver's licenses and state IDs establish identity only (ca-3568-inst-2025::sec::c-supporting-documentation-requirements::b01).";
  }
  // 4. Under age 18: civil birth certificate is required unless a valid passport is provided.
  if (
    age !== undefined &&
    age < 18 &&
    !documents.some((doc) => doc.type === "passport" || doc.type === "birth_certificate")
  ) {
    return "FTB 3568 supporting documentation: a dependent under age 18 must provide a valid passport or a copy of an original civil birth certificate (ca-3568-inst-2025::sec::supporting-documentation::b01).";
  }
  // 5. Photograph: required unless the dependent is under age 14, or under age 18 if a student.
  if (age !== undefined) {
    const photoExempt = age < 14 || (age < 18 && dependent.fullTimeStudent === true);
    const hasPhoto = documents.some(
      (doc) =>
        doc.type === "passport" ||
        doc.type === "drivers_license" ||
        doc.type === "uscis" ||
        (doc.type === "other" &&
          doc.subtype !== "medical_records" &&
          doc.subtype !== "school_records"),
    );
    if (!photoExempt && !hasPhoto) {
      return "FTB 3568 supporting documentation: at least one document must contain the dependent's photograph unless the dependent is under age 14, or under age 18 if a student (ca-3568-inst-2025::sec::c-supporting-documentation-requirements::b01).";
    }
  }
  return undefined;
}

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
