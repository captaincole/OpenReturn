/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^expatriation\.property\.[^.]+$/,
    "each fact is one whole row of Form 8854 Section C line 2: one property deemed sold; " +
      "whether a covered expatriate held more property is Cade's question",
  ],
];
