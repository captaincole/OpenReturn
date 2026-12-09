/*
 * Form 8864 lines 7 to 9 from the agri-biodiesel production facts
 * (facts/kinds/agriBiodiesel.ts), and each business's part of line 9. The part
 * is that business's Schedule C line 6 income (facts/kinds/activitiesOnReturn.ts)
 * and its Form 3800 line 1l source (form3800.ts). This file reads only facts,
 * so the facts layer can call it.
 */

import {
  k1AgriBiodieselStatements,
  readAgriBiodieselFacts,
  statedAgriBiodieselStatements,
  type AgriBiodieselProductionFact,
} from "../../facts/kinds/agriBiodiesel.js";
import { statedBusinessesOnReturn, type BusinessFactValue } from "../../facts/kinds/business.js";
import { getCleanFuelFacilityFacts } from "../../facts/kinds/cleanFuelFacility.js";
import { sum } from "../../money.js";
import {
  PRODUCTIVE_CAPACITY_LIMIT_GALLONS,
  QUALIFIED_PRODUCTION_LIMIT_GALLONS,
  line9Shares,
  ownProductionLines,
  unroundedCredit,
  withinCombinedLimits,
  type OwnProductionLines,
} from "./lines.js";

type FactRow = { key: string; value: unknown; category: string };

/* One business's production on this return. */
export interface ProductionOfBusiness {
  /* The production fact. */
  key: string;
  businessKey: string;
  business: BusinessFactValue;
  fact: AgriBiodieselProductionFact["value"];
  /* Its whole-dollar part of line 9; undefined while a gap stops the lines. */
  share?: number;
}

export interface AgriBiodieselFigures {
  /* The productions of an eligible small producer, with their business, in the order recorded. */
  productions: ProductionOfBusiness[];
  /* Lines 7 to 9; undefined with no eligible production, or when a gap stops them. */
  lines?: OwnProductionLines;
  /* Why the engine cannot figure lines 7 to 9. */
  gap?: string;
  /* Production facts that claim no credit: not registered, or over the capacity limit. */
  ineligibleKeys: string[];
  /* Production facts whose shape is wrong: Cade records them again. */
  malformedKeys: string[];
  /* The businesses whose Schedule C line 6 waits on the gap: line 9 is their income. */
  gapBusinessKeys: string[];
  /* The production facts of an eligible producer, with or without their business. */
  eligibleKeys: string[];
  /* Agri-biodiesel source(s) pass the 15M-gallon or 60M-gallon capacity limit. */
  combinedLimitsExceeded: boolean;
  /* Why a pass-through agri-biodiesel statement cannot be figured when limits are exceeded. */
  passThroughLimitsGap?: string;
}

const gallonsOf = (fact: AgriBiodieselProductionFact["value"]) =>
  fact.gallonsBeforeJuly + fact.gallonsAfterJune;

const notOnReturnGap = (fact: AgriBiodieselProductionFact) =>
  `The agri-biodiesel production ${fact.key} names ${fact.value.businessKey}, which is not a Schedule C business on this return: line 9 is that business's other income (irs-1040sc-inst-2025::sec::line-6::b01).`;

const OVER_LIMIT_GAP =
  "The production facts state more than 15 million gallons: qualified agri-biodiesel production is at most 15 million gallons (irs-8864-inst-2025::sec::qualified-agri-biodiesel-production::b01), and the instructions do not say which gallons count. State the qualified gallons of each period.";

/*
 * One gallon, two credits. Agri-biodiesel sold from January 1 to June 30,
 * 2025 is line 7 (irs-8864-inst-2025::sec::line-7::b01). A Form 7218 facility
 * takes the section 45Z credit for fuel produced after 2024, and "For fuel
 * sold or used after June 30, 2025, the section 40A credit is determined in
 * addition to any credit determined under section 45Z"
 * (irs-7218-inst-2025::sec::emissions-factor::b05). No text says whether a
 * gallon sold before July 1 earns both (7218/QUESTIONS.md item 8), so a
 * person decides: while the return has line 7 gallons and a clean fuel
 * facility that sold biodiesel and was in service before July 1, 2025, lines
 * 7 to 9 are a gap.
 */
