/*
 * Lines B and D of the home office's gross income limit from a business's
 * Form 4797 sales (law audit schedule-c-F19), figured from the sale facts:
 * irs-1040sc-inst-2025::sec::line-1-2::b01.
 */

import { describe, expect, it } from "vitest";
import {
  makeBusinessFactKey,
  makeBusinessPropertySaleFactKey,
  type BusinessFactValue,
  type BusinessPropertySaleFactValue,
} from "../../../../src/facts/index.js";
import {
  grossIncomeLimit,
  withForm4797Sales,
} from "../../../../src/federal/schedule-c/homeOfficeSales.js";

const withOffice = {
  homeOffice: {
    homeSquareFeet: 2000,
    businessSquareFeet: 300,
    sameAreaAllYear: true,
    allGrossIncomeFromHome: true,
  },
} as BusinessFactValue;
const business = { key: makeBusinessFactKey("consulting"), value: withOffice };

// A desk: $3,000 cost less $2,200 depreciation, $200 to sell: adjusted basis plus expense $1,000.
const sale = (value: Partial<BusinessPropertySaleFactValue>) => ({
  key: makeBusinessPropertySaleFactKey(value.description ?? "desk"),
  category: "other",
  value: {
    description: "desk",
    kind: "section_1245",
    dateAcquired: "2022-01-10",
    dateSold: "2025-06-01",
    grossSalesPrice: 0,
    costOrOtherBasis: 3000,
    depreciationAllowed: 2200,
    expenseOfSale: 200,
    businessId: "consulting",
    ...value,
  },
});

// A studio building on the home's lot: $60,000 cost less $10,000 depreciation, sold for $51,000.
const studio = (partOfHome?: boolean) =>
  sale({
    description: "studio",
    kind: "section_1250",
    grossSalesPrice: 51000,
    costOrOtherBasis: 60000,
    depreciationAllowed: 10000,
    expenseOfSale: 0,
    partOfHome,
  });

const marked = (facts: ReturnType<typeof sale>[]) =>
  withForm4797Sales([business], facts)[0]!.value.form4797Sales;

describe("withForm4797Sales (schedule-c-F19)", () => {
  it("takes a $1,000 equipment loss as line D", () => {
    expect(marked([sale({})])).toEqual({ net: -1000, homeGain: 0, otherLosses: 1000, waitsOn: [] });
  });

  it("does not count an equipment gain: only a gain from the home's use is line B", () => {
    expect(marked([sale({ grossSalesPrice: 1500 })])).toEqual({
      net: 500,
      homeGain: 0,
      otherLosses: 0,
      waitsOn: [],
    });
  });

  it("takes the $1,000 gain of the home's business part as line B", () => {
    // $51,000 + $10,000 − $60,000 = $1,000.
    expect(marked([studio(true)])).toEqual({
      net: 1000,
      homeGain: 1000,
      otherLosses: 0,
      waitsOn: [],
    });
    expect(grossIncomeLimit({ ...withOffice, form4797Sales: marked([studio(true)]) }, 500)).toBe(
      1500,
    );
  });

  it("takes a loss on a building that is not the home as line D, and not one that is", () => {
    const loss = { grossSalesPrice: 45000 };
    const other = { ...studio(false), value: { ...studio(false).value, ...loss } };
    const home = { ...studio(true), value: { ...studio(true).value, ...loss } };
    expect(marked([other])?.otherLosses).toBe(5000);
    expect(marked([home])?.otherLosses).toBe(0);
  });

  it("waits on whether a real property sale is the home's", () => {
    expect(marked([studio()])?.waitsOn).toEqual([makeBusinessPropertySaleFactKey("studio")]);
  });

  it("keeps a range for a sale with no price: the most it can lose", () => {
    const unpriced = sale({ grossSalesPrice: undefined });
    expect(marked([unpriced])?.unfigured).toEqual({ lossBound: 1000, homeGainPossible: false });
  });

  it("keeps a range for a main home sold with depreciation: its gain can be line B", () => {
    const home = {
      key: "real_estate_sale.home",
      category: "capital_gains",
      value: {
        description: "main home",
        dateAcquired: "2015-03-01",
        dateSold: "2025-08-01",
        grossProceeds: 700000,
        basis: 400000,
        use: "main_home",
        mainHome: {
          ownershipTestMet: true,
          useTestMet: true,
          excludedGainOnAnotherHomeWithinTwoYears: false,
          depreciationAfterMay1997: 4000,
          nonqualifiedUseAfter2008: false,
        },
      },
    };
    const facts = [home] as unknown as ReturnType<typeof sale>[];
    expect(marked(facts)?.unfigured).toEqual({ lossBound: 0, homeGainPossible: true });
  });

  it("leaves a business no sale names unmarked", () => {
    expect(marked([sale({ businessId: "other" })])).toBeUndefined();
  });
});
