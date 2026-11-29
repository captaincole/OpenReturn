/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^guam_cnmi_allocation$/,
    "the fact is the whole Form 5074 (both columns of Parts I to III); whether the taxpayer has " +
      "income from Guam or CNMI sources is Cade's question. Form 5074 lists the fact again while " +
      "an answer inside it (the residence answers, a column's self-employment income) is missing",
  ],
];
