/*
 * mahan — line-by-line expected values from the publicly disclosed 2025
 * federal return (16 forms). Every dollar matches the filed return.
 */

import type { ExpectedResults } from "../../types.js";

const SCHEDULE_C: Partial<ExpectedResults> = {
  engineFields: {
    "schedule-c.0.line.1": 4400,
    "schedule-c.0.line.3": 4400,
    "schedule-c.0.line.5": 4400,
    "schedule-c.0.line.7": 4400,
    "schedule-c.0.line.29": 4400,
    "schedule-c.0.line.31": 4400,
  },
};

const SCHEDULE_SE: Partial<ExpectedResults> = {
  engineFields: {
    "schedule-se.0.line.2": 4400,
    "schedule-se.0.line.3": 4400,
    "schedule-se.0.line.4a": 4063,
    "schedule-se.0.line.4c": 4063,
    "schedule-se.0.line.6": 4063,
    "schedule-se.0.line.9": 176100,
    "schedule-se.0.line.10": 504,
    "schedule-se.0.line.11": 118,
    "schedule-se.0.line.12": 622,
    "schedule-se.0.line.13": 311,
  },
};

const SCHEDULE_E: Partial<ExpectedResults> = {
  engineFields: {
    "schedule-e.1.line.28_row_a_col_g_passive_loss_allowed": 198,
    "schedule-e.1.line.28_row_b_col_g_passive_loss_allowed": 142,
    "schedule-e.1.line.29b_totals_col_g": 340,
    "schedule-e.1.line.31_add_loss_columns": 340,
    "schedule-e.1.line.32_total_partnership_s_corp_income": -340,
    "schedule-e.1.line.41_total_income_or_loss": -340,
  },
};

const SCHEDULE_B: Partial<ExpectedResults> = {
  engineFields: {
    "schedule-b.0.line.1_amount_1": 8767,
    "schedule-b.0.line.1_amount_2": 328,
    "schedule-b.0.line.1_amount_3": 2,
    "schedule-b.0.line.2_total_interest": 9097,
    "schedule-b.0.line.4_taxable_interest": 9097,
    "schedule-b.0.line.5_amount_1": 1160,
    "schedule-b.0.line.6_total_ordinary_dividends": 1160,
  },
};

const SCHEDULE_1: Partial<ExpectedResults> = {
  engineFields: {
    "schedule-1.0.line.3": 4400,
    "schedule-1.0.line.5": -340,
    "schedule-1.0.line.10": 4060,
    "schedule-1.1.line.15": 311,
    "schedule-1.1.line.26": 311,
  },
};

const SCHEDULE_A: Partial<ExpectedResults> = {
  engineFields: {
    "schedule-a.0.line.2_agi_from_1040": 507356,
    "schedule-a.0.line.5a_state_local_income_or_sales_tax": 41274,
    "schedule-a.0.line.5b_real_estate_taxes": 38617,
    "schedule-a.0.line.5d_total_state_local_taxes": 79891,
    "schedule-a.0.line.5e_salt_cap": 37793,
    "schedule-a.0.line.7_total_taxes": 37793,
    "schedule-a.0.line.8a_mortgage_interest_form1098": 24400,
    "schedule-a.0.line.8e_total_mortgage_interest_points": 24400,
    "schedule-a.0.line.10_total_interest": 24400,
    "schedule-a.0.line.11_gifts_cash_check": 3099,
    "schedule-a.0.line.14_total_gifts": 3099,
    "schedule-a.0.line.17_total_itemized_deductions": 65292,
  },
};

const SCHEDULE_H: Partial<ExpectedResults> = {
  engineFields: {
    "schedule-h.0.line.1": 6008,
    "schedule-h.0.line.2": 745,
    "schedule-h.0.line.3": 6008,
    "schedule-h.0.line.4": 174,
    "schedule-h.0.line.8": 919,
    "schedule-h.1.line.17.row1.taxable_wages": 6541,
    "schedule-h.1.line.17.row1.col_e_amount": 353,
    "schedule-h.1.line.17.row1.col_f_amount": 118,
    "schedule-h.1.line.17.row1.col_g_amount": 235,
    "schedule-h.1.line.18.taxable_wages_total": 235,
    "schedule-h.1.line.19": 235,
    "schedule-h.1.line.20": 6008,
    "schedule-h.1.line.21": 360,
    "schedule-h.1.line.22": 324,
    "schedule-h.1.line.23": 163,
    "schedule-h.1.line.24": 197,
    "schedule-h.1.line.25": 919,
    "schedule-h.1.line.26": 1116,
  },
};

