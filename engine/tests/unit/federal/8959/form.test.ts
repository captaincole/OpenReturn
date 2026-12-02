/*
 * Form 8959 Part III and line 23 on a whole return: railroad (RRTA)
 * compensation from W-2 box 14 and Form CT-2, who files, the gaps, and the
 * lines that receive the results (Schedule 2 line 11, Form 1040 line 25c). The
 * synthetic guybon scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  RAILROAD_EMPLOYEE_REPRESENTATIVE_KEY,
  makeW2FactKey,
  type RailroadEmployeeRepresentativeFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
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

const representative = (value: RailroadEmployeeRepresentativeFactValue): TaxFactRow => ({
  ...template,
  id: "f-ct2",
  category: "other",
  key: RAILROAD_EMPLOYEE_REPRESENTATIVE_KEY,
  value,
});

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

const mustFile = decision("decisions.scope.must_file_8959", true);

function evaluate(w2s: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-8959-test", taxYear: base.taxYear },
    facts: [...otherFacts, ...w2s],
    decisions,
    authEmail: null,
  });
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (id: string, formId = "form-8959") => {
    const found = field(formId, id);
    return found?.ok ? found.value : undefined;
  };
  return { files, field, value };
}

const LINE = {
  6: "0.line.6_excess_medicare_wages",
  14: "0.line.14_rrta_compensation_tips",
  15: "0.line.15_filing_status_threshold_rrta",
  16: "0.line.16_excess_rrta_compensation",
  17: "0.line.17_additional_medicare_tax_rrta",
  18: "0.line.18_total_additional_medicare_tax",
  22: "0.line.22_additional_medicare_tax_withholding_wages",
  23: "0.line.23_additional_medicare_tax_withholding_rrta",
  24: "0.line.24_total_additional_medicare_tax_withholding",
} as const;
const SCHEDULE_2_LINE_11 = "0.line.11_additional_medicare_tax";
const UNSUPPORTED = { ok: false, unsupported: true };

const railroadW2 = (box14: W2FactValue["box14"]): W2FactValue => ({ ...guybonW2, box14 });

describe("Form 8959 Part III on the guybon return", () => {
  it("line 14 from box 14, line 23 from box 14, and the totals that leave the form", () => {
    const run = evaluate([w2Fact("rail", guybonW2), w2Fact("analytics", corinneW2)]);
    expect([LINE[14], LINE[15], LINE[16], LINE[17], LINE[18]].map((id) => run.value(id))).toEqual([
      260000, 250000, 10000, 90, 360,
    ]);
    expect([run.value(LINE[23]), run.value(LINE[24])]).toEqual([540, 1260]);
    expect(run.value(SCHEDULE_2_LINE_11, "schedule-2")).toBe(360);
    expect(run.value("line.25c", "form-1040")).toBe(1260);
  });
});

describe("Form 8959 Example 6, George and Helen", () => {
  // George: $190,000 of wages. Helen: $150,000 of RRTA compensation. Married filing jointly.
  const george: W2FactValue = { ...corinneW2, box1: 190000, box5: 190000, box6: 2755 };
  const helen = railroadW2([
    { label: "RRTA compensation", amount: 150000 },
    { label: "Medicare tax", amount: 2175 },
  ]);

  it("no Additional Medicare Tax: wages and RRTA compensation are not combined", () => {
    const run = evaluate(
      [w2Fact("george", george), w2Fact("helen", helen)],
      [...base.decisions, mustFile],
    );
    expect([LINE[6], LINE[14], LINE[16], LINE[17], LINE[18]].map((id) => run.value(id))).toEqual([
      0, 150000, 0, 0, 0,
    ]);
    expect([run.value(LINE[22]), run.value(LINE[23]), run.value(LINE[24])]).toEqual([0, 0, 0]);
    expect(run.value(SCHEDULE_2_LINE_11, "schedule-2")).toBe(0);
  });
});

describe("Form 8959 who must file, RRTA compensation", () => {
  const wagesUnder = { ...corinneW2, box1: 40000, box5: 40000, box6: 580 };

  it("RRTA compensation over $200,000 on one W-2 files the form", () => {
    const rail = railroadW2([
      { label: "RRTA compensation", amount: 210000 },
      { label: "Additional Medicare Tax", amount: 90 },
    ]);
    const run = evaluate([w2Fact("rail", rail), w2Fact("analytics", wagesUnder)]);
    expect(run.files("form-8959")).toBe(true);
    expect([run.value(LINE[16]), run.value(LINE[17]), run.value(LINE[23])]).toEqual([0, 0, 90]);
  });

  it("joint RRTA compensation over $250,000 on two W-2s under $200,000 each files the form", () => {
    const first = railroadW2([{ label: "RRTA compensation", amount: 140000 }]);
    const second = { ...first, owner: "spouse" as const, employerEin: "00-0008961" };
    const run = evaluate([w2Fact("rail-1", first), w2Fact("rail-2", second)]);
    expect(run.files("form-8959")).toBe(true);
    expect([run.value(LINE[14]), run.value(LINE[16]), run.value(LINE[17])]).toEqual([
      280000, 30000, 270,
    ]);
    expect([run.value(LINE[23]), run.value(LINE[24])]).toEqual([0, 0]);
  });
});

describe("Form 8959 without RRTA compensation", () => {
  it("Part III and line 23 stay blank; line 24 is line 22", () => {
    const run = evaluate([w2Fact("analytics", corinneW2)]);
    expect([LINE[14], LINE[15], LINE[16], LINE[17], LINE[23]].map((id) => run.value(id))).toEqual([
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
    ]);
    expect([run.value(LINE[18]), run.value(LINE[24])]).toEqual([270, 720]);
  });
});

describe("Form 8959 Form CT-2 of an employee representative", () => {
  it("adds line 2 to line 14 and line 3 to line 23", () => {
    const run = evaluate([
      w2Fact("analytics", corinneW2),
      representative({ compensation: 230000, additionalMedicareTaxPaid: 270 }),
    ]);
    expect([run.value(LINE[14]), run.value(LINE[16]), run.value(LINE[17])]).toEqual([230000, 0, 0]);
    expect([run.value(LINE[23]), run.value(LINE[24])]).toEqual([270, 990]);
    expect(run.value("line.25c", "form-1040")).toBe(990);
  });
});

describe("Form 8959 railroad W-2 gaps", () => {
  it("no entry read as RRTA compensation: Part III, line 18, line 23 and line 24 are gaps", () => {
    const rail = railroadW2([
      { label: "RR wages", amount: 260000 },
      { label: "Tier 1 tax", amount: 10918.2 },
    ]);
    const run = evaluate([w2Fact("rail", rail), w2Fact("analytics", corinneW2)]);
    for (const line of [LINE[14], LINE[15], LINE[16], LINE[17], LINE[18], LINE[23], LINE[24]]) {
      expect(run.field("form-8959", line)).toMatchObject(UNSUPPORTED);
    }
  });

  it("a railroad W-2 alone with no RRTA compensation entry leaves who files open, not 'does not file'", () => {
    const rail = railroadW2([
      { label: "RR wages", amount: 260000 },
      { label: "Tier 1 tax", amount: 10918.2 },
    ]);
    const run = evaluate([w2Fact("rail", rail)]);
    expect(run.files("form-8959")).toBeUndefined();
  });

  it("RRTA compensation over $200,000 and no Additional Medicare Tax entry: lines 23 and 24 are gaps", () => {
    const rail = railroadW2([{ label: "RRTA compensation", amount: 260000 }]);
    const run = evaluate([w2Fact("rail", rail), w2Fact("analytics", corinneW2)]);
    expect([run.value(LINE[14]), run.value(LINE[17]), run.value(LINE[18])]).toEqual([
      260000, 90, 360,
    ]);
    expect(run.field("form-8959", LINE[23])).toMatchObject(UNSUPPORTED);
    expect(run.field("form-8959", LINE[24])).toMatchObject(UNSUPPORTED);
  });
});
