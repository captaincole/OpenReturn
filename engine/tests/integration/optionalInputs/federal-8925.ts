/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^employer_owned_life_insurance\.[^.]+$/,
    "each fact is a whole policyholder's employer-owned life insurance contracts (Form 8925); whether the taxpayer owns any is Cade's question",
  ],
];
