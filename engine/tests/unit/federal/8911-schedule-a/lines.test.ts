/*
 * Schedule A (Form 8911) lines 8–21 from the published examples (IRS
 * Publications 6027 and 6029) and limit tests that need no source.
 */

import { describe, expect, it } from "vitest";
import {
  BUSINESS_LIMIT_PER_ITEM,
  PERSONAL_LIMIT_PER_ITEM,
  businessUsePercentage,
  constructionBeforePwaRules,
  scheduleALines,
  type ScheduleAInputs,
} from "../../../../src/federal/8911-schedule-a/lines.js";
import { partITotals, scheduleATotal } from "../../../../src/federal/8911/lines.js";

const personal = (cost: number): ScheduleAInputs => ({
  cost,
  businessUsePercent: 0,
  line13: false,
  line17: true,
});

const business = (cost: number, line13: boolean): ScheduleAInputs => ({
  cost,
  businessUsePercent: 100,
  line13,
  line17: false,
});

describe("Schedule A (Form 8911), published examples", () => {
  /*
   * Publication 6027 (10-2024): a home charger $1,500 with labor, a $500 wall
   * mount and $1,000 of panel and wiring for the charger only. "30% of the sum
   * ... is $900, and since it's less than the $1,000 credit limit per single
   * item ... the allowable credit amount is $900."
   */
  it("Publication 6027, the home charger: $3,000 → $900", () => {
    const lines = scheduleALines(personal(1500 + 500 + 1000));
    expect(lines.line8).toBe(3000);
    expect(lines.line9).toBe(0);
    expect(lines.line10).toBe(0);
    expect(lines.line11).toBeUndefined();
    expect(lines.line13).toBeUndefined();
    expect(lines.line16).toBeUndefined();
    expect(lines.line17).toBe(true);
    expect(lines.line18).toBe(3000);
    expect(lines.line19).toBe(900);
    expect(lines.line21).toBe(900);
  });

  /*
   * Publication 6029: 60 charging ports, each a single item of $25,000, a
   * $1,000 pedestal share, $833.33 of panel and wiring and $666.67 of the
   * charge management system. With PWA: "30% of the sum of these items is a
   * credit value of $8,250 ... a total credit of $495,000".
   */
  it("Publication 6029, the school buses: $27,500 per port with PWA → $8,250; 60 ports → $495,000", () => {
    const lines = scheduleALines(business(25000 + 1000 + 833.33 + 666.67, true));
    expect(lines.line8).toBe(27500);
    expect(lines.line9).toBe(100);
    expect(lines.line10).toBe(27500);
    expect(lines.line11).toBe(0);
    expect(lines.line12).toBe(27500);
    expect(lines.line13).toBe(true);
    expect(lines.line14).toBe(8250);
    expect(lines.line16).toBe(8250);
    expect(lines.line17).toBeUndefined();
    expect(lines.line18).toBeUndefined();
    const line1 = scheduleATotal(Array.from({ length: 60 }, () => lines.line16));
    expect(line1).toBe(495000);
    expect(partITotals(line1, undefined).line3).toBe(495000);
  });
});

