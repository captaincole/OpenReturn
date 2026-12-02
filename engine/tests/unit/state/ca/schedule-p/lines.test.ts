/*
 * Schedule P (540) arithmetic on its own (src/state/ca/schedule-p/lines.ts,
 * sectionB1.ts): the AMTI exclusion, the AMT NOL deduction, the child's
 * exemption limit, the household credit worksheets and the Section B1 rows.
 * The instructions publish no example with numbers for these lines; each test
 * is a limit or an edge of the rule it names.
 */

import { describe, expect, it } from "vitest";
import {
  amtiExclusion,
  amtNolDeduction,
  childExemption,
  jointCustodyCredit,
  seniorHouseholdCredit,
} from "../../../../../src/state/ca/schedule-p/lines.js";
import { sectionB1Rows } from "../../../../../src/state/ca/schedule-p/sectionB1.js";
import { unsupported } from "../../../../../src/types.js";

describe("line 17, the AMTI exclusion (::line-17-amti-exclusion::b01)", () => {
  it("enters the taxable trade or business income of a qualified taxpayer", () => {
    expect(amtiExclusion(240000, 31500)).toBe(31500);
  });

  it("enters 0 when the business income is zero or less", () => {
    expect(amtiExclusion(240000, -4200)).toBe(0);
    expect(amtiExclusion(240000, 0)).toBe(0);
  });

  it("has no exclusion at $1,000,000 of gross receipts or more, and one just under", () => {
    expect(amtiExclusion(1000000, 50000)).toBeUndefined();
    expect(amtiExclusion(999999, 50000)).toBe(50000);
  });
});

describe("line 20, the AMT NOL deduction (::step-3-amt-nol-deduction-for-the-current-year::b01)", () => {
  it("is the carryover when it is under 90% of line 19", () => {
    expect(amtNolDeduction(2000, 207200)).toBe(2000);
  });

  it("is 90% of line 19 when the carryover is larger, rounded to the dollar", () => {
    expect(amtNolDeduction(500000, 100001)).toBe(90001);
    expect(amtNolDeduction(500000, 100000)).toBe(90000);
  });

  it("is 0 with line 19 at zero or less, or no carryover", () => {
    expect(amtNolDeduction(5000, -3000)).toBe(0);
    expect(amtNolDeduction(0, 50000)).toBe(0);
  });
});

describe("line 22 for certain children under age 24 (::exemption-worksheet::b01, ::b02)", () => {
  it("is earned income plus $9,750 when smaller than worksheet line 6", () => {
    expect(childExemption(92749, 4000)).toBe(13750);
  });

  it("is worksheet line 6 when that is smaller", () => {
    expect(childExemption(10000, 4000)).toBe(10000);
  });

  it("is $9,750 with no earned income", () => {
    expect(childExemption(92749, 0)).toBe(9750);
  });
});

describe("the joint custody head of household worksheet (ca-540-inst-2025::sec::credit-for-joint-custody-head-of-household-code-170::b02)", () => {
  it("is 30% of Form 540 line 35 in whole dollars", () => {
    expect(jointCustodyCredit(1085)).toBe(326); // 325.50 rounds up
    expect(jointCustodyCredit(1000)).toBe(300);
  });

  it("is never more than $610, and $610 exactly at line 35 of $2,034", () => {
    expect(jointCustodyCredit(2034)).toBe(610);
    expect(jointCustodyCredit(2033)).toBe(610); // 609.90 rounds to 610
    expect(jointCustodyCredit(50000)).toBe(610);
  });

  it("is 0 with no tax", () => {
    expect(jointCustodyCredit(0)).toBe(0);
  });
});

describe("the senior head of household worksheet (ca-540-inst-2025::sec::credit-for-senior-head-of-household-code-163::b01)", () => {
  it("is 2% of Form 540 line 19 in whole dollars", () => {
    expect(seniorHouseholdCredit(47587, 53293)).toBe(952);
  });

  it("is never more than $1,860", () => {
    expect(seniorHouseholdCredit(93000, 98000)).toBe(1860);
    expect(seniorHouseholdCredit(95000, 98652)).toBe(1860);
  });

  it("is 0 with AGI over $98,652, and allowed at $98,652", () => {
    expect(seniorHouseholdCredit(90000, 98653)).toBe(0);
    expect(seniorHouseholdCredit(90000, 98652)).toBe(1800);
  });
});

describe("Section B1 rows (::column-a-through-column-d-instructions::b01)", () => {
  it("takes each credit in order up to the balance, and column (c) is the balance left", () => {
    const rows = sectionB1Rows({ 12: 300, 13: null, 14: 952, 15: 60 }, 1085);
    expect(rows[12]).toMatchObject({ available: 300, used: 300, balance: 785 });
    expect(rows[13]).toBeNull();
    expect(rows[14]).toMatchObject({ available: 952, used: 785, balance: 0 });
    expect(rows[15]).toMatchObject({ available: 60, used: 0, balance: 0 });
  });

  it("never uses more than the credit or the balance: the total used is at most line 11", () => {
    const rows = sectionB1Rows({ 12: 610, 13: null, 14: 1860, 15: 120 }, 900);
    const [custody, senior, renters] = [rows[12], rows[14], rows[15]].map(
      (row) => (row as { used: number }).used,
    );
    expect(custody + senior + renters).toBe(900);
  });

  it("passes the balance over a line with a gap, and waits after a line that waits", () => {
    const gap = unsupported("no record");
    const withGap = sectionB1Rows({ 12: null, 13: null, 14: 500, 15: gap }, 1000);
    expect(withGap[15]).toBe(gap);
    expect(withGap[14]).toMatchObject({ balance: 500 });
    const waits = sectionB1Rows({ 12: undefined, 13: null, 14: 500, 15: 60 }, 1000);
    expect(waits[14]).toBeUndefined();
    expect(waits[15]).toBeUndefined();
  });
});
