/*
 * annoura — LOCKED expected values, drafted from the engine's
 * output on 2026-11-30 (scripts/draftExpected.ts).
 *
 * UNVERIFIED: no CPA return or filed-return check stands behind these
 * values. They are engine output, checked by hand, so a failure means
 * "the engine changed", not "the engine is wrong".
 *
 * Edit by hand. Change a value only after you verify it against the form
 * instructions or a filed return (scripts/compareFiled).
 */

import type { ExpectedResults } from "../../../types.js";

const EXPECTED: Record<string, Partial<ExpectedResults>> = {
  "form-8949": {
    engineFields: {
      // Row 1 — (d) Proceeds (sales price)
      "form-8949.0.part1.row1_proceeds": 5500,
      // Row 1 — (e) Cost or other basis
      "form-8949.0.part1.row1_cost_basis": 10000,
      // Row 1 — (h) Gain or (loss)
      "form-8949.0.part1.row1_gain_loss": -4500,
      // Line 2 Totals — (d) Proceeds (sales price)
      "form-8949.0.part1.totals_proceeds": 5500,
      // Line 2 Totals — (e) Cost or other basis
      "form-8949.0.part1.totals_cost_basis": 10000,
      // Line 2 Totals — (h) Gain or (loss)
      "form-8949.0.part1.totals_gain_loss": -4500,
    },
  },
  "schedule-d": {
    engineFields: {
      // Line 1b — Proceeds (sales price) — Totals for all transactions reported on Form(s) 8949 wi
      "schedule-d.0.line.1b_proceeds": 5500,
      // Line 1b — Cost (or other basis) — Totals for all transactions reported on Form(s) 8949 wit
      "schedule-d.0.line.1b_cost": 10000,
      // Line 1b — Gain or (loss) — Totals for all transactions reported on Form(s) 8949 with Box A
      "schedule-d.0.line.1b_gain_loss": -4500,
      // Line 7 — Net short-term capital gain or (loss). Combine lines 1a through 6 in column (h)
      "schedule-d.0.line.7_net_short_term_gain_loss": -4500,
      // Line 16 — Combine lines 7 and 15 and enter the result
      "schedule-d.1.line.16_combined_gain_loss": -4500,
      // Line 21 — If line 16 is a loss, enter here and on Form 1040, 1040-SR, or 1040-NR, line 7a,
      "schedule-d.1.line.21_allowable_loss": 3000,
    },
  },
  "schedule-b": {
    engineFields: {
      // Line 1 — Amount (row 1)
      "schedule-b.0.line.1_amount_1": 1200,
      // Line 2 — Add the amounts on line 1
      "schedule-b.0.line.2_total_interest": 1200,
      // Line 4 — Subtract line 3 from line 2. Enter the result here and on Form 1040 or 1040-SR, l
      "schedule-b.0.line.4_taxable_interest": 1200,
      // Line 5 — Amount (row 1)
      "schedule-b.0.line.5_amount_1": 2400,
      // Line 6 — Add the amounts on line 5. Enter the total here and on Form 1040 or 1040-SR, line
      "schedule-b.0.line.6_total_ordinary_dividends": 2400,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 7 — Unemployment compensation
      "schedule-1.0.line.7": 2000,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 2000,
      // Line 20 — IRA deduction
      "schedule-1.1.line.20": 7000,
      // Line 21 — Student loan interest deduction
      "schedule-1.1.line.21": 1253,
      // Line 26 — Adjustments to income. Add lines 11 through 23 and 25
      "schedule-1.1.line.26": 8253,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 95000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 95000,
      // Line 2a — Tax-exempt interest
      "form-1040.line.2a": 500,
      // Line 2b — Taxable interest
      "form-1040.line.2b": 1200,
      // Line 3a — Qualified dividends
      "form-1040.line.3a": 1800,
      // Line 3b — Ordinary dividends
      "form-1040.line.3b": 2400,
      // Line 7a — Capital gain or (loss). Attach Schedule D if required
      "form-1040.line.7a": -3000,
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 2000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 97600,
      // Line 10 — Adjustments to income from Schedule 1, line 26
      "form-1040.line.10": 8253,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 89347,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 89347,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 73597,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 10975,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 10975,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 10975,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 10975,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 11200,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 11200,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 11200,
      // Line 34 — If line 33 is more than line 24, the amount you overpaid
      "form-1040.line.34": 225,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 225,
    },
  },
  "schedule-rdp": {
    engineFields: {
      // Part I, Section A, Line 1a. Total amount from federal Form(s) W-2, box 1, A. Taxpayer One
      "schedule-rdp.0.part1_section_a.1a_w2_box_1_wages_col_a": 95000,
      // Line 1a. Total amount from federal Form(s) W-2, box 1, B. Taxpayer Two (taxable amounts fr
      "schedule-rdp.0.part1_section_a.1a_w2_box_1_wages_col_b": 38000,
      // Line 1a. Total amount from federal Form(s) W-2, box 1, D. Adjusted Federal Amounts (using
      "schedule-rdp.0.part1_section_a.1a_w2_box_1_wages_col_d": 133000,
      // Line 1h. Other earned income, C. Adjustments.
      "schedule-rdp.0.part1_section_a.1h_other_earned_income_col_c": -4800,
      // Line 1h. Other earned income, D. Adjusted Federal Amounts (using the same rules applicable
      "schedule-rdp.0.part1_section_a.1h_other_earned_income_col_d": -4800,
      // Line 1z. Add line 1a through line 1h, A. Taxpayer One (taxable amounts from your original
      "schedule-rdp.0.part1_section_a.1z_total_wages_col_a": 95000,
      // Line 1z. Add line 1a through line 1h, B. Taxpayer Two (taxable amounts from your original
      "schedule-rdp.0.part1_section_a.1z_total_wages_col_b": 38000,
      // Line 1z. Add line 1a through line 1h, C. Adjustments.
      "schedule-rdp.0.part1_section_a.1z_total_wages_col_c": -4800,
      // Line 1z. Add line 1a through line 1h, D. Adjusted Federal Amounts (using the same rules ap
      "schedule-rdp.0.part1_section_a.1z_total_wages_col_d": 128200,
      // Line 2a. Taxable interest, TP1.
      "schedule-rdp.0.part1_section_a.2a_taxable_interest_tp1": 500,
      // Line 2a. Taxable interest, TP2.
      "schedule-rdp.0.part1_section_a.2a_taxable_interest_tp2": 300,
      // Line 2b. Taxable interest, A. Taxpayer One (taxable amounts from your original federal ret
      "schedule-rdp.0.part1_section_a.2b_taxable_interest_col_a": 1200,
      // Line 2b. Taxable interest, B. Taxpayer Two (taxable amounts from your original federal ret
      "schedule-rdp.0.part1_section_a.2b_taxable_interest_col_b": 800,
      // Line 2b. Taxable interest, D. Adjusted Federal Amounts (using the same rules applicable to
      "schedule-rdp.0.part1_section_a.2b_taxable_interest_col_d": 2000,
      // Line 3a. Ordinary dividends, TP1.
      "schedule-rdp.0.part1_section_a.3a_ordinary_dividends_tp1": 1800,
      // Line 3a. Ordinary dividends, TP2.
      "schedule-rdp.0.part1_section_a.3a_ordinary_dividends_tp2": 600,
      // Line 3b. Ordinary dividends, A. Taxpayer One (taxable amounts from your original federal r
      "schedule-rdp.0.part1_section_a.3b_ordinary_dividends_col_a": 2400,
      // Line 3b. Ordinary dividends, B. Taxpayer Two (taxable amounts from your original federal r
      "schedule-rdp.0.part1_section_a.3b_ordinary_dividends_col_b": 1000,
      // Line 3b. Ordinary dividends, D. Adjusted Federal Amounts (using the same rules applicable
      "schedule-rdp.0.part1_section_a.3b_ordinary_dividends_col_d": 3400,
      // Line 4a. I R A distributions, TP2.
      "schedule-rdp.0.part1_section_a.4a_ira_distributions_tp2": 6000,
      // Line 4b. I R A distributions, B. Taxpayer Two (taxable amounts from your original federal
      "schedule-rdp.0.part1_section_a.4b_ira_distributions_col_b": 6000,
      // Line 4b. I R A distributions, D. Adjusted Federal Amounts (using the same rules applicable
      "schedule-rdp.0.part1_section_a.4b_ira_distributions_col_d": 6000,
      // Line 6a. Social security benefits, TP2.
      "schedule-rdp.0.part1_section_a.6a_social_security_benefits_tp2": 30000,
      // Line 6b. Social security benefits, B. Taxpayer Two (taxable amounts from your original fed
      "schedule-rdp.0.part1_section_a.6b_social_security_benefits_col_b": 24200,
      // Line 6b. Social security benefits, C. Adjustments.
      "schedule-rdp.0.part1_section_a.6b_social_security_benefits_col_c": 1300,
      // Line 6b. Social security benefits, D. Adjusted Federal Amounts (using the same rules appli
      "schedule-rdp.0.part1_section_a.6b_social_security_benefits_col_d": 25500,
      // Line 7a. Capital gain or (loss), A. Taxpayer One (taxable amounts from your original feder
      "schedule-rdp.0.part1_section_a.7a_capital_gain_or_loss_col_a": -3000,
      // Line 7a. Capital gain or (loss), B. Taxpayer Two (taxable amounts from your original feder
      "schedule-rdp.0.part1_section_a.7a_capital_gain_or_loss_col_b": 2000,
      // Line 7a. Capital gain or (loss), C. Adjustments.
      "schedule-rdp.0.part1_section_a.7a_capital_gain_or_loss_col_c": -1500,
      // Line 7a. Capital gain or (loss), D. Adjusted Federal Amounts (using the same rules applica
      "schedule-rdp.0.part1_section_a.7a_capital_gain_or_loss_col_d": -2500,
      // Line 3. Business income or (loss), B. Taxpayer Two (taxable amounts from your original fed
      "schedule-rdp.0.part1_section_b.3_business_income_or_loss_col_b": 6000,
      // Line 3. Business income or (loss), D. Adjusted Federal Amounts (using the same rules appli
      "schedule-rdp.0.part1_section_b.3_business_income_or_loss_col_d": 6000,
      // Line 5. Rental real estate, royalties, partnerships, S corporations, trusts, et cetera, B.
      "schedule-rdp.0.part1_section_b.5_rental_royalty_pship_scorp_trust_col_b": -12000,
      // Line 5. Rental real estate, royalties, partnerships, S corporations, trusts, et cetera, C.
      "schedule-rdp.0.part1_section_b.5_rental_royalty_pship_scorp_trust_col_c": 12000,
      // Line 7. Unemployment compensation, A. Taxpayer One (taxable amounts from your original fed
      "schedule-rdp.0.part1_section_b.7_unemployment_compensation_col_a": 2000,
      // Line 7. Unemployment compensation, D. Adjusted Federal Amounts (using the same rules appli
      "schedule-rdp.0.part1_section_b.7_unemployment_compensation_col_d": 2000,
      // Line 8i. Prizes and awards, B. Taxpayer Two (taxable amounts from your original federal re
      "schedule-rdp.0.part1_section_b.8i_prizes_and_awards_col_b": 500,
      // Line 8i. Prizes and awards, D. Adjusted Federal Amounts (using the same rules applicable t
      "schedule-rdp.0.part1_section_b.8i_prizes_and_awards_col_d": 500,
      // Line 9a. Total other income. Add lines 8a through line 8z, B. Taxpayer Two (taxable amount
      "schedule-rdp.1.part1_section_b.9a_total_other_income_col_b": 500,
      // Line 9a. Total other income. Add lines 8a through line 8z, D. Adjusted Federal Amounts (us
      "schedule-rdp.1.part1_section_b.9a_total_other_income_col_d": 500,
      // Line 10. Total. Combine Section A, line 1z through line 7a, and Section B, line 1 through
      "schedule-rdp.1.part1_section_b.10_total_income_col_a": 97600,
      // Line 10. Total. Combine Section A, line 1z through line 7a, and Section B, line 1 through
      "schedule-rdp.1.part1_section_b.10_total_income_col_b": 66500,
      // Line 10. Total. Combine Section A, line 1z through line 7a, and Section B, line 1 through
      "schedule-rdp.1.part1_section_b.10_total_income_col_d": 171100,
      // Line 15. Deductible part of self-employment tax, B. Taxpayer Two (taxable amounts from you
      "schedule-rdp.1.part1_section_c.15_deductible_self_employment_tax_col_b": 424,
      // Line 15. Deductible part of self-employment tax, D. Adjusted Federal Amounts (using the sa
      "schedule-rdp.1.part1_section_c.15_deductible_self_employment_tax_col_d": 424,
      // Line 20. I R A deduction, A. Taxpayer One (taxable amounts from your original federal retu
      "schedule-rdp.1.part1_section_c.20_ira_deduction_col_a": 7000,
      // Line 20. I R A deduction, D. Adjusted Federal Amounts (using the same rules applicable to
      "schedule-rdp.1.part1_section_c.20_ira_deduction_col_d": 7000,
      // Line 21. Student loan interest deduction, A. Taxpayer One (taxable amounts from your origi
      "schedule-rdp.1.part1_section_c.21_student_loan_interest_col_a": 1253,
      // Line 21. Student loan interest deduction, C. Adjustments.
      "schedule-rdp.1.part1_section_c.21_student_loan_interest_col_c": 747,
      // Line 21. Student loan interest deduction, D. Adjusted Federal Amounts (using the same rule
      "schedule-rdp.1.part1_section_c.21_student_loan_interest_col_d": 2000,
      // Line 26. Add line 11 through line 23 and line 25 in column D. See instructions, A. Taxpaye
      "schedule-rdp.1.part1_section_c.26_total_adjustments_col_a": 8253,
      // Line 26. Add line 11 through line 23 and line 25 in column D. See instructions, B. Taxpaye
      "schedule-rdp.1.part1_section_c.26_total_adjustments_col_b": 424,
      // Line 26. Add line 11 through line 23 and line 25 in column D. See instructions, C. Adjustm
      "schedule-rdp.1.part1_section_c.26_total_adjustments_col_c": 747,
      // Line 26. Add line 11 through line 23 and line 25 in column D. See instructions, D. Adjuste
      "schedule-rdp.1.part1_section_c.26_total_adjustments_col_d": 9424,
      // Line 27. Total. Subtract line 26 from line 10 in column D. Enter the amount here and on Fo
      "schedule-rdp.1.part1_section_c.27_federal_agi_col_a": 89347,
      // Line 27. Total. Subtract line 26 from line 10 in column D. Enter the amount here and on Fo
      "schedule-rdp.1.part1_section_c.27_federal_agi_col_b": 66076,
      // Line 27. Total. Subtract line 26 from line 10 in column D. Enter the amount here and on Fo
      "schedule-rdp.1.part1_section_c.27_federal_agi_col_d": 161676,
    },
  },
  "schedule-ca": {
    engineFields: {
      // Part One. Income Adjustment Schedule. Section A. Income from federal Form 1040 or 1040-SR.
      "schedule-ca.0.line.1a_federal": 133000,
      // Line 1 h. Other earned income. Enter amount. Column A. Federal Amounts.
      "schedule-ca.0.line.1h_federal": -4800,
      // Line 1z. Add line 1a through line 1i. Column A. Federal Amounts.
      "schedule-ca.0.line.1z_federal": 128200,
      // Line 2. Taxable interest. Line 2 a.
      "schedule-ca.0.line.2a_federal": 800,
      // Line 2. Taxable interest. Line 2b. Column A. Federal Amounts.
      "schedule-ca.0.line.2b_federal": 2000,
      // Line 3. Ordinary dividends. See instructions. Line 3 a.
      "schedule-ca.0.line.3a_federal": 2400,
      // Line 3. Ordinary dividends. Line 3b. Column A. Federal Amounts.
      "schedule-ca.0.line.3b_federal": 3400,
      // Line 4. I R A distributions. See instructions. Line 4 a.
      "schedule-ca.0.line.4a_federal": 6000,
      // Line 4. I R A distributions. Line 4b. Column A. Federal Amounts.
      "schedule-ca.0.line.4b_federal": 6000,
      // Line 6. Social security benefits. Line 6 a.
      "schedule-ca.0.line.6a_federal": 30000,
      // Line 6. Social security benefits. Line 6b. Column A. Federal Amounts.
      "schedule-ca.0.line.6b_federal": 25500,
      // Line 6b column B: the couple's taxable benefits, all of column A (California excludes them).
      "schedule-ca.0.line.6b_subtractions": 25500,
      // Line 7a. Capital gain or (loss). See instructions. Column A. Federal Amounts.
      "schedule-ca.0.line.7a_federal": -2500,
      // Line 3 . Business income or (loss). See instructions. Column A. Federal Amounts.
      "schedule-ca.0.line.b3_federal": 6000,
      // Line 7. Unemployment compensation. Column A. Federal Amounts.
      "schedule-ca.0.line.b7_federal": 2000,
      // Line 7 column B: the unemployment compensation in column A.
      "schedule-ca.0.line.b7_subtractions": 2000,
      // Line 8i. Prizes and awards. Column A. Federal Amounts.
      "schedule-ca.1.line.b8i_federal": 500,
      // Line 9 a. Total other income. Add line 8a through line 8z. Column A. Federal Amounts.
      "schedule-ca.2.line.b9a_federal": 500,
      // Line 10. Total. Add Section A, line 1z through line 7a, and Section B, line 1 through line
      "schedule-ca.2.line.b10_federal": 171100,
      // Line 10 column B: lines 6b and 7.
      "schedule-ca.2.line.b10_subtractions": 27500,
      // Line 15. Deductible part of self-employment tax. See instructions. Column A. Federal Amoun
      "schedule-ca.2.line.c15_federal": 424,
      // Line 20. IRA deduction. Column A. Federal Amounts.
      "schedule-ca.2.line.c20_federal": 7000,
      // Line 21. Student loan interest deduction. Column A. Federal Amounts.
      "schedule-ca.2.line.c21_federal": 2000,
      // Line 26. Add line 11 through line 23 and line 25 in columns A, B, and C. See instructions.
      "schedule-ca.3.line.c26_federal": 9424,
      // Line 27. Total. Subtract line 26 from line 10 in columns A, B, and C. See instructions. Co
      "schedule-ca.3.line.c27_federal": 161676,
      // Line 27 column B: line 10 less line 26 (no Section C subtraction).
      "schedule-ca.3.line.c27_subtractions": 27500,
      // Part II line 30: no Part II (no Schedule A); the standard deduction for married/RDP filing jointly.
      "schedule-ca.5.page2.total_itemized_30_standard_or_itemized": 11412,
    },
  },
  "form-540": {
    engineFields: {
      // Exemptions. For line 7, line 8, line 9, and line 10: Multiply the number you enter in the
      "form-540.line.7_personal_exemption_count": 2,
      // Multiply the number you put in the line 7 box by $153. Enter this number into this field.
      "form-540.line.7_personal_exemption_amount": 306,
      // Line 9. Senior: If you (or your spouse / R D P) are 65 or older, enter 1; if both are 65 o
      "form-540.line.9_senior_exemption_count": 1,
      // Multiply the number you put in the line 9 box by $153. Enter this number into this field.
      "form-540.line.9_senior_exemption_amount": 153,
      // Line 11. Exemption amount: Add line 7 through line 10. Transfer this amount to line 32. Wh
      "form-540.line.11_total_exemption_amount": 459,
      // Line 12: Annoura's W-2 box 16 ($90,200) and Alliandre's stated $38,000.
      "form-540.line.12_state_wages": 128200,
      // Line 13. Enter federal adjusted gross income (A G I) from federal Form 1040 or 1040-SR, li
      "form-540.line.13_federal_agi": 161676,
      // Line 14: Schedule CA line 27, column B.
      "form-540.line.14_ca_adjustments_subtractions": 27500,
      // Line 15: line 13 less line 14.
      "form-540.line.15_ca_agi_before_additions": 134176,
      // Line 16: Schedule CA line 27, column C, prints 0 (no California addition).
      "form-540.line.16_ca_adjustments_additions": 0,
      // Line 17: line 15 plus line 16.
      "form-540.line.17_ca_agi": 134176,
      // Line 18: the California standard deduction, married/RDP filing jointly.
      "form-540.line.18_deductions": 11412,
      // Line 19: line 17 less line 18.
      "form-540.line.19_taxable_income": 122764,
      // Line 31: Schedule Y, 3,974.82 + 8% of (122,764 − 115,084).
      "form-540.line.31_tax_amount": 4589,
      // Line 32. Exemption credits. Enter the amount from line 11. If your federal adjusted gross
      "form-540.line.32_exemption_credits": 459,
      // Lines 33, 35, 48 and 64: line 31 less line 32; no other tax or credit.
      "form-540.line.33_tax_after_exemption_credits": 4130,
      "form-540.line.35_total_tax_after_credits": 4130,
      "form-540.line.48_tax_after_credits": 4130,
      "form-540.line.64_total_tax": 4130,
      // Line 71: Annoura's W-2 box 17 ($4,300) and Alliandre's stated $1,150.
      "form-540.line.71_ca_income_tax_withheld": 5450,
      // Line 72: Alliandre's stated estimated payments.
      "form-540.line.72_ca_estimated_tax_payments": 600,
      "form-540.line.78_total_payments": 6050,
      "form-540.line.93_payments_balance": 6050,
      "form-540.line.95_payments_after_isr_penalty": 6050,
      // Lines 97, 99 and 115: line 95 less line 64.
      "form-540.line.97_overpaid_tax": 1920,
      "form-540.line.99_overpaid_tax_available": 1920,
      "form-540.line.115_refund_or_no_amount_due": 1920,
    },
    // The California status (married/RDP filing jointly) and its box: it differs from the federal single.
    renderedChecked: [
      "form-540.header.filing_status",
      "form-540.header.ca_filing_status_differs_from_federal",
    ],
    // The other partner is the spouse/RDP on the joint California return.
    renderedText: {
      "form-540.header.first_name": "Annoura",
      "form-540.header.spouse_first_name": "Alliandre",
      "form-540.header.spouse_last_name": "Tremaine",
      "form-540.header.spouse_ssn": "400000732",
    },
  },
};

export function annouraExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
