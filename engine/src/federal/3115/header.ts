/*
 * Page 1 above Part I: the filer, the year of change, the contact person,
 * the type of applicant and the type of change; and the signature block.
 */

import { unsupported } from "../../types.js";
import { Phone, SSN } from "../../values.js";
import { namesOnReturn } from "../returnNames.js";
import { changeOf, copyOf, fromChange, yesNo, type Bindings } from "./cells.js";
import { dcnsOf, SCHEDULE_E_DCNS } from "./dcns.js";
import type { Form3115FilingInfo } from "./filingInfo.js";
import { YEAR_OF_CHANGE } from "./lines.js";

/* The calendar tax year of an individual (year-of-change::b01: the first tax year the proposed method is used). */
const YEAR_BEGINS = `01/01/${YEAR_OF_CHANGE}`;
const YEAR_ENDS = `12/31/${YEAR_OF_CHANGE}`;

/* The three "Other (specify)" lines of the type of change, in characters at 8 points: the first is shorter. */
const OTHER_LINE_WIDTHS = [32, 46, 46];

const JOINT_IDENTIFICATION =
  "A joint return enters both spouses' identification numbers (irs-3115-inst-2025::sec::identification-number::b01), and the box holds one 11-character number.";

/* Words wrapped onto the lines of the given widths; the last line keeps whatever is left. */
export function wrapWords(text: string, widths: readonly number[]): string[] {
  const lines: string[] = [];
  let current = "";
  for (const word of text.split(" ").filter((each) => each !== "")) {
    const width = widths[Math.min(lines.length, widths.length - 1)];
    const candidate = current === "" ? word : `${current} ${word}`;
    if (candidate.length <= width || current === "" || lines.length === widths.length - 1) {
      current = candidate;
      continue;
    }
    lines.push(current);
    current = word;
  }
  return current === "" ? lines : [...lines, current];
}

/* The type of change box "Other (specify)": a non-automatic change only (type-of-accounting-method-change::b01). */
const otherTypeLine = (index: number) => (_: unknown, info: Form3115FilingInfo) => {
  const change = changeOf(info);
  if (!change || change.automatic || change.changeType !== "other") return undefined;
  return wrapWords(change.otherChangeDescription ?? "", OTHER_LINE_WIDTHS)[index];
};

/*
 * The filer's identification number: "Individuals enter their social
 * security number ... If Form 3115 is for a couple who file a joint return,
 * enter the identification numbers of both spouses" (identification-number::b01).
 */
function filerIdentification(_: unknown, info: Form3115FilingInfo) {
  if (!copyOf(info)) return undefined;
  if (info.filingStatus === "married_filing_jointly") return unsupported(JOINT_IDENTIFICATION);
  return info.taxpayerSSN;
}

/* The contact person: the taxpayer, who can sign, or the representative of a Form 2848 (contact-person::b01). */
function contactName(_: unknown, info: Form3115FilingInfo) {
  const change = changeOf(info);
  if (!change) return undefined;
  if (change.representative) return change.representative.name;
  const { taxpayerFirstName: first, taxpayerLastName: last } = info;
  return first && last ? `${first} ${last}` : undefined;
}

function contactPhone(_: unknown, info: Form3115FilingInfo) {
  const change = changeOf(info);
  if (!change) return undefined;
  if (change.representative) return change.representative.phone;
  return info.taxpayerPhone ? Phone.format(info.taxpayerPhone) : undefined;
}

/* A box of a type of applicant other than an individual: never checked on an individual's return. */
const notIndividual = fromChange(() => false);
/* A text box of a type of applicant other than an individual, or a filer's line that a filer who is the applicant leaves blank. */
const blankText = fromChange<string>(() => undefined);

