/*
 * Form 1040 line 16, law audit findings 1040-F42 and 1040-F44
 * (irs-1040-inst-2025::sec::line-16::b01; the Schedule D Tax Worksheet,
 * irs-1040-inst-2025::sec::schedule-d-tax-worksheet-use-the::b01).
 */

import { describe, expect, it } from "vitest";
import {
  FEDERAL_RETURN_KEYS,
  makeForm1098TFactKey,
  makeForm8949BoxDecisionKey,
  makeTradeFactKey,
  type TradeFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { arinvarScenario as arinvar } from "../../../scenarios/synthetic/arinvar/index.js";
import { musengeScenario as musenge } from "../../../scenarios/synthetic/musenge/index.js";

type Scenario = typeof musenge;

const row = (base: Scenario, category: string, key: string, value: unknown): TaxFactRow => ({
  ...base.facts[0]!,
  id: `f-${key}`,
  category,
  key,
  value,
});

function evaluate(base: Scenario, facts: TaxFactRow[], decisions: AIDecisionRow[]) {
  const result = evaluateScenario({
    filing: { id: "form-1040-line-16-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (formId: string, id: string) => {
    const found = field(formId, id);
    return found?.ok ? found.value : undefined;
  };
  return { field, value, pending: pendingInputs(result).pendingFacts };
}

describe("1040-F42: education credit recapture (ECR)", () => {
  const refund = row(musenge, "education", makeForm1098TFactKey("state-u", "kid"), {
    filerName: "State University",
    filerAddress: { street: "1 College Ave", city: "Davis", state: "CA", zip: "95616" },
    filerEin: "94-0000000",
    studentName: "Kid Musenge",
    box4: 2000,
  });
  const recapture = (amount: number) =>
    row(musenge, "other", FEDERAL_RETURN_KEYS.educationCreditRecapture, amount);
  const base = evaluate(musenge, musenge.facts, musenge.decisions);

  it("a Form 1098-T box 4 refund asks for the recapture, and line 16 waits for it", () => {
    const run = evaluate(musenge, [...musenge.facts, refund], musenge.decisions);
    expect(run.pending).toContain(FEDERAL_RETURN_KEYS.educationCreditRecapture);
    expect(run.value("form-1040", "line.16")).toBeUndefined();
  });

  it("the stated $500 adds to line 16 with ECR in box 3", () => {
    const run = evaluate(musenge, [...musenge.facts, refund, recapture(500)], musenge.decisions);
    expect(run.value("form-1040", "line.16")).toBe(
      (base.value("form-1040", "line.16") as number) + 500,
    );
    expect(run.value("form-1040", "line.16_other_form_number")).toBe("ECR 500");
  });

  it("a return with no Form 1098-T box 4 does not ask", () => {
    expect(base.pending).not.toContain(FEDERAL_RETURN_KEYS.educationCreditRecapture);
  });
});

describe("1040-F44: a gap on Schedule D line 18 is not taxed at 15%", () => {
  const isTrade = (fact: TaxFactRow) => fact.key.includes(".trades.");
  const template = arinvar.facts.find(isTrade)!;
  const trade = (id: string, value: Partial<TradeFactValue>): TaxFactRow => ({
    ...template,
    id: `f-${id}`,
    key: makeTradeFactKey("b", id),
    value: {
      tradeId: id,
      description: "100 sh TEST CO",
      dateAcquired: "01/02/2020",
      dateSold: "06/02/2025",
      proceeds: 20000,
      costBasis: 10000,
      ...value,
    },
  });
  const box = (id: string): AIDecisionRow =>
    decisionRow({
      userId: arinvar.userId,
      taxYear: arinvar.taxYear,
      key: makeForm8949BoxDecisionKey(id),
      decision: "partII.boxD",
      rationale: "test",
    });

  it("the audit's example: $10,000 of Form 1099-DIV box 2d is taxed on the Schedule D Tax Worksheet", () => {
    const dividends = (change: Record<string, number>) =>
      arinvar.facts
        .filter((fact) => !isTrade(fact) && fact.category !== "capital_gains")
        .map((fact) =>
          fact.key.endsWith(".dividends")
            ? { ...fact, value: { ...(fact.value as object), ...change } }
            : fact,
        );
    const decisions = [...arinvar.decisions, box("lt1")];
    const with2d = evaluate(
      arinvar,
      [...dividends({ box2a: 10000, box2d: 10000 }), trade("lt1", {})],
      decisions,
    );
    const without = evaluate(
      arinvar,
      [...dividends({ box2a: 10000 }), trade("lt1", {})],
      decisions,
    );
    expect(with2d.value("schedule-d", "1.line.18_rate_gain_worksheet_amount")).toBe(10000);
    expect(with2d.value("form-1040", "line.16") as number).toBeGreaterThan(
      without.value("form-1040", "line.16") as number,
    );
  });

  it("line 16 is blank behind a line 18 gap, not the 15% tax", () => {
    const facts = [
      ...arinvar.facts.filter((fact) => !isTrade(fact)),
      trade("q1", { adjustmentCode: "QB", adjustmentAmount: -2000 }),
    ];
    const run = evaluate(arinvar, facts, [...arinvar.decisions, box("q1")]);
    expect(run.field("schedule-d", "1.line.18_rate_gain_worksheet_amount")).toMatchObject({
      unsupported: true,
    });
    expect(run.value("form-1040", "line.16")).toBeUndefined();
    expect(run.field("form-1040", "line.16")).toMatchObject({ behindGap: expect.anything() });
  });
});

describe("1040-F5: lines 1f and 30 without Form 8839", () => {
  it("are blank, not a gap, when no adoption fact files Form 8839", () => {
    const run = evaluate(musenge, musenge.facts, musenge.decisions);
    for (const line of ["line.30", "line.1f"]) {
      expect(run.field("form-1040", line)).not.toMatchObject({ unsupported: true });
      expect(run.value("form-1040", line)).toBeUndefined();
    }
  });
});
