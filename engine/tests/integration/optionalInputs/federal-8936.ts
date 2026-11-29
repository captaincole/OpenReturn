/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^clean_vehicle_credit\.(puerto_rico_excluded_income|prior_year_magi_additions|k1_credits)$/,
    "an answer Cade records only when the taxpayer has excluded Puerto Rico income, a 2024 " +
      "exclusion, or a K-1 code AY or AZ credit (Form 8936 lines 1b, 3b–3e, 7 and 20)",
  ],
];
