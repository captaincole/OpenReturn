/*
 * Schedule Q (Form 5471) on a whole return: who files, the copies, the
 * answers it waits for, the gaps it names, and that it changes no other
 * form. The synthetic naean scenario is the base.
 */

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  makeForeignCorporationFactKey,
  makeForeignCorporationScheduleQFactKey,
  type ForeignCorporationFactValue,
  type ForeignCorporationScheduleQFactValue,
  type ScheduleQStated,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { headerBindings } from "../../../../src/federal/5471-schedule-q/headerBindings.js";
import { rowBindings } from "../../../../src/federal/5471-schedule-q/rowBindings.js";
import { form5471ScheduleQSpec } from "../../../../src/federal/5471-schedule-q/spec.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { naeanScenario as base } from "../../../scenarios/synthetic/naean/index.js";

const FORM = "form-5471-schedule-q";
const CORPORATION = makeForeignCorporationFactKey("harrowgate-instruments");
const SCHEDULE_Q = makeForeignCorporationScheduleQFactKey("harrowgate-instruments");
const corporation = base.facts.find((fact) => fact.key === CORPORATION)!
  .value as ForeignCorporationFactValue;

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

/* The base facts with the corporation changed and the Schedule Q fact replaced (undefined drops it). */
function factsWith(
  scheduleQ: ForeignCorporationScheduleQFactValue | undefined,
  change: Partial<ForeignCorporationFactValue> = {},
): TaxFactRow[] {
  return base.facts
    .filter((fact) => fact.key !== SCHEDULE_Q || scheduleQ !== undefined)
    .map((fact) => {
      if (fact.key === SCHEDULE_Q) return { ...fact, value: scheduleQ };
      if (fact.key === CORPORATION) return { ...fact, value: { ...corporation, ...change } };
      return fact;
    });
}

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "schedule-q-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const form = (formId: string) => result.forms.get(formId);
  const mustFile = form(FORM)?.mustFile;
  const files = mustFile?.ok ? mustFile.value : undefined;
  const field = (id: string) =>
    form(FORM)?.fields.find((each) => each.fieldId === `${FORM}.${id}`)?.result;
  const value = (id: string) => {
    const found = field(id);
    return found?.ok ? found.value : undefined;
  };
  const isGap = (id: string) =>
    (field(id) as { unsupported?: boolean } | undefined)?.unsupported === true;
  return { result, form, files, field, value, isGap, missing: form(FORM)?.missingInputs ?? [] };
}

const statedOf = (facts: TaxFactRow[]) =>
  (facts.find((fact) => fact.key === SCHEDULE_Q)!.value as ForeignCorporationScheduleQFactValue)
    .schedules;
const [general, passive] = statedOf(base.facts) as [ScheduleQStated, ScheduleQStated];

describe("who files", () => {
  it("a Category 5b filer completes Schedule Q (the chart, irs-5471-inst-2025::sec::schedule-a::b01)", () => {
    expect(evaluate(base.facts).files).toBe(true);
  });

  it.each([["4"], ["5a"]] as const)("so does a Category %s filer", (category) => {
    expect(evaluate(factsWith(undefined, { categories: [category] })).files).toBe(true);
  });

  it.each([["1a"], ["3"], ["5c"]] as const)("a Category %s filer alone does not", (category) => {
    expect(evaluate(factsWith(undefined, { categories: [category] })).files).toBe(false);
  });

  it("a dormant corporation's summary filing completes page 1 only", () => {
    expect(evaluate(factsWith(undefined, { dormantSummaryFiling: true })).files).toBe(false);
  });

  it("no foreign corporation, no Schedule Q", () => {
    const facts = base.facts.filter((fact) => !fact.key.startsWith("foreign_corporation."));
    expect(evaluate(facts).files).toBe(false);
  });

  it("the decision that Form 5471 does not file turns Schedule Q off", () => {
    const decisions = [...base.decisions, decision("decisions.scope.must_file_5471", false)];
    expect(evaluate(base.facts, decisions).files).toBe(false);
  });

  it("the explicit decision wins", () => {
    const decisions = [
      ...base.decisions,
      decision("decisions.scope.must_file_5471_schedule_q", false),
    ];
    expect(evaluate(base.facts, decisions).files).toBe(false);
  });
});

