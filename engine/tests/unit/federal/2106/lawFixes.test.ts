/*
 * The law-audit fixes of Form 2106 (docs/law-audit/fixes/2106.md), each on a
 * whole return: the aviendha (fee-basis official) and rhuarc (reservist)
 * scenarios are the bases.
 */

import { describe, expect, it } from "vitest";
import type { EmployeeBusinessExpensesFactValue } from "../../../../src/facts/index.js";
import { california, federal, LINE_10, SCHEDULE_1_LINE_12 } from "./harness.js";

/* A fee-basis official with no vehicle and only the amounts named. */
const official = (value: Partial<EmployeeBusinessExpensesFactValue>) =>
  federal.expenses("official", {
    vehicles: [],
    parkingTollsTransportation: undefined,
    overnightTravel: undefined,
    otherExpenses: undefined,
    impairmentRelatedWorkExpenses: undefined,
    meals: undefined,
    ...value,
  });

describe("2106-F1: each column of line 8 counts on its own", () => {
  it("a column A excess reimbursement is income on Form 1040 line 1a", () => {
    const run = federal.evaluate([
      official({ overnightTravel: 600, reimbursements: { otherThanMeals: 800 } }),
    ]);
    expect(run.value("form-1040", "line.1a")).toBe(64000 + 200);
    expect(run.files("form-2106")).toBe(true);
  });

  it("a column A excess and unreimbursed meals: both the income and the deduction", () => {
    const run = federal.evaluate([
      official({ overnightTravel: 600, meals: 200, reimbursements: { otherThanMeals: 800 } }),
    ]);
    expect(run.value("form-1040", "line.1a")).toBe(64000 + 200);
    expect(run.value("form-2106", LINE_10)).toBe(100);
    expect(run.value("schedule-1", SCHEDULE_1_LINE_12)).toBe(100);
  });

  it("reimbursements equal to the expenses: no form, no income", () => {
    const run = federal.evaluate([
      official({ overnightTravel: 600, reimbursements: { otherThanMeals: 600 } }),
    ]);
    expect(run.files("form-2106")).toBe(false);
    expect(run.value("form-1040", "line.1a")).toBe(64000);
  });

  it("a reservist's excess still reaches line 1a", () => {
    const run = california.evaluate([california.expenses("reserve")]);
    expect(run.value("form-1040", "line.1a")).toBe(65400 + 296);
  });
});
