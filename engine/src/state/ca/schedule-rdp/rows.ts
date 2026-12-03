/*
 * The rows of the California RDP Adjustments Worksheet (FTB Pub. 737, pages 9
 * and 10): one entry for each line, as data. Each line is named as the
 * Schedule CA (540) line it goes to ("Transfer the amounts from column D ...
 * to Schedule CA (540), Part I ... column A", ftb-pub-737-2025::sec::line-27-total::b01).
 *
 * `field` is the catalog id of the line without its column; `source` is the
 * line of this filing's own return that column A copies ("Taxpayer One,
 * transfer the amounts from your federal Form 1040, line 1a through line 7a
 * and from your federal Schedule 1 (Form 1040) ... line 1 through line 26",
 * ftb-pub-737-2025::sec::column-a::b01). `columnC` says how the line's
 * adjustment is found; a line with "none" has no column C box on the form.
 */

import type { RdpAdjustmentLine, RdpPartnerLine } from "../../../facts/index.js";

/*
 * - none: the form shades column C; column D is column A plus column B.
 * - stated: the couple states the adjustment (facts/kinds/caRdp.ts).
 * - capitalLoss: the capital loss limit, figured on both partners' amounts.
 * - socialSecurity: the taxable benefits, figured with the Social Security
 *   Benefits Worksheet on the couple's amounts (stated on a separate return).
 * - studentLoan: the Student Loan Interest Deduction Worksheet on the couple's
 *   amounts (stated on a separate return).
 */
export type ColumnCRule = "none" | "stated" | "capitalLoss" | "socialSecurity" | "studentLoan";

export interface RdpRow {
  line: RdpPartnerLine & string;
  field: string;
  source: string;
  columnC: ColumnCRule;
  /* Lines 8a, 8d and 8s are subtractions, printed in parentheses: line 9a takes them off. */
  subtracted?: boolean;
}

const SA = "0.part1_section_a.";
const B1 = "0.part1_section_b.";
const B2 = "1.part1_section_b.";
const SC = "1.part1_section_c.";
const F1040 = "form-1040.line.";
const S1 = "schedule-1.0.line.";
const S1C = "schedule-1.1.line.";

const row = (
  line: RdpRow["line"],
  field: string,
  source: string,
  columnC: ColumnCRule = "none",
): RdpRow => ({ line, field, source, columnC });

const subtraction = (line: RdpRow["line"], field: string, source: string): RdpRow => ({
  ...row(line, field, source),
  subtracted: true,
});

/* Section A, income from federal Form 1040. */
export const SECTION_A_WAGES: readonly RdpRow[] = [
  row("1a", `${SA}1a_w2_box_1_wages`, `${F1040}1a`),
  row("1b", `${SA}1b_household_employee_wages`, `${F1040}1b`),
  row("1c", `${SA}1c_tip_income`, `${F1040}1c`),
  row("1d", `${SA}1d_medicaid_waiver_payments`, `${F1040}1d`),
  // ::line-1e::b01: the dependent care exclusion is $5,000 for a joint return.
  row("1e", `${SA}1e_dependent_care_benefits`, `${F1040}1e`, "stated"),
  row("1f", `${SA}1f_adoption_benefits`, `${F1040}1f`),
  row("1g", `${SA}1g_form_8919_wages`, `${F1040}1g`),
  // ::line-1h::b02: the medical reimbursement exclusion, a negative adjustment.
  row("1h", `${SA}1h_other_earned_income`, `${F1040}1h_amount`, "stated"),
];

/* Section A after line 1z. */
export const SECTION_A_OTHER: readonly RdpRow[] = [
  row("2b", `${SA}2b_taxable_interest`, `${F1040}2b`),
  row("3b", `${SA}3b_ordinary_dividends`, `${F1040}3b`),
  // ::line-3b::b02 and b03: a California-only basis in an IRA.
  row("4b", `${SA}4b_ira_distributions`, `${F1040}4b`, "stated"),
  row("5b", `${SA}5b_pensions_and_annuities`, `${F1040}5b`, "stated"),
  // ::line-3b::b03 and b04: the taxable benefits, figured again for the couple.
  row("6b", `${SA}6b_social_security_benefits`, `${F1040}6b`, "socialSecurity"),
  // ::line-7a::b01: the capital loss limit; a home sale exclusion is stated.
  row("7a", `${SA}7a_capital_gain_or_loss`, `${F1040}7a`, "capitalLoss"),
];

