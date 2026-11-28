/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^installment_sale\.[^.]+$/,
    "each fact is a whole installment sale (Form 6252, one copy per sale); whether the " +
      "taxpayer made one is Cade's question",
  ],
];
