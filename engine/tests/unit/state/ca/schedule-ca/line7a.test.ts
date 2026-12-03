/*
 * Source: 2025 Schedule CA (540) instructions, line 7a: use Schedule D (540)
 * for "Pass-through gain or loss from partnerships, fiduciaries, S
 * corporations, or LLCs" and "Capital gain from children ... For more
 * information, get form FTB 3803" (ca-540-sched-ca-inst-2025::sec::line-7a-capital-gain-or-loss::b01, ::b02);
 * Schedule D (540) line 2: "Combine gain(s) and loss(es) from all California
 * Schedule(s) K-1" (ca-540-sched-d-inst-2025::sec::line-2-net-gain-or-loss-shown-on-california-schedule-s-k-1-100s-541-565-and-568::b01).
 */

import { describe, expect, it } from "vitest";
import { adjustment, scheduleDCaFigures } from "../../../../../src/state/ca/schedule-d-ca/lines.js";
import { scheduleDCaAdjustment } from "../../../../../src/state/ca/schedule-ca/capitalGain.js";
import type { ScheduleCaFilingInfo } from "../../../../../src/state/ca/schedule-ca/filingInfo.js";

/* One stock sale: $20,000 for stock with a $15,000 federal basis and a $16,000 California basis. */
const SALE = { description: "100 sh Z Co", salesPrice: 20000, basis: 16000, adjusted: false };

describe("Schedule D (540) line 2: a K-1's California capital gain", () => {
  it("counts the $10,000 K-1 gain in line 11, so line 12a takes only the basis difference", () => {
    const figures = scheduleDCaFigures({
      sales: [SALE],
      capitalGainDistributions: undefined,
      californiaCarryover: undefined,
      californiaCarryoverMissing: false,
      filingStatus: "single",
      passThroughGain: 10000,
    });
    expect(figures.line2Gain).toBe(10000);
    expect(figures.line11).toBe(14000);
    // Federal line 7a: the $5,000 sale gain and the $10,000 K-1 gain.
    expect(adjustment(15000, figures.line11!)).toEqual({ line12a: 1000, line12b: undefined });
  });

  it("puts a K-1 loss in column (d) and waits while a K-1's gain is not stated", () => {
    const base = {
      sales: [SALE],
      capitalGainDistributions: undefined,
      californiaCarryover: undefined,
      californiaCarryoverMissing: false,
      filingStatus: "single" as const,
    };
    expect(scheduleDCaFigures({ ...base, passThroughGain: -2500 }).line2Loss).toBe(2500);
    expect(scheduleDCaFigures({ ...base, passThroughWaits: true }).line11).toBeUndefined();
  });
});

describe("Schedule CA line 7a with a child's capital gain distributions", () => {
  it("is a gap, as line 8z is, rather than Schedule D (540) line 12a", () => {
    const info = {
      mustFile: { "schedule-d-ca": { value: true } },
      scheduleDCaFigures: { gap: undefined },
      childIncomeLine8z: {
        kind: "figured",
        childCapitalGainDistributions: true,
        federalLine12: 0,
      },
    } as unknown as ScheduleCaFilingInfo;
    const result = scheduleDCaAdjustment({ "schedule-d-ca.3.line.12a": 2000 }, info, "12a", "x");
    expect(result).toMatchObject({ ok: false, unsupported: true });
  });
});
