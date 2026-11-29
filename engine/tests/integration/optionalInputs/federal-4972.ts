/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^retirement\.lump_sum_distribution\.[^.]+$/,
    "each fact is a whole participant's lump-sum distribution with its Part I answers and " +
      "elections (Form 4972); whether the user elects the special tax is Cade's question",
  ],
];
