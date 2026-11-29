/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^ca_research_pass_through\.[^.]+$/,
    "each fact is a whole entity's non-passive California research credit (FTB 3523 line 32, " +
      "one K-1); whether the taxpayer has one is Cade's question. FTB 3523 lists the fact again " +
      "while an answer inside it (name, number, credit, attributable income) is missing",
  ],
  [
    /^ca_research_credit$/,
    "the fact is the whole of the taxpayer's own California research (FTB 3523 Section A or B); " +
      "whether the business did research in California is Cade's question, and a K-1 credit " +
      "alone skips both sections. FTB 3523 lists the fact again while an answer inside it is missing",
  ],
];
