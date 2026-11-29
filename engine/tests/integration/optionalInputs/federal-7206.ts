/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^se_health_plan\.[^.]+$/,
    "each fact is a whole health plan established under a business (Form 7206, Schedule 1 " +
      "line 17); whether one exists is Cade's question",
  ],
];
