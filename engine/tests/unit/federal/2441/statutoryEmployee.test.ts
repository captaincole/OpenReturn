/*
 * Lines 4 and 5 for a statutory employee: "If you are filing Schedule C (Form
 * 1040) as a statutory employee, the amount shown on line 1 of the schedule"
 * (irs-2441-inst-2025::sec::lines-4-and-5::b02). The W-2's box 1 is off Form
 * 1040 line 1z, and its net profit is on Schedule 1 line 3 but is not
 * self-employment earnings. Found while fixing law audit 1040-F23.
 *
 * A single filer: a $30,000 job on line 1z, and an $80,000 statutory W-2 with
 * $10,000 of expenses ($70,000 on Schedule 1 line 3). No Schedule SE.
 */

import { describe, expect, it } from "vitest";
import type { Form2441FilingInfo } from "../../../../src/federal/2441/filingInfo.js";
import { earnedIncome } from "../../../../src/federal/2441/lines.js";

const info: Form2441FilingInfo = {
  filingStatus: "single",
  hasBusiness: true,
  qbiScheduleSEFiled: false,
  dependentCareStatutoryEmployee: { taxpayerLine1: 80000, netProfit: 70000 },
};

const lines = (line3: number) => ({ "form-1040.line.1z": 30000, "schedule-1.0.line.3": line3 });

describe("Form 2441 earned income with a statutory employee's Schedule C", () => {
  it("is line 1z plus Schedule C line 1, not the net profit", () => {
    expect(earnedIncome(lines(70000), info)).toEqual({ yours: 110000, spouse: 110000 });
  });

  it("still adds another business's profit from Schedule 1 line 3", () => {
    expect(earnedIncome(lines(73000), info)).toEqual({ yours: 113000, spouse: 113000 });
  });

  it("waits while the statutory employee's net profit waits", () => {
    const waiting = { ...info, dependentCareStatutoryEmployee: { taxpayerLine1: 80000 } };
    expect(earnedIncome(lines(70000), waiting)).toBeUndefined();
  });
});
