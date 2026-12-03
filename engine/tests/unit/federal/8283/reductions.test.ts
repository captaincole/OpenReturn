/*
 * The reductions of section 170(e)(1) (federal/8283/reductions.ts) and the
 * dates they read, from the law audit of Form 8283 (docs/law-audit/fixes/8283.md).
 * Source: usc-26-2025::sec::s170::e-1-A, ::e-1-B, ::b-1-C-iii, s1221::a-3;
 * irs-8283-inst-2025::sec::fair-market-value-fmv::b01–b03, line-1::b03–b04;
 * irs-pub-526-2025 (ordinary-income-property, capital-gain-property,
 * taxidermy-property, patents-and-other-intellectual-property).
 */

import { describe, expect, it } from "vitest";
import {
  makeNoncashGiftFactKey,
  type NoncashGiftFact,
  type NoncashGiftFactValue,
} from "../../../../src/facts/index.js";
import { heldMoreThanOneYear } from "../../../../src/federal/8283/dates.js";
import {
  costBasisColumn,
  dateAcquiredColumn,
  form8283Plan,
  giftDeduction,
} from "../../../../src/federal/8283/lines.js";
import { isCapitalGainAtFmv } from "../../../../src/federal/schedule-a/giftCategories.js";

const donee = { name: "City Museum", street: "1 Main St", city: "Town", state: "TN", zip: "37922" };

/* An appreciated painting held long-term, with every answer the rules ask stated. */
const gift = (overrides: Partial<NoncashGiftFactValue> = {}): NoncashGiftFactValue => ({
  donee,
  propertyType: "art",
  description: "Painting",
  contributionDate: "06/15/2025",
  dateAcquired: "03/01/2020",
  howAcquired: "Purchase",
  costBasis: 1000,
  fairMarketValue: 4000,
  valuationMethod: "Appraisal",
  unrelatedUse: false,
  preparedByDonor: false,
  fiftyPercentOrganization: true,
  ...overrides,
});

const facts = (...gifts: NoncashGiftFactValue[]): NoncashGiftFact[] =>
  gifts.map((value, index) => ({
    giftSlug: `gift-${index + 1}`,
    gift: value,
    factKey: makeNoncashGiftFactKey(`gift-${index + 1}`),
  }));

describe("8283-F8: ordinary income property", () => {
  it("a painting the donor made, $3,000 FMV, $200 of materials, deducts $200", () => {
    const own = gift({ fairMarketValue: 3000, costBasis: 200, preparedByDonor: true });
    expect(giftDeduction(own)).toBe(200);
    expect(giftDeduction({ ...own, preparedByDonor: false })).toBe(3000);
    expect(giftDeduction({ ...own, preparedByDonor: undefined })).toBeUndefined();
  });

  it("short-term stock, $400 FMV, $100 basis, no date acquired: waits, then deducts $100", () => {
    const stock = gift({
      propertyType: "publicly_traded_security",
      fairMarketValue: 400,
      costBasis: 100,
      dateAcquired: undefined,
    });
    expect(giftDeduction(stock)).toBeUndefined();
    expect(giftDeduction({ ...stock, heldOverOneYear: false })).toBe(100);
    expect(giftDeduction({ ...stock, heldOverOneYear: true })).toBe(400);
  });

  it("a gift worth no more than its basis needs no answer: nothing to reduce", () => {
    const bare = gift({ dateAcquired: undefined, preparedByDonor: undefined, costBasis: 5000 });
    expect(giftDeduction({ ...bare, unrelatedUse: undefined })).toBe(4000);
  });
});

describe("8283-F16: the date acquired", () => {
  const stock = gift({
    propertyType: "publicly_traded_security",
    fairMarketValue: 450,
    costBasis: 200,
  });

  it("stock bought for $200, held 4 months, given at $450 with no date: waits, not $450", () => {
    expect(giftDeduction({ ...stock, dateAcquired: undefined })).toBeUndefined();
  });

  it("an approximate date of month and year counts: 02/2025 to 06/15/2025 is short-term, $200", () => {
    const approximate = { ...stock, dateAcquired: "02/2025" };
    expect(heldMoreThanOneYear(approximate)).toBe(false);
    expect(giftDeduction(approximate)).toBe(200);
    expect(heldMoreThanOneYear({ ...stock, dateAcquired: "05/2024" })).toBe(true);
  });

  it("the anniversary month is not settled by the month; the stated answer settles it", () => {
    const anniversary = { ...stock, dateAcquired: "06/2024" };
    expect(heldMoreThanOneYear(anniversary)).toBeUndefined();
    expect(giftDeduction(anniversary)).toBeUndefined();
    expect(giftDeduction({ ...anniversary, heldOverOneYear: true })).toBe(450);
  });

  it("column (e) prints an approximate date as month and year", () => {
    const row = form8283Plan(facts(gift({ dateAcquired: "02/2019" }))).rows[0];
    expect(dateAcquiredColumn(row)).toBe("02/2019");
  });
});

