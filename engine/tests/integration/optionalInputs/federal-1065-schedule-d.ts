/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^partnership_capital_gains\.[^.]+$/,
    "each fact is a whole partnership's stated totals (Schedule D (Form 1065), one copy per " +
      "partnership); without one, the decision files a schedule whose fields are all unsupported",
  ],
];
