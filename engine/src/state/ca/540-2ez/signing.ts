/*
 * Form 540 2EZ Sides 4 and 5: voter information, health care coverage
 * information, the organ donor election, the taxpayer's email and phone, and
 * the third party designee. Each is the taxpayer's stated choice
 * (facts/kinds/caReturnElections.ts); no fact leaves the box blank, which the
 * form allows. Block ids are in ca-540-2ez-booklet-2025::sec::.
 */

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

export const taxpayerEmail: Form540TwoEZLine<"4.signing.taxpayer_email"> = (_, info) =>
  info.taxpayerEmail;
export const taxpayerPhone: Form540TwoEZLine<"4.signing.taxpayer_phone"> = (_, info) =>
  info.taxpayerPhone;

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
