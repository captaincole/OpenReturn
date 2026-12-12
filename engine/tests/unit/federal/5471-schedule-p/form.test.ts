/*
 * Schedule P (Form 5471) on a whole return: who files, the copies (one per
 * separate category and a TOTAL one), the header, the answers it waits for,
 * the gaps, and the section 986(c) gain that Form 5471 Schedule I line 6
 * reports. The synthetic breane scenario is the base; the golden run checks
 * copy 0 only, and this file checks the others.
 */

import { beforeAll, describe, expect, it } from "vitest";
import { loadFromFixtures, type Catalog } from "../../../../src/catalog.js";
import { evaluateForm, bindingKind as registeredBindingKind } from "../../../../src/engine.js";
import {
  makeForeignCorporationDistributionsFactKey,
  makeForeignCorporationFactKey,
  makeForeignCorporationScheduleJFactKey,
  makeForeignCorporationSchedulePFactKey,
  type ForeignCorporationDistributionsFactValue,
  type ForeignCorporationFactValue,
  type ForeignCorporationScheduleJValue,
  type ForeignCorporationSchedulePFactValue,
  type SchedulePCategory,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { schedulePExchangeGainOf } from "../../../../src/federal/5471-schedule-p/resolveInfo.js";
import { resolveFilingInfo, type FilingInfo } from "../../../../src/filingInfo.js";
import { bindingKind, evaluateScenario } from "../../../../src/index.js";
import { getFormSpec } from "../../../../src/registry.js";
import { makeDecisionsView, makeFactsView } from "../../../../src/types.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { catalogPath } from "../../../helpers/formPaths.js";
import { breaneScenario as base } from "../../../scenarios/synthetic/breane/index.js";
import { wrenScenario } from "../../../scenarios/synthetic/wren/index.js";

const FORM = "form-5471-schedule-p";
const SLUG = "harrowgate-timber";
const MAIN = makeForeignCorporationFactKey(SLUG);
const PART = makeForeignCorporationSchedulePFactKey(SLUG);
const spec = getFormSpec(FORM);
const corporation = base.facts.find((fact) => fact.key === MAIN)!
  .value as ForeignCorporationFactValue;
const scheduleP = base.facts.find((fact) => fact.key === PART)!
  .value as ForeignCorporationSchedulePFactValue;
let catalog: Catalog;

/* Registering every form takes long on a busy machine: the hook does it once, with its own time limit. */
const REGISTER_TIMEOUT_MS = 180_000;

beforeAll(async () => {
  spec.register?.();
  catalog = await loadFromFixtures([catalogPath(spec)]);
  bindingKind(`${FORM}.0.header.filer_name`);
}, REGISTER_TIMEOUT_MS);

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

/* The base facts with the corporation and its Schedule P replaced (null drops the Schedule P fact). */
function factsWith(
  main: Partial<ForeignCorporationFactValue>,
  part: ForeignCorporationSchedulePFactValue | null = scheduleP,
): TaxFactRow[] {
  return base.facts
    .filter((fact) => fact.key !== PART || part !== null)
    .map((fact) => {
      if (fact.key === MAIN) return { ...fact, value: { ...corporation, ...main } };
      if (fact.key === PART) return { ...fact, value: part };
      return fact;
    });
}

const withCategories = (...categories: SchedulePCategory[]) => factsWith({}, { categories });
const general = scheduleP.categories[0]!;

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "schedule-p-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const form = result.forms.get(FORM);
  const field = (id: string) =>
    form?.fields.find((each) => each.fieldId === `${FORM}.${id}`)?.result;
  const value = (id: string) => {
    const found = field(id);
    return found?.ok ? found.value : undefined;
  };
  return {
    files: form?.mustFile.ok ? form.mustFile.value : undefined,
    field,
    value,
    missing: form?.missingInputs ?? [],
    info: result.filingInfo as FilingInfo,
    other: (formId: string, id: string) => {
      const found = result.forms
        .get(formId)
        ?.fields.find((each) => each.fieldId === `${formId}.${id}`);
      return found?.result.ok ? found.result.value : undefined;
    },
  };
}

