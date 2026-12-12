/*
 * The income and the deduction a boycott adds to the return, from Schedule C
 * (Form 5713): the CFC's boycott income on Schedule 1 line 8n
 * (5713-schedule-c-F3), the IC-DISC's on Form 1040 line 3b
 * (5713-schedule-c-F4), and the foreign taxes denied credit on Schedule A
 * line 6 (5713-schedule-c-F7). falion uses the factor (0.2125), marillin
 * specifically attributes; neither files Form 5471 (its tests are in
 * federal/5471/form.test.ts).
 */

import { describe, expect, it } from "vitest";
import {
  INTERNATIONAL_BOYCOTT_FACTOR_KEY,
  INTERNATIONAL_BOYCOTT_REPORT_KEY,
  INTERNATIONAL_BOYCOTT_TAX_EFFECT_KEY,
  ITEMIZED_OTHER_KEYS,
  type InternationalBoycottFactorValue,
  type InternationalBoycottReportValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { BOYCOTT_TAXES_DESCRIPTION } from "../../../../src/federal/schedule-a/boycottTaxes.js";
import { IC_DISC_BOYCOTT_PAYER } from "../../../../src/federal/schedule-b/resolveInfo.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { marillinScenario as marillin } from "../../../scenarios/synthetic/marillin/index.js";
import { sylvaseScenario as sylvase } from "../../../scenarios/synthetic/sylvase/index.js";
import type { Scenario } from "../../../types.js";
import { falionWithBoycottIncome, marillinWithBoycottIncome } from "./boycottIncomeFacts.js";

const FORM = "form-5713-schedule-c";

/* The facts with one fact's value merged with more (added when absent). */
function withValue(base: Scenario, key: string, more: Record<string, unknown>): TaxFactRow[] {
  const found = base.facts.find((fact) => fact.key === key);
  const others = base.facts.filter((fact) => fact.key !== key);
  const row: TaxFactRow = found ?? {
    ...base.facts.find((fact) => fact.key === INTERNATIONAL_BOYCOTT_REPORT_KEY)!,
    id: `f-${key}`,
    key,
  };
  return [...others, { ...row, value: { ...((found?.value as object) ?? {}), ...more } }];
}

const icDiscAnswer = (base: Scenario, reports: boolean) =>
  withValue(base, INTERNATIONAL_BOYCOTT_TAX_EFFECT_KEY, { icDiscReportsBoycottIncome: reports });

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
    filing: { id: "schedule-c-5713-income-test", taxYear: base.taxYear },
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

const LINE_3B = "form-1040.line.3b";
const LINE_8N = "schedule-1.0.line.8n";

describe("5713-schedule-c-F3: the CFC's boycott income on Schedule 1 line 8n, with no Form 5471", () => {
  it("the factor: (31,800 − 9,300) × 0.2125 = 4,781.25, so $4,781", () => {
    const run = evaluate(falionWithBoycottIncome, icDiscAnswer(falionWithBoycottIncome, true));
    expect(run.files("form-5471")).toBe(false);
    expect(run.value(`${FORM}.0.line.3a5_subpart_f_boycott_income`)).toBe(4781);
    expect(run.files("schedule-1")).toBe(true);
    expect(run.value(LINE_8N)).toBe(4781);
  });

  it("specific attribution: Schedule B column (5), $7,400", () => {
    const run = evaluate(marillinWithBoycottIncome, icDiscAnswer(marillinWithBoycottIncome, true));
    expect(run.value(`${FORM}.0.line.3b_specifically_attributable_amount`)).toBe(7400);
    expect(run.value(LINE_8N)).toBe(7400);
  });

  it("no boycott income: Schedule 1 does not file for it", () => {
    const facts = withValue(falionWithBoycottIncome, INTERNATIONAL_BOYCOTT_TAX_EFFECT_KEY, {
      cfcTotalIncomeShare: 10000,
      cfcIncludedIncomeShare: 10000,
      icDiscReportsBoycottIncome: true,
    });
    const run = evaluate(falionWithBoycottIncome, facts);
    expect(run.files("schedule-1")).toBe(false);
  });
});

describe("5713-schedule-c-F4: the IC-DISC's boycott income on Form 1040 line 3b", () => {
  it("the factor: 3,641 × 0.2125 = 773.71, so $774 more on line 3b when the IC-DISC does not report it", () => {
    const reports = evaluate(falionWithBoycottIncome, icDiscAnswer(falionWithBoycottIncome, true));
    const own = evaluate(falionWithBoycottIncome, icDiscAnswer(falionWithBoycottIncome, false));
    expect(own.value(`${FORM}.0.line.4a3_ic_disc_boycott_income`)).toBe(774);
    expect(own.pending).toEqual([]);
    expect(Number(own.value(LINE_3B) ?? 0) - Number(reports.value(LINE_3B) ?? 0)).toBe(774);
  });

  it("waits for the answer, and Schedule C (Form 5713) asks it", () => {
    const run = evaluate(falionWithBoycottIncome, falionWithBoycottIncome.facts);
    expect(run.pending).toContain(INTERNATIONAL_BOYCOTT_TAX_EFFECT_KEY);
    expect(run.value(LINE_3B)).toBeUndefined();
    expect(run.reason(LINE_3B)).toBeUndefined();
  });

  it("specific attribution: (5,000 − 397.60) × 0.25 = 1,150.60, so $1,151", () => {
    const reports = evaluate(
      marillinWithBoycottIncome,
      icDiscAnswer(marillinWithBoycottIncome, true),
    );
    const own = evaluate(marillinWithBoycottIncome, icDiscAnswer(marillinWithBoycottIncome, false));
    expect(own.value(`${FORM}.0.line.4b_specifically_attributable_amount`)).toBe(1151);
    expect(Number(own.value(LINE_3B) ?? 0) - Number(reports.value(LINE_3B) ?? 0)).toBe(1151);
  });

  it("over $1,500 Schedule B files and lists the IC-DISC by itself", () => {
    const report = marillinWithBoycottIncome.facts.find(
      (fact) => fact.key === INTERNATIONAL_BOYCOTT_REPORT_KEY,
    )!.value as InternationalBoycottReportValue;
    const facts = withValue(
      { ...marillinWithBoycottIncome, facts: icDiscAnswer(marillinWithBoycottIncome, false) },
      INTERNATIONAL_BOYCOTT_REPORT_KEY,
      { ...report },
    ).map((fact) =>
      fact.key === "international_boycott.attributed_amounts"
        ? {
            ...fact,
            value: {
              operations: (
                fact.value as { operations: Array<Record<string, unknown>> }
              ).operations.map((operation) =>
                operation.icDisc === undefined
                  ? operation
                  : {
                      ...operation,
                      icDisc: {
                        taxableIncome: 20000,
                        scheduleJLine7Portion: 0,
                        proRataShare: 0.25,
                      },
                    },
              ),
            },
          }
        : fact,
    );
    const run = evaluate(marillinWithBoycottIncome, facts);
    expect(run.value(`${FORM}.0.line.4b_specifically_attributable_amount`)).toBe(5000);
    expect(run.files("schedule-b")).toBe(true);
    const payers = [1, 2, 3, 4].map((row) => run.value(`schedule-b.0.line.5_payer_name_${row}`));
    expect(payers).toContain(IC_DISC_BOYCOTT_PAYER);
    expect(run.value(LINE_3B)).toBe(run.value("schedule-b.0.line.6_total_ordinary_dividends"));
  });

  it("no IC-DISC stock: line 3b is the dividends alone (sylvase)", () => {
    const run = evaluate(sylvase, sylvase.facts);
    expect(run.reason(LINE_3B)).toBeUndefined();
    expect(run.value(LINE_3B)).toBe(6240);
  });
});

describe("5713-schedule-c-F7: Schedule A line 6 takes the foreign taxes denied credit", () => {
  const itemized = (base: Scenario) => [
    ...base.decisions.filter((row) => row.decisionKey !== "decisions.itemize_vs_standard"),
    decision(base, "decisions.itemize_vs_standard", "itemized"),
  ];

  it("specific attribution: Schedule C line 2b, $2,600, with its type", () => {
    const run = evaluate(marillin, marillin.facts, itemized(marillin));
    expect(run.files("schedule-a")).toBe(true);
    expect(run.value(`${FORM}.0.line.2b_specifically_attributable_amount`)).toBe(2600);
    expect(run.value("schedule-a.0.line.6_other_taxes_amount")).toBe(2600);
    expect(run.value("schedule-a.0.line.6_other_taxes_description")).toBe(
      BOYCOTT_TAXES_DESCRIPTION,
    );
  });

  it("adds them to the stated other taxes: $400 + $2,600 = $3,000", () => {
    const stated = (key: string, value: unknown): TaxFactRow => ({
      ...marillin.facts[0]!,
      id: `f-${key}`,
      category: "state_local_tax",
      key,
      value,
    });
    const facts = [
      ...marillin.facts,
      stated(ITEMIZED_OTHER_KEYS.otherTaxes, 400),
      stated(ITEMIZED_OTHER_KEYS.otherTaxesDescription, "Generation-skipping tax"),
    ];
    const run = evaluate(marillin, facts, itemized(marillin));
    expect(run.value("schedule-a.0.line.6_other_taxes_amount")).toBe(3000);
    expect(run.value("schedule-a.0.line.6_other_taxes_description")).toBe(
      `Generation-skipping tax; ${BOYCOTT_TAXES_DESCRIPTION}`,
    );
  });

  it("the factor method stays a gap: the reduction reads the Form 1116 line 20 limit this deduction moves", () => {
    const run = evaluate(sylvase, sylvase.facts, itemized(sylvase));
    expect(run.reason("schedule-a.0.line.6_other_taxes_amount")).toContain("line 20");
    expect(run.value("schedule-a.0.line.17_total_itemized_deductions")).toBeUndefined();
  });

  it("a factor of 0 (every operation rebutted) denies no taxes", () => {
    const factor = sylvase.facts.find((fact) => fact.key === INTERNATIONAL_BOYCOTT_FACTOR_KEY)!
      .value as InternationalBoycottFactorValue;
    const allRebutted: InternationalBoycottFactorValue = {
      ...factor,
      schedules: factor.schedules.map((schedule) => ({
        ...schedule,
        operations: schedule.operations.map((op) => ({
          operationId: op.operationId,
          rebutted: true,
        })),
      })),
    };
    const facts = withValue(sylvase, INTERNATIONAL_BOYCOTT_FACTOR_KEY, allRebutted as never);
    const run = evaluate(sylvase, facts, itemized(sylvase));
    expect(run.reason("schedule-a.0.line.6_other_taxes_amount")).toBeUndefined();
    expect(run.value("schedule-a.0.line.6_other_taxes_amount")).toBeUndefined();
  });
});
