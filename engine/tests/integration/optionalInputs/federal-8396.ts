/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^mortgage\.credit_certificate$/,
    "the whole Mortgage Credit Certificate (Form 8396); whether the filer holds one is Cade's " +
      "question. Form 8396 asks for it when a carryforward files the form without it",
  ],
];
