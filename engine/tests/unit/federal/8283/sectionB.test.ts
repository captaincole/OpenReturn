/*
 * Source: irs-8283-inst-2025 (which-sections-to-complete, similar-items-of-property,
 * appraisal-requirements, line-2, line-3, part-ii-…, part-iii-taxpayer-donor-statement)
 * and irs-pub-526-2025 (bargain-sales, capital-gain-property). Each published
 * example with numbers is a test named by its block.
 */

import { describe, expect, it } from "vitest";
import {
  makeNoncashGiftFactKey,
  type NoncashGiftFact,
  type NoncashGiftFactValue,
} from "../../../../src/facts/index.js";
import { sectionBPages } from "../../../../src/federal/8283/copies.js";
import { giftDeduction } from "../../../../src/federal/8283/deduction.js";
import { form8283Plan } from "../../../../src/federal/8283/lines.js";
import {
  appraisedValueColumn,
  partialInterestRow,
  partThreeItems,
  relevantBasisRequired,
  splitAtWord,
  unrelatedUseAnswer,
} from "../../../../src/federal/8283/sectionB.js";
import { sectionBMissing } from "../../../../src/federal/8283/sectionBMissing.js";

const donee = (name: string) => ({
  name,
  street: "1 Main St",
  city: "Town",
  state: "TN",
  zip: "37922",
});

const appraiser = {
  name: "A. Appraiser",
  title: "ASA",
  street: "2 Elm St",
  city: "Town",
  state: "TN",
  zip: "37922",
  identifyingNumber: "00-0000001",
};

const gift = (overrides: Partial<NoncashGiftFactValue> = {}): NoncashGiftFactValue => ({
  donee: donee("City Museum"),
  propertyType: "art",
  description: "Painting",
  contributionDate: "06/15/2025",
  dateAcquired: "03/01/2010",
  howAcquired: "Purchase",
  costBasis: 1000,
  fairMarketValue: 8000,
  valuationMethod: "Appraisal",
  physicalCondition: "Good",
  appraiser,
  doneeAcknowledgment: { ein: "00-0000002", dateReceived: "06/15/2025", signerTitle: "Registrar" },
  unrelatedUse: false,
  preparedByDonor: false,
  disposedWithoutCertification: false,
  fiftyPercentOrganization: true,
  ...overrides,
});

const facts = (...gifts: NoncashGiftFactValue[]): NoncashGiftFact[] =>
  gifts.map((value, index) => ({
    giftSlug: `gift-${index + 1}`,
    gift: value,
    factKey: makeNoncashGiftFactKey(`gift-${index + 1}`),
  }));

const pagesOf = (...gifts: NoncashGiftFactValue[]) =>
  sectionBPages(form8283Plan(facts(...gifts)).sectionBRows);

