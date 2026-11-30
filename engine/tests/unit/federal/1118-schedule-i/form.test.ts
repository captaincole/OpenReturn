/*
 * Schedule I (Form 1118) on a whole return: who files, what it waits for,
 * one copy for each category, the gaps, every field has a rule, the results
 * Form 1118 takes, and it changes nothing else on the return. The synthetic
 * timolan scenario is the base.
 */

import { describe, expect, it } from "vitest";
import { evaluateForm } from "../../../../src/engine.js";
import {
  FORM_1118_FILER_KEY,
  makeForm1118CategoryFactKey,
  makeForm1118ScheduleIFactKey,
  makeForm1118ScheduleKFactKey,
  type Form1118ScheduleIValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { form1118ScheduleIBindings } from "../../../../src/federal/1118-schedule-i/bindings.js";
import catalogJson from "../../../../src/federal/1118-schedule-i/catalog.json";
import type { Form1118ScheduleIFilingInfo } from "../../../../src/federal/1118-schedule-i/filingInfo.js";
import { form1118ScheduleIResults } from "../../../../src/federal/1118-schedule-i/results.js";
import type { Form1118FilingInfo } from "../../../../src/federal/1118/filingInfo.js";
import { evaluateScenario } from "../../../../src/index.js";
import { catalog } from "../../../../src/registry.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";
import {
  BRANCH,
  FILER,
  GENERAL,
  GENERAL_SCHEDULE_I,
} from "../../../scenarios/synthetic/timolan/form1118.js";
import { timolanScenario as base } from "../../../scenarios/synthetic/timolan/index.js";

const FORM = "form-1118-schedule-i";
const MUST_FILE = "decisions.scope.must_file_1118_schedule_i";
const FORM_1118_MUST_FILE = "decisions.scope.must_file_1118";
const GENERAL_I = makeForm1118ScheduleIFactKey("general");
const BRANCH_I = makeForm1118ScheduleIFactKey("branch");
const GENERAL_CATEGORY = makeForm1118CategoryFactKey("general");
const BRANCH_CATEGORY = makeForm1118CategoryFactKey("branch");
const LINE_4 = "form-1118-schedule-i.1.part2.4_reduction";
const PART_III_3 = "form-1118-schedule-i.1.part3.3_smaller_of_lines_1_2";

const withoutScheduleI = base.facts.filter(
  (fact) => !fact.key.startsWith("corporate_ftc.schedule_i"),
);
const withoutForm1118 = base.facts.filter((fact) => !fact.key.startsWith("corporate_ftc."));
const replacing = (key: string, value: unknown) =>
  base.facts.map((fact) => (fact.key === key ? { ...fact, value } : fact));
const dropping = (key: string) => base.facts.filter((fact) => fact.key !== key);
const decided = (key: string, value: boolean): AIDecisionRow[] => [
  ...base.decisions.filter((row) => row.decisionKey !== key),
  { ...base.decisions[0], id: `d-${key}`, decisionKey: key, decision: value },
];

function evaluate(facts: TaxFactRow[] = base.facts, decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "schedule-i-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const form = result.forms.get(FORM);
  const info = result.filingInfo as Form1118ScheduleIFilingInfo;
  const files = form?.mustFile.ok === true && form.mustFile.value === true;
  const copyOf = (index: number) => {
    const filled = evaluateForm(
      FORM,
      { ...result.ctx, filingInfo: { ...result.filingInfo, form1118ScheduleICopyIndex: index } },
      catalog,
    );
    /* The value, undefined when blank, or the result itself when the field is unsupported. */
    return (fieldId: string) => {
      const found = filled.fields.find((each) => each.fieldId === fieldId)?.result;
      if (found?.ok) return found.value;
      return found !== undefined && "unsupported" in found && found.unsupported ? found : undefined;
    };
  };
  return { result, info, files, copyOf, missing: result.filingInfo.missingInputs?.[FORM] ?? [] };
}

/*
 * Every form outside the Form 1118 family: Form 1118 takes this schedule's
 * two results, and without them its general category has excess foreign
 * taxes, which files Schedule K.
 */
function otherForms(run: ReturnType<typeof evaluate>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [formId, form] of run.result.forms) {
    if (formId.startsWith("form-1118")) continue;
    out[`${formId}.mustFile`] = JSON.stringify(form.mustFile);
    for (const each of form.fields) out[each.fieldId] = JSON.stringify(each.result);
  }
  return out;
}

