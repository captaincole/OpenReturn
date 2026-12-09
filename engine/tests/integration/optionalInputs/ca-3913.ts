/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^ca_work_move\.[^.]+$/,
    "each fact is a whole move for a new job (FTB 3913); whether one happened is Cade's question. " +
      "FTB 3913 lists the fact again while an answer inside it (time test, time-and-place proximity, line 4) is missing",
  ],
];
