/*
 * Form 1118 on a whole return: it files only by the decision, it waits for
 * the filer's answers, it prints one copy for each category with Part III
 * and Schedule H on the summary copy, every field has a rule, and it changes
 * nothing else on the return. The synthetic moridin scenario is the base.
 */

import { describe, expect, it } from "vitest";
import { evaluateForm } from "../../../../src/engine.js";
import {
  FORM_1118_FILER_KEY,
  FORM_1118_SCHEDULE_H_KEY,
  FORM_1118_SCHEDULE_J_KEY,
  INTERNATIONAL_BOYCOTT_METHOD_KEY,
  makeForm1118CategoryFactKey,
  type Form1118CategoryValue,
  type Form1118ScheduleJValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { ALWAYS_BLANK } from "../../../../src/federal/1118/bindings.js";
import catalogJson from "../../../../src/federal/1118/catalog.json";
import { form1118Figures, partIIILines } from "../../../../src/federal/1118/figures.js";
import type { Form1118FilingInfo } from "../../../../src/federal/1118/filingInfo.js";
import { FEDERAL_FORMS } from "../../../../src/federal/index.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { catalog } from "../../../../src/registry.js";
import { falionScenario } from "../../../scenarios/synthetic/falion/index.js";
import { marillinScenario } from "../../../scenarios/synthetic/marillin/index.js";
import {
  FILER,
  GENERAL,
  GLOBAL_INTANGIBLE,
  SCHEDULE_H,
} from "../../../scenarios/synthetic/moridin/form1118.js";
import { moridinScenario as base } from "../../../scenarios/synthetic/moridin/index.js";
import { fullCategory, fullScheduleH } from "./fullCase.js";

const FORM = "form-1118";
const MUST_FILE = "decisions.scope.must_file_1118";
const LINE_14 = "form-1118.1.sched_b_part2.14_separate_foreign_tax_credit";
const PART_III_10 = "form-1118.2.sched_b_part3.10_total_foreign_tax_credit";
const GENERAL_KEY = makeForm1118CategoryFactKey("general");

const ownFacts = base.facts.filter((fact) => !fact.key.startsWith("corporate_ftc."));
const withoutDecision = base.decisions.filter((row) => row.decisionKey !== MUST_FILE);
const template = base.facts.find((fact) => fact.key === GENERAL_KEY)!;
const categoryFact = (slug: string, value: Form1118CategoryValue): TaxFactRow => ({
  ...template,
  id: `f-${slug}`,
  key: makeForm1118CategoryFactKey(slug),
  value,
});
const replacing = (key: string, value: unknown) =>
  base.facts.map((fact) => (fact.key === key ? { ...fact, value } : fact));

function evaluate(facts: TaxFactRow[] = base.facts, decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-1118-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const form = result.forms.get(FORM);
  const field = (fieldId: string) => form?.fields.find((each) => each.fieldId === fieldId)?.result;
  const value = (fieldId: string) => {
    const found = field(fieldId);
    return found?.ok ? found.value : undefined;
  };
  const files = form?.mustFile.ok === true && form.mustFile.value === true;
  return { result, files, field, value, missing: result.filingInfo.missingInputs?.[FORM] ?? [] };
}

const generalCopy = (run: ReturnType<typeof evaluate>) =>
  (run.result.filingInfo as Form1118FilingInfo).form1118?.copies.find(
    (copy) => copy.key === GENERAL_KEY,
  );

/*
 * Form 1040 line 16's box 3 with the election (federal/section962Tax.ts). The
 * fixture has no Form 5471 or 8992 inclusion: the income taxed at 21% is the
 * section 78 amount of Schedule A column 3(b), $78,030, and its $16,386 of tax
 * is all taken by the Part III line 10 credit ($272,418), so line 16 is the same.
 */
const SECTION_962_BOX_FIELDS = [
  "form-1040.line.16_from_other_form",
  "form-1040.line.16_other_form_number",
];

/* Every form outside the Form 1118 family (its Schedules I to L go with it). */
function otherForms(run: ReturnType<typeof evaluate>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [formId, form] of run.result.forms) {
    if (formId === FORM || formId.startsWith(`${FORM}-schedule-`)) continue;
    out[`${formId}.mustFile`] = JSON.stringify(form.mustFile);
    for (const each of form.fields) out[each.fieldId] = JSON.stringify(each.result);
  }
  return out;
}

