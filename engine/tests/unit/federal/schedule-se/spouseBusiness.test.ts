/*
 * Law audit schedule-se-F2: a spouse's business on a joint return. "If both
 * spouses have self-employment income, each must file a separate Schedule
 * SE ... Enter the combined SE tax on Schedule 2 (Form 1040), line 4"
 * (irs-1040sse-inst-2025::sec::joint-returns::b01), and the tax "shall be the
 * sum of the taxes computed under such chapter on the separate
 * self-employment income of each spouse" (usc-26-2025::sec::s6017::text).
 * The base is darlin: a joint return, the taxpayer's ranch at a loss, the
 * spouse's W-2 ($86,000 of social security wages).
 */

import { describe, expect, it } from "vitest";
import {
  makeBusinessFactKey,
  makeFarmFactKey,
  type BusinessFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { darlinScenario as base } from "../../../scenarios/synthetic/darlin/index.js";

const template = base.facts[0];

const business = (
  owner: "taxpayer" | "spouse",
  slug: string,
  receipts: number,
  supplies: number,
): TaxFactRow => ({
  ...template,
  id: `f-${slug}`,
  category: "self_employment",
  key: makeBusinessFactKey(slug),
  value: {
    owner,
    activity: "Land survey consulting",
    code: "541370",
    name: slug,
    accountingMethod: "cash",
    materiallyParticipated: true,
    startedThisYear: false,
    paymentsRequire1099: false,
    sellsGoods: false,
    grossReceipts: receipts,
    expenses: { supplies },
    specifiedService: false,
    w2WagesPaid: 0,
    qualifiedPropertyUbia: 0,
  } satisfies BusinessFactValue,
});

function evaluate(extra: TaxFactRow[], drop: (fact: TaxFactRow) => boolean = () => false) {
  const result = evaluateScenario({
    filing: { id: "schedule-se-spouse", taxYear: base.taxYear },
    facts: [...base.facts.filter((fact) => !drop(fact)), ...extra],
    decisions: base.decisions,
    authEmail: null,
  });
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (formId: string, id: string) => {
    const found = field(formId, id);
    return found?.ok ? found.value : undefined;
  };
  const files = (formId: string) => {
    const mustFile = result.forms.get(formId)?.mustFile;
    return mustFile?.ok ? mustFile.value : undefined;
  };
  return { files, value, filingInfo: result.filingInfo };
}

const LINE_4 = "0.line.4_self_employment_tax";

/*
 * The spouse's line 31 is $50,000: line 4a 46,175; line 8a 86,000 leaves line 9
 * at 90,100, so line 10 is 46,175 x 12.4% = 5,726 and line 11 46,175 x 2.9% =
 * 1,339; line 12 7,065, line 13 3,533 (3,532.50 to the nearest dollar).
 */
describe("a spouse's $50,000 business on a joint return", () => {
  it("files the spouse's Schedule SE from the facts, with no decision", () => {
    const run = evaluate([business("spouse", "survey", 60_000, 10_000)]);
    expect(run.files("schedule-se")).toBe(true);
    expect(run.value("schedule-se", "0.header.ssn")).toBeDefined();
    expect(run.value("schedule-se", "0.line.4a")).toBe(46175);
    expect(run.value("schedule-se", "0.line.8a")).toBe(86000);
    expect(run.value("schedule-se", "0.line.12")).toBe(7065);
    expect(run.value("schedule-se", "0.line.13")).toBe(3533);
  });

  it("puts the spouse's tax on Schedule 2 line 4 and its deduction on Schedule 1 line 15", () => {
    const run = evaluate([business("spouse", "survey", 60_000, 10_000)]);
    expect(run.value("schedule-2", LINE_4)).toBe(7065);
    expect(run.value("schedule-1", "1.line.15")).toBe(3533);
  });
});

describe("both spouses with a business on a joint return", () => {
  /*
   * The taxpayer's line 31 is $20,000 with no W-2: line 4a 18,470, line 12
   * 18,470 x 15.3% = 2,290 + 536 = 2,826. Schedule 2 line 4 adds both:
   * 2,826 + 7,065 = 9,891; Schedule 1 line 15 adds both line 13s:
   * 1,413 + 3,533 = 4,946.
   */
  const ranch = (fact: TaxFactRow) => fact.key === makeFarmFactKey("quellbrook-ranch");
  const facts = [
    business("taxpayer", "drafting", 25_000, 5_000),
    business("spouse", "survey", 60_000, 10_000),
  ];

  it("adds each spouse's Schedule SE", () => {
    const run = evaluate(facts, ranch);
    expect(run.files("schedule-se")).toBe(true);
    expect(run.value("schedule-se", "0.line.12")).toBe(2826);
    expect(run.value("schedule-2", LINE_4)).toBe(9891);
    expect(run.value("schedule-1", "1.line.15")).toBe(4946);
  });

  it("gives each Schedule SE its own wage base on line 8a", () => {
    const people = evaluate(facts, ranch).filingInfo.scheduleSEPeople ?? [];
    const line8a = people.map((person) => [person.owner, person.lines["0.line.8a"]]);
    expect(line8a).toEqual([
      ["taxpayer", undefined],
      ["spouse", 86000],
    ]);
  });
});

describe("a spouse's business under $400 of net earnings", () => {
  it("$300 of profit (net earnings $277) files no Schedule SE and owes no tax", () => {
    const run = evaluate([business("spouse", "survey", 500, 200)]);
    expect(run.files("schedule-se")).toBe(false);
    expect(run.value("schedule-2", LINE_4)).toBeUndefined();
    expect(run.value("schedule-1", "1.line.15")).toBeUndefined();
  });
});
