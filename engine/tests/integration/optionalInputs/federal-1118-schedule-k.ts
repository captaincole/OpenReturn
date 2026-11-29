/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^decisions\.scope\.must_file_1118_schedule_k$/,
    "Schedule K files with Form 1118 when a category has its carryover answers; this decision " +
      "only turns it on for a category with none, or off, so its absence changes nothing else",
  ],
  [
    /^corporate_ftc\.category\.[^.]+\.schedule_k$/,
    "each fact is the whole carryover history of one category (one copy of Schedule K); " +
      "whether a category has a foreign tax carryover is Cade's question",
  ],
];
