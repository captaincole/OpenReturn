/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^charitable\.noncash_gift\.[^.]+$/,
    "each fact is a whole noncash gift (Form 8283, Schedule A line 12); whether one was given is " +
      "Cade's question",
  ],
];
