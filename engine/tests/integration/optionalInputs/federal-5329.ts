/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^retirement\.early_distribution_exception\.[^.]+\.[^.]+$/,
    "an answer Cade records only when the user states an exception for an early distribution; " +
      "absent, the 1099-R's code 1 stands and no part is excluded (Form 5329 line 2)",
  ],
];
