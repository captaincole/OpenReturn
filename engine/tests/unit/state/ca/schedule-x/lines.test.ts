/*
 * Schedule X Part I arithmetic (src/state/ca/schedule-x/lines.ts). The FTB
 * publishes no example with numbers for this form (.scratch evidence); these
 * are limit tests from the form's own lines.
 */

import { describe, expect, it } from "vitest";
import type { CaAmendedReturnFactValue } from "../../../../../src/facts/index.js";
import {
  excessOf,
  figurePartI,
  line10,
  line2,
  line5,
} from "../../../../../src/state/ca/schedule-x/lines.js";

const ORIGINAL: CaAmendedReturnFactValue = {
  originalRefund: 0,
  paidWithOriginalReturn: 0,
  reasons: ["error_on_original_return"],
  explanation: "Corrected the withholding.",
};

describe("Schedule X line 2 and line 5", () => {
  it("line 2 adds the refund, the amount applied to estimated tax and an FTB overpayment", () => {
    expect(
      line2({
        ...ORIGINAL,
        originalRefund: 525,
        originalAppliedToEstimatedTax: 100,
        ftbAdditionalOverpayment: 40,
      }),
    ).toBe(665);
  });

  it("line 2 takes off an overpayment the FTB lowered, as previously adjusted by the FTB", () => {
    // Claimed $525 refunded and $100 applied; the FTB disallowed a $60 credit and refunded $465.
    expect(
      line2({
        ...ORIGINAL,
        originalRefund: 525,
        originalAppliedToEstimatedTax: 100,
        ftbOverpaymentReduction: 60,
      }),
    ).toBe(565);
    expect(line2({ ...ORIGINAL, originalRefund: 50, ftbOverpaymentReduction: 80 })).toBe(0);
  });

  it("line 5 adds the payment with the return and the payments after it", () => {
    expect(line5({ ...ORIGINAL, paidWithOriginalReturn: 300, paidAfterFiling: 75 })).toBe(375);
  });

  it("keeps the cents while adding and rounds the total once", () => {
    expect(line2({ ...ORIGINAL, originalRefund: 10.3, originalAppliedToEstimatedTax: 10.3 })).toBe(
      21,
    );
  });
});

describe("Schedule X lines 7 and 9", () => {
  it("line 7 is line 3 less line 6 when line 3 is more; line 9 is blank", () => {
    // The corrected return owes $1,500; $1,000 was paid with the original.
    const lines = figurePartI(
      { amountOwed: 1500, refund: 0 },
      { ...ORIGINAL, paidWithOriginalReturn: 1000 },
    );
    expect(lines).toMatchObject({ line1: 1500, line3: 1500, line5: 1000, line6: 1000, line7: 500 });
    expect(lines.line9).toBeUndefined();
    expect(lines.line11).toBeUndefined();
  });

  it("line 9 is line 6 less line 3 when line 6 is more; line 7 is blank", () => {
    // The original refund was $500; the corrected return's refund is $800.
    const lines = figurePartI({ amountOwed: 0, refund: 800 }, { ...ORIGINAL, originalRefund: 500 });
    expect(lines).toMatchObject({ line2: 500, line3: 500, line4: 800, line6: 800, line9: 300 });
    expect(lines.line7).toBeUndefined();
    expect(lines.line11).toBe(300);
  });

  it("a smaller corrected refund owes back the difference (line 7)", () => {
    const lines = figurePartI({ amountOwed: 0, refund: 200 }, { ...ORIGINAL, originalRefund: 500 });
    expect(lines.line7).toBe(300);
    expect(lines.line9).toBeUndefined();
  });

  it("equal sides leave lines 7, 9, 10 and 11 blank", () => {
    const lines = figurePartI(
      { amountOwed: 0, refund: 400 },
      { ...ORIGINAL, originalRefund: 400, appliedTo2026EstimatedTax: 100 },
    );
    expect([lines.line7, lines.line9, lines.line10, lines.line11]).toEqual([
      undefined,
      undefined,
      undefined,
      undefined,
    ]);
  });

  it("line 3 less line 6 equals line 9 less line 7 (the reconciliation balances)", () => {
    for (const [owed, refund, original, paid] of [
      [0, 1365, 625, 60],
      [2400, 0, 300, 1100],
      [0, 50, 900, 0],
    ]) {
      const lines = figurePartI(
        { amountOwed: owed, refund },
        { ...ORIGINAL, originalRefund: original, paidWithOriginalReturn: paid },
      );
      expect((lines.line9 ?? 0) - (lines.line7 ?? 0)).toBe(lines.line6 - lines.line3);
    }
  });
});

describe("Schedule X lines 10 and 11", () => {
  it("line 10 is the amount stated, never more than line 9", () => {
    expect(line10(800, 200)).toBe(200);
    expect(line10(800, 800)).toBe(800);
    expect(line10(800, 950)).toBe(800);
  });

  it("line 10 is blank with no line 9 or nothing stated", () => {
    expect(line10(undefined, 200)).toBeUndefined();
    expect(line10(800, undefined)).toBeUndefined();
    expect(line10(800, 0)).toBeUndefined();
  });

  it("line 11 is line 9 less line 10, 0 when all of it is applied", () => {
    const all = figurePartI(
      { amountOwed: 0, refund: 800 },
      { ...ORIGINAL, appliedTo2026EstimatedTax: 800 },
    );
    expect([all.line9, all.line10, all.line11]).toEqual([800, 800, 0]);
    const part = figurePartI(
      { amountOwed: 0, refund: 1365 },
      {
        ...ORIGINAL,
        originalRefund: 525,
        originalAppliedToEstimatedTax: 100,
        paidAfterFiling: 60,
        appliedTo2026EstimatedTax: 200,
      },
    );
    expect([part.line9, part.line10, part.line11]).toEqual([800, 200, 600]);
  });
});

describe("excessOf", () => {
  it("is blank at the edge and one dollar past it", () => {
    expect(excessOf(100, 100)).toBeUndefined();
    expect(excessOf(101, 100)).toBe(1);
    expect(excessOf(99, 100)).toBeUndefined();
  });
});
