/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^decisions\.scope\.must_file_8992_schedule_a$/,
    "Schedule A (Form 8992) also files from a stated CFC (cfc_tested_item.*) or from Form " +
      "8992's decision; this decision only overrides that",
  ],
  [
    /^cfc_tested_item\.[^.]+$/,
    "each fact is a whole controlled foreign corporation (one Schedule A row), or the " +
      "shareholder's pro rata shares in one whose Schedule I-1 is on this return; whether the " +
      "shareholder owns another is Cade's question (a Schedule I-1 alone makes no row yet: " +
      "federal/8992-schedule-a/QUESTIONS.md)",
  ],
];
