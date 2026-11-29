/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^reportable_transaction\.[^.]+$/,
    "each fact is one whole reportable transaction (one Form 8886); whether the taxpayer took " +
      "part in one is Cade's question, and the engine does not judge whether a transaction is " +
      "reportable. Form 8886 lists the fact again while an answer inside it is missing",
  ],
];
