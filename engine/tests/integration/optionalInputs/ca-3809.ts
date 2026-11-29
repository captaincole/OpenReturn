/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^prior_year\.ca_tta_(hiring_credit_carryover|sales_use_tax_credit_carryover|nol_carryovers)$/,
    "an answer Cade records only when the user carries a Targeted Tax Area credit or NOL from " +
      "the 2024 FTB 3809 (the TTA ended in 2012); any one above 0 files FTB 3809, which then " +
      "asks for the others",
  ],
];
