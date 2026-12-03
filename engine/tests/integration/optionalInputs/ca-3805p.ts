/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^ca_return\.(spouse_)?education_able_distribution_in_income$/,
    "FTB 3805P Part II: a yes/no that absent means no (facts/kinds/caEducationAbleDistribution.ts). " +
      "A no leaves Part II blank, as no answer does; a yes makes Part II a gap",
  ],
  [
    /^retirement\.ca_early_distribution_exception\.[^.]+\.[^.]+$/,
    "FTB 3805P line 2: an answer Cade records only when the user states a California exception " +
      "(such as 25, an FTB notice to withhold) that is not the federal one; absent, FTB 3805P reads " +
      "the federal exception (facts/kinds/earlyDistributionException.ts)",
  ],
];
