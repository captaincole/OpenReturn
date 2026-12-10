/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^puerto_rico\.residence$/,
    "the fact is the whole bona fide residence in Puerto Rico; whether anyone on the return " +
      "was a bona fide resident is Cade's question. Schedule 8812 lists the fact again while " +
      "an amount inside it is missing",
  ],
  [
    /^identity\.(spouse\.)?ssn_not_valid_for_employment$/,
    "a filer's SSN not valid for employment or issued after the due date (the child tax credit needs one valid SSN); with no answer the SSN counts as valid, as before the answer existed (facts/kinds/workValidSsn.ts, facts-2)",
  ],
];
