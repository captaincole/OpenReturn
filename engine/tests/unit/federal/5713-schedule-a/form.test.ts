/*
 * Schedule A (Form 5713) on a whole return: who files, the answers it asks
 * for, one copy per boycott, the gaps, the exported factor, and the credit
 * with and without its facts. The synthetic sylvase scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  INTERNATIONAL_BOYCOTT_FACTOR_KEY,
  INTERNATIONAL_BOYCOTT_METHOD_KEY,
  INTERNATIONAL_BOYCOTT_REPORT_KEY,
  makeExtraterritorialIncomeFactKey,
  type InternationalBoycottFactorValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { internationalBoycottFactors } from "../../../../src/federal/5713-schedule-a/factor.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { getFormSpec } from "../../../../src/registry.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { sylvaseFactor, sylvaseReport } from "../../../scenarios/synthetic/sylvase/facts.js";
import { sylvaseScenario as base } from "../../../scenarios/synthetic/sylvase/index.js";

const FORM = "form-5713-schedule-a";
const BOYCOTT_KEYS = [INTERNATIONAL_BOYCOTT_METHOD_KEY, INTERNATIONAL_BOYCOTT_FACTOR_KEY];

const template = base.facts.find((fact) => fact.key === INTERNATIONAL_BOYCOTT_REPORT_KEY)!;
const row = (key: string, value: unknown): TaxFactRow => ({
  ...template,
  id: `f-${key}`,
  key,
  value,
});

/* The base facts with each named key replaced, or dropped when its value is undefined. */
function factsWith(changes: Record<string, unknown>, extra: TaxFactRow[] = []): TaxFactRow[] {
  const kept = base.facts
    .filter((fact) => !(fact.key in changes) || changes[fact.key] !== undefined)
    .map((fact) => (fact.key in changes ? { ...fact, value: changes[fact.key] } : fact));
  return [...kept, ...extra];
}

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

function evaluate(facts: TaxFactRow[] = base.facts, decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-5713-schedule-a-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const form = result.forms.get(FORM);
  const files = form?.mustFile.ok ? form.mustFile.value : undefined;
  const field = (id: string) =>
    form?.fields.find((each) => each.fieldId === `${FORM}.${id}`)?.result;
  const value = (id: string) => {
    const found = field(id);
    return found?.ok ? found.value : undefined;
  };
  const reason = (id: string) => {
    const found = field(id);
    return found && !found.ok && "unsupported" in found ? found.reason : undefined;
  };
  const pending = pendingInputs(result).pendingFacts;
  return { result, form, files, value, reason, pending };
}

const withFactor = (value: Partial<InternationalBoycottFactorValue>) =>
  factsWith({ [INTERNATIONAL_BOYCOTT_FACTOR_KEY]: { ...sylvaseFactor, ...value } });

