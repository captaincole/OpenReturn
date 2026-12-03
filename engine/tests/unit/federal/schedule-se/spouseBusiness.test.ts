/*
 * Law audit schedule-se-F2: a spouse's business on a joint return. "If both
 * spouses have self-employment income, each must file a separate Schedule
 * SE ... Enter the combined SE tax on Schedule 2 (Form 1040), line 4"
 * (irs-1040sse-inst-2025::sec::joint-returns::b01; usc-26-2025::sec::s6017::text).
 * The engine has the taxpayer's Schedule SE only, so a spouse with net earnings
 * of $400 or more makes Schedule 2 line 4, its line 21 and Schedule 1 line 15
 * a named gap, whatever the must-file decision says. The base is darlin: a
 * joint return, the taxpayer's ranch at a loss, the spouse's wages.
 */

import { describe, expect, it } from "vitest";
import { makeBusinessFactKey, type BusinessFactValue } from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { SPOUSE_SELF_EMPLOYMENT_GAP } from "../../../../src/federal/schedule-se/spouse.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { darlinScenario as base } from "../../../scenarios/synthetic/darlin/index.js";

const template = base.facts[0];
const spouseBusiness = (receipts: number, supplies: number): TaxFactRow => ({
  ...template,
  id: "f-spouse-business",
  category: "self_employment",
  key: makeBusinessFactKey("survey-consulting"),
  value: {
    owner: "spouse",
    activity: "Land survey consulting",
    code: "541370",
    name: "Survey consulting",
    accountingMethod: "cash",
    materiallyParticipated: true,
    startedThisYear: false,
    paymentsRequire1099: false,
    sellsGoods: false,
    grossReceipts: receipts,
    expenses: { supplies },
    specifiedService: false,
    w2WagesPaid: 0,
    qualifiedPropertyUbia: 0,
  } satisfies BusinessFactValue,
});

const seDecision = (value: boolean): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key: "decisions.scope.must_file_schedule_se",
    decision: value,
    rationale: "test",
  });

function evaluate(extra: TaxFactRow[], decisions: AIDecisionRow[] = []) {
  const result = evaluateScenario({
    filing: { id: "schedule-se-spouse", taxYear: base.taxYear },
    facts: [...base.facts, ...extra],
    decisions: [...base.decisions, ...decisions],
    authEmail: null,
  });
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const gapReason = (formId: string, id: string) => {
    const found = field(formId, id) as { unsupported?: boolean; reason?: string } | undefined;
    return found?.unsupported === true ? found.reason : undefined;
  };
  const value = (formId: string, id: string) => {
    const found = field(formId, id);
    return found?.ok ? found.value : undefined;
  };
  const files = (formId: string) => {
    const mustFile = result.forms.get(formId)?.mustFile;
    return mustFile?.ok ? mustFile.value : undefined;
  };
  return { files, value, gapReason };
}

const LINE_4 = "0.line.4_self_employment_tax";
const LINE_21 = "1.line.21_total_other_taxes";

describe("a spouse's $50,000 business on a joint return", () => {
  for (const decided of [false, true]) {
    it(`decision ${decided}: Schedule 2 line 4, line 21 and Schedule 1 line 15 are a gap`, () => {
      const run = evaluate([spouseBusiness(60_000, 10_000)], [seDecision(decided)]);
      expect(run.files("schedule-se")).toBe(decided);
      expect(run.files("schedule-2")).toBe(true);
      expect(run.gapReason("schedule-2", LINE_4)).toBe(SPOUSE_SELF_EMPLOYMENT_GAP);
      expect(run.gapReason("schedule-2", LINE_21)).toBe(SPOUSE_SELF_EMPLOYMENT_GAP);
      expect(run.gapReason("schedule-1", "1.line.15")).toBe(SPOUSE_SELF_EMPLOYMENT_GAP);
      expect(run.gapReason("form-1040", "line.23")).toBe(SPOUSE_SELF_EMPLOYMENT_GAP);
      expect(run.gapReason("form-1040", "line.24")).toBe(SPOUSE_SELF_EMPLOYMENT_GAP);
    });
  }
  it("with no decision the must-file question stays open", () => {
    expect(evaluate([spouseBusiness(60_000, 10_000)]).files("schedule-se")).toBeUndefined();
  });
});

describe("a spouse's business under $400 of net earnings", () => {
  it("$300 of profit (net earnings $277) owes no tax: no gap", () => {
    const run = evaluate([spouseBusiness(500, 200)], [seDecision(false)]);
    expect(run.gapReason("schedule-2", LINE_4)).toBeUndefined();
    expect(run.gapReason("schedule-1", "1.line.15")).toBeUndefined();
    expect(run.value("schedule-2", LINE_4)).toBeUndefined();
  });
});
