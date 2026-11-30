/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^corporate_ftc\.schedule_l$/,
    "the fact is the whole Schedule L (Form 1118): whether the Form 1118 filer had a foreign " +
      "tax redetermination in 2025 is Cade's question, and without it the schedule does not file",
  ],
  [
    /^decisions\.scope\.must_file_1118_schedule_l$/,
    "an override only: the schedule files when Form 1118 files and its fact reports something",
  ],
];
