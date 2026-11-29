/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^contested_foreign_tax\.[^.]+$/,
    "each fact is one whole contested foreign tax (one Form 7204); whether the taxpayer contests " +
      "a foreign tax is Cade's question. Form 7204 lists the fact again while an answer inside it " +
      "(lines 6a to 6e) is missing, and lists its election until it is answered",
  ],
];
