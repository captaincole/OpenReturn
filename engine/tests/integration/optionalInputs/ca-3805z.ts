/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^prior_year\.ca_enterprise_zone_(hiring_credit_carryover|sales_tax_credit_carryover|nol_carryovers)$/,
    "prior-year answers Cade records only when the user carries an enterprise zone credit or " +
      "EZ NOL from last year's FTB 3805Z (the zones ended in 2014); any above 0 files FTB 3805Z, " +
      "which then asks for the others",
  ],
];
