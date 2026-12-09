/*
 * Law audit of Form 8990 (docs/law-audit/forms/8990.md), the findings about
 * who files and what line 1 holds. Each case starts from the synthetic colinda
 * scenario (colindaCase.ts).
 */

import { describe, expect, it } from "vitest";
import { isSmallBusinessTaxpayer } from "../../../../src/federal/8990/lines.js";
import { businessOnly, businessWith, evaluate, LINE, withAnswers } from "./colindaCase.js";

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

