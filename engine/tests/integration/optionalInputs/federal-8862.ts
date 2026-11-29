/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^(ctc|aotc)\.(denied_in_earlier_year|barred_by_irs)$/,
    "Form 8862 answers Cade records only when the taxpayer states that the IRS reduced or " +
      "disallowed the child tax credits or the AOTC in an earlier year, or bars them; absent " +
      "means neither (federal/8862/QUESTIONS.md, Proposals for a discussion)",
  ],
];
