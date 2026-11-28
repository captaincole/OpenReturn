/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^empowerment_zone_employee\.[^.]+$/,
    "each fact is one whole employee of the taxpayer's business or farm who worked in an " +
      "empowerment zone (Form 8844 line 1); whether one exists is Cade's question",
  ],
];
