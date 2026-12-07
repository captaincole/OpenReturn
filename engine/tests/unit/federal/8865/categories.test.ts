/*
 * Form 8865 line A and the schedules each category completes. The published
 * examples are those of the 2025 Instructions for Form 8865 that carry numbers:
 * the Schedule K-1 example (irs-8865-inst-2025::sec::schedule-k-1::b01) and the
 * Category 3 and 4 example (exceptions-to-filing::b06, ::b07). The rest are the
 * thresholds of the Categories of Filers (who-must-file::b03, ::b04).
 */

import { describe, expect, it } from "vitest";
import type { ForeignPartnershipFactValue } from "../../../../src/facts/index.js";
import {
  categoriesFiled,
  categoriesOf,
  filesForm8865,
  schedulesCompleted,
} from "../../../../src/federal/8865/categories.js";

/* A partnership with no category: a 5% partner, no contribution, no event. */
const base: ForeignPartnershipFactValue = {
  name: "FPS",
  address: "Lyon, France",
  country: "France",
  dateOrganized: "01/15/2010",
  principalPlaceOfBusiness: "Lyon, France",
  businessActivityCode: "523900",
  businessActivity: "Investment advice",
  functionalCurrency: "EUR",
  interest: {
    ownsDirectInterest: true,
    largestPercent: 5,
    controlledByTenPercentUsPersons: false,
    anotherCategory1Filer: false,
  },
  partnershipFiles: { form1042: false, form8804: false, form1065: false },
  section267ADisallowed: 0,
  section721cPartnership: false,
  specialAllocations: false,
  forms8858: 0,
  classification: "Partnership",
  foreignPartners864c8: 0,
  disclosedTransfers: false,
};

const withInterest = (
  interest: Partial<ForeignPartnershipFactValue["interest"]>,
  rest: Partial<ForeignPartnershipFactValue> = {},
): ForeignPartnershipFactValue => ({
  ...base,
  ...rest,
  interest: { ...base.interest, ...interest },
});

describe("Instructions, Schedule K-1 example (schedule-k-1::b01)", () => {
  it("45% direct and 10% through a wholly owned corporation is 55%: a Category 1 filer", () => {
    const partnerA = withInterest({ largestPercent: 45 + 10 });
    expect(categoriesOf(partnerA)).toEqual({
      category1: true,
      category2: false,
      category3: false,
      category4: false,
    });
  });
});

describe("Instructions, Category 3 and 4 example (exceptions-to-filing::b06, ::b07)", () => {
  it("property for a 15% interest: Category 3, and the acquisition is not reported as Category 4", () => {
    const partnerA = withInterest(
      { largestPercent: 15 },
      {
        contribution: { percentAfter: 15, valueInDollars: 40000, cashOnly: false },
        section6046AEvent: { byContribution: true },
      },
    );
    const categories = categoriesOf(partnerA);
    expect(categories.category3).toBe(true);
    expect(categories.category4).toBe(false);
  });

  it("an acquisition by purchase is still a Category 4 event next to a contribution", () => {
    const partner = withInterest(
      { largestPercent: 15 },
      {
        contribution: { percentAfter: 15, valueInDollars: 40000, cashOnly: false },
        section6046AEvent: { byContribution: false },
      },
    );
    expect(categoriesOf(partner).category4).toBe(true);
  });
});

describe("Category 1: more than a 50% interest (who-must-file::b03)", () => {
  it("exactly 50% is not control; 50.01% is", () => {
    expect(categoriesOf(withInterest({ largestPercent: 50 })).category1).toBe(false);
    expect(categoriesOf(withInterest({ largestPercent: 50.01 })).category1).toBe(true);
  });

  it("a U.S. transferor of a section 721(c) partnership is Category 1", () => {
    expect(categoriesOf(withInterest({ section721cTransferor: true })).category1).toBe(true);
  });
});

