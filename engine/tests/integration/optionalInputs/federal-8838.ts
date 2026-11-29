/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^gain_recognition_agreement\.[^.]+$/,
    "each fact is one whole gain recognition agreement (one Form 8838); whether the taxpayer " +
      "enters one is Cade's question. Form 8838 lists the fact again while an answer inside it " +
      "(the date of the transfer, the property, the transferee's name) is missing",
  ],
];