describe("Schedule A (Form 8911), limits", () => {
  it("the personal part never passes $1,000 per item (line 20)", () => {
    expect(scheduleALines(personal(10000)).line21).toBe(PERSONAL_LIMIT_PER_ITEM);
    // 30% of $3,333 is $999.90, $1,000 rounded; $3,334 is just over.
    expect(scheduleALines(personal(3333)).line19).toBe(1000);
    expect(scheduleALines(personal(3334)).line21).toBe(1000);
    expect(scheduleALines(personal(3300)).line21).toBe(990);
  });

  it("the business part is 6% without PWA, 30% with, and never passes $100,000 per item (line 15)", () => {
    expect(scheduleALines(business(50000, false)).line16).toBe(3000);
    expect(scheduleALines(business(50000, true)).line16).toBe(15000);
    const big = scheduleALines(business(400000, true));
    expect(big.line14).toBe(120000);
    expect(big.line16).toBe(BUSINESS_LIMIT_PER_ITEM);
    // 6% reaches the limit only above $1,666,667.
    expect(scheduleALines(business(1666666, false)).line16).toBe(100000);
    expect(scheduleALines(business(2000000, false)).line16).toBe(BUSINESS_LIMIT_PER_ITEM);
  });

  it("a mixed-use item splits the cost: line 10 business, line 18 the rest, and they add to line 8", () => {
    const lines = scheduleALines({
      cost: 5000,
      businessUsePercent: 40,
      line13: false,
      line17: true,
    });
    expect(lines.line10).toBe(2000);
    expect(lines.line14).toBe(120);
    expect(lines.line18).toBe(3000);
    expect(lines.line21).toBe(900);
    expect(lines.line10 + (lines.line18 ?? 0)).toBe(lines.line8);
  });

  it("section 179 reduces the business part only (line 12), never below 0", () => {
    const lines = scheduleALines({
      cost: 5000,
      businessUsePercent: 40,
      section179Deduction: 500,
      line13: true,
      line17: true,
    });
    expect(lines.line11).toBe(500);
    expect(lines.line12).toBe(1500);
    expect(lines.line14).toBe(450);
    expect(lines.line18).toBe(3000);
    const over = scheduleALines({ ...business(1000, true), section179Deduction: 1500 });
    expect(over.line12).toBe(0);
    expect(over.line16).toBe(0);
  });

  it("line 9 for a change of use: the percentage times the months, divided by 12, two places", () => {
    expect(businessUsePercentage(60, 6)).toBe(30);
    expect(businessUsePercentage(60)).toBe(60);
    expect(businessUsePercentage(40, 5)).toBe(16.67);
    const lines = scheduleALines({
      cost: 4000,
      businessUsePercent: 100,
      businessUseMonths: 3,
      line13: false,
      line17: true,
    });
    expect(lines.line9).toBe(25);
    expect(lines.line10).toBe(1000);
    expect(lines.line18).toBe(3000);
    // Line 10 multiplies the printed line 9: $6,000 × 16.67% = $1,000.20 → $1,000.
    const months = scheduleALines({
      cost: 6000,
      businessUsePercent: 40,
      businessUseMonths: 5,
      line13: false,
      line17: true,
    });
    expect(months.line10).toBe(1000);
    expect(months.line18).toBe(5000);
  });

  it("line 10 at zero skips lines 11 through 16; 100% business use stops at line 16", () => {
    const personalOnly = scheduleALines(personal(2000));
    expect(personalOnly.line12).toBeUndefined();
    expect(personalOnly.line14).toBeUndefined();
    const allBusiness = scheduleALines({ ...business(4000, false), line17: true });
    expect(allBusiness.line17).toBeUndefined();
    expect(allBusiness.line21).toBeUndefined();
  });

  it("line 17 'No' stops: no personal part", () => {
    const lines = scheduleALines({
      cost: 5000,
      businessUsePercent: 40,
      line13: false,
      line17: false,
    });
    expect(lines.line17).toBe(false);
    expect(lines.line16).toBe(120);
    expect(lines.line18).toBeUndefined();
    expect(lines.line21).toBeUndefined();
  });

  it("a waiting answer leaves its lines blank and the others figured", () => {
    const noPwa = scheduleALines({
      cost: 5000,
      businessUsePercent: 40,
      line13: undefined,
      line17: true,
    });
    expect(noPwa.line12).toBe(2000);
    expect(noPwa.line13).toBeUndefined();
    expect(noPwa.line14).toBeUndefined();
    expect(noPwa.line21).toBe(900);
    const noHome = scheduleALines({ ...personal(5000), line17: undefined });
    expect(noHome.line17).toBeUndefined();
    expect(noHome.line18).toBeUndefined();
  });

  it("line 13 is Yes with no test only when construction began before January 29, 2023", () => {
    expect(constructionBeforePwaRules("2023-01-28")).toBe(true);
    expect(constructionBeforePwaRules("2023-01-29")).toBe(false);
    expect(constructionBeforePwaRules(undefined)).toBe(false);
  });
});
