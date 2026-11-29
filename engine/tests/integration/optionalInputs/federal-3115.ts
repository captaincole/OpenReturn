/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^accounting_method_change\.[^.]+$/,
    "each fact is one change in accounting method whose Form 3115 files with the return, and its " +
      "adjustment goes on the activity's schedule; whether a change was made is Cade's question",
  ],
];
