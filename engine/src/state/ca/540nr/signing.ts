/*
 * Form 540NR Sides 5 and 6: voter information, health care coverage
 * information, the signing date, the paid preparer and the third party
 * designee, by Form 540's rules (540/signing.ts) on the same stated answers.
 * Block ids are in ca-540nr-booklet-2025::sec:: unless named: the texts are
 * Form 540's, with Form 540NR in its place (::voter-information::b01,
 * ::health-care-coverage-information::b01, ::sign-your-tax-return::b01,
 * ::paid-preparer-s-information::b01, ::third-party-designee::b01).
 * Form 540NR has no organ donor boxes.
 */

import * as signing from "../540/signing.js";
import { fromForm540 } from "./fromForm540.js";

export const signingVoterInformation = fromForm540<
  "4.signing.voter_registration_info_request",
  "signing.voter_registration_info_request"
>(signing.signingVoterInformation);
export const signingHealthCoverageInformation = fromForm540<
  "4.signing.wants_health_care_coverage_info",
  "signing.wants_health_care_coverage_info"
>(signing.signingHealthCoverageInformation);

/* Blank by rule: "Sign your tax return in the designated space on Form 540NR, Side 6" (::sign-your-tax-return::b01); the date goes with the signature. */
export const signingDateSigned = fromForm540<"5.signing.date_signed", "signing.date_signed">(
  signing.signingDateSigned,
);

export const signingPreparerName = fromForm540<"5.signing.preparer_name", "signing.preparer_name">(
  signing.signingPreparerName,
);
export const signingPreparerPhone = fromForm540<
  "5.signing.preparer_phone",
  "signing.preparer_phone"
>(signing.signingPreparerPhone);
export const signingPreparerFirmName = fromForm540<
  "5.signing.preparer_firm_name",
  "signing.preparer_firm_name"
>(signing.signingPreparerFirmName);
export const signingPreparerPtin = fromForm540<"5.signing.preparer_ptin", "signing.preparer_ptin">(
  signing.signingPreparerPtin,
);
export const signingPreparerFirmAddress = fromForm540<
  "5.signing.preparer_firm_address",
  "signing.preparer_firm_address"
>(signing.signingPreparerFirmAddress);
export const signingPreparerFirmEin = fromForm540<
  "5.signing.preparer_firm_ein",
  "signing.preparer_firm_ein"
>(signing.signingPreparerFirmEin);

export const signingDesigneeAuthorized = fromForm540<
  "5.signing.third_party_designee_authorized",
  "signing.third_party_designee_authorized"
>(signing.signingDesigneeAuthorized);
export const signingDesigneeName = fromForm540<
  "5.signing.third_party_designee_name",
  "signing.third_party_designee_name"
>(signing.signingDesigneeName);
export const signingDesigneePhone = fromForm540<
  "5.signing.third_party_designee_phone",
  "signing.third_party_designee_phone"
>(signing.signingDesigneePhone);
