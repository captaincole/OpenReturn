/*
 * Schedule P (540) has a rule for every field. Schedule P (540NR) takes the
 * California part of some Part I lines on its own lines 27, 29b to 29r and 31
 * (schedule-p-540nr/bindings.ts, CALIFORNIA_PART_OF), and prints this reason
 * for each, after "The California part of Part I line N.". The engine holds
 * each of these amounts for all income only (facts/kinds/caAmtAdjustments.ts);
 * the California part is a separate answer that no fact holds yet (as
 * ca_540nr.amt_california_amount.iso_exercise_spread is for line 29d).
 */

import type { ScheduleP } from "./types.js";

const stated = (what: string, key: string) =>
  `The taxpayer states ${what} on all income (${key}); no fact holds its California part.`;

export const CALIFORNIA_PART_UNSUPPORTED: Partial<Record<keyof ScheduleP, string>> = {
  "0.line.8_post_1986_depreciation": stated(
    "the post-1986 depreciation adjustment",
    "ca_amt.adjustment.post_1986_depreciation",
  ),
  "0.line.9_adjusted_gain_loss": stated(
    "the adjusted gain or loss",
    "ca_amt.adjustment.adjusted_gain_or_loss",
  ),
  "0.line.11_passive_activities_adjustment": stated(
    "the passive activities adjustment",
    "ca_amt.adjustment.passive_activities",
  ),
  "0.line.12_estate_trust_beneficiaries": stated(
    "the beneficiary's adjustment from Schedule K-1 (541)",
    "ca_amt.adjustment.estate_or_trust_beneficiary",
  ),
  "0.line.13a_circulation_expenditures": stated(
    "the circulation expenditures adjustment",
    "ca_amt.adjustment.circulation_expenditures",
  ),
  "0.line.13b_depletion": stated("the depletion adjustment", "ca_amt.adjustment.depletion"),
  "0.line.13c_installment_sales": stated(
    "the installment sales adjustment",
    "ca_amt.adjustment.installment_sales",
  ),
  "0.line.13d_intangible_drilling_costs": stated(
    "the intangible drilling costs preference",
    "ca_amt.adjustment.intangible_drilling_costs",
  ),
  "0.line.13e_long_term_contracts": stated(
    "the long-term contracts adjustment",
    "ca_amt.adjustment.long_term_contracts",
  ),
  "0.line.13f_loss_limitations": stated(
    "the loss limitations adjustment",
    "ca_amt.adjustment.loss_limitations",
  ),
  "0.line.13g_mining_costs": stated(
    "the mining costs adjustment",
    "ca_amt.adjustment.mining_costs",
  ),
  "0.line.13h_patrons_adjustment": stated(
    "the patron's adjustment",
    "ca_amt.adjustment.patrons_adjustment",
  ),
  "0.line.13i_pollution_control_facilities": stated(
    "the pollution control facilities adjustment",
    "ca_amt.adjustment.pollution_control_facilities",
  ),
  "0.line.13j_research_experimental": stated(
    "the research and experimental costs adjustment",
    "ca_amt.adjustment.research_and_experimental",
  ),
  "0.line.13k_tax_shelter_farm_activities": stated(
    "the tax shelter farm activities adjustment",
    "ca_amt.adjustment.tax_shelter_farm_activities",
  ),
  "0.line.13l_related_adjustments": stated(
    "the related adjustments",
    "ca_amt.adjustment.related_adjustments",
  ),
  "0.line.17_amti_exclusion": stated(
    "the qualified taxpayer's trade or business income",
    "ca_amt.amti_exclusion",
  ),
  "1.line.20_amt_nol_deduction": stated("the AMT NOL carryover", "ca_amt.nol_carryover"),
};
