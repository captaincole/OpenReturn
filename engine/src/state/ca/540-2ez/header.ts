/*
 * Form 540 2EZ Side 1 and the top of Side 2: names, SSNs, address, residence,
 * filing status (lines 1 to 5), line 6, and the exemptions on lines 7 and 8
 * with the Dependents table. The rules are Form 540's (state/ca/540/header.ts,
 * exemptions.ts): the same facts, the same booklet text.
 */

import type { BindingFn } from "../../../defineForm.js";
import type { DependentFactValue } from "../../../facts/kinds/dependents.js";
import { unsupported } from "../../../types.js";
import { ssn, type FilingStatus } from "../../../values.js";
import type { Form540TwoEZFilingInfo } from "./filingInfo.js";
import type { Form540TwoEZLine } from "./form540TwoEZBinding.js";
import type { Form540TwoEZ } from "./types.js";

/* The catalog's filing status options; married filing separately has no box (it cannot use the form). */
const FILING_STATUS_OPTION: Partial<Record<FilingStatus, string>> = {
  single: "single",
  married_filing_jointly: "married_rdp_filing_jointly",
  head_of_household: "head_of_household",
  qualifying_surviving_spouse: "qualifying_surviving_spouse_rdp",
};

const joint = (info: Form540TwoEZFilingInfo) => info.filingStatus === "married_filing_jointly";

export const firstName: Form540TwoEZLine<"0.header.first_name"> = (_, info) =>
  info.taxpayerFirstName;
export const middleInitial: Form540TwoEZLine<"0.header.middle_initial"> = (_, info) =>
  info.taxpayerMiddleInitial;
export const lastName: Form540TwoEZLine<"0.header.last_name"> = (_, info) => info.taxpayerLastName;
export const taxpayerSsn: Form540TwoEZLine<"0.header.ssn"> = (_, info) => info.taxpayerSSN;

/* "If joint tax return, spouse's/RDP's first name": the spouse block is for a joint return only. */
export const spouseFirstName: Form540TwoEZLine<"0.header.spouse_first_name"> = (_, info) =>
  joint(info) ? info.spouseFirstName : undefined;
export const spouseMiddleInitial: Form540TwoEZLine<"0.header.spouse_middle_initial"> = (_, info) =>
  joint(info) ? info.spouseMiddleInitial : undefined;
export const spouseLastName: Form540TwoEZLine<"0.header.spouse_last_name"> = (_, info) =>
  joint(info) ? info.spouseLastName : undefined;
export const spouseSsn: Form540TwoEZLine<"0.header.spouse_ssn"> = (_, info) =>
  joint(info) ? info.spouseSSN : undefined;

export const homeAddress: Form540TwoEZLine<"0.header.home_address"> = (_, info) =>
  info.homeAddressLine1;
export const apartment: Form540TwoEZLine<"0.header.apartment"> = (_, info) => info.homeAddressApt;
export const city: Form540TwoEZLine<"0.header.city"> = (_, info) => info.homeAddressCity;
export const state: Form540TwoEZLine<"0.header.state"> = (_, info) => info.homeAddressState;
export const zip: Form540TwoEZLine<"0.header.zip"> = (_, info) => info.homeAddressZip;

export const dateOfBirth: Form540TwoEZLine<"0.header.date_of_birth"> = (_, info) =>
  info.taxpayerDateOfBirth;
export const spouseDateOfBirth: Form540TwoEZLine<"0.header.spouse_date_of_birth"> = (_, info) =>
  joint(info) ? info.spouseDateOfBirth : undefined;

export const countyAtFiling: Form540TwoEZLine<"0.header.county_at_filing"> = (_, info) =>
  info.homeAddressCounty;
export const mailingSameAsResidence: Form540TwoEZLine<"0.header.mailing_same_as_residence"> = (
  _,
  info,
) => (info.mailingSameAsResidence === undefined ? undefined : info.mailingSameAsResidence);

/*
 * "If not, enter below your principal/physical residence address at the time
 * of filing" (the face). With the box checked the block stays blank. A
 * residence apart from the mailing address has no fact: the identity address
 * facts are the mailing address, so the block is a gap then.
 */
const RESIDENCE_GAP = unsupported(
  "The principal residence differs from the mailing address, and no fact holds a residence address apart from it (as on Form 540).",
);
const residence = (info: Form540TwoEZFilingInfo) =>
  info.mailingSameAsResidence === false ? RESIDENCE_GAP : undefined;
export const residenceStreet: Form540TwoEZLine<"0.header.residence_street_address"> = (_, info) =>
  residence(info);
export const residenceApartment: Form540TwoEZLine<"0.header.residence_apartment"> = (_, info) =>
  residence(info);
export const residenceCity: Form540TwoEZLine<"0.header.residence_city"> = (_, info) =>
  residence(info);
export const residenceState: Form540TwoEZLine<"0.header.residence_state"> = (_, info) =>
  residence(info);
export const residenceZip: Form540TwoEZLine<"0.header.residence_zip"> = (_, info) =>
  residence(info);

