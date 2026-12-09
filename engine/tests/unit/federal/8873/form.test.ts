/*
 * Form 8873 on a whole return: who files, the second copy, the schedules that
 * take line 52 (Schedule C Part V, Schedule E line 19), and the cases the
 * engine does not figure. The synthetic ordeith scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  DATE_OF_DEATH_KEYS,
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

  it("a fact for pre-October 1, 2000 transactions files nothing and places nothing", () => {
    const preOct2000 = {
      ...firmFact,
      value: { ...firm, transactionsAfterSept302000: false },
    };
    const run = evaluate([preOct2000], withoutDecision);
    expect(run.files("form-8873")).toBe(false);
    expect(run.value("schedule-c", "1.line.48")).toBeUndefined();
  });

  it("the decision true with pre-October 1, 2000 transactions: lines 4a, 4b and amounts are a gap", () => {
    const preOct2000 = {
      ...firmFact,
      value: { ...firm, transactionsAfterSept302000: false },
    };
    const run = evaluate([preOct2000]);
    expect(run.gap("form-8873", "0.line.4a_foreign_economic_process_excepted")).toMatch(
      /September 30, 2000/,
    );
    expect(run.gap("form-8873", "0.line.4b_1_50_percent_direct_cost_test")).toMatch(
      /September 30, 2000/,
    );
    expect(run.gap("form-8873", "0.line.15_foreign_trading_gross_receipts_col_a_dollars")).toMatch(
      /September 30, 2000/,
    );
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

describe("Form 8873: short tax year annualization for the $5 million test (8873-F2)", () => {
  const deathFact = (key: string, value: string): TaxFactRow => ({
    ...firmFact,
    id: `f-${key}`,
    category: "identity",
    key,
    value,
  });

  const withFilingStatus = (status: string): AIDecisionRow[] => [
    ...base.decisions.filter((row) => row.decisionKey !== "decisions.scope.filing_status"),
    {
      ...base.decisions.find((row) => row.decisionKey === "decisions.scope.filing_status")!,
      decision: status,
    },
  ];

  const threeMillion = () =>
    withValue(firmFact, { receipts: { ...firm.receipts, leaseOrRental: 2_925_000 } });

  it("a single decedent who dies mid-2025 with $3M FTGR gets an unsupported gap on lines 4a, 4b and amounts", () => {
    const run = evaluate([threeMillion(), deathFact(DATE_OF_DEATH_KEYS.taxpayer, "06/30/2025")]);
    expect(run.gap("form-8873", "0.line.4a_foreign_economic_process_excepted")).toMatch(
      /annualiz/i,
    );
    expect(run.gap("form-8873", "0.line.4b_1_50_percent_direct_cost_test")).toMatch(/annualiz/i);
    expect(run.gap("form-8873", "0.line.4b_2_85_percent_direct_cost_test")).toMatch(/annualiz/i);
    expect(run.gap("form-8873", LINE_52)).toMatch(/annualiz/i);
    expect(run.value("schedule-c", "1.line.48")).toBeUndefined();
  });

  it("a single decedent who dies mid-2025 with low FTGR ($150k) still passes line 4a when annualized receipts cannot exceed $5M", () => {
    const run = evaluate([firmFact, deathFact(DATE_OF_DEATH_KEYS.taxpayer, "06/30/2025")]);
    expect(run.value("form-8873", "0.line.4a_foreign_economic_process_excepted")).toBe(true);
    expect(run.value("form-8873", LINE_52)).toBe(7_000);
    expect(run.value("schedule-c", "1.line.48")).toBe(7_000);
  });

  it("death on Dec 31, 2025 or in 2026 is a full 12-month year and does not trigger the short-year gap", () => {
    const dec31 = evaluate([threeMillion(), deathFact(DATE_OF_DEATH_KEYS.taxpayer, "12/31/2025")]);
    expect(dec31.value("form-8873", "0.line.4a_foreign_economic_process_excepted")).toBe(true);
    const nextYear = evaluate([
      threeMillion(),
      deathFact(DATE_OF_DEATH_KEYS.taxpayer, "02/15/2026"),
    ]);
    expect(nextYear.value("form-8873", "0.line.4a_foreign_economic_process_excepted")).toBe(true);
  });

  it("unannualized receipts already over $5M proceed to line 4b without a short-year gap", () => {
    const over5M = withValue(firmFact, {
      receipts: { ...firm.receipts, leaseOrRental: 5_100_000 },
      foreignDirectCostTest: "fifty_percent",
    });
    const run = evaluate([over5M, deathFact(DATE_OF_DEATH_KEYS.taxpayer, "06/30/2025")]);
    expect(run.value("form-8873", "0.line.4a_foreign_economic_process_excepted")).toBeUndefined();
    expect(run.value("form-8873", "0.line.4b_1_50_percent_direct_cost_test")).toBe(true);
  });

  it("on MFJ a 2025 death of a spouse or both spouses triggers the short-year gap; on MFS a spouse death does not", () => {
    const mfjBoth = evaluate(
      [
        threeMillion(),
        deathFact(DATE_OF_DEATH_KEYS.taxpayer, "06/30/2025"),
        deathFact(DATE_OF_DEATH_KEYS.spouse, "07/15/2025"),
      ],
      withFilingStatus("married_filing_jointly"),
    );
    expect(mfjBoth.gap("form-8873", "0.line.4a_foreign_economic_process_excepted")).toMatch(
      /annualiz/i,
    );
    const mfjOne = evaluate(
      [threeMillion(), deathFact(DATE_OF_DEATH_KEYS.spouse, "06/30/2025")],
      withFilingStatus("married_filing_jointly"),
    );
    expect(mfjOne.gap("form-8873", "0.line.4a_foreign_economic_process_excepted")).toMatch(
      /annualiz/i,
    );
    const mfsSpouseOnly = evaluate(
      [threeMillion(), deathFact(DATE_OF_DEATH_KEYS.spouse, "06/30/2025")],
      withFilingStatus("married_filing_separately"),
    );
    expect(mfsSpouseOnly.value("form-8873", "0.line.4a_foreign_economic_process_excepted")).toBe(
      true,
    );
  });
});
