/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^dependent_care\.(provider|qualifying_person)\.[^.]+$/,
    "each fact is a whole care provider or qualifying person (Form 2441 lines 1 and 2); " +
      "whether one exists is Cade's question",
  ],
];
