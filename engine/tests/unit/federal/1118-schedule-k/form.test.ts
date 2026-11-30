/*
 * Schedule K (Form 1118) on a whole return: who files, the answers it waits
 * for, one copy for each category in Form 1118's order, the link to Form
 * 1118, the gaps, and nothing else on the return changes. The synthetic
 * sevanna scenario is the base.
 */

import { describe, expect, it } from "vitest";
import { evaluateForm } from "../../../../src/engine.js";
import {
  FORM_1118_FILER_KEY,
  makeForm1118CategoryFactKey,
  makeForm1118ScheduleKFactKey,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { form1118ScheduleKBindings } from "../../../../src/federal/1118-schedule-k/bindings.js";
import catalogJson from "../../../../src/federal/1118-schedule-k/catalog.json";
import { form1118Line5FromScheduleK } from "../../../../src/federal/1118-schedule-k/links.js";
import type { Form1118FilingInfo } from "../../../../src/federal/1118/filingInfo.js";
import { FEDERAL_FORMS } from "../../../../src/federal/index.js";
import { evaluateScenario } from "../../../../src/index.js";
import { catalog } from "../../../../src/registry.js";
import { moridinScenario } from "../../../scenarios/synthetic/moridin/index.js";
import {
  FILER,
  GENERAL,
  GENERAL_CARRYOVER,
  PASSIVE_CARRYOVER,
} from "../../../scenarios/synthetic/sevanna/form1118.js";
import { sevannaScenario as base } from "../../../scenarios/synthetic/sevanna/index.js";

const FORM = "form-1118-schedule-k";
const MUST_FILE = "decisions.scope.must_file_1118_schedule_k";
const FORM_1118_DECISION = "decisions.scope.must_file_1118";
const GENERAL_K = makeForm1118ScheduleKFactKey("general");
const PASSIVE_K = makeForm1118ScheduleKFactKey("passive");
const BRANCH_K = makeForm1118ScheduleKFactKey("branch");
const id = (short: string) => `${FORM}.${short}`;
const PART_II_5 = "1.sched_b_part2.5_carryover_of_foreign_taxes";
const PART_II_6 = "1.sched_b_part2.6_total_foreign_taxes";
const PART_II_14 = "1.sched_b_part2.14_separate_foreign_tax_credit";

const decision = (key: string, value: unknown): AIDecisionRow => ({
  ...base.decisions[0],
  id: `d-${key}`,
  decisionKey: key,
  decision: value,
});
const replacing = (key: string, value: unknown) =>
  base.facts.map((fact) => (fact.key === key ? { ...fact, value } : fact));
const without = (...keys: string[]) => base.facts.filter((fact) => !keys.includes(fact.key));
const ownFactKeys = [GENERAL_K, PASSIVE_K, BRANCH_K];

function evaluate(facts: TaxFactRow[] = base.facts, decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-1118-schedule-k-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const form = result.forms.get(FORM);
  const files = form?.mustFile.ok === true && form.mustFile.value === true;
  const spec = FEDERAL_FORMS.find((candidate) => candidate.formId === FORM)!;
  const copy = (index: number) => {
    const info = spec.copies!.select(result.filingInfo, index);
    const evaluated = evaluateForm(FORM, { ...result.ctx, filingInfo: info }, catalog);
    return (short: string) => evaluated.fields.find((each) => each.fieldId === id(short))?.result;
  };
  const value = (index: number, short: string) => {
    const found = copy(index)(short);
    return found?.ok ? found.value : undefined;
  };
  return {
    result,
    files,
    copy,
    value,
    count: spec.copies!.count(result.filingInfo),
    missing: result.filingInfo.missingInputs?.[FORM] ?? [],
  };
}

/* One Form 1118 copy's cells, by category. */
const form1118Copy = (run: ReturnType<typeof evaluate>, categoryKey: string) =>
  (run.result.filingInfo as Form1118FilingInfo).form1118?.copies.find(
    (copy) => copy.key === categoryKey,
  );

/* Every form outside the Form 1118 family: Form 1118 line 5 takes this schedule's line 3. */
function otherForms(run: ReturnType<typeof evaluate>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [formId, form] of run.result.forms) {
    if (formId.startsWith("form-1118")) continue;
    out[`${formId}.mustFile`] = JSON.stringify(form.mustFile);
    for (const each of form.fields) out[each.fieldId] = JSON.stringify(each.result);
  }
  return out;
}

