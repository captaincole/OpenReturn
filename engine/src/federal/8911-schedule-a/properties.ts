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
import type { RefuelingSection179Result } from "../4562/refuelingSection179.js";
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

export const line9Of = (property: RefuelingPropertyFactValue) =>
  businessUsePercentage(property.businessUsePercent, property.businessUseMonths);

/* Line 2b: a seller claiming the credit for property owned by a tax-exempt or governmental buyer (IRC § 30C(e)(2)). */
export const isThirdPartyOwned = (property: RefuelingPropertyFactValue): boolean =>
  property.ownerName !== undefined || property.ownerTin !== undefined;

export const SELLER_EXCEPTION_GAP = (factKey: string) =>
  `Refueling property ${factKey} names a different owner on line 2b (IRC § 30C(e)(2) seller exception): the credit treats the property as business/investment use, requires written disclosure of the credit amount to the purchaser, and reduces cost of goods sold on Schedule C Part III (irs-8911-inst-2025::sec::qualified-alternative-fuel-vehicle::b02), which the engine does not model.`;

export const REGISTRATION_ELECTION_GAP = (factKey: string) =>
  `Refueling property ${factKey} states an IRS registration number on Schedule A line 1 for a section 6418 transfer election or section 6417 elective payment election (irs-8911-inst-2025::sec::specific-instructions-for-schedule-a::b01; usc-26-2025::sec::s6418::a), which the engine does not model on Form 3800 Part III line 1s.`;

const PREDOMINANT_USE_PERCENT = 50;
const STANDALONE_SECTION_179_USE_GAP = (factKey: string, line9: number) =>
  `Refueling property ${factKey} states a section 179 deduction on Schedule A (Form 8911) line 11, but its business/investment use (${line9}%) is not more than 50% (IRC § 179(d)(1); cfr-26-2025::sec::s1.179-1::d-1).`;

/* Line 10 above 0: a business/investment use part. */
export const hasBusinessPart = (property: RefuelingPropertyFactValue): boolean =>
  businessUseCost(roundDollars(property.cost), line9Of(property)) > 0;

/* Below 100% business use, line 17 is asked. */
export const asksLine17 = (property: RefuelingPropertyFactValue): boolean =>
  line9Of(property) < FULL_BUSINESS_USE;

/*
 * A property that files a Schedule A: not elected out under IRC § 30C(e)(4),
 * placed in service in 2025, in an eligible census tract (line 6a "No. Stop
 * here"), with a business part, a third-party seller claim (line 2b), or a
 * home that may be the main home (line 17 "No. Stop here" with no business
 * part leaves nothing to claim).
 */
const claimsCredit = (property: RefuelingPropertyFactValue) =>
  property.electOut !== true &&
  placedInService2025(property) &&
  property.eligibleCensusTract === true &&
  (hasBusinessPart(property) ||
    isThirdPartyOwned(property) ||
    (asksLine17(property) && property.mainHome !== false));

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

export function scheduleAOf(
  fact: RefuelingPropertyFact,
  section179Override?: RefuelingSection179Result,
): RefuelingScheduleA {
  const property = fact.value;
  const line9 = line9Of(property);
  const line13 = hasBusinessPart(property) ? line13Of(property) : false;
  const line17 = asksLine17(property) ? property.mainHome : false;
  const standaloneGap =
    section179Override === undefined &&
    hasBusinessPart(property) &&
    (property.section179Deduction ?? 0) > 0 &&
    line9 <= PREDOMINANT_USE_PERCENT
      ? STANDALONE_SECTION_179_USE_GAP(fact.key, line9)
      : undefined;
  const section179Gap =
    section179Override?.kind === "gap" ? section179Override.reason : standaloneGap;
  const section179Waits = section179Override?.kind === "waits";
  const section179Deduction =
    section179Override?.kind === "amount"
      ? section179Override.amount
      : property.section179Deduction;
  const lines = scheduleALines({
    cost: property.cost,
    businessUsePercent: property.businessUsePercent,
    businessUseMonths: property.businessUseMonths,
    section179Deduction,
    line13,
    line17,
  });
  return {
    factKey: fact.key,
    property,
    lines,
    amountsWait: line13 === undefined || line17 === undefined || section179Waits,
    detailsWait: detailsWait(property),
    ...(section179Gap !== undefined ? { section179Gap } : {}),
    ...(section179Waits ? { waitingKeys: [section179Override.missingKey] } : {}),
  };
}

/* The Schedules A of the return, one for each property that claims. */
export function refuelingSchedulesA(facts: ReadonlyArray<FactRow>): RefuelingScheduleA[] {
  return propertiesClaiming(facts).map((fact) => scheduleAOf(fact));
}
