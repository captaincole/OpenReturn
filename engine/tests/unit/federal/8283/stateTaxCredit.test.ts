/*
 * A state or local tax credit received for a gift reduces the federal
 * deduction when it is above 15% of the payment or the FMV
 * (irs-pub-526-2025::sec::deductible-as::b04, ::b05, ::b06). Pub. 526's two
 * examples are the published numbers; a gift with no credit keeps its
 * deduction.
 */

import { describe, expect, it } from "vitest";
import type { NoncashGiftFactValue } from "../../../../src/facts/index.js";
import { giftDeduction, reducedByStateTaxCredit } from "../../../../src/federal/8283/lines.js";

const donee = {
  name: "Open Space District",
  street: "1 Main St",
  city: "Town",
  state: "CA",
  zip: "95959",
};

const land = (overrides: Partial<NoncashGiftFactValue> = {}): NoncashGiftFactValue => ({
  donee,
  propertyType: "real_estate",
  description: "Woodland parcel",
  contributionDate: "08/19/2025",
  dateAcquired: "06/14/2012",
  howAcquired: "Purchase",
  costBasis: 60000,
  fairMarketValue: 150000,
  valuationMethod: "Appraisal",
  depreciationRecapture: 0,
  fiftyPercentOrganization: true,
  ...overrides,
});

describe("Pub. 526: the state or local tax credit reduction", () => {
  it("Example 1: a $1,000 gift with a 70% credit deducts $300", () => {
    expect(reducedByStateTaxCredit(1000, 1000, 700)).toBe(300);
  });

  it("Example 2: a $100,000 painting with a 10% credit is not reduced", () => {
    expect(reducedByStateTaxCredit(100000, 100000, 10000)).toBe(100000);
  });

  it("a credit of exactly 15% is not reduced; one dollar more is", () => {
    expect(reducedByStateTaxCredit(100000, 100000, 15000)).toBe(100000);
    expect(reducedByStateTaxCredit(100000, 100000, 15001)).toBe(84999);
  });

  it("never goes below 0", () => {
    expect(reducedByStateTaxCredit(5000, 100000, 55000)).toBe(0);
  });

  it("a gift with no credit keeps its deduction", () => {
    expect(giftDeduction(land())).toBe(150000);
  });

  it("the natural heritage preservation credit (55% of the FMV) reduces the land's deduction", () => {
    expect(giftDeduction(land({ stateTaxCredit: 82500 }))).toBe(67500);
  });

  it("the reduction comes after the ordinary income property limit to basis", () => {
    const shortTerm = land({ dateAcquired: "01/10/2025", stateTaxCredit: 82500 });
    expect(giftDeduction(shortTerm)).toBe(0);
    expect(giftDeduction(land({ dateAcquired: "01/10/2025", stateTaxCredit: 20000 }))).toBe(60000);
  });
});
