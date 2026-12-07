/*
 * The Form 3468 and Form 8911 credits that lower the basis of a Form 4562
 * asset (law audit 4562-F29). Source: 2025 Instructions for Form 4562,
 * Section B ("subtract any credits and deductions allocable to the
 * property"); Instructions for Form 8911, Basis Reduction; Instructions for
 * Form 3468, Part VI; sections 30C(e)(1), 50(c)(1) and 50(c)(3).
 */

import { describe, expect, it } from "vitest";
import {
  businessesOnReturn,
  makeBusinessFactKey,
  makeRentalFactKey,
  type BusinessFactValue,
  type DepreciableAsset,
  type DepreciationAssetLink,
  type InvestmentCreditPropertyFactValue,
  type RefuelingPropertyFactValue,
  type RentalFactValue,
  type ScopedDepreciation,
} from "../../../../src/facts/index.js";
import { form4562Figures } from "../../../../src/federal/4562/lines.js";
import { resolve4562Info } from "../../../../src/federal/4562/resolveInfo.js";
import { resolveScheduleCInfo } from "../../../../src/federal/schedule-c/resolveInfo.js";
import { resolveScheduleEInfo } from "../../../../src/federal/schedule-e/resolveInfo.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";

const BUSINESS_KEY = makeBusinessFactKey("charging");
const CHARGER_KEY = "refueling_property.lot-charger";
const SOLAR_KEY = "investment_credit.property.roof-solar";

/* A $100,000 asset of 5-year property, half-year, elected out of the special allowance. */
const asset = (description: string): DepreciableAsset => ({
  description,
  placedInService: "2025-05-01",
  cost: 100000,
  recoveryClass: "5_year",
  method: "200DB",
  convention: "HY",
  electedOutOfSpecialAllowance: true,
});

const business: BusinessFactValue = {
  owner: "taxpayer",
  activity: "Parking garage",
  grossReceipts: 200000,
  sellsGoods: false,
  materiallyParticipated: true,
  depreciation: { assets: [asset("EV charger"), asset("Solar array")] },
};

/* A commercial charger, all business use, construction begun in 2022: 30% of $100,000 on line 16. */
const charger = (link?: DepreciationAssetLink): RefuelingPropertyFactValue => ({
  description: "Level 2 charger, parking lot",
  address: "1 Main St",
  placedInServiceDate: "2025-05-01",
  constructionBeganDate: "2022-06-01",
  eligibleCensusTract: true,
  censusTractGeoid: "06075010100",
  cost: 100000,
  businessUsePercent: 100,
  depreciationAsset: link,
});

/* A $100,000 geothermal property under 1 MW: a $30,000 energy credit, half of it off the basis. */
const solar = (link?: DepreciationAssetLink): InvestmentCreditPropertyFactValue => ({
  facility: {
    propertyType: "Geothermal",
    constructionBegan: "2024-06-01",
    placedInService: "2025-05-01",
    netOutputUnder1Mw: "yes",
    prevailingWage: "no",
    domesticContent: "no",
    energyCommunity: "no",
    lowIncome: "no",
  },
  credit: { part: "energy", investment: { property: { section: "geothermal", basis: 100000 } } },
  passive: false,
  depreciationAsset: link,
});

const rows = (extra: Array<{ key: string; value: unknown }>) => [
  { key: BUSINESS_KEY, value: business, category: "self_employment" },
  ...extra.map((each) => ({ ...each, category: "other" })),
];

const depreciationOf = (facts: ReturnType<typeof rows>) =>
  businessesOnReturn(facts, false).businesses[0].value.depreciation!;

const line19b = (facts: ReturnType<typeof rows>) =>
  form4562Figures(depreciationOf(facts)).line19.find((row) => row.row === "19b")?.deduction;

