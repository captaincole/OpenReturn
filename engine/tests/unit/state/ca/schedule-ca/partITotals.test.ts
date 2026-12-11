/*
 * Source: 2025 Schedule CA (540), Part I lines 10, 26 and 27 (the form):
 * "Total. Add ... in column A and column C", "Subtract line 26 from line 10 in
 * columns A, B, and C" (ca-540-sched-ca-face-2025::sec::face-part-i::b05, ::b08),
 * and line 26 "Add line 11 through line 23 and line 25" (::line-26::b01).
 */

import { describe, expect, it } from "vitest";
import type { FormAccessor } from "../../../../../src/defineForm.js";
import { makeFarmFactKey, type FarmFactValue } from "../../../../../src/facts/index.js";
import { SCHEDULE_CA_BINDINGS } from "../../../../../src/state/ca/schedule-ca/bindings.js";
import type { ScheduleCaFilingInfo } from "../../../../../src/state/ca/schedule-ca/filingInfo.js";
import type { ScheduleCa } from "../../../../../src/state/ca/schedule-ca/types.js";
import { jisao, run, stated, withFacts } from "./helpers.js";

/* A walnut farm whose stated Form 5884 credit no employee fact figures: Schedule CA line 6 is a gap. */
const farm: FarmFactValue = {
  owner: "taxpayer",
  activity: "Walnuts",
  code: "111330",
  accountingMethod: "cash",
  materiallyParticipated: true,
  paymentsRequire1099: false,
  productSales: 40000,
  expenses: { laborHired: 12000, supplies: 2000 },
  employmentCredits: 2400,
  newDepreciableProperty: false,
};

describe("Schedule CA Part I totals with a gap on a line they add", () => {
  it("leave line 10 and line 27 column B and Form 540 lines 14 to 17 blank behind the line 6 gap, not the other lines' sum", () => {
    // Without the farm, jisao's own column B lines make line 27 column B an amount.
    expect(run(jisao.facts).value("schedule-ca.3.line.c27_subtractions")).toBeGreaterThan(0);
    const farmFact = stated(makeFarmFactKey("walnuts"), farm, "self_employment");
    const { gap, value, behindGapOf } = run(withFacts(jisao.facts, [farmFact]));
    const root = "schedule-ca.0.line.b6_subtractions";
    expect(gap(root)).toBe(true);
    for (const line of [
      "schedule-ca.2.line.b10_subtractions",
      "schedule-ca.3.line.c27_subtractions",
      "form-540.line.14_ca_adjustments_subtractions",
      "form-540.line.15_ca_agi_before_additions",
      "form-540.line.17_ca_agi",
    ]) {
      expect(value(line), line).toBeUndefined();
      expect(gap(line), line).toBe(false);
      expect(behindGapOf(line), line).toBe(root);
    }
  });
});

describe("Schedule CA Part I totals while a line they add waits", () => {
  it("leave line 10 and line 27 blank rather than the other lines' sum", () => {
    // The farm deducts $5,000 of depreciation and does not state California's yet: line 6 waits.
    const waiting = { ...farm, employmentCredits: undefined, expenses: { depreciation: 5000 } };
    const farmFact = stated(makeFarmFactKey("walnuts"), waiting, "self_employment");
    const { gap, value } = run(withFacts(jisao.facts, [farmFact]));
    expect(gap("schedule-ca.0.line.b6_subtractions")).toBe(false);
    expect(value("schedule-ca.0.line.b6_subtractions")).toBeUndefined();
    expect(value("schedule-ca.2.line.b10_subtractions")).toBeUndefined();
    expect(value("schedule-ca.3.line.c27_subtractions")).toBeUndefined();
    expect(value("schedule-ca.3.line.c27_additions")).toBeUndefined();
    // Form 540 lines 14 and 16 wait with line 27, and lines 15 and 17 with them.
    expect(value("form-540.line.14_ca_adjustments_subtractions")).toBeUndefined();
    expect(value("form-540.line.15_ca_agi_before_additions")).toBeUndefined();
    expect(value("form-540.line.16_ca_adjustments_additions")).toBeUndefined();
    expect(value("form-540.line.17_ca_agi")).toBeUndefined();
    // 10 December re-check: line 19 and the tax under it wait too, not $0.
    expect(value("form-540.line.18_deductions")).toBeGreaterThan(0);
    expect(value("form-540.line.19_taxable_income")).toBeUndefined();
    expect(value("form-540.line.64_total_tax")).toBeUndefined();
  });

  it("Form 540 lines 14 and 16 keep their amounts when nothing waits", () => {
    const { value } = run(jisao.facts);
    expect(value("form-540.line.14_ca_adjustments_subtractions")).toBeGreaterThan(0);
    expect(value("form-540.line.16_ca_adjustments_additions")).toBeGreaterThanOrEqual(0);
    expect(value("form-540.line.17_ca_agi")).toBeGreaterThan(0);
  });
});

describe("Schedule CA line 26 column A", () => {
  const line26 = (form: Record<string, unknown>) =>
    SCHEDULE_CA_BINDINGS["3.line.c26_federal"]?.(
      form as FormAccessor<ScheduleCa>,
      {} as ScheduleCaFilingInfo,
    );

  it("adds the Section C lines when they make Schedule 1 line 26", () => {
    const form = {
      "schedule-1.1.line.26": 900,
      "2.line.c12_federal": 400,
      "2.line.c20_federal": 500,
    };
    expect(line26(form)).toBe(900);
  });

  it("names the lines Section C copies when Schedule 1 holds another adjustment", () => {
    const result = line26({ "schedule-1.1.line.26": 900, "2.line.c12_federal": 400 }) as {
      reason: string;
    };
    expect(result.reason).toContain("lines 11 through 21, 23 and 25");
  });
});
