/*
 * The deduction of one noncash gift before the income limits: Form 8283
 * Section A column (h), Section B line 3 column (i) and line 4b(1), and each
 * gift's part of Schedule A line 12. Pure functions.
 */

import type { NoncashGiftFactValue } from "../../facts/index.js";
import { atLeast } from "../../money.js";
import {
  isTangiblePersonalProperty,
  NO_TERMS,
  reducedAmount,
  type GiftTerms,
} from "./reductions.js";

/* The form's note: a deduction of $500 or less need not complete columns (e), (f) and (g). */
export const SMALL_GIFT_LIMIT = 500;
/* irs-pub-526-2025::sec::cars-boats-and-airplanes::b05: a vehicle sold for $500 or less deducts up to $500. */
const VEHICLE_SMALL_SALE = 500;

export { heldMoreThanOneYear, isVarious, parseUsDate, type DayDate } from "./dates.js";
export { isTangiblePersonalProperty, NO_TERMS, type GiftTerms } from "./reductions.js";

/* The part of the property given: its FMV and the basis that goes with it. */
interface ContributedPart {
  value: number;
  basis: number | undefined;
}

/*
 * irs-pub-526-2025::sec::fractional-interest-in-tangible-personal::b01: "If
 * you make an additional contribution later, the FMV of that contribution
 * will be determined by using the smaller of: The FMV of the property at the
 * time of the initial contribution, or The FMV of the property at the time of
 * the additional contribution." A partial interest in tangible personal
 * property with a deduction claimed before for the same property (line 4b(2)
 * above 0) is such an additional gift: it takes the smaller value, and waits
 * for `valueAtInitialContribution`. Every other gift takes its stated FMV.
 */
export function contributionValue(gift: NoncashGiftFactValue): number | undefined {
  const interest = gift.partialInterest;
  const additional =
    interest !== undefined && interest.priorYearsDeduction > 0 && isTangiblePersonalProperty(gift);
  if (!additional) return gift.fairMarketValue;
  if (interest.valueAtInitialContribution === undefined) return undefined;
  return Math.min(gift.fairMarketValue, interest.valueAtInitialContribution);
}

/*
 * irs-pub-526-2025::sec::bargain-sales::b01: "Step 1. Subtract the amount you
 * received for the property from the property's FMV at the time of sale. This
 * gives you the FMV of the contributed part. Step 2. Find the adjusted basis of
 * the contributed part. It equals: Adjusted basis of entire property × (FMV of
 * contributed part ÷ FMV of entire property)". A partial interest's reduction
 * uses the basis of the interest given (facts/kinds/noncashGifts.ts). The FMV
 * is the contribution's value (contributionValue); undefined while it waits.
 */
export function contributedPart(gift: NoncashGiftFactValue): ContributedPart | undefined {
  const basis = gift.partialInterest
    ? gift.partialInterest.contributedInterestBasis
    : gift.costBasis;
  const fairMarketValue = contributionValue(gift);
  if (fairMarketValue === undefined) return undefined;
  const received = gift.bargainSaleAmountReceived ?? 0;
  if (received <= 0) return { value: fairMarketValue, basis };
  const value = atLeast(0, fairMarketValue - received);
  const share = fairMarketValue > 0 ? value / fairMarketValue : 0;
  return { value, basis: basis === undefined ? undefined : basis * share };
}

/*
 * A qualified vehicle with a claimed value over $500 has no deduction unless
 * the donee's acknowledgment (Form 1098-C) goes with the return
 * (usc-26-2025::sec::s170::f-12-A; irs-8283-inst-2025::sec::qualified-vehicle-donations::b02;
 * Pub. 526 cars-boats-and-airplanes::b02: "If you don't attach Form 1098-C
 * (or other statement), you can't deduct your contribution"): it waits for
 * the form. With it, the gift deducts the smaller of its FMV and the gross
 * proceeds of the donee's sale, unless an exception on Form 1098-C allows the
 * FMV (qualified-vehicle-donations::b03); a sale of $500 or less still deducts
 * up to $500 (Pub. 526 cars-boats-and-airplanes::b05).
 */
