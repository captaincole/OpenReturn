/*
 * Law audit of Form 8990 (docs/law-audit/forms/8990.md), the findings about
 * who files and what line 1 holds. Each case starts from the synthetic colinda
 * scenario (colindaCase.ts).
 */

import { describe, expect, it } from "vitest";
import { makeForeignCorporationFactKey, makeRentalFactKey } from "../../../../src/facts/index.js";
import { isSmallBusinessTaxpayer } from "../../../../src/federal/8990/lines.js";
import { jasinScenario } from "../../../scenarios/synthetic/jasin/index.js";
import {
  baseFacts,
  BUSINESS_KEY,
  businessOnly,
  businessWith,
  evaluate,
  factRow,
  LINE,
  withAnswers,
  withoutAnswers,
} from "./colindaCase.js";

describe("8990-F2: average receipts above $31 million fail the test whatever the tax shelter answer", () => {
  // usc-26-2025::sec::s163::j-3: the exemption needs the gross receipts test of section 448(c).
  it("is not a small business taxpayer with the tax shelter answer still open", () => {
    expect(isSmallBusinessTaxpayer(undefined, 40_000_000)).toBe(false);
    expect(isSmallBusinessTaxpayer(undefined, 31_000_000)).toBeUndefined();
  });

  it("files, and limits the business's interest", () => {
    const { files, value } = evaluate([
      ...businessOnly.map(businessWith({ grossReceipts: 31_000_000 })),
      withAnswers({ taxShelter: undefined, averageAnnualGrossReceipts: 40_000_000 }),
    ]);
    expect(files("form-8990")).toBe(true);
    expect(value("form-8990", LINE[31])).toBeGreaterThan(0);
    expect(value("schedule-c", "0.line.16b")).toBeLessThan(4_800_000);
  });
});

describe("8990-F25: floor plan interest and business interest income of a business not on the return", () => {
  const other = { businessKey: "business.someone-else", amount: 10_000 };
  const own = (amount: number) => [{ businessKey: BUSINESS_KEY, amount }];

  it("line 4 takes only the businesses on the return, and the stray amount is a named gap", () => {
    const { value, gap } = evaluate([
      ...withoutAnswers,
      withAnswers({ floorPlanInterest: [...own(600_000), other] }),
    ]);
    expect(value("form-8990", LINE[4])).toBe(600_000);
    expect(gap("form-8990", LINE[22])).toContain("business.someone-else");
    expect(gap("schedule-c", "0.line.16b")).toContain("business.someone-else");
  });

  it("line 23 takes only the businesses on the return", () => {
    const { value, gap } = evaluate([
      ...withoutAnswers,
      withAnswers({ businessInterestIncome: [...own(150_000), other] }),
    ]);
    expect(value("form-8990", LINE[23])).toBe(150_000);
    expect(gap("form-8990", LINE[31])).toContain("business.someone-else");
  });
});

describe("8990-F1: a rental trade or business under the limit", () => {
  const rental = factRow("rental", makeRentalFactKey("yard"), {
    propertyType: "commercial",
    address: { street: "1 Yard Road", city: "Amarillo", state: "TX", zip: "79118" },
    fairRentalDays: 365,
    personalUseDays: 0,
    rentsReceived: 400_000,
    expenses: { mortgageInterest: 100_000 },
  });
  const noBusiness = withoutAnswers.filter(
    (fact) => fact.key !== BUSINESS_KEY && fact.category !== "k1",
  );
  const answers = withAnswers({
    rentalsAndFarmsOutsideLimit: false,
    priorYearCarryforward: undefined,
    carryforwardBusinessKey: undefined,
    floorPlanInterest: undefined,
    businessInterestIncome: undefined,
    partnershipCarryforwards: undefined,
  });

  // who-must-file::b01: a taxpayer with business interest expense files, unless an exclusion applies.
  it("files Form 8990 for the rental's interest with no Schedule C business", () => {
    const { files, gap } = evaluate([...noBusiness, rental, answers]);
    expect(files("form-8990")).toBe(true);
    expect(gap("form-8990", LINE[1])).toContain("rental or farm");
    expect(gap("schedule-e", "0.line.12_mortgage_interest_a")).toBeDefined();
  });

  it("lines 1 and 5 do not print only the Schedule C interest", () => {
    const { gap } = evaluate([
      ...withoutAnswers,
      rental,
      withAnswers({ rentalsAndFarmsOutsideLimit: false }),
    ]);
    expect(gap("form-8990", LINE[1])).toContain("rental or farm");
    expect(gap("form-8990", LINE[5])).toContain("rental or farm");
  });

  it("an excepted rental leaves line 1 to the Schedule C interest", () => {
    const { value } = evaluate([
      ...baseFacts.filter((fact) => fact.key !== answers.key),
      rental,
      withAnswers({ rentalsAndFarmsOutsideLimit: true }),
    ]);
    expect(value("form-8990", LINE[1])).toBe(6_000_000 - 600_000);
  });
});

