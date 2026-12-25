/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^decisions\.scope\.must_file_6251$/,
    "KNOWN GAP: an incentive stock option spread files Form 6251; a filer who owes AMT " +
      "for another reason (line 7 more than line 10) needs the explicit decision.",
  ],
  [
    /^amt\.(tax_refunds_on_line_8z|depletion_adjustment|atnol_carryover_outside_90_percent_limit|disposition_of_property_adjustment|post_1986_depreciation_adjustment|passive_activities_adjustment|loss_limitations_adjustment|circulation_costs_adjustment|long_term_contracts_adjustment|mining_costs_adjustment|research_costs_adjustment|pre_1987_installment_sale_income|idc_oil_and_gas_wells|idc_geothermal_wells|mortgage_interest_not_qualified_dwelling|other_adjustments)$/,
    "a Form 6251 adjustment the taxpayer states from their own AMT records (lines 2b, 2d, " +
      "2k to 2t, 3, and the part of 2f outside the limit); absent means no adjustment, and the form does not ask for it " +
      "(federal/6251/QUESTIONS.md, Proposals for a discussion)",
  ],
];
