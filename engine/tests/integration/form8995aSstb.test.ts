import { describe, expect, it } from "vitest";
import { evaluateScenario } from "../../src";
import { makeBusinessFactKey, makeDividendFactKey, makeW2FactKey } from "../../src/facts/index.js";
import type { TaxFactRow } from "../../src/facts/rows";
import { tcbUs006Scenario as base } from "../scenarios/tcb-us-006/index.js";

/*
 * The tcb-us-006 MFS filer (taxable income before QBI 234,185 with $80,000 of
 * wages) with the rideshare business as an SSTB. The threshold is $197,300 and
 * the phase-in range ends at $247,300.
 */
const W2_KEY = makeW2FactKey("abc-co");
const BUSINESS_KEY = makeBusinessFactKey("rideshare");
const DIVIDEND_KEY = makeDividendFactKey("azure");

function evaluate(opts: { wages: number; specifiedService?: boolean; reitDividends?: number }) {
  const facts = base.facts.map((fact): TaxFactRow => {
    const value = fact.value as Record<string, unknown>;
    if (fact.key === W2_KEY) return { ...fact, value: { ...value, box1: opts.wages } };
    if (fact.key === BUSINESS_KEY) {
      return { ...fact, value: { ...value, specifiedService: opts.specifiedService } };
    }
    if (fact.key === DIVIDEND_KEY) {
      return { ...fact, value: { ...value, box5: opts.reitDividends } };
    }
    return fact;
  });
  const scenario = evaluateScenario({
    filing: { id: "form-8995-a-sstb-test", taxYear: base.taxYear },
    facts,
    decisions: base.decisions,
    authEmail: null,
  });
  const value = (formId: string, fieldId: string) => {
    const field = scenario.forms.get(formId)?.fields.find((each) => each.fieldId === fieldId);
    return field?.result.ok ? field.result.value : undefined;
  };
  const scheduleA = scenario.forms.get("form-8995-a-schedule-a");
  return {
    f8995a: (line: string) => value("form-8995-a", `form-8995-a.${line}`),
    scheduleA: (line: string) => value("form-8995-a-schedule-a", `form-8995-a-schedule-a.${line}`),
    scheduleAFiles: scheduleA?.mustFile.ok === true && scheduleA.mustFile.value,
    line13a: value("form-1040", "form-1040.line.13a"),
    line14: value("form-1040", "form-1040.line.14"),
  };
}

describe("Form 8995-A with a specified service trade or business", () => {
  it("leaves an SSTB above the phase-in range off Part I; the REIT part still computes", () => {
    const result = evaluate({ wages: 100000, specifiedService: true, reitDividends: 1000 });
    expect(result.f8995a("1.line.33")).toBe(254185);
    expect(result.f8995a("0.part1.business_a_name")).toBeUndefined();
    expect(result.f8995a("0.line.2_a")).toBeUndefined();
    expect(result.f8995a("1.line.27")).toBe(0);
    expect(result.f8995a("1.line.31")).toBe(200);
    expect(result.f8995a("1.line.32")).toBe(200);
    expect(result.f8995a("1.line.39")).toBe(200);
    expect(result.line13a).toBe(200);
  });

  it("waits above the phase-in range while the specified-service answer is missing", () => {
    const result = evaluate({ wages: 100000, reitDividends: 1000 });
    expect(result.f8995a("0.part1.business_a_name")).toBeUndefined();
    expect(result.f8995a("1.line.27")).toBeUndefined();
    expect(result.f8995a("1.line.39")).toBeUndefined();
  });

  /*
   * Schedule A (Form 8995-A): 234,185 - 197,300 = 36,885; 36,885 / 50,000 = 0.7377;
   * applicable percentage 26.23%. QBI 92,935 x 26.23% = 24,377 (line 11), and the
   * business pays no W-2 wages, so line 12 is 0 and Part III takes the column:
   * 4,875 less 73.77% of it (3,596) = 1,279.
   */
  it("takes line 2 from Schedule A for an SSTB in the phase-in range", () => {
    const result = evaluate({ wages: 80000, specifiedService: true });
    expect(result.f8995a("1.line.33")).toBe(234185);
    expect(result.f8995a("0.part1.business_a_name")).toBe("Rideshare");
    expect(result.f8995a("0.part1.business_a_specified_service")).toBe(true);
    expect(result.scheduleA("0.line.2_qualified_business_income_col_a")).toBe(92935);
    expect(result.scheduleA("0.line.10_applicable_percentage")).toBe("26.23");
    expect(result.scheduleA("0.line.11_applicable_pct_qbi_col_a")).toBe(24377);
    expect(result.f8995a("0.line.2_a")).toBe(24377);
    expect(result.f8995a("0.line.4_a")).toBe(0);
    expect(result.f8995a("1.line.25_a")).toBe(3596);
    expect(result.f8995a("0.line.13_a")).toBe(1279);
    expect(result.line13a).toBe(result.f8995a("1.line.39"));
  });

  it("files no Schedule A for an SSTB at or below the threshold", () => {
    expect(evaluate({ wages: 30000, specifiedService: true }).scheduleAFiles).toBe(false);
    expect(evaluate({ wages: 80000, specifiedService: false }).scheduleAFiles).toBe(false);
    expect(evaluate({ wages: 80000, specifiedService: true }).scheduleAFiles).toBe(true);
  });

  it("leaves 1040 line 14 blank while the specified-service answer is missing", () => {
    const unanswered = evaluate({ wages: 80000 });
    expect(unanswered.f8995a("1.line.39")).toBeUndefined();
    expect(unanswered.line14).toBeUndefined();
  });

  it("figures an SSTB at or below the threshold like any business", () => {
    const result = evaluate({ wages: 30000, specifiedService: true });
    expect(result.f8995a("1.line.33")).toBe(184185);
    expect(result.f8995a("0.line.2_a")).toBe(92935);
    expect(result.f8995a("0.line.13_a")).toBe(18587);
    expect(result.f8995a("1.line.39")).toBe(18587);
    expect(result.line13a).toBe(18587);
    expect(result.line14).toBeTypeOf("number");
  });
});
