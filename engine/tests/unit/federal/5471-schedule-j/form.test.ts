/*
 * Schedule J (Form 5471) on a whole return: who files, the copies (one per
 * separate category and a TOTAL one), the answers it waits for, and nothing
 * changing without its facts. The synthetic aginor scenario is the base.
 */

import { beforeAll, describe, expect, it } from "vitest";
import { loadFromFixtures, type Catalog } from "../../../../src/catalog.js";
import { evaluateForm } from "../../../../src/engine.js";
import {
  makeForeignCorporationDistributionsFactKey,
  makeForeignCorporationFactKey,
  makeForeignCorporationScheduleHFactKey,
  makeForeignCorporationScheduleJFactKey,
  type ForeignCorporationFactValue,
  type ForeignCorporationScheduleJValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import type { Form5471ScheduleJFilingInfo } from "../../../../src/federal/5471-schedule-j/filingInfo.js";
import { resolveFilingInfo } from "../../../../src/filingInfo.js";
import { evaluateScenario } from "../../../../src/index.js";
import { getFormSpec } from "../../../../src/registry.js";
import { makeDecisionsView, makeFactsView } from "../../../../src/types.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { catalogPath } from "../../../helpers/formPaths.js";
import { aginorScenario as base } from "../../../scenarios/synthetic/aginor/index.js";

const FORM = "form-5471-schedule-j";
const SLUG = "fjellvik-survey-instruments";
const CORPORATION = makeForeignCorporationFactKey(SLUG);
const SCHEDULE_J = makeForeignCorporationScheduleJFactKey(SLUG);
const spec = getFormSpec(FORM);
let catalog: Catalog;

const corporation = base.facts.find((fact) => fact.key === CORPORATION)!
  .value as ForeignCorporationFactValue;
const answers = base.facts.find((fact) => fact.key === SCHEDULE_J)!
  .value as ForeignCorporationScheduleJValue;

beforeAll(async () => {
  spec.register?.();
  catalog = await loadFromFixtures([catalogPath(spec)]);
});

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

/* The base facts with the corporation and the Schedule J answers replaced (undefined drops one). */
function factsWith(opts: {
  corporation?: Partial<ForeignCorporationFactValue> | null;
  answers?: ForeignCorporationScheduleJValue | null;
}): TaxFactRow[] {
  return base.facts.flatMap((fact) => {
    if (fact.key === CORPORATION && opts.corporation !== undefined) {
      return opts.corporation === null
        ? []
        : [{ ...fact, value: { ...corporation, ...opts.corporation } }];
    }
    if (fact.key === SCHEDULE_J && opts.answers !== undefined) {
      return opts.answers === null ? [] : [{ ...fact, value: opts.answers }];
    }
    return [fact];
  });
}

function infoOf(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  return resolveFilingInfo({
    facts: facts.map(({ key, value, category }) => ({ key, value, category })),
    decisions: decisions.map(({ decisionKey, decision }) => ({ decisionKey, decision })),
  }) as Form5471ScheduleJFilingInfo;
}

/* A field's printed value: the value, the gap, or undefined when blank. */
const printed = (result: { ok: boolean; value?: unknown; unsupported?: boolean }) => {
  if (result.ok) return result.value;
  return result.unsupported === true ? result : undefined;
};

/* The printed values of one copy, by field id without the form id. */
function copyValues(facts: TaxFactRow[], index: number): Map<string, unknown> {
  const filingInfo = infoOf(facts);
  const form = evaluateForm(
    FORM,
    {
      taxYear: base.taxYear,
      facts: makeFactsView(facts),
      decisions: makeDecisionsView(base.decisions),
      filingInfo: spec.copies?.select(filingInfo, index),
    },
    catalog,
  );
  return new Map(
    form.fields.map((field) => [
      field.fieldId.slice(FORM.length + 1),
      printed(field.result as Parameters<typeof printed>[0]),
    ]),
  );
}

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "schedule-j-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const form = result.forms.get(FORM);
  return {
    files: form?.mustFile.ok ? form.mustFile.value : undefined,
    missing: form?.missingInputs ?? [],
    value: (formId: string, id: string) => {
      const found = result.forms
        .get(formId)
        ?.fields.find((each) => each.fieldId === `${formId}.${id}`);
      return found?.result.ok ? found.result.value : undefined;
    },
  };
}

