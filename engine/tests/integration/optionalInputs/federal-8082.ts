/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^inconsistent_treatment\.[^.]+$/,
    "each fact is one whole Form 8082 notice (one pass-through entity and the items reported " +
      "differently from its schedule); whether the taxpayer reports an item differently is " +
      "Cade's question. Form 8082 lists the fact again while an answer inside it is missing",
  ],
];
