/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^farmer_estimated_tax\.(underpayment_paid_on|section_1062_net_tax_liability)$/,
    "Form 2210-F answers Cade records only when the rest of the underpayment was paid before " +
      "April 15, 2026 by a payment that is not a dated estimated payment (line 14; absent, the " +
      "dated payments or April 15) or the taxpayer made a section 1062(a) election (line 4)",
  ],
];
