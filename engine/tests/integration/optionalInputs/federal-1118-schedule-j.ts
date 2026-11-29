/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^decisions\.scope\.must_file_1118_schedule_j$/,
    "Schedule J (Form 1118) also files when Form 1118 files and its fact is stated; without " +
      "the decision that rule decides, and no other value changes",
  ],
  [
    /^corporate_ftc\.schedule_j$/,
    "the fact is the whole Schedule J (last year's balances and this year's account changes); " +
      "a corporation with no loss and no account has no Schedule J, and without the fact the " +
      "schedule does not file and no other form changes",
  ],
];
