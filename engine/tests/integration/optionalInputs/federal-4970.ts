/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^trust_accumulation_distribution\.[^.]+$/,
    "each fact is a whole trust's Schedule J (Form 1041) Part IV (Form 4970, one copy per " +
      "trust); whether the taxpayer received an accumulation distribution is Cade's question",
  ],
];
