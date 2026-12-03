/*
 * Law audit 8995-F1: the deductible part of self-employment tax in QBI when
 * the owner has two businesses, or the spouse has one. "Deductions such as
 * the deductible portion of the tax on self-employment income ... are
 * considered attributable to a trade or business to the extent that the
 * individual's gross income from the trade or business is taken into account
 * in calculating the allowable deduction, on a proportionate basis to the
 * gross income received from the trade or business"
 * (cfr-26-2025::sec::s1.199a-3::b-1-vi); QBI takes off the "deductible part of
 * self-employment tax" (irs-8995-inst-2025::sec::determining-your-qualified-business::b01).
 */

import { describe, expect, it } from "vitest";
import { makeBusinessFactKey, type BusinessFactValue } from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { darlinScenario as darlin } from "../../../scenarios/synthetic/darlin/index.js";
import { tcbUs008Scenario as single } from "../../../scenarios/tcb-us-008/index.js";

type Scenario = typeof single;

const business = (
  scenario: Scenario,
  id: string,
  value: Partial<BusinessFactValue>,
): TaxFactRow => ({
  id: `f-${id}`,
  userId: scenario.userId,
  taxYear: scenario.taxYear,
  category: "self_employment",
  key: makeBusinessFactKey(id),
  value: {
    activity: id,
    name: id,
    grossReceipts: 0,
    sellsGoods: false,
    materiallyParticipated: true,
    specifiedService: false,
    w2WagesPaid: 0,
    qualifiedPropertyUbia: 0,
    ...value,
  } satisfies BusinessFactValue,
  sourceNote: "unit test",
  createdAt: "2026-12-02T00:00:00Z",
});

function evaluate(scenario: Scenario, keep: (fact: TaxFactRow) => boolean, facts: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "qbi-se-share", taxYear: scenario.taxYear },
    facts: [...scenario.facts.filter(keep), ...facts],
    decisions: scenario.decisions,
    authEmail: null,
  });
  const value = (formId: string, line: string) => {
    const field = result.forms
      .get(formId)
      ?.fields.find((each) => each.fieldId === `${formId}.${line}`)?.result;
    return field?.ok ? field.value : undefined;
  };
  return { value };
}

describe("two Schedule C businesses of one person", () => {
  /*
   * tcb-us-008 (married filing separately) with its business replaced. Gross
   * income $3,000 and $4,000, both profit: line 31 7,000, line 4a 6,465,
   * line 12 802 + 187 = 989, line 13 495 (494.50 to the nearest dollar).
   * The first business takes 3/7 of 495 (212.14), the second 4/7 (282.86).
   */
  const run = evaluate(single, (fact) => fact.category !== "self_employment", [
    business(single, "design", { grossReceipts: 3000 }),
    business(single, "tutoring", { grossReceipts: 4000 }),
  ]);

  it("Schedule SE line 13 is 495", () => {
    expect(run.value("schedule-se", "0.line.13")).toBe(495);
  });

  it("shares line 13 by gross income: rows 2,788 and 3,717, line 2 6,505", () => {
    expect(run.value("form-8995", "0.line.1i_c")).toBe(2788);
    expect(run.value("form-8995", "0.line.1ii_c")).toBe(3717);
    expect(run.value("form-8995", "0.line.2")).toBe(6505);
  });
});

describe("the spouse's business on a joint return", () => {
  /*
   * darlin with the spouse's $50,000 consulting business: the spouse's own
   * Schedule SE line 13 is 3,533, so its QBI is 50,000 - 3,533 = 46,467.
   */
  const run = evaluate(darlin, () => true, [
    business(darlin, "survey", {
      owner: "spouse",
      grossReceipts: 60000,
      expenses: { supplies: 10000 },
    }),
  ]);

  it("takes the spouse's own line 13 off the spouse's business", () => {
    const rows = ["0.line.1i_a", "0.line.1i_c", "0.line.1ii_a", "0.line.1ii_c"].map((line) =>
      run.value("form-8995", line),
    );
    expect(rows).toContain(46467);
  });
});
