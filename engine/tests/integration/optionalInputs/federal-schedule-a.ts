/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^decisions\.scope\.must_file_schedule_a$/,
    "close-deductions records it when California itemizes and federal takes the standard " +
      "deduction (cade deductions/closing.ts); absent, Schedule A follows decisions.itemize_vs_standard",
  ],
  [
    /^gambling\.losses$/,
    "an answer Cade records only when the user reports gambling losses (Schedule A line 16)",
  ],
  [
    /^(state_local_tax\.other_taxes(_description)?|other_itemized\.impairment_related_work_expenses)$/,
    "an answer Cade records only when the user paid other taxes or has impairment-related work " +
      "expenses (Schedule A lines 6 and 16)",
  ],
];
