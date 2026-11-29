/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^exempt_individual\.(taxpayer|spouse)$/,
    "each fact is one person's whole claim to exclude days of presence (one Form 8843); whether " +
      "the person makes one is Cade's question. Form 8843 lists the fact again while an answer " +
      "inside it (Part I, the part that applies, a limit's exception, the 2024 residency) is missing",
  ],
];
