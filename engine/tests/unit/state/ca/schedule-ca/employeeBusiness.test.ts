/*
 * Source: 2025 Schedule CA (540) instructions, line 3: "If the taxpayer is
 * classified as an employee for California purposes, enter the amount of
 * federal business income from line 3, column A, on line 3, column B"
 * (ca-540-sched-ca-inst-2025::sec::line-3-business-income-or-loss::b04), and line 1a
 * column C takes the business's gross income
 * (::a-total-amount-from-federal-form-s-w-2-box-1::b01). The whole Schedule C
 * profit leaves line 3, so its depreciation difference is not added again.
 */

import { describe, expect, it } from "vitest";
import {
  CA_EMPLOYEE_CLASSIFICATION_KEYS as KEYS,
  makeBusinessFactKey,
  type BusinessFactValue,
} from "../../../../../src/facts/index.js";
import { jisao, run, stated, withFacts } from "./helpers.js";

/* $50,000 gross, $8,000 of expenses with $2,000 of depreciation ($400 for California): $40,000 profit. */
const tutoring: BusinessFactValue = {
  owner: "taxpayer",
  activity: "Tutoring",
  code: "611600",
  accountingMethod: "cash",
  materiallyParticipated: true,
  startedThisYear: false,
  paymentsRequire1099: false,
  sellsGoods: false,
  grossReceipts: 50000,
  expenses: { depreciation: 2000, supplies: 6000 },
  californiaDepreciation: 400,
};

const EMPLOYEE = [
  stated(KEYS.classifiedAsEmployee, true),
  stated(KEYS.grossIncome, 50000),
  stated(KEYS.netProfit, 42000),
  stated(KEYS.netLoss, 0),
  stated(KEYS.selfEmploymentTaxDeduction, 0),
  stated(KEYS.selfEmployedHealthInsurance, 0),
];

describe("Schedule CA line 3 for a contractor who is an employee for California", () => {
  it("takes the profit off in column B and adds no $1,600 depreciation difference in column C", () => {
    const business = stated(makeBusinessFactKey("tutoring"), tutoring, "self_employment");
    const { value } = run(withFacts(jisao.facts, [business, ...EMPLOYEE]));
    expect(value("schedule-ca.0.line.b3_subtractions")).toBe(42000);
    expect(value("schedule-ca.0.line.b3_additions")).toBeUndefined();
    expect(value("schedule-ca.0.line.1a_additions")).toBe(50000);
  });
});