function vehicleLimit(gift: NoncashGiftFactValue, value: number): number | undefined {
  if (gift.propertyType !== "vehicle" || gift.fairMarketValue <= VEHICLE_SMALL_SALE) return value;
  const vehicle = gift.vehicle;
  if (vehicle === undefined || !vehicle.acknowledgmentAttached) return undefined;
  if (vehicle.fmvException) return value;
  if (vehicle.grossProceeds === undefined) return undefined;
  return Math.min(value, Math.max(vehicle.grossProceeds, VEHICLE_SMALL_SALE));
}

/*
 * Clothing or a household item below good used condition has no deduction
 * (usc-26-2025::sec::s170::f-16-A), unless "a deduction of more than $500 is
 * claimed" for it and a qualified appraisal goes with Form 8283 Section B
 * (::f-16-C; irs-1040sa-inst-2025::sec::line-12::b03; Pub. 526
 * clothing-and-household-items::b01). The $500 test reads the deduction after
 * every reduction (basis, state tax credit), not the FMV.
 */
const belowGoodUsedCondition = (gift: NoncashGiftFactValue): boolean =>
  gift.propertyType === "clothing_household" && gift.goodUsedCondition === false;

/*
 * Column (h) before the state or local tax credit reduction: the FMV of the
 * part given, or the reduced amount (line-1::b04; reductions.ts).
 */
function deductionBeforeStateTaxCredit(
  gift: NoncashGiftFactValue,
  terms: GiftTerms,
): number | undefined {
  const part = contributedPart(gift);
  if (part === undefined) return undefined;
  const reduced = reducedAmount(gift, part, terms);
  if (reduced === undefined) return undefined;
  return vehicleLimit(gift, reduced);
}

/*
 * irs-pub-526-2025::sec::deductible-as::b04: "If you make a payment or
 * transfer property to or for the use of a qualified organization and receive
 * or expect to receive a state or local tax credit in return, then the amount
 * treated as a charitable contribution deduction is reduced by the amount of
 * the state or local tax credit you receive or expect to receive", and ::b05:
 * "If the state or local tax credit you receive or expect to receive doesn't
 * exceed 15% of your payment amount or 15% of the FMV of the transferred
 * property, then your charitable contribution deduction isn't reduced."
 */
export const STATE_TAX_CREDIT_SAFE_HARBOR_RATE = 0.15;

/* The deduction less a state or local tax credit above 15% of the FMV, not below 0. */
export function reducedByStateTaxCredit(
  deduction: number,
  fairMarketValue: number,
  stateTaxCredit: number | undefined,
): number {
  if (stateTaxCredit === undefined || stateTaxCredit <= 0) return deduction;
  if (stateTaxCredit <= fairMarketValue * STATE_TAX_CREDIT_SAFE_HARBOR_RATE) return deduction;
  return atLeast(0, deduction - stateTaxCredit);
}

/* The gift's deduction before rounding; undefined while an input it needs is missing. */
export function giftDeduction(
  gift: NoncashGiftFactValue,
  terms: GiftTerms = NO_TERMS,
): number | undefined {
  const before = deductionBeforeStateTaxCredit(gift, terms);
  if (before === undefined) return undefined;
  const deduction = reducedByStateTaxCredit(before, gift.fairMarketValue, gift.stateTaxCredit);
  return belowGoodUsedCondition(gift) && deduction <= SMALL_GIFT_LIMIT ? 0 : deduction;
}

/* The amount for the tests: the deduction, or while it waits its FMV (the most it can be). */
export const testedAmount = (gift: NoncashGiftFactValue, terms: GiftTerms = NO_TERMS): number =>
  giftDeduction(gift, terms) ?? gift.fairMarketValue;
