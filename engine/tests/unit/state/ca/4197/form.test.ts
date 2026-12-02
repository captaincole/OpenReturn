/*
 * FTB 4197 on a whole return: who files, what it asks, each column's source,
 * the gaps, and "no facts, nothing changes". The synthetic weiramon scenario
 * is the base.
 */

import { describe, expect, it } from "vitest";
import {
  CA_EMPLOYEE_CLASSIFICATION_KEYS,
  makeCaCannabisActivityFactKey,
  makeCaCannabisPassThroughFactKey,
  makeCaTaxExpenditureExclusionFactKey,
  makeFarmFactKey,
  type BusinessFactValue,
  type FarmFactValue,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../../src/index.js";
import { getFormSpec } from "../../../../../src/registry.js";
import { form4197Bindings } from "../../../../../src/state/ca/4197/bindings.js";
import {
  FARM_CALIFORNIA_GAP,
  RETURN_WIDE_ADJUSTMENT_GAP,
} from "../../../../../src/state/ca/4197/cannabisActivities.js";
import type { Form4197FilingInfo } from "../../../../../src/state/ca/4197/filingInfo.js";
import { CREDITS_USED_GAP, PASSIVE_WORKSHEET_GAP } from "../../../../../src/state/ca/4197/lines.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { ASSAY_ID, LAB_ID, LAB_KEY } from "../../../../scenarios/synthetic/weiramon/facts.js";
import { weiramonScenario as base } from "../../../../scenarios/synthetic/weiramon/index.js";

const FORM = "form-4197";
const ACTIVITY_KEY = makeCaCannabisActivityFactKey(LAB_ID);
const ASSAY_KEY = makeCaCannabisPassThroughFactKey(ASSAY_ID);

const row = (key: string, value: unknown, category = "other"): TaxFactRow => ({
  id: `f-${key}`,
  userId: base.userId,
  taxYear: base.taxYear,
  category,
  key,
  value,
  sourceNote: "test",
  createdAt: "2026-11-28T00:00:00Z",
});

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({ userId: base.userId, taxYear: base.taxYear, key, decision: value, rationale: "t" });

const withDecision = (key: string, value: unknown) => [
  ...base.decisions.filter((each) => each.decisionKey !== key),
  decision(key, value),
];

const is4197Fact = (key: string) =>
  key.startsWith("ca_tax_expenditure_exclusion.") ||
  key.startsWith("ca_cannabis_activity.") ||
  key.startsWith("ca_cannabis_pass_through.");

/* The base facts with some replaced in place (the order of the rows stays); new keys go last. */
function withFacts(changes: Record<string, unknown>, facts = base.facts): TaxFactRow[] {
  const replaced = facts.map((fact) =>
    fact.key in changes ? row(fact.key, changes[fact.key], fact.category) : fact,
  );
  const added = Object.entries(changes)
    .filter(([key]) => !facts.some((fact) => fact.key === key))
    .map(([key, value]) => row(key, value, key.startsWith("farm.") ? "self_employment" : "other"));
  return [...replaced, ...added];
}

const LAB = base.facts.find((fact) => fact.key === LAB_KEY)?.value as BusinessFactValue;

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-4197-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const field = (id: string) =>
    result.forms.get(FORM)?.fields.find((each) => each.fieldId === `${FORM}.${id}`)?.result;
  const value = (id: string) => {
    const found = field(id);
    return found?.ok ? found.value : undefined;
  };
  const missing = result.forms.get(FORM)?.missingInputs ?? [];
  /* Every value of every other form that files. */
  const others = () => {
    const values = new Map<string, string>();
    for (const [formId, form] of result.forms) {
      if (formId === FORM || !form.mustFile.ok || !form.mustFile.value) continue;
      for (const each of form.fields) values.set(each.fieldId, JSON.stringify(each.result));
      values.set(`${formId}.mustFile`, "true");
    }
    return values;
  };
  return { files, field, value, missing, others, info: result.filingInfo };
}

const reasonOf = (result: unknown) => (result as { reason?: string } | undefined)?.reason;