export const TWO_CREDITS_GAP =
  "Form 8864 line 7 holds agri-biodiesel sold from January 1 to June 30, 2025 (irs-8864-inst-2025::sec::line-7::b01), and a Form 7218 clean fuel facility of the taxpayer sold biodiesel and was in service in that period. Only fuel sold after June 30, 2025 earns the section 40A credit in addition to the section 45Z credit (irs-7218-inst-2025::sec::emissions-factor::b05); no text says whether a gallon of line 7 earns both. A person decides.";

const FIRST_DAY_OF_LINE_8 = "2025-07-01";
const BIODIESEL = "biodiesel";

/* A Form 7218 facility that sold biodiesel and was in service before line 8's period began. */
function cleanFuelBiodieselBeforeJuly(facts: ReadonlyArray<FactRow>): boolean {
  return getCleanFuelFacilityFacts(facts).some(
    ({ value }) =>
      !value.otherFacilityCreditAllowed &&
      value.placedInService < FIRST_DAY_OF_LINE_8 &&
      value.sales.some(
        (sale) => !sale.sustainableAviationFuel && sale.fuelType.toLowerCase().includes(BIODIESEL),
      ),
  );
}

export const COMBINED_LIMIT_GAP =
  "The return's agri-biodiesel sources together pass 15 million gallons or 60 million gallons of productive capacity. The limits apply at the partner or similar level too (section 40A(e)(3); irs-8864-inst-2025::sec::line-10::b01), and the instructions do not say how the sources are counted together.";

export const SINGLE_PASS_THROUGH_LIMIT_GAP =
  "The pass-through agri-biodiesel statement reports more than 15 million gallons of production or more than 60 million gallons of productive capacity; the limits apply at the partner or similar level too (section 40A(e)(3); irs-8864-inst-2025::sec::line-10::b01).";

/*
 * Check all agri-biodiesel sources against the 15M/60M limits: every own
 * business on the return counts its productive capacity (section 40A(e)(1)-(2)),
 * only eligible own businesses count their claimed gallons, and every K-1 or
 * stated pass-through agri-biodiesel statement counts both (section 40A(e)(3)).
 */
function limitsStatusOf(
  facts: ReadonlyArray<FactRow>,
  onReturn: AgriBiodieselProductionFact[],
  eligibleKeys: ReadonlySet<string>,
): { combinedLimitsExceeded: boolean; passThroughLimitsGap?: string } {
  const ownSources = onReturn.map((fact) => ({
    gallons: eligibleKeys.has(fact.key) ? gallonsOf(fact.value) : 0,
    productiveCapacityGallons: fact.value.productiveCapacityGallons,
  }));
  const passThroughSources = [
    ...k1AgriBiodieselStatements(facts),
    ...statedAgriBiodieselStatements(facts),
  ];
  const sources = [...ownSources, ...passThroughSources];
  if (withinCombinedLimits(sources)) return { combinedLimitsExceeded: false };
  const singlePassThrough = ownSources.length === 0 && passThroughSources.length === 1;
  return {
    combinedLimitsExceeded: true,
    passThroughLimitsGap: singlePassThrough ? SINGLE_PASS_THROUGH_LIMIT_GAP : COMBINED_LIMIT_GAP,
  };
}

/* Why lines 7 to 9 cannot be figured; undefined when they can (or when there is no production). */
function linesGap(
  facts: ReadonlyArray<FactRow>,
  eligible: AgriBiodieselProductionFact[],
  businesses: ReadonlyMap<string, BusinessFactValue>,
  combinedLimitsExceeded: boolean,
): string | undefined {
  if (eligible.length === 0) return undefined;
  const offReturn = eligible.find((fact) => !businesses.has(fact.value.businessKey));
  if (offReturn !== undefined) return notOnReturnGap(offReturn);
  if (sum(...eligible.map((fact) => gallonsOf(fact.value))) > QUALIFIED_PRODUCTION_LIMIT_GALLONS) {
    return OVER_LIMIT_GAP;
  }
  if (combinedLimitsExceeded) return COMBINED_LIMIT_GAP;
  const line7Gallons = sum(...eligible.map((fact) => fact.value.gallonsBeforeJuly));
  return line7Gallons > 0 && cleanFuelBiodieselBeforeJuly(facts) ? TWO_CREDITS_GAP : undefined;
}