function infoOf(facts: TaxFactRow[]): FilingInfo {
  return resolveFilingInfo({
    facts: facts.map(({ key, value, category }) => ({ key, value, category })),
    decisions: base.decisions.map(({ decisionKey, decision }) => ({ decisionKey, decision })),
  });
}

/* One printed copy's values by field key; a blank line is undefined, a gap keeps its result. */
function copyValues(facts: TaxFactRow[], index: number): Map<string, unknown> {
  const info = infoOf(facts);
  const form = evaluateForm(
    FORM,
    {
      taxYear: base.taxYear,
      facts: makeFactsView(facts),
      decisions: makeDecisionsView(base.decisions),
      filingInfo: spec.copies?.select(info, index),
    },
    catalog,
  );
  return new Map(
    form.fields.map((each) => [
      each.fieldId.slice(FORM.length + 1),
      each.result.ok ? each.result.value : isGap(each.result) ? each.result : undefined,
    ]),
  );
}

const isGap = (result: unknown) =>
  (result as { unsupported?: boolean } | undefined)?.unsupported === true;

describe("every field has a rule", () => {
  it("each of the 317 catalog fields is bound", () => {
    const fields = catalog.getFields(FORM);
    expect(fields.length).toBe(317);
    // The hook registered every form; this lookup reads the registered bindings only.
    const unbound = fields.filter((each) => registeredBindingKind(each.fieldId) !== "binding");
    expect(unbound.map((each) => each.fieldId)).toEqual([]);
  });
});

describe("who files", () => {
  it("a Category 4 and 5a filer's Form 5471 files Schedule P (irs-5471-inst-2025::sec::schedule-p::b01)", () => {
    const { files, missing } = evaluate(base.facts);
    expect(files).toBe(true);
    expect(missing).toEqual([]);
  });

  it("another person in item H attaches their own Schedule P to their own return: the filer's prints as is (additional-filing-exceptions::b02; 5471-F7)", () => {
    const otherFilers = [
      {
        name: "Bryn Harrow",
        address: "Seattle, WA",
        identifyingNumber: "400-00-9999",
        shareholder: true,
      },
    ];
    const { files, field, value } = evaluate(factsWith({ categories: ["1a"], otherFilers }));
    expect(files).toBe(true);
    expect(isGap(field("0.header.shareholder_name"))).toBe(false);
    expect(value("0.header.shareholder_name")).toBe(value("0.header.filer_name"));
  });

  it("a withoutCopy corporation carrying Schedule P data files Schedule P with an unsupported() guard (5471-F7)", () => {
    const { files, field } = evaluate(factsWith({ categories: [] }));
    expect(files).toBe(true);
    expect(isGap(field("0.header.shareholder_name"))).toBe(true);
  });

  it.each([["1a"], ["1b"], ["5b"]])("Category %s files it", (category) => {
    expect(evaluate(factsWith({ categories: [category as "1a"] })).files).toBe(true);
  });

  it.each([["3"], ["1c"], ["2"], ["5c"]])("Category %s alone does not", (category) => {
    expect(evaluate(factsWith({ categories: [category as "3"] })).files).toBe(false);
  });

  it("a dormant corporation's summary filing is page 1 only, with no Schedule P", () => {
    expect(evaluate(factsWith({ dormantSummaryFiling: true })).files).toBe(false);
  });

  it("the explicit decision still wins", () => {
    const decisions = [
      ...base.decisions,
      decision("decisions.scope.must_file_5471_schedule_p", false),
    ];
    expect(evaluate(base.facts, decisions).files).toBe(false);
  });

  it("no foreign corporation, nothing changes: wren files no Schedule P and has no slot", () => {
    const result = evaluateScenario({
      filing: { id: "wren", taxYear: wrenScenario.taxYear },
      facts: wrenScenario.facts,
      decisions: wrenScenario.decisions,
      authEmail: null,
    });
    const form = result.forms.get(FORM);
    expect(form?.mustFile.ok && form.mustFile.value).toBe(false);
    expect((result.filingInfo as FilingInfo).form5471ScheduleP).toBeUndefined();
  });
});

