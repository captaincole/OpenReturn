/*
 * Form 540 arithmetic for the lines finished last: line 7 with line 6
 * checked, the California Standard Deduction Worksheet for Dependents, the
 * nonrefundable renter's credit, the Estimated Use Tax Lookup Table, line 111
 * and the direct deposit split. Pure functions with the 2025 amounts. Block ids
 * are in ca-540-inst-2025::sec:: unless named.
 */

import type { CaRentersCreditFactValue } from "../../../facts/index.js";
import { atLeast, roundDollars, sum } from "../../../money.js";
import type { FilingStatus } from "../../../values.js";
import {
  RENTERS_CREDIT_AGI_LIMIT_OTHER,
  RENTERS_CREDIT_AGI_LIMIT_SINGLE,
  RENTERS_CREDIT_OTHER,
  RENTERS_CREDIT_SINGLE,
} from "../540-2ez/rentersCredit.js";

/* "If more than the smaller, the difference; blank otherwise": the face's "If line A is more than line B, subtract". */
export const excessOf = (larger: number, smaller: number): number | undefined =>
  larger > smaller ? larger - smaller : undefined;

/* Line 6: someone can claim the taxpayer, or on a joint return either spouse. */
export const claimableOnReturn = (
  answers: { claimableTaxpayer?: boolean; claimableSpouse?: boolean } | undefined,
  joint: boolean,
): boolean => answers?.claimableTaxpayer === true || (joint && answers?.claimableSpouse === true);

const singleOrSeparate = (status: FilingStatus) =>
  status === "single" || status === "married_filing_separately";

/*
 * Line 7 with line 6 checked: "Single or married/RDP filing separately, enter
 * -0-. Head of household, enter -0-. Married/RDP filing jointly and both you
 * and your spouse/RDP can be claimed as dependents, enter -0-. Married/RDP
 * filing jointly and only one spouse/RDP can be claimed as a dependent, enter
 * 1" (line-7-personal-exemptions::b01). The list names no qualifying surviving
 * spouse: the form's 2 stands (QUESTIONS.md).
 */
export function personalExemptionCount(
  status: FilingStatus,
  claimableTaxpayer: boolean,
  claimableSpouse: boolean,
): number {
  const joint = status === "married_filing_jointly";
  const base = joint || status === "qualifying_surviving_spouse" ? 2 : 1;
  if (joint) return base - (claimableTaxpayer ? 1 : 0) - (claimableSpouse ? 1 : 0);
  if (status === "qualifying_surviving_spouse") return base;
  return claimableTaxpayer ? 0 : base;
}

/* Federal worksheet line 2: "Is your earned income more than $900? Yes. Add $450 ... No. Enter $1,350" (irs-1040-inst-2025::sec::line-16::b03). */
const FEDERAL_EARNED_INCOME_TEST = 900;
const FEDERAL_EARNED_INCOME_ADDITION = 450;
/* California worksheet line 2: "Minimum standard deduction: $1,350.00" (california-standard-deduction-worksheet-for-dependents::b01). */
export const CA_MINIMUM_STANDARD_DEDUCTION = 1_350;
/* Line 4: "Single or married/RDP filing separately, enter $5,706. Married/RDP filing jointly, head of household, or qualifying surviving spouse/RDP, enter $11,412." */
export const CA_DEPENDENT_DEDUCTION_LIMIT_SINGLE = 5_706;
export const CA_DEPENDENT_DEDUCTION_LIMIT_OTHER = 11_412;

/*
 * The California Standard Deduction Worksheet for Dependents
 * (california-standard-deduction-worksheet-for-dependents::b01): line 1 is the
 * federal worksheet's line 2, line 3 the larger of lines 1 and 2, line 5 the
 * smaller of lines 3 and 4.
 */
export function dependentStandardDeduction(earnedIncome: number, status: FilingStatus): number {
  const line1 =
    earnedIncome > FEDERAL_EARNED_INCOME_TEST
      ? earnedIncome + FEDERAL_EARNED_INCOME_ADDITION
      : CA_MINIMUM_STANDARD_DEDUCTION;
  const line3 = atLeast(CA_MINIMUM_STANDARD_DEDUCTION, line1);
  const line4 = singleOrSeparate(status)
    ? CA_DEPENDENT_DEDUCTION_LIMIT_SINGLE
    : CA_DEPENDENT_DEDUCTION_LIMIT_OTHER;
  return line3 < line4 ? line3 : line4;
}

/*
 * The Nonrefundable Renter's Credit Qualification Record. Form 540's own record
 * is not in the corpus; the Form 540NR record has the same questions and names
 * married/RDP filing separately: question 2, "$53,994 or less if single or
 * married/RDP filing separately; or $107,988 or less if married/RDP filing
 * jointly, head of household, or qualifying surviving spouse/RDP"
 * (ca-540nr-booklet-2025::sec::franchise-tax-board::b05); question 11's chart
 * gives 12 months "Single or married/RDP filing separately $60"
 * (ca-540nr-booklet-2025::sec::nonrefundable-renter-s-credit-qualification-record::b01).
 * The 2EZ record gives $120 for the other statuses, and $60 for a joint return
 * where one spouse claimed the homeowner's exemption and they lived apart all
 * year (ca-540-2ez-booklet-2025::sec::nonrefundable-renter-s-credit-qualification-record::b05).
 */