describe("who files (irs-1118-schk-inst-2025::sec::who-must-file::b01)", () => {
  it("sevanna: with Form 1118 and its answers, three copies with nothing to ask", () => {
    const run = evaluate();
    expect(run.files).toBe(true);
    expect(run.missing).toEqual([]);
    expect(run.count).toBe(3);
  });

  it("no Schedule K answers: a category with excess foreign taxes this year files and asks for its answers", () => {
    // Foreign branch: taxes 112,000 over a limit of 105,000; passive: 50,000 over 42,000. General has an excess limitation.
    const run = evaluate(without(...ownFactKeys));
    expect(run.files).toBe(true);
    expect(run.missing).toEqual([BRANCH_K, PASSIVE_K]);
    expect(run.value(0, "1.line.3_col_xiv")).toBeUndefined();
    const onlyBranch = evaluate(without(BRANCH_K));
    expect(onlyBranch.missing).toEqual([BRANCH_K]);
  });

  it("no Schedule K answers and no excess foreign taxes: it does not file", () => {
    const general = base.facts.filter(
      (fact) =>
        !ownFactKeys.includes(fact.key) &&
        fact.key !== makeForm1118CategoryFactKey("branch") &&
        fact.key !== makeForm1118CategoryFactKey("passive"),
    );
    expect(evaluate(general).files).toBe(false);
  });

  it("a carryover stated on Form 1118 with no answers: it files and asks for the history (QUESTIONS.md, item 1)", () => {
    // moridin's general category: an excess limitation this year, and its Schedule K answers removed.
    const moridinK = makeForm1118ScheduleKFactKey("general");
    const facts = moridinScenario.facts
      .filter((fact) => fact.key !== moridinK)
      .map((fact) =>
        fact.key === makeForm1118CategoryFactKey("general")
          ? { ...fact, value: { ...(fact.value as object), carryover: 4_000 } }
          : fact,
      );
    const run = evaluateScenario({
      filing: { id: "moridin", taxYear: moridinScenario.taxYear },
      facts,
      decisions: moridinScenario.decisions,
      authEmail: null,
    });
    expect(run.forms.get(FORM)?.mustFile).toMatchObject({ ok: true, value: true });
    expect(run.filingInfo.missingInputs?.[FORM]).toEqual([moridinK]);
    // Line 5 is line 3, column (xiv): Form 1118 waits for the same answers.
    expect(run.filingInfo.missingInputs?.["form-1118"]).toEqual([moridinK]);
    // Without the stated carryover, nothing files Schedule K, and Form 1118 line 5 is blank.
    const bare = facts.map((fact) =>
      fact.key === makeForm1118CategoryFactKey("general")
        ? { ...fact, value: { ...(fact.value as object), carryover: undefined } }
        : fact,
    );
    const none = evaluateScenario({
      filing: { id: "moridin", taxYear: moridinScenario.taxYear },
      facts: bare,
      decisions: moridinScenario.decisions,
      authEmail: null,
    });
    expect(none.forms.get(FORM)?.mustFile).toMatchObject({ ok: true, value: false });
    const general = (none.filingInfo as Form1118FilingInfo).form1118?.copies.find(
      (copy) => copy.key === makeForm1118CategoryFactKey("general"),
    );
    expect(general?.cells[PART_II_5]).toBeUndefined();
  });

  it("no Form 1118: the answers alone file nothing", () => {
    const decisions = base.decisions.filter((row) => row.decisionKey !== FORM_1118_DECISION);
    expect(evaluate(base.facts, decisions).files).toBe(false);
  });

  it("its own decision of false keeps it off; of true without Form 1118 it asks for Form 1118", () => {
    expect(evaluate(base.facts, [...base.decisions, decision(MUST_FILE, false)]).files).toBe(false);
    const decisions = [
      ...base.decisions.filter((row) => row.decisionKey !== FORM_1118_DECISION),
      decision(MUST_FILE, true),
    ];
    const run = evaluate(base.facts, decisions);
    expect(run.files).toBe(true);
    expect(run.missing).toEqual([FORM_1118_DECISION]);
    expect(run.value(0, "1.line.3_col_xiv")).toBeUndefined();
  });

  it("its own decision of true: every category that carries over prints, with or without answers", () => {
    const run = evaluate(without(BRANCH_K), [...base.decisions, decision(MUST_FILE, true)]);
    expect(run.count).toBe(3);
    expect(run.value(1, "0.header.a_separate_category")).toBe("FB");
    expect(run.value(1, "1.line.6_col_xiii")).toBe(7_000);
    expect(run.value(1, "1.line.7_col_xiii")).toBeUndefined();
  });

  it("a section 951A category never gets a Schedule K (irs-1118-schk-inst-2025::sec::specific-instructions::b01)", () => {
    const gilti = {
      ...base.facts.find((fact) => fact.key === makeForm1118CategoryFactKey("general"))!,
    };
    // Only the 951A category with its answers: the other two (excess foreign taxes) would file Schedule K.
    const facts = [
      ...without(
        ...ownFactKeys,
        makeForm1118CategoryFactKey("general"),
        makeForm1118CategoryFactKey("branch"),
        makeForm1118CategoryFactKey("passive"),
      ),
      { ...gilti, value: { ...GENERAL, code: "951A" } },
      { ...base.facts.find((fact) => fact.key === GENERAL_K)! },
    ];
    expect(evaluate(facts).files).toBe(false);
  });
});

