/*
 * Schedule P (540NR) Part II line 29: the California part of each Part I
 * adjustment and preference, as the taxpayer states it. Line 29 takes "the
 * amounts that relate to income and deductions shown on Schedule CA (540NR),
 * Part II, column E. This is income from both of the following: (1)
 * California sources for any part of the year you were a nonresident, and (2)
 * your income from all sources for any part of the year you were a resident"
 * (ca-540nr-sched-p-inst-2025::sec::line-29-adjustments-and-preferences::b01).
 *
 * As for column E (kinds/caCaliforniaAmounts.ts, issue #336), the engine
 * never splits an amount between states itself: a spread from options
 * exercised while a resident is all California's; a nonresident's share of a
 * spread follows the days worked in California (FTB Pub. 1100), which only
 * the taxpayer knows. Each value is in dollars; 0 is an answer (none of the
 * adjustment is California's).
 */

export const CA_AMT_CALIFORNIA_KEYS = {
  /*
   * Line 29d: the California part of the incentive stock option spread that
   * Part I line 10 holds (kinds/alternativeMinimumTax.ts, kinds/isoExercise.ts).
   */
  isoExerciseSpread: "ca_540nr.amt_california_amount.iso_exercise_spread",
  /*
   * Line 27: a qualified taxpayer's "trade or business income attributable to
   * both of the following: (1) California sources for any part of the year you
   * were a nonresident, and (2) your income from all sources for any part of
   * the year you were a resident" (ca-540nr-sched-p-inst-2025::sec::line-27-amti-exclusion::b01):
   * the California part of the business income that ca_amt.amti_exclusion
   * holds for all income. Negative for a loss.
   */
  amtiExclusionBusinessIncome: "ca_540nr.amt_california_amount.amti_exclusion_business_income",
  /*
   * Line 31: "Enter the AMT NOL from California sources"
   * (ca-540nr-sched-p-inst-2025::sec::line-31-california-amt-net-operating-loss-nol-deduction::b01):
   * the California part of the AMT NOL carryover that ca_amt.nol_carryover
   * holds for all income, before the 90% limit.
   */
  nolCarryover: "ca_540nr.amt_california_amount.nol_carryover",
} as const;

/*
 * Lines 29b, 29c and 29e to 29r: the California part of the Part I adjustment
 * of the same name (kinds/caAmtAdjustments.ts, CA_AMT_ADJUSTMENT_KEYS), with
 * the sign the Part I line takes. Part I lines 4 and 6 are itemized deduction
 * lines that line 29 does not repeat (lines 33 to 39 prorate them).
 */
export const CA_AMT_CALIFORNIA_ADJUSTMENT_KEYS = {
  postDepreciation: "ca_540nr.amt_california_amount.post_1986_depreciation",
  adjustedGainOrLoss: "ca_540nr.amt_california_amount.adjusted_gain_or_loss",
  passiveActivities: "ca_540nr.amt_california_amount.passive_activities",
  estateOrTrustBeneficiary: "ca_540nr.amt_california_amount.estate_or_trust_beneficiary",
  circulationExpenditures: "ca_540nr.amt_california_amount.circulation_expenditures",
  depletion: "ca_540nr.amt_california_amount.depletion",
  installmentSales: "ca_540nr.amt_california_amount.installment_sales",
  intangibleDrillingCosts: "ca_540nr.amt_california_amount.intangible_drilling_costs",
  longTermContracts: "ca_540nr.amt_california_amount.long_term_contracts",
  lossLimitations: "ca_540nr.amt_california_amount.loss_limitations",
  miningCosts: "ca_540nr.amt_california_amount.mining_costs",
  patronsAdjustment: "ca_540nr.amt_california_amount.patrons_adjustment",
  pollutionControlFacilities: "ca_540nr.amt_california_amount.pollution_control_facilities",
  researchAndExperimental: "ca_540nr.amt_california_amount.research_and_experimental",
  taxShelterFarmActivities: "ca_540nr.amt_california_amount.tax_shelter_farm_activities",
  relatedAdjustments: "ca_540nr.amt_california_amount.related_adjustments",
} as const;

export type CaAmtCaliforniaAdjustmentName = keyof typeof CA_AMT_CALIFORNIA_ADJUSTMENT_KEYS;

/* The category of the facts above, the one the column E amounts use. */
export const CA_AMT_CALIFORNIA_CATEGORY = "state_local_tax";