describe("who files", () => {
  it("files when Form 1118 files and a Schedule I is stated", () => {
    expect(evaluate().files).toBe(true);
  });

  it("does not file with no Schedule I fact, nor when Form 1118 does not file", () => {
    expect(evaluate(withoutScheduleI).files).toBe(false);
    expect(evaluate(base.facts, decided(FORM_1118_MUST_FILE, false)).files).toBe(false);
  });

  it("its own decision wins: false keeps it off, true files it and asks for the schedule", () => {
    expect(evaluate(base.facts, decided(MUST_FILE, false)).files).toBe(false);
    const asked = evaluate(withoutScheduleI, decided(MUST_FILE, true));
    expect(asked.files).toBe(true);
    expect(asked.missing).toEqual(["corporate_ftc.schedule_i"]);
  });
});

describe("what it waits for", () => {
  it("waits for nothing in the base scenario", () => {
    expect(evaluate().missing).toEqual([]);
  });

  it("waits for the Form 1118 filer's name and number", () => {
    const run = evaluate(dropping(FORM_1118_FILER_KEY));
    expect(run.missing).toEqual([FORM_1118_FILER_KEY]);
    expect(run.info.form1118ScheduleI).toBeUndefined();
  });

  it("waits for the category a Schedule I is attached to", () => {
    expect(evaluate(dropping(BRANCH_CATEGORY)).missing).toEqual([BRANCH_CATEGORY]);
  });

  it("waits for a Schedule I with a line that names no country", () => {
    const value: Form1118ScheduleIValue = { rows: [{ extractionIncome: 5 }] };
    expect(evaluate(replacing(GENERAL_I, value)).missing).toEqual([GENERAL_I]);
  });
});

describe("one copy for each category", () => {
  const run = evaluate();

  it("copy 1 is the general category: the reduction on Part II line 4", () => {
    expect(run.copyOf(0)("form-1118-schedule-i.0.header.a_separate_category_code")).toBe("GEN");
    expect(run.copyOf(0)(LINE_4)).toBe(1_065_000);
    expect(run.copyOf(0)(PART_III_3)).toBeUndefined();
  });

  it("copy 2 is the foreign branch category: no reduction, and 24,750 of the carryover", () => {
    const copy = run.copyOf(1);
    expect(copy("form-1118-schedule-i.0.header.a_separate_category_code")).toBe("FB");
    expect(copy("form-1118-schedule-i.0.header.name_of_corporation")).toBe(FILER.name);
    expect(copy("form-1118-schedule-i.0.part1.total_col_10")).toBe(975_000);
    expect(copy("form-1118-schedule-i.1.part2.2_line_1_times_highest_rate")).toBe(204_750);
    expect(copy(LINE_4)).toBe(0);
    expect(copy("form-1118-schedule-i.1.part3.1_excess_907a_limitation")).toBe(24_750);
    expect(copy("form-1118-schedule-i.1.part3.2_carryover_oil_gas_tax")).toBe(40_000);
    expect(copy(PART_III_3)).toBe(24_750);
  });

  it("the results Form 1118 takes, by category", () => {
    const inputs = makeResolverInputs({
      facts: base.facts,
      decisions: base.decisions.map((row) => ({ ...row })),
    });
    const results = form1118ScheduleIResults(inputs);
    expect(results.get(GENERAL_CATEGORY)).toEqual({
      foreignOilAndGasReduction: 1_065_000,
      carryoverUsed: undefined,
    });
    expect(results.get(BRANCH_CATEGORY)).toEqual({
      foreignOilAndGasReduction: 0,
      carryoverUsed: 24_750,
    });
  });

  it("no results when the schedule does not file", () => {
    const inputs = makeResolverInputs({ facts: base.facts, decisions: decided(MUST_FILE, false) });
    expect(form1118ScheduleIResults(inputs).size).toBe(0);
  });
});

