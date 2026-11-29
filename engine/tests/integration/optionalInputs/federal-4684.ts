/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^casualty\.[^.]+$/,
    "each fact is a whole casualty event (Form 4684); whether one happened is Cade's question",
  ],
];
