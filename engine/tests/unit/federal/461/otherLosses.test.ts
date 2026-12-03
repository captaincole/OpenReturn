/*
 * Who files Form 461 for a business loss that reaches Schedule 1 line 5 outside
 * Schedule E line 21 and the K-1s (otherLosses.ts): Form 4835's deductible
 * farm rental loss (Schedule E line 40), and a rental's prior-year unallowed
 * loss that Form 8582 allows this year (Schedule E line 22). "File Form 461
 * if ... you would report a loss of more than $156,500 on any one of Form 461,
 * lines 1 through 8" (irs-461-inst-2025::sec::who-must-file::b01).
 */

import { describe, expect, it } from "vitest";
import {
  isFarmRentalFactKey,
  isRentalFactKey,
  makeRentalFactKey,
  type FarmRentalFactValue,
  type RentalFactValue,
  type SCorporationK1FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { juilinScenario } from "../../../scenarios/synthetic/juilin/index.js";
import { keilleScenario } from "../../../scenarios/synthetic/keille/index.js";
import type { Scenario } from "../../../types.js";

function evaluate(base: Scenario, facts: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "form-461-other-losses", taxYear: base.taxYear },
    facts,
    decisions: base.decisions,
  });
  const field = (fieldId: string) =>
    result.forms.get(fieldId.split(".")[0])?.fields.find((entry) => entry.fieldId === fieldId)
      ?.result;
  const value = (fieldId: string) => {
    const found = field(fieldId);
    return found?.ok ? found.value : undefined;
  };
  const reason = (fieldId: string) => {
    const found = field(fieldId) as { unsupported?: boolean; reason?: string } | undefined;
    return found?.unsupported ? found.reason : undefined;
  };
  const form = result.forms.get("form-461");
  const files = form?.mustFile.ok === true && form.mustFile.value === true;
  return { value, reason, files };
}

describe("a Form 4835 farm rental loss", () => {
  /* Keille, a real estate professional who materially participates: her whole loss is deductible (line 34c). */
  const withLoss = (repairs: number) =>
    keilleScenario.facts.map((fact) =>
      isFarmRentalFactKey(fact.key)
        ? {
            ...fact,
            value: {
              ...(fact.value as FarmRentalFactValue),
              expenses: {
                ...(fact.value as FarmRentalFactValue).expenses,
                repairsAndMaintenance: repairs,
              },
            },
          }
        : fact,
    );

  it("keille's $11,000 loss does not file Form 461", () => {
    const run = evaluate(keilleScenario, keilleScenario.facts);
    expect(run.value("schedule-e.1.line.40_net_farm_rental_income")).toBe(-11000);
    expect(run.files).toBe(false);
  });

  it("files for a $400,000 deductible loss (more than $156,500 on line 5), whose line 5 names the Form 4835 gap", () => {
    const run = evaluate(keilleScenario, withLoss(395400));
    expect(run.value("schedule-e.1.line.40_net_farm_rental_income")).toBe(-400000);
    expect(run.files).toBe(true);
    expect(run.reason("form-461.0.line.5_schedule_1_line_5")).toContain("Form 4835");
    expect(run.reason("schedule-1.0.line.8p")).toContain("Form 4835");
  });
});

describe("a rental's prior-year unallowed loss", () => {
  const base = juilinScenario;
  const smallK1 = (fact: TaxFactRow) =>
    fact.key === "k1.s_corporation.tanchico-dry-dock"
      ? {
          ...fact,
          value: {
            ...(fact.value as SCorporationK1FactValue),
            boxes: [{ box: "1", amount: -10000 }],
          },
        }
      : fact;
  /* The house earns $400,000 more rent, so line 21 is $412,000 of income (not a trade or business). */
  const richHouse = (fact: TaxFactRow) => {
    const value = fact.value as RentalFactValue;
    return isRentalFactKey(fact.key) && value.propertyType === "single_family"
      ? { ...fact, value: { ...value, rentsReceived: 412000 } }
      : fact;
  };
  /* A warehouse rented as a trade or business: no income or loss this year, $400,000 carried from earlier years. */
  const house = base.facts.find(
    (fact) =>
      isRentalFactKey(fact.key) && (fact.value as RentalFactValue).propertyType === "single_family",
  )!;
  const warehouse: TaxFactRow = {
    ...house,
    id: "f-warehouse",
    key: makeRentalFactKey("dock-warehouse"),
    value: {
      ...(house.value as RentalFactValue),
      propertyType: "commercial",
      address: { street: "4 Dock Road", city: "Reno", state: "NV", zip: "89502" },
      rentsReceived: 20000,
      expenses: { repairs: 20000 },
      priorYearUnallowedLoss: 400000,
      activeParticipationWhenLossArose: true,
      tradeOrBusiness: true,
    },
  };
  const facts = [...base.facts.map(smallK1).map(richHouse), warehouse];

  /*
   * Business: Schedule C $42,000, the K-1 -$10,000, line 8 $6,000 and the
   * warehouse's -$400,000: -$362,000, so $49,000 over the $313,000 threshold.
   */
  it("files when Form 8582 frees a $400,000 carried loss of a business rental", () => {
    const run = evaluate(base, facts);
    expect(run.value("schedule-e.0.line.22_deductible_loss_c")).toBe(400000);
    expect(run.files).toBe(true);
    expect(run.value("form-461.0.line.14_net_business_income_loss")).toBe(-362000);
    expect(run.value("form-461.0.line.16_excess_business_loss")).toBe(-49000);
    expect(run.value("schedule-1.0.line.8p")).toBe(49000);
  });
});