describe("who files (irs-1118-inst-2025::sec::who-must-file::b01, ::b02)", () => {
  it("moridin: the decision files it, with nothing to ask", () => {
    const run = evaluate();
    expect(run.files).toBe(true);
    expect(run.missing).toEqual([]);
    expect(run.value(LINE_14)).toBe(159_490);
  });

  it("never from facts: the filer's facts without the decision file nothing", () => {
    expect(evaluate(base.facts, withoutDecision).files).toBe(false);
  });

  it("a decision of false keeps it off the return", () => {
    const no = { ...base.decisions.find((row) => row.decisionKey === MUST_FILE)!, decision: false };
    expect(evaluate(base.facts, [...withoutDecision, no]).files).toBe(false);
  });
});

describe("answers it waits for", () => {
  it("no filer fact: the filer is asked and every line is blank", () => {
    const run = evaluate(base.facts.filter((fact) => fact.key !== FORM_1118_FILER_KEY));
    expect(run.missing).toEqual([FORM_1118_FILER_KEY]);
    expect(pendingInputs(run.result).pendingFacts).toContain(FORM_1118_FILER_KEY);
    expect(run.value(LINE_14)).toBeUndefined();
  });

  it("no category: the kind of category fact is asked", () => {
    const run = evaluate(
      base.facts.filter((fact) => !fact.key.startsWith("corporate_ftc.category.")),
    );
    expect(run.missing).toEqual(["corporate_ftc.category"]);
  });

  it("a 901j category without its country: that category is asked", () => {
    const sanctioned = categoryFact("sanctioned", { code: "901j", rows: [] });
    const run = evaluate([...base.facts, sanctioned]);
    expect(run.missing).toEqual([sanctioned.key]);
  });

  it("no Schedule H: column 14 and Schedule H are blank, the rest prints", () => {
    const run = evaluate(base.facts.filter((fact) => fact.key !== FORM_1118_SCHEDULE_H_KEY));
    expect(run.missing).toEqual([]);
    expect(run.value("form-1118.0.sched_a.total_col_14")).toBeUndefined();
    expect(run.value("form-1118.7.sched_h_part1.1_col_b")).toBeUndefined();
    expect(run.value("form-1118.1.sched_b_part2.8b_adjustments_to_8a")).toBe(50_000);
  });
});

describe("one copy for each category, the summary copy first", () => {
  const spec = FEDERAL_FORMS.find((candidate) => candidate.formId === FORM)!;
  const run = evaluate();
  const copyOf = (index: number) => {
    const info = spec.copies!.select(run.result.filingInfo, index);
    const copy = evaluateForm(FORM, { ...run.result.ctx, filingInfo: info }, catalog);
    return (id: string) => {
      const found = copy.fields.find((each) => each.fieldId === id)?.result;
      return found?.ok ? found.value : undefined;
    };
  };

  it("two categories, two copies; the general category has the larger line 14", () => {
    expect(spec.copies?.count(run.result.filingInfo)).toBe(2);
    expect(run.value("form-1118.0.header.a_separate_category_code")).toBe("GEN");
    expect(copyOf(1)("form-1118.0.header.a_separate_category_code")).toBe("951A");
    expect(copyOf(1)(LINE_14)).toBe(112_928);
  });

  it("Part III adds every copy's line 14 and prints on the summary copy only", () => {
    expect(run.value("form-1118.2.sched_b_part3.1_credit_951a_category_income")).toBe(112_928);
    expect(run.value("form-1118.2.sched_b_part3.4_credit_general_income")).toBe(159_490);
    expect(run.value(PART_III_10)).toBe(272_418);
    expect(copyOf(1)(PART_III_10)).toBeUndefined();
    expect(copyOf(1)("form-1118.7.sched_h_part1.1_col_b")).toBeUndefined();
  });

  it("Part III line 8 is never more than Part II line 10; line 10 is never below 0", () => {
    const copies = [
      { key: "a", code: "GEN" as const, line14: 150, cells: {} },
      { key: "b", code: "RBT PAS" as const, line14: 80, cells: {} },
      { key: "c", code: "RBT GEN" as const, line14: 20, cells: {} },
    ];
    const lines = partIIILines(copies, { ...FILER, usIncomeTax: 200, boycottReduction: 250 });
    expect(lines).toMatchObject({ "4": 150, "6": 100, "7": 250, "8": 200, "9": 250, "10": 0 });
  });

  it("a boycott reduction on Part III line 9 (::line-9-2::b01)", () => {
    const run2 = evaluate(replacing(FORM_1118_FILER_KEY, { ...FILER, boycottReduction: 2_418 }));
    expect(run2.value("form-1118.2.sched_b_part3.9_boycott_reduction")).toBe(2_418);
    expect(run2.value(PART_III_10)).toBe(270_000);
  });
});

