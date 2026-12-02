/*
 * Schedule D line 18 reaches Form 6251 Part III. With line 18 above 0 and line
 * 19 at 0, the regular Schedule D Tax Worksheet is also the AMT one when no gain
 * differs for the AMT (irs-6251-inst-2025::sec::part-iii-tax-computation-using::b02):
 * line 13 is its line 13, line 20 its line 14, line 27 its line 21
 * (irs-6251-face-2025::sec::face-part-iii::b01, b03, b04).
 * The return is arinvar with no 1099-DIV box 2b and a 200,000 ISO spread.
 */

import { describe, expect, it } from "vitest";
import { AMT_KEYS } from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { arinvarScenario as base } from "../../../scenarios/synthetic/arinvar/index.js";

const template = base.facts[0]!;

function evaluate(change: { box2b?: number; spread: number }) {
  const facts: TaxFactRow[] = [
    ...base.facts.map((fact) =>
      fact.key.endsWith(".dividends")
        ? { ...fact, value: { ...(fact.value as object), box2b: change.box2b } }
        : fact,
    ),
    {
      ...template,
      id: "f-iso",
      category: "other",
      key: AMT_KEYS.isoExerciseSpread,
      value: change.spread,
    },
  ];
  const result = evaluateScenario({
    filing: { id: "schedule-d-amt-test", taxYear: base.taxYear },
    facts,
    decisions: base.decisions,
    authEmail: null,
  });
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (formId: string, id: string) => {
    const found = field(formId, id);
    return found?.ok ? found.value : undefined;
  };
  return { field, value, amt: (id: string) => value("form-6251", id) };
}

describe("Form 6251 Part III with Schedule D line 18 alone", () => {
  it("takes lines 13, 20 and 27 from the Schedule D Tax Worksheet", () => {
    const { value, amt } = evaluate({ spread: 200000 });
    expect(value("schedule-d", "1.line.18_rate_gain_worksheet_amount")).toBe(17850);
    expect(value("schedule-d", "1.line.19_unrecaptured_sec1250_gain")).toBeUndefined();
    expect(amt("0.line.6_amti_less_exemption")).toBe(285700);
    // Schedule D Tax Worksheet line 13: line 10 (31,800) less line 12 (17,850).
    expect(amt("1.line.13_qualified_dividends_gain_amount")).toBe(13950);
    expect(amt("1.line.14_schedule_d_line_19")).toBeUndefined();
    expect(amt("1.line.15_adjusted_net_capital_gain")).toBe(13950);
    expect(amt("1.line.17_line_12_minus_16")).toBe(271750);
    expect(amt("1.line.18_tax_on_line_17")).toBe(71308); // 271,750 × 28% − 4,782
    expect(amt("1.line.31_tax_at_fifteen_percent")).toBe(2093); // 13,950 × 15%
    expect(amt("1.line.40_smaller_line_38_or_39")).toBe(73401);
    expect(amt("0.line.7_tax_on_line_6")).toBe(73401);
    expect(amt("0.line.11_amt")).toBe(43877);
    expect(value("schedule-2", "0.line.2_alternative_minimum_tax")).toBe(43877);
    expect(value("form-1040", "line.24")).toBe(73401);
  });
});