describe("who files (the chart: Categories 1a, 4 and 5a, irs-5471-inst-2025::sec::schedule-a::b01)", () => {
  it("a Category 5a filer files Schedule J", () => {
    expect(evaluate(base.facts).files).toBe(true);
  });

  it.each([["1a"], ["4"], ["5a"]] as const)("Category %s completes it", (category) => {
    expect(evaluate(factsWith({ corporation: { categories: [category] } })).files).toBe(true);
  });

  it.each([["1b"], ["1c"], ["2"], ["3"], ["5b"], ["5c"]] as const)(
    "Category %s alone does not",
    (category) => {
      expect(evaluate(factsWith({ corporation: { categories: [category] } })).files).toBe(false);
    },
  );

  it("a dormant corporation's summary filing has no Schedule J (::dormant-foreign-corporations::b01)", () => {
    expect(evaluate(factsWith({ corporation: { dormantSummaryFiling: true } })).files).toBe(false);
  });

  it("no foreign corporation: no Schedule J, even with Schedule J answers", () => {
    expect(evaluate(factsWith({ corporation: null })).files).toBe(false);
  });

  it("the explicit decision wins both ways", () => {
    const no = [...base.decisions, decision("decisions.scope.must_file_5471_schedule_j", false)];
    expect(evaluate(base.facts, no).files).toBe(false);
    const yes = [...base.decisions, decision("decisions.scope.must_file_5471_schedule_j", true)];
    expect(evaluate(factsWith({ corporation: null }), yes).files).toBe(true);
  });

  it("no Form 5471 by decision: no Schedule J", () => {
    const decisions = [...base.decisions, decision("decisions.scope.must_file_5471", false)];
    expect(evaluate(base.facts, decisions).files).toBe(false);
  });

  it("the spouse's corporation on a separate return files nothing", () => {
    expect(evaluate(factsWith({ corporation: { owner: "spouse" } })).files).toBe(false);
  });
});

