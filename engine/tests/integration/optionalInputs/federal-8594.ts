/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^asset_acquisition\.[^.]+$/,
    "each fact is a whole sale or purchase of a business's assets (Form 8594); whether one " +
      "happened is Cade's question. Form 8594 lists the fact again while a line 5 or 6 answer " +
      "or the purchaser's business is missing",
  ],
];