describe("what the engine cannot print", () => {
  it("a fourth Schedule A line: that copy is unsupported, and so is Part III", () => {
    const rows = [...GENERAL.rows, { identifyingNumber: "Branch 2", sales: 10 }];
    const run = evaluate(replacing(GENERAL_KEY, { ...GENERAL, rows }));
    // The copy with a gap has no line 14, so the 951A copy is the summary copy now.
    expect(run.value("form-1118.0.header.a_separate_category_code")).toBe("951A");
    expect(run.field(PART_III_10)).toMatchObject({ unsupported: true });
    expect(generalCopy(run)?.gap).toContain("Schedule A has more lines than the 3");
  });

  it("a Schedule C corporation with no Schedule A line: unsupported", () => {
    const scheduleC = [
      ...GENERAL.scheduleC!,
      { ...GENERAL.scheduleC![0], identifyingNumber: "999" },
    ];
    const run = evaluate(replacing(GENERAL_KEY, { ...GENERAL, scheduleC }));
    expect(generalCopy(run)?.gap).toContain("no Schedule A line with its identifying number");
    expect(run.field(PART_III_10)).toMatchObject({ unsupported: true });
  });

  it("a third product line on Schedule H: every copy and Schedule H are unsupported", () => {
    const productLines = [...SCHEDULE_H.productLines!, SCHEDULE_H.productLines![0]];
    const run = evaluate(replacing(FORM_1118_SCHEDULE_H_KEY, { ...SCHEDULE_H, productLines }));
    expect(run.field("form-1118.7.sched_h_part1.1_col_b")).toMatchObject({ unsupported: true });
    expect(run.field(LINE_14)).toMatchObject({ unsupported: true });
  });

  it("a fiscal-year corporation: Schedule C column 8(b) has no average rate", () => {
    const scheduleC = GENERAL.scheduleC!.map((row) => ({ ...row, taxYearEnd: "202509" }));
    const run = evaluate(replacing(GENERAL_KEY, { ...GENERAL, scheduleC }));
    expect(run.field("form-1118.2.sched_c.row_1_col_8b")).toMatchObject({ unsupported: true });
    expect(run.value("form-1118.2.sched_c.row_1_col_10")).toBe(60_030);
  });
});

describe("every field has a rule", () => {
  it("a return that fills each table to its last line gives every catalog field a cell", () => {
    const figures = form1118Figures(
      { ...FILER, fiscalYear: { beginning: "2025-07-01", ending: "2026-06-30" } },
      [
        { key: "a", value: fullCategory("RBT PAS") },
        { key: "b", value: fullCategory("901j") },
      ],
      fullScheduleH(),
    );
    expect(figures.summaryGap).toBeUndefined();
    const filled = new Set([
      ...figures.copies.flatMap((copy) => Object.keys(copy.cells)),
      ...Object.keys(figures.summaryCells),
    ]);
    const missing = catalogJson.fields
      .map(({ fieldId }) => fieldId.slice(`${FORM}.`.length))
      .filter((id) => !filled.has(id) && !ALWAYS_BLANK.has(id));
    expect(missing).toEqual([]);
  });
});

