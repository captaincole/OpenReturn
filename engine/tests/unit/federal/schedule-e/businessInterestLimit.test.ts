/*
 * Lines 12 and 13 and the limit on business interest (section 163(j); law audit
 * schedule-e-F2). "If your rental real estate activity is a trade or business,
 * you must file Form 8990 to deduct any interest expenses of that rental real
 * estate activity unless you meet one of the filing exceptions", and "figure the
 * limit on your business interest expenses on Form 8990 before completing lines
 * 12 and 13" (irs-1040se-inst-2025::sec::lines-12-and-13::b02). Built on alex: a
 * single W-2 filer.
 */

import { describe, expect, it } from "vitest";
import {
  BUSINESS_INTEREST_LIMIT_KEY,
  makeRentalFactKey,
  type BusinessInterestLimitFactValue,
  type RentalFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { alexScenario as base } from "../../../scenarios/alex/index.js";

const TOWER = makeRentalFactKey("tower");

const row = (key: string, value: unknown, category: string): TaxFactRow => ({
  ...base.facts[0]!,
  id: `f-${key}`,
  key,
  category,
  value,
});

/* The audit's example: $35,000,000 of rents and $1,000,000 of mortgage interest. */
const tower: RentalFactValue = {
  propertyType: "commercial",
  address: { street: "1 Market St", city: "Portland", state: "OR", zip: "97204" },
  fairRentalDays: 365,
  personalUseDays: 0,
  rentsReceived: 35000000,
  expenses: { other: 33500000, otherDescription: "Operating costs", mortgageInterest: 1000000 },
  materiallyParticipated: true,
  allInvestmentAtRisk: true,
  priorYearUnallowedLoss: 0,
  qualifiedBusiness: false,
};

function evaluate(property: RentalFactValue, answers?: BusinessInterestLimitFactValue) {
  const result = evaluateScenario({
    filing: { id: "rental-interest-limit-test", taxYear: base.taxYear },
    facts: [
      ...base.facts,
      row(TOWER, property, "rental"),
      row("rental.payments_require_1099", false, "rental"),
      row("rental.real_estate_professional", true, "rental"),
      ...(answers ? [row(BUSINESS_INTEREST_LIMIT_KEY, answers, "other")] : []),
    ],
    decisions: base.decisions,
    authEmail: null,
  });
  const form = result.forms.get("schedule-e");
  const field = (id: string) =>
    form?.fields.find((each) => each.fieldId === `schedule-e.${id}`)?.result as
      { ok: boolean; value?: unknown; unsupported?: boolean } | undefined;
  const value = (id: string) => {
    const found = field(id);
    return found?.ok ? found.value : undefined;
  };
  const form8990 = (id: string) => {
    const found = result.forms
      .get("form-8990")
      ?.fields.find((each) => each.fieldId === `form-8990.${id}`)?.result as
      { ok: boolean; value?: unknown } | undefined;
    return found?.ok ? found.value : undefined;
  };
  return { field, value, form8990, missing: form?.missingInputs ?? [] };
}

const LINE_12 = "0.line.12_mortgage_interest_a";
const LINE_21 = "0.line.21_income_or_loss_a";
const NOT_SMALL = { taxShelter: false, averageAnnualGrossReceipts: 36000000 };

describe("a rental real estate business and the business interest limit (schedule-e-F2)", () => {
  it("waits on the small business answers when the receipts pass $31 million", () => {
    const run = evaluate(tower);
    expect(run.value(LINE_12)).toBeUndefined();
    expect(run.value(LINE_21)).toBeUndefined();
    expect(run.missing).toContain(BUSINESS_INTEREST_LIMIT_KEY);
  });

  it("deducts the interest in full for a small business taxpayer", () => {
    const run = evaluate(tower, { taxShelter: false, averageAnnualGrossReceipts: 29000000 });
    expect(run.value(LINE_12)).toBe(1000000);
    expect(run.value(LINE_21)).toBe(500000);
  });

  it("deducts it in full for an electing real property business", () => {
    const run = evaluate(tower, { ...NOT_SMALL, rentalsAndFarmsOutsideLimit: true });
    expect(run.value(LINE_12)).toBe(1000000);
  });

  /*
   * The audit's example. Line 22 is the rental's $500,000 with its $1,000,000
   * of interest added back, $1,500,000; 30% of it is $450,000, so line 31
   * disallows $550,000 and line 12 deducts $450,000 (irs-8990-inst-2025::sec::line-30::b02).
   */
  it("deducts the interest Form 8990 allows for a rental under the limit", () => {
    const run = evaluate(tower, { ...NOT_SMALL, rentalsAndFarmsOutsideLimit: false });
    expect(run.value(LINE_12)).toBe(450000);
    expect(run.value(LINE_21)).toBe(1050000);
    expect(run.form8990("0.line.22_adjusted_taxable_income")).toBe(1500000);
    expect(run.form8990("1.line.31_disallowed_business_interest_expense")).toBe(550000);
  });

  // who-must-file::b02: an electing real property trade or business is excepted; the answers name it.
  it("deducts it in full for a rental the answers name as excepted", () => {
    const run = evaluate(tower, {
      ...NOT_SMALL,
      rentalsAndFarmsOutsideLimit: false,
      exceptedBusinessKeys: [TOWER],
    });
    expect(run.value(LINE_12)).toBe(1000000);
    expect(run.value(LINE_21)).toBe(500000);
  });

  it("is a gap, never the whole interest, for a rental under the limit with a loss", () => {
    const losing = { ...tower, expenses: { ...tower.expenses, other: 34500000 } };
    const run = evaluate(losing, { ...NOT_SMALL, rentalsAndFarmsOutsideLimit: false });
    expect(run.field(LINE_12)?.unsupported).toBe(true);
    expect(run.field(LINE_21)?.unsupported).toBe(true);
  });

  it("asks nothing of a rental that is not a trade or business", () => {
    const run = evaluate({ ...tower, tradeOrBusiness: false });
    expect(run.value(LINE_12)).toBe(1000000);
    expect(run.missing).not.toContain(BUSINESS_INTEREST_LIMIT_KEY);
  });

  it("asks nothing of an ordinary rental", () => {
    const small = { ...tower, rentsReceived: 40000, expenses: { mortgageInterest: 12000 } };
    const run = evaluate(small);
    expect(run.value(LINE_12)).toBe(12000);
    expect(run.missing).not.toContain(BUSINESS_INTEREST_LIMIT_KEY);
  });
});
