/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [/^decisions\.scope\.must_file_schedule_ca$/, "Schedule CA files with the 540 unless set false"],
  [
    /^ca_540\.schedule_ca\.(subtraction\.|addition\.(?!2b$))/,
    "a California difference the taxpayer states on a column B or C line; absent means none, as the instructions say to make no entry when no item applies (line 2b column C is asked with tax-exempt interest)",
  ],
  [
    /^ca_540\.schedule_ca\.(alimony_recipient_last_name|line_1h_description|line_24z_description|line_27_description|line_27_amount)$/,
    "a stated label or Part II line 27 amount, recorded only when the taxpayer has one; no other amount depends on it",
  ],
  [
    /^misc_deductions\.(unreimbursed_employee_expenses|tax_preparation_fees|other_expenses)$/,
    "Part II lines 19, 20 and 21 (the expenses besides the investment fees), recorded only when the taxpayer paid such expenses",
  ],
];
