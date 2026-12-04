/*
 * Law-audit findings of Form 4972 (docs/law-audit/fixes/4972.md): corrective
 * distributions, the 5-year rule for an alternate payee, and the rest of the
 * federal estate tax when Part II goes alone. The synthetic siuan scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  makeLumpSumDistributionFactKey,
  makeRetirementDistributionFactKey,
  type LumpSumDistributionFactValue,
  type RetirementDistributionFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { LUMP_SUM_KEY } from "../../../scenarios/synthetic/siuan/facts.js";
import { siuanScenario as base } from "../../../scenarios/synthetic/siuan/index.js";

const FATHER_KEY = makeLumpSumDistributionFactKey("father");
const template = base.facts.find((fact) => fact.key === FATHER_KEY)!;
const answers = template.value as LumpSumDistributionFactValue;
const row1099 = base.facts.find((fact) => fact.key === LUMP_SUM_KEY)!;
const box = row1099.value as RetirementDistributionFactValue;
const others = base.facts.filter((fact) => fact.key !== FATHER_KEY && fact.key !== LUMP_SUM_KEY);

const lumpSum = (value: Partial<LumpSumDistributionFactValue>): TaxFactRow => ({
  ...template,
  value: { ...answers, ...value },
});

const distribution = (
  value: Partial<RetirementDistributionFactValue>,
  id = "lump-sum",
): TaxFactRow => ({
  ...row1099,
  id: `f-${id}`,
  key: makeRetirementDistributionFactKey("harlow-tool-works", id),
  value: { ...box, ...value },
});

const PLAIN = { includeNua: false, deathBenefitExclusion: undefined, federalEstateTax: undefined };

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({ userId: base.userId, taxYear: base.taxYear, key, decision: value, rationale: "t" });

function evaluate(extra: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-4972-law-audit", taxYear: base.taxYear },
    facts: [...others, ...extra],
    decisions,
    authEmail: null,
  });
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const value = (formId: string, id: string) => {
    const found = result.forms
      .get(formId)
      ?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
    return found?.ok ? found.value : undefined;
  };
  return { files, value, pending: pendingInputs(result) };
}

const LINE_6 = "0.line.6_capital_gain_part";

describe("4972-F1: a corrective distribution does not qualify (distributions-that-don-t-qualify-for::b02)", () => {
  it.each(["8", "P", "E"])("code %s: no Form 4972; the distribution stays on Form 1040", (code) => {
    const run = evaluate([
      lumpSum({ ...PLAIN, tenYearOption: true }),
      distribution({ box7: code, box1: 10_000, box2a: 10_000, box3: 0, box6: 0, box8: 0 }),
    ]);
    expect(run.files("form-4972")).toBe(false);
    expect(run.value("form-1040", "line.16_from_form_4972")).toBeUndefined();
  });

  it("a corrective 1099-R named with a qualifying one: the form keeps only the qualifying one", () => {
    const run = evaluate([
      lumpSum({ ...PLAIN, distributionKeys: [LUMP_SUM_KEY, distribution({}, "excess").key] }),
      distribution({}),
      distribution({ box7: "8", box1: 1_000, box2a: 1_000, box3: 0, box6: 0, box8: 0 }, "excess"),
    ]);
    expect(run.files("form-4972")).toBe(true);
    expect(run.value("form-4972", "0.line.8_ordinary_income_part")).toBe(40_480);
  });
});

describe("4972-F2: an alternate payee needs the participant's 5 years (distributions-that-don-t-qualify-for::b01)", () => {
  const payee = { ...PLAIN, receivedAs: "alternate_payee" as const };

  it("fewer than 5 years: no Form 4972", () => {
    const run = evaluate([lumpSum({ ...payee, participantFiveYears: false }), distribution({})]);
    expect(run.files("form-4972")).toBe(false);
  });

  it("no answer: the form waits and asks", () => {
    const run = evaluate([
      lumpSum({ ...payee, participantFiveYears: undefined }),
      distribution({}),
    ]);
    expect(run.value("form-4972", "0.line.30_tax_on_lump_sum_distribution")).toBeUndefined();
    expect(run.pending.pendingFacts).toContain(FATHER_KEY);
  });

  it("5 years: the tax is figured", () => {
    const run = evaluate([lumpSum({ ...payee, participantFiveYears: true }), distribution({})]);
    expect(typeof run.value("form-4972", "0.line.30_tax_on_lump_sum_distribution")).toBe("number");
  });
});

describe("4972-F3: the rest of the estate tax with Part II alone (line-6::b02, 26 U.S.C. 691(c))", () => {
  const itemizes = [
    ...base.decisions.filter((each) => each.decisionKey !== "decisions.itemize_vs_standard"),
    decision("decisions.itemize_vs_standard", "itemized"),
    decision("decisions.scope.must_file_schedule_a", true),
  ];
  const run = evaluate(
    [
      lumpSum({ ...PLAIN, tenYearOption: false, federalEstateTax: 10_000 }),
      distribution({ box1: 100_000, box2a: 100_000, box3: 20_000, box6: 0, box8: 0 }),
    ],
    itemizes,
  );

  it("line 6 takes the capital gain's $2,000", () => {
    expect(run.value("form-4972", LINE_6)).toBe(18_000);
  });

  it("Schedule A line 16 deducts the other $8,000", () => {
    expect(run.value("schedule-a", "0.line.16_other_itemized_deductions_amount")).toBe(8_000);
    expect(run.value("schedule-a", "0.line.16_other_itemized_deductions_description")).toContain(
      "Federal Estate Tax on Income in Respect of a Decedent",
    );
  });
});
