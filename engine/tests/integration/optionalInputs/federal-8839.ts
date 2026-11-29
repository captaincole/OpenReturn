/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^adoption\.child\.[^.]+$/,
    "each fact is a whole child the taxpayer adopted or tried to adopt (Form 8839 line 1); " +
      "whether one exists is Cade's question",
  ],
];