describe("the deduction: bargain sales and unrelated use", () => {
  it("Pub. 526 bargain-sales::b02: ordinary income property, FMV $10,000 sold for $2,000, basis $4,000 → $3,200", () => {
    const value = gift({
      propertyType: "other",
      dateAcquired: "01/10/2025",
      fairMarketValue: 10000,
      costBasis: 4000,
      bargainSaleAmountReceived: 2000,
    });
    expect(giftDeduction(value)).toBe(3200);
  });

  it("Pub. 526 bargain-sales::b01–b02: capital gain property deducts the FMV of the contributed part", () => {
    const value = gift({
      fairMarketValue: 10000,
      costBasis: 4000,
      bargainSaleAmountReceived: 2000,
    });
    expect(giftDeduction(value)).toBe(8000);
  });

  it("a sale at or above the FMV leaves nothing to deduct", () => {
    expect(giftDeduction(gift({ fairMarketValue: 5000, bargainSaleAmountReceived: 6000 }))).toBe(0);
  });

  it("Pub. 526 capital-gain-property::b02, ::b04: art put to an unrelated use deducts its basis", () => {
    expect(
      giftDeduction(gift({ fairMarketValue: 9000, costBasis: 3000, unrelatedUse: true })),
    ).toBe(3000);
    expect(
      giftDeduction(gift({ fairMarketValue: 2000, costBasis: 3000, unrelatedUse: true })),
    ).toBe(2000);
  });

  it("real property is not tangible personal property: an unrelated use does not reduce it", () => {
    const land = gift({
      propertyType: "real_estate",
      fairMarketValue: 9000,
      costBasis: 3000,
      unrelatedUse: true,
      depreciationRecapture: 0,
    });
    expect(giftDeduction(land)).toBe(9000);
  });

  it("a partial interest reduced to basis uses the basis of the interest given", () => {
    const share = gift({
      fairMarketValue: 9000,
      costBasis: 36000,
      unrelatedUse: true,
      partialInterest: {
        priorYearsDeduction: 0,
        propertyLocation: "Home",
        contributedInterestBasis: 2500,
      },
    });
    expect(giftDeduction(share)).toBe(2500);
    expect(
      giftDeduction({ ...share, partialInterest: { priorYearsDeduction: 0 } }),
    ).toBeUndefined();
  });

  it("fractional-interest-in-tangible-personal::b01: a later 30% share takes the smaller of the first gift's value and today's", () => {
    // 30% given in 2024 for $18,000 (whole $60,000); 30% more now, appraised at $27,000 (whole $90,000).
    const interest = {
      priorYearsDeduction: 18000,
      propertyLocation: "Home",
      valueAtInitialContribution: 18000,
    };
    const later = gift({
      propertyType: "art",
      fairMarketValue: 27000,
      costBasis: 40000,
      partialInterest: interest,
    });
    expect(giftDeduction(later)).toBe(18000);
    const fact = { giftSlug: "s", gift: later, factKey: makeNoncashGiftFactKey("s") };
    const page = sectionBPages(form8283Plan([fact]).sectionBRows)[0];
    expect(appraisedValueColumn(page.rows[0])).toBe(27000);
    // The value went down since the first gift: today's FMV is the smaller.
    const lower = { ...interest, valueAtInitialContribution: 30000 };
    expect(giftDeduction({ ...later, partialInterest: lower })).toBe(27000);
    // Without the first gift's value the deduction waits, and the gift is a missing input.
    const unknown = {
      ...later,
      partialInterest: { ...lower, valueAtInitialContribution: undefined },
    };
    expect(giftDeduction(unknown)).toBeUndefined();
    const waiting = { giftSlug: "s", gift: unknown, factKey: makeNoncashGiftFactKey("s") };
    expect(sectionBMissing(sectionBPages(form8283Plan([waiting]).sectionBRows)[0])).toEqual([
      waiting.factKey,
    ]);
    // A first gift (nothing deducted before) and a security take the stated FMV.
    expect(
      giftDeduction({
        ...unknown,
        partialInterest: { priorYearsDeduction: 0, propertyLocation: "Home" },
      }),
    ).toBe(27000);
    expect(giftDeduction({ ...unknown, propertyType: "other_security" })).toBe(27000);
  });

  it("the deduction is never more than the FMV", () => {
    for (const received of [0, 100, 4000]) {
      const value = gift({
        fairMarketValue: 5000,
        costBasis: 9000,
        bargainSaleAmountReceived: received,
      });
      expect(giftDeduction(value)).toBeLessThanOrEqual(5000);
    }
  });
});

