/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^ca_college_access_pass_through\.[^.]+$/,
    "each fact is a whole entity's pass-through College Access Tax Credit (FTB 3592 line 2, " +
      "one K-1); whether the taxpayer has one is Cade's question. FTB 3592 lists the fact again " +
      "while an answer inside it (name, number type, number, credit) is missing",
  ],
  [
    /^ca_college_access\.certificate$/,
    "the whole CEFA certificate of the taxpayer's own contribution (FTB 3592 lines 1a and 1b); " +
      "whether one exists is Cade's question, and a credit from a K-1 alone skips both lines. " +
      "FTB 3592 lists the fact again while its credit or number is missing",
  ],
  [
    /^ca_college_access\.carryover_disregarded_smllc$/,
    "recorded only when a prior-year carryover on FTB 3592 line 4 came from a disregarded " +
      "single member LLC (R&TC 17039(g)(2)); absent, the carryover did not come from an SMLLC",
  ],
];
