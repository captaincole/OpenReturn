/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^carbon_oxide\.(facility|election|storage_owner|operator|recapture|utilization)\.[^.]+$/,
    "each fact is one whole Form 8933 facility, Schedule E election, or Schedule A, B, C, D or " +
      "F certification; whether one exists is Cade's question. Form 8933 lists a facility fact " +
      "whose line 33 answer is missing, and Schedule F one whose line 11 answer is",
  ],
];
