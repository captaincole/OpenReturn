/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^qbi\.prior_year_loss_carryforward$/,
    "a prior-year answer Cade records when last year's Schedule C (Form 8995-A) line 6 or Form 8995 " +
      "line 16 carried a qualified business loss (last year's return is not read, #79); absent means none",
  ],
];