describe("the header", () => {
  it("prints a fiscal year instead of the calendar year", () => {
    const fiscal = { ...FILER, fiscalYear: { beginning: "2025-07-01", ending: "2026-06-30" } };
    const copy = evaluate(replacing(FORM_1118_FILER_KEY, fiscal)).copyOf(0);
    expect(copy("form-1118-schedule-i.0.header.calendar_year")).toBeUndefined();
    expect(copy("form-1118-schedule-i.0.header.tax_year_begin_date")).toBe("07/01");
    expect(copy("form-1118-schedule-i.0.header.tax_year_begin_year")).toBe("25");
    expect(copy("form-1118-schedule-i.0.header.tax_year_end_date")).toBe("06/30");
    expect(copy("form-1118-schedule-i.0.header.tax_year_end_year")).toBe("26");
  });

  it("copies line b for a 901j category and line c for an RBT category", () => {
    const sanctioned = evaluate(
      replacing(GENERAL_CATEGORY, { ...GENERAL, code: "901j", country: "SY" }),
    );
    expect(sanctioned.copyOf(0)("form-1118-schedule-i.0.header.b_sanctioned_country_code")).toBe(
      "SY",
    );
    expect(
      sanctioned.copyOf(0)("form-1118-schedule-i.0.header.c_rbt_treaty_country_code"),
    ).toBeUndefined();
    const treaty = evaluate(
      replacing(BRANCH_CATEGORY, { ...BRANCH, code: "RBT FB", country: "CA" }),
    );
    expect(treaty.copyOf(1)("form-1118-schedule-i.0.header.c_rbt_treaty_country_code")).toBe("CA");
  });
});

describe("gaps", () => {
  it("a seventh Part I line: that copy is unsupported but its header prints", () => {
    const value = { ...GENERAL_SCHEDULE_I, rows: [...GENERAL_SCHEDULE_I.rows, { country: "QA" }] };
    const run = evaluate(replacing(GENERAL_I, value));
    expect(run.copyOf(0)(LINE_4)).toMatchObject({ ok: false, unsupported: true });
    expect(run.copyOf(0)("form-1118-schedule-i.0.header.a_separate_category_code")).toBe("GEN");
    expect(run.copyOf(1)(LINE_4)).toBe(0);
    expect(run.info.form1118ScheduleI?.[0].gap).toContain("more lines than the 6");
  });

  it("two lines of section 863(b) income: unsupported", () => {
    const rows = [...BRANCH_SCHEDULE_I_ROWS, { section863b: true }, { section863b: true }];
    const run = evaluate(replacing(BRANCH_I, { rows }));
    expect(run.info.form1118ScheduleI?.[1].gap).toContain("section 863(b)");
  });
});

const BRANCH_SCHEDULE_I_ROWS = [{ country: "CA", oilRelatedIncome: 100 }];

describe("every field has a rule", () => {
  it("the bindings cover each catalog field", () => {
    const bound = Object.keys(form1118ScheduleIBindings()).map((key) => `${FORM}.${key}`);
    expect(bound.sort()).toEqual(catalogJson.fields.map((field) => field.fieldId).sort());
  });
});

