/*
 * The limit on business interest (section 163(j), Form 8990) for a farm:
 * "see the Instructions for Form 8990 to identify whether you are required to
 * limit your business interest expense or whether you can elect not to limit
 * your business interest expense. If you are required to limit your business
 * interest expense, include only the amount you are allowed to deduct"
 * (irs-1040sf-inst-2025::sec::lines-21a-and-21b::b01). The exceptions: a small
 * business taxpayer (irs-8990-inst-2025::sec::who-must-file::b02, ::b06, ::b07)
 * and an electing farming business (::special-rules::b01), which the Form 8990
 * answers state (businessInterestLimit.ts).
 *
 * Form 8990 figures no farm's part of adjusted taxable income or of the
 * disallowed interest (federal/8990/QUESTIONS.md, Proposal 3). So a farm under
 * the limit holds its lines 21a, 21b, 33 and 34 with a gap, never the whole
 * interest, and one that may be under it waits on the answers. The facts layer
 * marks the farm (farmsOnReturn), as rentals/interestLimit.ts marks a rental.
 */

import type { BusinessInterestHold } from "../../facts/kinds/business.js";
import { statedBusinessesOnReturn } from "../../facts/kinds/business.js";
import {
  BUSINESS_INTEREST_LIMIT_KEY,
  readBusinessInterestLimitFact,
} from "../../facts/kinds/businessInterestLimit.js";
import type { FarmFactValue } from "../../facts/kinds/farm.js";
import { statedRentalsOnReturn } from "../../facts/kinds/rental.js";
import { roundDollars, sum } from "../../money.js";
import { GROSS_RECEIPTS_TEST_2025, isSmallBusinessTaxpayer } from "../8990/lines.js";

type FactRow = { key: string; value: unknown; category: string };
type Farm = { key: string; value: FarmFactValue };

export const FARM_INTEREST_LIMIT_GAP =
  "This farm is under the business interest limit: Form 8990 figures the limit before lines 21a and 21b (irs-1040sf-inst-2025::sec::lines-21a-and-21b::b01), and the engine does not figure a farm's part of adjusted taxable income or of the disallowed interest.";

/* Lines 21a and 21b as the farm fact states them. */
export const farmInterestOf = (value: FarmFactValue) =>
  sum(roundDollars(value.expenses?.mortgageInterest), roundDollars(value.expenses?.otherInterest));

/* Gross receipts of a farm for the section 448(c) $31 million test (without reduction for basis/COGS). */
export function farmGrossReceipts(farm: FarmFactValue): number {
  return sum(
    farm.purchasedItemSales,
    farm.productSales,
    farm.cooperativeDistributions,
    farm.agriculturalProgramPayments,
    farm.cccLoansReported,
    farm.cccLoansForfeited,
    farm.cropInsurance,
    farm.cropInsuranceFrom2024,
    farm.customHireIncome,
    Math.max(0, farm.otherIncome ?? 0),
  );
}

/*
 * The gross receipts test takes "all trades or businesses of the taxpayer"
 * (section 448(c)): Schedule C receipts, rental business rents, and farm
 * receipts. Above $31 million this year, the 3-year average may be too.
 */
function receiptsMayFailTest(facts: ReadonlyArray<FactRow>, joint: boolean, farms: Farm[]) {
  const businesses = statedBusinessesOnReturn(facts, joint).businesses;
  const rentals = statedRentalsOnReturn(facts, joint).properties.filter(
    ({ value }) => value.propertyType !== "royalties" && value.tradeOrBusiness !== false,
  );
  const receipts = sum(
    ...businesses.map(({ value }) => value.grossReceipts),
    ...rentals.map(({ value }) => value.rentsReceived),
    ...farms.map(({ value }) => farmGrossReceipts(value)),
  );
  return receipts > GROSS_RECEIPTS_TEST_2025;
}

/* The return's hold for a farm with interest; undefined when the limit cannot apply. */
function returnHold(
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
  farms: Farm[],
): BusinessInterestHold | undefined {
  const { value: answers, malformed } = readBusinessInterestLimitFact(facts);
  if (malformed) return { kind: "waits", answer: true };
  const small = isSmallBusinessTaxpayer(answers?.taxShelter, answers?.averageAnnualGrossReceipts);
  if (small === true) return undefined;
  if (small === undefined) {
    const stated = facts.some((fact) => fact.key === BUSINESS_INTEREST_LIMIT_KEY);
    return stated || receiptsMayFailTest(facts, joint, farms)
      ? { kind: "waits", answer: true }
      : undefined;
  }
  if (answers?.rentalsAndFarmsOutsideLimit === true) return undefined;
  if (answers?.rentalsAndFarmsOutsideLimit === undefined) return { kind: "waits", answer: true };
  return { kind: "gap", reason: FARM_INTEREST_LIMIT_GAP };
}

/* The farms, each farm with interest marked with the limit's hold when it has one. */
export function withFarmInterestLimit<T extends Farm>(
  farms: T[],
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
): T[] {
  const reached = farms.filter(({ value }) => farmInterestOf(value) > 0);
  if (reached.length === 0) return farms;
  const hold = returnHold(facts, joint, farms);
  if (hold === undefined) return farms;
  return farms.map((farm) =>
    reached.includes(farm) ? { ...farm, value: { ...farm.value, interestLimitHold: hold } } : farm,
  );
}
