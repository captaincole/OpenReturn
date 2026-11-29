/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^form_8986\.[^.]+$/,
    "each fact is a whole Form 8986 statement from a partnership, a document; whether one came " +
      "is Cade's question (Form 8978)",
  ],
  [
    /^form_8978_year\.[^.]+$/,
    "each fact is one earlier tax year of Form 8978 (the return's totals and the corrected tax); " +
      "whether an intervening year changed is Cade's question. Form 8978 asks for each first " +
      "affected year, and lists a year again while an answer inside it (the statement, the " +
      "penalty, the extension) is missing",
  ],
];
