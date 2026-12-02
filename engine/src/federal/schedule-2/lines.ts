/*
 * Pure arithmetic of the Schedule 2 lines that read stated answers or document
 * boxes and no other form: lines 13, 14, 15, 17g to 17k, 17m and 17o. Each
 * returns whole dollars by the 1040 rounding rule (money.ts), cents kept until
 * the line's total.
 */

import { underpaymentRateOn } from "../../data/underpaymentRates.js";
import type {
  DeferredTaxObligation,
  FractionalInterestRecapture,
  NonresidentIncomeItem,
  Section457ACompensation,
} from "../../facts/index.js";
import { atLeast, roundDollars, sum } from "../../money.js";

/* Line 17h: "The tax is 20% of the amount required to be included in income plus an interest amount" (irs-1040-inst-2025::sec::line-17h::b01). */
export const SECTION_409A_RATE = 0.2;
/* Line 17i: "The tax is 20% of the amount required to be included in income plus an interest amount" (irs-1040-inst-2025::sec::line-17i::b01). */
export const SECTION_457A_RATE = 0.2;
/* Line 17k: "If you received a Form 1099-NEC, the tax is 20% of the EPP shown in box 3" (irs-1040-inst-2025::sec::line-17k::b01). */
export const EXCESS_PARACHUTE_RATE = 0.2;
/* Line 17g: "an additional tax equal to 10% of the amount recaptured" (irs-pub-526-2025::sec::fractional-interest-in-tangible-personal::b03). */
export const FRACTIONAL_INTEREST_RECAPTURE_RATE = 0.1;
/* Line 17j: "The tax is 10% of the excess benefit includible in income" (irs-pub-560-2025::sec::tax-on-excess-benefits::b01). */
export const EXCESS_BENEFITS_RATE = 0.1;
/*
 * Line 17m: "the rate of tax specified in section 1(h)(1)(D), multiplied by ...
 * the value ... of the specified stock compensation" (usc-26-2025::sec::s4985::a);
 * section 1(h)(1)(D) is "20 percent" (usc-26-2025::sec::s1::h-1-D).
 */
export const SECTION_4985_RATE = 0.2;

/*
 * Line 15: "the maximum rate of tax in effect under section 1 ... for such
 * taxable year", and for long-term capital gain "the maximum rate on net capital
 * gain under section 1(h)" (usc-26-2025::sec::s453a::c-3): 37% for 2025, the
 * top rate of every 2025 Tax Rate Schedule (data/rateSchedule.ts), and 20%
 * (usc-26-2025::sec::s1::h-1-D).
 */
export const MAXIMUM_ORDINARY_RATE = 0.37;
export const MAXIMUM_CAPITAL_GAIN_RATE = 0.2;
/* Line 15: the applicable percentage counts the face amount "in excess of $5,000,000" (usc-26-2025::sec::s453a::c-4). */
export const EXCLUDED_OBLIGATION_LIMIT = 5_000_000;
/*
 * Line 15: "the underpayment rate in effect under section 6621(a)(2) for the
 * month with or within which the taxable year ends" (usc-26-2025::sec::s453a::c-2):
 * December 2025, 7% (data/underpaymentRates.ts).
 */
export const DECEMBER_2025 = new Date(Date.UTC(2025, 11, 31));

/* A document sum: the cents kept while adding, the total rounded. Blank with no amount. */
export function wholeDollarTotal(amounts: readonly number[]): number | undefined {
  return amounts.length === 0 ? undefined : roundDollars(sum(...amounts));
}

/*
 * Line 13: W-2 box 12 codes A and B (tips) and M and N (group-term life
 * insurance of a former employee): "This tax should be shown in box 12 of Form
 * W-2 with codes A and B or M and N" (irs-1040-inst-2025::sec::line-13-2::b01).
 */
export const uncollectedTaxOnW2 = wholeDollarTotal;

/* Line 17h: 20% of the code Z and 1099-MISC box 15 income, plus the stated interest. */
export function section409ATax(income: number, interest: number): number {
  return roundDollars(income * SECTION_409A_RATE + interest);
}

