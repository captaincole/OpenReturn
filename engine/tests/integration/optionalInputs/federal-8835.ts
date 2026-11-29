/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^renewable_electricity\.facility\.[^.]+$/,
    "each fact is one whole facility on its own Form 8835; whether one exists is Cade's " +
      "question, and Form 8835 lists a facility fact whose answers are missing",
  ],
];
