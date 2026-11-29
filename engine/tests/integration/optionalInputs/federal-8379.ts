/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^refund\.injured_spouse$/,
    "the whole injured spouse claim (Form 8379): whether a spouse's refund share is applied " +
      "to the other spouse's debt is Cade's question. Form 8379 lists the fact again while its " +
      "share of itemized deductions is missing",
  ],
];
