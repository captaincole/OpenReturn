/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^closer_connection\.(taxpayer|spouse)$/,
    "each fact is one person's whole closer connection claim (one Form 8840); whether the person " +
      "claims the exception is Cade's question. Form 8840 lists the fact again while an answer " +
      "inside it (Part I, Part II or III, Part IV, the address when sent by itself) is missing",
  ],
];
