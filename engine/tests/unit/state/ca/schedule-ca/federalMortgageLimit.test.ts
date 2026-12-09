/*
 * Schedule CA (540) line 8 column C when Pub. 936 Table 1 limited the federal
 * mortgage interest: "California law does not conform. If your deduction was
 * limited under federal law, enter an adjustment on line 8, column C"
 * (ca-540-sched-ca-inst-2025::sec::line-8-home-mortgage-interest::b01). The
 * engine does not figure California's own limits, so the line is a named gap,
 * not a silent 0. kari (California) with her loan moved over the federal limit.
 */

import { describe, expect, it } from "vitest";
import { MORTGAGE_KEYS } from "../../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../../src/index.js";
import { kariScenario } from "../../../../scenarios/synthetic/kari/index.js";

function field(facts: TaxFactRow[], fieldId: string) {
  const result = evaluateScenario({
    filing: { id: "ca-federal-mortgage-limit", taxYear: kariScenario.taxYear },
    facts,
    decisions: kariScenario.decisions,
    authEmail: null,
  });
  const formId = fieldId.slice(0, fieldId.indexOf("."));
  return result.forms.get(formId)?.fields.find((each) => each.fieldId === fieldId)?.result;
}

const withFact = (key: string, value: unknown): TaxFactRow[] => [
  ...kariScenario.facts.filter((row) => row.key !== key),
  { ...kariScenario.facts.find((row) => row.key === MORTGAGE_KEYS.interestForm1098)!, key, value },
];

describe("Schedule CA line 8 column C after the federal limit", () => {
  it("is a gap with nothing to add while federal Schedule A took all the interest", () => {
    const result = field(kariScenario.facts, "schedule-ca.4.page2.interest_8a_additions");
    expect(result?.ok).toBe(false);
  });

  it("names the gap when Table 1 took only part of the federal interest", () => {
    const over = [
      ...withFact(MORTGAGE_KEYS.outstandingPrincipalForm1098, 900000),
      ...[
        [MORTGAGE_KEYS.averageBalanceGrandfathered, 0],
        [MORTGAGE_KEYS.averageBalanceAcquisitionBefore2018, 0],
        [MORTGAGE_KEYS.averageBalanceAcquisitionAfter2017, 880000],
        [MORTGAGE_KEYS.averageBalanceAllMortgages, 880000],
      ].map(([key, value]) => ({ ...kariScenario.facts[0]!, category: "mortgage", key, value })),
    ].filter((row, index, rows) => rows.findIndex((other) => other.key === row.key) === index);
    // 16,800 x 0.852 = 14,313.6, so 14,314 federal.
    const federal = field(over as TaxFactRow[], "schedule-a.0.line.8a_mortgage_interest_form1098");
    expect(federal).toMatchObject({ ok: true, value: 14314 });
    const columnC = field(over as TaxFactRow[], "schedule-ca.4.page2.interest_8a_additions");
    expect(columnC).toMatchObject({ ok: false, unsupported: true });
    expect(columnC && !columnC.ok ? columnC.reason : "").toContain("Pub. 936 Table 1");
  });
});
