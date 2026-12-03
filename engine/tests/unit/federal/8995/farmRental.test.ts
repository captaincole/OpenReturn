/*
 * Law audit 8995-a-F3: a Form 4835 farm rental is QBI when it is a trade or
 * business. "Rental real estate that doesn't meet the requirements of the safe
 * harbor may still be treated as a trade or business for purposes of the QBI
 * deduction" (irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b04);
 * a rental activity "is nevertheless treated as a trade or business for
 * purposes of section 199A" when rented to a commonly controlled business
 * (cfr-26-2025::sec::s1.199a-1::b-14). The owner answers, as for a Schedule E
 * rental; the QBI is the farm's line 32 or 34c (Schedule E line 40's part).
 *
 * jasin: a crop-share landowner, Form 4835 line 32 21,812, taxable income
 * before the QBI deduction 84,062.
 */

import { describe, expect, it } from "vitest";
import type { FarmRentalFactValue } from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { jasinScenario as jasin } from "../../../scenarios/synthetic/jasin/index.js";

const FARM_KEY = "farm_rental.thornbury-section";

function evaluate(answers: Partial<FarmRentalFactValue>) {
  const facts: TaxFactRow[] = jasin.facts.map((fact) => {
    if (fact.key !== FARM_KEY) return fact;
    const { qualifiedBusiness: _answer, ...farm } = fact.value as FarmRentalFactValue;
    return { ...fact, value: { ...farm, ...answers } };
  });
  const result = evaluateScenario({
    filing: { id: "8995-farm-rental", taxYear: jasin.taxYear },
    facts,
    decisions: jasin.decisions,
    authEmail: null,
  });
  const value = (formId: string, line: string) => {
    const field = result.forms
      .get(formId)
      ?.fields.find((each) => each.fieldId === `${formId}.${line}`)?.result;
    return field?.ok ? field.value : undefined;
  };
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  return { value, files, pending: pendingInputs(result) };
}

describe("8995-a-F3: a farm rental that is a trade or business", () => {
  const run = evaluate({ qualifiedBusiness: true, w2WagesPaid: 0, qualifiedPropertyUbia: 0 });

  it("files Form 8995 with the farm's line 32 as its QBI", () => {
    expect(run.files("form-8995")).toBe(true);
    expect(run.value("form-8995", "0.line.1i_a")).toBe("Thornbury section, Deaf Smith County, TX");
    expect(run.value("form-8995", "0.line.1i_c")).toBe(21812);
  });

  // 21,812 x 20% = 4,362; the income limit is 84,062 x 20% = 16,812.
  it("takes a QBI deduction of 4,362 on Form 1040 line 13a", () => {
    expect(run.value("form-8995", "0.line.15")).toBe(4362);
    expect(run.value("form-1040", "line.13a")).toBe(4362);
  });
});

describe("8995-a-F3: the farm rental's QBI answer", () => {
  // As for a Schedule E rental with no answer: which QBI form files stays open.
  it("holds the QBI forms open until the farm rental's answer is in", () => {
    expect(evaluate({}).pending.pendingDecisions).toEqual([
      "decisions.scope.must_file_8995",
      "decisions.scope.must_file_8995_a",
    ]);
  });

  it("files no QBI form when the farm rental is not one", () => {
    const run = evaluate({ qualifiedBusiness: false });
    expect(run.files("form-8995")).toBe(false);
    expect(run.pending.pendingDecisions).toEqual([]);
  });
});
