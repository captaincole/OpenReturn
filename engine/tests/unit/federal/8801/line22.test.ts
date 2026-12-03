/*
 * Form 8801 line 22 (law audit 8801-F2): a part that waits or is a gap is
 * never added as $0.
 */

import { describe, expect, it } from "vitest";
import { line22Of, type Form8801CreditInfo } from "../../../../src/federal/8801/credit.js";

/*
 * irs-8801-inst-2025::sec::line-22::b01: Form 1040 line 16 plus Schedule 2 line
 * 1z, less Form 1040 line 19 and Schedule 3 lines 1 through 6z. A part that
 * waits leaves line 22 blank; a part that is a gap makes it a gap.
 */
describe("8801-F2: line 22 never adds a wait or a gap as $0", () => {
  const form = { "form-1040.line.16": 20_000, "schedule-2.0.line.1z_total_lines_1a_through_1y": 0 };

  it("waits while Schedule 8812 files with an answer missing and Form 1040 line 19 is blank", () => {
    const info = {
      filingStatus: "single",
      mustFile: { "schedule-8812": { value: true } },
      missingInputs: { "schedule-8812": ["dependent.child"] },
    } as unknown as Form8801CreditInfo;
    expect(line22Of(form, info)).toBeUndefined();
    expect(line22Of({ ...form, "form-1040.line.19": 2_200 }, info)).toBe(17_800);
  });

  it("waits while the foreign taxes wait", () => {
    const info = {
      filingStatus: "single",
      mustFile: {},
      foreignTax: { sources: [], election: false, categories: [], taxesWaiting: true },
    } as unknown as Form8801CreditInfo;
    expect(line22Of(form, info)).toBeUndefined();
  });

  it("a Form 4255 gap on Schedule 2 line 1z is a gap on line 22", () => {
    const info = {
      filingStatus: "single",
      mustFile: { "form-4255": { value: true } },
      form4255Gap: "Form 4255 recapture the engine cannot figure.",
    } as unknown as Form8801CreditInfo;
    expect(line22Of(form, info)).toMatchObject({ unsupported: true });
  });
});