/*
 * The TP1 and TP2 boxes of lines 2a to 6a: tax-exempt interest, qualified
 * dividends and the gross IRA, pension and social security amounts. They have
 * no column D; Schedule CA (540) takes their sum.
 */
export const SECTION_A_BOXES: readonly RdpRow[] = [
  row("2a", `${SA}2a_taxable_interest`, `${F1040}2a`),
  row("3a", `${SA}3a_ordinary_dividends`, `${F1040}3a`),
  row("4a", `${SA}4a_ira_distributions`, `${F1040}4a`),
  row("5a", `${SA}5a_pensions_and_annuities`, `${F1040}5a`),
  row("6a", `${SA}6a_social_security_benefits`, `${F1040}6a`),
];

/* Section B lines 1 to 7, from federal Schedule 1. */
export const SECTION_B_INCOME: readonly RdpRow[] = [
  row("b1", `${B1}1_taxable_state_tax_refunds`, `${S1}1`),
  row("b2a", `${B1}2a_alimony_received`, `${S1}2a`),
  // ::line-3::b01 and b02: the section 179 and reforestation limits.
  row("b3", `${B1}3_business_income_or_loss`, `${S1}3`, "stated"),
  // ::transfer-between-registered-domestic-partners::b01: no gain on a transfer between the partners.
  row("b4", `${B1}4_other_gains_or_losses`, `${S1}4`, "stated"),
  // ::line-5::b01: the rental loss allowance on a recalculated Form 8582.
  row("b5", `${B1}5_rental_royalty_pship_scorp_trust`, `${S1}5`, "stated"),
  // ::line-6::b01: the section 179 limit.
  row("b6", `${B1}6_farm_income_or_loss`, `${S1}6`, "stated"),
  row("b7", `${B1}7_unemployment_compensation`, `${S1}7`),
];

/* Section B line 8, other income. */
export const SECTION_B_OTHER: readonly RdpRow[] = [
  subtraction("b8a", `${B1}8a_federal_nol`, `${S1}8a`),
  row("b8b", `${B1}8b_gambling`, `${S1}8b`),
  // ::mortgage-forgiveness-debt-relief-act::b01: the exclusion limits; figured on a separate return (lines.ts).
  row("b8c", `${B1}8c_cancellation_of_debt`, `${S1}8c`, "stated"),
  subtraction("b8d", `${B1}8d_foreign_earned_income_exclusion`, `${S1}8d`),
  row("b8e", `${B1}8e_form_8853_income`, `${S1}8e`),
  row("b8f", `${B1}8f_form_8889_income`, `${S1}8f`),
  row("b8g", `${B1}8g_alaska_permanent_fund_dividends`, `${S1}8g`),
  row("b8h", `${B1}8h_jury_duty_pay`, `${S1}8h`),
  row("b8i", `${B1}8i_prizes_and_awards`, `${S1}8i`),
  row("b8j", `${B1}8j_not_for_profit_activity_income`, `${S1}8j`),
  row("b8k", `${B1}8k_stock_options`, `${S1}8k`),
  row("b8l", `${B1}8l_personal_property_rental_income`, `${S1}8l`),
  row("b8m", `${B1}8m_olympic_medals_prize_money`, `${S1}8m`),
  row("b8n", `${B1}8n_irc_951_inclusion`, `${S1}8n`),
  row("b8o", `${B1}8o_irc_951a_inclusion`, `${S1}8o`),
  row("b8p", `${B1}8p_irc_461l_excess_business_loss`, `${S1}8p`),
  row("b8q", `${B2}8q_able_account_distributions`, `${S1}8q`),
  row("b8r", `${B2}8r_scholarship_fellowship_grants`, `${S1}8r`),
  subtraction("b8s", `${B2}8s_medicaid_waiver_payments`, `${S1}8s`),
  row("b8t", `${B2}8t_nonqualified_deferred_comp_pension`, `${S1}8t`, "stated"),
  row("b8u", `${B2}8u_wages_while_incarcerated`, `${S1}8u`),
  row("b8v", `${B2}8v_digital_assets_ordinary_income`, `${S1}8v`, "stated"),
  row("b8z", `${B2}8z_other_income`, `${S1}8z`, "stated"),
];