describe("Category 2: 10% while U.S. 10% persons control it (who-must-file::b03, ::b04)", () => {
  const controlled = { controlledByTenPercentUsPersons: true };

  it("exactly 10% counts; 9.99% does not", () => {
    expect(categoriesOf(withInterest({ ...controlled, largestPercent: 10 })).category2).toBe(true);
    expect(categoriesOf(withInterest({ ...controlled, largestPercent: 9.99 })).category2).toBe(
      false,
    );
  });

  it("no Category 2 filer when the partnership had a Category 1 filer", () => {
    const partner = withInterest({
      ...controlled,
      largestPercent: 30,
      anotherCategory1Filer: true,
    });
    expect(categoriesOf(partner).category2).toBe(false);
  });

  it("a Category 1 filer is not also Category 2", () => {
    const partner = withInterest({ ...controlled, largestPercent: 60 });
    expect([categoriesOf(partner).category1, categoriesOf(partner).category2]).toEqual([
      true,
      false,
    ]);
  });
});

describe("Category 3: a 10% interest after, or more than $100,000 (who-must-file::b04)", () => {
  const contributed = (percentAfter: number, valueInDollars: number) =>
    withInterest({}, { contribution: { percentAfter, valueInDollars, cashOnly: false } });

  it("$100,000 exactly is not more than $100,000; $100,001 is", () => {
    expect(categoriesOf(contributed(2, 100000)).category3).toBe(false);
    expect(categoriesOf(contributed(2, 100001)).category3).toBe(true);
  });

  it("a 10% interest right after the contribution is enough at any value", () => {
    expect(categoriesOf(contributed(10, 500)).category3).toBe(true);
  });

  it("a disposition of earlier contributed property makes Category 3 (::b02)", () => {
    expect(categoriesOf(withInterest({}, { disposedOfContributedProperty: true })).category3).toBe(
      true,
    );
  });

  it("a section 721(c) gain deferral contribution makes Category 3 even below 10% and $100,000 (8865-F1)", () => {
    const partner = withInterest(
      { largestPercent: 5, section721cTransferor: true },
      {
        section721cPartnership: true,
        gainDeferral: { contributionThisYear: true, methodAppliedThisYear: true },
        contribution: { percentAfter: 5, valueInDollars: 50000, cashOnly: false },
      },
    );
    expect(categoriesOf(partner).category3).toBe(true);
  });
});

describe("filing exceptions (exceptions-to-filing::b01–b04)", () => {
  it("another Category 1 filer files: Category 1 comes off, Category 3 stays", () => {
    const partner = withInterest(
      { largestPercent: 60 },
      {
        filingException: "multiple_category_1_filers",
        contribution: { percentAfter: 60, valueInDollars: 200000, cashOnly: false },
      },
    );
    expect(categoriesFiled(partner)).toMatchObject({ category1: false, category3: true });
    expect(filesForm8865(partner)).toBe(true);
  });

  it("multiple Category 1 filers and constructive-owners exceptions preserve Category 1 for a section 721(c) transferor (8865-F2)", () => {
    const multi = withInterest(
      { largestPercent: 60, section721cTransferor: true },
      {
        section721cPartnership: true,
        gainDeferral: { contributionThisYear: false, methodAppliedThisYear: true },
        filingException: "multiple_category_1_filers",
      },
    );
    expect(categoriesFiled(multi).category1).toBe(true);
    expect(filesForm8865(multi)).toBe(true);

    const constructive = withInterest(
      { largestPercent: 60, ownsDirectInterest: false, section721cTransferor: true },
      {
        section721cPartnership: true,
        gainDeferral: { contributionThisYear: false, methodAppliedThisYear: true },
        filingException: "constructive_owners",
      },
    );
    expect(categoriesFiled(constructive).category1).toBe(true);
    expect(filesForm8865(constructive)).toBe(true);
  });

  it("a constructive owner with no direct interest files nothing", () => {
    const partner = withInterest(
      { largestPercent: 60, ownsDirectInterest: false },
      { filingException: "constructive_owners" },
    );
    expect(filesForm8865(partner)).toBe(false);
  });

  it("constructive_owners does not apply when any constructively owned person is a foreign person (8865-F3)", () => {
    const partner = withInterest(
      { largestPercent: 60, ownsDirectInterest: false },
      {
        filingException: "constructive_owners",
        constructiveOwnership: [
          { name: "Nonresident Brother", address: "Lyon, France", foreignPerson: true },
        ],
      },
    );
    expect(categoriesFiled(partner).category1).toBe(true);
    expect(filesForm8865(partner)).toBe(true);
  });

  it("the constructive owners exception does not reach a partner with a direct interest", () => {
    const partner = withInterest(
      { largestPercent: 60 },
      { filingException: "constructive_owners" },
    );
    expect(categoriesFiled(partner).category1).toBe(true);
  });

  it("a 5% partner with nothing else files nothing", () => {
    expect(filesForm8865(base)).toBe(false);
  });
});