describe("4562-F29: a credit lowers the basis of the asset it names", () => {
  it("Form 8911: the $30,000 credit leaves $70,000, so line 19b takes $14,000 for the charger", () => {
    const facts = rows([
      { key: CHARGER_KEY, value: charger({ activityKey: BUSINESS_KEY, asset: "EV charger" }) },
    ]);
    // $14,000 for the charger and $20,000 for the solar array, which names no credit.
    expect(line19b(facts)).toBe(34000);
  });

  it("Form 3468: half of the $30,000 energy credit, so the array's basis is $85,000", () => {
    const facts = rows([
      { key: SOLAR_KEY, value: solar({ activityKey: BUSINESS_KEY, asset: "Solar array" }) },
    ]);
    expect(line19b(facts)).toBe(37000);
  });

  it("a property that names no asset: the business waits and the property fact is asked", () => {
    const facts = rows([{ key: CHARGER_KEY, value: charger() }]);
    const figures = form4562Figures(depreciationOf(facts));
    expect(figures.waits).toBe(true);
    expect(figures.line22).toBeUndefined();
    const info = resolve4562Info(makeResolverInputs({ facts, decisions: [] }));
    expect(info.missingInputs?.["form-4562"]).toEqual([CHARGER_KEY]);
  });

  it('"none": no asset of the return holds the property, and the bases stay', () => {
    const facts = rows([{ key: CHARGER_KEY, value: charger("none") }]);
    expect(line19b(facts)).toBe(40000);
  });

  it("8911-F3: electOut: true leaves the linked asset basis untouched and never waits", () => {
    const facts = rows([
      {
        key: CHARGER_KEY,
        value: { ...charger({ activityKey: BUSINESS_KEY, asset: "EV charger" }), electOut: true },
      },
    ]);
    expect(line19b(facts)).toBe(40000);
    const unlinked = rows([{ key: CHARGER_KEY, value: { ...charger(), electOut: true } }]);
    expect(form4562Figures(depreciationOf(unlinked)).waits).toBe(false);
    expect(line19b(unlinked)).toBe(40000);
  });

  it("8911-F3: declined must_file_8911 or must_file_8911_schedule_a sets creditBasis.gap on Form 4562, Schedule C, and Schedule E", () => {
    const businessFacts = rows([
      { key: CHARGER_KEY, value: charger({ activityKey: BUSINESS_KEY, asset: "EV charger" }) },
    ]);
    const creditGap = (depreciation: unknown) =>
      (depreciation as ScopedDepreciation | undefined)?.creditBasis?.gap;
    for (const key of [
      "decisions.scope.must_file_8911",
      "decisions.scope.must_file_8911_schedule_a",
    ]) {
      const inputs = makeResolverInputs({
        facts: businessFacts,
        decisions: [{ decisionKey: key, decision: false }],
      });
      const form4562 = resolve4562Info(inputs);
      expect(creditGap(form4562.form4562Activities?.[0]?.depreciation)).toContain(key);
      const scheduleC = resolveScheduleCInfo(inputs);
      expect(creditGap(scheduleC.businesses?.[0]?.depreciation)).toContain(key);
    }

    const rentalKey = makeRentalFactKey("lot-1");
    const rental: RentalFactValue = {
      owner: "taxpayer",
      propertyType: "commercial",
      address: { street: "1 Main St", city: "Spokane", state: "WA", zip: "99201" },
      fairRentalDays: 365,
      personalUseDays: 0,
      rentsReceived: 50_000,
      depreciation: { assets: [asset("EV charger")] },
    };
    const rentalFacts = [
      { key: rentalKey, value: rental, category: "rental" },
      {
        key: CHARGER_KEY,
        value: charger({ activityKey: rentalKey, asset: "EV charger" }),
        category: "other",
      },
    ];
    const rentalInputs = makeResolverInputs({
      facts: rentalFacts,
      decisions: [{ decisionKey: "decisions.scope.must_file_8911", decision: false }],
    });
    const scheduleE = resolveScheduleEInfo(rentalInputs);
    expect(creditGap(scheduleE.rentalProperties?.[0]?.value.depreciation)).toContain(
      "decisions.scope.must_file_8911",
    );
    const rental4562 = resolve4562Info(rentalInputs);
    expect(creditGap(rental4562.form4562Activities?.[0]?.depreciation)).toContain(
      "decisions.scope.must_file_8911",
    );
  });
});
