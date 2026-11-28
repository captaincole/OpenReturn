/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^small_employer_plan\.[^.]+$/,
    "each fact is the whole retirement plan of the taxpayer's own business or farm that claims " +
      "the Form 8881 credits; whether one exists is Cade's question, as for a business fact. " +
      "Form 8881 lists the fact again while it is malformed",
  ],
];
