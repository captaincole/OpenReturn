/*
 * Form 4797 law-audit findings (docs/law-audit/fixes/4797.md): the property
 * rules that one sale shows. Each test is the finding's own example.
 */

import { describe, expect, it } from "vitest";
import type { BusinessPropertySaleFactValue } from "../../../../src/facts/index.js";
import { fullMonthsHeld } from "../../../../src/federal/4797/dates.js";
import { form4797Lines } from "../../../../src/federal/4797/lines.js";
import {
  partIIIColumn,
  placeProperty,
  saleGap,
  section1250Percentage,
} from "../../../../src/federal/4797/properties.js";

const sale = (
  overrides: Partial<BusinessPropertySaleFactValue>,
): BusinessPropertySaleFactValue => ({
  description: "Property",
  kind: "section_1245",
  dateAcquired: "2020-01-15",
  dateSold: "2025-06-30",
  grossSalesPrice: 0,
  costOrOtherBasis: 0,
  ...overrides,
});

const placed = (value: BusinessPropertySaleFactValue) =>
  placeProperty(value, value.grossSalesPrice ?? 0);

describe("4797-F1: livestock held for draft, breeding, dairy or sporting purposes", () => {
  // A $3,000 breeding bull, $500 depreciation, sold 18 months later for $5,000: a $2,500 gain.
  const bull = (dateSold: string) =>
    sale({
      description: "Breeding bull",
      animal: "cattle_or_horse",
      dateAcquired: "2023-12-01",
      dateSold,
      grossSalesPrice: 5000,
      costOrOtherBasis: 3000,
      depreciationAllowed: 500,
    });

  it("cattle held less than 24 months: Part II ordinary gain, nothing in Part I", () => {
    const row = placed(bull("2025-06-01"));
    expect(row.part).toBe("part_ii");
    const lines = form4797Lines({ properties: [row], reportedProceeds: [], recaptures: [] });
    expect([lines.line17, lines.line7]).toEqual([2500, undefined]);
  });

  it("cattle held 24 months or more: Part III section 1245", () => {
    expect(placed(bull("2025-12-01")).part).toBe("part_iii");
    expect(placed(bull("2025-11-30")).part).toBe("part_ii");
  });

  it("other livestock held exactly 12 months: section 1231 (Part III at a gain)", () => {
    const hogs = sale({
      description: "Breeding hogs",
      animal: "other_livestock",
      dateAcquired: "2024-06-30",
      dateSold: "2025-06-30",
      grossSalesPrice: 6000,
      costOrOtherBasis: 5000,
      depreciationAllowed: 1000,
    });
    const placedHogs = placed(hogs);
    expect(placedHogs.part).toBe("part_iii");
    expect(placed({ ...hogs, dateSold: "2025-06-29" }).part).toBe("part_ii");
  });

  it("poultry is never section 1231 property: Part II at any holding period", () => {
    const hens = sale({
      description: "Laying hens",
      animal: "poultry",
      dateAcquired: "2022-01-10",
      grossSalesPrice: 900,
      costOrOtherBasis: 1000,
      depreciationAllowed: 600,
    });
    expect(placed(hens).part).toBe("part_ii");
  });

  it("raised livestock (no depreciation) sold at a gain goes to Part I (the chart, rows 7c and 8c)", () => {
    const raised = sale({
      description: "Raised breeding heifer",
      animal: "cattle_or_horse",
      dateAcquired: "2022-03-01",
      grossSalesPrice: 2000,
      costOrOtherBasis: 0,
    });
    expect(placed(raised).part).toBe("part_i");
  });

  it("inherited cattle are a gap: the 24-month test needs the holding period", () => {
    const inherited = sale({ animal: "cattle_or_horse", dateAcquired: "INHERITED" });
    expect(saleGap(inherited, 1000)).toMatch(/24 months/);
    const hogs = sale({ animal: "other_livestock", dateAcquired: "INHERITED" });
    expect(saleGap(hogs, 1000)).toBeUndefined();
  });
});

describe("4797-F6: line 26d with no additional depreciation after 1975", () => {
  it("a 1972 building with $10,000 of 1970–1975 additional depreciation: line 26g $10,000", () => {
    const column = partIIIColumn(
      sale({
        kind: "section_1250",
        dateAcquired: "1972-04-01",
        costOrOtherBasis: 100000,
        depreciationAllowed: 60000,
        additionalDepreciation1970To1975: 10000,
      }),
      "Building",
      90000,
    );
    expect(column).toMatchObject({
      line24: 50000,
      line26a: 0,
      line26b: 0,
      line26c: 50000,
      line26d: 10000,
      line26e: 10000,
      line26g: 10000,
    });
  });

  it("straight line over actual after 1975 reduces line 26d, never below 0", () => {
    const building = (excess: number) =>
      partIIIColumn(
        sale({
          kind: "section_1250",
          dateAcquired: "1972-04-01",
          costOrOtherBasis: 100000,
          depreciationAllowed: 60000,
          additionalDepreciation1970To1975: 10000,
          straightLineExcessAfter1975: excess,
        }),
        "Building",
        90000,
      );
    expect([building(4000).line26d, building(4000).line26g]).toEqual([6000, 6000]);
    expect([building(15000).line26d, building(15000).line26g]).toEqual([0, 0]);
  });
});

describe("4797-F7: full months of low-income housing (26 CFR 1.1250-1(d)(4), 1.1250-4(b)(1))", () => {
  it("the regulation's example: bought Jan 1, 1965, sold Oct 1, 1966 is 21 full months; Sep 30 is 20", () => {
    expect(fullMonthsHeld("1965-01-01", "1966-10-01")).toBe(21);
    expect(fullMonthsHeld("1965-01-01", "1966-09-30")).toBe(20);
  });

  it("Pub. 544's example still holds: Jan 1, 2009 to Jan 2, 2025 is 192 full months", () => {
    expect(fullMonthsHeld("2009-01-01", "2025-01-02")).toBe(192);
  });

  it("a month with no corresponding date ends on its last day", () => {
    expect(fullMonthsHeld("2015-01-31", "2025-05-31")).toBe(124);
    expect(fullMonthsHeld("2015-01-30", "2025-02-28")).toBe(121);
    expect(fullMonthsHeld("2015-01-30", "2025-02-27")).toBe(120);
  });

  it("bought Jan 1, 2015, sold May 1, 2025, $100,000 additional depreciation: line 26b $76,000", () => {
    const housing = sale({
      kind: "section_1250",
      dateAcquired: "2015-01-01",
      dateSold: "2025-05-01",
      lowIncomeHousing: true,
      costOrOtherBasis: 500000,
      depreciationAllowed: 200000,
      additionalDepreciationAfter1975: 100000,
    });
    expect(section1250Percentage(housing)).toBeCloseTo(0.76, 10);
    expect(partIIIColumn(housing, "Housing", 500000).line26b).toBe(76000);
  });
});
