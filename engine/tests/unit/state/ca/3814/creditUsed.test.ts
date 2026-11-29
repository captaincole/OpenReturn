/*
 * FTB 3814's credit offered and used (creditUsed.ts) and the deduction
 * reduction (deductionReduction.ts), on filing info built by hand: the gaps a
 * whole return reaches only with rare facts.
 */

import { describe, expect, it } from "vitest";
import {
  freshFruitA2Count,
  freshFruitCreditOffered,
  freshFruitCreditUsed,
  freshFruitLines,
  type Info,
} from "../../../../../src/state/ca/3814/creditUsed.js";
import {
  freshFruitCharitableGap,
  freshFruitDeductionReduction,
} from "../../../../../src/state/ca/3814/deductionReduction.js";
import type { Form3814FilingInfo } from "../../../../../src/state/ca/3814/filingInfo.js";

const filed = (formIds: string[]) =>
  Object.fromEntries(formIds.map((formId) => [formId, { value: true, rule: "test" }]));

function info(overrides: Partial<Form3814FilingInfo> = {}, forms = ["form-3814", "form-540"]) {
  return {
    mustFile: filed(forms),
    freshFruitDonations: [{ factKey: "a", qualifiedValue: 10000 }],
    freshFruitPassThroughRows: [],
    freshFruitCarryover: 0,
    freshFruitDeductedOn: "schedule_f",
    ...overrides,
  } as unknown as Info;
}

const taxOf = (line35: number) => (fieldId: string) =>
  fieldId === "form-540.line.35_total_tax_after_credits" ? line35 : undefined;

const reasonOf = (result: unknown) => (result as { reason?: string } | undefined)?.reason ?? "";

describe("FTB 3814 credit offered", () => {
  it("is 0 with no FTB 3814", () => {
    expect(freshFruitCreditOffered(taxOf(9000), info({}, ["form-540"]))).toBe(0);
    expect(freshFruitA2Count(taxOf(9000), info({}, ["form-540"]))).toBe(0);
  });

  it("is line 5 under the $5,000,000 limit", () => {
    expect(freshFruitCreditOffered(taxOf(9000), info())).toBe(1500);
    expect(freshFruitA2Count(taxOf(9000), info())).toBe(1);
  });

  it("is a gap above $5,000,000 of tax, and $5,000,000 itself is not over", () => {
    expect(reasonOf(freshFruitCreditOffered(taxOf(5_000_001), info()))).toContain("$5,000,000");
    expect(freshFruitCreditOffered(taxOf(5_000_000), info())).toBe(1500);
  });

  it("waits for Form 540 line 35", () => {
    expect(freshFruitCreditOffered(() => undefined, info())).toBeUndefined();
  });

  it("is a gap on Form 540NR and on a return with no Form 540", () => {
    const nonresident = info({}, ["form-3814", "form-540nr"]);
    expect(reasonOf(freshFruitCreditOffered(taxOf(9000), nonresident))).toContain("540NR");
    expect(reasonOf(freshFruitCreditOffered(taxOf(9000), info({}, ["form-3814"])))).toContain(
      "only against Form 540",
    );
  });

  it("is 0 with a line 5 of 0", () => {
    const empty = info({ freshFruitDonations: [] });
    expect(freshFruitCreditOffered(taxOf(9000), empty)).toBe(0);
  });
});

describe("FTB 3814 credit used", () => {
  it("reads Schedule P (540) line 6 column (b)", () => {
    const read = (fieldId: string) =>
      fieldId === "schedule-p.2.part3.6_credit_used_col_b" ? 1200 : taxOf(9000)(fieldId);
    const withP = info({}, ["form-3814", "form-540", "schedule-p"]);
    expect(freshFruitCreditUsed(read, withP)).toBe(1200);
  });

  it("is a gap when Schedule P (540) does not file", () => {
    expect(reasonOf(freshFruitCreditUsed(taxOf(9000), info()))).toContain("Schedule P (540)");
  });
});

describe("FTB 3814 lines from the filing info", () => {
  it("adds the rows, the K-1 credits and the carryover", () => {
    const lines = freshFruitLines(
      info({
        freshFruitDonations: [
          { factKey: "a", qualifiedValue: 999.5 },
          { factKey: "b", qualifiedValue: 0.4 },
        ],
        freshFruitPassThroughRows: [{ factKey: "k", credit: 50.5 }],
        freshFruitCarryover: 25,
      }),
    );
    expect(lines).toEqual({ line1: 1000, line2: 150, line3: 51, line4: 25, line5: 226 });
  });

  it("waits while a row's value waits", () => {
    expect(freshFruitLines(info({ freshFruitDonations: [{ factKey: "a" }] }))).toBeUndefined();
  });
});

describe("FTB 3814 deduction reduction", () => {
  it("Schedule F reduces line 6 by line 2; Schedule C line 3; the K-1 credit line 5", () => {
    const farm = info({ freshFruitPassThroughRows: [{ factKey: "k", credit: 80 }] });
    expect(freshFruitDeductionReduction(farm, "line6")).toBe(1500);
    expect(freshFruitDeductionReduction(farm, "line3")).toBe(0);
    expect(freshFruitDeductionReduction(farm, "line5")).toBe(80);
    const business = info({ freshFruitDeductedOn: "schedule_c" });
    expect(freshFruitDeductionReduction(business, "line3")).toBe(1500);
    expect(freshFruitDeductionReduction(business, "line6")).toBe(0);
  });

  it("is 0 with no FTB 3814, and waits while the deduction waits", () => {
    expect(freshFruitDeductionReduction(info({}, ["form-540"]), "line6")).toBe(0);
    expect(
      freshFruitDeductionReduction(info({ freshFruitDeductedOn: undefined }), "line6"),
    ).toBeUndefined();
  });

  it("never takes the carryover", () => {
    expect(freshFruitDeductionReduction(info({ freshFruitCarryover: 4000 }), "line6")).toBe(1500);
  });

  it("a charitable deduction is the line 12 gap, not a Part I amount", () => {
    const charity = info({ freshFruitDeductedOn: "schedule_a" });
    expect(freshFruitDeductionReduction(charity, "line6")).toBe(0);
    expect(reasonOf(freshFruitCharitableGap(charity))).toContain("line 12 column B");
    expect(freshFruitCharitableGap(info())).toBeUndefined();
  });
});
