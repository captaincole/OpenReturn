/*
 * Law audit of Form 8990 (docs/law-audit/forms/8990.md), the findings about
 * who files and what line 1 holds. Each case starts from the synthetic colinda
 * scenario (colindaCase.ts).
 */

import { describe, expect, it } from "vitest";
import {
  makeForeignCorporationFactKey,
  makeForeignCorporationForm8990FactKey,
  makeRentalFactKey,
} from "../../../../src/facts/index.js";
import { isSmallBusinessTaxpayer } from "../../../../src/federal/8990/lines.js";
import { form8990Spec } from "../../../../src/federal/8990/spec.js";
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
  const cfc = factRow("foreign", makeForeignCorporationFactKey("llano-gmbh"), {
    owner: "taxpayer",
    categories: ["4", "5b"],
    votingStockPercentage: 100,
    periodBeginning: "2025-01-01",
    periodEnding: "2025-12-31",
    name: "Llano Leasing GmbH",
    referenceId: "LLANO2019",
    address: "1 Hafenstrasse, Hamburg",
    country: "GM",
    incorporationDate: "2019-04-01",
    principalPlaceOfBusiness: "GM",
    businessActivityCode: "532120",
    businessActivity: "Truck leasing",
    functionalCurrency: "EUR",
    incomeStatement: { interestPaid: { functionalCurrency: 40_000 } },
  });
  const statement = (fields: Record<string, unknown>) =>
    factRow("foreign", makeForeignCorporationForm8990FactKey("llano-gmbh"), {
      cfcGroupMember: false,
      safeHarborElection: false,
      lines: { "1": 40_000, "6": 50_000, "8": 40_000, "11": 30_000, "18": 1_000, "23": 1_000 },
      ...fields,
    });
  const noBusiness = withoutAnswers.filter(
    (fact) => fact.key !== BUSINESS_KEY && fact.category !== "k1",
  );

  it("files Form 8990 and asks for the CFC's own lines", () => {
    const { files, value, missing } = evaluate([...noBusiness, cfc]);
    expect(files("form-8990")).toBe(true);
    expect(value("form-8990", "0.header.a_foreign_entity_name")).toBe("Llano Leasing GmbH");
    expect(value("form-8990", LINE[1])).toBeUndefined();
    expect(missing("form-8990")).toEqual([makeForeignCorporationForm8990FactKey("llano-gmbh")]);
  });

  // Line 22: 50,000 + 70,000 - 1,000 = 119,000; 30% is 35,700, plus 1,000 of business interest income.
  it("fills the CFC's copy from its stated lines and figures the limit", () => {
    const { value, missing } = evaluate([...noBusiness, cfc, statement({})]);
    expect(missing("form-8990")).toEqual([]);
    expect(value("form-8990", "0.header.a_foreign_entity_reference_id")).toBe("LLANO2019");
    expect(value("form-8990", "0.header.b_cfc_group_member_no")).toBe(true);
    expect(value("form-8990", LINE[5])).toBe(40_000);
    expect(value("form-8990", LINE[16])).toBe(70_000);
    expect(value("form-8990", LINE[22])).toBe(119_000);
    expect(value("form-8990", LINE[26])).toBe(35_700);
    expect(value("form-8990", LINE[30])).toBe(36_700);
    expect(value("form-8990", LINE[31])).toBe(3_300);
  });

  it("keeps a CFC group member's Part I a named gap", () => {
    const { gap } = evaluate([...noBusiness, cfc, statement({ cfcGroupMember: true })]);
    expect(gap("form-8990", LINE[22])).toContain("CFC group");
  });

  it("files a copy for the CFC after the taxpayer's own", () => {
    const { result } = evaluate([...baseFacts, cfc, statement({})]);
    const info = result.filingInfo;
    expect(form8990Spec.copies?.count(info)).toBe(2);
    expect(form8990Spec.copies?.select(info, 0)?.form8990CfcCopy).toBeUndefined();
    expect(form8990Spec.copies?.select(info, 1)?.form8990CfcCopy?.name).toBe("Llano Leasing GmbH");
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
