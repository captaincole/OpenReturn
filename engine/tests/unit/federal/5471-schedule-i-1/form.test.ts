/*
 * Schedule I-1 (Form 5471) on a whole return: who files, one copy per
 * corporation, the answers it waits for, the rate gap, what Schedule A
 * (Form 8992) can read, and that the schedule changes no other form. The
 * synthetic moghedien scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  FOREIGN_CORPORATION_TESTED_INCOME_PART,
  makeForeignCorporationFactKey,
  makeForeignCorporationPartFactKey,
  type ForeignCorporationFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import type { Form5471ScheduleI1FilingInfo } from "../../../../src/federal/5471-schedule-i-1/filingInfo.js";
import { form5471ScheduleI1Spec } from "../../../../src/federal/5471-schedule-i-1/spec.js";
import { cfcTestedItemsInDollars } from "../../../../src/federal/5471-schedule-i-1/testedItems.js";
import { evaluateScenario } from "../../../../src/index.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { moghedienScenario as base } from "../../../scenarios/synthetic/moghedien/index.js";

const FORM = "form-5471-schedule-i-1";
const KESTREL = makeForeignCorporationFactKey("kestrel-instruments");
const BRIGHTWATER = makeForeignCorporationFactKey("brightwater-lens-works");
const partKey = (slug: string) =>
  makeForeignCorporationPartFactKey(slug, FOREIGN_CORPORATION_TESTED_INCOME_PART);
const KESTREL_PART = partKey("kestrel-instruments");
const BRIGHTWATER_PART = partKey("brightwater-lens-works");

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

const corporationOf = (key: string) =>
  base.facts.find((fact) => fact.key === key)!.value as ForeignCorporationFactValue;

/* The base facts, with a corporation's main fact changed, and some keys dropped. */
function factsWith(
  changes: Record<string, Partial<ForeignCorporationFactValue>> = {},
  dropped: string[] = [],
): TaxFactRow[] {
  return base.facts
    .filter((fact) => !dropped.includes(fact.key))
    .map((fact) =>
      changes[fact.key]
        ? { ...fact, value: { ...corporationOf(fact.key), ...changes[fact.key] } }
        : fact,
    );
}

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "schedule-i-1-test", taxYear: base.taxYear },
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
  const isGap = (id: string) =>
    (field(id) as { unsupported?: boolean } | undefined)?.unsupported === true;
  const info = result.filingInfo as Form5471ScheduleI1FilingInfo;
  return {
    files: form?.mustFile.ok ? form.mustFile.value : undefined,
    value,
    isGap,
    missing: form?.missingInputs ?? [],
    copies: info.form5471ScheduleI1 ?? [],
    result,
  };
}

