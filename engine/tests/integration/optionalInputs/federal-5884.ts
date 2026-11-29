/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^work_opportunity_employee\.[^.]+$/,
    "each fact is a whole targeted group employee the taxpayer claims the work opportunity " +
      "credit for (Form 5884); whether one exists is Cade's question, as for a business fact. " +
      "Form 5884 lists the fact again while it is malformed",
  ],
];
