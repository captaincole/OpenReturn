/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^ca_nol\.prior_year_carryovers$/,
    "a prior-year answer from last year's FTB 3805V Part III, recorded when the taxpayer carries " +
      "a California NOL or disaster loss over (last year's return is not read, #79); FTB 3805V files with it",
  ],
];
