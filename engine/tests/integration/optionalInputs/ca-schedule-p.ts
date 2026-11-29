/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^amt\.iso_exercise_spread$/,
    "an answer Cade records only when the user exercised incentive stock options; " +
      "Schedule P (540) and Form 6251 read it (a spread above 0 files Form 6251)",
  ],
  [
    /^decisions\.scope\.must_file_schedule_p$/,
    "override: Schedule P (540) is attached with more than two credits " +
      "(ca-540-sched-p-inst-2025::sec::b-who-must-file::b01), a count the resolver cannot see " +
      "before the credits are figured; absent, the resolver's own fallbacks decide",
  ],
];