describe("the answers it waits for", () => {
  it("a required Schedule P with no fact: lines blank, the fact key missing", () => {
    const { files, missing, value } = evaluate(factsWith({}, null));
    expect(files).toBe(true);
    expect(missing).toEqual([PART]);
    expect(value("0.header.foreign_corporation_name")).toBe("Harrowgate Timber Products Ltd");
    expect(value("0.header.a_separate_category_code")).toBeUndefined();
    expect(value("3.part2.12_col_k")).toBeUndefined();
  });

  it("a fact with no category waits", () => {
    expect(evaluate(withCategories()).missing).toEqual([PART]);
  });

  it("a distribution out of a section 965(a) group waits for the section 965 amounts", () => {
    const { missing, info } = evaluate(withCategories({ ...general, section965: undefined }));
    expect(missing).toEqual([PART]);
    expect(schedulePExchangeGainOf(info, SLUG)).toBeUndefined();
  });

  it("a distribution with no calendar date waits", () => {
    const distributions = [{ ...general.distributions![0]!, date: "06/30/2025" }];
    expect(evaluate(withCategories({ ...general, distributions })).missing).toEqual([PART]);
  });

  it("code 901j waits for line b, and prints it once stated", () => {
    const sanctioned = { ...general, code: "901j" as const };
    expect(evaluate(withCategories(sanctioned)).missing).toEqual([PART]);
    const stated = evaluate(withCategories({ ...sanctioned, sanctionedCountry: "IR" }));
    expect(stated.missing).toEqual([]);
    expect(stated.value("0.header.b_sanctioned_country_code")).toBe("IR");
  });

  it("line b stays blank for any other code", () => {
    const other = evaluate(withCategories({ ...general, sanctionedCountry: "IR" }));
    expect(other.value("0.header.b_sanctioned_country_code")).toBeUndefined();
  });
});

describe("the copies", () => {
  it("two categories print three Schedules P: GEN, PAS and TOTAL (irs-5471-inst-2025::sec::schedule-p::b05)", () => {
    expect(spec.copies?.count(infoOf(base.facts))).toBe(3);
    expect(copyValues(base.facts, 0).get("0.header.a_separate_category_code")).toBe("GEN");
    const passive = copyValues(base.facts, 1);
    expect(passive.get("0.header.a_separate_category_code")).toBe("PAS");
    expect(passive.get("1.part1.12_col_j")).toBe(15000 + 16000);
    expect(passive.get("0.part1.12_col_c")).toBe(0);
    expect(passive.get("2.part2.8_col_c")).toBe(-2560);
    expect(passive.get("0.header.filer_name")).toBe("Breane Callowmere");
  });

  it("the TOTAL copy adds each line and column of the others", () => {
    const total = copyValues(base.facts, 2);
    expect(total.get("0.header.a_separate_category_code")).toBe("TOTAL");
    expect(total.get("1.part1.1a_col_j")).toBe(70000 + 15000);
    expect(total.get("1.part1.12_col_j")).toBe(119500 + 31000);
    expect(total.get("1.part1.12_col_k")).toBe(176200 + 4000 + 31000);
    expect(total.get("3.part2.7_col_j")).toBe(65876 + 21080);
    expect(total.get("0.part1.8_col_c")).toBe(-9000 - 2000);
    expect(total.get("0.part1.12_col_c")).toBe(0);
  });

  it("one category prints one copy, with no TOTAL", () => {
    expect(spec.copies?.count(infoOf(withCategories(general)))).toBe(1);
  });

  it("the header: the filer is the U.S. shareholder, the corporation as its Form 5471 names it", () => {
    const first = copyValues(base.facts, 0);
    expect(first.get("0.header.filer_name")).toBe("Breane Callowmere");
    expect(first.get("0.header.filer_identifying_number")).toBe("400-00-5476");
    expect(first.get("0.header.shareholder_name")).toBe("Breane Callowmere");
    expect(first.get("0.header.shareholder_identifying_number")).toBe("400-00-5476");
    expect(first.get("0.header.reference_id_number")).toBe("HARROW2014");
    expect(first.get("0.header.foreign_corporation_ein")).toBeUndefined();
  });

  it("a code for the section 951A or foreign branch category is a gap on line a (::schedule-p::b05)", () => {
    const wrong = { ...general, code: "951A" } as unknown as SchedulePCategory;
    const line = evaluate(withCategories(wrong)).field("0.header.a_separate_category_code");
    expect(isGap(line)).toBe(true);
  });
});

