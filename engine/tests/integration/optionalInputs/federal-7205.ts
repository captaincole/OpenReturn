/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^energy_efficient_building\.[^.]+$/,
    "each fact is one whole row of Form 7205: one building's energy efficient property; " +
      "whether one exists is Cade's question, and Form 7205 lists a building fact that is malformed",
  ],
];
