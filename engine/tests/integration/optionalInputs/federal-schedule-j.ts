/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^farm_income_averaging$/,
    "the Schedule J election itself (lines 2a to 2c): whether the taxpayer elects to average " +
      "farming or fishing income is Cade's question. Schedule J lists the fact again when the " +
      "decision files it without one",
  ],
];
