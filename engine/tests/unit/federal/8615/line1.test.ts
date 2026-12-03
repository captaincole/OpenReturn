/*
 * Form 8615 line 1 on a whole return (irs-8615-inst-2025::sec::line-1::b01,
 * ::b02, ::alternate-worksheet-for-form-8615-line-1::b01): the Alternate
 * Worksheet's net operating loss deduction (law audit 8615-F2). Nynaeve:
 * wages $20,000, interest $2,600, ordinary dividends $9,400, capital gain
 * distributions $2,300.
 */

import { describe, expect, it } from "vitest";
import {
  CHILD_UNEARNED_INCOME_KEYS as KEYS,
  makeBusinessFactKey,
  makeDividendFactKey,
  makeInterestFactKey,
  makeK1HoldingFactKey,
  makeTrustK1FactKey,
  makeW2FactKey,
  NOL_KEYS,
  type BusinessFactValue,
  type InterestFactValue,
} from "../../../../src/facts/index.js";
import { evaluate, LINE } from "./evaluate.js";

const INTEREST = makeInterestFactKey("inland-empire-savings");
const interestOf = (box1: number): InterestFactValue => ({
  payerName: "Inland Empire Savings Bank",
  payerTin: "00-0008615",
  box1,
});
/* Nynaeve with no W-2 and no 1099-DIV. */
const noWagesNoDividends = {
  [makeW2FactKey("latah-creek-garden")]: undefined,
  [makeDividendFactKey("palouse-balanced")]: undefined,
};

describe("Form 8615 line 1: the Alternate Worksheet (8615-F2)", () => {
  it("a net operating loss deduction is added back on line B", () => {
    /*
     * Schedule 1 line 8a deducts the $5,000 carryover from 2016, so Form 1040
     * line 9 is 34,300 − 5,000 = 29,300. Alternate Worksheet: A 29,300 +
     * B 5,000 = C 34,300, less D (wages) 20,000 = E 14,300. The Child's
     * Unearned Income Worksheet would give 29,300 − 20,000 = 9,300.
     */
    const run = evaluate({
      [NOL_KEYS.carryovers]: [{ yearOfLoss: 2016, carryoverTo2025: 5_000 }],
    });
    expect(run.value("schedule-1.0.line.8a")).toBe(5_000);
    expect(run.value("form-1040.line.9")).toBe(29_300);
    expect(run.value(LINE("1_child_unearned_income"))).toBe(14_300);
  });
});

const SHOP = makeBusinessFactKey("lawn-care");
/* A lawn care business with its own mowers and trailer (made up): $20,000 of profit. */
const shop: BusinessFactValue = {
  owner: "taxpayer",
  activity: "Lawn care",
  code: "561730",
  name: "Nynaeve's Lawn Care",
  accountingMethod: "cash",
  materiallyParticipated: true,
  startedThisYear: false,
  paymentsRequire1099: false,
  sellsGoods: false,
  grossReceipts: 20_000,
  specifiedService: false,
  w2WagesPaid: 0,
  qualifiedPropertyUbia: 0,
};

describe("Form 8615 line 1: a business where capital is material (8615-F3)", () => {
  /*
   * Schedule C profit $20,000 and interest $10,000: Form 1040 line 9 = 30,000.
   * Schedule SE: 20,000 × 92.35% × 15.3% = 2,826, half 1,413 (Schedule 1
   * line 15). Earned income is at most 30% × (20,000 − 1,413) = 5,576.
   */
  const facts = { ...noWagesNoDividends, [INTEREST]: interestOf(10_000), [SHOP]: shop };
  const categories = { [SHOP]: "self_employment" };

  it("asks whether capital is material, and waits for it", () => {
    const run = evaluate(facts, {}, categories);
    expect(run.pending.pendingFacts).toContain(KEYS.capitalMaterialInBusiness);
    expect(run.value(LINE("1_child_unearned_income"))).toBeUndefined();
  });

  it("with capital material, earned income is at most 30% of the net profit", () => {
    const run = evaluate(
      { ...facts, [KEYS.capitalMaterialInBusiness]: true, [KEYS.businessServicesAllowance]: 9_000 },
      {},
      categories,
    );
    expect(run.value("schedule-1.1.line.15")).toBe(1_413);
    // 30,000 − 5,576 = 24,424 (all $20,000 as earned income gives 10,000).
    expect(run.value(LINE("1_child_unearned_income"))).toBe(24_424);
  });

  it("a smaller reasonable allowance for services is the earned income", () => {
    const run = evaluate(
      { ...facts, [KEYS.capitalMaterialInBusiness]: true, [KEYS.businessServicesAllowance]: 4_000 },
      {},
      categories,
    );
    expect(run.value(LINE("1_child_unearned_income"))).toBe(26_000);
  });

  it("with capital not material, all of the profit is earned income (line-1::b02)", () => {
    const run = evaluate({ ...facts, [KEYS.capitalMaterialInBusiness]: false }, {}, categories);
    expect(run.pending.pendingFacts).not.toContain(KEYS.businessServicesAllowance);
    expect(run.value(LINE("1_child_unearned_income"))).toBe(10_000);
  });
});

describe("Form 8615 line 1: a qualified disability trust (8615-F4)", () => {
  /*
   * A trust's K-1 with $20,000 of interest, all a qualified disability trust's
   * taxable distribution, and $3,000 of bank interest: AGI 23,000, taxable
   * income 7,250. Earned income is the $20,000 (line-1::b02), so line 1 =
   * 23,000 − 20,000 = 3,000 and line 5 = 300, not 7,250.
   */
  const TRUST = makeTrustK1FactKey("thornbury-care-trust");
  const facts = {
    ...noWagesNoDividends,
    [INTEREST]: interestOf(3_000),
    [TRUST]: {
      form: "1041",
      entityName: "Thornbury Supplemental Care Trust",
      entityEin: "00-0008618",
      isEstate: false,
      boxes: [{ box: "1", amount: 20_000 }],
    },
    [makeK1HoldingFactKey("thornbury-care-trust")]: { owner: "taxpayer" },
  };
  const categories = { [TRUST]: "k1", [makeK1HoldingFactKey("thornbury-care-trust")]: "k1" };

  it("asks for the trust's distributions, and waits for them", () => {
    const run = evaluate(facts, {}, categories);
    expect(run.pending.pendingFacts).toContain(KEYS.qualifiedDisabilityTrustDistributions);
    expect(run.value(LINE("1_child_unearned_income"))).toBeUndefined();
  });

  it("the distributions are earned income on line 1", () => {
    const run = evaluate(
      { ...facts, [KEYS.qualifiedDisabilityTrustDistributions]: 20_000 },
      {},
      categories,
    );
    expect(run.value("form-1040.line.11b")).toBe(23_000);
    expect(run.value(LINE("1_child_unearned_income"))).toBe(3_000);
    expect(run.value(LINE("5_net_unearned_income"))).toBe(300);
  });

  it("a trust that is not a qualified disability trust: all unearned income", () => {
    const run = evaluate(
      { ...facts, [KEYS.qualifiedDisabilityTrustDistributions]: 0 },
      {},
      categories,
    );
    expect(run.value(LINE("1_child_unearned_income"))).toBe(23_000);
  });
});
