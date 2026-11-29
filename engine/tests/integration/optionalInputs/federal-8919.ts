/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^uncollected_wages\.[^.]+$/,
    "each fact is a whole firm that paid wages with no social security or Medicare tax withheld " +
      "(Form 8919 lines 1 to 5); whether one exists is Cade's question",
  ],
];
