/*
 * Law audit findings of Form 4684 (docs/law-audit/forms/4684.md).
 */

import { describe, expect, it } from "vitest";
import { line17 } from "../../../../src/federal/4684/lines.js";

describe("4684-F1: line 17 with a negative adjusted gross income", () => {
  /*
   * "so much of such excess as exceeds 10 percent of the adjusted gross
   * income" (usc-26-2025::sec::s165::h-2): the deduction is never more than
   * the loss. With -$20,000 of AGI and a $10,000 loss on line 16, line 18 is
   * $10,000, not $12,000.
   */
  it("is 0, so line 18 is never more than line 16", () => {
    expect(line17(-20000)).toBe(0);
    expect(line17(100000)).toBe(10000);
  });
});