describe("who files", () => {
  it("each Form 5471 copy of a Category 4 and 5a filer files a Schedule I-1", () => {
    const { files, copies, missing } = evaluate(base.facts);
    expect(files).toBe(true);
    expect(copies.map((copy) => copy.corporation.slug)).toEqual([
      "kestrel-instruments",
      "brightwater-lens-works",
    ]);
    expect(missing).toEqual([]);
  });

  it("no foreign corporation: no Schedule I-1", () => {
    expect(
      evaluate(factsWith({}, [KESTREL, BRIGHTWATER, KESTREL_PART, BRIGHTWATER_PART])).files,
    ).toBe(false);
  });

  it.each([
    [["5b"], true],
    [["5c"], true],
    [["3"], false],
    [["1a"], false],
    [["2"], false],
  ] as const)(
    "categories %j: files %s (the chart, irs-5471-inst-2025::sec::schedule-a::b01)",
    (categories, expected) => {
      const facts = factsWith({ [KESTREL]: { categories: [...categories] } }, [
        BRIGHTWATER,
        BRIGHTWATER_PART,
      ]);
      expect(evaluate(facts).files).toBe(expected);
    },
  );

  it("a dormant corporation's summary filing has no Schedule I-1", () => {
    const facts = factsWith({ [KESTREL]: { dormantSummaryFiling: true } }, [
      BRIGHTWATER,
      BRIGHTWATER_PART,
    ]);
    expect(evaluate(facts).files).toBe(false);
  });

  it("the explicit decision wins: no", () => {
    const decisions = [
      ...base.decisions,
      decision("decisions.scope.must_file_5471_schedule_i_1", false),
    ];
    const { files, copies, missing } = evaluate(base.facts, decisions);
    expect(files).toBe(false);
    expect(copies).toEqual([]);
    expect(missing).toEqual([]);
  });

  it("an explicit no to Form 5471 leaves no Form 5471 to attach to", () => {
    const decisions = [...base.decisions, decision("decisions.scope.must_file_5471", false)];
    expect(evaluate(base.facts, decisions).files).toBe(false);
  });

  it("the explicit decision wins: yes, with a copy for each Form 5471 when no category requires one", () => {
    const facts = factsWith({ [KESTREL]: { categories: ["3"] } }, [BRIGHTWATER, BRIGHTWATER_PART]);
    const decisions = [
      ...base.decisions,
      decision("decisions.scope.must_file_5471_schedule_i_1", true),
    ];
    const { files, copies, value } = evaluate(facts, decisions);
    expect(files).toBe(true);
    expect(copies).toHaveLength(1);
    expect(value("0.line.6_tested_income_loss_col_functional_currency")).toBe(470000);
  });
});

describe("the copies", () => {
  it("prints one copy per corporation (spec.ts)", () => {
    const { result } = evaluate(base.facts);
    const info = result.filingInfo as Form5471ScheduleI1FilingInfo;
    expect(form5471ScheduleI1Spec.copies!.count(info)).toBe(2);
    expect(form5471ScheduleI1Spec.copies!.select(info, 1)?.form5471ScheduleI1CopyIndex).toBe(1);
  });

  it("copy 2, Brightwater: a tested loss in pounds at 0.7590", () => {
    const brightwater = evaluate(base.facts).copies[1]!;
    expect(brightwater.lines).toMatchObject({
      line1: 410000,
      line3: 0,
      line4: 410000,
      line5: 525000,
      line6: -115000,
      line7: 0,
      line8: 0,
      line9a: 45000,
      line9c: 33000,
      line9d: 12000,
      line10a: 3200,
      line10c: 3200,
    });
    expect(brightwater.conversion).toMatchObject({ ok: true, printed: "0.7590" });
    expect(brightwater.dollars).toEqual({
      line6: -151515,
      line7: 0,
      line8: 0,
      line9c: 43478,
      line9d: 15810,
      line10c: 4216,
    });
    expect(brightwater.answers?.includesPassiveCategoryIncome).toBe(true);
  });

  it("copy 1 prints the EIN and leaves the reference ID blank; its category is GEN", () => {
    const { value } = evaluate(base.facts);
    expect(value("0.header.foreign_corporation_ein")).toBe("00-0054711");
    expect(value("0.header.reference_id_number")).toBeUndefined();
    expect(value("0.header.separate_category_code")).toBe("GEN");
  });
});

