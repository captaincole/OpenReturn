/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^research_credit$/,
    "the fact is the whole of the taxpayer's own research for Form 6765 (Sections A to G); " +
      "whether the business did qualified research is Cade's question. Form 6765 asks for it when " +
      "the decision files the form without one",
  ],
];
