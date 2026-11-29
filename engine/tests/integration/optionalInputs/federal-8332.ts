/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^form8332\.revocation\.[^.]+$/,
    "each fact is one whole Form 8332 Part III revocation the taxpayer gave the other parent; " +
      "whether one was given is Cade's question. Form 8332 lists the fact again while an answer " +
      "inside it is missing",
  ],
];
