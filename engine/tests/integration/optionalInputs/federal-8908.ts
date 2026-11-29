/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^energy_efficient_home\.[^.]+$/,
    "each fact is one whole home the taxpayer built and another person bought or leased (Form " +
      "8908); whether one exists is Cade's question, and Form 8908 lists a home fact that is " +
      "malformed or whose prevailing wage answer is missing",
  ],
];
