/*
 * Law audit 8959-F1 and 8959-F2 on the guybon return (a railroad W-2 and
 * Corinne's ordinary W-2). Line 19 adds W-2 box 12 codes B and N, but not a
 * railroad employer's (irs-8959-inst-2025::sec::line-19::b01). Who files
 * reads RRTA compensation from box 14 (::who-must-file::b01).
 */

import { describe, expect, it } from "vitest";
import { makeW2FactKey, type W2FactValue } from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { corinneW2, guybonW2 } from "../../../scenarios/synthetic/guybon/facts.js";
import { guybonScenario as base } from "../../../scenarios/synthetic/guybon/index.js";

const isW2 = (fact: TaxFactRow) => fact.category === "wages";
const otherFacts = base.facts.filter((fact) => !isW2(fact));
const template = base.facts.find(isW2)!;
const w2Fact = (slug: string, value: W2FactValue): TaxFactRow => ({
  ...template,
  id: `f-${slug}`,
  key: makeW2FactKey(slug),
  value,
});

function value(w2s: TaxFactRow[], fieldId: string) {
  const result = evaluateScenario({
    filing: { id: "form-8959-law-audit", taxYear: base.taxYear },
    facts: [...otherFacts, ...w2s],
    decisions: base.decisions,
    authEmail: null,
  });
  const formId = fieldId.slice(0, fieldId.indexOf("."));
  const found = result.forms.get(formId)?.fields.find((each) => each.fieldId === fieldId)?.result;
  return { value: found?.ok ? found.value : undefined, files: result.forms.get(formId)?.mustFile };
}

const LINE_19 = "form-8959.0.line.19_medicare_tax_withheld";
const LINE_24 = "form-8959.0.line.24_total_additional_medicare_tax_withholding";

describe("8959-F1: line 19 adds box 12 codes B and N", () => {
  it("adds $300 of code B and $45 of code N on Corinne's W-2, not the railroad W-2's code B", () => {
    const before = value([w2Fact("rail", guybonW2), w2Fact("analytics", corinneW2)], LINE_19);
    const after = value(
      [
        w2Fact("rail", { ...guybonW2, box12: [{ code: "B", amount: 80 }] }),
        w2Fact("analytics", {
          ...corinneW2,
          box12: [
            { code: "B", amount: 300 },
            { code: "n", amount: 45 },
            { code: "D", amount: 9000 },
          ],
        }),
      ],
      LINE_19,
    );
    expect(after.value).toBe((before.value as number) + 345);
    const withholding = (w2: W2FactValue) =>
      value([w2Fact("rail", guybonW2), w2Fact("analytics", w2)], LINE_24).value as number;
    expect(withholding({ ...corinneW2, box12: [{ code: "B", amount: 300 }] })).toBe(
      withholding(corinneW2) + 300,
    );
  });
});

describe("8959-F2: a railroad employee with $260,000 of RRTA compensation and no other wages", () => {
  it("files Form 8959 from box 14; married filing jointly, line 17 is 0.9% of $10,000 = $90", () => {
    const railroadOnly = {
      ...guybonW2,
      box14: [
        { label: "RRTA compensation", amount: 260000 },
        { label: "Additional Medicare Tax", amount: 540 },
      ],
    };
    const run = value(
      [w2Fact("rail", railroadOnly)],
      "form-8959.0.line.17_additional_medicare_tax_rrta",
    );
    expect(run.files).toMatchObject({ ok: true, value: true });
    expect(run.value).toBe(90);
  });
});
