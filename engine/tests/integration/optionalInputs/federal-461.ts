/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^business_loss_limit\.(business_capital_gain|other_business_income)$/,
    "Form 461 answers Cade records only when a capital gain or loss, or an amount outside " +
      "Schedule 1 lines 3 to 6, comes from a trade or business (lines 3 and 8); absent means none",
  ],
];
