/*
 * Complete disposition of a passive rental property (IRC § 469(g)(1);
 * irs-8582-inst-2025::sec::reporting-an-entire-disposition-on-form-4797-or::b01–b03):
 * - Overall gain (Example 1): enters Form 8582 Part IV/V with disposition gain
 *   in col (a), current loss in col (b), and prior-year unallowed loss in col (c);
 *   full loss is allowed on Schedule E line 22.
 * - Overall loss: stays off Form 8582, releases current and prior-year losses in
 *   full on Schedule E line 22, and lowers Form 8582 line 6 MAGI when another
 *   passive activity uses Part II.
 * - Former passive activity disposed of entirely: stays off Form 8582 and
 *   releases its prior-year unallowed loss on Schedule E line 22.
 */

import { describe, expect, it } from "vitest";
import {
  makeBusinessPropertySaleFactKey,
  makeRentalFactKey,
  makeW2FactKey,
  RENTAL_KEYS,
  SECTION_1231_KEYS,
  type BusinessPropertySaleFactValue,
  type RentalFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { alexScenario as base } from "../../../scenarios/alex/index.js";

const row = (category: string, key: string, value: unknown): TaxFactRow => ({
  ...base.facts[0]!,
  id: `f-${key}`,
  category,
  key,
  value,
});

function wagesFact(box1: number): TaxFactRow {
  const existing = base.facts.find((fact) => fact.key.startsWith("employer."))!;
  return {
    ...existing,
    key: makeW2FactKey("northstar"),
    value: {
      ...(existing.value as Record<string, unknown>),
      box1,
      box3: Math.min(box1, 176100),
      box5: box1,
    },
  };
}

function rental(street: string, overrides: Partial<RentalFactValue>): RentalFactValue {
  return {
    propertyType: "single_family",
    address: { street, city: "Austin", state: "TX", zip: "78701" },
    fairRentalDays: 180,
    personalUseDays: 0,
    rentsReceived: 10_000,
    expenses: { taxes: 12_800 },
    activeParticipation: true,
    activeParticipationWhenLossArose: true,
    allInvestmentAtRisk: true,
    priorYearUnallowedLoss: 0,
    ...overrides,
  };
}

function evaluateWith(wages: number, extra: TaxFactRow[]) {
  const facts: TaxFactRow[] = [
    ...base.facts.filter((fact) => !fact.key.startsWith("employer.")),
    wagesFact(wages),
    row("rental", RENTAL_KEYS.paymentsRequire1099, false),
    ...extra,
  ];
  const scenario = evaluateScenario({
    filing: { id: "rental-disposition-test", taxYear: base.taxYear },
    facts,
    decisions: base.decisions,
    authEmail: null,
  });
  const value = (formId: string, id: string) => {
    const found = scenario.forms.get(formId)?.fields.find((each) => each.fieldId === id)?.result;
    return found?.ok ? found.value : undefined;
  };
  const files = (formId: string) => {
    const form = scenario.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  return { scenario, value, files };
}

describe("Form 8582 rental complete disposition (disposedOfEntirely)", () => {
  it("Example 1 (overall gain): enters Part IV with Form 4797 gain in col (a) and allows full loss on Schedule E line 22", () => {
    /*
     * Form 8582 Example 1 numbers:
     * Form 4797 sale: basis $100,000, depreciation allowed $8,225, proceeds $107,300 ->
     * total gain $15,525 (Part III section 1250 straight-line: $7,300 + $8,225 = $15,525 on Part I).
     * Current year Schedule E loss: -$2,800; prior-year unallowed loss: $12,650.
     * Overall gain: $15,525 - $2,800 - $12,650 = +$75 >= 0 -> stays on Form 8582 Part IV.
     */
    const sale: BusinessPropertySaleFactValue = {
      description: "101 Maple St rental house",
      kind: "section_1250",
      dateAcquired: "2018-03-01",
      dateSold: "2025-07-01",
      grossSalesPrice: 107_300,
      costOrOtherBasis: 100_000,
      depreciationAllowed: 8_225,
      rentalId: "maple",
    };
    const run = evaluateWith(200_000, [
      row("rental", RENTAL_KEYS.realEstateProfessional, false),
      row(
        "rental",
        makeRentalFactKey("maple"),
        rental("101 Maple St", {
          rentsReceived: 10_000,
          expenses: { taxes: 12_800 }, // line 21 = -2,800
          priorYearUnallowedLoss: 12_650,
          disposedOfEntirely: true,
        }),
      ),
      row("other", makeBusinessPropertySaleFactKey("maple-sale"), sale),
      row("other", SECTION_1231_KEYS.nonrecapturedLosses, 0),
    ]);

    expect(run.files("form-8582")).toBe(true);
    expect(run.value("form-8582", "form-8582.0.part4.row_1_col_a_net_income")).toBe(15_525);
    expect(run.value("form-8582", "form-8582.0.part4.row_1_col_b_net_loss")).toBe(2_800);
    expect(run.value("form-8582", "form-8582.0.part4.row_1_col_c_unallowed_loss")).toBe(12_650);
    expect(run.value("form-8582", "form-8582.0.part4.row_1_col_d_gain")).toBe(75);
    expect(run.value("schedule-e", "schedule-e.0.line.22_deductible_loss_a")).toBe(15_450);
    expect(run.value("schedule-e", "schedule-e.0.line.26_total_income_or_loss")).toBe(-15_450);
  });

  it("overall loss with high MAGI: stays off Form 8582 and releases full current and prior-year loss on Schedule E line 22", () => {
    // Wages $220,000 (> $150,000 phaseout): special allowance would be $0 without IRC § 469(g).
    const run = evaluateWith(220_000, [
      row("rental", RENTAL_KEYS.realEstateProfessional, false),
      row(
        "rental",
        makeRentalFactKey("birch"),
        rental("202 Birch St", {
          rentsReceived: 6_000,
          expenses: { taxes: 10_000 }, // line 21 = -4,000
          priorYearUnallowedLoss: 18_000,
          disposedOfEntirely: true,
        }),
      ),
    ]);

    expect(run.files("form-8582")).toBe(false);
    expect(run.scenario.forms.get("schedule-e")?.missingInputs).toEqual([]);
    expect(run.value("schedule-e", "schedule-e.0.line.21_income_or_loss_a")).toBe(-4_000);
    expect(run.value("schedule-e", "schedule-e.0.line.22_deductible_loss_a")).toBe(22_000);
    expect(run.value("schedule-e", "schedule-e.0.line.26_total_income_or_loss")).toBe(-22_000);
  });

  it("overall loss alongside another passive rental: stays off Form 8582 and reduces Form 8582 line 6 MAGI", () => {
    // Wages $130,000; disposed rental overall loss -$20,000 reduces line 6 MAGI from $130,000 to $110,000.
    const run = evaluateWith(130_000, [
      row("rental", RENTAL_KEYS.realEstateProfessional, false),
      row(
        "rental",
        makeRentalFactKey("disposed"),
        rental("202 Birch St", {
          rentsReceived: 5_000,
          expenses: { taxes: 10_000 }, // -5,000
          priorYearUnallowedLoss: 15_000, // total released = 20,000
          disposedOfEntirely: true,
        }),
      ),
      row(
        "rental",
        makeRentalFactKey("ongoing"),
        rental("303 Cedar St", {
          rentsReceived: 8_000,
          expenses: { taxes: 28_000 }, // -20,000 passive loss
          priorYearUnallowedLoss: 0,
          disposedOfEntirely: false,
        }),
      ),
    ]);

    expect(run.files("form-8582")).toBe(true);
    // Only the ongoing rental appears in Part IV.
    expect(run.value("form-8582", "form-8582.0.part4.row_1_name")).toBe(
      "303 Cedar St, Austin, TX 78701",
    );
    expect(run.value("form-8582", "form-8582.0.part4.row_2_name")).toBeUndefined();
    // Line 6 MAGI includes Alex's non-rental income minus the $20,000 released loss.
    const line6 = run.value("form-8582", "form-8582.0.line.6_modified_agi") as number;
    expect(line6).toBeLessThan(120_000);
    // Disposed rental allows full $20,000 on Schedule E line 22a.
    expect(run.value("schedule-e", "schedule-e.0.line.22_deductible_loss_a")).toBe(20_000);
  });

  it("former passive activity disposed of entirely: releases prior-year unallowed loss on Schedule E line 22", () => {
    const run = evaluateWith(200_000, [
      row("rental", RENTAL_KEYS.realEstateProfessional, true),
      row(
        "rental",
        makeRentalFactKey("former"),
        rental("404 Pine St", {
          rentsReceived: 12_000,
          expenses: { taxes: 10_000 }, // line 21 = +2,000
          materiallyParticipated: true,
          priorYearUnallowedLoss: 9_000,
          disposedOfEntirely: true,
        }),
      ),
    ]);

    expect(run.files("form-8582")).toBe(false);
    expect(run.scenario.forms.get("schedule-e")?.missingInputs).toEqual([]);
    expect(run.value("schedule-e", "schedule-e.0.line.21_income_or_loss_a")).toBe(2_000);
    expect(run.value("schedule-e", "schedule-e.0.line.22_deductible_loss_a")).toBe(9_000);
    expect(run.value("schedule-e", "schedule-e.0.line.26_total_income_or_loss")).toBe(-7_000);
  });
});
