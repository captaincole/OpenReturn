/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^usvi_income_allocation$/,
    "the fact is the whole Form 8689 (the USVI parts of the return and the payments to the USVI); " +
      "whether the person has income from the USVI is Cade's question. Form 8689 lists the fact " +
      "again while a required answer inside it is missing",
  ],
];
