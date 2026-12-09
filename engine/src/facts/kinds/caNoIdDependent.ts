/*
 * FTB 3568: the answers that identify a dependent who has no SSN and no ITIN,
 * so that California allows the dependent exemption credit for that person
 * (ca-3568-inst-2025::sec::a-purpose::b01). One fact per dependent: "For each
 * dependent being claimed that does not have an SSN and an ITIN, a form FTB
 * 3568 must be provided along with supporting documentation"
 * (::dependent-exemption-credit-with-no-id::b01). The key carries the slug of
 * the dependent fact (dependent.<slug>), which keeps the name, the date of
 * birth and the relationship. The taxpayer states every answer; the
 * documents themselves are copies attached to the return, never read.
 */

type FactRow = { key: string; value: unknown; category: string };

/* Line 7's five boxes (the form face). A visa, a military or national card, voter card, medical or school record is "other". */
export type CaNoIdDocumentType =
  "passport" | "drivers_license" | "birth_certificate" | "uscis" | "other";

/*
 * Optional document subtype for "other" documents with age or student limits
 * (ca-3568-inst-2025::sec::supporting-documentation::b01): medical records are
 * valid only for dependents under age 6; school records are valid only for a
 * student under age 24. Neither contains a photograph by itself.
 */
export type CaNoIdOtherDocumentSubtype = "medical_records" | "school_records";

/* One identification document the taxpayer attaches (ca-3568-inst-2025::sec::line-7::b01). */
export interface CaNoIdDocument {
  type: CaNoIdDocumentType;
  /* Present when an "other" document is a medical record (< 6) or school record (< 24 student). */
  subtype?: CaNoIdOtherDocumentSubtype;
  /* "the name of the state or country or other issuer". */
  issuedBy: string;
  /* "the identification number (if any) appearing on the document(s)". */
  number?: string;
  /* MM/DD/YYYY; absent for a document with no expiration date (a civil birth certificate). */
  expirationDate?: string;
}

/* A name as line 3 or line 4 prints it. */
export interface CaNoIdName {
  firstName: string;
  middleName?: string;
  lastName: string;
  /* A generational suffix only ("SR", "JR", "III"), never an academic one (::suffix::b01). */
  suffix?: string;
}

/* Line 5: the dependent's U.S. mailing address (::line-5::b01). */
export interface CaNoIdUsAddress {
  street: string;
  apartment?: string;
  privateMailbox?: string;
  city: string;
  /* The 2-letter state abbreviation. */
  state: string;
  zip: string;
}

/* Line 6: the address in Mexico or Canada where the dependent normally lived during the year (::line-6::b01). */
export interface CaNoIdForeignAddress {
  street: string;
  apartment?: string;
  city: string;
  /* "Enter only Mexico or Canada as the foreign country name." */
  country: "Mexico" | "Canada";
  provinceStateCounty?: string;
  postalCode?: string;
}

/* Line 7's last row: the school the dependent attends, or the company a dependent in the U.S. on business deals with. */
export interface CaNoIdSchoolOrCompany {
  name: string;
  city: string;
  /* The 2-letter state abbreviation. */
  state: string;
}

export interface CaNoIdDependentFactValue {
  /* Line 2a: a resident of Mexico or Canada for the taxable year. */
  residentOfMexicoOrCanada: boolean;
  /* Line 2b: eligible to receive or renew a federal ITIN or SSN. */
  eligibleForItinOrSsn: boolean;
  /* Line 3: the middle name and suffix (the first and last name are on the dependent fact). */
  middleName?: string;
  suffix?: string;
  sex?: "male" | "female";
  /* Line 3: recognized as a foreign country by the U.S. Department of State (::suffix::b01). */
  countryOfBirth?: string;
  /* Line 3, each optional on the form. */
  birthCity?: string;
  birthState?: string;
  birthProvince?: string;
  /* Line 4: the name on the birth certificate; absent or the same as line 3 leaves line 4 blank. */
  nameAtBirth?: CaNoIdName;
  /* Line 5; absent: the dependent has no U.S. mailing address. */
  usMailingAddress?: CaNoIdUsAddress;
  foreignAddress?: CaNoIdForeignAddress;
  /* Line 7: each country of citizenship, the complete name. */
  citizenship?: string[];
  /* Line 7: the tax number the country of residence issued (a Canadian Social Insurance Number); absent: none. */
  foreignTaxIdNumber?: string;
  /* Line 7: every document attached, the first one first. */
  documents?: CaNoIdDocument[];
  /* Line 7's last row; absent: neither a student nor in the U.S. on business. */
  schoolOrCompany?: CaNoIdSchoolOrCompany;
}

const NO_ID_CATEGORY = "dependents";
const NO_ID_PREFIX = "ca_no_id_dependent.";

/* The key of the FTB 3568 answers for the dependent fact dependent.<dependentSlug>. */
export function makeCaNoIdDependentFactKey(dependentSlug: string): string {
  return `${NO_ID_PREFIX}${dependentSlug}`;
}

/* The FTB 3568 key for a dependent fact key (dependent.<slug>). */
export function caNoIdKeyForDependentKey(dependentFactKey: string): string {
  return makeCaNoIdDependentFactKey(dependentFactKey.slice(dependentFactKey.indexOf(".") + 1));
}

export function isCaNoIdDependentFactKey(key: string): boolean {
  const parts = key.split(".");
  return parts.length === 2 && `${parts[0]}.` === NO_ID_PREFIX && parts[1] !== "";
}

/* The FTB 3568 answers recorded under `key`, or undefined when none is recorded. */
export function getCaNoIdDependentFact(
  facts: ReadonlyArray<FactRow>,
  key: string,
): Partial<CaNoIdDependentFactValue> | undefined {
  const row = facts.find((each) => each.category === NO_ID_CATEGORY && each.key === key);
  const value = row?.value;
  return typeof value === "object" && value !== null
    ? (value as Partial<CaNoIdDependentFactValue>)
    : undefined;
}
