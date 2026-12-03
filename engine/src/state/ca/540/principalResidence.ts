/*
 * Form 540 Side 1, the county and principal residence section:
 * "Only complete this section if you are age 18 or older and you have filed a
 * California resident income tax return in the prior year"; "If you are under
 * 18 years old or have not filed a California resident income tax return in
 * the prior year, then leave the county and principal/physical address fields
 * blank"; and "If you reside in a foreign country at the time of filing, leave
 * the county field blank" (ca-540-inst-2025::sec::principal-residence::b01).
 */

import type { ForeignAddressFactValue, PrincipalResidenceFactValue } from "../../../facts/index.js";
import { atLeast18 } from "../3514/limits.js";
import type { Form540FilingInfo } from "./filingInfo.js";

export interface PrincipalResidenceInputs {
  /* The taxpayer's date of birth, mm/dd/yyyy. */
  dateOfBirth?: string;
  /* identity.filed_prior_year_ca_resident_return; no answer counts as filed (QUESTIONS.md). */
  filedPriorYearResidentReturn?: boolean;
  /* decisions.scope.mailing_same_as_principal_residence. */
  mailingSameAsResidence?: boolean;
  foreignAddress?: ForeignAddressFactValue;
  principalResidence?: PrincipalResidenceFactValue;
}

/*
 * The section is completed unless the taxpayer is under 18 at the end of 2025
 * (born after January 1, 2008, as FTB 3514 counts it) or filed no 2024
 * California resident return. With no date of birth yet it is completed.
 */
export const completesResidenceSection = (inputs: PrincipalResidenceInputs): boolean =>
  atLeast18(inputs.dateOfBirth) !== false && inputs.filedPriorYearResidentReturn !== false;

/*
 * A residence abroad: the mailing address is the residence and is foreign, or
 * the stated residence has no state ("Abroad, enter the city, province or
 * state, and country in the city field", facts/kinds/returnHeader.ts).
 */
export function residesAbroad(inputs: PrincipalResidenceInputs): boolean {
  if (inputs.mailingSameAsResidence === true) return inputs.foreignAddress !== undefined;
  if (inputs.mailingSameAsResidence === false) {
    const residence = inputs.principalResidence;
    return residence !== undefined && (residence.state ?? "").trim() === "";
  }
  return false;
}

/* The county line: completed, and not abroad. */
export const asksCounty = (inputs: PrincipalResidenceInputs): boolean =>
  completesResidenceSection(inputs) && !residesAbroad(inputs);

/* The same inputs from a Form 540 filing info, for the Side 1 bindings. */
export const residenceInputsOf = (info: Form540FilingInfo): PrincipalResidenceInputs => ({
  dateOfBirth: info.taxpayerDateOfBirth,
  filedPriorYearResidentReturn: info.form540Answers?.header.filedPriorYearResidentReturn,
  mailingSameAsResidence: info.mailingSameAsResidence,
  foreignAddress: info.form540Answers?.header.foreignAddress,
  principalResidence: info.form540Answers?.header.principalResidence,
});
