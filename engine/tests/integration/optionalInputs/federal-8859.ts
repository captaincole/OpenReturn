/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^prior_year\.dc_homebuyer_credit_carryforward$/,
    "an answer Cade records only when the user carries a District of Columbia first-time " +
      "homebuyer credit from 2024 (the credit ended for homes bought after 2011); above 0 it " +
      "files Form 8859, which asks for it whenever it files",
  ],
];
