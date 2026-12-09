/*
 * porter — line-by-line expected values from the publicly disclosed 2025
 * federal return (10 forms). Every dollar matches the filed return.
 */

import type { ExpectedResults } from "../../types.js";

const SCHEDULE_C: Partial<ExpectedResults> = {
  engineFields: {
    "schedule-c.0.line.1": 3543,
    "schedule-c.0.line.3": 3543,
    "schedule-c.0.line.5": 3543,
    "schedule-c.0.line.7": 3543,
    "schedule-c.0.line.29": 3543,
    "schedule-c.0.line.31": 3543,
  },
};

const SCHEDULE_SE: Partial<ExpectedResults> = {
  engineFields: {
    "schedule-se.0.line.2": 3543,
    "schedule-se.0.line.3": 3543,
    "schedule-se.0.line.4a": 3272,
    "schedule-se.0.line.4c": 3272,
    "schedule-se.0.line.6": 3272,
    "schedule-se.0.line.8a": 192998,
    "schedule-se.0.line.11": 95,
    "schedule-se.0.line.12": 95,
    "schedule-se.0.line.13": 48,
  },
};

const SCHEDULE_1: Partial<ExpectedResults> = {
  engineFields: {
    "schedule-1.0.line.3": 3543,
    "schedule-1.0.line.10": 3543,
    "schedule-1.1.line.15": 48,
    "schedule-1.1.line.16": 699,
    "schedule-1.1.line.26": 747,
  },
};

const SCHEDULE_A: Partial<ExpectedResults> = {
  engineFields: {
    "schedule-a.0.line.2_agi_from_1040": 300179,
    "schedule-a.0.line.3_agi_multiplied": 22513,
    "schedule-a.0.line.5a_state_local_income_or_sales_tax": 28094,
    "schedule-a.0.line.5b_real_estate_taxes": 7074,
    "schedule-a.0.line.5c_personal_property_taxes": 245,
    "schedule-a.0.line.5d_total_state_local_taxes": 35413,
    "schedule-a.0.line.5e_salt_cap": 35413,
    "schedule-a.0.line.7_total_taxes": 35413,
    "schedule-a.0.line.8a_mortgage_interest_form1098": 11512,
    "schedule-a.0.line.8e_total_mortgage_interest_points": 11512,
    "schedule-a.0.line.10_total_interest": 11512,
    "schedule-a.0.line.17_total_itemized_deductions": 46925,
  },
};

const FORM_8959: Partial<ExpectedResults> = {
  engineFields: {
    "form-8959.0.line.1_medicare_wages_tips": 320719,
    "form-8959.0.line.4_total_medicare_wages": 320719,
    "form-8959.0.line.5_filing_status_threshold_wages": 200000,
    "form-8959.0.line.6_excess_medicare_wages": 120719,
    "form-8959.0.line.7_additional_medicare_tax_wages": 1086,
    "form-8959.0.line.8_self_employment_income": 3272,
    "form-8959.0.line.9_filing_status_threshold_se": 200000,
    "form-8959.0.line.10_medicare_wages_from_line4": 320719,
    "form-8959.0.line.12_excess_se_income": 3272,
    "form-8959.0.line.13_additional_medicare_tax_se": 29,
    "form-8959.0.line.18_total_additional_medicare_tax": 1115,
    "form-8959.0.line.19_medicare_tax_withheld": 5584,
    "form-8959.0.line.20_medicare_wages_from_line1": 320719,
    "form-8959.0.line.21_regular_medicare_tax_on_wages": 4650,
    "form-8959.0.line.22_additional_medicare_tax_withholding_wages": 934,
    "form-8959.0.line.24_total_additional_medicare_tax_withholding": 934,
  },
};

