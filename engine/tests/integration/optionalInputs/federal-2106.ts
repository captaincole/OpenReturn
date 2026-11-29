/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^employee_business_expenses\.[^.]+$/,
    "each fact is a whole Form 2106 (one person, one occupation); whether one exists is Cade's question",
  ],
];
