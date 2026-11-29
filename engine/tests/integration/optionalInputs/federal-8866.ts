/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^look_back\.income_forecast$/,
    "the fact is the whole look-back computation (Form 8866); whether 2025 is a recomputation " +
      "year for property depreciated under the income forecast method is Cade's question",
  ],
];