describe("who files Schedule A (irs-5713-scha-form-2025::sec::who-must-file::b01)", () => {
  it("files with a boycott agreement and the factor method, and asks nothing more", () => {
    const run = evaluate();
    expect(run.files).toBe(true);
    expect(run.form?.missingInputs).toEqual([]);
    expect(run.pending).toEqual([]);
  });

  it("waits for the method while it is not stated", () => {
    const run = evaluate(factsWith({ [INTERNATIONAL_BOYCOTT_METHOD_KEY]: undefined }));
    expect(run.files).toBeUndefined();
    expect(run.pending).toContain(INTERNATIONAL_BOYCOTT_METHOD_KEY);
  });

  it("does not file with the Schedule B method", () => {
    const run = evaluate(factsWith({ [INTERNATIONAL_BOYCOTT_METHOD_KEY]: "specific_attribution" }));
    expect(run.files).toBe(false);
    expect(run.pending).not.toContain(INTERNATIONAL_BOYCOTT_METHOD_KEY);
  });

  it("files with the Schedule B method when a Form 8873 claims a positive exclusion (decision 5713-schedule-a-1)", () => {
    const eti = row(makeExtraterritorialIncomeFactKey("pumps"), {
      activity: { kind: "business", businessKey: "business.pumps" },
      transactionsAfterSept302000: true,
      transactionsBefore2005: true,
      businessActivityCode: "333914",
      reportingBasis: "aggregate_on_form",
      receipts: { sale: 100000 },
    });
    const facts = factsWith({ [INTERNATIONAL_BOYCOTT_METHOD_KEY]: "specific_attribution" }, [
      { ...eti, category: "foreign" },
    ]);
    expect(evaluate(facts).files).toBe(true);
  });

  it("5713-schedule-a-F2: does not force Schedule A alongside Schedule B when Form 8873 has $0 exclusion, is gapped, or is declined", () => {
    const zeroEti = row(makeExtraterritorialIncomeFactKey("pumps"), {
      activity: { kind: "business", businessKey: "business.pumps" },
      transactionsAfterSept302000: true,
      transactionsBefore2005: true,
      businessActivityCode: "333914",
      reportingBasis: "aggregate_on_form",
      receipts: {},
    });
    expect(
      evaluate(
        factsWith({ [INTERNATIONAL_BOYCOTT_METHOD_KEY]: "specific_attribution" }, [
          { ...zeroEti, category: "foreign" },
        ]),
      ).files,
    ).toBe(false);

    const gappedEti = row(makeExtraterritorialIncomeFactKey("pumps"), {
      activity: { kind: "business", businessKey: "business.pumps" },
      transactionsAfterSept302000: true,
      transactionsBefore2005: true,
      businessActivityCode: "333914",
      reportingBasis: "aggregate_on_form",
      receipts: { sale: 100000 },
      alternativeLine: 33,
    });
    expect(
      evaluate(
        factsWith({ [INTERNATIONAL_BOYCOTT_METHOD_KEY]: "specific_attribution" }, [
          { ...gappedEti, category: "foreign" },
        ]),
      ).files,
    ).toBe(false);

    const positiveEti = row(makeExtraterritorialIncomeFactKey("pumps"), {
      activity: { kind: "business", businessKey: "business.pumps" },
      transactionsAfterSept302000: true,
      transactionsBefore2005: true,
      businessActivityCode: "333914",
      reportingBasis: "aggregate_on_form",
      receipts: { sale: 100000 },
    });
    expect(
      evaluate(
        factsWith({ [INTERNATIONAL_BOYCOTT_METHOD_KEY]: "specific_attribution" }, [
          { ...positiveEti, category: "foreign" },
        ]),
        [...base.decisions, decision("decisions.scope.must_file_8873", false)],
      ).files,
    ).toBe(false);

    const waitingEti = row(makeExtraterritorialIncomeFactKey("pumps"), {
      activity: { kind: "business", businessKey: "business.pumps" },
      transactionsAfterSept302000: true,
      transactionsBefore2005: true,
      businessActivityCode: "333914",
      reportingBasis: "aggregate_on_form",
      receipts: { sale: 6000000 },
    });
    expect(
      evaluate(
        factsWith({ [INTERNATIONAL_BOYCOTT_METHOD_KEY]: "specific_attribution" }, [
          { ...waitingEti, category: "foreign" },
        ]),
      ).files,
    ).toBe(true);
  });

  it("does not file with the Schedule B method when Form 8873 is for pre-October 1, 2000 transactions", () => {
    const eti = row(makeExtraterritorialIncomeFactKey("pumps"), {
      activity: { kind: "business", businessKey: "business.pumps" },
      transactionsAfterSept302000: false,
      transactionsBefore2005: true,
      businessActivityCode: "333914",
      reportingBasis: "aggregate_on_form",
      receipts: {},
    });
    const facts = factsWith({ [INTERNATIONAL_BOYCOTT_METHOD_KEY]: "specific_attribution" }, [
      { ...eti, category: "foreign" },
    ]);
    expect(evaluate(facts).files).toBe(false);
  });

  it("does not file, nor ask the method, with requests and no agreement", () => {
    const report = {
      ...sylvaseReport,
      requests: sylvaseReport.requests.map((request) => ({ ...request, agreements: 0 })),
    };
    const run = evaluate(
      factsWith({
        [INTERNATIONAL_BOYCOTT_REPORT_KEY]: report,
        [INTERNATIONAL_BOYCOTT_METHOD_KEY]: undefined,
      }),
    );
    expect(run.files).toBe(false);
    expect(run.pending).not.toContain(INTERNATIONAL_BOYCOTT_METHOD_KEY);
  });

  it("follows the explicit decision either way", () => {
    const off = [...base.decisions, decision("decisions.scope.must_file_5713_schedule_a", false)];
    expect(evaluate(base.facts, off).files).toBe(false);
    const on = [...base.decisions, decision("decisions.scope.must_file_5713_schedule_a", true)];
    const facts = factsWith({ [INTERNATIONAL_BOYCOTT_METHOD_KEY]: "specific_attribution" });
    expect(evaluate(facts, on).files).toBe(true);
  });
});

