/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^retirement\.ca_lump_sum\.[^.]+$/,
    "each fact is a whole Schedule G-1 choice for one plan participant (a lump-sum distribution " +
      "taxed by the special methods); whether the taxpayer makes it is Cade's question",
  ],
];
