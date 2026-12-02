/*
 * Form 540 2EZ Sides 4 and 5: voter information, health care coverage
 * information, the organ donor election, the signing date, the taxpayer's
 * email and phone, the paid preparer and the third party designee. Each is
 * the taxpayer's stated choice (facts/kinds/caReturnElections.ts,
 * facts/kinds/returnPreparer.ts); no fact leaves the box blank, which the form
 * allows. Block ids are in ca-540-2ez-booklet-2025::sec::.
 */

import type { Form540TwoEZFilingInfo } from "./filingInfo.js";
import type { Form540TwoEZLine } from "./form540TwoEZBinding.js";

/* "For voter registration information, check the box" (voter-information). */
export const voterInformation: Form540TwoEZLine<"3.signing.voter_registration_info_request"> = (
  _,
  info,
) => info.ca2EZ?.elections.voterInformation;

/* "Do you want information on no-cost or low-cost health care coverage?" Yes or No (health-care-coverage-information). */
export const healthCoverageInformation: Form540TwoEZLine<
  "3.signing.wants_health_care_coverage_info"
> = (_, info) => {
  const answer = info.ca2EZ?.elections.healthCoverageInformation;
  return answer === undefined ? undefined : answer ? "yes" : "no";
};

/* The organ donor election: the primary taxpayer, and the spouse "(if joint tax return)" (organ-donor-election-consent-information). */
export const organDonorTaxpayer: Form540TwoEZLine<"4.signing.organ_donor_primary_taxpayer"> = (
  _,
  info,
) => info.ca2EZ?.elections.organDonorTaxpayer;
export const organDonorSpouse: Form540TwoEZLine<"4.signing.organ_donor_spouse_rdp"> = (_, info) =>
  info.filingStatus === "married_filing_jointly"
    ? info.ca2EZ?.elections.organDonorSpouse
    : undefined;

/*
 * Blank by rule: "Sign your tax return on Side 5. If you file a joint tax
 * return, your spouse/RDP must also sign it" (sign-your-tax-return::b01). The
 * date sits next to "Your signature" (the face); the taxpayer writes both
 * when signing the paper, as on Form 540.
 */
export const dateSigned: Form540TwoEZLine<"4.signing.date_signed"> = () => undefined;

export const taxpayerEmail: Form540TwoEZLine<"4.signing.taxpayer_email"> = (_, info) =>
  info.taxpayerEmail;
export const taxpayerPhone: Form540TwoEZLine<"4.signing.taxpayer_phone"> = (_, info) =>
  info.taxpayerPhone;

/*
 * "If you pay a person to prepare your Form 540 2EZ, that person must sign and
 * print the paid preparer's name, phone number, identification number, and
 * complete the applicable paid preparer information on Side 5 ... If the
 * preparer has a federal employer identification number (FEIN), it should be
 * entered only in the space provided" (paid-preparer-s-information::b01). The
 * stated preparer (facts/kinds/returnPreparer.ts), printed as on Form 540
 * (state/ca/540/signing.ts); blank on a self-prepared return. The preparer's
 * signature has no field: the preparer signs the paper.
 */
const preparer = (info: Form540TwoEZFilingInfo) => info.ca2EZ?.preparer;
const isDigit = (character: string) => character >= "0" && character <= "9";
const digits = (value: string | undefined) => value?.split("").filter(isDigit).join("");

export const preparerName: Form540TwoEZLine<"4.signing.preparer_name"> = (_, info) =>
  preparer(info)?.name;
/* The phone box holds ten digits, as on Form 540. */
export const preparerPhone: Form540TwoEZLine<"4.signing.preparer_phone"> = (_, info) =>
  digits(preparer(info)?.phone);
/* "Firm's name (or yours, if self-employed)" (the face): the preparer's own name with no firm. */
export const preparerFirmName: Form540TwoEZLine<"4.signing.preparer_firm_name"> = (_, info) =>
  preparer(info)?.firmName ?? preparer(info)?.name;
export const preparerPtin: Form540TwoEZLine<"4.signing.preparer_ptin"> = (_, info) =>
  preparer(info)?.ptin;
export const preparerFirmAddress: Form540TwoEZLine<"4.signing.preparer_firm_address"> = (_, info) =>
  preparer(info)?.firmAddress;
/* "Firm's FEIN" (the face), nine digits. */
export const preparerFirmEin: Form540TwoEZLine<"4.signing.preparer_firm_ein"> = (_, info) =>
  digits(preparer(info)?.firmEin);

/* "Do you want to allow another person to discuss this tax return with us?" (third-party-designee). */
export const designeeAuthorized: Form540TwoEZLine<"4.signing.third_party_designee_authorized"> = (
  _,
  info,
) => {
  const designee = info.ca2EZ?.elections.thirdPartyDesignee;
  return designee === undefined ? undefined : designee.authorized ? "yes" : "no";
};

const authorizedDesignee = (
  info: Parameters<Form540TwoEZLine<"4.signing.third_party_designee_name">>[1],
) => {
  const designee = info.ca2EZ?.elections.thirdPartyDesignee;
  return designee?.authorized === true ? designee : undefined;
};

export const designeeName: Form540TwoEZLine<"4.signing.third_party_designee_name"> = (_, info) =>
  authorizedDesignee(info)?.name;
export const designeePhone: Form540TwoEZLine<"4.signing.third_party_designee_phone"> = (_, info) =>
  authorizedDesignee(info)?.phone;
