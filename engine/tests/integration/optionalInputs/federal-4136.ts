/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^fuel_tax_activity\.[^.]+$/,
    "a Form 4136 fact is one whole business activity's fuel claims (or the home's kerosene); " +
      "whether a nontaxable use happened is Cade's question. Form 4136 lists the fact again " +
      "while the Part I code or equipment it describes is missing",
  ],
];
