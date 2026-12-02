/*
 * Schedule P (540) Part I: the adjustments and preferences that the engine
 * does not figure from another form. Each one is the difference between an
 * item figured for the alternative minimum tax and the same item figured for
 * the regular tax (ca-540-sched-p-inst-2025::sec::part-i-alternative-minimum-taxable-income).
 * The taxpayer (or the preparer) figures it from records the engine does not
 * hold (depreciation schedules, AMT basis, a second FTB 3801, a Schedule K-1
 * (541)) and states the result. No document carries these amounts as a whole.
 *
 * Each key is optional: absent means no entry on the line. Amounts are whole
 * dollars as they print, with the sign the line instructions give ("Enter the
 * difference as a negative amount if ..."). Line 4 and line 6 are never
 * negative: line 6 is the amount inside the parentheses on the form.
 */

export const CA_AMT_ADJUSTMENT_KEYS = {
  /* Line 4: home mortgage interest on proceeds not used to buy, build or improve the home. */
  homeMortgageInterest: "ca_amt.adjustment.home_mortgage_interest",
  /* Line 6: a refund of property taxes deducted in a year after 1986 (the amount inside the parentheses). */
  propertyTaxRefund: "ca_amt.adjustment.property_tax_refund",
  /* Line 8: regular tax depreciation less AMT depreciation (negative when AMT depreciation is larger). */
  postDepreciation: "ca_amt.adjustment.post_1986_depreciation",
  /* Line 9: AMT gain or loss less the regular tax gain or loss on property with a different AMT basis. */
  adjustedGainOrLoss: "ca_amt.adjustment.adjusted_gain_or_loss",
  /* Line 11: AMT passive activity income or loss less the regular tax amount. */
  passiveActivities: "ca_amt.adjustment.passive_activities",
  /* Line 12: the beneficiary's AMT adjustment, Schedule K-1 (541) line 12a. */
  estateOrTrustBeneficiary: "ca_amt.adjustment.estate_or_trust_beneficiary",
  /* Line 13a. */
  circulationExpenditures: "ca_amt.adjustment.circulation_expenditures",
  /* Line 13b. */
  depletion: "ca_amt.adjustment.depletion",
  /* Line 13c. */
  installmentSales: "ca_amt.adjustment.installment_sales",
  /* Line 13d. */
  intangibleDrillingCosts: "ca_amt.adjustment.intangible_drilling_costs",
  /* Line 13e. */
  longTermContracts: "ca_amt.adjustment.long_term_contracts",
  /* Line 13f. */
  lossLimitations: "ca_amt.adjustment.loss_limitations",
  /* Line 13g. */
  miningCosts: "ca_amt.adjustment.mining_costs",
  /* Line 13h. */
  patronsAdjustment: "ca_amt.adjustment.patrons_adjustment",
  /* Line 13i. */
  pollutionControlFacilities: "ca_amt.adjustment.pollution_control_facilities",
  /* Line 13j. */
  researchAndExperimental: "ca_amt.adjustment.research_and_experimental",
  /* Line 13k. */
  taxShelterFarmActivities: "ca_amt.adjustment.tax_shelter_farm_activities",
  /* Line 13l: the related adjustments (IRC 179, SE health insurance, Keogh, ...). */
  relatedAdjustments: "ca_amt.adjustment.related_adjustments",
} as const;

export type CaAmtAdjustmentName = keyof typeof CA_AMT_ADJUSTMENT_KEYS;

export const CA_AMT_KEYS = {
  /*
   * Line 17, the AMTI exclusion of a qualified taxpayer
   * (ca-540-sched-p-inst-2025::sec::g-alternative-minimum-taxable-income-amti-exclusion::b01):
   * a CaAmtiExclusionFactValue. Stated only by a taxpayer who owns a trade or
   * business or an interest in one.
   */
  amtiExclusion: "ca_amt.amti_exclusion",
  /*
   * Line 20, Step 2: the AMT NOL carryover to 2025, figured on another FTB
   * 3805V, 3805Z, 3807 or 3809 with AMT income and expense amounts
   * (ca-540-sched-p-inst-2025::sec::step-2-amt-nol-carryover-to-the-current-year::b01).
   * A number; 0 when none.
   */
  nolCarryover: "ca_amt.nol_carryover",
} as const;

export interface CaAmtiExclusionFactValue {
  /*
   * Aggregate gross receipts, less returns and allowances, of every trade or
   * business the taxpayer owns or has an interest in, by proportionate interest
   * (::g-alternative-minimum-taxable-income-amti-exclusion::b02, ::b03).
   */
  aggregateGrossReceipts: number;
  /* The taxable income attributable to any trade or business (::b04): negative for a loss. */
  businessTaxableIncome: number;
}

export function isCaAmtiExclusion(value: unknown): value is CaAmtiExclusionFactValue {
  const fact = value as Partial<CaAmtiExclusionFactValue> | null;
  return (
    typeof fact === "object" &&
    fact !== null &&
    typeof fact.aggregateGrossReceipts === "number" &&
    typeof fact.businessTaxableIncome === "number"
  );
}

/* The category of every fact above. */
export const CA_AMT_ADJUSTMENT_CATEGORY = "other";
