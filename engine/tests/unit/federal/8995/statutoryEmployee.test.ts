/*
 * Law audit 8995-a-F4: a statutory employee's wages are QBI. "Any amounts
 * reported on Form W-2, box 1, other than amounts reported in box 1, if
 * 'Statutory Employee' on Form W-2, box 13, is checked, aren't QBI"
 * (irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b04;
 * cfr-26-2025::sec::s1.199a-5::d-1 excepts the payments of section 3121(d)(3)).
 * The W-2 is a Schedule C of its own (facts/kinds/statutoryEmployee.ts), so
 * its QBI row is that Schedule C's: it waits for the business's answers and
 * is never $0. The Schedule C profit itself is checked in
 * tests/unit/federal/1040/statutoryEmployee.test.ts.
 *
 * jasin, a W-2 of $78,000, with box 13 "Statutory employee" checked.
 */

import { describe, expect, it } from "vitest";
import { statutoryBusinessKey, type W2FactValue } from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { jasinScenario as jasin } from "../../../scenarios/synthetic/jasin/index.js";

function evaluate(statutoryEmployee: boolean, box1?: number) {
  const facts: TaxFactRow[] = jasin.facts.map((fact) => {
    if (fact.category !== "wages") return fact;
    const w2 = fact.value as W2FactValue;
    const wages = box1 === undefined ? {} : { box1, box3: Math.min(box1, 176100), box5: box1 };
    return { ...fact, value: { ...w2, ...wages, box13: { ...w2.box13, statutoryEmployee } } };
  });
  const w2Key = facts.find((fact) => fact.category === "wages")!.key;
  const result = evaluateScenario({
    filing: { id: "8995-statutory-employee", taxYear: jasin.taxYear },
    facts,
    decisions: jasin.decisions,
    authEmail: null,
  });
  const field = (formId: string, line: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${line}`)?.result;
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  return { field, files, pending: pendingInputs(result), businessKey: statutoryBusinessKey(w2Key) };
}

describe("8995-a-F4: a W-2 with box 13 'Statutory employee' checked", () => {
  const run = evaluate(true);

  it("files Form 8995, whose row waits for the statutory employee's business", () => {
    expect(run.files("form-8995")).toBe(true);
    const qbi = run.field("form-8995", "0.line.1i_c");
    expect(qbi).toMatchObject({ ok: false, reason: expect.stringContaining("blocked") });
    expect(run.pending.pendingFacts).toContain(run.businessKey);
  });

  it("takes no QBI deduction of $0 on Form 1040 line 13a", () => {
    const line13a = run.field("form-1040", "line.13a");
    expect(line13a?.ok && line13a.value).toBeFalsy();
  });

  it("without box 13 checked, no QBI form files", () => {
    expect(evaluate(false).files("form-8995")).toBe(false);
  });
});

describe("8995-a-F4: a statutory employee above the threshold", () => {
  // Box 1 of $300,000: taxable income before the QBI deduction is above $197,300.
  const run = evaluate(true, 300000);

  it("files Form 8995-A and asks the business's answers like any Schedule C", () => {
    expect(run.files("form-8995-a")).toBe(true);
    expect(run.pending.pendingFacts).toContain(run.businessKey);
  });
});
