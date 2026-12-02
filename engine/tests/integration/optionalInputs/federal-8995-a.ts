/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^qbi\.reit_ptp_loss_carryforward$/,
    "a prior-year answer Cade records only when last year's Form 8995-A line 40 or Form 8995 " +
      "line 17 carried a REIT/PTP loss; absent means none, and line 29 is blank",
  ],
];
