/*
 * Which appraisals go with the return. Source:
 * irs-8283-inst-2025::sec::part-i-information-on-donated-property::b01
 * ("Generally, you do not need to attach the appraisals"; art of $20,000 or
 * more) and ::b02 (clothing or a household item below good used condition
 * over $500; a deduction of more than $500,000).
 */

import { describe, expect, it } from "vitest";
import {
  makeNoncashGiftFactKey,
  type NoncashGiftFact,
  type NoncashGiftFactValue,
} from "../../../../src/facts/index.js";
import { form8283Plan } from "../../../../src/federal/8283/lines.js";
import { form8283Attachments } from "../../../../src/federal/8283/requiredAttachments.js";

const gift = (overrides: Partial<NoncashGiftFactValue> = {}): NoncashGiftFactValue => ({
  donee: { name: "City Museum", street: "1 Main St", city: "Town", state: "TN", zip: "37922" },
  propertyType: "art",
  description: "Painting",
  contributionDate: "06/15/2025",
  dateAcquired: "03/01/2010",
  howAcquired: "Purchase",
  costBasis: 1000,
  fairMarketValue: 8000,
  valuationMethod: "Appraisal",
  fiftyPercentOrganization: true,
  ...overrides,
});

const facts = (...gifts: NoncashGiftFactValue[]): NoncashGiftFact[] =>
  gifts.map((value, index) => ({
    giftSlug: `gift-${index + 1}`,
    gift: value,
    factKey: makeNoncashGiftFactKey(`gift-${index + 1}`),
  }));

const [appraisal, entityForm] = form8283Attachments;
const needsOf = (...gifts: NoncashGiftFactValue[]) =>
  appraisal.requiredFor({ form8283Copies: form8283Plan(facts(...gifts)).copies });

describe("Form 8283: the appraisals to attach", () => {
  it("attaches none for a Section B gift under every limit", () => {
    expect(needsOf(gift({ fairMarketValue: 8000 }))).toEqual([]);
    expect(needsOf(gift({ propertyType: "real_estate", fairMarketValue: 400000 }))).toEqual([]);
  });

  it("attaches the appraisal of art deducted at $20,000 or more", () => {
    expect(needsOf(gift({ fairMarketValue: 19999 }))).toEqual([]);
    expect(needsOf(gift({ fairMarketValue: 20000, description: "Bronze sculpture" }))).toEqual([
      { instance: "gift-1", about: "Bronze sculpture" },
    ]);
  });

  it("attaches one appraisal for a group of similar items, on however many forms", () => {
    const print = (description: string) =>
      gift({ fairMarketValue: 6000, description, similarItemsGroup: "prints" });
    const needs = needsOf(print("Print 1"), print("Print 2"), print("Print 3"), print("Print 4"));
    // Four prints of $6,000 are $24,000 of art: two Section B forms, one appraisal.
    expect(needs).toEqual([{ instance: "gift-1", about: "Print 1" }]);
  });

  it("attaches the appraisal of a household item below good used condition over $500", () => {
    const sofa = gift({
      propertyType: "clothing_household",
      description: "Antique sofa, worn",
      goodUsedCondition: false,
      fairMarketValue: 900,
    });
    expect(needsOf(sofa)).toEqual([{ instance: "gift-1", about: "Antique sofa, worn" }]);
  });

  it("attaches the appraisal of an item deducted at more than $500,000", () => {
    const land = (fairMarketValue: number) =>
      gift({ propertyType: "real_estate", description: "Vacant lot", fairMarketValue });
    expect(needsOf(land(500000))).toEqual([]);
    expect(needsOf(land(500001))).toEqual([{ instance: "gift-1", about: "Vacant lot" }]);
  });

  const passThrough = (entityName: string, identifyingNumber: string) =>
    ({
      entityName,
      identifyingNumber,
      familyPassThroughEntity: false,
      entitySection: "B",
      totalAppraisedValue: 90000,
    }) satisfies NoncashGiftFactValue["passThrough"];

  it("attaches no appraisal for a gift that came through a pass-through entity (8283-3)", () => {
    const harbor = passThrough("Harbor Partners LP", "00-0000009");
    expect(needsOf(gift({ fairMarketValue: 30000, passThrough: harbor }))).toEqual([]);
  });

  it("attaches one copy of each entity's Form 8283", () => {
    const harbor = passThrough("Harbor Partners LP", "00-0000009");
    const ridge = passThrough("Ridge Holdings Inc", "00-0000010");
    const needs = entityForm.requiredFor({
      form8283Copies: form8283Plan(
        facts(
          gift({ fairMarketValue: 30000, passThrough: harbor }),
          gift({ fairMarketValue: 7000, description: "Etching", passThrough: harbor }),
          gift({ fairMarketValue: 9000, passThrough: ridge }),
          gift({ fairMarketValue: 8000 }),
        ),
      ).copies,
    });
    expect(needs).toEqual([
      { instance: "gift-1", about: "Harbor Partners LP" },
      { instance: "gift-3", about: "Ridge Holdings Inc" },
    ]);
    expect(entityForm.source).toBe("irs-8283-inst-2025::sec::business-entities::b02");
  });

  it("is from another person and cites the instruction", () => {
    expect(appraisal.kind).toBe("from_another_person");
    expect(appraisal.source).toBe(
      "irs-8283-inst-2025::sec::part-i-information-on-donated-property::b01",
    );
  });
});
