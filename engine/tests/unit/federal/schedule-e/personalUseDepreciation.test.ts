/*
 * Form 4562 depreciation of a unit with personal-use days. "If you use the
 * dwelling unit for both rental and personal purposes ... You can deduct
 * depreciation only on the part of the property used for rental purposes"
 * (Pub. 527 chapter 5; Worksheet 5-1 line 6b, the rental portion of
 * depreciation), and Form 4562 column (c) is the "basis for depreciation
 * (business/investment use only)". The engine gives each asset the unit's rental
 * share as its business use. Built on alex: a single W-2 filer.
 */

import { describe, expect, it } from "vitest";
import { makeRentalFactKey, type RentalFactValue } from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { alexScenario as base } from "../../../scenarios/alex/index.js";

const row = (key: string, value: unknown, category = "rental"): TaxFactRow => ({
  ...base.facts[0]!,
  id: `f-${key}`,
  key,
  category,
  value,
});

/* 63 rental days and 7 personal days: 90% rental, not a home. Bought in July 2025. */
const cabin: RentalFactValue = {
  propertyType: "single_family",
  address: { street: "9 Shore Rd", city: "Bend", state: "OR", zip: "97701" },
  fairRentalDays: 63,
  personalUseDays: 7,
  rentsReceived: 10000,
  expenses: { repairs: 1000 },
  depreciation: {
    assets: [
      {
        description: "Cabin (building)",
        placedInService: "2025-07-15",
        cost: 110000,
        recoveryClass: "residential_rental",
        method: "SL",
        convention: "MM",
      },
    ],
  },
  allInvestmentAtRisk: true,
  activeParticipation: true,
  priorYearUnallowedLoss: 0,
  qualifiedBusiness: false,
};

function evaluate(value: RentalFactValue) {
  const result = evaluateScenario({
    filing: { id: "personal-use-depreciation-test", taxYear: base.taxYear },
    facts: [
      ...base.facts,
      row(makeRentalFactKey("cabin"), value),
      row("rental.payments_require_1099", false),
      row("rental.real_estate_professional", false),
    ],
    decisions: base.decisions,
    authEmail: null,
  });
  return (formId: string, id: string) => {
    const found = result.forms
      .get(formId)
      ?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
    return found?.ok ? found.value : found;
  };
}

describe("Form 4562 depreciation with personal use (Pub. 527 Worksheet 5-1 line 6b)", () => {
  it("depreciates the rental part of the basis and puts it on line 18", () => {
    const field = evaluate(cabin);
    // Column (c): $110,000 × 90% = $99,000; July, mid-month: 1.667% = $1,650.
    expect(field("form-4562", "0.line.19i_row1_basis")).toBe(99000);
    expect(field("form-4562", "1.line.22_total")).toBe(1650);
    expect(field("schedule-e", "0.line.18_depreciation_or_depletion_a")).toBe(1650);
    // Rents $10,000 less repairs $900 and depreciation $1,650.
    expect(field("schedule-e", "0.line.21_income_or_loss_a")).toBe(7450);
  });

  it("divides last year's MACRS by the same share", () => {
    const older = { ...cabin, depreciation: { priorYearMacrs: 4000 } };
    expect(evaluate(older)("schedule-e", "0.line.18_depreciation_or_depletion_a")).toBe(3600);
  });
});
