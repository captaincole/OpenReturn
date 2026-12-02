/*
 * Form 540NR and Schedule CA (540NR) Part IV arithmetic, 2025: the tax on
 * total taxable income "multiplied by the California ratio"
 * (ca-540nr-booklet-2025::sec::how-nonresidents-and-part-year-residents-are-taxed::b01).
 * Pure functions on whole dollars; the bindings read the lines and call them.
 */

import type { CaRentersCreditFactValue } from "../../../facts/index.js";
import { atLeast, roundDollars, roundToPlaces, wholePart } from "../../../money.js";
import type { FilingStatus } from "../../../values.js";
import { rentersCredit, type RentersCreditOutcome } from "../540/lines.js";
import { HOUSEHOLD_CREDIT_CAP, SENIOR_HOUSEHOLD_CREDIT_CAP } from "../schedule-p/lines.js";

/*
 * DECISION (2026-11-26, by the author): lines 36 and 38 and Schedule CA
 * (540NR) Part IV line 3 are rounded to four places, the half up. Text A,
 * Part IV line 3: "Carry the decimal to four places"
 * (ca-540nr-sched-ca-inst-2025::sec::line-3-deduction-percentage::b01), which
 * can be read as cutting off the other digits; line 38 gives no rule. Text B:
 * "In this computation, the FTB rounds the tax rate to four digits after the
 * decimal" (ca-540nr-booklet-2025::sec::line-36-ca-tax-rate::b01), and FTB
 * Pub. 1100 Example 1 rounds its rate, 2,260 ÷ 60,000 = .0377
 * (ftb-pub-1100-2025::sec::page-4-ftb-pub-1100-2025::b01). The engine follows
 * Text B for all three ratios: one rule for the three four-box ratios of the
 * same return, and the one the FTB applies when it checks the return.
 */
export const RATIO_PLACES = 4;

/* Lines 38 and Part IV line 3: "If more than 1, enter 1.0000" (::line-38-ca-exemption-credit-percentage::b01). */
const RATIO_CAP = 1;

/* Line 72: "If your taxable income or nonresident California source taxable income is more than $1,000,000" (::line-72-behavioral-health-services-tax::b01). */
export const BEHAVIORAL_HEALTH_TAX_FLOOR = 1_000_000;
export const BEHAVIORAL_HEALTH_TAX_RATE = 0.01;

/*
 * Line 36: line 31 divided by line 19, four places. With no total taxable
 * income there is no tax to divide: 0.
 */
export function caTaxRate(taxOnTotal: number, totalTaxableIncome: number): number {
  if (totalTaxableIncome <= 0) return 0;
  return roundToPlaces(taxOnTotal / totalTaxableIncome, RATIO_PLACES);
}

/*
 * A California share, four places, from 0 to 1. Line 38 divides line 35 by
 * line 19; Part IV line 3 divides line 27 column E by column D: "If the
 * result is greater than 1.0000, enter 1.0000. If less than zero, enter -0-"
 * (the Schedule CA (540NR) form, Part IV line 3). Line 35 and line 19 are
 * never less than 0, so line 38 meets the same floor. With nothing to divide
 * by, all of a California amount above 0 is California's (QUESTIONS.md).
 */
export function caShare(californiaAmount: number, totalAmount: number): number {
  if (totalAmount <= 0) return californiaAmount > 0 ? RATIO_CAP : 0;
  const share = roundToPlaces(californiaAmount / totalAmount, RATIO_PLACES);
  return Math.min(RATIO_CAP, atLeast(0, share));
}

/* Line 37, Part IV line 4, line 39: an amount times a four-place ratio, whole dollars. */
export function prorated(amount: number, ratio: number): number {
  return roundDollars(amount * ratio);
}

/* Line 40: "Subtract line 39 from line 37. If less than zero, enter 0" (the form). */
export function regularTaxBeforeCredits(
  taxBeforeCredits: number,
  exemptionCredits: number,
): number {
  return atLeast(0, taxBeforeCredits - exemptionCredits);
}

