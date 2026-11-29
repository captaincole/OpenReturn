/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^tip_credit\.[^.]+$/,
    "each fact is one whole business's payroll tip records (Form 8846 lines 1 to 4); whether a " +
      "business had tipped employees is Cade's question. Form 8846 lists the fact again while " +
      "its Medicare-only tips are missing",
  ],
];
