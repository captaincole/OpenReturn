/*
 * The estimated tax facts on a whole return: a payment counts with or without
 * its day, and one that no form can read is asked again, never counted as
 * nothing. Wren's return has none of these facts.
 */

import { describe, expect, it } from "vitest";
import {
  CA_PAYMENT_KEYS,
  ESTIMATED_TAX_KEYS,
  makeEstimatedTaxPaymentFactKey,
  STATE_INCOME_TAX_KEYS,
} from "../../src/facts/index.js";
import type { TaxFactRow } from "../../src/facts/rows.js";
import { readyToFile } from "../../src/index.js";
import { scenarioHarness } from "../helpers/scenarioHarness.js";
import { wrenScenario as wren } from "../scenarios/synthetic/wren/index.js";

const { evaluate } = scenarioHarness(wren, { formId: "form-1040" });

const Q1 = makeEstimatedTaxPaymentFactKey("q1");
const Q2 = makeEstimatedTaxPaymentFactKey("q2");

const row = (key: string, value: unknown, category = "estimated_payments"): TaxFactRow => ({
  ...wren.facts[0]!,
  id: `f-${key}`,
  category,
  key,
  value,
});

const withFacts = (...facts: TaxFactRow[]) => evaluate([...wren.facts, ...facts]);
const refund = (run: ReturnType<typeof evaluate>) => run.line("line.34") as number;

describe("a 2025 estimated tax payment", () => {
  it("counts on line 26 as an amount alone, with no day", () => {
    const run = withFacts(row(Q1, 1000), row(Q2, { date: "2025-06-16", amount: 1000 }));
    expect(run.line("line.26")).toBe(2000);
    expect(refund(run)).toBe(refund(evaluate()) + 2000);
    expect(readyToFile(run.pending)).toBe(true);
  });

  it("counts under its key, whatever category it was recorded in", () => {
    const run = withFacts(row(Q1, { date: "2025-04-15", amount: 1000 }, "other"));
    expect(run.line("line.26")).toBe(1000);
  });
});

describe("a saved payment that no form can read", () => {
  it.each<[string, unknown]>([
    [Q1, "1,000"],
    [Q1, -1000],
    [Q1, [1000]],
    [Q1, { date: "2025-04-15" }],
    [Q1, { date: "2025-04-15", amount: "1000" }],
    [Q1, { date: 20250415, amount: 1000 }],
    [Q1, { amount: 1000, taxYear: 2024 }],
    [ESTIMATED_TAX_KEYS.priorYearOverpaymentApplied, "2,000"],
    [ESTIMATED_TAX_KEYS.extensionPayment, "2000"],
    [CA_PAYMENT_KEYS.estimatedTax, { date: "2025-04-15", amount: 3000 }],
    [STATE_INCOME_TAX_KEYS.estimatedPayments, "1,200"],
  ])("%s = %j is a pending fact", (key, value) => {
    const { pending } = withFacts(row(key, value));
    expect(pending.pendingFacts).toEqual([key]);
    expect(readyToFile(pending)).toBe(false);
  });
});

/* An answer of none, and a penalty-form answer taken back: neither leaves an amount out. */
describe("a saved value that states no payment", () => {
  it.each<[string, unknown]>([
    [Q1, 0],
    [Q1, null],
    [Q1, { date: "2025-06-16", amount: 0 }],
    [ESTIMATED_TAX_KEYS.extensionPayment, null],
    [CA_PAYMENT_KEYS.estimatedTax, false],
    [ESTIMATED_TAX_KEYS.waiverRequest, "none"],
    [ESTIMATED_TAX_KEYS.waiverRequest, null],
    ["ca_estimated_tax_penalty.uneven_withholding", null],
  ])("%s = %j leaves the return ready", (key, value) => {
    const run = withFacts(row(key, value));
    expect(run.line("line.26")).toBeUndefined();
    expect(readyToFile(run.pending)).toBe(true);
  });
});
