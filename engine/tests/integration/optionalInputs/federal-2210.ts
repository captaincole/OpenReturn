/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^estimated_tax_penalty\.withholding_on\.[^.]+$/,
    "each fact is one date of withholding for Form 2210 box D; recorded only when the " +
      "taxpayer has the dates, else withholding counts in four equal parts",
  ],
  [
    /^estimated_tax\.prior_year_overpayment_paid_on$/,
    "recorded only when the 2024 overpayment came from a payment made after April 15, 2025; " +
      "absent, the overpayment counts on April 15, 2025 (Table 1, table-1-estimated-tax-payments::b02)",
  ],
  [
    /^estimated_tax_penalty\.return_filed_and_paid_on$/,
    "recorded only when the 2025 return is filed and its balance paid before April 15, 2026; " +
      "absent, the payment with the return counts on April 15, 2026 (line-11::b01)",
  ],
  [
    /^estimated_tax_penalty\.waiver_request$/,
    "recorded only when the taxpayer asks for a waiver of the penalty (Form 2210 box A or B)",
  ],
];
