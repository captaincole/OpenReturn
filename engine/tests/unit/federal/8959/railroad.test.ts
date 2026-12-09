/*
 * Source: 2025 Instructions for Form 8959, lines 14 and 23
 * (irs-8959-inst-2025::sec::line-14::b01, ::line-23::b01), and the W-2 box 14
 * labels of a railroad employer
 * (irs-w2w3-inst-2025::sec::the-tax-cuts-and-jobs-act-of-2017-public-law::b13).
 */

import { describe, expect, it } from "vitest";
import type { W2FactValue } from "../../../../src/facts/index.js";
import {
  MISSING_COMPENSATION_GAP,
  MISSING_WITHHOLDING_GAP,
  isRailroadW2,
  railroadTotals,
  rrtaCompensationOf,
} from "../../../../src/federal/8959/railroad.js";

const w2 = (box14: W2FactValue["box14"], box5?: number): W2FactValue => ({
  employerName: "Test Railroad",
  employerEin: "00-0000001",
  box1: 100000,
  box2: 10000,
  box5,
  box14,
});

const railroad = (compensation: number, additionalMedicareTax?: number) =>
  w2([
    { label: "RRTA compensation", amount: compensation },
    { label: "Tier 1 tax", amount: 1000 },
    ...(additionalMedicareTax === undefined
      ? []
      : [{ label: "Additional Medicare Tax", amount: additionalMedicareTax }]),
  ]);

describe("Form 8959 railroad W-2s", () => {
  it("tells a railroad W-2 by its box 14 labels", () => {
    expect(isRailroadW2(railroad(50000))).toBe(true);
    expect(isRailroadW2(w2([{ label: "Tier 2 tax", amount: 10 }]))).toBe(true);
    expect(isRailroadW2(w2([{ label: "CA SDI", amount: 100 }], 90000))).toBe(false);
    expect(isRailroadW2(w2(undefined, 90000))).toBe(false);
  });

  it("no railroad W-2 and no Form CT-2: Part III and line 23 stay blank", () => {
    expect(railroadTotals([w2([{ label: "CA SDI", amount: 100 }], 90000)])).toEqual({
      overOneW2: false,
    });
  });

  it("line 14 and line 23 add every W-2, both spouses' on a joint return", () => {
    const totals = railroadTotals([railroad(240000, 360), railroad(90000)]);
    expect(totals.compensation).toBe(330000);
    expect(totals.additionalMedicareTax).toBe(360);
    expect(totals.overOneW2).toBe(true);
    expect(totals.compensationGap).toBeUndefined();
    expect(totals.withholdingGap).toBeUndefined();
  });

  it("reads shortened labels: RRTA comp, Add'l Medicare Tax", () => {
    const totals = railroadTotals([
      w2([
        { label: "RRTA COMP.", amount: 210000 },
        { label: "Add'l Medicare Tax", amount: 90 },
      ]),
    ]);
    expect(totals.compensation).toBe(210000);
    expect(totals.additionalMedicareTax).toBe(90);
  });

  it("a railroad W-2 with no RRTA compensation entry is a gap, not 0", () => {
    const totals = railroadTotals([w2([{ label: "Tier 1 tax", amount: 5000 }])]);
    expect(totals.compensationGap).toBe(MISSING_COMPENSATION_GAP);
    expect(totals.withholdingGap).toBe(MISSING_COMPENSATION_GAP);
  });

  it("RRTA compensation over $200,000 with no Additional Medicare Tax entry is a gap on line 23", () => {
    const totals = railroadTotals([railroad(260000)]);
    expect(totals.compensation).toBe(260000);
    expect(totals.compensationGap).toBeUndefined();
    expect(totals.withholdingGap).toBe(MISSING_WITHHOLDING_GAP);
  });

  it("RRTA compensation of $200,000 or less needs no withholding entry: line 23 is 0", () => {
    const totals = railroadTotals([railroad(200000)]);
    expect(totals.additionalMedicareTax).toBe(0);
    expect(totals.withholdingGap).toBeUndefined();
    expect(totals.overOneW2).toBe(false);
  });

  it("adds Form CT-2 line 2 to line 14 and line 3 to line 23 (employee representative)", () => {
    const totals = railroadTotals([railroad(100000)], {
      compensation: 150000,
      additionalMedicareTaxPaid: 45,
    });
    expect(totals.compensation).toBe(250000);
    expect(totals.additionalMedicareTax).toBe(45);
    expect(totals.overOneW2).toBe(false);
  });

  it("a Form CT-2 alone fills line 14", () => {
    expect(railroadTotals([], { compensation: 80000 })).toEqual({
      compensation: 80000,
      additionalMedicareTax: 0,
      compensationGap: undefined,
      withholdingGap: undefined,
      overOneW2: false,
    });
  });

  it("keeps the cents of each W-2 until the binding rounds the total", () => {
    const totals = railroadTotals([railroad(100000.4, 0.4), railroad(100000.4, 0.4)]);
    expect(totals.compensation).toBeCloseTo(200000.8, 6);
    expect(totals.additionalMedicareTax).toBeCloseTo(0.8, 6);
  });
});

describe("rrtaCompensationOf: box 14 RRTA compensation for Form 4137 line 8 and Schedule SE line 8a", () => {
  it("is 0 for an ordinary W-2", () => {
    expect(rrtaCompensationOf(w2([{ label: "CA SDI", amount: 100 }], 90000))).toBe(0);
    expect(rrtaCompensationOf(w2(undefined, 90000))).toBe(0);
  });

  it("is the uncapped amount for a railroad W-2; each form applies its own cap", () => {
    expect(rrtaCompensationOf(railroad(50000))).toBe(50000);
    expect(rrtaCompensationOf(railroad(240000, 360))).toBe(240000);
  });

  it("is undefined for a railroad W-2 with no RRTA compensation entry", () => {
    expect(rrtaCompensationOf(w2([{ label: "Tier 1 tax", amount: 1000 }]))).toBeUndefined();
  });
});
