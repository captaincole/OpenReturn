/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^treaty_position\.[^.]+$/,
    "each fact is one whole treaty-based return position (one Form 8833); whether the taxpayer " +
      "takes one is Cade's question. Form 8833 lists the fact again while an answer inside it " +
      "(the boxes, lines 1a to 2, 5 and 6) is missing",
  ],
];
