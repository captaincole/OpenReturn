/*
 * FTB 3548, FTB 3547 and FTB 3503 on one California return. The base is the
 * flann scenario: FTB 3548's $125 credit, Form 540 line 35 of $10,623 and a
 * tentative minimum tax of $4,699, so Schedule P (540) line 3 is $5,924. The
 * test adds a 2024 FTB 3547 carryover, a 2024 FTB 3503 carryover of $1,000
 * and elyas's Massachusetts tax ($1,500 on $30,000), so Schedule S files.
 *
 * The order (decisions A147, A148 and A150): Section A2 takes the disabled
 * access credit (205) on line 6, then the donated agricultural products
 * transportation credit (204) on line 7; Section B2 takes the natural heritage
 * preservation credit (213) on line 16; Section B3 line 20 takes the other
 * state tax credit.
 */

import { describe, expect, it } from "vitest";
import {
  CA_AG_TRANSPORT_KEYS,
  CA_NATURAL_HERITAGE_KEYS,
  isOtherStateTaxFactKey,
} from "../../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../../src/index.js";
import { elyasScenario as elyas } from "../../../../scenarios/synthetic/elyas/index.js";
import { flannScenario as flann } from "../../../../scenarios/synthetic/flann/index.js";

const row = (category: string, key: string, value: unknown): TaxFactRow => ({
  id: `f-${key}`,
  userId: flann.userId,
  taxYear: flann.taxYear,
  category,
  key,
  value,
  sourceNote: "test",
  createdAt: "2026-11-28T00:00:00Z",
});

/* No trips of her own this year: FTB 3547 has only the carryover (line 5). */
const agTransport = (carryover: number) => [
  row("self_employment", CA_AG_TRANSPORT_KEYS.costs, {
    method: "actual",
    actualCosts: 0,
    deductedOn: "not_deducted",
  }),
  row("other", CA_AG_TRANSPORT_KEYS.carryover, carryover),
];

function evaluate(agTransportCarryover: number) {
  const facts = [
    ...flann.facts,
    ...elyas.facts.filter((fact) => isOtherStateTaxFactKey(fact.key)),
    ...agTransport(agTransportCarryover),
    row("other", CA_NATURAL_HERITAGE_KEYS.carryover, 1000),
  ];
  const result = evaluateScenario({
    filing: { id: "california-three-credits-test", taxYear: flann.taxYear },
    facts,
    decisions: flann.decisions,
    authEmail: null,
  });
  const value = (formId: string, id: string) => {
    const found = result.forms
      .get(formId)
      ?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
    return found?.ok ? found.value : undefined;
  };
  const columns = (page: 2 | 3, line: number) =>
    [
      "credit_code",
      "credit_amount_col_a",
      "credit_used_col_b",
      "tax_balance_col_c",
      "credit_carryover_col_d",
    ].map((column) => value("schedule-p", `${page}.part3.${line}_${column}`));
  return { value, columns };
}

describe("FTB 3548, FTB 3547 and FTB 3503 on one return", () => {
  it("each credit takes the tax the credits before it leave, once", () => {
    const run = evaluate(300);
    expect(run.value("form-540", "line.35_total_tax_after_credits")).toBe(10623);
    expect(run.value("schedule-p", "1.part3.3_excess_tax_offset_by_credits_col_c")).toBe(5924);
    // Line 6: 205, 125 used; 5,924 − 125 = 5,799 left above TMT.
    expect(run.columns(2, 6)).toEqual(["205", 125, 125, 5799, 0]);
    // Line 7: 204, 300 used; 5,799 − 300 = 5,499.
    expect(run.columns(2, 7)).toEqual(["204", 300, 300, 5499, 0]);
    // Line 11: 10,623 − 125 − 300 = 10,198; line 16: 213, 10,198 − 1,000 = 9,198.
    expect(run.value("schedule-p", "2.part3.11_tax_balance_col_c")).toBe(10198);
    expect(run.columns(3, 16)).toEqual(["213", 1000, 1000, 9198, 0]);
    // Schedule S line 2: Form 540 line 48 without the other state credit: 10,623 − 125 − 300 − 1,000.
    expect(run.value("schedule-s", "0.line.2_california_tax_liability")).toBe(9198);
    expect(run.value("schedule-p", "3.part3.20_other_state_tax_credit_used_col_b")).toBe(1500);
    // Four credits: lines 43 and 44 stay blank, line 45 is 125 + 300 + 1,000 + 1,500.
    expect(run.value("form-540", "line.43_credit_amount")).toBeUndefined();
    expect(run.value("form-540", "line.44_credit_amount")).toBeUndefined();
    expect(run.value("form-540", "line.45_schedule_p_credits")).toBe(2925);
    // Line 48: 10,623 − 2,925.
    expect(run.value("form-540", "line.48_tax_after_credits")).toBe(7698);
    expect(run.value("form-3548", "0.line.9a_credit_claimed")).toBe(125);
    expect(run.value("form-3547", "0.line.7a_credit_claimed")).toBe(300);
    expect(run.value("form-3503", "0.line.7a_credit_claimed")).toBe(1000);
  });

  it("when TMT limits Section A2, code 205 is used first and code 204 carries the rest", () => {
    const run = evaluate(6000);
    expect(run.columns(2, 6)).toEqual(["205", 125, 125, 5799, 0]);
    // Line 7: the smaller of 6,000 and 5,799; 6,000 − 5,799 = 201 carries over.
    expect(run.columns(2, 7)).toEqual(["204", 6000, 5799, 0, 201]);
    expect(run.value("form-3547", "0.line.8_credit_carryover_future_years")).toBe(201);
    // Line 11: 10,623 − 125 − 5,799 = 4,699, the TMT; line 16: 4,699 − 1,000.
    expect(run.columns(3, 16)).toEqual(["213", 1000, 1000, 3699, 0]);
    expect(run.value("schedule-s", "0.line.2_california_tax_liability")).toBe(3699);
    // Schedule S line 12: line 2 × 0.1877 = 694, under the 1,500 paid.
    expect(run.value("schedule-s", "0.line.12_other_state_tax_credit")).toBe(694);
    // Line 45: 125 + 5,799 + 1,000 + 694 = 7,618; line 48: 10,623 − 7,618.
    expect(run.value("form-540", "line.45_schedule_p_credits")).toBe(7618);
    expect(run.value("form-540", "line.48_tax_after_credits")).toBe(3005);
  });
});
