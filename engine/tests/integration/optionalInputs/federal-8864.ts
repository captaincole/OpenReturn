/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^agri_biodiesel\.[^.]+$/,
    "each fact is one whole business's agri-biodiesel production records (Form 8864 lines 7 to " +
      "9); whether a business produced the fuel is Cade's question. Form 8864 lists the fact " +
      "again while it is malformed",
  ],
];
