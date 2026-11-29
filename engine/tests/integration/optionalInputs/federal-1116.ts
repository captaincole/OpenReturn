/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^foreign_tax\.[^.]+$/,
    "each fact is a whole foreign tax payment no payee statement shows (Form 1116 Parts I and II); " +
      "whether one was paid is Cade's question",
  ],
  [
    /^foreign_tax_credit\.claim_accrued$/,
    "an answer Cade records only when the taxpayer chose, on an earlier return, to credit " +
      "foreign taxes when they accrue (Form 1116 Part II box k); absent, box j (paid)",
  ],
];
