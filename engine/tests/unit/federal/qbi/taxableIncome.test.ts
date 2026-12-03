/*
 * Law audit 8995-a-F5: taxable income before the QBI deduction is Form 1040
 * line 11a less lines 12e and 13b (irs-8995a-inst-2025::sec::specific-instructions::b01).
 * It decides the threshold tests ("If your taxable income is $197,300 or less
 * ... skip lines 4 through 12", irs-8995a-face-2025::sec::face-part-ii::b01),
 * so a gap on line 13b (employee cash tips) is the result's gap, never $0.
 */

import { describe, expect, it } from "vitest";
import {
  taxableIncomeBeforeQbi,
  taxableIncomeBeforeQbiAmount,
} from "../../../../src/federal/qbi/lines.js";
import { unsupported } from "../../../../src/types.js";

const TIPS_GAP = unsupported("Line 13b: qualified tips are not figured.");

const form = (line13b: unknown) => ({
  "form-1040.line.11a": 220000,
  "form-1040.line.12e": 15750,
  "form-1040.line.13b": line13b,
});

const noSchedule1A = {
  mustFile: { "schedule-1-a": { decisionKey: "k", value: false, derivation: undefined } },
};
const withSchedule1A = {
  mustFile: { "schedule-1-a": { decisionKey: "k", value: true, derivation: undefined } },
};

describe("8995-a-F5: taxable income before the QBI deduction", () => {
  it("a gap on line 13b is the result's gap, not $204,250", () => {
    expect(taxableIncomeBeforeQbi(form(TIPS_GAP), noSchedule1A)).toBeUndefined();
    expect(taxableIncomeBeforeQbiAmount(form(TIPS_GAP), noSchedule1A)).toEqual(TIPS_GAP);
  });

  it("subtracts line 13b: 220,000 - 15,750 - 25,000 = 179,250", () => {
    expect(taxableIncomeBeforeQbi(form(25000), withSchedule1A)).toBe(179250);
  });

  it("a blank line 13b is 0 when Schedule 1-A does not file", () => {
    expect(taxableIncomeBeforeQbi(form(undefined), noSchedule1A)).toBe(204250);
  });

  it("a blank line 13b waits while Schedule 1-A files", () => {
    expect(taxableIncomeBeforeQbi(form(undefined), withSchedule1A)).toBeUndefined();
  });

  it("a gap on line 11a or 12e is the result's gap", () => {
    const gap = unsupported("Line 12e: not figured.");
    expect(
      taxableIncomeBeforeQbiAmount({ ...form(0), "form-1040.line.12e": gap }, noSchedule1A),
    ).toEqual(gap);
  });
});
