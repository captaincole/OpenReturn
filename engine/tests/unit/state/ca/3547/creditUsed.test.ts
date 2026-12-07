/*
 * FTB 3547's credit offered to Schedule P (540) (state/ca/3547/creditUsed.ts)
 * and the Schedule CA (540) amounts (deductionReduction.ts), from a filing
 * info built by hand: the return gaps and the $5,000,000 edge.
 */

import { describe, expect, it } from "vitest";
import {
  agTransportCreditOffered,
  agTransportReturnGap,
} from "../../../../../src/state/ca/3547/creditUsed.js";
import {
  agTransportCharitableGap,
  agTransportDeductionReduction,
} from "../../../../../src/state/ca/3547/deductionReduction.js";
import type { Form3547FilingInfo } from "../../../../../src/state/ca/3547/filingInfo.js";

const ok = (value: boolean) => ({ ok: true as const, value, rule: "t", triggeredByFactKeys: [] });

function infoOf(overrides: Partial<Form3547FilingInfo> = {}, forms: string[] = ["form-540"]) {
  const mustFile = Object.fromEntries(
    ["form-3547", ...forms].map((formId) => [formId, ok(true)]),
  ) as unknown as Form3547FilingInfo["mustFile"];
  return {
    mustFile,
    agTransportCosts: 14800,
    agTransportDeductedOn: "schedule_c",
    agTransportThroughSmllc: false,
    agTransportPassThroughRows: [{ factKey: "k", entityName: "A", entityId: "1", credit: 1150.4 }],
    agTransportCarryover: 2300,
    ...overrides,
  } as Form3547FilingInfo;
}

const readTax = (line35: number | undefined) => (fieldId: string) =>
  fieldId === "form-540.line.35_total_tax_after_credits" ? line35 : undefined;

const reasonOf = (result: unknown) => (result as { reason?: string } | undefined)?.reason ?? "";

describe("FTB 3547 credit offered to Schedule P (540)", () => {
  it("is line 6 on a Form 540 return", () => {
    expect(agTransportCreditOffered(readTax(8391), infoOf())).toBe(10850);
  });

  it("is 0 with no FTB 3547 or a line 6 of 0", () => {
    const none = { mustFile: {} } as Form3547FilingInfo;
    expect(agTransportCreditOffered(readTax(8391), none)).toBe(0);
    const zero = infoOf({
      agTransportCosts: 0,
      agTransportPassThroughRows: [],
      agTransportCarryover: 0,
    });
    expect(agTransportCreditOffered(readTax(8391), zero)).toBe(0);
  });

  it("waits while an amount or Form 540 line 35 waits", () => {
    expect(
      agTransportCreditOffered(readTax(8391), infoOf({ agTransportCarryover: undefined })),
    ).toBeUndefined();
    expect(agTransportCreditOffered(readTax(undefined), infoOf())).toBeUndefined();
  });

  it("is a gap above $5,000,000 of line 35, and not at it", () => {
    expect(agTransportCreditOffered(readTax(5_000_000), infoOf())).toBe(10850);
    expect(reasonOf(agTransportCreditOffered(readTax(5_000_001), infoOf()))).toContain(
      "$5,000,000",
    );
  });

  it("is a gap on Form 540NR, without Form 540, and through a disregarded SMLLC", () => {
    expect(reasonOf(agTransportReturnGap(infoOf({}, ["form-540nr"])))).toContain("Form 540NR");
    expect(reasonOf(agTransportReturnGap(infoOf({}, [])))).toContain("Form 541");
    expect(reasonOf(agTransportReturnGap(infoOf({ agTransportThroughSmllc: true })))).toContain(
      "single member LLC",
    );
    expect(agTransportReturnGap(infoOf())).toBeUndefined();
  });
});

describe("FTB 3547 deduction reduction on Schedule CA (540) column C", () => {
  it("puts line 2 on the line of the stated schedule and line 3 on line 5", () => {
    const onC = infoOf();
    expect(agTransportDeductionReduction(onC, "line3")).toBe(7400);
    expect(agTransportDeductionReduction(onC, "line6")).toBe(0);
    expect(agTransportDeductionReduction(onC, "line5")).toBe(1150);
    const onF = infoOf({ agTransportDeductedOn: "schedule_f" });
    expect(agTransportDeductionReduction(onF, "line3")).toBe(0);
    expect(agTransportDeductionReduction(onF, "line6")).toBe(7400);
    const none = infoOf({ agTransportDeductedOn: "not_deducted" });
    expect(agTransportDeductionReduction(none, "line3")).toBe(0);
    expect(agTransportDeductionReduction(none, "line6")).toBe(0);
  });

  it("is 0 with no FTB 3547 and waits while the lines wait", () => {
    expect(agTransportDeductionReduction({ mustFile: {} } as Form3547FilingInfo, "line3")).toBe(0);
    expect(
      agTransportDeductionReduction(infoOf({ agTransportCosts: undefined }), "line3"),
    ).toBeUndefined();
    expect(
      agTransportDeductionReduction(infoOf({ agTransportDeductedOn: undefined }), "line6"),
    ).toBeUndefined();
  });

  it("the two together equal line 4, the amount the instructions name", () => {
    const info = infoOf();
    const total =
      (agTransportDeductionReduction(info, "line3") ?? 0) +
      (agTransportDeductionReduction(info, "line5") ?? 0) +
      (agTransportDeductionReduction(info, "line6") ?? 0);
    expect(total).toBe(8550);
  });

  it("returns 0 on line 5 when California K-1 col (c) is stated on a non-FTB 3801 return (3547-F3)", () => {
    const withK1 = { ...infoOf(), caK1ScheduleEAdjustment: 1150 } as Form3547FilingInfo;
    expect(agTransportDeductionReduction(withK1, "line5")).toBe(0);
    const withZeroK1 = { ...infoOf(), caK1ScheduleEAdjustment: 0 } as Form3547FilingInfo;
    expect(agTransportDeductionReduction(withZeroK1, "line5")).toBe(0);
    const withNegativeK1 = { ...infoOf(), caK1ScheduleEAdjustment: -500 } as Form3547FilingInfo;
    expect(agTransportDeductionReduction(withNegativeK1, "line5")).toBe(0);
  });

  it("returns 0 on lines 3 and 6 and reports a charitable gap when own costs were deducted on Schedule A (3547-F3)", () => {
    const onA = infoOf({ agTransportDeductedOn: "schedule_a" });
    expect(agTransportDeductionReduction(onA, "line3")).toBe(0);
    expect(agTransportDeductionReduction(onA, "line6")).toBe(0);
    const gap = agTransportCharitableGap(onA);
    expect(gap?.unsupported).toBe(true);
    expect(gap?.assumedNone).toBeUndefined();
    expect(reasonOf(gap)).toContain("FTB 3547");
    expect(
      agTransportCharitableGap(
        infoOf({ agTransportDeductedOn: "schedule_a", agTransportCosts: 0 }),
      ),
    ).toBeUndefined();
    expect(agTransportCharitableGap(infoOf())).toBeUndefined();
  });

  it("flags a prior-year SMLLC carryover as a return gap citing R&TC 17039(g)(2) (3547-F4)", () => {
    const gap = agTransportReturnGap(infoOf({ agTransportCarryoverThroughSmllc: true }));
    expect(reasonOf(gap)).toContain("single member LLC");
    expect(reasonOf(gap)).toContain("s17039::g-2");
  });
});
