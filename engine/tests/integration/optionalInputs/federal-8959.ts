/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^railroad\.employee_representative_ct2$/,
    "the Form CT-2 totals of a railroad employee representative (Form 8959 lines 14 and 23); absent means no Form CT-2 was filed",
  ],
];
