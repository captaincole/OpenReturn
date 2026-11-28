/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^ca_passive\.prior_year_unallowed_loss\.[^.]+$/,
    "a prior-year answer from last year's FTB 3801; FTB 3801 asks for it for every property " +
      "that is passive for California on a California return",
  ],
];
