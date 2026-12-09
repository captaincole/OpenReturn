/*
 * Law audit of Form 8990 (docs/law-audit/forms/8990.md), the findings about
 * Section II (lines 6 to 21). Each case starts from the synthetic colinda
 * scenario (colindaCase.ts) with every interest allowed, so the return as
 * filed is tentative taxable income and Section II prints.
 */

import { describe, expect, it } from "vitest";
import {
  BUSINESS_KEY,
  businessOnly,
  businessWith,
  evaluate,
  LINE,
  withAnswers,
} from "./colindaCase.js";

describe("8990-F23: Section II reads adjusted taxable income before the floor at zero", () => {
  // Receipts of $10 million and $20 million of business interest income: ATI before the floor is below zero.
  const facts = [
    ...businessOnly.map(businessWith({ grossReceipts: 10_000_000, otherIncome: 20_000_000 })),
    withAnswers({
      priorYearCarryforward: undefined,
      businessInterestIncome: [{ businessKey: BUSINESS_KEY, amount: 20_000_000 }],
    }),
  ];

  it("line 22 is 0, and lines 17 and 21 hold only what is not business income", () => {
    const { value } = evaluate(facts);
    expect(value("form-8990", LINE[22])).toBe(0);
    expect(value("form-8990", LINE[31])).toBe(0);
    // Line 21 is lines 18 and 20 (the business interest income and the floor plan interest).
    expect(value("form-8990", LINE[21])).toBe(20_000_000 + 600_000);
    expect(value("form-8990", LINE[17])).toBeUndefined();
    // No phantom loss moves to line 7: it holds the standard deduction only.
    expect(value("form-8990", LINE[7])).toBe(value("form-1040", "line.12e"));
  });
});
