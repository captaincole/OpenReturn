/*
 * Answers the alternative minimum tax forms read (Form 6251, Schedule P (540)).
 * The taxpayer states them. Form 3921 (kinds/isoExercise.ts) carries the spread
 * too, and replaces a stated one.
 */
export const AMT_KEYS = {
  /*
   * The spread on incentive stock options exercised in the year and not sold by
   * year end: fair market value at exercise less the exercise price (Form 6251
   * line 2i; Schedule P (540) Part I, incentive stock options and California
   * qualified stock options). Not on the W-2 (Form 3921 reports the exercise).
   */
  isoExerciseSpread: "amt.iso_exercise_spread",
  /*
   * With a Form 3921 on file: did the taxpayer still hold the shares at the end
   * of the year? Boolean. The form reports the exercise, not a later sale.
   */
  isoSharesHeldAtYearEnd: "amt.iso_shares_held_at_year_end",
  /*
   * With Forms 3921 on file and the shares held: true when the shares of every
   * exercise were transferable and free of a substantial risk of forfeiture
   * when exercised (or the taxpayer made the 30-day election to include them
   * then), and nothing was paid for the options themselves: line 2i is then
   * the Form 3921 spread (irs-6251-inst-2025::sec::line-2i-exercise-of-incentive-stock-options::b01,
   * the example in b02, b03). Boolean. False asks makeIsoExerciseTermsKey for each form.
   */
  isoVestedNothingPaid: "amt.iso_vested_at_exercise_nothing_paid",
  /*
   * Not an answer, and never recorded. The forms list this key while a stated
   * spread above ISO_FORM_REQUIRED_ABOVE has no Form 3921: only the form's fact
   * (kinds/isoExercise.ts) clears it.
   */
  isoForm3921: "amt.iso_exercise_form_3921",
} as const;

/*
 * One Form 3921 exercise when amt.iso_vested_at_exercise_nothing_paid is
 * false. Line 2i takes "the fair market value (FMV) of the stock ... when your
 * rights in the acquired stock first become transferable or when these rights
 * are no longer subject to a substantial risk of forfeiture" over "the amount
 * you paid for the stock, including any amount you paid for the ISO"
 * (line-2i-exercise-of-incentive-stock-options::b01).
 */
export interface IsoExerciseTerms {
  /*
   * When the rights first became transferable or free of the risk of
   * forfeiture: at exercise (or the 30-day election was made), later in 2025,
   * or not by the end of 2025.
   */
  vesting: "at_exercise" | "in_year" | "after_year";
  /* With vesting in_year: the fair market value of one share on that date, without any lapse restriction. */
  fmvPerShareWhenVested?: number;
  /* What was paid for the options themselves, all shares together. Absent: nothing. */
  optionCost?: number;
}

/* The terms of one exercise: "amt.iso_exercise_terms.<the Form 3921 fact key>". */
export function makeIsoExerciseTermsKey(formFactKey: string): string {
  return `amt.iso_exercise_terms.${formFactKey}`;
}

/* A stated spread above this amount needs its Form 3921 (a product rule, not a tax rule). */
export const ISO_FORM_REQUIRED_ABOVE = 10_000;

/*
 * Form 6251 adjustments the taxpayer figures from records the return does not
 * hold: each is the taxpayer's own AMT refiguring of one regular-tax item. No
 * official document reports them. Each is a number, signed as the line prints it
 * (the instructions say when an amount is negative). Absent means no adjustment:
 * the form reads none of them as a question (federal/6251/QUESTIONS.md).
 */
