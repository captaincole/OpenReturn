/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^regulation_disclosure\.[^.]+$/,
    "each fact is one whole Form 8275-R (the items of one entity, or the taxpayer's own); " +
      "whether the return takes a position contrary to a regulation is Cade's question. Form " +
      "8275-R lists the fact again while an answer inside it (an item's columns or explanation, " +
      "a line of Part III) is missing",
  ],
];
