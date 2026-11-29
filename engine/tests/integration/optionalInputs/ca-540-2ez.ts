/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^ca_contribution\.code_\d+$/,
    "a voluntary contribution (Form 540 2EZ codes 400 to 449); no fact means no contribution",
  ],
  [
    /^ca_refund_deposit\.account_[12]$/,
    "a refund account for direct deposit (Form 540 2EZ lines 37 and 38); without one the FTB mails a check",
  ],
];
