/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^decisions\.scope\.must_file_1118_schedule_k$/,
    "Schedule K files with Form 1118 when a category has its carryover answers or excess " +
      "foreign taxes this year; this decision only turns it on for every other category, or " +
      "off, so its absence changes nothing else",
  ],
  [
    /^corporate_ftc\.category\.[^.]+\.schedule_k$/,
    "each fact is the whole carryover history of one category (one copy of Schedule K); " +
      "the engine asks for it when the category has excess foreign taxes this year or a " +
      "carryover stated on Form 1118, and whether there is one otherwise is Cade's question " +
      "(QUESTIONS.md, item 1)",
  ],
];
