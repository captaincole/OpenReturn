/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^ca_new_employment\.business$/,
    "the fact is the whole business that generates the New Employment Credit (FTB 3554 items A " +
      "to C, Part I and Worksheet 1); whether the taxpayer hired qualified full-time employees " +
      "is Cade's question. FTB 3554 lists the fact again while an answer inside it is missing",
  ],
  [
    /^ca_new_employment_pass_through\.[^.]+$/,
    "each fact is a whole entity's pass-through New Employment Credit (FTB 3554 line 22, one " +
      "K-1); whether the taxpayer has one is Cade's question. FTB 3554 lists the fact again " +
      "while an answer inside it (name, number, credit) is missing",
  ],
];
