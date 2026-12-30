/* How the whole-return test compares what Cade stored with what the paper says. */
import { describe, expect, it } from "vitest";
import { asPrinted, misread } from "../../e2e/intake/printed";

const PENSION = { payerName: "ADP Services", owner: "spouse", box1: 18773, box7: "1" };
const SALE = { dateAcquired: "12/01/2021", dateSold: "11/27/2025", proceeds: 76100 };
const W2 = { box1: 160368, box12: [{ code: "D", amount: 4403 }], box13: { retirementPlan: true } };

describe("a stored fact against its document", () => {
  it("is right when only the writing differs", () => {
    expect(misread(SALE, { ...SALE, dateAcquired: "12/1/21", symbol: "INTU" })).toEqual([]);
    expect(misread(PENSION, { ...PENSION, payerName: "ADP", box2b: {} })).toEqual([]);
    const flags = { statutoryEmployee: false, retirementPlan: true, thirdPartySickPay: false };
    expect(misread(W2, { ...W2, box13: flags })).toEqual([]);
  });

  it("names a code, a date, an owner or a box that is wrong or missing", () => {
    expect(misread(PENSION, { ...PENSION, owner: "taxpayer", box7: "7" })).toEqual([
      "owner want SPOUSE, got TAXPAYER",
      "box7 want 1, got 7",
    ]);
    expect(misread(SALE, { ...SALE, dateSold: "11/27/2024" })).toHaveLength(1);
    expect(misread(W2, { box1: 160368, box12: [{ code: "DD", amount: 4403 }] })).toEqual([
      "box12 want D 4403, got DD 4403",
      "box13 want retirementPlan, got (missing)",
    ]);
  });

  it("reads a year of two digits as this century, and leaves other text", () => {
    expect(asPrinted("09/02/25")).toBe("09/02/2025");
    expect(asPrinted("n/a")).toBe("N/A");
  });
});
