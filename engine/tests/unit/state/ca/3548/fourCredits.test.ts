/*
 * FTB 3548, FTB 3547, FTB 3592 and FTB 3503 on one California return. The
 * base is the flann scenario: FTB 3548's $125 credit, Form 540 line 35 of
 * $10,623 and a tentative minimum tax of $4,699, so Schedule P (540) line 3
 * is $5,924. The test adds a 2024 FTB 3547 carryover, a 2024 FTB 3592
 * carryover, a 2024 FTB 3503 carryover of $1,000 and elyas's Massachusetts
 * tax ($1,500 on $30,000), so Schedule S files.
 *
 * The order (decisions A147, A148, A150 and A151): Section A2 takes the
 * disabled access credit (205) on line 6, then the donated agricultural
 * products transportation credit (204) on line 7; Section B2 takes the College
 * Access Tax Credit (235) on line 16, then the natural heritage preservation
 * credit (213) on line 17; Section B3 line 20 takes the other state tax credit.
 */

import { describe, expect, it } from "vitest";
import {
  CA_AG_TRANSPORT_KEYS,
  CA_COLLEGE_ACCESS_KEYS,
  CA_NATURAL_HERITAGE_KEYS,
  isOtherStateTaxFactKey,
} from "../../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../../src/index.js";
import { elyasScenario as elyas } from "../../../../scenarios/synthetic/elyas/index.js";
import { flannScenario as flann } from "../../../../scenarios/synthetic/flann/index.js";
import { odrinScenario as odrin } from "../../../../scenarios/synthetic/odrin/index.js";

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

