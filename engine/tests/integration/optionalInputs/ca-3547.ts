/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^ca_ag_transport\.costs$/,
    "the fact is the whole cost of the taxpayer's own trips with donated agricultural products " +
      "(FTB 3547 line 1); whether the business hauled any is Cade's question. FTB 3547 lists " +
      "the fact again while it files (a K-1 credit or a carryover) and the costs are not complete",
  ],
  [
    /^ca_ag_transport_pass_through\.[^.]+$/,
    "each fact is a whole entity's pass-through donated agricultural products transportation " +
      "credit (FTB 3547 line 3, one K-1); whether the taxpayer has one is Cade's question. FTB " +
      "3547 lists the fact again while an answer inside it (name, number, credit) is missing",
  ],
  [
    /^ca_ag_transport\.carryover_disregarded_smllc$/,
    "recorded only when a prior-year carryover on FTB 3547 line 5 came from a disregarded " +
      "single member LLC (R&TC 17039(g)(2)); absent, the carryover did not come from an SMLLC",
  ],
];