describe("8283-F7: intellectual property", () => {
  it("a patent worth $10,000 with a $1,000 basis deducts $1,000, and waits with no basis", () => {
    const patent = gift({ propertyType: "intellectual_property", fairMarketValue: 10000 });
    expect(giftDeduction({ ...patent, costBasis: 1000 })).toBe(1000);
    expect(giftDeduction({ ...patent, costBasis: undefined })).toBeUndefined();
  });

  it("short-term intellectual property is limited to basis too, never above it", () => {
    const patent = gift({
      propertyType: "intellectual_property",
      dateAcquired: "01/10/2025",
      fairMarketValue: 400,
      costBasis: 0,
    });
    expect(giftDeduction(patent)).toBe(0);
  });
});

describe("8283-F9: ordinary income from depreciation", () => {
  const equipment = gift({
    propertyType: "equipment",
    description: "Lathe used in the donor's business",
    fairMarketValue: 4000,
    costBasis: 1000,
    dateAcquired: "03/01/2022",
  });

  it("equipment worth $4,000, adjusted basis $1,000 after $3,000 of depreciation, deducts $1,000", () => {
    expect(giftDeduction({ ...equipment, depreciationRecapture: 3000 })).toBe(1000);
  });

  it("waits for the recapture answer; 0 deducts the FMV", () => {
    expect(giftDeduction(equipment)).toBeUndefined();
    expect(giftDeduction({ ...equipment, depreciationRecapture: 0 })).toBe(4000);
  });

  it("recapture of part of the gain leaves the rest at FMV: $4,000 less $1,200", () => {
    expect(giftDeduction({ ...equipment, depreciationRecapture: 1200 })).toBe(2800);
  });
});

describe("8283-F10: the capital gain property reductions of section 170(e)(1)(B)", () => {
  it("a painting sold at auction (unrelated use), $4,000 FMV, $1,000 basis, deducts $1,000", () => {
    expect(giftDeduction(gift({ unrelatedUse: true }))).toBe(1000);
    expect(giftDeduction(gift({ unrelatedUse: undefined }))).toBeUndefined();
  });

  it("a gift to a private nonoperating foundation deducts its basis; listed stock does not", () => {
    const toFoundation = gift({
      fiftyPercentOrganization: false,
      privateNonoperatingFoundation: true,
    });
    expect(giftDeduction(toFoundation)).toBe(1000);
    expect(giftDeduction({ ...toFoundation, privateNonoperatingFoundation: false })).toBe(4000);
    expect(giftDeduction({ ...toFoundation, privateNonoperatingFoundation: undefined })).toBe(
      undefined,
    );
    const stock = { ...toFoundation, propertyType: "publicly_traded_security" as const };
    expect(giftDeduction(stock)).toBe(4000);
  });

  it("taxidermy the donor prepared deducts its basis", () => {
    const mount = gift({ description: "Mounted elk head", preparedByDonor: true, costBasis: 700 });
    expect(giftDeduction(mount)).toBe(700);
  });

  it("art over $5,000 the donee sold in the year without certification deducts its basis", () => {
    const sold = gift({ fairMarketValue: 9000, disposedWithoutCertification: true });
    expect(giftDeduction(sold)).toBe(1000);
    expect(giftDeduction({ ...sold, disposedWithoutCertification: false })).toBe(9000);
    expect(giftDeduction({ ...sold, disposedWithoutCertification: undefined })).toBeUndefined();
  });

  it("a vehicle the donee sold is an unrelated use: an appreciated car deducts its basis", () => {
    const car = gift({
      propertyType: "vehicle",
      fairMarketValue: 30000,
      costBasis: 12000,
      unrelatedUse: undefined,
      vehicle: { acknowledgmentAttached: true, grossProceeds: 25000, fmvException: false },
    });
    expect(giftDeduction(car)).toBe(12000);
  });

  it("the 50% limit election limits capital gain property to 50% organizations to basis", () => {
    const election = { allToFiftyPercentOrganizations: true, fiftyPercentElection: true };
    expect(giftDeduction(gift(), election)).toBe(1000);
    expect(isCapitalGainAtFmv(gift(), election)).toBe(false);
    expect(isCapitalGainAtFmv(gift(), { allToFiftyPercentOrganizations: true })).toBe(true);
    const toOther = gift({ fiftyPercentOrganization: false, privateNonoperatingFoundation: false });
    expect(giftDeduction(toOther, { ...election, allToFiftyPercentOrganizations: false })).toBe(
      4000,
    );
  });

  it("the election prints column (g) for listed stock held more than 12 months (line-1::b04)", () => {
    const stock = gift({
      propertyType: "publicly_traded_security",
      fairMarketValue: 1000,
      costBasis: 300,
    });
    const plain = form8283Plan(facts(stock)).rows[0];
    expect(costBasisColumn(plain)).toBeUndefined();
    expect(plain.deduction).toBe(1000);
    const elected = form8283Plan(facts(stock), {
      allToFiftyPercentOrganizations: true,
      fiftyPercentElection: true,
    }).rows[0];
    expect(costBasisColumn(elected)).toBe(300);
    expect(elected.deduction).toBe(300);
  });
});
