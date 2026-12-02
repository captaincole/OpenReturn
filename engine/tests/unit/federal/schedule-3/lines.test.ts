/*
 * Schedule 3 lines 13b and 14 as pure arithmetic (schedule-3/lines.ts): the
 * Pub. 525 example with numbers, the $3,000 edge and the total of line 14.
 */

import { describe, expect, it } from "vitest";
import {
  CLAIM_OF_RIGHT_THRESHOLD,
  claimOfRightCredit,
  line14Total,
  repaymentTakesCredit,
} from "../../../../src/federal/schedule-3/lines.js";
import { unsupported } from "../../../../src/types.js";

describe("line 13b: the section 1341 credit (Pub. 525 Method 2)", () => {
  it("Pub. 525 Example 40: 2024 tax $1,571, refigured $1,003, so the credit is $568", () => {
    // irs-pub-525-2025::sec::other-income::b45, ::b46: "Decrease in 2024 tax ... $ 568".
    expect(claimOfRightCredit(1571, 1003)).toBe(568);
  });

  it("Pub. 525 Example 40: method 2 tax is $5,903 less the $568 credit, $5,335", () => {
    // The example's refigured 2025 tax: the credit comes off the tax without the deduction.
    expect(5903 - claimOfRightCredit(1571, 1003)).toBe(5335);
  });

  it("a refigured tax above the tax shown is no credit, never a negative one", () => {
    expect(claimOfRightCredit(1000, 1200)).toBe(0);
  });

  it("rounds each tax to whole dollars before the subtraction", () => {
    expect(claimOfRightCredit(10250.4, 8819.6)).toBe(1430);
  });

  it("takes the credit only for a repayment over $3,000", () => {
    expect(CLAIM_OF_RIGHT_THRESHOLD).toBe(3000);
    expect(repaymentTakesCredit(3000)).toBe(false);
    expect(repaymentTakesCredit(3000.01)).toBe(true);
    expect(repaymentTakesCredit(6500)).toBe(true);
  });
});

describe("line 14: the total of lines 13a to 13z", () => {
  it("adds the lines that hold an amount", () => {
    expect(line14Total([1764, 1430, undefined, undefined, undefined])).toBe(3194);
  });

  it("equals each line alone when only one holds an amount", () => {
    expect(line14Total([undefined, 900, undefined, undefined, undefined])).toBe(900);
  });

  it("is blank when no line holds an amount, and for a total of 0", () => {
    expect(line14Total([undefined, undefined, undefined, undefined, undefined])).toBeUndefined();
    expect(line14Total([0, undefined, undefined, undefined, undefined])).toBeUndefined();
  });

  it("is the gap of any line that is one", () => {
    const gap = unsupported("line 13d");
    expect(line14Total([1764, undefined, undefined, gap, undefined])).toBe(gap);
  });
});
