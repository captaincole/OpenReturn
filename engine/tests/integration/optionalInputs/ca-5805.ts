/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^prior_year\.ca_tax$/,
    "KNOWN GAP: decides whether FTB 5805 files. Needed only when the CA balance due is " +
      "$500 or more, which the resolver cannot see before evaluation.",
  ],
  [
    /^ca_estimated_tax_penalty\.(waiver|uneven_withholding|underpayment_paid_on|filed_and_paid_before_february_1)$/,
    "FTB 5805 answers Cade records only when they apply: a waiver request (Part I line 1), " +
      "withholding that was not even (Part I line 3), a balance paid before April 15, 2026 " +
      "(absent: April 15), a return filed and paid before February 1, 2026",
  ],
];