describe("answers it waits for", () => {
  it("Form 1118's own answers: its filer is asked", () => {
    const run = evaluate(without(FORM_1118_FILER_KEY));
    expect(run.missing).toContain(FORM_1118_FILER_KEY);
    expect(run.value(0, "1.line.3_col_xiv")).toBeUndefined();
  });

  it("answers for a category Form 1118 does not have: that category is asked", () => {
    const orphan = makeForm1118ScheduleKFactKey("treaty");
    const facts = [
      ...base.facts,
      { ...base.facts.find((fact) => fact.key === GENERAL_K)!, id: "x", key: orphan },
    ];
    expect(evaluate(facts).missing).toEqual([makeForm1118CategoryFactKey("treaty")]);
  });

  it("answers that are not well formed: the fact is asked again", () => {
    for (const broken of [
      { priorCarryovers: [{ precedingYear: 11, amount: 5 }] },
      { priorCarryovers: [{ precedingYear: 2, amount: -5 }] },
      {
        redeterminations: [
          { precedingYear: 2, amount: 5 },
          { precedingYear: 2, amount: 6 },
        ],
      },
      { otherAdjustments: [{ description: " ", amounts: [] }] },
      { priorYearExcessLimitation: -1 },
    ]) {
      expect(evaluate(replacing(PASSIVE_K, broken)).missing).toEqual([PASSIVE_K]);
    }
  });
});

describe("the copies, in Form 1118's order (largest line 14 first)", () => {
  const run = evaluate();

  it("copy 1, foreign branch: excess foreign taxes of 7,000, 3,000 carried back (irs-1118-schk-inst-2025::sec::line-6::b01, ::line-7::b01)", () => {
    expect(run.value(1, "0.header.a_separate_category")).toBe("FB");
    expect(run.value(1, "1.line.6_col_xiii")).toBe(7_000);
    expect(run.value(1, "1.line.6_col_xiv")).toBe(7_000);
    expect(run.value(1, "1.line.7_col_xiii")).toBe(-3_000);
    expect(run.value(1, "1.line.7_col_xiv")).toBe(-3_000);
    expect(run.value(1, "1.line.8_col_xiii")).toBe(4_000);
    expect(run.value(1, "1.line.8_col_xiv")).toBe(4_000);
    expect(run.value(1, "1.line.3_col_xiv")).toBeUndefined();
  });

  it("copy 2, passive: the 10th preceding year's 1,500 expires and 8,000 is generated (::line-5::b01)", () => {
    expect(run.value(2, "0.header.a_separate_category")).toBe("PAS");
    expect(run.value(2, "0.line.3_col_iv")).toBe(900);
    expect(run.value(2, "0.line.5_col_i")).toBe(-1_500);
    expect(run.value(2, "0.line.5_col_vii")).toBe(-1_500);
    expect(run.value(2, "1.line.5_col_viii")).toBe(-1_500);
    expect(run.value(2, "1.line.5_col_xiv")).toBe(-1_500);
    expect(run.value(2, "0.line.4_col_i")).toBeUndefined();
    expect(run.value(2, "1.line.3_col_xi")).toBe(2_000);
    expect(run.value(2, "1.line.6_col_xiii")).toBe(8_000);
    expect(run.value(2, "1.line.8_col_xiv")).toBe(10_900);
    expect(run.value(2, "0.line.2c_col_description")).toBe("Audit adjustment, 2018 return");
  });

  it("the link: line 3, column (xiv) is the Schedule K part of Form 1118, Schedule B, Part II, line 5 (irs-1118-inst-2025::sec::line-5::b01)", () => {
    expect(form1118Line5FromScheduleK(base.facts, makeForm1118CategoryFactKey("general"))).toBe(
      33_050,
    );
    expect(form1118Line5FromScheduleK(base.facts, makeForm1118CategoryFactKey("passive"))).toBe(
      4_400,
    );
    expect(
      form1118Line5FromScheduleK(base.facts, makeForm1118CategoryFactKey("branch")),
    ).toBeUndefined();
    expect(run.value(0, "1.line.3_col_xiv")).toBe(33_050);
  });
});

describe("the header", () => {
  it("a fiscal year prints its dates; an identifying number that is not an EIN is a gap", () => {
    const filer = {
      ...FILER,
      identifyingNumber: "400-00-4904",
      fiscalYear: { beginning: "2025-07-01", ending: "2026-06-30" },
    };
    const run = evaluate(replacing(FORM_1118_FILER_KEY, filer));
    expect(run.value(0, "0.header.calendar_year_20")).toBeUndefined();
    expect(run.value(0, "0.header.tax_year_beginning")).toBe("07/01");
    expect(run.value(0, "0.header.tax_year_ending_year")).toBe("26");
    expect(run.copy(0)("0.header.ein_prefix")).toMatchObject({ unsupported: true });
  });
});

