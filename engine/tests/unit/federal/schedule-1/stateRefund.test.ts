/*
 * Schedule 1 line 1: the State and Local Income Tax Refund Worksheet
 * (irs-1040-inst-2025::sec::line-7::b03 to b05). Pub. 525 Examples 30 and 32
 * (irs-pub-525-2025::sec::itemized-deduction-recoveries::b06, b09) give the
 * standard deduction limit with numbers; each is taken here with the whole
 * recovery as the state income tax refund, and Schedule A line 5d not above
 * line 5e, so the worksheet's line 3 is the refund.
 */

import { describe, expect, it } from "vitest";
import {
  refundWorksheet,
  type RefundWorksheetInput,
} from "../../../../src/federal/schedule-1/stateRefund.js";

const base: RefundWorksheetInput = {
  refund: 400,
  line5d: 9000,
  line5e: 9000,
  line17: 30700,
  filingStatus: "married_filing_jointly",
  boxesChecked: 0,
  spouseItemized: false,
};

describe("the State and Local Income Tax Refund Worksheet", () => {
  it("Pub. 525 Example 30: itemized $30,700 over the $29,200 standard deduction; the $400 refund is taxable", () => {
    const sheet = refundWorksheet(base);
    expect(sheet.line3).toBe(400);
    expect(sheet.line8).toBe(1500);
    expect(sheet.line9).toBe(400);
  });

  it("Pub. 525 Example 32: itemized $29,450; only $250 of a $2,100 refund is taxable", () => {
    const sheet = refundWorksheet({ ...base, refund: 2100, line17: 29450 });
    expect(sheet.line8).toBe(250);
    expect(sheet.line9).toBe(250);
  });

  it("the $10,000 limit: a refund not above line 5d less line 5e is not taxable (line 3, STOP)", () => {
    const sheet = refundWorksheet({ ...base, refund: 3000, line5d: 15000, line5e: 10000 });
    expect(sheet.line2).toBe(5000);
    expect(sheet.line3).toBe(0);
    expect(sheet.line9).toBe(0);
    expect(sheet.line8).toBeUndefined();
  });

  it("narenwin: $2,950 refund, line 5d $12,400, line 5e $10,000, single, itemized $18,200", () => {
    const sheet = refundWorksheet({
      refund: 2950,
      line5d: 12400,
      line5e: 10000,
      line17: 18200,
      filingStatus: "single",
      boxesChecked: 0,
      spouseItemized: false,
    });
    expect(sheet).toEqual({
      line1: 2950,
      line2: 2400,
      line3: 550,
      line4: 18200,
      line7: 14600,
      line8: 3600,
      line9: 550,
    });
  });

  it("line 1 is at most line 5d", () => {
    expect(refundWorksheet({ ...base, refund: 12000, line5d: 9000 }).line1).toBe(9000);
  });

  it("line 6: $1,950 a box for single and head of household, $1,550 otherwise", () => {
    expect(refundWorksheet({ ...base, filingStatus: "single", boxesChecked: 1 }).line7).toBe(16550);
    expect(
      refundWorksheet({ ...base, filingStatus: "head_of_household", boxesChecked: 2 }).line7,
    ).toBe(25800);
    expect(refundWorksheet({ ...base, boxesChecked: 2 }).line7).toBe(32300);
    expect(
      refundWorksheet({ ...base, filingStatus: "married_filing_separately", boxesChecked: 1 })
        .line7,
    ).toBe(16150);
    expect(refundWorksheet({ ...base, filingStatus: "qualifying_surviving_spouse" }).line7).toBe(
      29200,
    );
  });

  it("a 2024 separate return whose spouse itemized skips lines 5 to 7: line 8 is line 4", () => {
    const sheet = refundWorksheet({
      ...base,
      filingStatus: "married_filing_separately",
      spouseItemized: true,
      line17: 6000,
    });
    expect(sheet.line7).toBeUndefined();
    expect(sheet.line8).toBe(6000);
    expect(sheet.line9).toBe(400);
  });

  it("itemized deductions equal to the standard deduction: none of the refund is taxable (line 8, STOP)", () => {
    expect(refundWorksheet({ ...base, line17: 29200 }).line9).toBe(0);
    expect(refundWorksheet({ ...base, line17: 29201 }).line9).toBe(1);
  });

  it("line 9 is never more than the refund or line 8", () => {
    for (const line17 of [20000, 29300, 29600, 40000]) {
      const sheet = refundWorksheet({ ...base, line17 });
      expect(sheet.line9).toBeLessThanOrEqual(base.refund);
      expect(sheet.line9).toBeLessThanOrEqual(sheet.line8 ?? 0);
    }
  });
});
