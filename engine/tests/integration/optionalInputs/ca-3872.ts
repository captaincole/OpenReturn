/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^ca_disaster_relief\.[^.]+$/,
    "each fact is a whole disaster relief request (FTB 3872); whether the taxpayer asks for an " +
      "additional relief period is Cade's question. FTB 3872 lists the fact again while an answer " +
      "inside it is missing",
  ],
];