export const AMT_ADJUSTMENT_KEYS = {
  /*
   * Line 2a: the generation-skipping transfer tax on income distributions in
   * Schedule A line 6, which line 2a leaves out of Schedule A line 7 ("except
   * any generation-skipping transfer taxes on income distributions",
   * line-2a-taxes::b01). A positive amount.
   */
  gstTaxOnIncomeDistributions: "amt.gst_tax_on_income_distributions",
  /*
   * Line 2b: refunds of state or local personal property or sales taxes, foreign
   * income taxes, or state, local or foreign real property taxes, received in 2025
   * and included on Schedule 1 line 8z (irs-6251-inst-2025::sec::line-2b-refund-of-taxes::b01).
   * A positive amount; the line enters it as a negative one.
   */
  taxRefundsOnLine8z: "amt.tax_refunds_on_line_8z",
  /* Line 2d: the regular tax depletion deduction less the AMT one (line-2d-depletion::b01). */
  depletion: "amt.depletion_adjustment",
  /*
   * Line 2f: the alternative tax net operating loss carrybacks and carryforwards
   * to 2025, before the 90% limit (line-2f-alternative-tax-net-operating-loss::b01).
   * A positive amount: the whole carryover, the part below included.
   */
  atnolCarryover: "amt.atnol_carryover",
  /*
   * Line 2f: the part of amt.atnol_carryover from the losses the 90% limit does
   * not reach (qualified disaster losses before December 19, 2004, Gulf
   * Opportunity Zone, recovery assistance and disaster recovery assistance losses,
   * a 2008 or 2009 loss carried back more than 2 years; ::b02–b03). Absent means none.
   */
  atnolCarryoverOutsideLimit: "amt.atnol_carryover_outside_90_percent_limit",
  /* Line 2k: the AMT gain or loss less the regular tax one, over the four items of line-2k-disposition-of-property::b01. */
  dispositionOfProperty: "amt.disposition_of_property_adjustment",
  /*
   * Line 2l: the regular tax depreciation less the AMT depreciation, for property
   * placed in service after 1986 (line-2l-post-1986-depreciation::b01;
   * how-is-the-adjustment-figured::b01). Not passive, not-at-risk or tax shelter
   * farm activities: their adjustment is in lines 2m, 2n and 3.
   */
  postDepreciation1986: "amt.post_1986_depreciation_adjustment",
  /* Line 2m: the AMT income or loss of passive activities less the regular tax one (line-2m-passive-activities::b02). */
  passiveActivities: "amt.passive_activities_adjustment",
  /* Line 2n: the AMT income or loss of activities under the at-risk or basis limits less the regular one (line-2n-loss-limitations::b02). */
  lossLimitations: "amt.loss_limitations_adjustment",
  /* Line 2o: the regular tax deduction for circulation costs less the AMT one (line-2o-circulation-costs::b01). */
  circulationCosts: "amt.circulation_costs_adjustment",
  /* Line 2p: the AMT income from long-term contracts less the regular tax income (line-2p-long-term-contracts::b01). */
  longTermContracts: "amt.long_term_contracts_adjustment",
  /* Line 2q: the regular tax deduction for mining costs less the AMT one (line-2q-mining-costs::b01). */
  miningCosts: "amt.mining_costs_adjustment",
  /* Line 2r: the regular tax deduction for research and experimental costs less the AMT one (line-2r-research-and-experimental-costs::b01). */
  researchCosts: "amt.research_costs_adjustment",
  /*
   * Line 2s: the installment sale income reported for the regular tax from a
   * nondealer disposition after August 16, 1986, and before 1987 under the
   * proportionate disallowance rule (line-2s-installment-sales::b01). A positive
   * amount; the line enters it as a negative one.
   */
  pre1987InstallmentIncome: "amt.pre_1987_installment_sale_income",
  /* Line 2t: oil and gas wells (an AmtWellGroup). */
  oilGasWells: "amt.idc_oil_and_gas_wells",
  /* Line 2t: geothermal wells (an AmtWellGroup). */
  geothermalWells: "amt.idc_geothermal_wells",
  /*
   * Line 2t: the taxpayer is an independent producer, not an integrated oil
   * company (line-2t-intangible-drilling-costs-idcs::b02). Boolean; read only
   * with oil and gas wells.
   */
  independentProducer: "amt.independent_oil_and_gas_producer",
  /*
   * Line 3: home mortgage interest deducted on Schedule A for a dwelling that is
   * neither the principal residence nor a qualified dwelling for the AMT (a house
   * boat, a recreational vehicle; ::mortgage-interest::b01). A positive amount.
   */
  mortgageInterestNotQualified: "amt.mortgage_interest_not_qualified_dwelling",
  /*
   * Line 3: every other adjustment, combined: pre-1987 depreciation, pollution
   * control facilities, tax shelter farm activities, charitable contributions of
   * property with a different AMT basis, the AMT Form 8990 interest difference and
   * the related adjustments (line-3-other-adjustments::b01; ::related-adjustments::b01–b03). Signed.
   */
  otherAdjustments: "amt.other_adjustments",
} as const;

/*
 * Line 2t, one group of wells (oil and gas, or geothermal): the amounts the
 * instructions figure the preference from (irs-6251-inst-2025::sec::line-2t-intangible-drilling-costs-idcs::b01–b02).
 */
export interface AmtWellGroup {
  /* Excess IDCs: Step 1 (the regular tax section 263(c) IDCs, nonproductive wells left out) less Step 2 (the 120-month amortization). */
  excessIdc: number;
  /* The gross income received or accrued in 2025 from the wells, AMT amounts. */
  grossIncome: number;
  /* The deductions allocable to the wells, AMT amounts, the excess IDCs included. */
  deductions: number;
}

const isAmount = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= 0;

/* A stated well group, or undefined when the value is absent or malformed. */
export function readAmtWellGroup(value: unknown): AmtWellGroup | undefined {
  if (typeof value !== "object" || value === null) return undefined;
  const record = value as Record<string, unknown>;
  const { excessIdc, grossIncome, deductions } = record;
  if (!isAmount(excessIdc) || !isAmount(grossIncome) || !isAmount(deductions)) return undefined;
  return { excessIdc, grossIncome, deductions };
}
