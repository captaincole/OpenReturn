/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^general_business_credit\.(current|carryover)\.[^.]+$/,
    "each fact is one whole credit or carryover from last year's return (Form 3800 Parts III " +
      "and IV); whether one exists is Cade's question",
  ],
];
