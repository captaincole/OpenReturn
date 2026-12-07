/*
 * Form 8834 line 5 with Form 1116: Form 6251 line 7 less the AMT foreign tax
 * credit that Form 6251 now figures on the AMT Forms 1116
 * (6251/amtForeignTaxCredit.ts), in place of the old "second set of Forms
 * 1116" gap. The AMT credit is mocked at $400: its own tests are Form 6251's.
 */

import { describe, expect, it, vi } from "vitest";
import { taxLimitLine, type Form8834CreditInfo } from "../../../../src/federal/8834/credit.js";

vi.mock("../../../../src/federal/6251/amtForeignTaxCredit.js", () => ({
  amtForeignTaxCreditOf: () => 400,
}));

const info = {
  filingStatus: "single",
  mustFile: { "form-6251": { value: true }, "form-1116": { value: true } },
  foreignTax: { sources: [], election: false, categories: [], claimAccrued: false },
} as unknown as Form8834CreditInfo;

const form = {
  "form-1040.line.16": 20_000,
  "schedule-3.0.line.1": 500,
  "form-6251.0.line.7_tax_on_line_6": 15_000,
};

describe("Form 8834 line 5 with Form 1116", () => {
  it("is Form 6251 line 7 less the AMT Forms 1116 credit, not a gap", () => {
    expect(taxLimitLine(form, info, (lines) => ("line5" in lines ? lines.line5 : undefined))).toBe(
      14_600,
    );
  });

  it("floors line 5 at 0 when the AMT foreign tax credit exceeds Form 6251 line 7 (8834-F2)", () => {
    const smallTmt = { ...form, "form-6251.0.line.7_tax_on_line_6": 250 };
    expect(
      taxLimitLine(smallTmt, info, (lines) => ("line5" in lines ? lines.line5 : undefined)),
    ).toBe(0);
  });
});
