/*
 * becerra — line-by-line expected values from the publicly disclosed 2025
 * federal return (12 forms, including multi-copy Schedule E with 4 rentals
 * and multi-copy Form 8995-A). Every dollar matches the filed return.
 */

import type { ExpectedResults } from "../../types.js";

const SCHEDULE_B: Partial<ExpectedResults> = {
  engineFields: {
    "schedule-b.0.line.1_amount_1": 23866,
    "schedule-b.0.line.2_total_interest": 23866,
    "schedule-b.0.line.4_taxable_interest": 23866,
    "schedule-b.0.line.5_amount_1": 7518,
    "schedule-b.0.line.6_total_ordinary_dividends": 7518,
  },
};

const SCHEDULE_C: Partial<ExpectedResults> = {
  engineFields: {
    "schedule-c.0.line.1": 153000,
    "schedule-c.0.line.3": 153000,
    "schedule-c.0.line.5": 153000,
    "schedule-c.0.line.7": 153000,
    "schedule-c.0.line.24a": 294,
    "schedule-c.0.line.27b": 599,
    "schedule-c.0.line.28": 893,
    "schedule-c.0.line.29": 152107,
    "schedule-c.0.line.31": 152107,
    "schedule-c.1.line.48_amount_1": 599,
    "schedule-c.1.line.48": 599,
  },
};

const SCHEDULE_SE: Partial<ExpectedResults> = {
  engineFields: {
    "schedule-se.0.line.2": 15384,
    "schedule-se.0.line.3": 15384,
    "schedule-se.0.line.4a": 14207,
    "schedule-se.0.line.4c": 14207,
    "schedule-se.0.line.6": 14207,
    "schedule-se.0.line.8a": 19043,
    "schedule-se.0.line.8d": 19043,
    "schedule-se.0.line.9": 157057,
    "schedule-se.0.line.10": 1762,
    "schedule-se.0.line.11": 412,
    "schedule-se.0.line.12": 2174,
    "schedule-se.0.line.13": 1087,
  },
};

const SCHEDULE_E: Partial<ExpectedResults> = {
  engineFields: {
    "schedule-e.0.line.3_rents_received_a": 32340,
    "schedule-e.0.line.3_rents_received_b": 83400,
    "schedule-e.0.line.3_rents_received_c": 30252,
    "schedule-e.0.line.20_total_expenses_a": 6562,
    "schedule-e.0.line.20_total_expenses_b": 19475,
    "schedule-e.0.line.20_total_expenses_c": 29446,
    "schedule-e.0.line.21_income_or_loss_a": 25778,
    "schedule-e.0.line.21_income_or_loss_b": 63925,
    "schedule-e.0.line.21_income_or_loss_c": 806,
    "schedule-e.0.line.23a_total_rents": 180147,
    "schedule-e.0.line.24_income": 99282,
    "schedule-e.0.line.26_total_income_or_loss": 99282,
  },
};

const FORM_8949: Partial<ExpectedResults> = {
  engineFields: {
    "form-8949.1.part2.row1_proceeds": 2035000,
    "form-8949.1.part2.row1_cost_basis": 2295477,
    "form-8949.1.part2.row1_adjustment_amount": 260477,
    "form-8949.1.part2.row1_gain_loss": 0,
    "form-8949.1.part2.totals_proceeds": 2035000,
    "form-8949.1.part2.totals_cost_basis": 2295477,
    "form-8949.1.part2.totals_adjustment_amount": 260477,
    "form-8949.1.part2.totals_gain_loss": 0,
  },
  renderedText: {
    "form-8949.1.part2.row1_adjustment_code": "L",
  },
  renderedChecked: ["form-8949.1.part2.box_f_long_term_not_on_1099b"],
};

const SCHEDULE_D: Partial<ExpectedResults> = {
  engineFields: {
    "schedule-d.0.line.7_net_short_term_gain_loss": 0,
    "schedule-d.0.line.10_proceeds": 2035000,
    "schedule-d.0.line.10_cost": 2295477,
    "schedule-d.0.line.10_adjustments": 260477,
    "schedule-d.0.line.10_gain_loss": 0,
    "schedule-d.0.line.13_capital_gain_distributions": 26047,
    "schedule-d.0.line.15_net_long_term_gain_loss": 26047,
    "schedule-d.1.line.16_combined_gain_loss": 26047,
    "schedule-d.1.line.19_unrecaptured_sec1250_gain": 1052,
  },
};

const SCHEDULE_1: Partial<ExpectedResults> = {
  engineFields: {
    "schedule-1.0.line.3": 167491,
    "schedule-1.0.line.5": 99282,
    "schedule-1.0.line.8t": 29854,
    "schedule-1.0.line.9": 29854,
    "schedule-1.0.line.10": 296627,
    "schedule-1.1.line.15": 3124,
    "schedule-1.1.line.24f": 41,
    "schedule-1.1.line.25": 41,
    "schedule-1.1.line.26": 3165,
  },
};

const SCHEDULE_1_A: Partial<ExpectedResults> = {
  engineFields: {
    "schedule-1-a.0.line.1_agi_form_1040": 610298,
    "schedule-1-a.0.line.3_modified_agi": 610298,
    "schedule-1-a.1.line.32_senior_threshold": 150000,
    "schedule-1-a.1.line.37_enhanced_senior_deduction": 0,
    "schedule-1-a.1.line.38_total_additional_deductions": 0,
  },
};

