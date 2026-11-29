/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^farm\.[^.]+$/,
    "each fact is a whole farm (Schedule F), as a business fact is a whole Schedule C business; " +
      "whether the taxpayer farms is Cade's question. Schedule F lists the fact again while an " +
      "answer inside it is missing",
  ],
];
