/*
 * Schedule B (Form 1116) on a whole return: who files, the two copies, Form
 * 1116 line 10, the answers it asks for, the gaps, and the returns that have
 * no per-year answer (nothing changes). The synthetic ilyena scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  FOREIGN_TAX_CARRYOVER_KEYS,
  FOREIGN_TAX_CREDIT_KEYS,
  INTERNATIONAL_BOYCOTT_ATTRIBUTED_KEY,
  INTERNATIONAL_BOYCOTT_METHOD_KEY,
  INTERNATIONAL_BOYCOTT_REPORT_KEY,
  INTERNATIONAL_BOYCOTT_TAX_EFFECT_KEY,
  PRIOR_YEAR_KEYS,
  makeDividendFactKey,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { scheduleBCopy } from "../../../../src/federal/1116-schedule-b/schedule.js";
import { form1116Set } from "../../../../src/federal/1116/copies.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { galadScenario } from "../../../scenarios/synthetic/galad/index.js";
import { ilyenaScenario as base } from "../../../scenarios/synthetic/ilyena/index.js";
import { thomScenario } from "../../../scenarios/synthetic/thom/index.js";

const FORM = "form-1116-schedule-b";
const BY_YEAR = FOREIGN_TAX_CARRYOVER_KEYS.byYear;
const CARRYBACK = FOREIGN_TAX_CARRYOVER_KEYS.carryback;
const MUST_FILE = "decisions.scope.must_file_1116_schedule_b";

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

const row = (category: string, key: string, value: unknown): TaxFactRow => ({
  ...base.facts[0],
  id: `f-${key}`,
  category,
  key,
  value,
});

/* The base facts with each fact for a key replaced (undefined drops it) and extra facts added. */
function factsWith(changes: Record<string, unknown>, extra: TaxFactRow[] = []): TaxFactRow[] {
  const kept = base.facts
    .filter((fact) => !(fact.key in changes) || changes[fact.key] !== undefined)
    .map((fact) => (fact.key in changes ? { ...fact, value: changes[fact.key] } : fact));
  return [...kept, ...extra];
}