describe("the copies (::schedule-j::b01, ::schedule-j::b03)", () => {
  it("two categories print three copies: GEN, PAS, then TOTAL", () => {
    const info = infoOf(base.facts);
    expect(spec.copies?.count(info)).toBe(3);
    expect(
      [0, 1, 2].map((index) =>
        copyValues(base.facts, index).get("0.header.a_separate_category_code"),
      ),
    ).toEqual(["GEN", "PAS", "TOTAL"]);
  });

  it("one category prints one copy and no TOTAL", () => {
    const facts = factsWith({ answers: { ...answers, categories: [answers.categories[0]!] } });
    expect(spec.copies?.count(infoOf(facts))).toBe(1);
  });

  it("the PAS copy prints its own lines; the TOTAL copy adds both and leaves Part II blank", () => {
    const passive = copyValues(base.facts, 1);
    const general = copyValues(base.facts, 0);
    const total = copyValues(base.facts, 2);
    expect(passive.get("0.part1.14_col_a")).toBe(
      400000 + 5000 - 3000 + 2500 + 225000 + 8000 - 180000 - 20000 - 15000 - 1000 - 4000,
    );
    expect(passive.get("2.part2.4_balance_end_year")).toBe(45000);
    expect(total.get("1.part1.14_col_f")).toBe(
      (general.get("1.part1.14_col_f") as number) + (passive.get("1.part1.14_col_f") as number),
    );
    expect(total.get("1.part1.9_col_f")).toBe(-100000 - 70000);
    expect(total.get("2.part2.4_balance_end_year")).toBeUndefined();
  });

  it("the header comes from Form 5471's fact on every copy", () => {
    for (const index of [0, 1, 2]) {
      const values = copyValues(base.facts, index);
      expect(values.get("0.header.filer_name")).toBe("Aginor Brannholt");
      expect(values.get("0.header.filer_identifying_number")).toBe("400-00-5472");
      expect(values.get("0.header.foreign_corporation_name")).toBe(
        "Fjellvik Survey Instruments AS",
      );
      expect(values.get("0.header.reference_id_number")).toBe("FJELLVIK2019");
      expect(values.get("0.part1.check_missing_shareholder_info")).toBe(true);
    }
  });

  it("line b prints the sanctioned country only with code 901j", () => {
    const sanctioned = {
      ...answers.categories[0]!,
      code: "901j" as const,
      sanctionedCountryCode: "IR",
    };
    const facts = factsWith({ answers: { ...answers, categories: [sanctioned] } });
    expect(copyValues(facts, 0).get("0.header.b_sanctioned_country_code")).toBe("IR");
    expect(copyValues(base.facts, 0).get("0.header.b_sanctioned_country_code")).toBeUndefined();
  });

  it("two corporations: each one's copies print in the order of the Forms 5471, each with its own header", () => {
    const otherSlug = "nordkapp-optics";
    const other = { ...corporation, name: "Nordkapp Optics AS", referenceId: "NORDKAPP2021" };
    const otherAnswers = { categories: [{ ...answers.categories[1]! }] };
    const extra = (key: string, value: unknown): TaxFactRow => ({
      ...base.facts.find((fact) => fact.key === CORPORATION)!,
      id: `f-${key}`,
      key,
      value,
    });
    // Its own Schedule H (line 3: 5c(ii) 225,000) and Schedule R (line 9 column (f): 70,000), as the PAS copy above.
    const otherEarnings = {
      netIncomePerForeignBooks: 225000,
      adjustments: {},
      passiveCategory: 225000,
    };
    const otherDistributions = {
      distributions: [
        {
          date: "2025-06-30",
          money: 70000,
          parts: [
            { treatment: "ptep_section_959a", amount: 50000 },
            { treatment: "dividend_section_301c1", amount: 20000 },
          ],
        },
      ],
    };
    const facts = [
      ...base.facts,
      extra(makeForeignCorporationFactKey(otherSlug), other),
      extra(makeForeignCorporationScheduleJFactKey(otherSlug), otherAnswers),
      extra(makeForeignCorporationScheduleHFactKey(otherSlug), otherEarnings),
      extra(makeForeignCorporationDistributionsFactKey(otherSlug), otherDistributions),
    ];
    expect(spec.copies?.count(infoOf(facts))).toBe(4);
    const headers = [0, 1, 2, 3].map((index) => {
      const values = copyValues(facts, index);
      return [
        values.get("0.header.foreign_corporation_name"),
        values.get("0.header.a_separate_category_code"),
        values.get("0.part1.check_missing_shareholder_info"),
      ];
    });
    expect(headers).toEqual([
      ["Fjellvik Survey Instruments AS", "GEN", true],
      ["Fjellvik Survey Instruments AS", "PAS", true],
      ["Fjellvik Survey Instruments AS", "TOTAL", true],
      ["Nordkapp Optics AS", "PAS", undefined],
    ]);
    expect(copyValues(facts, 3).get("1.part1.14_col_f")).toBe(
      copyValues(base.facts, 1).get("1.part1.14_col_f"),
    );
    const waiting = facts.filter(
      (fact) => fact.key !== makeForeignCorporationScheduleJFactKey(otherSlug),
    );
    expect(evaluate(waiting).missing).toEqual([makeForeignCorporationScheduleJFactKey(otherSlug)]);
  });

  it("a code with no Schedule J (section 951A) is a gap on line a (::schedule-j::b02)", () => {
    const wrong = { ...answers.categories[0]!, code: "951A" as never };
    const facts = factsWith({ answers: { ...answers, categories: [wrong] } });
    const line = copyValues(facts, 0).get("0.header.a_separate_category_code") as {
      unsupported?: boolean;
    };
    expect(line.unsupported).toBe(true);
  });
});

describe("the answers it waits for", () => {
  it("no Schedule J answers: one copy with the header, blank lines, and the fact key missing", () => {
    const facts = factsWith({ answers: null });
    const { files, missing } = evaluate(facts);
    expect(files).toBe(true);
    expect(missing).toContain(SCHEDULE_J);
    const values = copyValues(facts, 0);
    expect(values.get("0.header.foreign_corporation_name")).toBe("Fjellvik Survey Instruments AS");
    expect(values.get("0.part1.14_col_a")).toBeUndefined();
    expect(values.get("1.part1.14_col_f")).toBeUndefined();
  });

  it("a 901j category without its country code waits for it", () => {
    const sanctioned = { ...answers.categories[0]!, code: "901j" as const };
    const { missing } = evaluate(factsWith({ answers: { ...answers, categories: [sanctioned] } }));
    expect(missing).toContain(SCHEDULE_J);
  });

  it("the stated answers wait for nothing", () => {
    expect(evaluate(base.facts).missing).toEqual([]);
  });
});

describe("no facts, nothing changes", () => {
  it("Schedule J's answers change no line of Form 1040, Schedule 1 or Form 5471", () => {
    const withJ = evaluate(base.facts);
    const withoutJ = evaluate(factsWith({ answers: null }));
    for (const [formId, id] of [
      ["form-1040", "line.11a"],
      ["form-1040", "line.24"],
      ["schedule-1", "0.line.8n"],
      ["form-5471", "5.schedule_i.1e_foreign_personal_holding_income"],
    ] as const) {
      expect(withJ.value(formId, id)).toBe(withoutJ.value(formId, id));
    }
  });
});

