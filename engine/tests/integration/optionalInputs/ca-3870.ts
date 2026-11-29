/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^ca_refundable_credit_election\.[^.]+$/,
    "each fact is one credit's amount elected refundable on FTB 3870 line 1, stated only where " +
      "the engine does not figure the credit form's line (above the $5,000,000 limit); whether the " +
      "taxpayer has one is Cade's question. FTB 3870 lists the fact again while its code or amount is missing",
  ],
];
