/*
 * Form 8865 pages 3 and 4: Schedule B (income statement) and Schedule K
 * (partners' distributive share items). "Only Category 1 filers must complete
 * Form 8865, Schedule K" (irs-8865-inst-2025::sec::schedule-k::b01); Schedule B
 * likewise (schedule-b-income::b01). The lines are lines.ts.
 */

import type { ScheduleKTypedLine } from "../../facts/index.js";
import { unsupported } from "../../types.js";
import { fromCopy, fromStatements, type Binding } from "./access.js";
import type { SchedulesCompleted } from "./categories.js";
import type { ScheduleBLine, ScheduleKLine } from "./lines.js";
import { attachesForm1065K2K3, hasInternationalItems } from "./requiredAttachments.js";

const NO_SCHEDULE_K2_K3 =
  "Schedule K line 16: items of international tax relevance require Schedules K-2 and K-3 " +
  "(Form 8865) (irs-8865-inst-2025::sec::line-16::b01). The partnership files no Form 1065 whose " +
  "K-2 and K-3 the filer could attach instead (relief-for-category-1-and-2-filers-when-the::b01), " +
  "so the filer completes them, and the engine does not fill Schedules K-2 and K-3 (Form 8865).";

const SCHEDULE_B_FIELDS: Array<[string, ScheduleBLine]> = [
  ["1a_gross_receipts_sales", "1a"],
  ["1b_returns_allowances", "1b"],
  ["1c_net_receipts", "1c"],
  ["2_cost_of_goods_sold", "2"],
  ["3_gross_profit", "3"],
  ["4_income_other_partnerships", "4"],
  ["5_net_farm_profit", "5"],
  ["6_net_gain_form_4797", "6"],
  ["7_other_income", "7"],
  ["8_total_income", "8"],
  ["9_salaries_wages", "9"],
  ["10_guaranteed_payments", "10"],
  ["11_repairs_maintenance", "11"],
  ["12_bad_debts", "12"],
  ["13_rent", "13"],
  ["14_taxes_licenses", "14"],
  ["15_interest", "15"],
  ["16a_depreciation", "16a"],
  ["16b_depreciation_elsewhere", "16b"],
  ["16c_net_depreciation", "16c"],
  ["17_depletion", "17"],
  ["18_retirement_plans", "18"],
  ["19_employee_benefits", "19"],
  ["20_other_deductions", "20"],
  ["21_total_deductions", "21"],
  ["22_ordinary_business_income", "22"],
];

/* Schedule K amount fields: page 3 ("2.") and page 4 ("3."). */
const SCHEDULE_K_FIELDS: Array<[string, ScheduleKLine]> = [
  ["2.sched_k.1_ordinary_business_income", "1"],
  ["2.sched_k.2_net_rental_real_estate", "2"],
  ["2.sched_k.3a_other_gross_rental", "3a"],
  ["2.sched_k.3b_other_rental_expenses", "3b"],
  ["2.sched_k.3c_other_net_rental", "3c"],
  ["2.sched_k.4a_guaranteed_services", "4a"],
  ["2.sched_k.4b_guaranteed_capital", "4b"],
  ["2.sched_k.4c_guaranteed_total", "4c"],
  ["2.sched_k.5_interest_income", "5"],
  ["2.sched_k.6a_ordinary_dividends", "6a"],
  ["2.sched_k.6b_qualified_dividends", "6b"],
  ["2.sched_k.6c_dividend_equivalents", "6c"],
  ["2.sched_k.7_royalties", "7"],
  ["2.sched_k.8_net_short_term_gain", "8"],
  ["2.sched_k.9a_net_long_term_gain", "9a"],
  ["2.sched_k.9b_collectibles_gain", "9b"],
  ["2.sched_k.9c_unrecaptured_1250_gain", "9c"],
  ["2.sched_k.10_net_section_1231_gain", "10"],
  ["2.sched_k.12_section_179_deduction", "12"],
  ["2.sched_k.13a_contributions", "13a"],
  ["2.sched_k.13b_investment_interest_expense", "13b"],
  ["3.sched_k.14a_net_se_earnings", "14a"],
  ["3.sched_k.14b_gross_farming_income", "14b"],
  ["3.sched_k.14c_gross_nonfarm_income", "14c"],
  ["3.sched_k.15a_low_income_housing_42j5", "15a"],
  ["3.sched_k.15b_low_income_housing_other", "15b"],
  ["3.sched_k.15c_rehab_expenditures", "15c"],
  ["3.sched_k.17a_post_1986_depreciation", "17a"],
  ["3.sched_k.17b_adjusted_gain_loss", "17b"],
  ["3.sched_k.17c_depletion", "17c"],
  ["3.sched_k.17d_oil_gas_gross_income", "17d"],
  ["3.sched_k.17e_oil_gas_deductions", "17e"],
  ["3.sched_k.17f_other_amt_items", "17f"],
  ["3.sched_k.18a_tax_exempt_interest", "18a"],
  ["3.sched_k.18b_other_tax_exempt_income", "18b"],
  ["3.sched_k.18c_nondeductible_expenses", "18c"],
  ["3.sched_k.19a_distributions_cash", "19a"],
  ["3.sched_k.19b_distributions_other_property", "19b"],
  ["3.sched_k.20a_investment_income", "20a"],
  ["3.sched_k.20b_investment_expenses", "20b"],
  ["3.sched_k.21_total_foreign_taxes", "21"],
];

