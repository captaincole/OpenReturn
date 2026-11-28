/*
 * The Form 540 2EZ fields the engine does not compute, with the reason. Each
 * is an entry Form 540 and Form 540NR leave to a person too: no fact holds the
 * answer on any return (QUESTIONS.md, "Proposals for a discussion").
 */

import type { FormSpec } from "../../../defineForm.js";
import type { Form540TwoEZFilingInfo } from "./filingInfo.js";
import type { Form540TwoEZ } from "./types.js";

type Unsupported = NonNullable<FormSpec<Form540TwoEZ, Form540TwoEZFilingInfo>["unsupported"]>;

const FOREIGN =
  "No foreign address facts; the engine supports domestic addresses only, as on Form 540.";
const PREPARER =
  "Paid preparer block: no paid-preparer facts on any return; a self-prepared return leaves it blank, as on Form 540.";

export const FORM_540_2EZ_UNSUPPORTED: Unsupported = {
  "0.header.is_amended_return":
    "No amended-return facts (Schedule X has no rules), as on Form 540.",
  "0.header.suffix": "No name suffix fact exists in the identity facts, as on Form 540.",
  "0.header.spouse_suffix": "No spouse name suffix fact exists, as on Form 540.",
  "0.header.additional_information":
    "The additional information line (an in-care-of name, for example) has no fact, as on Form 540.",
  "0.header.private_mailbox":
    "No private mailbox fact exists in the identity facts, as on Form 540.",
  "0.header.foreign_country_name": FOREIGN,
  "0.header.foreign_province_state_county": FOREIGN,
  "0.header.foreign_postal_code": FOREIGN,
  "0.header.prior_name":
    "No prior-name fact (the last name on the 2024 return, when it differs), as on Form 540.",
  "0.header.spouse_prior_name": "No spouse prior-name fact, as on Form 540.",
  "4.signing.date_signed": "The signing date is set when the taxpayer signs, as on Form 540.",
  "4.signing.preparer_name": PREPARER,
  "4.signing.preparer_phone": PREPARER,
  "4.signing.preparer_firm_name": PREPARER,
  "4.signing.preparer_ptin": PREPARER,
  "4.signing.preparer_firm_address": PREPARER,
  "4.signing.preparer_firm_ein": PREPARER,
};
