/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^ca_cannabis_equity_pass_through\.[^.]+$/,
    "each fact is a whole Schedule K-1's pass-through cannabis equity tax credit (one more FTB " +
      "3821, line 2); whether the taxpayer has one is Cade's question. FTB 3821 lists the fact " +
      "again while an answer inside it (name, license number, credit) is missing",
  ],
  [
    /^ca_cannabis_equity\.licensee$/,
    "the taxpayer's own equity license (FTB 3821 Part I and line 1); whether the DCC approved a " +
      "fee waiver is Cade's question. FTB 3821 lists the fact while an answer inside it is " +
      "missing, or when only a carryover puts the own form on the return",
  ],
];