describe("Schedule I line 6: the section 986(c) gain (irs-5471-inst-2025::sec::line-6::b01)", () => {
  it("breane: each group at $1.3722 or $1.3443 less its basis, none for 965(b), the 965(a) groups at 44.3%", () => {
    const { info } = evaluate(base.facts);
    /*
     * General, June 30 at $1.3722: (a) (8,233.20 − 8,110) × 0.443 = 54.58; (b) none;
     * (c) 12,349.80 − 11,700 = 649.80; (d) 4,116.60 − 3,780 = 336.60; (f) (13,722 − 13,517) × 0.443 = 90.82.
     * Passive, September 30 at $1.3443: (c) 2,688.60 − 2,560 = 128.60. Total 1,260.39.
     */
    expect(schedulePExchangeGainOf(info, SLUG)).toBe(1260);
  });

  it("is Form 5471 Schedule I line 6, so Schedule 1 line 8z carries it (federal/5471/scheduleILine6.ts)", () => {
    const { info, other } = evaluate(base.facts);
    expect(corporation.shareholderIncome?.ptepExchangeGainOrLoss).toBeUndefined();
    expect(other("form-5471", "5.schedule_i.6_exchange_gain_loss_ptep")).toBe(
      schedulePExchangeGainOf(info, SLUG),
    );
    expect(other("schedule-1", "0.line.8z")).toBe(1260);
  });

  it("no distribution of PTEP: no gain", () => {
    const quiet = { ...general, distributions: [] };
    expect(schedulePExchangeGainOf(evaluate(withCategories(quiet)).info, SLUG)).toBeUndefined();
  });

  it("a distribution out of a 965(b) group only: a gain of 0", () => {
    const fromGroupB = general.distributions!.find((each) => each.group === "b")!;
    const only965b = { ...general, distributions: [fromGroupB] };
    expect(schedulePExchangeGainOf(evaluate(withCategories(only965b)).info, SLUG)).toBe(0);
  });

  it("a U.S. dollar corporation: the distribution less its basis", () => {
    const dollars = evaluate(
      factsWith(
        { functionalCurrency: "USD" },
        {
          categories: [
            {
              code: "GEN",
              functionalCurrency: { beginningBalance: { j: 5000 } },
              usDollars: { beginningBalance: { j: 5000 } },
              distributions: [
                { group: "j", date: "2025-03-14", functionalCurrency: 5000, dollarBasis: 5000 },
              ],
            },
          ],
        },
      ),
    );
    expect(schedulePExchangeGainOf(dollars.info, SLUG)).toBe(0);
  });

  it("a currency the engine has no rate for is a gap", () => {
    const { info } = evaluate(factsWith({ functionalCurrency: "ISK" }));
    expect(isGap(schedulePExchangeGainOf(info, SLUG))).toBe(true);
  });

  it("a 965(c) deduction above the inclusion is a gap", () => {
    const wrong = { ...general, section965: { inclusionAmount: 100, deductionAmount: 150 } };
    expect(isGap(schedulePExchangeGainOf(evaluate(withCategories(wrong)).info, SLUG))).toBe(true);
  });
});