describe("answers and gaps", () => {
  it("a required copy with no answers waits for its part fact: header printed, lines blank", () => {
    const { files, missing, value } = evaluate(factsWith({}, [KESTREL_PART]));
    expect(files).toBe(true);
    expect(missing).toEqual([KESTREL_PART]);
    expect(value("0.header.foreign_corporation_name")).toBe("Kestrel Instruments Pte. Ltd.");
    expect(value("0.line.1_gross_income_col_functional_currency")).toBeUndefined();
    expect(value("0.line.6_tested_income_loss_col_conversion_rate")).toBeUndefined();
    expect(value("0.line.6_tested_income_loss_col_us_dollars")).toBeUndefined();
  });

  it("a corporation year that ends November 30: functional currency lines print, rate and dollars are gaps", () => {
    const facts = factsWith({
      [KESTREL]: { periodBeginning: "2024-12-01", periodEnding: "2025-11-30" },
    });
    const { value, isGap } = evaluate(facts);
    expect(value("0.line.6_tested_income_loss_col_functional_currency")).toBe(470000);
    expect(isGap("0.line.6_tested_income_loss_col_conversion_rate")).toBe(true);
    expect(isGap("0.line.6_tested_income_loss_col_us_dollars")).toBe(true);
    expect(isGap("0.line.10c_tested_interest_income_col_us_dollars")).toBe(true);
  });

  it("a U.S. dollar corporation: rate 1.0000 and the dollars equal the functional currency", () => {
    const { value } = evaluate(factsWith({ [KESTREL]: { functionalCurrency: "USD" } }));
    expect(value("0.line.6_tested_income_loss_col_conversion_rate")).toBe("1.0000");
    expect(value("0.line.6_tested_income_loss_col_us_dollars")).toBe(470000);
  });
});

describe("what Schedule A (Form 8992) can read", () => {
  const itemsOf = (facts: TaxFactRow[]) =>
    cfcTestedItemsInDollars(makeResolverInputs({ facts, decisions: base.decisions }));

  it("each corporation's line 6, 7, 8, 9c, 9d and 10c in dollars", () => {
    const items = itemsOf(base.facts);
    expect(items).toHaveLength(2);
    expect(items[0]).toMatchObject({
      ok: true,
      key: KESTREL_PART,
      testedIncomeOrLoss: 359602,
      testedForeignIncomeTaxes: 61132,
      qualifiedBusinessAssetInvestment: 956389,
      testedLossQbaiAmount: 0,
      testedInterestExpense: 48967,
      testedInterestIncome: 14155,
    });
    expect(items[1]).toMatchObject({
      ok: true,
      testedIncomeOrLoss: -151515,
      testedLossQbaiAmount: 43478,
    });
  });

  it("a required copy with no answers is a gap, not a zero", () => {
    const items = itemsOf(factsWith({}, [KESTREL_PART]));
    expect(items[0]).toMatchObject({ ok: false, key: KESTREL_PART });
  });

  it("a corporation with no Form 5471 copy (another person files) still counts when its answers are stated (irs-8992-inst-2025::sec::schedule-a::b02)", () => {
    const facts = factsWith({ [BRIGHTWATER]: { categories: [] } });
    const { copies } = evaluate(facts);
    expect(copies).toHaveLength(1);
    const items = itemsOf(facts);
    expect(items.map((item) => item.slug)).toEqual([
      "kestrel-instruments",
      "brightwater-lens-works",
    ]);
    expect(
      itemsOf(factsWith({ [BRIGHTWATER]: { categories: [] } }, [BRIGHTWATER_PART])),
    ).toHaveLength(1);
  });
});

describe("what the answers change", () => {
  it("Form 5471 has the same values with and without the Schedule I-1 answers", () => {
    const withAnswers = evaluate(base.facts).result;
    const without = evaluate(factsWith({}, [KESTREL_PART, BRIGHTWATER_PART])).result;
    const valuesOf = (result: typeof withAnswers) =>
      result.forms
        .get("form-5471")
        ?.fields.map((field) => [field.fieldId, JSON.stringify(field.result)]);
    expect(valuesOf(without)).toEqual(valuesOf(withAnswers));
  });

  it("without them, Schedule A (Form 8992) has no line 6, so line 8o and Form 1040 line 8 wait", () => {
    const { result } = evaluate(factsWith({}, [KESTREL_PART, BRIGHTWATER_PART]));
    expect(result.filingInfo.missingInputs?.["form-8992-schedule-a"]).toEqual([
      "cfc_tested_item.kestrel-instruments",
      "cfc_tested_item.brightwater-lens-works",
    ]);
    const line8 = result.forms
      .get("form-1040")
      ?.fields.find((field) => field.fieldId === "form-1040.line.8")?.result;
    expect(line8?.ok).toBe(false);
  });
});
