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
  makeForeignCorporationFactKey,
  makeForeignCorporationSchedulePFactKey,
  type ForeignCorporationFactValue,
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

  it("an Item H shareholder on a Category 1a/1b/4/5a/5b copy guards Schedule P with unsupported() (5471-F7)", () => {
    const otherFilers = [
      {
        name: "Bryn Harrow",
        address: "Seattle, WA",
        identifyingNumber: "400-00-9999",
        shareholder: true,
      },
    ];
    const { files, field } = evaluate(factsWith({ categories: ["1a"], otherFilers }));
    expect(files).toBe(true);
    expect(isGap(field("0.header.shareholder_name"))).toBe(true);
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
              functionalCurrency: {},
              usDollars: {},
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
