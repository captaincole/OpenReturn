/*
 * Form 540 2EZ Side 1 and the top of Side 2: names, SSNs, address, county,
 * filing status (lines 1 to 5), line 6, and the exemptions on lines 7 and 8
 * with the Dependents table. The rules are Form 540's (state/ca/540/header.ts,
 * exemptions.ts): the same facts, the same booklet text. The boxes that read
 * the stated header answers are in headerAnswerLines.ts.
 */

import { reached65ByDeath } from "../../../birthDate.js";
import type { BindingFn } from "../../../defineForm.js";
import type { DependentFactValue } from "../../../facts/kinds/dependents.js";
import { unsupported } from "../../../types.js";
import { ssn, type FilingStatus } from "../../../values.js";
import { bornAndDiedIn } from "../3568/lines.js";
import { DIED, NO_ID } from "../540/exemptions.js";
import {
  asksCounty,
  completesResidenceSection,
  type PrincipalResidenceInputs,
} from "../540/principalResidence.js";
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

/* What the county and principal residence section reads (540/principalResidence.ts). */
export const residenceInputsOf = (info: Form540TwoEZFilingInfo): PrincipalResidenceInputs => ({
  dateOfBirth: info.taxpayerDateOfBirth,
  filedPriorYearResidentReturn: info.ca2EZ?.header.filedPriorYearResidentReturn,
  mailingSameAsResidence: info.mailingSameAsResidence,
  foreignAddress: info.ca2EZ?.header.foreignAddress,
  principalResidence: info.ca2EZ?.header.principalResidence,
});

export const countyAtFiling: Form540TwoEZLine<"0.header.county_at_filing"> = (_, info) =>
  asksCounty(residenceInputsOf(info)) ? info.homeAddressCounty : undefined;
export const mailingSameAsResidence: Form540TwoEZLine<"0.header.mailing_same_as_residence"> = (
  _,
  info,
) => (completesResidenceSection(residenceInputsOf(info)) ? info.mailingSameAsResidence : undefined);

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
 * 65 or older by the end of 2025, or at death for a decedent who died in 2025
 * (CA R&TC § 17054(c), § 18521(f); 26 CFR § 1.151-1(c)(2)).
 */
function seniorPerson(
  info: Form540TwoEZFilingInfo,
  person: "taxpayer" | "spouse",
): boolean | undefined {
  const taxpayer = person === "taxpayer";
  const born = taxpayer ? info.taxpayerBornBeforeJan2_1961 : info.spouseBornBeforeJan2_1961;
  const death = info.datesOfDeath?.[person];
  if (born !== true || death === undefined) return born;
  return reached65ByDeath(taxpayer ? info.taxpayerDateOfBirth : info.spouseDateOfBirth, death);
}

/*
 * Line 7: "If you (or if married/RDP, your spouse/RDP) are 65 years of age or
 * older, enter 1; if both are 65 years of age or older, enter 2"
 * (ca-540-2ez-booklet-2025::sec::line-7-senior::b01). Only a joint return
 * counts the spouse; blank with no senior; it waits for each date of birth.
 */
export const line7SeniorCount: Form540TwoEZLine<"1.line.7_senior_exemption_count"> = (_, info) => {
  const taxpayer = seniorPerson(info, "taxpayer");
  if (taxpayer === undefined) return undefined;
  const spouse = joint(info) ? seniorPerson(info, "spouse") : false;
  if (spouse === undefined) return undefined;
  const count = (taxpayer ? 1 : 0) + (spouse ? 1 : 0);
  return count > 0 ? count : undefined;
};

const TAX_YEAR = 2025;

/* Dependents eligible for California line 8, leaving off any dependent FTB 3568 cannot identify (as on Form 540 line 10). */
export const californiaDependents = (info: Form540TwoEZFilingInfo) => {
  const leftOff = new Set(info.form3568IneligibleDependentKeys ?? []);
  return (info.dependents ?? []).filter((row) => !leftOff.has(row.factKey));
};

/* Line 8: "Enter number of dependents here"; blank with none (line-8-dependents::b01). */
export const line8DependentCount: Form540TwoEZLine<"1.line.8_dependent_exemption_count"> = (
  _,
  info,
) => {
  const listed = californiaDependents(info);
  const docGap = listed
    .map((row) => info.form3568DocumentGaps?.[row.factKey])
    .find((reason) => reason !== undefined);
  if (docGap !== undefined) return unsupported(docGap);
  return listed.length > 0 ? listed.length : undefined;
};

/* The Dependents table, one row per California-eligible dependent in the order recorded, as on Form 540 line 10. */
type Row = 1 | 2 | 3;
type Column = "first_name" | "last_name" | "ssn" | "relationship";
type RowLine = BindingFn<Form540TwoEZ, Form540TwoEZFilingInfo, `1.dependents.dep${Row}_${Column}`>;

const dependentRowOf = (row: Row, info: Form540TwoEZFilingInfo) =>
  californiaDependents(info)[row - 1];

const dependentIn = (row: Row, info: Form540TwoEZFilingInfo): DependentFactValue | undefined =>
  dependentRowOf(row, info)?.dependent;

/* "first name, last name, SSN or ITIN, and relationship" (line-8-dependents::b01). */
function tin(dependent: DependentFactValue | undefined) {
  const raw = dependent?.ssn ?? dependent?.tin;
  return raw === undefined ? undefined : ssn(raw);
}

/* The SSN or ITIN; "Died" or "no id" without one; gap on invalid FTB 3568 documentation; blank while answers wait. */
function dependentIdCell(row: Row, info: Form540TwoEZFilingInfo) {
  const found = dependentRowOf(row, info);
  const id = tin(found?.dependent);
  if (id !== undefined || found === undefined) return id;
  if (bornAndDiedIn(found.dependent, TAX_YEAR)) return DIED;
  const docGap = info.form3568DocumentGaps?.[found.factKey];
  if (docGap !== undefined) return unsupported(docGap);
  return info.form3568NoIdDependentKeys?.includes(found.factKey) ? NO_ID : undefined;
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
    dependentIdCell(row, info);
export const dependentRelationship =
  (row: Row): RowLine =>
  (_, info) =>
    dependentIn(row, info)?.relationship;
