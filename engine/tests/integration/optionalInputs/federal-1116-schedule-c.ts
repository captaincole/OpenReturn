/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^(foreign_tax_redetermination|contested_foreign_tax)\.[^.]+$/,
    "each fact is a whole foreign tax redetermination or contested tax (Schedule C (Form 1116) " +
      "Parts I, II and V); whether one happened is Cade's question. Schedule C lists the fact " +
      "again while an answer inside it (the rate, a date, the country of box e or f) is missing",
  ],
];
