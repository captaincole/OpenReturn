/*
 * Schedule D (Form 8995-A) on a whole return, built on the harilin scenario: a
 * grain farm with $58,000 of qualified payments (Form 1099-PATR box 7), QBI
 * allocable to them $11,500 and W-2 wages allocable $15,000.
 */

import { describe, expect, it } from "vitest";
import type { FarmFactValue } from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { FARM_KEY } from "../../../scenarios/synthetic/harilin/facts.js";
import { harilinScenario as harilin } from "../../../scenarios/synthetic/harilin/index.js";

const FORM = "form-8995-a-schedule-d";

function evaluate(facts: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "schedule-d-test", taxYear: 2025 },
    facts,
    decisions: harilin.decisions,
  });
  const value = (fieldId: string) => {
    const field = [...result.forms.values()]
      .flatMap((form) => form.fields)
      .find((each) => each.fieldId === fieldId)?.result;
    return field?.ok ? field.value : undefined;
  };
  const files = (formId: string) => {
    const mustFile = result.forms.get(formId)?.mustFile;
    return mustFile?.ok === true && mustFile.value;
  };
  return { value, files, pending: pendingInputs(result).pendingFacts };
}

const withFarm = (fields: Partial<FarmFactValue>) =>
  harilin.facts.map((fact) =>
    fact.key === FARM_KEY
      ? { ...fact, value: { ...(fact.value as FarmFactValue), ...fields } }
      : fact,
  );

describe("Schedule D (Form 8995-A): the harilin return", () => {
  const run = evaluate(harilin.facts);

  it("files with Form 8995-A for the farm with qualified payments", () => {
    expect(run.files(FORM)).toBe(true);
    expect(run.value(`${FORM}.0.line.1a_trade_name_a`)).toBe("Corn and soybeans");
    expect(run.value(`${FORM}.0.line.1b_taxpayer_id_a`)).toBe("00-0089960");
  });

  it("9% of 11,500 = 1,035; 50% of 15,000 = 7,500; the reduction is 1,035", () => {
    expect(run.value(`${FORM}.0.line.3_qbi_times_9_percent_a`)).toBe(1035);
    expect(run.value(`${FORM}.0.line.5_wages_times_50_percent_a`)).toBe(7500);
    expect(run.value(`${FORM}.0.line.6_patron_reduction_a`)).toBe(1035);
  });

  it("Form 8995-A line 14 takes line 6, and line 15 is line 13 less it", () => {
    expect(run.value("form-8995-a.0.line.14_a")).toBe(1035);
    expect(run.value("form-8995-a.0.line.15_a")).toBe(9572 - 1035);
    expect(run.value("form-8995-a.0.part1.business_a_patron")).toBe(true);
    expect(run.value("form-8995-a.1.line.37")).toBe(8537);
  });

  it("line 38 adds the box 6 section 199A(g) deduction: 8,537 + 2,500 = 11,037", () => {
    expect(run.value("form-8995-a.1.line.38")).toBe(2500);
    expect(run.value("form-8995-a.1.line.39")).toBe(11037);
    expect(run.value("form-1040.line.13a")).toBe(11037);
  });

  it("columns B and C are blank with one patron", () => {
    expect(run.value(`${FORM}.0.line.1a_trade_name_b`)).toBeUndefined();
    expect(run.value(`${FORM}.0.line.6_patron_reduction_c`)).toBeUndefined();
  });
});

describe("who files Schedule D", () => {
  it("no qualified payments: no Schedule D, line 14 blank, line 15 = line 13", () => {
    const run = evaluate(withFarm({ cooperativeQualifiedPayments: 0 }));
    expect(run.files(FORM)).toBe(false);
    expect(run.value("form-8995-a.0.line.14_a")).toBeUndefined();
    expect(run.value("form-8995-a.0.line.15_a")).toBe(9572);
    expect(run.value("form-8995-a.0.part1.business_a_patron")).toBe(false);
  });

  it("an allocation not stated: Cade asks for the farm, and line 15 waits", () => {
    const run = evaluate(withFarm({ w2WagesAllocableToQualifiedPayments: undefined }));
    expect(run.files(FORM)).toBe(true);
    expect(run.pending).toContain(FARM_KEY);
    expect(run.value(`${FORM}.0.line.6_patron_reduction_a`)).toBeUndefined();
    expect(run.value("form-8995-a.0.line.15_a")).toBeUndefined();
    expect(run.value("form-1040.line.13a")).toBeUndefined();
  });

  it("a loss allocable to the qualified payments makes line 6 a gap, and line 15 waits", () => {
    const run = evaluate(withFarm({ qbiAllocableToQualifiedPayments: -4000 }));
    expect(run.value(`${FORM}.0.line.3_qbi_times_9_percent_a`)).toBe(-360);
    expect(run.value(`${FORM}.0.line.6_patron_reduction_a`)).toBeUndefined();
    expect(run.value("form-8995-a.0.line.15_a")).toBeUndefined();
  });

  it("box 6 not stated: Cade asks for the farm, and line 39 waits", () => {
    const run = evaluate(withFarm({ cooperativeSection199AgDeduction: undefined }));
    expect(run.pending).toContain(FARM_KEY);
    expect(run.value("form-8995-a.1.line.37")).toBe(8537);
    expect(run.value("form-8995-a.1.line.38")).toBeUndefined();
    expect(run.value("form-8995-a.1.line.39")).toBeUndefined();
    expect(run.value("form-1040.line.13a")).toBeUndefined();
  });

  it("box 6 of 0: line 38 is blank and line 39 is line 37", () => {
    const run = evaluate(withFarm({ cooperativeSection199AgDeduction: 0 }));
    expect(run.pending).not.toContain(FARM_KEY);
    expect(run.value("form-8995-a.1.line.38")).toBeUndefined();
    expect(run.value("form-8995-a.1.line.39")).toBe(8537);
  });

  it("line 38 is at most line 33 minus line 37: 90,112 − 8,537 = 81,575", () => {
    const run = evaluate(withFarm({ cooperativeSection199AgDeduction: 100_000 }));
    expect(run.value("form-8995-a.1.line.38")).toBe(81575);
    expect(run.value("form-8995-a.1.line.39")).toBe(90112);
  });

  it("no qualified payments: box 6 is not asked and line 38 is blank", () => {
    const run = evaluate(
      withFarm({ cooperativeQualifiedPayments: 0, cooperativeSection199AgDeduction: undefined }),
    );
    expect(run.pending).not.toContain(FARM_KEY);
    expect(run.value("form-8995-a.1.line.38")).toBeUndefined();
    expect(run.value("form-8995-a.1.line.39")).toBe(9572);
  });

  it("the smaller amount can be the wages: no allocable wages, no reduction", () => {
    const run = evaluate(withFarm({ w2WagesAllocableToQualifiedPayments: 0 }));
    expect(run.value(`${FORM}.0.line.6_patron_reduction_a`)).toBe(0);
    expect(run.value("form-8995-a.0.line.15_a")).toBe(9572);
  });
});
