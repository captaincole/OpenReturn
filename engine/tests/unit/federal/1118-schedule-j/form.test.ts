/*
 * Schedule J (Form 1118) on a whole return: who files it, what it waits for,
 * the cases it cannot compute, every field with a rule, and nothing else on
 * the return changes. The synthetic mandelain scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  FORM_1118_FILER_KEY,
  FORM_1118_SCHEDULE_J_KEY,
  getForm1118CategoryFacts,
  makeForm1118CategoryFactKey,
  type Form1118ScheduleJValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import catalogJson from "../../../../src/federal/1118-schedule-j/catalog.json";
import { parenthesizedFields } from "../../../../src/federal/1118-schedule-j/cells.js";
import { scheduleJNumeratorOf } from "../../../../src/federal/1118-schedule-j/figures.js";
import type { Form1118ScheduleJFilingInfo } from "../../../../src/federal/1118-schedule-j/filingInfo.js";
import type { Form1118FilingInfo } from "../../../../src/federal/1118/filingInfo.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import {
  FILER,
  FOREIGN_BRANCH,
  SCHEDULE_J,
} from "../../../scenarios/synthetic/mandelain/form1118.js";
import { mandelainScenario as base } from "../../../scenarios/synthetic/mandelain/index.js";
import { narishmaScenario } from "../../../scenarios/synthetic/narishma/index.js";
import { tigraineScenario } from "../../../scenarios/synthetic/tigraine/index.js";

const FORM = "form-1118-schedule-j";
const MUST_FILE = "decisions.scope.must_file_1118_schedule_j";
const MUST_FILE_1118 = "decisions.scope.must_file_1118";
const PREFIX = `${FORM}.`;
const LINE_7 = "1.sched_b_part2.7_schedule_j_or_a_income";
const LINE_14 = "1.sched_b_part2.14_separate_foreign_tax_credit";

const replacing = (key: string, value: unknown) =>
  base.facts.map((fact) => (fact.key === key ? { ...fact, value } : fact));
const withAnswers = (answers: Partial<Form1118ScheduleJValue>) =>
  replacing(FORM_1118_SCHEDULE_J_KEY, { ...SCHEDULE_J, ...answers });
const decided = (key: string, value: boolean): AIDecisionRow[] => [
  ...base.decisions.filter((row) => row.decisionKey !== key),
  { ...base.decisions[0], id: `dec-${key}`, decisionKey: key, decision: value },
];

function evaluate(facts: TaxFactRow[] = base.facts, decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "schedule-j-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const form = result.forms.get(FORM);
  const field = (key: string) => form?.fields.find((each) => each.fieldId === PREFIX + key)?.result;
  const value = (key: string) => {
    const found = field(key);
    return found?.ok ? found.value : undefined;
  };
  const files = form?.mustFile.ok === true && form.mustFile.value === true;
  return { result, form, field, value, files, pending: pendingInputs(result) };
}

const noLossFacts = (facts: TaxFactRow[] = base.facts) =>
  facts.map((fact) =>
    fact.key === makeForm1118CategoryFactKey("branch")
      ? {
          ...fact,
          value: {
            ...FOREIGN_BRANCH,
            rows: [{ ...FOREIGN_BRANCH.rows[0], sales: 240_000 }],
          },
        }
      : fact,
  );

describe("who files Schedule J (Form 1118)", () => {
  it("files when Form 1118 files and the Schedule J fact is stated", () => {
    expect(evaluate().files).toBe(true);
  });

  it("does not file without its fact when Form 1118 has no losses, and no form outside Form 1118 changes", () => {
    const profitable = noLossFacts();
    const without = evaluate(profitable.filter((fact) => fact.key !== FORM_1118_SCHEDULE_J_KEY));
    expect(without.files).toBe(false);
    const withIt = evaluate(profitable);
    // Form 1118 line 7 takes Schedule J's line 11 only while Schedule J files (below).
    const otherForms = (run: ReturnType<typeof evaluate>) =>
      JSON.stringify(
        [...run.result.forms]
          .filter(([formId]) => !formId.startsWith("form-1118"))
          .map(([formId, form]) => [
            formId,
            form.mustFile,
            form.fields.map((field) => field.result),
          ]),
      );
    expect(otherForms(without)).toBe(otherForms(withIt));
  });

  it("1118-schedule-j-F1: auto-files on current-year category loss without corporate_ftc.schedule_j fact", () => {
    // mandelain's foreignBranch category has a -$60,000 current-year loss.
    const run = evaluate(base.facts.filter((fact) => fact.key !== FORM_1118_SCHEDULE_J_KEY));
    expect(run.files).toBe(true);
    expect(run.pending.pendingFacts).toEqual([]);
    expect(run.value("0.part1.1_col_ii")).toBe(-60_000);
    // The -$60,000 loss is allocated proportionally to positive categories, leaving column (ii) at 0.
    expect(run.value("0.part1.11_col_ii")).toBe(0);
    const info = run.result.filingInfo as Form1118ScheduleJFilingInfo & Form1118FilingInfo;
    const fbCopy = info.form1118?.copies.find((each) => each.code === "FB");
    expect(fbCopy?.cells[LINE_7]).toBe(0);
  });

  it("1118-schedule-j-F1: auto-files on current-year U.S.-source loss (ODL) without corporate_ftc.schedule_j fact", () => {
    // Profitable foreign categories sum to $1,040,000; set worldwide taxableIncome to $900,000 -> U.S. loss = -$140,000.
    const odlFacts = noLossFacts()
      .filter((fact) => fact.key !== FORM_1118_SCHEDULE_J_KEY)
      .map((fact) =>
        fact.key === FORM_1118_FILER_KEY
          ? { ...fact, value: { ...FILER, taxableIncome: 900_000 } }
          : fact,
      );
    const run = evaluate(odlFacts);
    expect(run.files).toBe(true);
    expect(run.pending.pendingFacts).toEqual([]);
    expect(run.value("0.part1.1_col_vi")).toBe(-140_000);
    expect(run.value("0.part1.5_col_vi")).toBe(140_000);
  });

  it("does not file when Form 1118 does not file", () => {
    expect(evaluate(base.facts, decided(MUST_FILE_1118, false)).files).toBe(false);
  });

  it("its own decision wins either way", () => {
    expect(evaluate(base.facts, decided(MUST_FILE, false)).files).toBe(false);
    const withoutFact = base.facts.filter((fact) => fact.key !== FORM_1118_SCHEDULE_J_KEY);
    const run = evaluate(withoutFact, decided(MUST_FILE, true));
    expect(run.files).toBe(true);
    expect(run.pending.pendingFacts).toContain(FORM_1118_SCHEDULE_J_KEY);
    expect(run.value("0.part1.1_col_i")).toBeUndefined();
  });
});

describe("what Schedule J waits for", () => {
  it("waits for Form 1118's filer", () => {
    const run = evaluate(base.facts.filter((fact) => fact.key !== FORM_1118_FILER_KEY));
    expect(run.files).toBe(true);
    expect(run.pending.pendingFacts).toContain(FORM_1118_FILER_KEY);
  });

  it("waits for a category when none is stated", () => {
    const run = evaluate(
      base.facts.filter((fact) => !fact.key.startsWith("corporate_ftc.category.")),
    );
    expect(run.pending.pendingFacts).toContain("corporate_ftc.category");
  });

  it("waits for its fact when an election is out of range", () => {
    const run = evaluate(withAnswers({ electedForeignLossRecapturePercentage: 40 }));
    expect(run.pending.pendingFacts).toContain(FORM_1118_SCHEDULE_J_KEY);
    expect(run.value("0.part1.7_col_vi")).toBeUndefined();
  });

  it("waits for its fact when a balance is negative", () => {
    const run = evaluate(
      withAnswers({ overallForeignLossAccounts: { general: { beginning: -5 } } }),
    );
    expect(run.pending.pendingFacts).toContain(FORM_1118_SCHEDULE_J_KEY);
  });
});

describe("cases the engine does not compute", () => {
  const isGap = (run: ReturnType<typeof evaluate>, key: string) => {
    return (run.field(key) as { unsupported?: boolean } | undefined)?.unsupported === true;
  };

  it("a section 904(f)(3) disposition makes every amount unsupported, the header prints", () => {
    const run = evaluate(withAnswers({ section904f3Disposition: true }));
    expect(isGap(run, "0.part1.1_col_i")).toBe(true);
    expect(isGap(run, "1.part4.6_col_v")).toBe(true);
    expect(run.value("0.header.name_of_corporation")).toBe("Corvane Basin Fabrication Inc");
  });

  it("the section 904(g)(5) election over later losses is unsupported", () => {
    const election = { percentage: 100, onlyPre2018Losses: false };
    expect(
      isGap(
        evaluate(withAnswers({ electedDomesticLossRecapture: election })),
        "0.part1.11_col_iii",
      ),
    ).toBe(true);
  });

  it("two categories in column (v) need a computer-generated schedule", () => {
    const template = base.facts.find((fact) => fact.key.endsWith(".italy-treaty"))!;
    const second = {
      ...template,
      id: "f-syria",
      key: makeForm1118CategoryFactKey("sanctioned"),
      value: { code: "901j", country: "SY", rows: [{ country: "SY", services: 1_000 }] },
    };
    expect(isGap(evaluate([...base.facts, second]), "0.part1.1_col_v")).toBe(true);
  });
});

describe("the elections", () => {
  it("an elected 100% recaptures each overall domestic loss account in full", () => {
    const run = evaluate(
      withAnswers({ electedDomesticLossRecapture: { percentage: 100, onlyPre2018Losses: true } }),
    );
    expect(run.value("0.part1.10_col_vi")).toBe(690_000);
    expect(run.value("1.part4.6_col_iii")).toBe(0);
  });

  it("an elected 80% of line 6 income raises the foreign loss recapture to the accounts' maximum", () => {
    const run = evaluate(withAnswers({ electedForeignLossRecapturePercentage: 80 }));
    // 80% of 940,000 is 752,000; the accounts can take 610,000.
    expect(run.value("0.part1.7_col_vi")).toBe(610_000);
    expect(run.value("0.part1.7_col_iv")).toBe(376_000);
  });
});

describe("every field and the link to Form 1118", () => {
  it("every catalog field has a rule, and no field is unsupported in the scenario", () => {
    const run = evaluate();
    expect(run.form?.fields.length).toBe(catalogJson.fields.length);
    const gaps = run.form?.fields.filter(
      (field) => (field.result as { unsupported?: boolean }).unsupported === true,
    );
    expect(gaps).toEqual([]);
  });

  it("every box in parentheses is a field of the catalog", () => {
    const ids = new Set(catalogJson.fields.map((field) => field.fieldId.slice(PREFIX.length)));
    expect(parenthesizedFields().filter((id) => !ids.has(id))).toEqual([]);
  });

  it.each([base, narishmaScenario, tigraineScenario])(
    "Form 1118 line 7 of each category is the schedule's line 11 ($name)",
    (scenario) => {
      const run = evaluate(scenario.facts, scenario.decisions);
      const info = run.result.filingInfo as Form1118ScheduleJFilingInfo & Form1118FilingInfo;
      for (const { key } of getForm1118CategoryFacts(scenario.facts)) {
        const copy = info.form1118?.copies.find((each) => each.key === key);
        expect(copy?.cells[LINE_7]).toBe(scheduleJNumeratorOf(info.form1118ScheduleJ, key));
      }
    },
  );

  it("without Schedule J (no losses and no fact), Form 1118 line 7 is the Schedule A total (irs-1118-face-2025::sec::face-part-ii::b01)", () => {
    const run = evaluate(noLossFacts().filter((fact) => fact.key !== FORM_1118_SCHEDULE_J_KEY));
    expect(run.files).toBe(false);
    const info = run.result.filingInfo as Form1118FilingInfo;
    for (const copy of info.form1118?.copies ?? []) {
      expect(copy.cells[LINE_7]).toBe(copy.cells["0.sched_a.total_col_17"]);
    }
  });

  it("a Schedule J gap is the gap of Form 1118 lines 7, 13 and 14, and of Part III", () => {
    const run = evaluate(withAnswers({ section904f3Disposition: true }));
    const info = run.result.filingInfo as Form1118FilingInfo;
    for (const cell of [LINE_7, "1.sched_b_part2.13_credit_limitation", LINE_14]) {
      expect(info.form1118?.copies[0].cells[cell]).toMatchObject({ unsupported: true });
    }
    expect(info.form1118?.summaryGap).toContain("Schedule J (Form 1118)");
  });

  it("a Schedule J that waits makes Form 1118 wait for the same answer", () => {
    const run = evaluate(withAnswers({ electedForeignLossRecapturePercentage: 40 }));
    expect(run.result.filingInfo.missingInputs?.["form-1118"]).toEqual([FORM_1118_SCHEDULE_J_KEY]);
    expect((run.result.filingInfo as Form1118FilingInfo).form1118).toBeUndefined();
  });

  it("line 11 and U.S. income after recapture add up to Form 1118 line 8c", () => {
    const run = evaluate();
    const line11 = ["i", "ii", "iii", "iv", "v"].map(
      (column) => run.value(`0.part1.11_col_${column}`) as number,
    );
    const us =
      (run.value("0.part1.8_col_vi") as number) - (run.value("0.part1.10_col_vi") as number);
    expect(line11.reduce((total, amount) => total + amount, 0) + us).toBe(2_000_000);
  });
});
