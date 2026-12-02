/*
 * The part of a business's qualified tips that Schedule 1-A line 13 deducts,
 * which its QBI leaves out (src/federal/schedule-1-a/results.ts, decision
 * schedule-1-a-3; irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b02),
 * and the QBI that takes it off (src/federal/qbi/lines.ts, businessQbi).
 */

import { describe, expect, it } from "vitest";
import type { QbiBusiness } from "../../../../src/federal/qbi/filingInfo.js";
import { businessQbi } from "../../../../src/federal/qbi/lines.js";
import type { BusinessTipInput } from "../../../../src/federal/schedule-1-a/filingInfo.js";
import {
  tipsDeductedForBusiness,
  type Schedule1AResultInfo,
} from "../../../../src/federal/schedule-1-a/results.js";

const PHOTOS = "business.photos";

// The luan scenario's business: net profit $36,342, other deductions $2,568, $2,640 of tips.
const photos: BusinessTipInput = {
  businessKey: PHOTOS,
  netProfit: 36342,
  otherDeductions: 2568,
  tips: 2640,
};

const files = (businessTips?: BusinessTipInput[]): Schedule1AResultInfo => ({
  mustFile: {
    "schedule-1-a": { decisionKey: "d", value: true, derivation: undefined },
  },
  schedule1A: { businessTips },
});

const lines = (line6: number | undefined, line13: number | undefined) => ({
  "schedule-1-a.0.line.6_total_qualified_tips": line6,
  "schedule-1-a.0.line.13_qualified_tips_deduction": line13,
});

describe("the tips line 13 deducts for one business", () => {
  it("is its column (j) share of line 13 when the limit and the phase-out cut line 6 (luan)", () => {
    const share = tipsDeductedForBusiness(PHOTOS, lines(26621, 23700), files([photos]));
    expect(share).toBeCloseTo((23700 * 2640) / 26621, 6);
    expect(share).toBeCloseTo(2350.32, 2);
  });

  it("is all of its column (j) when line 13 takes all of line 6", () => {
    expect(tipsDeductedForBusiness(PHOTOS, lines(9000, 9000), files([photos]))).toBe(2640);
  });

  it("is only the tips the net income limitation allows (column (j), not column (i))", () => {
    const thin = { ...photos, netProfit: 3000, otherDeductions: 212, tips: 3000 };
    expect(tipsDeductedForBusiness(PHOTOS, lines(2788, 2788), files([thin]))).toBe(2788);
  });

  it("is 0 when line 13 is fully phased out", () => {
    expect(tipsDeductedForBusiness(PHOTOS, lines(26621, 0), files([photos]))).toBe(0);
  });

  it("is 0 for a business with no qualified tips, and when Schedule 1-A does not file", () => {
    expect(tipsDeductedForBusiness("business.other", lines(26621, 23700), files([photos]))).toBe(0);
    expect(tipsDeductedForBusiness(PHOTOS, {}, {})).toBe(0);
    const notFiled: Schedule1AResultInfo = {
      mustFile: { "schedule-1-a": { decisionKey: "d", value: false, derivation: undefined } },
    };
    expect(tipsDeductedForBusiness(PHOTOS, {}, notFiled)).toBe(0);
  });

  it("waits while line 13 is blank or a row of the worksheet waits", () => {
    expect(
      tipsDeductedForBusiness(PHOTOS, lines(26621, undefined), files([photos])),
    ).toBeUndefined();
    expect(tipsDeductedForBusiness(PHOTOS, {}, files(undefined))).toBeUndefined();
  });
});

describe("a business's QBI leaves out its deducted tips (Form 8995 line 1(c))", () => {
  const business: QbiBusiness = {
    factKey: PHOTOS,
    kind: "business",
    owner: "taxpayer",
    name: "Halvorsen Frames",
    netProfit: 36342,
    ownersOnlyBusiness: true,
  };
  const form = { ...lines(26621, 23700), "schedule-se.0.line.13": 2568 };

  it("is net profit less the deductible SE tax and the share line 13 deducts (luan: 31,424)", () => {
    const qbi = businessQbi(form, { ...files([photos]), qbiScheduleSEFiled: true }, business);
    expect(qbi).toBeCloseTo(36342 - 2568 - (23700 * 2640) / 26621, 6);
  });

  it("keeps every dollar when Schedule 1-A has no tips of the business", () => {
    expect(businessQbi(form, { qbiScheduleSEFiled: true }, business)).toBe(36342 - 2568);
  });
});
