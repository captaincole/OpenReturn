/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^retirement\.traditional_ira\.(taxpayer|spouse)$/,
    "recorded when the person has a traditional IRA; Form 8606 asks it for an IRA distribution, " +
      "and Schedule 1 line 20 reads its contributions",
  ],
];
