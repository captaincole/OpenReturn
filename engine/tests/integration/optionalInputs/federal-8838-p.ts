/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^section_721c_contribution\.[^.]+$/,
    "each fact is one whole contribution of section 721(c) property (one Form 8838-P); whether " +
      "the taxpayer made one is Cade's question, and the engine does not judge whether property " +
      "is section 721(c) property. Form 8838-P lists the fact again while an answer inside it is missing",
  ],
];
