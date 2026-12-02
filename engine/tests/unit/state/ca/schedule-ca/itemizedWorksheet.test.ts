/*
 * Schedule CA (540) Part II line 29, the Itemized Deductions Worksheet
 * (state/ca/schedule-ca/itemizedWorksheet.ts,
 * ca-540-sched-ca-inst-2025::sec::itemized-deductions-worksheet::b01).
 * Worksheet line 2 takes the gambling losses on Schedule A line 16 out of
 * the deductions the limitation reduces.
 */

import { describe, expect, it } from "vitest";
import {
  caItemizedLine29,
  gamblingLossesOnScheduleALine16,
  itemizedDeductionsWorksheet,
} from "../../../../../src/state/ca/schedule-ca/itemizedWorksheet.js";

/* A single filer $100,000 over the $252,203 threshold: worksheet line 8 is $6,000. */
const base = {
  line28: 50000,
  federalAgi: 352203,
  threshold: 252203,
  scheduleALine4: undefined,
  scheduleALine9: undefined,
  scheduleALine15: undefined,
  scheduleALine16: undefined,
  gamblingLossesOnLine16: 0,
};

describe("the Itemized Deductions Worksheet", () => {
  it("takes the smaller of 80% of line 3 and 6% of the AGI over the threshold", () => {
    // Line 3 50,000; line 4 40,000; line 8 6,000; line 10 44,000.
    expect(itemizedDeductionsWorksheet(base)).toBe(44000);
  });

  it("leaves Schedule A lines 4, 9 and 15 out of line 3", () => {
    // Line 2 45,000; line 3 5,000; line 4 4,000 < line 8 6,000; line 10 46,000.
    const input = { ...base, scheduleALine4: 20000, scheduleALine9: 15000, scheduleALine15: 10000 };
    expect(itemizedDeductionsWorksheet(input)).toBe(46000);
  });

  it("leaves the gambling losses on Schedule A line 16 out of line 3", () => {
    // Line 16 $47,000 of gambling losses: line 3 3,000; line 4 2,400; line 10 47,600.
    const input = { ...base, scheduleALine16: 47000, gamblingLossesOnLine16: 47000 };
    expect(itemizedDeductionsWorksheet(input)).toBe(47600);
  });

  it("keeps the other entries of line 16 in line 3", () => {
    /*
     * Line 16 $10,000: $4,000 gambling, $6,000 impairment-related expenses.
     * Line 2 4,000; line 3 46,000; line 4 36,800; line 8 6,000; line 10 44,000.
     */
    const input = { ...base, scheduleALine16: 10000, gamblingLossesOnLine16: 4000 };
    expect(itemizedDeductionsWorksheet(input)).toBe(44000);
  });

  it("returns line 1 when line 3 is zero (the worksheet's first stop)", () => {
    const input = { ...base, scheduleALine16: 50000, gamblingLossesOnLine16: 50000 };
    expect(itemizedDeductionsWorksheet(input)).toBe(50000);
  });

  it("leaves line 29 blank when Schedule A line 16 is a gap", () => {
    const input = { ...base, scheduleALine16: { unsupported: "a gap" } };
    expect(itemizedDeductionsWorksheet(input)).toBeUndefined();
  });

  it("is line 28 at or under the filing-status threshold", () => {
    const input = { ...base, federalAgi: 252203, filingStatus: "single" as const };
    expect(caItemizedLine29(input)).toBe(50000);
  });
});

describe("the gambling losses on Schedule A line 16", () => {
  it("is the losses up to the winnings on Schedule 1 line 8b", () => {
    expect(gamblingLossesOnScheduleALine16(12000, 9000)).toBe(9000);
    expect(gamblingLossesOnScheduleALine16(4000, 9000)).toBe(4000);
  });

  it("is 0 with no losses or no winnings", () => {
    expect(gamblingLossesOnScheduleALine16(undefined, 9000)).toBe(0);
    expect(gamblingLossesOnScheduleALine16(4000, undefined)).toBe(0);
  });
});
