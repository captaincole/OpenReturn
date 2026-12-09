/*
 * More than three rental real estate or royalty properties on Schedule E Part I
 * (irs-1040se-inst-2025::sec::income-or-loss-from-rental-real::b01):
 * - Properties 1–3 print on copy 0 (columns A–C), properties 4–6 on copy 1
 *   (columns A–C), and so on.
 * - Lines A, B and 23a–26 print only on copy 0, with lines 23a–26 combining
 *   every property across all copies.
 * - Form 8582 and Form 8995 include properties on copy 1+.
 */

import { beforeAll, describe, expect, it } from "vitest";
import { loadFromFixtures, type Catalog } from "../../../../src/catalog.js";
import { evaluateForm, type EvaluateFormSharedState } from "../../../../src/engine.js";
import {
  makeRentalFactKey,
  RENTAL_KEYS,
  type RentalFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { scheduleESpec } from "../../../../src/federal/schedule-e/spec.js";
import { evaluateScenario } from "../../../../src/index.js";
import { catalogPath } from "../../../helpers/formPaths.js";
import { alexScenario as base } from "../../../scenarios/alex/index.js";

let catalog: Catalog;

beforeAll(async () => {
  scheduleESpec.register?.();
  catalog = await loadFromFixtures([catalogPath(scheduleESpec)]);
});

const row = (category: string, key: string, value: unknown): TaxFactRow => ({
  ...base.facts[0]!,
  id: `f-${key}`,
  category,
  key,
  value,
});

function rental(
  street: string,
  rentsReceived: number,
  expenses: RentalFactValue["expenses"],
  extra: Partial<RentalFactValue> = {},
): RentalFactValue {
  return {
    propertyType: "single_family",
    address: { street, city: "Austin", state: "TX", zip: "78701" },
    fairRentalDays: 365,
    personalUseDays: 0,
    rentsReceived,
    expenses,
    activeParticipation: true,
    allInvestmentAtRisk: true,
    priorYearUnallowedLoss: 0,
    ...extra,
  };
}

function evaluateWithRentals(rentals: Array<[string, RentalFactValue]>) {
  const facts: TaxFactRow[] = [
    ...base.facts,
    ...rentals.map(([slug, value]) => row("rental", makeRentalFactKey(slug), value)),
    row("rental", RENTAL_KEYS.paymentsRequire1099, false),
    row("rental", RENTAL_KEYS.realEstateProfessional, false),
  ];
  const scenario = evaluateScenario({
    filing: { id: "schedule-e-four-rentals", taxYear: base.taxYear },
    facts,
    decisions: base.decisions,
    authEmail: null,
  });
  const value = (formId: string, id: string) => {
    const found = scenario.forms.get(formId)?.fields.find((each) => each.fieldId === id)?.result;
    return found?.ok ? found.value : undefined;
  };
  const copyCount = scheduleESpec.copies!.count(scenario.filingInfo);
  const shared: EvaluateFormSharedState = {
    fieldResults: new Map(),
    formMustFiles: new Map(),
    settling: true,
  };
  for (const [formId, form] of scenario.forms) {
    shared.formMustFiles.set(formId, form.mustFile);
    if (formId === "schedule-e") continue;
    for (const field of form.fields) shared.fieldResults.set(field.fieldId, field.result);
  }
  const copy1Info = scheduleESpec.copies!.select(scenario.filingInfo, 1);
  const copy1Form = evaluateForm(
    "schedule-e",
    { ...scenario.ctx, filingInfo: copy1Info },
    catalog,
    shared,
  );
  const copy1Value = (id: string) => {
    const found = copy1Form.fields.find((each) => each.fieldId === id)?.result;
    return found?.ok ? found.value : undefined;
  };
  return { scenario, value, copyCount, copy1Value };
}

describe("Schedule E Part I with more than three rental properties", () => {
  it("combines all four properties on copy 0 lines 23a–26 and prints property 4 on copy 1", () => {
    const run = evaluateWithRentals([
      ["p1", rental("101 Oak St", 12000, { mortgageInterest: 2000, taxes: 1000 })], // +9,000
      ["p2", rental("202 Elm St", 15000, { mortgageInterest: 3000, taxes: 2000 })], // +10,000
      ["p3", rental("303 Pine St", 10000, { mortgageInterest: 1000, taxes: 1000 })], // +8,000
      ["p4", rental("404 Cedar St", 18000, { mortgageInterest: 4000, taxes: 3000 })], // +11,000
    ]);

    expect(run.copyCount).toBe(2);
    expect(run.scenario.forms.get("schedule-e")?.missingInputs).toEqual([]);

    // Copy 0: properties 1–3, lines A/B answered, totals 23a–26 include property 4.
    expect(run.value("schedule-e", "schedule-e.0.line.a_payments_require_1099_no")).toBe(true);
    expect(run.value("schedule-e", "schedule-e.0.line.1a_address_a")).toBe(
      "101 Oak St, Austin, TX 78701",
    );
    expect(run.value("schedule-e", "schedule-e.0.line.23a_total_rents")).toBe(55000);
    expect(run.value("schedule-e", "schedule-e.0.line.23c_total_mortgage_interest")).toBe(10000);
    expect(run.value("schedule-e", "schedule-e.0.line.23e_total_expenses")).toBe(17000);
    expect(run.value("schedule-e", "schedule-e.0.line.24_income")).toBe(38000);
    expect(run.value("schedule-e", "schedule-e.0.line.26_total_income_or_loss")).toBe(38000);
    expect(run.value("schedule-e", "schedule-e.1.line.41_total_income_or_loss")).toBe(38000);

    // Copy 1: property 4 in column A; lines A, B and 23a–26 left blank.
    expect(run.copy1Value("schedule-e.0.line.1a_address_a")).toBe("404 Cedar St, Austin, TX 78701");
    expect(run.copy1Value("schedule-e.0.line.1a_address_b")).toBeUndefined();
    expect(run.copy1Value("schedule-e.0.line.3_rents_received_a")).toBe(18000);
    expect(run.copy1Value("schedule-e.0.line.21_income_or_loss_a")).toBe(11000);
    expect(run.copy1Value("schedule-e.0.line.a_payments_require_1099_no")).toBeUndefined();
    expect(run.copy1Value("schedule-e.0.line.23a_total_rents")).toBeUndefined();
    expect(run.copy1Value("schedule-e.0.line.26_total_income_or_loss")).toBeUndefined();
  });

  it("allocates Form 8582 passive losses across all four properties including copy 1", () => {
    const run = evaluateWithRentals([
      ["p1", rental("101 Oak St", 10000, { taxes: 14000 })], // -4,000
      ["p2", rental("202 Elm St", 10000, { taxes: 16000 })], // -6,000
      ["p3", rental("303 Pine St", 10000, { taxes: 15000 })], // -5,000
      ["p4", rental("404 Cedar St", 10000, { taxes: 15000 })], // -5,000
    ]);

    expect(run.scenario.forms.get("form-8582")?.missingInputs).toEqual([]);
    // All four rows appear in Form 8582 Part IV; total loss = 20,000.
    expect(run.value("form-8582", "form-8582.0.part4.row_4_name")).toBe(
      "404 Cedar St, Austin, TX 78701",
    );
    expect(run.value("form-8582", "form-8582.0.part4.row_4_col_b_net_loss")).toBe(5000);
    expect(run.value("form-8582", "form-8582.0.line.1d_rental_combined")).toBe(-20000);
    // Alex MAGI is well under $100,000, so the full $20,000 active-participation loss is allowed.
    expect(run.value("form-8582", "form-8582.0.line.11_total_losses_allowed")).toBe(20000);
    expect(run.value("schedule-e", "schedule-e.0.line.25_losses")).toBe(20000);
    expect(run.value("schedule-e", "schedule-e.0.line.26_total_income_or_loss")).toBe(-20000);
    // Copy 1 column A line 22 shows property 4's allowed loss.
    expect(run.copy1Value("schedule-e.0.line.22_deductible_loss_a")).toBe(5000);
  });

  it("includes a copy-1 qualified rental property in Form 8995 QBI", () => {
    const run = evaluateWithRentals([
      ["p1", rental("101 Oak St", 12000, { taxes: 2000 }, { qualifiedBusiness: false })],
      ["p2", rental("202 Elm St", 12000, { taxes: 2000 }, { qualifiedBusiness: false })],
      ["p3", rental("303 Pine St", 12000, { taxes: 2000 }, { qualifiedBusiness: false })],
      ["p4", rental("404 Cedar St", 25000, { taxes: 5000 }, { qualifiedBusiness: true })], // +20,000 QBI
    ]);

    expect(run.value("form-8995", "form-8995.0.line.1i_c")).toBe(20000);
    expect(run.value("form-8995", "form-8995.0.line.5")).toBe(4000);
  });
});