const SCHEDULE_H = makeForeignCorporationScheduleHFactKey(SLUG);
const SCHEDULE_R = makeForeignCorporationDistributionsFactKey(SLUG);

/* The facts with one fact's value replaced; null drops it. */
function withFact(facts: TaxFactRow[], key: string, value: unknown): TaxFactRow[] {
  return facts.flatMap((fact) => {
    if (fact.key !== key) return [fact];
    return value === null ? [] : [{ ...fact, value }];
  });
}

const earnings = base.facts.find((fact) => fact.key === SCHEDULE_H)!.value as {
  passiveCategory: number;
};

/* Line 3 stated on both categories, as a Category 1a filer with no Schedule H states it. */
const statedLine3 = {
  ...answers,
  categories: answers.categories.map((category) => ({
    ...category,
    lines: { ...category.lines, "3": { a: 1000 } },
  })),
};

describe("line 3 from separate Schedule H line 5c (irs-5471-inst-2025::sec::line-3-4::b01)", () => {
  it("each category's line 3, column (a), is its line 5c amount: 5c(i) 410,000 general, 5c(ii) 225,000 passive", () => {
    expect(copyValues(base.facts, 0).get("0.part1.3_col_a")).toBe(410000);
    expect(copyValues(base.facts, 1).get("0.part1.3_col_a")).toBe(225000);
    expect(copyValues(base.facts, 2).get("0.part1.3_col_a")).toBe(635000);
  });

  it("a stated line 3 is not read while Schedule H files", () => {
    const facts = factsWith({ answers: statedLine3 });
    expect(copyValues(facts, 0).get("0.part1.3_col_a")).toBe(410000);
  });

  it("Schedule H's split moves line 3 of both copies, and line 14 with it", () => {
    const facts = withFact(base.facts, SCHEDULE_H, { ...earnings, passiveCategory: 200000 });
    expect(copyValues(facts, 0).get("0.part1.3_col_a")).toBe(435000);
    expect(copyValues(facts, 1).get("0.part1.3_col_a")).toBe(200000);
    expect(copyValues(facts, 0).get("0.part1.14_col_a")).toBe(1432000 + 25000);
  });

  it("while Schedule H waits for its answers, line 3 and dependent totals (lines 7 and 14 col (a), col (f), and TOTAL) wait too", () => {
    const facts = withFact(base.facts, SCHEDULE_H, null);
    const general = copyValues(facts, 0);
    const total = copyValues(facts, 2);
    expect(general.get("0.part1.3_col_a")).toBeUndefined();
    expect(general.get("0.part1.7_col_a")).toBeUndefined();
    expect(general.get("1.part1.7_col_f")).toBeUndefined();
    expect(general.get("0.part1.14_col_a")).toBeUndefined();
    expect(general.get("1.part1.14_col_f")).toBeUndefined();
    expect(total.get("0.part1.7_col_a")).toBeUndefined();
    expect(total.get("1.part1.7_col_f")).toBeUndefined();
    expect(total.get("0.part1.14_col_a")).toBeUndefined();
    expect(total.get("1.part1.14_col_f")).toBeUndefined();
    // Columns independent of line 3 col (a) still compute.
    expect(general.get("0.part1.14_col_b")).toBeDefined();
    expect(evaluate(facts).missing).toEqual([]);
  });

  it("while Schedule H waits with an otherwise blank Schedule J, line 14 col (f) stays blank rather than printing 0", () => {
    const blankJ: ForeignCorporationScheduleJValue = { categories: [{ code: "GEN", lines: {} }] };
    const facts = withFact(withFact(factsWith({ answers: blankJ }), SCHEDULE_H, null), SCHEDULE_R, {
      distributions: [],
    });
    expect(copyValues(facts, 0).get("1.part1.14_col_f")).toBeUndefined();
  });

  it("an RBT category reports its line 3 gap even while Schedule H waits", () => {
    const reSourced = { ...answers.categories[0]!, code: "RBT GEN" as const };
    const facts = withFact(
      factsWith({ answers: { ...answers, categories: [...answers.categories, reSourced] } }),
      SCHEDULE_H,
      null,
    );
    const gap = (index: number) =>
      (copyValues(facts, index).get("0.part1.3_col_a") as { unsupported?: boolean })?.unsupported;
    expect([gap(0), gap(2)]).toEqual([true, true]);
    expect(copyValues(facts, 1).get("0.part1.3_col_a")).toBeUndefined();
  });

  it("no Schedule H for a Category 1a filer: the stated line 3 stays the source", () => {
    const facts = factsWith({ corporation: { categories: ["1a"] }, answers: statedLine3 });
    expect(copyValues(facts, 0).get("0.part1.3_col_a")).toBe(1000);
  });

  it("Schedule H decided off: the stated line 3 stays the source", () => {
    const decisions = [
      ...base.decisions,
      decision("decisions.scope.must_file_5471_schedule_h", false),
    ];
    const facts = factsWith({ answers: statedLine3 });
    expect(evaluate(facts, decisions).value(FORM, "0.part1.3_col_a")).toBe(1000);
  });

  it("an RBT category has no line 5c: its line 3 and its base category's are gaps", () => {
    const reSourced = { ...answers.categories[0]!, code: "RBT GEN" as const };
    const facts = factsWith({
      answers: { ...answers, categories: [...answers.categories, reSourced] },
    });
    const gap = (index: number) =>
      (copyValues(facts, index).get("0.part1.3_col_a") as { unsupported?: boolean }).unsupported;
    expect([gap(0), gap(2)]).toEqual([true, true]);
    expect(copyValues(facts, 1).get("0.part1.3_col_a")).toBe(225000);
  });
});