/* Part IV line 5: "Subtract line 4 from line 1. If less than zero, enter -0-" (::line-5-california-taxable-income::b01). */
export function californiaTaxableIncome(
  californiaAgi: number,
  californiaDeductions: number,
): number {
  return atLeast(0, californiaAgi - californiaDeductions);
}

/*
 * Line 72: 1% of line 35 over $1,000,000, whole dollars (the booklet's
 * worksheet, lines 1 to 5). Undefined when line 35 is not over the floor.
 */
export function behavioralHealthServicesTax(californiaTaxableIncome: number): number | undefined {
  if (californiaTaxableIncome <= BEHAVIORAL_HEALTH_TAX_FLOOR) return undefined;
  return roundDollars(
    (californiaTaxableIncome - BEHAVIORAL_HEALTH_TAX_FLOOR) * BEHAVIORAL_HEALTH_TAX_RATE,
  );
}

/* The two boxes of a four-place ratio on the form: the digit before the decimal point, and the four after it. */
export function ratioDigits(ratio: number): { whole: string; decimals: string } {
  const whole = wholePart(ratio);
  const decimals = roundToPlaces((ratio - whole) * 10 ** RATIO_PLACES, 0);
  return { whole: String(whole), decimals: String(decimals).padStart(RATIO_PLACES, "0") };
}

/*
 * Schedule CA (540NR) column D: "Subtract the amounts in column B from the
 * amounts in column A. Add the amounts in column C to the result"
 * (ca-540nr-sched-ca-inst-2025::sec::column-d-total-amounts-using-california-law::b01).
 */
export function columnD(federal: number, subtractions: number, additions: number): number {
  return federal - subtractions + additions;
}

/*
 * Lines 51 and 52, worksheet lines 1 to 3: "1. Subtract line 11 from line 31
 * on Form 540NR ... 2. Enter the amount from Form 540NR, line 41 ... 3. Add
 * line 1 and line 2"; above the AGI limit line n of the AGI Limitation
 * Worksheet takes line 11's place
 * (ca-540nr-booklet-2025::sec::line-51-credit-for-joint-custody-head-of-household::b01,
 * ::b02). Line 1 is not less than 0 (QUESTIONS.md). Lines 4 and 5, 30% and
 * $610, are Schedule P (540)'s jointCustodyCredit, the same worksheet.
 */
export function custodyWorksheetLine3(
  line31: number,
  exemptionCredits: number,
  line41: number,
): number {
  return atLeast(0, line31 - exemptionCredits) + line41;
}

/*
 * Lines 54 and 55, Part II: each credit times the Part I percentage (line 38),
 * then "the lesser of the amount from line 3 or $610" (joint custody, dependent
 * parent) or "$1,860" (senior head of household); line 13 adds the three
 * (ca-540nr-booklet-2025::sec::part-ii::b01).
 */
export interface HouseholdCredits {
  jointCustody?: number;
  dependentParent?: number;
  seniorHeadOfHousehold?: number;
}

const proratedUpTo = (credit: number | undefined, percentage: number, cap: number) =>
  credit === undefined ? 0 : Math.min(prorated(credit, percentage), cap);

export function proratedHouseholdCredits(credits: HouseholdCredits, percentage: number): number {
  return (
    proratedUpTo(credits.jointCustody, percentage, HOUSEHOLD_CREDIT_CAP) +
    proratedUpTo(credits.dependentParent, percentage, HOUSEHOLD_CREDIT_CAP) +
    proratedUpTo(credits.seniorHeadOfHousehold, percentage, SENIOR_HOUSEHOLD_CREDIT_CAP)
  );
}

