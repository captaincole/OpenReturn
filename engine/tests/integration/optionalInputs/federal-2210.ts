/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^estimated_tax_penalty\.withholding_on\.[^.]+$/,
    "each fact is one date of withholding for Form 2210 box D; recorded only when the " +
      "taxpayer has the dates, else withholding counts in four equal parts",
  ],
  [
    /^estimated_tax_penalty\.waiver_request$/,
    "recorded only when the taxpayer asks for a waiver of the penalty (Form 2210 box A or B)",
  ],
];