describe("the answers Schedule A asks for", () => {
  it("asks for the factor fact while it is missing, and leaves the lines blank", () => {
    const run = evaluate(factsWith({ [INTERNATIONAL_BOYCOTT_FACTOR_KEY]: undefined }));
    expect(run.files).toBe(true);
    expect(run.form?.missingInputs).toEqual([INTERNATIONAL_BOYCOTT_FACTOR_KEY]);
    expect(run.value("0.line.1_numerator_boycott_factor")).toBeUndefined();
    expect(run.reason("0.line.1_numerator_boycott_factor")).toBeUndefined();
    expect(run.value("0.header.name")).toBe("Sylvase Ardenhall");
  });

  it("asks again while an operation of the boycott of Israel has no amounts", () => {
    const [israel, other] = sylvaseFactor.schedules;
    const run = evaluate(
      withFactor({
        schedules: [{ ...israel!, operations: israel!.operations.slice(1) }, other!],
      }),
    );
    expect(run.form?.missingInputs).toEqual([INTERNATIONAL_BOYCOTT_FACTOR_KEY]);
    expect(run.value("0.line.a_col_1")).toBeUndefined();
  });

  it("makes every line a gap for a malformed fact, and asks for it again", () => {
    const run = evaluate(factsWith({ [INTERNATIONAL_BOYCOTT_FACTOR_KEY]: { schedules: [] } }));
    expect(run.form?.missingInputs).toEqual([INTERNATIONAL_BOYCOTT_FACTOR_KEY]);
    expect(run.reason("0.line.3_international_boycott_factor")).toContain("malformed");
  });

  it("makes every line a gap when the fact names an operation the report does not list", () => {
    const [israel, other] = sylvaseFactor.schedules;
    const stray = { operationId: "nowhere", purchases: 1, sales: 1, payroll: 1 };
    const run = evaluate(withFactor({ schedules: [israel!, { ...other!, operations: [stray] }] }));
    expect(run.reason("0.line.a_col_2")).toContain("nowhere");
  });
});

