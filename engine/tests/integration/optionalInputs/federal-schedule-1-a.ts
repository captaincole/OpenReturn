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
    /^identity\.(spouse\.)?ssn_not_valid_for_employment$/,
    "a filer's SSN not valid for employment or issued after the due date (Parts II, III and V); with no answer the SSN counts as valid, as before the answer existed (facts/kinds/workValidSsn.ts, facts-2)",
  ],
];
