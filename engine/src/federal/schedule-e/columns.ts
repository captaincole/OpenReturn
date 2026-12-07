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
import { withDeclinedRefuelingGap } from "../8911/declined.js";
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

/*
 * Line 2's QJV box: true when the election holds, false when it cannot, and
 * undefined while a test of it is unstated. A qualified joint venture is "any
 * joint venture involving the conduct of a trade or business" whose only members
 * are the spouses, who both "materially participate (within the meaning of
 * section 469(h) without regard to paragraph (5) thereof)", on a joint return
 * (usc-26-2025::sec::s761::f; irs-1040se-inst-2025::sec::qualified-joint-venture-qjv::b01:
 * "Mere joint ownership of property that is not a trade or business does not
 * qualify"). The box goes "for each property that is part of the QJV" (::b02):
 * each spouse's separate property, or a jointly owned property in one column.
 */
export function qualifiedJointVentureBox(
  property: RentalFactValue,
  filingStatus: string | undefined,
): boolean | undefined {
  if (property.qualifiedJointVenture !== true || filingStatus !== "married_filing_jointly")
    return false;
  const tests = [property.tradeOrBusiness, property.bothSpousesMateriallyParticipated];
  if (tests.includes(false)) return false;
  return tests.includes(undefined) ? undefined : true;
}

/* A QJV property whose election waits on a test: ask for the property again. */
export const qualifiedJointVentureOpen = (property: RentalFactValue, status: string | undefined) =>
  property.propertyType !== "royalties" && qualifiedJointVentureBox(property, status) === undefined;

export function rentalColumnsOf(inputs: ResolverInputs): RentalColumns {
  const joint = spousePropertiesOnReturn(filingStatusOf(inputs));
  // MANUAL EDIT: a Form 7205 deduction, Form 3115 adjustment, or Form 8911 basis cut the decision keeps off the return is a gap (7205/declined.ts, 3115/declined.ts, 8911/declined.ts).
  const properties = withDeductionChoice(
    withDeclinedRefuelingGap(
      withDeclinedRentals(
        withDeclinedBuildingGap(rentalsOnReturn(inputs.facts, joint).properties, inputs, joint),
        inputs,
      ),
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
