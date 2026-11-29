/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^foreign_corporation\.[^.]+$/,
    "each fact is a whole foreign corporation (Form 5471); whether the filer has one is Cade's question",
  ],
];
