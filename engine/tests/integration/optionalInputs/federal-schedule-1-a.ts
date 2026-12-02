/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^car_loan\.[^.]+$/,
    "each fact is a whole vehicle loan (Schedule 1-A line 22); whether one exists is Cade's question",
  ],
  [
    /^qualified_overtime\.[^.]+$/,
    "each fact is a whole payor's qualified overtime (Schedule 1-A line 14b); whether one exists is Cade's question",
  ],
  [
    /^additional_deductions\.puerto_rico_excluded_income$/,
    "only a bona fide resident of Puerto Rico excludes income (Schedule 1-A line 2a); absent means none",
  ],
];