describe("it sends no amount to the individual's return", () => {
  it('every other form is the same with and without Form 1118, but for box 3 of Form 1040 line 16: "962 0"', () => {
    const withForm = otherForms(evaluate());
    const run = evaluate(ownFacts, withoutDecision);
    expect(run.files).toBe(false);
    const without = otherForms(run);
    const changed = Object.keys(withForm).filter((key) => withForm[key] !== without[key]);
    expect(changed).toEqual(SECTION_962_BOX_FIELDS);
    expect(JSON.parse(withForm["form-1040.line.16_other_form_number"]!).value).toBe("962 0");
    expect(JSON.parse(withForm["form-1040.line.16"]!).value).toBe(33467);
  });

  it("no Form 1116 and no Schedule 3 from the corporation's taxes", () => {
    const run = evaluate();
    const files = (formId: string) => {
      const mustFile = run.result.forms.get(formId)?.mustFile;
      return mustFile?.ok === true && mustFile.value === true;
    };
    expect([files("form-1116"), files("schedule-3")]).toEqual([false, false]);
  });

  it("the 951A category alone files the same way", () => {
    const facts = base.facts.filter((fact) => fact.key !== GENERAL_KEY);
    const run = evaluate(facts);
    expect(run.value("form-1118.0.header.a_separate_category_code")).toBe(GLOBAL_INTANGIBLE.code);
    expect(run.value(LINE_14)).toBe(112_928);
  });
});