describe("IRC 959(c)(1)-before-(c)(2) ordering and available balances (5471-schedule-p-F3)", () => {
  it("drawing on section 959(c)(2) group (g) while positive section 959(c)(1) group (c) remains unexhausted is a gap on line 8, line 12, and exchangeGain", () => {
    const outOfOrder: SchedulePCategory = {
      code: "GEN",
      functionalCurrency: { beginningBalance: { c: 100000, g: 100000 } },
      usDollars: { beginningBalance: { c: 100000, g: 100000 } },
      distributions: [
        { group: "g", date: "2025-06-30", functionalCurrency: 100000, dollarBasis: 100000 },
      ],
    };
    const run = evaluate(withCategories(outOfOrder));
    expect(isGap(run.field("1.part1.8_col_g"))).toBe(true);
    expect(isGap(run.field("1.part1.8_col_k"))).toBe(true);
    expect(isGap(run.field("1.part1.12_col_g"))).toBe(true);
    expect(isGap(run.field("1.part1.12_col_k"))).toBe(true);
    expect(isGap(schedulePExchangeGainOf(run.info, SLUG))).toBe(true);
  });

  it("distributing more than a group's available functional-currency balance (line 6 + line 7) is a gap on line 8, line 12, and exchangeGain", () => {
    const overdraft: SchedulePCategory = {
      code: "GEN",
      functionalCurrency: { beginningBalance: { j: 5000 } },
      usDollars: { beginningBalance: { j: 5000 } },
      distributions: [
        { group: "j", date: "2025-06-30", functionalCurrency: 6000, dollarBasis: 6000 },
      ],
    };
    const run = evaluate(withCategories(overdraft));
    expect(isGap(run.field("1.part1.8_col_j"))).toBe(true);
    expect(isGap(run.field("1.part1.12_col_j"))).toBe(true);
    expect(isGap(schedulePExchangeGainOf(run.info, SLUG))).toBe(true);
  });

  it("cross-category: drawing on section 959(c)(2) in PAS while GEN still has unexhausted section 959(c)(1) is a gap", () => {
    const genUnexhausted: SchedulePCategory = {
      code: "GEN",
      functionalCurrency: { beginningBalance: { c: 10000 } },
      usDollars: { beginningBalance: { c: 10000 } },
      distributions: [],
    };
    const pasDrawsC2: SchedulePCategory = {
      code: "PAS",
      functionalCurrency: { beginningBalance: { j: 10000 } },
      usDollars: { beginningBalance: { j: 10000 } },
      distributions: [
        { group: "j", date: "2025-06-30", functionalCurrency: 5000, dollarBasis: 5000 },
      ],
    };
    const facts = withCategories(genUnexhausted, pasDrawsC2);
    const run = evaluate(facts);
    expect(isGap(schedulePExchangeGainOf(run.info, SLUG))).toBe(true);
    const passiveCopy = copyValues(facts, 1);
    expect(isGap(passiveCopy.get("1.part1.8_col_j"))).toBe(true);
    expect(isGap(passiveCopy.get("1.part1.12_col_j"))).toBe(true);
  });
});

