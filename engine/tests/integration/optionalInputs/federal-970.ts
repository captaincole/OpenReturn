/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^lifo_election\.[^.]+$/,
    "each fact is one whole election of the LIFO inventory method (one Form 970); whether the " +
      "taxpayer makes one is Cade's question. Form 970 lists the fact again while an answer " +
      "inside it (lines 1, 3a to 10a, 23, and the parts of the methods it names) is missing",
  ],
];