describe("what the engine cannot print", () => {
  it("more than five other adjustments: the copy's lines are unsupported, the header prints, and so is Form 1118 line 5", () => {
    const others = [...GENERAL_CARRYOVER.otherAdjustments!, { description: "Sixth", amounts: [] }];
    const run = evaluate(replacing(GENERAL_K, { ...GENERAL_CARRYOVER, otherAdjustments: others }));
    // General's Form 1118 line 14 is now a gap, so the summary copy is another category.
    const generalCopy = [0, 1, 2].find(
      (index) => run.value(index, "0.header.a_separate_category") === "GEN",
    )!;
    expect(run.copy(generalCopy)("1.line.3_col_xiv")).toMatchObject({ unsupported: true });
    const general = form1118Copy(run, makeForm1118CategoryFactKey("general"));
    for (const cell of [PART_II_5, PART_II_6, PART_II_14]) {
      expect(general?.cells[cell]).toMatchObject({ unsupported: true });
    }
  });

  it("a line 3 below 0 is unsupported", () => {
    const passive = {
      ...PASSIVE_CARRYOVER,
      redeterminations: [{ precedingYear: 2, amount: -3_000 }],
    };
    expect(evaluate(replacing(PASSIVE_K, passive)).copy(2)("1.line.8_col_xiv")).toMatchObject({
      unsupported: true,
    });
  });

  it("an excess limitation left in the first preceding year next to a carryover from it is a gap", () => {
    const passive = { ...PASSIVE_CARRYOVER, priorYearExcessLimitation: 500 };
    expect(evaluate(replacing(PASSIVE_K, passive)).copy(2)("1.line.7_col_xiii")).toMatchObject({
      unsupported: true,
    });
  });

  it("Form 1118 line 5 is line 3, column (xiv); its own stated carryover is not read (irs-1118-schk-inst-2025::sec::line-3::b01)", () => {
    const run = evaluate(
      replacing(makeForm1118CategoryFactKey("general"), { ...GENERAL, carryover: 10_000 }),
    );
    expect(run.value(0, "1.line.3_col_xiv")).toBe(33_050);
    expect(form1118Copy(run, makeForm1118CategoryFactKey("general"))?.cells[PART_II_5]).toBe(
      33_050,
    );
    expect(run.copy(0)("1.line.4_col_xiv")).toMatchObject({ ok: true });
  });

  it("a Form 1118 copy that is unsupported: lines 4 to 8 carry its reason, lines 1 to 3 print", () => {
    const rows = [...GENERAL.rows, GENERAL.rows[0], GENERAL.rows[0], GENERAL.rows[0]];
    const run = evaluate(replacing(makeForm1118CategoryFactKey("general"), { ...GENERAL, rows }));
    const generalCopy = [0, 1, 2].find(
      (index) => run.value(index, "0.header.a_separate_category") === "GEN",
    )!;
    expect(run.value(generalCopy, "1.line.3_col_xiv")).toBe(33_050);
    expect(run.copy(generalCopy)("1.line.4_col_xiv")).toMatchObject({ unsupported: true });
  });
});

describe("the form's fields", () => {
  it("every catalog field has a rule", () => {
    const bindings = form1118ScheduleKBindings();
    for (const { fieldId } of catalogJson.fields) {
      expect(bindings[fieldId.slice(FORM.length + 1)]).toBeDefined();
    }
  });

  it("no Schedule K answers: no form outside Form 1118 changes", () => {
    expect(otherForms(evaluate(without(...ownFactKeys)))).toEqual(otherForms(evaluate()));
  });

  it("no Schedule K answers: Form 1118 lines 5 and 6 wait in the categories with excess foreign taxes, and line 14 is line 13", () => {
    const run = evaluate(without(...ownFactKeys));
    expect(run.result.filingInfo.missingInputs?.["form-1118"]).toEqual([BRANCH_K, PASSIVE_K]);
    for (const slug of ["branch", "passive"]) {
      const copy = form1118Copy(run, makeForm1118CategoryFactKey(slug));
      expect([copy?.cells[PART_II_5], copy?.cells[PART_II_6]]).toEqual([undefined, undefined]);
      expect(copy?.cells[PART_II_14]).toBe(copy?.cells["1.sched_b_part2.13_credit_limitation"]);
    }
    // General has an excess limitation: no Schedule K, and its line 5 is blank.
    const general = form1118Copy(run, makeForm1118CategoryFactKey("general"));
    expect(general?.cells[PART_II_5]).toBeUndefined();
    expect(general?.cells[PART_II_6]).toBe(190_000);
  });
});