const FORM_8959: Partial<ExpectedResults> = {
  engineFields: {
    "form-8959.0.line.1_medicare_wages_tips": 271060,
    "form-8959.0.line.4_total_medicare_wages": 271060,
    "form-8959.0.line.5_filing_status_threshold_wages": 250000,
    "form-8959.0.line.6_excess_medicare_wages": 21060,
    "form-8959.0.line.7_additional_medicare_tax_wages": 190,
    "form-8959.0.line.8_self_employment_income": 154678,
    "form-8959.0.line.9_filing_status_threshold_se": 250000,
    "form-8959.0.line.10_medicare_wages_from_line4": 271060,
    "form-8959.0.line.11_threshold_reduced_by_wages": 0,
    "form-8959.0.line.12_excess_se_income": 154678,
    "form-8959.0.line.13_additional_medicare_tax_se": 1392,
    "form-8959.0.line.18_total_additional_medicare_tax": 1582,
    "form-8959.0.line.19_medicare_tax_withheld": 4398,
    "form-8959.0.line.20_medicare_wages_from_line1": 271060,
    "form-8959.0.line.21_regular_medicare_tax_on_wages": 3930,
    "form-8959.0.line.22_additional_medicare_tax_withholding_wages": 468,
    "form-8959.0.line.24_total_additional_medicare_tax_withholding": 468,
  },
};

const FORM_8960: Partial<ExpectedResults> = {
  engineFields: {
    "form-8960.0.line.1": 23866,
    "form-8960.0.line.2": 7518,
    "form-8960.0.line.4a": 266773,
    "form-8960.0.line.4b": -167491,
    "form-8960.0.line.4c": 99282,
    "form-8960.0.line.5a": 26047,
    "form-8960.0.line.5d": 26047,
    "form-8960.0.line.8": 156713,
    "form-8960.0.line.12": 156713,
    "form-8960.0.line.13": 610298,
    "form-8960.0.line.14": 250000,
    "form-8960.0.line.15": 360298,
    "form-8960.0.line.16": 156713,
    "form-8960.0.line.17": 5955,
  },
};

const FORM_8995_A: Partial<ExpectedResults> = {
  engineFields: {
    "form-8995-a.0.line.2_a": 25778,
    "form-8995-a.0.line.2_b": 63925,
    "form-8995-a.0.line.2_c": 806,
    "form-8995-a.0.line.7_a": 48866,
    "form-8995-a.0.line.7_b": 152846,
    "form-8995-a.0.line.7_c": 249885,
    "form-8995-a.0.line.8_a": 1222,
    "form-8995-a.0.line.8_b": 3821,
    "form-8995-a.0.line.8_c": 6247,
    "form-8995-a.0.line.15_a": 1222,
    "form-8995-a.0.line.15_b": 3821,
    "form-8995-a.0.line.15_c": 161,
    // Copy 0 line 16 sums all 4 rentals ($1,222 + $3,821 + $161 + $1,755 = $6,959).
    "form-8995-a.0.line.16": 6959,
    "form-8995-a.1.line.27": 6959,
    "form-8995-a.1.line.32": 6959,
    "form-8995-a.1.line.33": 575598,
    "form-8995-a.1.line.34": 28228,
    "form-8995-a.1.line.35": 547370,
    "form-8995-a.1.line.36": 109474,
    "form-8995-a.1.line.37": 6959,
    "form-8995-a.1.line.39": 6959,
  },
};

const SCHEDULE_2: Partial<ExpectedResults> = {
  engineFields: {
    "schedule-2.0.line.4_self_employment_tax": 6248,
    "schedule-2.0.line.11_additional_medicare_tax": 1582,
    "schedule-2.0.line.12_net_investment_income_tax": 5955,
    "schedule-2.1.line.17k_golden_parachute_payments": 116,
    "schedule-2.1.line.18_total_additional_taxes": 116,
    "schedule-2.1.line.21_total_other_taxes": 13901,
  },
};

const FORM_1040: Partial<ExpectedResults> = {
  engineFields: {
    "form-1040.line.1a": 184417,
    "form-1040.line.1z": 184417,
    "form-1040.line.2b": 23866,
    "form-1040.line.3a": 2181,
    "form-1040.line.3b": 7518,
    "form-1040.line.5a": 77723,
    "form-1040.line.5b": 74988,
    "form-1040.line.7a": 26047,
    "form-1040.line.8": 296627,
    "form-1040.line.9": 613463,
    "form-1040.line.10": 3165,
    "form-1040.line.11a": 610298,
    "form-1040.line.11b": 610298,
    "form-1040.line.12e": 34700,
    "form-1040.line.13a": 6959,
    "form-1040.line.14": 41659,
    "form-1040.line.15": 568639,
    "form-1040.line.16": 132577,
    "form-1040.line.18": 132577,
    "form-1040.line.22": 132577,
    "form-1040.line.23": 13901,
    "form-1040.line.24": 146478,
    "form-1040.line.25a": 34521,
    "form-1040.line.25b": 3579,
    "form-1040.line.25c": 468,
    "form-1040.line.25d": 38568,
    "form-1040.line.26": 100800,
    "form-1040.line.33": 139368,
    "form-1040.line.37": 7110,
  },
  renderedChecked: ["form-1040.header.filing_status_mfj", "form-1040.header.digital_assets_no"],
};

const EXPECTED: Record<string, Partial<ExpectedResults>> = {
  "schedule-b": SCHEDULE_B,
  "schedule-c": SCHEDULE_C,
  "schedule-se": SCHEDULE_SE,
  "schedule-e": SCHEDULE_E,
  "form-8949": FORM_8949,
  "schedule-d": SCHEDULE_D,
  "schedule-1": SCHEDULE_1,
  "schedule-1-a": SCHEDULE_1_A,
  "form-8959": FORM_8959,
  "form-8960": FORM_8960,
  "form-8995-a": FORM_8995_A,
  "schedule-2": SCHEDULE_2,
  "form-1040": FORM_1040,
};

export function becerraExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