describe("FTB 4197 who files", () => {
  it("files with weiramon's items and asks nothing", () => {
    const run = evaluate(base.facts);
    expect(run.files(FORM)).toBe(true);
    expect(run.missing).toEqual([]);
  });

  it("no facts, nothing changes: without the items the form does not file and every other value is the same", () => {
    const withItems = evaluate(base.facts);
    const without = evaluate(base.facts.filter((fact) => !is4197Fact(fact.key)));
    expect(without.files(FORM)).toBe(false);
    expect([...without.others()]).toEqual([...withItems.others()]);
  });

  it("does not file without a California return", () => {
    const run = evaluate(base.facts, withDecision("decisions.scope.must_file_ca_540", false));
    expect(run.files(FORM)).toBe(false);
  });

  it("files with a Form 540NR", () => {
    const decisions = [
      ...withDecision("decisions.scope.must_file_ca_540", false),
      decision("decisions.scope.must_file_540nr", true),
    ];
    expect(evaluate(base.facts, decisions).files(FORM)).toBe(true);
  });

  it("the explicit decision wins", () => {
    const run = evaluate(base.facts, withDecision("decisions.scope.must_file_4197", false));
    expect(run.files(FORM)).toBe(false);
  });

  it("files with one exclusion alone, and not with an exclusion of 0", () => {
    const facts = base.facts.filter((fact) => !is4197Fact(fact.key));
    const key = makeCaTaxExpenditureExclusionFactKey("turf");
    const one = evaluate([...facts, row(key, { code: "TRWCP", amount: 2400 })]);
    expect(one.files(FORM)).toBe(true);
    expect(one.value("0.part1.1_expenditure_code_col_a")).toBe("TRWCP");
    expect(one.value("0.part1.1_exclusions_col_e")).toBe(2400);
    expect(one.value("0.part1.1_deductions_claimed_col_b")).toBeUndefined();
    expect(evaluate([...facts, row(key, { code: "TRWCP", amount: 0 })]).files(FORM)).toBe(false);
  });

  it("asks again for an exclusion with an unknown code", () => {
    const key = makeCaTaxExpenditureExclusionFactKey("odd");
    const run = evaluate([...base.facts, row(key, { code: "DME", amount: 10 })]);
    expect(run.missing).toContain(key);
  });

  it("asks again for a cannabis activity that names no business on the return", () => {
    const run = evaluate(withFacts({ [ACTIVITY_KEY]: { businessKey: "business.other" } }));
    expect(run.missing).toContain(ACTIVITY_KEY);
  });
});