describe("Section B forms", () => {
  it("which-sections-to-complete::b02: books of $2,000, $2,500 and $900 to three colleges take three forms", () => {
    const books = [
      ["City college", 2000],
      ["State university", 2500],
      ["Out-of-state university", 900],
    ] as const;
    const pages = pagesOf(
      ...books.map(([name, fairMarketValue]) =>
        gift({
          propertyType: "collectible",
          donee: donee(name),
          fairMarketValue,
          similarItemsGroup: "books",
        }),
      ),
    );
    expect(pages.map((page) => [page.box, page.rows.length])).toEqual([
      ["2g", 1],
      ["2g", 1],
      ["2g", 1],
    ]);
  });

  it("similar-items-of-property::b01: six rare books to one donee take two forms of three rows (8283-1)", () => {
    const books = Array.from({ length: 6 }, () =>
      gift({ propertyType: "collectible", fairMarketValue: 1000, similarItemsGroup: "rare books" }),
    );
    expect(pagesOf(...books).map((page) => page.rows.length)).toEqual([3, 3]);
  });

  it("separate items to one donee take one form each", () => {
    expect(pagesOf(gift(), gift({ description: "Sculpture" }))).toHaveLength(2);
  });

  it("line 2: art of $20,000 or more is box a, below it box c", () => {
    expect(pagesOf(gift({ fairMarketValue: 19999 }))[0].box).toBe("2c");
    expect(pagesOf(gift({ fairMarketValue: 20000 }))[0].box).toBe("2a");
  });

  it.each([
    ["conservation", "2b"],
    ["real_estate", "2d"],
    ["equipment", "2e"],
    ["other_security", "2f"],
    ["collectible", "2g"],
    ["digital_asset", "2k"],
    ["other", "2l"],
  ] as const)("line 2: %s is box %s", (propertyType, box) => {
    expect(pagesOf(gift({ propertyType }))[0].box).toBe(box);
  });

  it("a vehicle with an FMV exception over $5,000 is box i; clothing below good used condition is box j", () => {
    const car = gift({
      propertyType: "vehicle",
      vehicle: { acknowledgmentAttached: true, fmvException: true },
    });
    expect(pagesOf(car)[0].box).toBe("2i");
    const coat = gift({
      propertyType: "clothing_household",
      goodUsedCondition: false,
      fairMarketValue: 800,
    });
    expect(pagesOf(coat)[0].box).toBe("2j");
  });

  it("digital assets are not publicly traded securities: $5,000 is Section A, $5,001 Section B (Pub. 526 how-to-report::b02)", () => {
    const coin = (fairMarketValue: number) =>
      gift({ propertyType: "digital_asset", fairMarketValue });
    expect(form8283Plan(facts(coin(5000))).rows).toHaveLength(1);
    expect(pagesOf(coin(5001))[0].box).toBe("2k");
  });
});

describe("line 3, Part II and Part III", () => {
  it('part-iii-taxpayer-donor-statement::b02: books of $6,000, one appraised at $400 → "Property A"', () => {
    const books = [400, 2800, 2800].map((fairMarketValue) =>
      gift({ propertyType: "collectible", fairMarketValue, similarItemsGroup: "books" }),
    );
    expect(partThreeItems(pagesOf(...books)[0])).toBe("Property A");
  });

  it("Part III is blank when every item is appraised over $500", () => {
    expect(partThreeItems(pagesOf(gift())[0])).toBeUndefined();
  });

  it("Part II names the row of the partial interest; two such rows need a statement", () => {
    const share = { priorYearsDeduction: 0, propertyLocation: "Home" };
    const one = pagesOf(
      gift({ similarItemsGroup: "paintings" }),
      gift({ similarItemsGroup: "paintings", partialInterest: share }),
    )[0];
    expect(partialInterestRow(one)).toMatchObject({ letter: "B" });
    const two = pagesOf(
      gift({ similarItemsGroup: "paintings", partialInterest: share }),
      gift({ similarItemsGroup: "paintings", partialInterest: share }),
    )[0];
    expect(partialInterestRow(two)).toBe("many");
  });

  it("a qualified conservation contribution fills only Part I (which-sections-to-complete::b06)", () => {
    const easement = gift({
      propertyType: "conservation",
      partialInterest: { priorYearsDeduction: 0 },
    });
    expect(partialInterestRow(pagesOf(easement)[0])).toBeUndefined();
  });

  it("Part V: yes when any item goes to an unrelated use; waits while one is not stated", () => {
    // The reduction to basis ($6,000) keeps the painting over $5,000, in Section B.
    expect(unrelatedUseAnswer(pagesOf(gift({ unrelatedUse: true, costBasis: 6000 }))[0])).toBe(
      true,
    );
    // Reduced to its $1,000 basis, the same painting is a Section A gift.
    expect(form8283Plan(facts(gift({ unrelatedUse: true }))).rows).toHaveLength(1);
    expect(unrelatedUseAnswer(pagesOf(gift())[0])).toBe(false);
    expect(unrelatedUseAnswer(pagesOf(gift({ unrelatedUse: undefined }))[0])).toBeUndefined();
  });

  it("4e splits at a word to fit its short first line", () => {
    expect(splitAtWord("Beonin Talvaren (donor), three months of each year", 24)).toEqual([
      "Beonin Talvaren (donor),",
      "three months of each year",
    ]);
    expect(splitAtWord("The donor", 24)).toEqual(["The donor", undefined]);
  });
});