describe("Form 1118 reads the two results (irs-1118-inst-2025::sec::line-5::b01)", () => {
  /* One cell of a Form 1118 copy, by category. */
  const form1118Cell = (run: ReturnType<typeof evaluate>, categoryKey: string, cell: string) =>
    (run.result.filingInfo as Form1118FilingInfo).form1118?.copies.find(
      (copy) => copy.key === categoryKey,
    )?.cells[cell];
  const LINE_B = "6.sched_g_part1.b_foreign_oil_gas_taxes";
  const LINE_5 = "1.sched_b_part2.5_carryover_of_foreign_taxes";
  const LINE_3 = "1.sched_b_part2.3_reductions_of_taxes";

  it("Schedule G line B is Part II line 4; Part II line 5 is Part III line 3", () => {
    const run = evaluate();
    expect(form1118Cell(run, GENERAL_CATEGORY, LINE_B)).toBe(1_065_000);
    expect(form1118Cell(run, GENERAL_CATEGORY, LINE_3)).toBe(1_065_000);
    expect(form1118Cell(run, BRANCH_CATEGORY, LINE_5)).toBe(24_750);
    // A line 4 of 0 reduces nothing: line B stays blank.
    expect(form1118Cell(run, BRANCH_CATEGORY, LINE_B)).toBeUndefined();
  });

  it("line 5 adds Schedule K, line 3, column (xiv) to Part III line 3", () => {
    const branchK = {
      ...base.facts.find((fact) => fact.key === BRANCH_I)!,
      id: "k-branch",
      key: makeForm1118ScheduleKFactKey("branch"),
      value: { priorCarryovers: [{ precedingYear: 2, amount: 1_000 }] },
    };
    const run = evaluate([...base.facts, branchK]);
    expect(form1118Cell(run, BRANCH_CATEGORY, LINE_5)).toBe(25_750);
  });

  it("without Schedule I the stated answers stay; with it they are not read", () => {
    const without = evaluate(withoutScheduleI);
    expect(form1118Cell(without, GENERAL_CATEGORY, LINE_B)).toBeUndefined();
    expect(form1118Cell(without, BRANCH_CATEGORY, LINE_5)).toBeUndefined();
    const stated = { ...GENERAL, reductions: { foreignOilAndGas: 5 } };
    expect(
      form1118Cell(evaluate(replacing(GENERAL_CATEGORY, stated)), GENERAL_CATEGORY, LINE_B),
    ).toBe(1_065_000);
  });

  it("a Schedule I gap is the gap of the Form 1118 lines that take it, and of Part III", () => {
    const value = { ...GENERAL_SCHEDULE_I, rows: [...GENERAL_SCHEDULE_I.rows, { country: "QA" }] };
    const run = evaluate(replacing(GENERAL_I, value));
    for (const cell of [LINE_B, LINE_3, "1.sched_b_part2.6_total_foreign_taxes"]) {
      expect(form1118Cell(run, GENERAL_CATEGORY, cell)).toMatchObject({ unsupported: true });
    }
    expect((run.result.filingInfo as Form1118FilingInfo).form1118?.summaryGap).toContain(
      "Schedule I (Form 1118)",
    );
  });

  it("a Schedule I that waits makes Form 1118 wait for the same answer", () => {
    const value = { ...GENERAL_SCHEDULE_I, rows: [{ extractionIncome: 1 }] };
    const run = evaluate(replacing(GENERAL_I, value));
    expect(run.result.filingInfo.missingInputs?.["form-1118"]).toEqual([GENERAL_I]);
    expect((run.result.filingInfo as Form1118FilingInfo).form1118).toBeUndefined();
  });
});

describe("nothing else changes", () => {
  it("with or without the Schedule I facts, every form outside Form 1118 is the same", () => {
    expect(otherForms(evaluate(withoutScheduleI))).toEqual(otherForms(evaluate()));
  });

  it("Schedule I facts with no Form 1118: the schedule does not file and nothing else changes", () => {
    const decisions = base.decisions.filter((row) => row.decisionKey !== FORM_1118_MUST_FILE);
    const scheduleIOnly = [
      ...withoutForm1118,
      ...base.facts.filter((fact) => fact.key.startsWith("corporate_ftc.schedule_i")),
    ];
    const run = evaluate(scheduleIOnly, decisions);
    expect(run.files).toBe(false);
    expect(run.missing).toEqual([]);
    expect(otherForms(run)).toEqual(otherForms(evaluate(withoutForm1118, decisions)));
  });
});