/* Line 17i: 20% of the section 457A compensation, plus the stated interest. */
export function section457ATax(compensation: Section457ACompensation): number {
  return roundDollars(compensation.amount * SECTION_457A_RATE + compensation.interest);
}

/*
 * Line 17k: W-2 box 12 code K is the 20% excise tax itself ("This tax should be
 * shown in box 12 of Form W-2 with code K"); a Form 1099-NEC shows the payment,
 * so the tax is 20% of box 3 (irs-1040-inst-2025::sec::line-17k::b01).
 */
export function excessParachuteTax(codeKTax: number, form1099NecPayments: number): number {
  return roundDollars(codeKTax + form1099NecPayments * EXCESS_PARACHUTE_RATE);
}

/* Line 17g: 10% of the recaptured deduction, plus the interest on it (QUESTIONS.md, item 4). */
export function fractionalInterestRecaptureTax(recapture: FractionalInterestRecapture): number {
  const addition = recapture.amountRecaptured * FRACTIONAL_INTEREST_RECAPTURE_RATE;
  return roundDollars(addition + recapture.interest);
}

/* Line 17j: 10% of the excess benefit includible in income. */
export function excessBenefitsTax(excessBenefit: number): number {
  return roundDollars(excessBenefit * EXCESS_BENEFITS_RATE);
}

/* Line 17m: 20% of the value of the specified stock compensation. */
export function expatriatedStockCompensationTax(value: number): number {
  return roundDollars(value * SECTION_4985_RATE);
}

/*
 * Line 17o: Form 1040-NR Schedule NEC adds the income of each rate in its own
 * column (line 13), multiplies each column by its rate (line 14) and adds the
 * columns (line 15). Each column's tax is rounded, as each is a line.
 */
export function nonresidentIncomeTax(items: readonly NonresidentIncomeItem[]): number {
  const rates = [...new Set(items.map((item) => item.rate))];
  const columnTax = (rate: number) =>
    roundDollars(
      sum(...items.filter((item) => item.rate === rate).map((item) => item.amount)) * rate,
    );
  return sum(...rates.map(columnTax));
}

export interface DeferredTaxInputs {
  unrecognizedGain: number;
  maximumRate: number;
  yearOfSaleFaceAmount: number;
  underpaymentRate: number;
}

/*
 * Line 15, one obligation: "Deferred Tax Liability x Applicable Percentage x
 * Underpayment Rate" (irs-pub-537-2025::sec::step-2-compute-the-applicable-percentage::b02).
 * The deferred tax liability prints in whole dollars in the example; the
 * interest keeps its cents until the line's total.
 */
export function interestOnDeferredTax(inputs: DeferredTaxInputs): number {
  const deferredTaxLiability = roundDollars(inputs.unrecognizedGain * inputs.maximumRate);
  const face = inputs.yearOfSaleFaceAmount;
  const applicablePercentage = face > 0 ? atLeast(0, face - EXCLUDED_OBLIGATION_LIMIT) / face : 0;
  return deferredTaxLiability * applicablePercentage * inputs.underpaymentRate;
}

const maximumRateOf = (obligation: DeferredTaxObligation): number =>
  obligation.gainKind === "ordinary" ? MAXIMUM_ORDINARY_RATE : MAXIMUM_CAPITAL_GAIN_RATE;

/* Line 15: the interest on every obligation, added, then rounded. */
export function deferredTaxInterest(obligations: readonly DeferredTaxObligation[]): number {
  const underpaymentRate = underpaymentRateOn(DECEMBER_2025) ?? 0;
  const interests = obligations.map((obligation) =>
    interestOnDeferredTax({
      unrecognizedGain: obligation.unrecognizedGain,
      maximumRate: maximumRateOf(obligation),
      yearOfSaleFaceAmount: obligation.yearOfSaleFaceAmount,
      underpaymentRate,
    }),
  );
  return roundDollars(sum(...interests));
}
