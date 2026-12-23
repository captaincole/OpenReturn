/*
 * Line 3, rents received: "If you received rental income from real estate ...
 * report the income on line 3" (irs-1040se-inst-2025::sec::line-3::b01). A
 * rental real estate property rented at a fair rental for some days, with no
 * stated rent, waits on its fact: a blank line 3 is not $0 of rent, so line 21
 * must not show its expenses as a loss. Reported in issue #1146. Built on alex:
 * a single W-2 filer.
 */

import { describe, expect, it } from "vitest";
import { makeRentalFactKey, type RentalFactValue } from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { alexScenario as base } from "../../../scenarios/alex/index.js";

const PROPERTY_KEY = makeRentalFactKey("duplex");

const row = (key: string, value: unknown, category: string): TaxFactRow => ({
  ...base.facts[0]!,
  id: `f-${key}`,
  key,
  category,
  value,
});

/* Rented 180 days at a fair rental, $500 of repairs, no rent stated. */
const duplex: RentalFactValue = {
  propertyType: "multi_family",
  address: { street: "12 Elm St", city: "Salem", state: "OR", zip: "97301" },
  fairRentalDays: 180,
  personalUseDays: 0,
  expenses: { repairs: 500 },
  activeParticipation: true,
  materiallyParticipated: false,
  allInvestmentAtRisk: true,
  priorYearUnallowedLoss: 0,
  qualifiedBusiness: false,
  tradeOrBusiness: false,
};

function evaluate(rental: RentalFactValue) {
  const result = evaluateScenario({
    filing: { id: "rents-not-stated-test", taxYear: base.taxYear },
    facts: [
      ...base.facts,
      row(PROPERTY_KEY, rental, "rental"),
      row("rental.payments_require_1099", false, "rental"),
      row("rental.real_estate_professional", false, "rental"),
    ],
    decisions: base.decisions,
    authEmail: null,
  });
  const form = result.forms.get("schedule-e");
  const value = (id: string) => {
    const found = form?.fields.find((each) => each.fieldId === `schedule-e.${id}`)?.result;
    return found?.ok ? found.value : undefined;
  };
  return {
    value,
    missing: form?.missingInputs ?? [],
    pending: pendingInputs(result).pendingFacts,
  };
}

describe("a rental real estate property with no stated rent", () => {
  it("waits on the property's fact and shows no loss on lines 21 and 26", () => {
    const run = evaluate(duplex);
    expect(run.missing).toContain(PROPERTY_KEY);
    expect(run.pending).toContain(PROPERTY_KEY);
    expect(run.value("0.line.21_income_or_loss_a")).toBeUndefined();
    expect(run.value("0.line.26_total_income_or_loss")).toBeUndefined();
  });

  it("takes a stated rent of 0: the repairs are a $500 loss", () => {
    const run = evaluate({ ...duplex, rentsReceived: 0 });
    expect(run.missing).not.toContain(PROPERTY_KEY);
    expect(run.value("0.line.21_income_or_loss_a")).toBe(-500);
  });

  it("takes a stated rent of $1,000: $500 of income", () => {
    const run = evaluate({ ...duplex, rentsReceived: 1000 });
    expect(run.missing).not.toContain(PROPERTY_KEY);
    expect(run.value("0.line.21_income_or_loss_a")).toBe(500);
    expect(run.value("0.line.26_total_income_or_loss")).toBe(500);
  });

  it("asks nothing of a property rented no days at a fair rental", () => {
    const run = evaluate({ ...duplex, fairRentalDays: 0 });
    expect(run.missing).not.toContain(PROPERTY_KEY);
  });
});
