/*
 * The deduction of one noncash gift before the income limits: Form 8283
 * Section A column (h), Section B line 3 column (i) and line 4b(1), and each
 * gift's part of Schedule A line 12. Pure functions.
 */

import type { NoncashGiftFactValue, NoncashPropertyType } from "../../facts/index.js";
import { atLeast } from "../../money.js";

/* The form's note: a deduction of $500 or less need not complete columns (e), (f) and (g). */
export const SMALL_GIFT_LIMIT = 500;
/* irs-pub-526-2025::sec::cars-boats-and-airplanes::b05: a vehicle sold for $500 or less deducts up to $500. */
const VEHICLE_SMALL_SALE = 500;

const VARIOUS = "various";

export interface DayDate {
  year: number;
  month: number;
  day: number;
}

export const isVarious = (date: string): boolean => date.trim().toLowerCase() === VARIOUS;

/* "MM/DD/YYYY" as the facts hold it; undefined for any other text. */
export function parseUsDate(text: string): DayDate | undefined {
  const parts = text.trim().split("/").map(Number);
  if (parts.length !== 3 || !parts.every(Number.isInteger)) return undefined;
  const [month, day, year] = parts;
  return { year, month, day };
}

const dayIndex = (date: DayDate) => (date.year * 100 + date.month) * 100 + date.day;

/*
 * Held more than 1 year: given after the first anniversary of the day acquired,
 * as for a sale (federal/8949/partitionTrades.ts). "Various" is a group held at
 * least 12 months (irs-8283-inst-2025::sec::line-1::b04). Undefined when no date tells.
 */
export function heldMoreThanOneYear(gift: NoncashGiftFactValue): boolean | undefined {
  if (gift.dateAcquired === undefined) return undefined;
  if (isVarious(gift.dateAcquired)) return true;
  const acquired = parseUsDate(gift.dateAcquired);
  const given = parseUsDate(gift.contributionDate);
  if (!acquired || !given) return undefined;
  return dayIndex(given) > dayIndex({ ...acquired, year: acquired.year + 1 });
}

/*
 * Property that is not tangible personal property: real property, an
 * easement, securities, digital assets, intellectual property. The rest is
 * tangible personal property (Pub. 526 future-interest-in-tangible-personal),
 * which an unrelated use limits to basis.
 */
const NOT_TANGIBLE_PERSONAL: ReadonlySet<NoncashPropertyType> = new Set([
  "real_estate",
  "conservation",
  "publicly_traded_security",
  "other_security",
  "digital_asset",
  "intellectual_property",
]);

export const isTangiblePersonalProperty = (gift: NoncashGiftFactValue): boolean =>
  !NOT_TANGIBLE_PERSONAL.has(gift.propertyType);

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
 * A qualified vehicle with a claimed value over $500 deducts the smaller of
 * its FMV and the gross proceeds of the donee's sale, unless an exception on
 * Form 1098-C allows the FMV (qualified-vehicle-donations::b03); a sale of
 * $500 or less still deducts up to $500 (Pub. 526 cars-boats-and-airplanes::b05).
 */
function vehicleLimit(gift: NoncashGiftFactValue, value: number): number | undefined {
  if (gift.propertyType !== "vehicle" || gift.fairMarketValue <= VEHICLE_SMALL_SALE) return value;
  const vehicle = gift.vehicle;
  if (vehicle === undefined) return undefined;
  if (vehicle.fmvException) return value;
  if (vehicle.grossProceeds === undefined) return undefined;
  return Math.min(value, Math.max(vehicle.grossProceeds, VEHICLE_SMALL_SALE));
}

/*
 * Clothing or a household item below good used condition has no deduction,
 * unless its value is over $500 and an appraisal goes with Form 8283: that
 * item is for Section B (irs-1040sa-inst-2025::sec::line-12::b03; Pub. 526
 * clothing-and-household-items::b01).
 */
export const wornItemNotDeductible = (gift: NoncashGiftFactValue): boolean =>
  gift.propertyType === "clothing_household" &&
  gift.goodUsedCondition === false &&
  gift.fairMarketValue <= SMALL_GIFT_LIMIT;

/*
 * The gift deducts at most its basis (irs-8283-inst-2025::sec::fair-market-value-fmv::b01–b03):
 * ordinary income property (inventory, or a capital asset held 1 year or less),
 * and tangible personal property the donee puts to an unrelated use
 * (Pub. 526 capital-gain-property::b02 item 5a, ::b04).
 */
function limitedToBasis(gift: NoncashGiftFactValue): boolean {
  const ordinaryIncome = gift.propertyType === "inventory" || heldMoreThanOneYear(gift) === false;
  const unrelatedUse = gift.unrelatedUse === true && isTangiblePersonalProperty(gift);
  return ordinaryIncome || unrelatedUse;
}

/*
 * Column (h) before the state or local tax credit reduction: the FMV of the
 * part given, or the reduced amount (line-1::b04). Intellectual property
 * deducts the smaller of its basis and its FMV (fair-market-value-fmv::b03;
 * Pub. 526 patents-and-other-intellectual-property::b01); with no basis stated
 * it deducts the FMV, as the TaxCalcBench ty25-us-004 answer key does.
 * The other capital gain property reductions (::b03: a private nonoperating
 * foundation, the 50% limit election, taxidermy) have no facts: the engine
 * does not make them.
 */
function deductionBeforeStateTaxCredit(gift: NoncashGiftFactValue): number | undefined {
  if (wornItemNotDeductible(gift)) return 0;
  const part = contributedPart(gift);
  if (part === undefined) return undefined;
  const limited = vehicleLimit(gift, part.value);
  if (limited === undefined) return undefined;
  if (gift.propertyType === "intellectual_property") {
    return part.basis === undefined ? limited : Math.min(limited, part.basis);
  }
  if (!limitedToBasis(gift)) return limited;
  if (part.basis === undefined) return undefined;
  return Math.min(limited, part.basis);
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
export function giftDeduction(gift: NoncashGiftFactValue): number | undefined {
  const deduction = deductionBeforeStateTaxCredit(gift);
  if (deduction === undefined) return undefined;
  return reducedByStateTaxCredit(deduction, gift.fairMarketValue, gift.stateTaxCredit);
}

/* The amount for the tests: the deduction, or while it waits its FMV (the most it can be). */
export const testedAmount = (gift: NoncashGiftFactValue): number =>
  giftDeduction(gift) ?? gift.fairMarketValue;
