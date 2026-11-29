/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^new_markets_investment\.[^.]+$/,
    "each fact is one whole qualified equity investment (its Form 8874-A and the holder's " +
      "answers); whether one exists is Cade's question, and Form 8874 lists a fact whose " +
      "answers are missing",
  ],
];
