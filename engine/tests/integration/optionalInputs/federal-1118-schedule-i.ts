/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^decisions\.scope\.must_file_1118_schedule_i$/,
    "Schedule I (Form 1118) files from its facts when Form 1118 files; its own decision only " +
      "overrides that, and without it no other value changes",
  ],
  [
    /^corporate_ftc\.schedule_i\.[^.]+$/,
    "each fact is the whole Schedule I of one category; a filer with no foreign oil and gas " +
      "income has none, and whether the filer has one is Cade's question",
  ],
];
