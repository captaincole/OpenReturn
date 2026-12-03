/*
 * Schedule E Part I's columns from the facts: the first three rental or royalty
 * properties on this return, each with its passive answer. Schedule E's
 * resolver and the K-1 passive limit (passThrough/receipts.ts) read the same
 * list, so Form 8582's rows are the same in both.
 */

import { RENTAL_KEYS, rentalsOnReturn, type RentalFactValue } from "../../facts/index.js";
import { filingStatusOf, type ResolverInputs } from "../../resolverInputs.js";
import { withDeclinedRentals } from "../3115/declined.js";
import { withDeclinedBuildingGap } from "../7205/declined.js";
import { ITEMIZE_KEY } from "../8829/deductionChoice.js";
import { dwellingUseOf } from "../rentals/dwellingUse.js";
import { booleanFact, isPassiveActivity, spousePropertiesOnReturn } from "../rentals/passive.js";
import type { PropertyColumn, RentalProperty } from "./filingInfo.js";
import type { WithDeductionChoice } from "./personalUse.js";

export const PROPERTY_COLUMNS: PropertyColumn[] = ["a", "b", "c"];

export interface RentalColumns {
  /* Columns A to C, in fact order; undefined with no property. */
  properties?: RentalProperty[];
  /* More properties than the three columns. */
  overflow: boolean;
  /* Every property fact on this return, the ones past the columns included. */
  keys: string[];
}

/*
 * A home's limit (personalUse.ts) reads the return's deduction choice: the
 * column's value carries it, as it carries Form 7205's decision.
 */
function withDeductionChoice<T extends { value: RentalFactValue }>(
  properties: T[],
  inputs: ResolverInputs,
): T[] {
  const choice = inputs.decisionByKey.get(ITEMIZE_KEY);
  if (choice !== "itemized" && choice !== "standard") return properties;
  return properties.map((property) => {
    if (dwellingUseOf(property.value) !== "home") return property;
    const value: WithDeductionChoice = { ...property.value, deductionChoice: choice };
    return { ...property, value };
  });
}

export function rentalColumnsOf(inputs: ResolverInputs): RentalColumns {
  const joint = spousePropertiesOnReturn(filingStatusOf(inputs));
  // MANUAL EDIT: a Form 7205 deduction, or a Form 3115 adjustment, the decision keeps off the return is a gap (7205/declined.ts, 3115/declined.ts).
  const properties = withDeductionChoice(
    withDeclinedRentals(
      withDeclinedBuildingGap(rentalsOnReturn(inputs.facts, joint).properties, inputs, joint),
      inputs,
    ),
    inputs,
  );
  const professional = booleanFact(inputs.factByKey.get(RENTAL_KEYS.realEstateProfessional));
  return {
    properties:
      properties.length > 0
        ? properties.slice(0, PROPERTY_COLUMNS.length).map((property, index) => ({
            factKey: property.key,
            column: PROPERTY_COLUMNS[index],
            value: property.value,
            passive: isPassiveActivity(property.value, professional),
          }))
        : undefined,
    overflow: properties.length > PROPERTY_COLUMNS.length,
    keys: properties.map((property) => property.key),
  };
}