describe("copies (irs-5471-inst-2025::sec::codes-for-categories-of-income::b01)", () => {
  const info = evaluate(base.facts).result.filingInfo;

  it("prints each stated Schedule Q, then TOTAL with two categories", () => {
    expect(form5471ScheduleQSpec.copies?.count(info)).toBe(3);
    const codes = [0, 1, 2].map(
      (index) =>
        form5471ScheduleQSpec.copies?.select(info, index)?.form5471ScheduleQ?.copies[index]?.header
          ?.categoryCode,
    );
    expect(codes).toEqual(["GEN", "PAS", "TOTAL"]);
  });

  it("one category with two sources prints no TOTAL", () => {
    const us: ScheduleQStated = { ...general, source: "us" };
    const facts = factsWith({ schedules: [general, us] });
    expect(form5471ScheduleQSpec.copies?.count(evaluate(facts).result.filingInfo)).toBe(2);
  });

  it("TOTAL checks both line D boxes when it adds both sources, and leaves lines B and C blank", () => {
    const facts = factsWith({ schedules: [general, { ...passive, source: "us" }] });
    const total = evaluate(facts).result.filingInfo.form5471ScheduleQ?.copies[2]?.header;
    expect(total).toMatchObject({ categoryCode: "TOTAL", usSource: true, foreignSource: true });
    expect(total?.passiveGroupingCode).toBeUndefined();
  });

  it("the second copy prints the passive Schedule Q with its grouping code", () => {
    const facts = base.facts;
    const evaluated = evaluate(facts).result;
    const second = form5471ScheduleQSpec.copies?.select(evaluated.filingInfo, 1);
    expect(second?.form5471ScheduleQ?.copies[1]?.header).toMatchObject({
      categoryCode: "PAS",
      passiveGroupingCode: "iv",
    });
  });
});

describe("the first copy", () => {
  const { value } = evaluate(base.facts);

  it("takes the header from the corporation's Form 5471 fact", () => {
    expect(value("0.header.filer_name")).toBe("Naean Corrowfield");
    expect(value("0.header.foreign_corporation_name")).toBe("Harrowgate Instruments Limited");
    expect(value("0.header.reference_id_number")).toBe("HARROWGATE2021");
    expect(value("0.header.a_category_code")).toBe("GEN");
    expect(value("0.header.d_foreign_source_income")).toBe(true);
    expect(value("0.header.d_us_source_income")).toBeUndefined();
  });

  it("checks column (xiv) on the high-tax unit and leaves it out of line 1g", () => {
    expect(value("3.line.1g_1_col_xiv")).toBe(true);
    expect(value("3.line.1g_2_col_xiv")).toBeUndefined();
    expect(value("2.line.1g_col_ii")).toBe(240000);
  });
});

describe("answers it waits for", () => {
  it("a required Schedule Q with no fact prints the header names and lists the fact", () => {
    const { missing, value } = evaluate(factsWith(undefined));
    expect(missing).toEqual([SCHEDULE_Q]);
    expect(value("0.header.foreign_corporation_name")).toBe("Harrowgate Instruments Limited");
    expect(value("0.header.a_category_code")).toBeUndefined();
    expect(value("2.line.5_col_ii")).toBeUndefined();
  });

  it("an empty list is an answer still missing", () => {
    expect(evaluate(factsWith({ schedules: [] })).missing).toEqual([SCHEDULE_Q]);
  });

  it("a passive Schedule Q without its grouping code waits (line B)", () => {
    const facts = factsWith({ schedules: [{ ...passive, passiveGroupingCode: undefined }] });
    expect(evaluate(facts).missing).toEqual([SCHEDULE_Q]);
  });

  it("a 901j Schedule Q without its country waits (line C)", () => {
    const facts = factsWith({ schedules: [{ ...general, categoryCode: "901j" }] });
    expect(evaluate(facts).missing).toEqual([SCHEDULE_Q]);
  });

  it("nothing waits when every answer is stated", () => {
    expect(evaluate(base.facts).missing).toEqual([]);
  });
});