describe("FTB 4197 Part I, CBIS", () => {
  it("column (b) is Schedule C line 28 plus line 30", () => {
    const office = {
      ...LAB,
      homeOffice: {
        homeSquareFeet: 2000,
        businessSquareFeet: 200,
        sameAreaAllYear: true,
        allGrossIncomeFromHome: true,
      },
    };
    const run = evaluate(withFacts({ [LAB_KEY]: office }));
    // Line 30: 200 square feet × $5 = $1,000 (simplified method).
    expect(run.value("0.part1.1_deductions_claimed_col_b")).toBe(79000);
  });

  it("column (b) leaves out the cost of goods sold of a business that sells goods (Part III)", () => {
    const goods = {
      ...LAB,
      sellsGoods: true,
      costOfGoodsSold: {
        inventoryMethods: ["cost" as const],
        inventoryChange: false,
        beginningInventory: 0,
        purchases: 5000,
        endingInventory: 1000,
      },
    };
    const run = evaluate(withFacts({ [LAB_KEY]: goods }));
    // Line 28 only: the $4,000 of Part III is not a deduction (ca-4197-inst-2025::sec::column-a::b02).
    expect(run.value("0.part1.1_deductions_claimed_col_b")).toBe(78000);
  });

  it("column (b) is a gap while Schedule CA line 3 takes a return-wide amount", () => {
    const key = CA_EMPLOYEE_CLASSIFICATION_KEYS.classifiedAsEmployee;
    const run = evaluate(withFacts({ [key]: true }));
    expect(reasonOf(run.field("0.part1.1_deductions_claimed_col_b"))).toBe(
      RETURN_WIDE_ADJUSTMENT_GAP,
    );
  });

  it("column (c) is the stated credit; column (d) is then a gap", () => {
    const run = evaluate(
      withFacts({ [ACTIVITY_KEY]: { businessKey: LAB_KEY, creditsGenerated: 1200 } }),
    );
    expect(run.value("0.part1.1_credits_generated_col_c")).toBe(1200);
    expect(reasonOf(run.field("0.part1.1_credits_claimed_used_col_d"))).toBe(CREDITS_USED_GAP);
  });

  it("column (b) for a farm is Schedule F line 33", () => {
    const farmKey = makeFarmFactKey("hemp-trials");
    const farm: Partial<FarmFactValue> = {
      owner: "taxpayer",
      activity: "Cannabis nursery",
      accountingMethod: "cash",
      materiallyParticipated: true,
      productSales: 30000,
      expenses: { seedsAndPlants: 2000, supplies: 5000 },
    };
    const run = evaluate(withFacts({ [farmKey]: farm, [ACTIVITY_KEY]: { farmKey } }));
    expect(run.value("0.part1.1_deductions_claimed_col_b")).toBe(7000);
    const depreciated = { ...farm, expenses: { ...farm.expenses, depreciation: 1000 } };
    const gap = evaluate(withFacts({ [farmKey]: depreciated, [ACTIVITY_KEY]: { farmKey } }));
    expect(reasonOf(gap.field("0.part1.1_deductions_claimed_col_b"))).toBe(FARM_CALIFORNIA_GAP);
  });

  it("more than five items: a second FTB 4197 prints the sixth", () => {
    const run = evaluate([
      ...base.facts,
      row(makeCaTaxExpenditureExclusionFactKey("mitigation"), { code: "WMP", amount: 900 }),
    ]);
    expect(run.value("0.part1.5_expenditure_code_col_a")).toBe("ZWE");
    expect(run.value("0.part1.5_exclusions_col_e")).toBe(6000);
    const spec = getFormSpec(FORM);
    expect(spec.copies?.count(run.info)).toBe(2);
    expect(spec.copies?.count(evaluate(base.facts).info)).toBe(1);
    const second = spec.copies?.select(run.info, 1) as Form4197FilingInfo;
    const bindings = form4197Bindings() as Record<
      string,
      (form: unknown, info: unknown) => unknown
    >;
    const read = (id: string) => bindings[id](undefined, second);
    expect(read("0.part1.1_expenditure_code_col_a")).toBe("WMP");
    expect(read("0.part1.1_exclusions_col_e")).toBe(900);
    expect(read("0.part1.2_expenditure_code_col_a")).toBeUndefined();
    expect(read("0.part2.1_pte_code_col_a")).toBeUndefined();
    expect(read("0.header.name_on_return")).toBe("Weiramon Taborwin");
  });

  it("column (g) and the SOS number stay blank for an individual", () => {
    const run = evaluate(base.facts);
    expect(run.value("0.part1.1_other_amount_col_g")).toBeUndefined();
    expect(run.value("0.header.sos_file_number")).toBeUndefined();
    expect(run.value("0.header.id_number_type")).toBe("ssn_or_itin");
  });
});

describe("FTB 4197 Part II", () => {
  it("column (c) is column (b) with no suspended loss", () => {
    const run = evaluate(base.facts);
    expect(run.value("0.part2.1_deductions_claimed_col_c")).toBe(41000);
    expect(run.value("0.part2.2_deductions_claimed_col_c")).toBe(23500);
  });

  it("column (c) is a gap for a passive loss", () => {
    const share = base.facts.find((fact) => fact.key === ASSAY_KEY)?.value as object;
    const run = evaluate(withFacts({ [ASSAY_KEY]: { ...share, lossSuspension: "passive" } }));
    expect(reasonOf(run.field("0.part2.1_deductions_claimed_col_c"))).toBe(PASSIVE_WORKSHEET_GAP);
    expect(run.value("0.part2.1_deductions_from_pte_col_b")).toBe(41000);
  });

  it("credits from the entity print; the credits used are then a gap", () => {
    const share = base.facts.find((fact) => fact.key === ASSAY_KEY)?.value as object;
    const run = evaluate(withFacts({ [ASSAY_KEY]: { ...share, creditsFromPte: 800 } }));
    expect(run.value("0.part2.1_credits_from_pte_col_d")).toBe(800);
    expect(reasonOf(run.field("0.part2.1_credits_claimed_used_col_e"))).toBe(CREDITS_USED_GAP);
  });

  it("asks again for an entity with no deductions amount", () => {
    const run = evaluate(withFacts({ [ASSAY_KEY]: { entityName: "Delta Assay Partners" } }));
    expect(run.missing).toContain(ASSAY_KEY);
    expect(run.value("0.part2.1_deductions_from_pte_col_b")).toBe(23500);
  });
});
