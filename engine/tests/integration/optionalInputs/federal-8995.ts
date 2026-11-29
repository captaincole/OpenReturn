/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^decisions\.scope\.must_file_8995(_a)?$/,
    "override; the QBI form follows the taxable income upper bound (federal/qbi/whichForm.ts)",
  ],
];
