/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^decisions\.scope\.must_file_schedule_x$/,
    "Schedule X files only when the taxpayer says the return is amended, and the engine has no " +
      "fact for that: only this decision files it, and without it the schedule does not file and " +
      "no other value changes (nothing reaches Form 540)",
  ],
];