describe("line 9 column (f) and separate Schedule R column (d) (irs-5471-inst-2025::sec::line-9-3::b01)", () => {
  const isGapValue = (value: unknown) => (value as { unsupported?: boolean })?.unsupported === true;

  it("the TOTAL copy's line 9 column (f) is minus Schedule R's 170,000", () => {
    expect(copyValues(base.facts, 2).get("1.part1.9_col_f")).toBe(-170000);
  });

  it("a Schedule R total that differs from the stated line 9 cells is a gap on the TOTAL copy's lines 9(f) and 14(f)", () => {
    const fewer = {
      distributions: [
        {
          date: "2025-06-30",
          money: 150000,
          parts: [{ treatment: "dividend_section_301c1", amount: 150000 }],
        },
      ],
    };
    const facts = withFact(base.facts, SCHEDULE_R, fewer);
    expect(isGapValue(copyValues(facts, 2).get("1.part1.9_col_f"))).toBe(true);
    expect(isGapValue(copyValues(facts, 2).get("1.part1.14_col_f"))).toBe(true);
    expect(copyValues(facts, 0).get("1.part1.9_col_f")).toBe(-100000);
  });

  it("an unsettled Schedule R gap propagates to lines 9(f) and 14(f) of the TOTAL copy", () => {
    const unsettled = {
      distributions: [
        {
          date: "2025-06-30",
          money: 170000,
          parts: [{ treatment: "dividend_section_301c1", amount: 100000 }],
        },
      ],
    };
    const facts = withFact(base.facts, SCHEDULE_R, unsettled);
    expect(isGapValue(copyValues(facts, 2).get("1.part1.9_col_f"))).toBe(true);
    expect(isGapValue(copyValues(facts, 2).get("1.part1.14_col_f"))).toBe(true);
  });

  it("one category: its only copy is checked on lines 9(f) and 14(f)", () => {
    const facts = factsWith({ answers: { ...answers, categories: [answers.categories[0]!] } });
    expect(isGapValue(copyValues(facts, 0).get("1.part1.9_col_f"))).toBe(true);
    expect(isGapValue(copyValues(facts, 0).get("1.part1.14_col_f"))).toBe(true);
  });

  it("while Schedule R waits for its answers, lines 9(f) and 14(f) of the TOTAL copy wait", () => {
    const facts = withFact(base.facts, SCHEDULE_R, null);
    expect(copyValues(facts, 2).get("1.part1.9_col_f")).toBeUndefined();
    expect(copyValues(facts, 2).get("1.part1.14_col_f")).toBeUndefined();
  });

  it("no Schedule R for a Category 1a filer: column (f) adds the stated cells", () => {
    const facts = withFact(
      factsWith({ corporation: { categories: ["1a"] }, answers: statedLine3 }),
      SCHEDULE_R,
      null,
    );
    expect(copyValues(facts, 2).get("1.part1.9_col_f")).toBe(-170000);
  });
});
