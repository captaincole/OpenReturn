/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^small_employer_health_credit(\..+)?$/,
    "the fact is the whole Form 8941 of the taxpayer's own employees (lines A to C and " +
      "Worksheets 1 to 4); whether the business paid health insurance premiums for its " +
      "employees is Cade's question. Form 8941 lists the fact again while it is malformed",
  ],
];