describe("wholly owned CFC reconciliation with Schedule J Part I col (e) (5471-schedule-p-F9)", () => {
  const extraFact = (key: string, value: unknown): TaxFactRow => ({
    ...base.facts[0]!,
    id: `f-${key}`,
    category: "foreign",
    key,
    value,
  });

  const matchingJ: ForeignCorporationScheduleJValue = {
    categories: [
      {
        code: "GEN",
        lines: {
          "1a": { e_x: 90000 },
          "8": { e_x: 50000 },
          "9": { e_x: -10000 },
        },
      },
    ],
  };

  const singleP: ForeignCorporationSchedulePFactValue = {
    categories: [
      {
        code: "GEN",
        functionalCurrency: { beginningBalance: { j: 90000 }, reclassifiedFrom959c3: { j: 50000 } },
        usDollars: { beginningBalance: { j: 110000 }, reclassifiedFrom959c3: { j: 65000 } },
        distributions: [
          { group: "j", date: "2025-06-30", functionalCurrency: 10000, dollarBasis: 12000 },
        ],
      },
    ],
  };

  it("100%-owned CFC agreeing with Schedule J col (e) prints cleanly with no gap", () => {
    const facts = [
      ...factsWith({ votingStockPercentage: 100 }, singleP),
      extraFact(makeForeignCorporationScheduleJFactKey(SLUG), matchingJ),
    ];
    const run = evaluate(facts);
    expect(run.value("1.part1.1a_col_j")).toBe(90000);
    expect(run.value("1.part1.8_col_j")).toBe(-10000);
    expect(run.value("1.part1.12_col_j")).toBe(130000);
    expect(typeof schedulePExchangeGainOf(run.info, SLUG)).toBe("number");
  });

  it("100%-owned CFC disagreeing with Schedule J line 1a col (e)(x) flags the disagreeing cells", () => {
    const disagreedJ: ForeignCorporationScheduleJValue = {
      categories: [
        { code: "GEN", lines: { ...matchingJ.categories[0]!.lines, "1a": { e_x: 80000 } } },
      ],
    };
    const facts = [
      ...factsWith({ votingStockPercentage: 100 }, singleP),
      extraFact(makeForeignCorporationScheduleJFactKey(SLUG), disagreedJ),
    ];
    const run = evaluate(facts);
    expect(isGap(run.field("1.part1.1a_col_j"))).toBe(true);
    expect(isGap(run.field("1.part1.12_col_j"))).toBe(true);
    // Line 8 agrees, so exchangeGain still computes.
    expect(typeof schedulePExchangeGainOf(run.info, SLUG)).toBe("number");
  });

  it("100%-owned CFC omitting a Schedule J line 9 col (e) distribution from Schedule P flags line 8, line 12, and exchangeGain", () => {
    const omittedP: ForeignCorporationSchedulePFactValue = {
      categories: [{ ...singleP.categories[0]!, distributions: [] }],
    };
    const facts = [
      ...factsWith({ votingStockPercentage: 100 }, omittedP),
      extraFact(makeForeignCorporationScheduleJFactKey(SLUG), matchingJ),
    ];
    const run = evaluate(facts);
    expect(isGap(run.field("1.part1.8_col_j"))).toBe(true);
    expect(isGap(run.field("1.part1.12_col_j"))).toBe(true);
    expect(isGap(schedulePExchangeGainOf(run.info, SLUG))).toBe(true);
  });

  it("<100%-owned CFC skips Schedule J Part I equality check", () => {
    const disagreedJ: ForeignCorporationScheduleJValue = {
      categories: [
        {
          code: "GEN",
          lines: { "1a": { e_x: 200000 }, "8": { e_x: 50000 }, "9": { e_x: -20000 } },
        },
      ],
    };
    const facts = [
      ...factsWith({ votingStockPercentage: 60 }, singleP),
      extraFact(makeForeignCorporationScheduleJFactKey(SLUG), disagreedJ),
    ];
    const run = evaluate(facts);
    expect(run.value("1.part1.1a_col_j")).toBe(90000);
    expect(run.value("1.part1.8_col_j")).toBe(-10000);
    expect(typeof schedulePExchangeGainOf(run.info, SLUG)).toBe("number");
  });
});

