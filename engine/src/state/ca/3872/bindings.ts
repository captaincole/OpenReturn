/*
 * FTB 3872, California Disaster Relief Request for Postponement of Tax
 * Deadlines, written by hand from ca-3872-inst-2025 (no answer key:
 * QUESTIONS.md). The header is the return's identity; Parts I and II are the
 * stated request; Part III is signed only when the form is filed without the
 * return. The form computes no amount, and no other form reads it.
 */

import { defineForm, type BindingFn } from "../../../defineForm.js";
import type { CaDisasterDocumentation } from "../../../facts/index.js";
import { namesOnCaliforniaReturn } from "../../../federal/returnNames.js";
import { unsupported, type Unsupported } from "../../../types.js";
import type { DisasterReliefRequest, Form3872FilingInfo } from "./filingInfo.js";
import type { Form3872 } from "./types.js";

type Info = Form3872FilingInfo;
type Bindings = Partial<{ [K in keyof Form3872]: BindingFn<Form3872, Info, K> }>;

/* The engine prepares an individual's return: the entity numbers stay blank. */
const blank = () => undefined;

/* A joint California return: the California filing status, which an RDP couple files married. */
const joint = (info: Info) => info.californiaFilingStatus === "married_filing_jointly";

const requestLine =
  <T>(pick: (request: DisasterReliefRequest) => T | undefined) =>
  (_: unknown, info: Info): T | undefined =>
    info.disasterReliefRequest === undefined ? undefined : pick(info.disasterReliefRequest);

/* Part II line 1: a box is checked for each kind stated (ca-3872-inst-2025::sec::part-ii-supporting-documentation::b01). */
const box = (kind: CaDisasterDocumentation) =>
  requestLine((request) => request.documentation?.has(kind));

/*
 * Part III: "If form FTB 3872 is attached to a California tax return, no
 * signature is needed. If form FTB 3872 is filed separately, sign and complete
 * the signature area of this form" (ca-3872-inst-2025::sec::d-signature::b01).
 */
const SIGNED_BY_HAND =
  "FTB 3872 filed separately is dated when it is signed (ca-3872-inst-2025::sec::d-signature::b01); no fact holds that date.";
const separately =
  <T>(pick: (info: Info) => T | Unsupported | undefined) =>
  (_: unknown, info: Info) =>
    info.form3872Attached || info.disasterReliefRequest === undefined ? undefined : pick(info);

/*
 * The header: "print the taxpayer's name, taxpayer identification number, and
 * street address" (ca-3872-inst-2025::sec::specific-line-instructions::b01),
 * plus any stated additional information ("In-Care-Of" name,
 * ::additional-information::b01), private mailbox number, and foreign mailing
 * address (::foreign-address::b01; facts/kinds/returnHeader.ts). Entity
 * numbers stay blank on an individual return.
 */
const header: Bindings = {
  "0.header.names_on_return": (_, info) => namesOnCaliforniaReturn(info),
  "0.header.ca_corporation_number": blank,
  "0.header.ssn": (_, info) => info.taxpayerSSN,
  "0.header.spouse_ssn": (_, info) => (joint(info) ? info.spouseSSN : undefined),
  "0.header.fein": blank,
  "0.header.additional_information": (_, info) =>
    info.form3872HeaderAddress?.additionalAddressInformation,
  "0.header.ca_sos_file_number": blank,
  "0.header.street_address": (_, info) =>
    info.homeAddressLine1 && info.homeAddressApt
      ? `${info.homeAddressLine1} ${info.homeAddressApt}`
      : info.homeAddressLine1,
  "0.header.private_mailbox": (_, info) => info.form3872HeaderAddress?.privateMailbox,
  "0.header.city": (_, info) => info.homeAddressCity,
  "0.header.state": (_, info) => info.homeAddressState,
  "0.header.zip": (_, info) => info.homeAddressZip,
  "0.header.foreign_country_name": (_, info) => info.form3872HeaderAddress?.foreignAddress?.country,
  "0.header.foreign_province_state_county": (_, info) =>
    info.form3872HeaderAddress?.foreignAddress?.provinceStateCounty,
  "0.header.foreign_postal_code": (_, info) =>
    info.form3872HeaderAddress?.foreignAddress?.postalCode,
};

const request: Bindings = {
  "0.part1.1_disaster_name_fema_number": requestLine((each) => each.disaster),
  "0.part1.2_date_of_disaster": requestLine((each) => each.dateBegan),
  "0.part1.3_location_of_disaster": requestLine((each) => each.location),
  "0.part2.1a_fema_approval_letter": box("fema_approval_letter"),
  "0.part2.1b_insurance_claim": box("insurance_claim"),
  "0.part2.1c_relief_assistance_verification": box("relief_assistance_verification"),
  "0.part2.1d_records_in_disaster_area": box("records_in_disaster_area"),
  "0.part2.1e_sba_loan_award_letter": box("sba_loan_award_letter"),
  "0.part2.1f_law_enforcement_report": box("law_enforcement_report"),
  "0.part2.1g_other_documentation": box("other"),
  "0.part2.2_relief_entitlement_explanation": requestLine((each) => each.explanation),
};

/* An individual signs for herself: the owner, officer or representative line and the firm are an entity's. */
const signing: Bindings = {
  "0.signing.taxpayer_date_signed": separately(() => unsupported(SIGNED_BY_HAND)),
  "0.signing.taxpayer_phone": separately((info) => info.taxpayerPhone),
  "0.signing.spouse_date_signed": separately((info) =>
    joint(info) ? unsupported(SIGNED_BY_HAND) : undefined,
  ),
  "0.signing.spouse_phone": separately((info) =>
    joint(info) ? info.disasterReliefRequest?.spousePhone : undefined,
  ),
  "0.signing.representative_title": blank,
  "0.signing.representative_date_signed": blank,
  "0.signing.firm_name": blank,
  "0.signing.firm_address": blank,
};

export function register(): void {
  defineForm<Form3872, Info>("form-3872", {
    bindings: { ...header, ...request, ...signing },
  });
}