describe("8990-F8: a small business taxpayer's carryforward with no Schedule C business", () => {
  // revenue-procedure-2021-9-revenue-procedure::b27: the carryforward is no longer limited, so it is deducted somewhere.
  it("is a named gap, not dropped", () => {
    const noBusiness = withoutAnswers.filter(
      (fact) => fact.key !== BUSINESS_KEY && fact.category !== "k1",
    );
    const { files, gap } = evaluate([
      ...noBusiness,
      withAnswers({
        averageAnnualGrossReceipts: 1_000_000,
        priorYearCarryforward: 100_000,
        carryforwardBusinessKey: undefined,
        floorPlanInterest: undefined,
        businessInterestIncome: undefined,
        partnershipCarryforwards: undefined,
      }),
    ]);
    expect(files("form-8990")).toBe(true);
    expect(gap("form-8990", "0.line.2_disallowed_interest_carryforwards")).toContain(
      "carryforward",
    );
  });
});

describe("8990-F4: a U.S. shareholder of an applicable CFC with business interest expense", () => {
  // who-must-file::b01: "attach a Form 8990 with each Form 5471".
  it("files Form 8990, and line A names the gap of the CFC's own form", () => {
    const cfc = factRow("foreign", makeForeignCorporationFactKey("llano-gmbh"), {
      owner: "taxpayer",
      categories: ["4", "5b"],
      votingStockPercentage: 100,
      periodBeginning: "2025-01-01",
      periodEnding: "2025-12-31",
      name: "Llano Leasing GmbH",
      address: "1 Hafenstrasse, Hamburg",
      country: "GM",
      incorporationDate: "2019-04-01",
      principalPlaceOfBusiness: "GM",
      businessActivityCode: "532120",
      businessActivity: "Truck leasing",
      functionalCurrency: "EUR",
      incomeStatement: { interestPaid: { functionalCurrency: 40_000 } },
    });
    const noBusiness = withoutAnswers.filter(
      (fact) => fact.key !== BUSINESS_KEY && fact.category !== "k1",
    );
    const { files, gap } = evaluate([...noBusiness, cfc]);
    expect(files("form-8990")).toBe(true);
    expect(gap("form-8990", "0.header.a_foreign_entity_name")).toContain("Llano Leasing GmbH");
  });
});

describe("8990-F1 with 4835-F2: a Form 4835 farm rental under the limit", () => {
  // irs-4835-inst-2025::sec::lines-19a-and-19b::b01: "Your interest expense could be limited. See the Instructions for Form 8990".
  it("files Form 8990, and lines 1 and 5 carry the gap", () => {
    const answers = factRow("other", "business_interest.limit", {
      averageAnnualGrossReceipts: 40_000_000,
      taxShelter: false,
      rentalsAndFarmsOutsideLimit: false,
    });
    const { files, gap } = evaluate([...jasinScenario.facts, answers], jasinScenario);
    expect(files("form-8990")).toBe(true);
    expect(gap("form-8990", LINE[1])).toContain("Form 4835");
    expect(gap("form-8990", LINE[5])).toContain("Form 4835");
  });
});
