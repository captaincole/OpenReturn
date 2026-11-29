/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^estimated_tax\.extension_payment$/,
    "an answer Cade records only when the user paid with Form 4868, an extension payment or " +
      "Form 2350 (Schedule 3 line 10); Schedule 3 files with it",
  ],
];
