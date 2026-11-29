/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^clean_fuel_facility\.[^.]+$/,
    "each fact is one whole Form 7218 fuel facility with its sales; whether one exists is Cade's " +
      "question, and Form 7218 lists a facility fact whose answers are missing",
  ],
];