/* Lines 7 to 9 for the return, and each business's part of line 9. */
export function agriBiodieselFigures(
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
): AgriBiodieselFigures {
  const { productions, malformedKeys } = readAgriBiodieselFacts(facts);
  const stated = statedBusinessesOnReturn(facts, joint);
  const spouseKeys = new Set(stated.spouseKeys);
  const businesses = new Map(stated.businesses.map((business) => [business.key, business.value]));
  const onReturn = productions.filter((fact) => !spouseKeys.has(fact.value.businessKey));
  /*
   * "To claim the small agri-biodiesel producer credit, all producers must be
   * registered with the IRS"; an eligible producer has "at all times during the
   * tax year ... a productive capacity for agri-biodiesel not in excess of 60
   * million gallons" (irs-8864-inst-2025::sec::qualified-agri-biodiesel-production::b02;
   * section 40A(e)(1)-(2)), summed across all of the taxpayer's own businesses.
   */
  const ownCapacity = sum(...onReturn.map((fact) => fact.value.productiveCapacityGallons));
  const ownWithinCapacity = ownCapacity <= PRODUCTIVE_CAPACITY_LIMIT_GALLONS;
  const isEligible = (fact: AgriBiodieselProductionFact) =>
    ownWithinCapacity && fact.value.registeredOnForm637;
  const eligible = onReturn.filter(isEligible);
  const eligibleKeySet = new Set(eligible.map((fact) => fact.key));
  const { combinedLimitsExceeded, passThroughLimitsGap } = limitsStatusOf(
    facts,
    onReturn,
    eligibleKeySet,
  );
  const base = {
    ineligibleKeys: onReturn.filter((fact) => !isEligible(fact)).map((fact) => fact.key),
    malformedKeys,
    eligibleKeys: eligible.map((fact) => fact.key),
    combinedLimitsExceeded,
    passThroughLimitsGap,
  };
  const gap = linesGap(facts, eligible, businesses, combinedLimitsExceeded);
  const withBusiness = eligible.flatMap((fact) => {
    const business = businesses.get(fact.value.businessKey);
    return business === undefined
      ? []
      : [{ key: fact.key, businessKey: fact.value.businessKey, business, fact: fact.value }];
  });
  if (gap !== undefined) {
    const gapBusinessKeys = withBusiness.map((production) => production.businessKey);
    return { ...base, productions: withBusiness, gap, gapBusinessKeys };
  }
  if (eligible.length === 0) return { ...base, productions: [], gapBusinessKeys: [] };
  const lines = ownProductionLines(
    sum(...eligible.map((fact) => fact.value.gallonsBeforeJuly)),
    sum(...eligible.map((fact) => fact.value.gallonsAfterJune)),
  );
  const credits = withBusiness.map(({ fact }) =>
    unroundedCredit(fact.gallonsBeforeJuly, fact.gallonsAfterJune),
  );
  const shares = line9Shares(lines.line9, credits);
  const withShares = withBusiness.map((production, index) => ({
    ...production,
    share: shares[index],
  }));
  return { ...base, productions: withShares, lines, gapBusinessKeys: [] };
}

/*
 * Each business's part of line 9, by business fact key: "Include this amount
 * in income, under 'other income'" (irs-8864-inst-2025::sec::line-9::b01), on
 * Schedule C line 6 (the DECISION in receivers.ts). Empty while a gap stops
 * the lines: Schedule C line 6 of those businesses is then a gap (receivers.ts).
 */
export function agriBiodieselIncomeByBusiness(
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
): ReadonlyMap<string, number> {
  const income = new Map<string, number>();
  for (const { businessKey, share } of agriBiodieselFigures(facts, joint).productions) {
    if (share !== undefined && share !== 0) {
      income.set(businessKey, sum(income.get(businessKey), share));
    }
  }
  return income;
}
