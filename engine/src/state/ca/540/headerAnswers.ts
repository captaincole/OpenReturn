/*
 * Form 540 Side 1: the header boxes that read the stated header answers
 * (facts/kinds/returnHeader.ts), the AMENDED and fiscal year boxes, the PBA
 * code, the principal residence block, the line 5 entry space and line 6.
 * Block ids are in ca-540-inst-2025::sec:: unless named.
 */

import type { Form540FilingInfo, Form540HeaderAnswers } from "./filingInfo.js";
import type { Form540Line } from "./form540Binding.js";
import { completesResidenceSection, residenceInputsOf } from "./principalResidence.js";

const header = (info: Form540FilingInfo): Form540HeaderAnswers | undefined =>
  info.form540Answers?.header;
const joint = (info: Form540FilingInfo) => info.californiaFilingStatus === "married_filing_jointly";

/*
 * "If you need to amend your California resident income tax return, complete
 * an amended Form 540 and check the box at the top of Form 540 indicating
 * AMENDED return. Attach Schedule X" (before-you-begin::b02). The return is
 * amended exactly when Schedule X files (decisions.scope.must_file_schedule_x);
 * an original return leaves the box blank.
 */
export const headerIsAmendedReturn: Form540Line<"header.is_amended_return"> = (_, info) =>
  info.mustFile?.["schedule-x"]?.value === true ? true : undefined;

/*
 * Blank by rule: "Fiscal year filers only: Enter month of year end"
 * (ca-540-face-2025::sec::face-page-1::b01). The engine figures the 2025
 * calendar-year return of an individual, January to December, so no return it
 * computes is a fiscal year return.
 */
export const headerFiscalYearEndMonth: Form540Line<"header.fiscal_year_end_month"> = () =>
  undefined;

/* "Use the Suffix field for generational name suffixes such as “SR”, “JR”, “III”, “IV”" (suffix::b01). */
export const headerSuffix: Form540Line<"header.suffix"> = (_, info) => header(info)?.suffix;

/* The spouse's line is for a joint return ("If joint tax return"), as the spouse's name. */
export const headerSpouseSuffix: Form540Line<"header.spouse_suffix"> = (_, info) =>
  joint(info) ? header(info)?.spouseSuffix : undefined;

/* "Use the Additional Information field for “In-Care-Of” name and other supplemental address information only" (additional-information::b01). */
export const headerAdditionalInformation: Form540Line<"header.additional_information"> = (
  _,
  info,
) => header(info)?.additionalAddressInformation;

/*
 * "For federal Schedule C (Form 1040) ... business filers, enter the numeric
 * PBA code from federal Schedule C (Form 1040), line B"
 * (principal-business-activity-pba-code::b01). The box holds one code: the
 * first Schedule C's (QUESTIONS.md). Blank with no Schedule C.
 */
export const headerPrincipalBusinessActivityCode: Form540Line<
  "header.principal_business_activity_code"
> = (form, info) => {
  if (info.mustFile?.["schedule-c"]?.value !== true) return undefined;
  const code = form["schedule-c.0.line.b_business_code"];
  return typeof code === "string" && code.trim() !== "" ? code.trim() : undefined;
};

export const headerPrivateMailbox: Form540Line<"header.private_mailbox"> = (_, info) =>
  header(info)?.privateMailbox;

/*
 * "If you have a foreign address, follow the country’s practice for entering
 * the city, county, province, state, country, and postal code ... Do not
 * abbreviate the country name" (foreign-address::b01). Blank for a U.S. address.
 */
export const headerForeignCountryName: Form540Line<"header.foreign_country_name"> = (_, info) =>
  header(info)?.foreignAddress?.country;
export const headerForeignProvinceStateCounty: Form540Line<
  "header.foreign_province_state_county"
> = (_, info) => header(info)?.foreignAddress?.provinceStateCounty;
export const headerForeignPostalCode: Form540Line<"header.foreign_postal_code"> = (_, info) =>
  header(info)?.foreignAddress?.postalCode;

/*
 * "If you or your spouse/RDP filed your 2024 tax return under a different last
 * name, write the last name only from the 2024 tax return" (prior-name::b01).
 * The spouse's box sits with the spouse's date of birth, which prints on a
 * joint return.
 */
export const headerPriorName: Form540Line<"header.prior_name"> = (_, info) =>
  header(info)?.priorLastName;
export const headerSpousePriorName: Form540Line<"header.spouse_prior_name"> = (_, info) =>
  joint(info) ? header(info)?.spousePriorLastName : undefined;

/*
 * "If your principal/physical residence address at the time of filing is
 * different from the address at the top of this form, provide the address of
 * your principal/physical residence in the spaces provided"
 * (principal-residence::b01). With the box checked the block stays blank; with
 * it unchecked the stated residence prints, and it is asked while missing.
 * Under 18 or with no 2024 resident return the section stays blank (::b01).
 */
const residence = (info: Form540FilingInfo) =>
  info.mailingSameAsResidence === false && completesResidenceSection(residenceInputsOf(info))
    ? header(info)?.principalResidence
    : undefined;

export const headerResidenceStreetAddress: Form540Line<"header.residence_street_address"> = (
  _,
  info,
) => residence(info)?.street;
export const headerResidenceApartment: Form540Line<"header.residence_apartment"> = (_, info) =>
  residence(info)?.apt;
export const headerResidenceCity: Form540Line<"header.residence_city"> = (_, info) =>
  residence(info)?.city;
export const headerResidenceState: Form540Line<"header.residence_state"> = (_, info) =>
  residence(info)?.state;
export const headerResidenceZip: Form540Line<"header.residence_zip"> = (_, info) =>
  residence(info)?.zip;

/*
 * The entry space under line 5, "See instructions": "If the child isn't
 * claimed as your dependent, enter the child's name"
 * (ca-540-2ez-booklet-2025::sec::qualifying-surviving-spouse-rdp::b01, the
 * same filing status). Blank unless the status is qualifying surviving
 * spouse/RDP with no dependent on line 10.
 */
export const line5QualifyingChildName: Form540Line<
  "header.qualifying_surviving_spouse_instructions_ref"
> = (_, info) => {
  if (info.californiaFilingStatus !== "qualifying_surviving_spouse") return undefined;
  if ((info.dependents?.length ?? 0) > 0) return undefined;
  return header(info)?.qualifyingSurvivingSpouseChildName;
};

/*
 * Line 6: "Check the box on line 6 if someone else can claim you or your
 * spouse/RDP as a dependent on their tax return, even if they chose not to"
 * (line-6-can-be-claimed-as-dependent::b01). The answer every form shares
 * (claimable/claimableAsDependent.ts); the spouse's counts on a joint return.
 * Checked on a yes; blank otherwise, as Form 1040 line 12a, so a stated no and
 * no answer print the same unchecked box. It is asked only when the return
 * shows a sign that someone could claim a person on it (claimable-1): then
 * lines 7 to 9 and 18 wait for it; with no sign they take the full amounts
 * (QUESTIONS.md).
 */
export const line6ClaimedAsDependent: Form540Line<"header.claimed_as_dependent"> = (_, info) => {
  const found = info.form540Answers;
  const claimed =
    found?.claimableTaxpayer === true || (joint(info) && found?.claimableSpouse === true);
  return claimed ? true : undefined;
};
