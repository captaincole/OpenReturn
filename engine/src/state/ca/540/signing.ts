/*
 * Form 540 Sides 5 and 6: voter information, health care coverage
 * information, the organ donor election, the signing block, the paid preparer
 * and the third party designee. Each choice is the taxpayer's stated answer
 * (facts/kinds/caReturnElections.ts, facts/kinds/returnPreparer.ts); no fact
 * leaves the box blank, which the form allows. Block ids are in
 * ca-540-inst-2025::sec:: unless named.
 */

import type { Form540FilingInfo } from "./filingInfo.js";
import type { Form540Line } from "./form540Binding.js";

const elections = (info: Form540FilingInfo) => info.form540Answers?.elections;

/* "For information on voter registration, check the box on Form 540, Side 5" (voter-information::b01). */
export const signingVoterInformation: Form540Line<"signing.voter_registration_info_request"> = (
  _,
  info,
) => (elections(info)?.voterInformation === true ? true : undefined);

/* "If you are interested in no-cost or low-cost health care coverage information, check the "Yes" box" (health-care-coverage-information::b01): Yes or No. */
export const signingHealthCoverageInformation: Form540Line<
  "signing.wants_health_care_coverage_info"
> = (_, info) => {
  const answer = elections(info)?.healthCoverageInformation;
  return answer === undefined ? undefined : answer ? "yes" : "no";
};

/* "By checking the applicable box and signing the tax return, you are registering as an organ and tissue donor" (organ-donor-election-consent-information::b01). */
export const signingOrganDonorTaxpayer: Form540Line<"signing.organ_donor_primary_taxpayer"> = (
  _,
  info,
) => (elections(info)?.organDonorTaxpayer === true ? true : undefined);

/* The spouse's box: "Spouse/RDP (if joint tax return)" (the face, ca-540-face-2025::sec::face-page-5::b03). */
export const signingOrganDonorSpouse: Form540Line<"signing.organ_donor_spouse_rdp"> = (_, info) =>
  info.californiaFilingStatus === "married_filing_jointly" &&
  elections(info)?.organDonorSpouse === true
    ? true
    : undefined;

/*
 * Blank by rule: "You must sign your tax return in the space provided on Form
 * 540, Side 6" (sign-your-tax-return::b01). The date goes with the signature;
 * the taxpayer writes both when signing the paper.
 */
export const signingDateSigned: Form540Line<"signing.date_signed"> = () => undefined;

export const signingTaxpayerEmail: Form540Line<"signing.taxpayer_email"> = (_, info) =>
  info.taxpayerEmail;
export const signingTaxpayerPhone: Form540Line<"signing.taxpayer_phone"> = (_, info) =>
  info.taxpayerPhone;

/*
 * "If you pay a person to prepare your Form 540, that person must sign and
 * print the paid preparer's name, phone number, identification number, and
 * complete the applicable paid preparer information on Side 6 ... If the
 * preparer has a federal employer identification number (FEIN), it should be
 * entered only in the space provided" (sign-your-tax-return::b02). The stated
 * preparer; blank on a self-prepared return.
 */
const preparer = (info: Form540FilingInfo) => info.form540Answers?.preparer;
const digits = (value: string | undefined) => value?.split("").filter(isDigit).join("");
const isDigit = (character: string) => character >= "0" && character <= "9";

export const signingPreparerName: Form540Line<"signing.preparer_name"> = (_, info) =>
  preparer(info)?.name;
/* The phone box holds ten digits, as the taxpayer's phone. */
export const signingPreparerPhone: Form540Line<"signing.preparer_phone"> = (_, info) =>
  digits(preparer(info)?.phone);
/* "Firm's name (or yours, if self-employed)" (the face, ca-540-face-2025::sec::face-page-6::b02). */
export const signingPreparerFirmName: Form540Line<"signing.preparer_firm_name"> = (_, info) =>
  preparer(info)?.firmName ?? preparer(info)?.name;
export const signingPreparerPtin: Form540Line<"signing.preparer_ptin"> = (_, info) =>
  preparer(info)?.ptin;
export const signingPreparerFirmAddress: Form540Line<"signing.preparer_firm_address"> = (_, info) =>
  preparer(info)?.firmAddress;
export const signingPreparerFirmEin: Form540Line<"signing.preparer_firm_ein"> = (_, info) =>
  digits(preparer(info)?.firmEin);

/*
 * "If you want to allow your preparer, a friend, family member, or any other
 * person you choose to discuss your 2025 tax return with the FTB, check the
 * “Yes” box ... Also, print the designee’s name and telephone number"
 * (sign-your-tax-return::b02).
 */
const designee = (info: Form540FilingInfo) => elections(info)?.thirdPartyDesignee;

export const signingDesigneeAuthorized: Form540Line<"signing.third_party_designee_authorized"> = (
  _,
  info,
) => {
  const stated = designee(info);
  return stated === undefined ? undefined : stated.authorized ? "yes" : "no";
};
export const signingDesigneeName: Form540Line<"signing.third_party_designee_name"> = (_, info) =>
  designee(info)?.authorized === true ? designee(info)?.name : undefined;
export const signingDesigneePhone: Form540Line<"signing.third_party_designee_phone"> = (_, info) =>
  designee(info)?.authorized === true ? digits(designee(info)?.phone) : undefined;
