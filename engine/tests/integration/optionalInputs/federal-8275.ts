/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^disclosure_statement\.[^.]+$/,
    "each fact is one whole Form 8275 (the items it discloses, its pass-through or foreign " +
      "entity); whether the taxpayer discloses a position is Cade's question. Form 8275 lists " +
      "the fact again while an answer inside it (an item's columns or explanation) is missing",
  ],
];
