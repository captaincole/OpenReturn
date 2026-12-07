/*
 * FTB 3568, one copy for each claimed dependent with no SSN and no ITIN
 * (resolveInfo.ts). Every line prints a stated answer: the dependent fact
 * holds the name, date of birth and relationship, and the
 * ca_no_id_dependent.<slug> fact holds the rest. Form 540 line 10 claims the
 * credit (state/ca/540/exemptions.ts); this form only identifies the person.
 */

import { defineForm, type BindingFn } from "../../../defineForm.js";
import type { CaNoIdDependentFactValue, CaNoIdDocumentType } from "../../../facts/index.js";
import { namesOnCaliforniaReturn } from "../../../federal/returnNames.js";
import { unsupported, type Unsupported } from "../../../types.js";
import type { Form3568Dependent, Form3568FilingInfo } from "./filingInfo.js";
import {
  citizenshipLine,
  documentBoxChecked,
  filledText,
  firstDocument,
  nameAtBirthLine,
  TAXABLE_YEAR_2025,
  yesNo,
  zipCodeDigits,
} from "./lines.js";
import type { Form3568 } from "./types.js";

type Bindings = Partial<{ [K in keyof Form3568]: BindingFn<Form3568, Form3568FilingInfo, K> }>;
/* A line's method, typed by the value it prints: text for most lines, a box for line 7's documents. */
type Line<T> = (form: unknown, info: Form3568FilingInfo) => T | Unsupported | undefined;
type Answers = Partial<CaNoIdDependentFactValue>;

/* The dependent this copy identifies; undefined on a copy with no dependent. */
const copyOf = (info: Form3568FilingInfo): Form3568Dependent | undefined =>
  info.form3568Dependents?.[info.form3568CopyIndex ?? 0];

const copyDocumentGap = (info: Form3568FilingInfo): string | undefined => {
  const key = copyOf(info)?.dependentFactKey;
  return key === undefined ? undefined : info.form3568DocumentGaps?.[key];
};

const withDocumentCheck =
  <T>(read: Line<T>): Line<T> =>
  (form, info) => {
    const gap = copyDocumentGap(info);
    return gap !== undefined ? unsupported(gap) : read(form, info);
  };

/* A line read from the stated FTB 3568 answers; blank while they are missing. */
const fromAnswers =
  <T>(read: (answers: Answers) => T | undefined): Line<T> =>
  (_, info) => {
    const answers = copyOf(info)?.answers;
    return answers === undefined ? undefined : read(answers);
  };

/* A text answer, trimmed; blank when it is not stated. */
const answerText = (read: (answers: Answers) => string | undefined): Line<string> =>
  fromAnswers((answers) => filledText(read(answers)));

/* Line 7's box for one document type: checked when a document of that type is attached. */
const documentBox = (type: CaNoIdDocumentType): Line<boolean> =>
  withDocumentCheck((_, info) => {
    const documents = copyOf(info)?.answers?.documents;
    return documents === undefined ? undefined : documentBoxChecked(documents, type);
  });

/* Line 4: the name at birth prints only when it is not line 3's name. */
const birthNameLine =
  (read: (name: NonNullable<Answers["nameAtBirth"]>) => string | undefined): Line<string> =>
  (_, info) => {
    const copy = copyOf(info);
    if (copy?.answers === undefined) return undefined;
    const current = {
      firstName: copy.dependent.firstName,
      middleName: copy.answers.middleName,
      lastName: copy.dependent.lastName,
      suffix: copy.answers.suffix,
    };
    const name = nameAtBirthLine(current, copy.answers.nameAtBirth);
    return name === undefined ? undefined : filledText(read(name));
  };

/*
 * The signature date: blank by rule. "The taxpayer completing this form and
 * claiming the dependent exemption credit is required to sign and date"
 * (ca-3568-inst-2025::sec::company::b01, Signature). The date belongs to the
 * act of signing, which the taxpayer does by hand on the printed form after
 * it is prepared, as with the signature itself (the form has no box for it).
 * A date the engine wrote before then would be a guess.
 */
const DATED_WHEN_SIGNED = (): undefined => undefined;