export interface RentersCreditInputs {
  status: FilingStatus;
  /* Question 2: Form 540 line 17. */
  caAgi: number;
  /* Question 4: someone can claim the taxpayer (or on a joint return the spouse) as a dependent. */
  claimable: boolean;
  record: CaRentersCreditFactValue;
}

export type RentersCreditOutcome = number | "none" | "waiting";

export const rentersCreditAgiLimit = (status: FilingStatus) =>
  singleOrSeparate(status) ? RENTERS_CREDIT_AGI_LIMIT_SINGLE : RENTERS_CREDIT_AGI_LIMIT_OTHER;

const fullCredit = (status: FilingStatus) =>
  singleOrSeparate(status) ? RENTERS_CREDIT_SINGLE : RENTERS_CREDIT_OTHER;

/* Questions 2 to 6: "Stop here" on any answer that rules the credit out. */
function firstQuestions(inputs: RentersCreditInputs): RentersCreditOutcome | undefined {
  if (inputs.caAgi > rentersCreditAgiLimit(inputs.status)) return "none";
  const { record } = inputs;
  if (!record.paidRentHalfYear) return "none";
  if (inputs.claimable) {
    if (record.livedWithClaimerHalfYear === undefined) return "waiting";
    if (record.livedWithClaimerHalfYear) return "none";
  }
  if (record.exemptPropertyHalfYear === undefined) return "waiting";
  return record.exemptPropertyHalfYear ? "none" : undefined;
}

/*
 * Questions 7 to 11. Question 7: a single or separate filer who claimed the
 * homeowner's exemption stops; a joint return goes to question 9. Questions
 * 9 and 10: the spouse claimed it; with both, or without separate residences
 * all year, no credit. A joint return with one exemption and separate
 * residences gets $60 (question 11's exception); a separate filer whose spouse
 * claimed it for a separate residence gets the full $60.
 */
function homeownersExemption(inputs: RentersCreditInputs): RentersCreditOutcome {
  const { status, record } = inputs;
  const claimant = record.homeownersExemption;
  if (claimant === undefined) return "waiting";
  const full = fullCredit(status);
  if (claimant === "none") return full;
  if (claimant === "both") return "none";
  const joint = status === "married_filing_jointly";
  const separate = status === "married_filing_separately";
  if (!joint && !separate) return claimant === "spouse" ? full : "none";
  if (separate && claimant === "taxpayer") return "none";
  if (record.separateResidencesAllYear === undefined) return "waiting";
  if (!record.separateResidencesAllYear) return "none";
  return joint ? RENTERS_CREDIT_SINGLE : full;
}

/* The credit, "none", or "waiting" while an answer the record needs is missing. */
export function rentersCredit(inputs: RentersCreditInputs): RentersCreditOutcome {
  return firstQuestions(inputs) ?? homeownersExemption(inputs);
}

/* The record holds every answer its questions reach, whatever the income (the resolver does not know line 17). */
export function rentersRecordComplete(
  record: CaRentersCreditFactValue,
  status: FilingStatus | undefined,
  claimable: boolean,
): boolean {
  const outcome = rentersCredit({
    status: status ?? "single",
    caAgi: 0,
    claimable,
    record,
  });
  return outcome !== "waiting";
}

/*
 * The Estimated Use Tax Lookup Table (estimated-use-tax-lookup-table::b02): the
 * use tax for each band of California AGI (Form 540 line 17), each band below
 * its upper end; "More than $199,999 ... Multiply AGI by 0.010% (x 0.0001)".
 */
const USE_TAX_TABLE: ReadonlyArray<{ below: number; tax: number }> = [
  { below: 10_000, tax: 1 },
  { below: 20_000, tax: 1 },
  { below: 30_000, tax: 2 },
  { below: 40_000, tax: 3 },
  { below: 50_000, tax: 4 },
  { below: 60_000, tax: 5 },
  { below: 70_000, tax: 6 },
  { below: 80_000, tax: 7 },
  { below: 90_000, tax: 8 },
  { below: 100_000, tax: 9 },
  { below: 125_000, tax: 11 },
  { below: 150_000, tax: 14 },
  { below: 175_000, tax: 16 },
  { below: 200_000, tax: 19 },
];
export const USE_TAX_RATE_ABOVE_TABLE = 0.0001;

export function estimatedUseTax(caAgi: number): number {
  const band = USE_TAX_TABLE.find((row) => caAgi < row.below);
  return band === undefined ? roundDollars(caAgi * USE_TAX_RATE_ABOVE_TABLE) : band.tax;
}

/*
 * Line 111 (line-111-amount-you-owe::b01): "If you do not have an amount on
 * line 99, add the amount on line 94, line 96, line 100, and line 110 ... If
 * you have an amount on line 99 and the amount on line 110 is more than line
 * 99, subtract line 99 from line 110". Blank when nothing is owed.
 */
export interface AmountYouOweInputs {
  line94?: number;
  line96?: number;
  line99?: number;
  line100?: number;
  line110?: number;
}

export function amountYouOwe(lines: AmountYouOweInputs): number | undefined {
  const contributions = lines.line110 ?? 0;
  if ((lines.line99 ?? 0) > 0) return excessOf(contributions, lines.line99 ?? 0);
  const owed = sum(lines.line94, lines.line96, lines.line100, contributions);
  return owed > 0 ? owed : undefined;
}
