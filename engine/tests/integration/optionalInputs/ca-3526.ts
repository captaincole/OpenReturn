/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^investment_interest\.ca_elected_net_capital_gain$/,
    "a separate California election on FTB 3526 line 4e, recorded only when the user states one",
  ],
  [
    /^investment_interest\.ca_expense_paid$/,
    "California's own FTB 3526 line 1, recorded only when it is not the federal Form 4952 line 1 (R&TC sections 17280 and 17225(b)); absent, line 1 is the federal amount",
  ],
];