const FORM_2441: Partial<ExpectedResults> = {
  engineFields: {
    "form-2441.0.line.1_row_1_amount_paid": 5150,
    "form-2441.0.line.1_row_2_amount_paid": 980,
    "form-2441.0.line.2_row_1_expenses": 3065,
    "form-2441.0.line.2_row_2_expenses": 3065,
    "form-2441.0.line.3_qualified_expenses_total": 6000,
    "form-2441.0.line.4_earned_income": 230001,
    "form-2441.0.line.5_spouse_earned_income": 267438,
    "form-2441.0.line.6_smallest_of_3_4_5": 6000,
    "form-2441.0.line.7_agi": 507356,
    "form-2441.0.line.9a_line_6_times_line_8": 1200,
    "form-2441.0.line.9c_add_9a_9b": 1200,
    "form-2441.0.line.10_tax_liability_limit": 95412,
    "form-2441.0.line.11_dependent_care_credit": 1200,
  },
};

const FORM_8959: Partial<ExpectedResults> = {
  engineFields: {
    "form-8959.0.line.1_medicare_wages_tips": 525255,
    "form-8959.0.line.4_total_medicare_wages": 525255,
    "form-8959.0.line.5_filing_status_threshold_wages": 250000,
    "form-8959.0.line.6_excess_medicare_wages": 275255,
    "form-8959.0.line.7_additional_medicare_tax_wages": 2477,
    "form-8959.0.line.8_self_employment_income": 4063,
    "form-8959.0.line.9_filing_status_threshold_se": 250000,
    "form-8959.0.line.10_medicare_wages_from_line4": 525255,
    "form-8959.0.line.12_excess_se_income": 4063,
    "form-8959.0.line.13_additional_medicare_tax_se": 37,
    "form-8959.0.line.18_total_additional_medicare_tax": 2514,
    "form-8959.0.line.19_medicare_tax_withheld": 8744,
    "form-8959.0.line.20_medicare_wages_from_line1": 525255,
    "form-8959.0.line.21_regular_medicare_tax_on_wages": 7616,
    "form-8959.0.line.22_additional_medicare_tax_withholding_wages": 1128,
    "form-8959.0.line.24_total_additional_medicare_tax_withholding": 1128,
  },
};

const FORM_8960: Partial<ExpectedResults> = {
  engineFields: {
    "form-8960.0.line.1": 9097,
    "form-8960.0.line.2": 1160,
    "form-8960.0.line.4a": 4060,
    "form-8960.0.line.4b": -4400,
    "form-8960.0.line.4c": -340,
    "form-8960.0.line.7": 174,
    "form-8960.0.line.8": 10091,
    "form-8960.0.line.9b": 739,
    "form-8960.0.line.9d": 739,
    "form-8960.0.line.11": 739,
    "form-8960.0.line.12": 9352,
    "form-8960.0.line.13": 507356,
    "form-8960.0.line.14": 250000,
    "form-8960.0.line.15": 257356,
    "form-8960.0.line.16": 9352,
    "form-8960.0.line.17": 355,
  },
};

const FORM_8995_A_SCHEDULE_C: Partial<ExpectedResults> = {
  engineFields: {
    "form-8995-a-schedule-c.0.line.1_col_a_qbi_a": -198,
    "form-8995-a-schedule-c.0.line.2_prior_year_carryforward": 840,
    "form-8995-a-schedule-c.0.line.3_total_losses": 1038,
    "form-8995-a-schedule-c.0.line.6_net_loss_carryforward": 1038,
  },
};

