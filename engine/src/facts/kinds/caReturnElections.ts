/*
 * The yes/no choices printed on a California resident return that change no
 * amount: voter information, health care coverage information, the organ donor
 * election and the third party designee
 * (ca-540-2ez-booklet-2025::sec::voter-information, ::health-care-coverage-information,
 * ::organ-donor-election-consent-information, ::third-party-designee). The
 * taxpayer states each one; no document carries it. No fact means the box stays
 * blank, which the form allows for every one of them.
 */

export const CA_RETURN_ELECTION_KEYS = {
  /* true: check the voter registration information box. */
  voterInformation: "ca_return.voter_information",
  /* true: "Yes", share limited information with Covered California; false: "No". */
  healthCoverageInformation: "ca_return.health_coverage_information",
  /* true: enroll the person in the Donate Life California registry. */
  organDonorTaxpayer: "ca_return.organ_donor.taxpayer",
  organDonorSpouse: "ca_return.organ_donor.spouse",
  /* A CaThirdPartyDesigneeFactValue. */
  thirdPartyDesignee: "ca_return.third_party_designee",
} as const;

/*
 * "Do you want to allow another person to discuss this tax return with us?"
 * authorized false: "No". true: "Yes", with the designee's name and phone.
 */
export interface CaThirdPartyDesigneeFactValue {
  authorized: boolean;
  name?: string;
  phone?: string;
}
