/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^estimated_tax\.extension_payment$/,
    "an answer Cade records only when the user paid with Form 4868, an extension payment or " +
      "Form 2350 (Schedule 3 line 10); Schedule 3 files with it",
  ],
  [
    /^claim_of_right\.repaid$/,
    "an answer Cade records only when the user repaid in 2025 an amount included in income in " +
      "an earlier year (Schedule 3 line 13b); with none there is no credit, and the method and " +
      "the earlier year's taxes it then needs are listed as missing inputs",
  ],
];