const FORM_8995_A: Partial<ExpectedResults> = {
  engineFields: {
    "form-8995-a.1.line.28": 108,
    "form-8995-a.1.line.30": 108,
    "form-8995-a.1.line.31": 22,
    "form-8995-a.1.line.32": 22,
    "form-8995-a.1.line.33": 442064,
    "form-8995-a.1.line.34": 739,
    "form-8995-a.1.line.35": 441325,
    "form-8995-a.1.line.36": 88265,
    "form-8995-a.1.line.37": 22,
    "form-8995-a.1.line.39": 22,
  },
};

const SCHEDULE_2: Partial<ExpectedResults> = {
  engineFields: {
    "schedule-2.0.line.4_self_employment_tax": 622,
    "schedule-2.0.line.9_household_employment_taxes": 1116,
    "schedule-2.0.line.11_additional_medicare_tax": 2514,
    "schedule-2.0.line.12_net_investment_income_tax": 355,
    "schedule-2.1.line.21_total_other_taxes": 4607,
  },
};

const SCHEDULE_3: Partial<ExpectedResults> = {
  engineFields: {
    "schedule-3.0.line.1": 42,
    "schedule-3.0.line.2": 1200,
    "schedule-3.0.line.8": 1242,
  },
};

const SCHEDULE_8812: Partial<ExpectedResults> = {
  engineFields: {
    "schedule-8812.0.line.1_form_1040_line_11a": 507356,
    "schedule-8812.0.line.3_modified_agi": 507356,
    "schedule-8812.0.line.4_qualifying_children_under_17": 2,
    "schedule-8812.0.line.5_qualifying_children_times_2200": 4400,
    "schedule-8812.0.line.8_total_credit_before_limit": 4400,
    "schedule-8812.0.line.9_filing_status_threshold": 400000,
    "schedule-8812.0.line.10_excess_over_threshold": 108000,
    "schedule-8812.0.line.11_phaseout_amount": 5400,
    "schedule-8812.0.line.14_child_tax_credit_and_other_dependents": 0,
  },
};

const FORM_1040: Partial<ExpectedResults> = {
  engineFields: {
    "form-1040.line.1a": 493350,
    "form-1040.line.1z": 493350,
    "form-1040.line.2b": 9097,
    "form-1040.line.3a": 739,
    "form-1040.line.3b": 1160,
    "form-1040.line.8": 4060,
    "form-1040.line.9": 507667,
    "form-1040.line.10": 311,
    "form-1040.line.11a": 507356,
    "form-1040.line.11b": 507356,
    "form-1040.line.12e": 65292,
    "form-1040.line.13a": 22,
    "form-1040.line.14": 65314,
    "form-1040.line.15": 442042,
    "form-1040.line.16": 95454,
    "form-1040.line.18": 95454,
    "form-1040.line.20": 1242,
    "form-1040.line.21": 1242,
    "form-1040.line.22": 94212,
    "form-1040.line.23": 4607,
    "form-1040.line.24": 98819,
    "form-1040.line.25a": 86445,
    "form-1040.line.25c": 1128,
    "form-1040.line.25d": 87573,
    "form-1040.line.26": 16000,
    "form-1040.line.33": 103573,
    "form-1040.line.34": 4754,
    "form-1040.line.36": 4754,
  },
  renderedChecked: ["form-1040.header.filing_status_mfj", "form-1040.header.digital_assets_no"],
};

const EXPECTED: Record<string, Partial<ExpectedResults>> = {
  "schedule-c": SCHEDULE_C,
  "schedule-se": SCHEDULE_SE,
  "schedule-e": SCHEDULE_E,
  "schedule-b": SCHEDULE_B,
  "schedule-1": SCHEDULE_1,
  "schedule-a": SCHEDULE_A,
  "schedule-h": SCHEDULE_H,
  "form-2441": FORM_2441,
  "form-8959": FORM_8959,
  "form-8960": FORM_8960,
  "form-8995-a-schedule-c": FORM_8995_A_SCHEDULE_C,
  "form-8995-a": FORM_8995_A,
  "schedule-2": SCHEDULE_2,
  "schedule-3": SCHEDULE_3,
  "schedule-8812": SCHEDULE_8812,
  "form-1040": FORM_1040,
};

export function mahanExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
