/*
 * The one order of the California credits on Schedule P (540) Part III, with
 * three of the new credit forms and two credits from main on one return.
 *
 * The written order (each form's DECISION; rows A147 to A152 and A166 to
 * A176 of docs/rule-decisions.md): a credit goes in the section the Credit
 * Table gives for its code; inside a section a limited carryover goes before
 * an unlimited one, the shorter limit first, and a tie keeps the Credit
 * Table's printed order. The film and LAMBRA credits keep the first Section
 * A2 lines, and FTB 3540's repealed credits come after every credit with its
 * own form.
 *
 * The return is narg's (College Access Tax Credit, code 235) with these added:
 * FTB 3831's Homeless Hiring Tax Credit (244, three years), FTB 3821's
 * cannabis equity tax credit (247, eight years), FTB 3548's disabled access
 * credit (205, no limit) and FTB 3531's California Competes Tax Credit (233,
 * six years, printed before 235 in the Credit Table).
 */

import { describe, expect, it } from "vitest";
import {
  CA_CANNABIS_EQUITY_KEYS,
  CA_COMPETES_KEYS,
  CA_DISABLED_ACCESS_KEYS,
  CA_HOMELESS_HIRING_KEYS,
  makeCaCompetesPassThroughFactKey,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { nargScenario as narg } from "../../../scenarios/synthetic/narg/index.js";

/* Section A2 after the film and LAMBRA credits, then Section B2 after the TTA credit. */
const SECTION_A2_ORDER = ["244", "234", "238", "247", "246", "211", "205", "204"];
const SECTION_B2_ORDER = ["233", "235", "243", "213"];

const row = (category: string, key: string, value: unknown): TaxFactRow => ({
  id: `f-${key}`,
  userId: narg.userId,
  taxYear: narg.taxYear,
  category,
  key,
  value,
  sourceNote: "test",
  createdAt: "2026-11-28T00:00:00Z",
});

const facts = [
  ...narg.facts,
  row("other", CA_HOMELESS_HIRING_KEYS.carryover, 3000),
  row("other", CA_CANNABIS_EQUITY_KEYS.carryover, 4000),
  row("other", CA_DISABLED_ACCESS_KEYS.carryover, 2000),
  row("state_local_tax", makeCaCompetesPassThroughFactKey("k1"), {
    entityName: "Delta Breeze Robotics LP",
    entityIdType: "fein",
    entityId: "843531907",
    agreementNumber: "240918-0001",
    yearEarned: 2025,
    credit: 10000,
  }),
  row("other", CA_COMPETES_KEYS.carryovers, []),
];

const result = evaluateScenario({
  filing: { id: "credit-order-test", taxYear: narg.taxYear },
  facts,
  decisions: narg.decisions,
  authEmail: null,
});

const value = (id: string) => {
  const [formId] = id.split(".");
  const found = result.forms.get(formId!)?.fields.find((each) => each.fieldId === id)?.result;
  return found?.ok ? found.value : undefined;
};
const a2 = (line: number, column: string) => value(`schedule-p.2.part3.${line}_${column}`);
const b2 = (line: number, column: string) => value(`schedule-p.3.part3.${line}_${column}`);

/* True when the codes keep the relative order of the written list. */
const inWrittenOrder = (codes: unknown[], order: string[]) => {
  const places = codes.map((code) => order.indexOf(code as string));
  return places.every((place, index) => place >= 0 && (index === 0 || place > places[index - 1]));
};

describe("the California credits on one return, in the written order", () => {
  it("Section A2: 244 (3 years), then 247 (8 years), then 205 (no limit)", () => {
    const codes = [6, 7, 8].map((line) => a2(line, "credit_code"));
    expect(codes).toEqual(["244", "247", "205"]);
    expect(inWrittenOrder(codes, SECTION_A2_ORDER)).toBe(true);
    // Line 3: Form 540 line 35 less the tentative minimum tax, 20,135 − 11,778 = 8,357.
    expect(value("schedule-p.1.part3.3_excess_tax_offset_by_credits_col_c")).toBe(8357);
    // Line 6: 244 uses its 3,000 in full; 8,357 − 3,000 = 5,357 left.
    expect(a2(6, "credit_used_col_b")).toBe(3000);
    expect(a2(6, "tax_balance_col_c")).toBe(5357);
    // Line 7: 247 uses its 4,000 in full; 5,357 − 4,000 = 1,357 left.
    expect(a2(7, "credit_used_col_b")).toBe(4000);
    expect(a2(7, "tax_balance_col_c")).toBe(1357);
    // Line 8: 205 gets the 1,357 that is left and carries 2,000 − 1,357 = 643.
    expect(a2(8, "credit_used_col_b")).toBe(1357);
    expect(a2(8, "credit_carryover_col_d")).toBe(643);
    expect(a2(8, "tax_balance_col_c")).toBe(0);
  });

  it("Section B2: 233 before 235, the six-year tie in the Credit Table's order", () => {
    const codes = [16, 17].map((line) => b2(line, "credit_code"));
    expect(codes).toEqual(["233", "235"]);
    expect(inWrittenOrder(codes, SECTION_B2_ORDER)).toBe(true);
    // Line 11: 20,135 less the Section A2 credits used, 3,000 + 4,000 + 1,357 = 8,357: 11,778.
    expect(value("schedule-p.2.part3.11_tax_balance_col_c")).toBe(11778);
    // Line 16: 233 uses its 10,000 in full; 11,778 − 10,000 = 1,778 left.
    expect(b2(16, "credit_used_col_b")).toBe(10000);
    expect(b2(16, "tax_balance_col_c")).toBe(1778);
    // Line 17: 235 gets 1,778 of its 14,000 and carries 14,000 − 1,778 = 12,222.
    expect(b2(17, "credit_used_col_b")).toBe(1778);
    expect(b2(17, "credit_carryover_col_d")).toBe(12222);
  });

  it("each credit form claims what its line used, and Form 540 takes them all", () => {
    expect(value("form-3831.0.line.5a_credit_claimed")).toBe(3000);
    expect(value("form-3821.0.line.5a_credit_claimed")).toBe(4000);
    expect(value("form-3548.0.line.9a_credit_claimed")).toBe(1357);
    expect(value("form-3531.0.line.8a_credit_claimed")).toBe(10000);
    expect(value("form-3592.0.line.6a_credit_claimed")).toBe(1778);
    // Line 45: 3,000 + 4,000 + 1,357 + 10,000 + 1,778 = 20,135, all of line 35.
    expect(value("form-540.line.45_schedule_p_credits")).toBe(20135);
    expect(value("form-540.line.48_tax_after_credits")).toBe(0);
  });
});