/*
 * "If your California filing status is different from your federal filing
 * status, check the box": the engine has one filing status decision, used by
 * both returns, so the statuses never differ and the box stays unchecked.
 */
export const statusDiffersFromFederal: Form540TwoEZLine<
  "0.header.ca_filing_status_differs_from_federal"
> = (_, info) => (info.filingStatus === undefined ? undefined : false);

export const filingStatus: Form540TwoEZLine<"0.header.filing_status"> = (_, info) =>
  info.filingStatus === undefined ? undefined : FILING_STATUS_OPTION[info.filingStatus];

export const spouseYearOfDeath: Form540TwoEZLine<"0.header.spouse_rdp_year_of_death"> = (
  _,
  info,
) => (info.filingStatus === "qualifying_surviving_spouse" ? info.spouseYearOfDeath : undefined);

/*
 * The entry space under line 5: "If the child isn't claimed as your dependent,
 * enter the child's name" (ca-540-2ez-booklet-2025::sec::qualifying-surviving-spouse-rdp::b01).
 * A qualifying surviving spouse with a dependent claims the child: blank. With
 * no dependent the child is not claimed, and no fact names that child.
 */
export const qssChildName: Form540TwoEZLine<
  "0.header.qualifying_surviving_spouse_instructions_ref"
> = (_, info) => {
  if (info.filingStatus !== "qualifying_surviving_spouse") return undefined;
  return (info.dependents?.length ?? 0) > 0
    ? undefined
    : unsupported(
        "A qualifying surviving spouse's child who is not a dependent has no fact to name the child.",
      );
};

/* Line 6: the answer for the taxpayer, or on a joint return for either spouse (caDependentOfAnother.ts). */
export const line6ClaimedAsDependent: Form540TwoEZLine<"0.header.claimed_as_dependent"> = (
  _,
  info,
) => {
  const facts = info.ca2EZ;
  if (facts?.claimableTaxpayer === undefined) return undefined;
  if (!joint(info)) return facts.claimableTaxpayer;
  if (facts.claimableSpouse === undefined) return undefined;
  return facts.claimableTaxpayer || facts.claimableSpouse;
};

export const side2Name: Form540TwoEZLine<"1.header.taxpayer_name"> = (_, info) =>
  info.taxpayerFirstName && info.taxpayerLastName
    ? `${info.taxpayerFirstName} ${info.taxpayerLastName}`
    : undefined;
export const side2Ssn: Form540TwoEZLine<"1.header.taxpayer_ssn"> = (_, info) => info.taxpayerSSN;

/*
 * Line 7: "If you (or if married/RDP, your spouse/RDP) are 65 years of age or
 * older, enter 1; if both are 65 years of age or older, enter 2"
 * (ca-540-2ez-booklet-2025::sec::line-7-senior::b01). Only a joint return
 * counts the spouse; blank with no senior; it waits for each date of birth.
 */
export const line7SeniorCount: Form540TwoEZLine<"1.line.7_senior_exemption_count"> = (_, info) => {
  if (info.taxpayerBornBeforeJan2_1961 === undefined) return undefined;
  if (joint(info) && info.spouseBornBeforeJan2_1961 === undefined) return undefined;
  const count =
    (info.taxpayerBornBeforeJan2_1961 ? 1 : 0) +
    (joint(info) && info.spouseBornBeforeJan2_1961 ? 1 : 0);
  return count > 0 ? count : undefined;
};

/* Line 8: "Enter number of dependents here"; blank with none (line-8-dependents::b01). */
export const line8DependentCount: Form540TwoEZLine<"1.line.8_dependent_exemption_count"> = (
  _,
  info,
) => (info.dependents && info.dependents.length > 0 ? info.dependents.length : undefined);

/* The Dependents table, one row per dependent in the order recorded, as on Form 540 line 10. */
type Row = 1 | 2 | 3;
type Column = "first_name" | "last_name" | "ssn" | "relationship";
type RowLine = BindingFn<Form540TwoEZ, Form540TwoEZFilingInfo, `1.dependents.dep${Row}_${Column}`>;

const dependentIn = (row: Row, info: Form540TwoEZFilingInfo): DependentFactValue | undefined =>
  info.dependents?.[row - 1]?.dependent;

/* "first name, last name, SSN or ITIN, and relationship" (line-8-dependents::b01). */
function tin(dependent: DependentFactValue | undefined) {
  const raw = dependent?.ssn ?? dependent?.tin;
  return raw === undefined ? undefined : ssn(raw);
}

export const dependentFirstName =
  (row: Row): RowLine =>
  (_, info) =>
    dependentIn(row, info)?.firstName;
export const dependentLastName =
  (row: Row): RowLine =>
  (_, info) =>
    dependentIn(row, info)?.lastName;
export const dependentSsn =
  (row: Row): RowLine =>
  (_, info) =>
    tin(dependentIn(row, info));
export const dependentRelationship =
  (row: Row): RowLine =>
  (_, info) =>
    dependentIn(row, info)?.relationship;
