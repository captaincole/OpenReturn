/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^trump_account\.election\.[^.]+$/,
    "each fact is one child's whole Trump account election (Form 4547), which the form makes " +
      "only when asked; whether to elect is Cade's question. Form 4547 lists the fact again " +
      "while an answer inside it is missing",
  ],
  [
    /^trump_account\.paid_preparer$/,
    "the paid preparer section of Form 4547 is filled only when a paid preparer files the form " +
      "(irs-4547-inst-2025::sec::paid-preparer-section::b01); with no fact the filer prepares it " +
      "and the section is blank. Form 4547 lists the fact again while the name or PTIN is missing",
  ],
];
