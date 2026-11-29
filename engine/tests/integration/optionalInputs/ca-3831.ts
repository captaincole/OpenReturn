/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^ca_homeless_hiring\.business$/,
    "the fact is the whole business that employs the eligible individuals (FTB 3831 Question " +
      "A, line 1 and Worksheet 1); whether the taxpayer employed one is Cade's question. FTB " +
      "3831 lists the fact again while an answer inside it is missing",
  ],
  [
    /^ca_homeless_hiring_pass_through\.[^.]+$/,
    "each fact is a whole entity's pass-through Homeless Hiring Tax Credit (FTB 3831 line 2, " +
      "one K-1); whether the taxpayer has one is Cade's question. FTB 3831 lists the fact " +
      "again while an answer inside it (name, number, credit) is missing",
  ],
];
