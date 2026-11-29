/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^foreign_partnership\.[^.]+$/,
    "each fact is a whole foreign partnership (one Form 8865 per partnership); whether the " +
      "filer has an interest to report is Cade's question, as a business or a rental is",
  ],
];
