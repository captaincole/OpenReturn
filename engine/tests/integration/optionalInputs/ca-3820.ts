/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^ca_high_road_cannabis\.business$/,
    "the fact is the whole cannabis business that earns the High-Road Cannabis Tax Credit (FTB " +
      "3820 Part I and lines 2 and 3); whether the taxpayer has one is Cade's question. FTB 3820 " +
      "lists the fact again while an answer inside it (license, TCR, benefits, amounts, FTB 4197 " +
      "activity) is missing",
  ],
  [
    /^ca_high_road_cannabis_compensation\.[^.]+$/,
    "each fact is one whole Worksheet I row (one full-time employee at one rate); whether the " +
      "business has one is Cade's question. FTB 3820 lists the fact again while an answer inside " +
      "it (name, dates, hours, wages, benefits) is missing",
  ],
  [
    /^ca_high_road_cannabis_pass_through\.[^.]+$/,
    "each fact is a whole entity's pass-through High-Road Cannabis Tax Credit (one FTB 3820 for " +
      "one K-1); whether the taxpayer has one is Cade's question. FTB 3820 lists the fact again " +
      "while an answer inside it (name, license, TCR, credit, carryover) is missing",
  ],
];
