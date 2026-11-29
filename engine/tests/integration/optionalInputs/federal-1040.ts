/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^estimated_tax\.payment\.[^.]+$/,
    "each fact is one 2025 estimated tax payment (Form 1040 line 26, Form 2210 line 11); " +
      "whether one was made is Cade's question",
  ],
];
