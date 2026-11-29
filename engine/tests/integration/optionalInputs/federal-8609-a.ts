/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^low_income_housing_building\.[^.]+$/,
    "each fact is a whole building a taxpayer owns directly (Form 8609-A, one for each building); " +
      "whether one exists is Cade's question. A building fact missing an answer its year needs " +
      "is listed again",
  ],
];