describe("Schedule R column (d) PTEP reconciliation (5471-schedule-r-F8)", () => {
  const extraFact = (key: string, value: unknown): TaxFactRow => ({
    ...base.facts[0]!,
    id: `f-${key}`,
    category: "foreign",
    key,
    value,
  });

  const singleP: ForeignCorporationSchedulePFactValue = {
    categories: [
      {
        code: "GEN",
        functionalCurrency: { beginningBalance: { j: 100000 } },
        usDollars: { beginningBalance: { j: 120000 } },
        distributions: [
          { group: "j", date: "2025-06-30", functionalCurrency: 25000, dollarBasis: 30000 },
        ],
      },
    ],
  };

  it("100%-owned CFC: Schedule P line 8 omitting or disagreeing with Schedule R PTEP flags line 8, line 12, and exchangeGain", () => {
    const scheduleR: ForeignCorporationDistributionsFactValue = {
      distributions: [
        {
          date: "2025-06-30",
          money: 40000,
          parts: [{ treatment: "ptep_section_959a", amount: 40000 }],
        },
      ],
    };
    const facts = [
      ...factsWith({ votingStockPercentage: 100 }, singleP),
      extraFact(makeForeignCorporationDistributionsFactKey(SLUG), scheduleR),
    ];
    const run = evaluate(facts);
    expect(isGap(run.field("1.part1.8_col_k"))).toBe(true);
    expect(isGap(run.field("1.part1.12_col_k"))).toBe(true);
    expect(isGap(schedulePExchangeGainOf(run.info, SLUG))).toBe(true);

    // Also catches an omitted distribution when Schedule P has distributions: [].
    const omitted = evaluate([
      ...factsWith(
        { votingStockPercentage: 100 },
        { categories: [{ ...singleP.categories[0]!, distributions: [] }] },
      ),
      extraFact(makeForeignCorporationDistributionsFactKey(SLUG), scheduleR),
    ]);
    expect(isGap(omitted.field("1.part1.8_col_k"))).toBe(true);
    expect(isGap(schedulePExchangeGainOf(omitted.info, SLUG))).toBe(true);
  });

  it("100%-owned CFC: includes treatment: 'other' PTEP rows (e.g. section 959(b)) in Schedule R reconciliation", () => {
    const scheduleR: ForeignCorporationDistributionsFactValue = {
      distributions: [
        {
          date: "2025-06-30",
          money: 25000,
          parts: [
            {
              treatment: "other",
              amount: 25000,
              description: "Nontaxable cash distribution of PTEP under section 959(b)",
              fromEarningsAndProfits: true,
              isPtep: true,
            },
          ],
        },
      ],
    };
    const run = evaluate([
      ...factsWith({ votingStockPercentage: 100 }, singleP),
      extraFact(makeForeignCorporationDistributionsFactKey(SLUG), scheduleR),
    ]);
    expect(run.value("1.part1.8_col_k")).toBe(-25000);
    expect(typeof schedulePExchangeGainOf(run.info, SLUG)).toBe("number");
  });

  it("<100%-owned CFC: allows scheduleP <= scheduleR, and flags scheduleP > scheduleR", () => {
    const biggerR: ForeignCorporationDistributionsFactValue = {
      distributions: [
        {
          date: "2025-06-30",
          money: 40000,
          parts: [{ treatment: "ptep_section_959a", amount: 40000 }],
        },
      ],
    };
    const ok = evaluate([
      ...factsWith({ votingStockPercentage: 60 }, singleP),
      extraFact(makeForeignCorporationDistributionsFactKey(SLUG), biggerR),
    ]);
    expect(ok.value("1.part1.8_col_k")).toBe(-25000);
    expect(typeof schedulePExchangeGainOf(ok.info, SLUG)).toBe("number");

    const smallerR: ForeignCorporationDistributionsFactValue = {
      distributions: [
        {
          date: "2025-06-30",
          money: 20000,
          parts: [{ treatment: "ptep_section_959a", amount: 20000 }],
        },
      ],
    };
    const bad = evaluate([
      ...factsWith({ votingStockPercentage: 60 }, singleP),
      extraFact(makeForeignCorporationDistributionsFactKey(SLUG), smallerR),
    ]);
    expect(isGap(bad.field("1.part1.8_col_k"))).toBe(true);
    expect(isGap(bad.field("1.part1.12_col_k"))).toBe(true);
    expect(isGap(schedulePExchangeGainOf(bad.info, SLUG))).toBe(true);
  });

  it("unsettled Schedule R distribution parts propagate a gap to Schedule P line 8, line 12, and exchangeGain", () => {
    const unsettledR: ForeignCorporationDistributionsFactValue = {
      distributions: [
        {
          date: "2025-06-30",
          money: 25000,
          parts: [{ treatment: "ptep_section_959a", amount: 10000 }],
        },
      ],
    };
    const run = evaluate([
      ...factsWith({ votingStockPercentage: 100 }, singleP),
      extraFact(makeForeignCorporationDistributionsFactKey(SLUG), unsettledR),
    ]);
    expect(isGap(run.field("1.part1.8_col_k"))).toBe(true);
    expect(isGap(run.field("1.part1.12_col_k"))).toBe(true);
    expect(isGap(schedulePExchangeGainOf(run.info, SLUG))).toBe(true);
  });
});
