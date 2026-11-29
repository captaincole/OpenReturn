/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^decisions\.scope\.must_file_8883$/,
    "the only thing that files Form 8883: an individual attaches it only as a U.S. shareholder " +
      "with a Form 5471 (Form 8883 instructions, line 1b), which Cade asks. Without the decision " +
      "the form does not file, and no other value changes: the form moves no amount to another line",
  ],
  [
    /^section_338\.[^.]+$/,
    "each fact is a whole section 338 deemed sale of one target (Form 8883); whether the return " +
      "carries one is Cade's question, and only the decision files the form. Form 8883 lists the " +
      "fact again while a line 1d or line 6 to 8g answer, a new target's stock answer or a joint " +
      "return's shareholder is missing",
  ],
];
