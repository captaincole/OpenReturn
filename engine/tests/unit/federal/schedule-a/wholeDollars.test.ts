/*
 * Schedule A takes whole dollars, and its totals add the lines as they print:
 * "If you do round to whole dollars, you must round all amounts"
 * (irs-1040-inst-2025::sec::rounding-off-to-whole::b01), "Add lines 5a through
 * 5c" (irs-1040sa-face-2025::sec::face-page-1::b01). jisao and tcb-ca-005, two
 * California itemizers, with cents on their documents.
 */

import { describe, expect, it } from "vitest";
import {
  ALL_TO_FIFTY_PERCENT_ORGANIZATIONS,
  INVESTMENT_INTEREST_KEYS,
  makeInterestFactKey,
  MORTGAGE_KEYS,
  STATE_INCOME_TAX_KEYS,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { jisaoScenario } from "../../../scenarios/synthetic/jisao/index.js";
import { tcbCa005Scenario } from "../../../scenarios/tcb-ca-005/index.js";
import type { Scenario } from "../../../types.js";

/* The lines of a scenario with the amounts of some facts changed or added. */
function linesOf(base: Scenario, changes: Record<string, unknown>) {
  const kept = base.facts.filter((fact) => !(fact.key in changes));
  const changed = Object.entries(changes).map(([key, value]) => {
    const stated = base.facts.find((fact) => fact.key === key);
    const added = { ...base.facts[0], id: `f-${key}`, category: key.split(".")[0], key };
    return { ...(stated ?? added), value } as TaxFactRow;
  });
  const { forms } = evaluateScenario({
    filing: { id: "whole-dollars", taxYear: base.taxYear },
    facts: [...kept, ...changed],
    decisions: base.decisions,
  });
  return (fieldId: string) => {
    const form = forms.get(fieldId.split(".")[0]!)!;
    const { result } = form.fields.find((field) => field.fieldId === fieldId)!;
    return result.ok ? result.value : undefined;
  };
}

describe("a return whose documents have cents", () => {
  const line = linesOf(jisaoScenario, {
    "medical.expenses_total": 14000.4,
    [STATE_INCOME_TAX_KEYS.estimatedPayments]: 100.3,
    [STATE_INCOME_TAX_KEYS.priorYearBalancePaid]: 50.3,
    "state_local_tax.real_estate": 8400.45,
    "state_local_tax.personal_property": 120.45,
    [MORTGAGE_KEYS.interestForm1098]: 16200.4,
    [MORTGAGE_KEYS.pointsNotForm1098]: 300.4,
    "charitable.cash": 3500.4,
    "charitable.noncash": 200.4,
    "charitable.carryover": 1000.4,
    [makeInterestFactKey("treasury-direct")]: { payerName: "U.S. Treasury", box3: 1800.35 },
  });
  const scheduleA = (id: string) => line(`schedule-a.0.line.${id}`);

  it("rounds each stated amount on its own line", () => {
    expect(scheduleA("1_medical_dental_expenses")).toBe(14000);
    expect(scheduleA("5b_real_estate_taxes")).toBe(8400);
    expect(scheduleA("5c_personal_property_taxes")).toBe(120);
    expect(scheduleA("8a_mortgage_interest_form1098")).toBe(16200);
    expect(scheduleA("8c_points_not_form1098")).toBe(300);
    expect(scheduleA("11_gifts_cash_check")).toBe(3500);
    expect(scheduleA("12_gifts_other_than_cash")).toBe(200);
    expect(scheduleA("13_gifts_carryover")).toBe(1000);
  });

  it("keeps the cents while it adds the documents of line 5a", () => {
    // $13,816 withheld + $100.30 + $50.30 = $13,966.60.
    expect(scheduleA("5a_state_local_income_or_sales_tax")).toBe(13967);
  });

  it("adds the lines as they print", () => {
    expect(scheduleA("4_net_medical_dental")).toBe(14000 - 12979);
    // With the cents, 22,487.50 would print 22,488.
    expect(scheduleA("5d_total_state_local_taxes")).toBe(13967 + 8400 + 120);
    expect(scheduleA("8e_total_mortgage_interest_points")).toBe(16200 + 300);
    expect(scheduleA("14_total_gifts")).toBe(3500 + 200 + 1000);
    // Line 7 adds $350 of other taxes; line 16 is $800.
    expect(scheduleA("17_total_itemized_deductions")).toBe(
      1021 + (22487 + 350) + 16500 + 4700 + 800,
    );
    expect(line("form-1040.line.12e")).toBe(45858);
    expect(line("form-1040.line.15")).toBe(173050 - 45858);
  });

  it("Schedule CA (540) and Form 540 take the same whole dollars", () => {
    expect(line("schedule-ca.0.line.2b_subtractions")).toBe(1800);
    // $1,800 of Treasury interest, $1,500 of stated column B amounts.
    expect(line("form-540.line.14_ca_adjustments_subtractions")).toBe(3300);
    // Column A less the state tax, foreign tax and lottery losses ($300), plus column C ($3,900).
    expect(line("schedule-ca.5.page2.total_itemized_18_combined")).toBe(
      45858 - (13967 + 350 + 300) + 3900,
    );
    // Plus the job expenses over 2% of AGI ($789) and line 27 ($380).
    expect(line("form-540.line.18_deductions")).toBe(35141 + 789 + 380);
    expect(line("form-540.line.19_taxable_income")).toBe(183850 - 36310);
  });
});

describe("investment interest with cents (Schedule A line 9)", () => {
  const KEYS = INVESTMENT_INTEREST_KEYS;

  it("Form 4952 and FTB 3526 add lines 1 and 2 as they print", () => {
    const line = linesOf(tcbCa005Scenario, {
      [KEYS.expensePaid]: 1250.4,
      [KEYS.disallowedCarryover]: 650.4,
    });
    expect(line("form-4952.0.line.1_investment_interest_paid")).toBe(1250);
    expect(line("form-4952.0.line.2_disallowed_prior_year_interest")).toBe(650);
    expect(line("form-4952.0.line.3_total_investment_interest")).toBe(1900);
    expect(line("form-3526.0.line.1_investment_interest_paid")).toBe(1250);
    expect(line("form-3526.0.line.2_disallowed_prior_year_interest")).toBe(650);
    // Net investment income does not limit FTB 3526, so its line 8 is all of line 3.
    expect(line("form-3526.0.line.8_investment_interest_deduction")).toBe(1900);
  });

  it("the same carryover for the AMT makes no adjustment", () => {
    // Electing all $4,870 of qualified dividends keeps net investment income above the expense.
    const line = linesOf(tcbCa005Scenario, {
      [KEYS.electedQualifiedDividendsAndGain]: 4870,
      [KEYS.disallowedCarryover]: 650.5,
      [KEYS.amtDisallowedCarryover]: 650.5,
      [KEYS.caDisallowedCarryover]: 650.5,
      [KEYS.caAmtDisallowedCarryover]: 650.5,
    });
    expect(line("form-4952.0.line.8_investment_interest_deduction")).toBe(1901);
    expect(line("form-6251.0.line.2c_investment_interest_expense")).toBeUndefined();
    expect(line("schedule-p.0.line.7_investment_interest_adjustment")).toBe(0);
  });

  it("without Form 4952, line 9 is the interest paid in whole dollars", () => {
    // $330 of interest is more than the expense: the Who Must File exception.
    const line = linesOf(tcbCa005Scenario, {
      [KEYS.expensePaid]: 100.4,
      [KEYS.disallowedCarryover]: 0,
      [KEYS.investmentExpenses]: 0,
    });
    expect(line("schedule-a.0.line.9_investment_interest")).toBe(100);
    expect(line("schedule-a.0.line.10_total_interest")).toBe(8059 + 100);
  });
});

describe("cash gifts before the percentage limits", () => {
  it("puts all the stated cash in its own category before rounding line 11", () => {
    const line = linesOf(jisaoScenario, {
      "charitable.cash": 60000.5,
      "charitable.carryover": 0,
      [ALL_TO_FIFTY_PERCENT_ORGANIZATIONS]: false,
      "charitable.cash_to_other_organizations": 60000.5,
    });
    // The 30% limit is $51,915. There was no additional cash from a K-1.
    expect(line("schedule-a.0.line.11_gifts_cash_check")).toBe(51915);
    expect(line("form-1040.line.12e")).toBe(92502);
  });

  it("does not need a breakdown for $34,609.99, just under 20% of $173,050", () => {
    const line = linesOf(jisaoScenario, {
      "charitable.cash": 34509.5,
      "charitable.noncash": 100.49,
      "charitable.carryover": 0,
      [ALL_TO_FIFTY_PERCENT_ORGANIZATIONS]: false,
    });
    expect(line("schedule-a.0.line.11_gifts_cash_check")).toBe(34510);
    expect(line("schedule-a.0.line.14_total_gifts")).toBe(34610);
  });
});