describe("the schedules each category completes (filing-requirements-for-categories-of-filers::b01)", () => {
  const completesOf = (partnership: ForeignPartnershipFactValue) =>
    schedulesCompleted(partnership, categoriesFiled(partnership));

  it("Category 1 completes B, K, L, M, M-1, M-2, A-1, N with column (d), H8, H10 and H11", () => {
    const completes = completesOf(withInterest({ largestPercent: 70 }));
    expect(completes).toMatchObject({
      scheduleA1: true,
      affiliatedIncomeColumn: true,
      itemH8: true,
      itemsH10H11: true,
      scheduleB: true,
      scheduleK: true,
      scheduleM: true,
      booksSchedules: true,
      scheduleN: true,
      scheduleNColumnD: true,
      ownScheduleK1: true,
    });
  });

  it("Category 2 completes N without column (d) and H8, and none of the statements", () => {
    const completes = completesOf(
      withInterest({ largestPercent: 20, controlledByTenPercentUsPersons: true }),
    );
    expect(completes).toMatchObject({
      scheduleA1: false,
      affiliatedIncomeColumn: false,
      itemH8: true,
      itemsH10H11: false,
      scheduleB: false,
      scheduleK: false,
      scheduleM: false,
      booksSchedules: false,
      scheduleN: true,
      scheduleNColumnD: false,
      ownScheduleK1: true,
    });
  });

  it("a Category 1 or 2 filer with no direct interest completes no Schedule K-1 (schedule-k-1::b01)", () => {
    const indirect = completesOf(withInterest({ largestPercent: 70, ownsDirectInterest: false }));
    expect(indirect.ownScheduleK1).toBe(false);
  });

  it("Category 3 completes A-1, except a cash-only transferor under 10% (schedule-a-1-certain-partners-of::b01)", () => {
    const property = withInterest(
      {},
      { contribution: { percentAfter: 4, valueInDollars: 150000, cashOnly: false } },
    );
    const cash = withInterest(
      {},
      { contribution: { percentAfter: 4, valueInDollars: 150000, cashOnly: true } },
    );
    expect(completesOf(property).scheduleA1).toBe(true);
    expect(completesOf(cash).scheduleA1).toBe(false);
  });

  it("Category 4 alone completes Schedule A with its list, and no other schedule (8865-F9)", () => {
    const completes = completesOf(
      withInterest({}, { section6046AEvent: { byContribution: false } }),
    );
    expect(completes.constructiveOwnershipList).toBe(true);
    const { constructiveOwnershipList: _, ...rest } = completes;
    expect(Object.values(rest).every((value) => value === false)).toBe(true);
  });

  it("Schedule A-2 follows H6 and a gain deferral answer, in any category (decision 8865-2)", () => {
    const gainDeferral = { contributionThisYear: false, methodAppliedThisYear: true };
    const yes = withInterest(
      { largestPercent: 20, controlledByTenPercentUsPersons: true },
      { section721cPartnership: true, gainDeferral },
    );
    const noDeferral = { ...yes, gainDeferral: undefined };
    expect(completesOf(yes).scheduleA2).toBe(true);
    expect(completesOf(noDeferral).scheduleA2).toBe(false);
  });
});
