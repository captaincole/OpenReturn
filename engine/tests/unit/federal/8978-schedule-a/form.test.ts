/*
 * Schedule A (Form 8978) on a whole return: who files, the copies, the gaps,
 * and that the schedule's totals are Form 8978's lines 1b, 3b and 9b. The
 * synthetic maighdin is the base; vandene and harine (Form 8978 scenarios
 * from before the schedule had rules) check the other source and the copies.
 */

import { beforeAll, describe, expect, it } from "vitest";
import { loadFromFixtures, type Catalog } from "../../../../src/catalog.js";
import { evaluateForm } from "../../../../src/engine.js";
import {
  isForm8986FactKey,
  isPartnerAdjustmentYearFactKey,
  makeInconsistentTreatmentFactKey,
  makePartnerAdjustmentYearFactKey,
  type Form8986FactValue,
  type InconsistentTreatmentFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { resolveFilingInfo } from "../../../../src/filingInfo.js";
import { evaluateScenario } from "../../../../src/index.js";
import { getFormSpec } from "../../../../src/registry.js";
import { makeDecisionsView, makeFactsView } from "../../../../src/types.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { catalogPath } from "../../../helpers/formPaths.js";
import { harineScenario } from "../../../scenarios/synthetic/harine/index.js";
import { maighdinScenario } from "../../../scenarios/synthetic/maighdin/index.js";
import { vandeneScenario } from "../../../scenarios/synthetic/vandene/index.js";
import type { Scenario } from "../../../types.js";

const SCHEDULE = "form-8978-schedule-a";
const spec = getFormSpec(SCHEDULE);
let catalog: Catalog;

beforeAll(async () => {
  spec.register?.();
  catalog = await loadFromFixtures([catalogPath(spec)]);
});

function evaluate(scenario: Scenario, facts: TaxFactRow[], decisions?: AIDecisionRow[]) {
  const result = evaluateScenario({
    filing: { id: "schedule-a-test", taxYear: scenario.taxYear },
    facts,
    decisions: decisions ?? scenario.decisions,
    authEmail: null,
  });
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const missing = result.forms.get(SCHEDULE)?.missingInputs ?? [];
  return { result, files, field, missing };
}

/* Every copy of the schedule, as the renderer evaluates it: field id to value. */
function copies(scenario: Scenario): Array<Map<string, unknown>> {
  const filingInfo = resolveFilingInfo({
    facts: scenario.facts.map(({ key, value, category }) => ({ key, value, category })),
    decisions: scenario.decisions.map(({ decisionKey, decision }) => ({ decisionKey, decision })),
  });
  const ctx = {
    taxYear: scenario.taxYear,
    facts: makeFactsView(scenario.facts),
    decisions: makeDecisionsView(scenario.decisions),
    filingInfo,
  };
  const count = spec.copies?.count(filingInfo) ?? 1;
  return Array.from({ length: count }, (_, index) => {
    const form = evaluateForm(
      SCHEDULE,
      { ...ctx, filingInfo: spec.copies?.select(filingInfo, index) },
      catalog,
    );
    return new Map(
      form.fields.map((each) => [
        each.fieldId,
        each.result.ok ? each.result.value : isGap(each.result) ? "gap" : undefined,
      ]),
    );
  });
}

const without8986 = (scenario: Scenario) =>
  scenario.facts.filter((fact) => !isForm8986FactKey(fact.key));

const without8978Facts = (scenario: Scenario) =>
  without8986(scenario).filter((fact) => !isPartnerAdjustmentYearFactKey(fact.key));

const decide = (scenario: Scenario, value: boolean): AIDecisionRow[] => [
  ...scenario.decisions,
  decisionRow({
    userId: scenario.userId,
    taxYear: scenario.taxYear,
    key: "decisions.scope.must_file_8978_schedule_a",
    decision: value,
    rationale: "test",
  }),
];

const isGap = (result: unknown) =>
  (result as { unsupported?: boolean } | undefined)?.unsupported === true;

const id = (field: string) => `${SCHEDULE}.0.${field}`;

describe("Schedule A (Form 8978) who files", () => {
  it("files with Form 8978 and asks for nothing more", () => {
    const run = evaluate(maighdinScenario, maighdinScenario.facts);
    expect(run.files(SCHEDULE)).toBe(true);
    expect(run.missing).toEqual([]);
  });

  it("does not file with no Form 8986, and nothing on the return changes", () => {
    const facts = without8978Facts(maighdinScenario);
    const run = evaluate(maighdinScenario, facts);
    expect(run.files(SCHEDULE)).toBe(false);
    expect(run.files("form-8978")).toBe(false);
    const line16 = run.field("form-1040", "line.16");
    expect(line16?.ok && line16.value).toBe(35_867);
  });

  it("an explicit false turns the schedule off; Form 8978 still reads its rows", () => {
    const run = evaluate(maighdinScenario, maighdinScenario.facts, decide(maighdinScenario, false));
    expect(run.files(SCHEDULE)).toBe(false);
    const line1b = run.field("form-8978", "0.line.1b_adjustments_to_income_col_a");
    expect(line1b?.ok && line1b.value).toBe(21_100);
  });

  it("an explicit true with no Form 8986 is a gap on every line but the name and TIN", () => {
    const facts = without8986(maighdinScenario);
    const run = evaluate(maighdinScenario, facts, decide(maighdinScenario, true));
    expect(run.files(SCHEDULE)).toBe(true);
    expect(isGap(run.field(SCHEDULE, "0.line.1a_income_col_a"))).toBe(true);
    expect(isGap(run.field(SCHEDULE, "0.line.2_total_income_adjustments_col_a"))).toBe(true);
    expect(run.field(SCHEDULE, "0.header.partner_name")?.ok).toBe(true);
  });

  it("a Form 8978 gap is a gap on the schedule", () => {
    const facts = maighdinScenario.facts.map((fact) =>
      isForm8986FactKey(fact.key)
        ? { ...fact, value: { ...(fact.value as object), returnType: "1041" } }
        : fact,
    );
    const run = evaluate(maighdinScenario, facts);
    expect(isGap(run.field(SCHEDULE, "0.line.6_total_credit_adjustments_col_a"))).toBe(true);
  });

  it("an unparseable Form 8986 dateFurnished is a gap on Schedule A (8978-schedule-a-F1)", () => {
    const facts = maighdinScenario.facts.map((fact) =>
      fact.key === "form_8986.ridgecrest-mining-2021"
        ? { ...fact, value: { ...(fact.value as object), dateFurnished: "05/14/2024" } }
        : fact,
    );
    const run = evaluate(maighdinScenario, facts);
    expect(isGap(run.field(SCHEDULE, "0.line.2_total_income_adjustments_col_a"))).toBe(true);
  });

  it("an AAR Form 8986 with non-zero approvedModifications is a gap on Schedule A (8978-schedule-a-F3)", () => {
    const facts = harineScenario.facts.map((fact) => {
      if (!isForm8986FactKey(fact.key)) return fact;
      const value = fact.value as Form8986FactValue;
      return {
        ...fact,
        value: {
          ...value,
          adjustments: [{ ...value.adjustments[0]!, approvedModifications: 4_000 }],
        },
      };
    });
    const run = evaluate(harineScenario, facts);
    expect(isGap(run.field(SCHEDULE, "0.line.2_total_income_adjustments_col_a"))).toBe(true);
  });

  it("a matching Form 8082 notice on an AAR Form 8986 is a gap on Schedule A (8978-schedule-a-F4)", () => {
    const noticeValue: InconsistentTreatmentFactValue = {
      entityType: "bba_partnership",
      k1Status: "received",
      entityEin: "00-0008981",
      entityNameAndAddress: "Fernhollow Orchards LLC\nWenatchee, WA 98801",
      irsCenter: "Ogden, UT",
      entityTaxYearBegin: "2022-01-01",
      entityTaxYearEnd: "2022-12-31",
      items: [
        {
          description: "Schedule K-1, line 1, Ordinary business income",
          amountWrong: true,
          amountShown: -40_000,
          amountReported: -25_000,
          explanation: "Contested under IRC 6222(c).",
        },
      ],
    };
    const noticeFact: TaxFactRow = {
      id: "f-inconsistent-fernhollow",
      userId: harineScenario.userId,
      taxYear: harineScenario.taxYear,
      category: "k1",
      key: makeInconsistentTreatmentFactKey("fernhollow-2022"),
      value: noticeValue,
      sourceNote: "Form 8082 contesting AAR Form 8986.",
      createdAt: "2026-12-01T00:00:00Z",
    };
    const run = evaluate(harineScenario, [...harineScenario.facts, noticeFact]);
    expect(isGap(run.field(SCHEDULE, "0.line.2_total_income_adjustments_col_a"))).toBe(true);
  });

  it("a missing year fact: the schedule asks for it, and that column's totals are blank", () => {
    const key = makePartnerAdjustmentYearFactKey(2023);
    const run = evaluate(
      maighdinScenario,
      maighdinScenario.facts.filter((fact) => fact.key !== key),
    );
    expect(run.missing).toEqual([key]);
    expect(run.field(SCHEDULE, "0.line.2_total_income_adjustments_col_c")?.ok).toBe(false);
    const line2a = run.field(SCHEDULE, "0.line.2_total_income_adjustments_col_a");
    expect(line2a?.ok && line2a.value).toBe(21_100);
  });
});

describe("Schedule A copies", () => {
  it("maighdin: twelve income lines make a second schedule with the same columns and box", () => {
    const [first, second, third] = copies(maighdinScenario);
    expect(third).toBeUndefined();
    expect(second?.get(id("header.source_bba_audit"))).toBe(true);
    expect(second?.get(id("header.tax_year_ended_year_col_d"))).toBe("24");
    expect(second?.get(id("line.1a_income_adjustment"))).toBe(
      "Schedule K-1, line 11, Other income (loss)",
    );
    expect(second?.get(id("line.1b_income_col_b"))).toBe(-3_000);
    expect(second?.get(id("line.1b_income_col_c"))).toBe(-2_000);
    expect(second?.get(id("line.1f_income_adjustment"))).toBeUndefined();
    expect(second?.get(id("line.3a_deduction_adjustment"))).toBeUndefined();
    expect(second?.get(id("line.4_total_deduction_adjustments_col_a"))).toBe(0);
    expect(first?.get(id("line.1a_income_col_a"))).toBe(22_000);
  });

  it("maighdin: Form 8978 lines 1b, 3b and 9b are the totals of lines 2, 4 and 6 over both schedules", () => {
    const pages = copies(maighdinScenario);
    const run = evaluate(maighdinScenario, maighdinScenario.facts);
    const pairs = [
      ["2_total_income_adjustments", "1b_adjustments_to_income"],
      ["4_total_deduction_adjustments", "3b_adjustments_to_deductions"],
      ["6_total_credit_adjustments", "9b_adjustments_to_credits"],
    ];
    for (const [schedule, form] of pairs) {
      for (const column of ["a", "b", "c", "d"]) {
        const total = pages.reduce(
          (acc, page) => acc + Number(page.get(id(`line.${schedule}_col_${column}`))),
          0,
        );
        const line = run.field("form-8978", `0.line.${form}_col_${column}`);
        expect(line?.ok ? line.value : undefined).toBe(total);
      }
    }
  });

  it("harine: an AAR schedule with the AAR box and two columns", () => {
    const [only] = copies(harineScenario);
    expect(only?.get(id("header.source_aar_filing"))).toBe(true);
    expect(only?.get(id("header.source_bba_audit"))).toBeUndefined();
    expect(only?.get(id("line.1a_income_col_a"))).toBe(-40_000);
    expect(only?.get(id("line.4_total_deduction_adjustments_col_b"))).toBe(-1_800);
  });

  it("vandene: one audit schedule; Form 8978's values do not change", () => {
    const pages = copies(vandeneScenario);
    expect(pages).toHaveLength(1);
    expect(pages[0]?.get(id("line.2_total_income_adjustments_col_a"))).toBe(15_000);
    expect(pages[0]?.get(id("line.2_total_income_adjustments_col_b"))).toBe(-3_000);
  });
});
