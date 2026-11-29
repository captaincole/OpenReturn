/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^differential_wage_employee\.[^.]+$/,
    "each fact is a whole employee the taxpayer claims the credit for employer differential " +
      "wage payments for (Form 8932); whether one exists is Cade's question, as for a business " +
      "fact. Form 8932 lists the fact again while it is malformed",
  ],
];
