/*
 * The header answers of a return that no document carries: a generational
 * suffix, the last name used on last year's return, the "in care of" line, a
 * private mailbox, a foreign address, and the principal residence when it is
 * not the mailing address (the Form 540 face, ca-540-face-2025::sec::face-page-1::b01;
 * ca-540-inst-2025::sec::suffix::b01, ::additional-information::b01,
 * ::foreign-address::b01, ::prior-name::b01, ::principal-residence::b01). The
 * taxpayer states each one. No fact means the box stays blank, which the form
 * allows for every one of them, except the residence: it is asked when the
 * mailing address is not the residence. The identity address facts
 * (identity.address.*) stay the mailing address.
 */

export const RETURN_HEADER_KEYS = {
  /* "Use the Suffix field for generational name suffixes such as “SR”, “JR”, “III”, “IV”" (::suffix::b01). */
  suffix: "identity.name.suffix",
  spouseSuffix: "identity.spouse.name.suffix",
  /*
   * "If you or your spouse/RDP filed your 2024 tax return under a different last
   * name, write the last name only from the 2024 tax return" (::prior-name::b01).
   */
  priorLastName: "identity.prior_last_name",
  spousePriorLastName: "identity.spouse.prior_last_name",
  /* "Use the Additional Information field for “In-Care-Of” name and other supplemental address information only" (::additional-information::b01). */
  additionalAddressInformation: "identity.address.additional_information",
  /* The PMB/private mailbox number next to the street address. */
  privateMailbox: "identity.address.private_mailbox",
  /* A ForeignAddressFactValue: the mailing address is in another country. */
  foreignAddress: "identity.address.foreign",
  /* A PrincipalResidenceFactValue: asked when the mailing address is not the residence. */
  principalResidence: "identity.principal_residence",
  /*
   * A qualifying surviving spouse's child who is not claimed as a dependent:
   * "If the child isn't claimed as your dependent, enter the child's name"
   * (ca-540-2ez-booklet-2025::sec::qualifying-surviving-spouse-rdp::b01). The child's full name.
   */
  qualifyingSurvivingSpouseChildName: "filing_status.qualifying_surviving_spouse_child_name",
  /*
   * A boolean: the taxpayer filed a 2024 California resident income tax return.
   * "Only complete this section if you are age 18 or older and you have filed a
   * California resident income tax return in the prior year"
   * (ca-540-inst-2025::sec::principal-residence::b01). Recorded false when the
   * taxpayer did not; no fact counts as filed, so the county and residence print.
   */
  filedPriorYearCaResidentReturn: "identity.filed_prior_year_ca_resident_return",
} as const;

/*
 * "If you have a foreign address, follow the country’s practice for entering
 * the city, county, province, state, country, and postal code ... Do not
 * abbreviate the country name" (ca-540-inst-2025::sec::foreign-address::b01).
 * The city stays in identity.address.city.
 */
export interface ForeignAddressFactValue {
  country: string;
  provinceStateCounty?: string;
  postalCode?: string;
}

/*
 * The principal/physical residence at the time of filing, when it is not the
 * mailing address: "provide the address of your principal/physical residence
 * in the spaces provided" (ca-540-inst-2025::sec::principal-residence::b01).
 * Abroad, "enter the city, province or state, and country in the city field".
 */
export interface PrincipalResidenceFactValue {
  street: string;
  apt?: string;
  city: string;
  /* Two letters; absent abroad. */
  state?: string;
  zip?: string;
}
