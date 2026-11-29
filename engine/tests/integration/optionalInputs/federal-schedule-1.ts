/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^other_income\.alaska_permanent_fund_dividends$/,
    "an answer Cade records only when the user received the dividend (Schedule 1 line 8g)",
  ],
  [
    /^adjustments\.armed_forces_storage_fees_only$/,
    "an answer Cade records only for storage fees alone from an earlier move (Schedule 1 line 14 box)",
  ],
  [
    /^adjustments\.educator_expenses\.(taxpayer|spouse)$/,
    "an answer Cade records only for an eligible K-12 educator (Schedule 1 line 11)",
  ],
  [
    /^other_income\.(alimony_received|jury_duty_pay|prizes_and_awards|stock_options|other_items)$/,
    "an answer Cade records only when the user had that income (Schedule 1 lines 2a, 8h, 8i, 8k, 8z)",
  ],
  [
    /^adjustments\.(self_employed_plan_deduction|alimony_paid|jury_duty_pay_to_employer|reforestation|trade_act_benefit_repayment|discrimination_claim_fees|whistleblower_award_fees)$/,
    "an answer Cade records only when the user had that adjustment (Schedule 1 lines 16, 19a, 24a–24i)",
  ],
];
