/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^disabled_access\.[^.]+$/,
    "each fact is one group of a business's eligible access expenditures (Form 8826 line 1); " +
      "whether a business paid any is Cade's question. Form 8826 lists the fact again while it " +
      "is malformed, and asks the prior-year answers once one exists",
  ],
];
