/*
 * The passive activity tests for a rental or royalty property, shared by
 * Schedule E, Form 8582, Form 8995-A and Form 8960. Facts come first; the forms
 * read these tests, so the dependencies run one way: facts → Schedule E → Form 8582.
 */

import type { RentalFactValue } from "../../facts/index.js";
import { dwellingUseOf } from "./dwellingUse.js";

/* irs-8582-inst-2025::sec::rental-activities::b01, exception 1a: an average customer use of 7 days or less. */
const SHORT_STAY_DAYS = 7;
/* Exception 1b: 30 days or less with significant personal services. */
const SERVICED_STAY_DAYS = 30;

/* A yes/no answer, or undefined while it is unstated. */
export const booleanFact = (value: unknown) => (typeof value === "boolean" ? value : undefined);

/*
 * A spouse's or a jointly owned property is on this return only when filing
 * jointly; an unknown filing status counts it until the status is known.
 */
export const spousePropertiesOnReturn = (status: string | undefined) =>
  status === undefined || status === "married_filing_jointly";

/*
 * Real estate only. "If you meet any of the five exceptions below, the rental
 * of the property isn't treated as a rental activity"
 * (irs-8582-inst-2025::sec::rental-activities::b01): an average period of
 * customer use of 7 days or less (1a), or of 30 days or less with significant
 * personal services (1b), or one of exceptions 2 to 5 (the stated
 * rentalActivityException; absent, none applies). Undefined while a
 * short-term rental's average is unstated, or while an average of 8 to 30 days
 * has no answer on the services.
 */
export function isRentalActivity(value: RentalFactValue): boolean | undefined {
  if (value.rentalActivityException !== undefined) return false;
  const days = value.averageCustomerUseDays;
  if (days === undefined) return value.propertyType === "vacation_short_term" ? undefined : true;
  if (days <= SHORT_STAY_DAYS) return false;
  if (days > SERVICED_STAY_DAYS) return true;
  const services = value.significantPersonalServices;
  return services === undefined ? undefined : !services;
}

/*
 * Whether a property is a passive activity, or undefined while an answer is missing.
 * A rental is passive unless the owner is a real estate professional who materially
 * participated in it (irs-8582-inst-2025::sec::activities-that-are-not-passive::b01, items 1–2);
 * a royalty is passive only when it comes from a trade or business the owner did
 * not materially participate in (royaltyActivity). A stay of 7 days or less is not a
 * rental activity (irs-8582-inst-2025::sec::rental-activities::b01): as a trade or
 * business it is passive unless the owner materially participated
 * (irs-8582-inst-2025::sec::reporting-income-and-losses-from-the::b01). The rental of
 * a dwelling unit used as a home, where section 280A(c)(5) applies, is not passive
 * (irs-8582-inst-2025::sec::activities-that-are-not-passive::b04, item 4): Pub. 527's
 * limit replaces the passive rules (irs-pub-527-2025::sec::exception-for-personal-use-of-dwelling-unit::b01).
 */
export function isPassiveActivity(
  property: RentalFactValue,
  realEstateProfessional: boolean | undefined,
): boolean | undefined {
  if (property.propertyType === "royalties") {
    return property.royaltyActivity === undefined
      ? undefined
      : property.royaltyActivity === "passive";
  }
  if (dwellingUseOf(property) === "home") return false;
  const rental = isRentalActivity(property);
  if (rental === undefined) return undefined;
  if (rental && realEstateProfessional === undefined) return undefined;
  if (rental && !realEstateProfessional) return true;
  return property.materiallyParticipated === undefined
    ? undefined
    : !property.materiallyParticipated;
}

/*
 * The real estate professional answer decides only a rental activity: not a
 * royalty, and not a stay of 7 days or less.
 */
export function needsProfessionalAnswer(values: RentalFactValue[]): boolean {
  return values.some(
    (value) => value.propertyType !== "royalties" && isRentalActivity(value) !== false,
  );
}

/*
 * How the self-rental rule treats a property:
 * - not_self_rental: not Schedule E code 7.
 * - passive: a net loss, placed as any passive rental.
 * - recharacterized: net income, nonpassive and off Form 8582.
 * - waits: net income over a prior-year loss, which is then allowed outside Form 8582;
 *   no line models that.
 */
export type SelfRentalState = "not_self_rental" | "passive" | "recharacterized" | "waits";

/*
 * A self-rental (Schedule E code 7, irs-1040se-inst-2025::sec::line-1b::b01): its
 * net rental income is nonpassive (irs-pub-925-2025::sec::rental-of-property-to::b01).
 * Net income is line 21 over the prior-year unallowed loss: the activity's income and
 * losses combine (irs-pub-925-2025::sec::disclosure-requirement::b05), as Worksheet A
 * defines it (irs-pub-925-2025::sec::worksheet-a-complete-worksheet-a-significant-partici::b02).
 * The exceptions (a binding contract before February 19, 1988; property incidental to
 * a development activity) have no facts: they are taken not to apply. Undefined while
 * line 21 is unknown.
 */
export function selfRentalState(
  value: RentalFactValue,
  line21: number | undefined,
): SelfRentalState | undefined {
  if (value.propertyType !== "self_rental") return "not_self_rental";
  if (line21 === undefined) return undefined;
  const priorYearLoss = value.priorYearUnallowedLoss ?? 0;
  if (line21 - priorYearLoss <= 0) return "passive";
  return priorYearLoss > 0 ? "waits" : "recharacterized";
}
