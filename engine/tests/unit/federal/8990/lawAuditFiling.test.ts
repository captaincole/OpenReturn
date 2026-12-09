/*
 * Law audit of Form 8990 (docs/law-audit/forms/8990.md), the findings about
 * who files and what line 1 holds. Each case starts from the synthetic colinda
 * scenario (colindaCase.ts).
 */

import { describe, expect, it } from "vitest";
import { isSmallBusinessTaxpayer } from "../../../../src/federal/8990/lines.js";
import {
  BUSINESS_KEY,
  businessOnly,
  businessWith,
  evaluate,
  LINE,
  withAnswers,
  withoutAnswers,
} from "./colindaCase.js";

describe("8990-F2: average receipts above $31 million fail the test whatever the tax shelter answer", () => {
  // usc-26-2025::sec::s163::j-3: the exemption needs the gross receipts test of section 448(c).
  it("is not a small business taxpayer with the tax shelter answer still open", () => {
    expect(isSmallBusinessTaxpayer(undefined, 40_000_000)).toBe(false);
    expect(isSmallBusinessTaxpayer(undefined, 31_000_000)).toBeUndefined();
  });

  it("files, and limits the business's interest", () => {
    const { files, value } = evaluate([
      ...businessOnly.map(businessWith({ grossReceipts: 31_000_000 })),
      withAnswers({ taxShelter: undefined, averageAnnualGrossReceipts: 40_000_000 }),
    ]);
    expect(files("form-8990")).toBe(true);
    expect(value("form-8990", LINE[31])).toBeGreaterThan(0);
    expect(value("schedule-c", "0.line.16b")).toBeLessThan(4_800_000);
  });
});


describe("8990-F25: floor plan interest and business interest income of a business not on the return", () => {
  const other = { businessKey: "business.someone-else", amount: 10_000 };
  const own = (amount: number) => [{ businessKey: BUSINESS_KEY, amount }];

  it("line 4 takes only the businesses on the return, and the stray amount is a named gap", () => {
    const { value, gap } = evaluate([
      ...withoutAnswers,
      withAnswers({ floorPlanInterest: [...own(600_000), other] }),
    ]);
    expect(value("form-8990", LINE[4])).toBe(600_000);
    expect(gap("form-8990", LINE[22])).toContain("business.someone-else");
    expect(gap("schedule-c", "0.line.16b")).toContain("business.someone-else");
  });

  it("line 23 takes only the businesses on the return", () => {
    const { value, gap } = evaluate([
      ...withoutAnswers,
      withAnswers({ businessInterestIncome: [...own(150_000), other] }),
    ]);
    expect(value("form-8990", LINE[23])).toBe(150_000);
    expect(gap("form-8990", LINE[31])).toContain("business.someone-else");
  });
});
