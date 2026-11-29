/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^advanced_manufacturing_facility\.[^.]+$/,
    "each fact is one whole facility's eligible component sales (Form 7207 Parts I to IV); " +
      "whether the taxpayer produces eligible components is Cade's question. Form 7207 lists " +
      "a malformed fact again",
  ],
];
