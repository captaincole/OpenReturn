/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^ca_passive_credit\.[^.]+$/,
    "each fact is one whole California credit from a passive activity (one FTB 3801-CR " +
      "worksheet row); whether the taxpayer has one is Cade's question. FTB 3801-CR lists the " +
      "fact again while an answer inside it (code, column, amount, the activity's answers) is missing",
  ],
];