describe("what a Section B form waits for", () => {
  const keyOf = (index: number) => makeNoncashGiftFactKey(`gift-${index}`);

  it("asks nothing when every answer is there", () => {
    expect(sectionBMissing(pagesOf(gift())[0])).toEqual([]);
  });

  it.each([
    ["the appraiser", { appraiser: undefined }],
    ["the donee's acknowledgment", { doneeAcknowledgment: undefined }],
    ["the unrelated use answer", { unrelatedUse: undefined }],
    ["the physical condition", { physicalCondition: undefined }],
    ["the date acquired", { dateAcquired: undefined }],
    ["how it was acquired", { howAcquired: undefined }],
    ["the basis", { costBasis: undefined }],
    ["which Part II applies", { partialInterestOrRestrictedUse: true }],
    ["where a partial interest is kept", { partialInterest: { priorYearsDeduction: 0 } }],
  ])("asks for %s", (_, overrides) => {
    expect(sectionBMissing(pagesOf(gift(overrides as Partial<NoncashGiftFactValue>))[0])).toEqual([
      keyOf(1),
    ]);
  });

  it("a security needs no physical condition", () => {
    const shares = gift({ propertyType: "other_security", physicalCondition: undefined });
    expect(sectionBMissing(pagesOf(shares)[0])).toEqual([]);
  });
});

describe("a member of a pass-through entity", () => {
  const entity = {
    entityName: "Ridge Partners LP",
    identifyingNumber: "00-0000003",
    familyPassThroughEntity: false,
    entitySection: "B" as const,
    totalAppraisedValue: 400000,
    relevantBasis: 60000,
  };
  const share = gift({
    propertyType: "conservation",
    fairMarketValue: 3000,
    doneeAcknowledgment: undefined,
    unrelatedUse: undefined,
    passThrough: entity,
  });

  it("completes the entity's section even for a share of $5,000 or less (which-sections-to-complete::b01)", () => {
    expect(form8283Plan(facts(share)).sectionBRows).toHaveLength(1);
    const inA = { ...share, passThrough: { ...entity, entitySection: "A" as const } };
    expect(form8283Plan(facts({ ...inA, fairMarketValue: 9000 })).rows).toHaveLength(1);
  });

  it("checks the entity's art box, from its total appraised FMV, not the member's share (line-2::b03)", () => {
    const painting = { ...share, propertyType: "art" as const, fairMarketValue: 8000 };
    const entityArt = { ...entity, totalAppraisedValue: 100000 };
    expect(pagesOf({ ...painting, passThrough: entityArt })[0].box).toBe("2a");
    const smallArt = { ...entity, totalAppraisedValue: 15000 };
    expect(pagesOf({ ...painting, passThrough: smallArt })[0].box).toBe("2c");
  });

  it("enters the total appraised FMV in column (c) (line-3::b02), and needs no Part V", () => {
    const page = pagesOf(share)[0];
    expect(appraisedValueColumn(page.rows[0])).toBe(400000);
    expect(sectionBMissing(page)).toEqual([]);
  });

  it("column (h) is required unless an exception applies, and then still for a certified historic structure (line-3::b04)", () => {
    expect(relevantBasisRequired(share)).toBe(true);
    const family = { ...share, passThrough: { ...entity, familyPassThroughEntity: true } };
    expect(relevantBasisRequired(family)).toBe(false);
    expect(relevantBasisRequired({ ...family, certifiedHistoricStructureNpsNumber: "00000" })).toBe(
      true,
    );
    const held = { ...share, passThrough: { ...entity, threeYearHoldingPeriodException: true } };
    expect(relevantBasisRequired(held)).toBe(false);
    const missing = { ...share, passThrough: { ...entity, relevantBasis: undefined } };
    expect(sectionBMissing(pagesOf(missing)[0])).toEqual([makeNoncashGiftFactKey("gift-1")]);
  });
});