/* The typed lines: [type field, amount field, line]. */
const SCHEDULE_K_TYPED_FIELDS: Array<[string, string, ScheduleKTypedLine]> = [
  ["2.sched_k.11_1_other_income_type", "2.sched_k.11_2_other_income_amount", "11"],
  ["2.sched_k.13c_1_section_59e2_type", "2.sched_k.13c_2_section_59e2_amount", "13c"],
  ["2.sched_k.13d_1_other_deductions_type", "2.sched_k.13d_2_other_deductions_amount", "13d"],
  ["3.sched_k.15d_type", "3.sched_k.15d_amount", "15d"],
  ["3.sched_k.15e_type", "3.sched_k.15e_amount", "15e"],
  ["3.sched_k.15f_type", "3.sched_k.15f_amount", "15f"],
];

const onScheduleB = (completes: SchedulesCompleted) => completes.scheduleB;
const onScheduleK = (completes: SchedulesCompleted) => completes.scheduleK;

const scheduleB: Record<string, Binding> = Object.fromEntries(
  SCHEDULE_B_FIELDS.map(([field, line]): [string, Binding] => [
    `2.sched_b.${field}`,
    fromStatements(onScheduleB, (statements) => statements.scheduleB[line], true),
  ]),
);

const scheduleKAmounts: Record<string, Binding> = Object.fromEntries(
  SCHEDULE_K_FIELDS.map(([field, line]): [string, Binding] => [
    field,
    fromStatements(onScheduleK, (statements) => statements.scheduleK.amounts[line], true),
  ]),
);

const scheduleKTyped: Record<string, Binding> = Object.fromEntries(
  SCHEDULE_K_TYPED_FIELDS.flatMap(([typeField, amountField, line]): Array<[string, Binding]> => [
    [
      typeField,
      fromStatements(onScheduleK, (statements) => statements.scheduleK.typed[line]?.type, false),
    ],
    [
      amountField,
      fromStatements(onScheduleK, (statements) => statements.scheduleK.typed[line]?.amount, true),
    ],
  ]),
);

export const statementBindings: Record<string, Binding> = {
  ...scheduleB,
  ...scheduleKAmounts,
  ...scheduleKTyped,
  /*
   * Line 16: items of international tax relevance require Schedules K-2 and
   * K-3 (line-16::b01). With the Form 1065 relief the filer attaches the
   * partnership's own (requiredAttachments.ts) and the box is checked;
   * otherwise they are Form 8865's, which the engine does not fill.
   */
  "3.sched_k.16_schedule_k2_attached": fromCopy((copy) => {
    if (!hasInternationalItems(copy)) return undefined;
    return attachesForm1065K2K3(copy) ? true : unsupported(NO_SCHEDULE_K2_K3);
  }),
};
