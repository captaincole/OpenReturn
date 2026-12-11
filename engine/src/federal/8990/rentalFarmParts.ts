/*
 * A rental, a farm or a farm rental under the limit, as line 22 sees it
 * (ati.ts has the Schedule C business). Its part is the same as a business's:
 * the net profit "computed as though all of the business interest expense is
 * otherwise allowable" (irs-8990-inst-2025::sec::line-6::b01), with the
 * interest added back (line 8) and the depreciation, amortization and
 * depletion (line 11: "the amounts allowable for depreciation, amortization, or
 * depletion", line-11::b01). Its interest is on line 1, and line 30's allowed
 * interest comes back to its own lines: "If ... business interest expense is
 * reported on more than one location on the return (such as ordinary business
 * interest expense and farming interest expense), then the disallowed business
 * interest expense must be allocated to each source in proportion to the total
 * amount of business interest expense from each source" (line-30::b02).
 *
 * A loss is a gap, as for a business: tentative taxable income applies the
 * passive, at-risk and excess business loss limits first (line-6::b01), which
 * line 22 does not model. A profit is not limited by them.
 */

import type { RentalFactValue, ScopedDepreciation } from "../../facts/index.js";
import { farmOwnerOf, type FarmFactValue } from "../../facts/kinds/farm.js";
import type { FarmRentalFactValue } from "../../facts/kinds/farmRental.js";
import { roundDollars, sum } from "../../money.js";
import { grossIncomeFromFarming, isGap, partI, partII } from "../4835/lines.js";
import { expense, netIncomeOrLoss, rentalLine21Gap } from "../schedule-e/rentalLines.js";
import { netFarmProfit } from "../schedule-f/lines.js";
import type { BusinessPart, Figure } from "./ati.js";

const gap = (reason: string): { kind: "gap"; reason: string } => ({ kind: "gap", reason });

const LOSS =
  "a loss meets the passive, at-risk and excess business loss limits that tentative taxable income applies first (irs-8990-inst-2025::sec::line-6::b01); line 22 does not model them.";

const part = (
  kind: BusinessPart["kind"],
  key: string,
  amounts: Pick<BusinessPart, "tentativeProfit" | "mortgageInterest" | "otherInterest"> &
    Partial<Pick<BusinessPart, "depreciationAmortizationDepletion" | "selfEmploymentEarnings">>,
): Figure<BusinessPart> => ({
  kind: "known",
  value: {
    kind,
    key,
    floorPlanInterest: 0,
    businessInterestIncome: 0,
    depreciationAmortizationDepletion: 0,
    selfEmploymentEarnings: 0,
    ...amounts,
  },
});

/* Why a rental under the limit cannot be summed into line 22, or undefined. */
function rentalGap(key: string, value: RentalFactValue): string | undefined {
  if ((value.personalUseDays ?? 0) > 0)
    return `${key}: with personal-use days, lines 12 and 13 take only the rental part of the interest (irs-1040se-inst-2025::sec::line-2::b03), and the engine does not return the allowed interest to that split.`;
  const line21 = rentalLine21Gap(value);
  if (line21) return line21;
  if (value.methodChangeHold?.kind === "gap") return value.methodChangeHold.reason;
  const building = (value.depreciation as ScopedDepreciation | undefined)?.section179dGap;
  if (building) return building;
  if ((value.priorYearUnallowedLoss ?? 0) > 0)
    return `${key}: last year's passive loss that Form 8582 allows against this rental's income is a deduction of the trade or business in tentative taxable income, which line 22 does not model.`;
  return undefined;
}

/* A rental real estate trade or business under the limit: Schedule E line 21, no self-employment tax. */
export function rentalPartOf(key: string, value: RentalFactValue): Figure<BusinessPart> {
  const reason = rentalGap(key, value);
  if (reason) return gap(reason);
  const net = netIncomeOrLoss(value);
  if (net === undefined) return { kind: "waits" };
  if (net < 0) return gap(`${key}: ${LOSS}`);
  return part("rental", key, {
    tentativeProfit: net,
    mortgageInterest: expense(value, "mortgageInterest") ?? 0,
    otherInterest: expense(value, "otherInterest") ?? 0,
    depreciationAmortizationDepletion: expense(value, "depreciationOrDepletion") ?? 0,
  });
}

/*
 * A farm under the limit: Schedule F line 34 and line 14's depreciation. Its
 * profit is self-employment income (Schedule SE line 1a, less the CRP payments
 * of line 1b), so the deduction line 22 takes counts it (ati.ts selfEmploymentPart).
 */
export function farmPartOf(key: string, value: FarmFactValue): Figure<BusinessPart> {
  if (farmOwnerOf(value) !== "taxpayer")
    return gap(
      `${value.activity}: the spouse's farm is on the spouse's Schedule SE; line 22 refigures one Schedule SE, the taxpayer's.`,
    );
  const result = netFarmProfit(value, key);
  if (result.kind !== "amount") return result;
  if (result.amount < 0) return gap(`${value.activity}: ${LOSS}`);
  const crp = roundDollars(value.crpPaymentsWhileReceivingSocialSecurity ?? 0);
  return part("farm", key, {
    tentativeProfit: result.amount,
    mortgageInterest: roundDollars(value.expenses?.mortgageInterest) ?? 0,
    otherInterest: roundDollars(value.expenses?.otherInterest) ?? 0,
    depreciationAmortizationDepletion: roundDollars(value.expenses?.depreciation) ?? 0,
    selfEmploymentEarnings: result.amount - crp,
  });
}

/*
 * A Form 4835 farm rental under the limit: line 7 less line 31 (line 32) and
 * line 12's depreciation. No self-employment tax: the owner did not materially
 * participate (irs-4835-inst-2025::sec::purpose-of-form::b01). Line 10's 25%
 * limit shared with other farming has no split in the text (4835 resolveInfo.ts),
 * so a claim next to other farming is a gap.
 */
export function farmRentalPartOf(
  key: string,
  value: FarmRentalFactValue,
  otherFarming: boolean,
): Figure<BusinessPart> {
  const lines = partI(value);
  if (isGap(lines)) return gap(lines.gap);
  if (lines.waitsOnElection) return { kind: "waits" };
  if ((value.priorYearUnallowedLoss ?? 0) > 0)
    return gap(
      `${key}: last year's unallowed loss of this farm rental goes through Form 8582 (irs-4835-inst-2025::sec::line-32::b01), which the engine does not model for a Form 4835 activity.`,
    );
  const claimsConservation = sum(value.expenses?.conservation, value.conservationCarryover) > 0;
  if (claimsConservation && otherFarming)
    return gap(
      `${key}: line 10's 25% limit is on all gross income from farming, shared with the other farming on this return, which no text splits.`,
    );
  const gross = grossIncomeFromFarming(lines.line7 ?? 0, value.breedingLivestockGains);
  const expenses = partII(value, gross, undefined);
  if (isGap(expenses)) return gap(expenses.gap);
  if (isGap(expenses.line31)) return gap(expenses.line31.gap);
  const net = sum(lines.line7) - sum(expenses.line31);
  if (net < 0) return gap(`${key}: ${LOSS}`);
  return part("farmRental", key, {
    tentativeProfit: net,
    mortgageInterest: expenses.expenses["19a"] ?? 0,
    otherInterest: expenses.expenses["19b"] ?? 0,
    depreciationAmortizationDepletion: expenses.expenses["12"] ?? 0,
  });
}