/* Every FTB 3568 binding; the unit tests evaluate them without the engine. */
export function form3568Bindings(): Bindings {
  return {
    "0.header.taxable_year": (_, info) => (copyOf(info) ? TAXABLE_YEAR_2025 : undefined),
    "0.header.taxpayer_name": (_, info) => namesOnCaliforniaReturn(info),
    "0.header.ssn": (_, info) => info.taxpayerSSN,
    // Part I (ca-3568-inst-2025::sec::line-1::b01, ::line-2a::b01, ::line-2b::b01).
    "0.line.1_dependent_relationship": (_, info) =>
      filledText(copyOf(info)?.dependent.relationship),
    "0.line.2a_resident_mexico_or_canada": fromAnswers((fact) =>
      yesNo(fact.residentOfMexicoOrCanada),
    ),
    "0.line.2b_eligible_for_itin_or_ssn": fromAnswers((fact) => yesNo(fact.eligibleForItinOrSsn)),
    // Line 3: the legal name as on the documents and the return (::name::b01, ::suffix::b01).
    "0.line.3_dependent_first_name": (_, info) => filledText(copyOf(info)?.dependent.firstName),
    "0.line.3_dependent_middle_name": answerText((fact) => fact.middleName),
    "0.line.3_dependent_last_name": (_, info) => filledText(copyOf(info)?.dependent.lastName),
    "0.line.3_dependent_suffix": answerText((fact) => fact.suffix),
    "0.line.3_dependent_date_of_birth": (_, info) => filledText(copyOf(info)?.dependent.dob),
    "0.line.3_dependent_sex": fromAnswers((fact) => fact.sex),
    "0.line.3_dependent_country_of_birth": answerText((fact) => fact.countryOfBirth),
    "0.line.3_dependent_birth_city": answerText((fact) => fact.birthCity),
    "0.line.3_dependent_birth_state": answerText((fact) => fact.birthState),
    "0.line.3_dependent_birth_province": answerText((fact) => fact.birthProvince),
    // Line 4: the name on the birth certificate, if different (::line-4::b01).
    "0.line.4_birth_first_name": birthNameLine((name) => name.firstName),
    "0.line.4_birth_middle_name": birthNameLine((name) => name.middleName),
    "0.line.4_birth_last_name": birthNameLine((name) => name.lastName),
    "0.line.4_birth_suffix": birthNameLine((name) => name.suffix),
    // Line 5: the U.S. mailing address (::line-5::b01).
    "0.line.5_us_mailing_street": answerText((fact) => fact.usMailingAddress?.street),
    "0.line.5_us_mailing_apartment": answerText((fact) => fact.usMailingAddress?.apartment),
    "0.line.5_us_mailing_private_mailbox": answerText(
      (fact) => fact.usMailingAddress?.privateMailbox,
    ),
    "0.line.5_us_mailing_city": answerText((fact) => fact.usMailingAddress?.city),
    "0.line.5_us_mailing_state": answerText((fact) => fact.usMailingAddress?.state),
    "0.line.5_us_mailing_zip": fromAnswers((fact) => zipCodeDigits(fact.usMailingAddress?.zip)),
    // Line 6: the address in Mexico or Canada (::line-6::b01).
    "0.line.6_foreign_street": answerText((fact) => fact.foreignAddress?.street),
    "0.line.6_foreign_apartment": answerText((fact) => fact.foreignAddress?.apartment),
    "0.line.6_foreign_city": answerText((fact) => fact.foreignAddress?.city),
    "0.line.6_foreign_country_name": answerText((fact) => fact.foreignAddress?.country),
    "0.line.6_foreign_province_state_county": answerText(
      (fact) => fact.foreignAddress?.provinceStateCounty,
    ),
    "0.line.6_foreign_postal_code": answerText((fact) => fact.foreignAddress?.postalCode),
    // Line 7: citizenship, the foreign tax number and the documents (::line-7::b01, b02).
    "0.line.7_countries_of_citizenship": fromAnswers((fact) => citizenshipLine(fact.citizenship)),
    "0.line.7_foreign_tax_id_number": answerText((fact) => fact.foreignTaxIdNumber),
    "0.line.7_id_document_passport": documentBox("passport"),
    "0.line.7_id_document_drivers_license": documentBox("drivers_license"),
    "0.line.7_id_document_birth_certificate": documentBox("birth_certificate"),
    "0.line.7_id_document_uscis": documentBox("uscis"),
    "0.line.7_id_document_other": documentBox("other"),
    "0.line.7_id_document_issued_by": withDocumentCheck(
      answerText((fact) => firstDocument(fact.documents)?.issuedBy),
    ),
    "0.line.7_id_document_number": withDocumentCheck(
      answerText((fact) => firstDocument(fact.documents)?.number),
    ),
    "0.line.7_id_document_expiration_date": withDocumentCheck(
      answerText((fact) => firstDocument(fact.documents)?.expirationDate),
    ),
    // The school the dependent attends, or the company in the U.S. (::school-college-university::b01, ::company::b01).
    "0.line.7_school_or_company_name": answerText((fact) => fact.schoolOrCompany?.name),
    "0.line.7_school_or_company_city": answerText((fact) => fact.schoolOrCompany?.city),
    "0.line.7_school_or_company_state": answerText((fact) => fact.schoolOrCompany?.state),
    "0.signing.date_signed": DATED_WHEN_SIGNED,
  };
}

export function register(): void {
  defineForm<Form3568, Form3568FilingInfo>("form-3568", { bindings: form3568Bindings() });
}
