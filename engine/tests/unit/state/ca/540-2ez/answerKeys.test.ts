/*
 * Form 540 2EZ against returns with an answer key. Each scenario below files
 * Form 540 and fits the 2EZ: run with the 2EZ decision (and the two answers
 * it asks, line 6 and the renter's credit record, both no), the 2EZ's tax
 * (line 21) and its refund or amount owed equal the key's Form 540 line 64
 * and line 115 or 111. The 2EZ Tables build in the standard deduction and
 * the exemption credits (ca-540-2ez-booklet-2025::sec::line-17-tax::b01), so
 * the two returns agree on these simple returns.
 * Sources: TaxCalcBench ty25-ca-001, ty25-ca-006 and ty25-ca-010 (each
 * folder's README.md), and alex's CPA-prepared return.
 */

import { describe, expect, it } from "vitest";
import {
  CA_DEPENDENT_OF_ANOTHER_KEYS,
  CA_RENTERS_CREDIT_KEY,
} from "../../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../../src/index.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { decisionsWithPreparerStyle } from "../../../../helpers/preparer.js";
import { loadScenario } from "../../../../scenarios/index.js";

const asTwoEZ = async (name: string) => {
  const scenario = await loadScenario(name);
  const answer = (key: string, value: unknown): TaxFactRow => ({
    ...scenario.facts[0]!,
    id: `f-${key}`,
    category: "other",
    key,
    value,
  });
  const result = evaluateScenario({
    filing: { id: `${name}-as-2ez`, taxYear: scenario.taxYear },
    facts: [
      ...scenario.facts,
      answer(CA_DEPENDENT_OF_ANOTHER_KEYS.taxpayer, false),
      answer(CA_DEPENDENT_OF_ANOTHER_KEYS.spouse, false),
      answer(CA_RENTERS_CREDIT_KEY, { paidRentHalfYear: false }),
    ],
    decisions: [
      ...decisionsWithPreparerStyle(scenario),
      decisionRow({
        userId: scenario.userId,
        taxYear: scenario.taxYear,
        key: "decisions.scope.must_file_540_2ez",
        decision: true,
        rationale: "test",
      }),
    ],
    authEmail: null,
  });
  const value = (id: string) => {
    const field = result.forms
      .get("form-540-2ez")
      ?.fields.find((each) => each.fieldId === `form-540-2ez.${id}`);
    return field?.result.ok ? field.result.value : undefined;
  };
  const key = scenario.forms.find((form) => form.formId === "form-540")!.expected.engineFields;
  return { result, value, key };
};

describe("Form 540 2EZ gives the answer key's Form 540 tax and refund", () => {
  it.each([
    // [scenario, 2EZ line 16, tax, refund, owed]
    ["tcb-ca-001", 2248, 0, 2040, undefined],
    ["tcb-ca-006", 98100, 1966, 2282, undefined],
    ["tcb-ca-010", 13000, 0, 183, undefined],
    ["alex", 79000, 3103, undefined, 3],
  ] as const)("%s", async (name, line16, tax, refund, owed) => {
    const { result, value, key } = await asTwoEZ(name);
    expect(result.forms.get("form-540")?.mustFile).toMatchObject({ ok: true, value: false });
    expect(value("1.line.16_total_income")).toBe(line16);
    expect(value("1.line.16_total_income")).toBe(key["form-540.line.17_ca_agi"]);
    expect(value("1.line.21_tax_after_credits")).toBe(tax);
    expect(value("1.line.21_tax_after_credits")).toBe(key["form-540.line.64_total_tax"] ?? 0);
    const refundLine = value("3.line.36_refund_or_no_amount_due");
    expect(refundLine === 0 ? undefined : refundLine).toBe(refund);
    expect(refund).toBe(key["form-540.line.115_refund_or_no_amount_due"]);
    expect(value("3.line.35_amount_you_owe")).toBe(owed);
    expect(owed).toBe(key["form-540.line.111_amount_you_owe"]);
  });

  it("the EITC on line 23a is the key's Form 540 line 75 (ty25-ca-010)", async () => {
    const { value, key } = await asTwoEZ("tcb-ca-010");
    expect(value("1.line.23a_eitc")).toBe(key["form-540.line.75_eitc"]);
  });
});
