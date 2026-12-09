/*
 * Form 8911 Part II's readers of other forms that have rules now: line 6b adds
 * Schedule 3 line 5a (Form 5695 Part I) instead of a gap for every Form 5695,
 * and line 8 with Form 1116 is Form 6251 line 7 less the AMT foreign tax
 * credit Form 6251 figures (6251/amtForeignTaxCredit.ts; mocked at $400 here,
 * its own tests are Form 6251's).
 */

import { describe, expect, it, vi } from "vitest";
import { partIILine, type Form8911CreditInfo } from "../../../../src/federal/8911/credit.js";

vi.mock("../../../../src/federal/6251/amtForeignTaxCredit.js", () => ({
  amtForeignTaxCreditOf: () => 400,
}));

/* One Schedule A with a $1,000 personal-use credit (line 21). */
const base = {
  filingStatus: "single",
  refuelingSchedulesA: [{ amountsWait: false, lines: { line21: 1_000 } }],
};

const form = {
  "form-1040.line.16": 20_000,
  "form-6251.0.line.7_tax_on_line_6": 15_000,
};

describe("Form 8911 line 6b with Form 5695", () => {
  it("adds Schedule 3 line 5a when Form 5695 files, with no gap", () => {
    const info = {
      ...base,
      mustFile: { "form-6251": { value: true }, "form-5695": { value: true } },
    } as unknown as Form8911CreditInfo;
    const withCredit = { ...form, "schedule-3.0.line.5a": 300 };
    expect(partIILine(withCredit, info, (lines) => lines.line6b)).toBe(300);
    expect(partIILine(withCredit, info, (lines) => lines.line7)).toBe(19_700);
    expect(partIILine(withCredit, info, (lines) => lines.line10)).toBe(1_000);
  });

  it("adds Schedule 3 line 5b (Form 5695 Part II only) and computes line 10 with no gap (8911-F1)", () => {
    const info = {
      ...base,
      mustFile: { "form-6251": { value: true }, "form-5695": { value: true } },
    } as unknown as Form8911CreditInfo;
    const withPartII = { ...form, "schedule-3.0.line.5b": 2_000 };
    expect(partIILine(withPartII, info, (lines) => lines.line6b)).toBe(2_000);
    expect(partIILine(withPartII, info, (lines) => lines.line7)).toBe(18_000);
    expect(partIILine(withPartII, info, (lines) => lines.line9)).toBe(3_000);
    expect(partIILine(withPartII, info, (lines) => lines.line10)).toBe(1_000);
  });
});

describe("Form 8911 line 8 with Form 1116", () => {
  it("is Form 6251 line 7 less the AMT Forms 1116 credit, not a gap (8911-F2)", () => {
    const info = {
      ...base,
      mustFile: { "form-6251": { value: true }, "form-1116": { value: true } },
      foreignTax: { sources: [], election: false, categories: [], claimAccrued: false },
    } as unknown as Form8911CreditInfo;
    expect(partIILine(form, info, (lines) => lines.line8)).toBe(14_600);
    expect(partIILine(form, info, (lines) => lines.line9)).toBe(5_400);
    expect(partIILine(form, info, (lines) => lines.line10)).toBe(1_000);
  });
});
