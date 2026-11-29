/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^ca_film_credit\.[^.]+$/,
    "each fact is one whole California Film Commission credit certificate (one FTB 3541); " +
      "whether the taxpayer has one is Cade's question. FTB 3541 lists the fact again while an " +
      "answer inside it (number, year, copyright number, source, amounts, owner, price) is missing",
  ],
];
