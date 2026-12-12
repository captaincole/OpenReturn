/*
 * FTB 3814's credit offered and used (creditUsed.ts) and the deduction
 * reduction (deductionReduction.ts), on filing info built by hand: the gaps a
 * whole return reaches only with rare facts.
 */

import { describe, expect, it } from "vitest";
import {
  freshFruitA2Count,
  freshFruitCarryover,
  freshFruitCreditOffered,
  freshFruitCreditUsed,
  freshFruitLines,
  freshFruitScheduleLine,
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

  it("places code 238 on Schedule P (540) Section A2 line 9 when three credits precede it (3814-F1)", () => {
    const threePreceding = {
      ...info({}, ["form-3814", "form-540", "schedule-p", "form-3541", "form-3831"]),
      filmCertificates: [
        {
          factKey: "film-1",
          certificateNumber: 2500,
          yearIssued: 2023,
          copyrightRegistrationNumber: "PAu-2500",
          source: "generated",
          credit: 0,
          carryover: 100,
          appliedToSalesAndUseTax: 0,
          soldToOthers: 0,
          throughDisregardedEntity: false,
          refundableElection: false,
        },
        {
          factKey: "film-2",
          certificateNumber: 5500,
          yearIssued: 2023,
          copyrightRegistrationNumber: "PAu-5500",
          source: "generated",
          credit: 0,
          carryover: 200,
          appliedToSalesAndUseTax: 0,
          soldToOthers: 0,
          throughDisregardedEntity: false,
          refundableElection: false,
        },
      ],
      form3831: { businessStated: false, passThroughRows: [], carryover: 300 },
    } as unknown as Info;
    const read = (fieldId: string) =>
      fieldId === "schedule-p.2.part3.9_credit_used_col_b" ? 1500 : taxOf(9000)(fieldId);
    expect(freshFruitScheduleLine(read, threePreceding)).toBe(9);
    expect(freshFruitCreditUsed(read, threePreceding)).toBe(1500);
  });

  it("reports a continuation-statement gap when four Section A2 credits precede code 238 (3814-F1)", () => {
    const fourPreceding = {
      ...info({}, ["form-3814", "form-540", "schedule-p", "form-3541", "form-3831", "form-3554"]),
      filmCertificates: [
        {
          factKey: "film-1",
          certificateNumber: 2500,
          yearIssued: 2023,
          copyrightRegistrationNumber: "PAu-2500",
          source: "generated",
          credit: 0,
          carryover: 100,
          appliedToSalesAndUseTax: 0,
          soldToOthers: 0,
          throughDisregardedEntity: false,
          refundableElection: false,
        },
        {
          factKey: "film-2",
          certificateNumber: 5500,
          yearIssued: 2023,
          copyrightRegistrationNumber: "PAu-5500",
          source: "generated",
          credit: 0,
          carryover: 200,
          appliedToSalesAndUseTax: 0,
          soldToOthers: 0,
          throughDisregardedEntity: false,
          refundableElection: false,
        },
      ],
      form3831: { businessStated: false, passThroughRows: [], carryover: 300 },
      form3554: { businessStated: false, passThroughRows: [], carryover: 400 },
    } as unknown as Info;
    expect(reasonOf(freshFruitScheduleLine(taxOf(9000), fourPreceding))).toContain("lines 6 to 9");
    expect(reasonOf(freshFruitCreditUsed(taxOf(9000), fourPreceding))).toContain(
      "continuation statement",
    );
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

  it("waits on line 4 while the 2017 answer waits, and takes 2018 credit in full (3814-F2)", () => {
    const waits = info({ freshFruitCarryover: 2000, freshFruitCarryoverPre2019: true });
    expect(freshFruitCarryover(waits)).toBeUndefined();
    expect(freshFruitLines(waits)).toBeUndefined();
    const from2018 = info({
      freshFruitCarryover: 2000,
      freshFruitCarryoverPre2019: true,
      freshFruitCarryoverIncludes2017: false,
    });
    expect(freshFruitCarryover(from2018)).toBe(2000);
  });

  it("leaves the expired 2017 part off line 4, except what a limitation extended (3814-F2)", () => {
    const with2017 = (freshFruitCarryover2017: Record<string, unknown>) =>
      info({
        freshFruitCarryover: 2000,
        freshFruitCarryoverPre2019: true,
        freshFruitCarryoverIncludes2017: true,
        freshFruitCarryover2017,
      });
    // Waits for the 2017 part and the limitation answer.
    expect(freshFruitCarryover(with2017({}))).toBeUndefined();
    expect(freshFruitLines(with2017({ part: 500 }))).toBeUndefined();
    // No limitation denied credit: the $500 of 2017 credit ended in 2024.
    expect(freshFruitCarryover(with2017({ part: 500, limitationDenied: false }))).toBe(1500);
    // A limitation denied $200 of it: that part runs into 2025.
    expect(freshFruitCarryover(with2017({ part: 500, limitationDenied: true }))).toBeUndefined();
    expect(
      freshFruitCarryover(with2017({ part: 500, limitationDenied: true, extended: 200 })),
    ).toBe(1700);
    expect(freshFruitDeductionReduction(with2017({}), "line6")).toBe(1500);
    expect(
      freshFruitCarryover(info({ freshFruitCarryover: 0, freshFruitCarryoverPre2019: true })),
    ).toBe(0);
  });
});

describe("FTB 3814 deduction reduction", () => {
  it("Schedule F reduces line 6 by line 2; Schedule C line 3; K-1 line 3 returns 0 on line 5 (3814-F9)", () => {
    const farm = info({ freshFruitPassThroughRows: [{ factKey: "k", credit: 80 }] });
    expect(freshFruitDeductionReduction(farm, "line6")).toBe(1500);
    expect(freshFruitDeductionReduction(farm, "line3")).toBe(0);
    expect(freshFruitDeductionReduction(farm, "line5")).toBe(0);
    const business = info({ freshFruitDeductedOn: "schedule_c" });
    expect(freshFruitDeductionReduction(business, "line3")).toBe(1500);
    expect(freshFruitDeductionReduction(business, "line6")).toBe(0);
  });

  it("caps the Schedule C/F reduction at actual deducted cost when provided (3814-F4)", () => {
    const cappedFarm = info({ freshFruitDeductedCost: 900 });
    expect(freshFruitDeductionReduction(cappedFarm, "line6")).toBe(900);
    const cappedBusiness = info({
      freshFruitDeductedOn: "schedule_c",
      freshFruitDeductedCost: 900.4,
    });
    expect(freshFruitDeductionReduction(cappedBusiness, "line3")).toBe(900);
    expect(freshFruitDeductionReduction(info({ freshFruitDeductedCost: 2000 }), "line6")).toBe(
      1500,
    );
    expect(freshFruitDeductionReduction(info({ freshFruitDeductedCost: 0 }), "line6")).toBe(0);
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
