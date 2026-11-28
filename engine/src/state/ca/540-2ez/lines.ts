/*
 * Form 540 2EZ arithmetic: pure functions of the line amounts, with the 2025
 * amounts of the booklet. Block ids are in ca-540-2ez-booklet-2025::sec::.
 */

import { lookupCa2EZTax } from "../../../data/ca2EZTaxTable.js";
import { atLeast, sum } from "../../../money.js";
import type { FilingStatus } from "../../../values.js";

/* The statuses that may use the form (check-the-table...::b01). */
export type TwoEZFilingStatus = Exclude<FilingStatus, "married_filing_separately">;

const isJointTable = (status: TwoEZFilingStatus) =>
  status === "married_filing_jointly" || status === "qualifying_surviving_spouse";

/* "Total Income | $100,000 or less (single or head of household) $200,000 or less (married/RDP filing jointly or qualifying surviving spouse/RDP)" (check-the-table...::b01). */
export const TOTAL_INCOME_LIMIT_SINGLE_OR_HOH = 100_000;
export const TOTAL_INCOME_LIMIT_JOINT_OR_QSS = 200_000;

export const totalIncomeLimit = (status: TwoEZFilingStatus) =>
  isJointTable(status) ? TOTAL_INCOME_LIMIT_JOINT_OR_QSS : TOTAL_INCOME_LIMIT_SINGLE_OR_HOH;

/*
 * A dependent of another person cannot use the form when "your total income is
 * less than or equal to" these amounts (check-the-table...::b03, line-6-can-you-be-claimed-as-a-dependent::b01).
 */
export const DEPENDENT_INCOME_FLOOR: Record<TwoEZFilingStatus, number> = {
  single: 18_956,
  married_filing_jointly: 37_862,
  qualifying_surviving_spouse: 37_862,
  head_of_household: 26_762,
};

/*
 * "You cannot use Form 540 2EZ if your total wages are less than the following
 * amounts ... Single: $5,256 ... Married/RDP filing jointly, head of household,
 * or qualifying surviving spouse/RDP: $10,962" (line-6-can-you-be-claimed-as-a-dependent::b01):
 * the standard deduction less $450, below which the modified standard deduction
 * for dependents applies (frequently-asked-questions::b01).
 */
export const DEPENDENT_MINIMUM_WAGES_SINGLE = 5_256;
export const DEPENDENT_MINIMUM_WAGES_OTHER = 10_962;

export const dependentMinimumWages = (status: TwoEZFilingStatus) =>
  status === "single" ? DEPENDENT_MINIMUM_WAGES_SINGLE : DEPENDENT_MINIMUM_WAGES_OTHER;

/* Line 16: "Add line 9, line 10, line 11, line 12, and line 13" (the form face). */
export const line16TotalIncome = (...lines: Array<number | undefined>) => sum(...lines);

/* Dependent Tax Worksheet line 2: the personal exemption credit the table gave (dependent-tax-worksheet::b01). */
export const DEPENDENT_WORKSHEET_ONE_PERSON = 153;
export const DEPENDENT_WORKSHEET_TWO_PERSONS = 306;

export interface ClaimableAsDependent {
  taxpayer: boolean;
  spouse: boolean;
}

/*
 * Worksheet line 2: "If single or head of household, enter $153. If
 * married/RDP and both spouses/RDPs can be claimed as a dependent by another
 * taxpayer, enter $306. If married/RDP and only one spouse/RDP can be claimed,
 * enter $153. If qualifying surviving spouse/RDP, enter $306."
 */
export function dependentWorksheetLine2(
  status: TwoEZFilingStatus,
  claimable: ClaimableAsDependent,
): number {
  if (status === "qualifying_surviving_spouse") return DEPENDENT_WORKSHEET_TWO_PERSONS;
  if (status !== "married_filing_jointly") return DEPENDENT_WORKSHEET_ONE_PERSON;
  return claimable.taxpayer && claimable.spouse
    ? DEPENDENT_WORKSHEET_TWO_PERSONS
    : DEPENDENT_WORKSHEET_ONE_PERSON;
}

const someoneClaimable = (status: TwoEZFilingStatus, claimable: ClaimableAsDependent) =>
  claimable.taxpayer || (status === "married_filing_jointly" && claimable.spouse);

/*
 * Line 17: the 2EZ Table for the filing status and the number of dependents
 * (line-17-tax::b01). With the line 6 box checked, the Dependent Tax Worksheet:
 * line 1 is the table's tax, line 3 adds line 2 (dependent-tax-worksheet::b01).
 * Undefined when the table has no row for the amount.
 */
export function line17Tax(
  line16: number,
  status: TwoEZFilingStatus,
  dependents: number,
  claimable: ClaimableAsDependent,
): number | undefined {
  const table = lookupCa2EZTax(line16, status, dependents);
  if (table === undefined || !someoneClaimable(status, claimable)) return table;
  return table + dependentWorksheetLine2(status, claimable);
}

/* Line 18: "If you entered 1 in the box on line 7, enter $153. If you entered 2 in the box on line 7, enter $306" (line-18-senior-exemption::b01). */
export const SENIOR_EXEMPTION_CREDIT = 153;

/*
 * Line 18, blank with no senior. "You cannot claim this exemption credit if
 * someone else can claim you as a dependent on their tax return": a checked
 * line 6 leaves it blank.
 */
export function line18SeniorExemption(
  seniors: number,
  lineSixChecked: boolean,
): number | undefined {
  if (lineSixChecked || seniors <= 0) return undefined;
  return seniors * SENIOR_EXEMPTION_CREDIT;
}

/* Line 21: "Subtract line 20 from line 17. If zero or less, enter -0-". */
export const line21Tax = (line17: number, line20: number | undefined) =>
  atLeast(0, sum(line17, line20 === undefined ? 0 : -line20));

/* A line that holds the excess of one amount over another, blank when there is none. */
export const excessOf = (larger: number, smaller: number): number | undefined =>
  larger > smaller ? larger - smaller : undefined;
