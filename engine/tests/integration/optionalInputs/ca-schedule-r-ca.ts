/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^ca_schedule_r\.business\.[^.]+$/,
    "each fact is one trade or business conducted inside and outside California, a whole " +
      "Schedule R (California); whether the taxpayer has one is Cade's question. Schedule R " +
      "lists the fact again while an amount or an answer inside it is missing",
  ],
];
