/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^ca_competes_agreement\.[^.]+$/,
    "each fact is a whole credit agreement of the taxpayer's own (FTB 3531 line 1a or 1b); " +
      "whether the taxpayer has one is Cade's question, and a credit from a K-1 alone skips " +
      "Part I. FTB 3531 lists the fact again while an answer inside it (number, credit, " +
      "milestones) is missing",
  ],
  [
    /^ca_competes_pass_through\.[^.]+$/,
    "each fact is a whole entity's pass-through California Competes Tax Credit (FTB 3531 " +
      "line 4a, one K-1); whether the taxpayer has one is Cade's question. FTB 3531 lists the " +
      "fact again while an answer inside it (name, number, agreement, year, credit) is missing",
  ],
  [
    /^ca_competes\.recapture$/,
    "a recapture the California Competes Tax Credit Committee decided in 2025 (FTB 3531 Part " +
      "III); with none the fact is absent and lines 10a and 10b are blank. FTB 3531 lists the " +
      "fact again while an amount inside it is missing or line 10b is above line 10a",
  ],
];