describe("the lines of each copy (sylvase)", () => {
  it("copy 1, the boycott of Israel: fifteen rows, the rebutted operation left out", () => {
    const run = evaluate();
    expect(run.value("0.header.country_israel")).toBe(true);
    expect(run.value("0.header.country_other")).toBe(false);
    expect(run.value("0.header.country_other_name")).toBeUndefined();
    expect(run.value("0.line.a_col_1")).toBe("Saudi Arabia");
    expect(run.value("0.line.o_col_1")).toBe("Bahrain");
    expect(run.value("0.line.total_col_2")).toBe(49956);
    expect(run.value("0.line.total_col_3")).toBe(562756);
    expect(run.value("0.line.total_col_4")).toBe(75961);
    expect(run.value("0.line.1_numerator_boycott_factor")).toBe(688673);
    expect(run.value("0.line.2d_total_lines_2a_2b_2c")).toBe(2944180);
    expect(run.value("0.line.3_international_boycott_factor")).toBe("0.2339");
  });

  it("copy 2, the boycott of Armenia: one row and its own factor", () => {
    const { result } = evaluate();
    const spec = getFormSpec(FORM);
    expect(spec.copies?.count(result.filingInfo)).toBe(2);
    const second = result.filingInfo.form5713ScheduleACopies?.[1];
    expect(second).toMatchObject({ boycottedCountry: "Armenia", israel: false });
    expect(second?.rows).toEqual([
      {
        operationId: "own-az-sales",
        country: "Azerbaijan",
        purchases: 6300,
        sales: 28940,
        payroll: 3750,
      },
    ]);
    expect(second?.lines.line1).toBe(38990);
    expect(second?.lines.line3).toBe(0.0132);
  });

  it("exports each schedule's factor for Schedule C (Form 5713)", () => {
    const { result } = evaluate();
    expect(internationalBoycottFactors(result.filingInfo)).toEqual([
      { boycottedCountry: "Israel", factor: 0.2339 },
      { boycottedCountry: "Armenia", factor: 0.0132 },
    ]);
  });

  it("makes row o a gap with more operations than rows, and keeps every operation in the totals", () => {
    const [israel] = sylvaseFactor.schedules;
    const extraOperation = {
      id: "own-sa-extra",
      table: "listed_israel" as const,
      country: "Saudi Arabia",
      person: "taxpayer" as const,
      activityCode: "423800",
      activityDescription: "Industrial machinery wholesale",
    };
    const facts = factsWith({
      [INTERNATIONAL_BOYCOTT_REPORT_KEY]: {
        ...sylvaseReport,
        operations: [...sylvaseReport.operations, extraOperation],
      },
      [INTERNATIONAL_BOYCOTT_FACTOR_KEY]: {
        ...sylvaseFactor,
        schedules: [
          {
            ...israel!,
            operations: [
              ...israel!.operations,
              { operationId: "own-sa-extra", purchases: 100, sales: 0, payroll: 0 },
            ],
          },
        ],
      },
    });
    const run = evaluate(facts);
    expect(run.reason("0.line.o_col_2")).toContain("16 operations");
    expect(run.value("0.line.n_col_1")).toBe("Oman");
    expect(run.value("0.line.total_col_2")).toBe(50056);
  });

  it("makes line 3 a gap when a boycott column is more than its line 2 total", () => {
    const run = evaluate(withFactor({ foreignPayroll: 70000 }));
    expect(run.value("0.line.2c_total_payroll_non_us")).toBe(70000);
    expect(run.reason("0.line.3_international_boycott_factor")).toContain("line 2c");
  });
});

describe("a return without Schedule A's facts", () => {
  /* Schedule C (Form 5713) applies the factor to the credit (federal/5713-schedule-c/family.ts). */
  it("leaves the credit a named gap without the method and factor facts, and reduces it with them", () => {
    const line1 = (run: ReturnType<typeof evaluate>) =>
      run.result.forms
        .get("schedule-3")!
        .fields.find((each) => each.fieldId === "schedule-3.0.line.1")!.result;
    const without = line1(evaluate(base.facts.filter((fact) => !BOYCOTT_KEYS.includes(fact.key))));
    expect(without.ok).toBe(false);
    expect(without.ok ? undefined : without.reason).toContain(INTERNATIONAL_BOYCOTT_METHOD_KEY);
    const withFacts = line1(evaluate());
    expect(withFacts.ok ? withFacts.value : undefined).toBe(141);
  });

  it("does not file, nor ask anything, with no boycott report", () => {
    const facts = base.facts.filter(
      (fact) => ![INTERNATIONAL_BOYCOTT_REPORT_KEY, ...BOYCOTT_KEYS].includes(fact.key),
    );
    const run = evaluate(facts);
    expect(run.files).toBe(false);
    expect(internationalBoycottFactors(run.result.filingInfo)).toBeUndefined();
  });
});