describe("gaps", () => {
  it("a third unit makes row (2) a gap; the total still adds all three (::computer-generated-schedule-q::b01)", () => {
    const units = general.subpartFUnits!.foreignBaseCompanySales!;
    const third = { ...units[1]!, unitName: "Harrowgate Leeds office", countryCode: "UK" };
    const facts = factsWith({
      schedules: [{ ...general, subpartFUnits: { foreignBaseCompanySales: [...units, third] } }],
    });
    const { isGap, value } = evaluate(facts);
    expect(isGap("2.line.1g_2_unit_name")).toBe(true);
    expect(isGap("3.line.1g_2_col_xvi")).toBe(true);
    expect(value("2.line.1g_1_unit_name")).toBe("Harrowgate Instruments Limited");
    expect(value("2.line.1g_col_ii")).toBe(480000);
  });

  it("a TOTAL row that adds two countries names the gap in its one country code cell", () => {
    const boycott = { countryCode: "FR", grossIncome: 500 };
    const facts = factsWith({
      schedules: [general, { ...passive, internationalBoycottIncome: boycott }],
    });
    const evaluated = evaluate(facts).result;
    const total = form5471ScheduleQSpec.copies?.select(evaluated.filingInfo, 2);
    const fn = rowBindings["2.line.1k_col_i"]!;
    const result = fn({} as never, total!) as { unsupported?: boolean };
    expect(result.unsupported).toBe(true);
  });

  it("line 1m col (i) on a 901j schedule falls back on empty string, reports a gap on conflict with line C, and never leaks sanctionedCountryCode onto a GEN schedule", () => {
    const emptyRowCode = evaluate(
      factsWith({
        schedules: [
          {
            categoryCode: "901j",
            source: "foreign",
            sanctionedCountryCode: "SY",
            section901jIncome: { countryCode: "", grossIncome: 100 },
          },
        ],
      }),
    );
    expect(emptyRowCode.value("2.line.1m_col_i")).toBe("SY");

    const conflicting = evaluate(
      factsWith({
        schedules: [
          {
            categoryCode: "901j",
            source: "foreign",
            sanctionedCountryCode: "SY",
            section901jIncome: { countryCode: "IR", grossIncome: 100 },
          },
        ],
      }),
    );
    expect(conflicting.isGap("2.line.1m_col_i")).toBe(true);

    const non901j = evaluate(
      factsWith({
        schedules: [
          {
            ...general,
            sanctionedCountryCode: "SY",
            section901jIncome: { grossIncome: 100 },
          },
        ],
      }),
    );
    expect(non901j.value("2.line.1m_col_i")).toBeUndefined();
  });
});

describe("every field of the catalog has a rule", () => {
  it("binds each catalog field once, and nothing else", () => {
    const path = resolve(__dirname, "../../../../src/federal/5471-schedule-q/catalog.json");
    const catalog = JSON.parse(readFileSync(path, "utf8")) as {
      fields: Array<{ fieldId: string }>;
    };
    const ids = catalog.fields.map((field) => field.fieldId.slice(`${FORM}.`.length)).sort();
    const bound = Object.keys({ ...headerBindings, ...rowBindings }).sort();
    expect(bound).toEqual(ids);
  });
});

describe("no Schedule Q facts, nothing changes", () => {
  it("Form 1040, Schedule 1 and Form 5471 are the same without the Schedule Q fact", () => {
    const withQ = evaluate(base.facts);
    const withoutQ = evaluate(factsWith(undefined));
    for (const formId of ["form-1040", "schedule-1", "form-5471"]) {
      const values = (run: typeof withQ) =>
        run.form(formId)?.fields.map((field) => [field.fieldId, JSON.stringify(field.result)]);
      expect(values(withoutQ)).toEqual(values(withQ));
    }
  });
});