function evaluate(
  facts: TaxFactRow[],
  decisions: AIDecisionRow[] = base.decisions,
  scenario = base,
) {
  const result = evaluateScenario({
    filing: { id: "form-1116-schedule-b-test", taxYear: scenario.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const values: Record<string, unknown> = {};
  for (const form of result.forms.values()) {
    for (const each of form.fields) if (each.result.ok) values[each.fieldId] = each.result.value;
  }
  const form = result.forms.get(FORM);
  const field = (id: string) =>
    form?.fields.find((each) => each.fieldId === `${FORM}.${id}`)?.result;
  const value = (id: string) => {
    const found = field(id);
    return found?.ok ? found.value : undefined;
  };
  const set = form1116Set(values, result.filingInfo) as unknown as {
    copies: Array<Record<string, unknown>>;
  };
  const line10 = (category: string) =>
    set.copies.find((copy) => copy.category === category)?.line10;
  return {
    files: form?.mustFile.ok ? form.mustFile.value : undefined,
    field,
    value,
    values,
    info: result.filingInfo,
    missing: form?.missingInputs ?? [],
    line10,
    credit: values["form-1116.1.line.35_foreign_tax_credit"],
  };
}

describe("the ilyena return: two copies", () => {
  const run = evaluate(base.facts);

  it("files, one copy for each category with a per-year answer, passive first", () => {
    expect(run.files).toBe(true);
    const copies = run.info.form1116ScheduleB?.copies ?? [];
    expect(copies.map((copy) => copy.category)).toEqual(["passive", "general"]);
    expect(run.value("0.header.box_c_passive_category")).toBe(true);
    expect(run.value("0.header.box_d_general_category")).toBeUndefined();
    expect(run.value("0.header.calendar_year")).toBe("25");
  });

  it("Form 1116 line 10 is line 3 column (xiv) of each copy", () => {
    expect(run.value("1.line.3_adjusted_prior_year_carryover_col_xiv")).toBe(1620);
    expect(run.line10("passive")).toBe(1620);
    expect(run.line10("general")).toBe(2800);
  });

  it("the passive copy uses the excess limitation (line 23 less line 9), oldest year first", () => {
    expect(run.values["form-1116.1.line.27_credit_passive_category_income"]).toBe(1669);
    expect(run.value("1.line.4_carryover_used_current_year_col_xiv")).toBe(-(1669 - 380));
    expect(run.value("0.line.4_carryover_used_current_year_col_ii")).toBe(-350);
    expect(run.value("1.line.4_carryover_used_current_year_col_ix")).toBe(-589);
    expect(run.value("1.line.8_carryover_to_following_year_col_xiv")).toBe(331);
  });

  it("the general copy: the 10th year expires, line 6 is the excess foreign taxes, line 7 the stated carryback", () => {
    const general = scheduleBCopy(run.values, run.info, 1) as unknown as {
      current: Record<string, { years: unknown[]; current?: number }>;
    };
    expect(general.current.line5.years[0]).toBe(-700);
    expect(general.current.line6.current).toBe(12000 - 7020);
    expect(general.current.line7.current).toBe(0);
    expect(general.current.line8.current).toBe(4980);
  });

  it("asks nothing more", () => {
    expect(run.missing).toEqual([]);
  });
});

describe("no per-year answer: nothing changes", () => {
  const stated = factsWith({ [BY_YEAR.passive]: undefined, [BY_YEAR.general]: undefined }, [
    row("other", PRIOR_YEAR_KEYS.foreignTaxCarryoverPassive, 1620),
    row("other", PRIOR_YEAR_KEYS.foreignTaxCarryoverGeneral, 2800),
  ]);

  it("the one stated carryover gives Form 1116 the same line 10 and credit, and Schedule B does not file", () => {
    const run = evaluate(stated);
    expect(run.files).toBe(false);
    expect(run.line10("passive")).toBe(1620);
    expect(run.line10("general")).toBe(2800);
    expect(run.credit).toBe(evaluate(base.facts).credit);
  });

  it("galad and thom (one stated carryover each) file no Schedule B", () => {
    for (const scenario of [galadScenario, thomScenario]) {
      const run = evaluate(scenario.facts, scenario.decisions, scenario);
      expect(run.files).toBe(false);
      expect(run.missing).toEqual([]);
    }
  });

  it("with no answer at all, Form 1116 asks for the one stated carryover", () => {
    const run = evaluate(factsWith({ [BY_YEAR.passive]: undefined, [BY_YEAR.general]: undefined }));
    expect(run.files).toBe(false);
    expect(run.line10("passive")).toBeUndefined();
  });
});

describe("the decision", () => {
  it("false: no Schedule B, and Form 1116 line 10 still takes the per-year total", () => {
    const run = evaluate(base.facts, [...base.decisions, decision(MUST_FILE, false)]);
    expect(run.files).toBe(false);
    expect(run.line10("passive")).toBe(1620);
  });

  it("true with a stated carryover of 0: every year is 0, and the carryback is asked", () => {
    const facts = factsWith({ [BY_YEAR.general]: undefined, [CARRYBACK.general]: undefined }, [
      row("other", PRIOR_YEAR_KEYS.foreignTaxCarryoverGeneral, 0),
    ]);
    const run = evaluate(facts, [...base.decisions, decision(MUST_FILE, true)]);
    expect(run.info.form1116ScheduleB?.copies.map((copy) => copy.category)).toEqual([
      "passive",
      "general",
    ]);
    expect(run.missing).toEqual([CARRYBACK.general]);
    const general = scheduleBCopy(run.values, run.info, 1) as {
      prior: { line3: { years: number[] } };
    };
    expect(general.prior.line3.years.every((amount) => amount === 0)).toBe(true);
  });

  it("true with a stated carryover above 0 and no per-year answer: the per-year answer is asked", () => {
    const facts = factsWith({ [BY_YEAR.general]: undefined }, [
      row("other", PRIOR_YEAR_KEYS.foreignTaxCarryoverGeneral, 2800),
    ]);
    const run = evaluate(facts, [...base.decisions, decision(MUST_FILE, true)]);
    expect(run.missing).toEqual([BY_YEAR.general]);
  });
});

describe("answers that wait or cannot be read", () => {
  it("a missing carryback is asked, and lines 4 to 8 wait", () => {
    const run = evaluate(factsWith({ [CARRYBACK.passive]: undefined }));
    expect(run.missing).toEqual([CARRYBACK.passive]);
    expect(run.value("1.line.3_adjusted_prior_year_carryover_col_xiv")).toBe(1620);
    expect(run.value("1.line.4_carryover_used_current_year_col_xiv")).toBeUndefined();
  });

  it("an answer that is not well formed is a gap on Schedule B and propagates to Form 1116 line 10+ (1116-schedule-b-F3)", () => {
    const run = evaluate(factsWith({ [BY_YEAR.passive]: { carryover: { "2010": 50 } } }));
    expect(run.files).toBe(true);
    expect(run.field("0.line.1_prior_year_carryover_col_i")).toMatchObject({ unsupported: true });
    expect(run.line10("passive")).toMatchObject({ unsupported: true });
  });

  it("a Schedule B gap (more than five other adjustments) blocks fallback to the single-amount carryover on Form 1116 (1116-schedule-b-F3)", () => {
    const six = Array.from({ length: 6 }, (_, i) => ({
      description: `adj ${i + 1}`,
      amounts: { "2020": 10 },
    }));
    const facts = factsWith(
      { [BY_YEAR.passive]: { carryover: { "2020": 100 }, otherAdjustments: six } },
      [row("other", PRIOR_YEAR_KEYS.foreignTaxCarryoverPassive, 0)],
    );
    const run = evaluate(facts);
    expect(run.files).toBe(true);
    expect(run.field("0.line.1_prior_year_carryover_col_i")).toMatchObject({ unsupported: true });
    expect(run.line10("passive")).toMatchObject({ unsupported: true });
  });

  it("a Schedule B gap (negative carryover on line 3) blocks fallback to the single-amount carryover on Form 1116 (1116-schedule-b-F3)", () => {
    const facts = factsWith(
      {
        [BY_YEAR.passive]: {
          carryover: { "2020": 50 },
          redeterminations: { "2020": -80 },
        },
      },
      [row("other", PRIOR_YEAR_KEYS.foreignTaxCarryoverPassive, 0)],
    );
    const run = evaluate(facts);
    expect(run.files).toBe(true);
    expect(run.field("0.line.1_prior_year_carryover_col_i")).toMatchObject({ unsupported: true });
    expect(run.line10("passive")).toMatchObject({ unsupported: true });
  });

  it("a Form 5713 boycott gap propagates to Schedule B lines 4 to 8 while lines 1 to 3 remain figured (1116-schedule-b-F4)", () => {
    const boycottReport = row("foreign", INTERNATIONAL_BOYCOTT_REPORT_KEY, {
      serviceCenter: "e-file",
      ownsIcDiscStock: false,
      controlsCorporation: false,
      entities: [],
      operations: [
        {
          id: "op-1",
          table: "listed_israel",
          country: "Kuwait",
          person: "taxpayer",
          activityCode: "541330",
          activityDescription: "Engineering",
        },
      ],
      requests: [
        {
          country: "Kuwait",
          person: "taxpayer",
          activityCode: "541330",
          activityDescription: "Engineering",
          code: "01",
          requests: 1,
          agreements: 1,
        },
      ],
    });
    const run = evaluate(factsWith({}, [boycottReport]));
    expect(run.info.foreignTax?.boycottGap).toBeDefined();
    expect(run.value("1.line.3_adjusted_prior_year_carryover_col_xiv")).toBe(1620);
    expect(run.field("1.line.4_carryover_used_current_year_col_xiv")).toMatchObject({
      unsupported: true,
    });
    expect(run.field("1.line.8_carryover_to_following_year_col_xiv")).toMatchObject({
      unsupported: true,
    });
  });

  it("a Form 5713 specific-attribution boycott reduction on Form 1116 line 12 reduces current-year taxes on Schedule B (1116-schedule-b-F1)", () => {
    const boycottFacts = [
      row("foreign", INTERNATIONAL_BOYCOTT_REPORT_KEY, {
        serviceCenter: "e-file",
        ownsIcDiscStock: false,
        controlsCorporation: false,
        entities: [],
        operations: [
          {
            id: "op-1",
            table: "listed_israel",
            country: "Kuwait",
            person: "taxpayer",
            activityCode: "541330",
            activityDescription: "Engineering",
          },
        ],
        requests: [
          {
            country: "Kuwait",
            person: "taxpayer",
            activityCode: "541330",
            activityDescription: "Engineering",
            code: "01",
            requests: 1,
            agreements: 1,
          },
        ],
      }),
      row("foreign", INTERNATIONAL_BOYCOTT_METHOD_KEY, "specific_attribution"),
      row("foreign", INTERNATIONAL_BOYCOTT_ATTRIBUTED_KEY, {
        operations: [
          {
            operationId: "op-1",
            boycottOperation: true,
            foreignTaxes: 1100,
          },
        ],
      }),
      row("foreign", INTERNATIONAL_BOYCOTT_TAX_EFFECT_KEY, {
        attributableForeignTaxes: { passive: 100, general: 1000 },
      }),
    ];
    const run = evaluate(factsWith({}, boycottFacts));
    /*
     * Passive copy: line 9 = 380, line 12 = 100 -> creditable current-year taxes = 280.
     * With line 23 = 1,669, excess limitation = 1,669 - 280 = 1,389 (not 1,189),
     * so line 4 col (xiv) = -1,389 and line 8 col (xiv) = 1,620 - 1,389 = 231.
     */
    expect(run.value("1.line.4_carryover_used_current_year_col_xiv")).toBe(-1389);
    expect(run.value("1.line.8_carryover_to_following_year_col_xiv")).toBe(231);
    /*
     * General copy: line 9 = 12,000, line 12 = 1,000 -> creditable current-year taxes = 11,000.
     * With line 23 = 7,020, excess foreign taxes (line 6) = 11,000 - 7,020 = 3,980 (not 5,980).
     */
    const general = scheduleBCopy(run.values, run.info, 1) as unknown as {
      current: Record<string, { current?: number }>;
    };
    expect(general.current.line6.current).toBe(3980);
    expect(general.current.line8.current).toBe(3980);
  });

  it("a stated carryback above line 6 is a gap on lines 4 to 8", () => {
    const run = evaluate(factsWith({ [CARRYBACK.passive]: 50 }));
    expect(run.field("1.line.8_carryover_to_following_year_col_xiv")).toMatchObject({
      unsupported: true,
    });
  });

  it("a carryback to a 2024 that had no excess limitation left is a gap (line-7::b01)", () => {
    // The general copy carries 2015, 2018 and 2023 past 2024, so 2024's limit was used up.
    const run = evaluate(factsWith({ [CARRYBACK.general]: 1000 }));
    const general = scheduleBCopy(run.values, run.info, 1) as { current: unknown };
    expect(general.current).toMatchObject({ unsupported: true });
    expect(run.line10("general")).toBe(2800);
  });

  it("a carryback to a 2024 with nothing carried past it: line 7 takes it off line 8", () => {
    const facts = factsWith({ [BY_YEAR.general]: { carryover: {} }, [CARRYBACK.general]: 1000 });
    const run = evaluate(facts);
    const general = scheduleBCopy(run.values, run.info, 1) as unknown as {
      current: Record<string, { current?: number }>;
    };
    expect(general.current.line7.current).toBe(-1000);
    expect(general.current.line8.current).toBe(12000 - 7020 - 1000);
  });
});

describe("the election", () => {
  const smallDividend = row("investment_income", makeDividendFactKey("tiny-fund"), {
    payerName: "Tiny Fund",
    box1a: 2000,
    box1b: 0,
    box7: 100,
  });
  // The creditability answer stays: Form 1116 asks it (law audit 1116-F11).
  const keep = (fact: TaxFactRow) =>
    fact.key === FOREIGN_TAX_CREDIT_KEYS.someTaxNotCreditable ||
    (fact.category !== "foreign" && !fact.key.startsWith("account."));
  const onlyDividend = base.facts.filter(keep).concat(smallDividend);

  it("applies with no carryover, so no Form 1116 and no Schedule B", () => {
    const run = evaluate([
      ...onlyDividend,
      row("other", PRIOR_YEAR_KEYS.foreignTaxCarryoverPassive, 0),
    ]);
    expect(run.info.foreignTax?.election).toBe(true);
    expect(run.files).toBe(false);
  });

  it("does not apply with a per-year carryover above 0: Form 1116 and Schedule B file", () => {
    const passive = base.facts.filter(
      (fact) =>
        fact.key.startsWith("prior_year.foreign_tax_carryover_by_year_passive") ||
        fact.key === CARRYBACK.passive,
    );
    const run = evaluate([...onlyDividend, ...passive]);
    expect(run.info.foreignTax?.election).toBe(false);
    expect(run.files).toBe(true);
    expect(run.line10("passive")).toBe(1620);
  });

  it("does not apply when the per-year carryover is a gap (1116-schedule-b-F3)", () => {
    const six = Array.from({ length: 6 }, (_, i) => ({
      description: `adj ${i + 1}`,
      amounts: { "2020": 10 },
    }));
    const run = evaluate([
      ...onlyDividend,
      row("foreign", BY_YEAR.passive, { carryover: { "2020": 1000 }, otherAdjustments: six }),
      row("foreign", CARRYBACK.passive, 0),
    ]);
    expect(run.info.foreignTax?.election).toBe(false);
    expect(run.files).toBe(true);
    expect(run.field("0.line.1_prior_year_carryover_col_i")).toMatchObject({ unsupported: true });
    expect(run.line10("passive")).toMatchObject({ unsupported: true });
  });

  it("does not apply when the per-year carryover is malformed or negative on line 3 (1116-schedule-b-F3)", () => {
    for (const badCarryover of [
      { carryover: { "2010": 50 } },
      { carryover: { "2020": 50 }, redeterminations: { "2020": -80 } },
    ]) {
      const run = evaluate([
        ...onlyDividend,
        row("foreign", BY_YEAR.passive, badCarryover),
        row("foreign", CARRYBACK.passive, 0),
      ]);
      expect(run.info.foreignTax?.election).toBe(false);
      expect(run.files).toBe(true);
      expect(run.field("0.line.1_prior_year_carryover_col_i")).toMatchObject({ unsupported: true });
      expect(run.line10("passive")).toMatchObject({ unsupported: true });
    }
  });
});
