/*
 * FTB 3885A line 1 for a rental or royalty property: "A passive activity is any
 * activity involving the conduct of any trade or business in which you did not
 * materially participate", and California does not treat a real estate
 * professional's rental as nonpassive (ca-3885a-inst-2025::sec::line-1::b01).
 *
 * - California's test is FTB 3801's (3801/californiaRentals.ts californiaPassive):
 *   every rental activity is passive; a stay of 7 days or less on average is not
 *   a rental activity (cfr-26-2025::sec::s1.469-1t::e-3-ii-A), so it is a trade
 *   or business, passive only when the owner did not materially participate; a
 *   royalty follows its royaltyActivity answer.
 * - A self-rental's net income "is treated as not from a passive activity"
 *   (cfr-26-2025::sec::s1.469-2::f-6), in California amounts: Schedule E line 21
 *   plus this form's difference, less the California prior year unallowed loss
 *   (facts/kinds/caPassiveCarryover.ts), as FTB 3801 places it. A net income
 *   above a carryover of more than 0 is a gap there (SELF_RENTAL_CARRYOVER_GAP),
 *   and here.
 */

import {
  caPassiveCarryoverOf,
  makeCaPassiveCarryoverKey,
  type RentalFactValue,
} from "../../../facts/index.js";
import { selfRentalState } from "../../../federal/rentals/passive.js";
import { line21Amount, rentalLine21Gap } from "../../../federal/schedule-e/lines.js";
import type { ResolverInputs } from "../../../resolverInputs.js";
import { californiaPassive, SELF_RENTAL_CARRYOVER_GAP } from "../3801/californiaRentals.js";
import { californiaAdjustment, form3885AFigures } from "./lines.js";

/* Line 1 of a rental: the box, why it is a gap, or the answer it waits for. */
export interface RentalLine1 {
  /* Undefined while an answer is missing or the box is a gap. */
  passive: boolean | undefined;
  gap?: string;
  /* The California carryover key the box waits for. */
  waitingKeys: string[];
}

/* Schedule E line 21 plus this form's difference; a string is a gap; undefined while it waits. */
function californiaNet(value: RentalFactValue): number | string | undefined {
  const federal = line21Amount(value);
  if (federal === undefined) return rentalLine21Gap(value);
  if (!value.depreciation) return federal;
  const gap = form3885AFigures(value.depreciation).gap;
  if (gap) return gap;
  const difference = californiaAdjustment(value.depreciation);
  return difference === undefined
    ? undefined
    : federal + difference.addition - difference.subtraction;
}

/* A self-rental's box from its California net income and carryover. */
function selfRentalLine1(
  inputs: ResolverInputs,
  factKey: string,
  value: RentalFactValue,
): RentalLine1 {
  const net = californiaNet(value);
  if (typeof net === "string") return { passive: undefined, gap: net, waitingKeys: [] };
  if (net === undefined) return { passive: undefined, waitingKeys: [] };
  // With no net income the activity stays passive, whatever the carryover.
  if (net <= 0) return { passive: true, waitingKeys: [] };
  const carryover = caPassiveCarryoverOf(inputs.facts, factKey);
  if (carryover === undefined) {
    return { passive: undefined, waitingKeys: [makeCaPassiveCarryoverKey(factKey)] };
  }
  const state = selfRentalState({ ...value, priorYearUnallowedLoss: carryover }, net);
  if (state === "waits") {
    return { passive: undefined, gap: SELF_RENTAL_CARRYOVER_GAP, waitingKeys: [] };
  }
  return { passive: state !== "recharacterized", waitingKeys: [] };
}

export function rentalLine1(
  inputs: ResolverInputs,
  factKey: string,
  value: RentalFactValue,
): RentalLine1 {
  if (value.propertyType === "self_rental") return selfRentalLine1(inputs, factKey, value);
  return { passive: californiaPassive(value), waitingKeys: [] };
}
