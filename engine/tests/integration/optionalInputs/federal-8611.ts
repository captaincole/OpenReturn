/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^low_income_housing_recapture\.[^.]+$/,
    "each fact is a whole building's credit recapture (Form 8611); whether the qualified basis " +
      "fell is Cade's question. A K-1 with a recapture asks for its building fact",
  ],
];
