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
import { agTransportDeductionReduction } from "../../../../../src/state/ca/3547/deductionReduction.js";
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
});
