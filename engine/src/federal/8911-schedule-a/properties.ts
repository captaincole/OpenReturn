/*
 * The refueling property facts that file a Schedule A (Form 8911), and each
 * one's Schedule A. This is the one place a property becomes lines: Form 8911
 * reads the Schedules A (lines 1, 4 and item A), and Schedule 3, Form 6251 and
 * Form 3800 ask here whether a property has a personal or a business part.
 */

// The fact kind's own module, not facts/index.js: Form 4562 reads the Schedules A from the activity scope (federal/4562/creditBasis.ts).
import {
  getRefuelingPropertyFacts,
  type RefuelingPropertyFact,
  type RefuelingPropertyFactValue,
} from "../../facts/kinds/refuelingProperty.js";
import { roundDollars } from "../../money.js";
import type { RefuelingScheduleA } from "./filingInfo.js";
import {
  FULL_BUSINESS_USE,
  LAST_PLACED_IN_SERVICE_DATE,
  businessUseCost,
  businessUsePercentage,
  constructionBeforePwaRules,
  scheduleALines,
} from "./lines.js";

type FactRow = Parameters<typeof getRefuelingPropertyFacts>[0][number];

/* Line 5 of a 2025 Schedule A: placed in service during the tax year (qualified-alternative-fuel-vehicle::b01). */
const TAX_YEAR_PREFIX = "2025-";

const placedInService2025 = (property: RefuelingPropertyFactValue) =>
  property.placedInServiceDate.startsWith(TAX_YEAR_PREFIX) &&
  property.placedInServiceDate <= LAST_PLACED_IN_SERVICE_DATE;

const line9Of = (property: RefuelingPropertyFactValue) =>
  businessUsePercentage(property.businessUsePercent, property.businessUseMonths);

/* Line 10 above 0: a business/investment use part. */
export const hasBusinessPart = (property: RefuelingPropertyFactValue): boolean =>
  businessUseCost(roundDollars(property.cost), line9Of(property)) > 0;

/* Below 100% business use, line 17 is asked. */
export const asksLine17 = (property: RefuelingPropertyFactValue): boolean =>
  line9Of(property) < FULL_BUSINESS_USE;

/*
 * A property that files a Schedule A: placed in service in 2025, in an eligible
 * census tract (line 6a "No. Stop here"), with a business part or a home that
 * may be the main home (line 17 "No. Stop here" with no business part leaves
 * nothing to claim).
 */
const claimsCredit = (property: RefuelingPropertyFactValue) =>
  placedInService2025(property) &&
  property.eligibleCensusTract === true &&
  (hasBusinessPart(property) || (asksLine17(property) && property.mainHome !== false));

/* Every property that files a Schedule A, in the order recorded. */
export function propertiesClaiming(facts: ReadonlyArray<FactRow>): RefuelingPropertyFact[] {
  return getRefuelingPropertyFacts(facts).filter((fact) => claimsCredit(fact.value));
}

/* Line 13: "Yes" without the test when construction began before January 29, 2023. */
const line13Of = (property: RefuelingPropertyFactValue) =>
  constructionBeforePwaRules(property.constructionBeganDate) ? true : property.meetsPwaRequirements;

/* Line 3: an address, or both coordinates. */
const hasLocation = (property: RefuelingPropertyFactValue) =>
  property.address !== undefined ||
  (property.latitude !== undefined && property.longitude !== undefined);

/* Part I answers the form asks of every property: lines 3, 4 and 6b. */
const detailsWait = (property: RefuelingPropertyFactValue) =>
  !hasLocation(property) ||
  property.constructionBeganDate === undefined ||
  property.censusTractGeoid === undefined;

export function scheduleAOf(fact: RefuelingPropertyFact): RefuelingScheduleA {
  const property = fact.value;
  const line13 = hasBusinessPart(property) ? line13Of(property) : false;
  const line17 = asksLine17(property) ? property.mainHome : false;
  const lines = scheduleALines({
    cost: property.cost,
    businessUsePercent: property.businessUsePercent,
    businessUseMonths: property.businessUseMonths,
    section179Deduction: property.section179Deduction,
    line13,
    line17,
  });
  return {
    factKey: fact.key,
    property,
    lines,
    amountsWait: line13 === undefined || line17 === undefined,
    detailsWait: detailsWait(property),
  };
}

/* The Schedules A of the return, one for each property that claims. */
export function refuelingSchedulesA(facts: ReadonlyArray<FactRow>): RefuelingScheduleA[] {
  return propertiesClaiming(facts).map(scheduleAOf);
}
