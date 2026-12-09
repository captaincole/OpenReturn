/*
 * Form 540 2EZ Side 1: the AMENDED box and the boxes that read the stated
 * header answers (headerAnswers.ts): the suffixes, the additional information
 * line, the private mailbox, the foreign address, the prior names, the
 * principal residence block and the line 5 entry space. Each is Form 540's
 * rule on the same fact (state/ca/540/headerAnswers.ts); no fact leaves the
 * box blank, which the form allows. Block ids are in
 * ca-540-2ez-booklet-2025::sec:: unless named.
 */

import { completesResidenceSection } from "../540/principalResidence.js";
import type { Form540TwoEZFilingInfo } from "./filingInfo.js";
import type { Form540TwoEZLine } from "./form540TwoEZBinding.js";
import { residenceInputsOf } from "./header.js";

const header = (info: Form540TwoEZFilingInfo) => info.ca2EZ?.header;
const joint = (info: Form540TwoEZFilingInfo) => info.filingStatus === "married_filing_jointly";

/*
 * "Use Form 540 2EZ to amend your original or previously filed California
 * resident income tax return. Check the box at the top of Form 540 2EZ
 * indicating AMENDED return. Submit the completed amended Form 540 2EZ and
 * Schedule X" (purpose::b01). The return is amended exactly when Schedule X
 * files (decisions.scope.must_file_schedule_x), as on Form 540; an original
 * return leaves the box blank.
 */
export const isAmendedReturn: Form540TwoEZLine<"0.header.is_amended_return"> = (_, info) =>
  info.mustFile?.["schedule-x"]?.value === true ? true : undefined;

/* "Use the Suffix field for generational name suffixes such as “SR”, “JR”, “III”, “IV”" (suffix::b01). */
export const suffix: Form540TwoEZLine<"0.header.suffix"> = (_, info) => header(info)?.suffix;

/* The spouse's suffix sits on the line "If joint tax return, spouse's/RDP's first name" (the face). */
export const spouseSuffix: Form540TwoEZLine<"0.header.spouse_suffix"> = (_, info) =>
  joint(info) ? header(info)?.spouseSuffix : undefined;

/* "Use the Additional Information field for “In-Care-Of” name and other supplemental address information only" (additional-information::b01). */
export const additionalInformation: Form540TwoEZLine<"0.header.additional_information"> = (
  _,
  info,
) => header(info)?.additionalAddressInformation;

/* The "PMB/private mailbox" box next to the street address (the face). */
export const privateMailbox: Form540TwoEZLine<"0.header.private_mailbox"> = (_, info) =>
  header(info)?.privateMailbox;

/*
 * "If you have a foreign address, follow the country’s practice for entering
 * the city, county, province, state, country, and postal code, as applicable,
 * in the appropriate boxes. Do not abbreviate the country name"
 * (foreign-address::b01). Blank for a U.S. address.
 */
const foreign = (info: Form540TwoEZFilingInfo) => header(info)?.foreignAddress;
export const foreignCountryName: Form540TwoEZLine<"0.header.foreign_country_name"> = (_, info) =>
  foreign(info)?.country;
export const foreignProvinceStateCounty: Form540TwoEZLine<
  "0.header.foreign_province_state_county"
> = (_, info) => foreign(info)?.provinceStateCounty;
export const foreignPostalCode: Form540TwoEZLine<"0.header.foreign_postal_code"> = (_, info) =>
  foreign(info)?.postalCode;

/*
 * "If you or your spouse/RDP filed your 2024 tax return under a different last
 * name, write the last name only from the 2024 tax return" (prior-name::b01).
 * The spouse's box prints on a joint return, as the spouse's date of birth.
 */
export const priorName: Form540TwoEZLine<"0.header.prior_name"> = (_, info) =>
  header(info)?.priorLastName;
export const spousePriorName: Form540TwoEZLine<"0.header.spouse_prior_name"> = (_, info) =>
  joint(info) ? header(info)?.spousePriorLastName : undefined;

/*
 * "If your principal/physical residence address at the time of filing is
 * different from the address at the top of this form, provide the address of
 * your principal/physical residence in the spaces provided"
 * (principal-residence::b01). With the box checked the block stays blank; with
 * it unchecked the stated residence prints, and it is asked while missing
 * (headerAnswers.ts).
 */
const residence = (info: Form540TwoEZFilingInfo) =>
  info.mailingSameAsResidence === false && completesResidenceSection(residenceInputsOf(info))
    ? header(info)?.principalResidence
    : undefined;
export const residenceStreet: Form540TwoEZLine<"0.header.residence_street_address"> = (_, info) =>
  residence(info)?.street;
export const residenceApartment: Form540TwoEZLine<"0.header.residence_apartment"> = (_, info) =>
  residence(info)?.apt;
export const residenceCity: Form540TwoEZLine<"0.header.residence_city"> = (_, info) =>
  residence(info)?.city;
export const residenceState: Form540TwoEZLine<"0.header.residence_state"> = (_, info) =>
  residence(info)?.state;
export const residenceZip: Form540TwoEZLine<"0.header.residence_zip"> = (_, info) =>
  residence(info)?.zip;

/*
 * The entry space under line 5: "If the child isn't claimed as your dependent,
 * enter the child's name in the entry space under the “Qualifying surviving
 * spouse/RDP” filing status" (qualifying-surviving-spouse-rdp::b01). A
 * qualifying surviving spouse with a dependent claims the child: blank. With
 * no dependent the stated name prints, and it is asked while missing.
 */
export const qssChildName: Form540TwoEZLine<
  "0.header.qualifying_surviving_spouse_instructions_ref"
> = (_, info) => {
  if (info.filingStatus !== "qualifying_surviving_spouse") return undefined;
  if ((info.dependents?.length ?? 0) > 0) return undefined;
  return header(info)?.qualifyingSurvivingSpouseChildName;
};
