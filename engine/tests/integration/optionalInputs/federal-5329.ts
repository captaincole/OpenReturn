/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^retirement\.early_distribution_exception\.[^.]+\.[^.]+$/,
    "an answer Cade records only when the user states an exception for an early distribution; " +
      "absent, the 1099-R's code 1 stands and no part is excluded (Form 5329 line 2)",
  ],
  [
    /^retirement\.tax_favored_accounts\.(taxpayer|spouse)$/,
    "the Form 5329 Parts II–IX answers Cade records only when the user states one: absent, there " +
      "is no prior-year excess, no Roth IRA, Coverdell or ABLE contribution and no required " +
      "distribution short, so those parts are blank (facts/kinds/taxFavoredAccounts.ts)",
  ],
];
