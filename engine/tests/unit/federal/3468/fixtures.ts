/* Property facts for the Form 3468 unit tests: a facility with every Part I answer, and one copy's cells. */

import {
  makePwaFacilityFactKey,
  type InvestmentCreditFacility,
  type InvestmentCreditPart,
  type InvestmentCreditPropertyFact,
  type InvestmentCreditPropertyFactValue,
  type PwaFacilityFact,
  type PwaFacilityFactValue,
} from "../../../../src/facts/index.js";
import { propertyCopy } from "../../../../src/federal/3468/copies.js";

export const FACILITY: InvestmentCreditFacility = {
  propertyType: "Test property",
  constructionBegan: "2024-06-01",
  placedInService: "2025-06-01",
  netOutputUnder1Mw: "no",
  prevailingWage: "no",
  domesticContent: "no",
  energyCommunity: "no",
  lowIncome: "no",
};

export const PROPERTY_KEY = "investment_credit.property.test";
/* The Form 7220 key a test property waits for: its slug. */
export const PWA_KEY = makePwaFacilityFactKey("test");
/* A Form 7220 fact that names the test property: only creditFactKey is read by Form 3468. */
export const PWA_FOR_PROPERTY: PwaFacilityFact = {
  key: PWA_KEY,
  value: { creditFactKey: PROPERTY_KEY } as PwaFacilityFactValue,
};

export function propertyFact(
  credit: InvestmentCreditPart,
  facility: Partial<InvestmentCreditFacility> = {},
  rest: Partial<InvestmentCreditPropertyFactValue> = {},
): InvestmentCreditPropertyFact {
  return {
    key: PROPERTY_KEY,
    value: { facility: { ...FACILITY, ...facility }, credit, passive: false, ...rest },
  };
}

/* The cells of one property's copy, and its total; `pwaFacts` are the return's Form 7220 facts. */
export function copyOf(
  credit: InvestmentCreditPart,
  facility: Partial<InvestmentCreditFacility> = {},
  rest: Partial<InvestmentCreditPropertyFactValue> = {},
  pwaFacts: readonly PwaFacilityFact[] = [],
) {
  const copy = propertyCopy(propertyFact(credit, facility, rest), [], false, pwaFacts);
  return { ...copy, cell: (key: string) => copy.cells[key] };
}

export const energy = (
  property: Extract<InvestmentCreditPart, { part: "energy" }>["investment"]["property"],
  financing?: { proceeds: number; capitalAccountAdditions: number },
): InvestmentCreditPart => ({ part: "energy", investment: { property, financing } });
