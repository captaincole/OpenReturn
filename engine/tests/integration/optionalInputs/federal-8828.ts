/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^mortgage_subsidy\.[^.]+\.sale$/,
    "each fact is a whole sale of a home with a federal mortgage subsidy (Form 8828); whether " +
      "the taxpayer sold one is Cade's question. The form asks for the issuer's notice of each sale",
  ],
];