/* Section C lines 11 to 23, adjustments to income from federal Schedule 1. */
export const SECTION_C_ADJUSTMENTS: readonly RdpRow[] = [
  row("c11", `${SC}11_educator_expenses`, `${S1C}11`),
  // ::line-12::b01: performing-artist expenses only on a joint return.
  row("c12", `${SC}12_reservist_artist_business_expenses`, `${S1C}12`, "stated"),
  row("c13", `${SC}13_hsa_deduction`, `${S1C}13`),
  row("c14", `${SC}14_moving_expenses`, `${S1C}14`),
  row("c15", `${SC}15_deductible_self_employment_tax`, `${S1C}15`),
  row("c16", `${SC}16_self_employed_sep_simple_plans`, `${S1C}16`),
  // ::line-17::b01: the partner's coverage, or a subsidized plan of the partner's employer.
  row("c17", `${SC}17_self_employed_health_insurance`, `${S1C}17`, "stated"),
  row("c18", `${SC}18_early_withdrawal_penalty`, `${S1C}18`),
  row("c19a", `${SC}19a_alimony_paid`, `${S1C}19a`),
  // ::line-20::b01 to b03: the IRA deduction limits for the couple.
  row("c20", `${SC}20_ira_deduction`, `${S1C}20`, "stated"),
  // ::line-21::b01: the Student Loan Interest Deduction Worksheet for the couple.
  row("c21", `${SC}21_student_loan_interest`, `${S1C}21`, "studentLoan"),
  row("c23", `${SC}23_archer_msa_deduction`, `${S1C}23`),
];

/* Section C line 24, other adjustments. */
export const SECTION_C_OTHER: readonly RdpRow[] = [
  row("c24a", `${SC}24a_jury_duty_pay`, `${S1C}24a`),
  row("c24b", `${SC}24b_rental_expenses_line_8l`, `${S1C}24b`),
  row("c24c", `${SC}24c_olympic_medals_nontaxable`, `${S1C}24c`),
  // ::line-24d::b01: the reforestation limit of $10,000 for a joint return.
  row("c24d", `${SC}24d_reforestation_amortization`, `${S1C}24d`, "stated"),
  row("c24e", `${SC}24e_supplemental_unemployment_repayment`, `${S1C}24e`),
  row("c24f", `${SC}24f_501c18d_pension_contributions`, `${S1C}24f`),
  row("c24g", `${SC}24g_chaplain_403b_contributions`, `${S1C}24g`),
  row("c24h", `${SC}24h_unlawful_discrimination_legal_fees`, `${S1C}24h`),
  row("c24i", `${SC}24i_whistleblower_award_legal_fees`, `${S1C}24i`),
  row("c24j", `${SC}24j_form_2555_housing_deduction`, `${S1C}24j`),
  row("c24k", `${SC}24k_section_67e_excess_deductions`, `${S1C}24k`),
  row("c24z", `${SC}24z_other_adjustments`, `${S1C}24z`, "stated"),
];

/* Every line with columns A, B and D, in form order. */
export const AMOUNT_ROWS: readonly RdpRow[] = [
  ...SECTION_A_WAGES,
  ...SECTION_A_OTHER,
  ...SECTION_B_INCOME,
  ...SECTION_B_OTHER,
  ...SECTION_C_ADJUSTMENTS,
  ...SECTION_C_OTHER,
];

/* The totals: their catalog field and whether the form prints a column C. */
export const TOTALS = {
  "1z": { field: `${SA}1z_total_wages`, columnC: true },
  b9a: { field: `${B2}9a_total_other_income`, columnC: true },
  b10: { field: `${B2}10_total_income`, columnC: false },
  c25: { field: `${SC}25_total_other_adjustments`, columnC: true },
  c26: { field: `${SC}26_total_adjustments`, columnC: true },
  c27: { field: `${SC}27_federal_agi`, columnC: false },
} as const;

export type RdpTotal = keyof typeof TOTALS;

/* Every line the worksheet has a column D amount for, the 2a to 6a boxes included (their sum). */
export const WORKSHEET_LINES: ReadonlySet<string> = new Set([
  ...AMOUNT_ROWS.map((each) => each.line),
  ...SECTION_A_BOXES.map((each) => each.line),
  ...Object.keys(TOTALS),
]);

/* The stated column C line of a row, when the row takes one. */
export const statedLine = (line: string): RdpAdjustmentLine => line as RdpAdjustmentLine;
