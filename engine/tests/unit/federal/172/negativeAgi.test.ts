/*
 * A carryback year with AGI below 0 (172-F19). Line 11 is "AGI before the
 * current year NOL carryback" (the form); AGI is gross income minus the
 * deductions of section 62(a), so it can be below 0. A 2023 year with
 * -$10,000 of AGI, a $50,000 section 1202 exclusion and $10,000 of medical
 * expenses (all deducted on Schedule A, the 7.5% floor of a negative AGI being
 * 0): line 13 is $40,000, line 16 $3,000, line 18 $3,000.
 */

import { describe, expect, it } from "vitest";
import {
  getNolCarrybackYear,
  makeNolCarrybackYearFactKey,
  type NolCarrybackYearValue,
} from "../../../../src/facts/index.js";
import { itemizedAdjustment } from "../../../../src/federal/172/partII.js";

const year2023: NolCarrybackYearValue = {
  taxableIncome: -25000,
  filedJointly: false,
  section1202Exclusion: 50000,
  agiAdjustment: 0,
  itemized: true,
  agi: -10000,
  medicalBeforeLimit: 10000,
  medicalAfterLimit: 10000,
};

describe("a carryback year with AGI below 0", () => {
  it("is read, not dropped", () => {
    const facts = [{ key: makeNolCarrybackYearFactKey(2023), value: year2023, category: "other" }];
    expect(getNolCarrybackYear(facts, 2023)).toEqual(year2023);
  });

  it("refigures the medical deduction from line 13", () => {
    const lines = itemizedAdjustment(year2023, 50000);
    expect(lines).toMatchObject({ line11: -10000, line13: 40000, line16: 3000, line17: 7000 });
    expect(lines.line18).toBe(3000);
  });

  it("a modified AGI still below 0 takes no floor below 0", () => {
    const lines = itemizedAdjustment({ ...year2023, section1202Exclusion: 5000 }, 5000);
    expect(lines.line13).toBe(-5000);
    expect(lines.line16).toBe(0);
    expect(lines.line17).toBe(10000);
    expect(lines.line30).toBe(0);
  });
});
