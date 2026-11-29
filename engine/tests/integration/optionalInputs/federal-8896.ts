/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^low_sulfur_diesel\.[^.]+$/,
    "each fact is one whole refinery facility's low sulfur diesel production (Form 8896 lines " +
      "1 to 6); whether the taxpayer is a small business refiner is Cade's question. Form 8896 " +
      "lists the fact again while it is malformed",
  ],
];
