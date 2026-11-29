/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^investment_credit\.(property|cooperative)\.[^.]+$/,
    "each fact is one whole Form 3468 property, or one cooperative's unused credits; whether " +
      "one exists is Cade's question, and Form 3468 lists a property fact whose answers are missing",
  ],
];