const FORM_8960: Partial<ExpectedResults> = {
  engineFields: {
    "form-8960.0.line.1": 215,
    "form-8960.0.line.4a": 3543,
    "form-8960.0.line.4b": -3543,
    "form-8960.0.line.8": 215,
    "form-8960.0.line.9b": 20,
    "form-8960.0.line.9d": 20,
    "form-8960.0.line.11": 20,
    "form-8960.0.line.12": 195,
    "form-8960.0.line.13": 300179,
    "form-8960.0.line.14": 200000,
    "form-8960.0.line.15": 100179,
    "form-8960.0.line.16": 195,
    "form-8960.0.line.17": 7,
  },
};

const FORM_8995_A: Partial<ExpectedResults> = {
  engineFields: {
    "form-8995-a.0.line.2_a": 2796,
    "form-8995-a.0.line.3_a": 559,
    "form-8995-a.0.line.4_a": 0,
    "form-8995-a.0.line.5_a": 0,
    "form-8995-a.0.line.6_a": 0,
    "form-8995-a.0.line.7_a": 0,
    "form-8995-a.0.line.8_a": 0,
    "form-8995-a.0.line.9_a": 0,
    "form-8995-a.0.line.10_a": 0,
    "form-8995-a.0.line.11_a": 0,
    "form-8995-a.0.line.13_a": 0,
    "form-8995-a.0.line.15_a": 0,
    "form-8995-a.0.line.16": 0,
    "form-8995-a.1.line.27": 0,
    "form-8995-a.1.line.32": 0,
    "form-8995-a.1.line.33": 253254,
    "form-8995-a.1.line.35": 253254,
    "form-8995-a.1.line.36": 50651,
    "form-8995-a.1.line.37": 0,
    "form-8995-a.1.line.39": 0,
  },
};

const SCHEDULE_2: Partial<ExpectedResults> = {
  engineFields: {
    "schedule-2.0.line.4_self_employment_tax": 95,
    "schedule-2.0.line.11_additional_medicare_tax": 1115,
    "schedule-2.0.line.12_net_investment_income_tax": 7,
    "schedule-2.1.line.21_total_other_taxes": 1217,
  },
};

const SCHEDULE_3: Partial<ExpectedResults> = {
  engineFields: {
    "schedule-3.0.line.11": 1047,
    "schedule-3.0.line.15": 1047,
  },
};

const FORM_1040: Partial<ExpectedResults> = {
  engineFields: {
    "form-1040.line.1a": 297168,
    "form-1040.line.1z": 297168,
    "form-1040.line.2b": 215,
    "form-1040.line.8": 3543,
    "form-1040.line.9": 300926,
    "form-1040.line.10": 747,
    "form-1040.line.11a": 300179,
    "form-1040.line.11b": 300179,
    "form-1040.line.12e": 46925,
    "form-1040.line.14": 46925,
    "form-1040.line.15": 253254,
    "form-1040.line.16": 56448,
    "form-1040.line.18": 56448,
    "form-1040.line.22": 56448,
    "form-1040.line.23": 1217,
    "form-1040.line.24": 57665,
    "form-1040.line.25a": 60634,
    "form-1040.line.25c": 934,
    "form-1040.line.25d": 61568,
    "form-1040.line.31": 1047,
    "form-1040.line.32": 1047,
    "form-1040.line.33": 62615,
    "form-1040.line.34": 4950,
    "form-1040.line.35a": 4950,
  },
  renderedChecked: ["form-1040.header.filing_status_hoh", "form-1040.header.digital_assets_no"],
};

const EXPECTED: Record<string, Partial<ExpectedResults>> = {
  "schedule-c": SCHEDULE_C,
  "schedule-se": SCHEDULE_SE,
  "schedule-1": SCHEDULE_1,
  "schedule-a": SCHEDULE_A,
  "form-8959": FORM_8959,
  "form-8960": FORM_8960,
  "form-8995-a": FORM_8995_A,
  "schedule-2": SCHEDULE_2,
  "schedule-3": SCHEDULE_3,
  "form-1040": FORM_1040,
};

export function porterExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