function evaluate(carryovers: { agTransport: number; collegeAccess: number }) {
  const facts = [
    ...flann.facts,
    ...elyas.facts.filter((fact) => isOtherStateTaxFactKey(fact.key)),
    ...agTransport(carryovers.agTransport),
    row("other", CA_COLLEGE_ACCESS_KEYS.carryover, carryovers.collegeAccess),
    row("other", CA_NATURAL_HERITAGE_KEYS.carryover, 1000),
  ];
  const result = evaluateScenario({
    filing: { id: "california-four-credits-test", taxYear: flann.taxYear },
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

describe("FTB 3548, FTB 3547, FTB 3592 and FTB 3503 on one return", () => {
  it("each credit takes the tax the credits before it leave, once", () => {
    const run = evaluate({ agTransport: 300, collegeAccess: 2000 });
    expect(run.value("form-540", "line.35_total_tax_after_credits")).toBe(10623);
    expect(run.value("schedule-p", "1.part3.3_excess_tax_offset_by_credits_col_c")).toBe(5924);
    // Line 6: 205, 125 used; 5,924 − 125 = 5,799 left above TMT.
    expect(run.columns(2, 6)).toEqual(["205", 125, 125, 5799, 0]);
    // Line 7: 204, 300 used; 5,799 − 300 = 5,499.
    expect(run.columns(2, 7)).toEqual(["204", 300, 300, 5499, 0]);
    // Line 11: 10,623 − 125 − 300 = 10,198.
    expect(run.value("schedule-p", "2.part3.11_tax_balance_col_c")).toBe(10198);
    // Line 16: 235, 10,198 − 2,000 = 8,198; line 17: 213, 8,198 − 1,000 = 7,198.
    expect(run.columns(3, 16)).toEqual(["235", 2000, 2000, 8198, 0]);
    expect(run.columns(3, 17)).toEqual(["213", 1000, 1000, 7198, 0]);
    // Schedule S line 2: Form 540 line 48 without the other state credit: 10,623 − 125 − 300 − 2,000 − 1,000.
    expect(run.value("schedule-s", "0.line.2_california_tax_liability")).toBe(7198);
    // Schedule S line 12: line 2 × 0.1877 = 1,351, under the 1,500 paid.
    expect(run.value("schedule-s", "0.line.12_other_state_tax_credit")).toBe(1351);
    expect(run.value("schedule-p", "3.part3.20_other_state_tax_credit_used_col_b")).toBe(1351);
    // Five credits: lines 43 and 44 stay blank, line 45 is 125 + 300 + 2,000 + 1,000 + 1,351.
    expect(run.value("form-540", "line.43_credit_amount")).toBeUndefined();
    expect(run.value("form-540", "line.44_credit_amount")).toBeUndefined();
    expect(run.value("form-540", "line.45_schedule_p_credits")).toBe(4776);
    // Line 48: 10,623 − 4,776.
    expect(run.value("form-540", "line.48_tax_after_credits")).toBe(5847);
    expect(run.value("form-3548", "0.line.9a_credit_claimed")).toBe(125);
    expect(run.value("form-3547", "0.line.7a_credit_claimed")).toBe(300);
    expect(run.value("form-3592", "0.line.6a_credit_claimed")).toBe(2000);
    expect(run.value("form-3503", "0.line.7a_credit_claimed")).toBe(1000);
  });

  it("when TMT limits Section A2, code 205 is used first and code 204 carries the rest", () => {
    const run = evaluate({ agTransport: 6000, collegeAccess: 2000 });
    expect(run.columns(2, 6)).toEqual(["205", 125, 125, 5799, 0]);
    // Line 7: the smaller of 6,000 and 5,799; 6,000 − 5,799 = 201 carries over.
    expect(run.columns(2, 7)).toEqual(["204", 6000, 5799, 0, 201]);
    expect(run.value("form-3547", "0.line.8_credit_carryover_future_years")).toBe(201);
    // Line 11: 10,623 − 125 − 5,799 = 4,699, the TMT; lines 16 and 17: 4,699 − 2,000 − 1,000.
    expect(run.columns(3, 16)).toEqual(["235", 2000, 2000, 2699, 0]);
    expect(run.columns(3, 17)).toEqual(["213", 1000, 1000, 1699, 0]);
    expect(run.value("schedule-s", "0.line.2_california_tax_liability")).toBe(1699);
    // Schedule S line 12: line 2 × 0.1877 = 319.
    expect(run.value("schedule-s", "0.line.12_other_state_tax_credit")).toBe(319);
    // Line 45: 125 + 5,799 + 2,000 + 1,000 + 319 = 9,243; line 48: 10,623 − 9,243.
    expect(run.value("form-540", "line.45_schedule_p_credits")).toBe(9243);
    expect(run.value("form-540", "line.48_tax_after_credits")).toBe(1380);
  });

  it("when the tax left limits Section B2, code 235 is used first and code 213 carries the rest", () => {
    const run = evaluate({ agTransport: 6000, collegeAccess: 4000 });
    // Line 16: 4,699 − 4,000 = 699; line 17: the smaller of 1,000 and 699; 301 carries over.
    expect(run.columns(3, 16)).toEqual(["235", 4000, 4000, 699, 0]);
    expect(run.columns(3, 17)).toEqual(["213", 1000, 699, 0, 301]);
    expect(run.value("form-3503", "0.line.8_credit_carryover_future_years")).toBe(301);
    // Nothing is left for Schedule S: line 2 is 10,623 − 125 − 5,799 − 4,000 − 699 = 0.
    expect(run.value("schedule-s", "0.line.2_california_tax_liability")).toBe(0);
    expect(run.value("form-540", "line.48_tax_after_credits")).toBe(0);
  });

  it("without Schedule P (540), FTB 3503 takes the tax the College Access credit leaves", () => {
    // odrin: a College Access credit larger than his $4,591 tax, and no Schedule P (540).
    const facts = [
      ...odrin.facts,
      { ...row("other", CA_NATURAL_HERITAGE_KEYS.carryover, 1000), userId: odrin.userId },
    ];
    const result = evaluateScenario({
      filing: { id: "california-four-credits-no-schedule-p", taxYear: odrin.taxYear },
      facts,
      decisions: odrin.decisions,
      authEmail: null,
    });
    const value = (formId: string, id: string) => {
      const found = result.forms
        .get(formId)
        ?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
      return found?.ok ? found.value : undefined;
    };
    expect(result.forms.get("schedule-p")?.mustFile).toMatchObject({ ok: true, value: false });
    // Two credits: line 43 is code 235 with the whole $4,591; nothing is left for code 213.
    expect(value("form-540", "line.43_credit_code")).toBe("235");
    expect(value("form-540", "line.43_credit_amount")).toBe(4591);
    expect(value("form-3503", "0.line.7a_credit_claimed")).toBe(0);
    expect(value("form-3503", "0.line.8_credit_carryover_future_years")).toBe(1000);
    expect(value("form-540", "line.48_tax_after_credits")).toBe(0);
  });
});
