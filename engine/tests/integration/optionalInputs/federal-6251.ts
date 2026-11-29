/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^decisions\.scope\.must_file_6251$/,
    "KNOWN GAP: an incentive stock option spread files Form 6251; a filer who owes AMT " +
      "for another reason (line 7 more than line 10) needs the explicit decision.",
  ],
];
