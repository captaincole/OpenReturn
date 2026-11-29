/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^clean_electricity\.facility\.[^.]+$/,
    "each fact is one whole Form 7211 facility; whether one exists is Cade's question, and " +
      "Form 7211 lists a facility fact whose answers are missing",
  ],
];
