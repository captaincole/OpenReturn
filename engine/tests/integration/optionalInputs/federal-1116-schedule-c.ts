/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^(foreign_tax_redetermination|contested_foreign_tax)\.[^.]+$/,
    "each fact is a whole foreign tax redetermination or contested tax (Schedule C (Form 1116) " +
      "Parts I, II and V; a contested tax is also one Form 7204 in the year of its election); " +
      "whether one happened is Cade's question. Each form lists the fact again while an answer " +
      "inside it that the form needs (the rate, a date, the country of box e or f, lines 6a to 6e) is missing",
  ],
];
