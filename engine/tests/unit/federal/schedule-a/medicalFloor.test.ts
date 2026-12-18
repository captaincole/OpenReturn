/*
 * Schedule A lines 3–4 (medical and dental expense 7.5% AGI floor, IRC § 213(a)):
 * negative AGI floors line 3 at $0 so line 4 never invents deductions beyond
 * expenses actually paid (consistent with Form 172 Part II line 16 and
 * Schedule CA 540NR militaryPay.ts).
 */

import { describe, expect, it } from "vitest";
import { makeBusinessFactKey, type BusinessFactValue } from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";

const TAX_YEAR = 2025;
const USER_ID = "medical-floor-test";
const NOW = "2026-01-01T00:00:00Z";

function row(id: string, category: string, key: string, value: unknown): TaxFactRow {
  return {
    id,
    userId: USER_ID,
    taxYear: TAX_YEAR,
    category,
    key,
    value,
    sourceNote: "test",
    createdAt: NOW,
  };
}

function decision(key: string, value: unknown): AIDecisionRow {
  return decisionRow({
    userId: USER_ID,
    taxYear: TAX_YEAR,
    key,
    decision: value,
    rationale: "test",
  });
}

function evaluateNegativeAgi(medicalExpenses: number) {
  const lossBusiness: BusinessFactValue = {
    owner: "taxpayer",
    activity: "Consulting",
    name: "Loss LLC",
    accountingMethod: "cash",
    materiallyParticipated: true,
    startedThisYear: false,
    paymentsRequire1099: false,
    sellsGoods: false,
    allInvestmentAtRisk: true,
    grossReceipts: 0,
    expenses: { office: 10000 },
  };
  const facts: TaxFactRow[] = [
    row("1", "identity", "identity.name.first", "Taylor"),
    row("2", "identity", "identity.name.last", "Test"),
    row("3", "identity", "identity.ssn", "123-45-6789"),
    row("4", "identity", "identity.dob", "06/15/1985"),
    row("5", "self_employment", makeBusinessFactKey("loss-llc"), lossBusiness),
    row("6", "medical", "medical.expenses_total", medicalExpenses),
    row("7", "state_local_tax", "state_local_tax.estimated_payments", 20000),
    row("8", "state_local_tax", "state_local_tax.prior_year_balance_paid", 0),
    row("9", "state_local_tax", "state_local_tax.real_estate", 0),
    row("10", "state_local_tax", "state_local_tax.personal_property", 0),
    row("11", "mortgage", "mortgage.interest_form_1098", 0),
    row("12", "charitable", "charitable.cash", 0),
    row("13", "charitable", "charitable.noncash", 0),
    row("14", "charitable", "charitable.carryover", 0),
  ];
  const decisions: AIDecisionRow[] = [
    decision("decisions.scope.must_file_federal", true),
    decision("decisions.scope.filing_status", "single"),
    decision("decisions.scope.has_digital_assets", false),
    decision("decisions.scope.has_reportable_sales", false),
    decision("decisions.scope.must_file_schedule_c", true),
    decision("decisions.scope.must_file_schedule_a", true),
    decision("decisions.itemize_vs_standard", "itemized"),
    decision("decisions.itemized.elect_general_sales_tax", false),
    decision("decisions.scope.must_file_ca_540", false),
  ];
  const result = evaluateScenario({
    filing: { id: "med-neg-agi", taxYear: TAX_YEAR },
    facts,
    decisions,
  });
  const form = result.forms.get("schedule-a")!;
  const value = (field: string) => {
    const found = form.fields.find((each) => each.fieldId === `schedule-a.0.${field}`);
    return found?.result.ok ? found.result.value : undefined;
  };
  return { value };
}

describe("Schedule A medical floor with negative AGI", () => {
  it("floors line 3 at $0 so $0 medical expenses do not create a phantom deduction", () => {
    const { value } = evaluateNegativeAgi(0);
    expect(value("line.2_agi_from_1040")).toBe(-10000);
    expect(value("line.3_agi_multiplied")).toBe(0);
    expect(value("line.4_net_medical_dental")).toBe(0);
    expect(value("line.17_total_itemized_deductions")).toBe(20000);
  });

  it("caps line 4 at actual expenses paid when AGI is negative", () => {
    const { value } = evaluateNegativeAgi(5000);
    expect(value("line.2_agi_from_1040")).toBe(-10000);
    expect(value("line.3_agi_multiplied")).toBe(0);
    expect(value("line.4_net_medical_dental")).toBe(5000);
    expect(value("line.17_total_itemized_deductions")).toBe(25000);
  });
});
