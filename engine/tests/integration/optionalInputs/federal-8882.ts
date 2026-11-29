/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^childcare_expenditure\.[^.]+$/,
    "each fact is one whole childcare expenditure the business claims the credit for (Form " +
      "8882 lines 1 and 3); whether one exists is Cade's question. Form 8882 lists the fact " +
      "again while it is malformed",
  ],
];
