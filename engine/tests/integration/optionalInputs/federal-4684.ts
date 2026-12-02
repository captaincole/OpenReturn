/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^casualty\.[^.]+$/,
    "each fact is a whole casualty event (Form 4684); whether one happened is Cade's question",
  ],
  [
    /^business_casualty\.[^.]+$/,
    "each fact is a whole casualty of business or income-producing property (Form 4684 Section B); whether one happened is Cade's question",
  ],
  [
    /^ponzi_theft\.[^.]+$/,
    "each fact is a whole Ponzi-type scheme loss under Rev. Proc. 2009-20 (Form 4684 Section C); the safe harbor is the taxpayer's choice",
  ],
];
