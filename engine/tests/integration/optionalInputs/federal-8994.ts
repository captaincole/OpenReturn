/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^paid_leave_employee\.[^.]+$/,
    "each fact is one whole employee of the taxpayer's business or farm who took paid family " +
      "and medical leave (Form 8994 line 1); whether one exists is Cade's question. Form 8994 " +
      "lists the fact again while it is malformed or its other credit wages wait",
  ],
];
