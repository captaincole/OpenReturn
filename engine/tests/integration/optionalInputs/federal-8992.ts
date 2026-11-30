/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^decisions\.scope\.must_file_8992$/,
    "Form 8992 also files from a stated CFC (cfc_tested_item.*) or from Schedule A's " +
      "decision; this decision only overrides that",
  ],
];
