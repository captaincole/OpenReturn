/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^pfic_fund\.[^.]+$/,
    "each fact is a whole foreign fund holding (Form 8621, one copy per fund); whether the " +
      "taxpayer holds one is Cade's question",
  ],
];
