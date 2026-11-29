/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^international_boycott\.report$/,
    "the fact is the whole boycott report (Form 5713): whether the taxpayer has operations in or " +
      "related to a boycotting country, or got a boycott request, is Cade's question. Form 5713 " +
      "lists the fact again while an answer it holds is missing",
  ],
];
