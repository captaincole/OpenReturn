/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^ca_low_income_housing_building\.[^.]+$/,
    "each fact is one whole low-income housing building the taxpayer owns in California (FTB " +
      "3521 line 2 and a Part III column); whether one exists is Cade's question. FTB 3521 lists " +
      "the fact again while an answer inside it (BIN, month, amounts, Part III inputs) is missing",
  ],
  [
    /^ca_low_income_housing_pass_through\.[^.]+$/,
    "each fact is a whole entity's pass-through California low-income housing credit (FTB 3521 " +
      "line 3, one K-1); whether the taxpayer has one is Cade's question. FTB 3521 lists the fact " +
      "again while an answer inside it (kind, name, number, BIN, credit, passive) is missing",
  ],
  [
    /^prior_year\.ca_low_income_housing_credit_carryover$/,
    "an answer Cade records only when the user carries a low-income housing credit from the " +
      "2024 FTB 3521; above 0 it files FTB 3521, which asks for it whenever it files",
  ],
  [
    /^ca_low_income_housing\.carryover_through_disregarded_smllc$/,
    "recorded only when a prior-year carryover on FTB 3521 line 8 came from a disregarded " +
      "single member LLC (R&TC 17039(g)(2)); absent, the carryover did not come from a disregarded entity",
  ],
];
