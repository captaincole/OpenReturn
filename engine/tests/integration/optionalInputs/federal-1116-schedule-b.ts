/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^prior_year\.foreign_tax_carryover_by_year_(passive|general)$/,
    "a prior-year answer from last year's Schedule B (Form 1116) line 8, recorded when the " +
      "taxpayer carries foreign tax by year (last year's return is not read, #79); Schedule B " +
      "files with it, and without it Form 1116 line 10 asks for the one stated carryover",
  ],
];
