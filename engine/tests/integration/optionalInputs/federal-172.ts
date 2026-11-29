/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^nol\.carryovers$/,
    "a prior-year answer from last year's Form 172 or carryover statement, recorded when the " +
      "taxpayer carries a federal NOL to 2025 (last year's return is not read, #79); Schedule 1 " +
      "line 8a deducts it",
  ],
];
