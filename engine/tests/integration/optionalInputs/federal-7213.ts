/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^nuclear_facility\.[^.]+$/,
    "each fact is one whole nuclear power facility the taxpayer owns (one Form 7213 each); " +
      "whether one exists is Cade's question, and Form 7213 lists a facility fact whose ZEC " +
      "answer (Part II line 6) is missing",
  ],
];
