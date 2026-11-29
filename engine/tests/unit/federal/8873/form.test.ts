/*
 * Form 8873 on a whole return: who files, the second copy, the schedules that
 * take line 52 (Schedule C Part V, Schedule E line 19), and the cases the
 * engine does not figure. The synthetic ordeith scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  isExtraterritorialIncomeFactKey,
  type ExtraterritorialIncomeFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import {
  FORM_8873_PENDING_KEY,
  MUST_FILE_8873_KEY,
} from "../../../../src/federal/8873/resolveInfo.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { ordeithScenario as base } from "../../../scenarios/synthetic/ordeith/index.js";

const isForm = (fact: TaxFactRow) => isExtraterritorialIncomeFactKey(fact.key);
const otherFacts = base.facts.filter((fact) => !isForm(fact));
const [firmFact, royaltyFact] = base.facts.filter(isForm);
const firm = firmFact.value as ExtraterritorialIncomeFactValue;

const withValue = (
  row: TaxFactRow,
  value: Partial<ExtraterritorialIncomeFactValue>,
): TaxFactRow => ({
  ...row,
  value: { ...(row.value as ExtraterritorialIncomeFactValue), ...value },
});

const withoutDecision = base.decisions.filter((row) => row.decisionKey !== MUST_FILE_8873_KEY);
const withDecision = (value: boolean): AIDecisionRow[] => [
  ...withoutDecision,
  { ...base.decisions.find((row) => row.decisionKey === MUST_FILE_8873_KEY)!, decision: value },
];

function evaluate(forms: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-8873-test", taxYear: base.taxYear },
    facts: [...otherFacts, ...forms],
    decisions,
    authEmail: null,
  });
  const form = (formId: string) => result.forms.get(formId);
  const files = (formId: string) => {
    const mustFile = form(formId)?.mustFile;
    return mustFile?.ok ? mustFile.value : undefined;
  };
  const field = (formId: string, id: string) =>
    form(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (formId: string, id: string) => {
    const result = field(formId, id);
    return result?.ok ? result.value : undefined;
  };
  const gap = (formId: string, id: string) => {
    const result = field(formId, id);
    return result && !result.ok ? JSON.stringify(result) : undefined;
  };
  return { result, files, value, gap, pending: pendingInputs(result) };
}

const LINE_52 = "1.line.52_extraterritorial_income_exclusion_dollars";

describe("Form 8873: who files", () => {
  it("no fact and no decision: no form, and the schedules have no exclusion", () => {
    const run = evaluate([], withoutDecision);
    expect(run.files("form-8873")).toBe(false);
    expect(run.value("schedule-c", "1.line.48")).toBeUndefined();
    expect(run.value("schedule-c", "0.line.31")).toBe(95_000);
    expect(run.value("schedule-e", "0.line.19_other_a")).toBeUndefined();
  });

  it("a fact certifying transactions before 2005 files the form with no decision", () => {
    const run = evaluate([firmFact, royaltyFact], withoutDecision);
    expect(run.files("form-8873")).toBe(true);
    expect(run.value("schedule-c", "1.line.48")).toBe(7_000);
  });

  it("a fact for later transactions files nothing and places nothing", () => {
    const run = evaluate([withValue(firmFact, { transactionsBefore2005: false })], withoutDecision);
    expect(run.files("form-8873")).toBe(false);
    expect(run.value("schedule-c", "1.line.48")).toBeUndefined();
  });

  it("the decision true with a fact for later transactions: every amount line is a gap", () => {
    const run = evaluate([withValue(firmFact, { transactionsBefore2005: false })]);
    expect(run.gap("form-8873", "0.line.15_foreign_trading_gross_receipts_col_a_dollars")).toMatch(
      /before 2005/,
    );
    expect(run.value("schedule-c", "1.line.48")).toBeUndefined();
  });

  it("the decision true with no fact: Cade records the form's amounts", () => {
    const run = evaluate([]);
    expect(run.files("form-8873")).toBe(true);
    expect(run.pending.pendingFacts).toContain(FORM_8873_PENDING_KEY);
  });

  it("the decision false while a fact places an exclusion: the decision stays open", () => {
    const run = evaluate([firmFact, royaltyFact], withDecision(false));
    expect(run.pending.pendingDecisions).toContain(MUST_FILE_8873_KEY);
  });
});

describe("Form 8873: line 52 on the schedules", () => {
  it("the first copy goes to Schedule C Part V with the instructions' description", () => {
    const run = evaluate([firmFact, royaltyFact]);
    expect(run.value("schedule-c", "1.line.48_description_1")).toBe(
      "Extraterritorial income exclusion from Form 8873",
    );
    expect(run.value("schedule-c", "1.line.48_amount_1")).toBe(7_000);
    expect(run.value("schedule-c", "0.line.27b")).toBe(7_000);
  });

  it("the second copy (leasing method, no reduction) goes to Schedule E line 19", () => {
    const run = evaluate([firmFact, royaltyFact]);
    const copies = run.result.filingInfo.form8873Copies!;
    expect(copies).toHaveLength(2);
    expect(copies[1].part4).toMatchObject({ line43: 17_500, line44: 5_250, line45: 5_250 });
    expect(copies[1].part4).toMatchObject({ leasingMethod: true, line52: 5_250 });
    expect(run.value("schedule-e", "0.line.19_other_a")).toBe(5_250);
  });

  it("4a counts both forms' receipts: over $5 million, line 4b shows the stated test", () => {
    const big = withValue(firmFact, {
      receipts: { ...firm.receipts, leaseOrRental: 5_000_000 },
      foreignDirectCostTest: "eighty_five_percent",
    });
    const run = evaluate([big, royaltyFact]);
    expect(run.value("form-8873", "0.line.4a_foreign_economic_process_excepted")).toBeUndefined();
    expect(run.value("form-8873", "0.line.4b_2_85_percent_direct_cost_test")).toBe(true);
    expect(run.value("form-8873", "0.line.4b_1_50_percent_direct_cost_test")).toBeUndefined();
  });

  it("over $5 million with no stated test: Part II waits and Cade asks", () => {
    const big = withValue(firmFact, { receipts: { ...firm.receipts, leaseOrRental: 5_000_000 } });
    const run = evaluate([big, royaltyFact]);
    expect(run.value("form-8873", "0.line.8_lease_rental_col_a_dollars")).toBeUndefined();
    expect(run.pending.pendingFacts).toContain(firmFact.key);
  });

  it("an activity not on the return makes line 52 a gap and places nothing", () => {
    const lost = withValue(firmFact, {
      activity: { kind: "business", businessKey: "business.gone" },
    });
    const run = evaluate([lost, royaltyFact]);
    expect(run.gap("form-8873", LINE_52)).toMatch(/not on this return/);
    expect(run.value("schedule-c", "1.line.48")).toBeUndefined();
  });
});

describe("Form 8873: stated amounts the form cannot take", () => {
  it("managerial services with less than half the receipts from property: a gap", () => {
    const mostlyServices = withValue(firmFact, {
      receipts: { ...firm.receipts, leaseOrRental: 1_000, leaseServices: 0 },
    });
    const run = evaluate([mostlyServices]);
    expect(run.gap("form-8873", "0.line.13_managerial_services_col_a_dollars")).toMatch(/50%/);
  });

  it("line 7 more than line 6: a gap", () => {
    const run = evaluate([
      withValue(royaltyFact, { receipts: { sale: 100, saleOfFormerlyLeased: 200 } }),
    ]);
    expect(run.gap("form-8873", "0.line.7_leased_property_sale_col_b_dollars")).toMatch(/line 7/);
  });

  it("a grouping election with column (b) amounts: a gap", () => {
    const run = evaluate([withValue(firmFact, { reportingBasis: "group_of_transactions" })]);
    expect(run.gap("form-8873", "0.line.16_add_lines_7_to_14_col_b_dollars")).toMatch(
      /on the basis of groups/,
    );
  });

  it("a grouping election with no column (b): box (2) and the form's lines", () => {
    const grouped = withValue(firmFact, {
      reportingBasis: "group_of_transactions",
      receipts: { engineeringOrArchitectural: 50_000 },
      otherExpenses: { foreignTrade: 20_000 },
      boycottAndBribesReduction: undefined,
    });
    const run = evaluate([grouped]);
    expect(run.value("form-8873", "0.line.5c_2_group_of_transactions")).toBe(true);
    expect(run.value("form-8873", "0.line.5c_1_a_aggregate_on_form")).toBeUndefined();
    // Line 20 = 30,000; line 38 = 4,500; line 42 = min(600, 9,000).
    expect(run.value("form-8873", LINE_52)).toBe(4_500);
  });
});
