/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^timber\.(acquisition|account|sale|stand|land_account)\.[^.]+$/,
    "each fact is a whole timber item of Form T (an acquisition, a timber account, a sale, a qualified timber property, a land account); whether one exists is Cade's question",
  ],
  [
    /^timber\.additional_information$/,
    "the free text of Form T Part V, Additional Information; none is a valid answer",
  ],
];
