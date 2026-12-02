/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^ca_return\.(spouse_)?education_able_distribution_in_income$/,
    "FTB 3805P Part II: a yes/no that absent means no (facts/kinds/caEducationAbleDistribution.ts). " +
      "A no leaves Part II blank, as no answer does; a yes makes Part II a gap",
  ],
];
