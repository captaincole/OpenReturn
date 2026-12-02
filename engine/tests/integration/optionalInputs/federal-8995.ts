/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^decisions\.scope\.must_file_8995(_a)?$/,
    "override; the QBI form follows the taxable income upper bound (federal/qbi/whichForm.ts)",
  ],
  [
    /^qbi\.reit_ptp_loss_carryforward$/,
    "a prior-year answer Cade records only when last year's Form 8995 line 17 or Form 8995-A " +
      "line 40 carried a REIT/PTP loss; absent means none, and line 7 is blank",
  ],
];
