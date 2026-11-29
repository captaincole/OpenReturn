/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^ca_payments\.(estimated_tax|prior_year_overpayment_applied|extension_payment)$/,
    "an answer Cade records only when the user made that California payment (Form 540 line 72)",
  ],
];
