/*
 * Law audit 4562-F2: two or more activities with a section 179 deduction file
 * one "Summary" Part I for the taxpayer, and each activity's Form 4562 has only
 * line 12, the amount allocated to it (irs-4562-inst-2025::sec::line-12::b01,
 * ::who-must-file::b01; cfr-26-2025::sec::s1.179-2::a). The amathera scenario
 * (a hauling business with section 179, and a duplex) is the base.
 */

import { describe, expect, it } from "vitest";
import { loadFromFixtures } from "../../../../src/catalog.js";
import { evaluateForm } from "../../../../src/engine.js";
import {
  makeBusinessFactKey,
  type BusinessFactValue,
  type DepreciableAsset,
  type ScopedDepreciation,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { section179Figures } from "../../../../src/federal/4562/section179.js";
import { ALLOCATIONS_DIFFER, section179Shares } from "../../../../src/federal/4562/summary.js";
import { resolveFilingInfo } from "../../../../src/filingInfo.js";
import { evaluateScenario } from "../../../../src/index.js";
import { getFormSpec } from "../../../../src/registry.js";
import { makeDecisionsView, makeFactsView } from "../../../../src/types.js";
import { catalogPath } from "../../../helpers/formPaths.js";
import { HAULING_KEY, hauling } from "../../../scenarios/synthetic/amathera/facts.js";
import { amatheraScenario as base } from "../../../scenarios/synthetic/amathera/index.js";

const machine = (overrides: Partial<DepreciableAsset>): DepreciableAsset => ({
  description: "Machine",
  placedInService: "2025-02-03",
  cost: 2000000,
  recoveryClass: "7_year",
  method: "200DB",
  convention: "HY",
  section179Elected: 2000000,
  electedOutOfSpecialAllowance: true,
  ...overrides,
});

const part = (key: string, depreciation: ScopedDepreciation) => ({ key, depreciation });

describe("the Summary Part I: two businesses each elect $2,000,000", () => {
  const parts = [
    part("business.a", { assets: [machine({})], section179BusinessIncome: 10000000 }),
    part("business.b", { assets: [machine({})] }),
  ];

  it("adds both: line 8 is $4,000,000 and line 9 the $2,500,000 limit", () => {
    const figures = section179Figures(parts.map((each) => each.depreciation));
    expect(figures.line2).toBe(4000000);
    expect(figures.line5).toBe(2500000);
    expect(figures.line8).toBe(4000000);
    expect(figures.line9).toBe(2500000);
    expect(figures.line12).toBe(2500000);
  });

  it("waits for the taxpayer's allocation of line 12", () => {
    const shares = section179Shares(parts);
    expect(shares.get("business.a")).toEqual({ line12: undefined });
    expect(shares.get("business.b")).toEqual({ line12: undefined });
  });

  it("gives each business the amount allocated to it", () => {
    const allocated = [
      part("business.a", { ...parts[0].depreciation, section179Allocation: 1500000 }),
      part("business.b", { ...parts[1].depreciation, section179Allocation: 1000000 }),
    ];
    const shares = section179Shares(allocated);
    expect(shares.get("business.a")).toEqual({ line12: 1500000 });
    expect(shares.get("business.b")).toEqual({ line12: 1000000 });
  });

  it("is a gap when the allocations do not add up to line 12", () => {
    const allocated = parts.map((each) =>
      part(each.key, { ...each.depreciation, section179Allocation: 1000000 }),
    );
    expect(section179Shares(allocated).get("business.a")?.gap).toBe(ALLOCATIONS_DIFFER);
  });
});

describe("the Summary when no limit applies", () => {
  it("gives each activity its own elections and carryover", () => {
    const shares = section179Shares([
      part("business.a", {
        assets: [machine({ cost: 10000, section179Elected: 10000 })],
        section179Carryover: 500,
        section179BusinessIncome: 100000,
      }),
      part("business.b", { assets: [machine({ cost: 20000, section179Elected: 20000 })] }),
      part("rental.c", { assets: [machine({ cost: 5000, section179Elected: 0 })] }),
    ]);
    expect(shares.get("business.a")).toEqual({ line12: 10500 });
    expect(shares.get("business.b")).toEqual({ line12: 20000 });
    expect(shares.has("rental.c")).toBe(false);
  });
});

/*
 * A second business beside the hauling business, which expenses a $2,000 roof
 * on its office (qualified real property, mid-month, so the mid-quarter test
 * across the two activities does not apply).
 */
const CONSULTING_KEY = makeBusinessFactKey("quillane-consulting");
const consulting: BusinessFactValue = {
  ...hauling,
  activity: "Logistics consulting",
  code: "541614",
  name: "Quillane Logistics Consulting",
  grossReceipts: 20000,
  expenses: {},
  w2WagesPaid: 0,
  depreciation: {
    assets: [
      machine({
        description: "Office roof",
        cost: 2000,
        section179Elected: 2000,
        recoveryClass: "nonresidential_real",
        method: "SL",
        convention: "MM",
        qualifiedRealProperty: true,
      }),
    ],
  },
};

function factsWith(allocations?: { hauling: number; consulting: number }): TaxFactRow[] {
  const allocate = (value: BusinessFactValue, amount: number | undefined) => ({
    ...value,
    depreciation: { ...value.depreciation, section179Allocation: amount },
  });
  const haulingRow = base.facts.find((fact) => fact.key === HAULING_KEY)!;
  return [
    ...base.facts.map((fact) =>
      fact.key === HAULING_KEY ? { ...fact, value: allocate(hauling, allocations?.hauling) } : fact,
    ),
    {
      ...haulingRow,
      id: "f-consulting",
      key: CONSULTING_KEY,
      value: allocate(consulting, allocations?.consulting),
    },
  ];
}

async function copiesOf(facts: TaxFactRow[]) {
  const spec = getFormSpec("form-4562");
  spec.register?.();
  const catalog = await loadFromFixtures([catalogPath(spec)]);
  const filingInfo = resolveFilingInfo({
    facts: facts.map(({ key, value, category }) => ({ key, value, category })),
    decisions: base.decisions.map(({ decisionKey, decision }) => ({ decisionKey, decision })),
  });
  const count = spec.copies?.count(filingInfo) ?? 1;
  const copies = Array.from({ length: count }, (_, index) =>
    evaluateForm(
      spec.formId,
      {
        taxYear: base.taxYear,
        facts: makeFactsView(facts),
        decisions: makeDecisionsView(base.decisions),
        filingInfo: spec.copies?.select(filingInfo, index),
      },
      catalog,
    ),
  );
  return copies.map((copy) => (id: string) => {
    const found = copy.fields.find((each) => each.fieldId === `form-4562.${id}`)?.result;
    return found?.ok ? found.value : undefined;
  });
}

const LINE_2 = "0.line.2_total_cost_section_179_property";
const LINE_8 = "0.line.8_total_elected_cost";
const LINE_12 = "0.line.12_section_179_expense_deduction";
const LINE_13 = "0.line.13_carryover_to_2026";

describe("a return with two businesses that elect section 179", () => {
  it("files a Summary Form 4562 after the activities' forms", async () => {
    const [haulingCopy, consultingCopy, duplexCopy, summary] = await copiesOf(
      factsWith({ hauling: 28000, consulting: 2000 }),
    );
    expect(summary).toBeDefined();
    expect(summary("0.header.business_or_activity")).toBe("Summary");
    // Hauling's $32,000 of elections and the roof's $2,000; the $4,500 carryover.
    expect(summary(LINE_8)).toBe(34000);
    expect(summary("0.line.10_carryover_from_2024")).toBe(4500);
    expect(summary("0.line.11_business_income_limitation")).toBe(30000);
    expect(summary(LINE_12)).toBe(30000);
    expect(summary(LINE_13)).toBe(8500);
    expect(summary("0.line.14_special_depreciation_allowance")).toBeUndefined();
    // Each business's form: line 12 only.
    expect(haulingCopy(LINE_12)).toBe(28000);
    expect(haulingCopy(LINE_2)).toBeUndefined();
    expect(haulingCopy(LINE_8)).toBeUndefined();
    expect(consultingCopy(LINE_12)).toBe(2000);
    expect(consultingCopy("1.line.22_total")).toBe(2000);
    expect(duplexCopy(LINE_12)).toBeUndefined();
  });

  it("Schedule C line 13 takes the allocated line 12", () => {
    const result = evaluateScenario({
      filing: { id: "form-4562-summary", taxYear: base.taxYear },
      facts: factsWith({ hauling: 28000, consulting: 2000 }),
      decisions: base.decisions,
      authEmail: null,
    });
    const line13 = result.forms
      .get("schedule-c")
      ?.fields.find((each) => each.fieldId === "schedule-c.0.line.13")?.result;
    // The scenario's 117,492 with line 12 at 28,000 instead of 30,000.
    expect(line13?.ok && line13.value).toBe(115492);
  });

  it("asks each business for its allocation while line 12 is limited", async () => {
    const result = evaluateScenario({
      filing: { id: "form-4562-summary", taxYear: base.taxYear },
      facts: factsWith(),
      decisions: base.decisions,
      authEmail: null,
    });
    const missing = result.forms.get("form-4562")?.missingInputs ?? [];
    expect(missing).toEqual(expect.arrayContaining([HAULING_KEY, CONSULTING_KEY]));
  });
});
