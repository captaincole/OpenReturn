/*
 * IRC 280E on Schedule C (usc-26-2025::sec::s280e::text): a business subject
 * to it claims no expense, so line 29 is line 7 (gross receipts less the cost
 * of goods sold, cfr-26-2025::sec::s1.61-3::a), and every reader of line 31
 * takes the larger profit. The nalesean store: $900,000 of receipts, $420,000
 * of cost of goods sold and $310,000 of expenses.
 */

import { describe, expect, it } from "vitest";
import {
  CA_HIGH_ROAD_CANNABIS_KEYS,
  makeBusinessFactKey,
  statedBusinessesOnReturn,
  type BusinessFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import type { CreditSource } from "../../../../src/federal/3800/filingInfo.js";
import { withSection280ECreditGaps } from "../../../../src/federal/3800/section280E.js";
import { evaluateScenario } from "../../../../src/index.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";
import { naleseanScenario as base } from "../../../scenarios/synthetic/nalesean/index.js";

const KEY = makeBusinessFactKey("tairen-leaf");

type Change = (value: BusinessFactValue) => BusinessFactValue;

function factsWith(change: Change, extra: TaxFactRow[] = []): TaxFactRow[] {
  const facts = base.facts.map((fact) =>
    fact.key === KEY ? { ...fact, value: change(fact.value as BusinessFactValue) } : fact,
  );
  return [...facts, ...extra];
}

function evaluate(change: Change, extra: TaxFactRow[] = []) {
  const result = evaluateScenario({
    filing: { id: "section-280e-test", taxYear: base.taxYear },
    facts: factsWith(change, extra),
    decisions: base.decisions,
    authEmail: null,
  });
  return (formId: string, fieldId: string) => {
    const field = result.forms
      .get(formId)
      ?.fields.find((each) => each.fieldId === `${formId}.${fieldId}`);
    if (field === undefined) return undefined;
    if (field.result.ok) return field.result.value;
    // A blank line is "blocked"; a case the engine does not handle is unsupported.
    return field.result.unsupported === true ? { gap: field.result.reason } : undefined;
  };
}

const unstated: Change = ({ subjectToSection280E: _, ...value }) => value;

describe("Schedule C with the answer unstated", () => {
  const field = evaluate(unstated);

  it("deducts the expenses, as before", () => {
    expect(field("schedule-c", "0.line.26")).toBe(150000);
    expect(field("schedule-c", "0.line.28")).toBe(310000);
    expect(field("schedule-c", "0.line.29")).toBe(170000);
    expect(field("schedule-c", "0.line.31")).toBe(170000);
    expect(field("schedule-se", "0.line.2")).toBe(170000);
  });
});

describe("Schedule C for a business subject to IRC 280E, with a profit", () => {
  const field = evaluate((value) => value);

  it("keeps the cost of goods sold and claims no expense", () => {
    expect(field("schedule-c", "0.line.4")).toBe(420000);
    expect(field("schedule-c", "0.line.7")).toBe(480000);
    expect(field("schedule-c", "0.line.26")).toBeUndefined();
    expect(field("schedule-c", "0.line.28")).toBeUndefined();
    expect(field("schedule-c", "1.line.48_amount_1")).toBeUndefined();
    expect(field("schedule-c", "0.line.29")).toBe(480000);
    expect(field("schedule-c", "0.line.31")).toBe(480000);
  });

  it("carries the larger profit to Schedule 1, Schedule SE and the QBI deduction", () => {
    expect(field("schedule-1", "0.line.3")).toBe(480000);
    // 480,000 x 92.35%: net earnings are the profit as figured for income tax (section 1402(a)).
    expect(field("schedule-se", "0.line.4a")).toBe(443280);
    // 480,000 less half the self-employment tax, 17,346.
    expect(field("form-8995-a", "0.line.2_a")).toBe(462654);
  });

  it("allocates no W-2 wages to QBI: the wage expense is disallowed (decision qbi-1)", () => {
    expect(field("form-8995-a", "0.line.4_a")).toBe(0);
    expect(field("form-1040", "line.13a")).toBe(0);
  });
});

describe("the W-2 wages of a business subject to IRC 280E with labor in Part III", () => {
  it("make its QBI a gap: no fact says which wages are in line 37", () => {
    const field = evaluate((value) => ({
      ...value,
      costOfGoodsSold: { ...value.costOfGoodsSold, costOfLabor: 40000 },
    }));
    expect(field("form-8995-a", "0.line.2_a")).toMatchObject({
      gap: expect.stringContaining("IRC 280E"),
    });
  });
});

describe("Schedule C for a business subject to IRC 280E, expenses above gross income", () => {
  const smallStore: Change = (value) => ({ ...value, grossReceipts: 500000 });

  it("still has a federal profit: gross income less nothing", () => {
    const field = evaluate(smallStore);
    expect(field("schedule-c", "0.line.29")).toBe(80000);
    expect(field("schedule-c", "0.line.31")).toBe(80000);
  });

  it("takes a loss only when the cost of goods sold is above the receipts", () => {
    const field = evaluate((value) => ({
      ...value,
      grossReceipts: 400000,
      allInvestmentAtRisk: true,
    }));
    expect(field("schedule-c", "0.line.29")).toBe(-20000);
    expect(field("schedule-c", "0.line.31")).toBe(-20000);
  });
});

describe("the home office of a business subject to IRC 280E", () => {
  const office: Change = (value) => ({
    ...value,
    homeOffice: {
      homeSquareFeet: 2000,
      businessSquareFeet: 200,
      sameAreaAllYear: true,
      allGrossIncomeFromHome: true,
    },
  });

  it("claims no line 30", () => {
    const field = evaluate(office);
    expect(field("schedule-c", "0.line.30")).toBeUndefined();
    expect(field("schedule-c", "0.line.31")).toBe(480000);
  });
});

describe("the business that earns FTB 3820's credit", () => {
  const credit = (activityKey: string): TaxFactRow => ({
    id: "f-high-road",
    userId: base.userId,
    taxYear: base.taxYear,
    category: "self_employment",
    key: CA_HIGH_ROAD_CANNABIS_KEYS.business,
    value: { activityKey, licenseType: "type_10_retailer" },
    sourceNote: "test",
    createdAt: "2026-12-10T00:00:00Z",
  });

  it("is subject to IRC 280E with no answer (decision facts-2)", () => {
    const facts = factsWith(unstated, [credit("ca_cannabis_activity.tairen-leaf")]);
    const [store] = statedBusinessesOnReturn(facts, false).businesses;
    expect(store?.value.subjectToSection280E).toBe(true);
  });

  it("does not reach a business the credit's activity does not name", () => {
    const facts = factsWith(unstated, [credit("ca_cannabis_activity.another-store")]);
    const [store] = statedBusinessesOnReturn(facts, false).businesses;
    expect(store?.value.subjectToSection280E).toBeUndefined();
  });
});

describe("a credit of a business subject to IRC 280E", () => {
  const tipCredit: TaxFactRow = {
    id: "f-tip",
    userId: base.userId,
    taxYear: base.taxYear,
    category: "self_employment",
    key: "tip_credit.tairen-leaf",
    value: { businessKey: KEY },
    sourceNote: "test",
    createdAt: "2026-12-10T00:00:00Z",
  };
  const source: CreditSource = {
    credit: { line: "4f", key: "tip_credit.tairen-leaf", amount: 900, passive: false },
  };
  const gapOf = (sources: CreditSource[]) =>
    sources.map(({ credit }) => [credit.line, typeof credit.amount]);

  it("is a gap on its own line", () => {
    const inputs = makeResolverInputs({
      facts: factsWith((value) => value, [tipCredit]),
      decisions: [],
    });
    expect(gapOf(withSection280ECreditGaps(inputs, [source]))).toEqual([["4f", "object"]]);
  });

  it("is a gap on line 1zz when its form summed it under another key", () => {
    const inputs = makeResolverInputs({
      facts: factsWith((value) => value, [tipCredit]),
      decisions: [],
    });
    const other = { credit: { ...source.credit, key: "form-8846" } };
    expect(gapOf(withSection280ECreditGaps(inputs, [other]))).toEqual([
      ["4f", "number"],
      ["1zz", "object"],
    ]);
  });

  it("stays when the business is not subject to the rule", () => {
    const inputs = makeResolverInputs({ facts: factsWith(unstated, [tipCredit]), decisions: [] });
    expect(withSection280ECreditGaps(inputs, [source])).toEqual([source]);
  });
});