describe("law-audit Class 1 fixes on Form 1118", () => {
  const boycottFactsOf = (scenario: typeof falionScenario) =>
    scenario.facts.filter((fact) => fact.key.startsWith("international_boycott."));

  it("1118-F1: defaults omitted section 960(d)(4) cols 13/16 and Schedule G line H to 10% for post-June-28-2025 951A PTEP", () => {
    const dist = GLOBAL_INTANGIBLE.scheduleE!.distributions[0];
    const omitted = {
      ...GLOBAL_INTANGIBLE,
      scheduleE: {
        distributions: [
          {
            ...dist,
            section960d4DeemedPaid: undefined,
            section960d4Paid: undefined,
          },
        ],
      },
    };
    const key951A = makeForm1118CategoryFactKey("gilti");
    const run = evaluate(replacing(key951A, omitted));
    const copy951A = (run.result.filingInfo as Form1118FilingInfo).form1118?.copies.find(
      (copy) => copy.key === key951A,
    );
    expect(copy951A?.cells["4.sched_e_part1.row_1_col_13"]).toBe(2_000);
    expect(copy951A?.cells["4.sched_e_part1.row_1_col_16"]).toBe(350);
    expect(copy951A?.cells["6.sched_g_part1.h_section_960d4_disallowed"]).toBe(2_350);
  });

  it("1118-F2: corporate_ftc.schedule_j triggers Form 1118 + Schedule J in non-credit mode without section 962 election", () => {
    const scheduleJ: Form1118ScheduleJValue = {
      overallForeignLossAccounts: { general: { beginning: 50_000 } },
    };
    const scheduleJFact: TaxFactRow = {
      ...template,
      id: "f-schj",
      key: FORM_1118_SCHEDULE_J_KEY,
      value: scheduleJ,
    };
    const nonCreditFiler = {
      name: FILER.name,
      identifyingNumber: FILER.identifyingNumber,
      taxableIncome: 1_000_000,
    };
    const facts = [
      ...ownFacts,
      { ...template, id: "f-filer", key: FORM_1118_FILER_KEY, value: nonCreditFiler },
      categoryFact("general", {
        code: "GEN",
        rows: [{ country: "CA", services: 200_000, taxes: { services: 20_000 } }],
      }),
      scheduleJFact,
    ];
    const run = evaluate(facts, withoutDecision);
    expect(run.files).toBe(true);
    expect(run.missing).toEqual([]);
    expect(run.result.forms.get("form-1118-schedule-j")?.mustFile).toMatchObject({
      ok: true,
      value: true,
    });
    // Schedule A prints; Schedule B Parts I-III are suppressed
    expect(run.value("form-1118.0.sched_a.total_col_17")).toBe(200_000);
    expect(run.value("form-1118.1.sched_b_part1.total_col_2j")).toBeUndefined();
    expect(run.value(LINE_14)).toBeUndefined();
    expect(run.value(PART_III_10)).toBeUndefined();
    // Section 962 election does NOT trigger on Form 1040
    const line16Other = run.result.forms
      .get("form-1040")
      ?.fields.find((each) => each.fieldId === "form-1040.line.16_other_form_number")?.result;
    expect(line16Other?.ok ? line16Other.value : undefined).toBeUndefined();
  });

  it("1118-F2: explicit must_file_1118 with electsCredit: false suppresses Schedule B and section 962 election", () => {
    const facts = [
      ...ownFacts,
      {
        ...template,
        id: "f-filer",
        key: FORM_1118_FILER_KEY,
        value: {
          name: FILER.name,
          identifyingNumber: FILER.identifyingNumber,
          taxableIncome: 1_000_000,
          electsCredit: false,
        },
      },
      categoryFact("general", {
        code: "GEN",
        rows: [{ country: "CA", services: 200_000, taxes: { services: 20_000 } }],
      }),
    ];
    const run = evaluate(facts, base.decisions);
    expect(run.files).toBe(true);
    expect(run.missing).toEqual([]);
    expect(run.value("form-1118.0.sched_a.total_col_17")).toBe(200_000);
    expect(run.value(LINE_14)).toBeUndefined();
    expect(run.value(PART_III_10)).toBeUndefined();
    const line16Other = run.result.forms
      .get("form-1040")
      ?.fields.find((each) => each.fieldId === "form-1040.line.16_other_form_number")?.result;
    expect(line16Other?.ok ? line16Other.value : undefined).toBeUndefined();
  });

  it("1118-F9: disallows stated carryovers on 951A and RBT 951A categories on a full return", () => {
    const facts = [
      ...ownFacts,
      {
        ...template,
        id: "f-filer",
        key: FORM_1118_FILER_KEY,
        value: {
          ...FILER,
          taxableIncome: 200_000,
          taxableIncomeAdjustments: 0,
          usIncomeTax: 42_000,
        },
      },
      categoryFact("gilti", {
        code: "951A",
        rows: [{ aggregateCode: "951A", inclusions: 100_000 }],
        carryover: 5_000,
        releasedSuspendedTaxes: 10_000,
      }),
      categoryFact("rbt-gilti", {
        code: "RBT 951A",
        country: "UK",
        rows: [{ country: "UK", inclusions: 50_000 }],
        carryover: 3_000,
        releasedSuspendedTaxes: 4_000,
      }),
    ];
    const run = evaluate(facts);
    const info = run.result.filingInfo as Form1118FilingInfo;
    for (const copy of info.form1118?.copies ?? []) {
      expect(copy.cells["1.sched_b_part2.5_carryover_of_foreign_taxes"]).toBeUndefined();
    }
    const giltiCopy = info.form1118?.copies.find((copy) => copy.code === "951A");
    expect(giltiCopy?.cells["1.sched_b_part2.6_total_foreign_taxes"]).toBe(10_000);
    expect(giltiCopy?.line14).toBe(10_000);
  });

  it("1118-F16: auto-files Schedule J on current-year category loss and reduces Part II line 7", () => {
    const facts = [
      ...ownFacts,
      {
        ...template,
        id: "f-filer",
        key: FORM_1118_FILER_KEY,
        value: {
          ...FILER,
          taxableIncome: 200_000,
          taxableIncomeAdjustments: 0,
          usIncomeTax: 42_000,
        },
      },
      categoryFact("general", {
        code: "GEN",
        rows: [{ country: "CA", services: 100_000, taxes: { services: 21_000 } }],
      }),
      categoryFact("passive", {
        code: "PAS",
        rows: [{ country: "UK", interest: 10_000, deductions: { other: 50_000 } }],
      }),
    ];
    const run = evaluate(facts);
    expect(run.result.forms.get("form-1118-schedule-j")?.mustFile).toMatchObject({
      ok: true,
      value: true,
    });
    const info = run.result.filingInfo as Form1118FilingInfo;
    const gen = info.form1118?.copies.find((copy) => copy.code === "GEN");
    // $100,000 General reduced by $40,000 Passive SLL -> $60,000 line 7 -> 60k/200k * 42k = $12,600
    expect(gen?.cells["1.sched_b_part2.7_schedule_j_or_a_income"]).toBe(60_000);
    expect(gen?.line14).toBe(12_600);
  });

  it("1118-F17: guards Part III lines 9-10 via summaryGap when Schedule C (Form 5713) files with boycott_factor", () => {
    const facts = [...base.facts, ...boycottFactsOf(falionScenario)];
    const run = evaluate(facts);
    expect(run.field("form-1118.2.sched_b_part3.9_boycott_reduction")).toMatchObject({
      unsupported: true,
    });
    expect(run.field(PART_III_10)).toMatchObject({ unsupported: true });
    // Schedule G line C is not gapped under boycott_factor
    expect(generalCopy(run)?.cells["6.sched_g_part1.c_boycott_reduction"]).toBe(700);
  });

  it("1118-F28: guards Schedule G line C and Part II/III when Schedule C (Form 5713) files with specific_attribution", () => {
    const facts = [...base.facts, ...boycottFactsOf(marillinScenario)];
    const run = evaluate(facts);
    expect(generalCopy(run)?.cells["6.sched_g_part1.c_boycott_reduction"]).toMatchObject({
      unsupported: true,
    });
    expect(generalCopy(run)?.cells["1.sched_b_part2.3_reductions_of_taxes"]).toMatchObject({
      unsupported: true,
    });
    expect(generalCopy(run)?.cells["1.sched_b_part2.14_separate_foreign_tax_credit"]).toMatchObject(
      { unsupported: true },
    );
    expect(run.field(PART_III_10)).toMatchObject({ unsupported: true });
  });

  it("1118-F17 & F28: guards both Schedule G line C and Part III when Form 5713 boycott method is undetermined", () => {
    const withoutMethod = boycottFactsOf(falionScenario).filter(
      (fact) => fact.key !== INTERNATIONAL_BOYCOTT_METHOD_KEY,
    );
    const run = evaluate([...base.facts, ...withoutMethod]);
    expect(generalCopy(run)?.cells["6.sched_g_part1.c_boycott_reduction"]).toMatchObject({
      unsupported: true,
    });
    expect(run.field(PART_III_10)).toMatchObject({ unsupported: true });
  });

  it("1118-F40: guards non-zero section 245A entries in prohibited Schedule H groupings (FB, 951A, 901j, RBT)", () => {
    const badAssets = {
      ...SCHEDULE_H,
      assets: {
        ...SCHEDULE_H.assets!,
        byGrouping: [
          SCHEDULE_H.assets!.byGrouping[0],
          {
            section245A: { nonfinancialAssets: 400_000 },
            other: SCHEDULE_H.assets!.byGrouping[1].other,
          },
        ],
      },
    };
    const run = evaluate(replacing(FORM_1118_SCHEDULE_H_KEY, badAssets));
    expect(run.field(LINE_14)).toMatchObject({ unsupported: true });
    expect(run.field(PART_III_10)).toMatchObject({ unsupported: true });

    const badOther = {
      ...SCHEDULE_H,
      otherDeductions: {
        ...SCHEDULE_H.otherDeductions!,
        byGrouping: [
          SCHEDULE_H.otherDeductions!.byGrouping[0],
          {
            section245A: { other: 5_000 },
            other: SCHEDULE_H.otherDeductions!.byGrouping[1].other,
          },
        ],
      },
    };
    const runOther = evaluate(replacing(FORM_1118_SCHEDULE_H_KEY, badOther));
    expect(runOther.field(LINE_14)).toMatchObject({ unsupported: true });
  });
});
