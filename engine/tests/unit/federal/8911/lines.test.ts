/*
 * Form 8911 lines: Part I totals and the tax limit of Part II. The Schedule A
 * (Form 8911) examples and limits are in tests/unit/federal/8911-schedule-a/.
 */

import { describe, expect, it } from "vitest";
import {
  netRegularTax,
  partITotals,
  personalCreditLines,
  scheduleATotal,
} from "../../../../src/federal/8911/lines.js";

describe("Form 8911, Parts I and II", () => {
  it("lines 1 and 4 add the Schedules A; blank with none", () => {
    expect(scheduleATotal([150, 6420])).toBe(6570);
    expect(scheduleATotal([undefined, 1000])).toBe(1000);
    expect(scheduleATotal([])).toBeUndefined();
  });

  it("line 3 is line 1 plus line 2; a K-1 credit alone fills lines 2 and 3", () => {
    expect(partITotals(3000, 1200.4)).toEqual({ line1: 3000, line2: 1200, line3: 4200 });
    expect(partITotals(undefined, 800)).toEqual({ line1: undefined, line2: 800, line3: 800 });
    expect(partITotals(undefined, undefined).line3).toBeUndefined();
  });

  it("line 7 is line 5 less line 6c, never below 0", () => {
    expect(netRegularTax(10000, 95, 2200)).toMatchObject({ line6c: 2295, line7: 7705 });
    expect(netRegularTax(1000, undefined, 2200).line7).toBe(0);
    expect(netRegularTax(1000, undefined, undefined).line6c).toBe(0);
  });

  it("line 10 is the smaller of line 4 and line 9, blank when line 9 is 0", () => {
    expect(personalCreditLines(1624, 30312, 23002)).toEqual({ line9: 7310, line10: 1624 });
    expect(personalCreditLines(1624, 23712, 23002)).toEqual({ line9: 710, line10: 710 });
    expect(personalCreditLines(1624, 23002, 23002)).toEqual({ line9: 0, line10: undefined });
    expect(personalCreditLines(1624, 20000, 23002)).toEqual({ line9: 0, line10: undefined });
  });
});
