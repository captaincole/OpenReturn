/*
 * Source: 2025 Form 4684 Section B, Part II (lines 29–39, the form's text) and
 * irs-4684-inst-2025::sec::line-31::b01, line-38a::b01. The first case is the
 * made-up taxpayer anaiya's warehouse fire and Ponzi-type loss (her README's
 * hand check); the others are limit tests with no source.
 */

import { describe, expect, it } from "vitest";
import type {
  BusinessCasualtyEventFactValue,
  BusinessCasualtyPropertyValue,
  PonziTheftFactValue,
} from "../../../../src/facts/index.js";
import { partIILines, sectionBTotals } from "../../../../src/federal/4684/partII.js";
import { sectionBSends } from "../../../../src/federal/4684/receivers.js";
import { businessPartI, ponziPartI } from "../../../../src/federal/4684/sectionB.js";

const item = (
  overrides: Partial<BusinessCasualtyPropertyValue>,
): BusinessCasualtyPropertyValue => ({
  description: "Item",
  use: "trade_or_business",
  heldMoreThanOneYear: true,
  costBasis: 1000,
  reimbursement: 0,
  fairMarketValueBefore: 1000,
  fairMarketValueAfter: 0,
  ...overrides,
});

const fire: BusinessCasualtyEventFactValue = {
  description: "Warehouse fire",
  properties: [
    item({
      heldMoreThanOneYear: false,
      costBasis: 22000,
      reimbursement: 15000,
      fairMarketValueBefore: 24000,
      fairMarketValueAfter: 3000,
    }),
    item({
      use: "income_producing",
      heldMoreThanOneYear: false,
      costBasis: 7500,
      reimbursement: 1000,
      fairMarketValueBefore: 8000,
      totallyDestroyed: true,
    }),
    item({
      use: "income_producing",
      costBasis: 12000,
      reimbursement: 84000,
      reimbursementReceived: 84000,
      subjectToRecapture: false,
    }),
    item({
      costBasis: 9000,
      reimbursement: 2000,
      fairMarketValueBefore: 14000,
      fairMarketValueAfter: 6000,
    }),
  ],
};

const ponzi: PonziTheftFactValue = {
  arrangement: { name: "Meridian Yield Partners LLC" },
  initialInvestment: 50000,
  subsequentInvestments: 20000,
  incomeReportedPriorYears: 8000,
  withdrawals: 13000,
  pursuesThirdPartyRecovery: false,
  actualRecovery: 5000,
  potentialInsuranceRecovery: 0,
  heldMoreThanOneYear: true,
};

describe("anaiya: a warehouse fire and a Section C loss", () => {
  const parts = [ponziPartI(ponzi), businessPartI(fire)];
  const lines = partIILines(parts);

  it("figures the fire's line 28 from its loss columns", () => {
    expect(parts[1]?.line28).toBe(18500);
    expect(parts[0]?.line28).toBe(56750);
  });

  it("puts the short-term losses on line 29 and nets line 31", () => {
    expect(lines.line29).toEqual([
      {
        description: "Warehouse fire",
        businessLoss: 6000,
        incomeProducingLoss: 6500,
        gain: undefined,
      },
    ]);
    expect(lines.line30).toEqual({
      businessLoss: 6000,
      incomeProducingLoss: 6500,
      gain: undefined,
    });
    expect(lines.line31).toBe(-6000);
    expect(lines.line32).toBe(6500);
  });

  it("nets the long-term rows: line 39 when line 37 is not more than line 36", () => {
    expect(lines.line34.map((row) => row.description)).toEqual([
      "Meridian Yield Partners LLC",
      "Warehouse fire",
    ]);
    expect(lines.line35).toEqual({ businessLoss: 6000, incomeProducingLoss: 56750 });
    expect(lines).toMatchObject({
      line33: undefined,
      line36: 72000,
      line37: 62750,
      line38a: undefined,
      line38b: undefined,
      line39: 9250,
    });
  });

  it("sends line 39 to Form 4797 line 3 and lines 31 and 32 on", () => {
    expect(sectionBSends(sectionBTotals(parts))).toEqual({
      form4797Line3: 9250,
      ordinary: -6000,
      incomeProducingLoss: 6500,
      line35IncomeProducing: 56750,
      gap: undefined,
      waits: false,
    });
  });
});

describe("line 38: losses more than gains", () => {
  const parts = [
    businessPartI({
      description: "Flood",
      properties: [
        item({ costBasis: 10000, fairMarketValueBefore: 10000 }),
        item({ use: "income_producing", costBasis: 4000, fairMarketValueBefore: 4000 }),
        item({
          use: "income_producing",
          costBasis: 1000,
          reimbursement: 3000,
          reimbursementReceived: 3000,
          subjectToRecapture: false,
        }),
      ],
    }),
  ];
  const lines = partIILines(parts);

  it("combines line 35 (b)(i) with line 36 on 38a and copies (b)(ii) to 38b", () => {
    expect(lines).toMatchObject({
      line36: 2000,
      line37: 14000,
      line38a: -8000,
      line38b: 4000,
      line39: undefined,
    });
  });

  it("sends 38a with line 31 as the ordinary amount, and 38b to Schedule A", () => {
    expect(sectionBSends(sectionBTotals(parts))).toMatchObject({
      form4797Line3: undefined,
      ordinary: -8000,
      incomeProducingLoss: 4000,
    });
  });
});

describe("limits", () => {
  it("enters 0 on line 39 when the losses equal the gains, and sends nothing to line 3", () => {
    const parts = [
      businessPartI({
        description: "Storm",
        properties: [
          item({ costBasis: 2000, fairMarketValueBefore: 2000 }),
          item({
            costBasis: 1000,
            reimbursement: 3000,
            reimbursementReceived: 3000,
            subjectToRecapture: false,
          }),
        ],
      }),
    ];
    expect(partIILines(parts).line39).toBe(0);
    expect(sectionBSends(sectionBTotals(parts))?.form4797Line3).toBeUndefined();
  });

  it("leaves line 31 blank with only income-producing losses held 1 year or less", () => {
    const parts = [
      businessPartI({
        description: "Theft",
        properties: [item({ use: "income_producing", heldMoreThanOneYear: false })],
      }),
    ];
    expect(partIILines(parts)).toMatchObject({
      line31: undefined,
      line32: 1000,
      line36: undefined,
      line39: undefined,
    });
  });

  it("files a short-term gain in line 29 column (c), which line 31 adds", () => {
    const parts = [
      businessPartI({
        description: "Theft",
        properties: [
          item({
            heldMoreThanOneYear: false,
            costBasis: 1000,
            reimbursement: 2500,
            reimbursementReceived: 2500,
          }),
        ],
      }),
    ];
    expect(partIILines(parts)).toMatchObject({ line31: 1500 });
  });

  it("has no Part II with no Section B or C", () => {
    expect(sectionBTotals([])).toBeUndefined();
    expect(sectionBSends(undefined)).toBeUndefined();
  });

  it("holds Part II while a gain waits for the amount received", () => {
    const parts = [
      businessPartI({
        description: "Theft",
        properties: [item({ reimbursement: 5000, subjectToRecapture: false })],
      }),
    ];
    expect(sectionBTotals(parts)).toMatchObject({ waits: true, partII: undefined });
  });
});
