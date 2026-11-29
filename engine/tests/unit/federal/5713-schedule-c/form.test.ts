/*
 * Schedule C (Form 5713) on a whole return: who files, the answers it asks
 * for, the reduction on Form 1116 (lines 12 and 34) and on the election's
 * credit, Schedule 3 line 1, and a return with no tax-effect fact left as it
 * was. The synthetic falion (factor), marillin (attributable) and laras (the
 * election, no tax-effect fact) scenarios are the bases.
 */

import { describe, expect, it } from "vitest";
import {
  INTERNATIONAL_BOYCOTT_REPORT_KEY,
  INTERNATIONAL_BOYCOTT_TAX_EFFECT_KEY,
  type InternationalBoycottTaxEffectValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { form1116Set, isGap } from "../../../../src/federal/1116/copies.js";
import { withoutBoycottReduction } from "../../../../src/federal/1116/credit.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { falionScenario as falion } from "../../../scenarios/synthetic/falion/index.js";
import { larasScenario as laras } from "../../../scenarios/synthetic/laras/index.js";
import { marillinScenario as marillin } from "../../../scenarios/synthetic/marillin/index.js";
import type { Scenario } from "../../../types.js";

const FORM = "form-5713-schedule-c";
const isTaxEffect = (fact: TaxFactRow) => fact.key === INTERNATIONAL_BOYCOTT_TAX_EFFECT_KEY;

const taxEffectFact = (base: Scenario, value: unknown): TaxFactRow => ({
  ...falion.facts.find(isTaxEffect)!,
  userId: base.userId,
  value,
});

/* The base's facts with the tax-effect fact replaced (undefined removes it). */
function factsWith(base: Scenario, value?: unknown): TaxFactRow[] {
  const others = base.facts.filter((fact) => !isTaxEffect(fact));
  return value === undefined ? others : [...others, taxEffectFact(base, value)];
}

const decision = (base: Scenario, key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

function evaluate(base: Scenario, facts: TaxFactRow[], decisions = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "schedule-c-5713-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const field = (id: string) => {
    const [formId] = id.split(".");
    return result.forms.get(formId)?.fields.find((each) => each.fieldId === id)?.result;
  };
  const value = (id: string) => {
    const found = field(id);
    return found?.ok ? found.value : undefined;
  };
  const reason = (id: string) => {
    const found = field(id);
    return found && !found.ok && "unsupported" in found ? found.reason : undefined;
  };
  return { files, value, reason, pending: pendingInputs(result).pendingFacts };
}

const SCHEDULE_3_LINE_1 = "schedule-3.0.line.1";
const LINE_34 = "form-1116.1.line.34_reduction_international_boycott";
const LINE_35 = "form-1116.1.line.35_foreign_tax_credit";

describe("Schedule C (Form 5713) who files (irs-5713-schc-form-2025::sec::who-must-file::b01)", () => {
  it("files with the tax-effect fact beside a report with an agreement", () => {
    const run = evaluate(falion, falion.facts);
    expect(run.files(FORM)).toBe(true);
    expect(run.pending).toEqual([]);
  });

  it("does not file with no tax-effect fact, and the credit stays the named gap that names the fact", () => {
    const run = evaluate(falion, factsWith(falion));
    expect(run.files(FORM)).toBe(false);
    // A filed Form 1116 asks for the fact while line 34 waits for it.
    expect(run.pending).toContain(INTERNATIONAL_BOYCOTT_TAX_EFFECT_KEY);
    expect(run.reason(LINE_35)).toContain(INTERNATIONAL_BOYCOTT_TAX_EFFECT_KEY);
    expect(run.reason(LINE_34)).toContain(INTERNATIONAL_BOYCOTT_TAX_EFFECT_KEY);
    expect(run.value("form-1116.1.line.33_smaller_of_line_20_or_32")).toBe(6400);
  });

  it("does not file with no boycott agreement, and the credit takes no reduction", () => {
    const report = falion.facts.find((fact) => fact.key === INTERNATIONAL_BOYCOTT_REPORT_KEY)!;
    const value = report.value as { requests: Array<{ agreements: number }> };
    const noAgreement = {
      ...value,
      requests: value.requests.map((request) => ({ ...request, agreements: 0 })),
    };
    const facts = falion.facts.map((fact) =>
      fact === report ? { ...fact, value: noAgreement } : fact,
    );
    const run = evaluate(falion, facts);
    expect(run.files(FORM)).toBe(false);
    expect(run.value(SCHEDULE_3_LINE_1)).toBe(6400);
    expect(run.value(LINE_34)).toBeUndefined();
  });

  it("follows the explicit decision both ways", () => {
    const off = evaluate(falion, falion.facts, [
      ...falion.decisions,
      decision(falion, "decisions.scope.must_file_5713_schedule_c", false),
    ]);
    expect(off.files(FORM)).toBe(false);
    const on = evaluate(falion, factsWith(falion), [
      ...falion.decisions,
      decision(falion, "decisions.scope.must_file_5713_schedule_c", true),
    ]);
    expect(on.files(FORM)).toBe(true);
    expect(on.pending).toContain(INTERNATIONAL_BOYCOTT_TAX_EFFECT_KEY);
    expect(on.reason(`${FORM}.0.line.2a1_foreign_tax_credit_before_adjustment`)).toContain(
      "no international_boycott.tax_effect fact",
    );
  });

  it("is a gap on every line for a malformed fact", () => {
    const run = evaluate(falion, factsWith(falion, { method: "boycott_factor", boycottFactor: 2 }));
    expect(run.files(FORM)).toBe(true);
    expect(run.pending).toContain(INTERNATIONAL_BOYCOTT_TAX_EFFECT_KEY);
    expect(run.reason(`${FORM}.0.line.1a_boycott_factor_method`)).toContain("malformed");
    expect(run.reason(LINE_35)).toContain(INTERNATIONAL_BOYCOTT_TAX_EFFECT_KEY);
  });
});

describe("Schedule C (Form 5713) asks for its answers", () => {
  it("asks for the method, and the credit waits as a named gap", () => {
    const run = evaluate(falion, factsWith(falion, {}));
    expect(run.pending).toContain(INTERNATIONAL_BOYCOTT_TAX_EFFECT_KEY);
    expect(run.value(`${FORM}.0.line.1a_boycott_factor_method`)).toBeUndefined();
    expect(run.reason(SCHEDULE_3_LINE_1)).toContain(INTERNATIONAL_BOYCOTT_TAX_EFFECT_KEY);
  });

  it("asks for the factor with the factor method", () => {
    const run = evaluate(falion, factsWith(falion, { method: "boycott_factor" }));
    expect(run.pending).toContain(INTERNATIONAL_BOYCOTT_TAX_EFFECT_KEY);
    expect(run.value(`${FORM}.0.line.1a_boycott_factor_method`)).toBe(true);
    expect(run.value(`${FORM}.0.line.2a1_foreign_tax_credit_before_adjustment`)).toBeUndefined();
  });

  it("asks for the line 3a shares with a CFC and the factor method", () => {
    const run = evaluate(
      falion,
      factsWith(falion, { method: "boycott_factor", boycottFactor: 0.2 }),
    );
    expect(run.pending).toContain(INTERNATIONAL_BOYCOTT_TAX_EFFECT_KEY);
    expect(run.value(`${FORM}.0.line.3a5_subpart_f_boycott_income`)).toBeUndefined();
    // The credit needs only the factor: Form 1116 takes it.
    expect(run.value(LINE_34)).toBe(1280);
  });

  it("asks for the Schedule B totals with the attributable method", () => {
    const run = evaluate(marillin, factsWith(marillin, { method: "specifically_attributable" }));
    expect(run.pending).toContain(INTERNATIONAL_BOYCOTT_TAX_EFFECT_KEY);
    expect(run.reason(SCHEDULE_3_LINE_1)).toContain(INTERNATIONAL_BOYCOTT_TAX_EFFECT_KEY);
  });
});

describe("Form 1116 and Schedule 3 line 1 take the reduction", () => {
  it("the factor method: line 34 is Schedule C line 2a(3), line 35 is line 2a(4)", () => {
    const run = evaluate(falion, falion.facts);
    expect(run.value(`${FORM}.0.line.2a3_foreign_tax_credit_reduction`)).toBe(1360);
    expect(run.value(LINE_34)).toBe(1360);
    expect(run.value(`${FORM}.0.line.2a4_adjusted_foreign_tax_credit`)).toBe(5040);
    expect(run.value(LINE_35)).toBe(5040);
    expect(run.value(SCHEDULE_3_LINE_1)).toBe(5040);
    expect(run.value("form-1040.line.22")).toBe(30347 - 5040);
  });

  it("the attributable method: line 12 takes Schedule C line 2b and line 34 stays blank", () => {
    const run = evaluate(marillin, marillin.facts);
    expect(run.value(`${FORM}.0.line.2b_specifically_attributable_amount`)).toBe(2600);
    expect(run.value("form-1116.1.line.12_reduction_in_foreign_taxes")).toBe(2600);
    expect(run.value("form-1116.1.line.14_foreign_taxes_available_for_credit")).toBe(1600);
    expect(run.value(LINE_34)).toBeUndefined();
    expect(run.value(SCHEDULE_3_LINE_1)).toBe(1600);
  });

  it("is a gap when the attributable taxes of a category are more than its taxes", () => {
    const run = evaluate(
      marillin,
      factsWith(marillin, {
        method: "specifically_attributable",
        attributableForeignTaxes: { general: 2600, passive: 50 },
        attributableSubpartFIncome: 7400,
        attributableIcDiscIncome: 1150.6,
      }),
    );
    expect(run.reason(SCHEDULE_3_LINE_1)).toContain("passive category taxes");
  });

  /* Form 5713 line 6a, "the foreign tax credit before adjustment" (irs-5713-inst-2025::sec::line-6a::b01): the join (QUESTIONS.md, "Links to join"). */
  it("without the reduction, Form 1116 line 32 is the credit before line 12 takes the attributable taxes", () => {
    const result = evaluateScenario({
      filing: { id: "schedule-c-5713-test", taxYear: marillin.taxYear },
      facts: marillin.facts,
      decisions: marillin.decisions,
      authEmail: null,
    });
    const values: Record<string, unknown> = {};
    for (const form of result.forms.values()) {
      for (const each of form.fields) if (each.result.ok) values[each.fieldId] = each.result.value;
    }
    const line32 = (info: typeof result.filingInfo) => {
      const set = form1116Set(values, info);
      return set === undefined || isGap(set) || isGap(set.partIV) ? undefined : set.partIV?.line32;
    };
    expect(line32(result.filingInfo)).toBe(1600);
    expect(line32(withoutBoycottReduction(result.filingInfo))).toBe(4200);
  });
});

describe("Schedule C (Form 5713) with the election and no Form 1116 (laras)", () => {
  const withEffect = (value: InternationalBoycottTaxEffectValue) =>
    evaluate(laras, [...laras.facts, taxEffectFact(laras, value)]);

  it("the factor method lowers the election's credit by the factor", () => {
    const run = withEffect({
      method: "boycott_factor",
      boycottFactor: 0.2125,
      cfcTotalIncomeShare: 20000,
      cfcIncludedIncomeShare: 0,
    });
    expect(run.files(FORM)).toBe(true);
    expect(run.pending).toEqual([]);
    expect(run.value(`${FORM}.0.line.2a1_foreign_tax_credit_before_adjustment`)).toBe(42);
    expect(run.value(`${FORM}.0.line.2a3_foreign_tax_credit_reduction`)).toBe(9);
    expect(run.value(SCHEDULE_3_LINE_1)).toBe(33);
    expect(run.value("form-5713.0.line.6a_foreign_tax_credit")).toBe(42);
  });

  it("the attributable method takes the taxes off before the election's credit", () => {
    const run = withEffect({
      method: "specifically_attributable",
      attributableForeignTaxes: { passive: 12 },
      attributableSubpartFIncome: 3000,
      attributableIcDiscIncome: 400,
    });
    expect(run.pending).toEqual([]);
    expect(run.value(`${FORM}.0.line.2b_specifically_attributable_amount`)).toBe(12);
    expect(run.value(SCHEDULE_3_LINE_1)).toBe(30);
  });
});

describe("no tax-effect fact, nothing changes", () => {
  it("laras keeps its named gap and files no Schedule C", () => {
    const run = evaluate(laras, laras.facts);
    expect(run.files(FORM)).toBe(false);
    expect(run.pending).toEqual([]);
    expect(run.reason(SCHEDULE_3_LINE_1)).toContain("boycott agreement");
  });

  it("line 5 stays blank: an individual is not a foreign sales corporation", () => {
    const run = evaluate(falion, falion.facts);
    expect(run.value(`${FORM}.0.line.5a3_exempt_fsc_boycott_income`)).toBeUndefined();
    expect(run.reason(`${FORM}.0.line.5a3_exempt_fsc_boycott_income`)).toBeUndefined();
  });
});
