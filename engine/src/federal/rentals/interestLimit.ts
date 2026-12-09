/*
 * The limit on business interest (section 163(j), Form 8990) for a rental:
 * "Interest you paid as part of your rental real estate activity is not subject
 * to the limitation on business interest unless your rental real estate activity
 * is a trade or business. If your rental real estate activity is a trade or
 * business, you must file Form 8990 to deduct any interest expenses of that
 * rental real estate activity unless you meet one of the filing exceptions"
 * (irs-1040se-inst-2025::sec::lines-12-and-13::b02). The exceptions: a small
 * business taxpayer (irs-8990-inst-2025::sec::who-must-file::b02, ::b06, ::b07)
 * and an electing real property trade or business (::special-rules::b01), which
 * the Form 8990 answers state (businessInterestLimit.ts).
 *
 * Form 8990 figures no rental's part of adjusted taxable income or of the
 * disallowed interest (federal/8990/QUESTIONS.md, Proposal 3). So a rental under
 * the limit holds its lines 12 and 13 with a gap, never the whole interest, and
 * one that may be under it waits on the answers. The facts layer marks the
 * rental (rentalsOnReturn), as Form 8990 marks a Schedule C business.
 */

import type { BusinessInterestHold } from "../../facts/kinds/business.js";
import { statedBusinessesOnReturn } from "../../facts/kinds/business.js";
import {
  BUSINESS_INTEREST_LIMIT_KEY,
  readBusinessInterestLimitFact,
} from "../../facts/kinds/businessInterestLimit.js";
import { getFarmRentalFacts, type FarmRentalFactValue } from "../../facts/kinds/farmRental.js";
import { statedRentalsOnReturn, type RentalFactValue } from "../../facts/kinds/rental.js";
import { roundDollars, sum } from "../../money.js";
import { GROSS_RECEIPTS_TEST_2025, isSmallBusinessTaxpayer } from "../8990/lines.js";

type FactRow = { key: string; value: unknown; category: string };
type Rental = { key: string; value: RentalFactValue };

export const RENTAL_INTEREST_LIMIT_GAP =
  "This rental real estate trade or business is under the business interest limit: Form 8990 figures the limit before lines 12 and 13 (irs-1040se-inst-2025::sec::lines-12-and-13::b02), and the engine does not figure a rental's part of adjusted taxable income or of the disallowed interest.";

/* Lines 12 and 13 as the fact states them. */
export const rentalInterestOf = (value: RentalFactValue) =>
  sum(roundDollars(value.expenses?.mortgageInterest), roundDollars(value.expenses?.otherInterest));

/* Real estate whose interest may be business interest: not stated to be outside a trade or business. */
export const mayBeBusiness = (value: RentalFactValue) =>
  value.propertyType !== "royalties" && value.tradeOrBusiness !== false;

/*
 * The gross receipts test takes "all trades or businesses of the taxpayer"
 * (section 448(c)): the Schedule C receipts and a rental business's rents. Above
 * $31 million this year, the 3-year average may be too.
 */
function receiptsMayFailTest(facts: ReadonlyArray<FactRow>, joint: boolean, rentals: Rental[]) {
  const businesses = statedBusinessesOnReturn(facts, joint).businesses;
  const receipts = sum(
    ...businesses.map(({ value }) => value.grossReceipts),
    ...rentals.filter(({ value }) => mayBeBusiness(value)).map(({ value }) => value.rentsReceived),
  );
  return receipts > GROSS_RECEIPTS_TEST_2025;
}

/* The return's hold for a rental business with interest; undefined when the limit cannot apply. */
function returnHold(
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
  rentals: Rental[],
): BusinessInterestHold | undefined {
  const { value: answers, malformed } = readBusinessInterestLimitFact(facts);
  if (malformed) return { kind: "waits", answer: true };
  const small = isSmallBusinessTaxpayer(answers?.taxShelter, answers?.averageAnnualGrossReceipts);
  if (small === true) return undefined;
  if (small === undefined) {
    const stated = facts.some((fact) => fact.key === BUSINESS_INTEREST_LIMIT_KEY);
    return stated || receiptsMayFailTest(facts, joint, rentals)
      ? { kind: "waits", answer: true }
      : undefined;
  }
  if (answers?.rentalsAndFarmsOutsideLimit === true) return undefined;
  if (answers?.rentalsAndFarmsOutsideLimit === undefined) return { kind: "waits", answer: true };
  return { kind: "gap", reason: RENTAL_INTEREST_LIMIT_GAP };
}

/* The rentals, each business with interest marked with the limit's hold when it has one. */
export function withRentalInterestLimit<T extends Rental>(
  rentals: T[],
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
): T[] {
  const reached = rentals.filter(
    ({ value }) => mayBeBusiness(value) && rentalInterestOf(value) > 0,
  );
  if (reached.length === 0) return rentals;
  const hold = returnHold(facts, joint, rentals);
  if (hold === undefined) return rentals;
  return rentals.map((rental) =>
    reached.includes(rental)
      ? { ...rental, value: { ...rental.value, interestLimitHold: hold } }
      : rental,
  );
}

/* Form 4835 lines 19a and 19b as the fact states them. */
export const farmRentalInterestOf = (farm: FarmRentalFactValue) =>
  sum(roundDollars(farm.expenses?.mortgageInterest), roundDollars(farm.expenses?.otherInterest));

/* The Form 4835 farm rentals of this return (a spouse's only on a joint return). */
export const farmRentalsOnReturn = (facts: ReadonlyArray<FactRow>, joint: boolean) =>
  getFarmRentalFacts(facts).filter((farm) => joint || farm.value.owner !== "spouse");

export const FARM_RENTAL_INTEREST_LIMIT_GAP =
  'This farm rental is under the business interest limit: "Your interest expense could be limited. See the Instructions for Form 8990" (irs-4835-inst-2025::sec::lines-19a-and-19b::b01), and the engine does not figure a farm rental\'s part of adjusted taxable income or of the disallowed interest.';

/*
 * A Form 4835 farm rental with interest on line 19a or 19b: the same hold as a
 * rental business's lines 12 and 13 (the Form 8990 answers decide whether the
 * limit applies, rentalsAndFarmsOutsideLimit among them). Undefined when the
 * limit cannot apply or the farm has no interest.
 */
export function farmRentalInterestHold(
  farm: FarmRentalFactValue,
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
): BusinessInterestHold | undefined {
  if (farmRentalInterestOf(farm) <= 0) return undefined;
  const hold = returnHold(facts, joint, statedRentalsOnReturn(facts, joint).properties);
  return hold?.kind === "gap" ? { kind: "gap", reason: FARM_RENTAL_INTEREST_LIMIT_GAP } : hold;
}
