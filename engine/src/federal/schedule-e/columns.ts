/*
 * Schedule E Part I's columns from the facts: every rental or royalty property
 * on this return, grouped three per copy (columns A–C on copy 0, 1, …), each
 * with its passive answer. Schedule E's resolver and the K-1 passive limit
 * (passThrough/receipts.ts) read the same list, so Form 8582's rows are the
 * same in both.
 */

import { RENTAL_KEYS, rentalsOnReturn, type RentalFactValue } from "../../facts/index.js";
import { filingStatusOf, type ResolverInputs } from "../../resolverInputs.js";
import { withDeclinedRentals } from "../3115/declined.js";
import { withDeclinedBuildingGap } from "../7205/declined.js";
import { ITEMIZE_KEY } from "../8829/deductionChoice.js";
import { withDeclinedRefuelingGap } from "../8911/declined.js";
import { dwellingUseOf } from "../rentals/dwellingUse.js";
import { booleanFact, isPassiveActivity, spousePropertiesOnReturn } from "../rentals/passive.js";
import type { PropertyColumn, RentalProperty, ScheduleEFilingInfo } from "./filingInfo.js";
import type { WithDeductionChoice } from "./personalUse.js";

export const PROPERTY_COLUMNS: PropertyColumn[] = ["a", "b", "c"];

export interface RentalColumns {
  /* Every rental or royalty property across all copies, in fact order; undefined with no property. */
  properties?: RentalProperty[];
  /* Always false now that >3 properties spill onto additional Part I copies. */
  overflow: boolean;
  /* Every property fact key on this return. */
  keys: string[];
}

/* True on copy 0 (the primary copy holding lines A, B, 23a–26 and Parts II–V). */
export function isPrimaryScheduleECopy(
  info: Pick<ScheduleEFilingInfo, "scheduleECopyIndex">,
): boolean {
  return (info.scheduleECopyIndex ?? 0) === 0;
}

/* The up to three properties printed on the current Schedule E copy. */
export function propertiesOnCopy(
  info: Pick<ScheduleEFilingInfo, "rentalProperties" | "scheduleECopyIndex">,
): RentalProperty[] {
  const copy = info.scheduleECopyIndex ?? 0;
  return (info.rentalProperties ?? []).filter((property) => (property.copyIndex ?? 0) === copy);
}

/* The property in column A, B or C of the current Schedule E copy. */
export function propertyInCopy(
  info: Pick<ScheduleEFilingInfo, "rentalProperties" | "scheduleECopyIndex">,
  column: PropertyColumn,
): RentalProperty | undefined {
  return propertiesOnCopy(info).find((property) => property.column === column);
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

export function copyCountForProperties(propertyCount: number): number {
  const perCopy = PROPERTY_COLUMNS.length;
  const remainder = propertyCount % perCopy;
  return Math.max(1, (propertyCount - remainder) / perCopy + (remainder > 0 ? 1 : 0));
}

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
  const perCopy = PROPERTY_COLUMNS.length;
  return {
    properties:
      properties.length > 0
        ? properties.map((property, index) => {
            const slot = index % perCopy;
            return {
              factKey: property.key,
              column: PROPERTY_COLUMNS[slot],
              copyIndex: (index - slot) / perCopy,
              value: property.value,
              passive: isPassiveActivity(property.value, professional),
            };
          })
        : undefined,
    overflow: false,
    keys: properties.map((property) => property.key),
  };
}
