/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^ca_disabled_access_pass_through\.[^.]+$/,
    "each fact is a whole entity's pass-through disabled access credit (FTB 3548 line 5, one " +
      "K-1); whether the taxpayer has one is Cade's question. FTB 3548 lists the fact again " +
      "while an answer inside it (name, number, credit) is missing",
  ],
  [
    /^ca_disabled_access\.own_business_disregarded_smllc$/,
    "recorded only when the business that paid the expenditures is a disregarded single member " +
      "LLC (FTB 3548 line 9a's limit); absent, the taxpayer runs the business directly",
  ],
  [
    /^ca_disabled_access\.carryover_disregarded_smllc$/,
    "recorded only when a prior-year carryover on FTB 3548 line 7 came from a disregarded " +
      "single member LLC (R&TC 17039(g)(2)); absent, the carryover did not come from an SMLLC",
  ],
];
