/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^ca_health_coverage\.unclaimed\.[^.]+$/,
    "each fact is a whole person the taxpayer can claim as a dependent but does not (FTB 3853 " +
      "Parts I and III); whether one lives in the household is Cade's question",
  ],
];