/*
 * Line 61, the Form 540NR record's question 11: "Use the following chart to
 * find the amount of your credit based on the number of full months you were a
 * resident of and rented property in California in 2025", 6 to 12 months
 * (ca-540nr-booklet-2025::sec::nonrefundable-renter-s-credit-qualification-record::b01).
 *
 * DECISION (2026-12-02, by the author, 540nr-1): 12 months on the joint, head
 * of household and qualifying surviving spouse/RDP row is $120. The chart's
 * cell reads "File Form 540" (::nonrefundable-renter-s-credit-qualification-record::b01);
 * Form 540's record gives a full year on these statuses "$120"
 * (ca-540-2ez-booklet-2025::sec::nonrefundable-renter-s-credit-qualification-record::b05).
 * A joint Form 540NR return files when only one spouse was a resident all year,
 * so the cell can be reached; the row's $10 a month and Form 540's full-year
 * amount agree on $120.
 */
export const RENTERS_CHART_FIRST_MONTH = 6;
const RENTERS_CHART_LAST_MONTH = 12;
const RENTERS_CHART_SINGLE = [30, 35, 40, 45, 50, 55, 60] as const;
const RENTERS_CHART_OTHER = [60, 70, 80, 90, 100, 110, 120] as const;

const singleOrSeparate = (status: FilingStatus) =>
  status === "single" || status === "married_filing_separately";

/* The chart's amount for 6 to 12 full months (more than 12 reads as 12). */
export function rentersChartAmount(status: FilingStatus, months: number): number {
  const row = singleOrSeparate(status) ? RENTERS_CHART_SINGLE : RENTERS_CHART_OTHER;
  const column = Math.min(wholePart(months), RENTERS_CHART_LAST_MONTH) - RENTERS_CHART_FIRST_MONTH;
  return row[column];
}

export interface NonresidentRentersInputs {
  status: FilingStatus;
  /* Question 2: "your adjusted gross income from all sources on your Form 540NR, line 17" (::franchise-tax-board::b05). */
  line17: number;
  /* Question 4. */
  claimable: boolean;
  record: CaRentersCreditFactValue;
}

/*
 * The Form 540NR record. Question 1, "at least six full months" a resident
 * (::franchise-tax-board::b04), is the stated months: fewer than 6, no credit.
 * Questions 2 to 10 are the same as Form 540's record (540/lines.ts, which reads
 * the Form 540NR record for a separate filer). Question 11 is the chart; a joint
 * return where one spouse claimed the homeowner's exemption and they lived
 * apart all year takes "half of the amount listed on the chart for married/RDP
 * filing jointly" (::nonrefundable-renter-s-credit-qualification-record::b01).
 */
export function nonresidentRentersCredit(inputs: NonresidentRentersInputs): RentersCreditOutcome {
  const months = inputs.record.californiaResidentRentalMonths;
  if (months === undefined) return "waiting";
  if (months < RENTERS_CHART_FIRST_MONTH) return "none";
  const { status, line17, claimable, record } = inputs;
  const outcome = rentersCredit({ status, caAgi: line17, claimable, record });
  if (typeof outcome !== "number") return outcome;
  const amount = rentersChartAmount(status, months);
  const oneExemption =
    record.homeownersExemption === "taxpayer" || record.homeownersExemption === "spouse";
  return status === "married_filing_jointly" && oneExemption ? amount / 2 : amount;
}

/*
 * Code 400, the worksheet: "1. If you contribute, enter $153; if you and your
 * spouse/RDP contribute, enter $306 ... 2. Enter the ratio from Form 540NR,
 * line 38 ... 3. Contribution amount. Multiply line 1 by line 2. Enter the
 * result (rounded to the nearest whole dollar)"; "You may contribute any amount
 * up to the amount on line 3", only with the senior exemption on line 9
 * (ca-540nr-booklet-2025::sec::code-400::b01). Line 1 is $153 for each person
 * on line 9 (QUESTIONS.md).
 */
export const SENIORS_FUND_AMOUNT_PER_PERSON = 153;

export function seniorsFundLimit(line9Count: number, line38: number): number {
  return roundDollars(SENIORS_FUND_AMOUNT_PER_PERSON * line9Count * line38);
}
