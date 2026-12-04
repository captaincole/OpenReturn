/*
 * FTB 3514's qualifying children (Step 3, ca-3514-inst-2025::sec::step-3-qualifying-child::b01):
 * the federal EIC's relationship and age tests, and a child who "Lived with you
 * in California for more than half of 2025". The engine files the form for a
 * full-year resident only, so the federal test (lived with the taxpayer in the
 * United States more than half the year) is the California one. A child
 * counts in the EITC Table column only with a valid SSN or federal ITIN
 * (Step 1, question c); an ATIN does not count (::sec::valid-itin::b01). "The
 * child must have a valid SSN or ITIN ... unless the child was born and died
 * in 2025" (::sec::line-7-ssn-or-itin::b01): such a child counts with no
 * number, and line 7 reads "Died".
 */

import { ageAtYearEnd, type DependentFact } from "../../../facts/index.js";
import {
  birthYear,
  eicQualifyingChildren,
  TAX_YEAR,
} from "../../../federal/schedule-eic/qualifyingChild.js";
import type { ResolverInputs } from "../../../resolverInputs.js";

// An ATIN's middle two digits are 93 (IRS Form W-7A); an ITIN's never are.
const ATIN_GROUP = "93";

/* A child's SSN, or an ITIN that is not an ATIN; undefined when there is none. */
export function childSsnOrItin(child: DependentFact): string | undefined {
  const { ssn, tin } = child.dependent;
  if (ssn !== undefined) return ssn;
  const digits = tin?.replaceAll("-", "");
  return digits?.length === 9 && digits.slice(3, 5) !== ATIN_GROUP ? tin : undefined;
}

/* Born and died in 2025: a date of birth and a date of death in the tax year. */
export function bornAndDiedInTaxYear(child: DependentFact): boolean {
  const { dob, dateOfDeath } = child.dependent;
  return birthYear(dob) === String(TAX_YEAR) && birthYear(dateOfDeath) === String(TAX_YEAR);
}

/* Line 7: the SSN or ITIN, or "Died" for a child born and died in 2025 with neither. */
export const DIED = "Died";
export function line7Number(child: DependentFact): string | undefined {
  const number = childSsnOrItin(child);
  if (number !== undefined) return number;
  return bornAndDiedInTaxYear(child) ? DIED : undefined;
}

/*
 * Step 8: "younger than six years old as of the last day of the taxable year"
 * (ca-3514-inst-2025::sec::step-8-qualifications-for-young-child-tax::b01).
 * Unlike Step 4, question b, the instructions give no birth date for the age,
 * so the age is the birth-year difference: a child born January 1, 2020 is 5.
 */
export function isYoungChild(child: DependentFact): boolean {
  const age = ageAtYearEnd(child.dependent.dob, TAX_YEAR);
  return age !== undefined && age < 6;
}

export interface CaEitcChildren {
  /** Qualifying children with a valid SSN or ITIN: Part III's columns and the table column. */
  listed: DependentFact[];
  /** A dependent's qualifying-child test still waits on an answer. */
  open: DependentFact[];
}

/*
 * Part III lists up to three children. A child younger than six must be in a
 * column, not an attachment (::sec::step-8-qualifications-for-young-child-tax::b02),
 * so the young children come first; the rest keep the order recorded.
 */
export function caEitcChildren(inputs: ResolverInputs): CaEitcChildren {
  const { children, open } = eicQualifyingChildren(inputs);
  const valid = children.filter((child) => line7Number(child) !== undefined);
  return {
    listed: [...valid.filter(isYoungChild), ...valid.filter((child) => !isYoungChild(child))],
    open,
  };
}