export const headerBindings: Bindings = {
  // specific-instructions::b02: "If Form 3115 is filed for a couple who file a joint income tax return, enter the names of both spouses on the first line".
  "0.header.filer_name": (_, info) => (copyOf(info) ? namesOnReturn(info) : undefined),
  "0.header.filer_identification_number": filerIdentification,
  // principal-business-activity-code::b01: the 6-digit code of a filer that is a business; the code of the business or farm that changes (QUESTIONS.md question 5).
  "0.header.principal_business_activity_code": (_, info) => copyOf(info)?.activityCode,
  "0.header.tax_year_change_begins": fromChange(() => YEAR_BEGINS),
  "0.header.tax_year_change_ends": fromChange(() => YEAR_ENDS),
  "0.header.filer_street_address": (_, info) => {
    if (!copyOf(info) || !info.homeAddressLine1) return undefined;
    return info.homeAddressApt
      ? `${info.homeAddressLine1} ${info.homeAddressApt}`
      : info.homeAddressLine1;
  },
  "0.header.filer_city_state_zip": (_, info) => {
    const { homeAddressCity: city, homeAddressState: state, homeAddressZip: zip } = info;
    return copyOf(info) && city && state && zip ? `${city}, ${state} ${zip}` : undefined;
  },
  "0.header.contact_person_name": contactName,
  "0.header.contact_person_phone": contactPhone,
  // specific-instructions::b01: the fourth line names the applicant only when the form is filed on its behalf; the individual is both.
  "0.header.applicant_name_and_ids": blankText,
  ...yesNo(
    "0.header.receive_ruling_by_fax_yes",
    "0.header.receive_ruling_by_fax_no",
    (change) => change.correspondenceByFaxOrEmail,
  ),
  "0.header.consolidated_group_member": notIndividual,
  // contact-person::b01: a contact person who is not an individual authorized to sign needs Form 2848.
  "0.header.form_2848_attached": fromChange((change) => change.representative !== undefined),
  "0.header.applicant_type_individual": fromChange(() => true),
  "0.header.applicant_type_cooperative": notIndividual,
  "0.header.applicant_type_corporation": notIndividual,
  "0.header.applicant_type_partnership": notIndividual,
  "0.header.applicant_type_controlled_foreign_corp": notIndividual,
  "0.header.applicant_type_s_corporation": notIndividual,
  "0.header.applicant_type_ten_fifty_corp": notIndividual,
  "0.header.applicant_type_insurance_816a": notIndividual,
  "0.header.applicant_type_qualified_personal_service_corp": notIndividual,
  "0.header.applicant_type_insurance_831": notIndividual,
  "0.header.applicant_type_exempt_organization": notIndividual,
  "0.header.applicant_type_other": notIndividual,
  "0.header.applicant_type_other_specify": blankText,
  "0.header.applicant_type_other_specify_2": blankText,
  "0.header.applicant_type_other_specify_3": blankText,
  "0.header.exempt_org_code_section": blankText,
  // type-of-accounting-method-change::b01: "Check the appropriate box ... to indicate the type of change being requested"; a Schedule E DCN is a change in depreciation or amortization.
  "0.header.method_change_type_depreciation_amortization": fromChange(
    (change) =>
      change.changeType === "depreciation" ||
      dcnsOf(change).some((dcn) => SCHEDULE_E_DCNS.includes(dcn)),
  ),
  "0.header.method_change_type_financial_products": fromChange(
    (change) => change.changeType === "financial_products",
  ),
  "0.header.method_change_type_other": fromChange(
    (change) => !change.automatic && change.changeType === "other",
  ),
  "0.header.method_change_other_specify": otherTypeLine(0),
  "0.header.method_change_other_specify_2": otherTypeLine(1),
  "0.header.method_change_other_specify_3": otherTypeLine(2),
};

/*
 * The signature block. "Name and title": the filer's name, both spouses on a
 * joint return (specific-instructions::b02). The preparer's lines are for a
 * preparer other than the filer (specific-instructions::b06); the engine has
 * no paid preparer, as on Form 1040.
 */
export const signingBindings: Bindings = {
  "0.signing.name_and_title": (_, info) => (copyOf(info) ? namesOnReturn(info) : undefined),
  "0.signing.preparer_name": blankText,
  "0.signing.preparer_firm_name": blankText,
};

/* The SSN widget (text, maxLength 11) keeps the dashes. */
export const headerFormatters = {
  "0.header.filer_identification_number": (value: unknown) =>
    SSN.format(value as Parameters<typeof SSN.format>[0]),
};
