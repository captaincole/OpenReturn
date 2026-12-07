/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^ca_mea\.carryover_pre_2016$/,
    "recorded only when a prior-year MEA hiring credit carryover on Schedule Z line 6B column (b) " +
      "includes a credit generated before January 1, 2016 (10-year carryover period, " +
      "ca-3808-booklet-2025::sec::expired-mea-credits-carryover-period::b01); absent, the " +
      "carryover is from 2016 or 2017",
  ],
];
