/*
 * Schedule A line 5a, the income taxes (irs-1040sa-inst-2025::sec::state-and-local-income-taxes::b01,
 * ::b02): withholding on Form W-2 and on the other information returns, the
 * mandatory disability fund contributions, estimated payments made in 2025
 * with a prior-year overpayment credited to 2025, and tax paid in 2025 for a
 * prior year. Law audit findings schedule-a-F1, F2 and F3.
 */

import { describe, expect, it } from "vitest";
import {
  CA_PAYMENT_KEYS,
  makeGovernmentPaymentsFactKey,
  makeRetirementDistributionFactKey,
  makeW2FactKey,
} from "../../../../src/facts/index.js";
import { resolveScheduleAInfo } from "../../../../src/federal/schedule-a/resolveInfo.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";

type Fact = { key: string; category: string; value: unknown };

const STATE_ESTIMATED_PAYMENTS = "state_local_tax.estimated_payments";
const STATE_PRIOR_YEAR_BALANCE_PAID = "state_local_tax.prior_year_balance_paid";

const ITEMIZE = [{ decisionKey: "decisions.itemize_vs_standard", decision: "itemized" }];

const w2 = (box17: number, extra: Record<string, unknown> = {}): Fact => ({
  key: makeW2FactKey("acme"),
  category: "wages",
  value: {
    employerName: "Acme",
    employerEin: "00-0000000",
    box1: 300000,
    box2: 60000,
    box15: "CA",
    box16: 300000,
    box17,
    ...extra,
  },
});

const answer = (key: string, value: number, category = "state_local_tax"): Fact => ({
  key,
  category,
  value,
});

const line5a = (facts: Fact[]) =>
  resolveScheduleAInfo(makeResolverInputs({ facts, decisions: ITEMIZE })).stateLocalIncomeTaxPaid;

const missing = (facts: Fact[]) =>
  resolveScheduleAInfo(makeResolverInputs({ facts, decisions: ITEMIZE })).missingInputs?.[
    "schedule-a"
  ] ?? [];

describe("line 5a: estimated payments (schedule-a-F1)", () => {
  it("adds the state estimated tax paid in 2025", () => {
    const facts = [w2(15000), answer(STATE_ESTIMATED_PAYMENTS, 20000)];
    expect(line5a(facts)).toBe(35000);
  });

  it("adds the 2024 California overpayment credited to 2025 estimated tax", () => {
    const facts = [
      w2(15000),
      answer(STATE_ESTIMATED_PAYMENTS, 20000),
      answer(CA_PAYMENT_KEYS.priorYearOverpaymentApplied, 2500, "estimated_payments"),
    ];
    expect(line5a(facts)).toBe(37500);
  });

  it("asks for the estimated payments of an itemizer", () => {
    expect(missing([w2(15000)])).toContain(STATE_ESTIMATED_PAYMENTS);
  });

  it("does not ask for them with the general sales tax election", () => {
    const facts = [w2(15000), answer("state_local_tax.general_sales_tax", 3000)];
    const decisions = [
      ...ITEMIZE,
      { decisionKey: "decisions.itemized.elect_general_sales_tax", decision: true },
    ];
    const info = resolveScheduleAInfo(makeResolverInputs({ facts, decisions }));
    expect(info.missingInputs?.["schedule-a"]).not.toContain(STATE_ESTIMATED_PAYMENTS);
    expect(info.missingInputs?.["schedule-a"]).not.toContain(STATE_PRIOR_YEAR_BALANCE_PAID);
  });
});

describe("line 5a: withholding on other forms (schedule-a-F2)", () => {
  it("adds the state tax withheld on a Form 1099-R", () => {
    const form1099R: Fact = {
      key: makeRetirementDistributionFactKey("plan", "r1"),
      category: "retirement",
      value: { payerName: "Plan", box1: 20000, box2a: 20000, box7: "7", box14: 3000, box15: "CA" },
    };
    expect(line5a([w2(15000), form1099R])).toBe(18000);
  });

  it("adds another state's tax and the local tax withheld", () => {
    const form1099G: Fact = {
      key: makeGovernmentPaymentsFactKey("ny-dol", "g1"),
      category: "other",
      value: { box1: 8000, box10a: "NY", box11: 400 },
    };
    expect(line5a([w2(15000, { box19: 1200 }), form1099G])).toBe(16600);
  });

  it("counts a box 14 entry labeled SDI and not a voluntary plan", () => {
    const box14 = [
      { label: "SDI", amount: 1500 },
      { label: "VPDI", amount: 900 },
    ];
    expect(line5a([w2(15000, { box14 })])).toBe(16500);
  });
});

describe("line 5a: a prior year's tax paid in 2025 (schedule-a-F3)", () => {
  it("adds the balance paid with the 2024 return", () => {
    const facts = [w2(15000), answer(STATE_PRIOR_YEAR_BALANCE_PAID, 6000)];
    expect(line5a(facts)).toBe(21000);
  });

  it("asks for it", () => {
    expect(missing([w2(15000)])).toContain(STATE_PRIOR_YEAR_BALANCE_PAID);
  });
});
