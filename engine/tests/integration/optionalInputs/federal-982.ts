/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^canceled_debt\.[^.]+$/,
    "each fact is a whole canceled debt (Form 982, Schedule 1 line 8c); whether a debt was canceled " +
      "with no Form 1099-C is Cade's question. A Form 1099-C with no debt fact asks for one, and " +
      "Form 982 lists a debt fact again while an answer inside it is missing",
  ],
];
