/*
 * Schedule D (Form 1065) on a whole return: it files only by the decision, it
 * prints one copy per partnership, and it changes nothing on the individual's
 * own forms. The synthetic davram scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  makeForeignPartnershipFactKey,
  makeForeignPartnershipStatementsKey,
  makePartnershipCapitalGainsFactKey,
  type PartnershipCapitalGainsFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { resolve1065ScheduleDInfo } from "../../../../src/federal/1065-schedule-d/resolveInfo.js";
import { form1065ScheduleDSpec } from "../../../../src/federal/1065-schedule-d/spec.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";
import { bryneScenario } from "../../../scenarios/synthetic/bryne/index.js";
import { davramScenario as base } from "../../../scenarios/synthetic/davram/index.js";

const FORM = "form-1065-schedule-d";
const DECISION = "decisions.scope.must_file_1065_schedule_d";
const isPartnership = (fact: TaxFactRow) => fact.key.startsWith("partnership_capital_gains.");
const otherFacts = base.facts.filter((fact) => !isPartnership(fact));
const template = base.facts.find(isPartnership)!;
const baseValue = template.value as PartnershipCapitalGainsFactValue;
const otherDecisions = base.decisions.filter((row) => row.decisionKey !== DECISION);
const decisionRowOf = base.decisions.find((row) => row.decisionKey === DECISION)!;

const partnership = (
  slug: string,
  value: Partial<PartnershipCapitalGainsFactValue> = {},
): TaxFactRow => ({
  ...template,
  id: `f-${slug}`,
  key: makePartnershipCapitalGainsFactKey(slug),
  value: { ...baseValue, ...value },
});

const decided = (value: boolean): AIDecisionRow => ({ ...decisionRowOf, decision: value });

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[]) {
  const result = evaluateScenario({
    filing: { id: "form-1065-schedule-d-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const form = (formId: string) => result.forms.get(formId);
  const files = (formId: string) => {
    const found = form(formId);
    return found?.mustFile.ok ? found.mustFile.value : undefined;
  };
  const field = (id: string) => form(FORM)?.fields.find((each) => each.fieldId === `${FORM}.${id}`);
  const fieldsOf = (formId: string) =>
    Object.fromEntries((form(formId)?.fields ?? []).map((each) => [each.fieldId, each.result]));
  return { result, form, files, field, fieldsOf };
}

const LINE_7 = "0.line.7_net_short_term_gain_loss";
const LINE_15 = "0.line.15_net_long_term_gain_loss";

describe("Schedule D (Form 1065) who files", () => {
  it("files by the decision, with the partnership's totals", () => {
    const run = evaluate(base.facts, base.decisions);
    expect(run.files(FORM)).toBe(true);
    expect(run.field(LINE_7)?.result).toMatchObject({ ok: true, value: 9777 });
    expect(run.field(LINE_15)?.result).toMatchObject({ ok: true, value: 80037 });
  });

  it("with partnership totals and no decision, the decision is pending", () => {
    const run = evaluate(base.facts, otherDecisions);
    expect(run.form(FORM)?.mustFile).toMatchObject({ ok: false, missingDecisionKey: DECISION });
  });

  it("with no partnership totals and no decision, it does not file and asks nothing", () => {
    const run = evaluate(otherFacts, otherDecisions);
    expect(run.files(FORM)).toBe(false);
  });

  it("a decision of false keeps it off the return", () => {
    expect(evaluate(base.facts, [...otherDecisions, decided(false)]).files(FORM)).toBe(false);
  });

  it("the decision with no partnership totals makes every field unsupported", () => {
    const run = evaluate(otherFacts, base.decisions);
    expect(run.files(FORM)).toBe(true);
    const results = run.form(FORM)!.fields.map((each) => each.result);
    expect(results.every((each) => !each.ok && "unsupported" in each)).toBe(true);
  });

  it("Category 1 Form 8865 with Schedule K capital gain/loss lines triggers Schedule D (Form 1065) and waits on partnership_capital_gains (8865-F23)", () => {
    const withoutCapitalGains = bryneScenario.facts.filter(
      (fact) => !fact.key.startsWith("partnership_capital_gains."),
    );
    const run = evaluate(withoutCapitalGains, bryneScenario.decisions);
    expect(run.files(FORM)).toBe(true);
    expect(pendingInputs(run.result).pendingFacts).toContain(
      makePartnershipCapitalGainsFactKey("montebrisa"),
    );

    // Without Schedule K capital gain/loss lines (8, 9a, 9b, 9c), Schedule D (Form 1065) does not trigger.
    const stmtKey = makeForeignPartnershipStatementsKey("montebrisa");
    const noCapGainsFacts = withoutCapitalGains.map((fact) => {
      if (fact.key !== stmtKey) return fact;
      const value = fact.value as { distributiveShare?: { amounts?: Record<string, number> } };
      const amounts = { ...value.distributiveShare?.amounts };
      delete amounts["8"];
      delete amounts["9a"];
      delete amounts["9b"];
      delete amounts["9c"];
      return {
        ...fact,
        value: { ...value, distributiveShare: { ...value.distributiveShare, amounts } },
      };
    });
    expect(evaluate(noCapGainsFacts, bryneScenario.decisions).files(FORM)).toBe(false);
    // Keep import used.
    expect(makeForeignPartnershipFactKey("montebrisa")).toBe("foreign_partnership.montebrisa");
  });
});

describe("Schedule D (Form 1065) reaches none of the individual's forms", () => {
  it("every Form 1040 field is the same with and without the partnership", () => {
    const withIt = evaluate(base.facts, base.decisions);
    const without = evaluate(otherFacts, otherDecisions);
    expect(withIt.fieldsOf("form-1040")).toEqual(without.fieldsOf("form-1040"));
    expect([withIt.files("schedule-d"), withIt.files("schedule-e")]).toEqual([
      without.files("schedule-d"),
      without.files("schedule-e"),
    ]);
  });
});

describe("Schedule D (Form 1065) copies and gaps", () => {
  it("prints one copy for each partnership, in the order recorded", () => {
    const second = partnership("osprey", { partnershipName: "Osprey Flats LP", ein: "00-0001066" });
    const facts = [...base.facts, second];
    const inputs = makeResolverInputs({ facts, decisions: base.decisions });
    const info = resolve1065ScheduleDInfo(inputs);
    expect(form1065ScheduleDSpec.copies?.count(info)).toBe(2);
    const copy = form1065ScheduleDSpec.copies?.select(info, 1);
    expect(copy?.form1065ScheduleDCopyIndex).toBe(1);
    expect(info.form1065ScheduleDCopies?.map((each) => each.partnershipName)).toEqual([
      "Kestrel Ridge Partners LP",
      "Osprey Flats LP",
    ]);
  });

  it("an adjustment stated on line 8a makes Part II a gap; Part I still prints", () => {
    const longTerm = {
      ...baseValue.longTerm,
      basisReported: { proceeds: 120500, cost: 84300.25, adjustments: 500 },
    };
    const run = evaluate(
      [...otherFacts, partnership("kestrel-ridge", { longTerm })],
      base.decisions,
    );
    expect(run.field(LINE_15)?.result).toMatchObject({ ok: false, unsupported: true });
    expect(run.field(LINE_7)?.result).toMatchObject({ ok: true, value: 9777 });
  });

  it("the No box is checked when the partnership disposed of no QOF investment", () => {
    const run = evaluate(
      [...otherFacts, partnership("kestrel-ridge", { disposedQofInvestment: false })],
      base.decisions,
    );
    expect(run.field("0.header.disposed_qof_investment_no")?.result).toMatchObject({
      ok: true,
      value: true,
    });
    // The Yes box is blank: not a value, and not a gap.
    const yes = run.field("0.header.disposed_qof_investment_yes")?.result;
    expect(yes?.ok).toBe(false);
    expect(yes && "unsupported" in yes).toBe(false);
  });
});
