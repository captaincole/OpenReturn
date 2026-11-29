/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^retirement\.qualified_disaster\.[^.]+$/,
    "each fact is a whole Form 8915-F (one person, one year in which the disasters began); " +
      "whether the taxpayer had a qualified disaster distribution, income spread from an earlier " +
      "year or a repayment is Cade's question",
  ],
];
